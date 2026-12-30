import { readFileSync } from 'node:fs';
import { finalizeEvent, getPublicKey } from 'nostr-tools/pure';
import { RELAY_URL } from './lib/endpoints.mjs';
import { requiredSettingOrExit } from '../lib/required-setting.mjs';
// AGENTBOX_ENV names the env file holding JUNKIEJARVIS_PRIVKEY_HEX.
// Paths are required settings, not Agentbox defaults: Agentbox has been
// retired as the agent runtime, and where this is run from is undecided
// (docs/deployment/README.md, "Operator-host jobs"). Exit 2 when one is unset.
const RELAY_WS = RELAY_URL;
const env = readFileSync(requiredSettingOrExit('provision-junkiejarvis-relay', 'AGENTBOX_ENV', 'env file holding JUNKIEJARVIS_PRIVKEY_HEX'), 'utf8');
const sk = Uint8Array.from(Buffer.from(env.match(/^JUNKIEJARVIS_PRIVKEY_HEX=([0-9a-f]{64})/m)[1], 'hex'));
const now = () => Math.floor(Date.now() / 1000);
const kind0 = finalizeEvent({ kind: 0, created_at: now(), tags: [], content: JSON.stringify({
  name: 'junkiejarvis',
  display_name: 'JunkieJarvis',
  about: 'DreamLab forum agent. DM me or @junkiejarvis in any section to organise calendar events, check venue availability, or ask anything. Brisk, professional, always on.',
  bot: true,
}) }, sk);
await new Promise((resolve, reject) => {
  const ws = new WebSocket(RELAY_WS);
  setTimeout(() => reject(new Error('timeout')), 15000);
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d[0] === 'AUTH') { ws.send(JSON.stringify(['AUTH', finalizeEvent({ kind: 22242, created_at: now(), tags: [['relay', RELAY_WS], ['challenge', d[1]]], content: '' }, sk)])); setTimeout(() => ws.send(JSON.stringify(['EVENT', kind0])), 600); }
    else if (d[0] === 'OK') { console.log('kind-0 junkiejarvis:', d[2] ? 'ACCEPTED' : 'REJECTED ' + (d[3] || '')); ws.close(); resolve(); }
  };
});
console.log('pubkey:', getPublicKey(sk));
