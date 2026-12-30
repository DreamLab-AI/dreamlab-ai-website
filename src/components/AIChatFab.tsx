import { useState, useRef, useEffect, useCallback } from "react";
import { MessageSquare, X, Send, Loader2, ChevronDown } from "lucide-react";
import type { ReplyChannelStatus } from "@/lib/nostr";
import { DmSession, generateEphemeralIdentity } from "@/lib/nostr";
import { TurnRegistry, encodeQuestion, parseReplyEnvelope } from "@/lib/chat-turns";
import { OPEN_CHAT_EVENT } from "@/lib/open-chat";
import { MAX_MESSAGE_LEN, cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  ontologyQuery?: string;
  /**
   * Set when this reply answers a question the user asked earlier but which had
   * already been closed out (timed out, or superseded). Without the note the
   * late answer reads as the answer to whatever was asked most recently — the
   * mis-attribution ADR-2008's closeout calls out.
   */
  lateForQuestion?: string;
}

type Tier = 0 | 1 | 2 | 3;

/**
 * What the visitor may ask of the assistant. 2 and 3 send the public key from a
 * Nostr browser extension, so the choice is offered only to people who have one.
 */
const TIER_CONFIG: Record<Tier, { label: string; desc: string }> = {
  0: { label: "Paused", desc: "Nothing you type is sent" },
  1: { label: "Standard", desc: "General questions" },
  2: { label: "With context", desc: "Asks for answers that use context and memory" },
  3: { label: "With VisionFlow", desc: "Asks for answers that use the VisionFlow knowledge graph" },
};

// Transport config (ADR-042). The chat rides a client-side Nostr DM conversation
// with the junkiejarvis agent: the browser gift-wraps kind-14 rumors to
// VITE_JARVIS_PUBKEY and publishes the kind-1059 wrap directly to VITE_RELAY_URL.
// If either is unset the panel degrades to an offline message (as EmailSignupForm
// does when its env is unset) rather than silently failing.
const RELAY_URL = import.meta.env.VITE_RELAY_URL || "";
const JARVIS_PUBKEY = import.meta.env.VITE_JARVIS_PUBKEY || "";
const MONITOR_PUBKEY = import.meta.env.VITE_MONITOR_PUBKEY || "";

// Reply listeners (ADR-042 amendment). The primary relay's whitelist gate
// rejects any kind-1059 addressed to the session's ephemeral key, so the
// agent's reply is only readable from the open relays it also publishes to
// (the agent-side NOSTR_RELAYS fan-out). Must stay a subset of that fan-out.
const REPLY_RELAYS = (
  import.meta.env.VITE_REPLY_RELAYS || "wss://relay.damus.io,wss://relay.primal.net"
)
  .split(",")
  .map((url: string) => url.trim())
  .filter(Boolean);

// The DM transport carries no protocol-level correlation (junkiejarvis
// `_sendDm` emits a fresh rumor with no `e` tag), so the client mints its own
// request id per question and binds replies to it (src/lib/chat-turns.ts).
// Sends stay serialised — one in-flight question at a time — but correlation no
// longer *depends* on that: a late or out-of-order reply resolves the turn it
// names, or none at all. The client waits at most 30 s for a reply (above the
// agent's 25 s fail-open LLM timeout) before showing a friendly fallback and
// re-enabling input (ADR-042 Decision 5).
const REPLY_TIMEOUT_MS = 30000;

// Abuse throttles (ADR-042 amendment): the relay rate-limits per IP but not
// per pubkey, and fresh ephemeral keys are free — so the client enforces a
// short cooldown after each resolved turn and a hard per-session turn cap.
const SEND_COOLDOWN_MS = 3000;
const MAX_TURNS_PER_SESSION = 12;
const ONTOLOGY_LOOKUP_PREFIX =
  "Ontology lookup — deterministic public record. No model generation.";

const isOntologyLookup = (text: string): boolean =>
  text.startsWith(ONTOLOGY_LOOKUP_PREFIX);

const interpretationPrompt = (question: string): string => {
  const prefix =
    "Interpret with AI using the public ontology as grounded context. Answer the original question rather than returning another definition: ";
  return `${prefix}${question}`.slice(0, MAX_MESSAGE_LEN);
};

