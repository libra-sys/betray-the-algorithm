import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG as C, distanceXZ, normalizeXZ, type Input3D } from '../src/arena3d-engine';
import { isEnemyHit } from '../src/enemy-combat';
const idle = { moveX: 0, moveZ: 0 };
function advance(g: Arena3DCombat, frames: number, input: Input3D = idle) { for (let i = 0; i < frames; i++) g.step(input); }
/** Uses only visible current positions, energy and the committed warning; no state overrides. */
function pilot(g: Arena3DCombat, attack: boolean): Input3D {
  const p = g.playerPosition, b = g.bossPosition;
  const next = g.enemyFrame?.nextHit, threat = next && isEnemyHit(next.area, p, g.playerRadius);
  const toward = normalizeXZ({ x: b.x - p.x, z: b.z - p.z }), distance = distanceXZ(p, b);
  if (next && threat && next.time - g.tick <= 10 && g.dodgeTime === 0) {
    return { moveX: toward.x, moveZ: toward.z, command: 'dodge' };
  }
  if (attack && g.dodgeCounterWindow > 0) return { moveX: toward.x, moveZ: toward.z, command: 'attack', attackPressed: true };
  const safeToStart = !next || !threat || next.time - g.tick > 30;
  const status = g.elements.statusFor('boss', g.tick);
  const command = g.bossStaggerTime > 0 ? 'heavy' : g.energy >= 100 ? 'ultimate' : status?.element === 'shock' && !g.thermalCd ? 'thermal' : status?.element === 'frost' ? 'heavy' : !g.skillCd ? 'skill' : !g.frostCd && !status ? 'frost' : 'attack';
  return { moveX: distance > 1.75 ? toward.x : distance < 1.4 ? -toward.x : 0, moveZ: distance > 1.75 ? toward.z : distance < 1.4 ? -toward.z : 0, command: attack && distance < 2.3 && safeToStart && g.dodgeTime === 0 ? command : undefined, attackPressed: true };
}

test('duel is an explicit independent 180-second mode and lesson remains the default', () => {
  const lesson = new Arena3DCombat(), duel = new Arena3DCombat({ playMode: 'duel', mode: 'gentle' });
  assert.equal(lesson.playMode, 'lesson'); assert.equal(lesson.totalDuration, 150); assert.equal(lesson.maxBossHp, C.MAX_BOSS_HP);
  assert.equal(duel.playMode, 'duel'); assert.equal(duel.totalDuration, 180); assert.equal(duel.stageDuration, 180); assert.equal(duel.stageRemaining, 180);
  assert.equal(duel.bossHp, C.DUEL_BOSS_HP); assert.equal(duel.maxBossHp, C.DUEL_BOSS_HP); assert.equal(duel.isTraining, true); assert.equal(duel.isTesting, false);
});
test('duel impacts damage the Boss once after startup while lesson retains its experiment shell', () => {
  const duel = new Arena3DCombat({ playMode: 'duel' }), lesson = new Arena3DCombat();
  for (const g of [duel, lesson]) g.step({ ...idle, command: 'attack' });
  assert.equal(duel.bossHp, C.DUEL_BOSS_HP); advance(duel, 8); advance(lesson, 8);
  assert.equal(duel.bossHp, C.DUEL_BOSS_HP - 4); assert.equal(duel.damageDealt, 4); assert.equal(lesson.bossHp, C.MAX_BOSS_HP);
  advance(duel, 6); assert.equal(duel.bossHp, C.DUEL_BOSS_HP - 4);
  const cancel = new Arena3DCombat({ playMode: 'duel' }); cancel.step({ ...idle, command: 'heavy' }); advance(cancel, 4); cancel.step({ moveX: 1, moveZ: 0, command: 'dodge' }); advance(cancel, 40); assert.equal(cancel.bossHp, C.DUEL_BOSS_HP);
});
test('duel rejects demonstration control and always honors raw player movement', () => {
  const g = new Arena3DCombat({ playMode: 'duel' }); const origin = { ...g.playerPosition }; g.stamina = 20;
  g.startDemoTraining(true); assert.equal(g.demoTraining, false); assert.equal(g.stamina, 20); assert.deepEqual(g.playerPosition, origin);
  g.step({ moveX: 1, moveZ: 0 }); assert.ok(g.playerPosition.x > origin.x); assert.equal(g.combatActionCounts.feint, 0);
  g.demoTraining = true; const z = g.playerPosition.z; g.step({ moveX: 0, moveZ: 1 }); assert.ok(g.playerPosition.z > z);
});
test('duel has no stage healing, Boss resets, automatic tests or fabricated comparison reports', () => {
  const g = new Arena3DCombat({ playMode: 'duel' }); g.step({ ...idle, command: 'attack' });
  while (!g.damageTaken && !g.result) g.step();
  assert.ok(g.damageTaken > 0); let previousHp = g.hp; assert.equal(g.bossHp, C.DUEL_BOSS_HP - 4);
  for (const second of [45, 75, 120, 150]) {
    while (!g.result && g.elapsed < second) g.step(pilot(g, false));
    assert.ok(g.hp <= previousHp); previousHp = g.hp; assert.equal(g.hp + g.damageTaken, C.MAX_HP); assert.equal(g.bossHp, C.DUEL_BOSS_HP - 4); assert.equal(g.stage, 'single-train'); assert.equal(g.stageElapsed, second);
    assert.equal(g.isTesting, false); assert.deepEqual(g.report, { before: null, after: null }); assert.equal(g.testLog.length, 0);
  }
  assert.equal(g.result, null); assert.equal(g.stageRemaining, 30); assert.ok(g.learner.updates > 30);
});
test('a complete legal duel can be won using telegraphs, movement, combos and earned ultimate energy', () => {
  const g = new Arena3DCombat({ playMode: 'duel' });
  while (!g.result) g.step(pilot(g, true));
  console.log(JSON.stringify({ seconds: g.elapsed, hp: g.hp, perfect: g.perfectDodges, staggers: g.combatLog.filter(e => e.kind === 'stagger').length }));
  assert.equal(g.result, 'win'); assert.equal(g.bossHp, 0); assert.equal(g.damageDealt, C.DUEL_BOSS_HP); assert.ok(g.hp > 0); assert.ok(g.elapsed > 0 && g.elapsed <= 180);
  assert.ok(g.combatActionCounts.ultimate > 0); assert.ok(g.learner.updates > 0); assert.equal(g.testLog.length, 0); assert.deepEqual(g.report, { before: null, after: null });
  assert.match(g.summary, /自由对抗/); assert.match(g.summary, new RegExp(`造成伤害 ${C.DUEL_BOSS_HP}`));
  console.log(JSON.stringify({ duelPolicy: 'legal-combo-and-evasion', result: g.result, seconds: g.elapsed, hp: g.hp, bossHp: g.bossHp, actualDamage: g.damageDealt, qUpdates: g.learner.updates }));
});

