#!/usr/bin/env node
/** Attribute-aware, lossy GLB LOD candidate generation. Originals are never written. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { MeshoptSimplifier } from 'meshoptimizer';

const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const COMPONENT_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const aligned = n => (n + 3) & ~3;

export function parseGlb(bytes) {
  if (bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) throw Error('Expected a complete glTF 2 GLB');
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    if (offset + 8 + length > bytes.length) throw Error('Truncated GLB chunk');
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'));
    else if (type === 0x004e4942) binary = data;
    offset += 8 + length;
  }
  if (!json || !binary || json.buffers?.length !== 1 || json.buffers[0].uri) throw Error('Only a single embedded GLB binary buffer is supported');
  return { json, binary };
}
function encodeGlb(json, binary) {
  const text = Buffer.from(JSON.stringify(json)), jsonSize = aligned(text.length), binSize = aligned(binary.length);
  const result = Buffer.alloc(12 + 8 + jsonSize + 8 + binSize);
  result.writeUInt32LE(0x46546c67, 0); result.writeUInt32LE(2, 4); result.writeUInt32LE(result.length, 8);
  result.writeUInt32LE(jsonSize, 12); result.writeUInt32LE(0x4e4f534a, 16); result.fill(32, 20, 20 + jsonSize); text.copy(result, 20);
  result.writeUInt32LE(binSize, 20 + jsonSize); result.writeUInt32LE(0x004e4942, 24 + jsonSize); binary.copy(result, 28 + jsonSize);
  return result;
}
function accessorBytes(json, binary, index) {
  const a = json.accessors[index], view = json.bufferViews[a?.bufferView];
  if (!a || !view || a.sparse || view.buffer !== 0 || view.extensions?.EXT_meshopt_compression || view.extensions?.KHR_meshopt_compression) throw Error(`Unsupported accessor ${index}: sparse, external or compressed`);
  const elementSize = COMPONENTS[a.type] * COMPONENT_BYTES[a.componentType], stride = view.byteStride ?? elementSize;
  if (!elementSize || stride < elementSize) throw Error(`Unsupported accessor layout ${index}`);
  const start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  if (start + (a.count - 1) * stride + elementSize > binary.length) throw Error(`Accessor ${index} is outside BIN`);
  const bytes = Buffer.alloc(a.count * elementSize);
  for (let i = 0; i < a.count; i++) binary.copy(bytes, i * elementSize, start + i * stride, start + i * stride + elementSize);
  return { accessor: a, bytes, elementSize };
}
function floats(data) {
  const { accessor: a, bytes } = data, count = a.count * COMPONENTS[a.type], values = new Float32Array(count), size = COMPONENT_BYTES[a.componentType];
  const readers = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  for (let i = 0; i < count; i++) {
    let value = bytes[readers[a.componentType]](i * size);
    if (a.normalized && a.componentType !== 5126) value = a.componentType === 5120 ? Math.max(-1, value / 127) : a.componentType === 5122 ? Math.max(-1, value / 32767) : value / (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295);
    if (!Number.isFinite(value)) throw Error('Non-finite vertex attribute');
    values[i] = value;
  }
  return values;
}
function integerIndices(data) {
  const { accessor: a, bytes } = data;
  const reader = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE' }[a.componentType];
  if (a.type !== 'SCALAR' || a.normalized || !reader) throw Error('Indices must be unsigned, non-normalized SCALAR values');
  // Do not convert indices through Float32: that corrupts integers above 2^24.
  const size = COMPONENT_BYTES[a.componentType];
  return Uint32Array.from({ length: a.count }, (_, i) => bytes[reader](i * size));
}
function bounds(values, width) {
  const min = Array(width).fill(Infinity), max = Array(width).fill(-Infinity);
  for (let i = 0; i < values.length; i++) { const c = i % width; min[c] = Math.min(min[c], values[i]); max[c] = Math.max(max[c], values[i]); }
  return { min, max };
}
function jpegSize(bytes) {
  if (bytes[0] !== 255 || bytes[1] !== 216) return null;
  let i = 2;
  while (i + 8 < bytes.length) {
    if (bytes[i] !== 255) { i++; continue; }
    const marker = bytes[i + 1]; i += 2;
    if (marker === 216 || marker === 217 || marker >= 208 && marker <= 215) continue;
    const length = bytes.readUInt16BE(i);
    if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker)) return { width: bytes.readUInt16BE(i + 5), height: bytes.readUInt16BE(i + 3) };
    if (length < 2) break; i += length;
  }
  return null;
}

export async function optimizeCharacter(input, output, options = {}) {
  const targetTriangles = options.targetTriangles ?? 20000, maxTriangles = options.maxTriangles ?? 30000;
  const preserveSeams = options.allowPermissive !== true;
  if (!Number.isSafeInteger(targetTriangles) || targetTriangles < 4 || maxTriangles < targetTriangles) throw Error('Invalid triangle budgets');
  const sourcePath = resolve(input), destinationPath = resolve(output);
  if (sourcePath.toLowerCase() === destinationPath.toLowerCase()) throw Error('Output must be different from original');
  const started = Date.now(), sourceBytes = await readFile(sourcePath), { json: source, binary } = parseGlb(sourceBytes);
  const json = structuredClone(source), outputViews = [], outputAccessors = [], chunks = [];
  let byteOffset = 0;
  const append = (bytes, target) => {
    const index = outputViews.length;
    outputViews.push({ buffer: 0, byteOffset, byteLength: bytes.length, ...(target ? { target } : {}) });
    chunks.push(bytes, Buffer.alloc(aligned(bytes.length) - bytes.length)); byteOffset += aligned(bytes.length); return index;
  };
  const putAccessor = (a, bytes, target) => {
    const index = outputAccessors.length, clean = structuredClone(a); delete clean.sparse; delete clean.extensions;
    outputAccessors.push({ ...clean, bufferView: append(bytes, target), byteOffset: 0 }); return index;
  };
  const originalAccessorCopies = new Map();
  const copyAccessor = index => {
    if (!originalAccessorCopies.has(index)) { const data = accessorBytes(source, binary, index); originalAccessorCopies.set(index, putAccessor(data.accessor, data.bytes)); }
    return originalAccessorCopies.get(index);
  };
  const primitives = source.meshes.flatMap((mesh, meshIndex) => mesh.primitives.map((p, primitiveIndex) => ({ p, meshIndex, primitiveIndex })));
  if (!primitives.length) throw Error('No mesh primitives');
  const originalTriangles = primitives.reduce((total, { p }) => total + (p.indices !== undefined ? source.accessors[p.indices].count : source.accessors[p.attributes.POSITION].count) / 3, 0);
  await MeshoptSimplifier.ready;
  const reports = [];
  for (const { p, meshIndex, primitiveIndex } of primitives) {
    if ((p.mode ?? 4) !== 4 || p.extensions?.KHR_draco_mesh_compression) throw Error('Only uncompressed triangle primitives are supported');
    const attributes = Object.fromEntries(Object.entries(p.attributes).map(([name, index]) => [name, accessorBytes(source, binary, index)]));
    const position = floats(attributes.POSITION), vertexCount = attributes.POSITION.accessor.count;
    if (attributes.POSITION.accessor.type !== 'VEC3') throw Error('POSITION must be VEC3');
    const indices = p.indices === undefined ? Uint32Array.from({ length: vertexCount }, (_, i) => i) : integerIndices(accessorBytes(source, binary, p.indices));
    if (indices.length % 3 || indices.some(i => i >= vertexCount)) throw Error('Invalid triangle indices');
    const attributeNames = ['NORMAL', 'TEXCOORD_0'].filter(name => attributes[name]);
    const attributeValues = attributeNames.map(name => floats(attributes[name])), stride = attributeNames.reduce((n, name) => n + COMPONENTS[attributes[name].accessor.type], 0);
    const attributeStream = new Float32Array(vertexCount * stride), weights = [];
    let componentOffset = 0;
    attributeNames.forEach((name, stream) => {
      const width = COMPONENTS[attributes[name].accessor.type];
      for (let i = 0; i < vertexCount; i++) for (let c = 0; c < width; c++) attributeStream[i * stride + componentOffset + c] = attributeValues[stream][i * width + c];
      for (let c = 0; c < width; c++) weights.push(name === 'TEXCOORD_0' ? 2 : .5);
      componentOffset += width;
    });
    const inputTriangles = indices.length / 3, target = Math.max(1, Math.min(inputTriangles, Math.floor(targetTriangles * inputTriangles / originalTriangles)));
    const maximum = Math.max(target, Math.floor(maxTriangles * inputTriangles / originalTriangles));
    let simplified = indices, achievedError = 0; const attempts = [];
    const plan = preserveSeams ? [{ error: .005, flags: ['Regularize'] }, { error: .01, flags: ['Regularize'] }] : [{ error: .005, flags: ['Regularize'] }, { error: .02, flags: ['Regularize'] }, { error: .02, flags: ['Regularize', 'Permissive'] }, { error: .05, flags: ['Regularize', 'Permissive'] }, { error: .1, flags: ['Regularize', 'Permissive'] }, { error: .2, flags: ['Regularize', 'Permissive'] }];
    if (inputTriangles > target) for (const attempt of plan) {
      process.stdout.write(`Simplify ${meshIndex}/${primitiveIndex}: ${inputTriangles} -> ${target}, error ${attempt.error}, ${attempt.flags.join('+')}\n`);
      const result = stride ? MeshoptSimplifier.simplifyWithAttributes(indices, position, 3, attributeStream, stride, weights, null, target * 3, attempt.error, attempt.flags) : MeshoptSimplifier.simplify(indices, position, 3, target * 3, attempt.error, attempt.flags);
      attempts.push({ ...attempt, triangles: result[0].length / 3, achievedError: result[1] });
      if (result[0].length <= simplified.length) [simplified, achievedError] = result;
      if (simplified.length / 3 <= target * 1.05 || preserveSeams && simplified.length / 3 <= maximum) break;
    }
    if (simplified.length / 3 > maximum) throw Error(`Could not reach maximum ${maximum} triangles safely; best ${simplified.length / 3}. No output written.`);
    const finalIndices = new Uint32Array(simplified), [remap, compactVertices] = MeshoptSimplifier.compactMesh(finalIndices);
    const outputPrimitive = json.meshes[meshIndex].primitives[primitiveIndex];
    function compactAccessor(data) {
      if (data.accessor.count !== vertexCount) throw Error('Vertex attributes have inconsistent counts');
      const bytes = Buffer.alloc(compactVertices * data.elementSize);
      for (let oldIndex = 0; oldIndex < remap.length; oldIndex++) if (remap[oldIndex] !== 0xffffffff) data.bytes.copy(bytes, remap[oldIndex] * data.elementSize, oldIndex * data.elementSize, (oldIndex + 1) * data.elementSize);
      const a = { ...data.accessor, count: compactVertices };
      if (a.min || a.max) Object.assign(a, bounds(floats({ accessor: a, bytes }), COMPONENTS[a.type]));
      return putAccessor(a, bytes, 34962);
    }
    outputPrimitive.attributes = Object.fromEntries(Object.entries(attributes).map(([name, data]) => [name, compactAccessor(data)]));
    if (p.targets) outputPrimitive.targets = p.targets.map(target => Object.fromEntries(Object.entries(target).map(([name, index]) => [name, compactAccessor(accessorBytes(source, binary, index))])));
    const IndexType = compactVertices <= 65535 ? Uint16Array : Uint32Array, packedIndices = new IndexType(finalIndices);
    outputPrimitive.indices = putAccessor({ componentType: IndexType === Uint16Array ? 5123 : 5125, count: packedIndices.length, type: 'SCALAR', min: [0], max: [compactVertices - 1] }, Buffer.from(packedIndices.buffer), 34963);
    reports.push({ meshIndex, primitiveIndex, inputTriangles, outputTriangles: finalIndices.length / 3, inputVertices: vertexCount, outputVertices: compactVertices, preservedAttributes: Object.keys(attributes), metric: 'meshoptimizer weighted attribute error, not a guarantee of visual identity', achievedError, attempts, inputBounds: bounds(position, 3), outputBounds: { min: outputAccessors[outputPrimitive.attributes.POSITION].min, max: outputAccessors[outputPrimitive.attributes.POSITION].max } });
  }
  for (const skin of json.skins ?? []) if (skin.inverseBindMatrices !== undefined) skin.inverseBindMatrices = copyAccessor(skin.inverseBindMatrices);
  for (const animation of json.animations ?? []) for (const sampler of animation.samplers) { sampler.input = copyAccessor(sampler.input); sampler.output = copyAccessor(sampler.output); }
  for (const node of json.nodes ?? []) if (node.extensions?.EXT_mesh_gpu_instancing) for (const key of Object.keys(node.extensions.EXT_mesh_gpu_instancing.attributes)) node.extensions.EXT_mesh_gpu_instancing.attributes[key] = copyAccessor(node.extensions.EXT_mesh_gpu_instancing.attributes[key]);
  const images = [];
  for (let i = 0; i < (source.images ?? []).length; i++) {
    const image = source.images[i];
    if (image.bufferView === undefined) { if (image.uri && !image.uri.startsWith('data:')) throw Error('External image URI is not supported'); continue; }
    const view = source.bufferViews[image.bufferView], bytes = binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    json.images[i].bufferView = append(bytes); images.push({ index: i, mimeType: image.mimeType, bytes: bytes.length, sha256: sha256(bytes), dimensions: image.mimeType === 'image/jpeg' ? jpegSize(bytes) : null });
  }
  json.bufferViews = outputViews; json.accessors = outputAccessors; json.buffers = [{ byteLength: byteOffset }];
  json.asset.generator = `${source.asset.generator ?? 'GLB'}; attribute-aware LOD via meshoptimizer 1.1.1`;
  json.extras = { ...json.extras, characterOptimization: { lossy: true, targetTriangles, maxTriangles, permissiveAllowed: !preserveSeams, attributesPreserved: true, embeddedImagesUnchanged: true } };
  const optimizedBytes = encodeGlb(json, Buffer.concat(chunks)), verified = parseGlb(optimizedBytes);
  for (const image of images) { const v = verified.json.bufferViews[verified.json.images[image.index].bufferView]; if (sha256(verified.binary.subarray(v.byteOffset, v.byteOffset + v.byteLength)) !== image.sha256) throw Error('Embedded texture changed unexpectedly'); }
  const outputTriangles = reports.reduce((n, p) => n + p.outputTriangles, 0);
  if (outputTriangles > maxTriangles) throw Error('Combined triangle budget exceeded');
  const report = { sourcePath, outputPath: destinationPath, lossy: true, permissiveAllowed: !preserveSeams, targetReached: outputTriangles <= targetTriangles * 1.05, visualAcceptance: 'pending: inspect silhouette, face, hair, clothing, UV seams and animation before production', targetTriangles, maxTriangles, sourceBytes: sourceBytes.length, outputBytes: optimizedBytes.length, sourceSha256: sha256(sourceBytes), outputSha256: sha256(optimizedBytes), inputTriangles: originalTriangles, outputTriangles, inputVertices: reports.reduce((n, p) => n + p.inputVertices, 0), outputVertices: reports.reduce((n, p) => n + p.outputVertices, 0), texturesByteIdentical: true, images, primitives: reports, seconds: (Date.now() - started) / 1000 };
  await mkdir(dirname(destinationPath), { recursive: true });
  await writeFile(destinationPath, optimizedBytes, { flag: options.overwrite ? 'w' : 'wx' });
  await writeFile(`${destinationPath}.report.json`, JSON.stringify(report, null, 2));
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), input = args[0], output = args[1];
  if (!input || !output) { console.error('Usage: node scripts/optimize-character.mjs input.glb output.glb [--target 20000] [--max 30000] [--preserve-seams(default)] [--allow-permissive] [--overwrite]'); process.exitCode = 1; }
  else {
    const option = (name, fallback) => args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback;
    const report = await optimizeCharacter(input, output, { targetTriangles: option('--target', 20000), maxTriangles: option('--max', 30000), allowPermissive: args.includes('--allow-permissive') && !args.includes('--preserve-seams'), overwrite: args.includes('--overwrite') });
    console.log(JSON.stringify({ output: report.outputPath, triangles: report.outputTriangles, vertices: report.outputVertices, bytes: report.outputBytes, texturesByteIdentical: report.texturesByteIdentical, seconds: report.seconds }));
  }
}
