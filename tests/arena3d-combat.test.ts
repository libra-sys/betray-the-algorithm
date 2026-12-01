import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG as C, MOVE_DEFINITIONS, distanceXZ, type ArenaCommand } from '../src/arena3d-engine';
const STEP = 1 / 60, idle = { moveX: 0, moveZ: 0 };
function advance(g: Arena3DCombat, seconds: number) { for (let i = 0; i < Math.round(seconds / STEP); i++) g.step(); }
function sandbox() { const g = new Arena3DCombat(); g.phase = 'recover'; g.phaseTime = 1000; return g; }
function finish(g: Arena3DCombat) { for (let i = 0; g.moveId && i < 300; i++) g.step(); assert.equal(g.moveId, null); }
function chain(g: Arena3DCombat, command: ArenaCommand) {
  for (let i = 0; g.moveId && i < 300; i++) { const d = MOVE_DEFINITIONS[g.moveId]; if (g.movePhase === 'recovery' && g.moveElapsed + 1e-9 >= d.startup + d.active + d.recovery * .55) break; g.step(); }
  g.step({ ...idle, command });
}
function warning(executeAfter = STEP) { const g = new Arena3DCombat(); g.learner.frozen = true; g.lock(); g.learner.frozen = false; g.phaseTime = executeAfter; return g; }

test('moves have startup, one active impact and recovery instead of immediate damage', () => {
  const g = sandbox(); g.step({ ...idle, command: 'attack' });
  assert.equal(g.moveId, 'light1'); assert.equal(g.movePhase, 'startup'); assert.equal(g.damageDealt, 0);
  advance(g, .12); assert.equal(g.damageDealt, MOVE_DEFINITIONS.light1.damage); assert.ok(g.moveProgress > 0);
  const after = g.damageDealt; advance(g, .1); assert.equal(g.damageDealt, after); assert.equal(g.movePhase, 'recovery'); finish(g);
  assert.equal(g.combatLog.filter(e => e.kind === 'impact').length, 1);
});
test('J-J-J has three distinct stages and J-H / J-J-H produce different routes', () => {
  const normal = sandbox(); normal.step({ ...idle, command: 'attack' }); chain(normal, 'attack'); assert.equal(normal.moveId, 'light2'); chain(normal, 'attack'); assert.equal(normal.moveId, 'light3'); finish(normal);
  assert.deepEqual(normal.combatLog.filter(e => e.kind === 'impact').map(e => e.moveId), ['light1', 'light2', 'light3']);
  const thrust = sandbox(); thrust.step({ ...idle, command: 'attack' }); chain(thrust, 'heavy'); assert.equal(thrust.moveId, 'thrust'); finish(thrust);
  const sweep = sandbox(); sweep.step({ ...idle, command: 'attack' }); chain(sweep, 'attack'); chain(sweep, 'heavy'); assert.equal(sweep.moveId, 'sweep'); finish(sweep);
  assert.ok(MOVE_DEFINITIONS.thrust.lunge > 0); assert.ok(MOVE_DEFINITIONS.sweep.arc > MOVE_DEFINITIONS.thrust.arc);
  assert.notEqual(thrust.damageDealt, sweep.damageDealt); assert.ok(distanceXZ(thrust.playerPosition, thrust.bossPosition) < 2);
});
test('K-J and U-J have actual timed follow-up moves', () => {
  const dodge = sandbox(); dodge.step({ moveX: 1, moveZ: 0, command: 'dodge' }); advance(dodge, .3); assert.ok(dodge.dodgeFollowWindow > 0);
  dodge.step({ ...idle, command: 'attack' }); assert.equal(dodge.moveId, 'dodge-follow'); finish(dodge);
  const skill = sandbox(); skill.step({ ...idle, command: 'skill' }); assert.ok(skill.skillCd > 0); chain(skill, 'attack'); assert.equal(skill.moveId, 'skill-follow'); finish(skill);
  assert.deepEqual(skill.combatLog.filter(e => e.kind === 'impact').map(e => e.moveId), ['skill', 'skill-follow']);
});
test('F succeeds only inside the real circle on the execution tick and enables a range-limited riposte', () => {
  const g = warning(); const history = g.history.length; g.step({ ...idle, command: 'parry' });
  assert.equal(g.lastDefense, 'parry'); assert.equal(g.hp, C.MAX_HP); assert.equal(g.counterWindow, C.COUNTER_WINDOW);
  assert.equal(g.lastUpdate!.reward, -1); assert.equal(g.history.length, history); assert.equal(g.combatActionCounts.parry, 1);
  finish(g); g.step({ ...idle, command: 'attack' }); assert.equal(g.moveId, 'riposte'); finish(g); assert.equal(g.lastDamage, MOVE_DEFINITIONS.riposte.damage);
  const outside = warning(); outside.lockedPosition = { x: 5, z: 5 }; outside.step({ ...idle, command: 'parry' }); assert.equal(outside.counterWindow, 0); assert.notEqual(outside.lastDefense, 'parry');
  const miss = warning(); miss.step({ ...idle, command: 'parry' }); finish(miss); miss.bossPosition = { x: 0, z: -8 }; miss.step({ ...idle, command: 'attack' }); finish(miss); assert.equal(miss.lastDamage, 0);
});
test('parry first and last legal execution ticks work; the next tick is not invulnerable', () => {
  for (const ticks of [1, 11]) { const g = warning(ticks * STEP); g.step({ ...idle, command: 'parry' }); advance(g, (ticks - 1) * STEP); assert.equal(g.lastDefense, 'parry'); assert.equal(g.hp, C.MAX_HP); }
  const late = warning(12 * STEP); late.step({ ...idle, command: 'parry' }); advance(late, 11 * STEP); assert.equal(late.lastDefense, 'hit'); assert.equal(late.hp, C.MAX_HP - 4); assert.equal(late.counterWindow, 0);
});

