import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const hash = value => createHash('sha256').update(value).digest('hex');
const expected = JSON.parse(await readFile(new URL('../design/ANIMATION_V09_PRESERVATION.json', import.meta.url), 'utf8'));
for (const role of ['zero', 'oracle']) test(`${role} refined combat preserves geometry, original skin weights, face textures and every clip`, async () => {
  const bytes = await readFile(new URL(`../src/assets/models/${role}-rigged.glb`, import.meta.url)), jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20,20+jsonLength).toString()), binStart = 28+jsonLength, binary = bytes.subarray(binStart);
  const structure = { meshes:json.meshes,skins:json.skins,nodes:json.nodes,materials:json.materials,textures:json.textures,images:json.images };
  assert.equal(hash(JSON.stringify(structure)), expected[role].structure);
  for (const primitive of json.meshes.flatMap(m=>m.primitives)) for (const [name,id] of [...Object.entries(primitive.attributes), ['indices',primitive.indices]]) {
    const view=json.bufferViews[json.accessors[id].bufferView]; assert.equal(hash(binary.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength)),expected[role].accessors[name],name);
  }
  assert.deepEqual(json.images.map(image=>{const v=json.bufferViews[image.bufferView];return hash(binary.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength))}),expected[role].images);
  const names=json.animations.map(clip=>clip.name);for(const name of expected[role].clips)assert.ok(names.includes(name),'preserved '+name);assert.equal(new Set(names).size,names.length);
  assert.ok(['commercial-motion-v09-animation-only','commercial-motion-v11-animation-only'].includes(json.asset.extras.combatAnimationRevision));
  if(role==='zero') for(const name of ['Attack1','Attack2','Attack3']) {
    const clip=json.animations.find(c=>c.name===name);
    for(const bone of ['RightUpperArm','RightForearm','RightHand','Chest','Hips']) assert.ok(clip.channels.some(c=>json.nodes[c.target.node].name===bone&&c.target.path==='rotation'),`${name} ${bone}`);
    assert.ok(clip.channels.some(c=>json.nodes[c.target.node].name==='Hips'&&c.target.path==='translation'),`${name} has actual weight shift`);
  }
});

test('runtime attack assets carry explicit source contacts for seven Boss patterns and four player protocols',async()=>{
 for(const[role,expected]of Object.entries({zero:{RecordField:[.22],VeilField:[.28],ProofRewrite:[.20],RevokeVerdict:[.62],ChargedHeavy:[.28],GuardHeavy:[.26]},oracle:{Slash:[.7],DoubleSlash:[.8,1.3],Lunge:[.95],AuditCast:[1.1],DeleteLine:[1.3],SealArchive:[1.2],DoubleInquiry:[1.2,1.8]}})){
  const b=await readFile(new URL('../src/assets/models/'+role+'-rigged.glb',import.meta.url)),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  for(const[name,contacts]of Object.entries(expected))assert.deepEqual(j.animations.find(c=>c.name===name)?.extras?.contactTimes,contacts,name);
 }
});
