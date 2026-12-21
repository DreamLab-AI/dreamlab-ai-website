// NIP-59 unwrap conformance: the website's two gift-wrap readers against the
// kit's corpus.
//
// The forum kit opens gift wraps with nostr_bbs_core::gift_wrap::unwrap_gift_kind.
// The website cannot call it (the kit's wasm bridge exports no unwrap, and the
// site and the Node operator jobs load no kit wasm), so it keeps its own two
// readers: unwrapVerifiedDm (src/lib/nostr.ts, the "Talk to AI" chat) and
// unwrapVerified (scripts/lib/nip59-unwrap.mjs, the nightly inbox watch). This
// test holds both to the kit's behaviour with the kit's own vectors.
//
// fixtures/nip59-v1/ is vendored unchanged from nostr-rust-forum
// contracts/nip59/v1/ (generated and checked there by
// crates/nostr-bbs-core/tests/nip59_conformance.rs; first added in forum commit
// 2fb96d2c on branch fix/estate-audit-2026-12-20). Do not edit it here:
// change the source and re-vendor. The manifest check below fails on drift.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Event } from "nostr-tools/pure";

import { unwrapVerifiedDm } from "../nostr";
import { unwrapVerified } from "../../../scripts/lib/nip59-unwrap.mjs";

const DIR = join(__dirname, "fixtures", "nip59-v1");

interface Vector {
  case: string;
  description: string;
  wrap: Event;
  expect: string;
  yields?: {
    sender_pubkey: string;
    rumor_kind: number;
    rumor_created_at: number;
    content: string;
  };
}

interface Corpus {
  contract: string;
  version: number;
  recipient_secret_key: string;
  expected_rumor_kind: number;
  outcomes: string[];
  vectors: Vector[];
}

const corpus: Corpus = JSON.parse(readFileSync(join(DIR, "vectors.json"), "utf8"));
const recipientSk = new Uint8Array(Buffer.from(corpus.recipient_secret_key, "hex"));

/** The outcome code a reader's refusal carries (`err.code`), or a marker when it has none. */
function codeOf(run: () => unknown): string {
  try {
    run();
    return "ok";
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "string" ? code : `uncoded: ${(err as Error).message}`;
  }
}

describe("vendored NIP-59 corpus", () => {
  it("matches its manifest byte for byte", () => {
    const manifest = readFileSync(join(DIR, "MANIFEST.sha256"), "utf8");
    const lines = manifest.split("\n").filter((l) => l.trim());
    expect(lines.length).toBeGreaterThanOrEqual(2);
    for (const line of lines) {
      const [hash, name] = line.split("  ");
      const got = createHash("sha256").update(readFileSync(join(DIR, name))).digest("hex");
      expect(got, `${name} drifted from MANIFEST.sha256`).toBe(hash);
    }
  });

  it("is the version these readers were written against", () => {
    expect(corpus.contract).toBe("nip59-unwrap");
    expect(corpus.version).toBe(1);
    expect(corpus.expected_rumor_kind).toBe(14);
    expect(corpus.vectors.length).toBeGreaterThanOrEqual(13);
  });
});

const readers: Array<[string, (wrap: Event) => { pubkey: string; kind?: number; created_at: number; content: string }]> = [
  ["unwrapVerifiedDm (src/lib/nostr.ts)", (wrap) => unwrapVerifiedDm(wrap, recipientSk)],
  ["unwrapVerified (scripts/lib/nip59-unwrap.mjs)", (wrap) => unwrapVerified(wrap, recipientSk)],
];

describe.each(readers)("%s", (_name, read) => {
  it.each(corpus.vectors.map((v) => [v.case, v] as const))("%s", (_case, v) => {
    // A fresh copy each time: nostr-tools caches a verified event on the object.
    const wrap = structuredClone(v.wrap);
    expect(codeOf(() => read(wrap))).toBe(v.expect);
    if (v.yields) {
      const rumor = read(structuredClone(v.wrap));
      expect(rumor.pubkey).toBe(v.yields.sender_pubkey);
      expect(rumor.kind).toBe(v.yields.rumor_kind);
      expect(rumor.created_at).toBe(v.yields.rumor_created_at);
      expect(rumor.content).toBe(v.yields.content);
    }
  });
});
