/** Keeps no browser/audio/capture active; loads the latest frozen recorder at 06:59 Beijing. */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, appendFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const config = resolve(process.argv[2] ?? 'work/v11/recording-job.json');
const wake = Date.parse('2026-12-01T06:59:00+08:00'), root = resolve('work/v11');
await mkdir(root, { recursive: true });
const status = { at: new Date().toISOString(), pid: process.pid, phase: 'scheduled', startAt: '2026-12-01 07:00:00 Asia/Shanghai', captureStarted: false, launcher: 'late-load recorder at 06:59' };
await writeFile(resolve(root, 'recording-status.json'), JSON.stringify(status, null, 2));
while (Date.now() < wake) await new Promise(resolve => setTimeout(resolve, Math.min(30_000, wake - Date.now())));
const child = spawn(process.execPath, [resolve('scripts/record-demo.mjs'), config], { cwd: process.cwd(), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
for (const output of [child.stdout, child.stderr]) output.on('data', data => { void appendFile(resolve(root, 'recording-job.log'), data).catch(() => {}); });
await writeFile(resolve(root, 'recording-launcher.json'), JSON.stringify({ ...status, launchedAt: new Date().toISOString(), childPid: child.pid }, null, 2));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { child.kill(); process.exit(1); });
process.exitCode = await new Promise((resolve, reject) => { child.on('error', reject); child.on('close', code => resolve(code ?? 1)); });
