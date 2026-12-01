import type { CombatEvent } from './arena3d-engine';

/** Short presentation accents, never inferred from an attempted attack. */
export function impactFreezeMs(event: CombatEvent): number {
  if (event.kind === 'parry') return 54;
  if (event.kind !== 'impact' || event.hit !== true || (event.damage ?? 0) <= 0) return 0;
  switch (event.moveId) {
    case 'light1': return 18;
    case 'light2': return 24;
    case 'light3': return 40;
    case 'ultimate': case 'field-ultimate': return 82;
    case 'charged-heavy': case 'stagger-punish': return 68;
    case 'heavy': case 'guard-heavy': case 'frost-shatter': case 'sweep': return 52;
    case 'dodge-counter': case 'arc-counter': case 'riposte': return 46;
    default: return 28;
  }
}

export function impactPower(event: CombatEvent): number {
  if (event.kind === 'guard') return .4;
  if (event.kind === 'hit') return (event.damage ?? 0) <= 1 ? .25 : .8;
  if (event.kind === 'parry') return 1.15;
  if (event.kind !== 'impact' || event.hit !== true) return 0;
  if (event.moveId === 'light1') return .55;
  if (event.moveId === 'light2') return .72;
  if (event.moveId === 'ultimate' || event.moveId === 'field-ultimate') return 1.65;
  if (event.moveId === 'charged-heavy' || event.moveId === 'stagger-punish') return 1.4;
  if (['heavy', 'guard-heavy', 'frost-shatter', 'sweep'].includes(event.moveId ?? '')) return 1.18;
  return 1;
}
