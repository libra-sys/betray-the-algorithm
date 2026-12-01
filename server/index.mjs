import { createServer } from 'node:http';
import { readFile, access } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createNpcResponder, validateNpcRequest } from './npc-dialogue.mjs';
const actions = ['attack', 'dodge', 'advance', 'retreat'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
export function createGameServer(config = {}) {
  const apiKey = config.apiKey ?? process.env.LLM_API_KEY;
  const baseUrl = config.baseUrl ?? process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1';
  const model = config.model ?? process.env.LLM_MODEL ?? 'gpt-4.1-mini';
  const upstream = config.fetchImpl ?? fetch;
  const npc = createNpcResponder(config);
  let requestTimes = [];
  let npcRequestTimes = [];
  const originValue = config.publicOrigin ?? process.env.APP_PUBLIC_ORIGIN;
  let publicOrigin;
  if (originValue) {
    const parsed = new URL(originValue);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) throw new Error('APP_PUBLIC_ORIGIN must be an HTTPS origin without credentials or a path');
    publicOrigin = parsed.origin;
  }
  const hostValues = config.allowedHosts ?? process.env.APP_ALLOWED_HOSTS ?? '';
  const allowedHosts = new Set((Array.isArray(hostValues) ? hostValues : hostValues.split(',')).map(h => h.trim().toLowerCase()).filter(Boolean));
  if ([...allowedHosts].some(h => !/^[a-z0-9.-]+(?::[0-9]+)?$/.test(h))) throw new Error('APP_ALLOWED_HOSTS requires exact host names, optionally with a port');
  if (publicOrigin) allowedHosts.add(new URL(publicOrigin).host);
  const localHost = host => /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host);
  const originAllowed = (host, origin) => localHost(host) ? origin === `http://${host}` : Boolean(publicOrigin && origin === publicOrigin && new URL(publicOrigin).host === host);
  let npcAvailability = { state: 'not_checked', checkedAt: null };
  return createServer(async (req, res) => {
    const json = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(data)); };
    try {
      // Exact hosts only; forwarded headers never grant trust.
      const host = String(req.headers.host ?? '').toLowerCase();
      if (!localHost(host) && !allowedHosts.has(host)) {
        json(403, { error: 'host rejected' }); return;
      }
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/health') {
        if (req.method !== 'GET') { json(405, { error: 'GET required' }); return; }
        let assetsReady = true;
        try { await access(resolve(root, 'index.html')); } catch { assetsReady = false; }
        json(assetsReady ? 200 : 503, { webserver: 'ready', assetsReady, npc: { ...npc.status(), availability: npcAvailability }, strategy: { configured: Boolean(apiKey), availability: 'not_checked' }, coreCombat: 'local_q_learning', modelRequiredForWebReadiness: false }); return;
      }
      if (url.pathname === '/api/npc/status') {
        if (req.method !== 'GET') { json(405, { error: 'GET required' }); return; }
        json(200, npc.status()); return;
      }
      if (url.pathname === '/api/npc/chat') {
        if (req.method !== 'POST') { json(405, { error: 'POST required' }); return; }
        const origin = req.headers.origin;
        if (origin && !originAllowed(host, origin)) { json(403, { error: 'origin rejected' }); return; }
        if (!String(req.headers['content-type']).startsWith('application/json')) { json(415, { error: 'JSON required' }); return; }
        let body = '';
        for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 18000) { json(413, { error: 'body too large' }); return; } }
        let data; try { data = validateNpcRequest(JSON.parse(body)); } catch { /* Invalid JSON is rejected below. */ }
        if (!data) { json(400, { error: 'invalid NPC request' }); return; }
        npcRequestTimes = npcRequestTimes.filter(t => Date.now() - t < 60000);
        if (npcRequestTimes.length >= 30) { json(429, { error: 'NPC rate limit' }); return; }
        npcRequestTimes.push(Date.now());
        const controller = new AbortController();
        res.once('close', () => { if (!res.writableEnded) controller.abort(); });
        const reply = await npc.respond(data, controller.signal);
        if (reply.source === 'model' || ['provider_failed_or_timeout', 'model_reply_rejected'].includes(reply.reason)) npcAvailability = { state: reply.source === 'model' ? 'observed_available' : 'last_request_failed', checkedAt: new Date().toISOString() };
        if (!res.destroyed) json(200, reply); return;
      }
      if (url.pathname === '/api/strategy') {
        if (req.method !== 'POST') { json(405, { error: 'POST required' }); return; }
        // No CORS: browser writes must match the explicitly trusted origin.
        const origin = req.headers.origin;
        if (origin && !originAllowed(host, origin)) { json(403, { error: 'origin rejected' }); return; }
        if (!String(req.headers['content-type']).startsWith('application/json')) { json(415, { error: 'JSON required' }); return; }
        let body = '';
        for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 4096) { json(413, { error: 'body too large' }); return; } }
        let data;
        try { data = JSON.parse(body); } catch { json(400, { error: 'invalid JSON' }); return; }
        if (!Array.isArray(data?.history) || data.history.length > 24 || !data.history.every(a => actions.includes(a))) { json(400, { error: 'invalid history' }); return; }
        if (!apiKey) { json(200, { source: 'local', reason: 'model_not_configured' }); return; }
        requestTimes = requestTimes.filter(t => Date.now() - t < 60000);
        if (requestTimes.length >= 20) { json(200, { source: 'local', reason: 'rate_limited' }); return; }
        requestTimes.push(Date.now());
        try {
          const response = await upstream(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(1800),
            body: JSON.stringify({ model, temperature: 0, max_tokens: 50, response_format: { type: 'json_object' }, messages: [
              { role: 'system', content: 'Predict the next player action from chronological history. Return only JSON: {"action":"attack"}. Allowed actions: attack, dodge, advance, retreat. You cannot change combat timing, damage, or target position.' },
              { role: 'user', content: JSON.stringify({ history: data.history }) }
            ] })
          });
          if (!response.ok) throw new Error('provider failure');
          const completion = await response.json();
          const parsed = JSON.parse(completion.choices?.[0]?.message?.content ?? '{}');
          if (!actions.includes(parsed.action)) throw new Error('invalid output');
          json(200, { source: 'model', action: parsed.action });
        } catch { json(200, { source: 'local', reason: 'provider_failed_or_timeout' }); }
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { json(405, { error: 'method rejected' }); return; }
      const file = resolve(root, `.${decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)}`);
      if (!file.startsWith(root + sep)) { json(403, { error: 'forbidden' }); return; }
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
      const buffer = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }); res.end(req.method === 'HEAD' ? undefined : buffer);
    } catch { json(404, { error: 'not found' }); }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535');
  const host = process.env.HOST ?? '127.0.0.1';
  createGameServer().listen(port, host, () => console.log(`Game / strategy server listening on ${host}:${port}`));
}
