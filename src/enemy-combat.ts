import type { Action } from './engine';
import { SeededRandom } from './learning';
import type { Element, ElementOwner } from './element-system';

export type EnemyPoint = { x: number; z: number };
export type EnemyArea =
  | { type: 'circle'; x: number; z: number; radius: number }
  | { type: 'cone'; x: number; z: number; direction: EnemyPoint; range: number; halfAngle: number }
  | { type: 'lane'; x: number; z: number; direction: EnemyPoint; length: number; width: number };
export type EnemyKind = 'close-slash' | 'double-slash' | 'lane-dash' | 'locked-landing' | 'red-wave' | 'frost-seal' | 'shock-seal';
export type EnemyFieldHint = { owner: ElementOwner; element: Element; x: number; z: number; radius: number; expiresAt: number };
export type EnemyFieldSpec = { element: Element; radius: number; durationTicks: number; pulseDamage: number };
export type EnemyCombo = 'molten-line' | 'melt-wave' | 'overload-bomb';
export type EnemyPhase = 'observe' | 'windup' | 'execute' | 'recover';
/** All times are absolute integer ticks at 60 Hz. Every hit is an instantaneous check. */
export type EnemyHitEvent = { id: string; index: number; time: number; area: EnemyArea; parryable: boolean; damage: number; element?: Element | 'physical'; field?: EnemyFieldSpec };
export type EnemyPlan = { id: number; kind: EnemyKind; label: string; policyAction: Action; startedAt: number; firstTime: number; hits: EnemyHitEvent[]; recoverUntil: number; combo?: EnemyCombo };
export type EnemySelection = { distance: number; recentAction: Action; position: EnemyPoint; player: EnemyPoint; available: EnemyKind[] };
export type EnemyFrame = { phase: EnemyPhase; phaseTime: number; position: EnemyPoint; plan: EnemyPlan | null; nextHit: EnemyHitEvent | null; events: EnemyHitEvent[] };
export type EnemyInput = { tick: number; dt: number; player: EnemyPoint; fields?: readonly EnemyFieldHint[]; observedAction?: Action; observedVelocity?: EnemyPoint; chooseAction?: (selection: EnemySelection) => Action; predict?: (planId: number) => { action: Action; confidence: number } | null; audit?: boolean; protocol?: boolean };

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const unit = (a: EnemyPoint, b: EnemyPoint): EnemyPoint => { const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z); return d > 1e-8 ? { x: x / d, z: z / d } : { x: 0, z: -1 }; };
const kinds: EnemyKind[] = ['close-slash', 'double-slash', 'lane-dash', 'locked-landing', 'red-wave', 'frost-seal', 'shock-seal'];
const cooldowns: Record<EnemyKind, number> = { 'close-slash': 120, 'double-slash': 240, 'lane-dash': 210, 'locked-landing': 180, 'red-wave': 420, 'frost-seal': 300, 'shock-seal': 300 };
/** Only live hostile fields covering the observed target qualify, never imagined future status. */
function comboFor(kind: EnemyKind, input: EnemyInput): EnemyCombo | undefined {
  const needs: Element | undefined = kind === 'lane-dash' ? 'heat' : kind === 'red-wave' ? 'frost' : kind === 'locked-landing' ? 'shock' : undefined;
  if (!needs || !input.fields?.some(f => f.owner === 'boss' && f.element === needs && f.expiresAt > input.tick && Math.hypot(input.player.x - f.x, input.player.z - f.z) <= f.radius)) return undefined;
  return kind === 'lane-dash' ? 'molten-line' : kind === 'red-wave' ? 'melt-wave' : 'overload-bomb';
}

