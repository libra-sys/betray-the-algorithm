/** Animation-only revision. Appends new tracks; original geometry/skin/UV/JPEG bytes remain untouched. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import {zeroV11,oracleV11} from './animation-v11-definitions.mjs';
import { parseGlb } from './optimize-character.mjs';
const [role, inputArg, outputArg] = process.argv.slice(2);
if (!['zero', 'oracle'].includes(role) || !inputArg || !outputArg) throw Error('Usage: node scripts/refine-combat-animation.mjs zero|oracle input.glb output.glb');
const inputPath = resolve(inputArg), outputPath = resolve(outputArg);
if (inputPath === outputPath) throw Error('Never overwrite animation input.');
const original = await readFile(inputPath), { json, binary } = parseGlb(original);
const oldAnimations = structuredClone(json.animations), preserved = JSON.stringify({ meshes: json.meshes, skins: json.skins, nodes: json.nodes, images: json.images, textures: json.textures, materials: json.materials });
const position = json.accessors[json.meshes[0].primitives[0].attributes.POSITION], height = position.max[1] - position.min[1];
let bin = Buffer.from(binary);
function append(array, type) {
  const values = Float32Array.from(array), data = Buffer.from(values.buffer), pad = Buffer.alloc((4 - bin.length % 4) % 4), offset = bin.length + pad.length;
  bin = Buffer.concat([bin, pad, data]); const view = json.bufferViews.length;
  json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.length });
  const index = json.accessors.length; json.accessors.push({ bufferView: view, componentType: 5126, type, count: values.length / (type === 'VEC4' ? 4 : type === 'VEC3' ? 3 : 1), ...(type === 'SCALAR' ? { min: [Math.min(...array)], max: [Math.max(...array)] } : {}) }); return index;
}
const keys = (...frames) => t => {
  let i = frames.findIndex(f => f[0] >= t); if (i < 0) i = frames.length - 1;
  if (!i) return frames[0].slice(1);
  const a = frames[i - 1], b = frames[i], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), s = u * u * (3 - 2 * u);
  return [1, 2, 3].map(c => a[c] + (b[c] - a[c]) * s);
};
const zero = {
  Attack1: { impact: .12 / .46, curves: {
    RightUpperArm: keys([0,-.22,-.1,-.18],[.13,-.4,-.45,-.82],[.26,-.65,.35,.52],[.43,-.48,.55,.72],[.8,-.28,.15,.16],[1,-.12,0,-.03]),
    RightForearm: keys([0,-.2,0,0],[.13,-.62,0,-.1],[.26,-.16,0,.12],[.43,-.22,0,.12],[1,-.1,0,0]),
    RightHand: keys([0,0,0,-.2],[.13,-.1,-.2,-.8],[.26,.12,.2,1.15],[.43,.18,.25,1.3],[.8,0,0,.2],[1,0,0,0]),
    LeftUpperArm: keys([0,-.2,0,.12],[.13,-.4,.15,.4],[.43,-.25,-.2,.32],[1,-.1,0,.03]),
    Chest: keys([0,.02,-.06,0],[.13,-.02,-.38,-.045],[.26,.07,.34,.045],[.43,.09,.46,.055],[1,0,0,0]),
    Hips: keys([0,0,.04,0],[.13,0,.16,0],[.26,.04,-.18,.025],[.43,.045,-.23,.03],[1,0,0,0]),
    LeftThigh: keys([0,-.1,0,-.03],[.26,-.24,0,-.07],[.65,-.12,0,-.04],[1,0,0,0]), RightThigh: keys([0,.05,0,.02],[.26,.14,0,.07],[1,0,0,0]), LeftShin: keys([0,.06,0,0],[.26,.2,0,0],[1,0,0,0]),
    Head: keys([0,0,0,0],[.26,-.02,-.17,0],[1,0,0,0]),
  }, hips: keys([0,0,0,0],[.26,.015,-.013,.035],[.5,.02,-.015,.04],[1,0,0,0]) },
  Attack2: { impact: .16 / .54, curves: {
    RightUpperArm: keys([0,-.35,.3,.48],[.17,-.7,.55,.65],[.296,-.55,-.5,-.75],[.47,-.48,-.62,-.92],[.8,-.24,-.2,-.28],[1,-.12,0,-.03]),
    RightForearm: keys([0,-.25,0,.05],[.17,-.58,0,.1],[.296,-.12,0,-.12],[.47,-.2,0,-.12],[1,-.1,0,0]),
    RightHand: keys([0,.08,.1,.5],[.17,-.1,.18,1],[.296,.2,-.2,-1.15],[.47,.2,-.3,-1.35],[1,0,0,0]),
    LeftUpperArm: keys([0,-.28,0,.3],[.17,-.45,-.15,.32],[.47,-.38,.2,.5],[1,-.1,0,.03]),
    Chest: keys([0,.04,.18,.02],[.17,-.015,.42,.055],[.296,.09,-.36,-.07],[.47,.11,-.48,-.08],[1,0,0,0]),
    Hips: keys([0,0,-.08,0],[.17,0,-.17,0],[.296,.04,.19,-.025],[.47,.05,.25,-.03],[1,0,0,0]),
    RightThigh: keys([0,-.05,0,.04],[.296,-.25,0,.07],[.7,-.12,0,.04],[1,0,0,0]), LeftThigh: keys([0,.04,0,-.03],[.296,.15,0,-.08],[1,0,0,0]), RightShin: keys([0,.04,0,0],[.296,.21,0,0],[1,0,0,0]),
    Head: keys([0,0,-.05,0],[.296,-.02,.18,0],[1,0,0,0]),
  }, hips: keys([0,0,0,0],[.296,-.018,-.017,.045],[.55,-.02,-.018,.05],[1,0,0,0]) },
  Attack3: { impact: .24 / .76, curves: {
    RightUpperArm: keys([0,-.35,-.12,-.28],[.2,-1.18,-.2,-.48],[.316,-.55,.12,-.12],[.48,-.25,.18,.28],[.72,-.38,.1,.24],[1,-.14,0,-.04]),
    RightForearm: keys([0,-.25,0,0],[.2,-.92,0,0],[.316,-.08,0,0],[.55,-.15,0,0],[1,-.12,0,0]),
    RightHand: keys([0,0,0,-.1],[.2,-.65,0,-.25],[.316,.45,0,.3],[.55,.35,0,.45],[1,0,0,0]),
    LeftUpperArm: keys([0,-.28,0,.2],[.2,-.72,0,.35],[.316,-.48,0,.4],[.55,-.28,0,.32],[1,-.1,0,.03]),
    LeftForearm: keys([0,-.15,0,0],[.2,-.4,0,0],[.316,-.2,0,0],[1,-.08,0,0]),
    Chest: keys([0,.015,-.1,0],[.2,-.14,-.22,-.025],[.316,.29,.2,.035],[.5,.26,.22,.04],[.74,.18,.12,.025],[1,.01,0,0]),
    Spine: keys([0,0,0,0],[.2,-.04,-.05,0],[.316,.1,.055,0],[.7,.07,.03,0],[1,0,0,0]),
    Hips: keys([0,0,.04,0],[.2,-.04,.12,0],[.316,.13,-.08,0],[.6,.12,-.07,0],[1,0,0,0]),
    LeftThigh: keys([0,-.08,0,-.03],[.2,-.18,0,-.08],[.316,-.4,0,-.1],[.68,-.32,0,-.08],[1,0,0,0]),
    RightThigh: keys([0,.04,0,.02],[.316,.17,0,.09],[.68,.12,0,.06],[1,0,0,0]),
    LeftShin: keys([0,.04,0,0],[.316,.38,0,0],[.68,.27,0,0],[1,0,0,0]), RightShin: keys([0,0,0,0],[.316,.14,0,0],[1,0,0,0]),
    Head: keys([0,0,0,0],[.2,-.04,.1,0],[.316,-.1,-.08,0],[.68,-.08,-.06,0],[1,0,0,0]),
  }, hips: keys([0,0,0,0],[.2,0,-.01,-.02],[.316,.008,-.028,.075],[.65,.008,-.027,.065],[1,0,0,0]) },
};
const oracle = {
  Hit: { impact: .08, curves: {
    Chest: keys([0,0,0,0],[.08,-.2,-.12,-.1],[.24,-.17,-.08,-.07],[.65,-.06,-.025,-.02],[1,0,0,0]),
    Spine: keys([0,0,0,0],[.08,-.07,0,-.035],[.3,-.055,0,-.02],[1,0,0,0]),
    Head: keys([0,0,0,0],[.08,-.09,.05,.035],[.26,-.06,.025,.02],[1,0,0,0]),
    RightUpperArm: keys([0,0,0,0],[.1,-.12,0,-.12],[.4,-.08,0,-.08],[1,0,0,0]), LeftUpperArm: keys([0,0,0,0],[.1,-.1,0,.1],[1,0,0,0]),
  }, hips: keys([0,0,0,0],[.08,0,-.01,-.025],[.3,0,-.008,-.02],[1,0,0,0]) },
  Slash: { impact: .7 / .9, curves: {
    Chest: keys([0,0,0,0],[.53,-.035,-.24,-.04],[.778,.1,.32,.055],[1,.06,.17,.025]),
    Spine: keys([0,0,0,0],[.53,0,-.08,0],[.778,.04,.11,0],[1,.02,.055,0]),
    RightUpperArm: keys([0,-.1,0,-.05],[.53,-.42,-.2,-.4],[.778,-.65,.25,.42],[1,-.42,.15,.28]),
    RightForearm: keys([0,0,0,0],[.53,-.13,0,0],[.778,-.08,0,.06],[1,-.07,0,0]),
    LeftUpperArm: keys([0,0,0,0],[.53,-.22,0,.18],[.778,-.3,-.1,.25],[1,-.18,0,.12]),
    Head: keys([0,0,0,0],[.53,0,.1,0],[.778,-.025,-.13,0],[1,0,-.07,0]),
  } },
  DoubleSlash: { impact: .8 / 1.5, curves: {
    Chest: keys([0,0,0,0],[.4,-.02,-.21,-.03],[.533,.08,.24,.045],[.7,-.025,.23,.025],[.867,.11,-.29,-.05],[1,.06,-.14,-.025]),
    RightUpperArm: keys([0,0,0,0],[.4,-.42,-.15,-.38],[.533,-.65,.2,.4],[.7,-.4,.2,.3],[1,-.22,0,.08]),
    LeftUpperArm: keys([0,0,0,0],[.533,-.22,0,.15],[.7,-.45,.15,.38],[.867,-.65,-.22,-.36],[1,-.35,-.1,-.18]),
    RightForearm: keys([0,0,0,0],[.4,-.13,0,0],[.533,-.075,0,0],[1,-.06,0,0]), LeftForearm: keys([0,0,0,0],[.7,-.12,0,0],[.867,-.075,0,0],[1,-.06,0,0]),
  } },
  Lunge: { impact: .95 / 1.15, curves: {
    Chest: keys([0,0,0,0],[.65,-.075,-.09,0],[.826,.21,.1,0],[1,.14,.07,0]),
    Hips: keys([0,0,0,0],[.65,-.04,0,0],[.826,.08,0,0],[1,.05,0,0]),
    RightUpperArm: keys([0,0,0,0],[.65,-.45,0,-.2],[.826,-.8,0,-.12],[1,-.62,0,-.08]), LeftUpperArm: keys([0,0,0,0],[.65,-.3,0,.16],[.826,-.55,0,.18],[1,-.4,0,.1]),
  } },
};
Object.assign(zero,zeroV11);Object.assign(oracle,oracleV11);
for(const[name,times]of Object.entries({Attack1:[.12],Attack2:[.16],Attack3:[.24]}))zero[name].contactTimes=times;
for(const[name,times]of Object.entries({Slash:[.7],DoubleSlash:[.8,1.3],Lunge:[.95]}))oracle[name].contactTimes=times;
const authored = role === 'zero' ? zero : oracle, touched = [];
for(const[name,definition]of Object.entries(authored))if(definition.template&&!json.animations.some(c=>c.name===name)){const template=json.animations.find(c=>c.name===definition.template);if(!template)throw Error('Missing template '+definition.template);const clip=structuredClone(template);clip.name=name;clip.channels=[];clip.samplers=[];json.animations.push(clip);}
for (const animation of json.animations) {
  const definition = authored[animation.name]; if (!definition) continue;
  const previous = oldAnimations.find(clip => clip.name === animation.name) ?? oldAnimations.find(clip=>clip.name===definition.template);
  const duration = definition.duration ?? Math.max(...previous.samplers.map(s => json.accessors[s.input].max?.[0] ?? 0));
  const requestedFrames = [...new Set([...(definition.contactTimes??[]).map(t=>t/duration),0,.06,.1,.13,.17,.2,.24,.26,.296,.316,.38,.43,.48,.53,.6,.65,.7,.74,.778,.8,.826,.867,.9,1,definition.impact])].sort((a,b)=>a-b);
  // Canonicalize at the precision actually stored in GLB. Close double-valued
  // impact/contact knots can collapse to the same Float32 timestamp. Pick one
  // whole sample before evaluating any curve so input/output counts stay paired.
  const frames = [...new Map(requestedFrames.map(t=>[Math.fround(t*duration),t])).entries()].sort((a,b)=>a[0]-b[0]).map(([,t])=>t);
  const storedTimes = frames.map(t=>Math.fround(t*duration));
  if(storedTimes.some((t,i)=>i>0&&t<=storedTimes[i-1]))throw Error('Invalid authored key times '+animation.name);
  animation.extras={...animation.extras,...(definition.contactTimes?{contactTimes:definition.contactTimes}: {})};
  const input = append(frames.map(t => t * duration), 'SCALAR');
  const replacing = new Set(Object.keys(definition.curves));
  animation.channels = animation.channels.filter(channel => !(channel.target.path === 'rotation' && replacing.has(json.nodes[channel.target.node].name)) && !(definition.hips && channel.target.path === 'translation' && json.nodes[channel.target.node].name === 'Hips'));
  for (const [name, curve] of Object.entries(definition.curves)) {
    const node = json.nodes.findIndex(n => n.name === name); if (node < 0) throw Error(`Missing ${name}`);
    const values = frames.flatMap(t => new THREE.Quaternion().setFromEuler(new THREE.Euler(...curve(t))).toArray());
    const output = append(values, 'VEC4'); animation.channels.push({ sampler: animation.samplers.length, target: { node, path: 'rotation' } }); animation.samplers.push({ input, output, interpolation: 'LINEAR' });
  }
  if (definition.hips) {
    const node = json.nodes.findIndex(n => n.name === 'Hips'), rest = json.nodes[node].translation;
    const values = frames.flatMap(t => definition.hips(t).map((value,i) => rest[i] + value * height));
    const output = append(values, 'VEC3'); animation.channels.push({ sampler: animation.samplers.length, target: { node, path: 'translation' } }); animation.samplers.push({ input, output, interpolation: 'LINEAR' });
  }
  touched.push({ clip: animation.name, duration, impact: definition.impact, channels: animation.channels.length });
}
if (preserved !== JSON.stringify({ meshes: json.meshes, skins: json.skins, nodes: json.nodes, images: json.images, textures: json.textures, materials: json.materials }) || !bin.subarray(0,binary.length).equals(binary)) throw Error('Non-animation data changed');
json.asset.extras = { ...json.asset.extras, combatAnimationRevision: 'commercial-motion-v11-animation-only' };
json.buffers = [{ byteLength: bin.length }];
const j = Buffer.from(JSON.stringify(json)), jp = Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]), bp = Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]), header=Buffer.alloc(20), bh=Buffer.alloc(8);
header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+jp.length+bp.length,8);header.writeUInt32LE(jp.length,12);header.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(bp.length);bh.writeUInt32LE(0x004e4942,4);
const output = Buffer.concat([header,jp,bh,bp]); await mkdir(dirname(outputPath),{recursive:true});await writeFile(outputPath,output);
const report={role,inputPath,outputPath,inputSha256:createHash('sha256').update(original).digest('hex'),outputSha256:createHash('sha256').update(output).digest('hex'),unchangedGeometrySkinUvTextures:true,preservedOriginalBinaryBytes:binary.length,clipCount:json.animations.length,touched,bytes:output.length,status:'animation-only candidate; actual continuous-play silhouette review required'};
await writeFile(outputPath+'.motion-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
