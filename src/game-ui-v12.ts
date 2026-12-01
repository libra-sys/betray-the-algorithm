import type { Arena3DCombat } from './arena3d-engine';
import zeroAvatar from './assets/portraits/zero-avatar.png';

type MenuMode = 'duel' | 'lesson';
type UiState = { screen: 'menu' | 'play' | 'summary'; paused: boolean };
const icons: Record<string, string> = {
  attack: '<path d="M7 34 33 7l-6 21-20 6ZM12 29l15-16M7 33l-4 5m4-13 8 8"/>',
  heavy: '<path d="m8 5 12 17L34 7 23 34l-5-9-7 10 2-12L8 5Z"/>',
  dodge: '<path d="m5 13 13-6-6 12 16-5-8 18 15-6M4 28l7-3"/>',
  parry: '<path d="m20 3 4 12 13 5-13 4-4 13-5-13L3 20l12-5 5-12Z"/>',
  guard: '<path d="m20 4 13 5v12c0 8-13 16-13 16S7 29 7 21V9L20 4Zm0 5v22"/>',
  skill: '<circle cx="20" cy="20" r="12"/><path d="M20 3v10m0 14v10M3 20h10m14 0h10m-23-6 12 12m0-12L14 26"/>',
  frost: '<path d="m5 8 12 9m6 6 12 9M8 35l9-12m6-6L32 5M5 20h10m10 0h10M20 5v10m0 10v10"/>',
  thermal: '<path d="m6 32 8-23 9 8 11-10-8 25-9-9-11 9Zm8-23 5-5m7 28-5 5"/>',
  ultimate: '<path d="m20 2 4 13 14 5-14 4-4 14-4-14L2 20l14-5 4-13Zm-9 9 18 18m0-18L11 29"/>',
  feint: '<path d="m6 28 11-18 15-3-10 17-16 4Zm12-4 14 10M8 7l5 3m17 12 6 2"/>',
};

/** View-only enhancement of the established controls. No combat input or state
 * is fabricated here; the existing buttons keep their original handlers. */
