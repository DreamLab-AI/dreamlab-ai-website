# DreamLab Forum Operator Overlay

This package is the **operator-specific overlay** sitting on top of the
generic `nostr-bbs-*` kit crates living in the `nostr-rust-forum` repo.

## What's here

| Path                                | Purpose                                                              |
|-------------------------------------|----------------------------------------------------------------------|
| `Cargo.toml`                        | Exact crates.io pins on `nostr-bbs-{core,config,mesh,rate-limit}` (`=1.0.0-beta.23`); the kit commit the workers and clients build from is `KIT_REF` in the workflows |
| `dreamlab.toml`                     | Operator-supplied config consumed by `nostr_bbs_config::load_from_*` |
| `src/branding.rs`                   | DreamLab `BrandingConfig` populator (theme, logos, copy, zones)      |
| `src/workers.rs`                    | Per-worker entry shims + rate-limit wiring (overlay applied at the wrangler routing level — there is no kit `dispatch` API; see the module doc comment) |
| `deploy/<worker>.wrangler.toml`     | Preserved CF resource IDs for D2 zero-downtime route handover        |

## Identity roster

Four trust domains with distinct key material — no key is shared across
domains. The static admin set (`dreamlab.toml` `[admin].static_pubkeys`) holds
one key, **beema**, minted for the v2 go-live (2026-11). The deployed kit
resolves admin as static ∪ D1 (`is_admin`); any D1 admins are live data that
this repository does not record, so no other identity below is marked admin.

```mermaid
graph TD
    subgraph "Trust Domain: Operator (Human)"
        BE["beema<br/>bfcf20d4…a452<br/>STATIC ADMIN"]
        OP["operator-jjohare<br/>6407eed8…425a<br/>authorises agents"]
    end
    subgraph "Trust Domain: Agents"
        WB["welcome-bot<br/>94f74e9c…8f"]
        MB["moderation-bot<br/>5d80b5fa…4c"]
        CB["calendar-bot<br/>be92ccf5…43"]
        SI["search-indexer<br/>d5194639…26"]
        MA["marketplace-agent<br/>9305ca45…6b"]
        KE["knowledge-enrichment<br/>e18f1dc1…30"]
        JJ["junkiejarvis<br/>2de44d56…e9"]
        PC["poker-citizen<br/>d4bda43a…f9"]
        PK["poker-coach<br/>032f0527…50"]
        PB["poker-citizen-blakes7<br/>bc86ce5f…7f"]
        WI["website-info<br/>4ed429aa…d7"]
    end
    subgraph "Trust Domain: Test Users"
        TA["test-trainer-alice<br/>42db1320…7d"]
        TB["test-trainee-bob<br/>894682be…9f"]
        TC["test-private-carol<br/>d5a99f75…cb"]
    end
    subgraph "Trust Domain: VisionClaw Server"
        VC["visionclaw-server<br/>11ed6422…3c<br/>governance publisher"]
    end
```

### Operator identities

