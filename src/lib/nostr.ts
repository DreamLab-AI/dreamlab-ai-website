// Shared Nostr core for the marketing site's two client-side gift-wrap features:
//   - Anonymous contact-form ingress (ADR-041): fire-and-forget publish of a
//     kind-1059 gift wrap to the admin recipient, success gated on the relay OK.
//   - "Talk to AI" agent chat (ADR-042): a NIP-42-authenticated DM session with
//     junkiejarvis, subscribe-before-publish with an application-level keepalive,
//     plus best-effort reply listeners on open relays (the primary relay's
//     recipient-whitelist gate can never admit a reply to the ephemeral session
//     key, so replies are only readable from the agent's open-relay fan-out).
//
// Deliberately dependency-light: only nostr-tools primitives plus a raw
// WebSocket. No NDK (ADR-042 Decision 6). All socket construction flows through
// an injectable factory so jsdom unit tests can drive a scripted fake.
//
// Reference implementations this mirrors:
//   scripts/seed/probes/probe-giftwrap.mjs        (publish + AUTH frames)
//   scripts/seed/probes/probe-agent-bridge-dm.mjs (round-trip unwrap)
//   scripts/seed/test-junkiejarvis.mjs            (AUTH → REQ → EVENT ordering)

import {
  finalizeEvent,
  generateSecretKey,
  getPublicKey,
  verifyEvent,
  type Event,
} from "nostr-tools/pure";
import * as nip17 from "nostr-tools/nip17";
import * as nip44 from "nostr-tools/nip44";

// Kind numbers used on the wire.
const KIND_GIFT_WRAP = 1059;
const KIND_NIP42_AUTH = 22242;

// NIP-44 plaintext ceiling (nostr-bbs-core/src/nip44.rs:52; nostr-tools enforces
// the same bound in its pad()). We guard content length before wrapping so an
// oversize payload fails with a clear message rather than a cryptic pad error.
export const NIP44_MAX_PLAINTEXT = 65535;

// Timing defaults. The keepalive cadence mirrors the agent bridge's own 12 s
// interval (ADR-042 Decision 4) that defeats the relay Durable Object's ~20 s
// idle push-death.
const DEFAULT_PUBLISH_TIMEOUT_MS = 8000;
const CONNECT_TIMEOUT_MS = 10000;
const KEEPALIVE_INTERVAL_MS = 12000;
const SEND_OK_TIMEOUT_MS = 8000;

// Reply-relay listeners (ADR-042 amendment). The primary relay's kind-1059
// admission gate only admits wraps whose recipient is whitelisted, and the
// session's ephemeral pubkey never is — so the agent's reply can never land
// there. The agent publishes every reply to its full relay set (the primary
// plus open public relays), so the session listens for its own inbox on those
// open relays too. Best-effort: a dead reply relay never fails the session.
const REPLY_RELAY_RETRY_MS = 2000;
const REPLY_RELAY_MAX_RETRIES = 3;

// Reply-freshness window. The NIP-59 wrap timestamp is randomised (up to two
// days in the past), but the inner rumor carries the sender's real clock, so
// we can reject replays of old wraps while tolerating modest clock skew.
const REPLY_MAX_SKEW_SEC = 300;

export type WsFactory = (url: string) => WebSocket;

const defaultWsFactory: WsFactory = (url) => new WebSocket(url);

const nowSec = (): number => Math.floor(Date.now() / 1000);

const errMsg = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

const closeQuietly = (ws: WebSocket): void => {
  try {
    ws.close();
  } catch {
    /* already closed / never opened — nothing to do */
  }
};

/** Throw if `content` exceeds the NIP-44 plaintext cap (measured in UTF-8 bytes). */
function assertPlaintextSize(content: string): void {
  const bytes = new TextEncoder().encode(content).length;
  if (bytes > NIP44_MAX_PLAINTEXT) {
    throw new Error(
      `DM content exceeds the NIP-44 plaintext cap (${bytes} > ${NIP44_MAX_PLAINTEXT} bytes).`,
    );
  }
}

export interface EphemeralIdentity {
  sk: Uint8Array;
  pk: string;
}

/**
 * Mint a fresh, unpersisted secp256k1 keypair. Feature A uses one per submission
 * and discards it after the relay OK; feature B uses one per chat session.
 */
export function generateEphemeralIdentity(): EphemeralIdentity {
  const sk = generateSecretKey();
  return { sk, pk: getPublicKey(sk) };
}

export interface ContactSignupParams {
  name?: string;
  email: string;
  hasConsent: boolean;
  source: string;
  pageUrl: string;
}

export interface ContactRumor {
  kind: 14;
  created_at: number;
  content: string;
  tags: string[][];
}

/**
 * Build the unsigned kind-14 rumor body for a contact signup (ADR-041). The
 * content is a human-readable header line (the forum DM view renders content
 * verbatim, so this keeps the admin inbox scannable) followed by a pretty JSON
 * payload. The `["p", recipient]` tag is added later by the wrap helper.
 */
