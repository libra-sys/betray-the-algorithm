import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat, ARENA3D_CONFIG as C, normalizeXZ, distanceXZ, type Input3D } from '../src/arena3d-engine';
import { isEnemyHit } from '../src/enemy-combat';
const idle = { moveX: 0, moveZ: 0 };
function step(g: Arena3DCombat, frames: number, input: Input3D = idle) { for (let i = 0; i < frames; i++) g.step(input); }
function campaign(seed = 1) { return new Arena3DCombat({ playMode: 'duel', campaign: true, seed }); }
function quiet() { const g = campaign(); g.enemy!.interrupt(0, 600); return g; }
function cast(g: Arena3DCombat, command: Input3D['command']) {
  while (command === 'feint' && g.feintCd > 0 || command === 'thermal' && g.thermalCd > 0) g.step();
  g.step({ ...idle, command }); while (g.moveId && !g.result) g.step();
}
/** Reads only current positions, visible zones, frozen plans/forecast, resources and mission phase. */
function pilot(g: Arena3DCombat): Input3D {
  const p = g.playerPosition, b = g.bossPosition, distance = distanceXZ(p, b), toward = normalizeXZ({ x: b.x - p.x, z: b.z - p.z });
  if (g.bossHp <= 0) { const exit = normalizeXZ({ x: g.exitTarget.x - p.x, z: g.exitTarget.z - p.z }); return { moveX: exit.x, moveZ: exit.z }; }
  const next = g.enemyFrame?.nextHit, threat = next && isEnemyHit(next.area, p, g.playerRadius);
  if (next && next.time - g.tick <= 10 && !g.dodgeTime && threat) return { moveX: -toward.z, moveZ: toward.x, command: 'dodge' };
  if (g.protocol.authorizations < 3) {
    if (g.enemyFrame?.plan && next) return idle;
    const movement = { moveX: distance > 1.95 ? toward.x : 0, moveZ: distance > 1.95 ? toward.z : 0 };
    if (!g.protocol.isInside('record', p, g.tick) && !g.skillCd) return { ...movement, command: 'skill' };
    const command = g.protocol.proofs.length && !g.thermalCd ? 'thermal' : g.energy >= 100 ? 'ultimate' : 'attack';
    return { ...movement, command: distance < 2.5 && g.protocol.isInside('record', p, g.tick) ? command : undefined, attackPressed: true };
  }
  if (g.dodgeCounterWindow > 0) return { ...idle, command: 'attack', attackPressed: true };
  const safe = !next || !threat || next.time - g.tick > 30;
  const command = g.bossStaggerTime > 0 ? 'heavy' : g.energy >= 100 ? 'ultimate' : g.protocol.proofs.length && !g.thermalCd ? 'thermal' : 'attack';
  return { moveX: distance > 1.8 ? toward.x : 0, moveZ: distance > 1.8 ? toward.z : 0, command: safe && distance < 2.3 && !g.dodgeTime ? command : undefined, attackPressed: true };
}

test('U records three actual attacks without passive samples and commits frequency independent of Q', () => {
  const g = quiet(); cast(g, 'skill'); assert.equal(g.protocol.evidence.length, 0); step(g, 10); assert.equal(g.protocol.evidence.length, 0);
  for (let i = 0; i < 3; i++) cast(g, 'feint');
  assert.equal(g.protocol.evidence.length, 3); assert.ok(g.protocol.evidence.every(f => f.action === 'attack'));
  const prediction = g.protocol.commit(99, g.tick, g.playerPosition)!; assert.equal(prediction.action, 'attack'); assert.equal(prediction.dominance, 1);
  for (let i = 0; i < 8; i++) g.learner.update('near|attack', 'retreat', 10, 'near|attack');
  assert.equal(g.learner.choose('near|attack', false).action, 'retreat'); assert.deepEqual(g.protocol.predictionFor(99), prediction);
});

test('O blocks both actual action history and per-frame movement observation; audit reveals them', () => {
  const g = quiet(); cast(g, 'frost'); const history = [...g.history], counts = { ...g.trainingCounts };
  cast(g, 'feint'); step(g, 10, { moveX: 0, moveZ: 1 });
  assert.deepEqual(g.history, history); assert.deepEqual(g.trainingCounts, counts); assert.ok(g.protocol.truth.length > 0);
  assert.ok(g.protocol.truth.some(f => f.observable === false));
  g.enemy!.interrupt(g.tick, 1); const oldRound = g.round;
  while (g.round === oldRound) g.step();
  assert.match(g.lastDecision!.state, /\|attack$/, 'Q receives the last visible action, not hidden per-frame retreat');
  g.protocol.createField({ owner: 'boss', kind: 'audit', ...g.playerPosition, tick: g.tick, radius: 5 });
  assert.equal(g.protocol.isVeiled(g.playerPosition, g.tick), false);
  cast(g, 'feint'); assert.ok(g.history.length > history.length); assert.ok(g.protocol.truth.at(-1)!.observable);
});

