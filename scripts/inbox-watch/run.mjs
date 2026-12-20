// Nightly inbox watch for the three outreach channels (contact form, email
// signup, Talk-to-AI chat). Replaces ad-hoc "open Amethyst and look".
//
// WHY A MONITOR KEY
// The relay's kind-1059 read gate rewrites every REQ to the authenticated
// viewer's own `#p` (nostr-rust-forum relay_do/nip42.rs), so nothing short of the
// admin key can read the admin's inbox. Instead every form/chat submission is
// also gift-wrapped to a dedicated monitor pubkey (VITE_MONITOR_PUBKEY, see
// src/lib/nostr.ts publishMonitorCopy). This job holds that monitor's secret
// ($INBOX_WATCH_DIR/monitor.key, 0600) and can read and verify exactly those
// copies, and nothing else.
//
// WHERE IT RUNS (20 December 2026)
// scripts/seo-watch/crontab, consumed by the residual Agentbox container's
// supercronic service, is the one place that schedules this job and sets its
// paths. Agentbox has been retired as the agent runtime in favour of Stratum;
// this job's home after that move is UNDECIDED (docs/deployment/README.md,
// "Operator-host jobs"). So there are no Agentbox path defaults:
// INBOX_WATCH_DIR is required (exit 2 when unset), and the operator env files
// are searched only when INBOX_WATCH_OPERATOR_ENV_FILES names them.
//
// WHAT IT DOES EACH RUN
//   1. Health: relay WS+AUTH, whitelist rows for admin / jarvis / monitor
//      (the reset-db hazard silently drops them), and the deployed site bundle
//      actually carrying all three pubkeys.
//   2. Probe: publishes a labelled wrap to the monitor and reads it back, which
//      proves write, AUTH-gated read and decrypt end to end without touching the
//      admin inbox or triggering an agent reply. Probes are excluded from counts.
//   3. Inbox: REQ the monitor's wraps for the last 3 days (NIP-59 randomises wrap
//      created_at up to 2 days back), verify seal signature + author binding,
//      dedupe by wrap id against the state file, and classify.
//   4. Alert: only if there are new messages or a health failure, send ONE
//      NIP-17 digest DM to the operator (read in Amethyst) over the cloud relay.
//
// Usage: node scripts/inbox-watch/run.mjs [--dry-run] [--always]
//   --dry-run  do everything except send the alert and persist state
//   --always   send the digest even when quiet and healthy
// Env: INBOX_WATCH_DIR (required: state, monitor.key), RELAY_URL, SITE_ORIGIN,
//      ADMIN_PUBKEY, JARVIS_PUBKEY, OPERATOR_PUBKEY (else the AGENTBOX_* recipient
//      keys from the environment, else from the env files listed, colon-separated,
//      in INBOX_WATCH_OPERATOR_ENV_FILES).
import fs from "node:fs";
import path from "node:path";
import { finalizeEvent, generateSecretKey, getPublicKey, verifyEvent } from "nostr-tools/pure";
import * as nip17 from "nostr-tools/nip17";
import { disclosureProblem, ingressProblem, privilegeProblem } from "../lib/website-info.mjs";
import { digestLines, deliveryOutcome, nextUntil, markDisplayedSeen } from "../lib/digest.mjs";
import { tagEnquiries } from "../lib/enquiry-topic.mjs";
import * as nip44 from "nostr-tools/nip44";
import { requiredSettingOrExit } from "../lib/required-setting.mjs";

const DRY = process.argv.includes("--dry-run");
const ALWAYS = process.argv.includes("--always");

