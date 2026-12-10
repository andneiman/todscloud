// POST /api/claim  { code }  ->  { token, mcp }
// Called once by tods.to/setup right after the Cloud is deployed. `code` is a random one-time code
// made in the browser. The first code wins: the Cloud creates its own app key and AI key
// (lib/keys.js) and returns them to that code only. The same code can ask again later, for
// example if the setup page was closed; any other code gets 409.
import { claim } from '../lib/keys.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = {}; } }
  const code = String(body?.code || '');
  if (code.length < 32 || code.length > 200) return res.status(400).json({ error: 'bad code' });
  let keys;
  try {
    keys = await claim(code);
  } catch (e) {
    return res.status(503).json({ error: 'storage', message: 'The Cloud has no storage connected yet.' });
  }
  if (!keys) return res.status(409).json({ error: 'claimed', message: 'This Cloud already belongs to someone.' });
  return res.status(200).json({ token: keys.app, mcp: keys.mcp ? `api/mcp/${keys.mcp}` : null });
}