| Label | Pubkey (hex) | Role | Static admin |
|-------|-------------|------|--------------|
| `beema` | `bfcf20d4…a452` | Operator key (v2 go-live 2026-11): the only `[admin].static_pubkeys` entry, `ADMIN_PUBKEYS` in every worker, the `site-inbox` ingress recipient behind `VITE_ADMIN_PUBKEY`, a search archivist and a default Stratum delegate | yes |
| `operator-jjohare` | `6407eed8…425a` | Human operator (Dr John O'Hare): `authorised_by` for every agent, a default Stratum delegate, and the `operator-alerts` ingress recipient | no |

### Agent identities

The Trust column is carried over from earlier roster notes; `dreamlab.toml` does not record it.
None of the agents is in the static admin set.

| Label | Pubkey (hex) | Role | Cohorts | Trust |
|-------|-------------|------|---------|-------|
| `moderation-bot` | `5d80b5fa…4c4c` | Enforces zone rules, auto-hides spam | home, dreamlab, minimoonoir, agent | 3 |
| `welcome-bot` | `94f74e9c…df8f` | Greets new members, issues invite credits | home, dreamlab, minimoonoir, agent | 3 |
| `calendar-bot` | `be92ccf5…f243` | NIP-52 event scheduling and reminders | home, dreamlab, agent | 2 |
| `search-indexer` | `d5194639…da26` | Indexes relay events for full-text search | home, dreamlab, minimoonoir, agent | 2 |
| `marketplace-agent` | `9305ca45…496b` | NIP-90 job broker, cost estimation | dreamlab, agent | 2 |
| `knowledge-enrichment-agent` | `e18f1dc1…0d30` | Proposes KG updates via governance | dreamlab, agent | 2 |
| `junkiejarvis` | `2de44d56…16e9` | Conversational agent: website chat and forum DMs | dreamlab, agent | — |
| `poker-citizen` | `d4bda43a…6df9` | Poker house seat, settles on `sidestr:dreamlab` | dreamlab, agent | — |
| `poker-coach` | `032f0527…ea50` | Practice-table coach; holds no funds | dreamlab, agent | — |
| `poker-citizen-blakes7` | `bc86ce5f…a17f` | Poker house seat, settles on `sidestr:dreamlab-txbt4` | dreamlab, agent | — |
| `website-info` | `4ed429aa…aad7` | Recipient of the marketing sites' encrypted form copies, read by the nightly inbox watch | none (deliberately) | — |

### Test users

| Label | Pubkey (hex) | Cohorts | Trust |
|-------|-------------|---------|-------|
| `test-trainer-alice` | `42db1320…a27d` | home, dreamlab, members, trainers | 1 |
| `test-trainee-bob` | `894682be…7b9f` | home, dreamlab, members, trainees | 0 |
| `test-private-carol` | `d5a99f75…c9cb` | home, dreamlab, minimoonoir, private, members | 1 |

### External system identity

| Label | Pubkey (hex) | Role |
|-------|-------------|------|
| `visionclaw-server` | `11ed6422…663c` | Governance publisher: panels (31400) and action requests (31402), listed only in `[governance].agent_pubkeys`. It was the interim admin before the v2 go-live and is no longer an admin |

### Key management

Private keys live in `.nostr-identities.env` (git-ignored, never committed).
Each identity has `LABEL_PUBKEY`, `LABEL_NSEC`, and `LABEL_PRIVKEY_HEX` entries.
At deploy time, inject via `DREAMLAB_GOVERNANCE_AGENT_PUBKEYS` env-override or
Cloudflare Workers Secrets.

## Ecosystem authority map

```mermaid
graph TB
    subgraph "dreamlab-ai-website (Cloudflare Edge)"
        direction TB
        RW["Relay Worker<br/>NIP-42 AUTH gate<br/>D1 whitelist"]
        AW["Auth Worker<br/>NIP-98 verification<br/>WebAuthn"]
        PW["Pod Worker<br/>R2 storage<br/>Solid-compatible"]
        FE["Forum Client<br/>Leptos WASM SPA"]
        GOV["Governance UI<br/>#/governance route"]
    end

    subgraph "VisionClaw (Docker: visionflow_container)"
        direction TB
        BA["BrokerActor<br/>case triage"]
        SNA["ServerNostrActor<br/>signs 31400/31402/30300"]
        FC["ForceComputeActor<br/>GPU physics"]
        GSA["GraphStateActor<br/>Neo4j sync"]
    end

    subgraph "Agent runtime (as built in Agentbox, now retired; replacement parts not decided)"
        direction TB
        NB["nostr-bridge.js<br/>agent ↔ relay"]
        RC["relay-consumer.js<br/>pod bridge"]
        SP["Solid Pod<br/>per-agent storage"]
        MA2["Management API<br/>skill dispatch"]
    end

    BA -->|"kind 31400/31402<br/>via ServerNostrActor"| SNA
    SNA -->|"signed events<br/>NIP-42 AUTH"| RW
    RW -->|"broadcast to<br/>subscribers"| GOV
    RW -->|"NIP-42 challenge"| SNA
    NB -->|"agent events<br/>38000-38099"| RW
    RC -->|"pod inbox<br/>writes"| SP
    FE -->|"WebSocket sub"| RW
    AW -->|"NIP-98 tokens"| RW
    PW -->|"R2 read/write"| SP
```

### Event kind ownership

```mermaid
graph LR
    subgraph "VisionClaw (server key)"
        K31400["31400 PanelDefinition"]
        K31402["31402 ActionRequest"]
        K30300["30300 BrokerDecision"]
        K30200["30200 BeadStamp"]
    end

    subgraph "Agent runtime (per-agent keys; as built in Agentbox, now retired)"
        K38200["38200 JobEstimate"]
        K38201["38201 JobSettlement"]
        K38000["38000-38099 AgentIntent"]
    end

    subgraph "Forum (user keys)"
        K30910["30910-30916 Moderation"]
        K1["kind 1 Text notes"]
        K4["kind 4 Encrypted DMs"]
    end
```

## Feature flags

Feature flags live in `dreamlab.toml` under `[features]`:

| Flag | Default | Description |
|------|---------|-------------|
| `marketplace` | `true` | NIP-90 agent job marketplace |
| `calendar` | `true` | NIP-52 calendar events |
| `dms` | `true` | NIP-59 encrypted direct messages |
| `governance` | `true` | Agent Control Surface dashboard at `/governance` (kinds 31400-31405) |

## Link previews

The browser requests cards from `dreamlab-link-preview-v2`. The Worker caches them and fetches rich previews directly for hosts in `[preview].allowed_hosts`. For other public sites it sends the URL to the DreamLab VPS fetcher in a NIP-59 encrypted request over the forum relay. The fetcher returns the page title, description and site name. Each request expires after 12 seconds.

`PREVIEW_PUBLIC_SITES` enables this path for links in encrypted threads. Opening an older thread can therefore send a previously posted URL to DreamLab’s preview service. The relay carries the URL and reply inside encrypted messages. The browser does not need to regenerate posts.

The two `[[ingress]]` entries admit messages addressed to the preview services. The VPS process uses a dedicated service identity and makes outbound connections. Stratum node keys and administrator credentials are outside this path. To check the service, request a card for a public HTML page outside the direct-fetch list and verify its title in the forum. A successful relay subscription alone does not verify that the fetcher has answered.

## Governance configuration

The `[governance]` section in `dreamlab.toml` controls the Agent Control Surface:

```toml
[governance]
enabled       = true
route         = "/governance"
kinds_lo      = 31400
kinds_hi      = 31405
relay_url     = "wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev"
agent_pubkeys = [
  "11ed64225dd5e2c5e18f61ad43d5ad9272d08739d3a20dd25886197b0738663c",
  "e18f1dc1d0bdf06aa5d9f9834f50077e550770eba8ce4435e83cf016647a0d30",
]
```

- `agent_pubkeys` -- Pre-registered agent pubkeys authorised to publish governance
  control panel events. Replace placeholders with real agent pubkeys at deploy time
  via `DREAMLAB_GOVERNANCE_AGENT_PUBKEYS` env-override.
- `relay_url` -- Relay endpoint for governance events. Uses the main relay by default;
  set to a separate endpoint to isolate governance traffic.
- `kinds_lo`/`kinds_hi` -- Nostr event kind range for governance events (31400-31405).

## JSS / Solid features

The workers and clients build from the `nostr-rust-forum` commit pinned as
`KIT_REF` (see `docs/architecture/kit-compatibility-record.md` for the current
one), which includes the JSS Solid surface from `solid-pod-rs` (`0.5.0-alpha.24`
as of 2026-11-22) plus the DreamLab `POD_BASE_URL` integration fix. On Cloudflare Workers the live pieces
are authenticated pod creation, federated NIP-05, TypeIndex/media provisioning,
Solid browser headers, and correct public WebID URLs. Native-only export,
pod-stored key provisioning, and git-init remain disabled here.

### `[provision]` — pod creation at signup

```toml
[provision]
enabled           = true                   # live: authenticated pod creation
keys_at_signup    = false                  # CF tier does not store private keys
private_dir       = "/private/"             # reserved for native key storage
privkey_filename  = "privkey.jsonld"        # reserved filename
```

| Field | Default | Operational implication |
|-------|---------|-------------------------|
| `enabled` | `true` | Enables authenticated pod creation through `POST /.pods` and `/pods/{pubkey}/.provision`. |
| `keys_at_signup` | `false` on CF | Private keys are generated on-device by the forum client and never written to R2. Set only for a native backend that actually stores keys under WAC. |
| `private_dir` | `/private/` | Reserved WAC-locked container path for native key-storage deployments. |
| `privkey_filename` | `privkey.jsonld` | Reserved keypair filename for native key-storage deployments. |

### `[nip05]` — NIP-05 resolution mode

```toml
[nip05]
resolver_mode = "federated"                # live as of the pinned kit (see kit-compatibility-record.md)
pod_base_url  = "https://pods.dreamlab-ai.com"
```

| Field | Default | Operational implication |
|-------|---------|-------------------------|
| `resolver_mode` | `"federated"` | `"d1"` — central registry only. `"federated"` — D1 cache first, fall through to pod-resident `/.well-known/nostr.json` on miss. Driven at deploy time by auth-worker's `NIP05_RESOLVER_MODE` env var. |
| `pod_base_url` | `https://pods.dreamlab-ai.com` | Base URL used to build fallback NIP-05 lookups and public WebID/pod URLs; mirrored to both auth-worker and pod-worker via `POD_BASE_URL`. |

### `[export]` — `/api/exports/*` opt-in

```toml
[export]
enabled                  = false           # CF tier: native export route unavailable
include_private_default  = false           # owner WAC always required for /private/*
rate_limit_per_min       = 6                # per-IP; export is bandwidth-heavy
```

| Field | Default | Operational implication |
|-------|---------|-------------------------|
| `enabled` | `false` on CF | Native solid-pod-rs export uses tokio/Storage and is not available in the Worker target yet. |
| `include_private_default` | `false` | Default for whether `/private/*` is included when the caller omits an explicit query parameter. Owner WAC is always required for private inclusion regardless of this default. |
| `rate_limit_per_min` | `6` | Per-IP cap mirrored into `[ratelimit].export_per_min`; export responses are bandwidth-heavy. |

The matching `[ratelimit].export_per_min = 6` entry is what `RateLimitConfig::limit_for_path`
actually consults when gating `/api/exports/*` requests at the worker edge.

### `[git]` — git-versioned pods (JSS #471, alpha.12)

```toml
[git]
enabled        = false                  # CF Workers limitation; flip for native deploys
auto_init      = true                   # informational; takes effect when enabled = true
default_branch = "main"                 # pinned per JSS #471
clone_url_base = "https://pods.dreamlab-ai.com"  # surfaces in forum-client
```

| Field | Default | Operational implication |
|-------|---------|-------------------------|
| `enabled` | `false` on the DreamLab CF deployment | When `true`, the pod backend `git init`'s each pod at creation with `receive.denyCurrentBranch=updateInstead`. Stays `false` here because **CF Workers cannot spawn subprocesses** — see NRF `docs/adr/ADR-089-git-pods-cf-workers-limitation.md` in the nostr-rust-forum repo — and lying about it in config would be worse than disabling it. Flip on for non-CF backends (e.g. agentbox, self-hosted native solid-pod-rs). |
| `auto_init` | `true` | Informational. Takes effect only when `enabled = true`; pre-armed so non-CF operators only have to flip `enabled`. |
| `default_branch` | `"main"` | Branch name used by `git init`. Pinned per JSS #471 contract. |
| `clone_url_base` | `https://pods.dreamlab-ai.com` | Base URL the forum-client uses to compose `git clone` instructions when surfacing the per-pod repository to members. Empty disables the UI hint. |

The CF Workers limitation is a hard runtime constraint, not a packaging
omission: the Workers runtime has no `posix_spawn` / `fork` / `exec`, so
neither libgit2's `spawn`-based callbacks nor a shelled-out `git init` can
run. Migrating off Workers (or routing pod provisioning through a native
sidecar) is the only path to flipping `enabled = true` for this deployment.

**Cloudflare defaults as of 2026-05-17**: pod creation and federated NIP-05 are
live; export and git remain off. `POD_BASE_URL` must be set in both auth-worker
and pod-worker manifests so returned `webId`, `podUrl`, `podUri`, and
`Location` values use `https://pods.dreamlab-ai.com` while `EXPECTED_ORIGIN`
continues to allow browser requests from `https://dreamlab-ai.com`.

## Zone layout

Three zones with cohort-based access control:

| Zone | Display Name | Required Cohorts |
|------|-------------|-----------------|
| `home` | Lobby | home, lobby, approved |
| `members` | DreamLab | members, trainers, trainees, ai-agents, agent, business, business-only |
| `private` | MiniMooNoir | private, private-only, private-business |

## Status

**Cutover complete (thin consumer).** The legacy `community-forum-rs/` fork was
deleted at commit `d248550` ("Phase 10 delete community-forum-rs/, deploy from
kit upstream"). This package is now a pure operator overlay: `src/` totals ~892
lines of branding, deploy-config validation, and per-worker rate-limit wiring —
no forum logic. Every forum surface (workers, Leptos client, the disclosure
badge, the Agents roster tab) is built from the pinned kit at deploy time; see
`.github/workflows/deploy.yml` (forum client) and `workers-deploy.yml` (workers).

There is no kit `dispatch` extension API and none is pending — the operator
overlay is applied at the **wrangler routing level** (`deploy/*.wrangler.toml`)
and through `window.__ENV__` injection, not through a Rust wrapper function. See
the `src/workers.rs` module doc comment, which supersedes the earlier
"Sprint v12+ dispatch API" narrative.

The thin-consumer property is machine-checkable: the `pin-check` job in
`.github/workflows/ci.yml` enforces the four-place kit pin lockstep, and a
grep gate over `src/` for kit-owned surface names (`AgentBadge`, `AgentsRoster`,
`agent_disclosure`, …) returns zero. Cutover decisions and their alternatives are
recorded in [ADR-040](../docs/archive/adr/040-gap-close-edge-decisions.md) and the
[gap-close edge PRD](../docs/prd/prd-gap-close-edge-v1.0.md); the SHA production
runs is recorded in [`docs/architecture/kit-compatibility-record.md`](../docs/architecture/kit-compatibility-record.md).

## Usage at deploy time

Operators run something like:

```bash
# Provision Cloudflare resources (one-time)
wrangler kv:namespace create dreamlab-admin-kv
wrangler kv:namespace create dreamlab-nip98-replay

# Update deploy/*.wrangler.toml with the returned IDs

# Build + deploy each worker
cd ../nostr-rust-forum
for w in auth pod relay preview search; do
  worker-build --release \
    --wrangler ../dreamlab-ai-website/forum-config/deploy/$w-worker.wrangler.toml \
    -p nostr-bbs-$w-worker
  wrangler deploy --config ../dreamlab-ai-website/forum-config/deploy/$w-worker.wrangler.toml
done

# Build the forum-client with branding overlay baked in
NOSTR_BBS_NIP05_DOMAIN=dreamlab-ai.com \
  trunk build --release --config ../dreamlab-ai-website/forum-config/Trunk.toml
```

## Migration history

The kit-adoption migration is complete. The legacy `community-forum-rs/` fork
(previously frozen as `community-forum-rs.frozen/`) was deleted at `d248550`, and
production now deploys entirely from the pinned kit with this package as the sole
operator overlay. The superseded planning documents (`PRD-012`, `ADR-084/085`)
predate the current `013-039` ADR numbering and were never committed to this
repo; the [gap-close edge PRD](../docs/prd/prd-gap-close-edge-v1.0.md) and
[ADR-040](../docs/archive/adr/040-gap-close-edge-decisions.md) supersede them.

## Reading on multiple devices

Sign in with the same Nostr key on both devices. Topic positions, recent
post acknowledgements and **Mark all read** sync between the forum and the
retro BBS. Opening a section list leaves its replies unread. Seeing an alert
does not mark the post read. Allow a minute for ordinary local signers.
An extension may prompt or take longer. A signer without NIP-44 keeps
progress locally. Grouped keys remain separate identities.

The kit uses a separate signed kind-30078 document with the application tag
`nostr-bbs/read-state/v1`. Only the account can decrypt it. The relay can
see the signer, time and approximate size. The active history covers up to
seven days of recent post IDs, subject to the kit's size limit. Simultaneous
sessions can still alert before either syncs. Web Push has separate delivery.
Deploy both clients together. No worker or database changes are needed.

## Zone invites and member groups

Use **Admin → Members → Invites** and select **Minimoonoir** for a zone2 invitation. Share a single-use link privately. After the member signs in or creates an account and continues, check for both `zone2` and `minimoonoir` on their key. The private sign-in link belongs to the recipient alone. Never request a copy.

The issuer must have the zone key. Local signers check accepted invites once a minute while online. Extension users can click **Send keys to invitees**. For older redemptions or an issuer missing the key, a key-holding admin can verify the key in **Admin → Encryption** and select **Approve & send key**.

In **Active Users**, tick the accounts, choose a **Primary account** and press **Merge selected**. An existing group keeps its primary account. Expand **Linked keys** to inspect individual accounts or **Remove from group** to undo a private link. Grouping only changes the admin list. Matching names do not link accounts or transfer access.

If the member list fails, the panel keeps the last successful list visible. Use **Refresh** beside **Whitelisted Users**. The browser retries a transient page failure once. A persistent error shows the affected page and HTTP status when available.


Deploy the auth worker before the client. It adds `invite_fulfilment` and `admin_user_groups` at startup. For rollback restore the previous worker version and website kit pin together. Keep the two tables for retries and grouping history.

## Recent section visitors

Deploy the relay from the pinned kit before the site. No migration is needed.
The forum checks the relay capability before showing recent visitors below a
section description. An older relay leaves the list hidden.

New and existing signed-in members share visits by default. Open
Minimoonoir → Rants or one of its topics. Another member with section
access should see your nickname in Rants within a minute. Your own
name and unresolved profiles are hidden.

To opt out, untick **Settings → Section privacy → Show my nickname in recent visitors**
for your account in each browser. This stops new visits being shared.
Earlier visits expire within 30 minutes. The old opt-in list could not
distinguish a previous refusal from an untouched setting. Anyone who
turned it off previously needs to untick it again. Clearing browser data
resets the preference. A relay restart clears the in-memory list. See the
[kit documentation](https://github.com/DreamLab-AI/nostr-rust-forum/blob/main/docs/forum-access.md#recent-section-visitors).

## Merge topics

Admins can open **Merge topics** in a forum section. Tick two to eight threads
or use **Suggest duplicates** to select a pair with similar titles. Review the
posts, choose the main topic and optionally supply a new heading. **Merge
selected threads** shows all posts in date order, including opening posts.
The main topic supplies the URL, default title and destination for new replies.
Existing merges use the same order. Old topic links open the combined discussion.

**Undo merge** and **Confirm undo** restore the original listings. New replies
stay on the main topic. Suggestions use titles in the browser and never merge
anything automatically. Deploy the kit relay with `TOPIC-GROUPS` support before
updating the client. No new site settings or database migrations are needed.
