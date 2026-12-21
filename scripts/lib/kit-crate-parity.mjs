// Kit crate parity: is the published crate the same source as the kit commit we pin?
//
// The site builds its forum clients and workers from the kit SOURCE at KIT_REF
// (deploy.yml, workers-deploy.yml, rust-ci.yml), while forum-config links the
// kit's library crates from crates.io at the versions forum-config/Cargo.toml
// pins. Both claim one version number. When the kit changes a crate after its
// release without bumping its version, the two diverge silently:
// nostr-bbs-config 1.0.0-beta.23 gained `Stratum::session_targets` in kit
// 5dcdc6fd, after the v1.0.0-beta.23 release (register
// WEB-NOSTR-BBS-CONFIG-CRATE-DRIFT). This module compares the files a published
// `.crate` holds with the kit's crate directory, by SHA-256, and lists every
// difference. It needs no network: the caller supplies the unpacked crate.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** The kit library crates forum-config links from crates.io. */
export const KIT_LIBRARY_CRATES = ["nostr-bbs-core", "nostr-bbs-config", "nostr-bbs-mesh", "nostr-bbs-rate-limit"];

/**
 * Files `cargo package` writes itself, so they never equal a source file:
 * the VCS stamp, the normalised manifest and a generated lock file. The
 * original manifest is packaged as `Cargo.toml.orig` and compared with the
 * source `Cargo.toml`.
 */
const GENERATED = new Set([".cargo_vcs_info.json", "Cargo.toml", "Cargo.lock"]);

const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** Every regular file under `dir`, as paths relative to it ('/'-separated), following symlinks. */
export function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) out.push(relative(dir, p).split("\\").join("/"));
    }
  };
  walk(dir);
  return out.sort();
}

/** The `version` key of one `[table]` in a Cargo manifest: a string, `{ workspace: true }`, or null. */
function manifestVersion(text, table) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l.trim() === `[${table}]`);
  if (start < 0) return null;
  for (const line of lines.slice(start + 1)) {
    const l = line.trim();
    if (l.startsWith("[")) break;
    const s = l.match(/^version\s*=\s*"([^"]+)"/);
    if (s) return s[1];
    if (/^version\.workspace\s*=\s*true\b/.test(l) || /^version\s*=\s*\{\s*workspace\s*=\s*true\s*\}/.test(l)) {
      return { workspace: true };
    }
  }
  return null;
}

/**
 * The version a kit crate's manifest declares, resolving `version.workspace = true`
 * from the kit's root `[workspace.package]`. (Read by line: these manifests use
 * TOML that toml-lite does not parse, and only the one key is needed.)
 */
export function kitCrateVersion(kitDir, crate) {
  const path = join(kitDir, "crates", crate, "Cargo.toml");
  const v = manifestVersion(readFileSync(path, "utf8"), "package");
  if (typeof v === "string") return v;
  if (v?.workspace) {
    const wv = manifestVersion(readFileSync(join(kitDir, "Cargo.toml"), "utf8"), "workspace.package");
    if (typeof wv === "string") return wv;
  }
  throw new Error(`cannot resolve the version of ${crate} from ${path}`);
}

/**
 * Compare an unpacked published crate with the kit's crate directory.
 *
 * Returns one string per difference: a packaged file whose bytes differ from
 * the source file at the same path, a packaged file the source lacks, and a
 * source file under `src/` that the package lacks (a module added after
 * release). An empty array means the published crate is this source.
 */
export function compareCrateToSource(packageDir, sourceDir) {
  const diffs = [];
  const packaged = listFiles(packageDir).filter((f) => !GENERATED.has(f));
  for (const f of packaged) {
    const src = f === "Cargo.toml.orig" ? "Cargo.toml" : f;
    const srcPath = join(sourceDir, src);
    if (!existsSync(srcPath)) diffs.push(`${f}: in the published crate, not in the kit source`);
    else if (sha256(join(packageDir, f)) !== sha256(srcPath)) diffs.push(`${src}: differs from the published crate`);
  }
  const packagedSet = new Set(packaged);
  for (const f of listFiles(sourceDir).filter((p) => p.startsWith("src/"))) {
    if (!packagedSet.has(f)) diffs.push(`${f}: in the kit source, not in the published crate`);
  }
  return diffs;
}

/** The `checksum` forum-config/Cargo.lock records for `name` at `version`, if any. */
export function lockChecksum(lockText, name, version) {
  const blocks = lockText.split(/\n(?=\[\[package\]\])/);
  for (const b of blocks) {
    if (b.includes(`name = "${name}"`) && b.includes(`version = "${version}"`)) {
      const m = b.match(/checksum = "([0-9a-f]{64})"/);
      if (m) return m[1];
    }
  }
  return null;
}
