// The relay deploy checks its named indexes first. These tests read the
// deploy-relay job from workers-deploy.yml: the check must be there, able to
// stop the job, and before `wrangler deploy`. They also run the steps' own
// scripts against a stub `wrangler`, so the pass and refuse cases are the
// shipped shell, not a copy of it.

import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import { REPO_ROOT } from "./helpers/fixture-repo.mjs";

const INDEXES = ["idx_event_tags_event", "idx_event_tags_lookup", "idx_events_replaceable"];
const CHECK = "Check the relay database's named indexes";
const RECORD = "Record the rollback point";
const SECRETS = "Validate required relay secrets are set";
const shippedSteps = () =>
  parseYaml(readFileSync(join(REPO_ROOT, ".github/workflows/workers-deploy.yml"), "utf8")).jobs["deploy-relay"].steps;

const isDeploy = (s) => /^\s*wrangler\s+deploy\b/m.test(s.run ?? "");

/** What is wrong with the index check's place in a job's steps; empty when it guards the deploy. */
function problems(steps) {
  const out = [];
  const at = steps.findIndex((s) => /wrangler d1 execute\b/.test(s.run ?? "") && INDEXES.every((i) => s.run.includes(i)));
  const deploy = steps.findIndex(isDeploy);
  if (deploy < 0) out.push("no wrangler deploy step");
  if (at < 0) return [...out, "no index check"];
  if (at > deploy) out.push("index check after wrangler deploy");
  if (at < steps.findIndex((s) => s.name === SECRETS)) out.push("index check before the secrets check");
  if (steps[at].if !== undefined || steps[at]["continue-on-error"] !== undefined) out.push("index check can be skipped");
  if (/--file\b/.test(steps[at].run)) out.push("index check uses --file");
  return out;
}

describe("deploy-relay checks the named indexes before it deploys", () => {
  it("holds for the shipped workflow", () => {
    expect(problems(shippedSteps())).toEqual([]);
  });
  it("records the rollback point between the check and the deploy, without stopping the job", () => {
    const steps = shippedSteps();
    const at = steps.findIndex((s) => s.name === RECORD);
    expect(at).toBeGreaterThan(steps.findIndex((s) => s.name === CHECK));
    expect(at).toBeLessThan(steps.findIndex(isDeploy));
    expect(steps[at]["continue-on-error"]).toBe(true);
  });
  it("fails when the check is removed, moved after the deploy, or made optional", () => {
    const steps = shippedSteps();
    const check = steps.find((s) => s.name === CHECK);
    const without = steps.filter((s) => s !== check);
    expect(problems(without)).toEqual(["no index check"]);
    expect(problems([...without, check])).toEqual(["index check after wrangler deploy"]);
    expect(problems(steps.map((s) => (s === check ? { ...s, "continue-on-error": true } : s)))).toEqual([
      "index check can be skipped",
    ]);
  });
});

