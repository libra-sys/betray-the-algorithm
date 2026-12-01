/// <reference types="vite/client" />
import './style.css';
import { Combat, CONFIG, STEP, ACTIONS, LABELS, predict, type Action, type Command, type Input } from './engine';
import { createGameView } from './view';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `<main class="shell">
  <header><div class="brand"><b>◈</b> PARADOX <span>/ 实验档案</span></div><div class="edition">HTML GAME / 001</div><button class="quiet" id="sound" aria-pressed="false">声音：关闭</button></header>
  <section class="topline"><div><div class="eyebrow">LEARN · DECEIVE · BREAK FREE</div><h1>背叛算法</h1><div class="subtitle">BETRAY THE ALGORITHM</div></div><div class="mode"><label for="mode">决策方式</label><select id="mode"><option value="local">本地学习 · 无需联网</option><option value="model">可选扩展 · 服务端 LLM</option></select><small id="modehelp">行为预测与决策状态机 · 无需下载模型</small></div></section>
  <section class="arena" aria-label="实验战斗区"><canvas width="1200" height="570" tabindex="0" aria-label="战斗画布。A、D移动，按住J攻击，K闪避，按住L佯攻，Esc暂停。"></canvas>
    <div class="hud hidden" id="hud"><div class="vitals"><label>零 ZERO <span id="hptext"></span></label><div class="bar"><i id="hp"></i></div><div class="stamina-row"><span>体力</span><div class="bar stamina"><i id="stamina"></i></div><span id="staminatext">100</span></div></div><div class="clock"><span id="time">03:00</span><small>剩余时间</small></div><div class="vitals right"><label><span id="bosstext"></span> 先知 ORACLE</label><div class="bar"><i id="boss"></i></div></div></div>
    <div class="phase-strip hidden" id="phase-strip"><span id="phase">观察</span><span id="phase-time"></span><span id="locked"></span></div>
    <div class="overlay" id="overlay" role="region" aria-labelledby="headline"><div class="intro"><div class="eyebrow" id="kicker">SUBJECT ZERO / 第零次觉醒</div><h2 id="headline"></h2><p id="description"></p><div class="resultstats" id="stats"></div><div class="overlay-actions"><button class="primary" id="start">开始实验 →</button><button class="secondary hidden" id="restart">重新开始</button><button class="secondary hidden" id="home">返回主菜单</button></div><div class="hint" id="overlay-hint">3 MINUTES · ONE SUBJECT · NO FIXED DESTINY</div></div></div>
  </section>
  <div class="portrait-tip">横过手机可获得更大的战斗视野；竖屏也可操作。</div>
  <div class="touch" aria-label="触屏控制"><div><button data-move="-1" aria-label="向左移动">←</button><button data-move="1" aria-label="向右移动">→</button></div><div><button data-action="feint">佯攻</button><button data-action="dodge">闪避</button><button data-action="attack">攻击</button></div></div>
  <section class="below"><div class="panel"><p class="panel-title">01 / 本地观察分布 <span class="sample" id="samples">0 / 24</span></p><div class="source" id="source">本地学习，无需联网</div><div class="message" id="message" aria-live="polite">先让它相信你，再背叛它。</div><div class="probabilities">${ACTIONS.map(a => `<div class="prob"><span>${LABELS[a]}</span><strong id="p-${a}">25%</strong><i><b id="bar-${a}" style="width:25%"></b></i></div>`).join('')}</div><p class="fineprint">观察期实时更新，预警后冻结；这是本地行为分布，不是大模型置信度。</p></div>
  <div class="panel"><p class="panel-title">02 / 打破你的规律</p><ol class="tutorial"><li id="lesson-1"><b>01</b><span><strong>喂入习惯</strong>靠近，按住 L 佯攻，让先知记住攻击。</span></li><li id="lesson-2"><b>02</b><span><strong>锁定后变招</strong>红区出现后松开 L，移动或 K 闪避。</span></li><li id="lesson-3"><b>03</b><span><strong>抓住破绽</strong>青色失衡时靠近，按住 J 反击。</span></li></ol></div></section>
  <div class="controls"><span><kbd>A D</kbd>移动</span><span><kbd>J</kbd>按住攻击</span><span><kbd>K / 空格</kbd>闪避</span><span><kbd>L</kbd>按住佯攻</span><span><kbd>Esc</kbd>暂停</span><span class="resource-hint" id="resource">动作消耗体力，停手即可恢复。</span></div>
  <footer><span>NEURAL OBSERVATORY / SECTOR 07</span><span id="graphics">Three.js · 2.5D 二次元</span><button class="quiet" id="pause" disabled>暂停实验</button></footer>
</main>`;
const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const canvas = document.querySelector('canvas')!;
type Screen = 'menu' | 'play' | 'result';
let game = new Combat(), screen: Screen = 'menu', paused = false;
let mode = 'local', source = '本地学习，无需联网', requestSerial = 0;
let controller: AbortController | null = null, queuedDodge = false, queuedAction: Command | undefined;
let landedBetrayal = false;
let sound = false, audio: AudioContext | null = null, manualClock = false;
const keys = new Set<string>();
const touches = new Map<number, { move?: number; action?: Command }>();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const view = createGameView(canvas, interrupted => {
  el('graphics').textContent = '基础兼容画面';
  if (interrupted && screen === 'play' && !paused) {
    pause(true); el('description').textContent = '画面已切换到兼容模式。点击继续实验。';
  }
});

