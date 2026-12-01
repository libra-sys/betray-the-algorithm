import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG, MOVE_DEFINITIONS } from '../src/arena3d-engine';

const idle = { moveX: 0, moveZ: 0 };
const held = { ...idle, chargeHeld: true };
function quiet() { const game = new Arena3DCombat({ playMode: 'duel' }); game.enemy!.interrupt(0, 1000); return game; }

test('held heavy has a bounded preparation state without invented hits or action samples', () => {
  const game = quiet(), originalHp = game.bossHp;
  for (let tick = 0; tick < 39; tick++) game.step(held);
  assert.equal(game.chargingHeavy, true); assert.equal(game.heavyChargeLevel, 1);
  assert.equal(game.moveId, null); assert.equal(game.bossHp, originalHp);
  assert.equal(game.combatActionCounts.heavy, 0); assert.equal(game.history.length, 0);
  for (let tick = 0; tick < 60; tick++) game.step(held);
  assert.equal(game.heavyChargeLevel, 1);
  game.step({ ...idle, command: 'heavy', charge: .8 });
  assert.equal(game.chargingHeavy, false); assert.equal(game.heavyChargeLevel, 0);
  assert.equal(game.moveId, 'charged-heavy'); assert.equal(game.bossHp, originalHp);
  for (let tick = 0; tick < 30; tick++) game.step(idle);
  assert.equal(originalHp - game.bossHp, MOVE_DEFINITIONS['charged-heavy'].damage);
});

test('release, guard, dodge, and hurt interrupt visual charge without auto-releasing an attack', () => {
  for (const interrupt of [idle, { ...held, guard: true }, { ...held, command: 'dodge' as const }]) {
    const game = quiet(); for (let i = 0; i < 20; i++) game.step(held);
    game.step(interrupt); assert.equal(game.chargingHeavy, false); assert.equal(game.heavyChargeLevel, 0);
    assert.equal(game.combatActionCounts.heavy, 0);
  }
  const game = quiet(); game.step(held); game.hurtStun = .2; game.step(held);
  assert.equal(game.chargingHeavy, false); assert.equal(game.heavyChargeLevel, 0);
});

test('the 31/32-tick full-charge boundary and interruption use the same state as actual release damage', () => {
  for (const frames of [31, 32]) {
    const game = quiet(); for (let i = 0; i < frames; i++) game.step(held);
    const level = game.heavyChargeLevel;
    assert.equal(level >= 1, frames === 32);
    game.step({ ...idle, command: 'heavy', charge: level * ARENA3D_CONFIG.HEAVY_CHARGE_THRESHOLD });
    assert.equal(game.moveId, frames === 32 ? 'charged-heavy' : 'heavy');
  }
  const interrupted = quiet(); for (let i = 0; i < 40; i++) interrupted.step(held);
  interrupted.hurtStun = .2; interrupted.step(held); assert.equal(interrupted.heavyChargeLevel, 0);
  for (let i = 0; i < 20; i++) interrupted.step(held);
  assert.ok(interrupted.heavyChargeLevel < 1);
  const release = interrupted.heavyChargeLevel * ARENA3D_CONFIG.HEAVY_CHARGE_THRESHOLD;
  interrupted.step({ ...idle, command: 'heavy', charge: release }); assert.equal(interrupted.moveId, 'heavy');
});
