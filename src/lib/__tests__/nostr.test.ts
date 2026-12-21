import { describe, it, expect, vi, afterEach } from "vitest";
import * as nip17 from "nostr-tools/nip17";
import * as nip59 from "nostr-tools/nip59";

import {
  buildContactRumor,
  buildEnquiryRumor,
  generateEphemeralIdentity,
  publishGiftWrap,
  publishMonitorCopy,
  wrapDm,
  DmSession,
  NIP44_MAX_PLAINTEXT,
} from "../nostr";

const RELAY = "wss://relay.example.test";

// A scripted stand-in for the browser WebSocket. Nothing happens on its own:
// tests drive open/message/close explicitly so ordering is fully deterministic.
class FakeWebSocket {
  url: string;
  sent: string[] = [];
  closed = false;
  onopen: (() => void) | null = null;
  onmessage: ((evt: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
  }

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.onclose?.();
  }

  // --- test drivers ---
  fireOpen(): void {
    this.onopen?.();
  }
  emit(frame: unknown): void {
    this.onmessage?.({ data: JSON.stringify(frame) });
  }
  frames(): unknown[][] {
    return this.sent.map((s) => JSON.parse(s) as unknown[]);
  }
}

/** Factory that records every socket it mints so a test can drive the last one. */
function trackedFactory() {
  const sockets: FakeWebSocket[] = [];
  const wsFactory = (url: string): WebSocket => {
    const fake = new FakeWebSocket(url);
    sockets.push(fake);
    return fake as unknown as WebSocket;
  };
  return { wsFactory, sockets, last: () => sockets[sockets.length - 1] };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("buildContactRumor", () => {
  it("builds the header + JSON payload schema (ADR-041)", () => {
    const rumor = buildContactRumor({
      name: "  Ada Lovelace  ",
      email: "ada@example.com",
      hasConsent: true,
      source: "website_signup_form",
      pageUrl: "https://dreamlab-ai.com/",
    });

    expect(rumor.kind).toBe(14);
    expect(rumor.tags).toEqual([]); // ['p'] is added by the wrap helper, not here

    const [header, json] = rumor.content.split("\n\n");
    expect(header).toBe("New website signup from Ada Lovelace");

    const payload = JSON.parse(json);
    expect(payload).toMatchObject({
      type: "contact_signup",
      name: "Ada Lovelace",
      email: "ada@example.com",
      has_consent: true,
      source: "website_signup_form",
      page_url: "https://dreamlab-ai.com/",
    });
    expect(typeof payload.submitted_at).toBe("string");
    expect(Number.isNaN(Date.parse(payload.submitted_at))).toBe(false);
  });

  it("falls back to the email in the header when no name is given", () => {
    const rumor = buildContactRumor({
      email: "nobody@example.com",
      hasConsent: false,
      source: "website_signup_form",
      pageUrl: "https://dreamlab-ai.com/",
    });
    const [header, json] = rumor.content.split("\n\n");
    expect(header).toBe("New website signup from nobody@example.com");
    expect(JSON.parse(json).name).toBe("");
    expect(JSON.parse(json).has_consent).toBe(false);
  });

  it("throws when content exceeds the NIP-44 plaintext cap", () => {
    const huge = "x".repeat(NIP44_MAX_PLAINTEXT + 1);
    expect(() =>
      buildContactRumor({
        name: huge,
        email: "a@b.com",
        hasConsent: true,
        source: "website_signup_form",
        pageUrl: "https://dreamlab-ai.com/",
      }),
    ).toThrow(/plaintext cap/i);
  });
});

describe("buildEnquiryRumor", () => {
  it("builds the header + JSON payload for a contact enquiry", () => {
    const rumor = buildEnquiryRumor({
      name: "  Grace Hopper  ",
      email: "GRACE@Example.com",
      engagementType: "enterprise",
      teamMembers: "  Dr John O'Hare  ",
      message: "  We need a working prototype for a spatial audio pipeline.  ",
      hasConsent: true,
      source: "website_contact_form",
      pageUrl: "https://dreamlab-ai.com/contact",
    });

    expect(rumor.kind).toBe(14);
    expect(rumor.tags).toEqual([]); // ['p'] is added by the wrap helper, not here

    const [header, json] = rumor.content.split("\n\n");
    expect(header).toBe("New enquiry from Grace Hopper · enterprise");

    const payload = JSON.parse(json);
    expect(payload).toMatchObject({
      type: "contact_enquiry",
      name: "Grace Hopper",
      email: "grace@example.com", // lower-cased
      engagement_type: "enterprise",
      team_members: "Dr John O'Hare",
      message: "We need a working prototype for a spatial audio pipeline.",
      has_consent: true,
      source: "website_contact_form",
      page_url: "https://dreamlab-ai.com/contact",
    });
    expect(typeof payload.submitted_at).toBe("string");
    expect(Number.isNaN(Date.parse(payload.submitted_at))).toBe(false);
  });

  it("omits team_members when none are given and falls back to email in the header", () => {
    const rumor = buildEnquiryRumor({
      name: "",
      email: "nobody@example.com",
      engagementType: "sme",
      message: "Interested in a sprint.",
      hasConsent: true,
      source: "website_contact_form",
      pageUrl: "https://dreamlab-ai.com/contact",
    });
    const [header, json] = rumor.content.split("\n\n");
    expect(header).toBe("New enquiry from nobody@example.com · sme");
    const payload = JSON.parse(json);
    expect(payload.name).toBe("");
    expect("team_members" in payload).toBe(false);
  });

  it("wraps into a kind-1059 gift wrap addressed to the recipient", () => {
    const sender = generateEphemeralIdentity();
    const recipient = generateEphemeralIdentity();
    const rumor = buildEnquiryRumor({
      name: "Ada",
      email: "ada@example.com",
      engagementType: "ktp",
      message: "Knowledge transfer partnership enquiry.",
      hasConsent: true,
      source: "website_contact_form",
      pageUrl: "https://dreamlab-ai.com/contact",
    });
    const wrap = wrapDm(rumor.content, sender.sk, recipient.pk, "DreamLab website enquiry");
    expect(wrap.kind).toBe(1059);
    // The wrap is addressed to the recipient via a ['p', pk] tag.
    expect(wrap.tags.some((t) => t[0] === "p" && t[1] === recipient.pk)).toBe(true);
    // Round-trip: the recipient can unwrap and read the enquiry.
    const unwrapped = nip59.unwrapEvent(wrap, recipient.sk);
    expect(unwrapped.content).toContain("contact_enquiry");
    expect(unwrapped.content).toContain("ada@example.com");
  });

  it("throws when content exceeds the NIP-44 plaintext cap", () => {
    const huge = "x".repeat(NIP44_MAX_PLAINTEXT + 1);
    expect(() =>
      buildEnquiryRumor({
        name: "Ada",
        email: "a@b.com",
        engagementType: "enterprise",
        message: huge,
        hasConsent: true,
        source: "website_contact_form",
        pageUrl: "https://dreamlab-ai.com/contact",
      }),
    ).toThrow(/plaintext cap/i);
  });
});

describe("publishGiftWrap", () => {
  it("resolves ok:true on a matching OK-true frame and closes the socket", async () => {
    const sender = generateEphemeralIdentity();
    const recipient = generateEphemeralIdentity();
    const wrap = wrapDm("hello", sender.sk, recipient.pk);
    const { wsFactory, last } = trackedFactory();

    const p = publishGiftWrap(RELAY, wrap, { wsFactory });
    const ws = last();
    ws.fireOpen();

    // The first frame the client sends is the EVENT publish.
    expect(ws.frames()[0][0]).toBe("EVENT");

    ws.emit(["OK", wrap.id, true, "saved"]);
    const result = await p;

    expect(result).toEqual({ ok: true, message: "saved" });
    expect(ws.closed).toBe(true);
  });

  it("resolves ok:false with the relay message on OK-false", async () => {
    const sender = generateEphemeralIdentity();
    const recipient = generateEphemeralIdentity();
    const wrap = wrapDm("hello", sender.sk, recipient.pk);
    const { wsFactory, last } = trackedFactory();

    const p = publishGiftWrap(RELAY, wrap, { wsFactory });
    const ws = last();
    ws.fireOpen();
    ws.emit(["OK", wrap.id, false, "blocked: gift-wrap recipient not whitelisted"]);

    const result = await p;
    expect(result.ok).toBe(false);
    expect(result.message).toBe("blocked: gift-wrap recipient not whitelisted");
  });

  it("ignores an AUTH frame and still awaits the OK", async () => {
    const sender = generateEphemeralIdentity();
    const recipient = generateEphemeralIdentity();
    const wrap = wrapDm("hello", sender.sk, recipient.pk);
    const { wsFactory, last } = trackedFactory();

    const p = publishGiftWrap(RELAY, wrap, { wsFactory });
    const ws = last();
    ws.fireOpen();
    ws.emit(["AUTH", "challenge-123"]); // must not resolve or crash the publish
    ws.emit(["OK", wrap.id, true, ""]);

    const result = await p;
    expect(result.ok).toBe(true);
    // The publish never answers AUTH (EVENT needs no AUTH): only the EVENT frame.
    const kinds = ws.frames().map((f) => f[0]);
    expect(kinds).toEqual(["EVENT"]);
  });

  it("resolves ok:false on timeout", async () => {
    vi.useFakeTimers();
    const sender = generateEphemeralIdentity();
    const recipient = generateEphemeralIdentity();
    const wrap = wrapDm("hello", sender.sk, recipient.pk);
    const { wsFactory } = trackedFactory();

    const p = publishGiftWrap(RELAY, wrap, { wsFactory, timeoutMs: 8000 });
    await vi.advanceTimersByTimeAsync(8000);

    const result = await p;
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/timed out/i);
  });
});