const DIR = requiredSettingOrExit("inbox-watch", "INBOX_WATCH_DIR", "state directory holding monitor.key");
// Defaults track the live v2 forum (cutover 2026-11-26); CI checks them against
// forum-config/dreamlab.toml via scripts/check-config-mirrors.mjs.
const RELAY = process.env.RELAY_URL || "wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev";
const RELAY_HTTP = RELAY.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
const SITE = process.env.SITE_ORIGIN || "https://dreamlab-ai.com";
const ADMIN = process.env.ADMIN_PUBKEY || "bfcf20d472f0fb143b23cb5be3fa0a040d42176b71f73ca272f6912b1d62a452";
const JARVIS = process.env.JARVIS_PUBKEY || "2de44d5622eef79519ac078f6e227a85aecbaefd561e4e50c5f51dfadbf916e9";
const LOOKBACK_SEC = 3 * 86400;
const SEEN_TTL_SEC = 7 * 86400;
const PROBE_TAG = "[inbox-watch probe]";
const STATE_FILE = path.join(DIR, "state.json");
const STATUS_FILE = path.join(DIR, "last-run.json");

const now = () => Math.floor(Date.now() / 1000);
const hexToBytes = (h) => Uint8Array.from(Buffer.from(h, "hex"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => console.log(`[inbox-watch] ${m}`);

function readSecretHex(file) {
  const hex = fs.readFileSync(file, "utf8").trim();
  if (!/^[0-9a-f]{64}$/.test(hex)) throw new Error(`${file} is not a 64-char hex key`);
  return hex;
}

// Same precedence as agentbox config/hooks/nostr-live-mirror.cjs recipientPubkey(),
// so the digest lands in the inbox the session mirror already uses in Amethyst.
const RECIPIENT_KEYS = [
  "AGENTBOX_MIRROR_RECIPIENT_PUBKEY",
  "AGENTBOX_PUBKEY",
  "AGENTBOX_BRIDGE_RECIPIENT_PUBKEY",
  "AGENTBOX_ADMIN_PUBKEY",
];
function operatorPubkey() {
  if (process.env.OPERATOR_PUBKEY) return process.env.OPERATOR_PUBKEY;
  const valid = (v) => (/^[0-9a-f]{64}$/.test((v || "").trim().toLowerCase()) ? v.trim().toLowerCase() : null);
  for (const k of RECIPIENT_KEYS) if (valid(process.env[k])) return valid(process.env[k]);
  const files = (process.env.INBOX_WATCH_OPERATOR_ENV_FILES || "").split(":").filter(Boolean);
  for (const f of files) {
    let text;
    try { text = fs.readFileSync(f, "utf8"); } catch { continue; }
    for (const k of RECIPIENT_KEYS) {
      const m = text.match(new RegExp(`^${k}=["']?([0-9a-f]{64})`, "m"));
      if (m) return m[1];
    }
  }
  return null;
}

/** Open a socket and answer the relay's NIP-42 challenge with `sk`. */
function openAuthed(url, sk) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const handlers = new Set();
    let authed = false;
    const timer = setTimeout(() => {
      try { ws.close(); } catch { /* ignore */ }
      reject(new Error("timed out connecting / authenticating"));
    }, 12000);
    ws.onerror = () => { clearTimeout(timer); reject(new Error("relay connection error")); };
    ws.onmessage = (m) => {
      let f;
      try { f = JSON.parse(m.data); } catch { return; }
      if (!Array.isArray(f)) return;
      if (f[0] === "AUTH" && typeof f[1] === "string" && !authed) {
        authed = true;
        ws.send(JSON.stringify(["AUTH", finalizeEvent({
          kind: 22242, created_at: now(),
          tags: [["relay", url], ["challenge", f[1]]], content: "",
        }, sk)]));
        clearTimeout(timer);
        resolve({ ws, on: (h) => handlers.add(h), off: (h) => handlers.delete(h) });
      }
      for (const h of handlers) h(f);
    };
  });
}

/** Publish `event`; retry once after NIP-42 if the relay says auth-required. */
async function publish(url, event, sk) {
  const conn = await openAuthed(url, sk);
  try {
    return await new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ ok: false, message: "timeout waiting for OK" }), 10000);
      conn.on((f) => {
        if (f[0] === "OK" && f[1] === event.id) {
          clearTimeout(timer);
          resolve({ ok: Boolean(f[2]), message: typeof f[3] === "string" ? f[3] : "" });
        }
      });
      conn.ws.send(JSON.stringify(["EVENT", event]));
    });
  } finally {
    try { conn.ws.close(); } catch { /* ignore */ }
  }
}

