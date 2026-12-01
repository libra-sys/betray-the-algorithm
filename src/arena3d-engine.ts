import { ACTIONS, LABELS, type Action, type Phase, type Prediction } from './engine';
import { QLearner, SeededRandom, type LearningDecision, type QUpdate } from './learning';
import { LESSON_CONFIG, type LearningStage, type TestScore } from './learning-engine';
import { EnemyController, isEnemyHit, type EnemyFrame, type EnemyHitEvent } from './enemy-combat';
import { ElementSystem, type Element, type ElementOwner, type ReactionResult } from './element-system';
import { ProtocolSystem } from './protocol-system';
import { createCourtRecord, courtEnding } from './court-dossier';

export type Vec2 = { x: number; z: number };
export type ArenaCommand = 'attack' | 'dodge' | 'feint' | 'heavy' | 'skill' | 'frost' | 'thermal' | 'ultimate' | 'parry';
export type Input3D = { moveX: number; moveZ: number; command?: ArenaCommand; guard?: boolean; charge?: number; chargeHeld?: boolean; attackPressed?: boolean };
export type MoveId = 'light1' | 'light2' | 'light3' | 'thrust' | 'sweep' | 'dodge-follow' | 'dash-attack' | 'dodge-counter' | 'arc-counter' | 'stagger-punish' | 'riposte' | 'guard-counter' | 'guard-heavy' | 'skill' | 'frost-field' | 'thermal-burst' | 'overload-burst' | 'frost-shatter' | 'field-ultimate' | 'skill-follow' | 'heavy' | 'charged-heavy' | 'ultimate' | 'parry' | 'feint';
export type MovePhase = 'idle' | 'startup' | 'active' | 'recovery';
export type DefenseResult = 'none' | 'hit' | 'guard' | 'parry' | 'dodge';
export type MoveDefinition = { name: string; startup: number; active: number; recovery: number; cost: number; damage: number; range: number; arc: number; lunge: number; kind: 'attack' | 'defense' | 'feint' };
const defineMove = (name: string, startup: number, active: number, recovery: number, cost: number, damage: number, range: number, arc = Math.PI * .75, lunge = 0): MoveDefinition => ({ name, startup, active, recovery, cost, damage, range, arc, lunge, kind: 'attack' });
export const MOVE_DEFINITIONS: Readonly<Record<MoveId, Readonly<MoveDefinition>>> = Object.freeze({
  light1: defineMove('一式·试探', .12, .10, .24, 10, 4, 2.3),
  light2: defineMove('二式·交错', .16, .12, .26, 10, 6, 2.4),
  light3: defineMove('三式·断章', .24, .16, .36, 14, 12, 2.7, Math.PI * 1.2),
  thrust: defineMove('派生·穿隙突刺', .20, .12, .34, 18, 16, 3.1, Math.PI / 3, .9),
  sweep: defineMove('派生·环刃横扫', .28, .18, .40, 22, 21, 3.2, Math.PI * 1.8),
  'dodge-follow': defineMove('闪避追击·回锋', .09, .12, .26, 12, 13, 2.9, Math.PI * .8, .65),
  'dash-attack': defineMove('冲刺攻击·掠刃', .08, .12, .22, 12, 13, 2.9, Math.PI * .8, .65),
  'dodge-counter': defineMove('闪避反击·逆算', .10, .14, .38, 8, 34, 3.5, Math.PI * 1.05, 1.05),
  'arc-counter': defineMove('场域派生·雷返', .10, .14, .38, 10, 38, 3.7, Math.PI * 1.1, 1.2),
  'stagger-punish': defineMove('失衡派生·断解', .30, .18, .40, 24, 58, 3.2, Math.PI, .45),
  riposte: defineMove('振刀反击·破式', .10, .14, .32, 12, 27, 2.8, Math.PI * .8, .3),
  'guard-counter': defineMove('防守反击·返刃', .12, .12, .28, 10, 17, 2.6),
  'guard-heavy': defineMove('防守重反·崩解', .26, .17, .38, 22, 28, 3, Math.PI * 1.1),
  skill: defineMove('小技能·电荷领域', .22, .14, .30, 26, 20, 3.6, Math.PI * 1.3),
  'frost-field': defineMove('小技能·凝霜领域', .28, .14, .28, 22, 8, 3.5, Math.PI * 2),
  'thermal-burst': defineMove('小技能·热能爆发', .20, .14, .30, 20, 18, 3.8, Math.PI * 1.3, .2),
  'overload-burst': defineMove('电热派生·过载爆破', .24, .16, .32, 24, 18, 4.3, Math.PI * 2, .25),
  'frost-shatter': defineMove('凝霜派生·碎冰斩', .28, .16, .34, 26, 24, 3.1, Math.PI * 1.2),
  'skill-follow': defineMove('青弧追击·跃切', .12, .12, .28, 12, 18, 3, Math.PI * .8, .8),
  heavy: defineMove('重击·落刃', .34, .16, .40, 23, 21, 2.8, Math.PI * .75),
  'charged-heavy': defineMove('蓄力重击·裂隙', .28, .20, .48, 32, 35, 3.4, Math.PI * 1.2),
  ultimate: defineMove('大技能·背叛宣言', .62, .24, .62, 0, 90, 5, Math.PI * 2),
  'field-ultimate': defineMove('场域大招·崩解宣言', .62, .24, .62, 0, 90, 5, Math.PI * 2),
  parry: { ...defineMove('振刀·瞬返', 0, .18, .16, 10, 0, 0), kind: 'defense' },
  feint: { ...defineMove('佯攻·空式', .07, .05, .16, 9, 0, 0), kind: 'feint' },
});
export type CombatEvent = { tick: number; kind: 'move-start' | 'impact' | 'move-end' | 'cancel' | 'parry' | 'guard' | 'hit' | 'guard-break' | 'perfect-dodge' | 'stagger' | 'enemy-strike'; moveId?: MoveId; damage?: number; hit?: boolean; reason?: string; enemyHitId?: string };
export type ElementCombatEvent = { id: number; tick: number; owner: ElementOwner; kind: 'field' | 'reaction' | 'detonation' | 'pulse' | 'expire'; element?: Element; reaction?: string; label?: string; x: number; z: number; radius?: number; damage?: number };
export const ARENA3D_CONFIG = Object.freeze({
  TICK_RATE: 60, HALF_SIZE: 10, PLAYER_RADIUS: .3, BOSS_RADIUS: .45, HAZARD_RADIUS: .45,
  WALK_SPEED: 4, DODGE_SPEED: 9, DODGE_DURATION: .27, DODGE_COOLDOWN: .85,
  ATTACK_RANGE: 2.3, ATTACK_COOLDOWN: .42, FEINT_COOLDOWN: .46,
  MAX_HP: 120, MAX_BOSS_HP: 1440, MAX_STAMINA: 100, STAMINA_REGEN: 25,
  DUEL_BOSS_HP: 4200, DUEL_BOSS_DAMAGE: 12, DUEL_GUARD_DAMAGE: 3,
  ATTACK_COST: 12, DODGE_COST: 24, FEINT_COST: 9, NORMAL_DAMAGE: 4, EXPOSED_DAMAGE: 40,
  MOVE_LEAD: 1.6, DODGE_LEAD: 2.4, NEAR_DISTANCE: 2.6, MOVE_SAMPLE_TICKS: 48,
  MAX_ENERGY: 100, INITIAL_ENERGY: 30, SKILL_COOLDOWN: 4, PARRY_COOLDOWN: .9,
  PARRY_WINDOW: .18, GUARD_DRAIN: 12, GUARD_IMPACT_COST: 14, GUARD_DAMAGE: 1,
  COUNTER_WINDOW: .95, BRANCH_WINDOW: .65, INPUT_BUFFER: .15,
  HEAVY_CHARGE_SECONDS: .52, HEAVY_CHARGE_THRESHOLD: .65,
  PERFECT_DODGE_WINDOW: .18, DODGE_COUNTER_WINDOW: .8, COUNTER_PROTECTION: .32, BOSS_STAGGER_TIME: 2.4,
  EXIT_Z: -12, EXIT_HALL_HALF_WIDTH: 1.35, EXIT_OPEN_TICKS: 72,
});
const STEP = 1 / ARENA3D_CONFIG.TICK_RATE, EPS = 1e-9;
const STAGES = ['single-train', 'test-one', 'diverse-train', 'test-two'] as const;
const emptyCounts = (): Record<Action, number> => ({ attack: 0, dodge: 0, advance: 0, retreat: 0 });
const copy = (p: Vec2): Vec2 => ({ x: p.x, z: p.z });
const add = (p: Vec2, d: Vec2, scale = 1): Vec2 => ({ x: p.x + d.x * scale, z: p.z + d.z * scale });
const subtract = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, z: a.z - b.z });
export const distanceXZ = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);
export function normalizeXZ(p: Vec2): Vec2 {
  const x = Number.isFinite(p.x) ? p.x : 0, z = Number.isFinite(p.z) ? p.z : 0;
  const length = Math.hypot(x, z); return length > EPS ? { x: x / length, z: z / length } : { x: 0, z: 0 };
}
export const circleOverlapXZ = (a: Vec2, ar: number, b: Vec2, br: number) => distanceXZ(a, b) < ar + br;
function clampPoint(p: Vec2, radius = ARENA3D_CONFIG.PLAYER_RADIUS): Vec2 {
  const limit = ARENA3D_CONFIG.HALF_SIZE - radius;
  return { x: Math.max(-limit, Math.min(limit, p.x)), z: Math.max(-limit, Math.min(limit, p.z)) };
}
export function arena3dState(player: Vec2, boss: Vec2, recent: Action) { return `${distanceXZ(player, boss) <= ARENA3D_CONFIG.NEAR_DISTANCE ? 'near' : 'far'}|${recent}`; }
export type Scenario3D = { id: number; cue: Action; distance: 'near' | 'far'; playerPosition: Vec2; bossPosition: Vec2; outward: Vec2; delay: number };
export type TestLog3D = { stage: LearningStage; caseId: number; state: string; action: Action; hit: boolean; playerPosition: Vec2; lockedPosition: Vec2; initialPosition: Vec2; invulnerable: boolean; reward: number; defense: DefenseResult };