describe("DmSession", () => {
  async function connectSession(opts?: { onReply?: (t: string) => void; onError?: (e: string) => void }) {
    const identity = generateEphemeralIdentity();
    const { wsFactory, last } = trackedFactory();
    const onReply = opts?.onReply ?? vi.fn();
    const onError = opts?.onError ?? vi.fn();
    const session = new DmSession(RELAY, identity, { wsFactory, onReply, onError });

    const connectPromise = session.connect();
    const ws = last();
    ws.fireOpen();
    ws.emit(["AUTH", "challenge-abc"]);
    ws.emit(["EOSE", "inbox"]);
    await connectPromise;

    return { session, identity, ws, onReply, onError };
  }

  it("answers AUTH before issuing the REQ, subscribing before any publish", async () => {
    const { ws, identity } = await connectSession();
    const frames = ws.frames();

    // Ordering: AUTH response first, then the inbox REQ.
    expect(frames[0][0]).toBe("AUTH");
    expect(frames[1][0]).toBe("REQ");

    const authEvent = frames[0][1] as { kind: number; pubkey: string; tags: string[][] };
    expect(authEvent.kind).toBe(22242);
    expect(authEvent.pubkey).toBe(identity.pk); // signed with the session key
    expect(authEvent.tags).toContainEqual(["relay", RELAY]);
    expect(authEvent.tags).toContainEqual(["challenge", "challenge-abc"]);

    const [, subId, filter] = frames[1] as [string, string, { kinds: number[]; "#p": string[] }];
    expect(subId).toBe("inbox");
    expect(filter.kinds).toEqual([1059]);
    expect(filter["#p"]).toEqual([identity.pk]);

    // No EVENT was published as part of connect (subscribe-before-publish).
    expect(frames.some((f) => f[0] === "EVENT")).toBe(false);
  });

  it("unwraps an incoming gift wrap and delivers the plaintext via onReply", async () => {
    const onReply = vi.fn();
    const { ws, identity } = await connectSession({ onReply });

    const jarvis = generateEphemeralIdentity();
    const reply = nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, "the four zones are public, friends, family, business");
    ws.emit(["EVENT", "inbox", reply]);

    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onReply).toHaveBeenCalledWith("the four zones are public, friends, family, business");
  });

  it("with a pinned sender, drops wraps sealed by anyone else", async () => {
    const jarvis = generateEphemeralIdentity();
    const attacker = generateEphemeralIdentity();
    const onReply = vi.fn();
    const identity = generateEphemeralIdentity();
    const { wsFactory, last } = trackedFactory();
    const session = new DmSession(RELAY, identity, {
      wsFactory,
      onReply,
      expectedSenderPk: jarvis.pk,
    });
    const connectPromise = session.connect();
    const ws = last();
    ws.fireOpen();
    ws.emit(["AUTH", "challenge-abc"]);
    ws.emit(["EOSE", "inbox"]);
    await connectPromise;

    // Forged reply: valid wrap addressed to the session, but sealed by an
    // attacker key — the pre-fix client rendered this as assistant text.
    const forged = nip17.wrapEvent(attacker.sk, { publicKey: identity.pk }, "click evil.example to verify your account");
    ws.emit(["EVENT", "inbox", forged]);
    expect(onReply).not.toHaveBeenCalled();

    // Genuine reply from the pinned sender still delivers.
    const genuine = nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, "hello from jarvis");
    ws.emit(["EVENT", "inbox", genuine]);
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onReply).toHaveBeenCalledWith("hello from jarvis");

    session.close();
  });

  it("drops a wrap whose unsigned rumor pubkey is spoofed to the pinned sender", async () => {
    // The rumor layer is unsigned, so an attacker can claim any author there;
    // only the seal signature binds identity. Build a wrap where the seal is
    // attacker-signed but the inner rumor claims to be from jarvis.
    const jarvis = generateEphemeralIdentity();
    const attacker = generateEphemeralIdentity();
    const onReply = vi.fn();
    const identity = generateEphemeralIdentity();
    const { wsFactory, last } = trackedFactory();
    const session = new DmSession(RELAY, identity, {
      wsFactory,
      onReply,
      expectedSenderPk: jarvis.pk,
    });
    const connectPromise = session.connect();
    const ws = last();
    ws.fireOpen();
    ws.emit(["AUTH", "challenge-abc"]);
    ws.emit(["EOSE", "inbox"]);
    await connectPromise;

    const honest = nip17.wrapEvent(attacker.sk, { publicKey: identity.pk }, "spoof attempt");
    // Rebuild the rumor with a spoofed pubkey inside an attacker-sealed wrap.
    const spoofedRumor = {
      ...nip59.unwrapEvent(honest, identity.sk),
      pubkey: jarvis.pk,
    };
    const spoofed = nip59.wrapEvent(
      spoofedRumor as Parameters<typeof nip59.wrapEvent>[0],
      attacker.sk,
      identity.pk,
    );
    ws.emit(["EVENT", "inbox", spoofed]);
    expect(onReply).not.toHaveBeenCalled();

    session.close();
  });

  it("ignores self-authored rumors", async () => {
    const onReply = vi.fn();
    const { ws, identity } = await connectSession({ onReply });

    // A wrap whose inner rumor is authored by the session key itself.
    const echo = nip17.wrapEvent(identity.sk, { publicKey: identity.pk }, "echo of my own question");
    ws.emit(["EVENT", "inbox", echo]);

    expect(onReply).not.toHaveBeenCalled();
  });

  it("resolves sendQuestion on OK-true and rejects on OK-false", async () => {
    const { session, ws } = await connectSession();
    const jarvis = generateEphemeralIdentity();

    // OK-true path.
    const okPromise = session.sendQuestion("what zones exist?", jarvis.pk);
    const eventFrame = ws.frames().find((f) => f[0] === "EVENT") as [string, { id: string }];
    expect(eventFrame).toBeTruthy();
    ws.emit(["OK", eventFrame[1].id, true, ""]);
    await expect(okPromise).resolves.toBeUndefined();

    // OK-false path (fresh question → fresh wrap id).
    const failPromise = session.sendQuestion("again?", jarvis.pk);
    const eventFrames = ws.frames().filter((f) => f[0] === "EVENT") as Array<[string, { id: string }]>;
    const secondId = eventFrames[eventFrames.length - 1][1].id;
    ws.emit(["OK", secondId, false, "rate-limited"]);
    await expect(failPromise).rejects.toThrow(/rate-limited/);
  });

  it("keepalive uses a fresh sub id each tick and stops after close", async () => {
    vi.useFakeTimers();
    const identity = generateEphemeralIdentity();
    const { wsFactory, last } = trackedFactory();
    const session = new DmSession(RELAY, identity, { wsFactory, onReply: vi.fn() });

    const connectPromise = session.connect();
    const ws = last();
    ws.fireOpen();
    ws.emit(["AUTH", "c"]);
    ws.emit(["EOSE", "inbox"]);
    await connectPromise;

    const baseline = ws.frames().length;

    await vi.advanceTimersByTimeAsync(12000);
    await vi.advanceTimersByTimeAsync(12000);

    const keepaliveReqs = ws
      .frames()
      .slice(baseline)
      .filter((f) => f[0] === "REQ")
      .map((f) => f[1] as string);
    expect(keepaliveReqs).toEqual(["ka:1", "ka:2"]);

    // Each keepalive REQ is immediately followed by a CLOSE of the same id.
    const closes = ws
      .frames()
      .slice(baseline)
      .filter((f) => f[0] === "CLOSE")
      .map((f) => f[1] as string);
    expect(closes).toEqual(["ka:1", "ka:2"]);

    // After close(), the interval is cleared: no further keepalive traffic.
    session.close();
    const afterClose = ws.frames().length;
    await vi.advanceTimersByTimeAsync(36000);
    expect(ws.frames().length).toBe(afterClose);
  });

  it("rejects connect() and sendQuestion() once closed", async () => {
    const identity = generateEphemeralIdentity();
    const { wsFactory } = trackedFactory();
    const session = new DmSession(RELAY, identity, { wsFactory, onReply: vi.fn() });
    session.close();

    await expect(session.connect()).rejects.toThrow(/closed/i);
    await expect(session.sendQuestion("hi", identity.pk)).rejects.toThrow(/not connected/i);
  });
});

