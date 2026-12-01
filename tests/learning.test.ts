import test from 'node:test';
import assert from 'node:assert/strict';
import { QLearner, SeededRandom, LEARNING_CONFIG, learningState } from '../src/learning';

test('Q learning uses the actual Bellman TD update including next-state value', () => {
  const q = new QLearner(42);
  const first = q.update('future', 'dodge', 2, 'future', true)!;
  assert.equal(first.newQ, .7);
  const update = q.update('current', 'attack', 1, 'future')!;
  assert.equal(update.oldQ, 0); assert.equal(update.nextMax, .7);
  assert.equal(update.target, 1 + LEARNING_CONFIG.GAMMA * .7);
  assert.equal(update.tdDelta, update.target - update.oldQ);
  assert.equal(update.newQ, update.oldQ + LEARNING_CONFIG.ALPHA * update.tdDelta);
  const again = q.update('current', 'attack', -1, 'future')!;
  assert.equal(again.oldQ, update.newQ); assert.ok(again.newQ < again.oldQ);
  assert.equal(again.step, 3); assert.equal(q.rows().find(r => r.state === 'current')!.visits.attack, 2);
});
test('seeded epsilon exploration is reproducible and really selects alternative actions', () => {
  const a = new QLearner(33), b = new QLearner(33);
  const decisions = Array.from({ length: 100 }, () => a.choose('near|attack'));
  assert.deepEqual(decisions, Array.from({ length: 100 }, () => b.choose('near|attack')));
  assert.ok(decisions.some(d => d.exploring)); assert.ok(decisions.some(d => !d.exploring));
  assert.ok(new Set(decisions.map(d => d.action)).size > 1); assert.equal(a.updates, 0); assert.equal(a.rows().length, 0);
});
test('frozen evaluation changes neither Q table, visits, update count nor training RNG', () => {
  const q = new QLearner(123), control = new QLearner(123);
  q.update('near|attack', 'dodge', 1, 'near|attack'); control.update('near|attack', 'dodge', 1, 'near|attack');
  q.frozen = true; const before = q.snapshot();
  for (let i = 0; i < 50; i++) { const decision = q.choose('unseen|state'); assert.equal(decision.epsilon, 0); assert.equal(decision.exploring, false); assert.equal(q.update('unseen|state', 'attack', 99, 'near|attack'), null); }
  assert.equal(q.snapshot(), before);
  q.frozen = false;
  assert.deepEqual(Array.from({ length: 20 }, () => q.choose('near|attack')), Array.from({ length: 20 }, () => control.choose('near|attack')));
});
test('state representation shares relative situations without storing absolute coordinates', () => {
  assert.equal(learningState(900 - 740, 'attack'), learningState(700 - 540, 'attack'));
  assert.equal(learningState(260, 'dodge'), 'near|dodge'); assert.equal(learningState(260.01, 'dodge'), 'far|dodge');
  assert.notEqual(learningState(160, 'attack'), learningState(160, 'retreat'));
});
test('table snapshots are defensive and invalid reward is rejected', () => {
  const q = new QLearner(); q.update('near|attack', 'attack', 1, 'near|attack');
  const row = q.rows()[0]; row.values.attack = 1000; row.visits.attack = 1000;
  const values = q.values('near|attack'); values.attack = 2000;
  assert.equal(q.values('near|attack').attack, .35); assert.equal(q.rows()[0].visits.attack, 1);
  assert.throws(() => q.update('near|attack', 'attack', NaN, 'near|attack'));
});
test('seeded random stream is stable and bounded', () => {
  const a = new SeededRandom(612), b = new SeededRandom(612);
  for (let i = 0; i < 1000; i++) { const n = a.next(); assert.equal(n, b.next()); assert.ok(n >= 0 && n < 1); }
});
