---
title: DreamLab AI — Identity, Zones & DM Routing Baseline
doc_id: DLW-IDENTITY
version: 0.1.0
status: draft-for-ratification
verified_commit: d852f61
sources:
  - forum-config/dreamlab.toml
  - forum-config/README.md
  - src/lib/nostr.ts
  - src/components/AIChatFab.tsx
  - .github/workflows/deploy.yml
  - docs/archive/adr/027-canonical-identity-stack.md
date: 2026-08-31
reverified: "2026-12-20 at 46730393 (zones, admin roster, poker host only; other citations not re-checked)"
---

# DreamLab AI — Identity, Zones & DM Routing Baseline

## Purpose

Single source of truth for how identity, access zones, the admin/agent roster,
and website→agent DM routing actually work in this repo — as distinct from the
converged `did:nostr` document shape the identity ADRs describe but no code here
produces. Ground-truth order: overlay config and client code > legacy ADR prose.
The deploy/build topology lives in the sibling doc `BASELINE-architecture.md`.

## Current State

### Identity is raw-hex Schnorr pubkeys, not DID documents

Every identity in the shipped surface is a **64-hex secp256k1 public key**. The
React client generates and uses keys via `nostr-tools` — `getPublicKey`,
`finalizeEvent` signing `kind: KIND_NIP42_AUTH` (22242) relay-challenge auth
events (`src/lib/nostr.ts:20-22,31,98,279-281,579-581,706-708`; NIP-42, not
NIP-98 — the string `NIP-98` appears nowhere in `nostr.ts`)
— with **no** DID-document, Multikey, or `publicKeyMultibase` construction
anywhere in this repo. The forum client (upstream kit) authenticates the same
raw-pubkey way. Auth methods offered are WebAuthn PRF passkeys, NIP-07 extension,
and raw private key; the resulting principal is always the hex pubkey.

### The DID/Multikey "convergence" is documentation-only

Legacy ADR-027 documents a converged `did:nostr` document form — `@context`
`["https://www.w3.org/ns/cid/v1", "https://w3id.org/nostr/context"]`, top-level
`"type": "DIDNostr"`, a `"type": "Multikey"` verification method whose
`publicKeyMultibase` is the prefix **`fe70102`** + x-only hex
(`archive/adr/027-canonical-identity-stack.md`). `fe70102` is **not a commit** —
it is the Multikey encoding prefix itself: base16-multibase `f` + secp256k1-pub
multicodec varint `e701` + compressed-point `02`. The two commits that landed
this "convergence" (`d62ab40`, `8d942d7`) touched **only docs and JSON-LD
`@context` strings**; their own messages state "no identity/key/npub/URN/ACL
migration; raw-pubkey Schnorr auth untouched". The binding spec they cite,
`ADR-125-did-nostr-multikey-convergence.md`, **does not exist in this repo** —
it is a backend/kit document. Net: no code here emits or verifies a `fe70102`
Multikey DID document; the convergence is a paper decision deferred to the kit
(ADR-027 is archived as "Deferred — kit-owned").

### Access model — five zones, authored once

Zones are authored in `forum-config/dreamlab.toml` `[[zones]]` and projected
into the relay, pod and auth workers' `ZONE_CONFIG` vars
(`forum-config/deploy/{relay,pod,auth}-worker.wrangler.toml`) and the client's
`window.__ENV__.ZONE_CONFIG` (`ZONE_CONFIG_JSON` in `deploy.yml`). These are
hand-mirrored and compared at CI by `scripts/check-config-mirrors.mjs`
(`zone-model`). The five zones (`dreamlab.toml:75-146`):

| id | slug | display_name | visibility | encrypted | agent key | cohorts |
|----|------|-------------|-----------|-----------|-----------|---------|
| `zone1` | `welcome` | Welcome | **public** | no | — | none |
| `zone2` | `minimoonoir` | Minimoonoir | locked | **yes** | no | `zone2`, `minimoonoir` |
| `zone3` | `family` | Family | locked | **yes** | no | `zone3`, `family` |
| `zone4` | `dreamlab` | DreamLab | locked | **yes** | **yes** | `zone4`, `dreamlab` |
| `chat-with-agents` | `chat-with-agents` | Chat with agents | locked | **yes** | **yes** | `chat-with-agents` |

