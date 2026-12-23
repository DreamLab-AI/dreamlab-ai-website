// The thedreamlab.uk copy: the main site is copied, the forum is not, and
// every forum address on the mirror leads to the same address on the main site.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildUkMirror, FORUM_REDIRECT } from "../build-uk-mirror.mjs";

let root;
const put = (path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const read = (path) => readFileSync(join(root, path), "utf8");

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "uk-mirror-"));
  put("dist/index.html", "home");
  put("dist/404.html", "<html><head><script>original()</script></head></html>");
  put("dist/CNAME", "dreamlab-ai.com");
  put("dist/team/index.html", "team");
  put("dist/images/community/photo.webp", "photo");
  put("dist/community/index.html", "FORUM");
  put("dist/community/app.wasm", "wasm");
  put("dist/community/bbs/index.html", "BBS");
  put("dist/bbs/index.html", "BBS redirect");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** Where FORUM_REDIRECT sends a visitor, or null when it leaves them alone. */
const sentTo = (pathname, search = "", hash = "") => {
  let target = null;
  runInNewContext(FORUM_REDIRECT, { window: { location: { pathname, search, hash, replace: (u) => (target = u) } } });
  return target;
};

describe("the thedreamlab.uk copy", () => {
  it("copies the site and leaves the source alone", () => {
    buildUkMirror(join(root, "dist"), join(root, "uk"));
    expect(read("uk/index.html")).toBe("home");
    expect(read("uk/team/index.html")).toBe("team");
    expect(read("uk/images/community/photo.webp")).toBe("photo");
    expect(read("dist/community/index.html")).toBe("FORUM");
    expect(read("dist/404.html")).not.toContain("dreamlab-ai.com");
  });

  it("carries no forum files and no address of the main site", () => {
    buildUkMirror(join(root, "dist"), join(root, "uk"));
    expect(existsSync(join(root, "uk/community/app.wasm"))).toBe(false);
    expect(existsSync(join(root, "uk/CNAME"))).toBe(false);
    for (const path of ["community", "community/bbs", "bbs"]) {
      expect(read(`uk/${path}/index.html`)).toContain(`url=https://dreamlab-ai.com/${path}/`);
    }
  });

  it("removes what an earlier build left behind", () => {
    put("uk/old.html", "old");
    buildUkMirror(join(root, "dist"), join(root, "uk"));
    expect(existsSync(join(root, "uk/old.html"))).toBe(false);
  });

  it("asks about forum paths before the page's own 404 script", () => {
    buildUkMirror(join(root, "dist"), join(root, "uk"));
    const html = read("uk/404.html");
    expect(html.indexOf(FORUM_REDIRECT)).toBeGreaterThan(0);
    expect(html.indexOf(FORUM_REDIRECT)).toBeLessThan(html.indexOf("original()"));
  });

  it("keeps path, query and fragment of a forum link", () => {
    expect(sentTo("/community/welcome/s1/t2", "?focus=ab", "#x")).toBe(
      "https://dreamlab-ai.com/community/welcome/s1/t2?focus=ab#x",
    );
    expect(sentTo("/bbs")).toBe("https://dreamlab-ai.com/bbs");
  });

  it("leaves other paths alone", () => {
    for (const path of ["/", "/team/", "/communityx", "/images/community/", "//evil.example/community/"]) {
      expect(sentTo(path)).toBe(null);
    }
  });

  it("refuses an unfinished dist and an output inside it", () => {
    expect(() => buildUkMirror(join(root, "dist"), join(root, "dist/uk"))).toThrow(/outside/);
    expect(() => buildUkMirror(join(root, "dist"), join(root, "dist"))).toThrow(/outside/);
    rmSync(join(root, "dist/404.html"));
    expect(() => buildUkMirror(join(root, "dist"), join(root, "uk"))).toThrow(/404/);
  });
});