/** Circle vs frozen world-space circle, finite sector, or oriented lane rectangle. */
export function isEnemyHit(area: EnemyArea, player: EnemyPoint, radius = .3): boolean {
  const dx = player.x - area.x, dz = player.z - area.z;
  if (area.type === 'circle') return Math.hypot(dx, dz) <= area.radius + radius + 1e-9;
  const length = Math.hypot(area.direction.x, area.direction.z);
  if (length < 1e-8) return false;
  const ux = area.direction.x / length, uz = area.direction.z / length;
  const along = dx * ux + dz * uz, across = Math.abs(dx * -uz + dz * ux);
  if (area.type === 'lane') {
    const nearestAlong = clamp(along, 0, area.length), nearestAcross = Math.max(0, across - area.width / 2);
    return Math.hypot(along - nearestAlong, nearestAcross) <= radius + 1e-9;
  }
  const distance = Math.hypot(dx, dz), angle = Math.abs(Math.atan2(across, along));
  if (distance <= area.range && angle <= area.halfAngle) return true;
  if (angle <= area.halfAngle) return distance <= area.range + radius + 1e-9;
  const edgeProjection = clamp(distance * Math.cos(angle - area.halfAngle), 0, area.range);
  return Math.sqrt(Math.max(0, distance * distance + edgeProjection * edgeProjection - 2 * distance * edgeProjection * Math.cos(angle - area.halfAngle))) <= radius + 1e-9;
}

export class EnemyController {
  position: EnemyPoint;
  private random: SeededRandom;
  private plan: EnemyPlan | null = null;
  private emitted = 0;
  private sequence = 0;
  private observeUntil = 90;
  private recoveryUntil = 0;
  private recentAction: Action = 'advance';
  private ready = new Map<EnemyKind, number>();
  private lastTick = -1;
  private dashDistance = 0;
  constructor(options: { seed?: number; position?: EnemyPoint } = {}) {
    this.position = { ...(options.position ?? { x: 0, z: -3 }) };
    this.random = new SeededRandom(options.seed ?? 20261130);
  }

  /** Interrupted combos never emit their remaining hits. Returns the canceled plan for reward attribution. */
  interrupt(tick: number, duration = 60): EnemyPlan | null {
    const canceled = this.plan;
    this.plan = null; this.emitted = 0;
    this.recoveryUntil = tick + Math.max(1, Math.round(duration));
    this.observeUntil = this.recoveryUntil + 36;
    return canceled;
  }

  update(input: EnemyInput): EnemyFrame {
    const { tick } = input;
    if (!Number.isInteger(tick) || tick < this.lastTick) throw new Error('Enemy ticks must be monotonic integers');
    this.lastTick = tick;
    if (input.observedAction) this.recentAction = input.observedAction;
    const events: EnemyHitEvent[] = [];
    if (this.plan && tick >= this.plan.recoverUntil) {
      // Emit skipped due hits before retiring a plan; fixed-step callers normally emit one at a time.
      while (this.emitted < this.plan.hits.length && this.plan.hits[this.emitted].time <= tick) events.push(this.plan.hits[this.emitted++]);
      this.plan = null; this.observeUntil = tick + 36;
    }
    if (!this.plan && tick >= this.recoveryUntil) {
      if (tick < this.observeUntil) this.observe(input);
      else this.lock(input);
    }
    if (this.plan) while (this.emitted < this.plan.hits.length && this.plan.hits[this.emitted].time <= tick) events.push(this.plan.hits[this.emitted++]);
    const p = this.plan;
    if (p?.kind === 'lane-dash' && tick >= p.firstTime) {
      const lane = p.hits[0].area;
      if (lane.type === 'lane') {
        const travel = this.dashDistance * clamp((tick - p.firstTime) / 15, 0, 1);
        this.position.x = clamp(lane.x + lane.direction.x * travel, -9, 9);
        this.position.z = clamp(lane.z + lane.direction.z * travel, -9, 9);
      }
    }
    const phase: EnemyPhase = p ? tick < p.firstTime ? 'windup' : tick <= p.hits[p.hits.length - 1].time + 12 ? 'execute' : 'recover' : tick < this.recoveryUntil ? 'recover' : 'observe';
    const phaseStart = p ? phase === 'windup' ? p.startedAt : phase === 'execute' ? p.firstTime : p.hits[p.hits.length - 1].time + 12 : phase === 'recover' ? this.recoveryUntil - 60 : this.observeUntil - 36;
    return { phase, phaseTime: Math.max(0, (tick - phaseStart) / 60), position: { ...this.position }, plan: p, nextHit: p?.hits[this.emitted] ?? null, events };
  }

