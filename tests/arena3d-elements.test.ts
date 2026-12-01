import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG as C, type ArenaCommand } from '../src/arena3d-engine';
import { isEnemyHit, type EnemyKind } from '../src/enemy-combat';
import type { Element } from '../src/element-system';
const idle = { moveX: 0, moveZ: 0 };
function step(g: Arena3DCombat, count: number) { for (let i = 0; i < count; i++) g.step(); }
function skill(g: Arena3DCombat, command: ArenaCommand) { g.step({ ...idle, command }); while (g.moveId && !g.result) g.step(); }
function quiet() { const g = new Arena3DCombat({ playMode: 'duel' }); g.enemy!.interrupt(0, 600); return g; }
function reaction(g: Arena3DCombat, id: string) { return g.elementEvents.find(e => e.kind === 'reaction' && e.owner === 'player' && e.reaction === id); }

test('real shock then thermal hit selects overload and adds actual bonus damage', () => {
  const g = quiet(); skill(g, 'skill'); assert.equal(g.elements.statusFor('boss', g.tick)?.element, 'shock');
  g.step({ ...idle, command: 'thermal' }); assert.equal(g.moveId, 'overload-burst'); step(g, 16);
  assert.ok(reaction(g, 'overload')); assert.ok(g.elementalDamageDealt >= 40); assert.equal(g.bossHp + g.damageDealt, C.DUEL_BOSS_HP);
});

test('real frost then heavy selects shatter; frost then thermal melts; shock then frost superconducts', () => {
  for (const [first, second, expected, move] of [['frost', 'heavy', 'shatter', 'frost-shatter'], ['frost', 'thermal', 'melt', 'thermal-burst'], ['skill', 'frost', 'superconduct', 'frost-field']] as const) {
    const g = quiet(); skill(g, first); g.step({ ...idle, command: second }); assert.equal(g.moveId, move); step(g, 24);
    assert.ok(reaction(g, expected), expected); assert.ok(g.combatLog.some(e => e.kind === 'impact' && e.moveId === move && e.hit));
  }
});

test('actual third light combo finisher conducts an existing shock status', () => {
  const g = quiet(); skill(g, 'skill');
  for (let i = 0; i < 120 && !reaction(g, 'conduct'); i++) g.step({ ...idle, command: 'attack', attackPressed: true });
  assert.ok(g.combatLog.some(e => e.kind === 'impact' && e.moveId === 'light3' && e.hit)); assert.ok(reaction(g, 'conduct'));
});

test('a real perfect dodge inside own electric field branches into a real arc counter', () => {
  let g: Arena3DCombat | undefined;
  for (let seed = 0; seed < 100; seed++) {
    const candidate = new Arena3DCombat({ seed, playMode: 'duel' }); while (!candidate.enemyFrame?.nextHit) candidate.step();
    if (candidate.enemyFrame.plan?.kind === 'double-slash') { g = candidate; break; }
  }
  assert.ok(g); const hit = g.enemyFrame!.nextHit!;
  g.step({ ...idle, command: 'skill' }); while (g.tick < hit.time - 10) g.step();
  assert.ok(isEnemyHit(hit.area, g.playerPosition, g.playerRadius));
  g.step({ moveX: -1, moveZ: 0, command: 'dodge' }); while (g.tick < hit.time) g.step();
  assert.equal(g.perfectDodges, 1); g.step({ ...idle, command: 'attack', attackPressed: true }); assert.equal(g.moveId, 'arc-counter');
  const hp = g.hp;
  g.elements.createField({ owner: 'boss', element: 'frost', ...g.playerPosition, radius: 4, tick: g.tick - 25 });
  step(g, 7); assert.ok(g.combatLog.some(e => e.kind === 'impact' && e.moveId === 'arc-counter' && e.hit)); assert.equal(g.enemyFrame!.plan, null);
  assert.equal(g.hp, hp); assert.equal(g.elements.statusFor('player', g.tick), null, 'counter protection blocks field damage and status together');
});

test('real dodge invulnerability blocks an otherwise due field pulse without applying status', () => {
  const g = quiet(); g.elements.createField({ owner: 'boss', element: 'shock', ...g.playerPosition, radius: 4, tick: 0 });
  step(g, 29); g.step({ moveX: 1, moveZ: 0, command: 'dodge' });
  assert.ok(g.dodgeTime > 0); assert.equal(g.hp, C.MAX_HP); assert.equal(g.elements.statusFor('player', g.tick), null);
  assert.equal(g.elementEvents.some(e => e.owner === 'boss' && e.kind === 'pulse'), false);
});

test('field ultimate consumes own intersecting fields once and only damages actual field contacts', () => {
  const g = quiet(); skill(g, 'skill');
  const original = g.elements.fields.find(f => f.owner === 'player')!; assert.ok(original);
  g.energy = 100; // Isolated resource precondition; earned-energy legality is covered by the full duel policy.
  const enemyField = g.elements.createField({ owner: 'boss', element: 'frost', x: 8, z: 8, tick: g.tick });
  g.step({ ...idle, command: 'ultimate' }); assert.equal(g.moveId, 'field-ultimate'); step(g, 40);
  assert.equal(g.elements.fields.some(f => f.id === original.id), false); assert.equal(g.elements.fields.some(f => f.id === enemyField.id), true);
  const explosions = g.elementEvents.filter(e => e.kind === 'detonation'); assert.equal(explosions.length, 1); assert.equal(explosions[0].damage, 28);
  step(g, 20); assert.equal(g.elementEvents.filter(e => e.kind === 'detonation').length, 1);
  const missed = quiet(); missed.energy = 100;
  missed.elements.createField({ owner: 'player', element: 'shock', x: 4, z: 2, tick: 0, radius: 1 });
  missed.step({ ...idle, command: 'ultimate' }); step(missed, 40);
  assert.equal(missed.elementEvents.find(e => e.kind === 'detonation')?.damage, 0, 'a field outside Boss contact cannot deal remote explosion damage');
});

