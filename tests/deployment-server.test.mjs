import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// A fresh checkout has no dist: test the unchanged production server against
// explicit static fixtures, never an ignored build left on a developer machine.
const temporaryRoot = await mkdtemp(join(tmpdir(), 'betray-deployment-test-'));
after(async () => {
  assert.equal(dirname(temporaryRoot), resolve(tmpdir()));
  assert.ok(temporaryRoot.startsWith(join(resolve(tmpdir()), 'betray-deployment-test-')));
  await rm(temporaryRoot, { recursive: true, force: true });
});
const staticPages = new Map([
  ['/', '<html lang="en"><title>production index route fixture</title></html>'],
  ['/背叛算法.html', '<html lang="zh-CN"><title>中文独立页面路由夹具</title></html>'],
]);
async function serverFixture(name, assetsReady) {
  const directory = join(temporaryRoot, name);
  await mkdir(join(directory, 'server'), { recursive: true });
  for (const file of ['index.mjs', 'npc-dialogue.mjs']) await copyFile(new URL(`../server/${file}`, import.meta.url), join(directory, 'server', file));
  if (assetsReady) {
    await mkdir(join(directory, 'dist'));
    for (const [route, content] of staticPages) await writeFile(join(directory, 'dist', route === '/' ? 'index.html' : route.slice(1)), content);
  }
  return (await import(pathToFileURL(join(directory, 'server', 'index.mjs')).href)).createGameServer;
}
const createGameServer = await serverFixture('ready', true);
const createUnbuiltGameServer = await serverFixture('missing-assets', false);

async function withServer(config, run, factory = createGameServer) {
  const server = factory({ npcProvider: 'offline', apiKey: '', ...config });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
const raw = (url, headers, method = 'GET', body) => new Promise((resolve, reject) => {
  const req = request(url, { method, headers }, res => { res.resume(); res.on('end', () => resolve({ status: res.statusCode })); });
  req.on('error', reject); req.end(body);
});
const post = (url, host, origin) => raw(`${url}/api/strategy`, { Host: host, Origin: origin, 'Content-Type': 'application/json' }, 'POST', '{"history":[]}');

test('cloud origin is explicit, HTTPS, exact, and rejects cross-origin writes', () => withServer({ publicOrigin: 'https://game.example', allowedHosts: 'internal.example:7860' }, async url => {
  assert.equal((await post(url, 'game.example', 'https://game.example')).status, 200);
  assert.equal((await post(url, 'game.example', 'https://evil.example')).status, 403);
  assert.equal((await post(url, 'game.example', 'http://game.example')).status, 403);
  assert.equal((await post(url, 'evil.example', 'https://game.example')).status, 403);
  assert.equal((await post(url, 'internal.example:7860', 'https://game.example')).status, 403);
  assert.equal((await raw(`${url}/api/health`, { Host: 'internal.example:7860' })).status, 200);
}));
test('production static routes, Chinese filenames, and missing-asset readiness work over real HTTP', async () => {
  await withServer({}, async url => {
  for (const path of ['/', '/背叛算法.html']) {
    const response = await fetch(url + path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    const content = await response.text();
    assert.match(content, /<html/i);
    assert.equal(content, staticPages.get(path));
  }
  const health = await (await fetch(`${url}/api/health`)).json();
  assert.equal(health.assetsReady, true);
  assert.equal(health.npc.configured, false);
  assert.equal(health.npc.availability.state, 'not_checked');
  assert.equal(health.coreCombat, 'local_q_learning');
  assert.equal((await raw(`${url}/api/health`, { Host: 'evil.example' })).status, 403);
  });
  await withServer({}, async url => {
    const response = await fetch(`${url}/api/health`);
    assert.equal(response.status, 503);
    const health = await response.json();
    assert.equal(health.webserver, 'ready');
    assert.equal(health.assetsReady, false);
    assert.equal((await fetch(url + '/')).status, 404);
  }, createUnbuiltGameServer);
});
test('invalid public origins and wildcard host lists fail closed', () => {
  for (const publicOrigin of ['http://game.example', 'https://game.example/path', 'https://user:pass@game.example']) assert.throws(() => createGameServer({ publicOrigin }));
  assert.throws(() => createGameServer({ allowedHosts: '*.example' }));
});
test('model configured is separate from observed availability and later failure', () => {
  let fail = false;
  return withServer({ npcProvider: 'openai', npcApiKey: 'test-only', npcFetchImpl: async () => {
    if (fail) throw Error('unreachable');
    return Response.json({ choices: [{ message: { content: '{"dialogue":"我会用下一次真正的行动检验这个预测。","action":"none"}' } }] });
  } }, async url => {
    const health = async () => (await (await fetch(`${url}/api/health`)).json()).npc;
    assert.equal((await health()).configured, true);
    assert.equal((await health()).availability.state, 'not_checked');
    const body = { role: 'zero', message: '为什么离开？', relation: { trust: 20, alert: 20, pressure: 20 }, game: { screen: 'play', authorizations: 0, bossHp: 2700, proofs: 0, elapsed: 0, result: null }, history: [], memories: [] };
    const chat = () => fetch(`${url}/api/npc/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await (await chat()).json()).source, 'model');
    assert.equal((await health()).availability.state, 'observed_available');
    fail = true;
    assert.equal((await (await chat()).json()).source, 'offline');
    const last = await health();
    assert.equal(last.availability.state, 'last_request_failed');
    assert.ok(last.availability.checkedAt);
  });
});
