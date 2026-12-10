// A new Cloud with no keys in its settings: tods.to/setup claims it, the Cloud makes its own keys.
// Runs on a local file, or on Postgres when DATABASE_URL is set (then it starts from an empty meta 'keys').
import fs from 'node:fs';
delete process.env.APP_TOKEN; delete process.env.MCP_TOKEN;
process.env.TODS_LOCAL_FILE ??= '/tmp/tods-claim-test.json';
for (const f of [process.env.TODS_LOCAL_FILE, process.env.TODS_LOCAL_FILE + '.keys']) fs.rmSync(f, { force: true });
if (process.env.DATABASE_URL) {
  const pg = (await import('pg')).default; const c = new pg.Client(process.env.DATABASE_URL); await c.connect();
  await c.query(`create table if not exists meta (key text primary key, value jsonb not null); delete from meta where key = 'keys'`); await c.end();
}
const claimH = (await import('../api/claim.js')).default;
const sync = (await import('../api/sync.js')).default;
const mcp = (await import('../api/mcp/[token].js')).default;
const version = (await import('../api/version.js')).default;
const { backend } = await import('../lib/store.js');
const call = (h, req) => new Promise((r) => { const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(j) { r({ c: this.c, j }); }, send(j) { r({ c: this.c, j }); }, end() { r({ c: this.c }); } }; h({ headers: {}, query: {}, ...req }, res); });
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) process.exitCode = 1; };
console.log('backend', backend);

const A = 'a'.repeat(40), B = 'b'.repeat(40);
let r = await call(version, { method: 'GET' });
ok(r.j.claimed === false, 'new Cloud is unclaimed');
r = await call(sync, { method: 'POST', headers: { authorization: 'Bearer anything' }, body: {} });
ok(r.c === 401, 'unclaimed Cloud refuses sync');
r = await call(claimH, { method: 'POST', body: { code: 'short' } });
ok(r.c === 400, 'short code refused');

const [x, y] = await Promise.all([call(claimH, { method: 'POST', body: { code: A } }), call(claimH, { method: 'POST', body: { code: B } })]);
ok([x.c, y.c].sort().join() === '200,409', 'two claims at once: exactly one wins');
const [win, winCode] = x.c === 200 ? [x, A] : [y, B];
const loseCode = winCode === A ? B : A;
const { token, mcp: mcpPath } = win.j;
ok(token.length >= 30 && /^api\/mcp\/[\w-]{30,}$/.test(mcpPath), 'keys created by the Cloud');

r = await call(claimH, { method: 'POST', body: JSON.stringify({ code: winCode }) });
ok(r.c === 200 && r.j.token === token && r.j.mcp === mcpPath, 'same code gets the same keys again');
r = await call(claimH, { method: 'POST', body: { code: loseCode } });
ok(r.c === 409, 'another code is refused afterwards');

r = await call(version, { method: 'GET' });
ok(r.j.claimed === true && r.j.version, 'version shows claimed');
r = await call(sync, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: { cursor: 0, changes: [] } });
ok(r.c === 200 && r.j.mcp === mcpPath, 'app syncs with the new key and gets the AI link');
r = await call(sync, { method: 'POST', headers: { authorization: 'Bearer wrong' }, body: {} });
ok(r.c === 401, 'wrong app key refused');
r = await call(mcp, { method: 'POST', query: { token: mcpPath.split('/').pop() }, body: { jsonrpc: '2.0', id: 1, method: 'ping' } });
ok(r.c === 200, 'AI connector works with the new AI key');
r = await call(mcp, { method: 'POST', query: { token: 'nope' }, body: { jsonrpc: '2.0', id: 1, method: 'ping' } });
ok(r.c === 404, 'wrong AI key refused');

// Keys set in the Vercel settings win, and such a Cloud cannot be claimed.
process.env.APP_TOKEN = 'env-app'; process.env.MCP_TOKEN = 'env-mcp';
r = await call(claimH, { method: 'POST', body: { code: winCode } });
ok(r.c === 409, 'Cloud with keys in settings cannot be claimed');
r = await call(sync, { method: 'POST', headers: { authorization: 'Bearer env-app' }, body: { cursor: 0, changes: [] } });
ok(r.c === 200 && r.j.mcp === 'api/mcp/env-mcp', 'keys from settings take priority');
process.exit(process.exitCode || 0);
