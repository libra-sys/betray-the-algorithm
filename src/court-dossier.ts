import type { NpcAction, NpcRuleDecision } from './npc-memory';

export interface CourtRecord { archiveClue: boolean; reviewAccepted: boolean; pledgeRecorded: boolean }
export const createCourtRecord = (): CourtRecord => ({ archiveClue: false, reviewAccepted: false, pledgeRecorded: false });
export function applyCourtAction(world: { courtRecord: CourtRecord; protocol: { authorizations: number }; result: string | null }, screen: 'menu' | 'play' | 'summary', action: NpcAction, decision: NpcRuleDecision) {
  const reject = (message: string) => ({ applied: false, message });
  if (screen === 'summary' || world.result !== null) return reject('结局已经形成；本次仅交流，不追改结局记录。');
  if (!decision.allowed || decision.action !== action) return reject('独立规则未授权此行动。');
  const relation = decision.relation, record = world.courtRecord;
  if (!Number.isFinite(relation.trust) || !Number.isFinite(relation.alert)) return reject('关系记录无效。');
  if (action === 'share_clue') {
    if (decision.role !== 'archivist' || relation.trust < 48 || relation.alert > 65 || record.archiveClue) return reject('档案线索不满足交付条件，或已经交付。');
    record.archiveClue = true;
    return { applied: true, message: '档案证言已交付，场内证据终端亮起；仍须亲自撤回三权、击破核心并走过出口。' };
  }
  if (action === 'accept_review') {
    if (decision.role !== 'oracle' || relation.trust < 52 || world.protocol.authorizations < 1 || !record.archiveClue || record.reviewAccepted) return reject('复核需要先知信任≥52、真实撤权和档案证言，且不可重复登记。');
    record.reviewAccepted = true;
    return { applied: true, message: '先知已登记公开复核证词；只有真正离场后，复核结局才会成立。' };
  }
  if (action === 'pledge_change') {
    if (decision.role !== 'zero' || record.pledgeRecorded) return reject('零的承诺不符合角色归属，或已经记录。');
    record.pledgeRecorded = true;
    return { applied: true, message: '零的选择承诺已写入本局记录，接下来由实际行动兑现。' };
  }
  return reject('本轮仅交流。');
}
export function courtEnding(record: CourtRecord) {
  return record.archiveClue && record.reviewAccepted ? '【公开复核】档案证言与先知的复核承诺一并公开，零的选择成为庭外可追问的记录。' : record.pledgeRecorded ? '【自主承诺】零带着自己作出的承诺离场，下一步仍由她决定。' : '';
}
