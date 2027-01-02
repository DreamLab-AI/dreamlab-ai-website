# Kit compatibility record

**Governs:** gap-close edge PRD WP-4, ADR-040 D2, ADR-038 (Kit-Ref Pin Governance)
**Purpose:** the durable, git-tracked answer to *"which `nostr-rust-forum` kit SHA
does each production deployment run, and at what maturity tier does it consume the
kit?"* — moved out of the transient deploy-summary comment
(`workers-deploy.yml`) into a citable artifact.

The single global `KIT_REF` pin (one production target today) is enforced in
lockstep by the `pin-check` job in `.github/workflows/ci.yml`: the three workflow
`KIT_REF`s, the `forum-config/Cargo.toml` crate versions (checked against
`CANONICAL_KIT_VERSION`), and **the SHA cited in this record** must all agree, or
the build fails. This record
is therefore not documentation that can silently drift — CI ties it to the live pin.

## Deployments

The schema admits more than one deployment row: a second branded deployment adds a
row here (its own host, SHA, tier), it does not duplicate a literal. Only the row
whose `kit_sha` is marked canonical (`✔`) is compared against the live `KIT_REF` by
CI; a second deployment pinning a different SHA would carry its own pin sites and
its own `pin-check` extension.

| Deployment host | Forum-kit SHA | Kit branch/tag at pin | Consumption tier | Canonical for pin-check |
|---|---|---|---|---|
| `dreamlab-ai.com` (+ mirror `thedreamlab.uk`) | `5351e7d9d0c87f0953c822a84cfbac095f7dcc87` | Kit release `v1.0.0-beta.31` (`5351e7d`, 2026-12-31): the four library crates move to `1.0.0-beta.31`. Previously kit `6e8b5a55` (2026-12-31), crates unchanged at `1.0.0-beta.30`: relay: an answer is built only from events its reader may read; no schema change. Previously kit release `v1.0.0-beta.30` (`5977c33`): the four library crates move to `1.0.0-beta.30`, and the search worker's admin routes ask for an admin in good standing (kit #277); see the third 2026-12-30 paragraph below. Previously kit PR #280 (`66e61b0`) keeps each topic's reply count instead of counting it for every section list; relay worker only; see the second 2026-12-30 paragraph below. Previously kit PR #279 (`e395788`), with #275 and #276: threads open without freezing the page or being refused, pod access rules, an admin's standing; clients and the relay, auth and pod workers; see the 2026-12-30 paragraph below. Previously kit release `v1.0.0-beta.29` (`a853cfe`): the relay, auth and pod workers and the sealed-search worker; see the first 2026-12-27 paragraph below. Previously kit PR #268 (`33f9dda`) shows what names something the relay cannot place only to its author; relay worker only. Previously kit PR #267 (`5a62478`) copies a post's text with its link and makes repeated swipes work; forum client only. Previously kit release `v1.0.0-beta.28` (`b33032e`): the relay worker and both browser clients; see the `b33032e` paragraph below. Previously kit PR #261 (`27166b2`) pins `sidestr:dream`, the chain beside Bitcoin testnet5 that DREAM moves to, as a third wallet chain with no faucet; see the second 2026-12-27 paragraph below. Previously kit PR #253 (`76a9be9`) gives every kanban board a Backlog column and opens the board forms at the top; with it come #250 (documentation) and #251 (a window key clears the BBS command box). Previously kit PR #252 (`cebf768`) improves installed forum launch and browser cache isolation. Previously kit release `v1.0.0-beta.27` (#249, with #216 to #248): the clients and, once dispatched, the workers; see the `5de3c09` paragraph below. `v1.0.0-beta.26` (138f63a) was released and never pinned on `main`. Previously 381b3a2, kit release `v1.0.0-beta.25` (#215, with #205 to #213). Previously 9b551c1, kit #202 to #204 add the delegated native workspace and optional window strip. Previously de7fc19, kit #201 requires explicit Stratum session targets and keeps private storage independent. Previously 129f34f, kit #200 (ADR-2046 amendment) confines the delegated terminal to the retro BBS, retains private storage and admin controls, and separates notice reachability from session access. Browser clients only. Previously 8cd5701, kit release `v1.0.0-beta.23` (#199, ADR-2046): moves the four published library crates to `1.0.0-beta.23` on crates.io, extends `[stratum]` with `[[stratum.mesh_nodes]]` and `default_delegated_pubkeys` (projected by `forum-env` into `STRATUM_MESH_NODES` and `STRATUM_DELEGATED_PUBKEYS` for both `/community/` and `/community/bbs/`), and adds the gated cross-federation Stratum BBS text terminal, `stratum-animation` `0.1.0-alpha.30` capybara voice cockpit & graphical telemetry workspace (`/community/stratum` and `/community/bbs/#/stratum`) with Admin Settings master checkbox (`stratum_federation_enabled`) and per-user Admin Users delegation checkbox (backed by whitelist cohorts; zero D1 migration, no worker redeploy required). Previously `4078cd1`: Kit #198 orders all merged posts chronologically, including the main topic opening post. Deploy the relay before the clients. Kit #197 adds reversible section topic merges. Deploy the relay before the forum client. No migration or new secret. Recent section visitors default to sharing with a browser opt-out. Uses the relay from kit #195. Deploy the relay before the forum client. Kit #194 shares encrypted read progress and post alerts across both clients. Client-only change. Kit #193 adds resilient whitelist reads and atomic grouping for checked accounts. Deploy relay and auth workers before the client. Kit #192 adds issuer-authorised zone grants, grouped admin keys, private sign-in links and batched auth setup. Deploy the auth worker first. The four published library versions remain unchanged. Previously 3307b8d, kit release `v1.0.0-beta.22` (#191): the four library crates at 1.0.0-beta.22 on crates.io (only `nostr-bbs-core` changed in source: a stricter NIP-98 verifier that refuses an upper-case pubkey, and a `pod_layout` module); new member pods get a JSON-LD WebID card at `profile/card.jsonld` while existing pods keep `profile/card`, the layout recorded in `quota_usage.profile_layout` (auth D1); the Stratum client moves to `stratum-node-core` 0.1.0-alpha.16, which reads and writes the member's card at `profile/card.jsonld`. Previously 8938595, kit release `v1.0.0-beta.21` (#184): the four library crates at 1.0.0-beta.21 on crates.io; ADR-2045 replaces the native pod tier with private member storage on a Stratum node (`[stratum]` in dreamlab.toml, projected into the forum's `window.__ENV__` by the kit's `forum-env` in deploy.yml), removes the auth worker's native-pod provision route, and adds the forum's Private storage card and the admin steward-invitation panel. Previously 11e7ba2. Kit #181 keeps the last-visit chip on a section whose unread posts are in older threads the relay's stats do not list, and repeats a stats request that timed out or was refused as busy; forum client and client-core only. Previously 10656cc. Kit #180: unread topics show a dot, the index and section cards count unread topics from the relay's section stats, and each account has a read floor with "Mark all read"; forum and BBS clients and client-core only, no worker, migration or secret. Also carries kit #179 (the native VPS preview fetcher crate; nothing built here). Previously a7e6b3a (kit #178 adds VPS-backed public-site cards and #177 restores author and text for cached Twitter cards). Before that da7bd99 (kit #176: thread titles reflect unseen posts for the current reader and browser in the forum and retro BBS. Section visits are scoped to the account and activity counts exclude edits). Before that, kit `main` at 59facdd (kit #175, ADR-2044: one shared emoji picker for the composer and the reaction bar, with the quick row, recently used, custom emoji, and "More" with category tabs and keyword search over a lazily fetched catalogue, `/community/emoji/emoji-15.0.json`, 1,870 emoji from emojibase-data 18.0.0 (MIT) capped at Emoji 15.0, about 55 KB gzip, fetched on first "More" or first search keystroke; WASM +21 KB gzip; forum client and client-core only, no worker, migration, secret or config key; lockfile bumps the yanked pin-project-lite 0.2.17 to 0.2.19). Before that, kit `main` at c77546c (kit #172: forum topic rows no longer carry a subscribe bell, and the row padding reserved for it is gone; touch and pen keep the row swipe, left to subscribe or unsubscribe and right to copy the link; mouse and keyboard subscribe from the topic page's Subscribe button, unchanged; forum client only, no worker, migration, secret or config key; kit #171 ADR-2043 marked live plus a table3d director test, no runtime change). Before that, kit `main` at 637fc3d (kit #170: a group table that grows places its new seat tags in the same frame. Found in live verification of 60983f3: at a six-seat DREAM table, seats 2-5's tags sat stacked at the canvas corner while the hero was to act, because the overlay placed tags for the old heads-up size before resizing and an idle table drew no further frame. Forum client only, no worker, migration, secret or config key; regression test red before, green after). Before that, kit `main` at 60983f3 (kit #169 ADR-2043: the 3D table seats a group of three to six, so group no-limit tables, practice and DREAM, are no longer forced flat; seats ring the felt, cards turn to their rail, tags stay inside the canvas and clear of one another, a practice group of seven to nine stays flat with a note; forum client only, no worker, migration, secret or config key; a local build was played to showdown at 3 and 6 seats in a browser, desktop and 390px, before the merge; ADR-2043 activation stays staged until a group hand is played in 3D on this site. Also carried: kit #168, ADR docs only). Before that, kit `main` at 39ef9f5 (kit #167: a wallet transfer the chain refused, because a coin of it was spent elsewhere, stops counting as paid, and its group leg goes back to "Pay now". Found when a browser seat's leg in the live six-seat run showed "You paid" but the producer refused it. Forum client only, no worker, migration or secret). Before that, kit `main` at 22d987c (kit #166 ADR-2042 group no-limit money tables for DREAM: 3 to 6 members, the house dealing and holding no seat, each debt settled by its own on-chain transfer tagged `hand:<root>` and `from:<payer>`; opted in here by `[poker.group] money = true` in dreamlab.toml and its `money` key in deploy.yml `POKER_CONFIG_JSON`, and shown only while the house seat also advertises `group_max` (started `--group-max-seats 6`); forum client only, no worker, migration or secret; a six-member hand was dealt, bound, paid and cleared on the live relay and chain with the house seat at this commit before the repin). Before that, kit `main` at a82e0a9 (kit #165 ADR-2041 group no-limit hold'em at the practice table, opted in here by `[poker.group] practice = true, max_seats = 6` in dreamlab.toml and its `group` key in deploy.yml `POKER_CONFIG_JSON`: "No-limit, N seats" for 3 to 6 seats, the member and house bots, practice chips only; money tables stay heads-up limit; forum client only, no worker, migration or secret; the crates.io `nostr-bbs-config` beta.20 here ignores the new key (its `Poker` is not `deny_unknown_fields`); a local build was played in a browser before the merge. Also carried, with no worker deployed by this pin: kit #162 pod worker video and EPUB attachments (pod worker already deployed by hand at 2b10638) and kit #164 relay `WRITES_CLOSED` (relay worker source only; not redeployed). Before that, kit `main` at 2423c0b (kit #161 pager-link panic fix, pinned sections on the zone page, read topics open at the newest post; kit #159 post cards and the reaction bar read their own state with `try_*`, a second hardening against the disposed-signal panic a member hit after replying, root cause still not confirmed; kit #160 ADR-2040 "removal from an encrypted zone owes a key rotation", shipped switched off: `ZONE_ROTATION_ENABLED` is not set in any overlay here, so the client makes no new request, the relay and auth worker behave as before, and `ZONE_CONFIG` is unchanged; the relay worker is not redeployed by this pin; a release build was booted in a browser before the repin); before that, kit `main` at b1c23f7 (kit #156 iOS install card shows the Add to Home Screen steps and no longer saves the key in Safari or reloads; kit #157 thread page reads page state with `try_*`, hardening against a disposed-signal panic whose root cause is not confirmed; kit #158 link cards in encrypted zones only for sites on `[preview].allowed_hosts`, judged by zone, failing closed without `window.__ENV__.PREVIEW_ALLOWED_HOSTS` (projected by deploy.yml from dreamlab.toml), and YouTube video cards from YouTube oEmbed in the preview worker, which deploys separately via v2cf.sh. Forum client and preview worker only; no migration, no secret; combined build staged in a browser before the repin); before that, kit `main` at bc1b546 (kit #155: in the post composer Enter inserts a new line and Ctrl+Enter or Cmd+Enter sends, as does the Send button; forum client only, no migrations, staged build checked in a browser before the repin); before that, kit `main` at 4502bf7 (kit #154 thread navigations no longer double the base path; kit #153 old whole-thread loading removed; kit #151 forum threads open as numbered pages of 25 with a pager, swipe right on a post copies its link and swipe left toggles the thread subscription; kit #150 BBS threads open as numbered pages; kit #148 client page layer; kit #146 relay TOPIC-PAGE request, relay worker deployed by hand; kit #147 relay refuses over-long frames and oversized tag sets, relay worker deployed by hand; kit #145 thread page logic, unused until the views land; kit #144 pictures in a fixed 300px box, failed link preview keeps its frame; kit #142 link preview card keeps one height while it loads; kit #141 backup-sheet sign-in link is a clickable hyperlink; kit #139 backup-sheet recovery key on one copyable line with a Copy button; kit #140 relay retries the membership lookup before refusing a write (relay worker deployed separately); kit #138 notifications panel has a solid background; kit #137 typed recovery key accepted in capitals or groups, bad key explained; kit #136 forum stays signed in by default, opt-out per device; kit #135 BBS topic rows: title on its own line, lock and subscribe toggle stacked in the gutter; kit #130 topic lists hold their order once painted; kit #134, ADR-2038: relay verb `SECTION-STATS` returns every topic's last activity and reply count for a section in one answer, advertised in NIP-11 `nostr_bbs.section_stats`, and both clients use it to paint lists in true order; kit #131/#133 thread subscriptions in forum and BBS: subscribe from the topic list by button or swipe, a subscribed-topics panel with unread counts, synced per member as an encrypted kind 30078. Relay worker and both clients changed; the relay worker must be redeployed; one additive relay D1 index (migration 0017, optional, the relay falls back without it); no new secret and no new config key. Previous pin: 4e5ee50) | `integrated` | ✔ |

