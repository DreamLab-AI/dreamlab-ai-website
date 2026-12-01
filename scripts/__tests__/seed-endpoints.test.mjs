// The seed/probe scripts import their worker hosts from scripts/seed/lib/endpoints.mjs.
// Pin its defaults to the deploy.yml env block so the two cannot drift, and so a
// retired v1 host can never become a script default again.

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DEPLOY = readFileSync(resolve(ROOT, ".github/workflows/deploy.yml"), "utf8");
const ENV_KEYS = ["RELAY_URL", "AUTH_API_URL", "POD_API_URL", "SEARCH_API_URL", "LINK_PREVIEW_API_URL"];

const deployValue = (key) => {
  const m = DEPLOY.match(new RegExp(`^\\s+${key}:\\s*['"]([^'"]+)['"]`, "m"));
  if (!m) throw new Error(`${key} not found in deploy.yml env block`);
  return m[1];
};

const load = async () => {
  vi.resetModules();
  return import("../seed/lib/endpoints.mjs");
};

afterEach(() => vi.unstubAllEnvs());

describe("seed endpoints", () => {
  it("defaults equal the deploy.yml env block", async () => {
    for (const k of ENV_KEYS) vi.stubEnv(k, "");
    const e = await load();
    expect(e.RELAY_URL).toBe(deployValue("VITE_RELAY_URL"));
    expect(e.AUTH_API_URL).toBe(deployValue("VITE_AUTH_API_URL"));
    expect(e.POD_API_URL).toBe(deployValue("VITE_POD_API_URL"));
    expect(e.SEARCH_API_URL).toBe(deployValue("VITE_SEARCH_API_URL"));
    expect(e.LINK_PREVIEW_API_URL).toBe(deployValue("VITE_LINK_PREVIEW_API_URL"));
  });

  it("every default is a -v2 worker", async () => {
    for (const k of ENV_KEYS) vi.stubEnv(k, "");
    const e = await load();
    for (const k of ENV_KEYS) expect(e[k], k).toMatch(/-v2\.solitary-paper-764d\.workers\.dev$/);
  });

  it("derives the relay HTTP origin from the websocket URL", async () => {
    for (const k of ENV_KEYS) vi.stubEnv(k, "");
    const e = await load();
    expect(e.RELAY_HTTP).toBe(deployValue("VITE_RELAY_URL").replace("wss:", "https:"));
  });

  it("honours env overrides", async () => {
    vi.stubEnv("RELAY_URL", "ws://localhost:8787");
    const e = await load();
    expect(e.RELAY_URL).toBe("ws://localhost:8787");
    expect(e.RELAY_HTTP).toBe("http://localhost:8787");
  });
});