  private observe(input: EnemyInput) {
    const dir = unit(this.position, input.player), distance = Math.hypot(input.player.x - this.position.x, input.player.z - this.position.z);
    const forward = distance > 3.1 ? 1.8 : distance < 1.5 ? -1.1 : 0;
    const strafe = distance < 5 ? (this.sequence % 2 ? .7 : -.7) : 0;
    const dt = clamp(input.dt, 0, 1 / 30);
    this.position.x = clamp(this.position.x + (dir.x * forward - dir.z * strafe) * dt, -9, 9);
    this.position.z = clamp(this.position.z + (dir.z * forward + dir.x * strafe) * dt, -9, 9);
  }

  private lock(input: EnemyInput) {
    const distance = Math.hypot(input.player.x - this.position.x, input.player.z - this.position.z);
    const available = kinds.filter(k => (this.ready.get(k) ?? 0) <= input.tick);
    const selection: EnemySelection = { distance, recentAction: this.recentAction, position: { ...this.position }, player: { ...input.player }, available: [...available] };
    const action = input.chooseAction?.(selection) ?? this.recentAction;
    const weighted = available.map(kind => {
      let weight = kind === 'close-slash' ? distance < 3.5 ? 5 : .2 : kind === 'double-slash' ? distance < 3.8 ? 3 : .2 : kind === 'lane-dash' ? distance > 3 ? 4 : 1 : kind === 'locked-landing' ? distance > 4 ? 4 : 1 : 1;
      if (action === 'dodge' && kind === 'double-slash') weight += 4;
      if (action === 'advance' && kind === 'close-slash') weight += 3;
      if (action === 'retreat' && (kind === 'lane-dash' || kind === 'locked-landing')) weight += 3;
      if (action === 'attack' && kind === 'red-wave') weight += 3;
      if (comboFor(kind, input)) weight += 5;
      return { kind, weight };
    });
    if (!weighted.length) { this.observeUntil = input.tick + 24; return; }
    let roll = this.random.next() * weighted.reduce((sum, x) => sum + x.weight, 0);
    const kind = weighted.find(x => (roll -= x.weight) < 0)?.kind ?? weighted[weighted.length - 1].kind;
    this.plan = this.createPlan(kind, action, input); this.emitted = 0;
    this.ready.set(kind, input.tick + cooldowns[kind]);
  }

