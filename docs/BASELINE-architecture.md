---
title: DreamLab AI Website — Deployment & Build Baseline
doc_id: DLW-BASELINE
version: 0.1.0
status: draft-for-ratification
verified_commit: e02c95d0
sources:
  - .github/workflows/deploy.yml
  - .github/workflows/workers-deploy.yml
  - forum-config/Cargo.toml
  - forum-config/Cargo.lock
  - forum-config/dreamlab.toml
  - forum-config/README.md
  - src/App.tsx
  - index.html
  - CLAUDE.md
  - CNAME
date: 2026-08-31
reverified: "2026-12-21 at 828d66ef (kit pin, Worker deployment, workflow line references, Action pins; live hosting and DNS not checked)"
---

# DreamLab AI Website — Deployment & Build Baseline

## Purpose

Single source of truth for what this repository actually is, builds, and ships:
the marketing site, the forum surfaces it re-hosts from an upstream kit, the
backend workers it points at, and the deploy topology. Ground-truth order:
live code and CI workflows > operator config > legacy ADR prose. Where the
README's marketing framing and the CI reality diverge, the CI reality wins and
the gap is recorded under Known divergences. Identity, zones, and the DID/
Multikey question live in the sibling doc `IDENTITY-zones.md`.

## Current State

### What this repo is

A **thin operator overlay**, not a protocol owner. The forum source, the Nostr
crates, and the five Cloudflare Workers all live upstream in the
`nostr-rust-forum` kit; this repo carries only the React marketing site, the
`forum-config/` overlay (branding, zones, Cloudflare resource IDs, kit pin), and
docs (`CLAUDE.md:5-11`, `forum-config/README.md:1-13`).

### Frontends shipped (three, not two)

The deploy job builds and merges **three** WASM/JS frontends under one origin:

| Path | Frontend | Built from | Evidence |
|------|----------|-----------|----------|
| `/` | React 18 marketing SPA (Vite + React Router) | this repo, `src/` | `src/App.tsx`, `deploy.yml:192` "Build React main site" |
| `/community/` | Rust/Leptos 0.7 CSR-WASM forum client (Trunk) | kit crate `nostr-bbs-forum-client` | `deploy.yml:259` "Build Leptos forum with Trunk" |
| `/community/bbs/` | Retro ASCII/BBS terminal client (Trunk) | kit crate `nostr-bbs-bbs-client` | `deploy.yml:401` "Build retro ASCII/BBS client with Trunk" |

The forum client also carries the **poker table** at `/community/table`
(ADR-2009; kit ADR-2020): a practice table in the browser and a table for each
offered chain that has a house seat. `forum-config/dreamlab.toml`
`[poker].citizen_pubkey` names the house seat of a DREAM table on
`sidestr:dreamlab`, dealt by the `nostr-bbs-poker-citizen` service; that table
is shown only while that chain is offered, which it is not now. The service runs in a separate deployment run by
the operator, not in this repository or the retired Agentbox container. Since kit ADR-2021 the forum
offers two sidestr chains at once. Since kit ADR-2054 (27 December 2026)
`deploy.yml` `SIDESTR_CHAINS_JSON` lists `sidestr:dream` (DREAM, parent
testnet5, mirror `raw.githubusercontent.com/DreamLab-AI/sidestr-dream/main`,
no faucet and no house seat, so no DREAM poker table) in place of
`sidestr:dreamlab` (the first DREAM chain, parent testnet4, still pinned in
the kit and no longer offered), and `sidestr:dreamlab-txbt4`
(BLAKES7, parent BLAKE2b testnet4 fork, mirror
`raw.githubusercontent.com/DreamLab-AI/sidestr-dreamlab-txbt4/main`); the wallet has a chain
switcher, tips may be paid in either asset, and `[poker].citizens` names one
house seat per chain, each a separate `nostr-bbs-poker-citizen` instance
(`--chain-id`). The house service is built from its own kit pin, so moving
`KIT_REF` here does not move it (ADR-2009, correction of 2026-12-21).

All three are static assets after build. React receives Vite build variables;
the forum and BBS receive `window.__ENV__` runtime-config blocks injected by
`sed` at deploy time
(`deploy.yml:318` "Inject runtime env config into forum", `deploy.yml:410`
"Merge + configure BBS at /community/bbs/").

### Deploy topology — GitHub Pages primary