export function buildContactRumor(params: ContactSignupParams): ContactRumor {
  const { name, email, hasConsent, source, pageUrl } = params;
  const trimmedName = name?.trim() ?? "";
  const payload = {
    type: "contact_signup",
    name: trimmedName,
    email,
    has_consent: hasConsent,
    source,
    page_url: pageUrl,
    submitted_at: new Date().toISOString(),
  };
  const header = `New website signup from ${trimmedName || email}`;
  const content = `${header}\n\n${JSON.stringify(payload, null, 2)}`;
  assertPlaintextSize(content);
  return { kind: 14, created_at: nowSec(), content, tags: [] };
}

export interface EnquiryParams {
  name: string;
  email: string;
  /** engagement / project type (Enterprise / SME / KTP, or the desktop select value) */
  engagementType: string;
  /** pre-filled names from the Team screen's /contact?team= link, if any */
  teamMembers?: string;
  message: string;
  hasConsent: boolean;
  source: string;
  pageUrl: string;
}

/**
 * Build the unsigned kind-14 rumor body for a contact-form enquiry, mirroring
 * buildContactRumor. A human-readable header keeps the admin's DM inbox
 * scannable; the pretty JSON payload carries the full submission. Only `.content`
 * is consumed by wrapDm (nip17.wrapEvent re-creates the rumor + p-tag/subject),
 * so this is the single testable place the enquiry payload is shaped.
 */
export function buildEnquiryRumor(params: EnquiryParams): ContactRumor {
  const { name, email, engagementType, teamMembers, message, hasConsent, source, pageUrl } = params;
  const trimmedName = name.trim();
  const trimmedTeam = teamMembers?.trim();
  const payload = {
    type: "contact_enquiry",
    name: trimmedName,
    email: email.trim().toLowerCase(),
    engagement_type: engagementType,
    ...(trimmedTeam ? { team_members: trimmedTeam } : {}),
    message: message.trim(),
    has_consent: hasConsent,
    source,
    page_url: pageUrl,
    submitted_at: new Date().toISOString(),
  };
  const header = `New enquiry from ${trimmedName || email}${engagementType ? ` · ${engagementType}` : ""}`;
  const content = `${header}\n\n${JSON.stringify(payload, null, 2)}`;
  assertPlaintextSize(content);
  return { kind: 14, created_at: nowSec(), content, tags: [] };
}

/**
 * Wrap plaintext as a signed kind-1059 gift wrap addressed to `recipientPk`,
 * exactly as the kit reads it: kind-14 rumor (with `["p", recipient]` and an
 * optional `["subject", …]` tag) → kind-13 seal → kind-1059 wrap. Never uses
 * wrapManyEvents (it self-wraps a copy to the non-whitelisted sender, which the
 * relay rejects — ADR-041 Decision 3).
 */
export function wrapDm(
  rumorContent: string,
  senderSk: Uint8Array,
  recipientPk: string,
  subject?: string,
): Event {
  assertPlaintextSize(rumorContent);
  return nip17.wrapEvent(senderSk, { publicKey: recipientPk }, rumorContent, subject);
}

export interface PublishResult {
  ok: boolean;
  message: string;
}

export interface PublishOptions {
  timeoutMs?: number;
  wsFactory?: WsFactory;
  /**
   * Secret key used to answer the relay's NIP-42 AUTH challenge. Since the kit
   * made AUTH the universal write gate (PRD-010 G4), an unauthenticated EVENT
   * is rejected with `auth-required`; passing the sender's ephemeral key lets
   * the publish complete the round-trip. Anonymity is preserved — the key is
   * minted per submission and discarded, exactly as for the wrap signature.
   */
  authSk?: Uint8Array;
}

/**
 * Publish a gift wrap over a one-shot WebSocket and resolve on the matching
 * relay OK frame. Never rejects: transport failures, OK-false, and timeout all
 * resolve `{ ok: false, message }` so the caller shows a user-visible failure
 * (ADR-041 Decision 4 — success only on relay OK-true). If the relay issues a
 * NIP-42 AUTH challenge and `opts.authSk` is provided, the challenge is
 * answered and the EVENT retried once; without `authSk` AUTH frames are
 * ignored (legacy allowlist-mode behaviour). The socket is always closed.
 */
