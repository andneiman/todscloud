// The Cloud's two secrets:
//   app key  - the app sends it to sync; it also signs task links (api/share).
//   AI key   - the secret part of the assistant connector address, /api/mcp/<AI key>.
// Nobody has to make them by hand. A new Cloud has none until tods.to/setup claims it
// (POST /api/claim with a one-time code made in the browser): the Cloud then creates
// both keys itself, stores them, and hands back the connection link. First claim wins.
// APP_TOKEN / MCP_TOKEN in the Vercel settings still work and take priority, so older
// Clouds keep their keys, and an owner can always set new ones there.
import { randomBytes, createHash } from 'node:crypto';
import { loadKeys, saveKeysOnce } from './store.js';
import { tokenOk } from './auth.js';

const hash = (s) => createHash('sha256').update(String(s)).digest('hex');
const newKey = () => randomBytes(24).toString('base64url');

let cached = null; // stored keys never change once written, so one read per instance is enough

export async function getKeys() {
  if (process.env.APP_TOKEN) return { app: process.env.APP_TOKEN, mcp: process.env.MCP_TOKEN || null, source: 'env' };
  if (cached) return cached;
  const k = await loadKeys();
  if (!k) return null;
  cached = { app: k.app, mcp: k.mcp, source: 'stored' };
  return cached;
}

// -> { app, mcp } for the owner of `code`, or null when the Cloud already belongs to someone else.
export async function claim(code) {
  if (process.env.APP_TOKEN) return null;
  const stored = (await loadKeys()) ?? await saveKeysOnce({ app: newKey(), mcp: newKey(), claim: hash(code), claimedAt: Date.now() });
  if (!stored || !tokenOk(hash(code), stored.claim)) return null;
  cached = { app: stored.app, mcp: stored.mcp, source: 'stored' };
  return { app: stored.app, mcp: stored.mcp };
}