The site origin is **GitHub Pages**, not Cloudflare Pages. The `Deploy` job
publishes the merged `dist/` to the `gh-pages` branch via
`peaceiris/actions-gh-pages` with `cname: dreamlab-ai.com`
(`deploy.yml:500-507`; `CNAME:1`). A second `peaceiris` step mirrors the
main site to `TheDreamLabUK/website` (`thedreamlab.uk`) when `DREAMLAB_UK_DEPLOY_KEY` is
present. The mirror carries no forum: its `/community` and `/bbs` paths lead to
`dreamlab-ai.com` (`scripts/build-uk-mirror.mjs`). A Cloudflare Pages deploy exists but is **gated off** by
default: it runs only when the repo variable `CLOUDFLARE_PAGES_ENABLED == 'true'`
(`deploy.yml:536-537`).

### Backend — Cloudflare Workers on `workers.dev`

The kit has five Rust Workers. Four are deployed from here by
`workers-deploy.yml`: auth, pod and link preview by default, and the relay when the
dispatch asks for it. The search Worker is **not provisioned**
(`forum-config/deploy/search-worker.wrangler.toml` still holds a placeholder id).
The deployed names end in `-v2`. The client talks to the raw
`*.solitary-paper-764d.workers.dev` hosts baked into the build env
(`deploy.yml:65-69`). The branded custom domains
(`relay./api./pods./search./preview.dreamlab-ai.com`) are the documented
end-state but are **not provisioned in DNS** (`deploy.yml:57-60`, verified
2026-06-09 with `ERR_NAME_NOT_RESOLVED`; that DNS observation is carried from the
workflow comment and has **not** been re-checked as of this doc's 2026-08-31
verified date); shipping them baked in previously severed every client API call
(`deploy.yml:60-61`). CORS `Access-Control-Allow-Origin` for
`https://dreamlab-ai.com` is sent by the workers per the workflow's own comment
(`deploy.yml:62-63`) and is asserted live by the CI smoke test
(`tests/forum-smoke.spec.ts:404-410`, "workers return scoped CORS"). The worker
HTTP-handler source itself is upstream in the `nostr-rust-forum` kit (cloned at
deploy time, not vendored here), so this repo grounds the claim via the workflow
comment and CI assertion rather than the handler code.

### Kit pin — versioned crate + git SHA, must move in lockstep

Two pin mechanisms coexist:

- **Config crates** are consumed from crates.io with an **exact** version pin, not a git
  rev: `nostr-bbs-{core,config,mesh,rate-limit} = "=1.0.0-beta.29"`
  (`forum-config/Cargo.toml`, `forum-config/Cargo.lock`). The pin guard
  (`scripts/lib/pin-parity.mjs`) demands **one** version across all four, equal to
  `CANONICAL_KIT_VERSION`, and each crate's registry checksum recorded in
  `docs/architecture/kit-compatibility-record.md`; a crate released alone (core's
  ER-22 beta.16) means the other three are republished to match.
- **Client + workers** are built by cloning the kit repo at a pinned **git SHA**
  `KIT_REF = e3957886626661953ae886f7c92ff8e566343114`, present identically in
  `deploy.yml`, `workers-deploy.yml` and `rust-ci.yml`, and recorded as
  `CANONICAL_KIT_SHA` in the compatibility record. The commit is
  past the tag `v1.0.0-beta.29`, and `nostr-bbs-core` in it differs from the published crate, so the comparison fails until the next release;
  `kit-pin-guard.yml` (job `kit-crate-parity`) compares them. The
  compatibility record is the running history of every pin and what it brought; this
  paragraph is a snapshot (30 December 2026).

**A re-pin deploys no Worker by itself.** `workers-deploy.yml` runs only when
dispatched by hand. After merging a re-pin that changes Worker code, dispatch it
(target `all` if the relay changed). Until then the clients and the Workers can be at
different kit commits, the mismatch that "wiped the forum on 2026-06-15" (legacy
ADR-038).

### Supply-chain hardening in the privileged deploy

Every tool the deploy job downloads (Trunk, binaryen/`wasm-opt`, Tailwind CLI)
is pinned to an exact version **and** SHA256-verified before use
(`deploy.yml:39-56`, install steps), because that job carries the Cloudflare API
token. Every Action in every workflow is pinned to a full commit SHA, and
`scripts/lib/pin-parity.mjs` fails CI on one that is not.

## Known divergences & open items

- **`CLAUDE.md` lags this document** (21 December 2026). It still says "dual-SPA",
  five deployed Workers, beta.22 and four zones. This document and
  `IDENTITY-zones.md` are right.
