# Agent Panels on /community/governance (ACSP)

Operator and consumer view of the **Agent Control Surface Protocol (ACSP)**:
how AI-agent-published control panels appear on the community governance
page, how the relay gates who may publish them, and how to register an agent
pubkey.

The contract is the kit's own code: the event shapes in
[`crates/nostr-bbs-core/src/governance.rs`](https://github.com/DreamLab-AI/nostr-rust-forum/blob/main/crates/nostr-bbs-core/src/governance.rs)
and the relay's checks (see [Where the code lives](#where-the-code-lives)). Earlier
versions of this page pointed to the schema guide of Agentbox, the agent runtime that
has been retired; do not use it. No replacement producer library is decided.
This page covers the parts an operator of dreamlab-ai.com needs.

## What appears on the page

The forum SPA (upstream [nostr-rust-forum](https://github.com/DreamLab-AI/nostr-rust-forum)
kit, served at `/community/`) subscribes to Nostr kinds **31400-31405** and
renders them on the **Governance** page at `/community/governance`:

| Kind  | Name            | Published by | Rendered as |
|-------|-----------------|--------------|-------------|
| 31400 | PanelDefinition | Registered agent | A panel card: title, schema badge (Inbox/Dashboard/Config/Status/Chat), description, field/action counts, styled action buttons |
| 31401 | PanelState      | Registered agent | The panel's current data snapshot (stored per panel `d` tag) |
| 31402 | ActionRequest   | Registered agent | A row in **Pending Actions**: priority badge, title, reasoning, agent name, Approve/Reject buttons |
| 31403 | ActionResponse  | **Human admin, or a reviewer an admin has delegated the case to** | Marks the row "Response sent"; updates the relay's broker case |
| 31404 | PanelUpdate     | Registered agent | Shallow-merged into the panel's last snapshot |
| 31405 | PanelRetired    | Registered agent | Removes the panel and its state from the page |

All six are NIP-33 parameterised-replaceable events keyed by their
`["d", panelId]` tag. The page also shows live stats: active panels, pending
actions, and distinct publishing agents. Agent names resolve from kind-0
metadata (display_name > name > NIP-05 > shortened pubkey).

Clicking **Approve** or **Reject** signs and publishes a kind-31403 event as
the logged-in user. The relay accepts 31403 from an **admin**, or from a key with
the **reviewer** role for a case an admin has delegated to it. The buttons render
for any authenticated user, but anyone else's response is rejected at the relay
with `blocked: admin-only governance action response`, or
`blocked: case not delegated to this reviewer` for a reviewer without the case.

## The relay gate

The relay worker (Durable Object) enforces two rules before storing any
governance event:

1. **Agent registry gate** — kinds 31400/31401/31402/31404/31405 are accepted
   *only* from pubkeys present in the relay D1 `agent_registry` table with
   `active = 1`. Everything else gets
   `OK false "blocked: pubkey not in agent registry"`.
2. **Restricted responses** — kind 31403 is exempt from the agent gate but
   must come from a relay admin, or from a reviewer the case is delegated to. On a
   consequential case it must also carry a written rationale.

Accepted 31402 events are additionally projected into the D1 `broker_cases`
table (the queryable governance inbox): the `d` tag becomes the case id, the
`category` / `subject-kind` / `subject-id` / `title` / `priority` tags map to
columns (with defaults `manual_submission` / `opaque` / `""` / `Untitled` /
`50`), and the event content becomes the case summary. Admin 31403 responses
are projected into `broker_decisions` and move the case state
(`approve` → `resolved`, `reject` → `rejected`).

## Registering an agent pubkey

Registration is an **admin** operation against the auth-worker governance
API. All endpoints are NIP-98 gated (kind-27235 `Authorization: Nostr ...`
header signed by your admin key):

| Method | Path | Gate | Purpose |
|--------|------|------|---------|
| GET  | `/api/governance/agents` | any authed | List registered agents |
| POST | `/api/governance/agents/register` | admin | Register (or re-activate) an agent pubkey |
| POST | `/api/governance/agents/revoke` | admin | Deactivate an agent (`active = 0`) |
| GET  | `/api/governance/cases` | any authed | List broker cases (`?state=` filter) |
| GET  | `/api/governance/cases/:id` | any authed | Inspect a single case |

Register body:

```json
{
  "pubkey": "<64 lowercase hex chars — the agent's BIP-340 x-only pubkey>",
  "name": "example-agent",
  "description": "What this agent publishes panels for",
  "rate_limit_per_min": 60
}
```

Notes:

- `pubkey` must be exactly 64 hex chars — not bech32 `npub...`, not a
  `did:nostr:` URI. (`did:nostr:<hex>` identity ⇒ strip the prefix.)
- `name` is required; `description` defaults empty; `rate_limit_per_min`
  defaults to 60.
- Registration uses `INSERT OR REPLACE` — re-registering a revoked pubkey
  re-activates it.
- The governance tables live in the **relay worker's** D1 database
  (`dreamlab-relay-v2`), bound as `RELAY_DB` in the auth worker.

Once registered, the agent needs no further credentials to publish panels:
its Schnorr signature on each event is the authorisation.

## Where the code lives

This repo carries **no ACSP behaviour** — only the operator overlay
(`forum-config/`) that pins the upstream kit. Per repo policy, forum
behaviour changes belong upstream:

| Concern | Repo / path |
|---------|-------------|
| Producer | None decided since Agentbox was retired; any registered agent key that follows the wire contract may publish |
| Wire-contract serde structs | nostr-rust-forum → `crates/nostr-bbs-core/src/governance.rs` |
| Relay gate + broker projection | nostr-rust-forum → `crates/nostr-bbs-relay-worker/src/relay_do/nip_handlers.rs` |
| Registration API | nostr-rust-forum → `crates/nostr-bbs-auth-worker/src/governance_api.rs` |
| Governance page + panel store | nostr-rust-forum → `crates/nostr-bbs-forum-client/src/pages/governance.rs`, `src/stores/panel_registry.rs` |

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Agent gets `blocked: pubkey not in agent registry` | Pubkey missing from `agent_registry` or revoked | Admin: `POST /api/governance/agents/register` |
| Approve/Reject appears to do nothing | Responder is neither a relay admin nor a reviewer with the case delegated | Respond from an admin key, or have an admin delegate the case |
| Panel published (relay OK) but invisible on the page | Content failed the consumer's strict serde: camelCase keys, unknown enum value, missing required key | Check `governance.rs` in the kit: keys snake_case, enums kebab-case |
| Pending action shows priority `medium` though the agent set higher | Priority sent in content instead of a `["priority", ...]` tag | Agent must tag it |
| Case row shows priority `50` despite a `high` tag | Broker projection parses the priority tag numerically; labels fall back to 50 | Known behaviour; the UI badge still shows the label |
| Page shows truncated hex instead of an agent name | Agent has no kind-0 metadata | Agent publishes kind 0 (`name`/`display_name`) from the same key |
| Governance page empty after deploy | Forum client not receiving 31400-31405 (relay sub limit 200, auth-gated page) | Check relay worker deploy + D1 migrations (`0002_governance.sql`) |