const dirs = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** Run one shipped step as Actions does (`bash -e`), with `wrangler` replaced by a stub shell body. */
function runStep(name, stub, env = {}, toml = (t) => t) {
  const dir = mkdtempSync(join(tmpdir(), "relay-step-"));
  dirs.push(dir);
  writeFileSync(join(dir, "wrangler.toml"), toml(readFileSync(join(REPO_ROOT, "forum-config/deploy/relay-worker.wrangler.toml"), "utf8")));
  writeFileSync(join(dir, "wrangler"), `#!/usr/bin/env bash\nprintf '%s\\n' "$*" >> "${dir}/calls"\n${stub}\n`);
  chmodSync(join(dir, "wrangler"), 0o755);
  for (const f of ["calls", "output", "summary"]) writeFileSync(join(dir, f), "");
  writeFileSync(join(dir, "step.sh"), shippedSteps().find((s) => s.name === name).run);
  const r = spawnSync("bash", ["-e", "step.sh"], {
    cwd: dir,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${dir}${delimiter}${process.env.PATH}`,
      GITHUB_OUTPUT: join(dir, "output"),
      GITHUB_STEP_SUMMARY: join(dir, "summary"),
      WORKER_NAME: "dreamlab-nostr-relay-v2",
      CLOUDFLARE_API_TOKEN: "stub-token-value",
      ...env,
    },
  });
  const read = (f) => readFileSync(join(dir, f), "utf8");
  return { status: r.status, log: r.stdout + r.stderr, calls: read("calls"), output: read("output"), summary: read("summary") };
}

const answer = (names, success = true) =>
  `cat <<'JSON'\n${JSON.stringify([{ results: names.map((name) => ({ name })), success, meta: {} }], null, 2)}\nJSON`;

describe("the index check step", () => {
  it("passes on exactly the three names, asking the database bound as DB", () => {
    const r = runStep(CHECK, answer(INDEXES));
    expect(r.log).not.toContain("::error::");
    expect(r.status).toBe(0);
    expect(r.calls).toContain("d1 execute dreamlab-relay-v2 --remote --json");
    expect(r.output).toBe("db_name=dreamlab-relay-v2\n");
    expect(r.summary).toBe("Named indexes found in `dreamlab-relay-v2`: idx_event_tags_event, idx_event_tags_lookup, idx_events_replaceable.\n");
  });
  it("takes the DB binding's database wherever it is listed, and refuses when there is none", () => {
    const other = '[[d1_databases]]\ndatabase_name = "other"\nbinding = "OTHER"\n\n';
    const first = runStep(CHECK, answer(INDEXES), {}, (t) => t.replace("[[d1_databases]]", `${other}[[d1_databases]]`));
    expect(first.output).toBe("db_name=dreamlab-relay-v2\n");
    const none = runStep(CHECK, answer(INDEXES), {}, (t) => t.replace('binding = "DB"', 'binding = "DB2"'));
    expect(none.status).toBe(1);
    expect(none.log).toContain("names no D1 database with binding DB");
    expect(none.calls).toBe("");
  });
  it.each(INDEXES)("refuses and names %s when it is missing", (gone) => {
    const r = runStep(CHECK, answer(INDEXES.filter((i) => i !== gone)));
    expect(r.status).toBe(1);
    expect(r.log).toContain(`::error::relay database dreamlab-relay-v2 is missing index(es): ${gone}.`);
  });
  it.each([
    ["no rows", answer([])],
    ["an unexpected extra name", answer([...INDEXES, "idx_other"])],
    ["success false", answer(INDEXES, false)],
    ["empty output", ":"],
    ["output that is not JSON", "echo 'no such table'"],
    ["JSON of another shape", "echo '{}'"],
    ["the right answer with a failing exit code", `${answer(INDEXES)}\nexit 1`],
  ])("refuses %s", (_label, stub) => {
    const r = runStep(CHECK, stub);
    expect(r.status).toBe(1);
    expect(r.log).toContain("::error::");
    expect(r.output).toBe("");
  });
  it("names the permission on a refused token, and never prints the token", () => {
    const r = runStep(CHECK, `echo '{"error":{"text":"Authentication error [code: 10000]"}}'\nexit 1`);
    expect(r.status).toBe(1);
    expect(r.log).toContain("D1: Read");
    expect(r.log).toContain("Authentication error [code: 10000]");
    expect(r.log).not.toContain("stub-token-value");
  });
});

describe("the rollback point step", () => {
  const env = { DB_NAME: "dreamlab-relay-v2" };
  it("writes the bookmark and the serving version to the summary", () => {
    const r = runStep(
      RECORD,
      `case "$1" in d1) echo '{"bookmark":"0000-aa"}';; *) echo '{"versions":[{"version_id":"v-1","percentage":100}]}';; esac`,
      env,
    );
    expect(r.status).toBe(0);
    expect(r.summary).toContain("`0000-aa`");
    expect(r.summary).toContain("`v-1 (100%)`");
    expect(r.log).not.toContain("::warning::");
  });
  it.each([["a failing wrangler", "exit 1"], ["empty output", ":"], ["another shape", "echo '{}'"]])(
    "warns and succeeds on %s",
    (_label, stub) => {
      const r = runStep(RECORD, stub, env);
      expect(r.status).toBe(0);
      expect(r.log.match(/::warning::/g)).toHaveLength(2);
      expect(r.summary.match(/not recorded/g)).toHaveLength(2);
    },
  );
});
