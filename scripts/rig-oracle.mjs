/** ORACLE-only local initial skinning. Requires the shared rig-character.mjs and UV color samples from work/oracle-rig-review.html. */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const inputPath = resolve(process.argv[2] ?? resolve(project, 'work/oracle-seam-preserved.glb'));
const outputPath = resolve(process.argv[3] ?? resolve(project, 'work/oracle-rigged.glb'));
const colorsPath = resolve(process.argv[4] ?? resolve(project, 'work/oracle-seam-colors.json'));
if (inputPath === outputPath) throw new Error('Initial rig must not overwrite its source.');
function decode(buffer) {
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected GLB');
  let json, bin; for (let offset = 12; offset < buffer.length;) { const length = buffer.readUInt32LE(offset), type = buffer.readUInt32LE(offset + 4), chunk = buffer.subarray(offset + 8, offset + 8 + length); if (type === 0x4e4f534a) json = JSON.parse(chunk.toString()); if (type === 0x004e4942) bin = chunk; offset += length + 8; }
  return { json, bin };
}
function encode(json, bin) {
  json.buffers = [{ byteLength: bin.length }]; const j = Buffer.from(JSON.stringify(json)), jp = Buffer.alloc((4 - j.length % 4) % 4, 32), bp = Buffer.alloc((4 - bin.length % 4) % 4);
  const jh = Buffer.alloc(8), bh = Buffer.alloc(8), h = Buffer.alloc(12); jh.writeUInt32LE(j.length + jp.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(bin.length + bp.length, 0); bh.writeUInt32LE(0x004e4942, 4); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 16 + j.length + jp.length + bin.length + bp.length, 8); return Buffer.concat([h, jh, j, jp, bh, bin, bp]);
}
const input = await readFile(inputPath), original = decode(input), primitive = original.json.meshes[0].primitives[0];
const position = original.json.accessors[primitive.attributes.POSITION], height = position.max[1] - position.min[1], baseY = position.min[1];
const colors = JSON.parse(await readFile(colorsPath, 'utf8'));
if (colors.length !== position.count) throw new Error(`UV samples ${colors.length} != vertices ${position.count}; resample the exact input model first.`);
function readAttribute(accessorId) {
  const a = original.json.accessors[accessorId], view = original.json.bufferViews[a.bufferView], width = a.type === 'VEC3' ? 3 : 1, bytes = a.componentType === 5123 ? 2 : 4, read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt32LE';
  const values = new Float32Array(a.count * width);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) values[i * width + k] = original.bin[read]((view.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (view.byteStride ?? bytes * width) + k * bytes);
  return values;
}
// A sleeve may be very close to the coat in space, but reaches the torso through its shoulder surface.
// Classify that branch by geodesic distance, welding only coincident UV-seam positions for adjacency.
function surfaceArmRegions() {
  const positions = readAttribute(primitive.attributes.POSITION), indices = readAttribute(primitive.indices), weld = new Map(), groups = [], representatives = new Uint32Array(position.count), flags = [];
  for (let i = 0; i < position.count; i++) {
    const p = [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]], key = p.map(v => Math.round(v * 1e5)).join(',');
    let id = weld.get(key); if (id === undefined) { id = groups.length; groups.push(p); weld.set(key, id); flags[id] = 0; } representatives[i] = id;
    const nx = Math.abs(p[0]) / height, ny = (p[1] - baseY) / height, nz = p[2] / height, rgb = colors[i], luma = (rgb[0] + rgb[1] + rgb[2]) / 3;
    const hair = luma < 108 && ((ny > .82 && nz < .04) || (ny > .55 && nz < -.025) || (ny > .42 && nz < -.08) || (ny > .57 && nx > .15 && nz < .025));
    const sleeveSurface = ny > .45 && ny < .81 && nx > .11 && nz > -.045 && nz < .10;
    if (luma < 108) flags[id] |= 16;
    if (hair && !sleeveSurface) flags[id] |= 8;
    if (nx > .17 && ny > .48 && ny < .63 && nz > -.005 && luma > 108 && !hair) flags[id] |= p[0] > 0 ? 1 : 2;
    if (!hair && ((nx < .075 && ny > .52 && ny < .81) || (ny > .25 && ny < .46 && nx < .175 && luma > 128))) flags[id] |= 4;
  }
  const adjacency = Array.from({ length: groups.length }, () => []);
  function edge(a, b) { if (a === b) return; const pa = groups[a], pb = groups[b], d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]); adjacency[a].push(b, d); adjacency[b].push(a, d); }
  for (let i = 0; i < indices.length; i += 3) { const a = representatives[indices[i]], b = representatives[indices[i + 1]], c = representatives[indices[i + 2]]; edge(a, b); edge(b, c); edge(c, a); }
  function distances(seedFlag, hairPass = false) {
    const distance = new Float64Array(groups.length); distance.fill(Infinity); const heap = [];
    function push(node, cost) { let i = heap.length; heap.push([node, cost]); while (i > 0) { const parent = (i - 1) >> 1; if (heap[parent][1] <= cost) break; heap[i] = heap[parent]; i = parent; } heap[i] = [node, cost]; }
    function pop() { const first = heap[0], tail = heap.pop(); if (heap.length) { let i = 0; while (i * 2 + 1 < heap.length) { let child = i * 2 + 1; if (child + 1 < heap.length && heap[child + 1][1] < heap[child][1]) child++; if (heap[child][1] >= tail[1]) break; heap[i] = heap[child]; i = child; } heap[i] = tail; } return first; }
    flags.forEach((flag, i) => { if ((flag & seedFlag) && (hairPass || !(flag & 8))) { distance[i] = 0; push(i, 0); } });
    while (heap.length) {
      const [node, cost] = pop(); if (cost > distance[node]) continue;
      const edges = adjacency[node]; for (let i = 0; i < edges.length; i += 2) { const next = edges[i]; if (hairPass ? !(flags[next] & 16) : flags[next] & 8) continue; const value = cost + edges[i + 1]; if (value < distance[next]) { distance[next] = value; push(next, value); } }
    }
    return distance;
  }
  const left = distances(1), right = distances(2), body = distances(4), hairDistance = distances(8, true), output = new Uint8Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const id = representatives[i], ny = (positions[i * 3 + 1] - baseY) / height, nx = Math.abs(positions[i * 3]) / height, sideDistance = positions[i * 3] >= 0 ? left[id] : right[id];
    const attachedHair = (flags[id] & 16) && Number.isFinite(hairDistance[id]) && hairDistance[id] < height * .12;
    if (!attachedHair && ny > .43 && ny < .83 && nx > .09 && Number.isFinite(sideDistance) && sideDistance < height * .5 && sideDistance < body[id] * 1.05) output[i] = 1;
  }
  return output;
}
const armRegions = surfaceArmRegions();
const point = (x, y, z = 0) => [x * height, baseY + y * height, z * height];
const bones = [
  ['Root', null, point(0, 0)], ['Hips', 'Root', point(0, .53)], ['Spine', 'Hips', point(0, .635)], ['Chest', 'Spine', point(0, .755)], ['Neck', 'Chest', point(0, .835)], ['Head', 'Neck', point(0, .93)],
  ['LeftUpperArm', 'Chest', point(.135, .765, .015)], ['LeftForearm', 'LeftUpperArm', point(.18, .625, .035)], ['LeftHand', 'LeftForearm', point(.215, .485, .055)],
  ['RightUpperArm', 'Chest', point(-.135, .765, .015)], ['RightForearm', 'RightUpperArm', point(-.18, .625, .035)], ['RightHand', 'RightForearm', point(-.215, .485, .055)],
  ['LeftThigh', 'Hips', point(.073, .51)], ['LeftShin', 'LeftThigh', point(.075, .28)], ['LeftFoot', 'LeftShin', point(.077, .07, .018)],
  ['RightThigh', 'Hips', point(-.073, .51)], ['RightShin', 'RightThigh', point(-.075, .28)], ['RightFoot', 'RightShin', point(-.077, .07, .018)],
  ['HairRoot', 'Head', point(0, .90, -.06)], ['HairMid', 'HairRoot', point(0, .72, -.105)], ['HairTip', 'HairMid', point(0, .47, -.11)],
].map(([name, parent, position]) => ({ name, parent, position }));
const bonePositions = new Map(bones.map(bone => [bone.name, bone.position]));
const count = { hair: 0, garment: 0, arms: 0, legs: 0, body: 0 };
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const blend = (a, b, t) => [{ bone: a, weight: 1 - clamp(t) }, { bone: b, weight: clamp(t) }].filter(value => value.weight > 1e-5);
function segmentDistance(p, a, b) {
  const d = b.map((v, i) => v - a[i]), length = d.reduce((n, v) => n + v * v, 0), t = clamp(d.reduce((n, v, i) => n + v * (p[i] - a[i]), 0) / Math.max(1e-12, length));
  return Math.hypot(...p.map((v, i) => v - a[i] - d[i] * t));
}
function armWeights(p, side) {
  const upper = `${side}UpperArm`, forearm = `${side}Forearm`, hand = `${side}Hand`, h = bonePositions.get(hand), tip = [h[0] * 1.08, h[1] - height * .045, h[2]];
  const candidates = [[upper, segmentDistance(p, bonePositions.get(upper), bonePositions.get(forearm))], [forearm, segmentDistance(p, bonePositions.get(forearm), h)], [hand, segmentDistance(p, h, tip)]];
  const weights = candidates.map(([bone, distance]) => ({ bone, weight: 1 / Math.pow(Math.max(height * .018, distance), 3) })); const total = weights.reduce((n, value) => n + value.weight, 0); return weights.map(value => ({ ...value, weight: value.weight / total }));
}
function weightForVertex(position, vertexIndex) {
  const { x, y, z } = Array.isArray(position) ? { x: position[0], y: position[1], z: position[2] } : position;
  const nx = Math.abs(x) / height, ny = (y - baseY) / height, nz = z / height, rgb = colors[vertexIndex], luma = (rgb[0] + rgb[1] + rgb[2]) / 3, p = [x, y, z];
  const side = x >= 0 ? 'Left' : 'Right';
  if (armRegions[vertexIndex]) { count.arms++; return armWeights(p, side); }
  const darkHair = luma < 108 && ((ny > .82 && nz < .04) || (ny > .55 && nz < -.025) || (ny > .42 && nz < -.08) || (ny > .57 && nx > .15 && nz < .025));
  if (darkHair) {
    count.hair++;
    if (ny >= .84) return blend('HairRoot', 'Head', (ny - .84) / .06);
    if (ny >= .67) return blend('HairMid', 'HairRoot', (ny - .67) / .17);
    return blend('HairTip', 'HairMid', (ny - .44) / .23);
  }
  const nearArm = segmentDistance(p, bonePositions.get(`${side}UpperArm`), bonePositions.get(`${side}Hand`)) < height * .055;
  const coat = ny > .23 && ny < .62 && nx < .20 && luma > 128 && (nx > .105 || nz < -.035) && !(ny > .44 && nx > .12 && nearArm);
  if (coat) { count.garment++; return ny > .56 ? blend('Hips', 'Spine', (ny - .56) / .12) : [{ bone: 'Hips', weight: 1 }]; }
  if (ny > .44 && ny < .82 && nx > (ny > .71 ? .108 : .12) && nearArm) { count.arms++; return armWeights(p, side); }
  if (ny < .51) {
    count.legs++;
    if (ny < .10) return [{ bone: `${side}Foot`, weight: 1 }];
    if (ny < .18) return blend(`${side}Foot`, `${side}Shin`, (ny - .10) / .08);
    if (ny < .26) return [{ bone: `${side}Shin`, weight: 1 }];
    if (ny < .34) return blend(`${side}Shin`, `${side}Thigh`, (ny - .26) / .08);
    return [{ bone: `${side}Thigh`, weight: 1 }];
  }
  count.body++;
  if (ny > .9) return [{ bone: 'Head', weight: 1 }];
  if (ny > .82) return blend('Neck', 'Head', (ny - .82) / .08);
  if (ny > .74) return blend('Chest', 'Neck', (ny - .74) / .08);
  if (ny > .62) return blend('Spine', 'Chest', (ny - .62) / .12);
  return blend('Hips', 'Spine', (ny - .51) / .11);
}
const { rigCharacter } = await import('./rig-character.mjs');
await rigCharacter({ inputPath, outputPath, profile: { name: 'ORACLE-initial-rig', bones, weightForVertex } });
// Keep the shared rig writer untouched; replace its generic clips with conservative ORACLE-specific upper-body motion.
const rig = decode(await readFile(outputPath)), json = rig.json; let bin = Buffer.from(rig.bin); json.animations = [];
function accessor(values, type, width) {
  const array = new Float32Array(values), data = Buffer.from(array.buffer), pad = Buffer.alloc((4 - bin.length % 4) % 4), offset = bin.length + pad.length;
  bin = Buffer.concat([bin, pad, data]); const view = json.bufferViews.length; json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.length }); const id = json.accessors.length;
  const definition = { bufferView: view, componentType: 5126, count: values.length / width, type }; if (type === 'SCALAR') { definition.min = [Math.min(...values)]; definition.max = [Math.max(...values)]; }
  json.accessors.push(definition); return id;
}
const nodeFor = name => { const index = json.nodes.findIndex(node => node.name === name); if (index < 0) throw new Error(`Missing bone ${name}`); return index; };
function animation(name, duration, curves, preciseTimes = []) {
  const times = [...new Set([0,.08,.16,.24,.32,.4,.48,.56,.64,.72,.8,.9,1,...preciseTimes])].sort((a,b)=>a-b).map(t => t * duration), input = accessor(times, 'SCALAR', 1), samplers = [], channels = [];
  for (const [bone, sample] of Object.entries(curves)) {
    const values = times.flatMap(t => { const [x, y, z] = sample(t / duration), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)); return q.toArray(); });
    const output = accessor(values, 'VEC4', 4); channels.push({ sampler: samplers.length, target: { node: nodeFor(bone), path: 'rotation' } }); samplers.push({ input, output, interpolation: 'LINEAR' });
  }
  json.animations.push({ name, samplers, channels });
}
const sine = t => Math.sin(t * Math.PI * 2), pulse = t => Math.sin(t * Math.PI);
const KR=(...frames)=>t=>{let b=frames.findIndex(f=>f[0]>=t);if(b<0)b=frames.length-1;if(b===0)return frames[0].slice(1);const a=frames[b-1],z=frames[b],u=clamp((t-a[0])/Math.max(1e-8,z[0]-a[0])),s=u*u*(3-2*u);return [1,2,3].map(i=>a[i]+(z[i]-a[i])*s)};
// Original ORACLE actions; conservative shoulder and elbow limits keep the accepted long-sleeve skin stable.
animation('Idle',4,{Spine:t=>[.008*sine(t),0,.008*sine(t)],Head:t=>[0,.018*sine(t),0],HairMid:t=>[0,0,.009*sine(t)],HairTip:t=>[.008*sine(t),0,0]});
animation('Cast',1.3,{Spine:KR([0,0,0,0],[.72,-.015,-.02,0],[1.1/1.3,.035,.02,0],[1,.025,.015,0]),Head:t=>[-.015*pulse(t),0,0],LeftUpperArm:KR([0,0,0,0],[.65,-.4,-.04,-.04],[1.1/1.3,-.72,-.05,-.06],[1,-.63,-.02,-.04]),RightUpperArm:KR([0,0,0,0],[.65,-.42,.04,.04],[1.1/1.3,-.76,.05,.06],[1,-.66,.02,.04]),LeftForearm:KR([0,0,0,0],[.65,-.055,0,0],[1,-.065,0,0]),RightForearm:KR([0,0,0,0],[.65,-.06,0,0],[1,-.07,0,0]),LeftHand:t=>[0,0,-.08*pulse(t)],RightHand:t=>[0,0,.08*pulse(t)]},[1.1/1.3]);
animation('Hit',.55,{Spine:t=>[-.045*pulse(t),0,.02*pulse(t)],Head:t=>[-.03*pulse(t),0,0],LeftUpperArm:t=>[-.1*pulse(t),0,0],RightUpperArm:t=>[-.1*pulse(t),0,0]});
animation('Exposed',1.4,{Spine:t=>[.045*pulse(t),0,.02*pulse(t)],Head:t=>[.035*pulse(t),0,0],LeftUpperArm:t=>[.1*pulse(t),0,0],RightUpperArm:t=>[.1*pulse(t),0,0]});
animation('Slash',.9,{RightUpperArm:KR([0,0,0,0],[.56,-.32,-.12,.22],[.7/.9,-.72,.14,-.24],[1,-.5,.1,-.12]),RightForearm:KR([0,0,0,0],[.56,-.04,0,0],[.7/.9,-.075,0,0],[1,-.05,0,0]),RightHand:KR([0,0,0,0],[.56,0,-.1,.12],[.7/.9,0,.12,-.12],[1,0,.05,-.05]),LeftUpperArm:t=>[-.23*pulse(t),.03,.08*pulse(t)],Spine:KR([0,0,0,0],[.56,0,-.045,0],[.7/.9,.02,.06,0],[1,.015,.04,0])},[.7/.9]);
animation('DoubleSlash',1.5,{RightUpperArm:KR([0,0,0,0],[.4,-.34,-.1,.2],[.8/1.5,-.7,.13,-.22],[.72,-.28,.05,-.06],[1.3/1.5,-.2,.03,-.04],[1,-.15,0,-.02]),LeftUpperArm:KR([0,0,0,0],[.4,-.18,.02,.06],[.8/1.5,-.25,.02,.08],[.73,-.35,.1,-.18],[1.3/1.5,-.7,-.13,.22],[1,-.48,-.06,.12]),RightForearm:t=>[-.07*pulse(t),0,0],LeftForearm:t=>[-.065*pulse(t),0,0],Spine:KR([0,0,0,0],[.4,0,-.04,0],[.8/1.5,.02,.055,0],[.73,0,.045,0],[1.3/1.5,.02,-.055,0],[1,.01,-.03,0])},[.8/1.5,1.3/1.5]);
animation('Lunge',1.15,{Spine:KR([0,0,0,0],[.7,-.02,0,0],[.95/1.15,.05,0,0],[1,.04,0,0]),Hips:t=>[.035*pulse(t),0,0],RightUpperArm:KR([0,0,0,0],[.7,-.4,.03,.04],[.95/1.15,-.76,.02,.02],[1,-.66,0,.02]),LeftUpperArm:KR([0,0,0,0],[.7,-.35,-.03,-.04],[.95/1.15,-.7,-.02,-.02],[1,-.6,0,-.02]),RightForearm:t=>[-.06*pulse(t),0,0],LeftForearm:t=>[-.06*pulse(t),0,0],Head:t=>[-.02*pulse(t),0,0]},[.95/1.15]);
animation('Recover',.9,{RightUpperArm:KR([0,-.55,.04,.04],[.45,-.25,.02,.02],[1,0,0,0]),LeftUpperArm:KR([0,-.5,-.04,-.04],[.45,-.22,-.02,-.02],[1,0,0,0]),RightForearm:t=>[-.055*(1-t),0,0],LeftForearm:t=>[-.05*(1-t),0,0],Spine:t=>[.025*(1-t),.02*(1-t),0]});
animation('Stagger',2.4,{Spine:KR([0,0,0,0],[.1,.05,0,.025],[.5,.045,.01,.02],[.88,.05,0,.025],[1,.025,0,.01]),Head:KR([0,0,0,0],[.1,.05,0,0],[.88,.045,.015,0],[1,.02,0,0]),RightUpperArm:t=>[.08*Math.sin(Math.min(1,t/.15)*Math.PI/2),0,0],LeftUpperArm:t=>[.08*Math.sin(Math.min(1,t/.15)*Math.PI/2),0,0]});
animation('Defeat',1,{Spine:t=>[.07*t,0,.025*t],Head:t=>[.08*t,0,0],LeftUpperArm:t=>[.1*t,0,0],RightUpperArm:t=>[.1*t,0,0]});
json.asset.extras = { ...(json.asset.extras ?? {}), oracleRigStatus: 'local automatic initial rig; conservative upper-body clips; not final animation acceptance' };
await writeFile(outputPath, encode(json, bin));
const final = await readFile(outputPath), hash = value => createHash('sha256').update(value).digest('hex');
const skin = json.skins?.[0], rigPrimitive = json.meshes[0].primitives[0];
if (!skin || !skin.joints?.length || !json.nodes.some(node => node.skin === 0)) throw new Error('Output is not attached to an actual glTF skin.');
const parents = new Uint8Array(json.nodes.length), visited = new Uint8Array(json.nodes.length);
function visit(node) { if (visited[node] === 1) throw new Error(`Cycle in skeleton at node ${node}`); if (visited[node] === 2) return; visited[node] = 1; for (const child of json.nodes[node].children ?? []) { if (!Number.isInteger(child) || !json.nodes[child]) throw new Error('Invalid skeleton child'); visit(child); } visited[node] = 2; }
json.nodes.forEach(node => { for (const child of node.children ?? []) { parents[child]++; if (parents[child] > 1) throw new Error('Skeleton node has multiple parents'); } });
json.nodes.forEach((_, index) => visit(index));
const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, readers = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
function valuesAt(id, vertex) { const a = json.accessors[id], view = json.bufferViews[a.bufferView], [read, bytes] = readers[a.componentType], width = sizes[a.type], offset = (view.byteOffset ?? 0) + (a.byteOffset ?? 0) + vertex * (view.byteStride ?? bytes * width), divisor = a.normalized ? a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1 : 1; return Array.from({ length: width }, (_, i) => bin[read](offset + i * bytes) / divisor); }
let invalidWeights = 0, invalidJoints = 0, maxWeightError = 0;
for (let i = 0; i < position.count; i++) {
  const weights = valuesAt(rigPrimitive.attributes.WEIGHTS_0, i), joints = valuesAt(rigPrimitive.attributes.JOINTS_0, i), error = Math.abs(weights.reduce((sum, value) => sum + value, 0) - 1); maxWeightError = Math.max(maxWeightError, error);
  if (weights.some(value => !Number.isFinite(value) || value < 0) || error > 1e-4) invalidWeights++;
  if (joints.some(value => !Number.isInteger(value) || value < 0 || value >= skin.joints.length)) invalidJoints++;
}
const imageHashes = original.json.images.map((image, index) => { const before = original.json.bufferViews[image.bufferView], after = json.bufferViews[json.images[index].bufferView]; return { index, before: hash(original.bin.subarray(before.byteOffset ?? 0, (before.byteOffset ?? 0) + before.byteLength)), after: hash(bin.subarray(after.byteOffset ?? 0, (after.byteOffset ?? 0) + after.byteLength)) }; });
if (invalidWeights || invalidJoints || imageHashes.some(image => image.before !== image.after)) throw new Error('Skin weights/joints or embedded texture preservation failed.');
const report = { inputPath, outputPath, inputSha256: hash(input), outputSha256: hash(final), height, vertexCount: position.count, triangles: original.json.accessors[primitive.indices].count / 3, sourceBudgetExceeded: original.json.accessors[primitive.indices].count / 3 > 30000, weightClassification: count, bones: bones.length, skins: json.skins?.length ?? 0, skinValidation: { invalidWeights, invalidJoints, maxWeightError, inverseBindCount: json.accessors[skin.inverseBindMatrices].count, acyclicSingleParentHierarchy: true }, texturesByteIdentical: imageHashes.every(image => image.before === image.after), imageHashes, animations: json.animations.map(clip => clip.name), coordinateSystem: 'Y up / +Z front, visually confirmed', status: 'initial rig; multi-pose browser visual review required; not production accepted', limitations: ['No finger or face rig', 'Hair/coat protected by UV color and surface-distance classification, not cloth physics', 'Only conservative upper-body clips; no verified run/dodge/deep bends', 'Conservative seam-preserved source exceeds initial 30k triangle budget'] };
await writeFile(outputPath + '.oracle-report.json', JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2));