// The primary relay's kind-1059 admission gate only admits wraps addressed to
// whitelisted recipients, so the agent's reply to the ephemeral session key is
// only ever readable from the open relays the agent also publishes to. These
// tests cover the best-effort listeners DmSession opens for that inbox.
describe("DmSession reply relays", () => {
  const REPLY_A = "wss://reply-a.example.test";
  const REPLY_B = "wss://reply-b.example.test";

  async function connectWithReplyRelays() {
    const identity = generateEphemeralIdentity();
    const { wsFactory, sockets } = trackedFactory();
    const onReply = vi.fn();
    const session = new DmSession(RELAY, identity, {
      wsFactory,
      onReply,
      replyRelays: [REPLY_A, REPLY_B],
    });

    const connectPromise = session.connect();
    const main = sockets[0];
    const replyA = sockets.find((s) => s.url === REPLY_A)!;
    const replyB = sockets.find((s) => s.url === REPLY_B)!;
    // Note: connect() resolves on the MAIN relay's EOSE alone — the reply
    // sockets have not even opened yet (best-effort, never gate connect).
    main.fireOpen();
    main.emit(["AUTH", "challenge-abc"]);
    main.emit(["EOSE", "inbox"]);
    await connectPromise;

    return { session, identity, sockets, main, replyA, replyB, onReply };
  }

  it("subscribes the session inbox on open, without waiting for AUTH", async () => {
    const { replyA, identity } = await connectWithReplyRelays();
    replyA.fireOpen();

    const frames = replyA.frames();
    expect(frames).toHaveLength(1);
    const [, subId, filter] = frames[0] as [string, string, { kinds: number[]; "#p": string[] }];
    expect(frames[0][0]).toBe("REQ");
    expect(subId).toBe("inbox");
    expect(filter.kinds).toEqual([1059]);
    expect(filter["#p"]).toEqual([identity.pk]);
  });

  it("never opens a duplicate listener for the primary relay", async () => {
    const identity = generateEphemeralIdentity();
    const { wsFactory, sockets } = trackedFactory();
    const session = new DmSession(RELAY, identity, {
      wsFactory,
      onReply: vi.fn(),
      replyRelays: [RELAY, REPLY_A, REPLY_A, ""],
    });
    const connectPromise = session.connect();
    expect(sockets.map((s) => s.url)).toEqual([RELAY, REPLY_A]);
    session.close();
    await expect(connectPromise).rejects.toThrow(/closed/i);
  });

  it("delivers a reply landing on a reply relay and dedups the same wrap across sockets", async () => {
    const { main, replyA, replyB, identity, onReply } = await connectWithReplyRelays();
    replyA.fireOpen();
    replyB.fireOpen();

    const jarvis = generateEphemeralIdentity();
    const wrap = nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, "reply via the open relay");

    // The agent signs one wrap and fans it out — the same event id arrives on
    // several sockets. First arrival wins; the rest are ignored.
    replyA.emit(["EVENT", "inbox", wrap]);
    replyB.emit(["EVENT", "inbox", wrap]);
    main.emit(["EVENT", "inbox", wrap]);
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onReply).toHaveBeenCalledWith("reply via the open relay");

    // A distinct second reply still comes through.
    const wrap2 = nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, "second reply");
    replyB.emit(["EVENT", "inbox", wrap2]);
    expect(onReply).toHaveBeenCalledTimes(2);
  });

  it("connect() succeeds even when every reply relay fails to construct", async () => {
    const identity = generateEphemeralIdentity();
    const { wsFactory, sockets } = trackedFactory();
    const flakyFactory = (url: string): WebSocket => {
      if (url !== RELAY) throw new Error("no route to host");
      return wsFactory(url);
    };
    const session = new DmSession(RELAY, identity, {
      wsFactory: flakyFactory,
      onReply: vi.fn(),
      replyRelays: [REPLY_A, REPLY_B],
    });

    const connectPromise = session.connect();
    const main = sockets[0];
    main.fireOpen();
    main.emit(["AUTH", "c"]);
    main.emit(["EOSE", "inbox"]);
    await expect(connectPromise).resolves.toBeUndefined();
    session.close();
  });

  it("answers an AUTH challenge on a reply relay and re-issues the REQ", async () => {
    const { replyA, identity } = await connectWithReplyRelays();
    replyA.fireOpen();
    replyA.emit(["AUTH", "open-relay-challenge"]);

    const frames = replyA.frames();
    // REQ on open, then AUTH answer, then the post-AUTH re-REQ.
    expect(frames.map((f) => f[0])).toEqual(["REQ", "AUTH", "REQ"]);
    const authEvent = frames[1][1] as { kind: number; pubkey: string; tags: string[][] };
    expect(authEvent.kind).toBe(22242);
    expect(authEvent.pubkey).toBe(identity.pk);
    expect(authEvent.tags).toContainEqual(["relay", REPLY_A]);
    expect(authEvent.tags).toContainEqual(["challenge", "open-relay-challenge"]);
  });

  it("retries a dropped reply listener a bounded number of times", async () => {
    vi.useFakeTimers();
    const { sockets, replyA } = await connectWithReplyRelays();
    const socketsFor = (url: string) => sockets.filter((s) => s.url === url);

    // Drop the listener repeatedly: each close schedules one 2 s retry, capped.
    replyA.close();
    await vi.advanceTimersByTimeAsync(2000);
    expect(socketsFor(REPLY_A)).toHaveLength(2);

    socketsFor(REPLY_A)[1].close();
    await vi.advanceTimersByTimeAsync(2000);
    socketsFor(REPLY_A)[2].close();
    await vi.advanceTimersByTimeAsync(2000);
    expect(socketsFor(REPLY_A)).toHaveLength(4);

    // Retry budget (3) is spent — a further drop mints no new socket.
    socketsFor(REPLY_A)[3].close();
    await vi.advanceTimersByTimeAsync(10000);
    expect(socketsFor(REPLY_A)).toHaveLength(4);
  });

  it("close() closes reply listeners and cancels pending retries", async () => {
    vi.useFakeTimers();
    const { session, sockets, replyA, replyB } = await connectWithReplyRelays();
    replyA.fireOpen();

    // Leave one retry pending, then close the session.
    replyB.close();
    session.close();
    expect(replyA.closed).toBe(true);

    const before = sockets.length;
    await vi.advanceTimersByTimeAsync(10000);
    expect(sockets.length).toBe(before); // the pending retry was cancelled
  });
});

