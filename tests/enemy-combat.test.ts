import assert from 'node:assert/strict';
import test from 'node:test';
import { EnemyController, isEnemyHit, type EnemyArea, type EnemyFrame, type EnemyKind } from '../src/enemy-combat';
import { ElementSystem, type Element } from '../src/element-system';

test('enemy geometry includes finite cone and rounded lane edges without infinite wedges', () => {
  const cone: EnemyArea = { type: 'cone', x: 0, z: 0, direction: { x: 0, z: 1 }, range: 3, halfAngle: Math.PI / 4 };
  assert.equal(isEnemyHit(cone, { x: 0, z: 3.2 }, .3), true);
  assert.equal(isEnemyHit(cone, { x: 0, z: 3.4 }, .3), false);
  assert.equal(isEnemyHit(cone, { x: 0, z: -1 }, .3), false);
  assert.equal(isEnemyHit(cone, { x: 2, z: 2 }, 0), true);
  assert.equal(isEnemyHit(cone, { x: 2, z: 1 }, .1), false);
  const lane: EnemyArea = { type: 'lane', x: 0, z: 0, direction: { x: 0, z: 1 }, length: 5, width: 1 };
  assert.equal(isEnemyHit(lane, { x: .7, z: 2 }, .3), true);
  assert.equal(isEnemyHit(lane, { x: .8, z: 5.3 }, .3), false);
  assert.equal(isEnemyHit(lane, { x: 0, z: -1 }, .3), false);
  assert.equal(isEnemyHit({ type: 'circle', x: 2, z: 2, radius: 1 }, { x: 3.3, z: 2 }, .3), true);
});

function firstPlan(seed: number, distance = 3) {
  const enemy = new EnemyController({ seed, position: { x: 0, z: 0 } });
  const frame = enemy.update({ tick: 90, dt: 1 / 60, player: { x: 0, z: distance }, chooseAction: () => 'attack' });
  assert.ok(frame.plan);
  return { enemy, frame, plan: frame.plan };
}

test('protocol audit plans distinguish area denial from two frozen retreat checks', () => {
  const found = new Map<EnemyKind, { enemy: EnemyController; frame: EnemyFrame }>();
  for (let seed = 0; seed < 300 && found.size < 2; seed++) {
    const enemy = new EnemyController({ seed, position: { x: 0, z: 0 } });
    const frame = enemy.update({ tick: 90, dt: 1 / 60, player: { x: 0, z: 3 }, protocol: true, chooseAction: () => 'attack' });
    if (frame.plan?.kind === 'frost-seal' || frame.plan?.kind === 'shock-seal') found.set(frame.plan.kind, { enemy, frame });
  }
  assert.equal(found.size, 2);
  const denial = found.get('frost-seal')!.frame.plan!;
  assert.equal(denial.hits[0].area.type, 'circle');
  assert.equal(denial.hits[0].field?.radius, 2.2);
  const { enemy, frame } = found.get('shock-seal')!, plan = frame.plan!;
  assert.equal(plan.hits.length, 2); assert.equal(plan.hits[1].time - plan.hits[0].time, 36);
  const original = structuredClone(plan.hits);
  enemy.update({ tick: plan.firstTime, dt: 1 / 60, player: { x: 8, z: -8 }, protocol: true });
  const second = enemy.update({ tick: plan.hits[1].time, dt: 1 / 60, player: { x: -8, z: -8 }, protocol: true });
  assert.deepEqual(second.events[0].area, original[1].area);
  assert.notDeepEqual(original[0].area, original[1].area);
});

