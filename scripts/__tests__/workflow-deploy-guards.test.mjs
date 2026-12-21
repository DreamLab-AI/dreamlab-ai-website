// Review 2026-12-21, finding 12: every workflow job that names a Cloudflare
// secret or pushes to gh-pages runs only from the default branch. The check
// enumerates .github/workflows, so a new deploy workflow cannot skip the guard.

import { afterAll, describe, expect, it } from "vitest";
import { checkOperationalMirrors, checkWorkflowFileGuards } from "../lib/config-mirrors.mjs";
import { REPO_ROOT, cleanupFixtureRepos, makeFixtureRepo } from "./helpers/fixture-repo.mjs";

afterAll(cleanupFixtureRepos);

const GUARD = "github.ref == format('refs/heads/{0}', github.event.repository.default_branch)";
const wf = (jobBody) => `name: t\non:\n  workflow_dispatch:\njobs:\n  j:\n    runs-on: ubuntu-latest\n${jobBody}`;
const STEP = "    steps:\n      - run: curl -H \"$T\"\n        env:\n          T: ${{ secrets.CLOUDFLARE_API_TOKEN }}\n";
const errs = (text) => checkWorkflowFileGuards(text, "t.yml");

describe("checkWorkflowFileGuards on synthetic workflows", () => {
  it("passes a job carrying the guard", () => {
    expect(errs(wf(`    if: ${GUARD}\n${STEP}`))).toEqual([]);
  });
  it("fails a job without the guard", () => {
    expect(errs(wf(STEP))[0]).toContain("job j deploys or writes secrets");
  });
  it("passes a guard combined with other conditions by &&", () => {
    expect(errs(wf(`    if: |\n      github.repository == 'a/b'\n      && ${GUARD}\n      && needs.gate.outputs.passed == 'true'\n${STEP}`))).toEqual([]);
    expect(errs(wf(`    if: \${{ ${GUARD} && (always()) }}\n${STEP}`))).toEqual([]);
  });
  it("does not count a guard or-ed with anything", () => {
    expect(errs(wf(`    if: ${GUARD} || github.event_name == 'push'\n${STEP}`))).toHaveLength(1);
  });
  it("catches a gh-pages push without a Cloudflare secret", () => {
    const body = "    steps:\n      - uses: peaceiris/actions-gh-pages@v3\n        with:\n          publish_branch: gh-pages\n";
    expect(errs(wf(body))).toHaveLength(1);
    expect(errs(wf(`    if: ${GUARD}\n${body}`))).toEqual([]);
  });
  it("does not check a workflow with no Cloudflare secret or gh-pages push", () => {
    expect(errs(wf("    steps:\n      - run: echo hi\n        env:\n          X: ${{ secrets.OTHER }}\n"))).toEqual([]);
  });
  it("leaves a reusable-workflow job without secrets: inherit exempt", () => {
    expect(errs("name: t\non: push\njobs:\n  gate:\n    uses: ./.github/workflows/test-and-lint.yml\n")).toEqual([]);
  });
  it("checks a reusable-workflow job that passes secrets: inherit", () => {
    expect(errs("name: t\non: push\njobs:\n  gate:\n    uses: ./.github/workflows/x.yml\n    secrets: inherit\n")).toHaveLength(1);
  });
});

describe("every workflow under .github/workflows", () => {
  it("has the default-branch guard on every Cloudflare or gh-pages job", () => {
    const guardErrors = checkOperationalMirrors(REPO_ROOT).errors.filter((e) => e.includes("deploys or writes secrets"));
    expect(guardErrors).toEqual([]);
  });
  it("names deploy.yml and all three secret workflows when one loses the guard", () => {
    const root = makeFixtureRepo((r) => {
      r.edit(".github/workflows/set-relay-vapid-secret.yml", (t) => t.replace(GUARD, "true"));
    });
    expect(checkOperationalMirrors(root).errors.join("\n")).toContain("set-relay-vapid-secret.yml job set-vapid");
  });
});
