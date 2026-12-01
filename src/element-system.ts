export type Element = 'shock' | 'frost' | 'heat';
export type ElementOwner = 'player' | 'boss';
export type ElementPoint = { x: number; z: number };
export type ElementField = { id: string; owner: ElementOwner; element: Element; x: number; z: number; radius: number; createdAt: number; expiresAt: number; nextPulse: number; pulseInterval: number; pulseDamage: number };
export type ElementStatus = { element: Element; appliedAt: number; expiresAt: number; source: ElementOwner };
export type ElementPulse = { fieldId: string; source: ElementOwner; target: ElementOwner; element: Element; damage: number; x: number; z: number; radius: number; tick: number };
export type ReactionId = 'overload' | 'melt' | 'superconduct' | 'shatter' | 'conduct';
export type ReactionResult = { id: ReactionId; label: string; bonusDamage: number; daze: number; consumedElement: Element; element: Element | 'physical' };
export type CreateFieldInput = { owner: ElementOwner; element: Element; x: number; z: number; tick: number; radius?: number; durationTicks?: number; pulseDamage?: number };
export type ElementHit = { source: ElementOwner; target: ElementOwner; element: Element | 'physical'; tick: number; heavy?: boolean; finisher?: boolean };
const validTick = (tick: number) => { if (!Number.isInteger(tick) || tick < 0) throw new Error('Element tick must be a nonnegative integer'); };
const reactionData: Record<ReactionId, { label: string; playerDamage: number; bossDamage: number; daze: number }> = {
  overload: { label: '过载', playerDamage: 40, bossDamage: 6, daze: 22 },
  melt: { label: '融解', playerDamage: 32, bossDamage: 5, daze: 16 },
  superconduct: { label: '超导', playerDamage: 20, bossDamage: 3, daze: 18 },
  shatter: { label: '碎冰', playerDamage: 34, bossDamage: 5, daze: 26 },
  conduct: { label: '导电终结', playerDamage: 24, bossDamage: 4, daze: 20 },
};

/** Pure local elemental rules. Call applyHit only after an actual collision/defense resolution.
 * Reactions consume the previous status without applying the incoming one; no secondary hits
 * or recursive reactions are emitted. The caller applies bonusDamage exactly once.
 */
export class ElementSystem {
  fields: ElementField[] = [];
  private statuses = new Map<ElementOwner, ElementStatus>();
  private cooldown = new Map<ElementOwner, number>();
  private sequence = 0;
  private lastStep = -1;

  statusFor(target: ElementOwner, tick: number): ElementStatus | null {
    validTick(tick);
    const status = this.statuses.get(target);
    if (!status) return null;
    if (status.expiresAt <= tick) { this.statuses.delete(target); return null; }
    return { ...status };
  }

  createField(input: CreateFieldInput): ElementField {
    validTick(input.tick);
    if (![input.x, input.z, input.radius ?? 1.6, input.durationTicks ?? 270, input.pulseDamage ?? 1].every(Number.isFinite)) throw new Error('Field values must be finite');
    this.fields = this.fields.filter(f => f.expiresAt > input.tick);
    const owned = this.fields.filter(f => f.owner === input.owner);
    if (owned.length >= 3) this.fields = this.fields.filter(f => f.id !== owned[0].id);
    const field: ElementField = { id: `field-${++this.sequence}`, owner: input.owner, element: input.element, x: input.x, z: input.z, radius: Math.max(.25, Math.min(4, input.radius ?? 1.6)), createdAt: input.tick, expiresAt: input.tick + Math.max(30, Math.min(300, Math.round(input.durationTicks ?? 270))), nextPulse: input.tick + 30, pulseInterval: 45, pulseDamage: Math.max(0, Math.min(input.owner === 'player' ? 12 : 3, input.pulseDamage ?? (input.owner === 'player' ? 4 : 1))) };
    this.fields.push(field); return { ...field };
  }

  step(tick: number, positions: { player: ElementPoint; boss: ElementPoint }): ElementPulse[] {
    validTick(tick);
    if (tick < this.lastStep) throw new Error('Element step ticks must be monotonic');
    this.lastStep = tick;
    this.fields = this.fields.filter(f => f.expiresAt > tick);
    const pulses: ElementPulse[] = [];
    for (const field of this.fields) {
      if (tick < field.nextPulse) continue;
      // A late caller samples the current position once, never inventing historical hits.
      field.nextPulse = tick + field.pulseInterval;
      const target: ElementOwner = field.owner === 'player' ? 'boss' : 'player';
      const position = positions[target];
      if (Math.hypot(position.x - field.x, position.z - field.z) > field.radius) continue;
      pulses.push({ fieldId: field.id, source: field.owner, target, element: field.element, damage: field.pulseDamage, x: field.x, z: field.z, radius: field.radius, tick });
    }
    this.statusFor('player', tick); this.statusFor('boss', tick);
    return pulses;
  }

  applyHit(hit: ElementHit): ReactionResult | null {
    validTick(hit.tick);
    if (hit.source === hit.target) return null;
    const previous = this.statusFor(hit.target, hit.tick);
    let id: ReactionId | null = null;
    if (previous && (this.cooldown.get(hit.target) ?? 0) <= hit.tick) {
      if (previous.element === 'frost' && hit.heavy) id = 'shatter';
      else if (previous.element === 'shock' && hit.finisher) id = 'conduct';
      else if (hit.element !== 'physical' && previous.element !== hit.element) {
        const pair = [previous.element, hit.element].sort().join('+');
        id = pair === 'heat+shock' ? 'overload' : pair === 'frost+heat' ? 'melt' : 'superconduct';
      }
    }
    if (id && previous) {
      this.statuses.delete(hit.target); this.cooldown.set(hit.target, hit.tick + 45);
      const data = reactionData[id];
      return { id, label: data.label, bonusDamage: hit.source === 'player' ? data.playerDamage : data.bossDamage, daze: hit.source === 'player' ? data.daze : 0, consumedElement: previous.element, element: hit.element };
    }
    if (hit.element !== 'physical') this.statuses.set(hit.target, { element: hit.element, source: hit.source, appliedAt: hit.tick, expiresAt: hit.tick + 240 });
    return null;
  }

  detonate(input: { owner: ElementOwner; tick: number; center: ElementPoint; radius: number }): ElementField[] {
    validTick(input.tick);
    if (!Number.isFinite(input.radius) || input.radius < 0) throw new Error('Detonation radius must be nonnegative');
    const selected = this.fields.filter(f => f.owner === input.owner && f.expiresAt > input.tick && Math.hypot(f.x - input.center.x, f.z - input.center.z) <= f.radius + input.radius);
    const ids = new Set(selected.map(f => f.id)); this.fields = this.fields.filter(f => f.expiresAt > input.tick && !ids.has(f.id));
    return selected.map(f => ({ ...f }));
  }

  consumeField(id: string, tick: number): ElementField | null {
    validTick(tick);
    const field = this.fields.find(f => f.id === id && f.expiresAt > tick);
    this.fields = this.fields.filter(f => f.expiresAt > tick && f.id !== id);
    return field ? { ...field } : null;
  }
}
