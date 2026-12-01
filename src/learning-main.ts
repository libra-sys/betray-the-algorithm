/// <reference types="vite/client" />
import './learning-style.css';
import { ACTIONS, CONFIG, STEP, LABELS } from './engine';
import { Arena3DCombat, ARENA3D_CONFIG, type Input3D, type ArenaCommand as Command } from './arena3d-engine';
import { createArena3DView } from './arena3d-view';
import { impactFreezeMs } from './combat-impact';
import { mountNpcDialogue } from './npc-dialogue';
import { applyCourtAction } from './court-dossier';
import { installGameUi } from './game-ui-v12';
import { createGameAudio, syncGameAudio, type AudioBus, type AudioScene } from './game-audio';
import zeroDialoguePortrait from './assets/portraits/zero-dialogue.png';
import zeroAvatar from './assets/portraits/zero-avatar.png';
import oracleAvatar from './assets/portraits/oracle-avatar.png';
import recordProtocolIcon from './assets/art/protocol-record.svg?raw';
import veilProtocolIcon from './assets/art/protocol-veil.svg?raw';
import proofProtocolIcon from './assets/art/protocol-proof.svg?raw';
import verdictProtocolIcon from './assets/art/protocol-verdict.svg?raw';

type Screen = 'menu' | 'play' | 'summary';
type PlayMode = 'lesson' | 'duel';
const STAGES = ['single-train', 'test-one', 'diverse-train', 'test-two'] as const;
const TITLES = { 'single-train': '单一经历训练', 'test-one': '第一次陌生测试', 'diverse-train': '多样经历训练', 'test-two': '第二次陌生测试', complete: '观察结果' };
const INSTRUCTIONS = {
  'single-train': '先重复一种习惯。靠近后按住 L 佯攻，观察 ORACLE 从实际反馈中更新策略。',
  'test-one': '停止学习，自动回放固定陌生情境。你的操作暂不参与，记录这份策略的表现。',
  'diverse-train': '试着交替移动、攻击、闪避与佯攻，让 ORACLE 接触不同的情境和结果。',
  'test-two': '再次冻结学习，回放完全相同的陌生情境。比较结果，改善并非必然。',
  complete: '训练结束。比较两次固定回放，思考经历覆盖了什么，又遗漏了什么。',
};
const COUNTERS = { attack: '原地反制', dodge: '闪避截击', advance: '迎前拦截', retreat: '后撤压制' };
const DUEL_POLICIES = { attack: '范围压制倾向', dodge: '连击截击倾向', advance: '近身拦截倾向', retreat: '追击封锁倾向' };
function describeState(state: string) { const [distance, action] = state.split('|'); return `${distance === 'near' ? '近距离' : distance === 'far' ? '远距离' : distance} · ${LABELS[action as keyof typeof LABELS] ?? action}`; }
const signed = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}`;
const el = (id: string) => document.getElementById(id)!;
function setSkillBadge(action: Command, label: string, detail: string, ready: boolean) {
  const control = document.querySelector<HTMLButtonElement>(`.skill-controls button[data-action="${action}"]`);
  if (!control) return;
  const badge = control.querySelector<HTMLElement>('.skill-state');
  if (badge) badge.textContent = label;
  control.dataset.ready = String(ready); control.title = detail;
  control.setAttribute('aria-label', `${control.querySelector('.skill-label')?.textContent ?? action} · ${detail}`);
}
const text = (id: string, value: string) => { if (el(id).textContent !== value) el(id).textContent = value; };
const button = (id: string) => el(id) as HTMLButtonElement;
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `<main class="learning-shell">
<header><div class="learning-brand"><b>◈</b> 背叛算法 <span>LEARNING LAB</span></div><div class="header-actions"><span class="offline">● 本地强化学习 · 离线运行</span><button id="effects" class="quiet" aria-pressed="false">特效：标准</button><button id="sound" class="quiet" aria-pressed="false">声音：关闭</button><details class="settings-menu"><summary>设置</summary><div class="settings-popover"><label>音乐 <input id="music-volume" type="range" min="0" max="100" value="45"><output id="music-volume-label">45%</output></label><label>音效 <input id="sfx-volume" type="range" min="0" max="100" value="70"><output id="sfx-volume-label">70%</output></label><label class="soft-setting"><input id="soft-setting" type="checkbox"> 柔和特效</label><details class="settings-help"><summary>操控说明</summary><p>WASD移动；J连击；H重击/蓄力；K/空格闪避；F振刀；按住G防守；L佯攻。U展开录痕，O断链，P反证回写，I终式。Esc暂停。</p><p>先在U场内重复真实行动。等冻结预测与危险预警出现后，改变实际行动，让整套反制零伤落空；移动也可用来避开攻击。再用P命中回写凭证。</p></details><details class="settings-help"><summary>算法说明</summary><p>预测百分比来自近期真实行为记录的频率，不是准确率。ORACLE使用表格型Q-learning，根据当前情境选择反制；计划执行后的真实奖励触发Q值更新。Q值是长期回报估计，不是概率。</p></details></div></details></div></header>
<section class="title-row"><div><p class="eyebrow">EVIDENCE → COMMITMENT → CHOICE</p><h1>你的下一步，不属于昨天。</h1><p class="lead">让先知从真实行为中学会一条习惯，再在它锁定预测后改变行动。</p></div><div class="session-length"><strong id="session-mark">03</strong><span id="session-label">阶段 · 主线</span></div></section>
<ol class="stage-route">${STAGES.map((stage, i) => `<li id="route-${stage}"><span>0${i + 1}</span><div><strong>${TITLES[stage]}</strong><small>${i % 2 === 0 ? '45s · 更新策略' : '30s · 冻结回放'}</small></div><i><b id="progress-${stage}"></b></i></li>`).join('')}</ol>
<div class="lab-layout"><section class="play-column"><div class="stage-heading"><div><span id="stage-badge">准备开始</span><h2 id="stage-title">先训练，再观察泛化</h2></div><div class="stage-clock"><strong id="stage-clock">45.0</strong><span>本段剩余秒数</span></div></div><p id="instruction" class="instruction">保留相同的陌生测试，比较两种训练经历的影响。</p>
<section class="campaign-brief hidden" id="campaign-brief" aria-label="主线任务与算法过程"><div class="campaign-acts"><p class="brief-kicker">主线任务 / 三幕</p><ol><li id="act-evidence"><b>01</b><span><strong>取证建立习惯</strong><small>在U录痕场里重复真实行动</small></span></li><li id="act-proof"><b>02</b><span><strong>诱导锁定，再反证回写</strong><small>改变行动得凭证；P/I命中消费合格凭证</small></span></li><li id="act-verdict"><b>03</b><span><strong>三层锁芯撤判，走向出口</strong><small>取得授权、击破裁决护盾，亲自离场</small></span></li></ol></div><div class="algorithm-chain"><p class="brief-kicker">ORACLE 如何作出反制</p><div><b>真实行为记录</b><span id="chain-observation">等待实际行动</span></div><i>→</i><div><b>频率预测</b><span id="chain-prediction">等待足够样本</span></div><i>→</i><div><b>Q-learning 选反制</b><span id="chain-choice">等待选择</span></div><i>→</i><div><b>实际结果与Q更新</b><span id="chain-update">等待真实反馈</span></div><small>预测百分比是记录中的行为占比，不是准确率；Q值是长期回报估计，不是概率。</small></div><p id="story-cue" class="story-cue hidden" role="status" aria-live="polite"><img id="story-avatar" alt=""><span id="story-line"></span></p></section>
<div class="learning-arena"><canvas width="1200" height="675" tabindex="0" aria-label="第三人称3D实验场景。WASD移动，右键拖动视角，按住J攻击，K或空格闪避，按住L佯攻，Esc暂停。"></canvas><div class="arena-hud hidden" id="arena-hud"><div><span>ZERO / 探索者零</span><div class="stamina-track"><i id="stamina"></i></div><small id="energy">体力 100</small></div><div class="freeze-chip" id="freeze-chip">训练中 · Q值更新开启</div><div class="oracle-counter"><span>ORACLE / 可学习AI</span><strong id="update-count">0 次策略更新</strong></div></div><div class="replay-banner hidden" id="replay-banner">冻结策略 · 自动回放 · 两次情境与条件一致</div>
<div class="learning-overlay" id="overlay" role="region" aria-labelledby="overlay-title"><div class="overlay-copy"><p class="eyebrow" id="overlay-kicker">一次关于学习的短实验</p><h2 id="overlay-title">让行动得到反馈。<br>让策略从经历中改变。</h2><p id="menu-tagline" class="menu-tagline">它记住你的过去。你决定下一步。</p><p id="overlay-description">你带来的经历，决定 ORACLE 有机会学到什么。先用一种习惯训练，再尝试多种行动，看看同一组陌生情境中的表现是否改变。</p><p id="overlay-note">无需账号、模型下载或大模型接口。训练由你操作，测试自动回放。</p><p id="model-readiness" class="model-readiness hidden" role="status" aria-live="polite"></p><div id="overlay-stats"></div><div class="overlay-actions"><button id="start" class="primary">开始150秒体验 →</button><button id="restart" class="secondary hidden">重新开始</button><button id="home" class="secondary hidden">返回入口</button><button id="retry-models" class="secondary hidden">重新加载并重试</button></div></div></div></div>
<div class="action-readout"><div class="protocol-readout" data-campaign-only><span id="protocol-target">按U展开录痕场</span><span id="protocol-counts">证据 0 · 凭证 0 · 授权 0/3</span><span id="protocol-prediction">先知尚未锁定预测</span><details class="protocol-details"><summary>详情</summary><div class="protocol-detail-content"><span id="protocol-gate">下次授权门槛：—</span><span id="protocol-update">Q更新 · 等待真实反馈</span><div><strong id="move-label">战斗就绪</strong><span id="combo-route">J连击 · H轻重派生</span></div><div><span id="combat-energy-text">大技能量 30/100</span><i class="combat-energy-track"><b id="combat-energy"></b></i></div><div><span id="skill-cooldown">小技能就绪</span><span id="defense-label">等待交锋</span></div></div></details></div></div>
<div class="skill-controls" aria-label="动作与技能"><button data-action="attack"><kbd>J</kbd>连击</button><button data-action="heavy"><kbd>H</kbd>重击/蓄力</button><button data-action="dodge"><kbd>K</kbd>闪避</button><button data-action="parry"><kbd>F</kbd>振刀</button><button data-action="guard"><kbd>G</kbd>按住防守</button><button data-action="skill"><kbd>U</kbd>录痕场</button><button data-action="frost" data-campaign-only><kbd>O</kbd>断链场</button><button data-action="thermal" data-campaign-only><kbd>P</kbd>反证</button><button data-action="ultimate" data-campaign-only><kbd>I</kbd>终式</button><button data-action="feint"><kbd>L</kbd>佯攻</button></div>
<details class="combat-manual"><summary>查看战斗操作与主线规则</summary><p id="manual-attacks">J→J→J：三段连击；J→H：突刺；J→J→H：横扫；按住H后释放：蓄力重击。</p><p id="manual-routes">普通K闪避中→新按J：冲刺攻击；临近敌人命中完成极限闪避→新按J：闪避反击；F成功振刀→J：反击；G格挡成功→J/H：防守反击；U小技能→J：技能追击。</p><p id="manual-mode">敌人失衡后可接H断解派生。冻结回放期间动作输入暂停参与测试。</p></details>
<div class="touch-controls" aria-label="触屏操作"><div class="touch-directions"><button data-move-z="1" aria-label="向前">↑</button><button data-move-x="-1" aria-label="向左">←</button><button data-move-z="-1" aria-label="向后">↓</button><button data-move-x="1" aria-label="向右">→</button></div><div class="touch-actions"><button data-action="feint">佯攻</button><button data-action="dodge">闪避</button><button data-action="attack">攻击</button></div></div>
<div class="battle-meta"><span id="combat-state">动作与地面预警会在场景中显示。</span><button id="demo" class="text-button" aria-pressed="false" disabled>托管训练：关闭</button><button id="focus-mode" class="text-button" aria-pressed="false">专注战斗视野</button><button id="pause" class="text-button" disabled>暂停</button></div><div class="key-guide"><span><kbd>W A S D</kbd>移动</span><span><kbd>J</kbd>按住攻击</span><span><kbd>K / 空格</kbd>闪避</span><span id="campaign-keys"><kbd>U O P I</kbd>记录 / 断链 / 反证 / 撤销</span><span><kbd>L</kbd>按住佯攻</span><span><kbd>Esc</kbd>暂停</span><span>右键拖动视角 · 滚轮缩放</span></div><p class="asset-note">实验护盾每段恢复。当前人物为三维动作原型，你生成的女性角色模型可在完成后替换。</p>
</section><aside class="learning-panel"><div class="panel-heading"><p class="eyebrow">WHAT JUST CHANGED</p><h2>一次尝试，怎样影响下一次</h2><span id="update-mode">训练期间显示真实奖励与Q值更新</span></div><div class="feedback-chain" id="feedback-chain" aria-live="polite"><div><b>尝试</b><p id="event-attempt">ORACLE 尚未选择反制。</p></div><div><b>反馈</b><p id="event-reward">等待行动产生实际结果。</p></div><div><b>策略变化</b><p id="event-change">有奖励反馈后，才更新对应Q值。</p></div></div><div class="q-panel"><div class="small-heading"><h3>当前情境下的价值估计</h3><span id="q-state">尚未观察情境</span></div><div class="q-values">${ACTIONS.map(action => `<div class="q-row" id="q-row-${action}"><span>${COUNTERS[action]}</span><b id="q-${action}">0.00</b></div>`).join('')}</div><p class="small-note" id="decision-note">Q值表示估计的长期回报，不是概率，也不是“正确率”。</p></div><div class="experience-panel"><div class="small-heading"><h3>训练中接触的玩家行为</h3><span id="coverage">累计记录 0 次</span></div>${ACTIONS.map(action => `<div class="experience-row"><span>${LABELS[action]}</span><i><b id="distribution-${action}"></b></i><strong id="count-${action}">0</strong></div>`).join('')}<p class="small-note">这里是经历分布；真正的策略更新来自行动后的奖励。</p></div><details class="formula"><summary>想进一步了解：策略如何更新</summary><p>ORACLE 使用表格型 Q-learning：在当前情境选择一个反制，观察命中或落空带来的奖励，再调整相应价值。</p><code>Q(s,a) ← Q(s,a) + α [r + γ max Q(s′,a′) − Q(s,a)]</code><p id="formula-parameters">α 控制每次更新幅度，γ 决定未来回报的权重。训练会保留一定探索机会；两段测试关闭探索和Q更新。</p><p>单一经历可能让策略只适应局部情境。更多样的经历可能改善陌生情境表现，也可能没有改善；短时结果不能代表普遍能力。</p></details></aside></div>
<section class="comparison"><div><p class="eyebrow">SAME UNFAMILIAR SITUATIONS</p><h2>换一份经历，陌生情境中的表现会变吗？</h2><p id="comparison-message">两次测试使用相同回放与种子，且不更新Q值；先完成第一段训练。</p></div><div class="comparison-scores"><div id="score-before"><small>单一经历之后</small><strong id="before-rate">—</strong><span id="before-count">等待第一次测试</span></div><div class="comparison-arrow">→</div><div id="score-after"><small>多样经历之后</small><strong id="after-rate">—</strong><span id="after-count">等待第二次测试</span></div></div><p class="comparison-footnote">指标为 ORACLE 在固定陌生情境中反制命中的次数占比；不是对玩家的评价。</p></section>
<footer><span id="graphics">第三人称3D · 本地学习实验</span><span>真实奖励更新 · 测试冻结 · 不保证提升</span></footer></main>`;

document.querySelector('.overlay-actions')!.insertAdjacentHTML('beforeend', '<button id="start-learning" class="secondary">学习实验 · 150秒 →</button>');
const protocolIcons: Record<string, string> = { skill: recordProtocolIcon, frost: veilProtocolIcon, thermal: proofProtocolIcon, ultimate: verdictProtocolIcon };
document.querySelectorAll<HTMLButtonElement>('.skill-controls button').forEach(control => {
  const icon = protocolIcons[control.dataset.action ?? ''] ?? '';
  control.querySelector('kbd')?.insertAdjacentHTML('afterend', `<span class="skill-icon${icon ? '' : ' empty'}" aria-hidden="true">${icon}</span>`);
  const labelNode = Array.from(control.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (labelNode) { const label = document.createElement('span'); label.className = 'skill-label'; label.textContent = labelNode.textContent?.trim() ?? ''; control.replaceChild(label, labelNode); }
  if (['heavy', 'skill', 'frost', 'thermal', 'ultimate'].includes(control.dataset.action ?? '')) control.insertAdjacentHTML('beforeend', '<span class="skill-state" aria-hidden="true"></span>');
});
document.querySelector('.touch-actions button[data-action="dodge"]')?.insertAdjacentHTML('beforeend', '<span class="touch-state" aria-hidden="true"></span>');
document.querySelector('.learning-overlay .overlay-copy')!.insertAdjacentHTML('afterend', '<img id="menu-portrait" class="menu-portrait" alt="">');
document.querySelector('.settings-popover')!.insertAdjacentHTML('beforeend', '<label class="soft-setting"><input id="portrait-setting" type="checkbox"> 对白人物立绘</label>');
el('menu-portrait').setAttribute('src', zeroDialoguePortrait);
document.querySelector('.oracle-counter')!.insertAdjacentHTML('beforeend', '<div id="boss-health" class="boss-health hidden"><i><b id="boss-health-fill"></b></i><small id="boss-health-label"></small><i class="daze-track"><b id="boss-daze"></b></i><small id="boss-daze-label"></small></div>');
el('move-label').insertAdjacentHTML('afterend', '<span id="dodge-reserves"></span>');
document.querySelector('.learning-arena')!.insertAdjacentHTML('beforeend', '<div id="impact-message" class="impact-message hidden" role="status" aria-live="polite"></div><div id="victory-prompt" class="victory-prompt hidden" role="status">出口已开启 · 轻触或按任意键继续</div>');
el('pause').before(el('effects'), el('sound'), document.querySelector('.settings-menu')!);
let selectedMode: PlayMode = 'duel';
let game = new Arena3DCombat({ playMode: 'duel', campaign: true }), screen: Screen = 'menu', paused = false, pausedForReview = false, manualClock = false;
let queuedDodge = false, queuedAction: Command | undefined, queuedCharge = 0;
const gameAudio = createGameAudio();
const readPreference = (key: string, fallback: number) => { try { const value = Number(localStorage.getItem(key)); return localStorage.getItem(key) === null || !Number.isFinite(value) ? fallback : Math.max(0, Math.min(1, value)); } catch { return fallback; } };
const readBooleanPreference = (key: string, fallback: boolean) => { try { const value = localStorage.getItem(key); return value === null ? fallback : value === 'true'; } catch { return fallback; } };
const readMuted = () => { try { return localStorage.getItem('betray-muted') === 'true'; } catch { return false; } };
const readPortraitSetting = () => { try { return localStorage.getItem('betray-show-portraits') !== 'false'; } catch { return true; } };
let sound = !readMuted(), musicVolume = readPreference('betray-music-volume', .85), sfxVolume = readPreference('betray-sfx-volume', .9);
let portraitsVisible = readPortraitSetting();
gameAudio.setVolume('master', sound ? .9 : 0); gameAudio.setVolume('music', musicVolume); gameAudio.setVolume('sfx', sfxVolume);
let resumeAfterSettings = false, resumeAfterProtocolDetails = false;
const musicSlider = el('music-volume') as HTMLInputElement, sfxSlider = el('sfx-volume') as HTMLInputElement;
musicSlider.value = String(Math.round(musicVolume * 100)); sfxSlider.value = String(Math.round(sfxVolume * 100));
text('music-volume-label', `${musicSlider.value}%`); text('sfx-volume-label', `${sfxSlider.value}%`);
(el('portrait-setting') as HTMLInputElement).checked = portraitsVisible;
let heavyStartedAt: number | null = null, guardPulseUntil = -1;
let attackJustPressed = false;
let previousStage = game.stage, previousUpdate = -1;
let storyCueUntil = -1;
let lastStoryCueKey = '';
let impactUntil = 0, hitStopUntil = 0, victoryPresentationUntil = 0;
const playedProtocolEventIds = new Set<number>();
let accumulator = 0, last = performance.now(), lastUi = 0;
const heldKeys = new Set<string>(), touches = new Map<number, { moveX?: number; moveZ?: number; action?: Command | 'guard' }>();
let reduced = readBooleanPreference('betray-soft-effects', matchMedia('(prefers-reduced-motion: reduce)').matches);
const initialCanvas = document.querySelector('canvas')!;
let view: ReturnType<typeof createArena3DView> | null = null;
let graphicsLost = false;
let presentationUi: ReturnType<typeof installGameUi> | undefined;
try { view = createArena3DView(initialCanvas); }
catch { el('graphics').textContent = '3D画面初始化失败'; }
initialCanvas.addEventListener('webglcontextlost', event => {
  event.preventDefault(); graphicsLost = true;
  if (screen === 'play' && !paused) pause(true);
  updateModelEntryUi();
  el('overlay-description').textContent = '3D画面连接暂时中断，实验进度已保留。画面恢复后可继续。';
});
initialCanvas.addEventListener('webglcontextrestored', () => { graphicsLost = false; el('overlay-description').textContent = '3D画面已恢复，可以继续实验。'; updateModelEntryUi(); });
function focus(id?: string) { (id ? el(id) : initialCanvas).focus({ preventScroll: true }); }
function clearInput() { heldKeys.clear(); touches.clear(); queuedDodge = false; queuedAction = undefined; queuedCharge = 0; heavyStartedAt = null; guardPulseUntil = -1; attackJustPressed = false; document.querySelectorAll('.touch-controls button,.skill-controls button').forEach(control => control.classList.remove('pressed')); }
function setGameAudioPaused(value: boolean) { void gameAudio.setPaused(value).catch(() => {}); }
function storyCue(key: string, line: string) {
  if (key === lastStoryCueKey) return;
  lastStoryCueKey = key; storyCueUntil = game.elapsed + 4; text('story-line', line);
  const oracle = key === 'first-commit', avatar = el('story-avatar') as HTMLImageElement;
  avatar.src = oracle ? oracleAvatar : zeroAvatar; avatar.alt = oracle ? '先知 ORACLE' : '零 ZERO';
}
function updateSound() { button('sound').textContent = `声音：${sound ? '开启' : '关闭'}`; button('sound').setAttribute('aria-pressed', String(sound)); gameAudio.setVolume('master', sound ? .9 : 0); }
function overlay(title: string, description: string, kicker: string) { el('overlay').classList.remove('hidden'); el('overlay-title').textContent = title; el('overlay-description').textContent = description; el('overlay-kicker').textContent = kicker; el('overlay-stats').textContent = ''; button('restart').classList.add('hidden'); button('home').classList.remove('hidden'); }
const proxyCharactersEnabled = import.meta.env.VITE_USE_PROXY_CHARACTERS === 'true';
function modelReadiness() {
  const status = view?.diagnostics().modelStatus;
  const failed = (['zero', 'oracle'] as const).filter(kind => status?.[kind] === 'failed');
  const ready = proxyCharactersEnabled || status?.zero === 'model' && status?.oracle === 'model';
  return { ready, failed };
}
function updateModelEntryUi() {
  const { ready, failed } = modelReadiness();
  const readiness = el('model-readiness');
  const showEntryGate = screen === 'menu' || screen === 'summary';
  readiness.classList.toggle('hidden', !showEntryGate || ready);
  button('retry-models').classList.toggle('hidden', !showEntryGate || failed.length === 0);
  if (failed.length) readiness.textContent = `角色模型加载失败：${failed.map(kind => kind === 'zero' ? 'ZERO（零）' : 'ORACLE').join('、')}。开始入口已锁定。`;
  else if (!view) readiness.textContent = '3D场景尚未就绪，无法开始。';
  else readiness.textContent = '正在载入 ZERO（零）与 ORACLE 战斗模型。就绪后即可开始。';
  const gate = showEntryGate && !ready;
  button('start').disabled = graphicsLost || gate;
  button('start-learning').disabled = graphicsLost || gate;
}
function setFocusMode(enabled: boolean) {
  document.querySelector('.learning-shell')!.classList.toggle('combat-focus', enabled);
  button('focus-mode').textContent = enabled ? '显示学习反馈' : '专注战斗视野';
  button('focus-mode').setAttribute('aria-pressed', String(enabled)); queueMicrotask(() => view?.resize());
}
function start(playMode: PlayMode = selectedMode) {
  if (!view || graphicsLost) return;
  if ((screen === 'menu' || screen === 'summary') && !modelReadiness().ready) { updateModelEntryUi(); return; }
  resetReadingPanels();
  selectedMode = playMode;
  const preparedCourtRecord = screen === 'menu' && playMode === 'duel' ? { ...game.courtRecord } : null;
  setGameAudioPaused(false); gameAudio.restart('combat');
  clearInput(); game = new Arena3DCombat({ playMode, campaign: playMode === 'duel' }); screen = 'play'; paused = false; pausedForReview = false; document.querySelector('.learning-shell')!.classList.remove('presentation-paused', 'victory-presentation', 'learning-review'); accumulator = 0; previousStage = game.stage; previousUpdate = -1; storyCueUntil = -1; lastStoryCueKey = ''; impactUntil = 0; hitStopUntil = 0; victoryPresentationUntil = 0; el('victory-prompt').classList.add('hidden'); playedProtocolEventIds.clear();
  if (preparedCourtRecord) game.courtRecord = preparedCourtRecord;
  if (sound) void gameAudio.unlock().then(() => gameAudio.play('ui'));
  setFocusMode(playMode === 'duel');
  el('overlay').classList.add('hidden'); el('arena-hud').classList.remove('hidden'); button('pause').disabled = false; button('demo').disabled = false;
  updateUi(); focus();
}
function home() {
  resetReadingPanels();
  selectedMode = 'duel';
  clearInput(); game = new Arena3DCombat({ playMode: 'duel', campaign: true }); screen = 'menu'; paused = false; pausedForReview = false; document.querySelector('.learning-shell')!.classList.remove('presentation-paused', 'victory-presentation', 'learning-review'); accumulator = 0; previousStage = game.stage; previousUpdate = -1; storyCueUntil = 0; lastStoryCueKey = ''; impactUntil = 0; hitStopUntil = 0; victoryPresentationUntil = 0; el('victory-prompt').classList.add('hidden'); playedProtocolEventIds.clear(); setGameAudioPaused(false); gameAudio.setScene('menu'); setFocusMode(false);
  overlay('背叛算法', '零被判定为不可泛化，180秒后即将归档。先知从真实行为学习反制；零要训练它的判断，再亲手推翻裁决。', '动作剧情 · 限时复核');
  el('overlay-note').textContent = '取证 · 诱导 · 推翻 · 离场。角色模型与立绘为AI生成。'; button('start').textContent = '开始180秒复核 →'; button('home').classList.add('hidden'); el('arena-hud').classList.add('hidden'); button('pause').disabled = true; button('demo').disabled = true; updateUi(); focus('start');
  if (!view) { overlay('需要支持3D画面的浏览器', '请使用支持WebGL2的桌面浏览器打开，本版本使用真正的三维场景与人物。', '图形初始化未完成'); button('start').disabled = true; }
}
function pause(force?: boolean) {
  if (screen !== 'play') return;
  if (graphicsLost && force === false) return;
  paused = force ?? !paused;
  setGameAudioPaused(paused);
  if (!paused) resetReadingPanels();
  document.querySelector('.learning-shell')!.classList.toggle('presentation-paused', paused); clearInput(); accumulator = 0;
  if (paused) { overlay('先暂停一下。', '阶段、战斗与学习同时停止。你可以看看刚才的奖励与Q值变化，准备好后继续。', '实验暂停'); el('overlay-note').textContent = '返回入口或重新开始都会清空本轮策略与结果。'; button('start').textContent = '继续体验 →'; button('restart').classList.remove('hidden'); focus('start'); }
  else { el('overlay').classList.add('hidden'); focus(); }
  updateUi();
}
function finish() {
  resetReadingPanels();
  screen = 'summary'; paused = false; pausedForReview = false; setGameAudioPaused(false); document.querySelector('.learning-shell')!.classList.remove('presentation-paused', 'victory-presentation', 'learning-review'); victoryPresentationUntil = 0; el('victory-prompt').classList.add('hidden'); clearInput(); button('pause').disabled = true; button('demo').disabled = true;
  const duel = game.playMode === 'duel', campaign = game.campaign;
  overlay(campaign ? game.result === 'win' ? '判决已撤销。' : game.result === 'lose' ? '先知完成了判定。' : '实验期限结束。' : duel ? game.result === 'win' ? '反制突破。' : game.result === 'lose' ? '这次被看穿了。' : '对抗时间结束。' : game.result === 'win' ? '经历改变了什么？' : '实验未完成', game.summary, campaign ? '不可泛化 · 主线结算' : duel ? '自由对抗结算' : '学习实验结算');
  el('overlay-note').textContent = campaign ? '零的选择由真实行动、锁定预测和成功反证共同决定；本次只证明模型有明确的情境边界。' : '改善、持平或下降都值得观察；这次结果只适用于这份训练与固定陌生情境。';
  const before = game.report.before, after = game.report.after;
  el('overlay-stats').textContent = `第一次反制命中 ${before ? `${before.hits}/${before.attempts}` : '—'}　→　第二次 ${after ? `${after.hits}/${after.attempts}` : '—'}\n实际Q值更新 ${game.learner.updates} 次`;
  if (campaign) {
    el('overlay-stats').textContent = `录痕证据 ${game.protocol.evidence.length} 条 · 反证凭证 ${game.protocol.proofs.length} 张 · 授权 ${game.protocol.authorizations}/3\n用时 ${game.elapsed.toFixed(1)}秒 · 造成伤害 ${game.damageDealt} · 承受伤害 ${game.damageTaken}`;
  } else if (duel) {
    el('overlay-note').textContent = 'ORACLE从这轮实际交锋学习；重新挑战会重置生命、资源与策略。';
    el('overlay-stats').textContent = `用时 ${game.elapsed.toFixed(1)}秒 · 造成伤害 ${game.damageDealt} · 承受伤害 ${game.damageTaken}\n振刀 ${game.combatLog.filter(event => event.kind === 'parry').length} 次 · 格挡 ${game.combatLog.filter(event => event.kind === 'guard').length} 次 · 策略更新 ${game.learner.updates} 次`;
  }
  button('start').textContent = game.campaign ? '重新挑战主线 ↻' : '重新体验 ↻'; updateUi(); focus('start');
}
button('start').onclick = () => { if (settingsMenu.open) { settingsMenu.open = false; return; } paused ? pause(false) : start(); };
button('restart').onclick = () => { resumeAfterSettings = false; if (settingsMenu.open) settingsMenu.open = false; start(); };
button('home').onclick = () => { resumeAfterSettings = false; if (settingsMenu.open) settingsMenu.open = false; home(); };
button('pause').onclick = () => {
  if (pausedForReview) { pausedForReview = false; paused = false; setGameAudioPaused(false); document.querySelector('.learning-shell')!.classList.remove('learning-review'); setFocusMode(true); updateUi(); focus(); return; }
  pause();
};
button('start-learning').onclick = () => start('lesson');
button('retry-models').onclick = () => window.location.reload();
button('effects').onclick = () => setReducedEffects(!reduced);
function setReducedEffects(value: boolean) { reduced = value; try { localStorage.setItem('betray-soft-effects', String(reduced)); } catch { /* Keep the in-session setting when storage is unavailable. */ } updateEffects(); }
function updateEffects() { button('effects').textContent = reduced ? '特效：柔和' : '特效：标准'; button('effects').setAttribute('aria-pressed', String(reduced)); (el('soft-setting') as HTMLInputElement).checked = reduced; document.querySelector('.learning-shell')!.classList.toggle('reduced-effects', reduced); }
(el('soft-setting') as HTMLInputElement).onchange = event => setReducedEffects((event.target as HTMLInputElement).checked);
for (const [id, output, bus, key] of [['music-volume', 'music-volume-label', 'music', 'betray-music-volume'], ['sfx-volume', 'sfx-volume-label', 'sfx', 'betray-sfx-volume']] as const) {
  (el(id) as HTMLInputElement).oninput = event => {
    const value = Number((event.target as HTMLInputElement).value) / 100; text(output, `${Math.round(value * 100)}%`);
    gameAudio.setVolume(bus as AudioBus, value); if (bus === 'music') musicVolume = value; else sfxVolume = value;
    try { localStorage.setItem(key, String(value)); } catch { /* Keep the in-session setting when storage is unavailable. */ }
  };
}
(el('portrait-setting') as HTMLInputElement).onchange = event => {
  portraitsVisible = (event.target as HTMLInputElement).checked;
  try { localStorage.setItem('betray-show-portraits', String(portraitsVisible)); } catch { /* Keep the in-session setting when storage is unavailable. */ }
  updateUi();
};
button('sound').onclick = () => {
  sound = !sound; updateSound(); try { localStorage.setItem('betray-muted', String(!sound)); } catch { /* Keep the in-session setting when storage is unavailable. */ }
  if (sound) void gameAudio.unlock().then(() => gameAudio.play('ui')); else gameAudio.play('ui');
};
const settingsMenu = document.querySelector<HTMLDetailsElement>('.settings-menu')!;
settingsMenu.addEventListener('toggle', () => {
  if (settingsMenu.open && screen === 'play' && !paused) { resumeAfterSettings = true; pause(true); }
  else if (!settingsMenu.open && resumeAfterSettings) {
    resumeAfterSettings = false;
    if (protocolDetails.open) { resumeAfterProtocolDetails = true; document.querySelector('.learning-shell')!.classList.remove('presentation-paused'); el('overlay').classList.add('hidden'); updateUi(); }
    else if (!pausedForReview) pause(false);
  }
});
const protocolDetails = document.querySelector<HTMLDetailsElement>('.protocol-details')!;
function resetReadingPanels() {
  resumeAfterSettings = resumeAfterProtocolDetails = false;
  settingsMenu.open = protocolDetails.open = false;
}
protocolDetails.addEventListener('toggle', () => {
  if (protocolDetails.open && screen === 'play' && !paused) { resumeAfterProtocolDetails = true; paused = true; setGameAudioPaused(true); clearInput(); accumulator = 0; updateUi(); }
  else if (!protocolDetails.open && resumeAfterProtocolDetails) {
    resumeAfterProtocolDetails = false;
    if (settingsMenu.open) resumeAfterSettings = true;
    else if (screen === 'play' && paused && !pausedForReview) pause(false);
  }
});
button('demo').onclick = () => { if (game.playMode === 'duel' || !game.isTraining || screen !== 'play' || paused) return; clearInput(); game.startDemoTraining(!game.demoTraining); updateUi(); focus(); };
button('focus-mode').onclick = () => {
  const shell = document.querySelector('.learning-shell')!;
  const focused = shell.classList.contains('combat-focus');
  if (screen === 'play' && focused) { pausedForReview = !paused || resumeAfterProtocolDetails || resumeAfterSettings; paused = true; setGameAudioPaused(true); resetReadingPanels(); shell.classList.remove('presentation-paused'); el('overlay').classList.add('hidden'); shell.classList.add('learning-review'); clearInput(); accumulator = 0; }
  else if (screen === 'play' && !focused) { if (pausedForReview) { paused = false; setGameAudioPaused(false); } pausedForReview = false; shell.classList.remove('learning-review'); accumulator = 0; }
  setFocusMode(!focused); updateUi(); if (screen === 'play' && !paused) focus();
};
function isControl(target: EventTarget | null) { return target instanceof HTMLElement && !!target.closest('button,select,input,textarea,a,summary,[contenteditable="true"]'); }
window.addEventListener('keydown', event => {
  if (npcDialogue.isOpen()) return;
  if (victoryPresentationUntil > 0 && screen === 'play') { event.preventDefault(); finish(); return; }
  if (event.code === 'Escape' && !event.repeat && settingsMenu.open) {
    event.preventDefault(); event.stopPropagation();
    const help = settingsMenu.querySelector<HTMLDetailsElement>('.settings-help');
    if (help?.open) help.open = false; else settingsMenu.open = false;
    return;
  }
  if (event.code === 'Escape' && !event.repeat && screen === 'play') {
    event.preventDefault();
    if (protocolDetails.open) { protocolDetails.open = false; return; }
    if (document.querySelector('.learning-shell')!.classList.contains('learning-review')) { if (pausedForReview) { paused = false; setGameAudioPaused(false); } pausedForReview = false; document.querySelector('.learning-shell')!.classList.remove('learning-review'); accumulator = 0; setFocusMode(true); updateUi(); focus(); }
    else pause();
    return;
  }
  if (isControl(event.target) || screen !== 'play' || paused) return;
  if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyL', 'KeyH', 'KeyF', 'KeyG', 'KeyU', 'KeyO', 'KeyP', 'KeyI', 'Space'].includes(event.code)) return;
  if ((event.code === 'KeyO' || event.code === 'KeyP' || event.code === 'KeyI') && !game.campaign) return;
  event.preventDefault(); if (!game.isTraining) return; heldKeys.add(event.code);
  if ((event.code === 'KeyK' || event.code === 'Space') && !event.repeat) queuedDodge = true;
  if (event.code === 'KeyH' && !event.repeat) heavyStartedAt = game.elapsed;
  if (!event.repeat && event.code === 'KeyF') queuedAction = 'parry';
  if (!event.repeat && event.code === 'KeyU') queuedAction = 'skill';
  if (!event.repeat && event.code === 'KeyO') queuedAction = 'frost';
  if (!event.repeat && event.code === 'KeyP') queuedAction = 'thermal';
  if (!event.repeat && event.code === 'KeyI') queuedAction = 'ultimate';
  if (!event.repeat && event.code === 'KeyJ') { attackJustPressed = true; queuedAction = 'attack'; }
});
document.addEventListener('pointerdown', () => { if (victoryPresentationUntil > 0 && screen === 'play') finish(); });
window.addEventListener('keyup', event => {
  if (npcDialogue.isOpen()) { clearInput(); return; }
  heldKeys.delete(event.code);
  if (event.code === 'KeyH' && heavyStartedAt !== null) { queuedCharge = game.heavyChargeLevel * ARENA3D_CONFIG.HEAVY_CHARGE_THRESHOLD; queuedAction = 'heavy'; heavyStartedAt = null; }
});
window.addEventListener('blur', () => { clearInput(); if (screen === 'play' && !paused) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (screen === 'play' && !paused) pause(true); } });
document.querySelectorAll<HTMLButtonElement>('.touch-controls button,.skill-controls button').forEach(control => {
  control.onpointerdown = event => {
    if (screen !== 'play' || paused || game.result || !game.isTraining) return;
    event.preventDefault(); control.setPointerCapture(event.pointerId); control.classList.add('pressed'); focus();
    const action = control.dataset.action as Command | 'guard' | undefined;
    touches.set(event.pointerId, control.dataset.moveX || control.dataset.moveZ ? { moveX: Number(control.dataset.moveX ?? 0), moveZ: Number(control.dataset.moveZ ?? 0) } : { action });
    if (action === 'dodge') queuedDodge = true;
    if (action === 'heavy') heavyStartedAt = game.elapsed;
    if (action === 'parry' || action === 'skill' || action === 'frost' || action === 'thermal' || action === 'ultimate') queuedAction = action;
    if (action === 'attack') { attackJustPressed = true; queuedAction = 'attack'; }
  };
  const release = (event: PointerEvent) => {
    const touch = touches.get(event.pointerId);
    if (touch?.action === 'heavy' && heavyStartedAt !== null) {
      if (event.type === 'pointerup') { queuedAction = 'heavy'; queuedCharge = game.heavyChargeLevel * ARENA3D_CONFIG.HEAVY_CHARGE_THRESHOLD; }
      heavyStartedAt = null;
    }
    touches.delete(event.pointerId); control.classList.remove('pressed');
  };
  control.onpointerup = release; control.onpointercancel = release; control.onlostpointercapture = release;
  control.onclick = event => {
    if (event.detail !== 0 || screen !== 'play' || paused || game.result || !game.isTraining) return;
    const action = control.dataset.action;
    if (action === 'guard') guardPulseUntil = game.elapsed + .6;
    else if (action) { queuedAction = action as Command; queuedCharge = 0; if (action === 'attack') attackJustPressed = true; }
    focus();
  };
});
function input(): Input3D {
  const active = [...touches.values()], hold = (action: Command | 'guard') => active.some(touch => touch.action === action);
  const strafe = Math.sign(active.reduce((total, touch) => total + (touch.moveX ?? 0), 0) + Number(heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) - Number(heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')));
  const forward = Math.sign(active.reduce((total, touch) => total + (touch.moveZ ?? 0), 0) + Number(heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) - Number(heldKeys.has('KeyS') || heldKeys.has('ArrowDown')));
  const direction = view?.movementDirection(strafe, forward) ?? { x: 0, z: 0 };
  const command = queuedDodge ? 'dodge' : queuedAction ?? (heavyStartedAt !== null ? undefined : heldKeys.has('KeyL') || hold('feint') ? 'feint' : heldKeys.has('KeyJ') || hold('attack') ? 'attack' : undefined);
  const charge = queuedCharge, guard = heldKeys.has('KeyG') || hold('guard') || game.elapsed < guardPulseUntil, attackPressed = attackJustPressed;
  const chargeHeld = heavyStartedAt !== null || heldKeys.has('KeyH') || active.some(touch => touch.action === 'heavy');
  queuedDodge = false; queuedAction = undefined; queuedCharge = 0; attackJustPressed = false;
  return { moveX: direction.x, moveZ: direction.z, command, charge, chargeHeld, guard, attackPressed };
}
function step(command: Input3D) {
  const events = game.combatLog.length, authBefore = game.protocol.authorizations, storyBefore = game.storyPhase, predictionBefore = !!game.campaignPrediction, messageBefore = game.message;
  game.step(command);
  if (game.message !== messageBefore && /没有反证凭证|大技能需要|体力不足|元素组合技能/.test(game.message)) { text('impact-message', game.message); el('impact-message').dataset.kind = 'reject'; impactUntil = game.elapsed + 2.4; }
  if (game.campaign) {
    const storyAfter = game.storyPhase, authAfter = game.protocol.authorizations;
    if (authAfter > authBefore) storyCue(`authorization-${authAfter}`, authAfter >= 3 ? '三层权限已经收回。裁决核心停机后，出口由我自己走向。' : `第${authAfter}层锁芯已被合格凭证撤销；下一层先降到门槛，再用新的反证凭证回写。`);
    else if (storyAfter !== storyBefore) {
      const lines = { imprint: '先留下真实行动。系统只看见它记录到的那一段我。', contradict: '它把重复当成定论。记录已经形成；等它真正锁定预测，我再改变行动。', revoke: '反证凭证只是资格。用P/I命中消费合格凭证，才会撤下一层锁芯。', escape: '裁决核心停机了。出口在那里，最后一步由我自己决定。', complete: '零走出了裁决庭。模型学到过她的过去，却没有替她决定未来。' } as const;
      storyCue(`phase-${storyAfter}`, lines[storyAfter]);
    } else if (!predictionBefore && game.campaignPrediction) storyCue('first-commit', `我根据真实行为记录中的频率，预测你接下来会${LABELS[game.campaignPrediction.action]}；反制已经锁定。你仍能改变行动，让它落空。`);
  }
  const recentEvents = game.combatLog.slice(events), guardedTicks = new Set(recentEvents.filter(event => event.kind === 'guard').map(event => event.tick));
  const routedHits: Record<string, string> = { light1: 'J连段第1击', light2: 'J连段第2击', light3: 'J连段第3击', 'dodge-counter': '极限闪避反击', 'dash-attack': '闪避冲刺攻击', riposte: '振刀反击', 'guard-counter': '格挡反击', 'guard-heavy': '防守重击', 'stagger-punish': 'H断解派生', 'skill-follow': '录痕追击', 'arc-counter': '反证追击', 'frost-shatter': '断链破框突刺' };
  for (const event of recentEvents) {
    let message = '', kind = '';
    if (event.kind === 'impact' && event.hit) { message = `${event.moveId ? routedHits[event.moveId] ?? '命中' : '命中'} · ${event.damage}`; kind = 'attack'; }
    else if (event.kind === 'parry') { message = '振刀成功 · J反击'; kind = 'parry'; }
    else if (event.kind === 'perfect-dodge') { message = '极限闪避 · 新按J反击'; kind = 'perfect'; }
    else if (event.kind === 'stagger') { message = '先知失衡 · H破绽派生'; kind = 'parry'; }
    else if (event.kind === 'guard') { message = `格挡 −${event.damage} · J/H反击`; kind = 'guard'; }
    else if (event.kind === 'hit' && !guardedTicks.has(event.tick)) {
      const interrupted = recentEvents.some(item => item.kind === 'cancel' && item.tick === event.tick && item.reason === '受到敌人攻击');
      message = interrupted ? `被命中 · 动作中断 · 护盾−${event.damage}` : `护盾 −${event.damage}`; kind = 'hurt';
    }
    const currentImpactKind = el('impact-message').dataset.kind ?? '';
    const keepProtocolFeedback = ['reject', 'proof', 'verdict'].includes(currentImpactKind) && game.elapsed < impactUntil;
    if (message && !keepProtocolFeedback) { text('impact-message', message); el('impact-message').dataset.kind = kind; impactUntil = game.elapsed + .65; }
  }
  if (game.campaign) {
    const labels = { proof: `反证成立 · 凭证仅作资格；P/I命中消费才撤层 · 授权 ${game.protocol.authorizations}/3`, verdict: '反证回写 · 凭证已消费', record: '录痕场展开 · 行动后取证', veil: '断链场遮蔽行为类别；位置仍可见', reject: '反证暂未成立' };
    for (const event of game.protocolEvents.filter(event => !playedProtocolEventIds.has(event.id))) {
      playedProtocolEventIds.add(event.id);
      const fullReason = event.kind === 'reject' ? event.reason ?? game.lastProtocolFeedback?.reason : undefined;
      const reason = fullReason?.startsWith('本轮没有形成行为预测') ? '预测不足：U场内同类行动至少3次、占比60%，等锁定再变招。' : fullReason;
      el('impact-message').title = fullReason ?? '';
      text('impact-message', `${labels[event.kind]}${reason ? `：${reason}` : event.kind === 'verdict' ? ` +${event.damage ?? 0}` : event.damage ? ` · ${event.damage}` : ''}`);
      el('impact-message').dataset.kind = event.kind; impactUntil = game.elapsed + (event.kind === 'proof' ? .9 : event.kind === 'reject' ? 2.4 : .65);
      if (!reduced && (event.kind === 'proof' || event.kind === 'verdict' && (event.damage ?? 0) > 0)) {
        hitStopUntil = Math.max(hitStopUntil, performance.now() + (event.kind === 'proof' ? 52 : 42)); accumulator = 0;
      }
    }
    const oldestEventId = game.protocolEvents[0]?.id;
    if (oldestEventId !== undefined) for (const id of playedProtocolEventIds) if (id < oldestEventId) playedProtocolEventIds.delete(id);
    const contactAccentMs = reduced ? 0 : recentEvents.reduce((longest, event) => Math.max(longest, impactFreezeMs(event)), 0);
    if (contactAccentMs > 0) {
      hitStopUntil = Math.max(hitStopUntil, performance.now() + contactAccentMs); accumulator = 0;
    }
  }
  if (game.stage !== previousStage) { clearInput(); previousStage = game.stage; gameAudio.play('ui'); updateUi(); }
  if (game.result) {
    if (game.campaign && game.result === 'win') {
      if (!victoryPresentationUntil) { victoryPresentationUntil = performance.now() + 1200; clearInput(); document.querySelector('.learning-shell')!.classList.add('victory-presentation'); text('victory-prompt', '终局收镜 · 轻触或按任意键继续'); el('victory-prompt').classList.remove('hidden'); }
    } else finish();
  }
}
function updateUi() {
  const duel = game.playMode === 'duel';
  const campaign = game.campaign;
  const policyLabels = duel ? DUEL_POLICIES : COUNTERS;
  const shell = document.querySelector<HTMLElement>('.learning-shell')!;
  shell.dataset.screen = screen; shell.dataset.campaign = String(campaign);
  presentationUi?.sync(game, { screen, paused });
  document.querySelector('.panel-heading h2')!.textContent = campaign ? '从行为预测到反制更新' : '一次尝试，怎样影响下一次';
  document.querySelector('.experience-panel h3')!.textContent = campaign ? '主线取证里的实际行为' : '训练中接触的玩家行为';
  text('update-mode', campaign ? 'ORACLE 使用表格型 Q-learning；每次已执行反制后按真实结果更新' : game.isTesting ? '测试只观察表现，训练样本与Q值均保持冻结' : '每次更新都来自已发生的实际行动结果');
  el('campaign-brief').classList.toggle('hidden', !campaign);
  el('campaign-brief').classList.toggle('in-play', screen === 'play');
  el('menu-portrait').classList.toggle('hidden', screen !== 'menu' || !portraitsVisible);
  document.querySelector('.stage-route')!.classList.toggle('hidden', duel);
  document.querySelector('.comparison')!.classList.toggle('hidden', duel);
  button('start-learning').classList.toggle('hidden', screen !== 'menu');
  updateModelEntryUi();
  button('demo').classList.toggle('hidden', duel);
  el('boss-health').classList.toggle('hidden', !duel);
  el('boss-health-fill').style.width = `${Math.max(0, game.bossHp / game.maxBossHp * 100)}%`;
  text('boss-health-label', `${campaign ? '先知裁决护盾' : '模拟壳'} ${Math.max(0, game.bossHp)} / ${game.maxBossHp}`);
  el('boss-daze').style.width = `${game.bossStaggerTime > 0 ? 100 : game.bossDaze}%`;
  text('boss-daze-label', game.bossStaggerTime > 0 ? `失衡 ${game.bossStaggerTime.toFixed(1)}s · H派生` : `失衡积累 ${Math.floor(game.bossDaze)} / 100`);
  text('dodge-reserves', duel ? `闪避 ${game.dodgeCharges}/2${game.dodgeCharges < 2 ? ` · 恢复 ${game.dodgeRecharge.toFixed(1)}s` : ''}` : '极限闪避与反击可在自由对抗中体验');
  el('impact-message').classList.toggle('hidden', screen !== 'play' || impactUntil <= game.elapsed);
  text('graphics', campaign ? '第三人称3D · 不可泛化主线' : duel ? '第三人称3D · 自由对抗 · 本地强化学习' : '第三人称3D · 本地学习实验');
  const modelStatus = view?.diagnostics().modelStatus;
  const modelsLoaded = modelStatus?.zero === 'model' && modelStatus?.oracle === 'model';
  const modelNote = proxyCharactersEnabled ? '当前为开发动作代理模式。' : modelsLoaded ? '人物使用ZERO / ORACLE正式战斗模型。' : modelStatus?.zero === 'failed' || modelStatus?.oracle === 'failed' ? '人物模型加载失败，请重新加载重试。' : '人物模型载入中。';
  document.querySelector('.asset-note')!.textContent = `${campaign ? '按实际记录诱发先知承诺，再在锁定后改变行动。' : duel ? '自由对抗不自动回血，全部行动由你控制。' : '学习实验的护盾每阶段恢复。'}${modelNote}`;
  const activeIndex = STAGES.indexOf(game.stage as typeof STAGES[number]);
  STAGES.forEach((stage, i) => { const route = el(`route-${stage}`); route.classList.toggle('active', screen !== 'menu' && game.stage === stage); route.classList.toggle('complete', game.stage === 'complete' || (activeIndex >= 0 && i < activeIndex)); el(`progress-${stage}`).style.width = `${game.stage === 'complete' || (activeIndex >= 0 && i < activeIndex) ? 100 : game.stage === stage && screen !== 'menu' ? game.stageElapsed / game.stageDuration * 100 : 0}%`; });
  el('stage-title').textContent = screen === 'menu' ? campaign ? '不可泛化的证人' : '先训练，再观察泛化' : TITLES[game.stage]; el('instruction').textContent = screen === 'menu' ? campaign ? '第零号裁决庭：在U录痕场中留下至少3条同类有效行为，让先知形成可读预测。' : '保留相同的陌生测试，比较两种训练经历的影响。' : INSTRUCTIONS[game.stage];
  if (campaign) {
    const goals = {
      imprint: ['第零号裁决庭 · 录痕', '进入U录痕场，让至少3条真实的同类行为留下证据。'],
      contradict: ['第零号裁决庭 · 推翻预测', '等先知真正锁定预测；改变真实行动，让已承诺的整套反制零伤落空，取得反证凭证。O可遮蔽新观测，但不要求离开锁区。'],
      revoke: ['第零号裁决庭 · 撤销判决', '反证本身只取得凭证，不会直接撤层。先降到下一护盾门槛，再用P/I命中并消费合格凭证撤销该层；三层权限齐备后击破裁决核心。'],
      escape: ['第零号裁决庭 · 离开', '授权已齐，裁决核心停机。沿亮起的引导线穿过出口。'],
      complete: ['主线完成', '零已撤销终止判决，夺回下一步行动的选择权。'],
    } as const;
    const [title, objective] = goals[game.storyPhase]; text('stage-title', title); text('instruction', objective);
  } else if (duel) { text('stage-title', '自由对抗 · 背叛算法'); text('instruction', '观察扇区、直线和落点预警；临近命中时K闪避，成功后新按J反击。红色招式不可振刀，二连击需分别应对。'); }
  el('stage-clock').textContent = Math.max(0, game.stageRemaining).toFixed(1); el('stage-badge').textContent = screen === 'menu' ? '准备开始' : game.isTesting ? '策略冻结 / 自动回放' : game.stage === 'complete' ? '已完成' : '玩家互动 / 正在学习';
  el('stamina').style.width = `${game.stamina / CONFIG.MAX_STAMINA * 100}%`; el('energy').textContent = `体力 ${Math.floor(game.stamina)} · 实验护盾 ${game.hp}`; el('update-count').textContent = `${game.learner.updates} 次策略更新`;
  el('freeze-chip').textContent = game.isTesting ? '冻结中 · Q值不会更新' : game.stage === 'complete' ? '学习完成' : '训练中 · Q值更新开启'; el('freeze-chip').classList.toggle('frozen', game.isTesting); el('replay-banner').classList.toggle('hidden', !game.isTesting || screen === 'menu');
  el('freeze-chip').classList.toggle('duel-cue', duel);
  if (duel) {
    const next = game.enemyFrame?.nextHit, plan = game.enemyFrame?.plan;
    const storyLabels = { imprint: '录痕', contradict: '反证', revoke: '撤权', escape: '离场', complete: '完成' } as const;
    text('stage-badge', campaign ? `主线 · ${storyLabels[game.storyPhase]}` : game.result ? '对抗结束' : '全程实战 / ORACLE 正在学习');
    const currentLock = campaign && !!game.campaignPrediction && !!next && !!plan;
    const predictionPrefix = currentLock ? `预测${LABELS[game.campaignPrediction!.action]} ${Math.round(game.campaignPrediction!.confidence * 100)}% · ` : '';
    const coreStopped = campaign && game.protocol.authorizations >= 3 && game.bossHp <= 0;
    const coreCue = coreStopped
      ? game.exitPassable ? '出口已开启 · 前往场地后方中央' : '核心停机 · 等待出口开启'
      : campaign && game.protocol.authorizations >= 3 && game.bossHp > 0 ? '三权齐备 · 击破裁决核心' : null;
    text('freeze-chip', coreStopped ? coreCue! : game.bossStaggerTime > 0 ? `失衡破绽 · ${game.bossStaggerTime.toFixed(1)}s` : next && plan ? `${predictionPrefix}${plan.label} · 第${next.index + 1}/${plan.hits.length}击\n${Math.max(0, (next.time - game.tick) / 60).toFixed(1)}s · ${next.parryable ? '可振刀 / 闪避' : '不可振刀 · 闪避或离开范围'}` : game.phase === 'recover' ? '招式已结算 · 反击/重整机会' : coreCue ?? '逼近 / 观察你的习惯');
    el('freeze-chip').dataset.threat = next?.parryable === false ? 'red' : 'amber';
  }
  button('pause').textContent = pausedForReview ? '返回战斗' : paused ? '继续' : '暂停'; button('demo').disabled = !game.isTraining || screen !== 'play' || paused; button('demo').textContent = `托管训练：${game.demoTraining ? '开启' : '关闭'}`; button('demo').setAttribute('aria-pressed', String(game.demoTraining));
  document.querySelectorAll<HTMLButtonElement>('.touch-controls button,.skill-controls button').forEach(control => { control.disabled = !game.isTraining || screen !== 'play' || paused || (control.hasAttribute('data-campaign-only') && !campaign); });
  document.querySelectorAll<HTMLElement>('[data-campaign-only]').forEach(node => node.classList.toggle('hidden', !campaign));
  text('move-label', game.chargingHeavy ? `蓄力 ${Math.floor(game.heavyChargeLevel * 100)}% · 松开H释放` : `${game.moveName} · ${{ idle: '就绪', startup: '起手', active: '出招', recovery: '收势' }[game.movePhase]}`);
  el('combat-energy').style.width = `${game.energy}%`;
  text('combat-energy-text', `大技能量 ${Math.floor(game.energy)}/100`);
  text('skill-cooldown', campaign ? `U录痕 ${game.skillCd > 0 ? game.skillCd.toFixed(1) + 's' : '就绪'} · O断链 ${game.frostCd > 0 ? game.frostCd.toFixed(1) + 's' : '就绪'}` : game.skillCd > 0 ? `小技能 ${game.skillCd.toFixed(1)}s` : '小技能就绪');
  if (campaign) {
    const proofCount = game.protocol.proofs.length, evidence = game.protocol.evidence;
    const evidenceCount = evidence.length, prediction = game.campaignPrediction;
    const dominant = Math.max(...ACTIONS.map(action => evidence.filter(fact => fact.action === action).length));
    const earliestProof = game.protocol.proofs[0];
    const proofExpiry = earliestProof ? Math.max(1, Math.ceil((earliestProof.expiresAt - game.tick) / 60)) : null;
    const currentLayerProof = game.protocol.proofs.find(proof => proof.authorizationTarget === game.protocol.authorizations + 1);
    const currentLayerProofExpiry = currentLayerProof ? Math.max(1, Math.ceil((currentLayerProof.expiresAt - game.tick) / 60)) : null;
    const earliestEvidence = evidence[0];
    const evidenceExpiry = earliestEvidence ? Math.max(1, Math.ceil(12 - (game.tick - earliestEvidence.tick) / 60)) : null;
    const activeRecordFields = game.protocol.fields.filter(field => field.owner === 'player' && field.kind === 'record' && field.createdAt <= game.tick && field.expiresAt > game.tick);
    const inRecordField = activeRecordFields.some(field => Math.hypot(field.x - game.playerPosition.x, field.z - game.playerPosition.z) <= field.radius);
    const liveLock = !!(prediction && game.enemyFrame?.nextHit && game.enemyFrame.plan);
    const usedRecordField = game.protocolEvents.some(event => event.kind === 'record');
    const fieldHint = () => activeRecordFields.length
      ? inRecordField ? `圈内按住L · 同类${dominant}/3` : '回到青色录痕圈'
      : game.moveId === 'skill' ? '等U展开'
      : game.skillCd > 0 ? `U冷却${Math.ceil(game.skillCd)}s`
      : usedRecordField || game.combatActionCounts.skill > 0 ? '按U重开录痕场' : '按U展开录痕场';
    let targetText = '', targetState = '', targetHint = '';
    if (game.protocol.authorizations >= 3 && game.bossHp > 0) {
      targetText = proofCount > 0 ? '三权齐备 · 击破核心 · 凭证仅加伤' : '三权齐备 · 击破裁决核心';
      targetState = 'core-fight';
      targetHint = `三项授权已收齐；继续攻击裁决核心（${game.bossHp}/${game.maxBossHp}）。现有凭证只增加伤害，不再撤销锁芯。`;
    } else if (game.protocol.authorizations >= 3 && game.bossHp <= 0 && game.result !== 'win') {
      if (game.exitPassable) { targetText = '沿亮线走入中央出口'; targetState = 'escape'; targetHint = '裁决核心已停机，中央出口已开启；沿地面亮线走出裁决庭。'; }
      else { targetText = '核心停机 · 等出口开启'; targetState = 'exit-wait'; targetHint = '裁决核心已停机；等待中央出口开启后，再沿地面亮线走出去。'; }
    } else if (game.storyPhase === 'imprint') {
      targetText = fieldHint();
      targetState = activeRecordFields.length ? inRecordField ? 'recording' : 'outside' : game.moveId === 'skill' ? 'casting' : game.skillCd > 0 ? 'cooldown' : usedRecordField || game.combatActionCounts.skill > 0 ? 'reopen' : 'first-use';
      targetHint = activeRecordFields.length ? inRecordField ? '站在青色录痕圈内按住L，重复同一种真实行动3次。' : '录痕场已经展开；回到青色圆圈内再记录行动。' : game.moveId === 'skill' ? 'U的录痕动作仍在展开，等场地出现后再进圈记录。' : game.skillCd > 0 ? `录痕场尚未出现；U冷却约${Math.ceil(game.skillCd)}秒。` : usedRecordField || game.combatActionCounts.skill > 0 ? '录痕场已结束或没有成功展开；按U重新展开。' : '先按U展开录痕场。场地出现后，进圈按住L记录同类行动3次。';
    } else if ((game.storyPhase === 'contradict' || game.storyPhase === 'revoke') && proofCount > 0) {
      const expiry = `${currentLayerProofExpiry ?? proofExpiry}s`;
      const aboveGate = game.bossHp > game.nextAuthorizationHp;
      if (currentLayerProof && !aboveGate) {
        targetText = `凭证${expiry} · 靠近P命中回写`;
        targetState = 'proof-ready';
        targetHint = `当前锁芯凭证仍有效${expiry}；靠近先知按P并实际命中，才会消费凭证回写当前锁芯。`;
      } else if (aboveGate) {
        targetText = `凭证${expiry} · 先削至≤${game.nextAuthorizationHp}再取证`;
        targetState = 'proof-gate';
        targetHint = `现有凭证${expiry}可用于伤害，但没有当前锁芯的回写资格。先把先知护盾降到${game.nextAuthorizationHp}或以下，再取得新的反证凭证。`;
      } else {
        targetText = `凭证${expiry}仅伤害 · 再取权证`;
        targetState = 'proof-expired-gate';
        targetHint = `当前有凭证但没有针对第${game.protocol.authorizations + 1}层锁芯的回写资格；命中可造成伤害，不能撤层。等下一次锁定后改变行动取得当前层凭证。`;
      }
    } else if (game.storyPhase === 'contradict') {
      if (liveLock) { targetText = '锁定已出 · 换行动避开整套'; targetState = 'locked'; targetHint = `预测已锁定为${LABELS[prediction!.action]}；改变行动，并让整套反制执行完且零伤落空。`; }
      else if (dominant < 3) { targetText = fieldHint(); targetState = activeRecordFields.length ? inRecordField ? 'recording' : 'outside' : game.moveId === 'skill' ? 'casting' : game.skillCd > 0 ? 'cooldown' : 'reopen'; targetHint = activeRecordFields.length ? inRecordField ? `继续在圈内重复同类行动；当前${dominant}/3。` : '回到青色录痕圈内补足同类行动记录。' : game.moveId === 'skill' ? 'U的录痕动作仍在展开，等场地出现后再进圈记录。' : game.skillCd > 0 ? `同类有效记录不足3条；U冷却约${Math.ceil(game.skillCd)}秒。` : '回U录痕场，在圈内重复同一种真实行动，补足3条有效记录。'; }
      else { targetText = '等锁定，再换行动避开整套'; targetState = 'awaiting-lock'; targetHint = '同类样本已够；等先知实际锁定预测，再改变行动并让整套反制执行完且零伤落空。'; }
    } else if (game.storyPhase === 'revoke') {
      targetText = activeRecordFields.length && !inRecordField ? '回到青色录痕圈' : '再等锁定，换行动取得凭证';
      targetState = activeRecordFields.length && !inRecordField ? 'outside' : 'awaiting-proof';
      targetHint = activeRecordFields.length && !inRecordField ? '回到青色录痕圈内继续取证。' : '等先知锁定预测后改变行动，并让整套反制执行完且零伤落空，取得可回写凭证。';
    } else if (game.storyPhase === 'escape') {
      targetText = '沿亮线走入中央出口'; targetState = 'escape'; targetHint = '击破裁决核心后，沿地面亮线走到场地后方中央出口。';
    } else {
      targetText = '主线完成'; targetState = 'complete'; targetHint = '判决已撤销，零已走出裁决庭。';
    }
    text('protocol-target', targetText);
    el('protocol-target').dataset.state = targetState;
    el('protocol-target').title = targetHint;
    const shortCounts = game.protocol.authorizations >= 3
      ? `核心 ${game.bossHp}/${game.maxBossHp} · 权限 3/3`
      : game.storyPhase === 'revoke'
      ? `凭证${proofCount}${proofCount ? `·${proofExpiry}s` : ''} · 权${game.protocol.authorizations}/3 · ≤${game.nextAuthorizationHp}`
      : game.storyPhase === 'escape' ? `核心${game.bossHp} · 权限${game.protocol.authorizations}/3`
      : proofCount ? `凭证${proofCount}·${proofExpiry}s · 权${game.protocol.authorizations}/3 · ≤${game.nextAuthorizationHp}` : `同类${dominant}/3 · 凭证0`;
    text('protocol-counts', shortCounts);
    const layerStatus = game.protocol.authorizations >= 3 ? '三锁芯已撤销；现有凭证仅用于伤害' : `下一锁芯门槛≤${game.nextAuthorizationHp}`;
    el('protocol-counts').title = `同类有效记录 ${dominant}/3 · 记录总数 ${evidenceCount}/12 · 凭证 ${proofCount}/3${proofExpiry ? `（最早${proofExpiry}s）` : ''} · 当前层可回写凭证 ${currentLayerProofExpiry ? `${currentLayerProofExpiry}s` : '无'} · 授权 ${game.protocol.authorizations}/3 · ${layerStatus} · 记录时限12s / 凭证时限15s`;
    text('protocol-prediction', liveLock ? `锁定预测 · ${LABELS[prediction.action]} ${Math.round(prediction.confidence * 100)}%` : '预测 · 等待先知锁定');
    el('protocol-prediction').title = liveLock ? `预测 ${LABELS[prediction.action]} · ${Math.round(prediction.confidence * 100)}% · ${prediction.samples}条记录` : `等待承诺 · 记录场 ${game.protocol.fields.filter(field => field.kind === 'record').length} / 断链场 ${game.protocol.fields.filter(field => field.kind === 'veil').length}`;
    text('protocol-gate', game.protocol.authorizations >= 3
      ? game.bossHp > 0 ? `三锁芯已撤销 · 凭证仅用于伤害 · 核心 ${game.bossHp}/${game.maxBossHp}` : game.exitPassable ? '三锁芯已撤销 · 核心停机 · 出口已开启' : '三锁芯已撤销 · 核心停机 · 等出口开启'
      : `授权 ${game.protocol.authorizations}/3 · 下一锁芯 ≤ ${game.nextAuthorizationHp}护盾 · 证据 ${evidenceExpiry ?? '—'}${evidenceExpiry ? 's' : ''}`);
    const qUpdate = game.lastUpdate;
    text('protocol-update', qUpdate ? `Q更新 ${policyLabels[qUpdate.action]} ${signed(qUpdate.oldQ)}→${signed(qUpdate.newQ)}` : 'Q更新 · 等待真实反馈');
    const cooldownLabel = (seconds: number) => seconds > 0 ? `冷${Math.ceil(seconds)}s` : '就绪';
    setSkillBadge('heavy', game.chargingHeavy ? `蓄${Math.floor(game.heavyChargeLevel * 100)}%` : game.bossStaggerTime > 0 ? '断解' : '长按', game.chargingHeavy ? `正在蓄力${Math.floor(game.heavyChargeLevel * 100)}%，松开H出招；蓄满后伤害最高` : game.bossStaggerTime > 0 ? '先知失衡，可以按住H蓄力后释放断解派生' : '按住H蓄力，松开释放重击', true);
    setSkillBadge('skill', cooldownLabel(game.skillCd), `U录痕场：${game.skillCd > 0 ? `冷却${game.skillCd.toFixed(1)}秒` : '可展开'}`, game.skillCd <= 0);
    setSkillBadge('frost', cooldownLabel(game.frostCd), `O断链场：${game.frostCd > 0 ? `冷却${game.frostCd.toFixed(1)}秒` : '可展开'}；遮蔽行为类别，不遮蔽位置`, game.frostCd <= 0);
    setSkillBadge('thermal', game.thermalCd > 0 ? cooldownLabel(game.thermalCd) : proofCount ? `凭${proofCount}` : '缺证', `P反证：${proofCount}张凭证；命中才会消费凭证${game.thermalCd > 0 ? `，技能冷却${game.thermalCd.toFixed(1)}秒` : ''}`, game.thermalCd <= 0 && proofCount > 0);
    setSkillBadge('ultimate', game.energy >= 100 ? '可用' : `能${Math.floor(game.energy)}%`, `I终式：需要100能量；${Math.floor(game.energy)}/100${proofCount ? `能消费最多${Math.min(3, proofCount)}张凭证` : '命中造成伤害'}`, game.energy >= 100);
    text('combat-energy-text', `I能量 ${Math.floor(game.energy)}/100 · P凭证 ${proofCount}`);
    text('combo-route', proofCount ? '反证是凭证 · P/I命中消费合格凭证撤层' : 'U记录同类行动 · O遮蔽新观测 · 等待冻结预测');
    text('manual-attacks', 'J→J→J：三段连击；J→H：突刺；J→J→H：横扫；按住H后释放：蓄力重击。');
    text('manual-routes', 'U录痕：在记录场内保存真实行为；O断链：遮蔽行为类别，但先知仍可见位置；真实值仍保留，审计场覆盖会揭露，断链不是隐身。预测锁定后改变真实行动，并让已承诺的整套反制执行且零伤落空，取得反证凭证；可以移动躲避，无需离开危险区。');
    text('manual-mode', '一次成功反证只产生凭证，不自动撤层；每张凭证有效15秒。P命中消费1张，I命中可消费最多3张。达到当前锁芯门槛后，用P/I命中并消费合格凭证才撤层。取得3项授权、击破裁决核心后，走向场地后方中央出口。输入被拒绝、锁定前变招、受伤或反制计划未执行完都不会给凭证。');
    text('campaign-keys', 'U记录 / O断链 / P反证 / I终式');
    text('combat-state', prediction && game.enemyFrame?.nextHit && game.enemyFrame.plan ? `承诺已锁定：${LABELS[prediction.action]} · 改变真实行动，让已执行反制零伤落空。` : game.message);
    const acts = [
      ['act-evidence', game.storyPhase !== 'imprint', game.storyPhase === 'imprint'],
      ['act-proof', game.protocolEvents.some(event => event.kind === 'verdict'), game.storyPhase === 'contradict'],
      ['act-verdict', game.result === 'win', game.storyPhase === 'revoke' || game.storyPhase === 'escape'],
    ] as const;
    for (const [id, complete, active] of acts) { el(id).classList.toggle('complete', complete); el(id).classList.toggle('active', !complete && active); }
    const counts = ACTIONS.map(action => ({ action, count: evidence.filter(fact => fact.action === action).length })).sort((a, b) => b.count - a.count);
    const mostCommon = counts[0];
    text('chain-observation', evidence.length ? `${evidence.length}条当前真实样本 · ${LABELS[mostCommon.action]} ${mostCommon.count}/${evidence.length}` : '等待U场内的真实佯攻、攻击或移动记录');
    text('chain-prediction', prediction ? `预计${LABELS[prediction.action]} · 记录占比 ${Math.round(prediction.confidence * 100)}% · ${prediction.samples}条` : '至少3条可观测样本，主类占比达到60%');
    const decision = game.lastDecision, update = game.lastUpdate;
    text('chain-choice', decision ? `${policyLabels[decision.action]} · ${decision.exploring ? '探索' : '利用估值'} · ${describeState(decision.state)}` : '等待Q-learning选择反制');
    text('chain-update', update ? `${game.learner.updates}次更新 · 实际奖励 ${signed(update.reward)} · Q ${signed(update.oldQ)} → ${signed(update.newQ)}` : `${game.learner.updates}次更新 · 等待已执行反制的真实反馈`);
    const cue = el('story-cue');
    cue.classList.toggle('hidden', screen !== 'play' || game.elapsed >= storyCueUntil || !cue.textContent);
    el('story-avatar').classList.toggle('hidden', !portraitsVisible);
    el('stage-clock').nextElementSibling!.textContent = '复核剩余秒数';
  } else {
    el('story-cue').classList.add('hidden');
    el('stage-clock').nextElementSibling!.textContent = '本段剩余秒数';
    text('combat-energy-text', `大技能量 ${Math.floor(game.energy)}/100`);
    text('combo-route', game.dodgeCounterWindow > 0 ? `极限闪避！新按J反击 · ${game.dodgeCounterWindow.toFixed(1)}s` : game.bossStaggerTime > 0 ? '先知失衡 → H断解派生' : game.counterWindow > 0 ? '振刀成功 → J反击' : game.guardCounterWindow > 0 ? '格挡成功 → J/H反击' : game.dodgeTime > 0 ? '普通闪避中 → 新按J冲刺攻击' : game.dodgeFollowWindow > 0 ? '普通闪避后 → J追击（非反击）' : game.skillFollowWindow > 0 ? '小技能后 → J追击' : game.branchWindow > 0 ? `连段 ${game.comboStep} → J/H派生` : 'J连击 · H轻重派生');
    text('manual-attacks', 'J→J→J：三段连击；J→H：突刺；J→J→H：横扫；按住H后释放：蓄力重击。');
    text('manual-routes', '普通K闪避中→新按J：冲刺攻击；临近敌人命中完成极限闪避→新按J：闪避反击；F成功振刀→J：反击；G格挡成功→J/H：防守反击；U小技能→J：技能追击；I消耗满格能量释放大技能。');
    text('manual-mode', '敌人失衡后可接H断解派生。自由对抗有两次闪避储备，空闪不会奖励反击。连段需要在收势窗口衔接。F仅在短时窗口内抵挡即将命中的反制，G持续消耗体力。冻结回放期间动作输入暂停参与测试。');
    text('campaign-keys', 'U O P I主线协议技能');
    text('combat-state', screen === 'menu' ? '训练可亲自操作，也可使用明确标注的托管示范。' : game.isTesting ? '固定陌生情境回放中，玩家输入暂不参与。' : `${{ observe: '观察情境', warning: '反制已锁定', strike: '执行反制', recover: '观察实际结果' }[game.phase]} · ${Math.max(0, game.phaseTime).toFixed(1)}s${game.demoTraining ? ' · 由示范策略操作零' : ''}`);
  }
  el('campaign-keys').classList.toggle('hidden', !campaign);
  text('session-mark', campaign ? '03' : '150'); text('session-label', campaign ? '阶段 · 主线' : '秒 · 四段体验');
  if (!campaign) {
    const windows = game.dodgeCounterWindow > 0 ? `极限闪避！新按J反击 · ${game.dodgeCounterWindow.toFixed(1)}s` : game.bossStaggerTime > 0 ? '先知失衡 → H断解派生' : game.counterWindow > 0 ? '振刀成功 → J反击' : game.guardCounterWindow > 0 ? '格挡成功 → J/H反击' : game.dodgeTime > 0 ? '普通闪避中 → 新按J冲刺攻击' : game.dodgeFollowWindow > 0 ? '普通闪避后 → J追击（非反击）' : game.skillFollowWindow > 0 ? '小技能后 → J追击' : game.branchWindow > 0 ? `连段 ${game.comboStep} → J/H派生` : 'J连击 · H轻重派生';
    text('combo-route', windows);
  }
  text('defense-label', game.guarding ? '防守中 · 持续消耗体力' : game.parryWindow > 0 ? '振刀窗口开启' : `防御反馈：${{ none: '等待交锋', hit: '受到命中', guard: '成功格挡', parry: '成功振刀', dodge: '闪避成功' }[game.lastDefense]}`);
  const touchDodge = document.querySelector<HTMLButtonElement>('.touch-actions button[data-action="dodge"]');
  if (touchDodge) { const reserves = duel ? `${game.dodgeCharges}/2` : game.dodgeCd > 0 ? `冷${Math.ceil(game.dodgeCd)}s` : '就绪'; const badge = touchDodge.querySelector<HTMLElement>('.touch-state'); if (badge) badge.textContent = reserves; touchDodge.title = `闪避：${duel ? `${game.dodgeCharges}/2次充能` : `冷却${game.dodgeCd.toFixed(1)}秒`}，可避开攻击范围`; touchDodge.setAttribute('aria-label', `闪避，${touchDodge.title}`); }
  const phaseLabels = { observe: '观察情境', warning: '反制已锁定', strike: '执行反制', recover: '观察实际结果' };
  if (!campaign) el('combat-state').textContent = screen === 'menu' ? '训练可亲自操作，也可使用明确标注的托管示范。' : game.isTesting ? '固定陌生情境回放中，玩家输入暂不参与。' : `${phaseLabels[game.phase]} · ${Math.max(0, game.phaseTime).toFixed(1)}s${game.demoTraining ? ' · 由示范策略操作零' : ''}`;
  const decision = game.lastDecision, update = game.lastUpdate;
  const testEvent = game.isTesting ? game.testLog.filter(event => event.stage === game.stage).at(-1) : null;
  text('event-attempt', testEvent ? `在“${describeState(testEvent.state)}”情境，尝试${policyLabels[testEvent.action]}。` : game.isTesting ? '冻结策略正在固定陌生情境中尝试反制。' : update ? `在“${describeState(update.state)}”情境，尝试${policyLabels[update.action]}。` : decision ? `在“${describeState(decision.state)}”情境，尝试${policyLabels[decision.action]}。` : 'ORACLE 尚未选择反制。');
  text('event-reward', game.isTesting ? testEvent ? `${testEvent.hit ? '反制命中' : '反制落空'}：仅计入测试结果，不参与学习。` : '等待固定回放中的实际结果。' : update ? `实际奖励 ${signed(update.reward)}${update.reward > 0 ? '：这次选择得到正向反馈。' : update.reward < 0 ? '：这次选择得到负向反馈。' : '：本次反馈为零。'}` : '等待行动产生实际结果。');
  text('event-change', game.isTesting ? 'Q表冻结，策略不因测试反馈改变。' : update ? `“${policyLabels[update.action]}”的Q值 ${signed(update.oldQ)} → ${signed(update.newQ)}` : '有奖励反馈后，才更新对应Q值。');
  el('update-mode').textContent = campaign ? '表格型 Q-learning · 反制结果触发真实更新' : game.isTesting ? '测试只观察表现，训练样本与Q值均保持冻结' : '每次更新都来自已发生的实际行动结果';
  if (update && update.step !== previousUpdate) { previousUpdate = update.step; el('feedback-chain').classList.remove('new-feedback'); void el('feedback-chain').offsetWidth; el('feedback-chain').classList.add('new-feedback'); }
  el('q-state').textContent = decision ? describeState(decision.state) : '尚未观察情境';
  const currentValues = decision ? game.learner.rows().find(row => row.state === decision.state)?.values ?? decision.values : null;
  ACTIONS.forEach(action => { el(`q-${action}`).textContent = signed(currentValues?.[action] ?? 0); el(`q-row-${action}`).querySelector('span')!.textContent = policyLabels[action]; el(`q-row-${action}`).classList.toggle('chosen', decision?.action === action); });
  el('decision-note').textContent = decision ? `${game.isTesting ? '测试使用冻结策略' : decision.exploring ? '这次在探索：尝试其他选择' : '这次在利用：选择估计回报较高的行动'}。Q值不是概率。` : 'Q值表示估计的长期回报，不是概率，也不是“正确率”。';
  const campaignFacts = campaign ? game.protocol.evidence : [];
  const total = campaign ? campaignFacts.length : Object.values(game.trainingCounts).reduce((a, b) => a + b, 0);
  el('coverage').textContent = campaign ? `取证窗 ${total}/12 · 最近12秒` : `累计 ${total} 次 · ${Object.keys(game.stateCounts).length} 种情境`;
  el('formula-parameters').textContent = `α = ${game.learner.alpha}，控制每次更新幅度；γ = ${game.learner.gamma}，决定未来回报的权重。训练探索率 ε = ${game.learner.epsilon}；两段测试关闭探索和Q更新。`;
  ACTIONS.forEach(action => { const count = campaign ? campaignFacts.filter(fact => fact.action === action).length : game.trainingCounts[action]; el(`count-${action}`).textContent = String(count); el(`distribution-${action}`).style.width = `${total ? count / total * 100 : 0}%`; });
  const before = game.report.before, after = game.report.after;
  for (const [name, score] of [['before', before], ['after', after]] as const) { el(`${name}-rate`).textContent = score ? `${(score.successRate * 100).toFixed(0)}%` : '—'; el(`${name}-count`).textContent = score ? `命中 ${score.hits} / ${score.attempts} 次` : name === 'before' ? '等待第一次测试' : '等待第二次测试'; }
  el('comparison-message').textContent = after ? game.summary : before ? '第一次测试已完成。接下来增加训练经历的多样性，再放进同样的陌生情境。' : '两次测试使用相同回放与种子，且不更新Q值；先完成第一段训练。';
}
function frame(now: number) {
  const delta = Math.max(0, (now - last) / 1000); last = now;
  if (delta > .5 && screen === 'play' && !paused && !manualClock) { pause(true); el('overlay-description').textContent = '页面刚才停顿较久，实验已暂停。准备好了就继续。'; }
  const hitStop = selectedMode === 'duel' && !reduced && now < hitStopUntil;
  if (!hitStop) accumulator += screen === 'play' && !paused ? Math.min(delta, .5) : 0;
  while (accumulator >= STEP && !hitStop && now >= hitStopUntil) { if (screen === 'play' && !paused && !manualClock) step(input()); accumulator = Math.max(0, accumulator - STEP); }
  if (victoryPresentationUntil > 0 && now >= victoryPresentationUntil) finish();
  view?.render(game, screen === 'menu', reduced, paused);
  const audioScene: AudioScene = screen === 'menu' ? 'menu' : screen === 'summary' || screen === 'play' && game.result === 'win' ? game.result === 'win' ? 'victory' : 'defeat' : game.campaign && game.bossHp <= 0 ? 'core-break' : 'combat';
  syncGameAudio(gameAudio, { scene: audioScene, tick: game.tick, paused: screen === 'play' && paused, hp: game.hp, bossHp: game.bossHp, maxBossHp: game.maxBossHp, dodgeCount: game.combatActionCounts.dodge, heavyChargeLevel: game.heavyChargeLevel, enemyTelegraph: game.enemyFrame?.nextHit, combatLog: game.combatLog, protocolEvents: game.protocolEvents });
  if (now - lastUi >= 100) { updateUi(); lastUi = now; } requestAnimationFrame(frame);
}
if (import.meta.env.DEV) {
  const snapshot = () => ({ screen, paused, renderer: view?.mode ?? 'unavailable', graphics: view?.diagnostics(), audio: gameAudio.diagnostics(), game: JSON.parse(JSON.stringify(game)) as Record<string, unknown>, rows: game.learner.rows(), heldKeys: [...heldKeys], touches: touches.size });
  const fixtureCampaignUi = (fixture: { authorizations: number; bossHp: number; proof?: 'current' | 'old'; exitOpen?: boolean; completed?: boolean; recordField?: 'inside' | 'outside'; casting?: boolean; samples?: number }) => {
    const previousSound = sound;
    if (sound) { sound = false; updateSound(); }
    start('duel');
    sound = previousSound; updateSound(); manualClock = true;
    game.protocol.authorizations = Math.max(0, Math.min(3, Math.floor(fixture.authorizations)));
    game.bossHp = Math.max(0, Math.min(game.maxBossHp, Math.floor(fixture.bossHp)));
    game.protocol.proofs = fixture.proof ? [{ id: `fixture-${fixture.proof}`, planId: -1, issuedAt: game.tick, expiresAt: game.tick + 900, predictedAction: 'attack', actualAction: 'retreat', authorizationTarget: fixture.proof === 'current' ? game.protocol.authorizations + 1 : null }] : [];
    if (fixture.recordField) {
      game.protocol.createField({ owner: 'player', kind: 'record', x: 0, z: 2, tick: game.tick, radius: 2.8, durationTicks: 480 });
      game.playerPosition = fixture.recordField === 'inside' ? { x: 0, z: 2 } : { x: 0, z: 6 };
      for (let i = 0; i < Math.max(0, Math.min(3, Math.floor(fixture.samples ?? 0))); i++) game.record('attack');
    } else if (fixture.casting) {
      game.moveId = 'skill'; game.movePhase = 'startup'; game.moveElapsed = .1; game.skillCd = ARENA3D_CONFIG.SKILL_COOLDOWN;
    }
    Reflect.set(game, 'coreDefeatedAt', game.bossHp <= 0 ? game.tick - (fixture.exitOpen ? ARENA3D_CONFIG.EXIT_OPEN_TICKS : 0) : null);
    if (fixture.completed) { game.result = 'win'; game.summary = '孤立 UI 夹具：不代表完整通关。'; }
    updateUi();
    const target = el('protocol-target'), counts = el('protocol-counts'), gate = el('protocol-gate');
    return { fixtureOnly: true, storyPhase: game.storyPhase, result: game.result, exitPassable: game.exitPassable, target: target.textContent, targetState: target.dataset.state, counts: counts.textContent, gate: gate.textContent, title: counts.title };
  };
  const api = { snapshot, start, home, pause, fixtureCampaignUi, grounding: () => view?.sampleGrounding(), captureAudio: () => gameAudio.captureStream(), manual: (enabled: boolean) => { manualClock = enabled; accumulator = 0; }, advance: (command: Input3D = { moveX: 0, moveZ: 0 }, frames = 1) => { for (let i = 0; i < Math.min(12000, Math.max(0, frames)); i++) { if (screen !== 'play' || paused) break; step(command); } updateUi(); return snapshot(); }, advanceUsingKeys: (frames = 1) => { for (let i = 0; i < Math.min(12000, Math.max(0, frames)); i++) { if (screen !== 'play' || paused) break; step(input()); } updateUi(); return snapshot(); } };
  Object.defineProperty(window, '__learningTest', { value: api });
}
presentationUi = installGameUi({ start });
const npcDialogue = mountNpcDialogue({
  host: document.querySelector<HTMLElement>('#npc-dialogue-root') ?? document.body,
  getGameState: () => ({ screen, authorizations: game.protocol.authorizations, bossHp: game.bossHp, proofs: game.protocol.proofs.length, elapsed: game.elapsed, result: game.result, ...game.courtRecord }),
  pauseForDialogue: () => {
    const enteredGame = game, enteredScreen = screen, wasPaused = paused, wasReview = pausedForReview;
    clearInput(); accumulator = 0;
    if (screen === 'play') { paused = true; setGameAudioPaused(true); }
    return () => {
      clearInput(); accumulator = 0;
      if (game === enteredGame && screen === enteredScreen && screen === 'play') { paused = wasPaused; pausedForReview = wasReview; setGameAudioPaused(wasPaused); }
    };
  },
  applyAction: (action, decision) => applyCourtAction(game, screen, action, decision),
});
updateEffects(); updateSound(); home(); requestAnimationFrame(frame);
window.addEventListener('pagehide', () => { void gameAudio.dispose(); });

