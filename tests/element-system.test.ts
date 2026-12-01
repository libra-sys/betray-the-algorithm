import test from 'node:test';
import assert from 'node:assert/strict';
import { ElementSystem, type Element, type ElementOwner } from '../src/element-system';
const inside = { player: { x: 0, z: 0 }, boss: { x: 0, z: 0 } };

test('fields delay real pulses, never friendly fire or duplicate same-tick damage, and expire', () => {
  const e = new ElementSystem(); e.createField({ owner: 'player', element: 'shock', x: 0, z: 0, tick: 0 });
  assert.deepEqual(e.step(29, inside), []);
  const pulse = e.step(30, inside); assert.equal(pulse.length, 1); assert.equal(pulse[0].target, 'boss'); assert.equal(pulse[0].source, 'player');
  assert.deepEqual(e.step(30, inside), []); assert.deepEqual(e.step(74, inside), []); assert.equal(e.step(75, inside).length, 1);
  assert.equal(e.statusFor('boss', 75), null, 'caller must confirm actual damage before applying hit');
  assert.deepEqual(e.step(270, inside), []); assert.equal(e.fields.length, 0);
});

test('being outside a field means no hit; late stepping never fabricates prior position hits', () => {
  const e = new ElementSystem(); e.createField({ owner: 'boss', element: 'frost', x: 0, z: 0, tick: 0 });
  assert.deepEqual(e.step(120, { player: { x: 9, z: 9 }, boss: { x: 0, z: 0 } }), []);
  assert.deepEqual(e.step(121, inside), []); assert.equal(e.step(165, inside).length, 1);
  assert.equal(e.fields[0].pulseDamage, 1);
});

test('field count is bounded per owner; detonation consumes only own live intersecting fields once', () => {
  const e = new ElementSystem();
  for (const owner of ['player', 'boss'] as const) for (let i = 0; i < 5; i++) e.createField({ owner, element: 'heat', x: i * 2, z: 0, radius: 1, tick: i });
  assert.equal(e.fields.length, 6); assert.equal(e.fields.filter(f => f.owner === 'boss').length, 3);
  const consumed = e.detonate({ owner: 'player', tick: 10, center: { x: 4, z: 0 }, radius: .5 });
  assert.equal(consumed.length, 1); assert.equal(consumed[0].x, 4);
  assert.deepEqual(e.detonate({ owner: 'player', tick: 10, center: { x: 4, z: 0 }, radius: .5 }), []);
  assert.equal(e.fields.filter(f => f.owner === 'boss').length, 3);
  assert.equal(e.consumeField(consumed[0].id, 10), null);
  const id = e.fields[0].id; assert.ok(e.consumeField(id, 10)); assert.equal(e.consumeField(id, 10), null);
});

test('all symmetric elemental pairs react once with consumed status and safe separate Boss bonuses', () => {
  const pairs: [Element, Element, string][] = [['shock', 'heat', 'overload'], ['frost', 'heat', 'melt'], ['shock', 'frost', 'superconduct']];
  for (const [a, b, id] of pairs) for (const reverse of [false, true]) for (const source of ['player', 'boss'] as const) {
    const target: ElementOwner = source === 'player' ? 'boss' : 'player', e = new ElementSystem();
    const first = reverse ? b : a, second = reverse ? a : b;
    assert.equal(e.applyHit({ source, target, element: first, tick: 0 }), null);
    const reaction = e.applyHit({ source, target, element: second, tick: 10 }); assert.equal(reaction?.id, id);
    assert.ok(reaction!.bonusDamage >= (source === 'player' ? 12 : 3)); assert.ok(reaction!.bonusDamage <= (source === 'player' ? 40 : 6));
    assert.equal(e.statusFor(target, 10), null);
    assert.equal(e.applyHit({ source, target, element: first, tick: 11 }), null);
    assert.equal(e.applyHit({ source, target, element: second, tick: 12 }), null, 'cooldown disallows immediate recursion');
    assert.equal(e.fields.length, 0, 'reaction cannot silently spawn more damage sources');
  }
});

test('physical heavy shatters frost; only an explicit finisher conducts shock, and TTL expires', () => {
  const e = new ElementSystem(); e.applyHit({ source: 'player', target: 'boss', element: 'frost', tick: 0 });
  assert.equal(e.applyHit({ source: 'player', target: 'boss', element: 'physical', tick: 1 }), null);
  assert.equal(e.applyHit({ source: 'player', target: 'boss', element: 'physical', heavy: true, tick: 2 })?.id, 'shatter');
  e.applyHit({ source: 'player', target: 'boss', element: 'shock', tick: 50 });
  assert.equal(e.applyHit({ source: 'player', target: 'boss', element: 'physical', tick: 51 }), null);
  assert.equal(e.applyHit({ source: 'player', target: 'boss', element: 'physical', finisher: true, tick: 52 })?.id, 'conduct');
  e.applyHit({ source: 'player', target: 'boss', element: 'frost', tick: 100 });
  assert.equal(e.statusFor('boss', 340), null);
  assert.equal(e.applyHit({ source: 'player', target: 'boss', element: 'physical', heavy: true, tick: 340 }), null);
  assert.equal(e.applyHit({ source: 'player', target: 'player', element: 'heat', tick: 341 }), null); assert.equal(e.statusFor('player', 341), null);
});

test('finite field/status replay is deterministic over a long simulated duel', () => {
  const replay = () => {
    const e = new ElementSystem(), output: unknown[] = [];
    for (let tick = 0; tick <= 10800; tick++) {
      if (tick % 60 === 0) e.createField({ owner: tick % 120 === 0 ? 'boss' : 'player', element: (['shock', 'frost', 'heat'] as const)[tick / 60 % 3], x: 0, z: 0, tick });
      for (const pulse of e.step(tick, inside)) output.push(e.applyHit({ source: pulse.source, target: pulse.target, element: pulse.element, tick }));
      assert.ok(e.fields.length <= 6);
    }
    return { output, fields: e.fields };
  };
  assert.deepEqual(replay(), replay());
});