export function publishGiftWrap(
  relayUrl: string,
  wrap: Event,
  opts: PublishOptions = {},
): Promise<PublishResult> {
  const wsFactory = opts.wsFactory ?? defaultWsFactory;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_PUBLISH_TIMEOUT_MS;

  return new Promise<PublishResult>((resolve) => {
    let ws: WebSocket;
    try {
      ws = wsFactory(relayUrl);
    } catch (err) {
      resolve({ ok: false, message: `Failed to open relay connection: ${errMsg(err)}` });
      return;
    }

    let settled = false;
    const finish = (result: PublishResult): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      closeQuietly(ws);
      resolve(result);
    };

    // Declared after `finish` because the timeout callback invokes it; the
    // closure resolves `timer` lazily and finish only ever runs once the
    // synchronous executor (which sets it) has completed.
    const timer = setTimeout(
      () => finish({ ok: false, message: "Timed out waiting for relay confirmation." }),
      timeoutMs,
    );

    // NIP-42 state: the relay's challenge arrives on its own schedule (usually
    // straight after open), and the write gate rejects an unauthenticated EVENT
    // with `auth-required`. We answer the challenge lazily — only after a
    // rejection — so allowlist-mode relays keep the zero-round-trip fast path.
    let challenge: string | null = null;
    let retried = false;
    let awaitingChallenge = false;

    const sendEvent = (): void => {
      try {
        ws.send(JSON.stringify(["EVENT", wrap]));
      } catch (err) {
        finish({ ok: false, message: `Failed to send event: ${errMsg(err)}` });
      }
    };

    const authAndRetry = (): void => {
      retried = true;
      try {
        const authEvent = finalizeEvent(
          {
            kind: KIND_NIP42_AUTH,
            created_at: nowSec(),
            tags: [
              ["relay", relayUrl],
              ["challenge", challenge as string],
            ],
            content: "",
          },
          opts.authSk as Uint8Array,
        );
        ws.send(JSON.stringify(["AUTH", authEvent]));
      } catch (err) {
        finish({ ok: false, message: `Failed to authenticate: ${errMsg(err)}` });
        return;
      }
      sendEvent();
    };

    ws.onopen = sendEvent;

    ws.onmessage = (evt: MessageEvent) => {
      let frame: unknown;
      try {
        frame = JSON.parse(typeof evt.data === "string" ? evt.data : String(evt.data));
      } catch {
        return;
      }
      if (!Array.isArray(frame)) return;
      if (frame[0] === "AUTH" && typeof frame[1] === "string") {
        challenge = frame[1];
        // A rejection already arrived before the challenge — complete the
        // deferred AUTH round-trip now.
        if (awaitingChallenge && !retried) authAndRetry();
        return;
      }
      if (frame[0] === "OK" && frame[1] === wrap.id) {
        const accepted = Boolean(frame[2]);
        const msg = typeof frame[3] === "string" ? frame[3] : "";
        if (!accepted && /auth-required/i.test(msg) && opts.authSk && !retried) {
          // Answer the challenge with the ephemeral sender key, then retry the
          // EVENT on the same socket (the relay DO preserves message order, so
          // the AUTH is processed before the retried EVENT). If the challenge
          // hasn't arrived yet, defer until it does; the overall timeout still
          // bounds the wait.
          if (challenge) authAndRetry();
          else awaitingChallenge = true;
          return;
        }
        finish({
          ok: accepted,
          message: accepted ? msg || "Accepted by relay." : msg || "Rejected by relay.",
        });
      }
    };

    ws.onerror = () => finish({ ok: false, message: "Relay connection error." });
    ws.onclose = () =>
      finish({ ok: false, message: "Relay connection closed before confirmation." });
  });
}

/**
 * Best-effort second copy of a message, gift-wrapped to the nightly inbox
 * monitor's pubkey (VITE_MONITOR_PUBKEY). The relay's kind-1059 read gate
 * rewrites every REQ to the authenticated viewer's own `#p`, so a monitor can
 * only read wraps addressed to it; hence a co-recipient copy rather than a
 * second look at the admin's. Call this only AFTER the primary publish returned
 * OK-true so a rejected message is never mirrored. It never rejects and never
 * affects what the visitor sees. A no-op when `monitorPk` is empty or equals
 * the primary recipient.
 */
export async function publishMonitorCopy(
  relayUrl: string,
  content: string,
  senderSk: Uint8Array,
  monitorPk: string | undefined,
  primaryRecipientPk: string,
  subject?: string,
  opts: Pick<PublishOptions, "wsFactory" | "timeoutMs"> = {},
): Promise<void> {
  if (!monitorPk || monitorPk === primaryRecipientPk) return;
  try {
    const wrap = wrapDm(content, senderSk, monitorPk, subject);
    await publishGiftWrap(relayUrl, wrap, { ...opts, authSk: senderSk });
  } catch {
    /* monitoring is best-effort — never surface to the visitor */
  }
}

interface UnwrappedRumor {
  pubkey: string;
  kind: number;
  content: string;
  created_at: number;
}

/**
 * Why a gift wrap was refused, named as the forum kit's NIP-59 conformance
 * corpus names it (nostr-rust-forum `contracts/nip59/v1/`), plus `seal-sender`
 * for the optional sender pin and `parse` for a layer that is not JSON.
 */
export type GiftUnwrapCode =
  | "wrap-kind"
  | "wrap-signature"
  | "wrap-decrypt"
  | "seal-kind"
  | "seal-signature"
  | "seal-sender"
  | "seal-decrypt"
  | "rumor-kind"
  | "author-mismatch"
  | "parse";