// User-facing copy (UK English).
const OFFLINE_MESSAGE =
  "The assistant is temporarily offline. Please reach us via the contact page and we'll get back to you soon.";
const CONNECTING_MESSAGE = "Connecting to the assistant…";
const CONNECT_FAILURE_MESSAGE =
  "Couldn't reach the assistant just now. Please try again in a moment, or use the contact page.";
const SEND_FAILURE_MESSAGE =
  "Sorry — your message couldn't be delivered. Please try again in a moment.";
const REPLY_TIMEOUT_MESSAGE =
  "Sorry — I could not reach the assistant just now. Please try again in a moment.";
const SESSION_INTERRUPTED_MESSAGE =
  "Connection to the assistant was interrupted. Send your message again to reconnect.";
// Every reply relay gave up. Replies reach this session ONLY over those relays
// (the primary relay's allowlist can never admit a wrap addressed to the
// ephemeral session key), so this is a structural dead end, not slowness.
const REPLY_CHANNEL_DOWN_MESSAGE =
  "We can't currently listen for the assistant's replies. Your message may still have been sent, but no answer will arrive here — please use the contact page.";
const TURN_LIMIT_MESSAGE =
  "You've reached this chat's message limit. Please use the contact page for anything more — or close and reopen the chat to start afresh.";

// Minimal NIP-07 signer surface (nos2x, Alby, etc.). Retained purely as a tier
// 2/3 identity signal (the greeting shows the user's pubkey); DMs always ride
// the ephemeral session key, never the NIP-07 key (ADR-042 Decision 2).
interface Nip07 {
  getPublicKey: () => Promise<string>;
}

const getNostr = (): Nip07 | undefined =>
  (window as unknown as { nostr?: Nip07 }).nostr;

// Monotonic id source so rapidly appended messages never collide on React keys.
let msgSeq = 0;
const nextMsgId = (role: string): string => `${role}_${Date.now()}_${msgSeq++}`;