export function installGameUi(options: { start(mode: MenuMode): void }) {
  const shell = document.querySelector<HTMLElement>('.learning-shell')!;
  shell.classList.add('game-ui-v12');
  const copy = document.querySelector<HTMLElement>('.overlay-copy')!;
  copy.insertAdjacentHTML('afterbegin', `<div class="v12-menu-intro"><div class="v12-logo" aria-label="背叛算法"><strong>背叛算法</strong><span>BETRAY THE ALGORITHM</span></div><nav class="v12-mode-menu" aria-label="游戏模式"><button id="mode-mainline" class="v12-mode selected" aria-pressed="true"><i>01</i><b>主线行动</b><span>第零号裁决庭<br>夺回三份权限，走出审判。</span></button><div id="v12-learning-slot"></div><button class="v12-mode" id="v12-characters" data-open-npc="archivist"><i>03</i><b>角色交流</b><span>倾听承诺，留下记忆。</span></button><button class="v12-mode" id="v12-guide"><i>04</i><b>操作指南</b></button></nav></div>`);
  const learning = document.querySelector<HTMLButtonElement>('#start-learning')!;
  learning.className = 'v12-mode';
  learning.innerHTML = '<i>02</i><b>学习实验</b><span>训练与冻结测试 · 150秒</span>';
  document.querySelector('#v12-learning-slot')!.append(learning);
  const playerHud = document.querySelector<HTMLElement>('.arena-hud>div:first-child')!;
  playerHud.classList.add('v12-player-hud');
  playerHud.insertAdjacentHTML('afterbegin', `<img class="v12-player-avatar" src="${zeroAvatar}" alt="零 ZERO"><div class="v12-health"><span>SHIELD</span><i><b id="v12-hp-fill"></b></i><strong id="v12-hp">120</strong></div>`);
  playerHud.querySelector(':scope>span')!.after(playerHud.querySelector('.v12-health')!);
  document.querySelector('.oracle-counter')!.insertAdjacentHTML('beforeend', '<div class="v12-locks" aria-label="权限回收进度"><i>◈</i><i>◈</i><i>◈</i></div>');
  document.querySelector('.arena-hud')!.insertAdjacentHTML('beforeend', '<div class="v12-timer"><small>REVIEW LIMIT</small><strong id="v12-clock">180</strong></div>');
  const battleMeta = document.querySelector('.battle-meta')!;
  battleMeta.insertAdjacentHTML('beforeend', '<button class="quiet v12-npc-open" data-open-npc="archivist" aria-label="暂停并与角色交流">角色交流</button><button class="quiet v12-guide-open" aria-label="操作指南">操作</button>');
  const dialogueRoot = document.createElement('div'); dialogueRoot.id = 'npc-dialogue-root'; document.body.append(dialogueRoot);
  const guide = document.createElement('dialog'); guide.className = 'v12-guide-dialog'; guide.id = 'v12-guide-dialog';
  guide.innerHTML = '<button class="v12-guide-close" aria-label="关闭指南">×</button><p class="v12-dialog-kicker">FIELD MANUAL / ZERO</p><h2>让它记住，再改变。</h2><ol><li><b>记录习惯</b><span>U 展开录痕，在圈内重复 J 攻击或 L 佯攻至少三次。</span></li><li><b>推翻预测</b><span>等先知锁定预警，改变行动，使整套反制落空。</span></li><li><b>夺回权限</b><span>取得有效凭证后用 P 命中先知并消费凭证回写撤权；三权齐备后击破核心，沿亮线走过出口。</span></li></ol><section class="v12-guide-actions" aria-label="动作说明"><h3>动作与技能</h3><dl><dt>移动</dt><dd>WASD 或左侧方向键；可边移动边蓄力。</dd><dt>J · 连击</dt><dd>按下发动攻击；极限闪避、振刀、格挡成功后，新按 J 反击。</dd><dt>H · 重击</dt><dd>按住蓄力，松开释放。J-H 可突刺，J-J-H 可横扫。</dd><dt>K / 空格 · 闪避</dt><dd>及时闪开攻击；极限闪避后需新按 J 反击。</dd><dt>F · 振刀</dt><dd>只对可振刀的攻击有效；成功后可反击。</dd><dt>G · 防守</dt><dd>按住格挡；格挡成功后可反击。</dd><dt>L · 佯攻</dt><dd>按住制造佯攻；在录痕场内可留下行为样本。</dd><dt>U · 录痕</dt><dd>展开录痕场，在场内重复同类行动。</dd><dt>O · 断链</dt><dd>遮蔽区内新行为类别，位置仍可见；已锁定攻击继续执行。</dd><dt>P · 反证</dt><dd>取得凭证后命中先知，消费有效凭证回写撤权。</dd><dt>I · 终式</dt><dd>消耗能量发动终式。</dd></dl></section><p>右键拖动视角，滚轮缩放。Esc 暂停；打开本指南时战斗会暂停。</p>';
  document.body.append(guide);
  let mode: MenuMode = 'duel', state: UiState = { screen: 'menu', paused: false };
  const main = document.querySelector<HTMLButtonElement>('#mode-mainline')!;
  const start = document.querySelector<HTMLButtonElement>('#start')!;
  const select = (value: MenuMode) => {
    mode = value;
    main.classList.toggle('selected', mode === 'duel'); main.setAttribute('aria-pressed', String(mode === 'duel'));
    learning.classList.toggle('selected', mode === 'lesson'); learning.setAttribute('aria-pressed', String(mode === 'lesson'));
    if (state.screen === 'menu') start.textContent = mode === 'duel' ? '开始行动  ››' : '进入学习实验  ››';
  };
  main.onclick = () => select('duel'); learning.onclick = () => select('lesson');
  // Menu selection owns the first start. The delegated start function performs
  // model readiness checks. In play/summary the main handler owns resume/retry.
  start.addEventListener('click', event => {
    if (state.screen !== 'menu') return;
    event.stopImmediatePropagation(); options.start(mode);
  }, true);
  let guideOwnsPause = false;
  const openGuide = () => {
    if (guide.open || document.querySelector('.npc-dialogue[open]')) return;
    guideOwnsPause = state.screen === 'play' && !state.paused;
    if (guideOwnsPause) (document.querySelector('#pause') as HTMLButtonElement).click();
    guide.showModal();
  };
  const restoreGuidePause = () => {
    if (!guideOwnsPause) return;
    guideOwnsPause = false;
    if (state.screen === 'play' && state.paused) (document.querySelector('#pause') as HTMLButtonElement).click();
  };
  const closeGuide = () => {
    if (guide.open) guide.close();
    restoreGuidePause();
  };
  document.querySelector('#v12-guide')!.addEventListener('click', openGuide);
  document.querySelector('.v12-guide-open')!.addEventListener('click', openGuide);
  guide.querySelector('button')!.onclick = closeGuide;
  guide.addEventListener('click', event => { if (event.target === guide) closeGuide(); });
  guide.addEventListener('cancel', event => { event.preventDefault(); closeGuide(); });
  guide.addEventListener('close', restoreGuidePause);
  guide.addEventListener('keydown', event => { event.stopPropagation(); });
  window.addEventListener('keydown', event => {
    if (state.screen !== 'menu' || guide.open || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || document.querySelector('[data-npc-open="true"]')) return;
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') { event.preventDefault(); select(mode === 'duel' ? 'lesson' : 'duel'); (mode === 'duel' ? main : learning).focus(); }
    if (event.code === 'Enter' && !(event.target instanceof HTMLElement && event.target.closest('button,summary,a'))) { event.preventDefault(); start.click(); }
  });
  for (const control of Array.from(document.querySelectorAll<HTMLButtonElement>('.skill-controls button'))) {
    const action = control.dataset.action ?? '', path = icons[action];
    if (!path) continue;
    const icon = document.createElement('span'); icon.className = 'v12-skill-icon'; icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    control.prepend(icon);
  }
  const skillManual = document.createElement('button');
  skillManual.type = 'button';
  skillManual.className = 'v12-skill-manual';
  skillManual.textContent = '技能说明';
  skillManual.setAttribute('aria-label', '打开操作指南，查看全部动作说明');
  document.querySelector('.skill-controls')!.insertAdjacentElement('afterend', skillManual);
  skillManual.addEventListener('click', openGuide);
  const healthFill = document.querySelector<HTMLElement>('#v12-hp-fill')!, healthText = document.querySelector('#v12-hp')!, clock = document.querySelector('#v12-clock')!;
  const lockEls = Array.from(document.querySelectorAll<HTMLElement>('.v12-locks i'));
  const brief = document.createElement('section');
  brief.className = 'v12-outcome-brief'; brief.setAttribute('aria-live', 'polite');
  copy.querySelector('#overlay-note')!.after(brief);
  return { sync(game: Arena3DCombat, next: UiState) {
    state = next; shell.dataset.uiPaused = String(next.paused);
    if (next.screen !== 'play' && guide.open) { guideOwnsPause = false; guide.close(); }
    if (next.screen === 'menu') select(mode);
    healthFill.style.width = `${Math.max(0, Math.min(1, game.hp / 120)) * 100}%`;
    healthText.textContent = `${Math.max(0, Math.ceil(game.hp))}`;
    clock.textContent = `${Math.ceil(Math.max(0, game.stageRemaining))}`;
    lockEls.forEach((node, i) => { node.classList.toggle('recovered', i < game.protocol.authorizations); node.setAttribute('aria-label', `第${i + 1}份权限${i < game.protocol.authorizations ? '已回收' : '未回收'}`); });
    const energy = Math.max(0, Math.min(100, game.energy));
    document.querySelector<HTMLElement>('.skill-controls [data-action="ultimate"]')?.style.setProperty('--ultimate-energy', `${energy}%`);
    brief.replaceChildren();
    const showBrief = next.screen === 'summary' || next.screen === 'play' && next.paused;
    brief.hidden = !showBrief;
    if (showBrief) {
      const heading = document.createElement('h3');
      heading.textContent = next.screen === 'summary' ? game.campaign ? '本次判决' : game.playMode === 'lesson' ? '学习对照' : '对抗记录' : '暂停状态';
      brief.append(heading);
      const campaignPhase: Record<string, string> = { imprint: '取证', contradict: '反证', revoke: '撤权', core: '核心击破', escape: '离场', complete: '完成' };
      const lessonPhase: Record<string, string> = { 'single-train': '单一经历训练', 'test-one': '第一次冻结测试', 'diverse-train': '多样经历训练', 'test-two': '第二次冻结测试', complete: '实验完成' };
      const currentCampaignPhase = game.bossHp <= 0 && game.protocol.authorizations >= 3 ? '核心击破' : campaignPhase[game.storyPhase] ?? '主线行动';
      const metrics: Array<[string, string]> = next.screen === 'play'
        ? [...(game.campaign ? [['阶段', currentCampaignPhase]] as [string, string][] : game.playMode === 'lesson' ? [['阶段', lessonPhase[game.stage] ?? '学习实验']] as [string, string][] : []), ['本阶段剩余', `${Math.ceil(game.stageRemaining)} 秒`], ['护盾', `${Math.ceil(game.hp)} / 120`], ...(game.campaign ? [['权限', `${game.protocol.authorizations} / 3`] as [string, string]] : [])]
        : game.campaign
          ? [['权限', `${game.protocol.authorizations} / 3`], ['反证凭证', `${game.protocol.proofs.length} 张`], ['用时', `${game.elapsed.toFixed(1)} 秒`], ['Q 更新', `${game.learner.updates} 次`]]
          : game.playMode === 'lesson'
            ? [['首次测试', game.report.before ? `${game.report.before.hits} / ${game.report.before.attempts}` : '未完成'], ['再次测试', game.report.after ? `${game.report.after.hits} / ${game.report.after.attempts}` : '未完成'], ['Q 更新', `${game.learner.updates} 次`]]
            : [['用时', `${game.elapsed.toFixed(1)} 秒`], ['造成伤害', `${game.damageDealt}`], ['承受伤害', `${game.damageTaken}`], ['策略更新', `${game.learner.updates} 次`]];
      const grid = document.createElement('dl'); grid.className = 'v12-outcome-metrics';
      for (const [label, value] of metrics) {
        const item = document.createElement('div'); const term = document.createElement('dt'); const data = document.createElement('dd');
        term.textContent = label; data.textContent = value; item.append(term, data); grid.append(item);
      }
      brief.append(grid);
    }
  } };
}

