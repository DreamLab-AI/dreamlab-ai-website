# Cloudflare Workers Deployment

**Last updated:** 2026-12-21 | [Back to Documentation Index](../README.md)

---

## Table of Contents

- [Build Pipeline](#build-pipeline)
- [Resource Relationships](#resource-relationships)
- [Rust Workers Build](#rust-workers-build)
- [Wrangler Configuration](#wrangler-configuration)
- [Cloudflare Resources](#cloudflare-resources)
- [Secrets Management](#secrets-management)
- [DNS Routes](#dns-routes)
- [Cron Keep-Warm](#cron-keep-warm)
- [WASM Size Limits](#wasm-size-limits)
- [GitHub Actions Secrets](#github-actions-secrets)
- [Related Documents](#related-documents)

---

## Build Pipeline

```mermaid
flowchart TD
    subgraph "Source"
        RUST_SRC[Rust Crates<br/>kit/crates/nostr-bbs-*-worker/<br/>cloned from nostr-rust-forum]
    end

    subgraph "Rust Build Pipeline"
        CARGO[cargo build<br/>--target wasm32-unknown-unknown<br/>--release]
        WASM_BINDGEN[wasm-bindgen<br/>Generate JS glue]
        SHIM[Worker shim.mjs<br/>ES module entry]
    end

    subgraph "Deploy"
        WRANGLER_DEPLOY[wrangler deploy<br/>Upload to CF Edge]
        CF_EDGE[Cloudflare Edge<br/>Global deployment]
    end

    RUST_SRC --> CARGO --> WASM_BINDGEN --> SHIM --> WRANGLER_DEPLOY
    WRANGLER_DEPLOY --> CF_EDGE
```

---

## Resource Relationships

```mermaid
graph TB
    subgraph "Workers"
        AUTH[auth-worker<br/>Rust WASM]
        POD[pod-worker<br/>Rust WASM]
        PREVIEW[preview-worker<br/>Rust WASM]
        RELAY[relay-worker<br/>Rust WASM]
        SEARCH[search-worker<br/>Rust WASM]
    end

    subgraph "D1 Databases"
        D1_AUTH[(dreamlab-auth-v2<br/>credentials, challenges)]
        D1_RELAY[(dreamlab-relay-v2<br/>events, whitelist)]
    end

    subgraph "KV Namespaces"
        KV_SESSIONS[(SESSIONS<br/>Session tokens)]
        KV_POD_META[(POD_META<br/>ACLs, pod metadata)]
        KV_SEARCH[(SEARCH_CONFIG<br/>ID-label mapping)]
    end

    subgraph "R2 Buckets"
        R2_PODS[(dreamlab-pods-v2<br/>Profile cards, media)]
        R2_VECTORS[(dreamlab-vectors-v2<br/>.rvf vector stores)]
    end

    subgraph "Durable Objects"
        DO[NostrRelayDO<br/>WebSocket hibernation]
    end

    subgraph "Cache"
        CACHE[Cache API<br/>Link preview results]
    end

    subgraph "Workers AI"
        AI[bge-small-en-v1.5<br/>384-dim embeddings]
    end

    KV_RATE[(RATE_LIMIT<br/>preview rate limiting)]
    KV_ADMIN[(ADMIN_KV / ADMIN_KV_RO<br/>admin flags)]

    AUTH --> D1_AUTH
    AUTH -- "RELAY_DB (cross-D1<br/>whitelist.is_admin)" --> D1_RELAY
    AUTH --> KV_SESSIONS
    AUTH --> KV_POD_META
    AUTH --> KV_ADMIN
    AUTH --> R2_PODS

    POD --> R2_PODS
    POD --> KV_POD_META
    POD --> KV_ADMIN
    POD -- "REPLAY_DB (NIP-98 replay,<br/>payments/quota)" --> D1_AUTH

    PREVIEW --> CACHE
    PREVIEW --> KV_RATE

    RELAY --> D1_RELAY
    RELAY --> DO
    RELAY -- "REPLAY_DB (NIP-98 replay)" --> D1_AUTH

    SEARCH --> R2_VECTORS
    SEARCH --> KV_SEARCH
    SEARCH --> AI
    SEARCH -- "REPLAY_DB (NIP-98 replay)" --> D1_AUTH
```

The `nip98_replay` table lives in the shared `dreamlab-auth-v2` D1 database so a NIP-98 token replayed against a *different* worker is still detected (bindings in `forum-config/deploy/*.wrangler.toml`).

---

## Rust Workers Build

All five Workers are Rust crates from the `nostr-rust-forum` kit.
`workers-deploy.yml` runs on **manual dispatch only**, from the default branch. It
clones the kit into `kit/` at `KIT_REF` (set in the workflow), copies the DreamLab
`wrangler.toml` overrides from `forum-config/deploy/`, then compiles each crate to
`wasm32-unknown-unknown` via `worker-build`. The default target, `workers`, deploys
the auth, pod and link preview Workers; `relay` deploys the relay; `all` deploys
both. The search Worker is **not provisioned** and is not deployed. To build by
hand:

```bash
# Kit is cloned to ./kit by the deploy workflow (see .github/workflows/workers-deploy.yml)
cd kit/crates/nostr-bbs-auth-worker && worker-build --release
cd kit/crates/nostr-bbs-pod-worker && worker-build --release
cd kit/crates/nostr-bbs-preview-worker && worker-build --release
cd kit/crates/nostr-bbs-relay-worker && worker-build --release
cd kit/crates/nostr-bbs-search-worker && worker-build --release
```

Output lands in `build/worker/`. Wrangler deploys from the generated `shim.mjs`.

---

## Wrangler Configuration

### Example: auth-worker

```toml
name = "dreamlab-auth-api-v2"
main = "build/worker/shim.mjs"
compatibility_date = "2025-09-01"

[build]
command = "worker-build --release"
```

### Example: relay-worker (with Durable Objects)

```toml
name = "dreamlab-nostr-relay-v2"
main = "build/worker/shim.mjs"
compatibility_date = "2025-09-01"

[build]
command = "worker-build --release"

[[durable_objects.bindings]]
name        = "RELAY"
class_name  = "NostrRelayDO"

[[migrations]]
tag = "v1"
new_sqlite_classes = ["NostrRelayDO"]
```

---

## Cloudflare Resources

### D1 Databases

| Database | Worker | Tables |
|----------|--------|--------|
| `dreamlab-auth-v2` | auth-worker | `webauthn_credentials`, `challenges` |
| `dreamlab-relay-v2` | relay-worker | `events`, `whitelist` |

### KV Namespaces

| Namespace | Worker(s) | Purpose |
|-----------|-----------|---------|
| `SESSIONS` | auth-worker | Session tokens (7-day TTL) |
| `POD_META` | auth-worker, pod-worker | Pod ACLs + metadata |
| `SEARCH_CONFIG` | search-worker | Vector ID-label mapping |
| `ADMIN_KV` / `ADMIN_KV_RO` | auth-worker (rw), pod-worker (ro) | Admin flags (provisioned at deploy time; see Operator-Provided Values) |
| `RATE_LIMIT` | preview-worker | Sliding-window rate limiting |

### R2 Buckets

| Bucket | Worker(s) | Content |
|--------|-----------|---------|
| `dreamlab-pods-v2` | auth-worker, pod-worker | User pod files (profiles, media, data) |
| `dreamlab-vectors-v2` | search-worker | .rvf binary vector stores |

### Durable Objects

| Class | Worker | Instance | Purpose |
|-------|--------|----------|---------|
| `NostrRelayDO` | relay-worker | `"main"` (singleton) | WebSocket connection management with Hibernation API |

---

## Secrets Management

Non-secret configuration (`RP_ID`, `RP_NAME`, `EXPECTED_ORIGIN`, `POD_BASE_URL`,
`ALLOWED_ORIGIN`/`ALLOWED_ORIGINS`, `ZONE_CONFIG`) ships as
plaintext `[vars]` in `forum-config/deploy/*.wrangler.toml` — do NOT push those
as secrets. Only true secret material is set via `wrangler secret put`:

> **Never overwrite `PRF_SERVER_SECRET` on the live auth Worker.** Every member's
> passkey login is derived from it, so a new value breaks every existing passkey.
> Check first with `wrangler secret list --name dreamlab-auth-api-v2`. Generate a
> value only for a new deployment that has none.

| Worker | Secret | Set with |
|--------|--------|----------|
| `dreamlab-auth-api-v2` | `ADMIN_PUBKEYS` | `set-worker-secrets.yml`, which refuses a value that differs from `dreamlab.toml` |
| `dreamlab-auth-api-v2` | `PRF_SERVER_SECRET` | `set-worker-secrets.yml`, which writes it only when the Worker has none |
| `dreamlab-auth-api-v2`, `dreamlab-nostr-relay-v2` | `TYPESAFE_API_KEY` | `set-worker-secrets.yml` |
| `dreamlab-nostr-relay-v2` | `VAPID_PRIVATE_KEY` | `set-relay-vapid-secret.yml` |
| `dreamlab-pod-api-v2` | `MEDIA_TICKET_KEY` | `set-pod-media-ticket-secret.yml`; without it, zone videos do not play |

These workflows run on manual dispatch and read the matching GitHub secrets.
`workers-deploy.yml` blocks the auth deploy if any of its three secrets is absent,
and the relay deploy if either of its two is absent.
The relay takes `ADMIN_PUBKEYS` as a plaintext `[vars]` value. It treats a key as
admin if it is in that list or has `is_admin = 1` in the relay D1 `whitelist` table.
The pod and search manifests also carry `ADMIN_PUBKEYS` in `[vars]`.
`NATIVE_POD_ADMIN_KEY` / `NATIVE_POD_URL` are retired with the native pod tier
(kit 1.0.0-beta.21, ADR-2045); delete them from the auth worker if still set
(`wrangler secret delete NATIVE_POD_ADMIN_KEY --name dreamlab-auth-api-v2`).

---

## Operator-Provided Values

These values are **operator data**. The deploy pipeline does not generate them. It
only *validates* that they are present, and fails fast if they are missing or still
hold a placeholder. Secret values are never committed; resource ids are.

| Value | Where | How to provision | Failure if missing |
|-------|-------|------------------|--------------------|
| `ADMIN_KV` namespace id | `forum-config/deploy/auth-worker.wrangler.toml` (`ADMIN_KV`), `pod-worker.wrangler.toml` (`ADMIN_KV_RO`) | Already set to a real id. A new deployment creates its own namespace and pastes the id in both files; no workflow provisions it. | Admin-flag writes/reads 500 at request time. |
| `PRF_SERVER_SECRET` | auth-worker secret | Already required for every deploy. Do not regenerate it (see [Secrets Management](#secrets-management)). | WebAuthn register/login 500 at request time. |

**Fail-fast enforcement (R-09).** Two checks now surface these as *deploy-time*
errors instead of request-time 500s:

1. `forum-config::deploy_config::validate_deploy_dir()` scans every shipped
   `deploy/*.wrangler.toml` for unresolved `REPLACE_WITH_*` ids. A CI test
   (`cargo test -p dreamlab-forum-config`) runs it against the checked-in
   manifests.
2. The `workers-deploy.yml` "Validate required auth-worker secrets are set"
   step runs `wrangler secret list` before `wrangler deploy` and blocks the
   deploy if `PRF_SERVER_SECRET` or `ADMIN_PUBKEYS` is absent. Separate steps do the
   same for `TYPESAFE_API_KEY` and for the relay's secrets. (No workflow can call
   `deploy_config::validate_required_secrets()`: it needs the secret values, which
   only the operator holds.)

---

## Operator Actions (cannot be done by repo automation)

These require operator access to live infrastructure or to secret material and
**must be performed by an operator**, not by any agent or CI job:

- **Rotate the `operator-jjohare` admin keypair (R-01).** A previous revision of
  the test fixtures embedded a private key that derived to the live admin pubkey
  in `forum-config/dreamlab.toml`. The test fixtures have since been decoupled
  to a throwaway keypair, but **the live key must still be rotated** because the
  old key remains in git history. Generate a fresh admin keypair, update the
  `operator-jjohare` entry in `dreamlab.toml`, re-set `ADMIN_PUBKEYS` on the
  auth-worker and relay-worker, and update the relay D1 whitelist. (Agents must
  not touch `dreamlab.toml` or live secrets.)
  *Note, 21 December 2026:* `operator-jjohare` is no longer a static admin; the only
  static admin is the operator key minted for the v2 go-live. This repository does
  not record whether the old key was rotated. It is still named as the authorising
  operator for the agents and as a default Stratum delegate.

---

## Pod profile-card layout (kit 1.0.0-beta.22, 2026-12-10)

New member pods get a JSON-LD WebID card at `profile/card.jsonld`; existing pods
keep `profile/card` and their `…/profile/card#me` WebID. The layout is recorded in
the nullable `quota_usage.profile_layout` column of the auth D1 database
(`NULL` = legacy, `jsonld` = JSON-LD). Before this deploy the layout backfill was
applied by hand to the auth database (22 rows added; all 102 pods recorded with
the original layout) and the column was added by hand. This deployment does not
use wrangler's D1 migration tracking (no `d1_migrations` table), so kit migration
`0006` has nothing to mark applied and `wrangler d1 migrations apply` is not part
of the deploy. No wrangler binding, var or secret changed. See
[`kit-compatibility-record.md`](../architecture/kit-compatibility-record.md).

## DNS Routes

> **Planned end-state — not provisioned.** These branded routes do not exist in DNS (verified 2026-06-09); live traffic uses `https://<worker>.solitary-paper-764d.workers.dev`.

| Subdomain | Worker Name | Protocol |
|-----------|------------|----------|
| `api.dreamlab-ai.com` | `dreamlab-auth-api-v2` | HTTPS |
| `pods.dreamlab-ai.com` | `dreamlab-pod-api-v2` | HTTPS |
| `search.dreamlab-ai.com` | `dreamlab-search-api-v2` | HTTPS |
| `preview.dreamlab-ai.com` | `dreamlab-link-preview-v2` | HTTPS |
| `relay.dreamlab-ai.com` | `dreamlab-nostr-relay-v2` | WSS |

---

## Cron Keep-Warm

The DreamLab manifests replace the kit's defaults. Whether a declared cron is live
depends on the last deploy of that Worker.

| Worker | Declared cron | Purpose |
|--------|---------------|---------|
| relay-worker | `*/5 * * * *` | Advisory moderation triage |
| pod-worker | `17 * * * *` | Hourly sweep of expired videos |
| search-worker | none | Not provisioned |

---

## WASM Size Limits

Cloudflare paid plan allows 10 MB compressed WASM per Worker. Monitor binary sizes and apply `wasm-opt -Oz` if any Worker exceeds 5 MB. `workers-deploy.yml` has no separate `wasm-opt` step.

| Worker | Expected Size |
|--------|--------------|
| auth-worker | ~2 MB |
| pod-worker | ~1 MB |
| preview-worker | ~1 MB |
| relay-worker | ~2 MB |
| search-worker | ~1 MB |

---

## GitHub Actions Secrets

| Secret | Purpose |
|--------|---------|
| `CLOUDFLARE_API_TOKEN` | Workers deploy (Scripts:Edit, D1:Edit, KV:Edit, R2:Edit) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account identifier |

The secret-writing workflows read more; see [Required Secrets](README.md#required-secrets).

---

## Related Documents

| Document | Description |
|----------|-------------|
| [Deployment Overview](README.md) | Architecture, CI/CD pipeline, environments, DNS |
| [Native Pod Mesh](NATIVE_POD_MESH.md) | History only: the native pod tier was removed on 2026-12-09. Do not follow it |
| [Auth API](../api/AUTH_API.md) | auth-worker endpoints and D1 schema |
| [Pod API](../api/POD_API.md) | pod-worker endpoints and R2 layout |
| [Nostr Relay](../api/NOSTR_RELAY.md) | relay-worker endpoints and DO config |
| [Search API](../api/SEARCH_API.md) | search-worker endpoints and RVF WASM |
| [Security Overview](../security/SECURITY_OVERVIEW.md) | CORS, input validation, SSRF protection |
