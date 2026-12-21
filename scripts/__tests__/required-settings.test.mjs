// Operator jobs and provisioning scripts carry no Agentbox path defaults
// (estate audit 2026-12-20): each path is a required setting, and a run
// without it stops with exit code 2 and names the setting, before reading a
// key, touching the network or writing anything.

import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MissingSettingError, requiredSetting } from "../lib/required-setting.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const homes = [];
afterAll(() => homes.forEach((h) => rmSync(h, { recursive: true, force: true })));

describe("requiredSetting", () => {
  it("returns a set value", () => {
    expect(requiredSetting("X_DIR", "state", { X_DIR: "/srv/x" })).toBe("/srv/x");
  });
  it("refuses an unset or blank value and names the setting", () => {
    for (const env of [{}, { X_DIR: "" }, { X_DIR: "  " }]) {
      expect(() => requiredSetting("X_DIR", "state", env)).toThrow(MissingSettingError);
      expect(() => requiredSetting("X_DIR", "state", env)).toThrow(/X_DIR is not set \(state\)/);
    }
  });
});

/**
 * Run a script with a bare environment: an empty HOME, the given variables and
 * no network relay overrides. A script that stops on a missing setting never
 * reaches its network calls, so nothing here leaves the process.
 */
function runBare(rel, extraEnv = {}, args = []) {
  const home = mkdtempSync(join(tmpdir(), "required-setting-"));
  homes.push(home);
  const res = spawnSync(process.execPath, [join(REPO, rel), ...args], {
    cwd: REPO,
    env: { PATH: process.env.PATH, HOME: home, ...extraEnv },
    encoding: "utf8",
    timeout: 20000,
  });
  return { ...res, home, out: res.stdout + res.stderr };
}

const CASES = [
  { rel: "scripts/inbox-watch/run.mjs", args: ["--dry-run"], setting: "INBOX_WATCH_DIR" },
  { rel: "scripts/seo-watch/run.mjs", args: ["status"], setting: "SEO_WATCH_STATE_DIR" },
  { rel: "scripts/seed/provision-website-info.mjs", args: ["--dry-run"], setting: "INBOX_WATCH_DIR" },
  {
    rel: "scripts/seed/provision-website-info.mjs",
    args: ["--dry-run"],
    env: { INBOX_WATCH_DIR: "/nonexistent" },
    setting: "AGENTBOX_ENV_FILE",
  },
  { rel: "scripts/seed/provision-members-dream.mjs", args: ["--dry-run"], setting: "TREASURY_KEY_FILE" },
  {
    rel: "scripts/seed/provision-members-dream.mjs",
    args: ["--dry-run"],
    env: { TREASURY_KEY_FILE: "/nonexistent" },
    setting: "PROVISION_LEDGER",
  },
  {
    rel: "scripts/seed/provision-members-dream.mjs",
    args: ["--dry-run"],
    env: { TREASURY_KEY_FILE: "/nonexistent", PROVISION_LEDGER: "/nonexistent" },
    setting: "AGENTBOX_ENV",
  },
  { rel: "scripts/seed/provision-poker-citizen.mjs", setting: "POKER_CITIZEN_KEY_FILE" },
  { rel: "scripts/seed/provision-carol-agent-key.mjs", setting: "AGENTBOX_ENV" },
  { rel: "scripts/seed/provision-junkiejarvis-relay.mjs", setting: "AGENTBOX_ENV" },
  { rel: "scripts/seed/provision-mirror-child.mjs", setting: "AGENTBOX_ENV" },
  {
    rel: "scripts/seed/provision-mirror-child.mjs",
    env: { AGENTBOX_ENV: "/nonexistent" },
    setting: "NOSTR_MIRROR_DIR",
  },
];

describe("no silent Agentbox path defaults", () => {
  for (const c of CASES) {
    it(`${c.rel} stops with exit 2 when ${c.setting} is unset`, () => {
      const res = runBare(c.rel, c.env, c.args);
      expect(res.status, res.out).toBe(2);
      expect(res.out).toContain(`${c.setting} is not set`);
      expect(res.out).not.toMatch(/agentbox\/\.env|\.agentbox\//);
      expect(readdirSync(res.home)).toEqual([]);
    });
  }
});
