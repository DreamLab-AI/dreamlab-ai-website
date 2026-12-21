// Tests for the operational mirror check (audit 2026-11-26 C-2..C-5).
//
// The v2 cutover (PRs #105-#107) moved the forum to -v2 workers, new D1/R2/KV
// resources and a new admin key, but seven operational surfaces outside the
// enumerated mirror set stayed on v1 and every CI gate stayed green. Each case
// below puts ONE surface back on a v1 value, or breaks one invariant, and asserts
// the check catches it.

import { afterAll, describe, expect, it } from "vitest";
import { checkOperationalMirrors } from "../lib/config-mirrors.mjs";
import { cleanupFixtureRepos, makeFixtureRepo } from "./helpers/fixture-repo.mjs";

afterAll(cleanupFixtureRepos);

const V1_RELAY = "wss://dreamlab-nostr-relay.solitary-paper-764d.workers.dev";
const V2_RELAY = "wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev";
const V1_ADMIN = "11ed64225dd5e2c5e18f61ad43d5ad9272d08739d3a20dd25886197b0738663c";
const V2_ADMIN = "bfcf20d472f0fb143b23cb5be3fa0a040d42176b71f73ca272f6912b1d62a452";

const expectDrift = (root, needle) => {
  const result = checkOperationalMirrors(root);
  const joined = result.errors.join("\n");
  expect(result.ok, `expected drift containing ${needle}`).toBe(false);
  expect(joined, `errors were:\n${joined}`).toContain(needle);
};

describe("checkOperationalMirrors on the shipped tree", () => {
  it("passes", () => {
    const result = checkOperationalMirrors(makeFixtureRepo());
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });
});

describe("C-3: inbox-watch defaults", () => {
  it("catches the relay default left on v1", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/inbox-watch/run.mjs", `"${V2_RELAY}"`, `"${V1_RELAY}"`),
    );
    expectDrift(root, "inbox-watch-relay");
  });
  it("catches the admin default left on the retired key", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/inbox-watch/run.mjs", `"${V2_ADMIN}"`, `"${V1_ADMIN}"`),
    );
    expectDrift(root, "inbox-watch-admin");
  });
  it("fails closed when the default can no longer be found", () => {
    const root = makeFixtureRepo((r) =>
      r.edit("scripts/inbox-watch/run.mjs", (t) => t.replace(/const RELAY = [^\n]+\n/, "")),
    );
    expectDrift(root, "inbox-watch-relay");
  });
});

describe("C-4: contact embed defaults", () => {
  it("catches the relay left on v1", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/contact-embed/entry.ts", `"${V2_RELAY}"`, `"${V1_RELAY}"`),
    );
    expectDrift(root, "contact-embed-relay");
  });
  it("catches the admin recipient left on the retired key", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/contact-embed/entry.ts", `"${V2_ADMIN}"`, `"${V1_ADMIN}"`),
    );
    expectDrift(root, "contact-embed-admin");
  });
});

describe("seo-watch build environment", () => {
  it("catches the build admin left on the retired key", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/seo-watch/config.json", `"${V2_ADMIN}"`, `"${V1_ADMIN}"`),
    );
    expectDrift(root, "seo-watch-build-env");
  });
  it("catches a build endpoint left on v1", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/seo-watch/config.json", `"${V2_RELAY}"`, `"${V1_RELAY}"`),
    );
    expectDrift(root, "VITE_RELAY_URL");
  });
  it("fails closed when the build environment can no longer be found", () => {
    const root = makeFixtureRepo((r) =>
      r.edit("scripts/seo-watch/config.json", (t) => t.replace('"build_env"', '"build_env_moved"')),
    );
    expectDrift(root, "seo-watch-build-env");
  });
});

