# Getting Started -- DreamLab Community Forum (Rust Port)

**Last updated:** 2026-12-21 | [Back to Documentation Index](../README.md)

## Dev Environment Setup

```mermaid
graph TD
    subgraph "Prerequisites"
        RUST["Rust toolchain<br/>+ wasm32 target"]
        NODE["Node.js 20+<br/>+ wrangler"]
        TOOLS["trunk, wasm-bindgen-cli,<br/>worker-build, cargo-criterion,<br/>wasm-opt"]
    end

    subgraph "Build Targets"
        FC["forum-client<br/>(trunk serve)"]
        AW["auth-worker<br/>(worker-build)"]
        PW["pod-worker<br/>(worker-build)"]
        PV["preview-worker<br/>(worker-build)"]
        RW["relay-worker<br/>(worker-build)"]
        SW["search-worker<br/>(worker-build)"]
    end

    RUST --> FC
    RUST --> AW
    RUST --> PW
    RUST --> PV
    RUST --> RW
    RUST --> SW
    NODE --> AW
    NODE --> PW
    NODE --> PV
    NODE --> RW
    TOOLS --> FC
    TOOLS --> AW

    style FC fill:#2ecc71,color:#fff
    style AW fill:#e67e22,color:#fff
    style PW fill:#e67e22,color:#fff
    style PV fill:#e67e22,color:#fff
    style RW fill:#e67e22,color:#fff
    style SW fill:#e67e22,color:#fff
```

## Prerequisites

```bash
# Rust toolchain
rustup target add wasm32-unknown-unknown
cargo install trunk wasm-bindgen-cli worker-build cargo-criterion
cargo install wasm-opt --locked

# Node.js 20+ (Tailwind, Playwright, wrangler)
npm install -g wrangler
```

## Clone and Setup

```bash
git clone https://github.com/DreamLab-AI/dreamlab-ai-website.git
cd dreamlab-ai-website
npm ci
npm run dev

# The only Rust in this repository is the overlay:
cd forum-config && cargo test
```

