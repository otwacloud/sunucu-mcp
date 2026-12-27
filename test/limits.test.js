// What one caller may ask of the hosted endpoint (src/http/limits.ts, src/http/index.ts) and the check of ids
// (src/client/http.ts). The API is a small local stand-in.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { assertPlainPath, SunucuClient } = require('../dist/client/http.js');
const { KnownKeys, Slots, Window } = require('../dist/http/limits.js');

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
  const s = new Slots(1);
  assert.deepEqual([s.take('k'), s.take('k'), s.give('k'), s.take('k')], [true, false, undefined, true]);
  const k = new KnownKeys(10, 2);
  k.add('1', 0); k.add('2', 0); k.add('3', 0);
  assert.deepEqual([k.has('1', 1), k.has('3', 1), k.has('3', 11)], [false, true, false]);
});

test('hosted endpoint: commands per request, wrong keys per visitor, good keys go on', async (t) => {
  const asked = [];
  const api = http.createServer((req, res) => {
    asked.push({ url: req.url, caller: req.headers['x-mcp-caller'], secret: req.headers['x-mcp-internal'], key: req.headers.authorization });
    const good = /snc_good/.test(req.headers.authorization || '');
    res.writeHead(good ? 200 : 401, { 'content-type': 'application/json' });
    res.end(JSON.stringify(good ? { kind: 'api_key', scopes: ['account:read'] } : { message: 'refused' }));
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
  assert.equal(asked[0].caller, 'ip:203.0.113.7');
  assert.equal((await post('snc_good1', Array.from({ length: 11 }, (_, i) => list(i)))).status, 400);
  const before = Date.now();
  assert.equal((await post('snc_good1', Array.from({ length: 12_000 }, (_, i) => list(i)))).status, 400);
  assert.ok(Date.now() - before < 2000);

  const codes = [];
  for (let i = 0; i < 25; i++) codes.push((await post(`snc_bad${i}`, list(1))).status);
  assert.equal(codes.filter((c) => c === 401).length, 20);
  assert.equal(codes.at(-1), 429);
  assert.equal((await post('snc_good1', list(1))).status, 200, 'a key in use goes on behind the same address');
  assert.equal((await post('snc_good2', list(1))).status, 429, 'a new key waits');
  assert.equal((await post('snc_good2', list(1), '203.0.113.8')).status, 200, 'another visitor is not touched');
});