/** A refused gift wrap. The message never quotes decrypted bytes. */
export class GiftUnwrapError extends Error {
  constructor(
    readonly code: GiftUnwrapCode,
    message: string,
  ) {
    super(message);
    this.name = "GiftUnwrapError";
  }
}

/** NIP-17 direct message, the only rumor kind a DM reader accepts. */
const KIND_DM_RUMOR = 14;

function decryptLayer(
  payload: string,
  recipientSk: Uint8Array,
  peerPk: string,
  code: "wrap-decrypt" | "seal-decrypt",
): Record<string, unknown> {
  let plaintext: string;
  try {
    plaintext = nip44.decrypt(payload, nip44.getConversationKey(recipientSk, peerPk));
  } catch {
    throw new GiftUnwrapError(code, `The ${code === "wrap-decrypt" ? "gift wrap" : "seal"} layer does not decrypt.`);
  }
  try {
    const parsed: unknown = JSON.parse(plaintext);
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
  } catch {
    /* fall through */
  }
  throw new GiftUnwrapError("parse", "A decrypted layer is not a JSON event.");
}

/**
 * Unwrap a kind-1059 gift wrap with full sender verification, in the order and
 * with the checks of the forum kit's `unwrap_gift_kind` (nostr-bbs-core
 * gift_wrap.rs). nostr-tools' nip59.unwrapEvent verifies no signature and never
 * binds the (unsigned) rumor's pubkey to the (signed) seal, so a forged wrap
 * could impersonate any sender. This helper:
 *   1. requires a kind-1059 wrap whose own id and signature verify
 *   2. decrypts the wrap to a kind-13 seal and verifies the seal's signature
 *      (the only layer the sender signs)
 *   3. optionally pins the seal signer to `expectedSenderPk`
 *   4. decrypts the seal to the rumor, requires kind 14 (a NIP-17 message:
 *      reactions, deletions and application rumors are not replies), and
 *      requires rumor.pubkey === seal.pubkey
 * No layer is refused for its created_at: NIP-59 back-dates the wrap and the
 * seal, so only the rumor's timestamp means anything, and the caller judges it.
 * Throws a GiftUnwrapError on any violation; callers treat a throw as "not a
 * genuine reply". Held to the kit's vectors by nip59-conformance.test.ts.
 */
export function unwrapVerifiedDm(
  wrap: Event,
  recipientSk: Uint8Array,
  expectedSenderPk?: string,
): UnwrappedRumor {
  if (wrap.kind !== KIND_GIFT_WRAP) throw new GiftUnwrapError("wrap-kind", "Not a kind-1059 gift wrap.");
  if (!verifyEvent(wrap)) throw new GiftUnwrapError("wrap-signature", "Gift wrap signature is invalid.");
  const seal = decryptLayer(wrap.content, recipientSk, wrap.pubkey, "wrap-decrypt") as unknown as Event;
  if (seal.kind !== 13) throw new GiftUnwrapError("seal-kind", "Inner event is not a kind-13 seal.");
  if (!verifyEvent(seal)) throw new GiftUnwrapError("seal-signature", "Seal signature is invalid.");
  if (expectedSenderPk && seal.pubkey !== expectedSenderPk) {
    throw new GiftUnwrapError("seal-sender", "Seal is not signed by the expected sender.");
  }
  const rumor = decryptLayer(seal.content, recipientSk, seal.pubkey, "seal-decrypt") as unknown as UnwrappedRumor;
  if (rumor.kind !== KIND_DM_RUMOR) throw new GiftUnwrapError("rumor-kind", "Rumor is not a kind-14 direct message.");
  if (rumor.pubkey !== seal.pubkey) {
    throw new GiftUnwrapError("author-mismatch", "Rumor author does not match the seal signer.");
  }
  if (typeof rumor.content !== "string" || typeof rumor.created_at !== "number") {
    throw new GiftUnwrapError("parse", "Rumor has no content or timestamp.");
  }
  return rumor;
}

export interface DmSessionOptions {
  wsFactory?: WsFactory;
  onReply: (plaintext: string) => void;
  onError?: (err: string) => void;
  /**
   * Open relays to also watch for the session's kind-1059 inbox. The agent's
   * reply cannot pass the primary relay's recipient-whitelist gate (the
   * session key is ephemeral), so it is only ever readable from these.
   */
  replyRelays?: string[];
  /**
   * Pin replies to a single sender pubkey (the agent). When set, a delivered
   * reply must arrive in a wrap whose signed kind-13 seal was authored by this
   * key — anything else (forged rumor pubkey, third-party wrap addressed to
   * the session key on an open relay) is silently dropped. Strongly
   * recommended: the open reply relays accept wraps from anyone.
   */
  expectedSenderPk?: string;
  /**
   * Called when an inbound wrap is REJECTED rather than delivered, with the
   * reason. Rejection is intentionally silent to the user (a dropped forgery
   * must not become a visible message), but it is not silent to the
   * application: without this hook a wrong-sender drop is indistinguishable
   * from no traffic at all, and the sender pin cannot be tested or observed.
   */
  onRejectedReply?: (reason: ReplyRejection, event: Event) => void;
  /**
   * Called as the reply-relay channel's health changes. The reply relays are
   * the ONLY path by which an answer can reach this session (ADR-2008), so
   * their collective failure means replies are structurally unreachable — a
   * fact the UI must be able to tell the user rather than showing a spinner
   * until the timeout.
   */
  onReplyChannelStatus?: (status: ReplyChannelStatus) => void;
  /**
   * Nightly inbox monitor's pubkey. When set, each accepted question is also
   * gift-wrapped to it (publishMonitorCopy) so incoming chat is visible to the
   * monitor despite the relay's own-`#p` read gate.
   */
  monitorPk?: string;
}