Only `zone1` (Welcome) is public; the other four are locked tiles.
`chat-with-agents` is for admins and agent accounts only (operator decision
2026-11-28) and pins the existing "chat with agents" section by its kind-40 id
(`channels`, kit ADR-2037); posts made before the pin stay under the zone4 key
(`dreamlab.toml:132-146`). Required-cohort lists of `zone2` to `zone4` are
**dual-accept** (generic zone id *and* legacy slug) so pre-2026-07 grants keyed
on the slug still match — dropping either arm collapses legacy members to
welcome-only (`dreamlab.toml:92-96` comment, 2026-07-20 regression fix).
`zone3`/`zone4` carry `kanban = true` (kinds 30301/30302). Every zone but
`zone1` is end-to-end encrypted (`encrypted = true`,
`dreamlab.toml:99,116,127,143`; master gate `[encryption] enabled`,
`dreamlab.toml:39`), and two zones give agents their key (`agent_keys = true`):
`zone4` (`dreamlab.toml:128`) and `chat-with-agents` (`dreamlab.toml:144`). Keys are granted from an admin's browser: on allocation
of a cohort, at an admin's sign-in to every eligible member not yet granted, or
from Admin → Encryption (kit ADR-2016). WebAuthn RP is pinned to `dreamlab-ai.com`
(`dreamlab.toml:18-19`).

Link cards in encrypted zones (kit ADR-2016, 2026-11-30): an encrypted post gets
a card only when its link's site is on `[preview].allowed_hosts`. `deploy.yml`
projects that list into the forum's `window.__ENV__.PREVIEW_ALLOWED_HOSTS`, and the
client checks it before sending any URL to the preview worker. An unlisted link never
leaves the zone, and without the list encrypted zones show no cards. A card's
image still loads from the linked site in each viewer's browser.

### Admin & agent roster — trust-domain separation, split admin key

Four trust domains hold distinct key material (`forum-config/README.md`):
operator (human), agents, test users, and the VisionClaw server. The static
admin set (`[admin].mode = "static"`, `dreamlab.toml:41-46`) has exactly one
key: **beema** (`bfcf20d4…a452`), the operator key minted for the v2 go-live
(2026-11). It is mirrored as `ADMIN_PUBKEYS` in the relay, pod and search
overlays, set as the auth-worker `ADMIN_PUBKEYS` secret
(`auth-worker.wrangler.toml:2`), and is the `site-inbox` ingress recipient
behind `VITE_ADMIN_PUBKEY`. The deployed kit resolves admin as static ∪ D1
(`is_admin`), so further admins may exist in D1; this repository does not
record them. Eleven agents and three test users are enumerated in
`[[agents]]` / `[[test_users]]` (`dreamlab.toml:387-513`); every agent carries
an explicit `authorised_by` naming the human operator `operator-jjohare`
(`6407eed8…425a`), who is not in the static admin set.

**The admin/governance key split is done.** `visionclaw-server`
(`11ed6422…663c`) is no longer an admin: it appears only in
`[governance].agent_pubkeys` (`dreamlab.toml:280-290`) as a governance
publisher. The split anticipated by legacy ADR-040 D3 and
`docs/deployment/admin-key-split-runbook.md` happened at the v2 go-live by
minting beema as the new static admin rather than by the runbook's in-place
rotation.

### Poker table ↔ house seat (`poker-citizen`)

