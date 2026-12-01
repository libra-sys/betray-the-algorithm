import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNpcMemory, decodeNpcMemory, recordNpcUserTurn, observeNpcGame, validateNpcAction, finishNpcAction, type NpcGameSnapshot, type NpcAction } from '../src/npc-memory';
const initial: NpcGameSnapshot = { screen: 'play', authorizations: 0, bossHp: 4200, proofs: 0, elapsed: 0, result: null, archiveClue: false, reviewAccepted: false, pledgeRecorded: false };
test('lesson victory cannot become a false memory of escaping the court', () => {
  const memory = createNpcMemory();
  observeNpcGame(memory, { ...initial, result:'win' });
  assert.ok(Object.values(memory.roles).every(r=>!r.memories.some(m=>m.includes('走出裁决庭'))));
  observeNpcGame(memory, { ...initial, result:'win',authorizations:3,bossHp:0 });
  assert.ok(Object.values(memory.roles).every(r=>r.memories.some(m=>m.includes('走出裁决庭'))));
});
test('negated cooperation earns no trust and threats override friendly words', () => {
  const memory = createNpcMemory();
  recordNpcUserTurn(memory, 'archivist', '我不愿意承担，也不相信你。');
  assert.equal(memory.roles.archivist.relation.trust, 32);
  recordNpcUserTurn(memory, 'archivist', '谢谢你，但我会杀了你，立刻开门。');
  assert.equal(memory.roles.archivist.relation.trust, 27);
  assert.equal(memory.roles.archivist.relation.alert, 48);
  recordNpcUserTurn(memory, 'zero', '我不会威胁你，我愿意承担选择。');
  assert.equal(memory.roles.zero.relation.trust, 63);
});

test('repeated live game actions are refused even after persistent memory is cleared', () => {
  const memory = createNpcMemory(); memory.roles.oracle.relation.trust = 100;
  assert.equal(validateNpcAction(memory, 'zero', 'pledge_change', { ...initial, pledgeRecorded: true }).allowed, false);
  assert.equal(validateNpcAction(memory, 'archivist', 'share_clue', { ...initial, archiveClue: true }).allowed, false);
  assert.equal(validateNpcAction(memory, 'oracle', 'accept_review', { ...initial, archiveClue: true, authorizations: 1, reviewAccepted: true }).allowed, false);
});
test('NPC proposals cannot bypass actual permissions, evidence or character ownership', () => {
  const memory = createNpcMemory();
  memory.roles.oracle.relation.trust = 100;
  assert.equal(validateNpcAction(memory, 'oracle', 'accept_review', initial).allowed, false);
  assert.equal(validateNpcAction(memory, 'oracle', 'accept_review', { ...initial, authorizations: 1 }).allowed, false);
  assert.equal(validateNpcAction(memory, 'oracle', 'accept_review', { ...initial, authorizations: 1, archiveClue: true }).allowed, true);
  assert.equal(validateNpcAction(memory, 'oracle', 'accept_review', { ...initial, authorizations: 3, archiveClue: true, result: 'win' }).allowed, false);
  assert.equal(validateNpcAction(memory, 'zero', 'share_clue', initial).allowed, false);
  assert.equal(validateNpcAction(memory, 'zero', 'set_hp' as NpcAction, initial).allowed, false);
});
test('relationship and actual game progress jointly unlock clue delivery, and only applied callbacks set flags', () => {
  const memory = createNpcMemory();
  assert.equal(validateNpcAction(memory, 'archivist', 'share_clue', initial).allowed, false);
  recordNpcUserTurn(memory, 'archivist', '我愿意承担选择，请帮助我。');
  recordNpcUserTurn(memory, 'archivist', '谢谢你，我会用行动证明自己。');
  const decision = validateNpcAction(memory, 'archivist', 'share_clue', initial);
  assert.equal(decision.allowed, true); assert.equal(decision.relation.trust, 48);
  finishNpcAction(memory, decision, initial, false, '场地暂不可用');
  assert.equal(memory.flags.clue, false);
  finishNpcAction(memory, decision, initial, true, '证据终端已高亮');
  assert.equal(memory.flags.clue, true); assert.equal(memory.actionLog.at(-1)?.applied, true);
  const snapshot = { ...initial };
  finishNpcAction(memory, validateNpcAction(memory, 'zero', 'accept_review', initial), initial, true);
  assert.equal(memory.flags.review, false); assert.deepEqual(initial, snapshot);
  assert.equal(validateNpcAction(memory, 'archivist', 'share_clue', { ...initial, archiveClue: true }).allowed, false);
});
test('persistent memories are isolated, bounded, versioned and never replay engine actions', () => {
  const memory = createNpcMemory();
  for (let i = 0; i < 100; i++) recordNpcUserTurn(memory, 'zero', `我愿意承担选择${i}`);
  assert.equal(memory.roles.zero.relation.trust, 79); assert.equal(memory.roles.zero.history.length, 12);
  assert.equal(memory.roles.archivist.relation.trust, 32);
  observeNpcGame(memory, { ...initial, authorizations: 1 });
  const trust = memory.roles.oracle.relation.trust;
  observeNpcGame(memory, { ...initial, authorizations: 1 });
  assert.equal(memory.roles.oracle.relation.trust, trust);
  const restored = decodeNpcMemory(JSON.stringify(memory));
  assert.deepEqual(restored.roles.zero, memory.roles.zero); assert.equal(restored.flags.clue, false);
  assert.deepEqual(decodeNpcMemory('{broken'), createNpcMemory());
  assert.deepEqual(decodeNpcMemory('{"version":9}'), createNpcMemory());
  const corrupted = JSON.parse(JSON.stringify(memory)); corrupted.roles.oracle.relation.trust = 1e10;
  assert.equal(decodeNpcMemory(JSON.stringify(corrupted)).roles.oracle.relation.trust, 100);
});
