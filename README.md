<div align="center">

<img src="docs/brand/logo/04-golden-field-app-icon.svg" width="72" height="72" alt="DreamLab AI emblem">

# DreamLab AI website

### Marketing, community and operator configuration on one public origin

**React + Leptos WASM + Cloudflare Workers** · **Pinned to [`nostr-rust-forum`](https://github.com/DreamLab-AI/nostr-rust-forum)**

[Website](https://www.dreamlab-ai.com/) · [Community](https://www.dreamlab-ai.com/community/) · [Preview](#preview) · [Local dev](#local-development) · [Deployment](#how-it-is-deployed) · [VisionFlow](#where-it-sits-in-visionflow) · [Status](#working-status)

</div>

**The company website and branded deployment of the Nostr forum kit.** This repository owns DreamLab's React content, browser-side Nostr contact/chat integration and operator overlay (`forum-config/`). The community clients, relay and service implementations come from [nostr-rust-forum](https://github.com/DreamLab-AI/nostr-rust-forum) at explicitly pinned source revisions and crate versions.

Visitors can explore services and workshops, send an encrypted Nostr enquiry, talk to a configured agent or join the community. Operators configure zones, service identities and Cloudflare resources here; protocol changes belong upstream in `nostr-rust-forum`.

## Preview

| Marketing | Community landing |
|---|---|
| ![Marketing hero with glowing mesh and training links](docs/images/screenshots/main-site-hero.webp) | ![Signed-out community forum landing](docs/images/screenshots/forum-landing.webp) |

<details>
<summary><strong>Community zones, discussions &amp; events captures</strong></summary>

| Zone tiles | Friends chat |
|---|---|
| ![Zone list with Public and Friends visible and locked zones](docs/images/screenshots/forum-zones-friends-view.webp) | ![Friends topic with messages and composer](docs/images/screenshots/forum-section-friends-chat.webp) |

![Events list containing titled and free/busy entries](docs/images/screenshots/forum-events-freebusy-friends.webp)

*Historical captures illustrating the marketing, forum, zone and event surfaces (zone labels reflect earlier branding).*

</details>

## Local development

For the marketing site, use Node 20 or later:

```sh
git clone https://github.com/DreamLab-AI/dreamlab-ai-website.git
cd dreamlab-ai-website
npm ci --include=dev
npm run dev
```

Open the Vite URL printed by the command, normally `http://localhost:5173`. This starts the React site; it does not deploy workers or build all community clients.

```sh
npm run build
npm run lint
npm test -- --run
```

The production build also generates content, prerenders routes and checks discovery output through the scripts in [`package.json`](package.json). Community/worker builds require the pinned Rust/WASM toolchain and operator resources described in [deployment](docs/deployment/README.md). Keep credentials in the configured secret stores, not source files.

## Which repository should change?

| Change | Start here |
|---|---|
| Copy, navigation or which zones this community offers | This site and its operator configuration |
| How the clients show an unread thread or how the relay checks a decision | [Forum kit](https://github.com/DreamLab-AI/nostr-rust-forum) |
| A fixed kit still behaves differently here | Compare the workflow source pin with [the library pins](forum-config/Cargo.toml), then check which clients and workers actually deployed |

## How it is deployed

```mermaid
flowchart TB
    KIT["Pinned nostr-rust-forum source and libraries"] --> CI["Build and overlay workflows"]
    CONFIG["DreamLab TOML, resource manifests and branding"] --> CI
    REACT["React marketing source"] --> CI
    CI --> PAGES["GitHub Pages: one origin"]
    PAGES --> SITE["Marketing at /"]
    PAGES --> FORUM["Leptos forum at /community/"]
    PAGES --> BBS["Retro client at /community/bbs/"]
    CI -->|"manual dispatch"| WORKERS["Cloudflare auth, pod, preview and relay workers"]
    SITE -->|"Nostr contact and agent chat"| WORKERS
    FORUM --> WORKERS
    BBS --> WORKERS
    WORKERS --> STORAGE["D1, KV, R2, Durable Objects and configured AI services"]
```

There are **three independently built frontends**, as recorded in [ADR-2003](docs/adr/ADR-2003-three-frontends-one-origin.md). The page origin and the worker runtime are separate hosting surfaces. A successful React build is not a complete community deployment.

| Source | Owns |
|---|---|
| [`src/`](src/) and [`public/`](public/) | Marketing content, routes, brand assets and browser integration |
| [`forum-config/dreamlab.toml`](forum-config/dreamlab.toml) | Operator features, zones, declared agents and ingress recipients |
| [`forum-config/deploy/`](forum-config/deploy/) | Worker bindings, resource IDs, origins and relay configuration |
| [`forum-config/Cargo.toml`](forum-config/Cargo.toml) | Library dependencies selected for the overlay |
| [Kit compatibility record](docs/architecture/kit-compatibility-record.md) | Canonical source SHA, library versions and pin history |
| [Deploy workflow](.github/workflows/deploy.yml) and [worker workflow](.github/workflows/workers-deploy.yml) | Source checkout, builds, environment projection and publication |

The workflows pin a kit source commit as `KIT_REF` (the current one is `CANONICAL_KIT_SHA` in the compatibility record). Library version pins are independent of client-only source changes; use the compatibility record and manifests rather than an old beta number copied into a README. Pin/mirror checks guard agreement among the declared sites, not the freshness of a live deployment.

## Community and contact flows

The current overlay defines a public **Welcome** zone and locked **Minimoonoir**, **Family**, **DreamLab** and **Chat with agents** zones (the last is for admins and agent accounts). Every locked zone is end-to-end encrypted. Their configured cohorts, encryption and agent-key policy are in the TOML and relay binding; they replace the older public/friends/family/business labels shown in some screenshots.

Access checks belong at the relay and services. A visible locked tile is a presentation of policy, not enforcement by itself. Browser and worker projections must agree; the repository's mirror checks cover those duplicated values.

Contact, signup and agent chat use Nostr gift-wrap messages. Configured recipients and co-recipient copies determine who can read each message. The declared `website-info` identity monitors ingress with no cohorts or administrative privileges; additional recipient copies are additional holders of the message content. See [ADR-2011](docs/adr/ADR-2011-website-information-identity.md) for the identity and verification record, and [`src/lib/nostr.ts`](src/lib/nostr.ts) for browser transport.

<details>
<summary><strong>Recent operator and kit changes</strong></summary>

The history since the September README update includes:

- Nostr-based contact/signup/chat ingress, declared recipients and an inbox-watch path; delivery acknowledgement and a human response remain separate events.
- Kit updates for recipient-scoped gift-wrap reads, logout teardown, relay gates and reviewed security fixes.
- A relay `RELAY_URL` binding that scopes NIP-42 authentication to this deployment, replacing the old claim that the relay uses only a pubkey allowlist.
- Web Push enabled in the operator overlay after the kit's content-free push support; browser permission, subscription and worker configuration remain required.
- Content generation, prerender/discovery checks, route normalisation, SEO monitoring and refreshed company branding.

Consult the current configuration and compatibility history for exact flags and revisions. Source changes and an accepted nightly experiment are not proof that production has deployed them.

</details>

## Where it sits in VisionFlow

| Sibling | Relationship |
|---|---|
| [VisionFlow](https://github.com/DreamLab-AI/VisionFlow) | Ecosystem canon, compatibility matrix and public research showcase |
| [nostr-rust-forum](https://github.com/DreamLab-AI/nostr-rust-forum) (`1.0.0-beta.29`) | Upstream community kit, Cloudflare workers, Leptos forum client and retro BBS pinned by this overlay |
| [Stratum](https://github.com/DreamLab-AI/stratum) (`0.1.0-alpha.31`) | Sovereign agent runtime (replaced retired `agentbox`); some legacy operator-host jobs await migration ([details](docs/deployment/README.md#operator-host-jobs)) |
| [solid-pod-rs](https://github.com/DreamLab-AI/solid-pod-rs) (`0.5.0-alpha.30`) | Solid pod primitives underlying the Worker pod surface |
| [Loom](https://github.com/DreamLab-AI/loom) & [knowledgeGraph](https://github.com/DreamLab-AI/knowledgeGraph) | Separate corpus grounding and public knowledge publication services |

## Working status

**Source reviewed 21 October 2026 at `79635b52`.** The repository contains the React site, overlay and publication workflows. Source review confirms the newer pins, relay URL and ingress configuration. No live contact message, production deployment, push subscription or full multi-client acceptance run was performed during this README refresh.

Use [the baseline](docs/BASELINE-architecture.md), [identity/zones](docs/IDENTITY-zones.md), [security overview](docs/security/SECURITY_OVERVIEW.md), [deployment guide](docs/deployment/README.md) and [decision ledger](docs/adr/README.md) for their respective contracts. Older July maturity tables and pin values do not describe current source.

<details>
<summary><strong>Jev option (experimental, off by default unless configured)</strong></summary>

Two operator-side uses of TypeSafe System One typed decisions (`Choice` / `Score` / `Noul`), neither bundled in the browser:

- **DW-02-S1-01 — local-only enquiry topic tag (`scripts/lib/enquiry-topic.mjs`):** Runs in the operator inbox watch for `enquiry` entries (never `privacy`), strictly local-only (`DREAMLAB_JEV=1` + `DREAMLAB_JEV_LOCAL=1` + loopback/RFC-1918 endpoint; audit 2026-11-26 C-1).
- **DW-06-S1-01 — advisory claim evidence checker (`npm run check:claims`):** Classifies README claims against [`docs/claims-register.json`](docs/claims-register.json), always advisory (exit 0), with optional Jev notes when configured.

Both default off, time out at 4 s with no retries, and are covered by mocked-transport tests (`npx vitest run scripts/__tests__/jev-option.test.mjs`).

</details>

## Licence

This repository is **dual-licensed by surface**:

**1. Branded React site (proprietary).** The branded React/WASM application —
everything outside `forum-config/` and the forum surfaces — is proprietary.
Copyright 2024-2026 DreamLab AI Consulting Ltd. All rights reserved. The root
`package.json` is marked `UNLICENSED` and applies to this React site.

**2. Forum surfaces (AGPL-3.0-only).** The forum surfaces — `forum-config/`, the
deployed Cloudflare workers (auth/pod/relay/preview/search), and the Leptos forum
client — are **combined works** of the AGPL-3.0-only
[nostr-rust-forum](https://github.com/DreamLab-AI/nostr-rust-forum) kit, whose
AGPL crates `forum-config` statically links. They are therefore licensed under
**AGPL-3.0-only**. Per **AGPL §13**, users who interact with these surfaces over
a network are entitled to the corresponding source: the canonical source offer is
the upstream kit repository (pinned at the rev recorded in
[`forum-config/Cargo.toml`](forum-config/Cargo.toml)), and the local operator
overlay source lives in [`forum-config/`](forum-config/) (see
[`forum-config/LICENSE`](forum-config/LICENSE)).


Maintained by [DreamLab AI](https://www.dreamlab-ai.com/) and [John O'Hare](https://github.com/jjohare). [MAINTAINERS.md](MAINTAINERS.md) records maintainers and upstream credit.
