# Deployment Overview -- DreamLab AI

**Last updated:** 2026-12-21 | [Back to Documentation Index](../README.md)

---

## Table of Contents

- [Architecture](#architecture)
- [CI/CD Pipeline](#cicd-pipeline)
- [Static Sites](#static-sites)
- [Cloudflare Workers](#cloudflare-workers)
- [Environments](#environments)
- [Required Secrets](#required-secrets)
- [DNS Records](#dns-records)
- [Operator-host jobs](#operator-host-jobs)
- [Related Documents](#related-documents)

---

## Architecture

> Workers serve live traffic on `*.solitary-paper-764d.workers.dev`. The branded subdomains (`api.`/`pods.`/`preview.`/`relay.`/`search.dreamlab-ai.com`) are the documented end-state but are **not provisioned in DNS** (verified 2026-06-09; see `.github/workflows/deploy.yml` env comments).

```mermaid
graph TB
    subgraph "Client Browser"
        BROWSER[Browser]
    end

    subgraph "CDN: GitHub Pages"
        REACT[React Main Site<br/>dreamlab-ai.com /]
        LEPTOS[Leptos Forum Client<br/>dreamlab-ai.com /community/]
    end

    subgraph "Cloudflare Edge"
        CF_EDGE[TLS Termination + Routing]
    end

    subgraph "Rust Workers (WASM) — live on *.solitary-paper-764d.workers.dev"
        AUTH_W[auth-worker<br/>dreamlab-auth-api-v2]
        POD_W[pod-worker<br/>dreamlab-pod-api-v2]
        PREVIEW_W[preview-worker<br/>dreamlab-link-preview-v2]
        RELAY_W[relay-worker<br/>dreamlab-nostr-relay-v2]
        SEARCH_W[search-worker<br/>dreamlab-search-api-v2<br/>not provisioned]
    end

    subgraph "Cloudflare Storage"
        D1_AUTH[(D1: dreamlab-auth-v2)]
        D1_RELAY[(D1: dreamlab-relay-v2)]
        KV_SESSIONS[(KV: SESSIONS)]
        KV_POD_META[(KV: POD_META)]
        KV_SEARCH[(KV: SEARCH_CONFIG)]
        R2_PODS[(R2: dreamlab-pods-v2)]
        R2_VECTORS[(R2: dreamlab-vectors-v2)]
        DO[DO: NostrRelayDO]
    end

    BROWSER --> REACT
    BROWSER --> LEPTOS
    BROWSER --> CF_EDGE

    CF_EDGE --> AUTH_W
    CF_EDGE --> POD_W
    CF_EDGE --> PREVIEW_W
    CF_EDGE -- "WSS" --> RELAY_W
    CF_EDGE --> SEARCH_W

    AUTH_W --> D1_AUTH
    AUTH_W --> KV_SESSIONS
    AUTH_W --> KV_POD_META
    AUTH_W --> R2_PODS

    POD_W --> R2_PODS
    POD_W --> KV_POD_META

    PREVIEW_W -- "Outbound fetch" --> EXTERNAL[External URLs]

    RELAY_W --> D1_RELAY
    RELAY_W --> DO

    SEARCH_W --> R2_VECTORS
    SEARCH_W --> KV_SEARCH
```

---

## CI/CD Pipeline

### deploy.yml -- Static Sites

Triggers on push to `main` when a path listed in the workflow changes (site source, `forum-config/**`, `scripts/**`, package files or the workflow itself), or on manual dispatch. Guard: `if: github.repository == 'DreamLab-AI/dreamlab-ai-website'`

```mermaid
flowchart LR
    PUSH[Push to main] --> CHECKOUT[Checkout code]
    CHECKOUT --> PARALLEL

    subgraph PARALLEL [Parallel Build]
        direction TB
        REACT_BUILD[npm ci<br/>npm run build<br/>React main site -> dist/]
        LEPTOS_BUILD[Install Rust + Trunk<br/>trunk build --release<br/>Leptos forum -> WASM]
        LEPTOS_BUILD --> WASM_OPT[wasm-opt -Oz<br/>Optimize WASM binary]
    end

    PARALLEL --> COPY[Copy forum output<br/>to dist/community/]
    COPY --> DEPLOY_PAGES[Push dist/ to<br/>gh-pages branch]
    DEPLOY_PAGES --> LIVE[Live on<br/>dreamlab-ai.com]
```

### workers-deploy.yml -- Cloudflare Workers

Runs on **manual dispatch only**, from the default branch, after the pre-deploy gate. A push or a merged re-pin deploys no Worker. The `target` input chooses `workers` (default: auth, pod and link preview), `relay`, or `all`. The search Worker is not provisioned and not deployed. The workflow clones the `nostr-rust-forum` kit at `KIT_REF` (set in the workflow, identical in `deploy.yml` and `rust-ci.yml`, and recorded in the [compatibility record](../architecture/kit-compatibility-record.md)), overlays the matching `forum-config/deploy/*.wrangler.toml`, checks that the Worker's required secrets exist, then builds and deploys. Guard: `if: github.repository == 'DreamLab-AI/dreamlab-ai-website'`

```mermaid
flowchart LR
    DISPATCH[Manual dispatch<br/>target: workers, relay or all] --> GATE[Pre-deploy gate]
    GATE --> CLONE[Clone kit at pinned KIT_REF<br/>overlay forum-config/deploy/*.wrangler.toml]
    CLONE --> SETUP[Install Rust toolchain<br/>+ wasm32-unknown-unknown<br/>+ worker-build + wrangler 3.114.17]

    SETUP --> RUST_BUILD

    subgraph RUST_BUILD [Rust Builds for the chosen target]
        direction TB
        AUTH_BUILD[worker-build --release<br/>auth-worker]
        POD_BUILD[worker-build --release<br/>pod-worker]
        PREVIEW_BUILD[worker-build --release<br/>preview-worker]
        RELAY_BUILD[worker-build --release<br/>relay-worker<br/>target relay or all]
    end

    RUST_BUILD --> DEPLOY_ALL

    subgraph DEPLOY_ALL [Deploy the chosen Workers]
        direction TB
        DEPLOY_AUTH[wrangler deploy<br/>dreamlab-auth-api-v2]
        DEPLOY_POD[wrangler deploy<br/>dreamlab-pod-api-v2]
        DEPLOY_PREVIEW[wrangler deploy<br/>dreamlab-link-preview-v2]
        DEPLOY_RELAY[wrangler deploy<br/>dreamlab-nostr-relay-v2]
    end
```

---

## Static Sites

### React Main Site

| Property | Value |
|----------|-------|
| Source | `src/` (React 18 + Vite + TypeScript) |
| Build command | `npm run build` |
| Output | `dist/` |
| Deploy target | `gh-pages` branch |
| Domain | `dreamlab-ai.com` |
| CNAME | `public/CNAME` |

### Leptos Forum Client

| Property | Value |
|----------|-------|
| Source | `nostr-rust-forum` kit (cloned at build time), overlaid with `forum-config/` |
| Build command | `trunk build --release` |
| Optimization | `wasm-opt -Oz` (target: <2 MB gzipped) |
| Output | Copied to `dist/community/` |
| Route | All `/community/*` paths serve the Leptos SPA |

---

## Cloudflare Workers

### Rust Workers (5 services)

All workers are Rust, compiled to `wasm32-unknown-unknown` via `worker-build --release` and packaged as Workers-compatible ES modules. Source lives upstream in the `nostr-rust-forum` kit; this repo overlays per-worker `wrangler.toml` from `forum-config/deploy/`.

| Worker | Kit crate | Storage | Live host (workers.dev) | Planned subdomain |
|--------|-----------|---------|-----------|-----------|
| auth-worker | `nostr-bbs-auth-worker` | D1 + KV + R2 | `dreamlab-auth-api-v2` | `api.dreamlab-ai.com` |
| pod-worker | `nostr-bbs-pod-worker` | R2 + KV + D1 | `dreamlab-pod-api-v2` | `pods.dreamlab-ai.com` |
| preview-worker | `nostr-bbs-preview-worker` | KV (rate limit) + Cache API | `dreamlab-link-preview-v2` | `preview.dreamlab-ai.com` |
| relay-worker | `nostr-bbs-relay-worker` | D1 + Durable Objects | `dreamlab-nostr-relay-v2` | `relay.dreamlab-ai.com` |
| search-worker | `nostr-bbs-search-worker` | R2 + KV + D1 | `dreamlab-search-api-v2` (not provisioned) | `search.dreamlab-ai.com` |


The preview Worker can hand hard-to-fetch links to an isolated fetcher on the VPS over the public relay; see [forum-preview-fetcher.md](forum-preview-fetcher.md).
---

## Environments

### Production

| Property | Value |
|----------|-------|
| Domain | `dreamlab-ai.com` |
| Workers hosts | `dreamlab-{auth-api,pod-api,nostr-relay,link-preview}-v2.solitary-paper-764d.workers.dev` (branded `api.`/`pods.`/`search.`/`preview.`/`relay.` subdomains are planned, not provisioned) |
| GitHub Pages branch | `gh-pages` |
| TLS | Cloudflare-managed (edge + origin) |

### Development

| Service | Command | URL |
|---------|---------|-----|
| React main site | `npm run dev` | `http://localhost:5173` |
| Leptos forum | `trunk serve` | `http://localhost:8080` |
| Any Worker (local) | `wrangler dev` | `http://localhost:8787` (default) |
| Relay (local) | `wrangler dev --local --persist` | Local with persisted D1 state |

Local Workers use `wrangler dev` which simulates D1, KV, R2, and Durable Objects locally.

---

## Required Secrets

### GitHub Actions Secrets

| Secret | Purpose |
|--------|---------|
| `CLOUDFLARE_API_TOKEN` | Workers deploy (Scripts:Edit, D1:Edit, KV:Edit, R2:Edit) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account identifier |
| `ADMIN_PUBKEYS` | Written to the auth Worker by `set-worker-secrets.yml`; must equal `[admin].static_pubkeys` |
| `PRF_SERVER_SECRET` | Written to the auth Worker by `set-worker-secrets.yml`, only when the Worker has none |
| `TYPESAFE_API_KEY` | Written to the auth and relay Workers by `set-worker-secrets.yml` |
| `VAPID_PRIVATE_KEY` | Written to the relay by `set-relay-vapid-secret.yml` |
| `POD_MEDIA_TICKET_KEY` | Written to the pod Worker as `MEDIA_TICKET_KEY` by `set-pod-media-ticket-secret.yml` |
| `DREAMLAB_UK_DEPLOY_KEY` | Optional: private half of the write deploy key of `TheDreamLabUK/website`; publishes the `thedreamlab.uk` mirror (main site, no forum) from `deploy.yml`. DNS is at names.co.uk: four `A` records to GitHub Pages |

### Worker Secrets (set via `wrangler secret put`)

| Secret | Workers | Value |
|--------|---------|-------|
| `PRF_SERVER_SECRET` | auth-worker | Server-side salt for WebAuthn PRF→HKDF. **Never overwrite the live value: that breaks every existing passkey.** Unset ⇒ register/login 500. Deploy is blocked if absent (see [Cloudflare Workers › Operator-Provided Values](CLOUDFLARE_WORKERS.md#operator-provided-values)). |
| `ADMIN_PUBKEYS` | auth-worker | Comma-separated admin hex pubkeys (static admin set; deploy-gated). The relay, pod and search manifests carry the same list as a plaintext `[vars]` value. The relay treats a key as admin if it is in that list or flagged `is_admin` in D1. |
| `TYPESAFE_API_KEY` | auth-worker, relay-worker | Typed-decision service key. Both deploys are blocked if absent. |
| `VAPID_PRIVATE_KEY` | relay-worker | Web Push signing key. The relay deploy is blocked if absent. |
| `MEDIA_TICKET_KEY` | pod-worker | Signs short-lived links to zone videos. Not deploy-gated; without it videos do not play. |

Non-secret configuration (`RP_ID`, `RP_NAME`, `EXPECTED_ORIGIN`, `POD_BASE_URL`, `ALLOWED_ORIGIN`/`ALLOWED_ORIGINS`, `ZONE_CONFIG`) ships as plaintext `[vars]` in `forum-config/deploy/*.wrangler.toml`, not as CF secrets.

`NATIVE_POD_URL` and `NATIVE_POD_ADMIN_KEY` are retired with the native pod tier (kit 1.0.0-beta.21, ADR-2045): nothing reads them, and a value already set on the auth worker or as a GitHub secret must be deleted by hand. Private member storage is on the Stratum node named by `[stratum]` in `forum-config/dreamlab.toml`; no Worker secret is involved.

---

## DNS Records

The apex record is live; the worker subdomains below are the **planned end-state** and are not currently provisioned (clients use the `workers.dev` hosts injected via `window.__ENV__`).

| Subdomain | Type | Target | Proxied |
|-----------|------|--------|---------|
| `dreamlab-ai.com` | CNAME | `dreamlab-ai.github.io` | No (GitHub Pages) |
| `api.dreamlab-ai.com` | CNAME | auth-worker route | Yes |
| `pods.dreamlab-ai.com` | CNAME | pod-worker route | Yes |
| `search.dreamlab-ai.com` | CNAME | search-worker route | Yes |
| `preview.dreamlab-ai.com` | CNAME | preview-worker route | Yes |
| `relay.dreamlab-ai.com` | CNAME | relay-worker route | Yes |

---

## Feature Flags

Operator feature flags in `forum-config/dreamlab.toml` under `[features]` control which capabilities are active. The relay and forum client respect these flags at startup.

| Flag | Purpose | Default |
|------|---------|---------|
| `marketplace` | NIP-90 agent job marketplace | `true` |
| `calendar` | NIP-52 calendar events | `true` |
| `dms` | NIP-59 encrypted direct messages | `true` |
| `governance` | Agent Control Surface dashboard (`/governance`, kinds 31400-31405) | `true` |

The `governance` flag additionally requires configuration in the `[governance]` section of `dreamlab.toml` -- see [forum-config/README.md](../../forum-config/README.md#governance-configuration) for the full schema (route, relay URL, agent pubkey allowlist).

## Operator-host jobs

Some work for this deployment runs outside GitHub Actions and Cloudflare, on an operator host. Every one of these was set up in the Agentbox container. Agentbox has since been retired as the agent runtime and Stratum has replaced it. **Do not add a job to the retired container or rebuild it.** For the scheduled jobs and the hand-run scripts below **no replacement host is decided**, and nothing in this repository has been repointed. The poker house, the coach and the chain producers have moved (see below the table).

So that no job silently keeps using an Agentbox path, the scripts have no Agentbox path defaults. Each path is a required setting, and a run without it stops with exit code 2 and names the missing setting (`scripts/lib/required-setting.mjs`). For the scheduled jobs the crontab line is the one place the values are set; for the hand-run provisioning scripts the operator sets them on the command line.

What the repository records about each job, as of 21 December 2026 (it cannot see the host, so "runs on" is the repository's own claim, not an observation):

| Job | Schedule (UTC) | Runs on, per the repository | Set in | Required settings and their current values |
|-----|----------------|-----------------------------|--------|--------------------------------------------|
| Forum backup to NAS (`scripts/backup/forum-backup.sh`) | 03:10 nightly | Residual Agentbox, `[program:forum-backup-cron]` supercronic service | `scripts/backup/crontab` | `FORUM_BACKUP_ENV=/home/devuser/workspace/agentbox/.env`, `FORUM_BACKUP_LOCK=/home/devuser/workspace/.agentbox/forum-backup.lock` (`FORUM_BACKUP_DEST` keeps its NAS default `/mnt/dell/shared/backups/dreamlab-forum`; the script refuses to run when the NAS is not mounted) |
| SEO and agent-searchability watch (`scripts/seo-watch/run.mjs`, ADR-2010) | 05:40 nightly | Residual Agentbox, `[program:seo-watch-cron]` supercronic service | `scripts/seo-watch/crontab` | `SEO_WATCH_STATE_DIR=/home/devuser/workspace/.agentbox/seo-watch` |
| Inbox watch (`scripts/inbox-watch/run.mjs`) | 07:15 nightly | Residual Agentbox, same supercronic service | `scripts/seo-watch/crontab` | `INBOX_WATCH_DIR=/home/devuser/workspace/.agentbox/inbox-watch` (holds `monitor.key`); `INBOX_WATCH_OPERATOR_ENV_FILES=/home/devuser/workspace/project/agentbox/.env:/home/devuser/workspace/agentbox/.env` (only read when `OPERATOR_PUBKEY` and the `AGENTBOX_*` recipient keys are absent from the environment) |
| Website information identity (`scripts/seed/provision-website-info.mjs`, ADR-2011) | By hand | Agentbox | Command line | `INBOX_WATCH_DIR` (as above), `AGENTBOX_ENV_FILE` (was `/home/devuser/workspace/project/agentbox/.env`) |
| DREAM grants to members (`scripts/seed/provision-members-dream.mjs`) | By hand | The operator's chain deployment, which now holds the treasury key and the producer (was Agentbox) | Command line | `TREASURY_KEY_FILE` (never copy this key back to the old host), `PROVISION_LEDGER`, `AGENTBOX_ENV` unless `ADMIN_PRIVKEY_HEX` is set |
| Poker house seat profile (`scripts/seed/provision-poker-citizen.mjs`) | By hand | The operator's chain deployment, which now holds the house keys (was Agentbox) | Command line | `POKER_CITIZEN_KEY_FILE` (never copy this key back to the old host) |
| Carol's agent key (`scripts/seed/provision-carol-agent-key.mjs`) | By hand | Agentbox | Command line | `AGENTBOX_ENV` (was `/home/devuser/workspace/project/agentbox/.env`; the script appends the new key to it) |
| junkiejarvis profile (`scripts/seed/provision-junkiejarvis-relay.mjs`) | By hand | Agentbox | Command line | `AGENTBOX_ENV` (as above) |
| Agentbox session mirror key (`scripts/seed/provision-mirror-child.mjs`) | By hand | Agentbox | Command line | `AGENTBOX_ENV` (as above), `NOSTR_MIRROR_DIR` (was `/home/devuser/.claude/nostr-mirror`) |

Long-running services this deployment depends on:

- **Poker house seats** (`nostr-bbs-poker-citizen`, for `sidestr:dreamlab` and `sidestr:dreamlab-txbt4`), the **practice-table coach** (`nostr-bbs-poker-coach`) and the block producers of both chains moved on 19 December 2026 to a separate deployment run by the operator. Their keys were removed from the old container. Never start a second copy with the same keys ([ADR-2009](../adr/ADR-2009-dream-poker-table-house-seat.md)). Comments in `forum-config/dreamlab.toml` that say their home is undecided predate this.
- **The junkiejarvis chat bridge** has no replacement host recorded here.

The crontab comments also name the dream-cycle window (01:00 to 05:00) and a diagram review at 05:17 on the same host.

Other scripts under `scripts/seed/` still read a fixed environment-file path from the old container directly. They are one-off probes and reseeds rather than jobs, and will fail with a file-not-found error anywhere but the old container. Do not recreate that path to make them run; no replacement is decided for them.

To move a job: decide its host, set the settings above in that host's scheduler (or in the crontab line, if it stays a supercronic crontab), copy any state it needs (`monitor.key` for the inbox watch), stop it on the Agentbox, and update this table and the script header.

---

## Related Documents

| Document | Description |
|----------|-------------|
| [Cloudflare Workers](CLOUDFLARE_WORKERS.md) | Build pipeline, resource bindings, secrets |
| [Native Pod Mesh](NATIVE_POD_MESH.md) | History only: the native pod tier was removed on 2026-12-09. Do not follow it |
| [Forum Config](../../forum-config/README.md) | Operator overlay, feature flags, governance config |
| [Auth API](../api/AUTH_API.md) | WebAuthn + NIP-98 endpoints |
| [Pod API](../api/POD_API.md) | Solid pod storage |
| [Nostr Relay](../api/NOSTR_RELAY.md) | WebSocket relay |
| [Search API](../api/SEARCH_API.md) | RVF WASM vector search |
| [Security Overview](../security/SECURITY_OVERVIEW.md) | Threat model, CORS, input validation |