/** Why an inbound wrap was not delivered as a reply. */
export type ReplyRejection =
  | "duplicate"
  | "unwrap-failed"
  | "self-authored"
  | "stale";

export interface ReplyChannelStatus {
  /** Reply relays currently subscribed and serving. */
  healthy: string[];
  /** Reply relays that exhausted their retry budget and were given up on. */
  exhausted: string[];
  /**
   * True when every configured reply relay is exhausted: no path remains for
   * an answer to arrive, so a pending turn will only ever time out.
   */
  allDown: boolean;
}

interface PendingSend {
  resolve: () => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * A warm DM session for the agent chat (ADR-042). Lifecycle: connect() opens the
 * socket, answers the relay's NIP-42 AUTH challenge with the session key, issues
 * a REQ for the session's own kind-1059 inbox, and resolves only once the
 * subscription is active (EOSE). Subscribe-before-publish is mandatory because
 * re-REQ does not restore live delivery on this relay. An application-level
 * keepalive (fresh sub id each tick) keeps the Durable Object pushing. Sends are
 * serialised by the caller; each sendQuestion awaits its own relay OK.
 */
export class DmSession {
  private readonly wsFactory: WsFactory;
  private readonly onReply: (plaintext: string) => void;
  private readonly onError: (err: string) => void;

  private ws: WebSocket | null = null;
  private closed = false;
  private reqSent = false;

  private readonly subId = "inbox";
  private connectSettled = false;
  private connectResolve: (() => void) | null = null;
  private connectReject: ((err: Error) => void) | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;

  private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
  private keepaliveSeq = 0;

  private readonly pendingOk = new Map<string, PendingSend>();
  // Plaintext + recipient of in-flight questions, keyed by wrap id, so the
  // monitor copy can be sent once (and only if) the relay accepts the original.
  private readonly pendingText = new Map<string, string>();
  private readonly pendingRecipient = new Map<string, string>();

  private readonly replyRelays: string[];
  private readonly replySockets = new Map<string, WebSocket>();
  private readonly replyRetryTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly replyRetries = new Map<string, number>();
  // Health of the reply channel. A relay enters `healthy` on EOSE (its
  // subscription is live) and `exhausted` when it burns its retry budget.
  private readonly replyHealthy = new Set<string>();
  private readonly replyExhausted = new Set<string>();
  // The agent signs one wrap and fans it out to every relay it knows, so the
  // same event id can arrive on several sockets (and again as stored history
  // after a listener reconnects). The first copy that VERIFIES wins: an id is
  // remembered only after its wrap passed the verified unwrap, because the id
  // is just a claim until then, and a forged copy carrying the genuine id must
  // not suppress the genuine reply. Bounded (oldest forgotten first) so an
  // open relay cannot grow it without limit.
  private readonly seenWrapIds = new Set<string>();

  private readonly expectedSenderPk?: string;
  private readonly monitorPk?: string;
  private readonly onRejectedReply: (reason: ReplyRejection, event: Event) => void;
  private readonly onReplyChannelStatus: (status: ReplyChannelStatus) => void;
  // Freshness floor for replies: rumors authored before the session existed
  // (minus skew tolerance) are replays of old traffic, not answers to us.
  private readonly startedAtSec = nowSec();

  constructor(
    private readonly relayUrl: string,
    private readonly identity: EphemeralIdentity,
    opts: DmSessionOptions,
  ) {
    this.wsFactory = opts.wsFactory ?? defaultWsFactory;
    this.onReply = opts.onReply;
    this.onError = opts.onError ?? (() => {});
    this.replyRelays = [...new Set(opts.replyRelays ?? [])].filter(
      (url) => url && url !== this.relayUrl,
    );
    this.expectedSenderPk = opts.expectedSenderPk;
    this.monitorPk = opts.monitorPk;
    this.onRejectedReply =opts.onRejectedReply ?? (() => {});
    this.onReplyChannelStatus = opts.onReplyChannelStatus ?? (() => {});
  }

