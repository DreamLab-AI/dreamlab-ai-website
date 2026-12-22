// Tests for config mirror enumeration + parity (ADR-2005).
//
// ADR-2005 defers the single-source generator, so the mirrors are hand-synced.
// The gate's job is to make a missed hand-edit fail the build. Each case below
// rotates ONE site of a mirror and asserts the drift is caught - including the
// mirrors the previous CI job never looked at (client pubkeys, the ZONE_CONFIG
// copies, service endpoints).

import { afterAll, describe, expect, it } from "vitest";
import { canonicaliseZones, checkConfigMirrors } from "../lib/config-mirrors.mjs";
import { parseToml } from "../lib/toml-lite.mjs";
import { REPO_ROOT, cleanupFixtureRepos, makeFixtureRepo } from "./helpers/fixture-repo.mjs";

afterAll(cleanupFixtureRepos);

const ROTATED = "a".repeat(64);

const expectDrift = (root, needle) => {
  const result = checkConfigMirrors(root);
  expect(result.ok).toBe(false);
  const joined = result.errors.join("\n");
  expect(joined, `errors were:\n${joined}`).toContain(needle);
  return result;
};

describe("toml-lite", () => {
  it("parses tables, arrays of tables and multi-line arrays", () => {
    const doc = parseToml(
      [
        "[admin]",
        'mode = "static"',
        "static_pubkeys = [",
        '  "aa",  # a comment',
        '  "bb",',
        "]",
        "[[zones]]",
        'id = "zone1"',
        "encrypted = false",
        "[[zones]]",
        'id = "zone2"',
        "kanban = true",
      ].join("\n"),
    );
    expect(doc.admin.static_pubkeys).toEqual(["aa", "bb"]);
    expect(doc.zones).toHaveLength(2);
    expect(doc.zones[1]).toEqual({ id: "zone2", kanban: true });
  });

  it("does not treat a # inside a string as a comment", () => {
    expect(parseToml('accent_hex = "#22c55e"').accent_hex).toBe("#22c55e");
  });

  it("throws rather than mis-parsing an unsupported value", () => {
    expect(() => parseToml("k = 2026-09-05T00:00:00Z")).toThrow(/unsupported TOML value/);
  });
});

describe("canonicaliseZones", () => {
  it("is insensitive to zone order and key order", () => {
    const a = [
      { id: "z2", slug: "b" },
      { id: "z1", slug: "a" },
    ];
    const b = [
      { slug: "a", id: "z1" },
      { slug: "b", id: "z2" },
    ];
    expect(canonicaliseZones(a)).toEqual(canonicaliseZones(b));
  });

  it("treats an empty cohort list and an absent one as equivalent", () => {
    expect(canonicaliseZones([{ id: "z", required_cohorts: [] }])).toEqual(
      canonicaliseZones([{ id: "z" }]),
    );
  });

  it("does not collapse a genuine field difference", () => {
    expect(canonicaliseZones([{ id: "z", kanban: true }])).not.toEqual(
      canonicaliseZones([{ id: "z" }]),
    );
  });
});

describe("the live repository", () => {
  const result = checkConfigMirrors(REPO_ROOT);

  it("has every enumerated mirror in sync", () => {
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it("enumerates the mirrors the previous check omitted", () => {
    const ids = result.mirrors.map((m) => m.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "admin-pubkeys",
        "admin-pubkeys-auth-secret",
        "client-admin-pubkey",
        "agent-jarvis-pubkey",
        "zone-model",
        "relay-url",
        "pod-base-url",
        "encryption-enabled",
      ]),
    );
  });

  it("compares the zone model across all five sites", () => {
    const zones = result.mirrors.find((m) => m.id === "zone-model");
    // TOML, deploy.yml, relay, auth and (since the v2 switch) the pod worker's ZONE_CONFIG.
    expect(zones.sites).toHaveLength(5);
    expect(zones.agreed).toBe(true);
  });

  it("compares the encryption gate across TOML, deploy env and relay var", () => {
    const gate = result.mirrors.find((m) => m.id === "encryption-enabled");
    expect(gate.sites).toHaveLength(3);
    expect(gate.agreed).toBe(true);
  });

  it("records the auth-worker admin secret as enumerated but unverifiable", () => {
    const secret = result.mirrors.find((m) => m.id === "admin-pubkeys-auth-secret");
    expect(secret.verifiable).toBe(false);
  });
});

