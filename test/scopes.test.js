// Listing only the tools a key can use, and the hosted endpoint's credential check. Runs against the built dist;
// the API is never reached (fetch is replaced).
const test = require('node:test');
const assert = require('node:assert/strict');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { InMemoryTransport } = require('@modelcontextprotocol/sdk/inMemory.js');
const { createServer } = require('../dist/server.js');
const { TOOL_ANNOTATIONS } = require('../dist/tools/_annotations.js');
const { TOOL_SCOPES } = require('../dist/tools/_scopes.js');
const { toolAllowed } = require('../dist/tools/_wrap.js');
const { whoami, WhoamiCache } = require('../dist/util/whoami.js');
const { isOwnNetwork } = require('../dist/http/rejections.js');

let reply = { ok: true };
let requests = [];
let respond = null;
const realFetch = global.fetch;
test.beforeEach(() => {
  reply = { ok: true };
  requests = [];
  respond = null;
  global.fetch = async (url, init) => {
    requests.push({ url: String(url), method: (init && init.method) || 'GET' });
    if (respond) return respond(String(url), init);
    return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } });
  };
});
test.after(() => { global.fetch = realFetch; });

async function connect(scopes) {
  const server = createServer({ apiKey: 'snc_test', apiBase: 'https://api.invalid' }, { transport: 'stdio', scopes });
  const client = new Client({ name: 'test', version: '0.0.0' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

test('every tool has a scope entry, generated from the API', () => {
  assert.deepEqual(Object.keys(TOOL_SCOPES).sort(), Object.keys(TOOL_ANNOTATIONS).sort());
  assert.deepEqual([...TOOL_SCOPES.sunucu_list_servers], ['servers:read']);
});

test('a read-only key is shown only the tools it can use', async () => {
  const granted = ['account:read', 'servers:read', 'billing:read'];
  const client = await connect(granted);
  const names = (await client.listTools()).tools.map((t) => t.name);
  assert.ok(names.includes('sunucu_list_servers'));
  assert.ok(!names.includes('sunucu_terminate_server'), 'needs servers:destroy');
  assert.ok(!names.includes('sunucu_list_hosting'), 'needs hosting:read');
  for (const n of names) assert.ok(toolAllowed(n, granted), n);
});

test('a hidden tool cannot be called either', async () => {
  const client = await connect(['account:read']);
  const r = await client.callTool({ name: 'sunucu_terminate_server', arguments: { id: 's1', confirm: true } }).catch((e) => ({ isError: true, content: [{ text: String(e.message) }] }));
  assert.equal(r.isError, true);
  assert.equal(requests.length, 0);
});

test('the wildcard scope, or unknown scopes, show every tool', async () => {
  const all = Object.keys(TOOL_ANNOTATIONS).length;
  assert.equal((await (await connect(['*'])).listTools()).tools.length, all);
  assert.equal((await (await connect(null)).listTools()).tools.length, all);
});

test('whoami: good, refused and unreachable credentials', async () => {
  respond = () => new Response(JSON.stringify({ kind: 'oauth', scopes: ['servers:read'] }), { status: 200 });
  assert.deepEqual(await whoami('https://api.invalid', 'snc_at_x', 'ua'), { status: 'ok', scopes: ['servers:read'], kind: 'oauth' });
  respond = () => new Response(JSON.stringify({ message: 'OAuth access token is invalid, expired, or revoked.' }), { status: 401 });
  assert.deepEqual(await whoami('https://api.invalid', 'snc_at_x', 'ua'), { status: 'invalid', message: 'OAuth access token is invalid, expired, or revoked.' });
  respond = () => new Response('bad gateway', { status: 502 });
  assert.deepEqual(await whoami('https://api.invalid', 'snc_at_x', 'ua'), { status: 'unavailable' });
  respond = () => { throw new Error('ECONNREFUSED'); };
  assert.deepEqual(await whoami('https://api.invalid', 'snc_at_x', 'ua'), { status: 'unavailable' });
});

test('whoami cache keeps answers briefly and never an outage', () => {
  const c = new WhoamiCache(50, 50);
  c.set('a', { status: 'ok', scopes: [], kind: 'api_key' });
  c.set('b', { status: 'unavailable' });
  assert.equal(c.get('a').status, 'ok');
  assert.equal(c.get('b'), undefined);
});

test('our own networks are not counted as refused customers', () => {
  const mine = ['10.20.', '192.0.2.'];
  assert.ok(isOwnNetwork('10.20.0.11', [...mine, '127.']));
  assert.ok(isOwnNetwork('192.0.2.150', mine));
  assert.ok(isOwnNetwork('127.0.0.1'), 'loopback is always ours');
  assert.ok(!isOwnNetwork('198.51.100.4', mine));
  assert.ok(!isOwnNetwork('10.2.0.1', mine));
});