const PAGE_SIZE = 500;
const MAX_PAGES = 10;

/** One REQ page of wraps addressed to `pk`, newest first. */
async function fetchWrapPage(conn, pk, since, until) {
  const events = [];
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timed out waiting for EOSE")), 15000);
    conn.on((f) => {
      if (f[0] === "EVENT" && f[1] === "iw") events.push(f[2]);
      else if (f[0] === "EOSE" && f[1] === "iw") { clearTimeout(timer); resolve(); }
      else if (f[0] === "CLOSED" && f[1] === "iw") { clearTimeout(timer); reject(new Error(`subscription closed: ${f[2] || ""}`)); }
    });
    const filter = { kinds: [1059], "#p": [pk], since, limit: PAGE_SIZE };
    if (until !== null) filter.until = until;
    conn.ws.send(JSON.stringify(["REQ", "iw", filter]));
  });
  conn.ws.send(JSON.stringify(["CLOSE", "iw"]));
  return events;
}

/**
 * Every wrap since `since`, paged newest to oldest. The monitor key is public, so
 * anyone can flood it; a single window would let a flood push real messages out
 * of the digest. Capped at MAX_PAGES so a flood cannot make the job unbounded.
 */
async function fetchWraps(url, sk, pk, since) {
  const conn = await openAuthed(url, sk);
  const all = new Map();
  try {
    let until = null;
    for (let pages = 1; ; pages++) {
      const page = await fetchWrapPage(conn, pk, since, until);
      for (const e of page) all.set(e.id, e);
      const next = nextUntil(page, PAGE_SIZE, pages, MAX_PAGES, until);
      if (next === null) {
        if (pages >= MAX_PAGES && page.length >= PAGE_SIZE) {
          console.error(`inbox-watch: stopped at ${MAX_PAGES} pages of ${PAGE_SIZE} wraps; older ones are still in the relay`);
        }
        break;
      }
      until = next;
    }
  } finally {
    try { conn.ws.close(); } catch { /* ignore */ }
  }
  return [...all.values()];
}

/** NIP-59 unwrap with the trust chain nostr-tools' own unwrap skips. */
function unwrapVerified(wrap, sk) {
  const seal = JSON.parse(nip44.decrypt(wrap.content, nip44.getConversationKey(sk, wrap.pubkey)));
  if (seal.kind !== 13) throw new Error("not a seal");
  if (!verifyEvent(seal)) throw new Error("bad seal signature");
  const rumor = JSON.parse(nip44.decrypt(seal.content, nip44.getConversationKey(sk, seal.pubkey)));
  if (rumor.pubkey !== seal.pubkey) throw new Error("rumor/seal author mismatch");
  if (typeof rumor.content !== "string") throw new Error("rumor has no content");
  return rumor;
}

/** Turn a rumor into { kind, source, name, email, excerpt } for the digest. */
function classify(rumor) {
  const text = rumor.content;
  if (text.includes(PROBE_TAG)) return { kind: "probe" };
  const j = text.indexOf("{");
  if (j >= 0) {
    try {
      const p = JSON.parse(text.slice(j));
      if (p.type === "contact_enquiry" || p.type === "contact_signup") {
        return {
          kind: p.type === "contact_enquiry" ? "enquiry" : "signup",
          source: p.source || "unknown",
          name: p.name || "",
          email: p.email || "",
          detail: p.engagement_type || "",
          excerpt: String(p.message || "").replace(/\s+/g, " ").slice(0, 160),
          // Longer copy for the optional Jev topic tag only; never rendered.
          excerptFull: String(p.message || "").replace(/\s+/g, " ").slice(0, 1500),
        };
      }
    } catch {
      /* fall through to chat */
    }
  }
  if (/^X-DreamLab-Request:/m.test(text)) {
    const body = text.split(/\r?\n\r?\n/).slice(1).join(" ").replace(/\s+/g, " ");
    return { kind: "chat", source: "talk_to_ai", excerpt: body.slice(0, 160) };
  }
  return { kind: "other", source: "unknown", excerpt: text.replace(/\s+/g, " ").slice(0, 160) };
}

