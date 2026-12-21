// Tests for the kit crate parity check (register WEB-NOSTR-BBS-CONFIG-CRATE-DRIFT):
// a published crate and the pinned kit source that carry one version must be
// the same files. Built on throwaway directories; no network.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { compareCrateToSource, kitCrateVersion, lockChecksum } from "../lib/kit-crate-parity.mjs";

const roots = [];
afterAll(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), "kit-crate-parity-test-"));
  roots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  return root;
}

const MANIFEST = '[package]\nname = "nostr-bbs-config"\nversion = "1.0.0-beta.23"\n';
const SOURCE = { "Cargo.toml": MANIFEST, "src/lib.rs": "pub mod stratum;\n", "src/stratum.rs": "pub struct Stratum;\n" };
const PACKAGED = {
  ".cargo_vcs_info.json": '{"git":{"sha1":"8cd57019"}}',
  "Cargo.toml": "# normalised by cargo\n",
  "Cargo.lock": "# generated\n",
  "Cargo.toml.orig": MANIFEST,
  "src/lib.rs": "pub mod stratum;\n",
  "src/stratum.rs": "pub struct Stratum;\n",
};

describe("compareCrateToSource", () => {
  it("finds no difference when the crate was packaged from this source", () => {
    expect(compareCrateToSource(tree(PACKAGED), tree(SOURCE))).toEqual([]);
  });

  it("reports a source file changed after release (the beta.23 config case)", () => {
    const source = tree({ ...SOURCE, "src/stratum.rs": "pub struct Stratum { pub session_targets: Vec<String> }\n" });
    expect(compareCrateToSource(tree(PACKAGED), source)).toEqual(["src/stratum.rs: differs from the published crate"]);
  });

  it("compares the packaged original manifest with the source manifest", () => {
    const source = tree({ ...SOURCE, "Cargo.toml": MANIFEST + "[dependencies]\nserde = \"1\"\n" });
    expect(compareCrateToSource(tree(PACKAGED), source)).toEqual(["Cargo.toml: differs from the published crate"]);
  });

  it("reports a module added to the source after release", () => {
    const source = tree({ ...SOURCE, "src/session.rs": "pub fn targets() {}\n" });
    expect(compareCrateToSource(tree(PACKAGED), source)).toEqual([
      "src/session.rs: in the kit source, not in the published crate",
    ]);
  });

  it("reports a packaged file the source no longer has", () => {
    const { "src/stratum.rs": _gone, ...rest } = SOURCE;
    expect(compareCrateToSource(tree(PACKAGED), tree(rest))).toEqual([
      "src/stratum.rs: in the published crate, not in the kit source",
    ]);
  });
});

describe("kitCrateVersion", () => {
  it("reads an explicit version", () => {
    const kit = tree({ "Cargo.toml": "[workspace]\n", "crates/nostr-bbs-config/Cargo.toml": MANIFEST });
    expect(kitCrateVersion(kit, "nostr-bbs-config")).toBe("1.0.0-beta.23");
  });

  it("resolves version.workspace from the kit root", () => {
    const kit = tree({
      "Cargo.toml": '[workspace]\nmembers = ["crates/*"]\n\n[workspace.package]\nversion = "1.0.0-beta.24"\n',
      "crates/nostr-bbs-core/Cargo.toml": '[package]\nname = "nostr-bbs-core"\nversion.workspace = true\n',
    });
    expect(kitCrateVersion(kit, "nostr-bbs-core")).toBe("1.0.0-beta.24");
  });
});

describe("lockChecksum", () => {
  const lock = [
    "[[package]]",
    'name = "nostr-bbs-config"',
    'version = "1.0.0-beta.23"',
    'source = "registry+https://github.com/rust-lang/crates.io-index"',
    `checksum = "${"a".repeat(64)}"`,
    "",
    "[[package]]",
    'name = "nostr-bbs-core"',
    'version = "1.0.0-beta.23"',
    `checksum = "${"b".repeat(64)}"`,
  ].join("\n");

  it("returns the checksum of the matching package", () => {
    expect(lockChecksum(lock, "nostr-bbs-core", "1.0.0-beta.23")).toBe("b".repeat(64));
  });

  it("returns null for a version the lock does not hold", () => {
    expect(lockChecksum(lock, "nostr-bbs-config", "1.0.0-beta.24")).toBeNull();
  });
});
