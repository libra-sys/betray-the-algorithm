/** Pure, fixed-step combat. Rendering and asynchronous model calls cannot change a locked strike. */
export const ACTIONS = ['attack', 'dodge', 'advance', 'retreat'] as const;
export type Action = typeof ACTIONS[number];
export type Command = 'attack' | 'dodge' | 'feint';
export type Phase = 'observe' | 'warning' | 'strike' | 'recover';
export type Prediction = { action: Action; confidence: number; probabilities: Record<Action, number> };
export type Input = { move: number; command?: Command };
export const CONFIG = Object.freeze({
  TICK_RATE: 60, DURATION: 180, MAX_HP: 120, MAX_BOSS_HP: 1440, MAX_STAMINA: 100,
  ARENA_MIN: 70, ARENA_MAX: 1130, PLAYER_HALF_WIDTH: 17, ATTACK_RANGE: 166,
  WALK_SPEED: 275, DODGE_SPEED: 840, DODGE_DURATION: .27, DODGE_COOLDOWN: .85,
  ATTACK_COOLDOWN: .42, FEINT_COOLDOWN: .46, ATTACK_COST: 12, DODGE_COST: 24,
  FEINT_COST: 9, STAMINA_REGEN: 25, NORMAL_DAMAGE: 4, GUARDED_DAMAGE: 1,
  EXPOSED_DAMAGE: 40, BOSS_DAMAGE: 14, HISTORY_SIZE: 24, MOVE_SAMPLE_TICKS: 48,
  MIN_SAMPLES: 4, MIN_CONFIDENCE: .45, INITIAL_OBSERVE: 2.6, OBSERVE: 2.1,
  WARNING: 1.05, STRIKE: .2, RECOVER: 1.55, ATTACK_RADIUS: 112, DODGE_RADIUS: 95,
  DODGE_LEAD: 185, MOVE_LEAD: 100, PLAYER_START: 320, BOSS_START: 900,
});
export const STEP = 1 / CONFIG.TICK_RATE;
const EPSILON = 1e-9;
const clamp = (x: number) => Math.max(CONFIG.ARENA_MIN, Math.min(CONFIG.ARENA_MAX, x));
export const LABELS: Record<Action, string> = { attack: '持续攻击', dodge: '闪避脱离', advance: '向前逼近', retreat: '后撤拉开' };
export function predict(history: Action[]): Prediction {
  const counts: Record<Action, number> = { attack: 1, dodge: 1, advance: 1, retreat: 1 };
  history.slice(-CONFIG.HISTORY_SIZE).forEach((a, i, list) => { counts[a] += 0.5 + (i + 1) / list.length; });
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const probabilities = Object.fromEntries(ACTIONS.map(a => [a, counts[a] / total])) as Record<Action, number>;
  const action = ACTIONS.reduce((best, a) => probabilities[a] > probabilities[best] ? a : best);
  return { action, confidence: probabilities[action], probabilities };
}
export class Combat {
  tick = 0; elapsed = 0; playerX: number = CONFIG.PLAYER_START; bossX: number = CONFIG.BOSS_START; facing = 1;
  hp: number = CONFIG.MAX_HP; bossHp: number = CONFIG.MAX_BOSS_HP; stamina: number = CONFIG.MAX_STAMINA;
  phase: Phase = 'observe'; phaseTime: number = CONFIG.INITIAL_OBSERVE;
  history: Action[] = []; prediction = predict([]); lockedX: number = CONFIG.PLAYER_START; radius: number = CONFIG.ATTACK_RADIUS;
  attackCd = 0; dodgeCd = 0; dodgeTime = 0; feintCd = 0; attackFlash = 0; feintFlash = 0;
  hurtFlash = 0; bossFlash = 0; changed = false; exposed = false; betrayals = 0;
  bonusSpent = false; lastDamage = 0; lastWarningAction: Action | null = null;
  lockedHistoryCount = 0; playerMoving = false;
  hits = 0; damageDealt = 0; damageTaken = 0; round = 0; lastObserved: number = -CONFIG.MOVE_SAMPLE_TICKS; lastMove = 0;
  message = '靠近先知，用佯攻训练它的攻击预测。'; result: 'win' | 'lose' | 'timeout' | null = null;
  events: string[] = []; external: Action | null = null; lockedSource: 'local' | 'model' = 'local';
  get moving() { return this.playerMoving; }
  record(action: Action) {
    this.history.push(action); this.history = this.history.slice(-CONFIG.HISTORY_SIZE);
    this.observeWarning(action);
  }
  /** Continuous movement can update the latest intent without flooding learning samples. */
  private observeWarning(action: Action) {
    if (this.phase !== 'warning') return;
    this.lastWarningAction = action;
    this.changed = action !== this.prediction.action;
  }
  act(command: Command) {
    if (this.result) return false;
    if (command === 'dodge' && this.dodgeCd <= EPSILON && this.stamina >= CONFIG.DODGE_COST) {
      this.stamina -= CONFIG.DODGE_COST; this.dodgeTime = CONFIG.DODGE_DURATION;
      this.dodgeCd = CONFIG.DODGE_COOLDOWN; this.record('dodge'); return true;
    }
    if (command === 'feint' && this.feintCd <= EPSILON && this.stamina >= CONFIG.FEINT_COST) {
      this.stamina -= CONFIG.FEINT_COST; this.feintCd = CONFIG.FEINT_COOLDOWN; this.feintFlash = .2;
      this.record('attack');
      this.message = '佯攻已写入攻击历史。等待它锁定，再改变行动。';
      return true;
    }
    if (command === 'attack' && this.attackCd <= EPSILON && this.stamina >= CONFIG.ATTACK_COST) {
      this.stamina -= CONFIG.ATTACK_COST; this.attackCd = CONFIG.ATTACK_COOLDOWN;
      this.attackFlash = .18; this.lastDamage = 0; this.facing = Math.sign(this.bossX - this.playerX) || this.facing;
      this.record('attack');
      if (Math.abs(this.playerX - this.bossX) <= CONFIG.ATTACK_RANGE) {
        const guarded = this.phase === 'warning' && this.prediction.action === 'attack';
        const bonus = this.exposed && this.phase === 'recover' && !this.bonusSpent;
        const damage = guarded ? CONFIG.GUARDED_DAMAGE : bonus ? CONFIG.EXPOSED_DAMAGE : CONFIG.NORMAL_DAMAGE;
        this.lastDamage = Math.min(this.bossHp, damage);
        this.bossHp = Math.max(0, this.bossHp - damage); this.damageDealt += this.lastDamage;
        this.hits++; this.bossFlash = .13;
        if (bonus) { this.bonusSpent = true; this.message = `背叛成功 · 破绽重击 +${CONFIG.EXPOSED_DAMAGE}`; }
        else if (guarded) this.message = `先知已经预判连击 · 格挡，仅造成 ${CONFIG.GUARDED_DAMAGE} 点伤害`;
        else this.message = `命中先知 · ${damage} 点伤害`;
      }
      return true;
    }
    if (this.stamina < (command === 'attack' ? CONFIG.ATTACK_COST : command === 'dodge' ? CONFIG.DODGE_COST : CONFIG.FEINT_COST)) this.message = '体力不足 · 继续移动，稍等片刻恢复';
    return false;
  }
  lock() {
    this.round++; this.prediction = predict(this.history); this.lockedSource = this.external ? 'model' : 'local';
    if (this.external) this.prediction = { ...this.prediction, action: this.external, confidence: this.prediction.probabilities[this.external] };
    this.external = null; this.changed = false; this.exposed = false; this.bonusSpent = false;
    this.lastWarningAction = null; this.lockedHistoryCount = this.history.length;
    const direction = this.lastMove || this.facing;
    const towardBoss = Math.sign(this.bossX - this.playerX) || 1;
    const lead = this.prediction.action === 'dodge' ? direction * CONFIG.DODGE_LEAD : this.prediction.action === 'advance' ? towardBoss * CONFIG.MOVE_LEAD : this.prediction.action === 'retreat' ? -towardBoss * CONFIG.MOVE_LEAD : 0;
    this.lockedX = clamp(this.playerX + lead);
    this.radius = this.prediction.action === 'dodge' ? CONFIG.DODGE_RADIUS : CONFIG.ATTACK_RADIUS;
    this.phase = 'warning'; this.phaseTime = CONFIG.WARNING;
    this.message = `预判锁定：${LABELS[this.prediction.action]}。地面标记不会再追踪你。`;
    this.events.push(`lock:${this.tick}:${this.prediction.action}:${this.lockedX.toFixed(2)}`);
  }
  transition() {
    if (this.phase === 'observe') { this.lock(); return; }
    if (this.phase === 'warning') {
      this.phase = 'strike'; this.phaseTime = CONFIG.STRIKE;
      const hit = Math.abs(this.playerX - this.lockedX) < this.radius + CONFIG.PLAYER_HALF_WIDTH && this.dodgeTime <= EPSILON;
      if (hit) { const damage = Math.min(this.hp, CONFIG.BOSS_DAMAGE); this.hp -= damage; this.damageTaken += damage; this.hurtFlash = .25; }
      this.exposed = !hit && this.changed && this.lockedHistoryCount >= CONFIG.MIN_SAMPLES && this.prediction.confidence >= CONFIG.MIN_CONFIDENCE;
      if (this.exposed) { this.betrayals++; this.message = `预测落空 · 先知失衡！恢复期首次近身重击 ${CONFIG.EXPOSED_DAMAGE} 点`; }
      else this.message = hit ? '受到反制 · 留意锁定区，预警期间就能离开' : '躲开反制 · 换一种行动可制造破绽';
      this.events.push(`strike:${this.tick}:${hit}:${this.exposed}`); return;
    }
    if (this.phase === 'strike') { this.phase = 'recover'; this.phaseTime = CONFIG.RECOVER; return; }
    this.phase = 'observe'; this.phaseTime = CONFIG.OBSERVE; this.exposed = false;
  }
  step(input: Input = { move: 0 }) {
    if (this.result) return;
    this.tick++; this.elapsed = this.tick * STEP;
    for (const key of ['attackCd', 'dodgeCd', 'dodgeTime', 'feintCd', 'attackFlash', 'feintFlash', 'hurtFlash', 'bossFlash'] as const) this[key] = Math.max(0, this[key] - STEP);
    this.stamina = Math.min(CONFIG.MAX_STAMINA, this.stamina + CONFIG.STAMINA_REGEN * STEP);
    const move = Math.sign(input.move);
    const previousX = this.playerX;
    if (move) {
      this.facing = move; this.lastMove = move;
      this.playerX = clamp(this.playerX + move * (this.dodgeTime > EPSILON ? CONFIG.DODGE_SPEED : CONFIG.WALK_SPEED) * STEP);
    } else if (this.dodgeTime > EPSILON) this.playerX = clamp(this.playerX + this.facing * CONFIG.DODGE_SPEED * STEP);
    this.playerMoving = Math.abs(this.playerX - previousX) > EPSILON;
    if (this.playerMoving && this.dodgeTime <= EPSILON) {
      const action: Action = Math.abs(this.playerX - this.bossX) < Math.abs(previousX - this.bossX) ? 'advance' : 'retreat';
      this.observeWarning(action);
      if (this.tick - this.lastObserved >= CONFIG.MOVE_SAMPLE_TICKS) { this.record(action); this.lastObserved = this.tick; }
    }
    if (input.command) this.act(input.command);
    this.phaseTime -= STEP;
    if (this.phaseTime <= EPSILON) this.transition();
    if (this.bossHp <= 0) this.result = 'win';
    else if (this.hp <= 0) this.result = 'lose';
    else if (this.tick >= CONFIG.DURATION * CONFIG.TICK_RATE) this.result = 'timeout';
  }
}
