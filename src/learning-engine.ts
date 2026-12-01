import { ACTIONS, Combat, CONFIG, STEP, type Action, type Command, type Input } from './engine';
import { QLearner, SeededRandom, learningState, type LearningDecision, type QUpdate } from './learning';

export type LearningStage = 'single-train' | 'test-one' | 'diverse-train' | 'test-two' | 'complete';
export type TestScore = { attempts: number; hits: number; successRate: number; evades: number; seed: number; policyUpdatesBefore: number; policyUpdatesAfter: number; unseenPositions: number };
export type HeldoutScenario = { id: number; cue: Action; distance: 'near' | 'far'; playerX: number; bossX: number; delay: number };
// Even 20 consecutive hits in a 60s training segment cost only 80/120 shield.
// The visible stage reset, rather than hidden minimum-HP logic, keeps a passive learner in the course.
export const LESSON_CONFIG = Object.freeze({ TRAIN_SECONDS: 45, GENTLE_TRAIN_SECONDS: 60, TEST_SECONDS: 30, OBSERVE_TRAIN: .7, OBSERVE_TEST: 1.45, WARNING: 1, STRIKE: .2, RECOVER: 1.1, RADIUS: 45, MOVE_LEAD: 160, DODGE_LEAD: 224, SHIELD_DAMAGE: 4, HELDOUT_SEED: 6120707 });
const STAGES = ['single-train', 'test-one', 'diverse-train', 'test-two'] as const;
const emptyCounts = (): Record<Action, number> => ({ attack: 0, dodge: 0, advance: 0, retreat: 0 });
const clamp = (x: number) => Math.max(CONFIG.ARENA_MIN, Math.min(CONFIG.ARENA_MAX, x));

/** Fixed held-out conditions are generated without reading the learner or its training history. */
export function heldoutScenarios(seed: number = LESSON_CONFIG.HELDOUT_SEED): HeldoutScenario[] {
  const random = new SeededRandom(seed);
  const cases = (['near', 'far'] as const).flatMap(distance => ACTIONS.map(cue => ({ cue, distance, playerX: distance === 'near' ? 540 : 340, bossX: 700, delay: .08 + random.next() * .12 })));
  for (let i = cases.length - 1; i > 0; i--) { const j = Math.floor(random.next() * (i + 1)); [cases[i], cases[j]] = [cases[j], cases[i]]; }
  return cases.map((item, id) => ({ ...item, id }));
}

