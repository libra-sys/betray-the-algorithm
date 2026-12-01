import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, STEP, type Input } from '../src/engine';
import { LearningCombat, heldoutScenarios, LESSON_CONFIG } from '../src/learning-engine';

function advance(g: LearningCombat, seconds: number, input: Input = { move: 0 }) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) g.step(input);
}
function demo(options: ConstructorParameters<typeof LearningCombat>[0] = {}) {
  const g = new LearningCombat(options); g.startDemoTraining(true); return g;
}
test('heldout cases are independently seeded, fixed, and translated from training layout', () => {
  assert.deepEqual(heldoutScenarios(), heldoutScenarios());
  assert.notDeepEqual(heldoutScenarios(1), heldoutScenarios(2));
  assert.equal(new Set(heldoutScenarios().map(c => `${c.distance}|${c.cue}`)).size, 8);
  assert.ok(heldoutScenarios().every(c => c.bossX === 700 && c.playerX !== 740 && c.playerX !== 380 && c.delay > 0));
});
test('single training genuinely updates one state; frozen replay cannot train, append samples or accept user interference', () => {
  const a = demo(), b = demo(); advance(a, 45); advance(b, 45);
  assert.equal(a.stage, 'test-one'); assert.equal(a.learner.updates, 15); assert.deepEqual(Object.keys(a.stateCounts), ['near|attack']);
  assert.ok(a.learner.rows()[0].values.attack > 0); assert.ok(a.lastUpdate);
  const frozen = { q: a.learner.snapshot(), history: [...a.history], counts: { ...a.trainingCounts }, states: { ...a.stateCounts } };
  advance(a, 30, { move: 1, command: 'attack' }); advance(b, 30, { move: -1, command: 'dodge' });
  assert.equal(a.stage, 'diverse-train'); assert.equal(a.learner.snapshot(), frozen.q);
  assert.deepEqual(a.history, frozen.history); assert.deepEqual(a.trainingCounts, frozen.counts); assert.deepEqual(a.stateCounts, frozen.states);
  assert.deepEqual(a.report.before, b.report.before); assert.deepEqual(a.testLog, b.testLog);
  assert.equal(a.report.before!.attempts, 8); assert.equal(a.report.before!.policyUpdatesBefore, a.report.before!.policyUpdatesAfter);
});
test('full 150-second demo compares actual collision scores with unchanged frozen policies', () => {
  const g = demo(); advance(g, 45); const firstPolicy = g.learner.snapshot(); advance(g, 30);
  assert.equal(g.learner.snapshot(), firstPolicy); advance(g, 45); const secondPolicy = g.learner.snapshot();
  assert.notEqual(secondPolicy, firstPolicy); assert.equal(Object.keys(g.stateCounts).length, 8); advance(g, 30);
  assert.equal(g.stage, 'complete'); assert.equal(g.result, 'win'); assert.equal(g.elapsed, 150); assert.equal(g.totalDuration, 150);
  assert.equal(g.learner.snapshot(), secondPolicy); assert.equal(g.learner.updates, 30);
  const before = g.report.before!, after = g.report.after!;
  assert.deepEqual([before.hits, before.attempts, after.hits, after.attempts], [2, 8, 4, 8]);
  assert.equal(before.seed, after.seed); assert.equal(before.unseenPositions, 8); assert.equal(after.unseenPositions, 8);
  assert.equal(before.policyUpdatesBefore, before.policyUpdatesAfter); assert.equal(after.policyUpdatesBefore, after.policyUpdatesAfter);
  assert.deepEqual(g.testLog.slice(0, 8).map(c => [c.caseId, c.state]), g.testLog.slice(8).map(c => [c.caseId, c.state]));
  for (const result of g.testLog) assert.equal(result.hit, Math.abs(result.playerX - result.lockedX) < LESSON_CONFIG.RADIUS + CONFIG.PLAYER_HALF_WIDTH);
  assert.match(g.summary, /2\/8 → 4\/8/); assert.match(g.summary, /共享/);
  console.log(JSON.stringify({ course: 'actual-Q-learning-demo', seconds: g.elapsed, updates: g.learner.updates, before, after, states: Object.keys(g.stateCounts).length }));
});
test('repeating only one habit after first replay does not get a scripted improvement', () => {
  const g = demo(); advance(g, 75); g.startDemoTraining(false);
  advance(g, 45, { move: 0, command: 'feint' }); advance(g, 30);
  assert.equal(g.result, 'win'); assert.equal(Object.keys(g.stateCounts).length, 1);
  assert.ok(g.report.after!.successRate <= g.report.before!.successRate); assert.match(g.summary, /持平|下降/);
});
test('gentle course completes at 180 seconds without the legacy timeout interrupting it', () => {
  const g = demo({ mode: 'gentle' }); advance(g, 180);
  assert.equal(g.stage, 'complete'); assert.equal(g.result, 'win'); assert.equal(g.elapsed, 180); assert.equal(g.totalDuration, 180);
  assert.equal(g.learner.updates, 40); assert.equal(g.report.before!.attempts, 8); assert.equal(g.report.after!.attempts, 8);
});
test('passive manual learners finish standard and gentle courses without shield ending the lesson', () => {
  for (const mode of ['standard', 'gentle'] as const) {
    const g = new LearningCombat({ mode });
    let lowestShield = g.hp;
    // No demonstration helper, no commands, no movement and no HP overrides.
    for (let i = 0; i < g.totalDuration / STEP; i++) {
      g.step({ move: 0 }); lowestShield = Math.min(lowestShield, g.hp);
    }
    assert.equal(g.demoTraining, false); assert.equal(g.stage, 'complete'); assert.equal(g.result, 'win');
    assert.equal(g.elapsed, mode === 'gentle' ? 180 : 150); assert.ok(lowestShield >= 40);
    assert.equal(g.report.before!.attempts, 8); assert.equal(g.report.after!.attempts, 8);
    assert.equal(g.report.before!.policyUpdatesBefore, g.report.before!.policyUpdatesAfter);
    assert.equal(g.report.after!.policyUpdatesBefore, g.report.after!.policyUpdatesAfter);
  }
});
test('manual training preserves four legal moves, cooldowns and genuine action observations', () => {
  const g = new LearningCombat(); const x = g.playerX; g.step({ move: -1, command: 'feint' });
  assert.ok(g.playerX < x); assert.equal(g.trainingCounts.attack, 1); assert.equal(g.damageDealt, 0);
  const before = g.trainingCounts.attack; g.step({ move: 0, command: 'feint' }); assert.equal(g.trainingCounts.attack, before);
  g.step({ move: 1, command: 'dodge' }); assert.ok(g.dodgeTime > 0); assert.ok(g.trainingCounts.dodge > 0);
  advance(g, .5); g.playerX = 740; const hits = g.hits; g.step({ move: 0, command: 'attack' }); assert.equal(g.hits, hits + 1);
  assert.equal(g.bossHp, CONFIG.MAX_BOSS_HP); assert.equal(g.result, null);
});
test('a warning freezes Q choice and target while later movement changes only the real outcome', () => {
  const g = new LearningCombat(); advance(g, LESSON_CONFIG.OBSERVE_TRAIN); assert.equal(g.phase, 'warning');
  const frozen = { x: g.lockedX, radius: g.radius, decision: structuredClone(g.lastDecision), q: g.learner.snapshot(), deadline: g.tick + Math.round(g.phaseTime / STEP) };
  advance(g, .5, { move: 1, command: 'dodge' });
  assert.equal(g.lockedX, frozen.x); assert.equal(g.radius, frozen.radius); assert.deepEqual(g.lastDecision, frozen.decision); assert.equal(g.learner.snapshot(), frozen.q);
  assert.equal(g.tick + Math.round(g.phaseTime / STEP), frozen.deadline);
  advance(g, .5); assert.equal(g.learner.updates, 1);
  assert.equal(g.lastUpdate!.newQ, g.lastUpdate!.oldQ + g.learner.alpha * g.lastUpdate!.tdDelta);
});
test('stage transitions visibly renew the experimental shield, and terminal states stop changing', () => {
  const g = demo(); advance(g, 44); assert.ok(g.hp < CONFIG.MAX_HP); advance(g, 1); assert.equal(g.hp, CONFIG.MAX_HP); assert.match(g.message, /护盾已恢复/);
  advance(g, 105); const after = JSON.stringify(g); advance(g, 10, { move: 1, command: 'attack' }); assert.equal(JSON.stringify(g), after);
});
test('incomplete defeat and time limit produce honest separate end states without fabricated test scores', () => {
  const lose = new LearningCombat(); lose.hp = LESSON_CONFIG.SHIELD_DAMAGE;
  for (let i = 0; i < 600 && !lose.result; i++) lose.step();
  assert.equal(lose.result, 'lose'); assert.equal(lose.report.after, null); assert.match(lose.summary, /尚未完成/);
  const timeout = new LearningCombat({ timeLimit: 1 }); advance(timeout, 2);
  assert.equal(timeout.result, 'timeout'); assert.equal(timeout.elapsed, 1); assert.equal(timeout.report.before, null); assert.match(timeout.summary, /未完成/);
});