describe("a rotation that misses a mirror is rejected", () => {
  it("catches an admin key rotated in the TOML but not the relay worker", () => {
    const root = makeFixtureRepo((r) => {
      r.replaceOnce(
        "forum-config/dreamlab.toml",
        '  "bfcf20d472f0fb143b23cb5be3fa0a040d42176b71f73ca272f6912b1d62a452",',
        `  "${ROTATED}",`,
      );
    });
    expectDrift(root, "admin-pubkeys: MIRROR DRIFT");
  });

  it("catches an admin key rotated in the relay worker but not the search worker", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/relay-worker.wrangler.toml", (t) =>
        t.replace("bfcf20d472f0fb143b23cb5be3fa0a040d42176b71f73ca272f6912b1d62a452", ROTATED),
      );
    });
    expectDrift(root, "admin-pubkeys: MIRROR DRIFT");
  });

  // Previously unchecked: the client mirrors in deploy.yml.
  it("catches a client admin pubkey that is not in the authored admin set", () => {
    const root = makeFixtureRepo((r) => {
      r.edit(".github/workflows/deploy.yml", (t) =>
        t.replace(/^  VITE_ADMIN_PUBKEY: '[0-9a-f]+'$/m, `  VITE_ADMIN_PUBKEY: '${ROTATED}'`),
      );
    });
    expectDrift(root, "client-admin-pubkey: MIRROR DRIFT");
  });

  it("catches an agent pubkey rotated in the roster but not in the deploy workflow", () => {
    const root = makeFixtureRepo((r) => {
      r.replaceOnce(
        "forum-config/dreamlab.toml",
        'pubkey        = "2de44d5622eef79519ac078f6e227a85aecbaefd561e4e50c5f51dfadbf916e9"',
        `pubkey        = "${ROTATED}"`,
      );
    });
    expectDrift(root, "agent-jarvis-pubkey: MIRROR DRIFT");
  });

  // Previously unchecked: all three ZONE_CONFIG projections.
  it("catches a zone added to the TOML but not projected to the client", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/dreamlab.toml", (t) =>
        `${t}\n[[zones]]\nid = "zone5"\nslug = "extra"\ndisplay_name = "Extra"\nvisibility = "locked"\nencrypted = false\n`,
      );
    });
    expectDrift(root, "zone-model: MIRROR DRIFT");
  });

  it("catches a zone flag present in the relay mirror but missing from the auth mirror", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/auth-worker.wrangler.toml", (t) =>
        t.replace('{"id":"zone3","kanban":true,', '{"id":"zone3",'),
      );
    });
    expectDrift(root, "zone-model: MIRROR DRIFT");
  });

  it("catches a zone visibility changed in the relay mirror only", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/relay-worker.wrangler.toml", (t) =>
        t.replace('"id":"zone2","slug":"minimoonoir"', '"id":"zone2","slug":"minimoonoir-renamed"'),
      );
    });
    expectDrift(root, "zone-model: MIRROR DRIFT");
  });

  // Previously unchecked: the service endpoint mirrors.
  it("catches a relay URL changed in the TOML but not the client build variable", () => {
    const root = makeFixtureRepo((r) => {
      r.replaceOnce(
        "forum-config/dreamlab.toml",
        'url             = "wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev"',
        'url             = "wss://relay.dreamlab-ai.com"',
      );
    });
    expectDrift(root, "relay-url: MIRROR DRIFT");
  });

  it("catches a pod base URL changed in one worker only", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/pod-worker.wrangler.toml", (t) =>
        t.replace(
          'POD_BASE_URL = "https://dreamlab-pod-api-v2.solitary-paper-764d.workers.dev"',
          'POD_BASE_URL = "https://pods.dreamlab-ai.com"',
        ),
      );
    });
    expectDrift(root, "pod-base-url: MIRROR DRIFT");
  });

  it("rejects an ADMIN_PUBKEYS plaintext binding that would mask the CF secret", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/auth-worker.wrangler.toml", (t) =>
        t.replace("[vars]", `[vars]\nADMIN_PUBKEYS = "${ROTATED}"`),
      );
    });
    expectDrift(root, "must remain a CF");
  });

  it("rejects a governed key added to a wrangler config without being enumerated", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/preview-worker.wrangler.toml", (t) =>
        t.replace("[vars]", '[vars]\nJARVIS_PUBKEY = "deadbeef"'),
      );
    });
    expectDrift(root, "unenumerated mirror");
  });

  it("rejects removal of the auth-worker secret push path", () => {
    const root = makeFixtureRepo((r) => r.remove(".github/workflows/set-worker-secrets.yml"));
    expectDrift(root, "has no push path");
  });
});

describe("the encryption gate cannot be switched on in one place only", () => {
  it("catches the TOML gate flipped without the relay var", () => {
    const root = makeFixtureRepo((r) => {
      // Flip whichever state the repo is in, so the test holds with the gate on or off.
      r.edit("forum-config/dreamlab.toml", (t) =>
        t.replace(/^enabled = (true|false)$/m, (_, v) => `enabled = ${v === "true" ? "false" : "true"}`),
      );
    });
    expectDrift(root, "encryption-enabled");
  });

  it("catches the relay var flipped without the client gate", () => {
    const root = makeFixtureRepo((r) => {
      r.edit("forum-config/deploy/relay-worker.wrangler.toml", (t) =>
        t.replace(/^ENCRYPTION_ENABLED = "(true|false)"$/m, (_, v) =>
          `ENCRYPTION_ENABLED = "${v === "true" ? "false" : "true"}"`),
      );
    });
    expectDrift(root, "encryption-enabled");
  });

  // The pod worker's copy lags on purpose while encrypted attachments roll out,
  // so it is held to a clear value, not to the relay's.
  it.each([["true", true], ["false", true], ["on", false], ["", false]])(
    "the pod worker's gate may be %j: %s",
    (value, ok) => {
      const root = makeFixtureRepo((r) => {
        r.edit("forum-config/deploy/pod-worker.wrangler.toml", (t) =>
          t.replace(/^ENCRYPTION_ENABLED = .*\n/m, "")
            .replace(/^\[vars\]$/m, `[vars]\nENCRYPTION_ENABLED = "${value}"`),
        );
      });
      if (ok) expect(checkConfigMirrors(root).errors).toEqual([]);
      else expectDrift(root, "pod-worker.wrangler.toml [vars].ENCRYPTION_ENABLED");
    },
  );

  it("catches a zone's agent_keys drifting between TOML and relay", () => {
    const root = makeFixtureRepo((r) => {
      r.replaceOnce("forum-config/dreamlab.toml", "agent_keys        = true", "agent_keys        = false");
    });
    expectDrift(root, "zone-model");
  });
});