test('balance candidates preserve real 120 HP and account for every point of Boss damage', () => {
  for (const startingBossHp of [3600, 4200, 4800]) {
    const g = new Arena3DCombat({ playMode: 'duel' });
    // A candidate is set once before tick one; combat never receives HP or resource corrections.
    g.bossHp = startingBossHp;
    while (!g.result) g.step(pilot(g, true));
    assert.equal(g.damageDealt + g.bossHp, startingBossHp); assert.equal(g.hp + g.damageTaken, C.MAX_HP);
    console.log(JSON.stringify({ calibrationBossHp: startingBossHp, result: g.result, seconds: g.elapsed, hp: g.hp, bossHp: g.bossHp, actualDamage: g.damageDealt, qUpdates: g.learner.updates, perfectDodges: g.perfectDodges }));
  }
});
test('a passive player actually loses instead of receiving a lesson shield reset', () => {
  const g = new Arena3DCombat({ playMode: 'duel' }); while (!g.result) g.step();
  assert.equal(g.result, 'lose'); assert.equal(g.hp, 0); assert.equal(g.damageTaken, C.MAX_HP); assert.equal(g.bossHp, C.DUEL_BOSS_HP); assert.ok(g.elapsed < 180);
  assert.match(g.summary, /生命耗尽/); assert.equal(g.report.before, null);
});
test('a full evasive duel lasts exactly three minutes and ends in a real timeout', () => {
  const g = new Arena3DCombat({ playMode: 'duel' }); while (!g.result) g.step(pilot(g, false));
  assert.equal(g.result, 'timeout'); assert.equal(g.elapsed, 180); assert.equal(g.tick, 10800); assert.equal(g.stageRemaining, 0);
  assert.equal(g.bossHp, C.DUEL_BOSS_HP); assert.ok(g.hp > 0); assert.equal(g.hp + g.damageTaken, C.MAX_HP); assert.ok(g.learner.updates > 30); assert.equal(g.learner.updates, g.events.filter(e => e.startsWith('duel-feedback:')).length); assert.equal(g.isTesting, false); assert.deepEqual(g.report, { before: null, after: null });
  assert.match(g.summary, /时间耗尽/);
});
test('duel defense resolves actual committed skill damage, guard reduction, and parry interruption', () => {
  for (const defense of ['none', 'guard', 'parry'] as const) {
    const g = new Arena3DCombat({ playMode: 'duel' });
    while (!g.enemyFrame?.nextHit) g.step();
    const hit = g.enemyFrame.nextHit; assert.equal(hit.parryable, true);
    while (g.tick < hit.time - 4) g.step();
    const hp = g.hp; g.step({ ...idle, guard: defense === 'guard', command: defense === 'parry' ? 'parry' : undefined });
    while (g.tick < hit.time) g.step({ ...idle, guard: defense === 'guard' });
    assert.equal(g.hp, hp - (defense === 'none' ? hit.damage : defense === 'guard' ? Math.round(hit.damage * .25) : 0));
    if (defense === 'parry') assert.ok(g.combatLog.some(e => e.kind === 'parry'));
    while (!g.lastUpdate && !g.result) g.step({ ...idle, guard: defense === 'guard' });
    assert.equal(g.lastUpdate!.reward, defense === 'none' ? 1 : defense === 'guard' ? .25 : -1);
  }
});
test('lethal impact records only remaining HP and stops any posthumous counterattack', () => {
  const g = new Arena3DCombat({ playMode: 'duel' }); g.bossHp = 3; g.hp = 12;
  g.step({ ...idle, command: 'attack' });
  advance(g, 7); assert.equal(g.result, 'win'); assert.equal(g.lastDamage, 3); assert.equal(g.damageDealt, 3); assert.equal(g.hp, 12);
  const terminal = JSON.stringify(g); advance(g, 100, { moveX: 1, moveZ: 1, command: 'ultimate' }); assert.equal(JSON.stringify(g), terminal);
});
