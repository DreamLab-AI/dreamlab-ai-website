#!/usr/bin/env node
// Build the thedreamlab.uk copy of the site from a finished dist/.
//
//   node scripts/build-uk-mirror.mjs dist dist-uk
//
// The copy holds the main site only. The forum and the BBS stay at
// dreamlab-ai.com, because passkeys and the auth Worker are bound to that
// origin: their paths on the mirror lead there, deep links included.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const MAIN_ORIGIN = "https://dreamlab-ai.com";
/** Top-level directories of dist/ that are not copied. */
export const FORUM_DIRS = ["community", "bbs"];

/** The script that sends a forum path to the main site, keeping path, query and fragment. */
export const FORUM_REDIRECT = `(function(){var l=window.location;if(/^\\/(community|bbs)(\\/|$)/.test(l.pathname)){l.replace(${JSON.stringify(MAIN_ORIGIN)}+l.pathname+l.search+l.hash);}})();`;

const stub = (path) => `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>DreamLab community</title>
<link rel="canonical" href="${MAIN_ORIGIN}${path}">
<script>${FORUM_REDIRECT}</script>
<noscript><meta http-equiv="refresh" content="0; url=${MAIN_ORIGIN}${path}"></noscript>
</head><body><p>The community forum is at <a href="${MAIN_ORIGIN}${path}">dreamlab-ai.com${path}</a>.</p></body></html>
`;

export function buildUkMirror(from, to) {
  const src = resolve(from);
  const out = resolve(to);
  if (!existsSync(join(src, "index.html"))) throw new Error(`${from} holds no index.html; build the site first`);
  const notFound = join(src, "404.html");
  if (!existsSync(notFound)) throw new Error(`${from} holds no 404.html; create the SPA routing files first`);
  const inside = relative(src, out);
  if (inside === "" || !inside.startsWith("..")) throw new Error("the mirror must be built outside the source directory");

  rmSync(out, { recursive: true, force: true });
  cpSync(src, out, {
    recursive: true,
    filter: (path) => !FORUM_DIRS.includes(relative(src, path)) && relative(src, path) !== "CNAME",
  });
  for (const path of ["/community/", "/community/bbs/", "/bbs/"]) {
    const file = join(out, path, "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, stub(path));
  }
  // GitHub Pages answers every unknown path with 404.html, forum deep links included.
  const html = readFileSync(notFound, "utf8");
  const at = html.indexOf("<script>");
  if (at < 0) throw new Error("404.html holds no <script> to run before");
  writeFileSync(join(out, "404.html"), `${html.slice(0, at)}<script>${FORUM_REDIRECT}</script>\n${html.slice(at)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [from, to] = process.argv.slice(2);
  if (!from || !to) {
    console.error("usage: node scripts/build-uk-mirror.mjs <dist> <output>");
    process.exit(2);
  }
  buildUkMirror(from, to);
  console.log(`Built the thedreamlab.uk copy in ${to}, without ${FORUM_DIRS.join(" and ")}`);
}
