// NIP-59 gift-wrap unwrap for the Node operator jobs (scripts/inbox-watch).
//
// The same checks, in the same order, as the forum kit's unwrap_gift_kind
// (nostr-bbs-core gift_wrap.rs) and the site's unwrapVerifiedDm
// (src/lib/nostr.ts); src/lib/__tests__/nip59-conformance.test.ts holds both to
// the kit's vectors (nostr-rust-forum contracts/nip59/v1/). The kit cannot be
// called from here: its wasm bridge exports no unwrap.
import { verifyEvent } from "nostr-tools/pure";
import * as nip44 from "nostr-tools/nip44";

const KIND_GIFT_WRAP = 1059;
const KIND_SEAL = 13;
/** NIP-17 direct message, the only rumor kind a DM reader accepts. */
const KIND_DM_RUMOR = 14;

/** A refused gift wrap; `code` is the corpus's outcome code. Never quotes decrypted bytes. */
export class GiftUnwrapError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "GiftUnwrapError";
    this.code = code;
  }
}

function decryptLayer(payload, sk, peerPk, code) {
  let plaintext;
  try {
    plaintext = nip44.decrypt(payload, nip44.getConversationKey(sk, peerPk));
  } catch {
    throw new GiftUnwrapError(code, code === "wrap-decrypt" ? "gift wrap layer does not decrypt" : "seal layer does not decrypt");
  }
  try {
    const parsed = JSON.parse(plaintext);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    /* fall through */
  }
  throw new GiftUnwrapError("parse", "a decrypted layer is not a JSON event");
}

/**
 * Open a kind-1059 wrap addressed to `sk` as a NIP-17 direct message: the wrap's
 * kind and signature, the seal's kind and signature, the rumor's kind (14), and
 * the rumor's author bound to the seal's signer. No layer is refused for its
 * created_at (NIP-59 back-dates the wrap and the seal). Returns the rumor;
 * throws GiftUnwrapError.
 */
export function unwrapVerified(wrap, sk) {
  if (wrap.kind !== KIND_GIFT_WRAP) throw new GiftUnwrapError("wrap-kind", "not a kind-1059 gift wrap");
  if (!verifyEvent(wrap)) throw new GiftUnwrapError("wrap-signature", "bad gift wrap signature");
  const seal = decryptLayer(wrap.content, sk, wrap.pubkey, "wrap-decrypt");
  if (seal.kind !== KIND_SEAL) throw new GiftUnwrapError("seal-kind", "not a seal");
  if (!verifyEvent(seal)) throw new GiftUnwrapError("seal-signature", "bad seal signature");
  const rumor = decryptLayer(seal.content, sk, seal.pubkey, "seal-decrypt");
  if (rumor.kind !== KIND_DM_RUMOR) throw new GiftUnwrapError("rumor-kind", "rumor is not a kind-14 direct message");
  if (rumor.pubkey !== seal.pubkey) throw new GiftUnwrapError("author-mismatch", "rumor/seal author mismatch");
  if (typeof rumor.content !== "string") throw new GiftUnwrapError("parse", "rumor has no content");
  return rumor;
}
