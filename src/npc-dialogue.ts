import zeroPortrait from './assets/portraits/zero-avatar.png';
import oraclePortrait from './assets/portraits/oracle-avatar.png';
import { NPC_ROLES, NPC_ACTIONS, NPC_STORAGE_KEY, decodeNpcMemory, createNpcMemory, observeNpcGame, recordNpcUserTurn, rememberNpc, validateNpcAction, finishNpcAction, type NpcRole, type NpcAction, type NpcGameSnapshot, type NpcRuleDecision, type NpcMemory } from './npc-memory';

export interface NpcDialogueOptions {
  host?: HTMLElement;
  getGameState(): NpcGameSnapshot;
  pauseForDialogue(): () => void;
  applyAction(action: NpcAction, decision: NpcRuleDecision): { applied: boolean; message: string };
}
export interface NpcReply { dialogue: string; action: NpcAction; source: 'model' | 'offline'; reason?: string; provider?: string; model?: string }
const identities: Record<NpcRole, { name: string; code: string; description: string; portrait?: string; prompts: string[] }> = {
  zero: { name: '零', code: 'ZERO', description: '自主选择 · 行动记录', portrait: zeroPortrait, prompts: ['我会改变已经被预测的习惯，这是我的选择。', '我愿意承担自己的决定，请记住这句承诺。', '下一次该如何用真实行动取得反证？'] },
  oracle: { name: '先知', code: 'ORACLE', description: '学习型裁决者 · 规则复核', portrait: oraclePortrait, prompts: ['我愿意接受规则下的复核。', '相信我的行动，请登记复核证词。', '你还记得我已经撤回的权限吗？'] },
  archivist: { name: '档案员', code: 'ARCHIVIST', description: '终端通讯 · 证言保管', prompts: ['我愿意承担选择，请告诉我档案里有什么。', '谢谢你，我会用行动证明选择，请给我路线线索。', '你保管的出口线索需要什么条件？'] },
};

