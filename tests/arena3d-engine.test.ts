import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG as C, arena3dState, circleOverlapXZ, distanceXZ, heldoutScenarios3D, type Input3D, type Vec2 } from '../src/arena3d-engine';
import { SeededRandom } from '../src/learning';
const STEP = 1 / 60;
const idle = { moveX: 0, moveZ: 0 };
function advance(g: Arena3DCombat, seconds: number, input: Input3D = idle) { for (let i = 0; i < Math.round(seconds / STEP); i++) g.step(input); }
function demo(options: ConstructorParameters<typeof Arena3DCombat>[0] = {}) { const g = new Arena3DCombat(options); g.startDemoTraining(true); return g; }

test('real XZ movement is normalized: diagonal movement is not faster', () => {
  const straight = new Arena3DCombat(), diagonal = new Arena3DCombat();
  const origin = { ...straight.playerPosition };
  advance(straight, 1, { moveX: 1, moveZ: 0 }); advance(diagonal, 1, { moveX: 1, moveZ: 1 });
  assert.ok(Math.abs(distanceXZ(straight.playerPosition, origin) - C.WALK_SPEED) < 1e-8);
  assert.ok(Math.abs(distanceXZ(diagonal.playerPosition, origin) - C.WALK_SPEED) < 1e-8);
  assert.ok(diagonal.playerPosition.x > origin.x && diagonal.playerPosition.z > origin.z);
});
test('collision is circular in XZ, not a disguised horizontal band', () => {
  const center = { x: 0, z: 0 }, radius = C.HAZARD_RADIUS + C.PLAYER_RADIUS;
  assert.equal(circleOverlapXZ({ x: 0, z: radius }, C.PLAYER_RADIUS, center, C.HAZARD_RADIUS), false);
  assert.equal(circleOverlapXZ({ x: 0, z: radius - .001 }, C.PLAYER_RADIUS, center, C.HAZARD_RADIUS), true);
  assert.equal(circleOverlapXZ({ x: .6, z: .6 }, C.PLAYER_RADIUS, center, C.HAZARD_RADIUS), false);
});
test('moving only on Z exits a locked circle while the same X coordinate can still be hit', () => {
  const stay = new Arena3DCombat(), escape = new Arena3DCombat();
  for (const g of [stay, escape]) { g.learner.frozen = true; g.lock(); }
  const frozen = { ...escape.lockedPosition };
  advance(stay, 1); advance(escape, 1, { moveX: 0, moveZ: 1 });
  assert.equal(stay.hp, C.MAX_HP - 4); assert.equal(escape.hp, C.MAX_HP);
  assert.equal(escape.playerPosition.x, frozen.x); assert.ok(escape.playerPosition.z > frozen.z + C.HAZARD_RADIUS + C.PLAYER_RADIUS);
  assert.deepEqual(escape.lockedPosition, frozen);
});
test('attacks use real XZ distance and exact reach', () => {
  const edge = new Arena3DCombat(); edge.playerPosition = { x: 0, z: C.ATTACK_RANGE }; edge.step({ ...idle, command: 'attack' }); advance(edge, .15); assert.equal(edge.lastDamage, C.NORMAL_DAMAGE);
  const miss = new Arena3DCombat(); miss.playerPosition = { x: 0, z: C.ATTACK_RANGE + .001 }; miss.step({ ...idle, command: 'attack' }); advance(miss, .15); assert.equal(miss.lastDamage, 0);
  const corner = new Arena3DCombat(); corner.playerPosition = { x: 2, z: 2 }; corner.step({ ...idle, command: 'attack' }); advance(corner, .15); assert.equal(corner.lastDamage, 0);
});
test('actor circles separate and the player cannot walk through ORACLE', () => {
  const g = new Arena3DCombat(); advance(g, 1.5, { moveX: 0, moveZ: -1 });
  assert.ok(distanceXZ(g.playerPosition, g.bossPosition) >= C.PLAYER_RADIUS + C.BOSS_RADIUS - 1e-8);
  assert.ok(g.playerPosition.z > g.bossPosition.z);
  const boundary = new Arena3DCombat(); advance(boundary, 5, { moveX: 1, moveZ: 1 });
  assert.ok(boundary.playerPosition.x <= C.HALF_SIZE - C.PLAYER_RADIUS); assert.ok(boundary.playerPosition.z <= C.HALF_SIZE - C.PLAYER_RADIUS);
});
test('dodge snapshots a normalized 2D direction, has real invulnerability and cannot ignore cooldown', () => {
  const g = new Arena3DCombat(); g.learner.frozen = true; g.lock(); advance(g, 59 * STEP);
  g.step({ moveX: 1, moveZ: 1, command: 'dodge' }); assert.equal(g.phase, 'strike'); assert.equal(g.hp, C.MAX_HP); assert.ok(g.dodgeTime > 0);
  const direction = { ...g.lastMoveDirection }, samples = g.trainingCounts.dodge;
  g.step({ moveX: -1, moveZ: -1, command: 'dodge' }); assert.equal(g.trainingCounts.dodge, samples);
  assert.ok(Math.abs(g.lastMoveDirection.x - direction.x) < 1e-8 && Math.abs(g.lastMoveDirection.z - direction.z) < 1e-8);
  advance(g, .3); assert.equal(g.dodgeTime, 0);
});
test('prediction locks both coordinates and its deadline before later inputs', () => {
  const g = new Arena3DCombat(); g.playerPosition = { x: 2, z: 2 }; g.record('advance');
  g.learner.update('far|advance', 'advance', 1, 'far|advance', true); g.learner.frozen = true; g.lock();
  const frozen = { p: { ...g.lockedPosition }, radius: g.dangerRadius, choice: structuredClone(g.lastDecision), deadline: g.tick + Math.round(g.phaseTime / STEP), q: g.learner.snapshot() };
  assert.ok(frozen.p.x < 2 && frozen.p.z < 2);
  advance(g, .5, { moveX: -1, moveZ: 1, command: 'feint' });
  assert.deepEqual(g.lockedPosition, frozen.p); assert.equal(g.dangerRadius, frozen.radius); assert.deepEqual(g.lastDecision, frozen.choice);
  assert.equal(g.tick + Math.round(g.phaseTime / STEP), frozen.deadline); assert.equal(g.learner.snapshot(), frozen.q);
});
test('relative state representation survives translation and rotation; heldout samples really vary in Z', () => {
  const rotateTranslate = (p: Vec2): Vec2 => ({ x: -p.z - 2, z: p.x + 1 });
  const a = { x: 0, z: 2 }, b = { x: 0, z: 0 };
  assert.equal(arena3dState(a, b, 'dodge'), arena3dState(rotateTranslate(a), rotateTranslate(b), 'dodge'));
  const cases = heldoutScenarios3D(); assert.deepEqual(cases, heldoutScenarios3D()); assert.notDeepEqual(cases, heldoutScenarios3D(1));
  assert.equal(new Set(cases.map(c => `${c.distance}|${c.cue}`)).size, 8);
  assert.ok(new Set(cases.map(c => c.playerPosition.z.toFixed(2))).size > 4);
  assert.ok(cases.every(c => c.bossPosition.x === -2 && c.bossPosition.z === 1 && c.delay > 0));
});
test('frozen replay ignores user input and does not change Q, training history, counts or updates', () => {
  const a = demo(), b = demo(); advance(a, 45); advance(b, 45);
  const frozen = { q: a.learner.snapshot(), history: [...a.history], counts: { ...a.trainingCounts }, states: { ...a.stateCounts } };
  advance(a, 30, { moveX: 1, moveZ: 1, command: 'attack' }); advance(b, 30, { moveX: -1, moveZ: -1, command: 'dodge' });
  assert.equal(a.learner.snapshot(), frozen.q); assert.deepEqual(a.history, frozen.history); assert.deepEqual(a.trainingCounts, frozen.counts); assert.deepEqual(a.stateCounts, frozen.states);
  assert.deepEqual(a.testLog, b.testLog); assert.deepEqual(a.report.before, b.report.before);
  assert.equal(a.report.before!.policyUpdatesBefore, a.report.before!.policyUpdatesAfter);
});
test('full 3D course learns from actual circular outcomes and compares the same frozen XZ scenes', () => {
  const g = demo(); advance(g, 45); assert.equal(g.learner.updates, 15); assert.deepEqual(Object.keys(g.stateCounts), ['near|attack']);
  advance(g, 75); const finalPolicy = g.learner.snapshot(); advance(g, 30);
  assert.equal(g.elapsed, 150); assert.equal(g.result, 'win'); assert.equal(g.stage, 'complete'); assert.equal(g.learner.updates, 30); assert.equal(g.learner.snapshot(), finalPolicy);
  const before = g.report.before!, after = g.report.after!;
  assert.deepEqual([before.hits, before.attempts, after.hits, after.attempts], [2, 8, 4, 8]); assert.equal(Object.keys(g.stateCounts).length, 8);
  assert.equal(before.seed, after.seed); assert.equal(before.unseenPositions, 8); assert.equal(after.unseenPositions, 8);
  assert.equal(after.policyUpdatesBefore, after.policyUpdatesAfter);
  assert.deepEqual(g.testLog.slice(0, 8).map(r => [r.caseId, r.state, r.initialPosition]), g.testLog.slice(8).map(r => [r.caseId, r.state, r.initialPosition]));
  for (const result of g.testLog) assert.equal(result.hit, circleOverlapXZ(result.playerPosition, C.PLAYER_RADIUS, result.lockedPosition, C.HAZARD_RADIUS) && !result.invulnerable);
  assert.match(g.summary, /平移与旋转/);
  console.log(JSON.stringify({ scene: 'independent-XZ', seconds: g.elapsed, before, after, updates: g.learner.updates }));
});
test('continuing a single behavior has no manufactured generalization improvement', () => {
  const g = demo(); advance(g, 75); g.startDemoTraining(false); advance(g, 45, { ...idle, command: 'feint' }); advance(g, 30);
  assert.equal(g.result, 'win'); assert.equal(Object.keys(g.stateCounts).length, 1);
  assert.ok(g.report.after!.successRate <= g.report.before!.successRate); assert.match(g.summary, /持平|下降/);
});
test('passive manual standard and gentle courses finish without shield interruption', () => {
  for (const mode of ['standard', 'gentle'] as const) {
    const g = new Arena3DCombat({ mode }); let lowest = g.hp;
    for (let i = 0; i < g.totalDuration / STEP; i++) { g.step(); lowest = Math.min(lowest, g.hp); }
    assert.equal(g.result, 'win'); assert.equal(g.stage, 'complete'); assert.equal(g.elapsed, mode === 'gentle' ? 180 : 150); assert.ok(lowest >= 40); assert.equal(g.demoTraining, false);
  }
});
test('identical seed and 3D input stream reproduce movement, Q and test outcomes', () => {
  const a = new Arena3DCombat({ seed: 77 }), b = new Arena3DCombat({ seed: 77 }), random = new SeededRandom(88);
  const commands = ['attack', 'dodge', 'feint'] as const;
  for (let i = 0; i < 9000; i++) { const input = { moveX: random.next() * 2 - 1, moveZ: random.next() * 2 - 1, command: i % 40 === 0 ? commands[Math.floor(random.next() * 3)] : undefined }; a.step(input); b.step(input); }
  assert.equal(a.learner.snapshot(), b.learner.snapshot()); assert.deepEqual(a.playerPosition, b.playerPosition); assert.deepEqual(a.testLog, b.testLog); assert.deepEqual(a.report, b.report);
});
test('invalid direction input cannot poison positions; terminal states stop further movement', () => {
  const invalid = new Arena3DCombat(); invalid.step({ moveX: Infinity, moveZ: NaN, command: 'dodge' }); assert.ok(Number.isFinite(invalid.playerPosition.x) && Number.isFinite(invalid.playerPosition.z));
  const timeout = new Arena3DCombat({ timeLimit: 1 }); advance(timeout, 2); assert.equal(timeout.result, 'timeout'); assert.equal(timeout.report.before, null);
  const lose = new Arena3DCombat(); lose.hp = 4; lose.learner.frozen = true; lose.lock(); advance(lose, 1); assert.equal(lose.result, 'lose'); assert.equal(lose.report.after, null);
  const snapshot = JSON.stringify(lose); advance(lose, 1, { moveX: 1, moveZ: 1, command: 'attack' }); assert.equal(JSON.stringify(lose), snapshot);
});
