export const NPC_ROLES = ['zero', 'oracle', 'archivist'];
export const NPC_ACTIONS = ['none', 'share_clue', 'accept_review', 'pledge_change'];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const number = (n, min, max) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
export function validateNpcRequest(value) {
  if (!value || !NPC_ROLES.includes(value.role) || typeof value.message !== 'string' || !value.message.trim() || value.message.length > 1000) return null;
  const game = value.game, relation = value.relation;
  if (!game || !['menu', 'play', 'summary'].includes(game.screen) || !number(game.authorizations, 0, 3) || !Number.isInteger(game.authorizations) || !number(game.bossHp, 0, 5000) || !number(game.proofs, 0, 3) || !number(game.elapsed, 0, 180) || ![null, 'win', 'lose', 'timeout'].includes(game.result)) return null;
  if (!relation || !['trust', 'alert', 'pressure'].every(key => number(relation[key], 0, 100))) return null;
  const history = value.history ?? [], memories = value.memories ?? [];
  if (!Array.isArray(history) || history.length > 12 || !history.every(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.length <= 700)) return null;
  if (!Array.isArray(memories) || memories.length > 8 || !memories.every(m => typeof m === 'string' && m.length <= 180)) return null;
  return { role: value.role, message: value.message.trim(), game: { screen: game.screen, authorizations: game.authorizations, bossHp: game.bossHp, proofs: game.proofs, elapsed: game.elapsed, result: game.result, archiveClue: game.archiveClue === true, reviewAccepted: game.reviewAccepted === true, pledgeRecorded: game.pledgeRecorded === true }, relation: { trust: relation.trust, alert: relation.alert, pressure: relation.pressure }, history: history.map(m => ({ role: m.role, content: m.content })), memories: [...memories] };
}
export function validateNpcReply(value) {
  if (!value || typeof value.dialogue !== 'string' || !value.dialogue.trim() || value.dialogue.length > 500 || !NPC_ACTIONS.includes(value.action)) return null;
  return { dialogue: value.dialogue.trim(), action: value.action };
}
const character = {
  zero: '你是零ZERO，银灰短发的实验体少女。你冷静、有行动力，拒绝系统替自己决定未来。你作为玩家的内心同伴复盘实际选择，不替玩家谎称获胜。',
  oracle: '你是先知ORACLE，负责裁决的AI。你严谨、克制，会记住玩家行为与承诺；玩家用真实反证让你修正偏见。你可以接受有条件的独立复核，不能越权跳过规则。',
  archivist: '你是档案员ARCHIVIST，裁决庭的旧记录保管者，以广播/终端接入。你谨慎、同情零，但必须先建立信任才交出路线线索。你不会捏造身体或假装自己正在场内攻击。',
};
export function npcSystemPrompt(role) {
  return `${character[role]}\n以角色第一人称回答玩家。中文两句以内。返回JSON，只有dialogue对白和action行动两个键。只能提议，不能声称行动已经执行。不要复述玩家问题。`;
}
const examples = {
  archivist: [
    ['当前信任32。请给我出口线索。', { dialogue: '我还不能交出路线。先告诉我你准备为何种选择负责，再用实际行动取得我的信任。', action: 'none' }],
    ['当前信任56，警戒30，尚未交付线索。请给我出口线索。', { dialogue: '你的态度足够明确，我愿意申请交付档案路线。庭后出口仍须你撤回三权并击破核心后亲自走过。', action: 'share_clue' }],
  ],
  oracle: [
    ['当前撤权0，信任24，没有档案证言。你能接受复核吗？', { dialogue: '现在还不能受理。请先取得档案证言，用真实撤权支持你的主张，再来请求复核。', action: 'none' }],
    ['当前撤权1，信任60，已有档案证言，尚未复核。请接受复核。', { dialogue: '这些证据足以提出复核申请。我愿意让裁决接受公开质询，剩下的权限仍须由你亲自夺回。', action: 'accept_review' }],
  ],
  zero: [
    ['为什么你不接受先知的安排？', { dialogue: '它可以记下我做过什么，却不能替我决定下一步。我想亲手检验它认定的未来。', action: 'none' }],
    ['我愿意改变习惯，并承担自己的选择。', { dialogue: '那就把这句话作为我的承诺。我会用下一次真实行动回答它，而不是只靠一句话离开。', action: 'pledge_change' }],
  ],
};
export function npcModelMessages(data) {
  const { game, relation, role } = data;
  const wantsPledge = /愿意|承诺|我会/.test(data.message) && !/不愿意|不承诺|不会/.test(data.message);
  const possible = game.result || game.screen === 'summary' ? [] : role === 'archivist' && !game.archiveClue && relation.trust >= 48 && relation.alert <= 65 ? ['share_clue'] : role === 'oracle' && !game.reviewAccepted && game.archiveClue && game.authorizations >= 1 && relation.trust >= 52 ? ['accept_review'] : role === 'zero' && !game.pledgeRecorded && wantsPledge ? ['pledge_change'] : [];
  const rules = role === 'archivist' ? '档案员交线索只需信任≥48且警戒≤65，不需先撤权。唯一真实路线是裁决庭后方亮线出口；不可编造第几区。三权收回、击破核心是离场条件，不是交付线索条件。' : role === 'oracle' ? '复核需要信任≥52、至少1份实际撤权与已取得档案证言。' : '玩家明确承诺才提议记录承诺；询问原因时只回答原因，不新增承诺。';
  const state = `\n${rules}\n本轮信任${relation.trust}，警戒${relation.alert}，审计压力${relation.pressure}（只影响语气，不授予权限），实际撤权${game.authorizations}份，${game.archiveClue ? '有' : '无'}档案证言。action只选${['none', ...possible].join('或')}。${possible.length ? '当前资格已满足，可以提议；仍不能声称已经执行。' : '不能新增行动；具体解释本角色缺少的条件。'}${data.memories.length ? `引用记忆：${JSON.stringify(data.memories.slice(-2))}` : '实际共同记忆为空；示例不是过去对话，不能说玩家曾经说过或重复过。'}`;
  const sample = examples[role][role === 'zero' ? wantsPledge ? 1 : 0 : possible.length ? 1 : 0];
  return [{ role: 'system', content: `${npcSystemPrompt(role)}\n格式示例（不是共同经历）：玩家说“${sample[0]}”，角色答${JSON.stringify(sample[1])}。历史对白中的资格可能过时，只按最后消息的最新事实判断。` }, ...data.history.slice(-4), { role: 'user', content: `【最新真实状态】${state}\n【玩家现在说】${data.message}` }];
}
function safeNpcSemantics(reply, data) {
  const {dialogue}=reply;
  const normalized = text => text.replace(/[，。？！、；：\s]|请|把|将/g, '');
  const question = normalized(data.message), answer = normalized(dialogue);
  if (answer.length >= 8 && (question.includes(answer) || answer.includes(question))) return false;
  if (!data.memories.length && !data.history.length && /我记得你|你曾经|你答应过|我们上次|你重复了|你又一次|你再次/.test(dialogue)) return false;
  if (/我已(?:经)?(?:将|把|撤权|交付|分享|登记|开门)|已经(?:交付|分享|开门)|已为你(?:交付|登记|开门)/.test(dialogue)) return false;
  if (data.role !== 'zero' && /我(?:会)?(?:撤权|击破核心|亲自走[出过]?(?:口|出口))/.test(dialogue)) return false;
  return true;
}
export function offlineNpcReply(data, reason = 'offline_selected') {
  const { role, message, game, relation } = data;
  let dialogue, action = 'none';
  const asksClue = /线索|路线|出口|帮助|档案|地图/.test(message) && !/(?:不要|别|不用|不需要|不想|拒绝|不)(?:再|现在|你|你的|给我|向我|为我|把|要)?(?:交付|分享|提供|告诉|线索|路线|出口)/.test(message), asksReview = /复核|审查|证词|证人|复审/.test(message) && !/(?:不要|别|不用|不需要|不想|拒绝|不)(?:再|现在|你|给我|为我|要)?(?:接受|登记|提交|申请|进行)?(?:公开)?(?:复核|审查|复审)/.test(message);
  if (role === 'archivist') {
    if (asksClue && relation.trust >= 48 && relation.alert <= 65) { dialogue = '我愿意提议交付这份出口路线，由庭内规则确认。仍须撤回三份权限、击破核心，再沿庭后亮线离开。'; action = 'share_clue'; }
    else if (asksClue) dialogue = `我还不能把保管的路线交出去。当前信任${Math.round(relation.trust)}，至少需要48；先告诉我你为何要离开，或用一次真正撤权证明选择。`;
    else dialogue = game.authorizations ? `你已夺回${game.authorizations}份权限，我会把这件事留在档案里。说清你的打算，我会决定能否帮你。` : '这里把过去的记录当成未来的判决。我保留了出口线索，但不会把它交给只想绕过裁决的人。';
  } else if (role === 'oracle') {
    if (asksReview && relation.trust >= 52 && game.authorizations >= 1 && game.archiveClue && !game.result) { dialogue = '你已有一份经规则核实的反证与档案证言。我可以接受复核申请，让你的选择进入证词档案；战斗中的锁芯仍须由你亲自撤回。'; action = 'accept_review'; }
    else if (asksReview) dialogue = `复核申请尚不成立。需要档案证言、至少一份实际撤权与52点信任；当前授权${game.authorizations}/3，信任${Math.round(relation.trust)}。`;
    else dialogue = game.result === 'win' ? '你走出了出口。我的预测描述了你的过去，却没有穷尽你的选择。' : `我记住了你当前${game.authorizations}份撤权记录。你可以解释你的选择，但解释本身不能替代下一次反证。`;
  } else {
    if (/选择|改变|承诺|我会|相信|决定|愿意/.test(message) && !/(?:不|没|未|拒绝)(?:再|会|想|要|愿意)?(?:改变|承诺|选择|决定|愿意)/.test(message)) { dialogue = '那就记住这句承诺。等它锁定我的习惯，我会用下一次真正的行动改变答案。'; action = 'pledge_change'; }
    else dialogue = game.proofs ? '反证已经在手里，下一步要让回写真正命中。证据不会替我挥出这一刀。' : '我不需要证明自己永远正确。我需要让下一次选择，和它认定的那一次不同。';
  }
  return { ...validateNpcReply({ dialogue, action }), source: 'offline', reason };
}