// ---------------------------------------------------------------------------
// Reply rejection is observable, and the reply channel recovers (ADR-2008).
//
// A dropped forgery must stay invisible to the USER but must not be invisible
// to the APPLICATION: without a rejection hook, a wrong-sender drop looks
// identical to no traffic at all, so the sender pin cannot be observed or
// regression-tested. Likewise, the reply relays are the only path an answer can
// take, so their collective failure must be reportable rather than silent.
// ---------------------------------------------------------------------------
describe("DmSession reply rejection and channel health", () => {
  const REPLY_A = "wss://reply-a.example.test";
  const REPLY_B = "wss://reply-b.example.test";

  async function connect(opts: Record<string, unknown> = {}) {
    const identity = generateEphemeralIdentity();
    const { wsFactory, sockets } = trackedFactory();
    const onReply = vi.fn();
    const session = new DmSession(RELAY, identity, { wsFactory, onReply, ...opts });
    const connectPromise = session.connect();
    const main = sockets[0];
    main.fireOpen();
    main.emit(["AUTH", "challenge-abc"]);
    main.emit(["EOSE", "inbox"]);
    await connectPromise;
    return { session, identity, sockets, main, onReply };
  }

  it("reports a wrong-sender drop rather than swallowing it silently", async () => {
    const jarvis = generateEphemeralIdentity();
    const attacker = generateEphemeralIdentity();
    const onRejectedReply = vi.fn();
    const { main, identity, onReply, session } = await connect({
      expectedSenderPk: jarvis.pk,
      onRejectedReply,
    });

    const forged = nip17.wrapEvent(
      attacker.sk,
      { publicKey: identity.pk },
      "click evil.example to verify your account",
    );
    main.emit(["EVENT", "inbox", forged]);

    expect(onReply).not.toHaveBeenCalled();
    expect(onRejectedReply).toHaveBeenCalledTimes(1);
    expect(onRejectedReply.mock.calls[0][0]).toBe("unwrap-failed");
    expect(onRejectedReply.mock.calls[0][1].id).toBe(forged.id);
    session.close();
  });

  it("reports a duplicate fan-out wrap as a duplicate, not as a new reply", async () => {
    const jarvis = generateEphemeralIdentity();
    const onRejectedReply = vi.fn();
    const { main, identity, onReply, session } = await connect({
      expectedSenderPk: jarvis.pk,
      onRejectedReply,
    });

    const wrap = nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, "the one answer");
    main.emit(["EVENT", "inbox", wrap]);
    main.emit(["EVENT", "inbox", wrap]);

    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onRejectedReply).toHaveBeenCalledTimes(1);
    expect(onRejectedReply.mock.calls[0][0]).toBe("duplicate");
    session.close();
  });

  it("a forged copy with the genuine wrap's id, arriving first, does not suppress the reply", async () => {
    const jarvis = generateEphemeralIdentity();
    const onRejectedReply = vi.fn();
    const { main, sockets, identity, onReply, session } = await connect({
      expectedSenderPk: jarvis.pk,
      onRejectedReply,
      replyRelays: [REPLY_A],
    });
    const wrap = nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, "the genuine answer");
    // Same id, but a signature that does not verify, and a tampered body.
    const badSig = { ...wrap, sig: "0".repeat(128) };
    const badBody = { ...wrap, content: wrap.content.slice(0, -4) + "AAAA" };

    const reply = sockets.find((s) => s.url === REPLY_A)!;
    reply.fireOpen();
    reply.emit(["EVENT", "inbox", badSig]);
    main.emit(["EVENT", "inbox", badBody]);
    expect(onReply).not.toHaveBeenCalled();
    main.emit(["EVENT", "inbox", wrap]);

    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onReply).toHaveBeenCalledWith("the genuine answer");
    expect(onRejectedReply.mock.calls.map((c) => c[0])).toEqual(["unwrap-failed", "unwrap-failed"]);

    // The genuine wrap, once delivered, is a duplicate everywhere after.
    reply.emit(["EVENT", "inbox", wrap]);
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onRejectedReply.mock.calls.at(-1)![0]).toBe("duplicate");
    // And a forged copy arriving after it is still only a forgery.
    reply.emit(["EVENT", "inbox", badSig]);
    expect(onRejectedReply.mock.calls.at(-1)![0]).toBe("unwrap-failed");
    expect(onReply).toHaveBeenCalledTimes(1);
    session.close();
  });

  it("remembers a bounded number of delivered wraps, forgetting the oldest first", async () => {
    const jarvis = generateEphemeralIdentity();
    const onRejectedReply = vi.fn();
    const { main, identity, onReply, session } = await connect({
      expectedSenderPk: jarvis.pk,
      onRejectedReply,
    });
    const limit = DmSession.SEEN_WRAP_LIMIT;
    expect(limit).toBeGreaterThan(0);
    const wraps = Array.from({ length: limit + 1 }, (_, i) =>
      nip17.wrapEvent(jarvis.sk, { publicKey: identity.pk }, `answer ${i}`),
    );
    for (const w of wraps) main.emit(["EVENT", "inbox", w]);
    expect(onReply).toHaveBeenCalledTimes(limit + 1);
    expect(session.seenWrapCount()).toBe(limit);

    // The newest is still remembered...
    main.emit(["EVENT", "inbox", wraps[limit]]);
    expect(onRejectedReply.mock.calls.at(-1)![0]).toBe("duplicate");
    expect(onReply).toHaveBeenCalledTimes(limit + 1);
    // ...the oldest was forgotten, so it is delivered again.
    main.emit(["EVENT", "inbox", wraps[0]]);
    expect(onReply).toHaveBeenCalledTimes(limit + 2);
    session.close();
  }, 60_000);

  it("marks a reply relay healthy on EOSE and resets its retry budget", async () => {
    vi.useFakeTimers();
    const onReplyChannelStatus = vi.fn();
    const { sockets, session } = await connect({
      replyRelays: [REPLY_A],
      onReplyChannelStatus,
    });
    const replyA = sockets.find((s) => s.url === REPLY_A)!;
    replyA.fireOpen();
    replyA.emit(["EOSE", "inbox"]);

    expect(session.replyChannelStatus().healthy).toEqual([REPLY_A]);
    expect(onReplyChannelStatus).toHaveBeenCalledWith(
      expect.objectContaining({ healthy: [REPLY_A], allDown: false }),
    );
    session.close();
  });

  it("reports allDown only once every reply relay has exhausted its retries", async () => {
    vi.useFakeTimers();
    const onReplyChannelStatus = vi.fn();
    const { sockets, session } = await connect({
      replyRelays: [REPLY_A, REPLY_B],
      onReplyChannelStatus,
    });

    // Drive one reply relay through its full retry budget.
    const drive = (url: string) => {
      for (let i = 0; i < 8; i++) {
        const socket = sockets.filter((s) => s.url === url).at(-1)!;
        if (!socket.closed) socket.close();
        vi.advanceTimersByTime(2500);
      }
    };
    drive(REPLY_A);
    expect(session.replyChannelStatus().allDown).toBe(false); // B still alive
    drive(REPLY_B);

    const status = session.replyChannelStatus();
    expect(status.allDown).toBe(true);
    expect([...status.exhausted].sort()).toEqual([REPLY_A, REPLY_B].sort());
    expect(onReplyChannelStatus).toHaveBeenCalledWith(
      expect.objectContaining({ allDown: true }),
    );
    session.close();
  });

  it("recovers a reply relay that comes back after a failure", async () => {
    vi.useFakeTimers();
    const { sockets, session } = await connect({ replyRelays: [REPLY_A] });

    // One failure, then a reconnect that succeeds: the retry budget must reset
    // so a long-lived session is not permanently written off by old failures.
    sockets.filter((s) => s.url === REPLY_A).at(-1)!.close();
    vi.advanceTimersByTime(2500);
    const revived = sockets.filter((s) => s.url === REPLY_A).at(-1)!;
    revived.fireOpen();
    revived.emit(["EOSE", "inbox"]);

    const status = session.replyChannelStatus();
    expect(status.healthy).toEqual([REPLY_A]);
    expect(status.exhausted).toEqual([]);
    expect(status.allDown).toBe(false);
    session.close();
  });

  it("never reports allDown when no reply relays are configured", async () => {
    const { session } = await connect({});
    expect(session.replyChannelStatus().allDown).toBe(false);
    session.close();
  });
});

