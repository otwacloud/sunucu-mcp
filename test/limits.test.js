// What one caller may ask of the hosted endpoint (src/http/limits.ts, src/http/index.ts) and the check of ids
// (src/client/http.ts). The API is a small local stand-in.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { assertPlainPath, SunucuClient } = require('../dist/client/http.js');
const { KnownKeys, Slots, Window, WrongKeys } = require('../dist/http/limits.js');

test('an id that would change the address is refused before anything is sent', async () => {
  const id = '11111111-1111-4111-8111-111111111111';
  for (const bad of ['..', '.', '', ' ', '../x', 'a/b', 'a\\b', 'a\nb']) {
    assert.throws(() => assertPlainPath(`/v1/vps/${id}/addons/${encodeURIComponent(bad)}`), /not a valid id/, JSON.stringify(bad));
  }
  assert.throws(() => assertPlainPath('/v1/domains/%2e%2e/renew'), /not a valid id/);
  assertPlainPath(`/v1/vps/${id}/ips/203.0.113.4/ptr?path=${encodeURIComponent('/a/../b')}`);
  const real = global.fetch;
  let sent = 0;
  global.fetch = async () => { sent += 1; return new Response('{}'); };
  try {
    await assert.rejects(new SunucuClient({ apiKey: 'snc_x', apiBase: 'https://api.test' }).request(`/v1/vps/${id}/addons/..`, { method: 'DELETE' }));
  } finally { global.fetch = real; }
  assert.equal(sent, 0);
});

test('counters: a window ends, a place is given back, a known key is forgotten after its time', () => {
  const w = new Window(2, 1000);
  assert.deepEqual([w.hit('a', 0), w.hit('a', 1), w.full('a', 2), w.hit('a', 3), w.full('b', 3), w.hit('a', 1001)], [true, true, true, false, false, true]);
  assert.deepEqual([w.hit('c', 0, 2), w.hit('c', 0, 1)], [true, false]);
  const s = new Slots(1);
  assert.deepEqual([s.take('k'), s.take('k'), s.give('k'), s.take('k')], [true, false, undefined, true]);
  const k = new KnownKeys(10, 2);
  k.add('1', 0); k.add('2', 0); k.add('3', 0);
  assert.deepEqual([k.has('1', 1), k.has('3', 1), k.has('3', 11)], [false, true, false]);
});

test('wrong keys: one again and again counts once, a crowd leaves a gap for others', () => {
  const w = new WrongKeys(3, 1);
  for (let i = 0; i < 100; i++) w.count('v', 'same', 0);
  assert.equal(w.mayAsk('v', 0), true);
  w.count('v', 'b', 0); w.count('v', 'c', 0);
  assert.deepEqual([w.mayAsk('v', 1), w.mayAsk('v', 2), w.mayAsk('other', 2), w.mayAsk('v', 1500)], [true, false, true, true]);
});

test('hosted endpoint: commands per request, wrong keys per visitor, good keys go on', async (t) => {
  const asked = [];
  const api = http.createServer((req, res) => {
    asked.push({ url: req.url, caller: req.headers['x-mcp-caller'], secret: req.headers['x-mcp-internal'], key: req.headers.authorization });
    const good = /snc_good/.test(req.headers.authorization || '');
    res.writeHead(good ? 200 : 401, { 'content-type': 'application/json' });
    res.end(JSON.stringify(good ? { kind: 'api_key', scopes: ['account:read'], ...(/snc_good_/.test(req.headers.authorization) ? { account: 'a1' } : {}) } : { message: 'refused' }));
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  const port = 20000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, [path.join(__dirname, '../dist/http/index.js')], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', SUNUCU_API_CALL_BASE: `http://127.0.0.1:${api.address().port}/api`, SUNUCU_API_INTERNAL: `http://127.0.0.1:${api.address().port}/api`, MCP_INTERNAL_SECRET: 'test-secret' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => { child.kill('SIGKILL'); api.close(); api.closeAllConnections(); });
  await new Promise((r) => child.stdout.once('data', r));
  const post = (key, body, ip = '203.0.113.7') => fetch(`http://127.0.0.1:${port}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${key}`, 'x-real-ip': ip },
    body: JSON.stringify(body),
  });
  const list = (id) => ({ jsonrpc: '2.0', id, method: 'tools/list', params: {} });

  assert.equal((await post('snc_good1', list(1))).status, 200);
  assert.equal(asked[0].secret, 'test-secret');
  assert.match(asked[0].caller, /^key:[0-9a-f]{64}$/);
  assert.equal((await post('snc_good1', Array.from({ length: 11 }, (_, i) => list(i)))).status, 400);
  const before = Date.now();
  assert.equal((await post('snc_good1', Array.from({ length: 12_000 }, (_, i) => list(i)))).status, 400);
  assert.ok(Date.now() - before < 2000);

  const codes = [];
  for (let i = 0; i < 25; i++) codes.push((await post(`snc_bad${i}`, list(1))).status);
  assert.deepEqual([...new Set(codes)], [401]);
  assert.equal((await post('snc_good2', list(1))).status, 200, 'a new key gets in behind the same address');

  // Ten commands in one request are ten: 240 a minute, and 600 for all keys of one account.
  const ten = Array.from({ length: 10 }, (_, i) => ({ jsonrpc: '2.0', id: i, method: 'ping' }));
  const times = async (key, n) => { const out = []; for (let i = 0; i < n; i++) out.push((await post(key, ten)).status); return out; };
  assert.deepEqual((await times('snc_good_a', 25)).filter((c) => c === 429).length, 1);
  assert.deepEqual((await times('snc_good_b', 24)).filter((c) => c === 429).length, 0);
  assert.ok((await times('snc_good_c', 24)).includes(429), 'a third key of the same account');
});