test('a successful F accepts an immediate one-tick J riposte without waiting for F recovery', () => {
  const game = warning(); game.step({ ...idle, command: 'parry' });
  assert.equal(game.lastDefense, 'parry'); assert.equal(game.moveId, 'parry'); assert.equal(game.movePhase, 'active');
  game.step({ ...idle, command: 'attack', attackPressed: true });
  assert.equal(game.moveId, 'riposte'); assert.equal(game.counterWindow, 0); assert.equal(game.parryWindow, 0);
  finish(game); assert.equal(game.lastDamage, MOVE_DEFINITIONS.riposte.damage);
  assert.equal(game.combatLog.filter(event => event.kind === 'move-start' && event.moveId === 'riposte').length, 1);
  const unsuccessful = sandbox(); unsuccessful.step({ ...idle, command: 'parry' });
  unsuccessful.step({ ...idle, command: 'attack', attackPressed: true });
  assert.equal(unsuccessful.counterWindow, 0); assert.equal(unsuccessful.moveId, 'parry');
  assert.equal(unsuccessful.combatLog.some(event => event.kind === 'move-start' && event.moveId === 'riposte'), false);
});
test('G drains stamina, reduces but does not eliminate damage, and branches to J or H counter', () => {
  for (const [command, expected] of [['attack', 'guard-counter'], ['heavy', 'guard-heavy']] as const) {
    const g = warning(); const stamina = g.stamina, samples = g.history.length;
    g.step({ ...idle, guard: true }); assert.equal(g.lastDefense, 'guard'); assert.equal(g.hp, C.MAX_HP - C.GUARD_DAMAGE); assert.ok(g.stamina < stamina - C.GUARD_IMPACT_COST);
    assert.equal(g.lastUpdate!.reward, .25); assert.equal(g.history.length, samples); assert.equal(g.combatActionCounts.guard, 1);
    g.step({ ...idle, command }); assert.equal(g.moveId, expected); assert.equal(g.guarding, false); finish(g); assert.ok(g.lastDamage > 0);
  }
  const weak = warning(); weak.stamina = 2; weak.step({ ...idle, guard: true }); assert.equal(weak.lastDefense, 'hit'); assert.equal(weak.hp, C.MAX_HP - 4);
  const held = sandbox(); advance(held, .1); const before = held.stamina; for (let i = 0; i < 60; i++) held.step({ ...idle, guard: true }); assert.ok(held.stamina < before); assert.equal(held.trainingCounts.attack, 0);
});
test('counter and combo windows expire rather than granting permanent branch rewards', () => {
  const parry = warning(); parry.step({ ...idle, command: 'parry' }); advance(parry, 1.1); parry.step({ ...idle, command: 'attack' }); assert.equal(parry.moveId, 'light1');
  const guard = warning(); guard.step({ ...idle, guard: true }); advance(guard, 1.1); guard.step({ ...idle, command: 'heavy' }); assert.equal(guard.moveId, 'heavy');
  const combo = sandbox(); combo.step({ ...idle, command: 'attack' }); finish(combo); advance(combo, 1); combo.step({ ...idle, command: 'heavy' }); assert.equal(combo.moveId, 'heavy'); assert.equal(combo.comboStep, 0);
});
test('startup dodge cancellation prevents pending damage; active attacks cannot be dodge-cancelled', () => {
  const cancel = sandbox(); cancel.step({ ...idle, command: 'heavy' }); advance(cancel, .06); cancel.step({ moveX: 1, moveZ: 0, command: 'dodge' });
  assert.equal(cancel.moveId, null); assert.ok(cancel.dodgeTime > 0); advance(cancel, 1); assert.equal(cancel.damageDealt, 0); assert.equal(cancel.combatLog.filter(e => e.kind === 'impact').length, 0);
  assert.ok(cancel.combatLog.some(e => e.kind === 'cancel' && e.moveId === 'heavy'));
  const active = sandbox(); active.step({ ...idle, command: 'heavy' }); advance(active, .34); assert.equal(active.movePhase, 'active'); const stamina = active.stamina;
  assert.equal(active.act('dodge'), false); assert.equal(active.stamina, stamina); assert.equal(active.moveId, 'heavy');
});
test('resources, skill cooldown and the 100-energy ultimate are enforced without partial acceptance', () => {
  const exhausted = sandbox(); exhausted.stamina = 0;
  for (const command of ['attack', 'dodge', 'feint', 'heavy', 'skill', 'parry'] as const) assert.equal(exhausted.act(command), false);
  assert.equal(exhausted.moveId, null); assert.equal(exhausted.history.length, 0);
  const skill = sandbox(); assert.equal(skill.act('skill'), true); finish(skill); const stamina = skill.stamina; assert.equal(skill.act('skill'), false); assert.equal(skill.stamina, stamina); advance(skill, 4); assert.equal(skill.act('skill'), true);
  const ultimate = sandbox(); ultimate.energy = 99; assert.equal(ultimate.act('ultimate'), false); assert.equal(ultimate.energy, 99);
  ultimate.energy = 100; assert.equal(ultimate.act('ultimate'), true); assert.equal(ultimate.energy, 0); assert.equal(ultimate.damageDealt, 0); advance(ultimate, 37 * STEP); assert.equal(ultimate.damageDealt, 0); ultimate.step();
  assert.equal(ultimate.lastDamage, MOVE_DEFINITIONS.ultimate.damage); const damage = ultimate.damageDealt; advance(ultimate, .24); assert.equal(ultimate.damageDealt, damage); finish(ultimate); assert.equal(ultimate.combatLog.filter(e => e.kind === 'impact').length, 1);
});
test('impact uses frozen facing and true XZ range; charged heavy differs from uncharged heavy', () => {
  const behind = sandbox(); behind.step({ ...idle, command: 'attack' }); behind.bossPosition = { x: 0, z: 4 }; finish(behind); assert.equal(behind.lastDamage, 0);
  const beyond = sandbox(); beyond.energy = 100; beyond.bossPosition = { x: 0, z: -3.01 }; beyond.step({ ...idle, command: 'ultimate' }); finish(beyond); assert.equal(beyond.lastDamage, 0);
  const normal = sandbox(); normal.step({ ...idle, command: 'heavy', charge: .2 }); assert.equal(normal.moveId, 'heavy'); finish(normal);
  const charged = sandbox(); charged.step({ ...idle, command: 'heavy', charge: 1 }); assert.equal(charged.moveId, 'charged-heavy'); finish(charged); assert.ok(charged.lastDamage > normal.lastDamage);
});
test('only actual hits and successful defenses earn energy; new attacks remain attack cues', () => {
  const miss = sandbox(); miss.bossPosition = { x: 0, z: -8 }; miss.step({ ...idle, command: 'skill' }); finish(miss); assert.equal(miss.energy, C.INITIAL_ENERGY); assert.equal(miss.trainingCounts.attack, 1);
  const hit = sandbox(); hit.step({ ...idle, command: 'attack' }); finish(hit); assert.equal(hit.energy, C.INITIAL_ENERGY + 8);
  const feint = sandbox(); feint.step({ ...idle, command: 'feint' }); finish(feint); assert.equal(feint.energy, C.INITIAL_ENERGY); assert.equal(feint.damageDealt, 0);
});
test('the expanded move and defense input stream is deterministic with the same seed', () => {
  const a = new Arena3DCombat({ seed: 92 }), b = new Arena3DCombat({ seed: 92 });
  const commands = ['attack', 'heavy', 'skill', 'parry', 'dodge', 'ultimate', 'feint'] as const;
  for (let i = 0; i < 2700; i++) {
    const input = { moveX: i % 240 < 120 ? .4 : -.4, moveZ: i % 360 < 180 ? .2 : -.2, command: i % 24 === 0 ? commands[Math.floor(i / 24) % commands.length] : undefined, guard: i % 180 > 140, charge: i % 2 ? .3 : 1 };
    a.step(input); b.step(input);
  }
  assert.deepEqual(a.combatLog, b.combatLog); assert.equal(a.learner.snapshot(), b.learner.snapshot()); assert.deepEqual(a.playerPosition, b.playerPosition); assert.deepEqual(a.combatActionCounts, b.combatActionCounts);
});
test('an early single heavy release is buffered into the legal branch exactly once', () => {
  const g = sandbox(); g.step({ ...idle, command: 'attack' }); advance(g, .25);
  assert.equal(g.movePhase, 'recovery'); g.step({ ...idle, command: 'heavy', charge: 1 });
  assert.equal(g.moveId, 'light1'); assert.equal(g.bufferedCommand, 'heavy'); assert.ok(g.bufferRemaining <= .15);
  advance(g, 1.2); assert.equal(g.bufferedCommand, null);
  assert.equal(g.combatActionCounts.heavy, 1); assert.equal(g.combatLog.filter(e => e.kind === 'impact' && e.moveId === 'thrust').length, 1);
});
test('held J followed by a single early H release replaces the pending light route', () => {
  for (const [heldFrames, expected] of [[20, ['light1', 'thrust']], [46, ['light1', 'light2', 'sweep']]] as const) {
    const g = sandbox();
    for (let i = 0; i < heldFrames; i++) g.step({ ...idle, command: 'attack' });
    assert.equal(g.bufferedCommand, 'attack');
    g.step({ ...idle, command: 'heavy', charge: .1 });
    assert.equal(g.bufferedCommand, 'heavy');
    advance(g, 1);
    assert.deepEqual(g.combatLog.filter(e => e.kind === 'move-start').map(e => e.moveId), [...expected]);
    assert.equal(g.combatActionCounts.heavy, 1);
  }
});
test('resumed held J cannot steal a heavy branch already buffered by H', () => {
  const g = sandbox(); for (let i = 0; i < 20; i++) g.step({ ...idle, command: 'attack' });
  g.step({ ...idle, command: 'heavy' });
  for (let i = 0; i < 5; i++) g.step({ ...idle, command: 'attack' });
  assert.equal(g.moveId, 'thrust'); assert.equal(g.combatActionCounts.heavy, 1);
  assert.deepEqual(g.combatLog.filter(e => e.kind === 'move-start').map(e => e.moveId), ['light1', 'thrust']);
});
test('buffered attacks expire without execution when stamina is insufficient', () => {
  const g = sandbox(); g.step({ ...idle, command: 'attack' }); advance(g, .25); g.stamina = 0;
  g.step({ ...idle, command: 'heavy' }); assert.equal(g.bufferedCommand, 'heavy');
  advance(g, .2); assert.equal(g.bufferedCommand, null); assert.equal(g.combatActionCounts.heavy, 0);
  advance(g, 1); assert.ok(g.stamina > MOVE_DEFINITIONS.heavy.cost); assert.equal(g.combatActionCounts.heavy, 0);
  g.step({ ...idle, command: 'heavy' }); assert.equal(g.moveId, 'heavy');
});
test('offensive buffering cannot bypass skill cooldown or ultimate energy', () => {
  for (const command of ['skill', 'ultimate'] as const) {
    const g = sandbox(); g.step({ ...idle, command: 'attack' }); advance(g, .25); g.skillCd = .5; g.energy = 0;
    g.step({ ...idle, command }); assert.equal(g.bufferedCommand, command);
    advance(g, 1); assert.equal(g.bufferedCommand, null); assert.equal(g.combatActionCounts[command], 0);
    assert.equal(g.combatLog.some(e => e.kind === 'move-start' && e.moveId === command), false);
  }
});
test('offensive input outside the short recovery buffer is not saved indefinitely', () => {
  const g = sandbox(); g.step({ ...idle, command: 'attack' }); chain(g, 'attack'); chain(g, 'attack');
  while (g.movePhase !== 'recovery') g.step();
  g.step({ ...idle, command: 'heavy' }); assert.equal(g.bufferedCommand, null);
  advance(g, 1); assert.equal(g.combatActionCounts.heavy, 0);
});
test('parry is never auto-delayed and new defense cancels a buffered offensive intent', () => {
  const parry = sandbox(); parry.step({ ...idle, command: 'attack' }); advance(parry, .25); parry.step({ ...idle, command: 'parry' });
  assert.equal(parry.bufferedCommand, null); advance(parry, .5); assert.equal(parry.combatActionCounts.parry, 0); assert.equal(parry.parryWindow, 0);
  const dodge = sandbox(); dodge.step({ ...idle, command: 'attack' }); advance(dodge, .25); dodge.step({ ...idle, command: 'heavy' }); assert.equal(dodge.bufferedCommand, 'heavy');
  dodge.step({ moveX: 1, moveZ: 0, command: 'dodge' }); assert.ok(dodge.dodgeTime > 0); assert.equal(dodge.bufferedCommand, null); advance(dodge, 1); assert.equal(dodge.combatActionCounts.heavy, 0);
  const guard = sandbox(); guard.step({ ...idle, command: 'attack' }); advance(guard, .25); guard.step({ ...idle, command: 'heavy' }); guard.step({ ...idle, guard: true }); assert.equal(guard.bufferedCommand, null); advance(guard, 1); assert.equal(guard.combatActionCounts.heavy, 0);
});
test('attack movement preserves its locked visual facing and a rejected dodge cannot turn it', () => {
  const g = sandbox(); g.step({ ...idle, command: 'heavy' }); const aim = { ...g.moveFacing };
  for (let i = 0; i < 20; i++) g.step({ moveX: 1, moveZ: 0 });
  assert.deepEqual(g.playerFacing, aim); assert.equal(g.movePhase, 'active');
  g.step({ moveX: 1, moveZ: 0, command: 'dodge' });
  assert.equal(g.combatActionCounts.dodge, 0); assert.equal(g.dodgeTime, 0); assert.deepEqual(g.playerFacing, aim);
});
test('guarding while moving backwards still faces the attacker and blocks the actual circle', () => {
  const g = warning(); g.step({ moveX: 0, moveZ: 1, guard: true });
  assert.equal(g.lastDefense, 'guard'); assert.equal(g.hp, C.MAX_HP - C.GUARD_DAMAGE); assert.ok(g.playerFacing.z < 0);
});
