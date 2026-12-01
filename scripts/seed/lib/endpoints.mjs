// Single source of truth for the live worker endpoints used by the seed,
// provisioning and probe scripts (and the tests/ Node probes).
//
// These MUST equal the VITE_*_URL values in .github/workflows/deploy.yml's env
// block (scripts/__tests__/seed-endpoints.test.mjs enforces it). The retired v1
// workers (hosts without `-v2`) still accept writes and silently do nothing
// visible, so never hard-code a worker host in a script: import from here.
//
// Each value can be overridden from the environment (RELAY_URL, AUTH_API_URL,
// POD_API_URL, SEARCH_API_URL, LINK_PREVIEW_API_URL) to aim a script at a
// staging deployment or a local `wrangler dev` instance.

const fromEnv = (name, fallback) => {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : fallback;
};

export const RELAY_URL = fromEnv('RELAY_URL', 'wss://dreamlab-nostr-relay-v2.solitary-paper-764d.workers.dev');
export const AUTH_API_URL = fromEnv('AUTH_API_URL', 'https://dreamlab-auth-api-v2.solitary-paper-764d.workers.dev');
export const POD_API_URL = fromEnv('POD_API_URL', 'https://dreamlab-pod-api-v2.solitary-paper-764d.workers.dev');
export const SEARCH_API_URL = fromEnv('SEARCH_API_URL', 'https://dreamlab-search-api-v2.solitary-paper-764d.workers.dev');
export const LINK_PREVIEW_API_URL = fromEnv('LINK_PREVIEW_API_URL', 'https://dreamlab-link-preview-v2.solitary-paper-764d.workers.dev');

/** HTTP(S) origin of the relay, derived from RELAY_URL (wss -> https, ws -> http). */
export const RELAY_HTTP = RELAY_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
