import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
function parse(b){const jlen=b.readUInt32LE(12),json=JSON.parse(b.subarray(20,20+jlen).toString()),binStart=20+jlen;return{json,bin:b.subarray(binStart+8,binStart+8+b.readUInt32LE(binStart))};}
const revision='v14';const revised=new Set(['Slash','DoubleSlash','Lunge','AuditCast','DeleteLine','SealArchive','DoubleInquiry','SlashEcho','LungeEcho','AuditCastEcho','DeleteLineEcho','SealArchiveEcho']);
for(const role of ['oracle']){
 const original=parse(await readFile(`src/assets/models/${role}-combat-v13b.glb`));
 const file=`src/assets/models/${role}-combat-${revision}.glb`,generated=parse(await readFile(file));
 const g=generated.json,old=original.json,parts=[generated.bin],nodeMap=new Map(g.nodes.map((n,i)=>[n.name,i]));let offset=generated.bin.length;
 const pad=()=>{const n=(4-offset%4)%4;if(n){parts.push(Buffer.alloc(n));offset+=n;}};
 const views=new Map(),accessors=new Map();
 function copyAccessor(id){if(accessors.has(id))return accessors.get(id);const a=structuredClone(old.accessors[id]),view=old.bufferViews[a.bufferView];let vid=views.get(a.bufferView);
  if(vid===undefined){pad();const bytes=original.bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength);vid=g.bufferViews.length;g.bufferViews.push({...view,buffer:0,byteOffset:offset});parts.push(bytes);offset+=bytes.length;views.set(a.bufferView,vid);}
  a.bufferView=vid;const aid=g.accessors.length;g.accessors.push(a);accessors.set(id,aid);return aid;}
 const originalNames=[];
 for(const animation of old.animations){const desiredName=animation.name,index=g.animations.findIndex(a=>a.name===desiredName),exported=index>=0?g.animations[index]:null;
  if(revised.has(animation.name)){if(!exported)throw Error('Missing v14 animation '+animation.name);exported.extras={...animation.extras,motionRevision:'v14-oracle-full-body',motionLabel:'Full-body grounded '+animation.name,fullBodyAuthored:true};continue;}
  const next=structuredClone(animation);next.name=desiredName;next.samplers=next.samplers.map(s=>({...s,input:copyAccessor(s.input),output:copyAccessor(s.output)}));
  next.channels=next.channels.map(c=>{const name=old.nodes[c.target.node].name;if(!nodeMap.has(name))throw Error(`Missing original bone ${name}`);return{...c,target:{...c.target,node:nodeMap.get(name)}};});
  // Preserve new auxiliary-cloth tracks, while original body curves/contact
  // metadata remain bit-exact source data rather than sampled round-trip data.
  if(index>=0)g.animations[index]=next;else g.animations.push(next);originalNames.push(desiredName);
 }
 const authored=JSON.parse(await readFile('work/rig-repair-v13/oracle-v14-authoring.json','utf8'));
 for(const a of g.animations){if(a.name.endsWith('Echo')){const info=authored.clips.find(c=>c.clip===a.name);if(!info)throw Error('Missing Echo contacts');a.extras={...a.extras,contactTimes:info.contacts,blendIn:.022,motionRevision:'v14-oracle-full-body',fullBodyAuthored:true,motionPhases:{anticipationEnd:info.contacts[0]-.065,contact:info.contacts,recoveryStart:info.contacts.at(-1)+.1}};}}
 for(const a of g.animations){if(a.name==='Run'||a.name==='Walk'){a.extras={...a.extras,motionRevision:'v13-cc0-retarget',locomotionSource:'Quaternius UAL Standard CC0',nominalSpeed:a.name==='Run'?4:1.6,cycleDistance:a.name==='Run'?3.6666666667:2.1333333333,authoredGait:true,blendIn:.1};}}
 pad();const bin=Buffer.concat(parts),json=Buffer.from(JSON.stringify({...g,buffers:[{byteLength:bin.length}]})),jp=(4-json.length%4)%4,jchunk=Buffer.concat([json,Buffer.alloc(jp,32)]);
 const header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+jchunk.length+8+bin.length,8);header.writeUInt32LE(jchunk.length,12);header.writeUInt32LE(0x4e4f534a,16);
 const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);const result=Buffer.concat([header,jchunk,bh,bin]);await writeFile(file,result);
 const report={role,file,bytes:result.length,sha256:createHash('sha256').update(result).digest('hex'),originalBodyAnimationsRestored:originalNames,revisedBodyAnimations:[...revised],addedGaits:g.animations.filter(a=>a.extras?.authoredGait).map(a=>({name:a.name,...a.extras})),bones:g.skins[0].joints.length};
 await writeFile(`work/rig-repair-v13/${role}-final-model-report-${revision}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}



