import { ACTIONS, type Action } from './engine';
export type ProtocolOwner = 'player' | 'boss';
export type ProtocolKind = 'record' | 'veil' | 'audit';
export type ProtocolPoint = { x: number; z: number };
export type ProtocolField = { id: string; owner: ProtocolOwner; kind: ProtocolKind; x: number; z: number; radius: number; createdAt: number; expiresAt: number };
export type ProtocolFact = { id: number; action: Action; tick: number; position: ProtocolPoint; recorded: boolean; observable: boolean };
export type ProtocolPrediction = { planId: number; lockedAt: number; expiresAt: number; position: ProtocolPoint; action: Action; dominance: number; sampleCount: number; probabilities: Record<Action, number>; evidenceIds: number[] };
export type ProtocolProof = { id: string; planId: number; issuedAt: number; expiresAt: number; predictedAction: Action; actualAction: Action; authorizationTarget: number | null };
export type ProtocolResolution = { executed: boolean; damage: number; changedAction: Action | null; threatenedAtLock: boolean; authorizationAllowed?: boolean };
const copy = <T>(value: T): T => structuredClone(value);
const validTick = (tick: number) => { if (!Number.isInteger(tick) || tick < 0) throw new Error('Protocol tick must be a nonnegative integer'); };
const validPoint = (position: ProtocolPoint) => { if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) throw new Error('Protocol position must be finite'); };

/** Original behavior-evidence rules. No passive damage, element pairs, or Q-derived probabilities. */
export class ProtocolSystem {
  fields: ProtocolField[] = [];
  truth: ProtocolFact[] = [];
  evidence: ProtocolFact[] = [];
  proofs: ProtocolProof[] = [];
  authorizations = 0;
  private sequence = 0;
  private factSequence = 0;
  private proofSequence = 0;
  private predictions = new Map<number, ProtocolPrediction | null>();
  private resolved = new Set<number>();
  get exitUnlocked() { return this.authorizations >= 3; }

  step(tick: number) {
    validTick(tick);
    this.fields = this.fields.filter(f => f.expiresAt > tick);
    this.proofs = this.proofs.filter(p => p.expiresAt > tick);
    this.evidence = this.evidence.filter(f => f.tick > tick - 720);
    for (const [id, prediction] of this.predictions) if (prediction && prediction.expiresAt <= tick) this.predictions.set(id, null);
  }

  createField(input: { owner: ProtocolOwner; kind: ProtocolKind; x: number; z: number; tick: number; radius?: number; durationTicks?: number }): ProtocolField {
    validTick(input.tick); validPoint(input);
    if (!Number.isFinite(input.radius ?? 2.6) || !Number.isFinite(input.durationTicks ?? 300)) throw new Error('Protocol field values must be finite');
    this.step(input.tick);
    const owned = this.fields.filter(f => f.owner === input.owner);
    if (owned.length >= 3) this.fields = this.fields.filter(f => f.id !== owned[0].id);
    const field: ProtocolField = { id: `protocol-field-${++this.sequence}`, owner: input.owner, kind: input.kind, x: input.x, z: input.z, radius: Math.max(.25, Math.min(5, input.radius ?? 2.6)), createdAt: input.tick, expiresAt: input.tick + Math.max(1, Math.min(600, Math.round(input.durationTicks ?? 300))) };
    this.fields.push(field); return copy(field);
  }

  isInside(kind: ProtocolKind, position: ProtocolPoint, tick: number, owner: ProtocolOwner = 'player') {
    return this.fields.some(f => f.owner === owner && f.kind === kind && f.createdAt <= tick && f.expiresAt > tick && Math.hypot(f.x - position.x, f.z - position.z) <= f.radius);
  }
  isVeiled(position: ProtocolPoint, tick: number) { return this.isInside('veil', position, tick) && !this.isInside('audit', position, tick, 'boss'); }

