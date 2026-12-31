# Changelog

## Unreleased

- Forum kit 1.0.0-beta.31 (`5351e7d`): the four library crates are pinned at 1.0.0-beta.31.
- Forum kit `6e8b5a5`, crates unchanged at 1.0.0-beta.30: relay: an answer is built only from events its reader may read; no schema change.
- Forum kit 1.0.0-beta.30: the four library crates are published again from the pinned commit, so the published crates and the kit source match. Each signed request now carries its own token. Kit PRs #281 and #277.
- Relay: section lists put far less work on the forum's database, because it keeps each topic's reply count instead of counting again for every list. Kit PR #280. The relay now stores its logs in Cloudflare (Workers Logs), so an error can be looked up afterwards. The relay follows by a separate dispatch.
- Forum: opening a thread no longer freezes the page while the wallet checks its chains, and threads opened together are no longer refused with "try again". Kit PR #279. With it come kit PRs #275 and #276: a pod's owner can put right an access rule that cannot be read, a report is shown only to its writer and to admins in good standing, and a pod's root is not deleted. The relay, auth and pod workers follow by a separate dispatch.
- Forum kit 1.0.0-beta.29: the relay, auth and pod workers follow one rule on what a suspended or silenced admin can do, and on-device search uses `candle-core` 0.11.1. The workers follow by a separate dispatch; see the compatibility record.
- `thedreamlab.uk` mirrors the main site. The forum stays at `dreamlab-ai.com`, and forum links on the mirror lead there. Publishing uses a deploy key (`DREAMLAB_UK_DEPLOY_KEY`) instead of a personal token.
- Relay: a reaction or comment on something the relay no longer holds is shown only to its writer. A card or request about a board that is not stored, or that its author may not read, is refused. Kit PR #268; the relay follows by a separate dispatch.
- Forum: swiping right further on a post, or holding its Link button, copies the post's text with its link. Swiping the same post or topic row again now works. Kit PR #267, forum client only.
- Forum kit 1.0.0-beta.28: the relay and the forum and BBS clients. A banned or muted member can save only their own lists and settings. A reaction, comment or report belongs where everything it names belongs. New cards and events get random names. The relay follows by a separate dispatch; see the compatibility record.
- The relay deploy job (`deploy-relay` in `workers-deploy.yml`) checks the relay database's named indexes first and stops unless all three are there. It records the D1 Time Travel bookmark and the serving worker version in the job summary.
- Forum kit 1.0.0-beta.27, which includes 1.0.0-beta.26. Pictures, videos and EPUB books attached in end-to-end encrypted zones are encrypted on the author's device; the BBS shows them as a link to the forum. A locked signing extension is asked once instead of at every reconnect, and the page says what it is waiting for. The pod worker's `ENCRYPTION_ENABLED` is `"false"` while pages opened earlier are reloaded, and the mirror check accepts `"true"` or `"false"` there. A request to move a kanban card names the text the approver sees. Any search index must be built with 1.0.0-beta.26 or later. The workers follow by a separate dispatch, relay first; see the compatibility record.
- Forum kit 1.0.0-beta.25. Members can attach videos and EPUB books in zones that are not end-to-end encrypted, and a refused file says why. The BBS refuses pictures on end-to-end encrypted boards, where it used to store them publicly. Admins can work through reports, and each ontology case offers the one decision that applies to it. The workers follow by a separate dispatch, relay first; see the compatibility record.
- "Talk to AI": a forged copy of the agent's reply that reuses the genuine reply's event id, arriving before it from an open relay, no longer stops the genuine reply being shown. The chat remembers a reply's id only after the reply has been verified, and remembers at most 256 of them.
- A new check, `scripts/check-kit-crate-parity.mjs` (job `kit-crate-parity` in `kit-pin-guard.yml`, outside the deploy gate), fails when a forum kit crate published on crates.io differs, by file hash, from the kit source at the pinned `KIT_REF` under the same version. It fails today for `nostr-bbs-config` `1.0.0-beta.23` (four files changed after that release) and passes once the kit publishes `1.0.0-beta.24` and the pins move to it. When crates.io cannot be reached it reports the crates as skipped.
- The "Talk to AI" chat and the nightly inbox watch open gift-wrapped messages with the same checks as the forum kit: the outer wrap's kind and signature are now verified, and only kind-14 direct messages are accepted, so a reaction or other non-message rumor from the agent is no longer shown as a reply. Both readers are tested against the kit's NIP-59 conformance vectors.
- The forum relay (`dreamlab-nostr-relay-v2`) can be deployed from **Deploy Cloudflare Workers** (`workers-deploy.yml`): dispatch it with `target` set to `relay` (or `all`). A plain dispatch still deploys only the auth, pod and preview workers. The relay job waits for the pre-deploy gate, checks that `VAPID_PRIVATE_KEY` and `TYPESAFE_API_KEY` are set on the worker, deploys, and makes the first request, which runs the relay's schema pass. CI fails if the workflow gains a push trigger or the relay job loses its gate. The workflow has not been run yet.
- The relay deploy job (`deploy-relay` in `workers-deploy.yml`) now runs only when the workflow is dispatched from the default branch; a dispatch from any other branch skips it. CI (`check-config-mirrors.mjs`) fails if that condition is removed, weakened or or-ed away. This guards against a mistaken dispatch, not a determined writer, who can edit the condition on their own branch: real protection needs a protected GitHub environment holding the Cloudflare secrets, which no deploy job here uses yet. The workflow has not been run.
- The auth, pod and preview worker deploy (`deploy-rust` in `workers-deploy.yml`) now also runs only when the workflow is dispatched from the default branch, as the relay job does; before, a dispatch from any branch deployed them with the auth worker's secrets. CI (`check-config-mirrors.mjs`) now reads every job in the workflow and fails if any job other than `gate` and `health-check` lacks the default-branch condition, so a deploy job added later without it fails too, and fails if either of those two reads a secret or runs a wrangler deploy command. The workflow was parsed by the check, not run.
- No change in behaviour: the "Talk to AI" chat's bounded memory of delivered replies (256) is kept as it is. A relay could show an old reply again only after 256 more genuine agent replies in one chat session, and a session ends within 12 questions; the code comment and ADR-2008 say why and when to revisit.
- The Cloudflare Pages and `gh-pages` deploy (`build-and-deploy` in `deploy.yml`) and the three secret-writing workflows (`set-worker-secrets.yml`, both its jobs, `set-relay-vapid-secret.yml`, `set-pod-media-ticket-secret.yml`) now run only from the default branch, as the worker deploys do. A push to the default branch deploys exactly as before; a dispatch from any other branch skips these jobs. CI (`check-config-mirrors.mjs`) now reads every workflow file and fails if any job that names a `secrets.CLOUDFLARE_*` secret or pushes to `gh-pages` lacks the condition. This guards against a mistaken dispatch, not a determined writer, who can edit the condition on their own branch; only a protected GitHub environment would be an access control. The workflows were parsed by the check, not run.

