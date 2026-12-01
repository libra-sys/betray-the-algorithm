/** Local geometric initial skinning, not an artist-authored production rig. Preserves source geometry/UV/materials. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { parseGlb } from './optimize-character.mjs';
function encode(json, bin) {
  json.buffers = [{ byteLength: bin.length }];
  const source = Buffer.from(JSON.stringify(json)), j = Buffer.concat([source, Buffer.alloc((4 - source.length % 4) % 4, 32)]), b = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]);
  const h = Buffer.alloc(20), bh = Buffer.alloc(8); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + b.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16); bh.writeUInt32LE(b.length); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, j, bh, b]);
}
export async function rigCharacter({ inputPath, outputPath, profile = {} }) {
  inputPath = resolve(inputPath); outputPath = resolve(outputPath);
  if (inputPath === outputPath) throw Error('Initial rig cannot overwrite its source.');
  const { json, binary } = parseGlb(await readFile(inputPath));
  if (json.skins?.length || json.animations?.length) throw Error('Expected a static source. Preserve existing authored rigs separately.');
  if (json.meshes.length !== 1 || json.meshes[0].primitives.length !== 1) throw Error('Initial rig expects a single mesh primitive.');
  const primitive = json.meshes[0].primitives[0], a = json.accessors[primitive.attributes.POSITION], v = json.bufferViews[a.bufferView];
  if (a.componentType !== 5126 || a.type !== 'VEC3' || a.sparse) throw Error('Expected float POSITION.');
  const positionOffset = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = v.byteStride ?? 12;
  const height = a.max[1] - a.min[1], base = a.min[1];
  const point = (x,y,z=0) => [x*height,base+y*height,z*height];
  const defaultBones = [
    ['Root',null,point(0,0)], ['Hips','Root',point(0,.51)], ['Spine','Hips',point(0,.62)], ['Chest','Spine',point(0,.75)], ['Neck','Chest',point(0,.84)], ['Head','Neck',point(0,.93)],
    ['LeftUpperArm','Chest',point(.14,.76)], ['LeftForearm','LeftUpperArm',point(.19,.64)], ['LeftHand','LeftForearm',point(.235,.50)],
    ['RightUpperArm','Chest',point(-.14,.76)], ['RightForearm','RightUpperArm',point(-.19,.64)], ['RightHand','RightForearm',point(-.235,.50)],
    ['LeftThigh','Hips',point(.072,.51)], ['LeftShin','LeftThigh',point(.075,.28)], ['LeftFoot','LeftShin',point(.077,.065,.02)],
    ['RightThigh','Hips',point(-.072,.51)], ['RightShin','RightThigh',point(-.075,.28)], ['RightFoot','RightShin',point(-.077,.065,.02)],
  ].map(([name,parent,position])=>({name,parent,position}));
  const bones = profile.bones ?? defaultBones, boneIndex = new Map(bones.map((bone,i)=>[bone.name,i]));
  if (boneIndex.size !== bones.length || bones.length > 65535) throw Error('Bone names must be unique.');
  for (const bone of bones) if (!bone.position?.every(Number.isFinite) || bone.position.length !== 3 || bone.parent && !boneIndex.has(bone.parent)) throw Error(`Invalid bone ${bone.name}`);
  const joints = new Uint16Array(a.count*4), weights = new Float32Array(a.count*4), usage = Array(bones.length).fill(0);
  const fallback = p => bones.map((bone,i)=>({bone:bone.name,weight:i===0?0:1/Math.max(height*.025,Math.hypot(...bone.position.map((n,c)=>n-[p.x,p.y,p.z][c])))**4})).sort((a,b)=>b.weight-a.weight).slice(0,4);
  for (let i=0;i<a.count;i++) {
    const offset=positionOffset+i*stride, p={x:binary.readFloatLE(offset),y:binary.readFloatLE(offset+4),z:binary.readFloatLE(offset+8)};
    let influences = (profile.weightForVertex?.(p,i) ?? fallback(p)).filter(item=>item.weight>0).sort((a,b)=>b.weight-a.weight).slice(0,4);
    const total=influences.reduce((n,item)=>n+item.weight,0);
    if (!Number.isFinite(total) || total<=0) throw Error(`Vertex ${i} has no valid weight.`);
    influences.forEach((item,k)=>{const index=boneIndex.get(item.bone);if(index===undefined||!Number.isFinite(item.weight))throw Error(`Invalid influence at ${i}`);joints[i*4+k]=index;weights[i*4+k]=item.weight/total;usage[index]++;});
  }
  let bin=Buffer.from(binary);
  function append(array,type,componentType,target) {
    const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength),pad=Buffer.alloc((4-bin.length%4)%4),offset=bin.length+pad.length;
    bin=Buffer.concat([bin,pad,data]);const view=json.bufferViews.length;json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length,...(target?{target}:{})});
    const width={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type],accessor={bufferView:view,componentType,type,count:array.length/width};
    if(type==='SCALAR'){accessor.min=[Math.min(...array)];accessor.max=[Math.max(...array)];}
    const index=json.accessors.length;json.accessors.push(accessor);return index;
  }
  primitive.attributes.JOINTS_0=append(joints,'VEC4',5123,34962);primitive.attributes.WEIGHTS_0=append(weights,'VEC4',5126,34962);
  const armature=json.nodes.length;json.nodes.push({name:profile.name??'LocalInitialRig',children:[]});
  const boneNodes=bones.map((bone)=>{const parent=bone.parent?bones[boneIndex.get(bone.parent)]:null;const index=json.nodes.length;json.nodes.push({name:bone.name,translation:bone.position.map((n,c)=>n-(parent?.position[c]??0)),rotation:[0,0,0,1],children:[]});return index;});
  bones.forEach((bone,i)=>json.nodes[bone.parent?boneNodes[boneIndex.get(bone.parent)]:armature].children.push(boneNodes[i]));
  for(const scene of json.scenes) if(scene.nodes?.some(index=>json.nodes[index].mesh!==undefined))scene.nodes.push(armature);
  const matrices=new Float32Array(bones.length*16);bones.forEach((bone,i)=>new THREE.Matrix4().makeTranslation(-bone.position[0],-bone.position[1],-bone.position[2]).toArray(matrices,i*16));
  json.skins=[{name:profile.name??'LocalInitialSkin',joints:boneNodes,skeleton:armature,inverseBindMatrices:append(matrices,'MAT4',5126)}];
  json.nodes.forEach(node=>{if(node.mesh===0){if(node.matrix||node.rotation||node.scale||node.translation?.some(n=>n!==0))throw Error('Apply source mesh transforms before geometric rigging.');node.skin=0;}});
  // Original V06 action authoring: normalized key poses with anticipation, impact and recovery.
  // The existing skin writer and bind matrices above are intentionally unchanged.
  const sin=t=>Math.sin(t*Math.PI*2),pulse=t=>Math.sin(t*Math.PI);
  const R=(...frames)=>t=>{let b=frames.findIndex(f=>f[0]>=t);if(b<0)b=frames.length-1;if(b===0)return frames[0].slice(1);const a=frames[b-1],z=frames[b],u=Math.max(0,Math.min(1,(t-a[0])/Math.max(1e-8,z[0]-a[0]))),s=u*u*(3-2*u);return [1,2,3].map(i=>a[i]+(z[i]-a[i])*s)};
  const relax={LeftUpperArm:()=>[-.08,0,.02],RightUpperArm:()=>[-.08,0,-.02],LeftForearm:()=>[-.08,0,0],RightForearm:()=>[-.1,0,0]};
  const guard={LeftUpperArm:()=>[-.58,.08,.2],RightUpperArm:()=>[-.68,-.08,-.18],LeftForearm:()=>[-.35,0,0],RightForearm:()=>[-.45,0,0],RightHand:()=>[-.18,0,-.15]};
  const definitions=profile.clipDefinitions??[
    {name:'Idle',duration:2,curves:{...relax,Spine:t=>[.008*sin(t),0,.004*sin(t)],Head:t=>[0,.01*sin(t),0]}},
    {name:'Run',duration:.65,curves:{LeftThigh:t=>[.28*sin(t),0,0],RightThigh:t=>[-.28*sin(t),0,0],LeftShin:t=>[Math.max(0,-sin(t))*.32,0,0],RightShin:t=>[Math.max(0,sin(t))*.32,0,0],LeftUpperArm:t=>[-.1-.22*sin(t),0,.03],RightUpperArm:t=>[-.1+.22*sin(t),0,-.03],RightForearm:()=>[-.12,0,0],Chest:()=>[.035,0,0]}},
    {name:'Attack1',duration:.46,curves:{LeftUpperArm:()=>[-.3,0,.1],RightUpperArm:R([0,-.08,0,-.02],[.23,-.48,-.24,.28],[.43,-.88,.22,-.3],[.68,-.45,.1,-.18],[1,-.08,0,-.02]),RightForearm:R([0,-.1,0,0],[.23,-.3,0,0],[.43,-.17,0,0],[1,-.1,0,0]),RightHand:R([0,0,0,0],[.23,-.12,0,.25],[.43,.14,0,-.24],[1,0,0,0]),Chest:R([0,0,0,0],[.23,0,-.1,0],[.43,.03,.13,0],[1,0,0,0])}},
    {name:'Attack2',duration:.54,curves:{LeftUpperArm:()=>[-.36,0,.16],RightUpperArm:R([0,-.38,.12,-.25],[.27,-.5,.25,-.34],[.49,-.88,-.25,.31],[.7,-.52,-.08,.12],[1,-.08,0,-.02]),RightForearm:R([0,-.16,0,0],[.27,-.34,0,0],[.49,-.12,0,0],[1,-.1,0,0]),RightHand:R([0,.05,0,-.18],[.27,-.12,.1,-.28],[.49,.12,-.1,.26],[1,0,0,0]),Chest:R([0,0,.08,0],[.27,0,.15,0],[.49,.02,-.17,0],[1,0,0,0])}},
    {name:'Attack3',duration:.76,curves:{LeftUpperArm:R([0,-.25,0,.1],[.29,-.58,0,.14],[.51,-.38,0,.2],[1,-.08,0,.02]),RightUpperArm:R([0,-.3,0,.1],[.29,-1.2,0,-.08],[.51,-.58,0,-.16],[.7,-.3,0,-.1],[1,-.08,0,-.02]),RightForearm:R([0,-.15,0,0],[.29,-1.48,0,0],[.51,-.12,0,0],[1,-.1,0,0]),RightHand:R([0,0,0,0],[.29,-.22,0,0],[.51,.24,0,0],[1,0,0,0]),Chest:R([0,0,0,0],[.29,-.04,.06,0],[.51,.1,0,0],[1,0,0,0])}},
    {name:'Thrust',duration:.66,curves:{LeftUpperArm:()=>[-.42,.1,.18],RightUpperArm:R([0,-.08,0,-.02],[.28,-.5,-.12,-.12],[.46,-.98,.02,-.1],[.67,-.82,.02,-.08],[1,-.08,0,-.02]),RightForearm:R([0,-.1,0,0],[.28,-.44,0,0],[.46,-.04,0,0],[1,-.1,0,0]),RightHand:R([0,0,0,0],[.28,-.15,0,0],[.46,-.48,0,0],[1,0,0,0]),Chest:R([0,0,0,0],[.28,-.02,-.04,0],[.46,.08,.04,0],[1,0,0,0])}},
    {name:'Sweep',duration:.86,curves:{RightUpperArm:R([0,-.08,0,-.02],[.3,-.65,-.28,.42],[.53,-.82,.3,-.45],[.75,-.5,.15,-.2],[1,-.08,0,-.02]),RightForearm:()=>[-.22,0,0],RightHand:R([0,0,0,0],[.3,-.28,.14,.2],[.53,-.4,-.1,-.25],[1,0,0,0]),LeftUpperArm:R([0,-.08,0,.02],[.3,-.3,.1,.2],[.53,-.4,-.1,.35],[1,-.08,0,.02]),Chest:R([0,0,0,0],[.3,0,-.18,0],[.53,.04,.22,0],[1,0,0,0])}},
    {name:'Heavy',duration:.9,curves:{RightUpperArm:R([0,-.08,0,-.02],[.34,-1.3,0,-.08],[.55,-.52,0,-.12],[.78,-.3,0,-.08],[1,-.08,0,-.02]),RightForearm:R([0,-.1,0,0],[.34,-1.55,0,0],[.55,-.08,0,0],[1,-.1,0,0]),RightHand:R([0,0,0,0],[.34,-.16,0,0],[.55,.25,0,0],[1,0,0,0]),LeftUpperArm:R([0,-.08,0,.02],[.34,-.78,0,.16],[.55,-.45,0,.16],[1,-.08,0,.02]),LeftForearm:R([0,-.08,0,0],[.34,-.28,0,0],[1,-.08,0,0]),Chest:R([0,0,0,0],[.34,-.05,.05,0],[.55,.13,0,0],[1,0,0,0])}},
    {name:'DodgeAttack',duration:.47,curves:{RightUpperArm:R([0,-.2,0,-.1],[.18,-.45,-.16,.22],[.44,-.84,.15,-.22],[1,-.08,0,-.02]),RightForearm:()=>[-.18,0,0],RightHand:t=>[-.22*pulse(t),0,0],Chest:t=>[.08*pulse(t),.1*pulse(t),0]}},
    {name:'Riposte',duration:.56,curves:{...guard,RightUpperArm:R([0,-.68,-.08,-.18],[.17,-.75,-.16,-.25],[.4,-1,.12,-.08],[.66,-.68,.05,-.15],[1,-.08,0,-.02]),RightForearm:R([0,-.45,0,0],[.17,-.5,0,0],[.4,-.08,0,0],[1,-.1,0,0]),RightHand:t=>[-.3*pulse(t),0,0],Chest:t=>[.03*pulse(t),.08*pulse(t),0]}},
    {name:'GuardCounter',duration:.52,curves:{...guard,RightUpperArm:R([0,-.68,-.08,-.18],[.2,-.7,-.14,-.2],[.45,-.94,.1,-.08],[1,-.12,0,-.04]),RightForearm:R([0,-.45,0,0],[.2,-.52,0,0],[.45,-.08,0,0],[1,-.1,0,0]),RightHand:t=>[-.2*pulse(t),0,0],Chest:t=>[.065*pulse(t),.045*pulse(t),0]}},
    {name:'SkillFollowup',duration:.52,curves:{RightUpperArm:R([0,-.4,0,-.2],[.2,-.6,.2,-.35],[.45,-1.05,-.2,.24],[.68,-.7,-.05,.1],[1,-.08,0,-.02]),RightForearm:()=>[-.2,0,0],RightHand:t=>[-.35*pulse(t),0,.12*pulse(t)],LeftUpperArm:t=>[-.3*pulse(t),0,.22*pulse(t)],Chest:R([0,0,0,0],[.2,0,.15,0],[.45,.06,-.16,0],[1,0,0,0])}},
    {name:'Dodge',duration:.27,curves:{Hips:R([0,0,0,0],[.22,.12,0,.035],[.6,.14,0,-.025],[1,0,0,0]),Chest:t=>[.04*pulse(t),0,0],LeftThigh:t=>[-.16*pulse(t),0,0],RightThigh:t=>[.12*pulse(t),0,0],LeftUpperArm:t=>[-.2*pulse(t),0,.08],RightUpperArm:t=>[-.24*pulse(t),0,-.08]}},
    {name:'Guard',duration:1,curves:guard},
    {name:'Parry',duration:.34,curves:{...guard,RightUpperArm:R([0,-.48,0,-.1],[.16,-.78,-.08,-.3],[.5,-.72,.1,-.15],[1,-.58,0,-.14]),RightHand:R([0,-.1,0,0],[.16,-.25,0,-.3],[.5,-.1,0,.2],[1,-.1,0,0]),Chest:t=>[0,.035*pulse(t),0]}},
    {name:'Skill',duration:.66,curves:{RightUpperArm:R([0,-.08,0,-.02],[.3,-.68,-.16,.15],[.52,-1.04,.16,-.2],[1,-.08,0,-.02]),RightForearm:t=>[-.25*pulse(t),0,0],RightHand:t=>[-.3*pulse(t),0,0],LeftUpperArm:t=>[-.5*pulse(t),0,.2*pulse(t)],Chest:t=>[.035*pulse(t),.08*pulse(t),0]}},
    {name:'Ultimate',duration:1.48,curves:{RightUpperArm:R([0,-.08,0,-.02],[.38,-1.1,-.1,-.18],[.56,-.84,.1,-.45],[.72,-.6,.1,-.24],[1,-.08,0,-.02]),RightForearm:R([0,-.1,0,0],[.38,-.54,0,0],[.56,-.12,0,0],[1,-.1,0,0]),RightHand:R([0,0,0,0],[.38,-.62,0,0],[.56,.18,0,-.1],[1,0,0,0]),LeftUpperArm:R([0,-.08,0,.02],[.38,-.85,0,.18],[.56,-.8,0,.42],[1,-.08,0,.02]),Chest:R([0,0,0,0],[.38,-.04,-.07,0],[.56,.1,.15,0],[1,0,0,0])}},
    {name:'Feint',duration:.28,curves:{RightUpperArm:R([0,-.08,0,-.02],[.22,-.32,-.08,.1],[.45,-.38,.04,-.08],[1,-.08,0,-.02]),RightForearm:t=>[-.12-.1*pulse(t),0,0],RightHand:t=>[-.12*pulse(t),0,0]}},
    {name:'Hit',duration:.25,curves:{Chest:t=>[-.08*pulse(t),0,.035*pulse(t)],Head:t=>[-.025*pulse(t),0,0]}},
    {name:'Victory',duration:1.2,curves:{RightUpperArm:t=>[-.65*pulse(t),0,-.2*pulse(t)],RightForearm:t=>[-.2*pulse(t),0,0]}},
    {name:'Defeat',duration:1,curves:{Hips:t=>[.20*t,0,0],Chest:t=>[.12*t,0,0],Head:t=>[.08*t,0,0],LeftThigh:t=>[-.08*t,0,0],RightThigh:t=>[-.08*t,0,0]}},
    {name:'DashAttack',duration:.42,curves:{RightUpperArm:R([0,-.24,-.1,.18],[.16,-.48,-.18,.3],[.4,-.82,.18,-.26],[.68,-.45,.05,-.12],[1,-.08,0,-.02]),RightForearm:()=>[-.14,0,0],RightHand:t=>[-.25*pulse(t),0,0],Hips:t=>[.13*pulse(t),0,0],Chest:t=>[.04*pulse(t),.08*pulse(t),0],LeftUpperArm:t=>[-.1,0,.1]}},
    {name:'DodgeCounter',duration:.62,curves:{RightUpperArm:R([0,-.18,.1,-.16],[.14,-.4,.28,-.38],[.38,-1.02,-.26,.32],[.65,-.68,-.08,.14],[1,-.12,0,-.04]),RightForearm:R([0,-.12,0,0],[.14,-.4,0,0],[.38,-.16,0,0],[1,-.12,0,0]),RightHand:R([0,0,0,0],[.14,-.2,0,-.22],[.38,-.4,0,.26],[1,0,0,0]),LeftUpperArm:()=>[-.42,.1,.2],Chest:R([0,.02,.06,0],[.14,.04,.16,0],[.38,.075,-.19,0],[1,0,0,0]),Hips:t=>[.065*pulse(t),0,0]}},
    {name:'StaggerPunish',duration:.88,curves:{RightUpperArm:R([0,-.1,0,-.05],[.26,-1.35,0,-.10],[.47,-.55,0,-.2],[.7,-.3,0,-.12],[1,-.08,0,-.02]),RightForearm:R([0,-.1,0,0],[.26,-1.5,0,0],[.47,-.08,0,0],[1,-.1,0,0]),RightHand:R([0,0,0,0],[.26,-.16,0,0],[.47,.25,0,0],[1,0,0,0]),LeftUpperArm:R([0,-.08,0,.02],[.26,-.72,0,.12],[.47,-.5,0,.2],[1,-.08,0,.02]),Chest:R([0,0,0,0],[.26,-.04,.07,0],[.47,.14,0,0],[1,0,0,0])}},
  ];
  const contacts={Attack1:[.12,.43],Attack2:[.16,.49],Attack3:[.24,.51],Thrust:[.20,.46],Sweep:[.28,.53],Heavy:[.34,.55],DodgeAttack:[.09,.44],Riposte:[.10,.4],GuardCounter:[.12,.45],SkillFollowup:[.12,.45],Skill:[.22,.52],Ultimate:[.62,.56],DashAttack:[.08,.4],DodgeCounter:[.10,.38],StaggerPunish:[.30,.47]};
  json.animations=[];
  for(const definition of definitions){
    const contact=contacts[definition.name], impact=contact?contact[0]/definition.duration:null;
    const frames=[...new Set([0,.08,.16,.24,.32,.4,.48,.56,.64,.72,.8,.9,1,...(impact!==null?[impact]:[])])].sort((a,b)=>a-b);
    const times=new Float32Array(frames.map(t=>t*definition.duration)),input=append(times,'SCALAR',5126),samplers=[],channels=[];
    for(let i=0;i<bones.length;i++){
      const curve=definition.curves?.[bones[i].name];const values=new Float32Array(times.length*4);
      times.forEach((time,k)=>{const t=time/definition.duration,authored=contact?(t<=impact?t/impact*contact[1]:contact[1]+(t-impact)/(1-impact)*(1-contact[1])):t;const angles=curve?.(authored)??[0,0,0];new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles)).toArray(values,k*4);});
      const output=append(values,'VEC4',5126);channels.push({sampler:samplers.length,target:{node:boneNodes[i],path:'rotation'}});samplers.push({input,output,interpolation:'LINEAR'});
    }
    json.animations.push({name:definition.name,samplers,channels});
  }
  json.asset.extras={...json.asset.extras,initialRig:{method:'geometric skin weights with optional profile segmentation',productionRig:false,limitations:'No authored finger/face rig, no cloth/hair physics, deformation requires visual review.'}};
  await mkdir(dirname(outputPath),{recursive:true});const output=encode(json,bin);await writeFile(outputPath,output);
  const report={inputPath,outputPath,vertices:a.count,bones:bones.length,influencedBones:usage.filter(n=>n>0).length,usage:Object.fromEntries(bones.map((bone,i)=>[bone.name,usage[i]])),clips:json.animations.map(a=>a.name),bytes:output.length,status:'initial rig, visual motion acceptance pending'};
  await writeFile(`${outputPath}.report.json`,JSON.stringify(report,null,2));return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const[inputPath,outputPath]=process.argv.slice(2);if(!inputPath||!outputPath)throw Error('Usage: node scripts/rig-character.mjs input.glb output.glb');console.log(JSON.stringify(await rigCharacter({inputPath,outputPath})));}