test('all seven attack plans are reproducible, readable, independently timed and explicitly parryable', () => {
  const found = new Map<EnemyKind, ReturnType<typeof firstPlan>>();
  for (let seed = 0; seed < 300 && found.size < 7; seed++) {
    const sample = firstPlan(seed); found.set(sample.plan.kind, sample);
  }
  assert.equal(found.size, 7);
  for (const [kind, { enemy, plan }] of found) {
    assert.ok(plan.firstTime - plan.startedAt >= 42);
    assert.equal(plan.hits[0].time, plan.firstTime);
    assert.ok(plan.recoverUntil > plan.hits.at(-1)!.time);
    assert.equal(plan.hits[0].parryable, kind !== 'red-wave');
    const snapshot = JSON.stringify(plan);
    const frame = enemy.update({ tick: plan.firstTime - 1, dt: 1 / 60, player: { x: -7, z: -7 }, observedAction: 'dodge', observedVelocity: { x: 99, z: 99 } });
    assert.equal(frame.phase, 'windup'); assert.deepEqual(frame.events, []);
    assert.equal(JSON.stringify(frame.plan), snapshot, 'later movement cannot retarget the warning');
    const impact = enemy.update({ tick: plan.firstTime, dt: 1 / 60, player: { x: -7, z: -7 } });
    assert.equal(impact.events.length, 1);
    assert.equal(enemy.update({ tick: plan.firstTime, dt: 1 / 60, player: { x: 0, z: 3 } }).events.length, 0, 'same hit never emits twice');
    if (kind === 'double-slash') {
      assert.equal(plan.hits.length, 2);
      assert.equal(plan.hits[1].time - plan.hits[0].time, 30);
      assert.equal(impact.nextHit?.index, 1);
      assert.equal(enemy.update({ tick: plan.hits[1].time, dt: 1 / 60, player: { x: 0, z: 3 } }).events[0].index, 1);
    }
    if (kind === 'lane-dash') {
      const end = enemy.update({ tick: plan.firstTime + 15, dt: 1 / 60, player: { x: -7, z: -7 } });
      assert.ok(end.position.z > 1, 'body travels along frozen lane');
      assert.equal(end.position.x, 0, 'later player movement cannot steer the dash');
    }
  }
});

test('new frost/electric seals expose a full second warning and create fields only when execution is resolved', () => {
  for (const kind of ['frost-seal', 'shock-seal'] as const) {
    let sample: ReturnType<typeof firstPlan> | null = null;
    for (let seed = 0; seed < 300; seed++) { const value = firstPlan(seed); if (value.plan.kind === kind) { sample = value; break; } }
    assert.ok(sample); const { enemy, plan } = sample;
    assert.ok(plan.firstTime - plan.startedAt >= 60); assert.equal(plan.hits[0].area.type, 'circle');
    assert.equal(plan.hits[0].field?.element, kind === 'frost-seal' ? 'frost' : 'shock');
    enemy.interrupt(plan.firstTime - 1);
    assert.deepEqual(enemy.update({ tick: plan.firstTime, dt: 1 / 60, player: { x: 0, z: 3 } }).events, []);
  }
});