  /** Caller already throttled real accepted actions. A standing region never creates samples. */
  record(action: Action, tick: number, position: ProtocolPoint): ProtocolFact {
    validTick(tick); validPoint(position); this.step(tick);
    if (!ACTIONS.includes(action)) throw new Error('Invalid protocol action');
    if (this.truth.length && tick < this.truth.at(-1)!.tick) throw new Error('Protocol facts must be chronological');
    const fact: ProtocolFact = { id: ++this.factSequence, action, tick, position: { ...position }, recorded: this.isInside('record', position, tick), observable: !this.isVeiled(position, tick) };
    this.truth.push(fact); this.truth = this.truth.slice(-12);
    if (fact.recorded && fact.observable) { this.evidence.push(copy(fact)); this.evidence = this.evidence.slice(-12); }
    return copy(fact);
  }

  predictionFor(planId: number) { const prediction = this.predictions.get(planId); return prediction ? copy(prediction) : null; }

  commit(planId: number, tick: number, position: ProtocolPoint): ProtocolPrediction | null {
    validTick(tick); validPoint(position); this.step(tick);
    if (this.predictions.has(planId)) return this.predictionFor(planId);
    const samples = this.evidence.filter(f => f.tick <= tick && f.tick > tick - 720);
    const probabilities: Record<Action, number> = { attack: 0, dodge: 0, advance: 0, retreat: 0 };
    for (const fact of samples) probabilities[fact.action] += 1 / samples.length;
    const action = ACTIONS.reduce((best, candidate) => probabilities[candidate] > probabilities[best] ? candidate : best);
    const dominance = probabilities[action];
    const prediction: ProtocolPrediction | null = samples.length >= 3 && dominance + 1e-9 >= .6 ? { planId, lockedAt: tick, expiresAt: tick + 600, position: { ...position }, action, dominance, sampleCount: samples.length, probabilities, evidenceIds: samples.map(f => f.id) } : null;
    this.predictions.set(planId, prediction);
    // Long fights retain only a bounded window of plan identities and decisions.
    while (this.predictions.size > 64) { const oldest = this.predictions.keys().next().value!; this.predictions.delete(oldest); this.resolved.delete(oldest); }
    return prediction ? copy(prediction) : null;
  }

  resolve(planId: number, tick: number, result: ProtocolResolution): ProtocolProof | null {
    validTick(tick); this.step(tick);
    if (this.resolved.has(planId) || !this.predictions.has(planId)) return null;
    this.resolved.add(planId);
    const prediction = this.predictions.get(planId), actual = this.truth.at(-1);
    if (!prediction || tick < prediction.lockedAt || tick >= prediction.expiresAt || !result.executed || result.damage !== 0 || !result.threatenedAtLock || !actual || actual.tick <= prediction.lockedAt || actual.tick > tick || actual.action !== result.changedAction || actual.action === prediction.action) return null;
    const proof: ProtocolProof = { id: `proof-${++this.proofSequence}`, planId, issuedAt: tick, expiresAt: tick + 900, predictedAction: prediction.action, actualAction: actual.action, authorizationTarget: result.authorizationAllowed !== false && this.authorizations < 3 ? this.authorizations + 1 : null };
    if (this.proofs.length >= 3) this.proofs.shift();
    this.proofs.push(proof);
    return copy(proof);
  }

  consumeProofs(tick: number, max = 1): ProtocolProof[] {
    validTick(tick); this.step(tick);
    const count = Number.isFinite(max) ? Math.max(0, Math.min(3, Math.floor(max))) : 0;
    const consumed = this.proofs.splice(0, count);
    const next = this.authorizations + 1;
    // A simultaneous I batch can authorize at most one current layer. Old-layer proofs
    // remain usable damage resources but cannot advance a later layer or skip a lock.
    if (next <= 3 && consumed.some(proof => proof.authorizationTarget === next)) this.authorizations = next;
    return consumed.map(copy);
  }
}
