/** Offline JPEG resizing only: preserves geometry, skin, animation and UV byte streams. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const [inputArg, outputArg, sizeArg = '2048'] = process.argv.slice(2);
if (!inputArg || !outputArg) throw new Error('Usage: node scripts/resize-glb-textures.mjs input.glb output.glb [2048]');
const input = resolve(inputArg), output = resolve(outputArg), size = Number(sizeArg);
if (input === output || !Number.isInteger(size) || size < 256 || size > 4096) throw new Error('Use a separate output and size 256..4096.');
const bytes = await readFile(input);
if (bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2) throw new Error('Expected GLB2.');
const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
const binStart = 28 + jsonLength, oldBin = bytes.subarray(binStart);
const scratch = resolve(dirname(output), `${basename(output, '.glb')}-textures`); await mkdir(scratch, { recursive: true });
const imageViews = new Map();
for (let i = 0; i < (gltf.images?.length ?? 0); i++) {
  const image = gltf.images[i];
  if (image.mimeType !== 'image/jpeg' || image.bufferView === undefined) throw new Error('Only embedded JPEG textures are supported by this offline helper.');
  const view = gltf.bufferViews[image.bufferView];
  await writeFile(resolve(scratch, `${i}.source.jpg`), oldBin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
  imageViews.set(image.bufferView, i);
}
const processResult = spawnSync('powershell.exe', ['-NoProfile', '-File', fileURLToPath(new URL('./resize-textures.ps1', import.meta.url)), '-InputDir', scratch, '-MaxSize', String(size)], { encoding: 'utf8', windowsHide: true });
if (processResult.status !== 0) throw new Error(processResult.stderr || processResult.error?.message || 'Texture resize failed.');
const chunks = []; let offset = 0;
for (let i = 0; i < gltf.bufferViews.length; i++) {
  const view = gltf.bufferViews[i];
  if ((view.buffer ?? 0) !== 0) throw new Error('Expected embedded single buffer.');
  const data = imageViews.has(i) ? await readFile(resolve(scratch, `${imageViews.get(i)}.resized.jpg`)) : oldBin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  const padding = (4 - offset % 4) % 4; if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding; }
  view.byteOffset = offset; view.byteLength = data.length; chunks.push(data); offset += data.length;
}
gltf.buffers = [{ byteLength: offset }];
gltf.asset.extras = { ...gltf.asset.extras, textureOptimization: `Embedded JPEG textures resized to at most ${size}px, quality 94. Geometry/UV/skin/animation preserved.` };
const json = Buffer.from(JSON.stringify(gltf)); const jsonPad = Buffer.alloc((4 - json.length % 4) % 4, 32);
const bin = Buffer.concat([...chunks, Buffer.alloc((4 - offset % 4) % 4)]);
const header = Buffer.alloc(20); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + jsonPad.length + bin.length, 8); header.writeUInt32LE(json.length + jsonPad.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
const binHeader = Buffer.alloc(8); binHeader.writeUInt32LE(bin.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
await mkdir(dirname(output), { recursive: true }); await writeFile(output, Buffer.concat([header, json, jsonPad, binHeader, bin]));
console.log(JSON.stringify({ input, output, textureCount: imageViews.size, maxSize: size, originalBytes: bytes.length, outputBytes: 28 + json.length + jsonPad.length + bin.length }));
