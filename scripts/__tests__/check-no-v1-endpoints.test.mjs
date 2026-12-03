import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { findV1References, trackedFiles } from "../check-no-v1-endpoints.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dirs = [];
const fixture = (files) => {
  const root = mkdtempSync(join(tmpdir(), "v1guard-"));
  dirs.push(root);
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), body);
  }
  return root;
};
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

const V1 = "wss://dreamlab-nostr-relay.solitary-paper-764d.workers.dev";
const V2 = "wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev";

describe("check-no-v1-endpoints", () => {
  it("flags a v1 host with file and line", () => {
    const root = fixture({ "scripts/x.mjs": `// a\nconst R = '${V1}';\n` });
    expect(findV1References(root, ["scripts/x.mjs"])).toMatchObject([{ file: "scripts/x.mjs", line: 2 }]);
  });
  it("flags every one of the five hostnames", () => {
    const names = ["nostr-relay", "auth-api", "pod-api", "search-api", "link-preview"];
    const root = fixture({ "a.txt": names.map((n) => `https://dreamlab-${n}.solitary-paper-764d.workers.dev`).join("\n") });
    expect(findV1References(root, ["a.txt"])).toHaveLength(5);
  });
  it("accepts v2 hosts", () => {
    const root = fixture({ "a.mjs": `const R = '${V2}';` });
    expect(findV1References(root, ["a.mjs"])).toEqual([]);
  });
  it("allows historical paths", () => {
    const root = fixture({
      "docs/archive/x.md": V1,
      "docs/sprint/x.md": V1,
      "docs/estate-closeout/x.json": V1,
      "docs/prd/x.md": V1,
      "docs/security/audit-2026-11-26/x.md": V1,
    });
    const files = ["docs/archive/x.md", "docs/sprint/x.md", "docs/estate-closeout/x.json", "docs/prd/x.md", "docs/security/audit-2026-11-26/x.md"];
    expect(findV1References(root, files)).toEqual([]);
  });
  it("flags a v1 host listed beside its v2 successor", () => {
    const root = fixture({ "b.toml": `hosts = "dreamlab-pod-api.solitary-paper-764d.workers.dev, dreamlab-pod-api-v2.solitary-paper-764d.workers.dev"` });
    expect(findV1References(root, ["b.toml"])).toHaveLength(1);
  });
  it("flags a pod alias to a v1 host", () => {
    const root = fixture({ "deploy.yml": `POD_API_ALIASES:"https://dreamlab-pod-api.solitary-paper-764d.workers.dev"` });
    expect(findV1References(root, ["deploy.yml"])).toHaveLength(1);
  });
  // reads every tracked file (about 4 s locally), so past Vitest's 5 s default on a slow runner
  it("passes on the shipped tree", () => {
    expect(findV1References(REPO, trackedFiles(REPO))).toEqual([]);
  }, 30_000);
});