- **Config is hand-synced, not generated (legacy ADR-037, Accepted "partial").**
  `VITE_ADMIN_PUBKEY`, `VITE_JARVIS_PUBKEY`, and `ZONE_CONFIG_JSON` in
  `deploy.yml:85,86,120` are **hand-synced mirrors** of
  `forum-config/dreamlab.toml`, explicitly labelled "HAND-SYNCED mirrors, not
  generated" (`deploy.yml:72`). Only the O3 fail-closed KV guard shipped; the
  O1/O2 single-source generator is deferred. Any pubkey/zone rotation is a
  multi-location manual change.
- **Native pod tier removed (2026-12-09).** Kit 1.0.0-beta.21 (ADR-2045) deleted
  the native tier that pointed at the never-resolving `pods-native.dreamlab-ai.com`.
  `[stratum]` in `dreamlab.toml` now names the Stratum node
  (`https://stratum.dreamlab-ai.com`) for private member storage; the browser
  calls it directly, and it works only once the node lists this site's origin in
  its browser origins.
- **Stratum sessions (kit ADR-2046, 20 December 2026).** Delegated members
  can open the native panel at `/community/stratum` or the separate retro
  terminal at `/community/bbs/#/stratum`. Both use explicit session targets.
  The node must approve the site in `node.session_browser_origins` and
  authorize the member for a workspace. Private storage and public node
  reachability establish neither permission.
- **Branded worker domains undeployed.** The end-state DNS
  (`relay./api./pods./…dreamlab-ai.com`) does not resolve; the build points at
  `workers.dev` hosts as the shipped reality (`deploy.yml:57-69`).
- **SPA deep links depend on a 404-redirect shim.** GitHub Pages has no
  server-side routing, so hard loads round-trip through `404.html` and a `__p`
  query pickup for both the React site and the forum (`deploy.yml:462-498`,
  `332`). This is load-bearing, not incidental.

## Invariants (must not silently change)

1. `KIT_REF` must be identical in `deploy.yml`, `workers-deploy.yml` and
   `rust-ci.yml`, and equal to `CANONICAL_KIT_SHA` in the compatibility record:
   a client built at a kit SHA the workers were not deployed from is the
   documented forum-wipe failure mode. The four library crates in
   `forum-config/Cargo.toml` are exact crates.io versions (no git rev) and move
   together, to the kit's latest published release; the SHA may run ahead of
   that version when the commits between change only workers and clients.
2. The privileged deploy job must download **no unverified artefact**: every
   external tool stays version-pinned and SHA256-checked (`deploy.yml` install
   steps), and every Action is pinned to a full commit SHA.
3. Forum/BBS API bases use `window.__ENV__`; React transport uses Vite build
   variables. Validate every effective endpoint before release so an unavailable
   domain cannot silently sever one surface (`deploy.yml` build/injection steps).
4. GitHub Pages is the origin of record for `dreamlab-ai.com` until DNS is
   re-cut; the Cloudflare Pages step stays gated behind an explicit repo
   variable.

## Change process

To change the deploy topology, kit pin, or worker endpoints: (1) update the
CI workflow(s) and `forum-config/` together in one change; (2) for a kit bump,
move the crate version and `KIT_REF` in lockstep and, once merged, dispatch
`workers-deploy.yml`; (3) update this doc's affected section with the new `file:line` and
re-record `verified_commit`; (4) add a thin ADR under `docs/adr/` recording the
decision. Legacy ADR prose (013–044) is citable evidence, never authority — the
archive is frozen at 2026-08-31.

## Estate closeout qualification — 2026-09-04

The [commercial review](../../VisionFlow/docs/estate-review/commercial-surfaces.md) and [source/test receipt](../../VisionFlow/docs/estate-review/evidence/commercial-snapshot.json) extend the operative ADRs with remaining acceptance conditions. Existing live declarations are historical and were not re-certified by this local pass.

The kit requirements are Cargo version requirements; the lockfile records resolved versions. Three workflow SHAs participate in parity, including `rust-ci.yml`. CI has a Vitest/pin/admin aggregator, while deployment uses a separate reusable gate without Vitest; its unconditional success summary is not an acceptance receipt. Some Actions still use tags (`checkout@v4`, `setup-node@v4`, `cache@v4`), so the earlier blanket full-SHA claim overstates enforcement. React receives Vite build variables; forum/BBS runtime injection does not describe every frontend. Closeout requires a common revision/check/deployment receipt, deliberate failure rejection and rollback evidence.
