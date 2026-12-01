import test from 'node:test';
import assert from 'node:assert/strict';
import { ProtocolSystem, type ProtocolResolution } from '../src/protocol-system';
const origin = { x: 0, z: 0 };
const resolved: ProtocolResolution = { executed: true, damage: 0, changedAction: 'dodge', threatenedAtLock: true };
function trained() {
  const p = new ProtocolSystem(); p.createField({ owner: 'player', kind: 'record', ...origin, tick: 0, durationTicks: 600 });
  for (const tick of [1, 10, 20]) p.record('attack', tick, origin);
  return p;
}

test('record zone captures only supplied real actions, bounds truth/evidence, and never generates passive damage', () => {
  const p = new ProtocolSystem(); p.createField({ owner: 'player', kind: 'record', ...origin, tick: 0 });
  p.step(120); assert.equal(p.truth.length, 0); assert.equal(p.evidence.length, 0); assert.equal(p.proofs.length, 0);
  assert.equal(p.record('attack', 121, { x: 9, z: 9 }).recorded, false); assert.equal(p.evidence.length, 0);
  for (let tick = 122; tick < 150; tick++) p.record('attack', tick, origin);
  assert.equal(p.truth.length, 12); assert.equal(p.evidence.length, 12);
  p.step(300); assert.equal(p.fields.length, 0); assert.equal(p.record('dodge', 301, origin).recorded, false);
});

test('veil preserves actual truth while hiding new observations and overlap does not leak into prediction', () => {
  const p = trained(), before = structuredClone(p.evidence);
  p.createField({ owner: 'player', kind: 'veil', ...origin, tick: 21, durationTicks: 50 });
  const fact = p.record('retreat', 22, origin); assert.equal(fact.observable, false); assert.equal(fact.recorded, true);
  assert.equal(p.truth.at(-1)!.action, 'retreat'); assert.deepEqual(p.evidence, before);
  assert.equal(p.commit(1, 23, origin)?.action, 'attack'); assert.equal(p.isVeiled(origin, 70), true); assert.equal(p.isVeiled(origin, 71), false);
  assert.equal(p.record('dodge', 72, origin).observable, true); assert.equal(p.evidence.length, 4);
});

