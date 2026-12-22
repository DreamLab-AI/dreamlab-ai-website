#!/usr/bin/env bash
# Decision-record index for docs/adr, checked with the generator that the other
# DreamLab-AI repositories use (DreamLab-AI/stratum scripts/adr-index-gen.js).
#
#   bash scripts/adr-ledger.sh check   # exit 1 when docs/adr/README.md and the records disagree
#   bash scripts/adr-ledger.sh write   # regenerate docs/adr/README.md
#
# The generator is fetched by commit and its SHA-256 is verified before it runs.
# To take a newer one, change both values together. Settings: docs/adr/.ledger.json.
set -euo pipefail

COMMIT=e4a8fd8c0f4d6b5cadfd509d0fa9c740e8f254b8
SHA256=58c4bfcfa5732931c277605875f7c4c58d7622b0a7ff759e38341ed57c30e04c

case "${1:-}" in
  check) flag=--check-index ;;
  write) flag= ;;
  *) echo "usage: bash scripts/adr-ledger.sh check|write" >&2; exit 2 ;;
esac

cd "$(dirname "${BASH_SOURCE[0]}")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL --retry 3 -o "$tmp/adr-index-gen.js" \
  "https://raw.githubusercontent.com/DreamLab-AI/stratum/${COMMIT}/scripts/adr-index-gen.js"
echo "${SHA256}  $tmp/adr-index-gen.js" | sha256sum -c - >&2
node "$tmp/adr-index-gen.js" docs/adr ${flag:+"$flag"}