test('three enemy field combinations require real live hostile coverage and generate actual elemental reactions', () => {
  const recipes: [Element, EnemyKind, string, string][] = [['heat', 'lane-dash', 'molten-line', 'overload'], ['frost', 'red-wave', 'melt-wave', 'melt'], ['shock', 'locked-landing', 'overload-bomb', 'overload']];
  for (const [setup, kind, combo, reaction] of recipes) {
    let chosen: { enemy: EnemyController; frame: EnemyFrame; elements: ElementSystem } | null = null;
    for (let seed = 0; seed < 300; seed++) {
      const elements = new ElementSystem(); elements.createField({ owner: 'boss', element: setup, x: 0, z: 3, tick: 0 });
      const enemy = new EnemyController({ seed, position: { x: 0, z: 0 } });
      const frame = enemy.update({ tick: 90, dt: 1 / 60, player: { x: 0, z: 3 }, fields: elements.fields });
      if (frame.plan?.kind === kind) { chosen = { enemy, frame, elements }; break; }
    }
    assert.ok(chosen); const { enemy, frame, elements } = chosen, plan = frame.plan!;
    assert.equal(plan.combo, combo); assert.match(plan.label, /→/);
    assert.equal(plan.hits.length, 2); assert.equal(plan.hits[1].index, 1); assert.equal(plan.hits[1].id, `${plan.id}:1`);
    assert.ok(plan.hits[1].time - plan.hits[0].time >= 24, 'second strike has an independent readable delay');
    assert.equal(plan.hits[1].area.type, 'circle'); assert.equal(plan.hits[1].field, undefined, 'echo cannot duplicate field spawns');
    assert.ok(plan.hits.every(hit => hit.damage >= 6 && hit.damage <= 9));
    if (combo === 'melt-wave') { assert.equal(plan.hits[0].area.type, 'lane'); assert.equal(plan.hits[0].area.type === 'lane' && plan.hits[0].area.width, 2.8); }
    if (combo === 'overload-bomb') { assert.equal(plan.hits[0].area.type, 'circle'); assert.equal(plan.hits[0].area.type === 'circle' && plan.hits[0].area.radius, 1.7); }
    const pulses = elements.step(90, { player: { x: 0, z: 3 }, boss: { x: 0, z: 0 } });
    for (const pulse of pulses) elements.applyHit({ source: pulse.source, target: pulse.target, element: pulse.element, tick: 90 });
    const impact = enemy.update({ tick: plan.firstTime, dt: 1 / 60, player: { x: 0, z: 3 }, fields: [] });
    assert.equal(impact.plan?.combo, combo, 'locked plan does not change when field hints change');
    const hit = impact.events[0]; assert.ok(isEnemyHit(hit.area, { x: 0, z: 3 }));
    assert.equal(elements.applyHit({ source: 'boss', target: 'player', element: hit.element!, tick: hit.time })?.id, reaction);
    const nextHit = impact.nextHit!; assert.equal(nextHit.id, plan.hits[1].id);
    const frozenEcho = JSON.stringify(nextHit);
    enemy.update({ tick: nextHit.time - 1, dt: 0, player: { x: 8, z: 8 }, fields: [] });
    assert.equal(JSON.stringify(plan.hits[1]), frozenEcho);
    enemy.interrupt(nextHit.time - 1);
    assert.deepEqual(enemy.update({ tick: nextHit.time, dt: 0, player: { x: 0, z: 3 } }).events, [], 'counter interrupts the pending field echo');
    for (const invalid of [
      { owner: 'player' as const, element: setup, x: 0, z: 3, radius: 2, expiresAt: 300 },
      { owner: 'boss' as const, element: setup, x: 0, z: 3, radius: 2, expiresAt: 90 },
      { owner: 'boss' as const, element: setup, x: 8, z: 8, radius: 1, expiresAt: 300 },
    ]) {
      for (let seed = 0; seed < 30; seed++) {
        const other = new EnemyController({ seed, position: { x: 0, z: 0 } });
        assert.equal(other.update({ tick: 90, dt: 0, player: { x: 0, z: 3 }, fields: [invalid] }).plan?.combo, undefined);
      }
    }
  }
});

test('interrupt cancels later combo hit and gives real recovery before selecting again', () => {
  let selected: ReturnType<typeof firstPlan> | undefined;
  for (let seed = 0; seed < 100; seed++) { const sample = firstPlan(seed); if (sample.plan.kind === 'double-slash') { selected = sample; break; } }
  assert.ok(selected);
  const { enemy, plan } = selected;
  enemy.update({ tick: plan.firstTime, dt: 1 / 60, player: { x: 0, z: 3 } });
  assert.equal(enemy.interrupt(plan.firstTime, 60)?.id, plan.id);
  const interrupted = enemy.update({ tick: plan.hits[1].time, dt: 1 / 60, player: { x: 0, z: 3 } });
  assert.equal(interrupted.phase, 'recover'); assert.equal(interrupted.plan, null); assert.deepEqual(interrupted.events, []);
});

test('seed and observed history reproduce decisions; Q hook runs once per locked plan', () => {
  const run = () => {
    const enemy = new EnemyController({ seed: 93 }); const snapshots: unknown[] = []; let calls = 0; let previous: EnemyFrame | undefined;
    for (let tick = 0; tick < 1800; tick++) {
      const frame = enemy.update({ tick, dt: 1 / 60, player: { x: Math.sin(tick / 150), z: 3 }, observedAction: tick % 180 < 90 ? 'dodge' : 'attack', chooseAction: selection => { calls++; return selection.recentAction; } });
      if (frame.plan && frame.plan.id !== previous?.plan?.id) snapshots.push(frame.plan);
      previous = frame;
    }
    assert.equal(calls, snapshots.length); assert.ok(calls > 5);
    return { calls, snapshots };
  };
  assert.deepEqual(run(), run());
});
