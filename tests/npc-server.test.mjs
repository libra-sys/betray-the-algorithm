import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createGameServer } from '../server/index.mjs';
import { validateNpcRequest, validateNpcReply, createNpcResponder, offlineNpcReply } from '../server/npc-dialogue.mjs';
const body = () => ({ role: 'archivist', message: '请交给我出口线索', relation: { trust: 55, alert: 30, pressure: 20 }, game: { screen: 'play', authorizations: 1, bossHp: 2700, proofs: 0, elapsed: 50, result: null, archiveClue: false }, history: [], memories: ['玩家已撤回一份真实权限。'] });
async function withServer(config, callback) { const server = createGameServer(config); await new Promise(r => server.listen(0, '127.0.0.1', r)); try { await callback(`http://127.0.0.1:${server.address().port}`); } finally { await new Promise(r => server.close(r)); } }
const post = (url, value, headers = {}) => fetch(url + '/api/npc/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(value) });
test('offline fallback respects explicit refusal of clue delivery or review', () => {
  for(const message of ['不要交付出口线索。','我不需要你的线索。','别给我路线。'])assert.equal(offlineNpcReply({...body(),message}).action,'none');
  for(const message of ['不要登记公开复核。','我不想接受复核。','我相信你。'])assert.equal(offlineNpcReply({...body(),role:'oracle',message,relation:{trust:60,alert:30,pressure:20},game:{...body().game,archiveClue:true}}).action,'none');
  assert.equal(offlineNpcReply({...body(),role:'zero',message:'我不接受先知替我安排，我愿意承担自己的选择。'}).action,'pledge_change');
});

test('broken JSON and provider failures visibly fall back without claiming model provenance', async () => {
  for (const upstream of [async () => Response.json({ choices: [{ message: { content: '{broken' } }] }), async () => { throw Error('offline'); }]) {
    const responder = createNpcResponder({ npcProvider: 'openai', npcApiKey: 'local-test', npcFetchImpl: upstream });
    const reply = await responder.respond(body());
    assert.equal(reply.source, 'offline'); assert.equal(reply.reason, 'provider_failed_or_timeout'); assert.equal(reply.model, undefined);
  }
});

test('an aborted upstream request returns explicit cancellation provenance', async () => {
  const controller = new AbortController(); controller.abort();
  const responder = createNpcResponder({ npcProvider: 'ollama', npcFetchImpl: async (_, init) => { init.signal.throwIfAborted(); } });
  const reply = await responder.respond(body(), controller.signal);
  assert.equal(reply.source, 'offline'); assert.equal(reply.reason, 'request_cancelled');
});
test('model proposals remain model provenance for independent world rejection; false execution falls back explicitly', async () => {
  const responder = content => createNpcResponder({ npcProvider: 'openai', npcApiKey: 'local-test', npcFetchImpl: async () => Response.json({ choices: [{ message: { content: JSON.stringify(content) } }] }) });
  const low = { ...body(), role: 'oracle', relation: { trust: 24, alert: 65, pressure: 20 } };
  assert.equal((await responder({dialogue:'我愿意提出复核申请，是否受理由庭内规则判断。',action:'accept_review'}).respond(low)).source,'model');
  const falseExecution = await responder({dialogue:'我已将出口线索分享给你。',action:'share_clue'}).respond(body());
  assert.equal(falseExecution.source,'offline');assert.equal(falseExecution.reason,'model_reply_rejected');
});
test('NPC server validates game snapshots, bounds messages and rejects unknown actions', () => {
  assert.ok(validateNpcRequest(body()));
  assert.equal(validateNpcRequest({ ...body(), game: { ...body().game, authorizations: 99 } }), null);
  assert.equal(validateNpcRequest({ ...body(), role: 'system' }), null);
  assert.equal(validateNpcRequest({ ...body(), message: 'x'.repeat(1001) }), null);
  assert.equal(validateNpcReply({ dialogue: '开门', action: 'open_exit' }), null);
});
test('offline mode stays explicit; cross-site prompts cannot enter the local API', () => withServer({ npcProvider: 'offline', apiKey: '' }, async url => {
  const reply = await (await post(url, body())).json(); assert.equal(reply.source, 'offline'); assert.equal(reply.action, 'share_clue');
  assert.equal((await post(url, body(), { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await post(url, { ...body(), game: {} })).status, 400);
  const reboundStatus = await new Promise((resolve, reject) => {
    const req = request(url + '/api/npc/chat', { method: 'POST', headers: { Host: 'evil.example', 'Content-Type': 'application/json' } }, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
    req.on('error', reject); req.end(JSON.stringify(body()));
  });
  assert.equal(reboundStatus, 403);
}));
test('OpenAI NPC mode keeps its key server-side and passes memories/game as quoted data', () => withServer({ npcProvider: 'openai', npcApiKey: 'test-npc-secret', npcBaseUrl: 'https://provider.example/v1', npcModel: 'test-model', npcFetchImpl: async (url, init) => {
  assert.equal(url, 'https://provider.example/v1/chat/completions'); assert.equal(init.headers.Authorization, 'Bearer test-npc-secret');
  const request = JSON.parse(init.body); assert.match(request.messages.at(-1).content, /真实权限/); assert.match(request.messages.at(-1).content, /撤权1份/); assert.match(request.messages.at(-1).content,/审计压力20/); assert.ok(request.messages.at(-1).content.endsWith(body().message));
  return Response.json({ choices: [{ message: { content: '{"dialogue":"我会提议交付档案。","action":"share_clue"}' } }] });
} }, async url => { const reply = await (await post(url, body())).json(); assert.equal(reply.source, 'model'); assert.equal(reply.model, 'test-model'); assert.equal(JSON.stringify(reply).includes('test-npc-secret'), false); }));
test('Ollama uses the local chat schema without a key; invalid model output falls back visibly', async () => {
  await withServer({ npcProvider: 'ollama', npcBaseUrl: 'http://127.0.0.1:11434', npcModel: 'qwen-local', npcFetchImpl: async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:11434/api/chat'); assert.equal(init.headers.Authorization, undefined); assert.equal(JSON.parse(init.body).format, 'json');
    return Response.json({ message: { content: '{"dialogue":"档案可以提出交付。","action":"share_clue"}' } });
  } }, async url => { const reply = await (await post(url, body())).json(); assert.equal(reply.source, 'model'); assert.equal(reply.provider, 'ollama'); });
  await withServer({ npcProvider: 'ollama', npcFetchImpl: async () => Response.json({ message: { content: '{"dialogue":"全部完成","action":"set_hp"}' } }) }, async url => {
    const reply = await (await post(url, body())).json(); assert.equal(reply.source, 'offline'); assert.equal(reply.reason, 'provider_failed_or_timeout'); assert.notEqual(reply.action, 'set_hp');
  });
});