  /** Current reply-channel health (see ReplyChannelStatus). */
  replyChannelStatus(): ReplyChannelStatus {
    return {
      healthy: [...this.replyHealthy],
      exhausted: [...this.replyExhausted],
      allDown:
        this.replyRelays.length > 0 && this.replyExhausted.size === this.replyRelays.length,
    };
  }

  private emitReplyChannelStatus(): void {
    this.onReplyChannelStatus(this.replyChannelStatus());
  }

  connect(): Promise<void> {
    if (this.closed) return Promise.reject(new Error("Session already closed."));
    return new Promise<void>((resolve, reject) => {
      this.connectResolve = resolve;
      this.connectReject = reject;

      let ws: WebSocket;
      try {
        ws = this.wsFactory(this.relayUrl);
      } catch (err) {
        this.settleConnect(false, new Error(`Failed to open relay connection: ${errMsg(err)}`));
        return;
      }
      this.ws = ws;

      // Reply listeners are best-effort and never gate connect(): kind-1059 is
      // a stored kind and the inbox REQ carries no `since`, so even a listener
      // that connects after the question was answered replays the reply from
      // the relay's history.
      for (const url of this.replyRelays) {
        this.openReplyListener(url);
      }

      this.connectTimer = setTimeout(() => {
        this.settleConnect(false, new Error("Timed out establishing relay subscription."));
        this.close();
      }, CONNECT_TIMEOUT_MS);

      // No REQ on open: kind-1059 reads are AUTH-gated, so we wait for the
      // relay's AUTH challenge, answer it, then subscribe.
      ws.onopen = () => {};
      ws.onmessage = (evt: MessageEvent) => this.handleMessage(evt.data);
      ws.onerror = () => {
        this.onError("Relay connection error.");
        this.settleConnect(false, new Error("Relay connection error."));
        this.close();
      };
      ws.onclose = () => {
        if (this.closed) return;
        this.settleConnect(false, new Error("Relay connection closed before subscription was active."));
        this.close();
      };
    });
  }