/** ORACLE learns to counter. Test segments replay ZERO automatically under identical frozen conditions. */
export class LearningCombat extends Combat {
  readonly learner: QLearner;
  readonly mode: 'standard' | 'gentle';
  readonly testSeed = LESSON_CONFIG.HELDOUT_SEED;
  readonly scenarios = heldoutScenarios();
  stage: LearningStage = 'single-train';
  stageTicks = 0;
  demoTraining = false;
  lastDecision: LearningDecision | null = null;
  lastUpdate: QUpdate | null = null;
  trainingCounts = emptyCounts();
  stageTrainingCounts = emptyCounts();
  stateCounts: Record<string, number> = {};
  report: { before: TestScore | null; after: TestScore | null } = { before: null, after: null };
  summary = '先训练，再冻结回放。比较两次真实结果，不预设一定进步。';
  testLog: { stage: LearningStage; caseId: number; state: string; action: Action; hit: boolean; playerX: number; lockedX: number }[] = [];
  private recentSignal: Action = 'attack';
  private stageRound = 0;
  private scenario: HeldoutScenario | null = null;
  private baseX = 740;
  private responseStarted = false;
  private updatesAtTestStart = 0;
  private testAttempts = 0;
  private testHits = 0;
  private testUnseen = 0;
  private trainingPositions = new Set<number>();
  private timeLimit: number;
  constructor(options: { seed?: number; mode?: 'standard' | 'gentle'; timeLimit?: number } = {}) {
    super(); this.learner = new QLearner(options.seed); this.mode = options.mode ?? 'standard';
    this.timeLimit = Math.min(180, Math.max(STEP, options.timeLimit ?? this.totalDuration));
    this.playerX = 740; this.bossX = 900; this.phaseTime = LESSON_CONFIG.OBSERVE_TRAIN;
    this.message = '训练一：先保持一种行动，让先知从反制结果更新 Q 值。';
  }
  get stageIndex() { return this.stage === 'complete' ? 4 : STAGES.indexOf(this.stage); }
  get isTraining() { return this.stage === 'single-train' || this.stage === 'diverse-train'; }
  get isTesting() { return this.stage === 'test-one' || this.stage === 'test-two'; }
  get stageDuration() { return this.stage === 'complete' ? 0 : this.isTesting ? LESSON_CONFIG.TEST_SECONDS : this.mode === 'gentle' ? LESSON_CONFIG.GENTLE_TRAIN_SECONDS : LESSON_CONFIG.TRAIN_SECONDS; }
  get stageElapsed() { return this.stageTicks * STEP; }
  get stageRemaining() { return Math.max(0, this.stageDuration - this.stageElapsed); }
  get totalDuration() { return (this.mode === 'gentle' ? LESSON_CONFIG.GENTLE_TRAIN_SECONDS : LESSON_CONFIG.TRAIN_SECONDS) * 2 + LESSON_CONFIG.TEST_SECONDS * 2; }
  startDemoTraining(enabled: boolean) {
    this.demoTraining = enabled;
    if (enabled && this.isTraining && this.phase === 'observe') this.prepareRound();
  }
  override record(action: Action) {
    if (this.isTesting) {
      // The replay may observe a past cue without appending it to any training history or dataset.
      this.recentSignal = action;
      if (this.phase === 'warning') { this.lastWarningAction = action; this.changed = action !== this.prediction.action; }
      return;
    }
    super.record(action); this.recentSignal = action;
    this.trainingCounts[action]++; this.stageTrainingCounts[action]++;
  }
  override act(command: Command) {
    const accepted = super.act(command);
    // This is an experiment, not a hidden invulnerable Boss: hits are recorded but its display shell is renewed.
    this.bossHp = CONFIG.MAX_BOSS_HP;
    return accepted;
  }
  private state() { return learningState(Math.abs(this.playerX - this.bossX), this.recentSignal); }
  override lock() {
    const state = this.state(); this.lastDecision = this.learner.choose(state, this.isTraining);
    this.round++; this.bonusSpent = false; this.exposed = false; this.changed = false; this.lastWarningAction = null;
    this.lockedHistoryCount = this.history.length; this.lockedSource = 'local'; this.external = null;
    const action = this.lastDecision.action, values = this.lastDecision.values;
    const max = Math.max(...Object.values(values)); const total = ACTIONS.reduce((sum, a) => sum + Math.exp(values[a] - max), 0);
    const probabilities = Object.fromEntries(ACTIONS.map(a => [a, Math.exp(values[a] - max) / total])) as Record<Action, number>;
    this.prediction = { action, confidence: probabilities[action], probabilities };
    const toward = Math.sign(this.bossX - this.playerX) || 1;
    const lead = action === 'attack' ? 0 : action === 'advance' ? toward * LESSON_CONFIG.MOVE_LEAD : action === 'retreat' ? -toward * LESSON_CONFIG.MOVE_LEAD : -toward * LESSON_CONFIG.DODGE_LEAD;
    this.lockedX = clamp(this.playerX + lead); this.radius = LESSON_CONFIG.RADIUS;
    this.phase = 'warning'; this.phaseTime = LESSON_CONFIG.WARNING; this.responseStarted = false;
    if (this.isTraining) { this.stateCounts[state] = (this.stateCounts[state] ?? 0) + 1; this.trainingPositions.add(Math.round(this.playerX)); }
    this.message = `${this.isTesting ? '冻结回放' : this.lastDecision.exploring ? '探索反制' : '利用 Q 值'}：落点已锁定，不再追踪。`;
    this.events.push(`attempt:${this.stage}:${this.tick}:${state}:${action}`);
  }
  override transition() {
    if (this.phase === 'observe') { this.lock(); return; }
    if (this.phase === 'warning') {
      this.phase = 'strike'; this.phaseTime = LESSON_CONFIG.STRIKE;
      const hit = Math.abs(this.playerX - this.lockedX) < this.radius + CONFIG.PLAYER_HALF_WIDTH && this.dodgeTime <= 1e-9;
      if (hit) { const damage = Math.min(this.hp, LESSON_CONFIG.SHIELD_DAMAGE); this.hp -= damage; this.damageTaken += damage; this.hurtFlash = .25; }
      this.exposed = !hit; if (!hit) this.betrayals++;
      const reward = hit ? 1 : -1;
      if (this.isTraining && this.lastDecision) {
        this.lastUpdate = this.learner.update(this.lastDecision.state, this.lastDecision.action, reward, this.state());
        this.message = `${hit ? '反制命中，奖励 +1' : '反制落空，奖励 −1'} · Q 值已按真实反馈更新。`;
      } else if (this.isTesting && this.lastDecision && this.scenario) {
        this.testAttempts++; if (hit) this.testHits++;
        if (![...this.trainingPositions].some(x => Math.abs(x - this.baseX) < 20)) this.testUnseen++;
        this.testLog.push({ stage: this.stage, caseId: this.scenario.id, state: this.lastDecision.state, action: this.lastDecision.action, hit, playerX: this.playerX, lockedX: this.lockedX });
        this.message = `${hit ? '冻结策略反制成功' : '冻结策略未能反制'} · 只记录结果，不更新 Q、不新增训练样本。`;
      }
      this.events.push(`feedback:${this.stage}:${this.tick}:${reward}`); return;
    }
    if (this.phase === 'strike') { this.phase = 'recover'; this.phaseTime = LESSON_CONFIG.RECOVER; return; }
    this.phase = 'observe'; this.phaseTime = this.isTesting ? LESSON_CONFIG.OBSERVE_TEST : LESSON_CONFIG.OBSERVE_TRAIN;
    this.exposed = false; this.prepareRound();
  }
  private prepareRound() {
    if (!this.isTesting && !this.demoTraining) return;
    if (this.isTesting) this.scenario = this.scenarios[Math.min(this.stageRound, this.scenarios.length - 1)];
    else {
      const index = this.stage === 'single-train' ? 0 : this.stageRound % 8;
      this.scenario = { id: index, cue: ACTIONS[index % 4], distance: index < 4 ? 'near' : 'far', playerX: index < 4 ? 740 : 380, bossX: 900, delay: 0 };
    }
    this.stageRound++; this.baseX = this.scenario.playerX; this.bossX = this.scenario.bossX;
    this.playerX = this.baseX; this.facing = -1; this.lastMove = -1;
    this.stamina = CONFIG.MAX_STAMINA; this.dodgeTime = 0; this.dodgeCd = 0; this.attackCd = 0; this.feintCd = 0;
    this.responseStarted = false;
    // Demonstrations create their cue with a legal action in the observation window, never by adding samples directly.
    if (this.scenario.cue === 'dodge') this.playerX = this.baseX + LESSON_CONFIG.DODGE_LEAD;
    else if (this.scenario.cue === 'advance') this.playerX = this.baseX - 80;
    else if (this.scenario.cue === 'retreat') this.playerX = this.baseX + 80;
    this.lastObserved = this.tick - CONFIG.MOVE_SAMPLE_TICKS;
  }
  private scriptedInput(): Input {
    const scenario = this.scenario; if (!scenario) return { move: 0 };
    if (this.phase === 'observe') {
      if (scenario.cue === 'attack') return { move: 0, command: 'feint' };
      if (scenario.cue === 'dodge') { const command = this.responseStarted ? undefined : 'dodge'; this.responseStarted = true; return { move: 0, command }; }
      return { move: Math.abs(this.playerX - this.baseX) > 3 ? Math.sign(this.baseX - this.playerX) : 0 };
    }
    if (this.phase !== 'warning') return { move: 0, command: this.phase === 'recover' ? 'attack' : undefined };
    if (LESSON_CONFIG.WARNING - this.phaseTime < scenario.delay) return { move: 0 };
    if (scenario.cue === 'attack') return { move: 0, command: 'attack' };
    if (scenario.cue === 'dodge') { const command = this.responseStarted ? undefined : 'dodge'; this.responseStarted = true; this.facing = -1; return { move: 0, command }; }
    const target = this.baseX + (scenario.cue === 'advance' ? LESSON_CONFIG.MOVE_LEAD : -LESSON_CONFIG.MOVE_LEAD);
    return { move: Math.abs(this.playerX - target) > 3 ? Math.sign(target - this.playerX) : 0 };
  }
  private finishTest(): TestScore {
    return { attempts: this.testAttempts, hits: this.testHits, successRate: this.testAttempts ? this.testHits / this.testAttempts : 0, evades: this.testAttempts - this.testHits, seed: this.testSeed, policyUpdatesBefore: this.updatesAtTestStart, policyUpdatesAfter: this.learner.updates, unseenPositions: this.testUnseen };
  }
  private nextStage() {
    if (this.stage === 'test-one') this.report.before = this.finishTest();
    if (this.stage === 'test-two') this.report.after = this.finishTest();
    const index = this.stageIndex + 1;
    if (index >= STAGES.length) {
      this.stage = 'complete'; this.result = 'win'; this.learner.frozen = true;
      const before = this.report.before, after = this.report.after;
      const delta = (after?.successRate ?? 0) - (before?.successRate ?? 0);
      this.summary = `固定陌生情境：${before?.hits ?? 0}/${before?.attempts ?? 0} → ${after?.hits ?? 0}/${after?.attempts ?? 0}。${delta > 0 ? '本次多样训练后反制成功率提高。' : delta < 0 ? '本次后测下降，可检查覆盖不足、探索噪声或行为改变。' : '本次前后持平；多样训练不保证每次提升。'}表格 Q 只在共享距离/最近动作表示内迁移，不代表神经网络泛化。`;
      this.message = this.summary; return;
    }
    this.stage = STAGES[index]; this.stageTicks = 0; this.stageRound = 0; this.scenario = null;
    this.hp = CONFIG.MAX_HP; this.bossHp = CONFIG.MAX_BOSS_HP; this.stamina = CONFIG.MAX_STAMINA;
    this.dodgeTime = 0; this.dodgeCd = 0; this.attackCd = 0; this.feintCd = 0;
    this.exposed = false; this.bonusSpent = false; this.lastWarningAction = null;
    this.phase = 'observe'; this.phaseTime = this.isTesting ? LESSON_CONFIG.OBSERVE_TEST : LESSON_CONFIG.OBSERVE_TRAIN;
    this.learner.frozen = this.isTesting; this.lastDecision = null; this.recentSignal = this.history.at(-1) ?? 'attack';
    if (this.isTesting) { this.updatesAtTestStart = this.learner.updates; this.testAttempts = 0; this.testHits = 0; this.testUnseen = 0; }
    else { this.stageTrainingCounts = emptyCounts(); this.playerX = 740; this.bossX = 900; }
    this.message = `${this.isTesting ? '固定陌生情境回放：自动操作，Q 与探索冻结。' : '训练二：尝试不同距离和动作，为更多共享情境提供反馈。'}实验护盾已恢复。`;
    this.events.push(`stage:${this.stage}:${this.tick}`); this.prepareRound();
  }
  override step(input: Input = { move: 0 }) {
    if (this.result) return;
    super.step(this.isTesting || this.demoTraining ? this.scriptedInput() : input);
    // The base 180s safety bound coincides with the gentle course's last tick; finish the lesson first.
    if (this.result === 'timeout' && this.elapsed <= this.totalDuration) this.result = null;
    this.stageTicks++;
    if (this.result) { this.summary = '实验护盾耗尽，尚未完成全部对照。请重试或使用演示训练。'; return; }
    if (this.stageTicks >= Math.round(this.stageDuration / STEP)) this.nextStage();
    if (!this.result && this.tick >= Math.round(this.timeLimit / STEP)) { this.result = 'timeout'; this.summary = '实验时间已到；未完成的对照不推算成绩。'; }
  }
}
