import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { optimizeCharacter, parseGlb } from '../scripts/optimize-character.mjs';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function fixture() {
  const vertices = new Float32Array([
    0,0,0, 0,0,1, 0,0, 1,0,0, 0,0,1, 1,0,
    1,1,0, 0,0,1, 1,1, 0,1,0, 0,0,1, 0,1,
    3,3,0, 0,0,1, 1,1,
  ]);
  const index = new Uint16Array([0,1,2,0,2,3]);
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
  const binary = Buffer.concat([Buffer.from(index.buffer), Buffer.from(vertices.buffer), image, Buffer.alloc((4-image.length%4)%4)]);
  const json = { asset: { version:'2.0' }, buffers:[{byteLength:binary.length}], bufferViews:[{buffer:0,byteOffset:0,byteLength:index.byteLength},{buffer:0,byteOffset:index.byteLength,byteLength:vertices.byteLength,byteStride:32},{buffer:0,byteOffset:index.byteLength+vertices.byteLength,byteLength:image.length}], accessors:[{bufferView:0,componentType:5123,count:6,type:'SCALAR'},{bufferView:1,componentType:5126,count:5,type:'VEC3',byteOffset:0,min:[0,0,0],max:[3,3,0]},{bufferView:1,componentType:5126,count:5,type:'VEC3',byteOffset:12},{bufferView:1,componentType:5126,count:5,type:'VEC2',byteOffset:24}], images:[{bufferView:2,mimeType:'image/png'}],textures:[{source:0}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}],meshes:[{primitives:[{attributes:{POSITION:1,NORMAL:2,TEXCOORD_0:3},indices:0,material:0}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0 };
  const j=Buffer.from(JSON.stringify(json)),js=(j.length+3)&~3,result=Buffer.alloc(28+js+binary.length);
  result.writeUInt32LE(0x46546c67,0);result.writeUInt32LE(2,4);result.writeUInt32LE(result.length,8);result.writeUInt32LE(js,12);result.writeUInt32LE(0x4e4f534a,16);result.fill(32,20,20+js);j.copy(result,20);result.writeUInt32LE(binary.length,20+js);result.writeUInt32LE(0x004e4942,24+js);binary.copy(result,28+js);
  return { bytes:result,image };
}
test('LOD rebuild handles interleaved data, compacts unused vertices and preserves embedded texture bytes',async()=>{
  const {bytes,image}=fixture(),dir=resolve('work',`optimizer-test-${Date.now()}-${process.pid}`);await mkdir(dir,{recursive:true});
  const source=resolve(dir,'source.glb'),output=resolve(dir,'low.glb');await writeFile(source,bytes);
  const report=await optimizeCharacter(source,output,{targetTriangles:4,maxTriangles:4});
  const low=parseGlb(await readFile(output)),p=low.json.meshes[0].primitives[0];
  assert.equal(report.outputTriangles,2);assert.equal(report.outputVertices,4);assert.equal(report.lossy,true);
  assert.equal(report.permissiveAllowed,false);
  assert.deepEqual(low.json.accessors[p.attributes.POSITION].max,[1,1,0]);
  for(const a of Object.values(p.attributes))assert.equal(low.json.accessors[a].count,4);
  const view=low.json.bufferViews[low.json.images[0].bufferView];assert.equal(hash(low.binary.subarray(view.byteOffset,view.byteOffset+view.byteLength)),hash(image));
  assert.equal(hash(await readFile(source)),hash(bytes));assert.deepEqual(low.json.materials,[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}]);
  for(const v of low.json.bufferViews){assert.equal(v.byteOffset%4,0);assert.ok(v.byteOffset+v.byteLength<=low.binary.length);}
  await assert.rejects(()=>optimizeCharacter(source,source),/different/);
  await assert.rejects(()=>optimizeCharacter(source,output,{targetTriangles:4,maxTriangles:4}),/EEXIST/);
});