  private createPlan(kind: EnemyKind, action: Action, input: EnemyInput): EnemyPlan {
    const id = ++this.sequence, origin = { ...this.position };
    const prediction = input.predict?.(id), radial = unit(input.player, origin);
    const offset = prediction?.action === 'advance' ? 1 : prediction?.action === 'retreat' ? -1 : 0;
    const velocity = input.observedVelocity ?? { x: -radial.z, z: radial.x }, speed = Math.hypot(velocity.x, velocity.z);
    const dodgeLead = prediction?.action === 'dodge' && speed > 1e-8 ? { x: velocity.x / speed, z: velocity.z / speed } : { x: 0, z: 0 };
    const aim = { x: clamp(input.player.x + radial.x * offset + dodgeLead.x, -9, 9), z: clamp(input.player.z + radial.z * offset + dodgeLead.z, -9, 9) };
    const direction = unit(origin, aim);
    this.dashDistance = Math.min(7, Math.max(0, Math.hypot(input.player.x - origin.x, input.player.z - origin.z) - .9));
    const windup = { 'close-slash': 42, 'double-slash': 48, 'lane-dash': 57, 'locked-landing': 66, 'red-wave': 78, 'frost-seal': 72, 'shock-seal': 72 }[kind];
    const firstTime = input.tick + windup;
    const seal = kind === 'locked-landing' || kind === 'frost-seal' || kind === 'shock-seal';
    const area: EnemyArea = seal ? { type: 'circle', x: aim.x, z: aim.z, radius: 1.25 }
      : kind === 'lane-dash' || kind === 'red-wave' ? { type: 'lane', ...origin, direction, length: kind === 'lane-dash' ? 10 : 16, width: kind === 'red-wave' ? 2.2 : 1.4 }
      : { type: 'cone', ...origin, direction, range: 3.2, halfAngle: kind === 'double-slash' ? Math.PI / 2.8 : Math.PI / 3 };
    const element: Element | 'physical' = kind === 'frost-seal' ? 'frost' : kind === 'shock-seal' || kind === 'lane-dash' ? 'shock' : kind === 'locked-landing' || kind === 'red-wave' ? 'heat' : 'physical';
    const hit = (index: number, time: number): EnemyHitEvent => ({ id: `${id}:${index}`, index, time, area: structuredClone(area), parryable: kind !== 'red-wave', damage: kind === 'double-slash' ? 8 : kind === 'red-wave' ? 16 : seal ? 9 : 12, element, ...(seal && element !== 'physical' ? { field: { element, radius: 1.25, durationTicks: 270, pulseDamage: 1 } } : {}) });
    const hits = [hit(0, firstTime)];
    if (input.protocol && kind === 'frost-seal') {
      hits[0].area = { type: 'circle', x: aim.x, z: aim.z, radius: 1.8 };
      hits[0].field = { element: 'frost', radius: 2.2, durationTicks: 420, pulseDamage: 0 };
    }
    if (input.protocol && kind === 'shock-seal') {
      hits[0].damage = 6;
      // A second frozen audit point covers the expected retreat route, never a future input.
      hits.push({ id: `${id}:1`, index: 1, time: firstTime + 36, area: { type: 'circle', x: clamp(aim.x - radial.x * 1.8, -9, 9), z: clamp(aim.z - radial.z * 1.8, -9, 9), radius: 1.1 }, parryable: true, damage: 6, element: 'physical' });
    }
    if (kind === 'double-slash') hits.push(hit(1, firstTime + 30));
    if (input.audit && kind !== 'double-slash' && !(input.protocol && kind === 'shock-seal')) hits.push({ id: `${id}:1`, index: 1, time: firstTime + 30, area: { type: 'circle', x: aim.x, z: aim.z, radius: 1.2 }, parryable: kind !== 'red-wave', damage: 5, element: 'physical' });
    const labels = { 'close-slash': '近身扇斩', 'double-slash': '二连斩·分别闪避', 'lane-dash': '锁向电突刺', 'locked-landing': '热封落点·留下热场', 'red-wave': '炽热地波·不可振刀', 'frost-seal': '凝霜封印·落点冰场', 'shock-seal': '电荷封印·落点电场' };
    const combo = comboFor(kind, input);
    if (combo) {
      const setupElement = combo === 'molten-line' ? 'heat' : combo === 'melt-wave' ? 'frost' : 'shock';
      const setup = input.fields!.find(f => f.owner === 'boss' && f.element === setupElement && f.expiresAt > input.tick && Math.hypot(input.player.x - f.x, input.player.z - f.z) <= f.radius)!;
      hits[0].damage = combo === 'melt-wave' ? 9 : combo === 'molten-line' ? 8 : 7;
      if (combo === 'melt-wave' && hits[0].area.type === 'lane') hits[0].area.width = 2.8;
      if (combo === 'overload-bomb' && hits[0].area.type === 'circle') hits[0].area.radius = 1.7;
      const echoArea: EnemyArea = combo === 'overload-bomb' ? structuredClone(hits[0].area) : { type: 'circle', x: setup.x, z: setup.z, radius: Math.min(1.7, setup.radius) };
      hits.push({ id: `${id}:1`, index: 1, time: firstTime + (combo === 'overload-bomb' ? 27 : 24), area: echoArea, parryable: kind !== 'red-wave', damage: 6, element: combo === 'melt-wave' ? 'frost' : 'heat' });
    }
    const comboLabels: Record<EnemyCombo, string> = { 'molten-line': '热场→电·熔线突袭', 'melt-wave': '凝霜场→热·融解地波', 'overload-bomb': '电场→热·过载轰击' };
    return { id, kind, label: combo ? comboLabels[combo] : labels[kind], policyAction: action, startedAt: input.tick, firstTime, hits, recoverUntil: hits[hits.length - 1].time + (kind === 'red-wave' ? 78 : 66), ...(combo ? { combo } : {}) };
  }
}
