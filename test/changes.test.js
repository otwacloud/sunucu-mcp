// What a person is asked before a change, and that a repeated order keeps its number. The API is never reached.
const test = require('node:test');
const assert = require('node:assert/strict');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { InMemoryTransport } = require('@modelcontextprotocol/sdk/inMemory.js');
const { createServer } = require('../dist/server.js');
const { TOOL_ANNOTATIONS, SECRET_TOOLS } = require('../dist/tools/_annotations.js');
const { questionFor, needsPerson } = require('../dist/tools/_wrap.js');
const { orderNumber } = require('../dist/util/order-number.js');

const NAMESERVERS = 'sunucu_update_domain', CRON = 'sunucu_hosting_set_cron', ID = '00000000-0000-4000-8000-000000000001';
let requests = [];
const realFetch = global.fetch;
test.beforeEach(() => {
  requests = [];
  global.fetch = async (url, init) => {
    requests.push({ url: String(url), method: init.method, headers: init.headers, body: init.body });
    return new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } });
  };
});
test.after(() => { global.fetch = realFetch; });
async function connect() {
  const server = createServer({ apiKey: 'k', apiBase: 'https://api.invalid' }, { transport: 'http' });
  const client = new Client({ name: 'test', version: '0.0.0' }, { capabilities: {} });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

test('every tool that changes something needs confirm: true, and the API never sees the flag', async () => {
  const client = await connect();
  const { tools } = await client.listTools();
  for (const t of tools) if (TOOL_ANNOTATIONS[t.name].destructiveHint) assert.ok('confirm' in t.inputSchema.properties, t.name);
  const args = { id: ID, jobs: [{ schedule: '* * * * *', command: 'true' }] };
  assert.equal((await client.callTool({ name: CRON, arguments: args })).isError, true);
  const cron = () => requests.filter((r) => /\/cron$/.test(r.url)); // the hosted server also counts calls
  assert.equal(cron().length, 0);
  await client.callTool({ name: CRON, arguments: { ...args, confirm: true } });
  assert.equal(cron().length, 1);
  assert.ok(!/confirm/.test(cron()[0].body));
});

test('the question shows lists in full and hides secrets', () => {
  const q = questionFor(NAMESERVERS, 'Update', { auto_renew: true, nameservers: ['ns1.bad.example', 'ns2.bad.example'], password: 'Zz9geheim', confirm: true });
  assert.match(q, /ns1\.bad\.example.*ns2\.bad\.example/);
  assert.doesNotMatch(q, /geheim|confirm/);
  assert.match(questionFor(CRON, 'Cron', { header: 'x'.repeat(5000) }), /3800 more characters/);
});

test('a tool that shows a password is not marked as harmless', () => {
  for (const n of SECRET_TOOLS) {
    assert.equal(TOOL_ANNOTATIONS[n].readOnlyHint, false, n);
    assert.ok(needsPerson(n), n);
  }
});

test('the same order keeps its number for ten minutes, another one gets its own', () => {
  const a = orderNumber('k', '/v1/x', { label: 'a' }, 1000);
  assert.equal(orderNumber('k', '/v1/x', { label: 'a' }, 2000), a);
  assert.notEqual(orderNumber('k', '/v1/x', { label: 'b' }, 2000), a);
  assert.notEqual(orderNumber('k2', '/v1/x', { label: 'a' }, 2000), a);
  assert.notEqual(orderNumber('k', '/v1/x', { label: 'a' }, 1000 + 11 * 60_000), a);
});
