/** One-off job owned by the current development task. Formal capture is hard-gated to 07:00 Beijing. */
import { mkdir, readFile, writeFile, access, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { withRecordingBrowser, delay } from './recording/browser-cdp.mjs';
import { visibleDemoDecision, keyboardForWorldDecision } from './demo-pilot.mjs';

const configPath = resolve(process.argv[2] ?? 'work/v11/recording-job.json');
const startAt = Date.parse('2026-12-01T07:00:00+08:00');
const statusPath = resolve('work/v11/recording-status.json');
await mkdir(resolve('work/v11'), { recursive: true });
const status = async value => writeFile(statusPath, JSON.stringify({ at: new Date().toISOString(), pid: process.pid, ...value }, null, 2));
async function waitUntil(time) { while (Date.now() < time) await delay(Math.min(30_000, time - Date.now())); }
async function command(binary, args) {
  await new Promise((resolve, reject) => { const child = spawn(binary, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); let tail = ''; child.stderr.on('data', data => { tail = (tail + data).slice(-8000); }); child.on('error', reject); child.on('close', code => code === 0 ? resolve() : reject(Error(`${binary} exited ${code}: ${tail}`))); });
}
try {
  await status({ phase: 'scheduled', startAt: '2026-12-01 07:00:00 Asia/Shanghai', captureStarted: false });
  // Only preload the isolated page during the final minute; no recording starts before the requested time.
  await waitUntil(startAt - 60_000);
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  if (!config.gameUrl || !config.approvedCandidate || !config.sourceManifest) throw Error('Recording candidate must be explicitly frozen and supplied before capture');
  const sourceManifest = JSON.parse(await readFile(config.sourceManifest, 'utf8'));
  if (!sourceManifest.stable || !sourceManifest.snapshot || !Object.keys(sourceManifest.hashes ?? {}).length) throw Error('Recording source has no stable snapshot manifest');
  for (const [file, expected] of Object.entries(sourceManifest.hashes)) {
    const actual = createHash('sha256').update(await readFile(join(sourceManifest.snapshot, file))).digest('hex');
    if (actual !== expected) throw Error(`Frozen recording source changed: ${file}`);
  }
  const folder = resolve(config.outputDirectory), framesDirectory = join(folder, 'frames');
  try { await access(join(folder, 'recording-report.json')); throw Error('Existing recording is protected; choose a new take directory'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  try { if ((await readdir(framesDirectory)).length) throw Error('Partial take is protected; choose a new take directory'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  await mkdir(framesDirectory, { recursive: true });
  const width = config.width ?? 1920, height = config.height ?? 1080;
  await withRecordingBrowser({ port: 9350, width, height, profile: join(folder, 'chrome-profile') }, async ({ send, evaluate, on, key, errors }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.removeItem('betray-muted')}catch{}" });
    await send('Page.navigate', { url: config.gameUrl });
    let loaded = false;
    for (let i = 0; i < 300; i++) { loaded = await evaluate("Boolean(window.__learningTest?.captureAudio&&Object.values(window.__learningTest.snapshot().graphics.modelStatus).every(status=>status==='model')&&!document.querySelector('#start').disabled)"); if (loaded) break; await delay(100); }
    if (!loaded) throw Error('Frozen recording page or its character assets did not load');
    await evaluate("document.querySelector('#sound').click();document.querySelector('#sound').click();true", true);
    await evaluate(`(async()=>{window.__demoHit=(await import('/src/enemy-combat.ts')).isEnemyHit;window.__demoPolicy=${visibleDemoDecision.toString()};window.__demoMemory={};const tag=document.createElement('div');tag.textContent='开发实机演示 · 自动输入 · 游戏原声 / 无配音';Object.assign(tag.style,{position:'fixed',top:'48px',left:'50%',transform:'translateX(-50%)',zIndex:'999',pointerEvents:'none',font:'12px Microsoft YaHei,sans-serif',color:'#dce8e7',textShadow:'0 1px 3px #000',background:'#0d1924a0',padding:'3px 9px',borderRadius:'3px'});document.body.append(tag);return true})()`);
    await status({ phase: 'armed', captureStarted: false, gameUrl: config.gameUrl, width, height });
    await waitUntil(startAt);
    if (Date.now() < startAt) throw Error('Formal recording cannot start before 07:00 Beijing');
    const frames = [], writes = []; let active = true;
    const removeListener = on('Page.screencastFrame', event => {
      void send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(error => errors.push(String(error)));
      if (!active) return;
      const index = frames.length, file = join(framesDirectory, `frame-${String(index).padStart(6, '0')}.jpg`);
      const timestamp = event.metadata.timestamp > 1e9 ? event.metadata.timestamp : Date.now() / 1000;
      frames.push({ index, file, timestamp }); writes.push(writeFile(file, Buffer.from(event.data, 'base64')).catch(error => { errors.push(`Frame write failed: ${error.message}`); }));
    });
    const audioStarted = await evaluate(`(()=>{const stream=window.__learningTest.captureAudio();if(!stream?.getAudioTracks().length)throw Error('Actual game mix is unavailable');if(!MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))throw Error('Opus capture unavailable');window.__demoAudioChunks=[];window.__demoAudioRecorder=new MediaRecorder(stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});window.__demoAudioRecorder.ondataavailable=e=>{if(e.data.size)window.__demoAudioChunks.push(e.data)};window.__demoAudioStarted=Date.now()/1000;window.__demoAudioRecorder.start(1000);return window.__demoAudioStarted})()`);
    await send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
    await status({ phase: 'recording', captureStarted: true, actualStartedAt: new Date().toISOString(), width, height });
    await delay(3000); await evaluate("document.querySelector('#start').click();true", true);
    if (config.cameraOrbit !== false) {
      const x = Math.round(width / 2), y = Math.round(height / 2);
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'right', buttons: 2, clickCount: 1, x, y });
      for (let i = 1; i <= 5; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', button: 'right', buttons: 2, x: x - i * 15, y: y + i * 2 }); await delay(20); }
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'right', buttons: 0, clickCount: 1, x: x - 75, y: y + 10 });
    }
    const pressed = new Set(), milestones = [], gameplayStarted = Date.now(); let previousAuthorization = -1, last;
    while (Date.now() - gameplayStarted < 200_000) {
      last = await evaluate('window.__demoPolicy(window.__learningTest.snapshot(),window.__demoMemory,window.__demoHit)');
      if (last.authorizations !== previousAuthorization || last.result || last.paused) { milestones.push({ wallSeconds: (Date.now() - gameplayStarted) / 1000, ...last }); previousAuthorization = last.authorizations; await status({ phase: 'recording', captureStarted: true, frames: frames.length, last, milestones }); }
      if (last.result || last.paused) break;
      const wanted = keyboardForWorldDecision(last);
      if (last.freshAttack && pressed.has('KeyJ')) { await key('KeyJ', 'keyUp'); pressed.delete('KeyJ'); }
      for (const code of [...pressed]) if (!wanted.has(code)) { await key(code, 'keyUp'); pressed.delete(code); }
      for (const code of wanted) if (!pressed.has(code)) { await key(code); pressed.add(code); }
      // Dodge is edge-triggered too. A rejected early attempt must be retryable
      // through a new physical key edge, rather than remaining held forever.
      for (const code of ['KeyU', 'KeyO', 'KeyP', 'KeyI', 'KeyF', 'KeyK']) if (pressed.has(code)) { await key(code, 'keyUp'); pressed.delete(code); }
      if (last.command === 'heavy') { await key('KeyH'); await delay(45); await key('KeyH', 'keyUp'); }
      await delay(40);
    }
    for (const code of pressed) await key(code, 'keyUp');
    await delay(4000);
    const finalGame = await evaluate(`(()=>{const s=window.__learningTest.snapshot(),g=s.game;return{screen:s.screen,result:g.result,tick:g.tick,seconds:g.elapsed,hp:g.hp,bossHp:g.bossHp,authorizations:g.protocol.authorizations,position:g.playerPosition,damage:g.damageDealt,summary:g.summary,counts:g.combatActionCounts}})()`);
    active = false; await send('Page.stopScreencast'); removeListener(); await Promise.all(writes);
    const audioDataUrl = await evaluate(`new Promise(resolve=>{window.__demoAudioRecorder.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob(window.__demoAudioChunks,{type:'audio/webm'}))};window.__demoAudioRecorder.stop()})`);
    const audioFile = join(folder, 'game-original-audio.webm'); await writeFile(audioFile, Buffer.from(audioDataUrl.split(',')[1], 'base64'));
    if (frames.length < 30) throw Error('Insufficient actual page frames');
    const frameEnd = frames.at(-1).timestamp + 1 / 30, duration = frameEnd - frames[0].timestamp;
    const quote = text => `'${text.replaceAll(String.fromCharCode(92), '/').replaceAll("'", "'\\''")}'`;
    const manifest = frames.map((frame, i) => `file ${quote(frame.file)}\nduration ${Math.max(.001, (frames[i + 1]?.timestamp ?? frameEnd) - frame.timestamp).toFixed(6)}`).join('\n') + `\nfile ${quote(frames.at(-1).file)}\n`;
    const concatFile = join(folder, 'frames.ffconcat'); await writeFile(concatFile, manifest);
    await writeFile(join(folder, 'frame-timestamps.json'), JSON.stringify(frames.map(({index,timestamp})=>({index,timestamp})),null,2));
    const output = join(folder, 'main-demo-actual-gameplay.mp4'), offset = Math.max(0, frames[0].timestamp - audioStarted);
    await status({ phase: 'encoding', captureStarted: true, frames: frames.length, duration, last });
    await command('ffmpeg', ['-hide_banner', '-n', '-f', 'concat', '-safe', '0', '-i', concatFile, '-i', audioFile, '-map', '0:v:0', '-map', '1:a:0', '-vf', 'fps=30,format=yuv420p', '-af', `atrim=start=${offset.toFixed(6)},asetpts=PTS-STARTPTS,apad`, '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', '-t', duration.toFixed(6), '-movflags', '+faststart', output]);
    const gaps = frames.slice(1).map((f, i) => f.timestamp - frames[i].timestamp).sort((a, b) => a - b);
    const report = { createdAt: new Date().toISOString(), recordingStartedAt: new Date(audioStarted * 1000).toISOString(), gameplayStartedAt: new Date(gameplayStarted).toISOString(), gameplayVideoOffset: gameplayStarted / 1000 - frames[0].timestamp, output, gameUrl: config.gameUrl, candidateManifest: config.sourceManifest, verifiedSourceFiles: Object.keys(sourceManifest.hashes).length, width, height, frames: frames.length, duration, captureAverageFps: frames.length / duration, p95CaptureGapSeconds: gaps[Math.floor(gaps.length * .95)], maxCaptureGapSeconds: gaps.at(-1), audioVideoStartOffset: offset, milestones, outcome: last, finalGame, errors, narrated: false, actualGameAudio: true, inputMethod: 'Automated CDP keyboard input, explicitly labelled on-screen. No manual advance or blood/permission/result mutation.', status: last?.result === 'win' && !errors.length ? 'CAPTURED_PENDING_MEDIA_QC' : 'CAPTURED_NEEDS_REVIEW' };
    await writeFile(join(folder, 'recording-report.json'), JSON.stringify(report, null, 2)); await status({ phase: 'captured', ...report }); console.log(JSON.stringify(report));
  });
} catch (error) { await status({ phase: 'failed', error: error.stack ?? String(error) }); console.error(error); process.exitCode = 1; }
