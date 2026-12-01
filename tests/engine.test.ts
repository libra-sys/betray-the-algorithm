import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat, CONFIG, predict, STEP, type Input } from '../src/engine';

function advance(g: Combat, ticks: number, input: Input = { move: 0 }) {
  for (let i = 0; i < ticks; i++) g.step(input);
}
function until(g: Combat, condition: () => boolean, input: Input = { move: 0 }, limit = 600) {
  for (let i = 0; !condition() && i < limit; i++) g.step(input);
  assert.ok(condition(), 'expected combat condition within bounded simulation');
}
function trained() {
  const g = new Combat(); g.playerX = 790;
  for (let i = 0; i < 121; i++) g.step({ move: 0, command: i % 30 === 0 ? 'feint' : undefined });
  g.lock(); return g;
}

test('probability learner learns, normalizes and forgets old habits', () => {
  const p = predict(Array(12).fill('attack'));
  assert.equal(p.action, 'attack'); assert.ok(p.confidence > .8);
  assert.equal(predict([...Array(4).fill('attack'), ...Array(20).fill('dodge')]).action, 'dodge');
  assert.deepEqual(predict([]).probabilities, { attack: .25, dodge: .25, advance: .25, retreat: .25 });
  assert.ok(Math.abs(Object.values(p.probabilities).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});
test('identical legal input streams produce identical collisions and outcomes', () => {
  const a = new Combat(), b = new Combat();
  for (let i = 0; i < CONFIG.DURATION / STEP; i++) {
    const input: Input = { move: i % 300 < 150 ? 1 : -1, command: i % 30 === 0 ? 'attack' : i % 77 === 0 ? 'dodge' : undefined };
    a.step(input); b.step(input);
  }
  assert.deepEqual(a, b); assert.ok(a.result);
});
test('locked target, prediction, radius and deadline ignore new history and model replies', () => {
  const g = trained();
  const frozen = { x: g.lockedX, prediction: structuredClone(g.prediction), radius: g.radius, deadline: g.tick + Math.round(g.phaseTime / STEP) };
  g.external = 'retreat'; advance(g, 40, { move: 1 });
  assert.equal(g.lockedX, frozen.x); assert.deepEqual(g.prediction, frozen.prediction); assert.equal(g.radius, frozen.radius);
  assert.equal(g.tick + Math.round(g.phaseTime / STEP), frozen.deadline); assert.equal(g.phase, 'warning');
});
test('movement is relative to Boss on either side; blocked movement creates no sample', () => {
  const left = new Combat(); left.playerX = 800; left.step({ move: 1 }); assert.equal(left.history.at(-1), 'advance');
  const right = new Combat(); right.playerX = 1000; right.step({ move: 1 }); assert.equal(right.history.at(-1), 'retreat');
  const toward = new Combat(); toward.playerX = 1000; toward.step({ move: -1 }); assert.equal(toward.history.at(-1), 'advance');
  const edge = new Combat(); edge.playerX = CONFIG.ARENA_MAX; edge.step({ move: 1 }); assert.equal(edge.history.length, 0); assert.equal(edge.playerMoving, false);
});
test('only accepted actions teach the learner; cooldowns and stamina are enforced in real steps', () => {
  const g = new Combat(); g.playerX = 790;
  g.step({ move: 0, command: 'attack' }); const samples = g.history.length, hp = g.bossHp;
  advance(g, 24, { move: 0, command: 'attack' }); assert.equal(g.history.length, samples); assert.equal(g.bossHp, hp);
  advance(g, 2, { move: 0, command: 'attack' }); assert.equal(g.history.length, samples + 1);
  g.stamina = 0; const rejected = g.history.length; g.step({ move: 0, command: 'dodge' });
  assert.equal(g.history.length, rejected); assert.equal(g.dodgeTime, 0);
  until(g, () => g.stamina >= CONFIG.DODGE_COST); g.step({ move: 0, command: 'dodge' }); assert.ok(g.dodgeTime > 0);
});
test('strike damages once; exact danger edge is safe and epsilon inside is hit', () => {
  const hit = new Combat(); hit.lock(); advance(hit, 76); assert.equal(hit.hp, CONFIG.MAX_HP - CONFIG.BOSS_DAMAGE);
  const edge = new Combat(); edge.lock(); edge.playerX = edge.lockedX + edge.radius + CONFIG.PLAYER_HALF_WIDTH;
  advance(edge, 63); assert.equal(edge.hp, CONFIG.MAX_HP);
  const inside = new Combat(); inside.lock(); inside.playerX = inside.lockedX + inside.radius + CONFIG.PLAYER_HALF_WIDTH - .001;
  advance(inside, 63); assert.equal(inside.hp, CONFIG.MAX_HP - CONFIG.BOSS_DAMAGE);
});
test('dodge invulnerability protects the execution tick, then expires', () => {
  const g = new Combat(); g.lock(); advance(g, 62);
  g.step({ move: 0, command: 'dodge' }); assert.equal(g.phase, 'strike'); assert.equal(g.hp, CONFIG.MAX_HP);
  advance(g, 17); assert.equal(g.dodgeTime, 0); assert.ok(g.dodgeCd > 0);
});
test('feints train without damage, evade-and-switch exposes, bonus is awarded once per round', () => {
  const g = trained(); assert.equal(g.bossHp, CONFIG.MAX_BOSS_HP); assert.equal(g.prediction.action, 'attack');
  until(g, () => g.phase === 'strike', { move: 1 }); assert.ok(g.exposed); assert.equal(g.betrayals, 1);
  until(g, () => g.phase === 'recover', { move: -1 });
  const before = g.bossHp; g.step({ move: 0, command: 'attack' }); assert.equal(before - g.bossHp, CONFIG.EXPOSED_DAMAGE); assert.ok(g.bonusSpent);
  advance(g, 26); const next = g.bossHp; g.step({ move: 0, command: 'attack' }); assert.equal(next - g.bossHp, CONFIG.NORMAL_DAMAGE);
});
test('latest valid action replaces earlier mismatch; no reward from arbitrary earlier key press', () => {
  const g = trained(); g.step({ move: 1, command: 'dodge' }); assert.equal(g.lastWarningAction, 'dodge'); assert.ok(g.changed);
  g.step({ move: 0, command: 'attack' }); assert.equal(g.lastWarningAction, 'attack'); assert.equal(g.changed, false);
  until(g, () => g.phase === 'strike'); assert.equal(g.exposed, false);
});
test('low confidence or too few samples at lock cannot qualify for betrayal', () => {
  for (const history of [['attack', 'dodge', 'advance', 'retreat'], ['attack', 'attack', 'attack']] as const) {
    const g = new Combat(); g.playerX = 790; g.history = [...history]; g.lock();
    g.step({ move: 1, command: 'dodge' }); until(g, () => g.phase === 'strike', { move: 1 });
    assert.equal(g.exposed, false); assert.equal(g.betrayals, 0);
  }
});
test('attacks honor exact reach and never award a missed bonus', () => {
  const edge = new Combat(); edge.playerX = edge.bossX - CONFIG.ATTACK_RANGE; edge.step({ move: 0, command: 'attack' }); assert.equal(edge.lastDamage, CONFIG.NORMAL_DAMAGE);
  const miss = new Combat(); miss.playerX = miss.bossX - CONFIG.ATTACK_RANGE - .001; miss.exposed = true; miss.phase = 'recover';
  miss.step({ move: 0, command: 'attack' }); assert.equal(miss.lastDamage, 0); assert.equal(miss.bonusSpent, false);
});
test('three minute timeout, defeat, victory and terminal immutability', () => {
  const timeout = new Combat();
  while (!timeout.result) {
    const target = timeout.phase === 'warning' ? (timeout.lockedX < 600 ? 1050 : 150) : timeout.playerX;
    timeout.step({ move: Math.sign(target - timeout.playerX) });
  }
  assert.equal(timeout.result, 'timeout'); assert.equal(timeout.elapsed, CONFIG.DURATION);
  const lose = new Combat(); while (!lose.result) lose.step(); assert.equal(lose.result, 'lose');
  const win = new Combat(); win.playerX = 790; win.bossHp = CONFIG.NORMAL_DAMAGE; win.step({ move: 0, command: 'attack' }); assert.equal(win.result, 'win');
  const snapshot = structuredClone(win); advance(win, 100, { move: 1, command: 'attack' }); assert.deepEqual({ ...win }, snapshot);
});

/** Full-match policy: normal movement and discrete button presses; no state mutation after spawn. */
export function playPolicy(adaptive: boolean, buttonInterval = 30) {
  const g = new Combat();
  while (!g.result) {
    let move = 0; let command: Input['command'];
    if (adaptive && g.phase === 'warning') {
      const offset = g.radius + CONFIG.PLAYER_HALF_WIDTH + 24;
      const candidates = [g.lockedX - offset, g.lockedX + offset].filter(x => x >= CONFIG.ARENA_MIN && x <= CONFIG.ARENA_MAX);
      const target = candidates.sort((a, b) => Math.abs(a - 790) - Math.abs(b - 790))[0];
      move = Math.abs(g.playerX - target) > 6 ? Math.sign(target - g.playerX) : 0;
      if (Math.abs(g.playerX - g.lockedX) < g.radius + CONFIG.PLAYER_HALF_WIDTH && g.phaseTime < .35 && g.tick % buttonInterval === 0) command = 'dodge';
    } else {
      move = Math.abs(g.playerX - 790) > 6 ? Math.sign(790 - g.playerX) : 0;
      if (Math.abs(g.playerX - g.bossX) <= CONFIG.ATTACK_RANGE && g.tick % buttonInterval === 0) command = adaptive && g.phase === 'observe' ? 'feint' : 'attack';
    }
    g.step({ move, command });
  }
  return g;
}
test('complete legal matches: practiced deception takes 120–180s; repetitive attacking loses', () => {
  const smart = playPolicy(true), repeat = playPolicy(false);
  console.log(JSON.stringify({ adaptive: { result: smart.result, seconds: smart.elapsed, hp: smart.hp, betrayals: smart.betrayals }, repetitive: { result: repeat.result, seconds: repeat.elapsed, bossHp: repeat.bossHp } }));
  assert.equal(smart.result, 'win'); assert.ok(smart.betrayals >= 10); assert.ok(smart.elapsed >= 120 && smart.elapsed <= 180);
  assert.equal(repeat.result, 'lose'); assert.ok(smart.hp > repeat.hp); assert.ok(repeat.bossHp > CONFIG.MAX_BOSS_HP / 2);
});
test('held attack and feint still respect cooldowns and retain full match pacing', () => {
  const smart = playPolicy(true, 1), repeat = playPolicy(false, 1);
  console.log(JSON.stringify({ heldAdaptive: { result: smart.result, seconds: smart.elapsed, hp: smart.hp, betrayals: smart.betrayals }, heldRepetitive: { result: repeat.result, seconds: repeat.elapsed, bossHp: repeat.bossHp } }));
  assert.equal(smart.result, 'win'); assert.ok(smart.elapsed >= 120 && smart.elapsed <= 180);
  assert.equal(repeat.result, 'lose'); assert.ok(repeat.bossHp > CONFIG.MAX_BOSS_HP / 2);
});