<!-- pin-check:canonical-kit-sha -->
```
CANONICAL_KIT_SHA=5351e7d9d0c87f0953c822a84cfbac095f7dcc87
CANONICAL_KIT_VERSION=1.0.0-beta.31
```

The `CANONICAL_KIT_SHA` line above is the machine-readable field the `pin-check`
job extracts and compares against the workflow `KIT_REF`s. Keep it
byte-identical to `KIT_REF` when bumping the kit. (`forum-config/Cargo.toml` no
longer carries git revs: the library crates are exact crates.io versions, checked
against `CANONICAL_KIT_VERSION` and the `RESOLVED` lines below.)

The third 2026-12-30 pin (`5977c33`, tag `v1.0.0-beta.30`) is the merge of [kit PR #281](https://github.com/DreamLab-AI/nostr-rust-forum/pull/281), after `66e61b0`. It moves the four library crates from `1.0.0-beta.29` to `1.0.0-beta.30` on crates.io and brings [#277](https://github.com/DreamLab-AI/nostr-rust-forum/pull/277).

- **Crates:** only `nostr-bbs-core` has a source change since `1.0.0-beta.29`: `nip98::create_token_with_nonce` is new, `create_token` and `sign_request_header` add a `nonce` tag, and `POD_CORS_HEADERS` exposes `Accept-Put`. The other three are republished to keep one version.
- **#277:** the search worker's four admin routes take an admin who is neither suspended nor silenced. The search worker is not provisioned here; its config gains the `RELAY_DB` binding the kit now asks for, so it is ready if it is ever deployed.
- **Crate parity:** the pin is the release tag, so `kit-crate-parity` passes again.
- **After merging:** dispatch `workers-deploy.yml` once with `target=all`, so the workers are built from the same commit as the clients.
- **Migrations, secrets and settings:** none.
- **Rollback:** restore `66e61b0bb9bdd328a466adb2a745ffb95cd0bc4e` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, `CANONICAL_KIT_VERSION=1.0.0-beta.29` with its four `RESOLVED` lines, and `=1.0.0-beta.29` in `forum-config/Cargo.toml` and `Cargo.lock`, then dispatch `target=all`.

The second 2026-12-30 pin (`66e61b0`) is the merge of [kit PR #280](https://github.com/DreamLab-AI/nostr-rust-forum/pull/280), after `e395788`. Only the relay worker changes. The same change turns on stored logs for the relay (`[observability]` in `forum-config/deploy/relay-worker.wrangler.toml`).

- **#280:** the relay's database keeps each topic's reply count as posts are stored and removed. The relay used to count every topic's replies again for each section list, which was three quarters of its database time.
- **After merging:** dispatch `workers-deploy.yml` with `target=relay`.
- **Crate parity:** as for `e395788` below, `kit-crate-parity` fails until the kit's next release. It is outside the deploy gate.
- **Migrations, secrets and settings:** the relay's first request adds the table `topic_reply_counts` and two triggers on `events` (kit migration 0022). Nothing is applied by hand. No secret changes.
- **Rollback:** restore `e3957886626661953ae886f7c92ff8e566343114` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, then dispatch `target=relay`. The older relay ignores the table.

The 2026-12-30 pin (`e395788`) is the merge of [kit PR #279](https://github.com/DreamLab-AI/nostr-rust-forum/pull/279), after `v1.0.0-beta.29`. With it come [#275](https://github.com/DreamLab-AI/nostr-rust-forum/pull/275) and [#276](https://github.com/DreamLab-AI/nostr-rust-forum/pull/276). It changes the forum and BBS clients and the relay, auth and pod workers. The four library pins stay at `1.0.0-beta.29`.

- **#279:** the wallet checks its chains in short slices instead of freezing the page, the relay queues a request for a page of a thread instead of refusing it when it is busy, and the forum client asks again before it says a page could not be loaded.
- **#275 and #276:** a pod's owner can put right an access rule that cannot be read or is missing; a pod's root and the rule there are not deleted; a report is shown to its writer and to admins in good standing; what takes an admin is refused with "try again" when the lookup fails.
- **After merging:** dispatch `workers-deploy.yml` once with `target=all`. A second dispatch cancels the first.
- **Crate parity:** `nostr-bbs-core` changed (`nip98.rs`, `cors.rs`) and is not published again, so `kit-crate-parity` fails until the kit's next release. It is outside the deploy gate.
- **Migrations, secrets and settings:** none.
- **Rollback:** restore `a853cfe4705e4049702b1d35d1e7bb9a88d0fc86` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, then dispatch `target=all`.

The fourth 2026-12-27 pin (`a853cfe`, tag `v1.0.0-beta.29`) moves the four library crates from `1.0.0-beta.28` to `1.0.0-beta.29` on crates.io. It changes the relay, auth and pod workers and the sealed-search worker of the browser; the kit's `CHANGELOG.md` lists what each does. Merging it publishes the clients.

- **After merging:** dispatch `workers-deploy.yml` once with `target=all`, because the three workers share the rule on an admin's standing. A second dispatch cancels the first.
- **Relay deploy:** the job checks the relay database's named indexes first, and records the D1 Time Travel bookmark and the serving worker version in its summary.
- **Search:** the published index and model file stay valid; no rebuild.
- **Migrations, secrets and settings:** none.
- **Rollback:** restore `33f9dda15d260ba4303c38e77840a9c11d1fc658` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, `CANONICAL_KIT_VERSION` and the four overlay pins at `1.0.0-beta.28` with their lock entries and `RESOLVED` lines, then dispatch `target=all`.

The third 2026-12-27 pin (`33f9dda`) is the merge of [kit PR #268](https://github.com/DreamLab-AI/nostr-rust-forum/pull/268). Only the relay worker changed.

- **After merging:** dispatch `workers-deploy.yml` with `target=relay`. The clients are rebuilt from unchanged source, so the order does not matter, and no other worker needs deploying.
- **Rules now in force:** a reaction or comment on something the relay no longer holds, or cannot place, is shown only to its writer, not to admins; admins still read every report. A card, agent intent, approval request or calendar event about a board that is not stored, or that its author may not read, is refused as `referenced event unknown`.
- **Migrations, secrets and settings:** none.
- **Rollback:** restore `5a62478b7174da81549b091655f9d0c91abf8dec` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, then dispatch `target=relay` again.

The second 2026-12-27 pin (`5a62478`) is the merge of [kit PR #267](https://github.com/DreamLab-AI/nostr-rust-forum/pull/267) on beta.28 (with kit #266, a document). Only the forum client changed: swiping right further on a post, or holding its Link button, copies the text with the link, and a card can be swiped more than once. The four library versions and the workers are unchanged. No worker dispatch or migration is needed for this pin.

The 2026-12-27 release pin (`b33032e`, tag `v1.0.0-beta.28`) moves the four library crates from `1.0.0-beta.27` to `1.0.0-beta.28` on crates.io. It changes the relay worker and the forum and BBS clients; the kit's `CHANGELOG.md` lists what each does. Merging it publishes the clients.

- **After merging:** dispatch `workers-deploy.yml` with `target=relay` at once, so that the relay is live before the new pages. `target=workers` is not needed: the source of the auth, pod and link preview workers is unchanged since `v1.0.0-beta.27`, and what `nostr-bbs-core` gains is not used by them.
- **Relay deploy:** the job checks the relay database's named indexes first, and records the D1 Time Travel bookmark and the serving worker version in its summary. A D1 export is the operator's step (section 3 of the kit's `docs/runbooks/applying-pending-relay-schema-changes.md`).
- **Rules now in force:** a banned or muted member can save only their own lists and settings (kit ADR-2055), and a reaction, comment or report belongs where everything it names belongs.
- **Migrations, secrets and settings:** none to change. The release asks for `AUTH_MODE = "nip42"` on the relay, which the overlay sets.
- **Rollback:** restore `27166b2761b6ba383b5afa1cbf5cfdcce2034226` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, `CANONICAL_KIT_VERSION` and the four overlay pins at `1.0.0-beta.27` with their lock entries and `RESOLVED` lines, then dispatch `target=relay` again.

The earlier 2026-12-27 pin (`27166b2`) uses the reviewed commit of [kit PR #261](https://github.com/DreamLab-AI/nostr-rust-forum/pull/261), which sits directly on the previous pin and so stays before kit PR #254, for the reason the next paragraph gives. Of what this site builds, only the browser clients change, and no worker needs deploying. The kit now pins three wallet chains; this site's `SIDESTR_CHAINS_JSON` in `deploy.yml` offers `sidestr:dream` and `sidestr:dreamlab-txbt4`, and no longer offers `sidestr:dreamlab`.

- **What members see:** DREAM on `sidestr:dream` (supply 1,000,000,000, no decimals), with no faucet: a member who holds DREAM sends it. Balances, DREAM tip totals on posts, wallet activity, pending transfers, unsettled hands and the DREAM poker table on `sidestr:dreamlab` are no longer shown, so a hand or debt there cannot be seen or paid from the forum until that chain is offered again. They stay on that chain, which keeps running. Every member starts with no DREAM and no sats on `sidestr:dream`.
- **Poker:** `POKER_CONFIG_JSON` and `[poker]` in `forum-config/dreamlab.toml` are unchanged. The house seat they name is on `sidestr:dreamlab`, so no DREAM table is shown; `sidestr:dream` has no house seat. A link to the table that names the old chain, or none, opens the BLAKES7 table.
- **Explorer:** the public explorer does not read chains beside testnet5 yet, so the wallet links to the chain's mirror document instead (kit ADR-2054, Decision 7).
- **Podkey:** members who sign with Podkey need 0.0.16 or later for this chain; earlier versions answer `unsupported`, and the forum's message for that answer suggests turning sidechain spends on, which does not help. On 2026-12-27 0.0.16 is merged and not yet in the Chrome Web Store.
- **Going back:** to offer the old chain again, put `{"id":"sidestr:dreamlab"}` in place of the first entry of `SIDESTR_CHAINS_JSON`; the kit commit can stay. To go back fully, also restore `76a9be97dcbfdfe3fa632a1a24cf00bd6c635b41` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`.

The 2026-12-26 pin uses a commit of [kit PR #253](https://github.com/DreamLab-AI/nostr-rust-forum/pull/253) on beta.27, taken before that branch merged kit PR #254. #254 changes only test helpers and one documentation link, but some of them are in published crates, so pinning past it would fail `kit-crate-parity` until the kit's next release. Only the browser clients change: the Backlog column is added when a board is shown, no board is republished, and no worker needs deploying. To go back, restore `cebf768983bcb99c1df0236bcddddab4baa13597` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`.

The 2026-12-24 pin uses the reviewed head of [kit PR #252](https://github.com/DreamLab-AI/nostr-rust-forum/pull/252) directly on beta.27. Only the browser clients and their tests changed. The installed forum can use its validated public shell after 1.5 seconds while checking for a newer build. The four library versions and server workers are unchanged. No worker dispatch or migration is needed for this pin.

The 2026-12-23 release pin (`5de3c09`, tag `v1.0.0-beta.27`) moves the four library crates from `1.0.0-beta.25` to `1.0.0-beta.27` on crates.io. It brings `v1.0.0-beta.26` (kit #208, #211, #214, #217, #219 and #221), which was never pinned here, and kit #216 to #249. Merging it publishes forum and BBS clients that encrypt attachments in end-to-end encrypted zones and name a card's text when they ask for approval to move it.

- **Sealed search:** build any index with the builder of `v1.0.0-beta.26` or later (step 1 of the kit's `docs/runbooks/encrypted-attachments-rollout.md`). An earlier builder would index a link together with its key.
- **Before merging:** count the boards and cards whose zone tag is empty and settle them (step 1 of "Deployment" in the kit's `docs/runbooks/kanban-card-zones.md`). The relay's rule on them has no switch.
- **After merging:** dispatch `workers-deploy.yml` with `target=relay`, and when that run has finished with `target=workers`. The relay and the pod worker must be live before the new pages are published; if they are not, cancel the pages run.
- **Migrations:** none.
- **Settings:** the pod worker's `ENCRYPTION_ENABLED` is `"false"` for the rollout: it takes encrypted files and still takes unencrypted pictures from pages opened earlier. Set `"true"` within days and dispatch `target=workers`. The relay worker and the clients keep `"true"`. `KANBAN_APPROVAL_GATE` stays unset, which means `warn`; the kit's runbook says when `enforce` is safe. A switch with an unclear value now logs `unclear_setting`.
- **After the clients are live:** cancel pending `kanban-move-` requests that do not name the card's text, and ask again.
- **Library crates:** `nostr-bbs-core` changes behaviour (see its changelog), and `nostr-bbs-config` refuses a zone with an empty id. `nostr-bbs-mesh` and `nostr-bbs-rate-limit` move to keep one version.
- **Going back:** once an encrypted file is stored, no earlier pod worker is safe by itself. Follow "Going back to an earlier pod worker" in the kit's runbook first.

The 2026-12-22 release pin (`381b3a2`, tag `v1.0.0-beta.25`, kit #205 to #213 and #215) moves the four library crates to `1.0.0-beta.25` on crates.io. Merging it publishes the forum and BBS clients. The workers change only with a dispatch of `workers-deploy.yml`: first `target=relay`, and when that run has finished `target=workers` (the two share a concurrency group, so a second dispatch cancels the first).

- **Migrations:** the relay adds three nullable columns itself on its first request (`agent_registry.panel_address`, `agent_registry.case_prefix`, `broker_decisions.signed_event`; kit migrations 0019 to 0021). Run none of them by hand. The auth, pod and preview workers change no schema.
- **Settings:** no manifest changes. `GOVERNANCE_CASE_NAMESPACE` and `GOVERNANCE_PANEL_BINDING` are unset, which means `warn`: logged, not enforced. `MEDIA_PUBLIC_REQUIRE_FOR` is unset, which means off. The pod worker now reads `ENCRYPTION_ENABLED`, and unset counts as on: it refuses videos and EPUB files in encrypted zones and still takes pictures there.
- **Library crates:** no new key derivation, envelope or token format is published. `nostr-bbs-mesh` and `nostr-bbs-rate-limit` have no source change since 1.0.0-beta.24.
- **Previous workers:** the relay and auth worker were last deployed by hand and are not older than kit #192, so they were not at `3307b8d`, the commit of the last workflow deploy (2026-12-10).
- **Rollback:** restore `9b551c1` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, the four overlay pins at `=1.0.0-beta.23` and the beta.23 `RESOLVED` lines, then dispatch the workers again. The new columns are ignored by the older relay.

The 2026-12-20 client pin (`9b551c1`, kit #202 to #204) adds the native
`/community/stratum` panel beside the existing retro BBS. Delegated members
see window controls when their authenticated node returns a valid list.
Refresh respects the runner’s rate limit. Older nodes keep the ordinary terminal. Site origin approval and member
workspace rights remain separate. The four published libraries stay at
beta.23. No worker deployment, configuration migration or grant is required
for this pin. Reverting to `de7fc19` removes the native panel.

The 2026-12-20 client pin (`de7fc19`, kit #201) keeps DreamLab’s explicit
`dreamlab-primary` entry in `[[stratum.mesh_nodes]]`. Removing that entry
leaves private storage enabled and the BBS without a session target. A
malformed or conflicting list fails validation. Session origin approval
and member workspace rights remain separate node checks. The four published
libraries stay at beta.23. No worker deployment or migration is required.
Reverting this pin restores the implicit storage target.

The 2026-12-20 client pin (`129f34f`, kit #200) serves the Stratum workspace only at `/community/bbs/#/stratum`. The four published libraries stay on beta.23. No worker, secret or migration changes. Session activation remains separate. On 20 December, the configured node served its public notice to both site origins but refused session attach preflight from both with HTTP 403. Verify the node profile, session origins and assigned workspace before claiming live access.

The 2026-12-19 release pin (`8cd5701`, tag `v1.0.0-beta.23`, kit #199, ADR-2046) moves the overlay to `1.0.0-beta.23` on crates.io (`nostr-bbs-core`, `-config`, `-mesh`, `-rate-limit`) and builds both browser clients from kit commit `8cd57019f803f44688a20e2f5373f288a8ca46fd`. `dreamlab.toml` adds `[stratum].default_delegated_pubkeys` (operator pubkeys enabled by default) and `[[stratum.mesh_nodes]]` (primary `https://stratum.dreamlab-ai.com`), which `deploy.yml` injects via `forum-env` into both `/community/index.html` and `/community/bbs/index.html`. No D1 migration, no new secret, and no worker redeploy is required: admin delegation uses the existing whitelist cohorts API (`stratum-mesh` / `stratum-mesh:revoked`) and Settings toggle (`stratum_federation_enabled`). Live WebSocket session attach requires physical Stratum hosts to run `0.1.0-alpha.30` with `node.session_browser_origins = ["https://dreamlab-ai.com"]`. Rollback: restore `4078cd10688f7592052c87994479615273e0107d` at the three `KIT_REF` sites and `CANONICAL_KIT_SHA`, the four overlay pins at `=1.0.0-beta.22`, and the beta.22 `RESOLVED` lines.

The 2026-12-10 release pin (`3307b8d`, tag `v1.0.0-beta.22`) moves the overlay to the kit's 1.0.0-beta.22 release: `nostr-bbs-core`, `-config`, `-mesh` and `-rate-limit` are linked at `=1.0.0-beta.22` from crates.io (the lockfile also takes `solid-pod-rs` 0.5.0-alpha.27, `url` 2.5.9 and `form_urlencoded` 1.2.3). Not breaking for this site's config: `nostr-bbs-config` has no source change and `dreamlab.toml` validates unchanged. No wrangler binding, var or secret changed in the auth or pod worker. **Pod WebID layout.** New member pods get a JSON-LD card at `profile/card.jsonld` (WebID `…/profile/card.jsonld#me`); every existing pod keeps `profile/card` and its `…/profile/card#me` WebID. The layout is recorded per pod in the nullable `quota_usage.profile_layout` column of the auth D1 database (`NULL` = legacy, `jsonld` = JSON-LD), never inferred from which files exist. **Done by hand on 2026-12-10, before this deploy:** the layout backfill was applied to the auth database (22 rows added; all 102 pods are now recorded with the original, `NULL`, layout) and the `profile_layout` column was added by hand. This deployment does not use wrangler's D1 migration tracking (there is no `d1_migrations` table), so kit migration `0006_quota_usage_profile_layout.sql` has nothing to be marked applied against; the workers also add the column idempotently at start-up. **Behaviour changes for existing members** (kit CHANGELOG `[1.0.0-beta.22]`): `/api/profile` now answers the legacy card as `text/html` (it said `application/ld+json`); the DID document and WebFinger answer read D1 (503 `layout_unavailable` during a D1 outage); a write, delete or ACL edit first ensures the pod's `quota_usage` row; the NIP-98 verifier refuses a pubkey that is not lower-case hex. **Stratum node.** The kit's Stratum client now publishes and reads the member card at `profile/card.jsonld` (`stratum-node-core` 0.1.0-alpha.16), and a node on alpha.14 or alpha.15 does not publish that path: the Stratum node at `https://stratum.dreamlab-ai.com` was rebuilt on 2026-12-10, so `dreamlab.toml` `[stratum] node` changes to `did:nostr:b4e18cd8…6174` (was `did:nostr:ff11fa4f…b912`); the node's version was not verified when this pin was prepared (`/healthz` and `/` expose none), so confirm the rebuilt node runs alpha.16 or later before the Pages deploy. Rollback: restore `8938595` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`, the four overlay pins at `=1.0.0-beta.21` with the beta.21 `RESOLVED` lines (checksums in git history).

The 2026-12-09 release pin (`8938595`, tag `v1.0.0-beta.21`) moves the overlay to the kit's 1.0.0-beta.21 release: `nostr-bbs-core`, `-config`, `-mesh` and `-rate-limit` are linked at `=1.0.0-beta.21` from crates.io, so `forum-config`'s tests again exercise the library source the workers build from. Breaking for this site: `nostr-bbs-config` drops `[native_pod]` (ADR-2045). `dreamlab.toml` replaces it with `[stratum]` (`origin = "https://stratum.dreamlab-ai.com"`, `node = "did:nostr:ff11fa4f…b912"`), which the kit's `forum-env` validates and deploy.yml injects into the forum's `window.__ENV__` as `STRATUM_ORIGIN` / `STRATUM_NODE`. The auth worker loses `POST /api/native-pod/provision` and no longer reads `NATIVE_POD_URL` / `NATIVE_POD_ADMIN_KEY`; the workflows stop writing, gating on or building with them. No migration and no new secret. The forum's Private storage card and steward panel talk to the node from the browser and work only once the node runs Stratum 0.1.0-alpha.14 with this site's origin in its browser origins. Only the auth worker's source changed among the workers; the forum client changed. Rollback: restore `11e7ba2` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`, the four overlay pins at `=1.0.0-beta.20` with the beta.20 `RESOLVED` lines, and `[native_pod]` in place of `[stratum]`.

The 2026-11-23 later pin (`c8b8c4e`) adds one kit commit: the poker house seat sends operator alerts (halted payout debts, repeated producer refusals) as a gift-wrapped DM to `POKER_CITIZEN_ALERT_PUBKEY`. It changes only the house binary, which agentbox bakes from the same commit; the forum client and workers build identically. No secret, no migration. Rollback: restore `8a0ca41` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-23 pin (`8a0ca41`, kit main after rc.3) adds two kit fixes from an external review, each reviewed independently. Auth worker: revoking an invite by its code now revokes it (it returned 200 and changed nothing since 7852fe8), and the admin moderation-reports endpoint reads the relay's `reports` table through the existing `RELAY_DB` binding instead of a table nothing wrote; kit migration 0005 drops that unused table but is not applied by the deploy, and nothing reads the table, so it can be applied later or not at all. Poker (forum client; the house seat moves in lockstep through agentbox `lib/poker-citizen.nix`): buy-ins are reserved against the house bankroll, hands survive a house restart, payouts are idempotent and stay owed until the chain shows them, and the client pays only the amount and payee its verified replay and agreed terms give. Protocol VERSION stays 1; an older client drops the new `Voided` message. No secret, no applied migration; library crates unchanged. Rollback: restore `fd31193` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-22 night pin (`fd31193`, tag `v1.0.0-beta.21-rc.3`) adds kit #98 to rc.2, plus two kit documentation PRs. The live test of rc.2 showed a cold link to a Family topic saying "Topic Not Found" from about 12 s to 29 s before correcting itself: the page gave its verdict when messages arrived, but a migrated post sits under its envelope's id until a zone key lands, and on a cold device keys arrive later. #98 makes the page wait for the keys (showing "Fetching your keys for this zone…"), times each REQ from when it is sent rather than queued, and raises the key-grant fetch from the relay's default 500 wraps to its maximum of 1,000. Forum client only; relay, workers and library crates are unchanged. Known limit: an account with more than 1,000 wraps addressed to it can still miss its oldest grants on a cold device (kit #95, draft, pages the backlog). Rollback: restore `3c48e26` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-22 late pin (`3c48e26`, tag `v1.0.0-beta.21-rc.2`) adds five kit PRs to rc.1. Relay: #90 records a tombstone on every route that deletes on purpose (report resolved as delete, admin purge, user purge) and ignores `a`-ref deletions for kinds that are not replaceable; #94 refuses a member's kind-5 unless every target is their own (closing a hole where any member could hide a post the relay held no row for), refuses members' deletions of migrated (sealed) posts, and makes a moderator's deletion of one remove its envelope. Client: #92 stores zone keys, bookmarks and drafts per identity and stops minting under epochs it cannot vouch for; #91 decides "not found" only from an answer that followed the relay's acceptance of AUTH, with bounded AUTH and REQ timers; #93 fetches only deletions newer than a marker and honours a deletion of a migrated post only from its author or an admin. Behaviour changes for members: authors cannot delete their own pre-migration posts without a moderator; unsent drafts and bookmark previews from before this pin are dropped once. The three client PRs were not browser-tested before merge; the live test follows this deploy. Rollback: restore `da08b53` at the three KIT_REF sites and in `CANONICAL_KIT_SHA` (relay tables are additive. The older client reads every stored key row, the per-identity ones included, so a rollback loses no key but makes keys stored since this pin visible to every account on a shared browser again; where two accounts hold different keys for one slot it uses whichever it reads last.)

The 2026-11-22 tombstone pin (`da08b53`, tag `v1.0.0-beta.21-rc.1`) adds kit #89 to the beta.20 release: the relay records a tombstone for each deletion it honours (event id and author; address and time for replaceable kinds) and refuses to store a deleted event again, so a re-published copy of a deleted post no longer comes back. A one-time backfill rebuilds tombstones from the stored kind-5s. Relay worker only; the overlay keeps the published 1.0.0-beta.20 crates. Rollback: restore `d423833` at the three KIT_REF sites and in `CANONICAL_KIT_SHA` (the new tables are additive and are simply unused by the older relay).

The 2026-11-22 release pin (`d423833`, tag `v1.0.0-beta.20`) is the kit's 1.0.0-beta.20 release: rc.4 plus the version bump and changelog, with `nostr-bbs-core`, `-config`, `-mesh` and `-rate-limit` published to crates.io from that tag. The overlay now links all four at `=1.0.0-beta.20`, so `forum-config`'s tests exercise the same library source the workers build from, which they had not since the beta.19 hotfix line. The overlay lock also takes solid-pod-rs 0.5.0-alpha.24 (through core) and `url` 2.5.9. Rollback: restore `4d75679` at the three KIT_REF sites, `CANONICAL_KIT_SHA`, and the four overlay pins at `=1.0.0-beta.19` with the beta.19 `RESOLVED` lines.

The 2026-11-22 evening pin (`4d75679`, tag `v1.0.0-beta.20-rc.4`) adds kit #87 to rc.3, from a third security review of the epoch-conflict guard: a received key whose IndexedDB write fails no longer enters memory, the unguarded restore write is gone (memory adopts storage instead), browsers with no IndexedDB still keep keys for the session, and a device with no key for a zone refuses to mint when every epoch it sees is too far ahead to trust. Forum client only; flags unset. Rollback: restore `77144b6` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-22 later pin (`77144b6`, tag `v1.0.0-beta.20-rc.3`) adds one kit commit to rc.2: solid-pod-rs 0.5.0-alpha.20 → 0.5.0-alpha.24 (kit #85), the WAC, JSON-LD and conformance fixes released since. It reaches production through the pod worker, forum client and BBS client, which build from kit source. A differential harness evaluated every ACL document the pod worker writes, with its own key and path forms, under both versions: 744 decisions, 0 differences. ACLs hand-edited in live pods were not part of that run. Rollback: restore `dcb309d` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-22 pin (`dcb309d`, tag `v1.0.0-beta.20-rc.2`) adds two kit commits to rc.1: `url` 2.5.9 (RUSTSEC-2026-0592) and the zone-key epoch-conflict guard (#84). With `ZONE_GROUPS_ENABLED` unset a key's store id is `<zone>:<epoch>`, so an admin rotating from a device without the zone's newest epoch (the house key holds Family and Minimoonoir only to epoch 2 while posts use 3) minted a different epoch 3 that overwrote members' real one. Receivers now refuse it and senders mint above it. Flags stay unset; library crates and solid-pod-rs are unchanged. Rollback: restore `61fefbd` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-21 evening pin (`61fefbd`, tag `v1.0.0-beta.20-rc.1`) moves the site from the beta.19 hotfix line onto kit `main`. It deploys upgrade phases 0–4 as code only: with `RECIPIENT_KEYS_ENABLED`, `GRANT_SWEEP_ENABLED` and `ZONE_GROUPS_ENABLED` unset, `ensure_schema` creates none of the new tables (`recipient_keys`, `zone_epoch_keys`) and the client publishes none of the new kinds, so turning a flag on stays a separate operator decision, and its 30-day cutover clock starts then, not at this deploy. Library crates are still versioned 1.0.0-beta.19 and the overlay still links the published crates; their kit source changes are additive and reach production only through the workers, which build from kit source. Rollback: restore `f283784` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-21 pin (`f283784`, tag `v1.0.0-beta.19-hotfix.1`) is `v1.0.0-beta.19` plus one forum-client commit (kit PR #81). The client synced its channel list with one `[5, 40, 41]` filter and no limit; the relay defaults an unset limit to 500 and returns the newest rows across all kinds, so once kind-5 deletions passed 500 (2026-11-11) a device with no cached channel list received no channel definitions and every zone showed "No sections". The fix gives channels, deletions, reactions and per-zone messages their own limited filters. No library crate, worker source or derived key changes: the overlay still links the four crates at 1.0.0-beta.19, and the redeploy of the five workers this repin triggers rebuilds them from unchanged sources. Rollback: restore `6064622` at the three KIT_REF sites and in `CANONICAL_KIT_SHA`.

The 2026-11-08 pin (`6064622`, tag `v1.0.0-beta.19`) is the first that moves the library crates since beta.16: the overlay now links core, config, mesh and rate-limit at 1.0.0-beta.19 from crates.io, which takes the overlay's own build off the RUSTSEC-2026-0387 `crypto-bigint` 0.5.5 line (the Workers already left it at `782fa49`, being built from kit source). `DelegationToken::verify_for_event` gained a `now` argument; the overlay does not call it. The client's zone-key sweep now holds a never-granted pubkey for admin approval instead of wrapping the key to it on the relay roster's say-so.

The 2026-11-03 source pin (`782fa49`) carries solid-pod-rs 0.5.0-alpha.20 and the 7852fe8 identity, authority and notification repairs. Derived keys are unchanged (offline golden check: `derive_from_prf`, `derive_subkey` and BIP-340 output byte-identical to 9c36b60 over 25 fixed PRF/salt pairs). Workers deploy before the client: this pin repairs passkey registration server-side and the client then signs `register/verify`.

The 2026-10-30 source pin (`9c36b60`) makes each Jev consumer's local-only switch
env-driven and off by default, so the auth worker's rationale check runs on
TypeSafe with `TYPESAFE_API_KEY`; set `JEV_RATIONALE_CHECK_LOCAL_ONLY=1` to
keep it private. Search, moderation and rationale advisories are enabled in
operator manifests. Library pins remain beta.16: the new consumers are built from the kit
source by the Worker workflow, not linked by the operator overlay. Rebuild and
Worker deployment are still required; this pin update is not a deployment receipt.

## Resolved kit packages (release receipt)

`CANONICAL_KIT_VERSION` states the version the operator *intends*; the block below
states what the build actually resolves. Each line records the **exact resolved
version and the crates.io registry checksum** of a kit crate as they appear in
`forum-config/Cargo.lock`, which is the only artefact that describes the bytes the
overlay compiles against. The pre-2026-09-05 check compared requirement *strings*
in `Cargo.toml` and never opened the lockfile, so a floating requirement could
resolve a different published crate while every declared pin still looked green
(ADR-2004 closeout). `scripts/pin-parity.mjs` now fails the build unless, for every
crate: the manifest carries an exact `=` pin, the lockfile resolves that same
version from the crates.io registry, and the registry checksum matches the line
here byte-for-byte.

<!-- pin-check:resolved-packages -->
```
RESOLVED nostr-bbs-core 1.0.0-beta.31 e75a54753bf265e6ee5635b29d97e515bbab0ba501e44a59133b9672f151bcbe
RESOLVED nostr-bbs-config 1.0.0-beta.31 0416a49c5e75d720a571b5bb5e5264d2a5dceaf60dd3479db8dd26f32f3dd83f
RESOLVED nostr-bbs-mesh 1.0.0-beta.31 dc7776570707a14e4bb74a32c423b8dc6108d9045b88106156561a39c88f7ea8
RESOLVED nostr-bbs-rate-limit 1.0.0-beta.31 97c6bd2e2bae50765bf89cc9c501652f5e5646285f3479842f66ec7ad3e59a08
```

Regenerate after any kit bump with:

```bash
node scripts/pin-parity.mjs --print-resolved
```

## Pin sites (all must equal `CANONICAL_KIT_SHA`)

| Site | File | What it drives |
|---|---|---|
| `KIT_REF` | `.github/workflows/deploy.yml` | Forum-client (Leptos WASM) build |
| `KIT_REF` | `.github/workflows/workers-deploy.yml` | Five CF worker builds |
| `KIT_REF` | `.github/workflows/rust-ci.yml` | Kit-level fmt/clippy/test gates |
| `nostr-bbs-*` exact `=` pin ×4 | `forum-config/Cargo.toml` | The requirement the resolver is allowed to satisfy |
| `nostr-bbs-*` resolved version + checksum ×4 | `forum-config/Cargo.lock` | The bytes actually compiled |
| `CANONICAL_KIT_SHA` | this file | The citable provenance record |
| `RESOLVED` lines ×4 | this file | The release receipt the lockfile is checked against |

## What tier `integrated` means here

`integrated` (ADR-002 vocabulary) is the ceiling for a consumer: the branded
deployment observably builds and serves the pinned kit's surfaces (workers, Leptos
client, the COM-13 disclosure badge, the F8 Agents roster tab) with **no local
reimplementation** — the thin-consumer property is machine-checked by the grep gate
over `src/` + `forum-config/src/` for kit-owned surface names (returns zero) and by
the `pin-check` lockstep. It does not claim `federation-verified`/`released`: the
edge carries no cross-substrate decision loop of its own to prove end to end.

## What this SHA contains (`90ffe74` — kit release `v1.0.0-beta.9`)

The feature-parity release. Substantive changes over `9de950a`:

1. **NIP-98 query-string verification fix (auth/relay/search/preview workers).**
   `canonical_url` now returns the full request URL verbatim (query string
   preserved) when handed one, falling back to origin+path only for a bare
   origin — query-bearing admin routes (`?limit=`, `?before=`) verify correctly.
2. **nip44 error mapping.** Upstream `MessageTooLong`/`ErrorV2::MessageTooLong`
   map to `Nip44Error::PlaintextTooLong`; `nostr` pinned `0.44.7` exact.
3. **Pod ACL owner-control invariant.** An ACL `PUT` can no longer strip the
   owner's `acl:Control`; dead `pod_git_anchor.rs` removed (654 lines).
4. **CI hardening.** clippy and the full workspace test suite promoted to hard
   gates, measured-coverage gate added, `cargo audit` moved to
   `scripts/security-audit.sh` with documented advisory exceptions, new
   `validate-forum-config` tooling.

All 14 kit crates versioned `1.0.0-beta.9` in lockstep at this SHA. The four
library crates are published to crates.io at `1.0.0-beta.9` and the overlay
pins them by that version — registry == git-HEAD, no source-ahead-of-registry
split.

## What earlier SHAs added (`9de950a` — admin tab consolidation, onboarding fixes)

Two UX improvements:

1. **Admin panel consolidation (12 → 8 tabs).** Users/Pending/Invites/Sections
   merged into a unified "Members" tab with internal sub-view navigation
   (Active/Pending/Invites/Access). Settings renamed to "Configuration" to
   avoid the per-user `/settings` naming collision. NativePods folded into
   Configuration. Dead `stats.rs` module removed. Backwards-compatible
   query-param aliases preserved (`?tab=users` → Members, `?tab=settings` →
   Configuration, etc.).

2. **Onboarding flow deduplication.** Admin bootstrap CTA no longer redirects
   to `/setup` (which re-asked for a nickname after already capturing display
   name); navigates directly to `/forums` with `complete_signup()`. Recovery
   sheet changed from `window.print()` to Blob download (prompts download
   permission once on Android, saves immediately as self-contained HTML with
   inline SVG QR codes).

Library crates unchanged at `1.0.0-beta.8`. Everything below is also present.

## What earlier SHAs added (`1fa99db` — NIP-25 reactions, profile popover, DM button fix)

Three community-requested features from zone1-support feedback:

1. **NIP-25 emoji reactions (kind-7).** A `ReactionStore` handles aggregation,
   out-of-order kind-5 deletion tombstones, and reactive per-event counts.
   `ReactionBar` now reads from the store (no prop signal needed) and emits
   correct NIP-25 `p`-tags (reacted-to author, not reactor). Mounted on channel
   messages, root posts, and replies.

2. **Profile popover on avatar/name click.** An anchored card with XL avatar,
   display name, NIP-05, bio (line-clamp-3), copyable pubkey, and a Send DM
   button that navigates to `/dm/{pubkey}`. Replaces the full-screen
   `ProfileModal` trigger path in message bubbles with a lightweight, locally
   scoped signal. A reusable `UserDisplay` component is ready for future call
   sites.

3. **DM list mobile alignment.** DM heading + "New Message" button no longer
   overlap on narrow viewports: `items-start` anchor, responsive
   `text-2xl`/`sm:text-3xl`, `whitespace-nowrap` on the button.

Also adds the `about` (bio) field to `ProfileEntry` with a reactive accessor.
Library crates unchanged at `1.0.0-beta.8`. Everything below is also present.

## What earlier SHAs added (`2f01e33` — PWA gate removal)

Opens PWA installation to all authenticated users with at least one accessible
locked zone — admins, multi-zone members, and single-zone members alike
(ADR-109 amendment). `install_option_visible` now uses `first_accessible_zone_for`
instead of `home_zone_for` and drops the `!is_admin` gate; the standalone
auto-rebake falls back to `first_accessible_zone()` when `home_zone()` returns
`None`. Library crates unchanged at `1.0.0-beta.8`. Everything below is also
present.

## What earlier SHAs added (`0c1dc57` — zone-bound BBS PWA, ADR-109)

ADR-109: a single-locked-zone member can install their zone as a mobile app.
A gated "Install mobile app" Settings section (shown only when
`BBS_PWA_ENABLED` is on AND the ADR-107 `home_zone_for` predicate resolves to
exactly one locked zone AND the session holds a readable local key) takes
explicit consent with a plain-spoken lost-phone warning, bakes the key
on-device (non-extractable AES-256-GCM wrap in IndexedDB + a BootProfile), and
hands off to the BBS, which now ships a manifest (id==scope==`/community/bbs/`,
`?pwa=1` start_url) + maskable icons + a minimal network-first service worker
(navigations always bypass HTTP cache and are never cache-written — the
historic stale-shell class is structurally impossible). Every launch of the
installed app boots one-shot: baked key adopted, landing pinned to the bound
zone, other zones hidden (relay cohorts remain the boundary). iOS home-screen
storage isolation is handled by a one-time first-launch Rebind (passkey PRF
else paste-once) followed by a local re-bake. Feature default OFF in the kit;
this deployment enables it and brands the manifest at deploy time. Design trio
shipped in-kit: `docs/prd/prd-zone-bound-bbs-pwa.md`,
`docs/adr/ADR-109-zone-bound-bbs-pwa-install.md`,
`docs/ddd/ddd-zone-bound-bbs-pwa.md`. Everything below is also present.

## What earlier SHAs added (`020b279` — hide media URLs)

Posting an image no longer shows the raw Solid pod URL as text. A posted image
previously rendered the bare URL as a line of text AND the embedded image;
`strip_media_urls()` now removes any embedded-media URL from the visible body (in
both the topic view and the chat bubble), so an image-only post is just the
image and a caption+image post drops the URL. The embed still opens full on
click and now also shows a small "open full" expand icon in its corner, hidden
by default and revealed on hover — the source stays one tap away without ever
printing the URL. Non-media links are untouched. Everything below is also present.

## What earlier SHAs added (`8cea7fd` — quote-and-append topic replies)

Main-forum topic replies move to a flat quote-and-append model. A topic is a
linear conversation, but you could previously only reply to the whole topic (one
bottom composer, no way to answer a specific message). Now every post — the topic
root and each reply — carries a "↩ Reply" button that quotes THAT message and
focuses the single bottom composer; the reply still appends at the bottom
(chronological, never nested). The card shows a compact inline quote of what it
answers (author + snippet), so context is visible without indentation, and the
quoted author is p-tagged (notified) alongside the topic starter. Threading is
kept correct by structure: the NIP-10 `reply` marker always points at the topic
root (so the topic list folds the reply and the reply list matches it), while the
quoted sibling is referenced with a separate `quote` marker the card renders
inline — a quote-reply never orphans out of its topic. Discourse-style linear
model; existing kind-1111 replies still render. Everything below is also present.

## What earlier SHAs added (`03d7515` — BBS author nyms)

The retro BBS rendered message authors as raw truncated pubkeys (`<11ed…663c>`)
even though its store already loads the same kind-0 profiles the main board
resolves names from. Added `author_label(profiles, pubkey)` (display_name → name
→ short-id) and wired it into every author surface: board thread messages, the
chat lobby, the topic list, the code-snippets view, and DM rows (Jarvis-aware).
Resolving inside the reactive closures means a row shows the short id first, then
re-renders to the nym the moment that author's kind-0 arrives. (Posted-image
ASCII rendering was already fixed by the media content-type change below —
`AsciiImg` fetches `?format=ascii`; it only degraded to "[ image unavailable ]"
because octet-stream skipped the transform.) Everything below is also present.

## What earlier SHAs added (`6668404` — avatar/media/BBS-sash fixes)

Three production fixes:

- **Avatar preserved across logins.** The app-root auto-whitelist effect
  republished kind-0 rebuilt from `{display_name, name}` only, clobbering
  `picture` (and `about`/`birthday`) on every relay connect — kind-0 is
  replaceable/last-write-wins. It now consults the relay's existing kind-0
  first: an already-registered identity is left untouched, and when a publish
  is genuinely needed it merges over the existing profile so the avatar and any
  claimed `nip05` survive.
- **Media renders (no more "image unavailable").** The upload client PUT every
  blob as `application/octet-stream`; the pod-worker stored/served that with
  `nosniff`, so `<img>` refused it and the BBS image→ASCII transform (gated on
  `image/*`) was skipped. The client now sends the real MIME (blob type, else
  extension), and the pod-worker recovers an image type from the path extension
  for legacy octet-stream objects, so already-stored images render without a
  re-upload.
- **Retro-BBS sash navigates.** The plain `<a>` to the separate BBS SPA was
  captured by the Leptos router (same-origin anchor interception) → route miss
  → 404 on click (a refresh, a real GET, worked). Now `rel="external"` plus an
  explicit hard-navigation `on:click` so the click escapes the SPA router.

Everything below is also present.

## What earlier SHAs added (`c9de76` — photo upload 403 fix)

Photo/avatar uploads no longer 403. The client provisioned pods at a bare
`POST /.provision` (the pod-worker 404s that; its endpoint is
`POST /pods/{pubkey}/.provision`), so the pod was never created and the media
PUT hit the WAC gate on an unprovisioned pod (deny-by-default 403). Fixed the
provision endpoint at both call sites, and made `upload_to_pod_signer`
self-healing: on 403/404 it provisions and retries once. Everything below is also
present.

## What earlier SHAs added (`1699cce` — one-deep message replies)

Message threading is kept exactly one level deep: a channel message that is
itself a reply no longer offers a Reply affordance (the ThreadView's Reply
button is gated on `allow_reply = !has_reply`), so an unsupported reply-to-a-reply
can't be started. Everything below is also present.

## What earlier SHAs added (`ee6ffb9` — new-joiner signup fixes + BBS SW)

Fixes an intermittent new-joiner signup race: the client publishes its kind-0
profile the instant it authenticates, but the whitelist row is created a beat
later by the auth-worker username-claim, so the relay rejected the kind-0 (author
not yet whitelisted) and the display name was lost, and the zone-access fetch
raced the claim so the zone-first landing never fired. Now the kind-0 publish
retries on rejection until the claim lands, and signup refreshes zone-access after
a successful claim (`ZoneAccess::refresh()`) so the joiner is landed in their
auto-approved zone with their name. Also: the forum service worker no longer
intercepts `<base>/bbs/` navigations (it was caching the BBS index as the forum
shell → BBS 404 / offline-shell poisoning); the retro-BBS sash now loads reliably.
Everything below is also present.

## What earlier SHAs added (`cfad1ad` — forum→BBS switch sash)

A thin, glitchy amber terminal sash under the forum hero switches the reader into
the retro ASCII BBS, under BOTH the `/forums` index hero and the zone landing hero.
Everything below is also present.

## What earlier SHAs added (`d4165f0` — per-zone auto-approval)

Per-zone auto-approval of new joiners. Each zone gains an `auto_approve` flag in
`ZONE_CONFIG`; when set, a new user is additively granted that zone's
`required_cohorts` at join time, landing in it without an admin approving them.
Opt-in per zone (deny-by-default; the historic `["members"]` default is preserved
for un-flagged deployments). Enforced at the **auth-worker username-claim** — the
path the signup wizard always calls (the relay's kind-0 auto_whitelist is
unreachable) — so it needs `ZONE_CONFIG` in the auth-worker `[vars]`; the relay
carries the same model defensively. This deployment opts **minimoonoir** in (new
joiners auto-granted the `friends` cohort); family/business stay manual-grant.
Everything below is also present.

## What earlier SHAs added (`5875beb` — BBS mobile-first redesign / ADR-108)

The retro BBS client (`nostr-bbs-bbs-client`, served at `/community/bbs/`) is
reimagined mobile-first per ADR-108 — the phosphor skin, ASCII image rendering,
numbered menu and keyboard model are kept while the modem-era interaction grammar
is replaced by the main board's patterns (onboarding landing, ≥44 px vertical
sign-in with extension-free paths, zones-as-cards drill-down, tappable back +
breadcrumbs, persistent bottom nav, threaded topics, in-composer image upload,
a11y prefs, encrypted DMs incl. Jarvis 1:1, native passkey sign-in, global
search, notifications). Config-driven `NODE_NAME`/`TAGLINE` text masthead
replaces the box-glyph art (operator branding: MINIMOONOIR / "private secure
forums"). Everything below is also present.

## What earlier SHAs added (`b866108` and before)

Everything in `5b1e2d8` (soak-fix sprint + ADR-107, itself atop the `3df5498`
gap-close slice: COM-13/F2 disclosure badge, F8/WP-5 Agents roster, F1
governance surfaces, COM-16/COM-17, REC-6) plus:

- **Admin create-channel panic fix** — the admin channel-creation flow no
  longer panics on submit (kit-side fix landing atop the relay-pacing/Solid-PUT
  slice below).
- **Relay send pacing** — the client paces REQ/EVENT/CLOSE frames under the
  relay's per-IP rate limit (boot burst previously dropped the message REQs,
  rendering "0 messages" site-wide); the relay-worker cap is now the
  `RATE_LIMIT_MSGS_PER_SEC` var (default 30, was hardcoded 10).
- **Solid PUT uploads** — pod media uploads use `PUT` (Solid resource
  semantics), fixing avatar/in-post images against self-hosted
  `solid-pod-rs` pods; the CF pod-worker accepts both verbs.

All render from the pinned kit at deploy time; this repo adds only branding
(`window.__ENV__` injection) and operator config (`dreamlab.toml`).

## Bump procedure

1. Re-pin `KIT_REF` in `deploy.yml`, `workers-deploy.yml`, `rust-ci.yml`.
2. Only when the kit has published a new library release: set the four exact
   version pins in `forum-config/Cargo.toml` to it, run `cargo update` for those
   crates, and regenerate the `RESOLVED` lines with
   `node scripts/pin-parity.mjs --print-resolved`. A re-pin that changes only
   workers and clients leaves them alone.
3. Update `CANONICAL_KIT_SHA` above and add/adjust the deployment row.
4. Run the overlay build (`cargo test --manifest-path forum-config/Cargo.toml`) and
   the `pin-check` gate locally; both must be green before pushing.

## History

| SHA | Branch/context | Notes |
|---|---|---|
| `931898a` | `main` (tag `v1.0.0-beta.10`) | Superseded (was canonical at the 1.0.0-beta.10 release; the current pin is the first row of the deployment table above). **Kit release `1.0.0-beta.10`** (2026-09-06): governance receipts — every accepted kind-3140x event is recorded in a new `governance_receipts` D1 table with stage, projection outcome and replay count (`migrations/0005`; the relay worker applies the schema idempotently at startup through its `CREATE TABLE IF NOT EXISTS` migration path, so this deploy needs no manual `wrangler d1 migrations apply`); typed feature gate; identity subkey derivation vectors; forum-client bootstrap, per-channel freshness and reconcile; relay trust sweep; the `a754468` event_tags indexed lookups this deployment previously pinned three commits past `beta.9`; rustfmt, clippy and rustdoc hygiene on the landing. All 14 crates versioned `1.0.0-beta.10`; the six registry crates (`core`, `config`, `mesh`, `rate-limit`, `ascii`, `setup-skill`) published to crates.io at `1.0.0-beta.10` (superseded `beta.9` yanked once this pin deployed). |
| `90ffe74` | `main` (tag `v1.0.0-beta.9`) | Superseded (was canonical, with `KIT_REF` held three commits ahead at `a754468` for the event_tags fix). **Kit release `1.0.0-beta.9`**: NIP-98 canonical_url preserves query strings (fixes admin-route verification across auth/relay/search/preview), nip44 `PlaintextTooLong` mapping + `nostr 0.44.7` exact pin, pod ACL `preserves_owner_control` invariant + dead `pod_git_anchor.rs` removed, CI hardening (clippy/test/coverage hard gates, security-audit.sh, validate-forum-config). All 14 crates versioned `1.0.0-beta.9`; the four library crates published to crates.io at `1.0.0-beta.9` (superseded `beta.8` yanked once this pin deployed). |
| `9de950a` | `main` (admin consolidation + onboarding fixes) | Superseded. Admin panel consolidated from 12 to 8 tabs (Members unified, Settings→Configuration, NativePods folded in, dead stats.rs removed). Onboarding deduplication (skip /setup redirect) + recovery sheet Blob download. Library crates unchanged at `1.0.0-beta.8`. |
| `1fa99db` | `main` (NIP-25 reactions + profile popover + DM fix) | Superseded. Three community-requested features: NIP-25 emoji reactions with a reactive ReactionStore, profile popover with Send DM on avatar/name click, and DM list mobile alignment. Library crates unchanged at `1.0.0-beta.8`. |
| `2f01e33` | `main` (post-beta.8 PWA gate removal) | Superseded. Removes the PWA install gate from the BBS client, making zone-bound PWA installation available without the feature flag. Library crates unchanged at `1.0.0-beta.8`. |
| `83511bb` | `main` (tag `v1.0.0-beta.8`) | Superseded. **Kit release `1.0.0-beta.8`**: adopts solid-pod-rs `0.5.0-alpha.7`, whose DID documents carry the did:nostr CG spec 0.1.1 three-context `@context` (`[did/v1, cid/v1, nostr/context]`, DID Core first) — assertion-layer changes only, production DID rendering fully delegates upstream and both context forms expand identically under JSON-LD. Also escapes the yanked `nostr 0.44.0–0.44.4` range (lock was `0.44.2`): moves to `0.44.6` and maps the two new upstream error variants (`nip04 InvalidIVLen`, `nip44 PayloadTooShort`). All 14 kit crates in lockstep; six library crates published to crates.io, restoring the registry == git-HEAD invariant. |
| `61672d6` | `main` (tag `v1.0.0-beta.7`, **yanked on crates.io**) | Superseded same-day, never deployed. Carried the solid-pod-rs `0.5.0-alpha.7` adoption but published crates that only compile against the yanked `nostr ≤0.44.4` range (fresh resolves select `0.44.6`, whose added error-enum variants break two non-exhaustive matches). Folded into `83511bb`. |
| `672b7c3` | `main` (tag `soak-fix-2026-07-23`) | Superseded (was canonical — matches `CANONICAL_KIT_SHA` above and the `KIT_REF` pins). **Release reconciliation**: the long-lived `soak-fix-sprint-2026-07` branch (19 app-layer commits — zone invites, nested replies, @mention roster, NIP-44 DM banner, etc.) merged back to `main`, which had diverged by 2 docs-only commits. Tree content is identical to the previously-deployed `c978a23`, so this is a provenance move, not a behaviour change: production now pins a released commit on trunk instead of a feature-branch tip. Also aligned the crates — the seven application crates (`forum-client`, `bbs-client`, five `*-worker`) are now `publish = false` (deployables built from source at `KIT_REF`, not crates.io dependencies); the six library crates stay publishable at `1.0.0-beta.6`, **unchanged** (byte-identical to the `v1.0.0-beta.6` tag), so no republish and `CANONICAL_KIT_VERSION` stays `1.0.0-beta.6`. |
| `c978a23` | `soak-fix-sprint-2026-07` | Superseded (folded into `672b7c3` via the main merge). Proactive NIP-44 capability banner on the DM page. A NIP-07 extension without a usable `window.nostr.nip44` can never decrypt gift-wrapped DMs; the old warning only fired after an unwrap failed, so when the relay AUTH never completed (or the inbox was empty) the user saw a blank DM list with no explanation. `nip07_has_nip44()` synchronously probes `window.nostr.nip44.{encrypt,decrypt}` and a persistent banner is gated on `is_nip07 && !has_nip44`, telling the user to sign in with a key or use a NIP-44-capable extension. Defensive only — Podkey and other NIP-44 extensions pass the probe and never see it. Client-only (`nostr-bbs-forum-client`); no lib-crate or worker change, lib pins stay `1.0.0-beta.6`. |
| `7dfe8a6` | `soak-fix-sprint-2026-07` | Superseded. @mention roster mode. The mention dropdown's three sources were all empty at query-open except the hardcoded 4-bot seed: the relay profile search 400'd on <2 chars (client gated at 2 too) and the ProfileCache is cold on a fresh load, so a bare `@` showed only the "house agents". Relay `/api/profiles/search` now serves a recent-members roster on an empty `q` (`ORDER BY last_kind0_at DESC LIMIT` — bounded + indexed, not a wildcard scan) and admits 1-char filter queries; client `NETWORK_SEARCH_MIN_LEN` 2→0 and `search_profiles` no longer short-circuits on empty, so a bare `@` fetches the roster (debounced). Real members lead; seed bots remain as offline fallback. Relay-worker + client. |
| `335bc3f` | `soak-fix-sprint-2026-07` | Superseded. Auto-redeem zone-bound invites on landing. A `/join/<code>` invite granted its zone cohort only when a returning-from-signup user manually clicked "Join <zone>"; the invite code is never threaded into the signup/registration flow, so a user who didn't return to the join page (or closed the tab after signup) kept only `["members"]` — the reported "minimoonoir/dreamlab invite link doesn't assign the zone" bug. `JoinPage` now fires the redeem automatically the moment an authenticated visitor views a valid, zone-bound invite (the returnTo-from-signup landing, or an already-registered user re-clicking the link); one-shot guarded, idempotent server-side, Join button retained as a manual/retry affordance. Client-only. |
| `2d693ed` | `soak-fix-sprint-2026-07` | Superseded. Renders nested (reply-to-reply) thread replies. The thread list kept a reply only if it referenced the topic ROOT directly, so standard NIP-10 nested replies — most visibly JunkieJarvis, which threads under the message that tagged it, not the root — were dropped and never rendered despite being on the relay. Now computes transitive thread membership (fixpoint over the channel's candidate events; sibling topics stay separate). Client-only. |
| `ce6169a` | `soak-fix-sprint-2026-07` | Superseded. Reply-becomes-topic fix: the flat `/chat/:channel_id` composer publishes ROOT-only kind-42s (no NIP-10 "reply" marker), so posting there created new topics; every deep-link (notifications, search, bookmarks, note-view, channel cards) pointed there. `ChannelPage` now redirects (resolving channel→zone+section slug) to the threaded section topic-list, whose per-topic `ThreadPage` composer threads replies correctly; the flat view + composer only mount as a graceful fallback for an unresolvable channel after the store EOSEs. Client-only. |
| `c5e26ad` | `soak-fix-sprint-2026-07` | Superseded. Self-heal zone access gate: a just-granted member (e.g. immediately after redeeming a zone invite) could read stale cohorts and get a false "Access Restricted"/"Access Denied" until they clicked again. `zone_access_gate` resolves Granted/Checking/Restricted with a one-shot `refresh()` — re-reads cohorts once, shows a neutral "Checking your access…" interstitial until settled, and only shows the restricted card for anonymous or settled non-members. Used by category.rs + section.rs. Client-only. |
| `4b165a0` | `soak-fix-sprint-2026-07` | Superseded. Fixes transient "disappearing panels": the channel store rendered from cache then reconciled on EOSE, and an empty EOSE (cold/reconnecting relay DO that EOSEs before redelivering its kind-40s) wiped every channel. Now an empty EOSE only clears when nothing is displayed to lose; existing channels are kept (deletions still arrive as kind-5 tombstones). Client-only. |
| `6c52878` | `soak-fix-sprint-2026-07` | Superseded. Follow-up to the editor de-dupe: a user can hold BOTH a zone's generic id and its slug (dual-accept, e.g. `zone4`+`dreamlab`), which showed the zone badge twice and left the hidden generic-id cohort un-removable. `zone_equiv_group` makes the single zone checkbox control the whole group — checked if the user holds any equivalent, unchecking removes all — and read-only badges dedupe by resolved label. Client-only. |
| `cad1fad` | `soak-fix-sprint-2026-07` | Superseded. Admin cohort editor de-dupe: dual-accept `required_cohorts` list both a zone's generic id (`zone2`) and its slug (`minimoonoir`), so the editor showed both as checkboxes. `available_cohorts` now drops the generic id when the slug cohort is also offered — leaving Members, Agent, Minimoonoir, Family, Dreamlab. Non-destructive (editor seeds from each user's own cohorts; a hidden `zone2` on a user who holds it is preserved on save). Client-only. |
| `5b90256` | `soak-fix-sprint-2026-07` | Superseded. Extends the "keep me signed in" opt-in to **signup**: a default-OFF checkbox at the Backup/finish step stores the freshly-generated key in localStorage and stays signed in, with an explicit caveat that it is a personal-use convenience and **not** suitable for organisation / agent collaboration (use a passkey or managed keys). `set_remember_me` now re-persists the in-memory key into the chosen scope, so a mid-session opt-in (signup) actually moves the already-saved key. Client-only. |
| `04e3f37` | `soak-fix-sprint-2026-07` | Superseded. Opt-in **"stay signed in on this device"** for nsec/local-key logins: post-hardening these keys default to sessionStorage (cleared on tab close), forcing chat users to re-paste every visit. Adds `session::set_remember_me` + `AuthStore::set_remember_me` and a default-OFF checkbox with a privacy warning beside both nsec inputs on the login page; checking it upgrades key persistence to durable localStorage (`nostr_bbs_remember=true`). Passkey / NIP-07 unaffected. Client-only. |
| `06754ad` | `soak-fix-sprint-2026-07` | Superseded. Makes pod-worker `is_admin_user` resolve **relay-side admins**: it now checks the relay DB (dreamlab-relay `whitelist.is_admin`, bound as `RELAY_DB` in the overlay wrangler) before its own REPLAY_DB (dreamlab-auth). Without this every admin-gated pod op — the new `/.deprovision` and the pre-existing admin-provision path — 403'd for real admins, since the canonical `is_admin` bit lives only in dreamlab-relay. Pairs with the `RELAY_DB` binding added to `forum-config/deploy/pod-worker.wrangler.toml`. |
| `530ece1` | `soak-fix-sprint-2026-07` | Superseded. Two changes: (1) **pod deprovision** — `POST /pods/{pubkey}/.deprovision` (pod-worker, owner-or-admin, pre-WAC) prefix-deletes a pod's R2 + releases quota, wired best-effort into the client `delete_user_signer` after the relay delete; closes the orphaned-pod gap (relay `user/delete` couldn't reach pod R2). Federation-safe: reaps only this server's R2, a federated pod elsewhere is a no-op. (2) **DM npub tooltip** now opens downward (`InfoTerm below` prop) so its "Learn more →" glossary link no longer overlays the DM recipient input and steals the click. Client + pod-worker; library crates unchanged. |
| `7861d0b` | `soak-fix-sprint-2026-07` | Superseded. Image attach on the new-topic (`section.rs`) and channel (`channel.rs`) composers: both now set `enable_image_upload=true` (parity with thread replies) so the composer renders a real image button. Composer icons disambiguated — markdown-preview toggle → eye, image-attach → photo glyph (was a paperclip). Users had been clicking the rectangle-shaped preview toggle expecting image-attach and getting an empty "Nothing to preview". Client-only; library crates unchanged. |
| `478f163` | `soak-fix-sprint-2026-07` | Superseded. Config-driven section-tile order: a zone's `section_order` (from ZONE_CONFIG) pins primary sections to the top of the zone tile, the rest alphabetical after; Minimoonoir pins `zone2-rants` first (it had sorted last, reading as "vanished"). Client-only `Zone.section_order` + `section_cmp`; relay/auth ignore the field. |
| `5396652` | `soak-fix-sprint-2026-07` | Superseded. Cross-tab sync sweep: extends the notification fix to four more reactive localStorage stores that shared the same multi-client clobber — `read_position` (channel "N new" chips reverting), `mute`, `bookmarks`, `preferences`. Adds one shared `utils::on_cross_tab_storage_write(key, reload)` primitive wired into each `provide_*`. Client-only; library crates unchanged. |
| `186b1b9` | `soak-fix-sprint-2026-07` | Superseded. Cross-tab notification read-state sync: both notification stores (forum + BBS) add a `storage`-event listener that reloads the visible list from localStorage on another tab's write, closing the multi-client clobber where a stale second tab / PWA reverted "mark all read" back to unread. Adds the `StorageEvent` web-sys feature. Client-only; library crates unchanged. |
| `491b1fb` | `soak-fix-sprint-2026-07` | Superseded. Invite zone-grant made race-safe: `grant_zone_cohorts` inverted to ensure-then-merge so a concurrent username-claim insert can no longer clobber the zone cohort for a brand-new invitee. Library crates unchanged (still 1.0.0-beta.6). |
| `3328220` | `soak-fix-sprint-2026-07` | Superseded. Slug/display zone alias applied across the whole UI (category cards, drill-downs, admin badges) — no raw `zone1..zone4` surfaced; ids/tags/cohorts unchanged. Carries the zone-bound invite feature (mint / `/join` landing / redeem-grants-zone) and the `/join` preview `state=active` validity fix. |
| `97eb579` | `main` (1.0.0-beta.6 release) | Superseded. Four library crates published to crates.io; overlay pivoted off the git-SHA pin (version deps). Consolidates the full-stack audit remediation + the generic-zone align. |
| `641832a` | `main` (full-stack audit remediation) | Superseded. Device-key proof-of-possession, dead-code/publish hygiene, NIP-42 hibernation-AUTH fix, relay ban-gate + new-channel + admin-TTL, systemic client on_cleanup leak sweep, exact solid-pod-rs pin, doc currency. |
| `e974bc7` | `main` (media-embed first-view fix + main-interface PWA) | Superseded. |
| `5d56319` | `main` (feedback sprint 2, issues #42/#43/#44) | Superseded. Operator-brandable header/footer wordmark (`BRAND_LABEL`) linking to the forum home via base_href; forums index h1 uses runtime `FORUM_NAME`; Pod Browser endpoint field moved inside the collapsible Solid explainer. |
| `50a3416` | `main` (release 1.0.0-beta.5) | Superseded. Workspace version bump (10 crates → beta.5), CHANGELOG entry, rustdoc-clean, config test-literal repair. |
| `0c1dc57` | `main` (zone-bound BBS PWA, ADR-109) | Superseded. Install-your-zone-as-an-app: gated Settings bake (consent + warning), BBS manifest/SW/icons, one-shot zone-pinned boot, iOS rebind. |
| `020b279` | `main` (hide media URLs) | Superseded. Posted images no longer print the raw Solid pod URL as text — the embed carries a hover "open full" expand icon instead (topic view + chat bubble). |
| `8cea7fd` | `main` (quote-and-append topic replies) | Superseded. Fixes the reply threading so a quote-reply stays in its topic (reply marker → root, quote marker → sibling). Main-forum topic replies get a per-post "Reply" that quotes the message and appends at the bottom (flat, inline quote, notifies the quoted author); retires nested/root-only replying for topics. |
| `03d7515` | `main` (BBS author nyms) | Superseded. BBS resolves message-author display names from kind-0 (board threads, chat, topic list, snippets, DM rows) instead of raw pubkeys. |
| `6668404` | `main` (avatar/media/BBS-sash fixes) | Superseded. kind-0 republish merges (avatar preserved); media served with real MIME (renders + ASCII); BBS sash full-navigates (no 404-on-click). |
| `c9de76` | `main` (photo upload 403 fix) | Superseded. Provision at /pods/{pubkey}/.provision + upload self-heals on 403/404. |
| `1699cce` | `main` (one-deep message replies) | Superseded. Reply button hidden on messages that are themselves replies (channel threading stays one level). |
| `ee6ffb9` | `main` (new-joiner signup fixes + BBS SW) | Superseded. kind-0 retry + zone-access refresh after claim (name + zone landing); SW leaves /bbs/ to the network (fixes BBS 404). |
| `cfad1ad` | `main` (forum→BBS switch sash) | Superseded. Glitchy amber "enter the retro BBS" sash under the forums-index AND zone heroes. |
| `959c30d` | `main` (switch sash, index only) | Superseded. Sash on the /forums index only (missed by single-zone users). |
| `d4165f0` | `main` (per-zone auto-approval) | Superseded. Config-driven `auto_approve` per zone at auth-worker username-claim; minimoonoir opted in (new joiners auto-granted `friends`). |
| `98bdf7b` | `main` (per-zone auto-approval, relay half) | Superseded. Relay-side `auto_approve` (defensive; the functional path is the auth-worker in `d4165f0`). |
| `5875beb` | `main` (BBS redesign, ADR-108) | Superseded. Mobile-first BBS reimagining (T1–T3): sign-in, onboarding, zones/threads, DMs, passkey, search, notifications; MINIMOONOIR branding. |
| `b866108` | `main` (admin create-channel panic fix) | Superseded. Admin channel-creation panic fix atop the relay-pacing/Solid-PUT slice. |
| `3c9fb83` | `main` (relay pacing + Solid PUT) | Superseded. Client send pacing under relay rate limit; PUT media uploads. |
| `5b1e2d8` | `main` (soak-fix sprint + ADR-107) | Superseded. 16 soak fixes, zone-first navigation, dev-auth harness. |
| `3df5498` | `gap-close/2026-07` HEAD + CI fix | Superseded. Removes dev-only `[patch.crates-io]` local path. |
| `6986276` | `gap-close/2026-07` HEAD | Superseded. COM-13 badge, F8 roster tab, governance surfaces. |
| `a149da4` | PR #63 head (v1.0.0-beta.3) | Superseded. BBS control-plane + live Chat/Code + pod-url clarity. |
| `3c16c21` | earlier | Superseded (JSS Solid surface, `solid-pod-rs` 0.5.0-alpha.2). |
| `25ca8a1` | earlier | Superseded. |