test('P rejects no proof and an isolated valid proof is consumed only by an actual verdict hit', () => {
  const g = quiet(); g.step({ ...idle, command: 'thermal' }); assert.equal(g.moveId, null); assert.equal(g.combatActionCounts.thermal, 0);
  cast(g, 'skill'); for (let i = 0; i < 3; i++) cast(g, 'feint');
  g.protocol.commit(99, g.tick, g.playerPosition); g.step({ moveX: 1, moveZ: 0, command: 'dodge' });
  assert.ok(g.protocol.resolve(99, g.tick, { executed: true, damage: 0, changedAction: 'dodge', threatenedAtLock: true }));
  assert.equal(g.protocol.authorizations, 0, 'earning evidence alone does not revoke an authority');
  step(g, 20); g.playerPosition = { x: 8, z: 8 }; cast(g, 'thermal'); assert.equal(g.protocol.proofs.length, 1); assert.equal(g.protocol.authorizations, 0); assert.equal(g.protocolEvents.filter(e => e.kind === 'verdict').length, 0);
  g.playerPosition = { x: 0, z: 2 }; step(g, 220); cast(g, 'thermal');
  assert.equal(g.protocol.proofs.length, 0); assert.equal(g.protocol.authorizations, 1); assert.equal(g.protocolEvents.find(e => e.kind === 'verdict')?.damage, 80);
  assert.match(g.message, /当前权限 1\/3/,'post-hit guidance must not keep the pre-verdict permission count');
});

test('I consumes three proof fixtures but same-layer targets authorize only one permanent layer', () => {
  const g = quiet(); g.enemy!.interrupt(0, 1800); cast(g, 'skill');
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) cast(g, 'feint');
    assert.ok(g.protocol.commit(900 + i, g.tick, g.playerPosition));
    g.step({ ...idle, command: 'dodge' });
    assert.ok(g.protocol.resolve(900 + i, g.tick, { executed: true, damage: 0, changedAction: 'dodge', threatenedAtLock: true }));
    step(g, 20);
  }
  assert.equal(g.protocol.proofs.length, 3); g.energy = 100; // Isolated resource precondition, not the complete campaign policy.
  g.playerPosition = { x: 0, z: 2 }; cast(g, 'ultimate');
  assert.equal(g.protocol.proofs.length, 0); assert.equal(g.protocol.authorizations, 1); assert.equal(g.protocolEvents.find(e => e.kind === 'verdict')?.damage, 195);
});

test('a canceled real enemy plan cannot issue a proof, and no-authority damage cannot bypass the objective', () => {
  let selected: Arena3DCombat | undefined;
  for (let seed = 0; seed < 100; seed++) {
    const candidate = campaign(seed); candidate.enemy!.interrupt(0, 140); cast(candidate, 'skill'); for (let i = 0; i < 3; i++) cast(candidate, 'feint');
    while (!candidate.enemyFrame?.nextHit && !candidate.result) candidate.step();
    const hit = candidate.enemyFrame!.nextHit!;
    if (candidate.enemyFrame!.plan!.kind === 'double-slash' && hit.parryable && hit.time > candidate.tick + 4 && isEnemyHit(hit.area, candidate.playerPosition, candidate.playerRadius)) { selected = candidate; break; }
  }
  assert.ok(selected); const g = selected, hit = g.enemyFrame!.nextHit!;
  assert.ok(g.campaignPrediction && g.campaignPrediction.samples >= 3);
  const secondHit = g.enemyFrame!.plan!.hits[1];
  while (g.tick < hit.time - 4) g.step();
  g.step({ ...idle, command: 'parry' }); while (g.tick <= hit.time + 1) g.step();
  assert.ok(g.combatLog.some(e => e.kind === 'parry')); assert.equal(g.protocol.authorizations, 0);
  assert.match(g.lastProtocolFeedback?.reason ?? '', /打断/);
  assert.equal(g.lastProtocolFeedback?.success, false);
  while (g.tick <= secondHit.time) g.step();
  assert.equal(g.combatLog.some(e => e.kind === 'enemy-strike' && e.enemyHitId === secondHit.id), false); assert.equal(g.protocol.proofs.length, 0);
  const floor = quiet(); floor.bossHp = 3; cast(floor, 'attack');
  assert.equal(floor.bossHp, 1); assert.equal(floor.result, null); assert.equal(floor.protocol.exitUnlocked, false);
});

