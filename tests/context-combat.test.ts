import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG as C, normalizeXZ, distanceXZ, type Input3D } from '../src/arena3d-engine';
import { isEnemyHit, type EnemyKind } from '../src/enemy-combat';
const idle = { moveX: 0, moveZ: 0 };
function step(g: Arena3DCombat, count: number, input: Input3D = idle) { for (let i = 0; i < count; i++) g.step(input); }
function first(kind?: EnemyKind) {
  for (let seed = 0; seed < 100; seed++) {
    const g = new Arena3DCombat({ seed, playMode: 'duel' });
    while (!g.enemyFrame?.nextHit && !g.result) g.step();
    if (!kind || g.enemyFrame?.plan?.kind === kind) return g;
  }
  throw new Error(`No seeded first ${kind} found`);
}
function perfect() {
  const g = first('double-slash'), hit = g.enemyFrame!.nextHit!;
  while (g.tick < hit.time - 10) g.step();
  assert.equal(isEnemyHit(hit.area, g.playerPosition, g.playerRadius), true);
  g.step({ moveX: -1, moveZ: 0, command: 'dodge' });
  while (g.tick < hit.time) g.step();
  assert.equal(g.perfectDodges, 1); assert.ok(g.dodgeCounterWindow > 0);
  assert.ok(g.combatLog.some(e => e.kind === 'perfect-dodge' && e.enemyHitId === hit.id));
  return g;
}

test('real perfect dodge earns a new-input counter, .32s protection and actual hit interrupts combo', () => {
  const g = perfect(), pendingSecond = g.enemyFrame!.nextHit!;
  g.step({ ...idle, command: 'attack', attackPressed: true });
  assert.equal(g.moveId, 'dodge-counter'); assert.equal(g.counterProtection, C.COUNTER_PROTECTION); assert.equal(g.dodgeCounterWindow, 0);
  step(g, 6);
  assert.ok(g.combatLog.some(e => e.kind === 'impact' && e.moveId === 'dodge-counter' && e.hit));
  assert.equal(g.enemyFrame!.plan, null);
  while (g.tick <= pendingSecond.time) g.step();
  assert.equal(g.combatLog.some(e => e.kind === 'enemy-strike' && e.enemyHitId === pendingSecond.id), false);
});

test('holding J does not automatically spend a real perfect-dodge counter opportunity', () => {
  const g = perfect(); step(g, 3, { ...idle, command: 'attack', attackPressed: false });
  assert.equal(g.combatLog.some(e => e.kind === 'move-start' && e.moveId === 'dodge-counter'), false);
  assert.ok(g.dodgeCounterWindow > 0);
  g.step({ ...idle, command: 'attack', attackPressed: true }); assert.equal(g.moveId, 'dodge-counter');
});

test('empty and early dodges yield only a dash attack, without a counter reward', () => {
  const empty = new Arena3DCombat({ playMode: 'duel' }); empty.step({ moveX: 1, moveZ: 0, command: 'dodge' }); step(empty, 5);
  empty.step({ ...idle, command: 'attack', attackPressed: true });
  assert.equal(empty.moveId, 'dash-attack'); assert.equal(empty.perfectDodges, 0); assert.equal(empty.dodgeCounterWindow, 0);
  const early = first('double-slash'), hit = early.enemyFrame!.nextHit!;
  assert.ok(hit.time - early.tick > 20);
  early.step({ moveX: -1, moveZ: 0, command: 'dodge' }); while (early.tick <= hit.time) early.step();
  assert.equal(early.perfectDodges, 0); assert.equal(early.dodgeCounterWindow, 0);
  const outside = first('locked-landing'), target = outside.enemyFrame!.nextHit!;
  while (outside.tick < target.time - 10) outside.step({ moveX: 1, moveZ: 0 });
  assert.equal(isEnemyHit(target.area, outside.playerPosition, outside.playerRadius), false);
  outside.step({ moveX: 1, moveZ: 0, command: 'dodge' }); while (outside.tick <= target.time) outside.step();
  assert.equal(outside.perfectDodges, 0); assert.equal(outside.dodgeCounterWindow, 0);
});