The poker table's house seat (ADR-2009; kit ADR-2020) is the registered agent
`poker-citizen` (`dreamlab.toml` `[[agents]]`, pubkey `d4bda43a…86df9`, cohorts
`dreamlab` + `agent`), a `nostr-bbs-poker-citizen` service
holding its own key. It was deployed in the Agentbox container; Agentbox has
been retired as the agent runtime and where the house seat runs now is
undecided (`docs/deployment/README.md`, "Operator-host jobs"). Members'
browsers and the house exchange NIP-59 gift wraps whose rumor kind is 20779 (not 14), so DM inboxes never show a hand; the
relay admits them because the house is whitelisted. Every settled hand is one
DREAM transfer on `sidestr:dreamlab` carrying `hand:<root>`; the forum keeps no
ledger (kit ADR-2012). A second seat, `poker-citizen-blakes7` (pubkey
`bc86ce5f…2a17f`, same cohorts), deals the BLAKES7 table and settles on
`sidestr:dreamlab-txbt4`; `[poker].citizens` maps each chain to its seat
(kit ADR-2021). Scheduled games are kind-31923 calendar events tagged
`poker` with invited players as `p` participants, created by admins or
moderators like any calendar event, plus a NIP-17 DM per invitee.

### Website → agent DM routing (`junkiejarvis`)

The marketing "Talk to AI" FAB routes over Nostr, not an HTTP chat endpoint. The
browser gift-wraps a kind-14 rumor to `VITE_JARVIS_PUBKEY` (junkiejarvis,
`2de44d…16e9`) and publishes the kind-1059 wrap to the primary relay
(`src/components/AIChatFab.tsx:23-28,354`). Because the primary relay's allowlist
rejects a kind-1059 addressed to the session's ephemeral key, **replies are read
from open relays** (`relay.damus.io`, `relay.primal.net`) the agent also
publishes to (`AIChatFab.tsx:31-35,269`; legacy ADR-042 Amendment 1). The
contact form uses the same gift-wrap transport to `VITE_ADMIN_PUBKEY` (legacy
ADR-041). Both pubkeys are hand-synced mirrors of `dreamlab.toml`.

### Website information identity (`website-info`)

The key behind `VITE_MONITOR_PUBKEY` (`4ed429aa…aad7`) is a declared service identity
(ADR-2011): kind-0 profile, `website@dreamlab-ai.com` in `public/.well-known/nostr.json`, an
`agent_registry` row and a `[[agents]]` entry with `cohorts = []`. It receives the encrypted
contact, signup and chat copies for the nightly inbox watch. It is labelled, not privileged: no
cohorts (the `agent` cohort would receive the zone4 key), no admin rights, no posting.
Adopt or repair it with `scripts/seed/provision-website-info.mjs`.

The three form recipients (the admin inbox, `junkiejarvis` and `website-info`) are declared under
`[[ingress]]` in `dreamlab.toml` (kit ADR-2022) and mirrored into the relay's `INGRESS_RECIPIENTS` binding, so
the relay admits wraps addressed to them without a whitelist row and a `reset-db` cannot silence the forms.
`forum-config/tests/ingress_mirror.rs` keeps the TOML, the binding and the `VITE_*_PUBKEY` build env equal.

### Pod & NIP-05 posture

Solid pods are provisioned Worker-native on Cloudflare R2; private keys are
generated on-device and never written to R2 (`dreamlab.toml` `[provision]`,
`keys_at_signup = false`). NIP-05 resolution is `federated` — D1 cache first,
pod `/.well-known/nostr.json` on miss (`dreamlab.toml:209-211`). A second
backend, private member storage on the Stratum node, is configured by
`[stratum]` in `dreamlab.toml` (kit ADR-2045, from 2026-12-09; it replaced the
native-pod tier). The node, not forum cohorts, decides membership, and the browser
signs every request with the member's own key.

## Known divergences & open items

- **"Friends" zone does not exist.** `README.md` markets "locked Friends, Family,
  and DreamLab" zones; the config has no `friends` zone — the second zone is
  `minimoonoir` (`dreamlab.toml:88-91`). "Friends"/"cohort" language in the
  marketing copy has no config referent.
