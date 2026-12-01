/** Produce a dependency-free HTML file that also runs from file://. */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
let html = await readFile(resolve(dist, 'index.html'), 'utf8');
const threeLicense = await readFile(resolve(dist, '../node_modules/three/LICENSE'), 'utf8');
html = html.replace('<head>', () => `<head><!-- Three.js license\n${threeLicense.replaceAll('--', '—')}\n-->`);
async function asset(path) {
  const file = resolve(dist, path);
  if (!file.startsWith(dist + sep)) throw new Error('Asset escapes build directory');
  return readFile(file, 'utf8');
}
for (const match of [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g)]) {
  const code = (await asset(match[1])).replace(/<\/script/gi, '<\\/script');
  if (/\bimport\s*(?:\(|["'{*])/.test(code)) throw new Error('Standalone build cannot contain runtime imports');
  html = html.replace(match[0], () => `<script type="module">${code}</script>`);
}
for (const match of [...html.matchAll(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/g)]) {
  const css = await asset(match[1]);
  html = html.replace(match[0], () => `<style>${css}</style>`);
}
if (/<(?:script|link)\b[^>]*(?:src|href)="\.\/?assets\//.test(html)) throw new Error('Unbundled asset remains');
// The source checkout may use CRLF on Windows and LF on Linux. Keep the
// distributable byte-identical across both without changing rendered content.
html = html.replace(/\r\n?/g, '\n');
await writeFile(resolve(dist, '背叛算法.html'), html);
console.log(`Standalone HTML ready (${Math.round(Buffer.byteLength(html) / 1024)} KB).`);