test('two charges can answer separately timed combo hits; empty spam consumes real stamina and charges', () => {
  const g = perfect();
  const second = g.enemyFrame!.nextHit!; assert.equal(second.index, 1);
  while (g.tick < second.time - 10) {
    const direction = normalizeXZ({ x: g.bossPosition.x - g.playerPosition.x, z: g.bossPosition.z - g.playerPosition.z });
    g.step({ moveX: direction.x, moveZ: direction.z });
  }
  assert.equal(isEnemyHit(second.area, g.playerPosition, g.playerRadius), true);
  g.step({ ...idle, command: 'dodge' }); assert.equal(g.dodgeCharges, 0);
  while (g.tick <= second.time) g.step();
  assert.equal(g.perfectDodges, 2); assert.equal(g.hp, C.MAX_HP);
  const spam = new Arena3DCombat({ playMode: 'duel' });
  spam.step({ moveX: 1, moveZ: 0, command: 'dodge' }); spam.step({ moveX: 1, moveZ: 0, command: 'dodge' });
  assert.equal(spam.dodgeCharges, 0); assert.ok(spam.stamina < 55);
  const accepted = spam.combatActionCounts.dodge; spam.step({ moveX: 1, moveZ: 0, command: 'dodge' });
  assert.equal(spam.combatActionCounts.dodge, accepted); assert.equal(spam.perfectDodges, 0);
});

test('red ground wave cannot be parried even with correct facing and an active parry window', () => {
  const g = first('red-wave'), hit = g.enemyFrame!.nextHit!; assert.equal(hit.parryable, false);
  while (g.tick < hit.time - 4) g.step();
  assert.equal(isEnemyHit(hit.area, g.playerPosition, g.playerRadius), true);
  g.step({ ...idle, command: 'parry' }); assert.ok(g.parryWindow > 0);
  while (g.tick < hit.time) g.step();
  assert.equal(g.hp, C.MAX_HP - hit.damage); assert.equal(g.counterWindow, 0);
  assert.equal(g.combatLog.some(e => e.kind === 'parry'), false);
});

function pressure(g: Arena3DCombat): Input3D {
  const toward = normalizeXZ({ x: g.bossPosition.x - g.playerPosition.x, z: g.bossPosition.z - g.playerPosition.z }), distance = distanceXZ(g.playerPosition, g.bossPosition);
  const next = g.enemyFrame?.nextHit;
  if (next && next.time - g.tick <= 10 && !g.dodgeTime && isEnemyHit(next.area, g.playerPosition, g.playerRadius)) return { moveX: toward.x, moveZ: toward.z, command: 'dodge' };
  return { moveX: distance > 1.7 ? toward.x : 0, moveZ: distance > 1.7 ? toward.z : 0, command: distance < 2.3 && (!next || next.time - g.tick > 30 || g.dodgeCounterWindow > 0) ? 'attack' : undefined, attackPressed: true };
}
test('actual accumulated hits cause 2.4s stagger and permit H punish only once per break', () => {
  const g = new Arena3DCombat({ playMode: 'duel' });
  while (!g.bossStaggerTime && !g.result && g.tick < 3600) g.step(pressure(g));
  assert.ok(g.bossStaggerTime > 0); assert.equal(g.bossStaggerTime, C.BOSS_STAGGER_TIME);
  assert.ok(g.combatLog.filter(e => e.kind === 'impact' && e.hit).length > 1); assert.equal(g.bossDaze, 0);
  for (let i = 0; i < 110 && !g.result; i++) g.step({ ...idle, command: 'heavy' });
  assert.equal(g.combatLog.filter(e => e.kind === 'move-start' && e.moveId === 'stagger-punish').length, 1);
  assert.ok(g.combatLog.some(e => e.kind === 'impact' && e.moveId === 'stagger-punish' && e.hit));
});

test('same observed actions and seed replay duel exactly; lesson keeps actual frozen comparisons', () => {
  const a = new Arena3DCombat({ seed: 23, playMode: 'duel' }), b = new Arena3DCombat({ seed: 23, playMode: 'duel' });
  while (!a.result && a.tick < 1800) { const input = pressure(a); a.step(input); b.step(input); }
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const lesson = new Arena3DCombat(); lesson.startDemoTraining(true); while (!lesson.result) lesson.step();
  assert.equal(lesson.enemy, null); assert.equal(lesson.elapsed, 150); assert.equal(lesson.testLog.length, 16);
  for (const report of [lesson.report.before!, lesson.report.after!]) { assert.equal(report.attempts, 8); assert.equal(report.policyUpdatesBefore, report.policyUpdatesAfter); }
});