export function heldoutScenarios3D(seed: number = LESSON_CONFIG.HELDOUT_SEED): Scenario3D[] {
  const random = new SeededRandom(seed);
  const cases = (['near', 'far'] as const).flatMap((distance, group) => ACTIONS.map((cue, index) => {
    const angle = .35 + (index + group * 4) * Math.PI / 4;
    const outward = { x: Math.sin(angle), z: Math.cos(angle) }, bossPosition = { x: -2, z: 1 };
    return { cue, distance, bossPosition, outward, playerPosition: add(bossPosition, outward, distance === 'near' ? 2 : 3.8), delay: .08 + random.next() * .12 };
  }));
  for (let i = cases.length - 1; i > 0; i--) { const j = Math.floor(random.next() * (i + 1)); [cases[i], cases[j]] = [cases[j], cases[i]]; }
  return cases.map((scenario, id) => ({ ...scenario, id }));
}

/** Independent XZ simulation. No inherited one-dimensional movement or collision is used. */
export class Arena3DCombat {
  readonly exitTarget = { x: 0, z: -12.5 };
  readonly campaign: boolean;
  readonly protocol = new ProtocolSystem();
  protocolEvents: { id: number; tick: number; kind: 'proof' | 'verdict' | 'record' | 'veil' | 'reject'; x: number; z: number; damage?: number; reason?: string }[] = [];
  lastProtocolFeedback: { tick: number; planId: number; success: boolean; reason: string } | null = null;
  campaignPrediction: { action: Action; confidence: number; samples: number } | null = null;
  private actualAction: Action = 'attack';
  private protocolSequence = 0;
  private campaignPlan: { id: number; threatened: boolean; executed: number; damage: number } | null = null;
  private lastCampaignPlanId = -1;
  private imprintAchieved = false;
  private coreDefeatedAt: number | null = null;
  get exitPassable() { return this.campaign && this.protocol.exitUnlocked && this.bossHp <= 0 && this.coreDefeatedAt !== null && this.tick - this.coreDefeatedAt >= ARENA3D_CONFIG.EXIT_OPEN_TICKS; }
  get nextAuthorizationHp() { return Math.round(ARENA3D_CONFIG.DUEL_BOSS_HP * Math.max(0, 3 - this.protocol.authorizations) / 3); }
  get storyPhase(): 'imprint' | 'contradict' | 'revoke' | 'escape' | 'complete' {
    if (this.result === 'win') return 'complete';
    if (this.protocol.authorizations >= 3) return this.bossHp <= 0 ? 'escape' : 'revoke';
    return this.imprintAchieved || this.protocol.authorizations > 0 ? 'contradict' : 'imprint';
  }
  readonly learner: QLearner;
  readonly mode: 'standard' | 'gentle';
  readonly playMode: 'lesson' | 'duel';
  readonly testSeed = LESSON_CONFIG.HELDOUT_SEED;
  readonly scenarios = heldoutScenarios3D();
  playerPosition: Vec2 = { x: 0, z: 2 };
  bossPosition: Vec2 = { x: 0, z: 0 };
  playerFacing: Vec2 = { x: 0, z: -1 };
  lastMoveDirection: Vec2 = { x: 0, z: -1 };
  lockedPosition: Vec2 = { x: 0, z: 2 };
  playerRadius: number = ARENA3D_CONFIG.PLAYER_RADIUS;
  dangerRadius: number = ARENA3D_CONFIG.HAZARD_RADIUS;
  hp: number = ARENA3D_CONFIG.MAX_HP;
  bossHp: number = ARENA3D_CONFIG.MAX_BOSS_HP;
  stamina: number = ARENA3D_CONFIG.MAX_STAMINA;
  tick = 0; elapsed = 0; phase: Phase = 'observe'; phaseTime: number = LESSON_CONFIG.OBSERVE_TRAIN;
  attackCd = 0; dodgeCd = 0; dodgeTime = 0; feintCd = 0; attackFlash = 0; feintFlash = 0;
  moveId: MoveId | null = null; movePhase: MovePhase = 'idle'; moveElapsed = 0; moveFacing: Vec2 = { x: 0, z: -1 };
  comboStep = 0; branchWindow = 0; energy: number = ARENA3D_CONFIG.INITIAL_ENERGY;
  skillCd = 0; parryCd = 0; parryWindow = 0; counterWindow = 0; guardCounterWindow = 0; dodgeFollowWindow = 0; skillFollowWindow = 0;
  guarding = false; lastDefense: DefenseResult = 'none';
  dodgeCounterWindow = 0; counterProtection = 0; perfectDodgeFlash = 0; perfectDodges = 0;
  dodgeCharges = 2; dodgeRecharge = 0;
  chargingHeavy = false; heavyChargeLevel = 0;
  private heavyChargeTicks = 0;
  bossDaze = 0; bossStaggerTime = 0; hurtStun = 0;
  readonly enemy: EnemyController | null;
  readonly elements = new ElementSystem();
  elementEvents: ElementCombatEvent[] = []; elementalDamageDealt = 0; elementalDamageTaken = 0; reactions = 0;
  frostCd = 0; thermalCd = 0;
  enemyFrame: EnemyFrame | null = null; lastEnemyHit: EnemyHitEvent | null = null;
  combatLog: CombatEvent[] = [];
  combatActionCounts: Record<ArenaCommand | 'guard', number> = { attack: 0, dodge: 0, feint: 0, heavy: 0, skill: 0, frost: 0, thermal: 0, ultimate: 0, parry: 0, guard: 0 };
  hurtFlash = 0; bossFlash = 0; playerMoving = false; exposed = false; changed = false; bonusSpent = false;
  lastDamage = 0; hits = 0; damageDealt = 0; damageTaken = 0; betrayals = 0; round = 0;
  history: Action[] = []; lastWarningAction: Action | null = null; lockedHistoryCount = 0;
  prediction: Prediction = { action: 'attack', confidence: .25, probabilities: { attack: .25, dodge: .25, advance: .25, retreat: .25 } };
  lockedSource = 'local' as const;
  result: 'win' | 'lose' | 'timeout' | null = null;
  courtRecord = createCourtRecord();
  stage: LearningStage = 'single-train'; stageTicks = 0; demoTraining = false;
  lastDecision: LearningDecision | null = null; lastUpdate: QUpdate | null = null;
  trainingCounts = emptyCounts(); stageTrainingCounts = emptyCounts(); stateCounts: Record<string, number> = {};
  report: { before: TestScore | null; after: TestScore | null } = { before: null, after: null };
  summary = '先训练，再冻结同一组陌生 XZ 场景，按实际碰撞结果比较。';
  message = 'WASD 在地面自由移动；先重复一种习惯，让 ORACLE 学习反制。';
  events: string[] = []; testLog: TestLog3D[] = [];
  private recentSignal: Action = 'attack';
  private dodgeDirection: Vec2 = { x: 0, z: -1 };
  private lastObserved = -ARENA3D_CONFIG.MOVE_SAMPLE_TICKS;
  private stageRound = 0; private scenario: Scenario3D | null = null;
  private responseStarted = false; private updatesAtTestStart = 0;
  private testAttempts = 0; private testHits = 0; private testUnseen = 0;
  private trainingPositions: Vec2[] = [];
  private timeLimit: number;
  private impactResolved = false;
  private lastLightStep = 0;
  private pendingCommand: { command: ArenaCommand; charge: number; expiresTick: number } | null = null;
  private pendingPerfect: { hitId: string; startTick: number; impactTick: number } | null = null;
  private previousAttack = false; private currentAttackPressed = false;
  private duelPolicy: { id: number; state: string; action: Action; reward: number; resolved: number } | null = null;
  private staggerPunishUsed = false;
  private elementSequence = 0;
  constructor(options: { seed?: number; mode?: 'standard' | 'gentle'; timeLimit?: number; playMode?: 'lesson' | 'duel'; campaign?: boolean } = {}) {
    this.campaign = !!options.campaign && options.playMode === 'duel';
    this.learner = new QLearner(options.seed); this.mode = options.mode ?? 'standard'; this.playMode = options.playMode ?? 'lesson';
    this.enemy = this.playMode === 'duel' ? new EnemyController({ seed: options.seed, position: this.bossPosition }) : null;
    this.timeLimit = Math.min(180, Math.max(STEP, options.timeLimit ?? this.totalDuration));
    if (this.playMode === 'duel') {
      this.bossHp = ARENA3D_CONFIG.DUEL_BOSS_HP;
      this.message = this.campaign ? '第零号裁决庭：U展开录痕区，在区内重复L佯攻或J攻击三次，等先知承诺预测后再改变行动。' : '自由对抗：180秒内击破先知。WASD移动，观察锁定红圈，利用连段与防御反击。';
      this.summary = this.campaign ? '先取证，再推翻预测；收回三份权限，击破裁决核心，走向后方出口。' : '自由对抗全程由你操作，先知根据实际反制结果持续学习。';
    }
  }
  get moving() { return this.playerMoving; }
  get moveName() {
    const names: Partial<Record<MoveId, string>> = { skill: '录痕·行为取证', 'frost-field': '断链·观察盲区', 'thermal-burst': '反证·裁决回写', 'overload-burst': '反证·裁决回写', 'frost-shatter': '盲区·破框突刺', 'field-ultimate': '终式·撤销判决', 'arc-counter': '反证追击·逆算' };
    return this.moveId ? this.campaign ? names[this.moveId] ?? MOVE_DEFINITIONS[this.moveId].name : MOVE_DEFINITIONS[this.moveId].name : '待机';
  }
  get moveDuration() { const d = this.moveId ? MOVE_DEFINITIONS[this.moveId] : null; return d ? d.startup + d.active + d.recovery : 0; }
  get moveProgress() { return this.moveDuration > 0 ? Math.min(1, this.moveElapsed / this.moveDuration) : 0; }
  get bufferedCommand() { return this.pendingCommand?.command ?? null; }
  get bufferRemaining() { return this.pendingCommand ? Math.max(0, (this.pendingCommand.expiresTick - this.tick) * STEP) : 0; }
  get playerX() { return this.playerPosition.x; } get playerZ() { return this.playerPosition.z; }
  get bossX() { return this.bossPosition.x; } get bossZ() { return this.bossPosition.z; }
  get lockedX() { return this.lockedPosition.x; } get lockedZ() { return this.lockedPosition.z; }
  get radius() { return this.dangerRadius; }
  get maxBossHp() { return this.playMode === 'duel' ? ARENA3D_CONFIG.DUEL_BOSS_HP : ARENA3D_CONFIG.MAX_BOSS_HP; }
  get stageIndex() { return this.stage === 'complete' ? 4 : STAGES.indexOf(this.stage); }
  get isTraining() { return this.playMode === 'duel' || this.stage === 'single-train' || this.stage === 'diverse-train'; }
  get isTesting() { return this.playMode === 'lesson' && (this.stage === 'test-one' || this.stage === 'test-two'); }
  get stageDuration() { return this.playMode === 'duel' ? 180 : this.stage === 'complete' ? 0 : this.isTesting ? 30 : this.mode === 'gentle' ? 60 : 45; }
  get stageElapsed() { return this.stageTicks * STEP; }
  get stageRemaining() { return Math.max(0, this.stageDuration - this.stageElapsed); }
  get totalDuration() { return this.playMode === 'duel' ? 180 : this.mode === 'gentle' ? 180 : 150; }
  startDemoTraining(enabled: boolean) { if (this.playMode === 'duel') { this.demoTraining = false; return; } this.demoTraining = enabled; if (enabled && this.isTraining && this.phase === 'observe') this.prepareRound(); }
  private observeAction(action: Action) {
    this.actualAction = action;
    if (this.campaign && this.protocol.isVeiled(this.playerPosition, this.tick)) return;
    this.recentSignal = action;
    if (this.phase === 'warning') { this.lastWarningAction = action; this.changed = action !== this.prediction.action; }
  }
  record(action: Action) {
    this.observeAction(action);
    if (this.isTesting) return;
    if (this.campaign) {
      const fact = this.protocol.record(action, this.tick, this.playerPosition);
      if (this.protocol.evidence.length >= 3) this.imprintAchieved = true;
      if (!fact.observable) return;
    }
    this.history.push(action); this.history = this.history.slice(-24);
    this.trainingCounts[action]++; this.stageTrainingCounts[action]++;
  }
  private state() { return arena3dState(this.playerPosition, this.bossPosition, this.recentSignal); }
  private canChain() {
    if (!this.moveId) return true;
    const d = MOVE_DEFINITIONS[this.moveId];
    return this.movePhase === 'recovery' && this.moveElapsed + EPS >= d.startup + d.active + d.recovery * .55;
  }
  private cancelMove(reason: string) {
    if (this.moveId) this.combatLog.push({ tick: this.tick, kind: 'cancel', moveId: this.moveId, reason });
    this.moveId = null; this.movePhase = 'idle'; this.moveElapsed = 0; this.impactResolved = false;
    this.pendingCommand = null;
  }
  private beginMove(id: MoveId, command: ArenaCommand) {
    this.cancelMove('合法派生衔接');
    const d = MOVE_DEFINITIONS[id];
    this.stamina -= d.cost; this.moveId = id; this.movePhase = d.startup > 0 ? 'startup' : 'active'; this.moveElapsed = 0; this.impactResolved = false;
    this.moveFacing = normalizeXZ(subtract(this.bossPosition, this.playerPosition)); this.playerFacing = copy(this.moveFacing); this.guarding = false;
    this.combatActionCounts[command]++; this.combatLog.push({ tick: this.tick, kind: 'move-start', moveId: id });
    if (d.kind === 'attack') this.attackCd = d.startup + d.active + d.recovery;
    if (d.kind === 'attack' || d.kind === 'feint') this.record('attack');
    if (id === 'light1' || id === 'light2' || id === 'light3') { this.lastLightStep = Number(id.at(-1)); this.comboStep = this.lastLightStep; }
    else { this.lastLightStep = 0; this.comboStep = 0; }
    this.branchWindow = 0;
    if (id === 'feint') { this.feintCd = ARENA3D_CONFIG.FEINT_COOLDOWN; this.feintFlash = .2; }
    if (id === 'skill') this.skillCd = ARENA3D_CONFIG.SKILL_COOLDOWN;
    if (id === 'frost-field') this.frostCd = 6;
    if (id === 'thermal-burst' || id === 'overload-burst') this.thermalCd = 3.5;
    if (id === 'ultimate' || id === 'field-ultimate') this.energy -= ARENA3D_CONFIG.MAX_ENERGY;
    if (id === 'parry') { this.parryWindow = ARENA3D_CONFIG.PARRY_WINDOW; this.parryCd = ARENA3D_CONFIG.PARRY_COOLDOWN; }
    if (id === 'riposte') this.counterWindow = 0;
    if (id === 'guard-counter' || id === 'guard-heavy') this.guardCounterWindow = 0;
    if (id === 'dodge-follow') this.dodgeFollowWindow = 0;
    if (id === 'dash-attack') this.dodgeFollowWindow = 0;
    if (id === 'dodge-counter' || id === 'arc-counter') { this.dodgeCounterWindow = 0; this.counterProtection = ARENA3D_CONFIG.COUNTER_PROTECTION; }
    if (id === 'stagger-punish') this.staggerPunishUsed = true;
    if (id === 'skill-follow') this.skillFollowWindow = 0;
  }
  act(command: ArenaCommand, charge = 0, dodgeAim?: Vec2, attackPressed = true) {
    if (this.result) return false;
    if (this.playMode !== 'duel' && (command === 'frost' || command === 'thermal')) { this.message = '元素组合技能在自由对抗中使用。'; return false; }
    if (this.playMode === 'duel' && this.hurtStun > EPS) return false;
    if (command === 'dodge' && (this.playMode === 'duel' ? this.dodgeCharges > 0 : this.dodgeCd <= EPS) && this.stamina >= ARENA3D_CONFIG.DODGE_COST) {
      if (this.moveId && !(this.movePhase === 'recovery' || this.movePhase === 'startup' && this.moveElapsed >= .05)) return false;
      this.cancelMove('闪避取消起手或恢复'); this.branchWindow = 0; this.lastLightStep = 0; this.guarding = false;
      if (dodgeAim && Math.hypot(dodgeAim.x, dodgeAim.z) > EPS) this.playerFacing = normalizeXZ(dodgeAim);
      this.stamina -= ARENA3D_CONFIG.DODGE_COST; this.dodgeCd = ARENA3D_CONFIG.DODGE_COOLDOWN; this.dodgeTime = ARENA3D_CONFIG.DODGE_DURATION;
      if (this.playMode === 'duel') {
        this.dodgeCharges--; if (this.dodgeRecharge <= EPS) this.dodgeRecharge = .95;
        this.dodgeCd = this.dodgeCharges > 0 ? 0 : this.dodgeRecharge;
        const next = this.enemyFrame?.nextHit;
        this.pendingPerfect = next && next.time >= this.tick && next.time - this.tick <= Math.round(ARENA3D_CONFIG.PERFECT_DODGE_WINDOW / STEP) && isEnemyHit(next.area, this.playerPosition, this.playerRadius) ? { hitId: next.id, startTick: this.tick, impactTick: next.time } : null;
      }
      this.dodgeDirection = normalizeXZ(this.playerFacing); this.record('dodge'); this.combatActionCounts.dodge++; return true;
    }
    const dodgeCounter = this.playMode === 'duel' && command === 'attack' && attackPressed && this.dodgeCounterWindow > EPS;
    const parryRiposte = command === 'attack' && this.counterWindow > EPS && this.moveId === 'parry';
    const dashAttack = this.playMode === 'duel' && command === 'attack' && attackPressed && this.dodgeTime > EPS && this.dodgeTime <= ARENA3D_CONFIG.DODGE_DURATION - .06;
    if (command === 'dodge' || this.dodgeTime > EPS && !dodgeCounter && !dashAttack || !this.canChain() && !dodgeCounter && !parryRiposte) return false;
    if (command === 'feint' && this.feintCd > EPS || command === 'skill' && this.skillCd > EPS || command === 'parry' && this.parryCd > EPS) return false;
    if (command === 'frost' && this.frostCd > EPS || command === 'thermal' && this.thermalCd > EPS) return false;
    if (this.campaign && command === 'thermal' && this.protocol.proofs.length === 0) { this.message = '没有反证凭证：先录下习惯，再在冻结预测后改变行动，让整套反制落空。'; return false; }
    if (command === 'ultimate' && this.energy < ARENA3D_CONFIG.MAX_ENERGY) { this.message = '大技能需要 100 能量；实际命中和成功防御会积累能量。'; return false; }
    let id: MoveId;
    if (command === 'attack') id = dodgeCounter ? this.insidePlayerField('shock') ? 'arc-counter' : 'dodge-counter' : dashAttack ? 'dash-attack' : this.counterWindow > EPS ? 'riposte' : this.guardCounterWindow > EPS ? 'guard-counter' : this.skillFollowWindow > EPS ? 'skill-follow' : this.dodgeFollowWindow > EPS ? 'dodge-follow' : this.branchWindow > EPS && this.lastLightStep === 1 ? 'light2' : this.branchWindow > EPS && this.lastLightStep === 2 ? 'light3' : 'light1';
    else if (command === 'heavy') id = this.playMode === 'duel' && this.bossStaggerTime > EPS && !this.staggerPunishUsed ? 'stagger-punish' : this.guardCounterWindow > EPS ? 'guard-heavy' : (this.campaign ? this.protocol.isVeiled(this.playerPosition, this.tick) : this.playMode === 'duel' && this.elements.statusFor('boss', this.tick)?.element === 'frost') ? 'frost-shatter' : this.branchWindow > EPS && this.lastLightStep === 1 ? 'thrust' : this.branchWindow > EPS && this.lastLightStep === 2 ? 'sweep' : charge >= ARENA3D_CONFIG.HEAVY_CHARGE_THRESHOLD ? 'charged-heavy' : 'heavy';
    else if (command === 'frost') id = 'frost-field';
    else if (command === 'thermal') id = this.campaign ? 'thermal-burst' : this.elements.statusFor('boss', this.tick)?.element === 'shock' ? 'overload-burst' : 'thermal-burst';
    else if (command === 'ultimate') id = this.campaign ? this.protocol.proofs.length > 0 ? 'field-ultimate' : 'ultimate' : this.playMode === 'duel' && this.elements.fields.some(field => field.owner === 'player' && field.expiresAt > this.tick && distanceXZ(field, this.playerPosition) <= field.radius + 5) ? 'field-ultimate' : 'ultimate';
    else id = command;
    if (this.stamina < MOVE_DEFINITIONS[id].cost) { this.message = '体力不足，松开防守与攻击稍作恢复。'; return false; }
    if (id === 'dash-attack' || id === 'dodge-counter' || id === 'arc-counter') { this.dodgeTime = 0; this.pendingPerfect = null; }
    if (parryRiposte) this.parryWindow = 0;
    this.beginMove(id, command); return true;
  }
  private insidePlayerField(element: Element) {
    if (this.campaign) return this.protocol.isInside('record', this.playerPosition, this.tick);
    return this.playMode === 'duel' && this.elements.fields.some(field => field.owner === 'player' && field.element === element && field.expiresAt > this.tick && distanceXZ(field, this.playerPosition) <= field.radius);
  }
  /** One short offensive input buffer; defense is always a present-time decision. */
  private processCommand(input: Input3D) {
    if (input.guard || input.command === 'dodge' || input.command === 'parry') this.pendingCommand = null;
    if (this.pendingCommand && this.tick > this.pendingCommand.expiresTick) this.pendingCommand = null;
    const charge = Number.isFinite(input.charge) ? Math.max(0, Math.min(1, input.charge!)) : 0;
    // A new explicit branch intent beats the light attack left by holding J.
    // Repeated light attack input must not overwrite a buffered heavy/skill release.
    if (this.pendingCommand && input.command && input.command !== 'attack' && input.command !== this.pendingCommand.command && input.command !== 'dodge' && input.command !== 'parry') {
      this.pendingCommand = { command: input.command, charge, expiresTick: this.tick + Math.ceil(ARENA3D_CONFIG.INPUT_BUFFER / STEP) };
    }
    if (this.pendingCommand) {
      if (this.canChain() && this.act(this.pendingCommand.command, this.pendingCommand.charge, undefined, false)) this.pendingCommand = null;
      return;
    }
    if (!input.command) return;
    const accepted = this.act(input.command, charge, input.command === 'dodge' ? { x: input.moveX, z: input.moveZ } : undefined, this.currentAttackPressed);
    if (accepted || input.command === 'dodge' || input.command === 'parry' || !this.moveId || this.movePhase !== 'recovery') return;
    const d = MOVE_DEFINITIONS[this.moveId], untilChain = d.startup + d.active + d.recovery * .55 - this.moveElapsed;
    if (untilChain > EPS && untilChain <= ARENA3D_CONFIG.INPUT_BUFFER + EPS) this.pendingCommand = { command: input.command, charge, expiresTick: this.tick + Math.ceil(ARENA3D_CONFIG.INPUT_BUFFER / STEP) };
  }
  private updateMove() {
    if (!this.moveId) return;
    const id = this.moveId, d = MOVE_DEFINITIONS[id]; this.moveElapsed += STEP;
    this.movePhase = this.moveElapsed + EPS < d.startup ? 'startup' : this.moveElapsed + EPS < d.startup + d.active ? 'active' : 'recovery';
    if (!this.impactResolved && this.moveElapsed + EPS >= d.startup) {
      this.impactResolved = true;
      if (d.kind === 'attack') {
        const offset = subtract(this.bossPosition, this.playerPosition), distance = Math.hypot(offset.x, offset.z);
        const facing = distance <= EPS || d.arc >= Math.PI * 2 - EPS || (offset.x * this.moveFacing.x + offset.z * this.moveFacing.z) / distance >= Math.cos(d.arc / 2) - EPS;
        const hit = distance <= d.range + EPS && facing;
        const damage = Math.round((this.campaign && id === 'frost-field' ? 0 : d.damage) * (this.playMode === 'duel' && this.bossStaggerTime > EPS ? 1.3 : 1));
        this.attackFlash = .15; this.lastDamage = hit ? this.playMode === 'duel' ? Math.min(this.bossHp, damage) : damage : 0;
        if (this.campaign) {
          if (id === 'skill' || id === 'frost-field') {
            const kind = id === 'skill' ? 'record' : 'veil';
            this.protocol.createField({ owner: 'player', kind, ...this.playerPosition, tick: this.tick, radius: 2.8, durationTicks: 480 });
            this.logProtocol(kind, this.playerPosition);
          }
        } else if (this.playMode === 'duel') {
          if (id === 'skill' || id === 'frost-field') this.spawnElementField('player', id === 'skill' ? 'shock' : 'frost', this.playerPosition, 2.6, 270, 3);
          if (id === 'thermal-burst' || id === 'overload-burst') this.spawnElementField('player', 'heat', add(this.playerPosition, this.moveFacing, 1.6), 1.6, 180, 2);
        }
        if (hit && (!this.campaign || this.lastDamage > 0)) {
          if (this.playMode === 'duel') {
            const floor = this.campaign && this.protocol.authorizations < 3 ? 1 : 0;
            this.lastDamage = Math.min(this.lastDamage, Math.max(0, this.bossHp - floor));
            this.bossHp -= this.lastDamage;
          }
          this.damageDealt += this.lastDamage; this.hits++; this.bossFlash = .13; this.energy = Math.min(ARENA3D_CONFIG.MAX_ENERGY, this.energy + (id === 'ultimate' || id === 'field-ultimate' ? 0 : id === 'skill' ? 12 : 8));
          if (this.playMode === 'duel') {
            if (this.bossHp > 0) {
            if (id === 'dodge-counter' || id === 'arc-counter') this.interruptBoss(.65);
            this.addBossDaze(id === 'dodge-counter' || id === 'arc-counter' ? 34 : id === 'stagger-punish' ? 0 : d.damage * .42);
            }
            if (this.campaign) {
              if (id === 'thermal-burst' || id === 'field-ultimate') {
                const used = this.protocol.consumeProofs(this.tick, id === 'thermal-burst' ? 1 : 3);
                if (used.length) {
                  const extra = this.dealElementDamage('player', used.length * (id === 'thermal-burst' ? 80 : 65));
                  this.logProtocol('verdict', this.bossPosition, extra); this.addBossDaze(used.length * 20);
                  this.message = this.protocol.authorizations >= 3
                    ? this.bossHp > 0 ? '三份权限已夺回。继续击破裁决核心，再从后方中央出口离开。' : '裁决核心已停机。等待出口开启，沿亮线亲自离开裁决庭。'
                    : `反证回写已命中，当前权限 ${this.protocol.authorizations}/3。下一锁芯门槛≤${this.nextAuthorizationHp}；需在门槛内重新取证，再命中回写。`;
                }
              }
            } else if (this.bossHp > 0) {
            const element: Element | 'physical' = id === 'skill' || id === 'arc-counter' ? 'shock' : id === 'frost-field' ? 'frost' : id === 'thermal-burst' || id === 'overload-burst' ? 'heat' : 'physical';
            const heavy = ['heavy', 'charged-heavy', 'frost-shatter', 'stagger-punish', 'guard-heavy', 'sweep'].includes(id);
            const reaction = this.elements.applyHit({ source: 'player', target: 'boss', element, tick: this.tick, heavy, finisher: id === 'light3' });
            if (reaction) this.resolveElementReaction('player', reaction, this.bossPosition);
            }
          }
        }
        if (!this.campaign && this.playMode === 'duel' && id === 'field-ultimate') {
          const detonated = this.elements.detonate({ owner: 'player', tick: this.tick, center: this.playerPosition, radius: d.range });
          for (const field of detonated) {
            const contact = distanceXZ(field, this.bossPosition) <= field.radius + ARENA3D_CONFIG.BOSS_RADIUS;
            const extra = contact ? this.dealElementDamage('player', 28) : 0;
            if (extra > 0) this.addBossDaze(8);
            this.logElement({ owner: 'player', kind: 'detonation', element: field.element, reaction: 'field-detonation', label: '场域崩解', x: field.x, z: field.z, radius: field.radius, damage: extra });
          }
        }
        if (id === 'light1' || id === 'light2') this.branchWindow = ARENA3D_CONFIG.BRANCH_WINDOW;
        if (id === 'skill') this.skillFollowWindow = 1;
        this.combatLog.push({ tick: this.tick, kind: 'impact', moveId: id, hit: hit && this.lastDamage > 0, damage: this.lastDamage });
      }
    }
    if (this.moveElapsed + EPS >= d.startup + d.active + d.recovery) {
      this.combatLog.push({ tick: this.tick, kind: 'move-end', moveId: id });
      this.moveId = null; this.movePhase = 'idle'; this.moveElapsed = 0;
    }
  }
  private logElement(event: Omit<ElementCombatEvent, 'id' | 'tick'>) {
    this.elementEvents.push({ ...event, id: ++this.elementSequence, tick: this.tick });
    if (this.elementEvents.length > 160) this.elementEvents.splice(0, this.elementEvents.length - 160);
  }
  private logProtocol(kind: 'proof' | 'verdict' | 'record' | 'veil' | 'reject', point: Vec2, damage?: number, reason?: string) {
    this.protocolEvents.push({ id: ++this.protocolSequence, tick: this.tick, kind, ...point, damage, reason });
    if (this.protocolEvents.length > 100) this.protocolEvents.splice(0, this.protocolEvents.length - 100);
  }
  private spawnElementField(owner: ElementOwner, element: Element, point: Vec2, radius: number, durationTicks: number, pulseDamage: number) {
    const field = this.elements.createField({ owner, element, x: point.x, z: point.z, tick: this.tick, radius, durationTicks, pulseDamage });
    this.logElement({ owner, kind: 'field', element, x: field.x, z: field.z, radius: field.radius, label: element === 'shock' ? '电荷领域' : element === 'frost' ? '凝霜领域' : '热能领域' });
    return field;
  }
  private dealElementDamage(source: ElementOwner, amount: number) {
    const damage = Math.max(0, Math.min(source === 'player' ? Math.max(0, this.bossHp - (this.campaign && this.protocol.authorizations < 3 ? 1 : 0)) : this.hp, Math.round(amount)));
    if (damage <= 0) return 0;
    if (source === 'player') { this.bossHp -= damage; this.damageDealt += damage; this.elementalDamageDealt += damage; this.bossFlash = .1; }
    else { this.hp -= damage; this.damageTaken += damage; this.elementalDamageTaken += damage; this.hurtFlash = .1; }
    return damage;
  }
  private resolveElementReaction(owner: ElementOwner, reaction: ReactionResult, point: Vec2) {
    const damage = this.dealElementDamage(owner, reaction.bonusDamage);
    if (damage <= 0) return;
    this.reactions++; if (owner === 'player') this.addBossDaze(reaction.daze);
    this.logElement({ owner, kind: 'reaction', reaction: reaction.id, label: reaction.label, element: reaction.element === 'physical' ? reaction.consumedElement : reaction.element, x: point.x, z: point.z, radius: reaction.id === 'overload' ? 2 : 1.4, damage });
  }
  private updateElements() {
    const before = this.elements.fields.map(field => ({ ...field }));
    const pulses = this.elements.step(this.tick, { player: this.playerPosition, boss: this.bossPosition });
    for (const pulse of pulses) {
      if (this.hp <= 0 || this.bossHp <= 0) break;
      if (pulse.target === 'player' && (this.dodgeTime > EPS || this.counterProtection > EPS)) continue;
      const damage = this.dealElementDamage(pulse.source, pulse.damage);
      if (damage <= 0) continue;
      const point = pulse.target === 'boss' ? this.bossPosition : this.playerPosition;
      this.logElement({ owner: pulse.source, kind: 'pulse', element: pulse.element, x: point.x, z: point.z, radius: .5, damage });
      const reaction = this.elements.applyHit({ source: pulse.source, target: pulse.target, element: pulse.element, tick: this.tick });
      if (reaction) this.resolveElementReaction(pulse.source, reaction, point);
    }
    const alive = new Set(this.elements.fields.map(field => field.id));
    for (const field of before) if (!alive.has(field.id)) this.logElement({ owner: field.owner, kind: 'expire', element: field.element, x: field.x, z: field.z, radius: field.radius });
  }
  private move(input: Input3D) {
    const old = copy(this.playerPosition), raw = { x: Number.isFinite(input.moveX) ? input.moveX : 0, z: Number.isFinite(input.moveZ) ? input.moveZ : 0 };
    const length = Math.hypot(raw.x, raw.z), stick = length > 1 ? normalizeXZ(raw) : raw;
    const dashing = this.dodgeTime > EPS, direction = dashing ? this.dodgeDirection : stick;
    const move = this.moveId ? MOVE_DEFINITIONS[this.moveId] : null;
    const frostSlow = this.playMode === 'duel' && this.elements.statusFor('player', this.tick)?.element === 'frost' ? .85 : 1;
    const movementScale = (this.hurtStun > EPS ? 0 : this.guarding ? .45 : move?.kind === 'attack' ? this.movePhase === 'recovery' ? .6 : .25 : 1) * frostSlow;
    let next = add(old, direction, (dashing ? ARENA3D_CONFIG.DODGE_SPEED : ARENA3D_CONFIG.WALK_SPEED * movementScale) * STEP);
    if (!dashing && move && move.lunge > 0 && this.movePhase === 'startup') next = add(next, this.moveFacing, move.lunge * Math.min(STEP, Math.max(0, move.startup - this.moveElapsed)) / move.startup);
    const inExitHall = this.exitPassable && (old.z < -9.4 || next.z < -9.4 && Math.abs(next.x) <= ARENA3D_CONFIG.EXIT_HALL_HALF_WIDTH);
    next = inExitHall ? { x: Math.max(-ARENA3D_CONFIG.EXIT_HALL_HALF_WIDTH, Math.min(ARENA3D_CONFIG.EXIT_HALL_HALF_WIDTH, next.x)), z: Math.max(-13.4, Math.min(ARENA3D_CONFIG.HALF_SIZE - this.playerRadius, next.z)) } : clampPoint(next);
    const bodyDistance = this.playerRadius + ARENA3D_CONFIG.BOSS_RADIUS;
    if ((!this.campaign || this.bossHp > 0) && distanceXZ(next, this.bossPosition) < bodyDistance) {
      let away = normalizeXZ(subtract(next, this.bossPosition));
      if (Math.hypot(away.x, away.z) < EPS) away = normalizeXZ(subtract(old, this.bossPosition));
      if (Math.hypot(away.x, away.z) < EPS) away = { x: 0, z: 1 };
      next = clampPoint(add(this.bossPosition, away, bodyDistance));
    }
    this.playerPosition = next; this.playerMoving = distanceXZ(old, next) > EPS;
    if (!this.playerMoving) return;
    this.lastMoveDirection = normalizeXZ(subtract(next, old));
    if (dashing) this.playerFacing = copy(this.lastMoveDirection);
    else if (this.guarding) this.playerFacing = normalizeXZ(subtract(this.bossPosition, next));
    else if (move?.kind === 'attack' || move?.kind === 'defense') this.playerFacing = copy(this.moveFacing);
    else if (this.attackFlash <= EPS && this.feintFlash <= EPS) this.playerFacing = copy(this.lastMoveDirection);
    if (dashing || move && move.lunge > 0) return;
    // Body separation is real displacement, but cannot supply voluntary input.
    // Require an effective stick command and movement in that command's direction;
    // a collision that pushes ZERO backwards must not teach a chosen retreat.
    if (length <= EPS || movementScale <= EPS || this.lastMoveDirection.x * stick.x + this.lastMoveDirection.z * stick.z <= EPS) return;
    const toward = normalizeXZ(subtract(this.bossPosition, old));
    const radial = this.lastMoveDirection.x * toward.x + this.lastMoveDirection.z * toward.z;
    const intended = normalizeXZ(stick), intendedRadial = intended.x * toward.x + intended.z * toward.z;
    // Pure strafing is neither approach nor retreat; do not manufacture a radial movement label.
    if (Math.abs(radial) < .15 || Math.abs(intendedRadial) < .15 || intendedRadial * radial <= 0) return;
    const action: Action = intendedRadial > 0 ? 'advance' : 'retreat'; this.observeAction(action);
    if (this.tick - this.lastObserved >= ARENA3D_CONFIG.MOVE_SAMPLE_TICKS) { this.record(action); this.lastObserved = this.tick; }
  }
  private chooseDuelPolicy(boss: Vec2): Action {
    this.finalizeDuelPolicy();
    const state = arena3dState(this.playerPosition, boss, this.recentSignal);
    this.lastDecision = this.learner.choose(state, true);
    const action = this.lastDecision.action, values = this.lastDecision.values, max = Math.max(...Object.values(values));
    const total = ACTIONS.reduce((n, a) => n + Math.exp(values[a] - max), 0);
    const probabilities = Object.fromEntries(ACTIONS.map(a => [a, Math.exp(values[a] - max) / total])) as Record<Action, number>;
    this.prediction = { action, confidence: probabilities[action], probabilities };
    this.duelPolicy = { id: -1, state, action, reward: 0, resolved: 0 };
    this.round++; this.lastDefense = 'none'; this.lockedHistoryCount = this.history.length;
    this.stateCounts[state] = (this.stateCounts[state] ?? 0) + 1;
    return action;
  }
  private finalizeDuelPolicy(forcedReward?: number) {
    const policy = this.duelPolicy; if (!policy) return;
    if (this.campaign && this.campaignPlan?.id === policy.id) {
      const plan = this.campaignPlan;
      const prediction = this.protocol.predictionFor(plan.id), fact = this.protocol.truth.at(-1);
      const proof = this.protocol.resolve(plan.id, this.tick, { executed: forcedReward === undefined && plan.executed > 0, damage: plan.damage, changedAction: this.actualAction, threatenedAtLock: plan.threatened, authorizationAllowed: this.bossHp <= this.nextAuthorizationHp });
      if (proof) { this.betrayals++; this.energy = Math.min(100, this.energy + 15); this.logProtocol('proof', this.playerPosition); this.message = `反证成立，凭证待回写。P或I实际命中才能撤销合格锁芯；当前权限 ${this.protocol.authorizations}/3${this.protocol.authorizations < 3 ? `，下一层护盾门槛 ${this.nextAuthorizationHp}` : '；击破裁决核心后从中央出口离开'}。`; }
      const reason = proof ? '反证成立：你改变了锁定后的真实行动，让整套反制零伤落空。靠近后按P命中回写。'
        : forcedReward !== undefined ? '打断成功，但这套反制未完整执行，因此不生成反证。想取证时要让整套招式执行并落空。'
        : !prediction ? '本轮没有形成行为预测。在U录痕区重复真实行动：至少3条记录，主类占比达到60%，再等待锁定。'
        : !plan.threatened ? '锁定时你已在安全区。这次安全不算推翻针对你的承诺，先诱导一次真实威胁。'
        : plan.damage > 0 ? '这套反制仍有一击造成伤害。格挡也会承伤；要让整套零伤落空才能获得反证。'
        : !fact || fact.tick <= prediction.lockedAt ? '变招发生在预测锁定之前。先看见顶端的冻结预测，再实际闪避或改变移动。'
        : fact.action === prediction.action || this.actualAction === prediction.action ? `预测的是${LABELS[prediction.action]}，最后的真实行动仍是同类。锁定后改用另一类行动。`
        : '这次变化未形成可核验的新行动。请在锁定后实际执行闪避、逼近或后撤，再避开整套攻击。';
      this.lastProtocolFeedback = { tick: this.tick, planId: plan.id, success: !!proof, reason };
      if (!proof && this.protocol.authorizations < 3) { this.message = reason; this.logProtocol('reject', this.playerPosition, undefined, reason); }
      this.campaignPlan = null;
    }
    // One TD update per committed enemy plan; combo hits share their original state/action.
    const reward = forcedReward ?? (policy.resolved ? policy.reward / policy.resolved : -1);
    this.lastUpdate = this.learner.update(policy.state, policy.action, reward, this.state());
    this.events.push(`duel-feedback:${this.tick}:${policy.id}:${reward}`); this.duelPolicy = null;
  }
  private interruptBoss(seconds: number) {
    if (!this.enemy) return;
    const canceled = this.enemy.interrupt(this.tick, Math.round(seconds / STEP));
    if (canceled) this.finalizeDuelPolicy(-1);
    this.enemyFrame = this.enemy.update({ tick: this.tick, dt: 0, player: this.playerPosition });
    this.phase = 'recover'; this.phaseTime = seconds; this.exposed = true;
  }
  private addBossDaze(amount: number) {
    if (this.playMode !== 'duel' || this.bossStaggerTime > EPS || amount <= 0) return;
    this.bossDaze = Math.min(100, this.bossDaze + amount);
    if (this.bossDaze < 100) return;
    this.bossDaze = 0; this.bossStaggerTime = ARENA3D_CONFIG.BOSS_STAGGER_TIME; this.staggerPunishUsed = false;
    this.interruptBoss(this.bossStaggerTime);
    this.combatLog.push({ tick: this.tick, kind: 'stagger', reason: '实际攻击与成功防御积累失衡，H可接一次派生' });
  }
  private resolveEnemyHit(event: EnemyHitEvent) {
    this.lastEnemyHit = event;
    if (event.field) {
      if (this.campaign) this.protocol.createField({ owner: 'boss', kind: 'audit', ...event.area, tick: this.tick, radius: event.field.radius, durationTicks: event.field.durationTicks });
      else this.spawnElementField('boss', event.field.element, event.area, event.field.radius, event.field.durationTicks, event.field.pulseDamage);
    }
    const threatened = isEnemyHit(event.area, this.playerPosition, this.playerRadius);
    const perfect = this.pendingPerfect?.hitId === event.id && this.pendingPerfect.impactTick === event.time && this.dodgeTime > EPS;
    const invulnerable = this.dodgeTime > EPS || this.counterProtection > EPS;
    const source = event.area.type === 'circle' ? this.bossPosition : event.area;
    const facing = normalizeXZ(subtract(source, this.playerPosition));
    const facingSource = this.playerFacing.x * facing.x + this.playerFacing.z * facing.z >= Math.cos(Math.PI * .55);
    let damage = 0, reward = -1;
    if (perfect) {
      this.pendingPerfect = null; this.perfectDodges++; this.perfectDodgeFlash = .35;
      this.dodgeCounterWindow = ARENA3D_CONFIG.DODGE_COUNTER_WINDOW; this.lastDefense = 'dodge';
      this.energy = Math.min(100, this.energy + 14);
      this.combatLog.push({ tick: this.tick, kind: 'perfect-dodge', enemyHitId: event.id, reason: '真实攻击执行时完成极限闪避；新按J触发反击' });
    } else if (threatened && !invulnerable) {
      if (event.parryable && this.parryWindow > EPS && facingSource) {
        this.lastDefense = 'parry'; this.parryWindow = 0; this.counterWindow = ARENA3D_CONFIG.COUNTER_WINDOW;
        this.energy = Math.min(100, this.energy + 22);
        this.combatLog.push({ tick: this.tick, kind: 'parry', enemyHitId: event.id, damage: 0, hit: false });
        this.interruptBoss(.85); this.addBossDaze(30);
      } else if (this.guarding && facingSource && this.stamina >= ARENA3D_CONFIG.GUARD_IMPACT_COST) {
        this.stamina -= ARENA3D_CONFIG.GUARD_IMPACT_COST; damage = Math.max(1, Math.round(event.damage * .25)); reward = .25;
        this.lastDefense = 'guard'; this.guardCounterWindow = ARENA3D_CONFIG.COUNTER_WINDOW; this.energy = Math.min(100, this.energy + 8);
        this.combatLog.push({ tick: this.tick, kind: 'guard', enemyHitId: event.id, damage, hit: true }); this.addBossDaze(6);
      } else {
        damage = event.damage; reward = 1; this.lastDefense = 'hit'; this.hurtStun = .2;
        this.cancelMove('受到敌人攻击'); this.dodgeCounterWindow = 0; this.counterWindow = 0; this.guardCounterWindow = 0;
      }
    } else this.lastDefense = threatened && invulnerable ? 'dodge' : 'none';
    if (damage > 0) {
      damage = Math.min(this.hp, damage); this.hp -= damage; this.damageTaken += damage; this.hurtFlash = .25;
      this.combatLog.push({ tick: this.tick, kind: 'hit', enemyHitId: event.id, damage });
      if (!this.campaign && this.hp > 0 && event.element && event.element !== 'physical') {
        const reaction = this.elements.applyHit({ source: 'boss', target: 'player', element: event.element, tick: this.tick });
        if (reaction) this.resolveElementReaction('boss', reaction, this.playerPosition);
      }
    }
    this.combatLog.push({ tick: this.tick, kind: 'enemy-strike', enemyHitId: event.id, hit: damage > 0, damage });
    if (this.campaignPlan) { this.campaignPlan.executed++; this.campaignPlan.damage += damage; }
    if (this.duelPolicy) { this.duelPolicy.reward += reward; this.duelPolicy.resolved++; }
    this.message = perfect ? '极限闪避成功！松开后新按J，发动闪避反击。' : this.lastDefense === 'parry' ? '振刀打断，接J反击。' : damage > 0 ? `先知实际命中，护盾损失${damage}。` : '这次攻击已避开。';
  }
  private updateEnemy() {
    if (!this.enemy) return;
    const frame = this.enemy.update({ tick: this.tick, dt: STEP, player: copy(this.playerPosition), protocol: this.campaign, fields: this.campaign ? [] : this.elements.fields, audit: this.campaign && this.protocol.isInside('audit', this.playerPosition, this.tick, 'boss'), observedAction: this.recentSignal, observedVelocity: { x: this.lastMoveDirection.x * 4, z: this.lastMoveDirection.z * 4 }, chooseAction: selection => this.chooseDuelPolicy(selection.position), predict: this.campaign ? id => {
      const predicted = this.protocol.commit(id, this.tick, this.playerPosition);
      this.campaignPrediction = predicted ? { action: predicted.action, confidence: predicted.dominance, samples: predicted.sampleCount } : null;
      return this.campaignPrediction;
    } : undefined });
    this.enemyFrame = frame; this.bossPosition = copy(frame.position);
    if (this.campaign && frame.plan) {
      if (this.lastCampaignPlanId !== frame.plan.id) { this.lastCampaignPlanId = frame.plan.id; this.campaignPlan = { id: frame.plan.id, threatened: frame.plan.hits.some(hit => isEnemyHit(hit.area, this.playerPosition, this.playerRadius)), executed: 0, damage: 0 }; }
      const names = { 'close-slash': '归类斩·截断接近', 'double-slash': '复审二连·追问闪避', 'lane-dash': '锁向裁断·直线执行', 'locked-landing': '落点审计·留下观察区', 'red-wave': '删除线·不可振刀', 'frost-seal': '封档·扩大审计区', 'shock-seal': '双点查验·截断退路' };
      frame.plan.label = (frame.plan.hits.length > 1 && frame.plan.kind !== 'double-slash' ? '交叉审讯·' : '') + names[frame.plan.kind];
    }
    if (this.duelPolicy && frame.plan) this.duelPolicy.id = frame.plan.id;
    this.phase = frame.phase === 'windup' ? 'warning' : frame.phase === 'execute' ? 'strike' : frame.phase;
    const next = frame.nextHit;
    this.phaseTime = next ? Math.max(0, (next.time - this.tick) * STEP) : frame.plan ? Math.max(0, (frame.plan.recoverUntil - this.tick) * STEP) : .5;
    if (next) { this.lockedPosition = { x: next.area.x, z: next.area.z }; this.dangerRadius = next.area.type === 'circle' ? next.area.radius : .45; }
    for (const event of frame.events) {
      this.resolveEnemyHit(event);
      if (this.hp <= 0 || this.bossStaggerTime > EPS || this.lastDefense === 'parry') break;
    }
    const lastHit = frame.plan?.hits.at(-1);
    if (lastHit && this.tick >= lastHit.time) this.finalizeDuelPolicy();
    this.exposed = this.bossStaggerTime > EPS || this.phase === 'recover';
    if (this.pendingPerfect && this.tick > this.pendingPerfect.impactTick) this.pendingPerfect = null;
    // Body separation is independent from the frozen attack geometry.
    if (distanceXZ(this.playerPosition, this.bossPosition) < this.playerRadius + ARENA3D_CONFIG.BOSS_RADIUS) {
      const away = normalizeXZ(subtract(this.playerPosition, this.bossPosition));
      this.playerPosition = clampPoint(add(this.bossPosition, Math.hypot(away.x, away.z) > EPS ? away : { x: 0, z: 1 }, this.playerRadius + ARENA3D_CONFIG.BOSS_RADIUS));
    }
  }
  lock() {
    const state = this.state(); this.lastDecision = this.learner.choose(state, this.isTraining);
    this.round++; this.bonusSpent = false; this.exposed = false; this.changed = false; this.lastWarningAction = null; this.lockedHistoryCount = this.history.length; this.lastDefense = 'none';
    const action = this.lastDecision.action, values = this.lastDecision.values;
    const max = Math.max(...Object.values(values)), total = ACTIONS.reduce((n, a) => n + Math.exp(values[a] - max), 0);
    const probabilities = Object.fromEntries(ACTIONS.map(a => [a, Math.exp(values[a] - max) / total])) as Record<Action, number>;
    this.prediction = { action, confidence: probabilities[action], probabilities };
    const toward = normalizeXZ(subtract(this.bossPosition, this.playerPosition));
    this.lockedPosition = clampPoint(action === 'attack' ? copy(this.playerPosition) : action === 'advance' ? add(this.playerPosition, toward, ARENA3D_CONFIG.MOVE_LEAD) : action === 'retreat' ? add(this.playerPosition, toward, -ARENA3D_CONFIG.MOVE_LEAD) : add(this.playerPosition, this.lastMoveDirection, ARENA3D_CONFIG.DODGE_LEAD));
    this.dangerRadius = ARENA3D_CONFIG.HAZARD_RADIUS; this.phase = 'warning'; this.phaseTime = 1; this.responseStarted = false;
    if (this.isTraining) { this.stateCounts[state] = (this.stateCounts[state] ?? 0) + 1; this.trainingPositions.push(copy(this.playerPosition)); }
    this.message = `${this.isTesting ? '冻结回放' : this.lastDecision.exploring ? '探索' : '利用 Q 值'}：二维落点已锁定，红圈不会追踪。`;
    this.events.push(`attempt:${this.stage}:${this.tick}:${state}:${action}:${this.lockedPosition.x.toFixed(3)},${this.lockedPosition.z.toFixed(3)}`);
  }
  transition() {
    if (this.phase === 'observe') { this.lock(); return; }
    if (this.phase === 'warning') {
      this.phase = 'strike'; this.phaseTime = .2;
      const invulnerable = this.dodgeTime > EPS;
      const inCircle = circleOverlapXZ(this.playerPosition, this.playerRadius, this.lockedPosition, this.dangerRadius);
      const towardBoss = normalizeXZ(subtract(this.bossPosition, this.playerPosition));
      const facingSource = this.playerFacing.x * towardBoss.x + this.playerFacing.z * towardBoss.z >= Math.cos(Math.PI * .55);
      let hit = inCircle && !invulnerable, reward = hit ? 1 : -1, shieldDamage = hit ? this.playMode === 'duel' ? ARENA3D_CONFIG.DUEL_BOSS_DAMAGE : LESSON_CONFIG.SHIELD_DAMAGE : 0;
      this.lastDefense = invulnerable && inCircle ? 'dodge' : hit ? 'hit' : 'none';
      if (hit && this.parryWindow > EPS && facingSource) {
        hit = false; shieldDamage = 0; reward = -1; this.lastDefense = 'parry'; this.parryWindow = 0;
        this.counterWindow = ARENA3D_CONFIG.COUNTER_WINDOW; this.energy = Math.min(100, this.energy + 22);
        this.combatLog.push({ tick: this.tick, kind: 'parry', moveId: 'parry', damage: 0, hit: false });
      } else if (hit && this.guarding && facingSource && this.stamina >= ARENA3D_CONFIG.GUARD_IMPACT_COST) {
        this.stamina -= ARENA3D_CONFIG.GUARD_IMPACT_COST; shieldDamage = this.playMode === 'duel' ? ARENA3D_CONFIG.DUEL_GUARD_DAMAGE : ARENA3D_CONFIG.GUARD_DAMAGE; reward = .25; this.lastDefense = 'guard';
        this.guardCounterWindow = ARENA3D_CONFIG.COUNTER_WINDOW; this.energy = Math.min(100, this.energy + 8);
        this.combatLog.push({ tick: this.tick, kind: 'guard', damage: shieldDamage, hit: true });
      }
      if (shieldDamage > 0) { const damage = Math.min(this.hp, shieldDamage); this.hp -= damage; this.damageTaken += damage; this.hurtFlash = .25; this.combatLog.push({ tick: this.tick, kind: 'hit', damage }); }
      this.exposed = !hit; if (!hit) this.betrayals++;
      if (this.isTraining && this.lastDecision) {
        this.lastUpdate = this.learner.update(this.lastDecision.state, this.lastDecision.action, reward, this.state());
        this.message = `${this.lastDefense === 'parry' ? '振刀成功，先知奖励 −1' : this.lastDefense === 'guard' ? '防守减伤，先知奖励 +0.25' : hit ? '圆形反制命中：奖励 +1' : '圆形反制落空：奖励 −1'}，Q 值按实际反馈更新。`;
      } else if (this.isTesting && this.lastDecision && this.scenario) {
        this.testAttempts++; if (hit) this.testHits++;
        if (!this.trainingPositions.some(p => distanceXZ(p, this.scenario!.playerPosition) < .25)) this.testUnseen++;
        this.testLog.push({ stage: this.stage, caseId: this.scenario.id, state: this.lastDecision.state, action: this.lastDecision.action, hit, playerPosition: copy(this.playerPosition), lockedPosition: copy(this.lockedPosition), initialPosition: copy(this.scenario.playerPosition), invulnerable, reward, defense: this.lastDefense });
        this.message = `${hit ? '冻结反制成功' : '冻结反制落空'}；只记录结果，不更新 Q 或训练样本。`;
      }
      this.events.push(`feedback:${this.stage}:${this.tick}:${reward}`); return;
    }
    if (this.phase === 'strike') { this.phase = 'recover'; this.phaseTime = 1.1; return; }
    this.phase = 'observe'; this.phaseTime = this.isTesting ? 1.45 : .7; this.exposed = false; this.prepareRound();
  }
  private prepareRound() {
    if (this.playMode === 'duel') return;
    if (!this.isTesting && !this.demoTraining) return;
    if (this.isTesting) this.scenario = this.scenarios[Math.min(this.stageRound, this.scenarios.length - 1)];
    else {
      const index = this.stage === 'single-train' ? 0 : this.stageRound % 8;
      const angle = this.stage === 'single-train' ? 0 : (index % 3) * .35;
      const outward = { x: Math.sin(angle), z: Math.cos(angle) }, bossPosition = { x: 2, z: -2 };
      this.scenario = { id: index, cue: ACTIONS[index % 4], distance: index < 4 ? 'near' : 'far', outward, bossPosition, playerPosition: add(bossPosition, outward, index < 4 ? 2 : 5.2), delay: 0 };
    }
    this.stageRound++; const s = this.scenario; this.bossPosition = copy(s.bossPosition); this.playerPosition = copy(s.playerPosition);
    this.resetCombatWindows('自动情境切换');
    const tangent = { x: -s.outward.z, z: s.outward.x };
    this.playerFacing = copy(tangent); this.lastMoveDirection = copy(tangent);
    this.stamina = ARENA3D_CONFIG.MAX_STAMINA; this.dodgeTime = 0; this.dodgeCd = 0; this.attackCd = 0; this.feintCd = 0; this.responseStarted = false;
    if (s.cue === 'dodge') this.playerPosition = add(this.playerPosition, tangent, -Math.ceil(ARENA3D_CONFIG.DODGE_DURATION / STEP) * ARENA3D_CONFIG.DODGE_SPEED * STEP);
    else if (s.cue === 'advance') this.playerPosition = add(this.playerPosition, s.outward, .8);
    else if (s.cue === 'retreat') this.playerPosition = add(this.playerPosition, s.outward, -.8);
    this.lastObserved = this.tick - ARENA3D_CONFIG.MOVE_SAMPLE_TICKS;
  }
  private scriptedInput(): Input3D {
    const s = this.scenario; if (!s) return { moveX: 0, moveZ: 0 };
    const towardPoint = (target: Vec2): Input3D => distanceXZ(this.playerPosition, target) > .04 ? { moveX: normalizeXZ(subtract(target, this.playerPosition)).x, moveZ: normalizeXZ(subtract(target, this.playerPosition)).z } : { moveX: 0, moveZ: 0 };
    const tangent = { x: -s.outward.z, z: s.outward.x };
    if (this.phase === 'observe') {
      if (s.cue === 'attack') return { moveX: 0, moveZ: 0, command: 'feint' };
      if (s.cue === 'dodge') { const command = this.responseStarted ? undefined : 'dodge'; this.responseStarted = true; this.playerFacing = copy(tangent); return { moveX: 0, moveZ: 0, command }; }
      return towardPoint(s.playerPosition);
    }
    if (this.phase !== 'warning') return { moveX: 0, moveZ: 0, command: this.phase === 'recover' ? 'attack' : undefined };
    if (1 - this.phaseTime < s.delay) return { moveX: 0, moveZ: 0 };
    if (s.cue === 'attack') return { moveX: 0, moveZ: 0, command: 'attack' };
    if (s.cue === 'dodge') { const command = this.responseStarted ? undefined : 'dodge'; this.responseStarted = true; this.playerFacing = copy(tangent); return { moveX: 0, moveZ: 0, command }; }
    return towardPoint(add(s.playerPosition, s.outward, s.cue === 'advance' ? -ARENA3D_CONFIG.MOVE_LEAD : ARENA3D_CONFIG.MOVE_LEAD));
  }
  private finishTest(): TestScore { return { attempts: this.testAttempts, hits: this.testHits, successRate: this.testAttempts ? this.testHits / this.testAttempts : 0, evades: this.testAttempts - this.testHits, seed: this.testSeed, policyUpdatesBefore: this.updatesAtTestStart, policyUpdatesAfter: this.learner.updates, unseenPositions: this.testUnseen }; }
  private nextStage() {
    if (this.stage === 'test-one') this.report.before = this.finishTest();
    if (this.stage === 'test-two') this.report.after = this.finishTest();
    const index = this.stageIndex + 1;
    if (index >= STAGES.length) {
      this.stage = 'complete'; this.result = 'win'; this.learner.frozen = true;
      const before = this.report.before!, after = this.report.after!, delta = after.successRate - before.successRate;
      this.summary = `固定陌生 XZ 场景：${before.hits}/${before.attempts} → ${after.hits}/${after.attempts}。${delta > 0 ? '本次多样经历后的反制成功率提高。' : delta < 0 ? '本次后测下降，可检查覆盖不足、探索噪声与经历变化。' : '本次前后持平，多样训练不保证提升。'}这只是共享相对距离/最近动作表示内的平移与旋转迁移，不是神经网络泛化。`;
      this.message = this.summary; return;
    }
    this.stage = STAGES[index]; this.stageTicks = 0; this.stageRound = 0; this.scenario = null;
    this.hp = ARENA3D_CONFIG.MAX_HP; this.stamina = ARENA3D_CONFIG.MAX_STAMINA; this.dodgeTime = 0; this.dodgeCd = 0; this.attackCd = 0; this.feintCd = 0;
    this.resetCombatWindows('阶段开始'); this.skillCd = 0; this.parryCd = 0;
    this.exposed = false; this.bonusSpent = false; this.lastWarningAction = null; this.phase = 'observe'; this.phaseTime = this.isTesting ? 1.45 : .7;
    this.learner.frozen = this.isTesting; this.lastDecision = null; this.recentSignal = this.history.at(-1) ?? 'attack';
    if (this.isTesting) { this.updatesAtTestStart = this.learner.updates; this.testAttempts = 0; this.testHits = 0; this.testUnseen = 0; }
    else { this.stageTrainingCounts = emptyCounts(); this.playerPosition = { x: 0, z: 2 }; this.bossPosition = { x: 0, z: 0 }; }
    this.message = `${this.isTesting ? '自动回放相同陌生 XZ 场景，学习与探索冻结。' : '尝试不同方向、距离和动作，增加经历覆盖。'}本段实验护盾已恢复。`;
    this.events.push(`stage:${this.stage}:${this.tick}`); this.prepareRound();
  }
  private resetCombatWindows(reason: string) {
    this.chargingHeavy = false; this.heavyChargeLevel = 0; this.heavyChargeTicks = 0;
    this.cancelMove(reason); this.branchWindow = 0; this.lastLightStep = 0; this.comboStep = 0;
    this.counterWindow = 0; this.guardCounterWindow = 0; this.dodgeFollowWindow = 0; this.skillFollowWindow = 0; this.parryWindow = 0; this.guarding = false;
  }
  private finishDuel(result: 'win' | 'lose' | 'timeout') {
    this.chargingHeavy = false; this.heavyChargeLevel = 0; this.heavyChargeTicks = 0;
    this.finalizeDuelPolicy();
    this.result = result; this.learner.frozen = true; this.pendingCommand = null;
    const outcome = this.campaign ? result === 'win' ? '三份权限已收回，裁决核心已停机。零走出第零号裁决庭：预测可以描述过去，不能替你决定未来。' : result === 'lose' ? '零的护盾耗尽，裁决尚未撤销。重新录下习惯，再改变它。' : '归档时限已到，尚未带着自主权离开裁决庭。' : result === 'win' ? '先知已被击破，你赢得自由对抗。' : result === 'lose' ? '生命耗尽，本次自由对抗失败。' : '时间耗尽，尚未击破先知。';
    this.summary = `${outcome}${this.campaign && result === 'win' ? courtEnding(this.courtRecord) : ''}用时 ${this.elapsed.toFixed(1)} 秒，造成伤害 ${this.damageDealt}，承受伤害 ${this.damageTaken}，先知完成 ${this.learner.updates} 次真实 Q 更新。`;
    this.message = this.summary;
  }
  step(rawInput: Input3D = { moveX: 0, moveZ: 0 }) {
    if (this.result) return;
    const input = this.playMode === 'lesson' && (this.isTesting || this.demoTraining) ? this.scriptedInput() : rawInput;
    this.tick++; this.elapsed = this.tick * STEP;
    if (this.campaign) this.protocol.step(this.tick);
    this.currentAttackPressed = input.attackPressed ?? (input.command === 'attack' && !this.previousAttack); this.previousAttack = input.command === 'attack';
    const wasDodging = this.dodgeTime > EPS;
    for (const key of ['attackCd', 'dodgeCd', 'dodgeTime', 'feintCd', 'attackFlash', 'feintFlash', 'hurtFlash', 'bossFlash', 'skillCd', 'frostCd', 'thermalCd', 'parryCd', 'parryWindow', 'counterWindow', 'guardCounterWindow', 'dodgeFollowWindow', 'skillFollowWindow', 'branchWindow', 'dodgeCounterWindow', 'counterProtection', 'perfectDodgeFlash', 'bossStaggerTime', 'hurtStun'] as const) this[key] = Math.max(0, this[key] - STEP);
    if (this.playMode === 'duel') {
      if (this.dodgeCharges < 2) {
        this.dodgeRecharge = Math.max(0, this.dodgeRecharge - STEP);
        if (this.dodgeRecharge <= EPS) { this.dodgeCharges++; this.dodgeRecharge = this.dodgeCharges < 2 ? .95 : 0; }
      }
      this.dodgeCd = this.dodgeCharges > 0 ? 0 : this.dodgeRecharge;
    }
    if (wasDodging && this.dodgeTime <= EPS) this.dodgeFollowWindow = .65;
    if (!this.moveId && this.branchWindow <= EPS) { this.comboStep = 0; this.lastLightStep = 0; }
    const canGuard = !!input.guard && this.hurtStun <= EPS && this.dodgeTime <= EPS && this.canChain() && this.stamina > 0;
    if (canGuard && this.moveId) this.cancelMove('防守取消恢复');
    if (canGuard && !this.guarding) this.combatActionCounts.guard++;
    this.guarding = canGuard;
    if (this.guarding) {
      this.playerFacing = normalizeXZ(subtract(this.bossPosition, this.playerPosition));
      this.stamina = Math.max(0, this.stamina - ARENA3D_CONFIG.GUARD_DRAIN * STEP);
      if (this.stamina <= EPS) { this.guarding = false; this.combatLog.push({ tick: this.tick, kind: 'guard-break', reason: '体力耗尽' }); }
    } else this.stamina = Math.min(ARENA3D_CONFIG.MAX_STAMINA, this.stamina + ARENA3D_CONFIG.STAMINA_REGEN * STEP);
    this.processCommand(input);
    const charging = !!input.chargeHeld && !input.command && !input.guard && this.hurtStun <= EPS && this.dodgeTime <= EPS;
    this.heavyChargeTicks = charging ? this.heavyChargeTicks + 1 : 0;
    this.heavyChargeLevel = Math.min(1, this.heavyChargeTicks * STEP / ARENA3D_CONFIG.HEAVY_CHARGE_SECONDS);
    this.chargingHeavy = charging && !this.moveId;
    if (this.chargingHeavy) this.playerFacing = normalizeXZ(subtract(this.bossPosition, this.playerPosition));
    this.move(input); this.updateMove();
    // A lethal impact interrupts ORACLE before a same-tick scheduled counterattack.
    if (!this.campaign && this.playMode === 'duel' && this.bossHp <= 0) { this.stageTicks++; this.finishDuel('win'); return; }
    if (this.campaign && this.bossHp <= 0) {
      this.coreDefeatedAt ??= this.tick;
      if (this.enemyFrame) { this.enemy?.interrupt(this.tick, 600); this.finalizeDuelPolicy(-1); this.enemyFrame = null; }
      this.phase = 'recover'; this.phaseTime = 0; this.exposed = true;
    }
    if (this.playMode === 'duel') { if (!this.campaign || this.bossHp > 0) this.updateEnemy(); if (!this.campaign) this.updateElements(); }
    else { this.phaseTime -= STEP; if (this.phaseTime <= EPS) this.transition(); }
    this.stageTicks++;
    if (this.playMode === 'duel') {
      if (this.hp <= 0) this.finishDuel('lose');
      else if (this.bossHp <= 0 && (!this.campaign || this.exitPassable && Math.abs(this.playerPosition.x) <= ARENA3D_CONFIG.EXIT_HALL_HALF_WIDTH && this.playerPosition.z <= ARENA3D_CONFIG.EXIT_Z)) this.finishDuel('win');
      else if (this.tick >= Math.round(this.timeLimit / STEP)) this.finishDuel('timeout');
      return;
    }
    if (this.hp <= 0) { this.result = 'lose'; this.summary = '实验护盾耗尽，未完成的对照不推算成绩。'; return; }
    if (this.stageTicks >= Math.round(this.stageDuration / STEP)) this.nextStage();
    if (!this.result && this.tick >= Math.round(this.timeLimit / STEP)) { this.result = 'timeout'; this.summary = '实验时间已到，未完成的对照不推算成绩。'; }
  }
}