/** The monitor must stay labelled in the agent registry (ADR-2011); reset-db drops the row. */
async function checkRegistry(pk) {
  try {
    const r = await fetch(`${RELAY_HTTP}/api/agents/disclosure`, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return `agent registry check returned ${r.status}`;
    return disclosureProblem(await r.json(), pk);
  } catch (e) {
    return `agent registry check failed: ${e.message}`;
  }
}

async function checkWhitelist(label, pk) {
  try {
    const r = await fetch(`${RELAY_HTTP}/api/check-whitelist?pubkey=${pk}`, { signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    // Admitted either way: a whitelist row, or a config-declared ingress recipient
    // (kit ADR-2022), which survives reset-db. Report the declaration separately.
    const admitted = j.isWhitelisted || j.ingressRecipient === true;
    if (!admitted) return `${label} pubkey is NOT whitelisted on the relay (reset-db hazard?)`;
    const privilege = label === "monitor" ? privilegeProblem(j) : null;
    if (privilege) return `${label}: ${privilege}`;
    return ingressProblem(label, j);
  } catch (e) {
    return `whitelist check for ${label} failed: ${e.message}`;
  }
}

async function checkDeployedBundle(monitorPk) {
  const problems = [];
  try {
    const html = await (await fetch(`${SITE}/`, { signal: AbortSignal.timeout(15000) })).text();
    const entry = html.match(/assets\/index-[\w-]+\.js/)?.[0];
    if (!entry) return ["deployed homepage references no index bundle"];
    const bodies = [await (await fetch(`${SITE}/${entry}`, { signal: AbortSignal.timeout(15000) })).text()];
    const want = /(?:Contact|Index|EmailSignupForm)-[\w-]+\.js/g;
    const seen = new Set();
    for (let depth = 0; depth < 2; depth++) {
      const names = new Set(bodies.flatMap((b) => b.match(want) || []));
      for (const n of names) {
        if (seen.has(n)) continue;
        seen.add(n);
        bodies.push(await (await fetch(`${SITE}/assets/${n}`, { signal: AbortSignal.timeout(15000) })).text());
      }
    }
    const all = bodies.join("\n");
    for (const [label, pk] of [["admin", ADMIN], ["jarvis", JARVIS], ["monitor", monitorPk]]) {
      if (!all.includes(pk)) problems.push(`deployed site bundle is missing the ${label} pubkey`);
    }
    if (!all.includes("dreamlab-nostr-relay")) problems.push("deployed site bundle is missing the relay URL");
    if (!all.includes("DreamLab website signup")) problems.push("signup form chunk not found in deployed bundle");
  } catch (e) {
    problems.push(`deployed-bundle check failed: ${e.message}`);
  }
  return problems;
}

async function main() {
  fs.mkdirSync(DIR, { recursive: true });
  const monitorSk = hexToBytes(readSecretHex(path.join(DIR, "monitor.key")));
  const monitorPk = getPublicKey(monitorSk);
  const problems = [];

  // 1. Health
  for (const [label, pk] of [["admin", ADMIN], ["jarvis", JARVIS], ["monitor", monitorPk]]) {
    const p = await checkWhitelist(label, pk);
    if (p) problems.push(p);
  }
  const registryProblem = await checkRegistry(monitorPk);
  if (registryProblem) problems.push(registryProblem);
  problems.push(...(await checkDeployedBundle(monitorPk)));

  // 2. Probe round trip (to the monitor only)
  const probeSk = generateSecretKey();
  const probeText = `${PROBE_TAG} ${new Date().toISOString()}`;
  let probeId = null;
  try {
    const wrap = nip17.wrapEvent(probeSk, { publicKey: monitorPk }, probeText, "inbox-watch probe");
    probeId = wrap.id;
    const res = await publish(RELAY, wrap, probeSk);
    if (!res.ok) problems.push(`probe publish rejected by relay: ${res.message || "no reason"}`);
  } catch (e) {
    problems.push(`probe publish failed: ${e.message}`);
  }

  // 3. Inbox
  await sleep(1500);
  let wraps = [];
  try {
    wraps = await fetchWraps(RELAY, monitorSk, monitorPk, now() - LOOKBACK_SEC);
  } catch (e) {
    problems.push(`inbox read failed: ${e.message}`);
  }
  if (probeId && !wraps.some((w) => w.id === probeId) && !problems.some((p) => p.startsWith("probe publish"))) {
    problems.push("probe was accepted but not readable back from the monitor inbox");
  }

  let state = { seen: {} };
  try { state = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")); } catch { /* first run */ }
  const fresh = [];
  let undecryptable = 0;
  for (const w of wraps) {
    if (state.seen[w.id]) continue;
    let rumor;
    try { rumor = unwrapVerified(w, monitorSk); } catch { undecryptable++; continue; }
    const c = classify(rumor);
    if (c.kind === "probe") {
      state.seen[w.id] = now();
      continue;
    }
    fresh.push({ ...c, id: w.id, at: rumor.created_at });
  }
  for (const [id, t] of Object.entries(state.seen)) if (now() - t > SEEN_TTL_SEC) delete state.seen[id];
  if (undecryptable) problems.push(`${undecryptable} wrap(s) in the monitor inbox failed verification`);
  fresh.sort((a, b) => a.at - b.at);

  // 4. Alert
  const counts = fresh.reduce((m, f) => ((m[f.kind] = (m[f.kind] || 0) + 1), m), {});
  const summary = {
    ran_at: new Date().toISOString(),
    new_messages: fresh.length,
    counts,
    problems,
    wraps_in_window: wraps.length,
  };

  if (fresh.length || problems.length || ALWAYS) {
    const lines = [`DreamLab inbox watch · ${new Date().toISOString().slice(0, 10)}`];
    if (fresh.length) {
      lines.push("", `${fresh.length} new: ${Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(", ")}`);
      // Sender-controlled text: flattened, capped and bounded (lib/digest.mjs).
      // Jev option (off by default, DREAMLAB_JEV=1): adds a topic tag to enquiry
      // lines only. Never throws; unchanged output on any fallback.
      lines.push(...digestLines(await tagEnquiries(fresh)));
    } else {
      lines.push("", "No new messages.");
    }
    if (problems.length) lines.push("", "⚠ Channel health:", ...problems.map((p) => `- ${p}`));
    const body = lines.join("\n");

    const operator = operatorPubkey();
    if (DRY) {
      log("dry-run, digest not sent:\n" + body);
    } else {
      let res = null;
      if (operator) {
        const sk = generateSecretKey();
        const wrap = nip17.wrapEvent(sk, { publicKey: operator }, body, "DreamLab inbox watch");
        res = await publish(RELAY, wrap, sk);
      }
      const outcome = deliveryOutcome(operator, res);
      summary.alert = outcome.alert;
      log(`digest ${summary.alert}`);
      if (!outcome.persist) {
        // State is deliberately NOT persisted: the operator was never told, so
        // the same messages must surface again on the next run.
        process.exitCode = outcome.exitCode;
        fs.writeFileSync(STATUS_FILE, JSON.stringify(summary, null, 2));
        return;
      }
      markDisplayedSeen(state.seen, fresh, now());
    }
  } else {
    log("quiet night, all channels healthy");
  }

  if (!DRY) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), { mode: 0o600 });
    fs.writeFileSync(STATUS_FILE, JSON.stringify(summary, null, 2));
  }
  if (problems.length) process.exitCode = 2;
  log(JSON.stringify(summary));
}

main().catch((e) => {
  console.error(`[inbox-watch] fatal: ${e.message}`);
  process.exit(1);
});
