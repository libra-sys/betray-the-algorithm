/** Read-only policy for a labelled developer demonstration. Inputs go through actual keyboard events. */
export function visibleDemoDecision(snapshot, memory, isEnemyHit) {
  const g = snapshot.game, p = g.playerPosition, b = g.bossPosition;
  const unit = (x, z) => { const n = Math.hypot(x, z); return n ? { x: x / n, z: z / n } : { x: 0, z: 0 }; };
  const toward = unit(b.x - p.x, b.z - p.z), distance = Math.hypot(b.x - p.x, b.z - p.z);
  const idle = { moveX: 0, moveZ: 0 };
  const meta = { tick: g.tick, hp: g.hp, bossHp: g.bossHp, authorizations: g.protocol.authorizations, result: g.result, screen: snapshot.screen, paused: snapshot.paused };
  const out = input => ({ ...input, ...meta, yaw: snapshot.graphics.cameraYaw });
  if (g.result || snapshot.paused || snapshot.screen !== 'play') return out(idle);
  if (g.bossHp <= 0) { const exit = unit(g.exitTarget.x - p.x, g.exitTarget.z - p.z); return out({ moveX: exit.x, moveZ: exit.z }); }
  const next = g.enemyFrame?.nextHit, threatened = next && isEnemyHit(next.area, p, .3);
  if (next && next.time - g.tick <= 10 && !g.dodgeTime && threatened) return out({ moveX: -toward.z, moveZ: toward.x, command: 'dodge' });
  const field = g.protocol.fields.some(f => f.owner === 'player' && f.kind === 'record' && f.expiresAt > g.tick && Math.hypot(f.x - p.x, f.z - p.z) <= f.radius);
  const movement = { moveX: distance > 1.95 ? toward.x : 0, moveZ: distance > 1.95 ? toward.z : 0 };
  if (g.protocol.authorizations < 3) {
    if (g.enemyFrame?.plan && next) return out(idle);
    if (!field && !g.skillCd) return out({ ...movement, command: 'skill' });
    const command = g.protocol.proofs.length && !g.thermalCd ? 'thermal' : g.energy >= 100 ? 'ultimate' : 'attack';
    return out({ ...movement, command: distance < 2.5 && field ? command : undefined });
  }
  if (g.dodgeCounterWindow > 0 || g.counterWindow > 0) return out({ ...idle, command: 'attack', freshAttack: true });
  const safe = !next || !threatened || next.time - g.tick > 30;
  const command = g.bossStaggerTime > 0 ? 'heavy' : g.energy >= 100 ? 'ultimate' : g.protocol.proofs.length && !g.thermalCd ? 'thermal' : 'attack';
  return out({ moveX: distance > 1.8 ? toward.x : 0, moveZ: distance > 1.8 ? toward.z : 0, command: safe && distance < 2.3 && !g.dodgeTime ? command : undefined });
}

export function keyboardForWorldDecision(decision) {
  const keys = new Set(), yaw = decision.yaw ?? 0;
  const strafe = Math.cos(yaw) * decision.moveX - Math.sin(yaw) * decision.moveZ;
  const forward = -Math.sin(yaw) * decision.moveX - Math.cos(yaw) * decision.moveZ;
  if (strafe > .27) keys.add('KeyD'); else if (strafe < -.27) keys.add('KeyA');
  if (forward > .27) keys.add('KeyW'); else if (forward < -.27) keys.add('KeyS');
  const commandKey = { attack: 'KeyJ', dodge: 'KeyK', skill: 'KeyU', frost: 'KeyO', thermal: 'KeyP', ultimate: 'KeyI', parry: 'KeyF', feint: 'KeyL' }[decision.command];
  if (commandKey) keys.add(commandKey);
  if (decision.guard) keys.add('KeyG');
  if (decision.chargeHeld) keys.add('KeyH');
  return keys;
}