test('misses, absent status, cooldowns and insufficient resources cannot fake elemental branches', () => {
  const missed = quiet(); missed.playerPosition = { x: 8, z: 8 }; skill(missed, 'skill');
  assert.equal(missed.elements.statusFor('boss', missed.tick), null); assert.equal(missed.reactions, 0);
  assert.ok(missed.combatLog.some(e => e.kind === 'impact' && e.moveId === 'skill' && e.hit === false));
  missed.step({ ...idle, command: 'thermal' }); assert.equal(missed.moveId, 'thermal-burst');
  const g = quiet(); skill(g, 'frost'); const count = g.combatActionCounts.frost;
  g.step({ ...idle, command: 'frost' }); assert.equal(g.combatActionCounts.frost, count);
  while (g.moveId) g.step(); g.stamina = 0; g.step({ ...idle, command: 'thermal' }); assert.equal(g.moveId, null);
  g.energy = 0; g.step({ ...idle, command: 'ultimate' }); assert.equal(g.moveId, null);
});

test('Boss seals create actual fields and three field combinations produce real elemental damage and are counter-interruptible', () => {
  for (const [element, kind, combo, expected] of [['heat', 'lane-dash', 'molten-line', 'overload'], ['frost', 'red-wave', 'melt-wave', 'melt'], ['shock', 'locked-landing', 'overload-bomb', 'overload']] as [Element, EnemyKind, string, string][]) {
    let selected: Arena3DCombat | undefined;
    for (let seed = 0; seed < 150; seed++) {
      const g = new Arena3DCombat({ seed, playMode: 'duel' });
      g.elements.createField({ owner: 'boss', element, ...g.playerPosition, tick: 0, radius: 2 });
      while (!g.enemyFrame?.nextHit && !g.result) g.step();
      if (g.enemyFrame?.plan?.kind === kind) { selected = g; break; }
    }
    assert.ok(selected); const g = selected, plan = g.enemyFrame!.plan!; assert.equal(plan.combo, combo); assert.equal(plan.hits.length, 2);
    while (g.tick < plan.hits[0].time && !g.result) g.step();
    assert.ok(g.elementEvents.some(e => e.owner === 'boss' && e.kind === 'reaction' && e.reaction === expected)); assert.ok(g.elementalDamageTaken > 0);
    if (kind === 'locked-landing') assert.ok(g.elementEvents.some(e => e.owner === 'boss' && e.kind === 'field' && e.element === 'heat'));
    const counter = new Arena3DCombat({ seed: g.learner.seed, playMode: 'duel' });
    counter.elements.createField({ owner: 'boss', element, ...counter.playerPosition, tick: 0, radius: 2 });
    while (!counter.enemyFrame?.nextHit) counter.step();
    const first = counter.enemyFrame.nextHit!, echo = counter.enemyFrame.plan!.hits[1];
    while (counter.tick < first.time - 10) counter.step();
    counter.step({ moveX: 0, moveZ: -1, command: 'dodge' }); while (counter.tick < first.time) counter.step();
    assert.equal(counter.perfectDodges, 1); counter.step({ ...idle, command: 'attack', attackPressed: true });
    while (counter.tick <= echo.time) counter.step();
    assert.ok(counter.combatLog.some(e => e.kind === 'impact' && e.moveId === 'dodge-counter' && e.hit));
    assert.equal(counter.combatLog.some(e => e.kind === 'enemy-strike' && e.enemyHitId === echo.id), false);
  }
  for (const kind of ['frost-seal', 'shock-seal'] as const) {
    let chosen: Arena3DCombat | undefined;
    for (let seed = 0; seed < 150; seed++) {
      const g = new Arena3DCombat({ seed, playMode: 'duel' }); while (!g.enemyFrame?.nextHit) g.step();
      if (g.enemyFrame.plan?.kind === kind) { chosen = g; break; }
    }
    assert.ok(chosen); const g = chosen, hit = g.enemyFrame!.nextHit!;
    while (g.tick < hit.time) g.step(); assert.ok(g.elements.fields.some(f => f.owner === 'boss' && f.element === hit.element));
    const before = g.elementalDamageTaken; step(g, 30); assert.ok(g.elementalDamageTaken > before);
  }
});

test('lethal elemental pulses stop later opposing pulses and terminal games remain immutable', () => {
  for (const firstOwner of ['boss', 'player'] as const) {
    const g = quiet(); if (firstOwner === 'boss') g.hp = 1; else g.bossHp = 1;
    g.elements.createField({ owner: firstOwner, element: 'heat', ...(firstOwner === 'boss' ? g.playerPosition : g.bossPosition), tick: 0 });
    g.elements.createField({ owner: firstOwner === 'boss' ? 'player' : 'boss', element: 'shock', ...(firstOwner === 'boss' ? g.bossPosition : g.playerPosition), tick: 0 });
    step(g, 30); assert.equal(g.result, firstOwner === 'boss' ? 'lose' : 'win');
    assert.equal(firstOwner === 'boss' ? g.bossHp : g.hp, firstOwner === 'boss' ? C.DUEL_BOSS_HP : C.MAX_HP);
    const snapshot = JSON.stringify(g); step(g, 120); assert.equal(JSON.stringify(g), snapshot);
  }
});