There is no Cargo workspace at the root of this repository. The forum client and the
Workers are built from the kit. For those, clone
[nostr-rust-forum](https://github.com/DreamLab-AI/nostr-rust-forum) at the commit named
in the [compatibility record](../architecture/kit-compatibility-record.md) and run the
`--workspace` commands below there.

## Running the Leptos Dev Server

The `Trunk.toml` is located in the kit, in `crates/nostr-bbs-forum-client/` (not the workspace root) due to the trunk-rs#909 workaround.

```bash
# From nostr-rust-forum/crates/nostr-bbs-forum-client/ (clone the kit; this repo only carries the forum-config overlay)
trunk serve
# Opens at http://localhost:8080, hot-reloads on .rs changes
```

`tailwind.config.js` scans `crates/**/*.rs` for Tailwind utility classes.

## Running Workers Locally

```bash
# Rust Workers (build first)
cd nostr-rust-forum/crates/nostr-bbs-auth-worker && worker-build --dev && wrangler dev
cd nostr-rust-forum/crates/nostr-bbs-pod-worker && worker-build --dev && wrangler dev
cd nostr-rust-forum/crates/nostr-bbs-preview-worker && worker-build --dev && wrangler dev
cd nostr-rust-forum/crates/nostr-bbs-relay-worker && worker-build --dev && wrangler dev
cd nostr-rust-forum/crates/nostr-bbs-search-worker && worker-build --dev && wrangler dev
```

Add `--persist` to `wrangler dev` to keep D1/KV data between restarts.

## Running Tests

In this repository:

```bash
npx vitest run
npm run lint
cd forum-config && cargo test
```

In a clone of the kit:

```bash
# All native tests
cargo test --workspace

# WASM tests
cargo test --workspace --target wasm32-unknown-unknown

# Property-based (increase cases for CI)
PROPTEST_CASES=10000 cargo test -p nostr-bbs-core

# Benchmarks
cargo criterion -p nostr-bbs-core

# Playwright E2E
npx playwright install chromium && npx playwright test

# Linting
cargo clippy --workspace -- -D warnings
cargo fmt --workspace --check
```

## Environment Variables

Main site `.env` (never commit):
```
VITE_AUTH_API_URL=http://localhost:8787
```

Workers use `wrangler.toml` vars for local dev:
```toml
[vars]
RP_ID = "localhost"
EXPECTED_ORIGIN = "http://localhost:8080"
ADMIN_PUBKEYS = "<your-test-pubkey>"
```

## Project Structure

The forum workspace lives upstream in the `nostr-rust-forum` kit (the legacy in-tree `community-forum-rs/` was deleted on 2026-03-12); this repo carries only the `forum-config/` operator overlay.

```mermaid
graph TD
    subgraph "nostr-rust-forum/ (kit)"
        CARGO["Cargo.toml<br/>(workspace root)"]

        subgraph "crates/"
            NC["nostr-bbs-core/<br/>event, keys, nip44, nip98,<br/>gift_wrap, calendar, groups"]
            FC["nostr-bbs-forum-client/<br/>app, auth, pages, components,<br/>dm, relay, utils<br/><em>Trunk.toml is here</em>"]
            AW["nostr-bbs-auth-worker/<br/>auth, webauthn, pod, admin,<br/>governance_api, invites"]
            PW["nostr-bbs-pod-worker/<br/>acl, container, patch, quota,<br/>provision, payments, webid"]
            PV["nostr-bbs-preview-worker/<br/>lib (OG + oEmbed, SSRF guard)"]
            RW["nostr-bbs-relay-worker/<br/>relay_do, nip11, whitelist,<br/>trust, zone_config"]
            SW["nostr-bbs-search-worker/<br/>lib, store (RVF), embed, auth"]
        end

        subgraph "tests/"
            IT["tests/ (workspace integration)"]
            E2E["e2e-forum-test.mjs / e2e-smoke-test.mjs"]
        end
    end

    style NC fill:#3498db,color:#fff
    style FC fill:#2ecc71,color:#fff
    style AW fill:#e67e22,color:#fff
    style PW fill:#e67e22,color:#fff
    style PV fill:#e67e22,color:#fff
    style RW fill:#e67e22,color:#fff
    style SW fill:#e67e22,color:#fff
```

### Crate Summary

| Crate | Purpose | Modules | Target |
|-------|---------|---------|--------|
| `nostr-bbs-core` | Shared protocol primitives | `event`, `keys`, `nip44`, `nip98`, `gift_wrap`, `types`, `wasm_bridge` | wasm32 + native |
| `nostr-bbs-forum-client` | Leptos CSR browser app | `app`, `auth`, `pages`, `components`, `admin`, `dm`, `relay`, `utils` | wasm32 (trunk) |
| `nostr-bbs-auth-worker` | WebAuthn + NIP-98 + pod provisioning | `auth`, `webauthn`, `pod` | CF Worker |
| `nostr-bbs-pod-worker` | Solid pod storage + WAC ACL | `acl`, `auth` | CF Worker |
| `nostr-bbs-preview-worker` | OG metadata + oEmbed | `lib` | CF Worker |
| `nostr-bbs-relay-worker` | NIP-01 WebSocket relay + D1 storage | `relay_do`, `nip11`, `whitelist`, `auth` | CF Worker |
| `nostr-bbs-search-worker` | RVF WASM vector search + R2 persistence | `lib` | CF Worker |

### Key Dependencies

| Dependency | Version | Purpose |
|------------|---------|---------|
| `leptos` | 0.7 | Reactive UI framework |
| `nostr` / `nostr-sdk` | 0.44 | Nostr protocol types and relay client |
| `worker` | 0.7 | Cloudflare Workers Rust bindings |
| `k256` | 0.13 | secp256k1 elliptic curve operations |
| `chacha20poly1305` | 0.10 | NIP-44 AEAD encryption |
| `passkey` | latest | WebAuthn/FIDO2 ceremony handling |

## Common Tasks

All of these are changes to the kit, not to this repository.

**Add a page**: Create `crates/nostr-bbs-forum-client/src/pages/my_page.rs`, add route in `app.rs`.

**Add event kind**: Add variant to `nostr_bbs_core::event::EventKind`, add tests, run `cargo test -p nostr-bbs-core`.

**Test crypto**: `PROPTEST_CASES=10000 cargo test -p nostr-bbs-core nip44 && cargo criterion -p nostr-bbs-core`.

**Add a relay endpoint**: Add handler in `crates/nostr-bbs-relay-worker/src/whitelist.rs` or create a new module, wire route in `lib.rs`.

## Related Documents

- [Documentation Index](../README.md)
- [Rust Style Guide](RUST_STYLE_GUIDE.md)
- [DDD Overview](../ddd/README.md)
- [ADR Index](../adr/README.md)
