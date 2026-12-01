import { defineConfig, loadEnv, type Connect } from 'vite';
import { createGameServer } from './server/index.mjs';

export default defineConfig(({ mode }) => {
  // Same-process development API: no second Node listener, no client-side keys.
  const env = loadEnv(mode, process.cwd(), '');
  const attachApi = (middlewares: Connect.Server) => {
    const api = createGameServer({
      npcProvider: env.NPC_PROVIDER ?? 'offline', npcBaseUrl: env.NPC_BASE_URL,
      npcModel: env.NPC_MODEL, npcApiKey: env.NPC_API_KEY,
      npcTimeoutMs: Number(env.NPC_TIMEOUT_MS || 25000),
      apiKey: env.LLM_API_KEY, baseUrl: env.LLM_BASE_URL, model: env.LLM_MODEL,
    });
    middlewares.use((request, response, next) => {
      if (request.url?.startsWith('/api/')) api.emit('request', request, response);
      else next();
    });
  };
  return {
    base: './',
    plugins: [{ name: 'court-local-api', configureServer: server => attachApi(server.middlewares), configurePreviewServer: server => attachApi(server.middlewares) }],
    build: { assetsInlineLimit: Infinity, modulePreload: false },
    server: { watch: { usePolling: true, interval: 300, ignored: ['**/work/**', '**/design/**', '**/dist/**'] } },
  };
});