- **"Public MiniMooNoir landing" is misleading.** The public zone is `zone1`
  Welcome (`visibility = "public"`); `minimoonoir` (`zone2`) is
  `visibility = "locked"` (`dreamlab.toml:83,97`). MiniMooNoir is the BBS node
  brand, not the public zone.
- **DID/Multikey convergence is unrealised here** (see Current State). Treat any
  claim that this repo emits `did:nostr` Multikey documents as false until a code
  path produces one; the `ADR-125` binding spec is not in-tree.
- **`admin-key-split-runbook.md` still reads "Pending operator execution".**
  The split it describes is in effect (beema is the only static admin,
  `visionclaw-server` only a governance publisher); the runbook's status line
  predates the v2 go-live.
- **Roster `authorised_by` is authored but not rendered.** The kit renders the
  authorising principal from server-side D1 `agent_registry.registered_by`, not
  from `[[agents]]`; `ForumConfig` does not parse the table
  (`dreamlab.toml` `[[agents]]` comment).

## Invariants (must not silently change)

1. Identity in the shipped surface is the raw 64-hex secp256k1 pubkey. Any move
   to emit or require a Multikey/DID document is a code change and a new ADR, not
   a docs edit.
2. Zone `required_cohorts` must stay **dual-accept** (zone id + legacy slug)
   until every legacy slug grant is migrated, or locked-zone members lose access.
3. Every zone except `zone1` (Welcome) is encrypted, and only `zone4` and
   `chat-with-agents` give agents their key; changing `encrypted` or
   `agent_keys` on any zone changes the E2E guarantee and must be recorded.
4. The Talk-to-AI reply-relay set must remain a subset of the agent's own
   publish fan-out, or replies are never seen (`AIChatFab.tsx:31-35`).
5. Admin pubkeys, the Jarvis pubkey, and `ZONE_CONFIG` are hand-mirrored between
   `dreamlab.toml`, the worker overlays and `deploy.yml` (and the admin key into
   `scripts/seo-watch/config.json`, `scripts/contact-embed/entry.ts` and the inbox
   watch default); a rotation touches every mirror or the surfaces desync.
6. The `website-info` identity holds no cohort, never `agent`, and no admin or zone
   key; the monitor pubkey is mirrored in `deploy.yml`, `contact-embed/entry.ts`,
   `dreamlab.toml` and `.well-known/nostr.json` (guarded by `website-info.test.mjs`), and every
   `[[ingress]]` entry is equal in the TOML, the relay `INGRESS_RECIPIENTS` var and `deploy.yml`
   (`forum-config/tests/ingress_mirror.rs`).

## Change process

Any change to identity handling, the zone model, the admin/agent roster, or DM
routing: (1) edit `forum-config/dreamlab.toml` as the authored source and update
every hand-synced mirror in `deploy.yml` in the same change; (2) if it touches
the auth-worker `ADMIN_PUBKEYS` secret, note the operator runbook step —
CI cannot rotate it; (3) update this doc's affected section with the new
`file:line` and re-record `verified_commit`; (4) add a thin ADR under
`docs/adr/`. Legacy identity ADRs (027–036, 040–042) are evidence, not
authority — the archive is frozen at 2026-08-31.

## Estate closeout qualification — 2026-09-04

The [commercial review](../../VisionFlow/docs/estate-review/commercial-surfaces.md) and [source/test receipt](../../VisionFlow/docs/estate-review/evidence/commercial-snapshot.json) extend the operative ADRs with remaining acceptance conditions. Existing live declarations are historical and were not re-certified by this local pass.

Admin-set CI coverage compares TOML with relay/search wrangler files; it does not certify all client/zone mirrors or the auth-worker secret. Chat uses an ephemeral signer at every tier. Reading an extension public key is a UI identity signal, with no signed visitor proof or selected tier sent through `sendQuestion`. Preserve sender verification while adding request/reply correlation and verifying real agent fan-out. Zone encryption and cohort configuration require deployed deny/revoke/recovery evidence before complete-system acceptance.
