// Public, no secrets: which server version runs here (the app and the updater compare it
// with the latest release in the todscloud repository), and whether the Cloud has an owner yet
// (tods.to/setup waits for a fresh Cloud to answer before it claims it).
import { SERVER_VERSION, MIN_APP_BUILD } from '../lib/version.js';
import { getKeys } from '../lib/keys.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  let claimed = null;
  try { claimed = !!(await getKeys()); } catch {}
  res.status(200).json({ name: 'tods-server', version: SERVER_VERSION, minAppBuild: MIN_APP_BUILD, claimed });
}