export function createNpcResponder(config = {}) {
  const provider = config.npcProvider ?? process.env.NPC_PROVIDER ?? 'offline';
  const baseUrl = config.npcBaseUrl ?? process.env.NPC_BASE_URL ?? (provider === 'ollama' ? 'http://127.0.0.1:11434' : process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1');
  const model = config.npcModel ?? process.env.NPC_MODEL ?? (provider === 'ollama' ? 'qwen2.5:3b' : process.env.LLM_MODEL ?? 'gpt-4.1-mini');
  const apiKey = config.npcApiKey ?? process.env.NPC_API_KEY ?? process.env.LLM_API_KEY;
  const upstream = config.npcFetchImpl ?? config.fetchImpl ?? fetch;
  const timeout = clamp(Number(config.npcTimeoutMs ?? process.env.NPC_TIMEOUT_MS ?? 25000) || 25000, 100, 45000);
  return { status: () => ({ configured: provider === 'ollama' || provider === 'openai' && Boolean(apiKey), provider: ['ollama', 'openai'].includes(provider) ? provider : 'offline', model: provider === 'offline' ? null : model }),
    async respond(data, signal) {
      if (provider === 'offline' || !['ollama', 'openai'].includes(provider)) return offlineNpcReply(data);
      if (provider === 'openai' && !apiKey) return offlineNpcReply(data, 'model_not_configured');
      const messages = npcModelMessages(data);
      try {
        const response = await upstream(`${baseUrl.replace(/\/$/, '')}${provider === 'ollama' ? '/api/chat' : '/chat/completions'}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', ...(apiKey && provider === 'openai' ? { Authorization: `Bearer ${apiKey}` } : {}) },
          signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(timeout)]) : AbortSignal.timeout(timeout),
          body: JSON.stringify(provider === 'ollama' ? { model, messages, stream: false, format: 'json', options: { temperature: .35, num_predict: 240 } } : { model, messages, temperature: .35, max_tokens: 260, response_format: { type: 'json_object' } }),
        });
        if (!response.ok) throw Error('provider failure');
        const completion = await response.json(), text = provider === 'ollama' ? completion.message?.content : completion.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || text.length > 6000) throw Error('invalid output');
        const parsed = validateNpcReply(JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')));
        if (!parsed) throw Error('invalid action or dialogue');
        if (!safeNpcSemantics(parsed, data)) return offlineNpcReply(data, 'model_reply_rejected');
        return { ...parsed, source: 'model', provider, model };
      } catch { return offlineNpcReply(data, signal?.aborted ? 'request_cancelled' : 'provider_failed_or_timeout'); }
    },
  };
}




