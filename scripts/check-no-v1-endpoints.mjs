#!/usr/bin/env node
// Guard: fail if a tracked file names a retired v1 worker host.
//
// The forum and React site run on the -v2 workers. The v1 hosts (the same names
// without `-v2`) still accept writes and silently do nothing visible, so a probe
// or script aimed at one looks like it worked. This stops them coming back.
//
//   node scripts/check-no-v1-endpoints.mjs
//
// Allowed, by design:
//   - historical records (docs/archive, docs/sprint, docs/estate-closeout,
//     docs/prd, dated docs/security/audit-* packs);
//   - this guard and its tests;
//   - the deploy.yml POD_API_ALIASES line, which deliberately rewrites old pod
//     links inside migrated posts;
//   - any line that also names the matching -v2 host: the intentional "serve
//     both" lists (preview-worker allow-list/bindings, [preview] allowed_hosts).

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// v1 hostname = worker name immediately followed by `.solitary`; the v2 names
// carry `-v2` before the dot, so they do not match.
export const V1_HOST = /dreamlab-(?:nostr-relay|auth-api|pod-api|search-api|link-preview)\.solitary-paper-764d/;

export const ALLOWED_PREFIXES = [
  "docs/archive/",
  "docs/sprint/",
  "docs/estate-closeout/",
  "docs/prd/",
  "docs/security/audit-",
];

export const ALLOWED_FILES = new Set([
  "scripts/check-no-v1-endpoints.mjs",
  "scripts/__tests__/check-no-v1-endpoints.test.mjs",
  // Fixtures that deliberately put a surface back on v1 to prove the mirror check fails.
  "scripts/__tests__/operational-mirrors.test.mjs",
]);

export const isAllowedLine = (line) =>
  line.includes("POD_API_ALIASES") || /dreamlab-[a-z-]+-v2\.solitary-paper-764d/.test(line);

export const isAllowedPath = (file) =>
  ALLOWED_FILES.has(file) || ALLOWED_PREFIXES.some((p) => file.startsWith(p));

/** Scan the given repo-relative paths under `root`; returns [{file, line, text}]. */
export function findV1References(root, files) {
  const hits = [];
  for (const file of files) {
    if (isAllowedPath(file)) continue;
    let text;
    try {
      text = readFileSync(resolve(root, file), "utf8");
    } catch {
      continue; // deleted in the working tree, or unreadable
    }
    if (text.includes("\0")) continue; // binary
    text.split("\n").forEach((l, i) => {
      if (V1_HOST.test(l) && !isAllowedLine(l)) hits.push({ file, line: i + 1, text: l.trim().slice(0, 160) });
    });
  }
  return hits;
}

export function trackedFiles(root) {
  return execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 64 * 1024 * 1024 })
    .toString("utf8")
    .split("\0")
    .filter(Boolean);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const hits = findV1References(root, trackedFiles(root));
  if (hits.length) {
    console.error("v1 worker endpoints found (use the -v2 hosts; see scripts/seed/lib/endpoints.mjs):");
    for (const h of hits) console.error(`  ${h.file}:${h.line}: ${h.text}`);
    console.error(`\n${hits.length} reference(s). Allow-list lives in scripts/check-no-v1-endpoints.mjs.`);
    process.exit(1);
  }
  console.log("check-no-v1-endpoints: ok");
}