export function offlineNpcDialogue(role: NpcRole, message: string, memory: NpcMemory, game: NpcGameSnapshot, reason = 'offline_selected'): NpcReply {
  const relation = memory.roles[role].relation;
  let action: NpcAction = 'none', dialogue: string;
  if (role === 'archivist') {
    if (/线索|路线|出口|档案|地图/.test(message) && !/(?:不要|别|不用|不需要|不想|拒绝|不)(?:再|现在|你|你的|给我|向我|为我|把|要)?(?:交付|分享|提供|告诉|线索|路线|出口)/.test(message) && relation.trust >= 48 && relation.alert <= 65) { action = 'share_clue'; dialogue = '我提议把档案中的路线交给你，是否满足交付条件，要由庭内规则核实。'; }
    else dialogue = `我保管着出口线索。交付需要信任至少48、警戒不高于65；现在对你的信任是${Math.round(relation.trust)}。说清你的打算，也用行动证明它。`;
  } else if (role === 'oracle') {
    if (/复核|审查|证词|证人|复审/.test(message) && !/(?:不要|别|不用|不需要|不想|拒绝|不)(?:再|现在|你|给我|为我|要)?(?:接受|登记|提交|申请|进行)?(?:公开)?(?:复核|审查|复审)/.test(message)) { action = 'accept_review'; dialogue = '我会提交你的复核申请。必须已有实际撤权、档案证言与足够信任，规则才允许它进入公开复核的证词。'; }
    else dialogue = game.result === 'win' ? '你已经亲自走出裁决庭。我的预测不能代替你的选择。' : `当前你实际夺回${game.authorizations}份权限。我会记住它们，但对白不能代替下一次反证。`;
  } else {
    if (/选择|改变|承诺|我会|愿意|决定/.test(message) && !/(?:不|没|未|拒绝)(?:再|会|想|要|愿意)?(?:改变|承诺|选择|决定|愿意)/.test(message)) { action = 'pledge_change'; dialogue = '把这句承诺写进记录。等它锁定我的习惯，再用真正的下一步给出另一个答案。'; }
    else dialogue = game.proofs ? '我已经握有反证。让回写真正命中，才能把资格变成撤权。' : '先录下行动，等先知真正承诺预测，再改变它。我的选择需要自己完成。';
  }
  return { dialogue, action, source: 'offline', reason };
}
const STYLE = `
.npc-dialogue{box-sizing:border-box;padding:0;border:1px solid #78bfc0;background:#0c171ef5;color:#e4eeed;width:min(1010px,calc(100vw - 32px));max-height:calc(100dvh - 32px);font:15px/1.55 'Microsoft Yahei',sans-serif;box-shadow:0 18px 90px #000b;overflow:hidden}
.npc-dialogue::backdrop{background:#03090dbb;backdrop-filter:blur(7px)}
.npc-dialogue *{box-sizing:border-box}.npc-dialogue button,.npc-dialogue textarea,.npc-dialogue select{font:inherit}.npc-dialogue button{cursor:pointer;color:inherit;border:1px solid #45636e;background:#172932;padding:9px 14px}.npc-dialogue button:hover,.npc-dialogue button:focus-visible{border-color:#7fe3d9;background:#25434a;outline:2px solid #83e4d077;outline-offset:2px}.npc-dialogue button:disabled{opacity:.5;cursor:wait}.npc-dialogue button.primary{background:#abddd4;color:#10212a;font-weight:700}.npc-head{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid #38515e}.npc-head div{flex:1}.npc-head h2{font-size:21px;letter-spacing:3px;margin:0}.npc-head small{color:#8ab8bc}.npc-content{display:grid;grid-template-columns:220px minmax(0,1fr);height:min(640px,calc(100dvh - 155px))}.npc-sidebar{padding:15px;background:#0a131a;border-right:1px solid #304653;overflow:auto}.npc-roles{display:grid;gap:8px}.npc-role{text-align:left;display:flex;align-items:center;gap:10px!important;min-height:63px}.npc-role[aria-selected=true]{background:#245359;border-color:#9fe7da}.npc-avatar{width:40px;height:44px;object-fit:cover;background:#213743}.npc-role strong{display:block;font-size:16px}.npc-role small{font-size:10px;letter-spacing:1px;color:#9bb8bf}.npc-relations{margin:18px 0 10px;display:grid;gap:9px}.npc-stat{font-size:12px;color:#a9c2c6}.npc-stat b{float:right;color:#def4ee}.npc-stat meter{display:block;width:100%;height:9px;accent-color:#8fdbcf}.npc-flags{font-size:12px;color:#bbcecf;line-height:1.8;white-space:pre-line}.npc-help{font-size:11px;color:#809da5;margin-top:18px}.npc-main{display:flex;flex-direction:column;min-width:0;min-height:0}.npc-mode{padding:10px 16px;border-bottom:1px solid #304653;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px}.npc-mode label{margin-left:auto;display:flex;gap:5px;align-items:center}.npc-mode select{background:#10232d;color:#e3eeee;border:1px solid #45636e;padding:4px}.npc-log{flex:1;overflow:auto;padding:18px;min-height:130px;scroll-behavior:smooth}.npc-line{max-width:94%;margin:0 0 15px;padding:11px 14px;background:#192b34;border-left:2px solid #7ba8ad;white-space:pre-wrap;overflow-wrap:anywhere}.npc-line.user{margin-left:auto;background:#234148;border-left-color:#a3e4d5}.npc-line strong{display:block;color:#a4dbd1;font-size:11px;letter-spacing:1px;margin-bottom:4px}.npc-empty{font-size:14px;color:#9eb6be;line-height:1.9}.npc-proposal{border:1px solid #445e67;padding:10px 13px;margin:8px 0;background:#182c34;font-size:12px}.npc-proposal.applied{border-color:#86cdb1;color:#bde6cf}.npc-proposal.rejected{border-color:#a07667;color:#e3bdaf}.npc-prompt-list{display:flex;gap:6px;padding:8px 14px;flex-wrap:wrap;border-top:1px solid #304653}.npc-prompt-list button{font-size:11px;padding:5px 8px;max-width:100%;text-align:left}.npc-form{display:flex;align-items:stretch;gap:8px;padding:10px 14px 14px}.npc-form textarea{resize:none;min-height:70px;flex:1;min-width:0;padding:9px;background:#07131b;border:1px solid #476671;color:#e2eeeb}.npc-form textarea:focus{outline:2px solid #70b6b1}.npc-send-col{display:flex;flex-direction:column;gap:6px}.npc-send-col button{font-size:12px}.npc-footer{display:flex;align-items:center;gap:8px;padding:9px 16px;border-top:1px solid #304653;font-size:11px;color:#91aeb5}.npc-footer span{flex:1}.npc-footer button{font-size:11px;padding:5px 9px}.npc-memory-list{padding:10px 14px;max-height:160px;overflow:auto;border-top:1px solid #304653;font-size:12px;white-space:pre-wrap;color:#c4d5d6}.npc-model{color:#9de7c2}.npc-offline{color:#dfc89d}.npc-error{color:#f1b8ac}.npc-dialogue[hidden]{display:none!important}
@media(max-width:650px){.npc-dialogue{width:calc(100vw - 12px);max-height:calc(100dvh - 12px)}.npc-head{padding:10px 12px}.npc-head h2{font-size:17px}.npc-content{display:flex;flex-direction:column;height:calc(100dvh - 155px);min-height:280px}.npc-sidebar{padding:8px 10px;border-right:0;border-bottom:1px solid #304653;flex-shrink:0;overflow:visible}.npc-roles{display:flex;gap:6px}.npc-role{min-height:42px;padding:5px!important;flex:1}.npc-avatar{display:none}.npc-role strong{font-size:13px}.npc-role small{font-size:8px}.npc-relations{display:flex;gap:12px;margin:7px 0 0}.npc-stat{flex:1;font-size:10px}.npc-flags{font-size:10px;line-height:1.4;margin-top:5px;white-space:normal}.npc-help{display:none}.npc-main{flex:1;overflow:hidden}.npc-log{padding:10px;min-height:70px}.npc-line{font-size:13px;padding:8px 10px}.npc-mode{padding:5px 10px;font-size:10px}.npc-prompt-list{padding:5px 8px;gap:4px}.npc-prompt-list button{font-size:10px;padding:4px}.npc-form{padding:5px 8px 9px;gap:5px}.npc-form textarea{min-height:54px;font-size:12px}.npc-send-col button{padding:6px 9px}.npc-footer{padding:6px 10px;font-size:10px}.npc-memory-list{max-height:100px;font-size:10px}}
/* Header and footer own their space; only the middle region consumes the remainder. */
.npc-dialogue[open]{display:flex;flex-direction:column;height:min(800px,calc(100dvh - 32px));max-width:calc(100vw - 32px)}
.npc-head,.npc-footer{flex:0 0 auto}.npc-content{flex:1 1 0;min-height:0;height:auto}.npc-sidebar{min-height:0}
.npc-mode,.npc-prompt-list,.npc-form{flex-shrink:0}.npc-log{flex:1 1 0;min-height:0}.npc-memory-list{flex:0 1 auto;min-height:0;max-height:min(160px,22dvh)}
@media(max-width:650px){.npc-dialogue[open]{height:calc(100dvh - 12px);max-width:calc(100vw - 12px)}.npc-content{min-height:0;height:auto}.npc-memory-list{max-height:min(100px,18dvh)}}
`;

