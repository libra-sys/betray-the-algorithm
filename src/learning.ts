import { ACTIONS, type Action } from './engine';

export const LEARNING_CONFIG = Object.freeze({ ALPHA: .35, GAMMA: .8, EPSILON: .3, NEAR_DISTANCE: 260 });
export type QValues = Record<Action, number>;
export type LearningDecision = { state: string; action: Action; exploring: boolean; reason: string; epsilon: number; values: QValues };
export type QUpdate = { state: string; action: Action; reward: number; oldQ: number; newQ: number; tdDelta: number; target: number; nextState: string; nextMax: number; step: number };
const zero = (): QValues => ({ attack: 0, dodge: 0, advance: 0, retreat: 0 });

/** Mulberry32: reproducible exploration; evaluation never consumes the training generator. */
export class SeededRandom {
  private value: number;
  constructor(seed: number) { this.value = seed >>> 0; }
  next() {
    let n = this.value += 0x6D2B79F5;
    n = Math.imul(n ^ n >>> 15, n | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  }
}

/** Absolute coordinates are deliberately absent: a small shared state representation, not a neural model. */
export function learningState(distance: number, recentAction: Action) {
  return `${Math.abs(distance) <= LEARNING_CONFIG.NEAR_DISTANCE ? 'near' : 'far'}|${recentAction}`;
}

export class QLearner {
  readonly alpha = LEARNING_CONFIG.ALPHA;
  readonly gamma = LEARNING_CONFIG.GAMMA;
  readonly epsilon = LEARNING_CONFIG.EPSILON;
  private table = new Map<string, QValues>();
  private counts = new Map<string, QValues>();
  private random: SeededRandom;
  updates = 0;
  frozen = false;
  lastUpdate: QUpdate | null = null;
  constructor(readonly seed = 20261130) { this.random = new SeededRandom(seed); }
  values(state: string): QValues { return { ...(this.table.get(state) ?? zero()) }; }
  rows() { return [...this.table.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([state, values]) => ({ state, values: { ...values }, visits: { ...(this.counts.get(state) ?? zero()) } })); }
  snapshot() { return JSON.stringify({ updates: this.updates, rows: this.rows() }); }
  choose(state: string, training = !this.frozen): LearningDecision {
    const values = this.values(state), epsilon = training && !this.frozen ? this.epsilon : 0;
    const exploring = epsilon > 0 && this.random.next() < epsilon;
    const action = exploring ? ACTIONS[Math.floor(this.random.next() * ACTIONS.length)] : ACTIONS.reduce((best, a) => values[a] > values[best] ? a : best);
    const seen = this.table.has(state);
    const reason = exploring ? `ε=${epsilon.toFixed(2)}：本次探索另一个反制，结果会反馈给 Q 表。` : !seen ? '该共享情境尚未训练：Q 全为 0，按固定次序选择；没有偷看回放答案。' : `利用已学价值：Q(${action})=${values[action].toFixed(3)}，为该行最高值${this.frozen ? '；测试中冻结更新与探索' : ''}。`;
    return { state, action, exploring, reason, epsilon, values };
  }
  /** Actual tabular temporal-difference update. A frozen evaluation cannot create rows, visits or samples. */
  update(state: string, action: Action, reward: number, nextState: string, terminal = false): QUpdate | null {
    if (this.frozen) return null;
    if (!Number.isFinite(reward)) throw new Error('Reward must be finite');
    const row = this.values(state), oldQ = row[action];
    const nextMax = terminal ? 0 : Math.max(...Object.values(this.values(nextState)));
    const target = reward + this.gamma * nextMax, tdDelta = target - oldQ;
    const newQ = oldQ + this.alpha * tdDelta;
    row[action] = newQ; this.table.set(state, row);
    const counts = { ...(this.counts.get(state) ?? zero()) }; counts[action]++; this.counts.set(state, counts);
    this.updates++;
    this.lastUpdate = { state, action, reward, oldQ, newQ, tdDelta, target, nextState, nextMax, step: this.updates };
    return { ...this.lastUpdate };
  }
}