describe("C-2: backup resource set", () => {
  it("catches a v1 D1 id", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        "scripts/backup/forum-backup.sh",
        "eb33cf2f-44db-433c-9771-6db850d8b64c",
        "97c77d23-0e24-4325-ada7-1747eab4095b",
      ),
    );
    expectDrift(root, "backup-resources");
  });
  it("catches ADMIN_KV dropped from the backup", () => {
    const root = makeFixtureRepo((r) =>
      r.edit("scripts/backup/forum-backup.sh", (t) =>
        t.replace(/^\s*\[admin-kv\]="36c5f8d2157b4b3e8ef53c47c7fb68f1"\n/m, ""),
      ),
    );
    expectDrift(root, "36c5f8d2157b4b3e8ef53c47c7fb68f1");
  });
  it("catches a v1 R2 bucket", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/backup/forum-backup.sh", "R2_BUCKETS=(dreamlab-pods-v2)", "R2_BUCKETS=(dreamlab-pods)"),
    );
    expectDrift(root, "backup-resources");
  });
  it("catches a new data binding added to a worker but not to the backup", () => {
    const root = makeFixtureRepo((r) =>
      r.edit("forum-config/deploy/pod-worker.wrangler.toml", (t) =>
        t.replace(
          "[[kv_namespaces]]\nbinding = \"POD_META\"",
          "[[kv_namespaces]]\nbinding = \"NEW_STATE\"\nid = \"0123456789abcdef0123456789abcdef\"\n\n[[kv_namespaces]]\nbinding = \"POD_META\"",
        ),
      ),
    );
    expectDrift(root, "0123456789abcdef0123456789abcdef");
  });
  it("catches the crontab losing its timeout", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce("scripts/backup/crontab", "* * * timeout -k 60 7200 ", "* * * "),
    );
    expectDrift(root, "backup-crontab");
  });
});