test('missing recorded prediction and actual guarded damage cannot issue a campaign credential', () => {
  const noEvidence = campaign(); while (!noEvidence.enemyFrame?.nextHit) noEvidence.step();
  const plan = noEvidence.enemyFrame.plan!; assert.equal(noEvidence.campaignPrediction, null);
  while (noEvidence.tick <= plan.hits.at(-1)!.time) {
    const hit = noEvidence.enemyFrame?.nextHit;
    const dodge = hit && hit.time - noEvidence.tick <= 10 && !noEvidence.dodgeTime && isEnemyHit(hit.area, noEvidence.playerPosition, noEvidence.playerRadius);
    noEvidence.step({ moveX: -1, moveZ: 0, command: dodge ? 'dodge' : undefined });
  }
  assert.equal(noEvidence.protocol.authorizations, 0); assert.equal(noEvidence.protocol.proofs.length, 0);
  const guard = campaign(); guard.enemy!.interrupt(0, 140); cast(guard, 'skill'); for (let i = 0; i < 3; i++) cast(guard, 'feint');
  while (!guard.enemyFrame?.nextHit) guard.step(); const guardedPlan = guard.enemyFrame.plan!; assert.ok(guard.campaignPrediction);
  while (guard.tick <= guardedPlan.hits.at(-1)!.time) guard.step({ ...idle, guard: true });
  assert.ok(guard.damageTaken > 0); assert.equal(guard.protocol.authorizations, 0); assert.equal(guard.protocol.proofs.length, 0);
  assert.match(guard.lastProtocolFeedback?.reason ?? '', /伤害|承伤/);
});

test('the exit requires opening time and real travel through its narrow corridor', () => {
  const g = quiet(); g.protocol.authorizations = 3; g.bossHp = 0; g.playerPosition = { x: 0, z: -9.6 };
  step(g, C.EXIT_OPEN_TICKS, { moveX: 0, moveZ: -1 });
  assert.ok(g.playerPosition.z >= -9.7 - 1e-6); assert.equal(g.result, null);
  step(g, 16, { moveX: 0, moveZ: -1 }); assert.ok(g.playerPosition.z < -10); assert.equal(g.result, null);
  step(g, 30, { moveX: 1, moveZ: 0 }); assert.ok(g.playerPosition.x <= C.EXIT_HALL_HALF_WIDTH + 1e-6);
  step(g, 50, { moveX: 0, moveZ: -1 }); assert.equal(g.result, 'win'); assert.ok(g.playerPosition.z <= C.EXIT_Z);
  const locked = quiet(); locked.bossHp = 0; locked.playerPosition = { x: 0, z: -9.6 };
  step(locked, 120, { moveX: 0, moveZ: -1 }); assert.ok(locked.playerPosition.z >= -9.7 - 1e-6); assert.equal(locked.result, null);
});

for (const seed of [1, undefined]) test(`visible-information campaign policy earns permissions, defeats Boss and exits (seed ${seed ?? 'UI default'})`, () => {
  const g = new Arena3DCombat({ seed, playMode: 'duel', campaign: true }); let thirdAt = -1, defeatedAt = -1;
  const permissions: { authorization: number; tick: number; seconds: number; bossHp: number }[] = [];
  while (!g.result) {
    const previousAuthorization = g.protocol.authorizations;
    g.step(pilot(g));
    if (g.protocol.authorizations > previousAuthorization) {
      assert.ok(g.protocolEvents.some(event => event.kind === 'verdict' && event.tick === g.tick), 'authorization requires this tick actual P/I hit');
      permissions.push({ authorization: g.protocol.authorizations, tick: g.tick, seconds: g.elapsed, bossHp: g.bossHp });
      if (g.protocol.authorizations === 2) assert.ok(g.bossHp <= C.DUEL_BOSS_HP * 2 / 3);
      if (g.protocol.authorizations === 3) assert.ok(g.bossHp <= C.DUEL_BOSS_HP / 3);
    }
    if (thirdAt < 0 && g.protocol.authorizations === 3) thirdAt = g.tick;
    if (defeatedAt < 0 && g.bossHp <= 0) { defeatedAt = g.tick; assert.equal(g.result, null, 'defeating Boss does not teleport through exit'); }
  }
  console.log(JSON.stringify({ campaignPolicy: 'visible-evidence-and-switch', seed: seed ?? 'UI default', result: g.result, seconds: g.elapsed, hp: g.hp, bossHp: g.bossHp, authorizations: g.protocol.authorizations, permissions, proofEvents: g.betrayals, thirdAt, defeatedAt, position: g.playerPosition }));
  assert.equal(g.result, 'win'); assert.equal(g.protocol.authorizations, 3); assert.ok(thirdAt > 0 && defeatedAt > thirdAt && g.tick > defeatedAt);
  assert.ok(Math.abs(g.playerPosition.x) <= C.EXIT_HALL_HALF_WIDTH && g.playerPosition.z <= C.EXIT_Z); assert.equal(g.elements.fields.length, 0); assert.equal(g.elementEvents.length, 0); assert.equal(g.reactions, 0);
  assert.equal(g.hp + g.damageTaken, C.MAX_HP); assert.equal(g.damageDealt, C.DUEL_BOSS_HP);
  const snapshot = JSON.stringify(g); step(g, 120, { moveX: 1, moveZ: 1, command: 'ultimate' }); assert.equal(JSON.stringify(g), snapshot);
});