describe("publishMonitorCopy", () => {
  const admin = generateEphemeralIdentity();
  const monitor = generateEphemeralIdentity();

  async function run(monitorPk: string | undefined, primaryPk = admin.pk) {
    const { wsFactory, sockets } = trackedFactory();
    const sender = generateEphemeralIdentity();
    const pending = publishMonitorCopy(RELAY, "hello", sender.sk, monitorPk, primaryPk, "subj", {
      wsFactory,
      timeoutMs: 50,
    });
    sockets[0]?.fireOpen();
    await pending;
    return { sockets, sender };
  }

  it("wraps a second copy to the monitor pubkey", async () => {
    const { sockets, sender } = await run(monitor.pk);
    expect(sockets).toHaveLength(1);
    const event = sockets[0].frames().find((f) => f[0] === "EVENT")![1] as Parameters<
      typeof nip59.unwrapEvent
    >[0];
    const rumor = nip59.unwrapEvent(event, monitor.sk);
    expect(rumor.content).toBe("hello");
    expect(rumor.pubkey).toBe(sender.pk);
  });

  it("is a no-op without a monitor key or when it equals the primary recipient", async () => {
    expect((await run(undefined)).sockets).toHaveLength(0);
    expect((await run("")).sockets).toHaveLength(0);
    expect((await run(admin.pk)).sockets).toHaveLength(0);
  });

  it("never rejects when the relay is unreachable", async () => {
    const failing = (): WebSocket => {
      throw new Error("blocked");
    };
    await expect(
      publishMonitorCopy(RELAY, "x", generateEphemeralIdentity().sk, monitor.pk, admin.pk, undefined, {
        wsFactory: failing,
      }),
    ).resolves.toBeUndefined();
  });
});