describe("C-5: workflow worker targets", () => {
  it("catches a v1 worker name in set-worker-secrets.yml", () => {
    const root = makeFixtureRepo((r) =>
      r.edit(".github/workflows/set-worker-secrets.yml", (t) =>
        t.replace("AUTH_WORKER: dreamlab-auth-api-v2", "AUTH_WORKER: dreamlab-auth-api"),
      ),
    );
    expectDrift(root, "dreamlab-auth-api");
  });
  it("catches a v1 health-check target in workers-deploy.yml", () => {
    const root = makeFixtureRepo((r) =>
      r.edit(".github/workflows/workers-deploy.yml", (t) =>
        t.replace("dreamlab-pod-api-v2 ", "dreamlab-pod-api "),
      ),
    );
    expectDrift(root, "dreamlab-pod-api");
  });
  it("catches relay-worker put back in the automated deploy matrix", () => {
    const root = makeFixtureRepo((r) =>
      r.edit(".github/workflows/workers-deploy.yml", (t) =>
        t.replace(
          "          - kit_crate: nostr-bbs-preview-worker\n",
          "          - kit_crate: nostr-bbs-relay-worker\n            config: relay-worker\n            worker_name: dreamlab-nostr-relay-v2\n          - kit_crate: nostr-bbs-preview-worker\n",
        ),
      ),
    );
    expectDrift(root, "relay-worker");
  });
  it("catches a push trigger added to workers-deploy.yml", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(".github/workflows/workers-deploy.yml", "\non:\n", "\non:\n  push:\n    branches: [main]\n"),
    );
    expectDrift(root, "workflow-relay: workers-deploy.yml must trigger on workflow_dispatch only");
  });
  it("catches a default dispatch that would deploy the relay", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(".github/workflows/workers-deploy.yml", "        default: workers\n", "        default: all\n"),
    );
    expectDrift(root, "workflow-relay: the dispatch input `target` must default to workers");
  });
  it("catches the relay job no longer gated on the dispatch target", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(".github/workflows/workers-deploy.yml", "      && (inputs.target == 'relay' || inputs.target == 'all')\n", ""),
    );
    expectDrift(root, "workflow-relay: deploy-relay must run only when inputs.target is relay or all");
  });
  it("catches the relay job deploying without the pre-deploy gate", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "  deploy-relay:\n    name: Deploy relay worker (dreamlab-nostr-relay-v2)\n    needs: [gate]\n",
        "  deploy-relay:\n    name: Deploy relay worker (dreamlab-nostr-relay-v2)\n",
      ),
    );
    expectDrift(root, "workflow-relay: deploy-relay must need the pre-deploy gate");
  });
  // The relay job's own guard (deploy-rust carries the same line earlier in the file).
  const RELAY_TAIL = "      && needs.gate.outputs.passed == 'true'\n      && (inputs.target == 'relay' || inputs.target == 'all')\n";
  it("catches the relay job runnable from a branch other than the default branch", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      && github.ref == format('refs/heads/{0}', github.event.repository.default_branch)\n" + RELAY_TAIL,
        RELAY_TAIL,
      ),
    );
    expectDrift(root, "workflow-relay: deploy-relay must run only from the default branch");
  });
  it("catches a branch guard that compares against a branch name typed by hand", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      && github.ref == format('refs/heads/{0}', github.event.repository.default_branch)\n" + RELAY_TAIL,
        "      && github.ref != 'refs/heads/main'\n" + RELAY_TAIL,
      ),
    );
    expectDrift(root, "workflow-relay: deploy-relay must run only from the default branch");
  });
  it("catches a branch guard that is or-ed away", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      && (inputs.target == 'relay' || inputs.target == 'all')\n",
        "      && (inputs.target == 'relay' || inputs.target == 'all')\n      || inputs.target == 'relay'\n",
      ),
    );
    expectDrift(root, "workflow-relay: deploy-relay must run only from the default branch");
  });
  it("catches the branch guard moved out of the job's condition into a comment", () => {
    const root = makeFixtureRepo((r) => {
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      && github.ref == format('refs/heads/{0}', github.event.repository.default_branch)\n" + RELAY_TAIL,
        RELAY_TAIL,
      );
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "  deploy-relay:\n",
        "  # github.ref == format('refs/heads/{0}', github.event.repository.default_branch)\n  deploy-relay:\n",
      );
    });
    expectDrift(root, "workflow-relay: deploy-relay must run only from the default branch");
  });
  // Review 2026-12-21, finding 5: every deploy job, enumerated, needs the guard.
  const GUARD = "      && github.ref == format('refs/heads/{0}', github.event.repository.default_branch)\n";
  const RUST_IF = "  deploy-rust:\n    name: Deploy Rust Workers\n    needs: [gate]\n    if: |\n      github.repository == 'DreamLab-AI/dreamlab-ai-website'\n";
  it("catches deploy-rust runnable from a branch other than the default branch", () => {
    const root = makeFixtureRepo((r) => r.replaceOnce(".github/workflows/workers-deploy.yml", RUST_IF + GUARD, RUST_IF));
    expectDrift(root, "workflow-deploy: job deploy-rust must run only from the default branch");
  });
  it("catches a deploy-rust branch guard that is or-ed away", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      && inputs.target != 'relay'\n",
        "      && inputs.target != 'relay'\n      || inputs.target == 'workers'\n",
      ),
    );
    expectDrift(root, "workflow-deploy: job deploy-rust must run only from the default branch");
  });
  it("catches a deploy-rust branch guard that compares against a branch name typed by hand", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(".github/workflows/workers-deploy.yml", RUST_IF + GUARD, RUST_IF + "      && github.ref == 'refs/heads/main'\n"),
    );
    expectDrift(root, "workflow-deploy: job deploy-rust must run only from the default branch");
  });
  it("catches a new deploy job added without the branch guard", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "  health-check:\n",
        "  deploy-search:\n    needs: [gate]\n    if: needs.gate.outputs.passed == 'true'\n    runs-on: ubuntu-latest\n    steps:\n      - run: npx wrangler deploy\n\n  health-check:\n",
      ),
    );
    expectDrift(root, "workflow-deploy: job deploy-search must run only from the default branch");
  });
  it("catches a job of any name added without the guard, deploying or not", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "  health-check:\n",
        "  publish:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n\n  health-check:\n",
      ),
    );
    expectDrift(root, "workflow-deploy: job publish must run only from the default branch");
  });
  it("catches a deploy step slipped into a job listed as deploying nothing", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      - name: Wait for propagation\n        run: sleep 10\n",
        "      - name: Wait for propagation\n        run: sleep 10\n      - run: npx wrangler deploy\n",
      ),
    );
    expectDrift(root, "workflow-deploy: job health-check is listed as deploying nothing");
  });
  it("accepts the guard with a parenthesised || inside one of its terms", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(
        ".github/workflows/workers-deploy.yml",
        "      && inputs.target != 'relay'\n",
        "      && (inputs.target == 'workers' || inputs.target == 'all')\n",
      ),
    );
    const result = checkOperationalMirrors(root);
    expect(result.errors).toEqual([]);
  });
  it("catches the relay job naming a worker other than the relay manifest's", () => {
    const root = makeFixtureRepo((r) =>
      r.replaceOnce(".github/workflows/workers-deploy.yml", "      WORKER_NAME: dreamlab-nostr-relay-v2\n", "      WORKER_NAME: dreamlab-nostr-relay-v3\n"),
    );
    expectDrift(root, "workflow-relay: deploy-relay WORKER_NAME");
  });
  it("catches the unprovisioned search worker put in the deploy matrix", () => {
    const root = makeFixtureRepo((r) =>
      r.edit(".github/workflows/workers-deploy.yml", (t) =>
        t.replace(
          "          - kit_crate: nostr-bbs-preview-worker\n",
          "          - kit_crate: nostr-bbs-search-worker\n            config: search-worker\n            worker_name: dreamlab-search-api-v2\n          - kit_crate: nostr-bbs-preview-worker\n",
        ),
      ),
    );
    expectDrift(root, "search-worker");
  });
});
