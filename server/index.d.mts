import type { Server } from 'node:http';
export interface GameServerConfig {
  publicOrigin?: string; allowedHosts?: string | string[];
  fetchImpl?: typeof fetch; npcFetchImpl?: typeof fetch;
  npcProvider?: string; npcBaseUrl?: string; npcModel?: string; npcApiKey?: string; npcTimeoutMs?: number;
  apiKey?: string; baseUrl?: string; model?: string;
}
export function createGameServer(config?: GameServerConfig): Server;