## 2026-12-16 — Reversible topic merges

- Merged discussions show all opening posts and replies in date order.

- Admins can [merge topics](forum-config/README.md#merge-topics) within a section and undo the merge. Title suggestions are optional.

## 2026-12-15 — Recent section visitors

- Sharing is on by default. Members can opt out under **Settings → Section privacy**. Section headers show recent visitors for 30 minutes. See [forum configuration](forum-config/README.md#recent-section-visitors).

## 2026-12-14 — Encrypted read progress

- Forum and retro BBS sessions using the same key now share recent post alerts, topic progress and **Mark all read**. See [reading on multiple devices](forum-config/README.md#reading-on-multiple-devices).

## 2026-12-14 — Member list reliability and bulk grouping

- The forum keeps failed whitelist loads visible and retries transient page errors. Admins can tick accounts and use **Merge selected** to group them privately in one operation.

## 2026-12-14 — Forum invitations, signup and member groups

- Zone invites now queue encrypted key delivery through the issuing admin’s browser. The auth worker retries unfinished membership grants without consuming another use.
- Signup offers a private sign-in link, then returns to the invitation.
- Admins can expand linked keys and create reversible private groups without changing access. The members panel reuses its registration data.
- The auth worker batches database setup and skips it for preflight requests. See [forum operations](forum-config/README.md#zone-invites-and-member-groups).

## 2026-11-26 — inbox-watch enquiry tag is local-only, unconditionally (audit C-1)

- **Why:** the privacy page and contact notice promise that enquiry topic tagging "does not send your enquiry to a public AI service", but `scripts/lib/enquiry-topic.mjs` was local-only only when `DREAMLAB_JEV_TOPIC_LOCAL_ONLY=1`. With `DREAMLAB_JEV=1` and a vendor key or the agentbox proxy configured, up to 1,500 characters of decrypted enquiry text could leave the box.
- **What changed:** `DREAMLAB_JEV_TOPIC_LOCAL_ONLY` is removed. Enquiry tagging never uses the TypeSafe endpoint or the agentbox System One proxy (even with `AGENTBOX_SYSTEM_ONE_BACKEND_LOCAL=1`), and an explicit endpoint needs `DREAMLAB_JEV_LOCAL=1` plus a literal loopback or RFC 1918 host. Enquiries filed as `privacy` are never sent to a model. No endpoint, no tag; the digest is otherwise unchanged.

## 2026-10-30 — kit pin 9c36b60: Jev consumers cloud by default, local-only per consumer

- `KIT_REF` moved from `8a5cf81` to forum `9c36b60`. Auth worker (rationale check), relay and search workers; no D1 migration.
- **Why:** the kit hard-coded the rationale check as local-only, so on Cloudflare (TypeSafe direct) it never ran. Each consumer's switch is now env-driven and off by default (`JEV_RATIONALE_CHECK_LOCAL_ONLY`, `JEV_TRIAGE_LOCAL_ONLY`, `JEV_SEARCH_RERANK_LOCAL_ONLY`); a local-only consumer still refuses cloud endpoints.
- The inbox-watch enquiry tag follows the same rule: `DREAMLAB_JEV_TOPIC_LOCAL_ONLY` (default off). `set-worker-secrets.yml` now also provisions `TYPESAFE_API_KEY` into the auth Worker.

## 2026-09-29 — kit pin 7def3e4: relay read cost no longer scales with delivered events (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `36d3850` to forum `7def3e4`. Relay worker only; the client rebuilds from the same source unchanged.
- **Why:** the relay database read 3.3–3.6 M rows a day with no humans present and 5.2 M on 28 Sep, against D1's 5 M free-tier cap, after which D1 returned error 7500 and the forum served nothing to anyone until midnight UTC. The relay ran two D1 queries per delivered channel event and wrote the trust ledger on every REQ.
- **What changed (ADR-2018):** the Durable Object memoises channel → zone, viewer cohorts and device owner for 60 s, decides zone membership from the cached cohorts, and flushes `posts_read` / `last_active_at` / promotion once per pubkey per five minutes. Cohort and zone changes now take up to a minute to apply on reads.
- Needs `workers-deploy.yml` only; no D1 migration or secret. The nightly backup was not a factor (the export API does not count as row reads) and stays nightly.

## 2026-09-28 — kit pin 36d3850: fresh roster before grant/rotate (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `2f437bc` to forum `36d3850`. Client only; the workers rebuild from the same source unchanged.
- **Admin › Encryption re-reads the whitelist right before "Grant to members missing it" and "Rotate key".** The panel used the roster loaded when the tab opened; in production a tab left open across a cohort change rotated the Minimoonoir and Family keys to the house key after it had been re-marked `agent`. Now the buttons refresh first and refuse if the refresh fails.
- Needs `deploy.yml` only; no D1 migration or secret.

## 2026-09-28 — encrypted-zone history migration run (no pin change)

- All 430 pre-encryption messages in zones 2–4 are now sealed originals: zone4 236, zone2 + zone3 194; every envelope verified by the migrator and by an independent reader before the plaintext was purged. Logged-out readers get nothing from those channels; D1 holds no plaintext kind-42 in private zones. Backups from before 2026-09-28 (and `dreamlab-forum-prepurge/2026-09-27`) still contain plaintext.
- The house admin key ran the migration and keeps its zone2/zone3 epoch-1 grants; see the kit runbook (`docs/security/encrypted-zone-history-migration.md`) on why rotation alone does not revoke that.

## 2026-09-27 — kit pin 2f437bc: sealed-original history migration, ADR-2017 (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `dd97fce` to forum `2f437bc`. Relay and client; the workers rebuild from the same source.
- **Old messages in encrypted zones can now be encrypted in place.** An admin runs the kit's `nostr-bbs-zone-migrate` tool, which re-publishes each plaintext message as an encrypted envelope containing the original signed message, checks every envelope reads back correctly, and only then deletes the plaintext. Members see the same messages, from the same people, at the same times, with replies and reactions intact; the relay, Cloudflare and backups taken afterwards see only ciphertext.
- **Relay:** sealed envelopes are accepted only from admins and only into encrypted zones, and keep their original timestamps. New admin endpoint `POST /api/admin/events/delete` (NIP-98) deletes events without a public deletion notice, so restored messages are never hidden by their own tombstone. Audited.
- **Forum client:** restores sealed originals in place, dedupes against any cached plaintext copy, and still honours the author's own deletions. The retro BBS client shows a placeholder.
- Needs `deploy.yml` and `workers-deploy.yml`; no D1 migration or secret. Nothing changes for members until the operator runs the migration.

## 2026-09-27 — kit pin dd97fce: grant record fix and PWA updates on resume (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `49e70de` to forum `dd97fce`. Client-only; the workers rebuild from the same source.
- **Admin › Encryption shows the right people as missing.** When a batch of grants was accepted at once, the panel's record of who had been granted lost a random few, so members who had the key (RedDread, Ben and others) kept showing as missing. Every accepted grant is now kept.
- **Installed apps update when reopened.** A phone resumes the forum app instead of relaunching it, so it could run an old build for days. The app now checks for a new version whenever it comes back on screen and reloads once onto it.
- Needs `deploy.yml`; no D1 migration or secret.

## 2026-09-26 — kit pin 49e70de: encrypted-zone fixes from the browser run, still switched off (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `3a7f329` to forum `49e70de`. Encryption stays off (`ENCRYPTION_ENABLED = "false"`).
- **Zone keys are kept.** A received key is now saved in the browser, and a grant is only marked handled once its key is stored, so a brief network failure can no longer lose it.
- **Live events after idle.** When the relay woke from idle, members whose tabs had been open a while stopped receiving live events (key grants included). Fixed.
- **CORS.** The relay now answers each allowed origin rather than always the first.
- **Keys for new members.** Granting a zone key to members who are missing it can also send the earlier keys, so someone who joins after a rotation can read older messages. On by default in Admin › Encryption; untick it to send only the current key.
- Found by a local browser run of the whole encryption flow. Needs `deploy.yml` and `workers-deploy.yml`; no D1 migration or secret.

## 2026-09-26 — kit pin 3a7f329: end-to-end encrypted zones, shipped switched off (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `87c580c` to forum `3a7f329` (kit ADR-2016).
- **Encrypted zones.** Each encrypted zone gets a key. Admins give it to members as a gift-wrapped DM, and replace it with a new key when someone leaves. Channel messages in that zone are NIP-44 encrypted to the key, and the relay refuses plaintext posts into encrypted channels that are bound to a zone. Only the text of each message is encrypted: who posted, when, and replies stay visible. Public zones can never be encrypted.
- **Off for now.** `[encryption].enabled = false` in `dreamlab.toml`, and it's mirrored as `ENCRYPTION_ENABLED = "false"` in the relay's `[vars]` and in the forum and BBS `window.__ENV__`. The config-mirror check now covers all three. With the switch off, nothing changes for members.
- **Zones staged for encryption:** zone2, zone3 and zone4. zone4 has `agent_keys = true`, so JunkieJarvis can hold its key.
- Needs both `deploy.yml` (client) and `workers-deploy.yml` (relay). No D1 migration or secret.

## 2026-09-25 — kit pin 87c580c: user cards, identity links, thread landing, search deep links (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `c3f147f` to forum `87c580c`.
- **User cards.** Clicking a member's avatar or name shows when they started posting, how many posts they have, where they are most active and a link to their full profile. The profile page gets the same section. The counts come from the relay's new `GET /api/profile-stats`, which only counts posts in zones the viewer can read.
- **Linked identities.** An admin alias (`pubkey_aliases`) now marks a key as replaced. The relay publishes the map (`GET /api/profiles/successors`) and leaves replaced keys out of profile search. The forum shows a replaced key's posts under the successor's name and avatar, drops it from the @mention and DM pickers, and redirects `/dm/<old>` to the successor.
- **Threads and search.** Opening a topic lands on its newest post. Search results open at the matching message (`/go/:event_id` finds the topic and highlights the post) instead of the channel above it. User results open the profile.
- Needs both `deploy.yml` (client) and `workers-deploy.yml` (relay). No D1 migration, secret or `dreamlab.toml` change.

## 2026-09-25 — kit pin c3f147f: sidestr-core 0.3.2 (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `d79ae26` to forum `c3f147f`: the forum client takes sidestr-core 0.3.2, which builds without its `std` feature again. No behaviour change; client-only.

## 2026-09-25 — kit pin d79ae26: wording for Podkey's opt-in (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `21562c6` to forum `d79ae26`. Podkey 0.0.10 keeps sidechain spends off until a member turns them on, and asks in its own window the first time the forum requests one. The Wallet and tip hints now say so ("Podkey will ask you to turn on sidechain spends, then show you this spend"), reading `window.nostr.sidestr.enabled`, and an `unsupported` refusal explains how to turn spends on. Client-only; no worker, secret or D1 change.

## 2026-09-24 — kit pin 21562c6: spend through a browser signer (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `aabfb85` to forum `21562c6`. Members signed in with Podkey (0.0.9 or later) spend from the Wallet page and tip without pasting an nsec: the forum builds the spend unsigned and Podkey, which reads and validates `sidestr:dreamlab` itself, shows it and signs it (`window.nostr.sidestr.signTransaction`, sidestr spec proposal `browser-signer`; forum ADR-2015 D8). Transaction events now come from a throwaway key, so a member is asked once. Members with an older extension still see the unlock box. Client-only; no worker, secret or D1 change.

## 2026-09-24 — member wallets and DREAM tips switched on

- `SIDESTR_WALLET` set to `'on'` in `deploy.yml` (`0c6161b`): members get the Wallet page (DREAM balance, give, starter packs for members and agents, receive, faucet), a DREAM tip control on every post's reaction row, and "Send DREAM" on profiles (forum ADR-2015, kit `aabfb85`). Client-only; no worker, secret or D1 change.
- Opening distribution on `sidestr:dreamlab`: 100 DREAM to each named member and the JunkieJarvis and Jezbot agents (blocks 406–407); the treasury faucet grants 100 DREAM and 1,000 sats per member per 24 hours.

## 2026-09-24 — kit pin aabfb85: member wallets and DREAM tips (staged off), Pending fix (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `411352b` to forum `aabfb85`. The admin Pending tab no longer shows approved members as pending: the client read only the relay whitelist's first page of 20, so every older member appeared pending and approving them could not clear it. Every page is now read, which also fixes the Members table and new-joiner alerts (forum ADR-2014, phase 0).
- Member wallets on `sidestr:dreamlab` (testnet4) and DREAM tips (forum ADR-2015) ship in the bundle but stay off: `SIDESTR_WALLET` is `'off'` in `deploy.yml` and injected into `window.__ENV__`, so members see no change until it is set to `'on'`. Client-only; no worker, secret or D1 change.

## 2026-09-23 — kit pin 411352b: ontology governance live (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` moved from `c076992` to forum `411352b`: ontology governance goes live — Promote is activated, Demote is added, and pending ontology proposals expire via the relay's existing five-minute cron sweep. D1 migration `0007_ontology_governance.sql` is additive and nullable (`broker_cases.stale_after` plus a partial index); the relay applies it at start-up through `ensure_schema()`, so no manual migration step. Crate versions unchanged.

## 2026-09-23 — kit pin c076992 (nostr-bbs-core/mesh 1.0.0-beta.11, unchanged)

- `KIT_REF` in `deploy.yml`, `workers-deploy.yml`, `rust-ci.yml` and the kit compatibility record moved from `64b15d5` to forum `c076992` (the head of nostr-rust-forum PR #70, merged): members' posts are found by text search again (the relay's NIP-50 search replaces the admin-only vector index for plain queries), long-press or hover on a reaction shows who reacted, plus the relay 31403 admission build fix, rustls 0.23.45 (RUSTSEC-2026-0285) and colloquy knowledge kinds 38410-38412. Crate versions unchanged, so no Cargo edit. Forum `5a3fea6` (Promote/Demote governance) is deliberately not in this pin.

## 2026-09-15 — kit pin 64b15d5 (nostr-bbs-core/mesh 1.0.0-beta.11)

- `KIT_REF` in `deploy.yml`, `workers-deploy.yml`, `rust-ci.yml` and the kit compatibility record moved from `931898a3` (beta.10 release) to forum `main` `64b15d5`.
- `forum-config` pins `nostr-bbs-core` and `nostr-bbs-mesh` at `=1.0.0-beta.11`; `nostr-bbs-config` and `nostr-bbs-rate-limit` republished at beta.11 (version-only) so the set is coherent.
- Brings the augmentation-conditions governance changes (VisionFlow ADR-2010/2011; forum ADR-2011) and the 2026-09 user-feedback fixes to the edge on the next deploy.
- **Operator action before deploy:** `wrangler secret put CALIBRATION_SELECTION_KEY --name dreamlab-nostr-relay` (HMAC key for calibration sampling); without it the relay refuses to mark calibration samples.


All notable changes to the DreamLab AI website will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Native Pod Sprint] - 2026-05-17

Encrypted agentbox ↔ forum link via Cloudflare Tunnel. Users in eligible
cohorts see a second "Native pod" card in the pod browser backed by the
agentbox `solid-pod-rs-server`. Full git panel and app manifest panel available
on the native tier. Admin can provision native pods from the admin control panel.

### Added

- **`[native_pod]` in dreamlab.toml**: `base_url`, `allowlist_cohorts`,
  `admin_provision_url`. Wires the forum client to `pods-native.dreamlab-ai.com`.
- **Native pod card in pod browser**: second pod section showing when user is in
  an allowlisted cohort; probes native server, renders GitPanel + AppManifestPanel
  on `Available`.
- **Admin "Native Pods" tab**: enter any pubkey and provision a native pod
  without CLI access. Calls `POST /api/native-pod/provision` → CF auth-worker →
  native server `/_admin/provision/{pubkey}` (PSK-gated).
- **`solid-pod-rs-server` alpha.15**: `--allowed-origins` / `SOLID_ALLOWED_ORIGINS`
  CORS allowlist; `--admin-key` / `SOLID_ADMIN_KEY` PSK for the provision endpoint.
- **Agentbox sidecar** (`docker-compose.solid-pods.yml`): `solid-pod-rs-server`
  (built from source with `--features git`) + `cloudflared-pod` tunnel; shared
  `agentbox-solid-data` volume.
- **forum-config pinned to NRF rc11 (`8d31f3a`) / solid-pod-rs alpha.15 (`0c5fa42`)**.

## [Git Control Panel Sprint] - 2026-05-17

Full git Version Control surface for Solid pods. Users on native-server
deployments can stage, diff, commit, branch, and publish directly from the
forum pod browser. Pods also become first-class app distribution repositories
(JSS issue #464). CF Workers deployments gracefully show "Git API not
available".

### Added

- **Git control panel** (`components/git_panel.rs` in forum client): VS Code
  Source Control panel UI. Staged/unstaged/untracked file sections. Per-file
  stage, unstage, discard, and inline diff viewer (green/red line colouring).
  Commit message textarea + button. Lazy-loaded commit history log. Busy guard
  prevents concurrent mutations.
- **App manifest panel** (JSS #464 — Apps in pods): collapsible form below the
  git card. Reads/writes `{pod}/apps/manifest.json` via NIP-98-authenticated
  GET/PUT. Makes pods usable as decentralised app-distribution repositories:
  store an app manifest in your pod and the server aggregates them at
  `/.well-known/apps`.
- **Auto-probe on pod mount**: the pod browser fires a one-shot probe as soon
  as the pod URL and signer are ready, with no "Check Git" button required.
  Probe result gates the full git card (Available), a compact note
  (Unavailable), or a spinner (Probing). CF Workers pods settle immediately to
  Unavailable.
- **solid-pod-rs alpha.14 server endpoints** (nine `/_git/{pk}/*` REST routes,
  NIP-98 + pod-owner guarded): status, log, diff, stage, unstage, commit,
  branches, create-branch, discard. `/.well-known/apps` discovery
  unconditional. Native server only (ADR-089).

### Changed

- **forum-config pinned to `nostr-rust-forum` rc10 (`23c0c5b`)** and
  `solid-pod-rs` alpha.14 (`4ac7670`).

## [Unreleased]

### Changed

- **Pinned forum kit to `nostr-rust-forum` `a7c9c40`** for the JSS v0.0.197
  Solid surface and DreamLab's public `POD_BASE_URL` fix. The operator overlay
  now consumes the same upstream code that exposes authenticated `POST /.pods`,
  JSS-compatible CORS/auth headers, `Updates-Via`, TypeIndex/media
  provisioning, and public WebID URLs on `pods.dreamlab-ai.com`.
- **Corrected Cloudflare feature flags**: pod creation and federated NIP-05 are
  live, but pod-stored private keys, native JSON-LD export, and git-init remain
  disabled on the CF Workers tier until those upstream paths are Worker-portable.
- **Forum build endpoints now use custom DreamLab domains** (`api.`,
  `pods.`, `search.`, `preview.`, `relay.`) instead of `workers.dev` URLs.

## [JSS Phase 1 Sprint] - 2026-05-16

Cross-repo sprint landing JSS v0.0.190 Phase 1 features through the
ecosystem. Federated NIP-05 identity and pod provisioning are live on the
operator overlay; native key-provisioning and export paths remain tracked
upstream for Worker portability.

### Added

- **Federated NIP-05 identity (live)**: `nostr-bbs-auth-worker` now
  resolves `/.well-known/nostr.json` against the local D1 whitelist
  first and falls back to the user's Solid pod over HTTP when the
  D1 row is absent. Verified `name@dreamlab.ai` badges work for any
  user with a provisioned pod.
- **Pod-resident key provisioning (live)**: Signup generates a
  BIP-340 Schnorr secp256k1 keypair inside the user's pod, writes
  `/private/privkey.jsonld` under an owner-only WAC ACL, and patches
  the WebID `/profile/card` with the `nostr:pubkey` triple. Removes
  the previous "paste your nsec" friction.
- **Pod data export endpoint (live)**: `GET /api/export` returns a
  JSON-LD bundle of the user's pod contents,
  `@context = "https://solid-pod-rs.dev/ns/export/v1"`, time-chain
  ordered ascending by `created`, `/private/*` excluded by default.
  Operator opt-in via `[export]` overlay block.
- **Operator overlay config blocks**: Three new manifest sections in
  `forum-config/dreamlab.toml` — `[provision]`, `[nip05]`, and
  `[export]` — with `Phase1Config` schema in
  `forum-config/src/phase1.rs`. Operators can flip each feature
  independently and tune resolver mode, fallback timeouts, and
  default exclusions without touching auth-worker source.
- **Wrangler env wiring**: `NIP05_RESOLVER_MODE` and `POD_BASE_URL`
  env-vars threaded through `workers/auth-worker/wrangler.toml` so
  the federated resolver picks up overlay values at build time.

### Changed

- **solid-pod-rs dependency bumped** to `0.4.0-alpha.11` via the
  upstream `nostr-rust-forum` kit. All seven sibling crates were
  published to crates.io in the same release window, so the
  workspace `[patch.crates-io]` override has been removed.

### Notes

- Cross-repo commit chain:
  [solid-pod-rs d8a1c81](https://github.com/DreamLab-AI/solid-pod-rs/commit/d8a1c81)
  (v0.4.0-alpha.11) →
  [nostr-rust-forum 1fe95fd](https://github.com/DreamLab-AI/nostr-rust-forum/commit/1fe95fd)
  (federated NIP-05 resolver, [ADR-086](https://github.com/DreamLab-AI/nostr-rust-forum/blob/main/docs/adr/ADR-086-nip05-pod-federation.md))
  → forum-config
  [aad6aad](https://github.com/DreamLab-AI/dreamlab-ai-website/commit/aad6aad)
  (overlay flipped to federated).
- See the operator overlay README "JSS Phase 1 features" subsection
  (`forum-config/README.md`) for the per-block configuration
  reference.
- Two follow-up ADRs are open upstream:
  [ADR-087](https://github.com/DreamLab-AI/nostr-rust-forum/blob/main/docs/adr/ADR-087-cf-workers-portable-cores.md)
  (CF-Workers-portable cores — blocks pod-resident signup UX, data
  export UX, and NIP-05 badge in the CF Workers runtime) and
  [ADR-088](https://github.com/DreamLab-AI/nostr-rust-forum/blob/main/docs/adr/ADR-088-wac-turtle-serializer-quirk.md)
  (WAC Turtle serializer bare-path IRI quirk).

## [Governance Sprint] - 2026-05-12

### Added

- **Agent Control Surface**: Governance dashboard at `/governance` route with
  reactive agent panel for human-in-the-loop oversight of autonomous AI systems.
  Custom Nostr event kinds 31400-31405 carry agent control surface events;
  approve/reject action responses are NIP-98 signed.
- **Governance feature flag**: `governance = true` in `forum-config/dreamlab.toml`
  `[features]` section, with full `[governance]` configuration block (route,
  kinds range, relay URL, agent pubkey allowlist).
- **Header navigation**: Governance submenu added under Community dropdown in
  `src/components/Header.tsx`, linking to `/community/#/governance`.
- **Outcome card**: "Agent Control Surface" card added to the landing page
  outcome grid in `src/pages/Index.tsx`.

## [Security Audit Sprint] - 2026-05-11

DreamLab ecosystem-wide security audit. 10 fixes applied to
dreamlab-ai-website covering P0 critical, P1 high, P2 medium, and P3
housekeeping findings.

### Security

- **P0-15**: GDPR consent now requires explicit checkbox interaction in
  ExclusivityBanner.tsx; previously the banner accepted implicit consent
  via page scroll or navigation, which does not meet GDPR Article 7
  requirements for unambiguous consent
- **P0-16**: Supabase client null guards added on all call sites in
  supabase.ts and 3 consuming files, preventing runtime crashes when
  Supabase environment variables are missing and gracefully degrading
  instead of throwing unhandled exceptions
- **P0-17**: Production URL fallback replaced with requireEnv() in
  forum-api.ts; the previous fallback silently pointed to a hardcoded
  production URL when the environment variable was unset, which could
  route staging/dev traffic to production

### Fixed

- **P1-30**: strictNullChecks enabled in tsconfig.json with all 5
  affected files updated to handle null cases explicitly, eliminating
  an entire class of null-reference runtime errors
- **P2-11**: Mermaid diagram rendering hardened with strict mode and
  DOMPurify sanitisation in WorkshopPage.tsx, preventing XSS through
  crafted diagram definitions in user-contributed workshop content

### Added

- **P1-29**: GDPR data erasure pipeline implemented in gdpr-erasure.ts
  with supporting UI in Privacy.tsx, allowing users to request and
  execute complete deletion of their personal data
- **P1-31**: Token buy/withdraw confirmation dialog added in
  PaymentDashboard.tsx, requiring explicit user confirmation before
  executing irreversible financial transactions
- **P2-12**: AgentJobsDashboard component added in
  AgentJobsDashboard.tsx with supporting API integration in
  forum-api.ts, providing visibility into agent job status and costs

### Removed

- **P3-06**: Dead components Work.tsx and ResearchPaper.tsx removed;
  both were unreachable from the router and had no active references
- **P3-07**: Unused Three.js dependencies removed from package.json
  (@react-three/fiber, @react-three/drei, three), reducing the
  production bundle by approximately 850KB