export function mountNpcDialogue(options: NpcDialogueOptions) {
  let memory: NpcMemory;
  try { memory = decodeNpcMemory(localStorage.getItem(NPC_STORAGE_KEY)); } catch { memory = createNpcMemory(); }
  const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);
  const dialog = document.createElement('dialog'); dialog.className = 'npc-dialogue'; dialog.setAttribute('aria-labelledby', 'npc-dialogue-title');
  dialog.innerHTML = `<header class="npc-head"><div><h2 id="npc-dialogue-title">裁决庭 · 角色通讯</h2><small>对话保留记忆，行动须经规则校验</small></div><button type="button" data-close-npc aria-label="关闭角色通讯">返回 ×</button></header><div class="npc-content"><aside class="npc-sidebar"><div class="npc-roles" role="tablist" aria-label="通讯角色"></div><div class="npc-relations"></div><div class="npc-flags"></div><p class="npc-help">关系与记忆保存在此浏览器。聊天期间战斗暂停。线索与复核资格不替代三份权限、核心与真实出口。</p></aside><section class="npc-main"><div class="npc-mode"><span class="npc-source" role="status">离线规则对话</span><label>对话模式 <select aria-label="NPC对话模式"><option value="auto">自动连接模型</option><option value="offline">离线规则对话</option></select></label></div><div class="npc-log" role="log" aria-live="polite" aria-label="对话记录"></div><div class="npc-memory-list" hidden></div><div class="npc-prompt-list"></div><form class="npc-form"><textarea maxlength="1000" rows="2" aria-label="发送给角色的话" placeholder="说出你的选择，或向角色询问线索…"></textarea><div class="npc-send-col"><button class="primary" type="submit">发送 ↗</button><button type="button" data-cancel-npc hidden>取消等待</button></div></form></section></div><footer class="npc-footer"><span class="npc-status">本地记忆就绪</span><button type="button" data-npc-memory>记忆 / 行动</button><button type="button" data-npc-clear>清空记忆</button></footer>`;
  (options.host ?? document.getElementById('npc-dialogue-root') ?? document.body).append(dialog);
  const get = <T extends HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  const log = get<HTMLDivElement>('.npc-log'), input = get<HTMLTextAreaElement>('textarea'), form = get<HTMLFormElement>('form'), mode = get<HTMLSelectElement>('select'), source = get<HTMLSpanElement>('.npc-source'), status = get<HTMLSpanElement>('.npc-status'), cancel = get<HTMLButtonElement>('[data-cancel-npc]'), memoryPanel = get<HTMLDivElement>('.npc-memory-list');
  // Static trial links explicitly choose offline dialogue; local HTTP keeps auto.
  if (location.protocol === 'file:' || new URLSearchParams(location.search).get('npc') === 'offline') mode.value = 'offline';
  let role: NpcRole = 'archivist', open = false, pending: AbortController | null = null, revision = 0, restorePause: (() => void) | null = null, previousFocus: HTMLElement | null = null, configured = false, disposed = false;
  let lastSource = '离线规则对话', clearArmed = false;
  let statusCheck: Promise<void> | null = null, statusController: AbortController | null = null, statusEpoch = 0, statusReady = false, statusUnavailable = false;
  let configuredLabel = '离线规则对话 · 模型未配置';
  function checkModelStatus() {
    if (statusCheck) return statusCheck;
    const controller = new AbortController(), epoch = ++statusEpoch; statusController = controller;
    statusCheck = (async () => {
      let nextConfigured = false, unavailable = false, label = '离线规则对话 · 模型未配置';
      try {
        const response = await fetch('/api/npc/status', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(1800)]) });
        if (!response.ok) throw Error('Status unavailable');
        const data = await response.json(); nextConfigured = data.configured === true;
        if (nextConfigured) label = `已配置，待实际回复确认 · ${String(data.provider).slice(0, 24)} / ${String(data.model).slice(0, 48)}`;
      } catch { unavailable = true; label = '离线规则对话 · 配置检查失败或超时'; }
      if (epoch !== statusEpoch || controller.signal.aborted || !open || disposed) return;
      configured = nextConfigured; statusUnavailable = unavailable; configuredLabel = label; statusReady = true;
    })().finally(() => { if (epoch === statusEpoch) { statusCheck = null; statusController = null; } });
    return statusCheck;
  }
  function save() { try { localStorage.setItem(NPC_STORAGE_KEY, JSON.stringify(memory)); return true; } catch { status.textContent = '此浏览器无法保存，当前记忆仅在本次页面有效。'; return false; } }
  function appendLine(who: 'user' | 'assistant', content: string) { const p = document.createElement('p'); p.className = `npc-line ${who}`; const name = document.createElement('strong'); name.textContent = who === 'user' ? '你的选择' : `${identities[role].code} / ${identities[role].name}`; p.append(name, document.createTextNode(content)); log.append(p); log.scrollTop = log.scrollHeight; }
  function updatePanels() {
    const game = options.getGameState(); observeNpcGame(memory, game);
    get('.npc-relations').replaceChildren();
    for (const [key, label] of [['trust', '信任'], ['alert', '警戒'], ['pressure', '审计压力']] as const) {
      const wrapper = document.createElement('div'); wrapper.className = 'npc-stat'; const value = Math.round(memory.roles[role].relation[key]);
      const title = document.createElement('span'); title.textContent = label; const number = document.createElement('b'); number.textContent = String(value); const meter = document.createElement('meter'); meter.min = 0; meter.max = 100; meter.value = value; meter.setAttribute('aria-label', `${label}${value}`); wrapper.append(title, number, meter); get('.npc-relations').append(wrapper);
    }
    get('.npc-flags').textContent = `实际撤权 ${game.authorizations}/3\n档案证言 ${game.archiveClue ? '已交付' : '未取得'} · 复核 ${game.reviewAccepted ? '已登记' : '未登记'}\n零的承诺 ${game.pledgeRecorded ? '已记录' : '未记录'}`;
    memoryPanel.textContent = `【${identities[role].name}的记忆】\n${memory.roles[role].memories.join('\n') || '还没有留下持久记忆。'}\n\n【规则与实际执行】\n${memory.actionLog.slice(-12).map(e => `${e.role} · ${e.action} · ${e.applied ? '已执行' : e.allowed ? '执行未完成' : '被规则拒绝'}：${e.reason}`).join('\n') || '尚无行动。'}`;
    dialog.querySelectorAll<HTMLButtonElement>('[data-npc-role]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.npcRole === role)));
  }
  function renderHistory() {
    log.replaceChildren();
    if (!memory.roles[role].history.length) { const p = document.createElement('p'); p.className = 'npc-empty'; p.textContent = `${identities[role].name}已接入。${identities[role].description}。\n${role === 'archivist' ? '你可以先说明自己的选择，再请求档案线索。' : role === 'oracle' ? '复核需要真实撤权、档案证言与足够信任。' : '这里记录你要作出的承诺，战斗仍由你亲自完成。'}`; log.append(p); }
    else for (const line of memory.roles[role].history) appendLine(line.role, line.content);
    const prompts = get('.npc-prompt-list'); prompts.replaceChildren();
    for (const text of identities[role].prompts) { const button = document.createElement('button'); button.type = 'button'; button.textContent = text; button.addEventListener('click', () => { input.value = text; input.focus(); }); prompts.append(button); }
    updatePanels(); source.textContent = lastSource;
  }
  function setPending(active: boolean) { form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = active; input.disabled = active; cancel.hidden = !active; }
  function abortRequest(message = '已取消等待，未执行任何未校验的角色行动。') { revision++; pending?.abort(); pending = null; statusEpoch++; statusController?.abort(); statusController = null; statusCheck = null; statusReady = false; setPending(false); status.textContent = message; }
  function close() { if (!open) return; abortRequest(); open = false; dialog.close(); save(); restorePause?.(); restorePause = null; previousFocus?.focus(); }
  async function openDialogue(nextRole: NpcRole = 'archivist') {
    if (disposed) return;
    if (!open) { previousFocus = document.activeElement as HTMLElement | null; restorePause = options.pauseForDialogue(); open = true; dialog.showModal(); }
    abortRequest('通讯已接入；战斗保持进入前的暂停归属。'); role = NPC_ROLES.includes(nextRole) ? nextRole : 'archivist'; renderHistory(); input.focus();
    if (mode.value === 'auto' && location.protocol !== 'file:') {
      source.textContent = '正在检查模型配置…';
      const check = checkModelStatus(), epoch = statusEpoch; await check;
      if (epoch === statusEpoch && !pending && open && statusReady) { const activeMode = String(mode.value); source.textContent = activeMode === 'offline' ? '离线规则对话 · 已手动选择' : configuredLabel; source.className = `npc-source ${configured && activeMode === 'auto' ? 'npc-model' : 'npc-offline'}`; }
    }
  }
  async function sendMessage(event: Event) {
    event.preventDefault(); if (pending || !open) return;
    const message = input.value.trim().slice(0, 700); if (!message) return; input.value = ''; clearArmed = false; get('[data-npc-clear]').textContent = '清空记忆';
    const selectedRole = role, token = ++revision, controller = new AbortController(); pending = controller; setPending(true);
    const game = options.getGameState(); observeNpcGame(memory, game); recordNpcUserTurn(memory, role, message); appendLine('user', message); updatePanels(); save();
    status.textContent = '正在等待角色回应…';
    if (mode.value === 'auto' && location.protocol !== 'file:' && (!statusReady || statusUnavailable)) {
      status.textContent = '正在检查模型配置，可取消等待…'; source.textContent = '正在检查模型配置…';
      await checkModelStatus();
      if (token !== revision || controller.signal.aborted || !open || selectedRole !== role) return;
    }
    let reply: NpcReply = offlineNpcDialogue(selectedRole, message, memory, game, mode.value === 'auto' && statusUnavailable ? 'status_failed_or_timeout' : 'offline_selected');
    if (mode.value === 'auto' && configured && location.protocol !== 'file:') {
      source.textContent = '模型回应中…';
      try {
        const response = await fetch('/api/npc/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(47000)]), body: JSON.stringify({ role: selectedRole, message, game, relation: memory.roles[selectedRole].relation, memories: memory.roles[selectedRole].memories, history: memory.roles[selectedRole].history.slice(0, -1).slice(-12) }) });
        if (!response.ok) throw Error('NPC service unavailable');
        const data = await response.json();
        if (typeof data.dialogue !== 'string' || !data.dialogue.trim() || data.dialogue.length > 500 || !NPC_ACTIONS.includes(data.action) || !['model', 'offline'].includes(data.source)) throw Error('Invalid NPC response');
        reply = data;
      } catch { if (controller.signal.aborted) return; reply = offlineNpcDialogue(selectedRole, message, memory, game, 'provider_failed_or_timeout'); }
    }
    if (token !== revision || controller.signal.aborted || !open || selectedRole !== role) return;
    pending = null; setPending(false);
    memory.roles[role].history.push({ role: 'assistant', content: reply.dialogue.slice(0, 500) }); memory.roles[role].history = memory.roles[role].history.slice(-12);
    rememberNpc(memory.roles[role], `最近回应：${reply.dialogue.slice(0, 150)}`);
    appendLine('assistant', reply.dialogue);
    const currentGame = options.getGameState(), decision = validateNpcAction(memory, role, reply.action, currentGame);
    let application = { applied: false, message: decision.reason };
    if (decision.allowed) { try { application = options.applyAction(decision.action, decision); } catch { application = { applied: false, message: '游戏暂未接受该行动，没有改变主线状态。' }; } }
    const actionLog = finishNpcAction(memory, decision, currentGame, application.applied, application.message);
    if (reply.action !== 'none') { const p = document.createElement('p'); p.className = `npc-proposal ${actionLog.applied ? 'applied' : 'rejected'}`; p.textContent = `${actionLog.applied ? '规则通过 · 已执行' : '规则校验 · 未执行'}：${actionLog.reason}`; log.append(p); log.scrollTop = log.scrollHeight; }
    lastSource = reply.source === 'model' ? `真实模型对话 · ${reply.provider ?? '模型服务'} / ${reply.model ?? ''}` : `离线规则对话${reply.reason === 'provider_failed_or_timeout' ? ' · 模型失败，已回退' : reply.reason === 'model_reply_rejected' ? ' · 模型对白不合格，已回退' : reply.reason === 'status_failed_or_timeout' ? ' · 配置检查失败或超时，已回退' : ''}`;
    source.textContent = lastSource; source.className = `npc-source ${reply.source === 'model' ? 'npc-model' : 'npc-offline'}`;
    status.textContent = `已记录 · ${actionLog.applied ? '实际行动已执行' : reply.action === 'none' ? '仅对话' : '行动未通过'} · 主线撤权仍须实际完成`;
    updatePanels(); save(); input.focus();
  }
  for (const id of NPC_ROLES) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'npc-role'; button.dataset.npcRole = id; button.setAttribute('role', 'tab');
    if (identities[id].portrait) { const image = document.createElement('img'); image.className = 'npc-avatar'; image.src = identities[id].portrait!; image.alt = ''; button.append(image); }
    const text = document.createElement('span'), name = document.createElement('strong'), code = document.createElement('small'); name.textContent = identities[id].name; code.textContent = identities[id].code; text.append(name, code); button.append(text);
    button.addEventListener('click', () => { abortRequest('已切换角色；未完成的回复没有执行行动。'); role = id; clearArmed = false; renderHistory(); input.focus(); }); get('.npc-roles').append(button);
  }
  const trigger = (event: Event) => { const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-open-npc]') : null; if (target && !dialog.contains(target)) { event.preventDefault(); const targetRole = target.dataset.openNpc; void openDialogue(NPC_ROLES.includes(targetRole as NpcRole) ? targetRole as NpcRole : 'archivist'); } };
  document.addEventListener('click', trigger); form.addEventListener('submit', sendMessage);
  mode.addEventListener('change', () => { abortRequest('已切换对话模式；未完成回复没有执行行动。'); lastSource = mode.value === 'offline' ? '离线规则对话 · 已手动选择' : configured ? '已配置，待实际回复确认' : '离线规则对话 · 模型未配置'; source.textContent = lastSource; source.className = 'npc-source npc-offline'; });
  get('[data-close-npc]').addEventListener('click', close); cancel.addEventListener('click', () => abortRequest());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  // Prevent the game's document-level Escape handler from toggling its own pause.
  const interceptEscape = (event: KeyboardEvent) => { if (open && event.code === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(); } };
  window.addEventListener('keydown', interceptEscape, true);
  get('[data-npc-memory]').addEventListener('click', () => { memoryPanel.hidden = !memoryPanel.hidden; updatePanels(); });
  get('[data-npc-clear]').addEventListener('click', event => {
    const button = event.currentTarget as HTMLButtonElement;
    if (!clearArmed) { clearArmed = true; button.textContent = '再次点击确认'; status.textContent = '再次点击仅清空此浏览器角色记忆，不改变当前战斗权限。'; return; }
    abortRequest(); memory = createNpcMemory(); save(); clearArmed = false; button.textContent = '清空记忆'; renderHistory(); status.textContent = '角色记忆已清空；当前战斗与已经执行的场景状态保持不变。';
  });
  return { open: openDialogue, close, isOpen: () => open, snapshot: () => JSON.parse(JSON.stringify(memory)) as NpcMemory, dispose() { if (disposed) return; close(); disposed = true; document.removeEventListener('click', trigger); window.removeEventListener('keydown', interceptEscape, true); dialog.remove(); style.remove(); } };
}