  sendQuestion(text: string, recipientPk: string): Promise<void> {
    if (this.closed || !this.ws) {
      return Promise.reject(new Error("Session is not connected."));
    }
    let wrap: Event;
    try {
      wrap = wrapDm(text, this.identity.sk, recipientPk);
    } catch (err) {
      return Promise.reject(err instanceof Error ? err : new Error(errMsg(err)));
    }

    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingOk.delete(wrap.id);
        this.pendingText.delete(wrap.id);
        this.pendingRecipient.delete(wrap.id);
        reject(new Error("Timed out waiting for the relay to accept the message."));
      }, SEND_OK_TIMEOUT_MS);
      this.pendingOk.set(wrap.id, { resolve, reject, timer });
      if (this.monitorPk) {
        this.pendingText.set(wrap.id, text);
        this.pendingRecipient.set(wrap.id, recipientPk);
      }
      try {
        this.ws!.send(JSON.stringify(["EVENT", wrap]));
      } catch (err) {
        clearTimeout(timer);
        this.pendingOk.delete(wrap.id);
        this.pendingText.delete(wrap.id);
        this.pendingRecipient.delete(wrap.id);
        reject(new Error(`Failed to send message: ${errMsg(err)}`));
      }
    });
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.keepaliveTimer) {
      clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
    this.failPending("Session closed.");
    this.settleConnect(false, new Error("Session closed."));
    if (this.ws) {
      closeQuietly(this.ws);
      this.ws = null;
    }
    for (const timer of this.replyRetryTimers.values()) {
      clearTimeout(timer);
    }
    this.replyRetryTimers.clear();
    // closeQuietly triggers each socket's onclose, which mutates replySockets;
    // iterate a snapshot.
    for (const socket of Array.from(this.replySockets.values())) {
      closeQuietly(socket);
    }
    this.replySockets.clear();
  }

  private handleMessage(data: unknown): void {
    let frame: unknown;
    try {
      frame = JSON.parse(typeof data === "string" ? data : String(data));
    } catch {
      return;
    }
    if (!Array.isArray(frame) || frame.length === 0) return;

    switch (frame[0]) {
      case "AUTH": {
        const challenge = frame[1];
        if (typeof challenge !== "string" || !this.ws) return;
        const authEvent = finalizeEvent(
          {
            kind: KIND_NIP42_AUTH,
            created_at: nowSec(),
            tags: [
              ["relay", this.relayUrl],
              ["challenge", challenge],
            ],
            content: "",
          },
          this.identity.sk,
        );
        this.sendRaw(["AUTH", authEvent]);
        // Subscribe to our own inbox once, on the SAME socket, immediately after
        // AUTH (message order is preserved by the relay Durable Object).
        if (!this.reqSent) {
          this.reqSent = true;
          this.sendRaw([
            "REQ",
            this.subId,
            { kinds: [KIND_GIFT_WRAP], "#p": [this.identity.pk] },
          ]);
        }
        break;
      }
      case "EOSE": {
        if (frame[1] === this.subId && !this.connectSettled) {
          this.settleConnect(true);
          this.startKeepalive();
        }
        break;
      }
      case "EVENT": {
        if (frame[1] !== this.subId) return; // keepalive subs use limit:0 → no events
        const event = frame[2] as Event | undefined;
        if (!event || event.kind !== KIND_GIFT_WRAP) return;
        this.deliverReply(event);
        break;
      }
      case "OK": {
        const id = frame[1];
        if (typeof id !== "string") return;
        const pending = this.pendingOk.get(id);
        if (!pending) return;
        this.pendingOk.delete(id);
        clearTimeout(pending.timer);
        if (frame[2]) {
          pending.resolve();
          if (this.pendingText.has(id)) {
            // Mirror only questions the primary relay accepted.
            void publishMonitorCopy(
              this.relayUrl,
              this.pendingText.get(id) as string,
              this.identity.sk,
              this.monitorPk,
              this.pendingRecipient.get(id) as string,
              undefined,
              { wsFactory: this.wsFactory },
            );
          }
          this.pendingText.delete(id);
          this.pendingRecipient.delete(id);
        } else {
          const msg = typeof frame[3] === "string" ? frame[3] : "";
          pending.reject(new Error(msg || "Relay rejected the message."));
          this.pendingText.delete(id);
          this.pendingRecipient.delete(id);
        }
        break;
      }
      case "CLOSED": {
        if (frame[1] === this.subId) {
          const msg = typeof frame[2] === "string" ? frame[2] : "Subscription closed by relay.";
          this.onError(msg);
          this.settleConnect(false, new Error(msg));
        }
        break;
      }
      default:
        break;
    }
  }

  /**
   * How many verified wrap ids a session remembers for de-duplication.
   *
   * Once more than this many verified wraps have arrived, the oldest id is
   * forgotten and a relay could deliver that genuine, agent-signed reply again
   * (review 2026-12-21). That would be more than a duplicate line: the deployed
   * agent does not echo the request id, so a replayed uncorrelated reply
   * settles the oldest pending turn (`TurnRegistry.settleUncorrelated`) with
   * the old answer. It is not reachable today, so the limit stays a plain
   * count: only wraps that pass the verified unwrap, including the pin to the
   * agent's key, are remembered, so evicting one takes 256 more genuine agent
   * replies to this session's own key; the key lives only as long as one
   * `DmSession`, and the chat closes a session within
   * `MAX_TURNS_PER_SESSION` (12) turns (`AIChatFab.tsx`). Revisit (bound by
   * time as well, or key by sender) if that budget grows towards this limit,
   * the agent starts sending many messages per turn, or a session runs without
   * a sender pin (then any key can write replies, and replay is moot).
   */
  static readonly SEEN_WRAP_LIMIT = 256;

  /** Number of wrap ids currently remembered (for tests and diagnostics). */
  seenWrapCount(): number {
    return this.seenWrapIds.size;
  }

  private rememberWrap(id: string): void {
    this.seenWrapIds.add(id);
    while (this.seenWrapIds.size > DmSession.SEEN_WRAP_LIMIT) {
      const oldest = this.seenWrapIds.values().next().value as string;
      this.seenWrapIds.delete(oldest);
    }
  }

  private deliverReply(event: Event): void {
    if (this.seenWrapIds.has(event.id)) {
      // Only verified wraps are remembered. A copy whose own id and signature
      // check is the same signed wrap from another relay; one that does not is
      // a forgery reusing the id, and is reported as such.
      this.onRejectedReply(verifyEvent(event) ? "duplicate" : "unwrap-failed", event);
      return;
    }
    let rumor: UnwrappedRumor;
    try {
      // Verified unwrap: signed seal, sender pin (when configured), and
      // seal↔rumor author binding. A wrap that fails any check is not a
      // genuine agent reply and is dropped without ever reaching the UI —
      // but the drop is reported so a spoofing attempt is observable.
      rumor = unwrapVerifiedDm(event, this.identity.sk, this.expectedSenderPk);
    } catch {
      this.onRejectedReply("unwrap-failed", event);
      return; // not addressed to us, undecryptable, wrong sender, or forged
    }
    // Verified: the id now names this signed wrap, so later copies of it are
    // duplicates (whatever happens to the rumor below).
    this.rememberWrap(event.id);
    if (rumor.pubkey === this.identity.pk) {
      this.onRejectedReply("self-authored", event);
      return;
    }
    // Replay guard: the session key is fresh per session, but open reply
    // relays serve history to anyone — reject rumors older than the session.
    if (rumor.created_at < this.startedAtSec - REPLY_MAX_SKEW_SEC) {
      this.onRejectedReply("stale", event);
      return;
    }
    this.onReply(rumor.content);
  }

  /**
   * Open a best-effort read-only listener on an open relay for the session's
   * own kind-1059 inbox. Public relays serve this REQ without NIP-42, so we
   * subscribe on open; if a relay does challenge, we answer with the session
   * key and re-issue the REQ so it is evaluated post-AUTH. Failures retry a
   * few times, then give up silently — the session itself stays usable.
   */
  private openReplyListener(url: string): void {
    if (this.closed) return;
    let ws: WebSocket;
    try {
      ws = this.wsFactory(url);
    } catch {
      this.scheduleReplyRetry(url);
      return;
    }
    this.replySockets.set(url, ws);

    const subscribe = (): void => {
      try {
        ws.send(
          JSON.stringify(["REQ", this.subId, { kinds: [KIND_GIFT_WRAP], "#p": [this.identity.pk] }]),
        );
      } catch {
        /* send failed — the socket's onclose handles the retry */
      }
    };

    ws.onopen = subscribe;
    ws.onmessage = (evt: MessageEvent) => {
      let frame: unknown;
      try {
        frame = JSON.parse(typeof evt.data === "string" ? evt.data : String(evt.data));
      } catch {
        return;
      }
      if (!Array.isArray(frame) || frame.length === 0) return;
      if (frame[0] === "EVENT" && frame[1] === this.subId) {
        const event = frame[2] as Event | undefined;
        if (event && event.kind === KIND_GIFT_WRAP) this.deliverReply(event);
      } else if (frame[0] === "EOSE" && frame[1] === this.subId) {
        // The subscription is live on this relay. Mark it healthy and RESET its
        // retry budget: a long session may flap several times, and a relay that
        // recovers must not stay permanently written off because of failures
        // that happened minutes ago.
        this.replyRetries.set(url, 0);
        this.replyExhausted.delete(url);
        if (!this.replyHealthy.has(url)) {
          this.replyHealthy.add(url);
          this.emitReplyChannelStatus();
        }
      } else if (frame[0] === "AUTH" && typeof frame[1] === "string") {
        const authEvent = finalizeEvent(
          {
            kind: KIND_NIP42_AUTH,
            created_at: nowSec(),
            tags: [
              ["relay", url],
              ["challenge", frame[1]],
            ],
            content: "",
          },
          this.identity.sk,
        );
        try {
          ws.send(JSON.stringify(["AUTH", authEvent]));
        } catch {
          return;
        }
        subscribe();
      }
    };
    ws.onerror = () => {
      /* onclose follows a fatal error; retry is handled there */
    };
    ws.onclose = () => {
      this.replySockets.delete(url);
      if (this.replyHealthy.delete(url)) this.emitReplyChannelStatus();
      this.scheduleReplyRetry(url);
    };
  }

  private scheduleReplyRetry(url: string): void {
    if (this.closed || this.replyRetryTimers.has(url)) return;
    const attempts = this.replyRetries.get(url) ?? 0;
    if (attempts >= REPLY_RELAY_MAX_RETRIES) {
      // Budget spent. Record it rather than giving up silently: if every reply
      // relay lands here, no answer can reach this session at all and the
      // caller needs to say so instead of spinning until the timeout.
      if (!this.replyExhausted.has(url)) {
        this.replyExhausted.add(url);
        this.emitReplyChannelStatus();
      }
      return;
    }
    this.replyRetries.set(url, attempts + 1);
    const timer = setTimeout(() => {
      this.replyRetryTimers.delete(url);
      this.openReplyListener(url);
    }, REPLY_RELAY_RETRY_MS);
    this.replyRetryTimers.set(url, timer);
  }

  private startKeepalive(): void {
    if (this.keepaliveTimer || this.closed) return;
    this.keepaliveTimer = setInterval(() => {
      if (this.closed || !this.ws) return;
      // Fresh sub id each tick: the relay does not reliably restore live
      // delivery on re-REQ of an existing subscription, so we never re-REQ the
      // main subscription id.
      const subId = `ka:${++this.keepaliveSeq}`;
      this.sendRaw(["REQ", subId, { kinds: [KIND_GIFT_WRAP], "#p": [this.identity.pk], limit: 0 }]);
      this.sendRaw(["CLOSE", subId]);
    }, KEEPALIVE_INTERVAL_MS);
  }

  private sendRaw(frame: unknown[]): void {
    if (!this.ws) return;
    try {
      this.ws.send(JSON.stringify(frame));
    } catch (err) {
      this.onError(`Failed to send to relay: ${errMsg(err)}`);
    }
  }

  private settleConnect(ok: boolean, err?: Error): void {
    if (this.connectSettled) return;
    this.connectSettled = true;
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    const resolveFn = this.connectResolve;
    const rejectFn = this.connectReject;
    this.connectResolve = null;
    this.connectReject = null;
    if (ok) {
      resolveFn?.();
    } else {
      rejectFn?.(err ?? new Error("Failed to connect."));
    }
  }

  private failPending(reason: string): void {
    for (const pending of this.pendingOk.values()) {
      clearTimeout(pending.timer);
      pending.reject(new Error(reason));
    }
    this.pendingOk.clear();
    this.pendingText.clear();
    this.pendingRecipient.clear();
  }
}
