import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
export const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

/** Isolated native-GPU Chrome, with no Network domain or unrelated desktop/window capture. */
export async function withRecordingBrowser(options, run) {
  const port = options.port ?? 9350, profile = resolve(options.profile);
  await mkdir(profile, { recursive: true });
  const chrome = spawn(options.chrome ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--enable-unsafe-swiftshader', 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });
  let socket, send; const errors = [];
  try {
    let pages;
    for (let i = 0; i < 150; i++) { try { pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; } catch { await delay(100); } }
    const page = pages?.find(page => page.type === 'page'); if (!page) throw Error('Recording Chrome did not expose an isolated page');
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let sequence = 0; const pending = new Map(), handlers = new Map();
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.id) { const call = pending.get(message.id); if (call) { pending.delete(message.id); message.error ? call.reject(Error(message.error.message)) : call.resolve(message.result); } }
      else {
        if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
        for (const listener of handlers.get(message.method) ?? []) { try { listener(message.params); } catch (error) { errors.push(String(error)); } }
      }
    };
    send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence, timeout = setTimeout(() => { pending.delete(id); reject(Error(`CDP timeout: ${method}`)); }, 30_000);
      pending.set(id, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (expression, userGesture = false) => {
      const result = await send('Runtime.evaluate', { expression, userGesture, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      return result.result.value;
    };
    const on = (name, listener) => { const group = handlers.get(name) ?? new Set(); group.add(listener); handlers.set(name, group); return () => group.delete(listener); };
    const key = (code, type = 'keyDown') => {
      const character = code === 'Space' ? ' ' : code === 'Escape' ? 'Escape' : code.slice(-1).toLowerCase();
      return send('Input.dispatchKeyEvent', { type, key: character, code, windowsVirtualKeyCode: code === 'Escape' ? 27 : code === 'Space' ? 32 : code.charCodeAt(code.length - 1) });
    };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: options.width, height: options.height, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await run({ send, evaluate, on, key, errors });
  } finally {
    try { await send?.('Browser.close'); } catch { /* Isolated child may already have closed. */ }
    socket?.close(); chrome.kill();
  }
}
