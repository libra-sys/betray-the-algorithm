import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, distanceXZ } from '../src/arena3d-engine';

test('body separation without movement input cannot invent a voluntary action sample', () => {
  const game = new Arena3DCombat({ playMode: 'duel', campaign: true });
  game.enemy!.interrupt(0, 1000);
  game.protocol.createField({ owner: 'player', kind: 'record', ...game.playerPosition, tick: 0, radius: 2.8, durationTicks: 480 });
  for (let i = 0; i < 60; i++) game.step();
  // Isolate a legitimate collision boundary: ORACLE has moved into the player's body,
  // and ZERO's controls are neutral. This setup is a simulation fixture, not a playthrough.
  const old = { ...game.playerPosition };
  game.bossPosition = { x: old.x, z: old.z - .2 }; game.enemy!.position = { ...game.bossPosition };
  const before = { facts: game.protocol.evidence.length, history: game.history.length };
  game.step({ moveX: 0, moveZ: 0 });
  assert.ok(distanceXZ(old, game.playerPosition) > .1, 'body separation still physically occurs');
  assert.equal(game.protocol.evidence.length, before.facts, 'collision is not a chosen retreat');
  assert.equal(game.history.length, before.history);
});

function observedGame() {
  const game = new Arena3DCombat({ playMode: 'duel', campaign: true });
  game.enemy!.interrupt(0, 1000);
  game.protocol.createField({ owner: 'player', kind: 'record', ...game.playerPosition, tick: 0, radius: 2.8, durationTicks: 480 });
  return game;
}

for (const [moveZ, action] of [[-1, 'advance'], [1, 'retreat']] as const) test(`a genuine voluntary ${action} is still observed and recorded`, () => {
  const game = observedGame(), old = { ...game.playerPosition };
  game.step({ moveX: 0, moveZ });
  assert.ok(distanceXZ(old, game.playerPosition) > .05);
  assert.equal(game.history.at(-1), action);
  assert.equal(game.protocol.evidence.at(-1)?.action, action);
});

test('an approach command physically pushed into retreat cannot create either voluntary radial label', () => {
  const game = observedGame(), old = { ...game.playerPosition };
  game.bossPosition = { x: old.x, z: old.z - .2 }; game.enemy!.position = { ...game.bossPosition };
  const before = { facts: game.protocol.evidence.length, truth: game.protocol.truth.length, history: game.history.length };
  game.step({ moveX: 0, moveZ: -1 });
  assert.ok(game.playerPosition.z > old.z + .1, 'physical separation actually reverses the approach command');
  assert.equal(game.protocol.evidence.length, before.facts);
  assert.equal(game.protocol.truth.length, before.truth);
  assert.equal(game.history.length, before.history);
});

test('a strafe with collision-induced radial motion does not manufacture a retreat', () => {
  const game = observedGame(), old = { ...game.playerPosition };
  game.bossPosition = { x: old.x, z: old.z - .2 }; game.enemy!.position = { ...game.bossPosition };
  game.step({ moveX: 1, moveZ: 0 });
  assert.ok(game.playerPosition.x > old.x && game.playerPosition.z > old.z + .1, 'real strafe and forced separation both occur');
  assert.equal(game.protocol.evidence.length, 0);
  assert.equal(game.history.length, 0);
});

test('movement blocked by hurt stun cannot turn physical separation into a chosen action', () => {
  const game = observedGame(), old = { ...game.playerPosition };
  game.bossPosition = { x: old.x, z: old.z - .2 }; game.enemy!.position = { ...game.bossPosition };
  game.hurtStun = .2;
  game.step({ moveX: 0, moveZ: -1 });
  assert.ok(distanceXZ(old, game.playerPosition) > .1);
  assert.equal(game.protocol.evidence.length, 0);
  assert.equal(game.history.length, 0);
});
