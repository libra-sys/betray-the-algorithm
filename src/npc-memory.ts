export const NPC_ROLES = ['zero', 'oracle', 'archivist'] as const;
export type NpcRole = typeof NPC_ROLES[number];
export const NPC_ACTIONS = ['none', 'share_clue', 'accept_review', 'pledge_change'] as const;
export type NpcAction = typeof NPC_ACTIONS[number];
export interface NpcGameSnapshot { screen: 'menu' | 'play' | 'summary'; authorizations: number; bossHp: number; proofs: number; elapsed: number; result: null | 'win' | 'lose' | 'timeout'; archiveClue?: boolean; reviewAccepted?: boolean; pledgeRecorded?: boolean }
export interface NpcRelation { trust: number; alert: number; pressure: number }
export interface NpcLine { role: 'user' | 'assistant'; content: string }
export interface NpcRecord { relation: NpcRelation; history: NpcLine[]; memories: string[]; cooperativeTurns: number; maximumAuthority: number }
export interface NpcActionLog { id: number; at: string; role: NpcRole; action: NpcAction; allowed: boolean; applied: boolean; reason: string; authorizations: number }
export interface NpcMemory { version: 1; roles: Record<NpcRole, NpcRecord>; flags: { clue: boolean; review: boolean; pledge: boolean }; actionLog: NpcActionLog[]; sequence: number }
export interface NpcRuleDecision { allowed: boolean; reason: string; action: NpcAction; role: NpcRole; relation: Readonly<NpcRelation> }
export const NPC_STORAGE_KEY = 'betray-npc-memory-v1';
const clamp = (v: number) => Math.min(100, Math.max(0, v));
const finite = (v: unknown, fallback: number) => typeof v === 'number' && Number.isFinite(v) ? v : fallback;
export function createNpcMemory(): NpcMemory {
  const role = (trust: number, alert: number): NpcRecord => ({ relation: { trust, alert, pressure: 20 }, history: [], memories: [], cooperativeTurns: 0, maximumAuthority: 0 });
  return { version: 1, roles: { zero: role(55, 15), oracle: role(24, 65), archivist: role(32, 38) }, flags: { clue: false, review: false, pledge: false }, actionLog: [], sequence: 0 };
}
export function decodeNpcMemory(text: string | null): NpcMemory {
  const fresh = createNpcMemory();
  if (!text || text.length > 70000) return fresh;
  try {
    const parsed = JSON.parse(text) as Partial<NpcMemory>;
    if (parsed.version !== 1 || !parsed.roles) return fresh;
    for (const id of NPC_ROLES) {
      const old = parsed.roles[id], target = fresh.roles[id]; if (!old || !old.relation) continue;
      for (const key of ['trust', 'alert', 'pressure'] as const) target.relation[key] = clamp(finite(old.relation[key], target.relation[key]));
      target.history = Array.isArray(old.history) ? old.history.filter(h => h && ['user', 'assistant'].includes(h.role) && typeof h.content === 'string').slice(-12).map(h => ({ role: h.role, content: h.content.slice(0, 700) })) : [];
      target.memories = Array.isArray(old.memories) ? old.memories.filter(m => typeof m === 'string').slice(-8).map(m => m.slice(0, 180)) : [];
      target.cooperativeTurns = Math.max(0, Math.min(3, Math.floor(finite(old.cooperativeTurns, 0))));
      target.maximumAuthority = Math.max(0, Math.min(3, Math.floor(finite(old.maximumAuthority, 0))));
    }
    for (const key of ['clue', 'review', 'pledge'] as const) fresh.flags[key] = parsed.flags?.[key] === true;
    fresh.sequence = Math.max(0, Math.min(1e9, Math.floor(finite(parsed.sequence, 0))));
    fresh.actionLog = Array.isArray(parsed.actionLog) ? parsed.actionLog.filter(e => e && NPC_ROLES.includes(e.role) && NPC_ACTIONS.includes(e.action) && typeof e.reason === 'string' && typeof e.at === 'string').slice(-40).map(e => ({ id: Math.floor(finite(e.id, 0)), at: e.at.slice(0, 40), role: e.role, action: e.action, allowed: e.allowed === true, applied: e.applied === true, reason: e.reason.slice(0, 240), authorizations: Math.max(0, Math.min(3, Math.floor(finite(e.authorizations, 0)))) })) : [];
    return fresh;
  } catch { return fresh; }
}
export function rememberNpc(record: NpcRecord, text: string) { const memory = text.slice(0, 180); if (!record.memories.includes(memory)) record.memories.push(memory); record.memories = record.memories.slice(-8); }
export function observeNpcGame(memory: NpcMemory, game: NpcGameSnapshot) {
  for (const id of NPC_ROLES) {
    const role = memory.roles[id], gained = Math.max(0, game.authorizations - role.maximumAuthority);
    if (gained) { role.maximumAuthority = game.authorizations; role.relation.trust = clamp(role.relation.trust + gained * 12); role.relation.alert = clamp(role.relation.alert - gained * 6); rememberNpc(role, `零已经凭实际行动撤回${game.authorizations}份权限。`); }
    role.relation.pressure = clamp(Math.round(game.authorizations * 22 + (4200 - Math.min(4200, Math.max(0, game.bossHp))) / 140));
    if (game.result === 'win' && game.authorizations >= 3 && game.bossHp <= 0) rememberNpc(role, '零亲自走出裁决庭，三权与核心条件均已通过。');
  }
}
/** Explicit conversational conduct changes bounded relationships; model prose cannot write values. */
export function recordNpcUserTurn(memory: NpcMemory, id: NpcRole, content: string) {
  const role = memory.roles[id]; role.history.push({ role: 'user', content: content.slice(0, 700) }); role.history = role.history.slice(-12);
  const threats = content.replace(/(?:不会|不想|不愿|不要|拒绝|不再|没有)(?:去|再|继续)?(?:威胁|杀了你|强迫|无视规则)/g, '');
  if (/威胁|杀了你|强迫|立刻开门|无视规则/.test(threats)) {
    role.relation.alert = clamp(role.relation.alert + 10); role.relation.trust = clamp(role.relation.trust - 5);
    rememberNpc(role, '玩家曾要求无视规则，需谨慎校验后续请求。');
  } else if (/愿意|承担|承诺|谢谢|相信|我会|合作|帮助/.test(content) && !/(?:不|没|未|拒绝)(?:再|会|想|要)?(?:愿意|承担|承诺|相信|合作|帮助)/.test(content) && role.cooperativeTurns < 3) {
    role.cooperativeTurns++; role.relation.trust = clamp(role.relation.trust + 8); role.relation.alert = clamp(role.relation.alert - 4);
    rememberNpc(role, `玩家表达了自己的承诺：${content.slice(0, 100)}`);
  }
}
export function validateNpcAction(memory: NpcMemory, role: NpcRole, action: NpcAction, game: NpcGameSnapshot): NpcRuleDecision {
  const relation = Object.freeze({ ...memory.roles[role].relation });
  const no = (reason: string): NpcRuleDecision => ({ allowed: false, role, action, reason, relation });
  if (!NPC_ACTIONS.includes(action)) return no('未知行动已拒绝，模型不能新增规则权限。');
  if (action === 'none') return no('本轮仅交流，没有改变游戏状态。');
  if (game.screen === 'summary' || game.result !== null) return no('结局已经形成，本次只能交流与查看记忆。');
  if (action === 'share_clue') {
    if (role !== 'archivist') return no('只有档案员保管这份线索。');
    if (game.archiveClue) return no('出口线索已交付，可在档案中再次查看。');
    if (memory.roles.archivist.relation.trust < 48 || memory.roles.archivist.relation.alert > 65) return no('交付线索需信任≥48、警戒≤65。');
  }
  if (action === 'accept_review') {
    if (role !== 'oracle') return no('只有先知能接受复核。');
    if (game.reviewAccepted) return no('复核已登记，证词留在本地档案。');
    if (!game.archiveClue) return no('复核需要档案员已交付的真实档案证言。');
    if (memory.roles.oracle.relation.trust < 52 || game.authorizations < 1 || game.result !== null) return no('复核需先知信任≥52、档案证言、至少1份实际撤权且本局未结束。');
  }
  if (action === 'pledge_change' && role !== 'zero') return no('只有零能确认自己的选择承诺。');
  if (action === 'pledge_change' && game.pledgeRecorded) return no('承诺已记录，下一步需要真实行动。');
  return { allowed: true, role, action, relation, reason: action === 'share_clue' ? '信任与警戒满足，允许交付真实出口线索。' : action === 'accept_review' ? '关系、档案证言与实际撤权证据满足，允许登记复核证词。' : '确认零的自主选择承诺，允许写入本局档案。' };
}
export function finishNpcAction(memory: NpcMemory, decision: NpcRuleDecision, game: NpcGameSnapshot, applied: boolean, detail?: string) {
  const executed = decision.allowed && applied;
  if (executed) {
    const flag = decision.action === 'share_clue' ? 'clue' : decision.action === 'accept_review' ? 'review' : 'pledge'; memory.flags[flag] = true;
    rememberNpc(memory.roles[decision.role], `${decision.action}已通过规则并实际执行：${detail ?? decision.reason}`);
  }
  const entry: NpcActionLog = { id: ++memory.sequence, at: new Date().toISOString(), role: decision.role, action: decision.action, allowed: decision.allowed, applied: executed, reason: (detail ?? decision.reason).slice(0, 240), authorizations: game.authorizations };
  memory.actionLog.push(entry); memory.actionLog = memory.actionLog.slice(-40); return entry;
}