test('independent frequency prediction requires three fresh samples and dominance .6, snapshots are frozen', () => {
  const p = new ProtocolSystem(); p.createField({ owner: 'player', kind: 'record', ...origin, tick: 0 });
  p.record('attack', 1, origin); p.record('attack', 2, origin); assert.equal(p.commit(1, 3, origin), null);
  p.record('dodge', 4, origin); const prediction = p.commit(2, 5, origin)!;
  assert.equal(prediction.action, 'attack'); assert.equal(prediction.sampleCount, 3); assert.ok(prediction.dominance > .6);
  assert.ok(Math.abs(Object.values(prediction.probabilities).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const snapshot = structuredClone(prediction); prediction.probabilities.attack = 99; prediction.evidenceIds.push(99);
  p.record('retreat', 6, origin); assert.deepEqual(p.commit(2, 7, { x: 9, z: 9 }), snapshot);
  assert.equal(p.commit(3, 8, origin), null, '2/4 dominance is insufficient');
  assert.equal(trained().commit(4, 741, origin), null, 'old recorded samples cannot sustain remote credential farming');
});

test('a real final changed action and executed zero-damage threatened plan issues exactly one proof', () => {
  const p = trained(); p.commit(1, 30, origin); p.record('dodge', 31, origin);
  const proof = p.resolve(1, 40, resolved)!; assert.ok(proof); assert.equal(proof.predictedAction, 'attack'); assert.equal(proof.actualAction, 'dodge');
  assert.equal(proof.authorizationTarget, 1); assert.equal(p.authorizations, 0); assert.equal(p.resolve(1, 40, resolved), null); assert.equal(p.authorizations, 0);
  assert.equal(p.consumeProofs(41).length, 1); assert.deepEqual(p.consumeProofs(41), []); assert.equal(p.authorizations, 1);
});

test('invalid outcomes, no actual later record, reverted behavior, and late retries cannot issue proofs', () => {
  for (const change of [{ executed: false }, { damage: 1 }, { threatenedAtLock: false }, { changedAction: 'attack' as const }]) {
    const p = trained(); p.commit(1, 30, origin); p.record('dodge', 31, origin); assert.equal(p.resolve(1, 40, { ...resolved, ...change }), null);
  }
  const p = trained(); p.commit(1, 30, origin); assert.equal(p.resolve(1, 40, resolved), null);
  p.record('dodge', 41, origin); assert.equal(p.resolve(1, 42, resolved), null, 'late behavior cannot rescue an already resolved plan');
  p.commit(2, 43, origin); p.record('dodge', 44, origin); p.record('attack', 45, origin); assert.equal(p.resolve(2, 46, resolved), null);
  const sameTick = trained(); sameTick.record('dodge', 30, origin); sameTick.commit(3, 30, origin); assert.equal(sameTick.resolve(3, 31, resolved), null);
  const future = trained(); future.commit(3, 30, origin); future.record('dodge', 40, origin); assert.equal(future.resolve(3, 39, resolved), null);
});

test('actual proof consumption authorizes one layer per batch; old-layer proofs cannot skip locks', () => {
  const p = trained();
  for (let i = 0; i < 4; i++) {
    const tick = 40 + i * 60;
    for (let j = 0; j < 3; j++) p.record('attack', tick + j, origin);
    p.commit(i, tick + 3, origin); p.record('dodge', tick + 4, origin); assert.ok(p.resolve(i, tick + 5, resolved));
  }
  assert.equal(p.proofs.length, 3); assert.equal(p.authorizations, 0); assert.equal(p.exitUnlocked, false);
  assert.ok(p.proofs.every(proof => proof.authorizationTarget === 1));
  assert.equal(p.consumeProofs(230, 99).length, 3); assert.equal(p.authorizations, 1); assert.equal(p.exitUnlocked, false);
  for (const [planId, tick] of [[20, 240], [21, 300]] as const) {
    for (let j = 0; j < 3; j++) p.record('attack', tick + j, origin);
    p.commit(planId, tick + 3, origin); p.record('dodge', tick + 4, origin);
    const proof = p.resolve(planId, tick + 5, resolved)!; assert.equal(proof.authorizationTarget, p.authorizations + 1);
    assert.equal(p.consumeProofs(tick + 6).length, 1);
  }
  assert.equal(p.authorizations, 3); assert.equal(p.exitUnlocked, true);
  const expiring = trained(); expiring.commit(1, 30, origin); expiring.record('dodge', 31, origin); const proof = expiring.resolve(1, 40, resolved)!;
  assert.equal(expiring.consumeProofs(proof.expiresAt).length, 0); assert.equal(expiring.authorizations, 0);
});

test('stage-gated successful deception still issues consumable proof but grants no premature authorization', () => {
  const p = trained(); p.commit(1, 30, origin); p.record('dodge', 31, origin);
  assert.equal(p.resolve(1, 40, { ...resolved, authorizationAllowed: false })?.authorizationTarget, null);
  assert.equal(p.authorizations, 0); assert.equal(p.proofs.length, 1); assert.equal(p.exitUnlocked, false);
  assert.equal(p.consumeProofs(41).length, 1); assert.equal(p.authorizations, 0);
  for (const tick of [50, 51, 52]) p.record('attack', tick, origin);
  p.commit(2, 53, origin); p.record('dodge', 54, origin);
  assert.equal(p.resolve(2, 55, { ...resolved, authorizationAllowed: true })?.authorizationTarget, 1); assert.equal(p.authorizations, 0);
  p.consumeProofs(56); assert.equal(p.authorizations, 1);
});

test('a leftover first-layer proof remains damage-only after another proof authorizes that layer', () => {
  const p = trained();
  for (const [id, tick] of [[1, 30], [2, 60]] as const) {
    for (let j = 0; j < 3; j++) p.record('attack', tick + j, origin);
    p.commit(id, tick + 3, origin); p.record('dodge', tick + 4, origin); assert.ok(p.resolve(id, tick + 5, resolved));
  }
  p.consumeProofs(66, 1); assert.equal(p.authorizations, 1);
  p.consumeProofs(67, 1); assert.equal(p.authorizations, 1, 'old target1 cannot authorize layer2');
});

test('field cap and replay are deterministic; fields have no automatic pairing, pulses or attached status', () => {
  const replay = () => {
    const p = new ProtocolSystem();
    for (let tick = 0; tick < 2400; tick += 10) {
      if (tick % 30 === 0) for (const owner of ['player', 'boss'] as const) p.createField({ owner, kind: 'record', ...origin, tick });
      p.record('attack', tick, origin); p.commit(tick, tick, origin); assert.ok(p.fields.length <= 6);
    }
    return { fields: p.fields, truth: p.truth, evidence: p.evidence, proofs: p.proofs };
  };
  assert.deepEqual(replay(), replay());
});