describe("DmSession monitor copy", () => {
  it("mirrors an accepted question to the monitor and drops a rejected one", async () => {
    const monitor = generateEphemeralIdentity();
    const agent = generateEphemeralIdentity();
    const { wsFactory, sockets } = trackedFactory();
    const session = new DmSession(RELAY, generateEphemeralIdentity(), {
      wsFactory,
      onReply: () => {},
      monitorPk: monitor.pk,
    });
    const connecting = session.connect();
    const main = sockets[0];
    main.fireOpen();
    main.emit(["AUTH", "challenge"]);
    main.emit(["EOSE", "inbox"]);
    await connecting;

    const accepted = session.sendQuestion("first", agent.pk);
    const wrap1 = main.frames().filter((f) => f[0] === "EVENT").at(-1)![1] as { id: string };
    main.emit(["OK", wrap1.id, true, ""]);
    await accepted;
    expect(sockets.length).toBe(2); // monitor copy opened its own socket
    expect(sockets[1].url).toBe(RELAY);

    const rejected = session.sendQuestion("second", agent.pk);
    const wrap2 = main.frames().filter((f) => f[0] === "EVENT").at(-1)![1] as { id: string };
    main.emit(["OK", wrap2.id, false, "blocked"]);
    await expect(rejected).rejects.toThrow();
    expect(sockets.length).toBe(2); // no second monitor copy
    session.close();
  });
});
