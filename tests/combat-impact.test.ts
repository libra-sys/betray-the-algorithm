import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { impactFreezeMs, impactPower } from '../src/combat-impact';

test('misses and blocked zero-damage attempts cannot award a hit-stop accent', () => {
  assert.equal(impactFreezeMs({ tick: 1, kind: 'impact', moveId: 'ultimate', hit: false, damage: 0 }), 0);
  assert.equal(impactFreezeMs({ tick: 1, kind: 'impact', moveId: 'charged-heavy', hit: true, damage: 0 }), 0);
  assert.equal(impactPower({ tick: 1, kind: 'impact', moveId: 'ultimate', hit: false }), 0);
  assert.equal(impactFreezeMs({ tick: 1, kind: 'move-start', moveId: 'ultimate' }), 0);
});
test('the three light contacts and charged finisher have increasing brief accents', () => {
  const ids = ['light1', 'light2', 'light3', 'charged-heavy'] as const;
  const events = ids.map(moveId => ({ tick: 1, kind: 'impact' as const, moveId, hit: true, damage: 4 }));
  const times = events.map(impactFreezeMs), powers = events.map(impactPower);
  for (let i = 1; i < ids.length; i++) { assert.ok(times[i] > times[i - 1]); assert.ok(powers[i] > powers[i - 1]); }
  assert.ok(Math.max(...times) < 90);
});
