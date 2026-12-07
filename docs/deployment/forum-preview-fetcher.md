# Forum link previews: the VPS fetcher

The preview Worker (`dreamlab-link-preview`) builds link cards for forum posts, including links in older private-thread posts. Many sites refuse or degrade requests from Cloudflare Worker egress. For those, the Worker asks a small fetcher running on DreamLab's VPS, which fetches the page from an ordinary public IP and returns text-only metadata.

This is a fix for this forum. It adds no billed Cloudflare infrastructure. The fetcher comes from the kit as an optional crate, `nostr-bbs-preview-fetcher` (nostr-rust-forum PR #179). Kits without this problem don't deploy it.

## Path

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as preview Worker
    participant R as DreamLab relay
    participant F as VPS fetcher
    B->>W: card for URL
    W->>R: kind 1059 (kind-14 request), to the fetcher key
    R-->>F: delivered on its authenticated subscription
    F->>F: fetch the public page (checked, pinned address)
    F->>R: kind 1059 (kind-14 reply), to the Worker key
    R-->>W: reply
    W-->>B: card (text fields)
```

Both sides talk only to the public relay, `wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev`. The fetcher keeps one outbound connection open and never listens on a port.

## Contract

| | Content (kind-14 rumor inside a NIP-59 gift wrap) |
|---|---|
| Request (Worker → fetcher) | `{"v":1,"id":"<64 lower-case hex>","url":"<absolute URL>","deadline":<unix seconds>}` |
| Reply (fetcher → Worker) | `{"v":1,"id":"…","status":"ok" or "error","title":…,"description":…,"site_name":…}`, with `null` for anything missing |

The fetcher drops a request without replying when:
- the seal is not signed by the pinned Worker key;
- the deadline has passed or is more than 60 s ahead;
- the id repeats;
- the body has unknown fields.

Replies are wrapped to the Worker key only. They carry no image, HTML or URL fields; rich cards for allow-listed sites stay in the Worker.

## Service keys (public)

| Role | Public key (hex) |
|---|---|
| preview Worker | `9f90417c121697a19cc9193c7f56690db45f27e6c0a20365b30b11115cb4b5e8` |
| VPS fetcher | `c544f1ef14833001572cffb1bb0ad20fa6082a4c629c02c14c8c389d92bf3128` |

Both are configured as recipients on the relay, which accepts kind 1059 only for whitelisted recipients and serves it only after NIP-42 AUTH. Neither key is a forum member or admin key.

## What the fetcher will reach

- **URLs:** `http` and `https` on their default ports, with no credentials and at most 2 KiB long.
- **IPv4 addresses:** every resolved address must be public. Private, CGNAT, link-local, test and reserved blocks are refused.
- **IPv6 addresses:** only global unicast `2000::/3`, minus `2001::/23`, `2001:db8::/32`, `2002::/16` and `3fff::/20`. IPv4-mapped, NAT64 and other translation forms are refused wholesale.
- **How the checks apply:** they run again on every redirect (at most 3), and the connection goes only to the addresses that passed, with proxies disabled.
- **Limits:** at most 512 KiB and 8 s per fetch, and `text/html` only. Titles, descriptions and site names are cleaned of markup and invisible characters, and capped in length.

On the host it runs as a hardened systemd service (dynamic user, read-only system, a syscall filter, and kernel-level denial of internal address ranges). Host details are kept in the private infrastructure notes.

## Owners

- **Preview Worker, protocol, relay keys:** the forum lead.
- **VPS fetcher and its deployment:** the infrastructure session.
- **Browser acceptance and announcements:** the operator.