export const AIChatFab = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tier, setTier] = useState<Tier>(1);
  const [pubkey, setPubkey] = useState<string | null>(null);
  const [showTierMenu, setShowTierMenu] = useState(false);
  // Looked for at each opening: an extension can arrive after the page does.
  const [hasSigner, setHasSigner] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tierMenuRef = useRef<HTMLDivElement>(null);

  // Warm DM session for the open panel. Created lazily on first send and reused
  // until the panel closes or the component unmounts.
  const sessionRef = useRef<DmSession | null>(null);
  const connectedRef = useRef(false);
  // Every question opened this panel session, keyed by its request id. A reply
  // resolves the turn it names — never merely "the pending one".
  const turnsRef = useRef(new TurnRegistry());
  // Reply-wait timers, one per outstanding request id.
  const replyTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  // Abuse throttles: a short cooldown after each resolved turn, and a hard cap
  // on transported turns per panel-open session (reset when the panel closes).
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set once the reply channel is structurally down, so the warning is shown
  // once per session rather than on every status change.
  const replyChannelWarnedRef = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) setHasSigner(Boolean(getNostr()));
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // The small-screen menu has its own "Talk to AI" entry.
  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, open);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, open);
  }, []);

  // Close tier menu on outside click
  useEffect(() => {
    if (!showTierMenu) return;
    const handler = (e: MouseEvent) => {
      if (tierMenuRef.current && !tierMenuRef.current.contains(e.target as Node)) {
        setShowTierMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showTierMenu]);

  const clearReplyTimer = useCallback((requestId?: string) => {
    const timers = replyTimersRef.current;
    if (requestId === undefined) {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      return;
    }
    const timer = timers.get(requestId);
    if (timer) {
      clearTimeout(timer);
      timers.delete(requestId);
    }
  }, []);

  const clearCooldown = useCallback(() => {
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = null;
    }
    setIsCoolingDown(false);
  }, []);

  const startCooldown = useCallback(() => {
    if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    setIsCoolingDown(true);
    cooldownTimerRef.current = setTimeout(() => {
      cooldownTimerRef.current = null;
      setIsCoolingDown(false);
    }, SEND_COOLDOWN_MS);
  }, []);

  // Abandon every in-flight turn without emitting a message, and re-enable
  // input. Used when the session dies or the panel closes.
  const resetPending = useCallback(() => {
    turnsRef.current.abandonAll();
    clearReplyTimer();
    setIsLoading(false);
  }, [clearReplyTimer]);

  const teardownSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    connectedRef.current = false;
  }, []);

  // Close the warm session and cancel any in-flight turn when the panel closes
  // or the component unmounts (also runs before each re-run of this effect).
  // The turn budget resets with the panel: a reopened chat starts afresh.
  useEffect(() => {
    const reset = () => {
      teardownSession();
      resetPending();
      clearCooldown();
      turnsRef.current.reset();
      replyChannelWarnedRef.current = false;
    };
    if (!isOpen) reset();
    return reset;
  }, [isOpen, teardownSession, resetPending, clearCooldown]);

  const requestNostrAuth = useCallback(async (): Promise<string | null> => {
    const nostr = getNostr();
    if (!nostr) return null;
    try {
      const pk = await nostr.getPublicKey();
      setPubkey(pk);
      return pk;
    } catch {
      return null;
    }
  }, []);

  const addSystemMessage = useCallback((content: string) => {
    setMessages((prev) => [
      ...prev,
      { id: nextMsgId("sys"), role: "system", content },
    ]);
  }, []);

  const addAssistantMessage = useCallback(
    (content: string, ontologyQuery?: string, lateForQuestion?: string) => {
      setMessages((prev) => [
        ...prev,
        { id: nextMsgId("ai"), role: "assistant", content, ontologyQuery, lateForQuestion },
      ]);
    },
    [],
  );

  /**
   * Route an inbound reply to the turn it actually answers.
   *
   * - A reply echoing a request id we issued resolves THAT turn. If that turn
   *   already closed (timed out, or the session dropped it), the answer still
   *   renders, but flagged as a late answer to the earlier question — it never
   *   resolves whatever happens to be pending now.
   * - A reply echoing an id we never issued is dropped entirely: it is not ours.
   * - A reply with no id at all (today's agent does not echo the header) can
   *   only resolve the oldest still-pending turn, and resolves nothing when
   *   none is outstanding.
   */
  const handleReply = useCallback(
    (text: string) => {
      const { requestId, body } = parseReplyEnvelope(text);
      const registry = turnsRef.current;
      const settle = requestId ? registry.settleById(requestId) : registry.settleUncorrelated();

      if (settle.outcome === "unknown-request") {
        // Correlated to a request this session never made — not our traffic.
        return;
      }

      const answeredTurn = "turn" in settle ? settle.turn : null;
      const ontologyQuery = isOntologyLookup(body)
        ? (answeredTurn?.question ?? undefined)
        : undefined;

      if (settle.outcome === "already-settled") {
        addAssistantMessage(body, ontologyQuery, settle.turn.question);
        return; // a closed turn stays closed; nothing pending is touched
      }
      if (settle.outcome === "no-pending") {
        addAssistantMessage(body, ontologyQuery);
        return;
      }

      // outcome === "resolved"
      addAssistantMessage(body, ontologyQuery);
      clearReplyTimer(settle.turn.id);
      setIsLoading(registry.pendingCount > 0);
      startCooldown();
    },
    [addAssistantMessage, clearReplyTimer, startCooldown],
  );

  const handleReplyTimeout = useCallback(
    (requestId: string) => {
      const registry = turnsRef.current;
      // No-op unless this specific turn is still pending: a turn already
      // answered must not be timed out by its own stale timer.
      if (!registry.timeout(requestId)) return;
      replyTimersRef.current.delete(requestId);
      addAssistantMessage(REPLY_TIMEOUT_MESSAGE);
      setIsLoading(registry.pendingCount > 0);
      startCooldown();
    },
    [addAssistantMessage, startCooldown],
  );

  // The reply relays are the only path an answer can take. When all of them
  // exhaust their retry budget, say so once rather than spinning to timeout.
  const handleReplyChannelStatus = useCallback(
    (status: ReplyChannelStatus) => {
      if (!status.allDown || replyChannelWarnedRef.current) return;
      replyChannelWarnedRef.current = true;
      addSystemMessage(REPLY_CHANNEL_DOWN_MESSAGE);
    },
    [addSystemMessage],
  );

  // Post-connect transport error (relay CLOSED, socket error, keepalive send
  // failure). Connect-phase failures are surfaced by the sendMessage catch, so
  // this is a no-op until the session is established.
  const handleSessionError = useCallback(() => {
    if (!connectedRef.current) return;
    addSystemMessage(SESSION_INTERRUPTED_MESSAGE);
    teardownSession();
    if (turnsRef.current.pendingCount > 0) {
      resetPending();
    }
  }, [addSystemMessage, teardownSession, resetPending]);

  const ensureSession = useCallback(async (): Promise<DmSession> => {
    if (sessionRef.current) return sessionRef.current;
    const identity = generateEphemeralIdentity();
    const session = new DmSession(RELAY_URL, identity, {
      onReply: handleReply,
      onError: handleSessionError,
      replyRelays: REPLY_RELAYS,
      // Only render replies whose signed seal is authored by the agent —
      // open reply relays accept wraps from anyone, so without this pin a
      // third party could plant phishing text as an "assistant" message.
      expectedSenderPk: JARVIS_PUBKEY,
      onReplyChannelStatus: handleReplyChannelStatus,
      monitorPk: MONITOR_PUBKEY,
    });
    sessionRef.current = session;
    addSystemMessage(CONNECTING_MESSAGE);
    await session.connect();
    connectedRef.current = true;
    return session;
  }, [handleReply, handleSessionError, handleReplyChannelStatus, addSystemMessage]);

  const switchTier = useCallback(async (target: Tier) => {
    setShowTierMenu(false);

    if (target === 0) {
      setTier(0);
      addSystemMessage("Paused. Nothing you type is sent until you choose another mode.");
      return;
    }

    if (target >= 2 && !pubkey) {
      const pk = await requestNostrAuth();
      if (!pk) {
        addSystemMessage("Your browser extension did not share a public key, so the mode has not changed.");
        return;
      }
      addSystemMessage(`Your public key ${pk.slice(0, 8)}…${pk.slice(-4)} will be sent with your questions, marked as unverified.`);
    }

    setTier(target);
    const cfg = TIER_CONFIG[target];
    addSystemMessage(`${cfg.label}: ${cfg.desc.charAt(0).toLowerCase()}${cfg.desc.slice(1)}.`);
  }, [pubkey, requestNostrAuth, addSystemMessage]);

  const sendMessage = useCallback(async (messageOverride?: string) => {
    const trimmed = (messageOverride ?? input).trim();
    if (!trimmed || isLoading || isCoolingDown) return;

    setMessages((prev) => [
      ...prev,
      { id: nextMsgId("user"), role: "user", content: trimmed },
    ]);
    setInput("");

    // Tier 0: log-only, no transport (semantics unchanged).
    if (tier === 0) return;

    // Graceful offline path when transport is not configured.
    if (!RELAY_URL || !JARVIS_PUBKEY) {
      addAssistantMessage(OFFLINE_MESSAGE);
      return;
    }

    const registry = turnsRef.current;
    // Hard per-session budget on transported turns (tier-0 logging is free).
    if (registry.turnsUsed >= MAX_TURNS_PER_SESSION) {
      addSystemMessage(TURN_LIMIT_MESSAGE);
      return;
    }

    // Open the turn: this mints the request id the reply must echo to resolve it.
    const turn = registry.open(trimmed);
    setIsLoading(true);

    let session: DmSession;
    try {
      session = await ensureSession();
    } catch {
      teardownSession();
      registry.fail(turn.id);
      clearReplyTimer(turn.id);
      setIsLoading(registry.pendingCount > 0);
      addSystemMessage(CONNECT_FAILURE_MESSAGE);
      return;
    }

    try {
      // The wire payload carries the request id, plus the selected tier and any
      // NIP-07 pubkey as EXPLICITLY UNVERIFIED hints. The browser holds no proof
      // of possession for that pubkey (DMs ride the ephemeral session key), so
      // the header states the hint is not an entitlement rather than presenting
      // it as authority the agent could act on.
      const payload = encodeQuestion({
        requestId: turn.id,
        question: trimmed,
        tier,
        identityHint: pubkey,
        maxLength: MAX_MESSAGE_LEN,
      });
      // Resolves on the relay publish OK, not on the agent reply. Only after the
      // question is accepted do we arm this turn's reply-wait timer — and only
      // if a reply has not already landed during connect/publish.
      await session.sendQuestion(payload, JARVIS_PUBKEY);
      if (registry.get(turn.id)?.state === "pending") {
        clearReplyTimer(turn.id);
        replyTimersRef.current.set(
          turn.id,
          setTimeout(() => handleReplyTimeout(turn.id), REPLY_TIMEOUT_MS),
        );
      }
    } catch {
      registry.fail(turn.id);
      clearReplyTimer(turn.id);
      setIsLoading(registry.pendingCount > 0);
      addAssistantMessage(SEND_FAILURE_MESSAGE);
      startCooldown();
    }
  }, [
    input,
    isLoading,
    isCoolingDown,
    tier,
    pubkey,
    ensureSession,
    teardownSession,
    clearReplyTimer,
    handleReplyTimeout,
    addAssistantMessage,
    addSystemMessage,
    startCooldown,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const currentTier = TIER_CONFIG[tier];

  return (
    <>
      {isOpen && (
        <div
          className="dl-chat-panel fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-50 flex max-h-[70vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-control border border-dlm-hairline2 bg-dlm-raised font-sans text-small text-dlm-body sm:right-6 sm:w-[25rem]"
          role="dialog"
          aria-label="AI Chat"
        >
          <div className="flex items-center justify-between border-b border-dlm-hairline py-1.5 pl-4 pr-1.5">
            <span className="font-medium text-dlm-fg">Talk to AI</span>
            <div className="flex items-center">
              {hasSigner && (
                <div className="relative" ref={tierMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowTierMenu(!showTierMenu)}
                    className="flex h-11 items-center gap-1.5 rounded-control px-3 text-dlm-muted transition-colors hover:text-dlm-fg focus-visible:outline-offset-[-2px]"
                    aria-label={`Assistant mode: ${currentTier.label}`}
                    aria-expanded={showTierMenu}
                  >
                    {currentTier.label}
                    <ChevronDown aria-hidden="true" className={cn("h-3.5 w-3.5", showTierMenu && "rotate-180")} />
                  </button>

                  {/* Opens downward over the messages: the panel clips anything above its header. */}
                  {showTierMenu && (
                    <div className="absolute right-0 top-full z-10 mt-1 w-64 overflow-hidden rounded-control border border-dlm-hairline2 bg-dlm-base">
                      {([1, 2, 3, 0] as Tier[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={tier === t}
                          onClick={() => switchTier(t)}
                          className={cn(
                            "block w-full border-b border-dlm-hairline px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-dlm-raised focus-visible:outline-offset-[-2px]",
                            tier === t && "shadow-[inset_2px_0_0_rgb(var(--dlm-action))]",
                          )}
                        >
                          <span className="block font-medium text-dlm-fg">{TIER_CONFIG[t].label}</span>
                          <span className="block text-[0.8125rem] leading-snug text-dlm-muted">
                            {TIER_CONFIG[t].desc}
                            {t >= 2 && !pubkey && ". Shares your Nostr public key."}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-control text-dlm-muted transition-colors hover:text-dlm-fg focus-visible:outline-offset-[-2px]"
                aria-label="Close chat"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            role="log"
            aria-label="Conversation"
            tabIndex={0}
            className="min-h-[200px] flex-1 space-y-4 overflow-y-auto p-4 focus-visible:outline-offset-[-2px]"
          >
            {messages.length === 0 && (
              <div className="space-y-3 text-pretty">
                <p className="font-medium text-dlm-fg">
                  Ask about dreamlab's programmes, the free workshops, or how AI agents could help your team.
                </p>
                <p>This is an AI assistant, not a person, and it can be wrong. Check anything that matters with us.</p>
                <p>
                  Your messages are encrypted in your browser to the assistant. An encrypted copy goes to an inbox that
                  dreamlab's owner reads. Please do not send passwords or sensitive personal details.
                </p>
                <p>
                  You can ask up to {MAX_TURNS_PER_SESSION} questions each time you open the chat. Closing it ends the
                  session.
                </p>
              </div>
            )}
            {messages.map((msg) =>
              msg.role === "system" ? (
                <p key={msg.id} className="text-pretty text-[0.8125rem] leading-snug text-dlm-muted">
                  {msg.content}
                </p>
              ) : (
                <div
                  key={msg.id}
                  className={cn(
                    "break-words",
                    msg.role === "user"
                      ? "ml-auto w-fit max-w-[85%] rounded-control border border-dlm-hairline2 px-3.5 py-2.5 text-dlm-fg"
                      : "border-l border-dlm-hairline2 pl-3.5",
                  )}
                >
                  <span className="sr-only">{msg.role === "user" ? "You: " : "Assistant: "}</span>
                  {msg.lateForQuestion && (
                    <p className="mb-2 text-[0.8125rem] leading-snug text-dlm-muted">
                      Late answer to your earlier question: “
                      {msg.lateForQuestion.length > 80
                        ? `${msg.lateForQuestion.slice(0, 80)}…`
                        : msg.lateForQuestion}
                      ”
                    </p>
                  )}
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                  {msg.role === "assistant" && msg.ontologyQuery && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(interpretationPrompt(msg.ontologyQuery!))}
                      disabled={isLoading || isCoolingDown || tier === 0}
                      className="mt-3 min-h-11 rounded-control border border-dlm-hairline2 px-3.5 font-medium text-dlm-fg transition-colors hover:border-dlm-fg disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label="Interpret with AI"
                    >
                      Interpret with AI
                    </button>
                  )}
                </div>
              ),
            )}
            {isLoading && (
              <p className="flex items-center gap-2 text-[0.8125rem] text-dlm-muted">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                Waiting for the assistant
              </p>
            )}
          </div>

          <div className="border-t border-dlm-hairline p-3">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                aria-label="Your message"
                value={input}
                maxLength={MAX_MESSAGE_LEN}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  tier === 0 ? "Paused: nothing is sent" : isCoolingDown ? "One moment…" : "Type a message..."
                }
                // 16px, or iOS zooms the page when the field takes focus.
                className="h-11 min-w-0 flex-1 rounded-control border border-white/40 bg-dlm-field px-3.5 text-base text-dlm-fg placeholder:text-dlm-muted focus:border-dlm-bright focus:outline-none focus:ring-1 focus:ring-dlm-bright disabled:opacity-60"
                disabled={isLoading || isCoolingDown}
              />
              <button
                type="button"
                onClick={() => void sendMessage()}
                disabled={!input.trim() || isLoading || isCoolingDown}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-dlm-action text-dlm-ink transition-colors hover:bg-dlm-bright disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send message"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            {/* A plain link: the chat is mounted outside the router. */}
            <p className="mt-1 text-[0.8125rem] text-dlm-muted">
              AI can be wrong.{" "}
              <a
                href="/privacy/#chat"
                className="inline-flex min-h-11 items-center text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright"
              >
                How your messages are handled
              </a>
            </p>
          </div>
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        // Floats on wide screens; below 1024px design-tokens.css puts it in
        // the page flow, after the footer, with its label showing.
        className="dl-chat-button fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 sm:right-6 z-50 flex h-12 w-12 items-center justify-center gap-2.5 rounded-full border border-dlm-hairline2 bg-dlm-raised text-dlm-bright transition-colors hover:border-dlm-bright"
        aria-label={isOpen ? "Close AI chat" : "Talk to AI"}
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <MessageSquare className="w-5 h-5" />
        )}
        <span className="dl-chat-label sr-only">{isOpen ? "Close AI chat" : "Talk to AI"}</span>
      </button>
    </>
  );
};