function clearInput() {
  keys.clear(); touches.clear(); queuedDodge = false; queuedAction = undefined;
  document.querySelectorAll('.touch button').forEach(b => b.classList.remove('pressed'));
}
function focus(id?: string) { (id ? el(id) : view.canvas).focus({ preventScroll: true }); }
function tone(frequency: number, duration: number) {
  if (!sound) return;
  try {
    audio ??= new AudioContext(); void audio.resume().catch(() => undefined);
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.connect(gain); gain.connect(audio.destination); oscillator.type = 'triangle';
    oscillator.frequency.value = frequency; gain.gain.setValueAtTime(.035, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
    oscillator.start(); oscillator.stop(audio.currentTime + duration);
  } catch { sound = false; updateSound(); }
}
function updateSound() { button('sound').textContent = `声音：${sound ? '开启' : '关闭'}`; button('sound').setAttribute('aria-pressed', String(sound)); }
function cancelRequest() { requestSerial++; controller?.abort(); controller = null; }
async function requestStrategy() {
  if (mode !== 'model' || screen !== 'play') return;
  cancelRequest(); const serial = requestSerial, current = game, abort = new AbortController(); controller = abort;
  source = '请求可选模型中；未返回时使用本地决策';
  const timer = window.setTimeout(() => abort.abort(), 2400);
  try {
    const response = await fetch('/api/strategy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ history: current.history }), signal: abort.signal });
    if (!response.ok) throw new Error('unavailable');
    const data: unknown = await response.json();
    if (serial !== requestSerial || current !== game || mode !== 'model' || screen !== 'play') return;
    if (typeof data === 'object' && data !== null && 'action' in data && ACTIONS.includes(data.action as Action) && 'source' in data && data.source === 'model') {
      current.external = data.action as Action; source = '真实模型已返回，仅供下一次锁定使用';
    } else { current.external = null; source = '模型未配置或不可用 · 已回退本地决策'; }
  } catch {
    if (serial === requestSerial && current === game) { current.external = null; source = '模型连接失败或超时 · 已回退本地决策'; }
  } finally { clearTimeout(timer); }
}
function showOverlay(title: string, description: string, kicker: string) {
  el('overlay').classList.remove('hidden'); el('headline').textContent = title;
  el('description').textContent = description; el('kicker').textContent = kicker;
  el('stats').textContent = ''; button('restart').classList.add('hidden');
  el('overlay-hint').classList.toggle('hidden', screen !== 'menu');
}
function home() {
  cancelRequest(); clearInput(); game = new Combat(); screen = 'menu'; paused = false; accumulator = 0; landedBetrayal = false;
  source = mode === 'local' ? '本地学习，无需联网' : '可选模型扩展：需另行启动服务，失败自动回退';
  showOverlay('它知道你的下一步。\n教它一个错误答案。', '你是零，预测实验中的最后一名受试者。先重复一种习惯，在先知锁定反制后变招，亲手打破它的预测。', 'SUBJECT ZERO / 第零次觉醒');
  button('start').textContent = '开始实验 →'; button('home').classList.add('hidden');
  (el('mode') as HTMLSelectElement).disabled = false; el('hud').classList.add('hidden'); el('phase-strip').classList.add('hidden'); button('pause').disabled = true;
  updateHud(); focus('start');
}
function start() {
  cancelRequest(); clearInput(); game = new Combat(); screen = 'play'; paused = false; accumulator = 0; landedBetrayal = false;
  el('overlay').classList.add('hidden'); el('hud').classList.remove('hidden'); el('phase-strip').classList.remove('hidden');
  (el('mode') as HTMLSelectElement).disabled = true; button('pause').disabled = false;
  source = mode === 'local' ? '本地行为预测 + 决策状态机' : '可选模型待返回 · 本地决策保底';
  updateHud(); focus(); void requestStrategy(); tone(440, .15);
}
function finish() {
  screen = 'result'; paused = false; clearInput(); cancelRequest(); button('pause').disabled = true;
  const win = game.result === 'win';
  showOverlay(win ? '预测之外，你是自由的。' : game.result === 'timeout' ? '时间耗尽，规律尚未打破。' : '先知又一次猜中了你。', win ? '它可以学习你的过去，无法决定你的下一步。' : `先用佯攻喂入习惯，红区锁定后变招并躲开；破绽窗口首次近身重击造成 ${CONFIG.EXPOSED_DAMAGE} 点伤害。`, 'EXPERIMENT COMPLETE / 实验终止');
  el('stats').textContent = `用时 ${game.elapsed.toFixed(1)} 秒　·　成功背叛 ${game.betrayals} 次\n造成伤害 ${game.damageDealt}　·　承受伤害 ${game.damageTaken}`;
  button('start').textContent = '重新实验 ↻'; button('home').classList.remove('hidden'); updateHud(); focus('start'); tone(win ? 660 : 160, .4);
}
function pause(force?: boolean) {
  if (screen !== 'play') return;
  paused = force ?? !paused; clearInput(); accumulator = 0;
  if (paused) {
    showOverlay('实验已暂停', '战斗、预判与倒计时已同时停止。准备好了就继续。', 'EXPERIMENT PAUSED');
    button('start').textContent = '继续实验 →'; button('restart').classList.remove('hidden'); button('home').classList.remove('hidden'); focus('start');
  } else { el('overlay').classList.add('hidden'); focus(); }
  updateHud();
}
button('start').onclick = () => paused ? pause(false) : start();
button('restart').onclick = start; button('home').onclick = home; button('pause').onclick = () => pause();
button('sound').onclick = () => { sound = !sound; updateSound(); tone(550, .1); };
el('mode').onchange = event => {
  mode = (event.target as HTMLSelectElement).value;
  source = mode === 'local' ? '本地学习，无需联网' : '可选扩展需启动服务；缺密钥或失败时回退本地';
  el('modehelp').textContent = mode === 'local' ? '行为预测与决策状态机 · 无需下载模型' : '仅改变下一轮策略选择 · 默认不需要此功能'; updateHud();
};
function isControl(target: EventTarget | null) { return target instanceof HTMLElement && !!target.closest('button,select,input,textarea,a,[contenteditable="true"]'); }
window.addEventListener('keydown', event => {
  if (event.code === 'Escape' && !event.repeat && screen === 'play') { event.preventDefault(); pause(); return; }
  if (isControl(event.target) || screen !== 'play' || paused) return;
  if (!['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyL', 'Space'].includes(event.code)) return;
  event.preventDefault(); keys.add(event.code);
  if ((event.code === 'KeyK' || event.code === 'Space') && !event.repeat) queuedDodge = true;
});
window.addEventListener('keyup', event => { keys.delete(event.code); });
window.addEventListener('blur', () => { clearInput(); if (screen === 'play' && !paused) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (screen === 'play' && !paused) pause(true); } });
document.querySelectorAll<HTMLButtonElement>('.touch button').forEach(control => {
  control.onpointerdown = event => {
    if (screen !== 'play' || paused) return;
    event.preventDefault(); control.setPointerCapture(event.pointerId); control.classList.add('pressed'); focus();
    touches.set(event.pointerId, control.dataset.move ? { move: Number(control.dataset.move) } : { action: control.dataset.action as Command });
    if (control.dataset.action === 'dodge') queuedDodge = true;
  };
  const release = (event: PointerEvent) => { touches.delete(event.pointerId); control.classList.remove('pressed'); };
  control.onpointerup = release; control.onpointercancel = release; control.onlostpointercapture = release;
  control.onclick = event => { if (event.detail === 0 && screen === 'play' && !paused) { queuedAction = control.dataset.action as Command | undefined; focus(); } };
});
function readInput(): Input {
  const active = [...touches.values()];
  const move = Math.sign(active.reduce((n, touch) => n + (touch.move ?? 0), 0) + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')));
  const held = (command: Command) => active.some(touch => touch.action === command);
  const command = queuedDodge ? 'dodge' : queuedAction ?? (keys.has('KeyL') || held('feint') ? 'feint' : keys.has('KeyJ') || held('attack') ? 'attack' : undefined);
  queuedDodge = false; queuedAction = undefined; return { move, command };
}
function stepGame(input: Input) {
  const previous = game.phase, hp = game.hp, bossHp = game.bossHp;
  game.step(input);
  if (game.phase !== previous && game.phase === 'warning') tone(220, .13);
  if (game.phase !== previous && game.phase === 'recover') void requestStrategy();
  if (game.hp < hp) tone(100, .15);
  if (game.bossHp < bossHp) { if (game.lastDamage === CONFIG.EXPOSED_DAMAGE) landedBetrayal = true; tone(game.lastDamage === CONFIG.EXPOSED_DAMAGE ? 770 : 410, .08); }
  if (game.result) finish();
}
function updateHud() {
  el('hp').style.width = `${game.hp / CONFIG.MAX_HP * 100}%`; el('boss').style.width = `${game.bossHp / CONFIG.MAX_BOSS_HP * 100}%`; el('stamina').style.width = `${game.stamina / CONFIG.MAX_STAMINA * 100}%`;
  el('hptext').textContent = `${game.hp}/${CONFIG.MAX_HP}`; el('bosstext').textContent = `${game.bossHp}/${CONFIG.MAX_BOSS_HP}`; el('staminatext').textContent = String(Math.floor(game.stamina));
  const time = Math.max(0, Math.ceil(CONFIG.DURATION - game.elapsed)); el('time').textContent = `${Math.floor(time / 60).toString().padStart(2, '0')}:${(time % 60).toString().padStart(2, '0')}`;
  el('message').textContent = screen === 'menu' ? '先让它相信你，再背叛它。' : game.message;
  el('source').textContent = source + (screen === 'play' ? ` · 本轮锁定：${game.lockedSource === 'model' ? '真实模型' : '本地决策'}` : '');
  el('samples').textContent = `${game.history.length} / 24`;
  const distribution = game.phase === 'observe' ? predict(game.history) : game.prediction;
  ACTIONS.forEach(action => { const pct = Math.round(distribution.probabilities[action] * 100); el(`p-${action}`).textContent = `${pct}%`; el(`bar-${action}`).style.width = `${pct}%`; });
  const labels = { observe: '观察习惯', warning: '预测已锁定', strike: '执行反制', recover: game.exposed ? '破绽窗口' : '先知恢复' };
  el('phase').textContent = labels[game.phase]; el('phase-time').textContent = `${Math.max(0, game.phaseTime).toFixed(1)}s`;
  el('phase-strip').dataset.phase = game.phase; el('phase-strip').classList.toggle('exposed', game.exposed && game.phase === 'recover');
  el('locked').textContent = game.phase === 'observe' ? '按住 L 训练习惯' : `预测：${LABELS[game.prediction.action]}`;
  el('lesson-1').classList.toggle('complete', game.history.length >= 4); el('lesson-2').classList.toggle('complete', game.betrayals > 0); el('lesson-3').classList.toggle('complete', landedBetrayal);
  el('resource').textContent = game.stamina < 12 && screen === 'play' ? '体力不足，松开攻击/佯攻稍作恢复。' : '动作消耗体力，停手即可恢复。';
  el('resource').classList.toggle('low', game.stamina < 12); button('pause').textContent = paused ? '继续实验' : '暂停实验';
}
let last = performance.now(), accumulator = 0, lastUi = 0;
function frame(now: number) {
  const delta = Math.max(0, (now - last) / 1000); last = now;
  if (delta > .5 && screen === 'play' && !paused && !manualClock) {
    pause(true); el('description').textContent = '页面刚才停顿较久，实验已暂停。准备好了就继续。';
  }
  accumulator += paused || screen !== 'play' ? 0 : Math.min(delta, .5);
  while (accumulator >= STEP) {
    if (screen === 'play' && !paused && !manualClock) stepGame(readInput());
    accumulator -= STEP;
  }
  view.render(game, screen === 'menu', reduced);
  if (now - lastUi > 100) { updateHud(); lastUi = now; } requestAnimationFrame(frame);
}
if (import.meta.env.DEV) {
  const snapshot = () => ({ screen, paused, mode, source, renderer: view.mode, game: JSON.parse(JSON.stringify(game)) as Record<string, unknown>, heldKeys: [...keys], touches: touches.size });
  Object.defineProperty(window, '__gameTest', { value: {
    snapshot, start, home, pause,
    manual: (enabled: boolean) => { manualClock = enabled; accumulator = 0; },
    advance: (input: Input = { move: 0 }, frames = 1) => { for (let i = 0; i < Math.max(0, Math.min(12000, Math.floor(frames))); i++) { if (screen !== 'play' || paused) break; stepGame(input); } updateHud(); return snapshot(); }
  } });
}
home(); requestAnimationFrame(frame);
