#!/usr/bin/env node
// Fail when a kit library crate published on crates.io is not the source at the
// pinned kit commit, though both carry the same version (see
// scripts/lib/kit-crate-parity.mjs for why this matters).
//
// Usage: node scripts/check-kit-crate-parity.mjs --kit <kit checkout> [--github]
//   --kit     a checkout (or export) of nostr-rust-forum at KIT_REF. When it is a
//             git checkout its HEAD must equal KIT_REF in deploy.yml.
//   --github  emit ::error:: / ::notice:: annotations.
//
// For each crate in KIT_LIBRARY_CRATES it takes the version the kit source
// declares, finds that version's `.crate` (the local Cargo cache first, then
// static.crates.io with a 10-second limit), checks the archive against the
// checksum in forum-config/Cargo.lock when the lock pins that version, unpacks
// it and compares file hashes with the kit's crate directory.
//
// Exit 0: every crate matches, or crates.io could not be reached for a crate
// that is not in the local cache (reported as SKIPPED, never as a pass).
// Exit 1: a difference, a version the registry does not have, or a checksum
// mismatch. Exit 2: usage or local errors.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  KIT_LIBRARY_CRATES,
  compareCrateToSource,
  kitCrateVersion,
  lockChecksum,
} from "./lib/kit-crate-parity.mjs";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const args = process.argv.slice(2);
const GH = args.includes("--github");
const kitArg = args[args.indexOf("--kit") + 1];
if (!args.includes("--kit") || !kitArg) {
  console.error("usage: node scripts/check-kit-crate-parity.mjs --kit <kit checkout> [--github]");
  process.exit(2);
}
const KIT = resolve(kitArg);

const err = (msg) => console.log(GH ? `::error::${msg}` : `ERROR ${msg}`);
const note = (msg) => console.log(GH ? `::notice::${msg}` : `NOTE ${msg}`);

function kitRefFromDeploy() {
  const m = readFileSync(join(ROOT, ".github/workflows/deploy.yml"), "utf8").match(/KIT_REF:\s*'([0-9a-f]{40})'/);
  if (!m) throw new Error("KIT_REF not found in .github/workflows/deploy.yml");
  return m[1];
}

/** A cached `.crate` from Cargo's registry cache, if this machine has one. */
function cachedCrate(name, version) {
  const cacheRoot = join(process.env.CARGO_HOME || join(homedir(), ".cargo"), "registry", "cache");
  if (!existsSync(cacheRoot)) return null;
  for (const index of readdirSync(cacheRoot)) {
    const p = join(cacheRoot, index, `${name}-${version}.crate`);
    if (existsSync(p)) return readFileSync(p);
  }
  return null;
}

/** `{ bytes }`, `{ missing: true }` (registry answered 404), or `{ unreachable: reason }`. */
async function downloadCrate(name, version) {
  const url = `https://static.crates.io/crates/${name}/${name}-${version}.crate`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (res.status === 404 || res.status === 403) return { missing: true };
    if (!res.ok) return { unreachable: `HTTP ${res.status}` };
    return { bytes: Buffer.from(await res.arrayBuffer()) };
  } catch (e) {
    return { unreachable: e.cause?.code || e.name || String(e) };
  }
}

async function main() {
  if (!existsSync(join(KIT, "crates"))) {
    console.error(`--kit ${KIT} has no crates/ directory`);
    return 2;
  }
  const kitRef = kitRefFromDeploy();
  if (existsSync(join(KIT, ".git"))) {
    const head = execFileSync("git", ["-C", KIT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    if (head !== kitRef) {
      err(`kit checkout is at ${head}, not KIT_REF ${kitRef}`);
      return 1;
    }
  } else {
    note(`${KIT} is not a git checkout; trusting that it is KIT_REF ${kitRef}`);
  }
  const lock = readFileSync(join(ROOT, "forum-config/Cargo.lock"), "utf8");
  const scratch = mkdtempSync(join(tmpdir(), "kit-crate-parity-"));
  let failed = 0;
  let skipped = 0;
  try {
    for (const name of KIT_LIBRARY_CRATES) {
      const version = kitCrateVersion(KIT, name);
      let bytes = cachedCrate(name, version);
      let from = "local Cargo cache";
      if (!bytes) {
        const got = await downloadCrate(name, version);
        if (got.missing) {
          err(`${name} ${version}: the kit source at ${kitRef.slice(0, 8)} declares this version, but crates.io has no such release`);
          failed++;
          continue;
        }
        if (got.unreachable) {
          console.log(`SKIPPED ${name} ${version}: crates.io unreachable (${got.unreachable}) and not in the local Cargo cache; drift NOT checked`);
          skipped++;
          continue;
        }
        bytes = got.bytes;
        from = "static.crates.io";
      }
      const want = lockChecksum(lock, name, version);
      const have = createHash("sha256").update(bytes).digest("hex");
      if (want && want !== have) {
        err(`${name} ${version}: the .crate from ${from} has sha256 ${have}, forum-config/Cargo.lock records ${want}`);
        failed++;
        continue;
      }
      const dir = join(scratch, name);
      const archive = join(scratch, `${name}.crate`);
      writeFileSync(archive, bytes);
      execFileSync("mkdir", ["-p", dir]);
      execFileSync("tar", ["-xzf", archive, "-C", dir, "--strip-components=1"]);
      const vcs = (() => {
        try {
          return JSON.parse(readFileSync(join(dir, ".cargo_vcs_info.json"), "utf8")).git?.sha1;
        } catch {
          return null;
        }
      })();
      const diffs = compareCrateToSource(dir, join(KIT, "crates", name));
      if (diffs.length) {
        err(
          `${name} ${version}: the published crate (packaged from kit ${vcs ? vcs.slice(0, 8) : "unknown commit"}) ` +
            `is not the source at KIT_REF ${kitRef.slice(0, 8)}, though both carry ${version}. ` +
            `Publish the kit's next version and move the pins to it. Differences: ${diffs.join("; ")}`,
        );
        failed++;
      } else {
        console.log(`OK ${name} ${version}: published crate (from ${from}) equals the kit source at ${kitRef.slice(0, 8)}`);
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  if (skipped) note(`${skipped} crate(s) skipped because crates.io could not be reached; this run proves nothing about them`);
  return failed ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e.stack || String(e));
    process.exit(2);
  },
);
