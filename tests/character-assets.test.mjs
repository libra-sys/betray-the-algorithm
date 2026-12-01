import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const READ = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };

// Independent asset reader: checks the delivered GLB rather than sharing exporter/rigging code.
function parse(bytes) {
  assert.equal(bytes.readUInt32LE(0), 0x46546c67, 'GLB magic'); assert.equal(bytes.readUInt32LE(4), 2, 'GLB v2'); assert.equal(bytes.readUInt32LE(8), bytes.length, 'GLB byte length');
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), kind = bytes.readUInt32LE(offset + 4);
    assert.equal(length % 4, 0, 'chunk alignment'); assert.ok(offset + 8 + length <= bytes.length, 'chunk bounds');
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (kind === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    if (kind === 0x004e4942) binary = chunk;
    offset += 8 + length;
  }
  assert.ok(json && binary, 'JSON and BIN chunks'); assert.equal(json.asset.version, '2.0');
  assert.equal(json.buffers.length, 1); assert.equal(json.buffers[0].uri, undefined, 'self-contained BIN'); assert.ok(json.buffers[0].byteLength <= binary.length);
  const cache = new Map();
  function accessor(index) {
    if (cache.has(index)) return cache.get(index);
    const a = json.accessors[index]; assert.ok(a, `accessor ${index}`); assert.equal(a.sparse, undefined, 'shipping assets use explicit vertex streams');
    const view = json.bufferViews[a.bufferView]; assert.ok(view); assert.equal(view.buffer, 0);
    const width = COMPONENTS[a.type], size = BYTES[a.componentType], element = width * size, stride = view.byteStride ?? element;
    assert.ok(width && size && stride >= element); assert.equal((view.byteOffset ?? 0) % 4, 0);
    assert.ok((view.byteOffset ?? 0) + view.byteLength <= binary.length, 'bufferView bounds');
    assert.ok((a.byteOffset ?? 0) + (a.count - 1) * stride + element <= view.byteLength, 'accessor bounds');
    const values = new Float64Array(a.count * width), start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < width; c++) {
      let value = binary[READ[a.componentType]](start + i * stride + c * size);
      if (a.normalized && a.componentType !== 5126) value = a.componentType === 5120 ? Math.max(-1, value / 127) : a.componentType === 5122 ? Math.max(-1, value / 32767) : value / (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295);
      assert.ok(Number.isFinite(value), `finite accessor ${index}`); values[i * width + c] = value;
    }
    const data = { ...a, width, values }; cache.set(index, data); return data;
  }
  return { json, binary, accessor };
}
function jpegDimensions(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'JPEG start');
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, 'JPEG end');
  let offset = 2;
  while (offset + 8 < bytes.length) {
    assert.equal(bytes[offset], 255, 'JPEG marker'); let marker = bytes[++offset];
    while (marker === 255) marker = bytes[++offset]; offset++;
    if (marker === 1 || marker >= 208 && marker <= 215) continue;
    const length = bytes.readUInt16BE(offset); assert.ok(length >= 2 && offset + length <= bytes.length, 'JPEG segment bounds');
    if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) return { height: bytes.readUInt16BE(offset + 3), width: bytes.readUInt16BE(offset + 5) };
    offset += length;
  }
  assert.fail('JPEG dimensions missing');
}
const clipMatches = (clip, aliases) => aliases.some(alias => clip.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(alias));

for (const [role, required] of [['zero', [['Idle',['idle','stand','rest','breath']],['Run',['run','running','jog']],['Attack',['attack','slash','strike','light1','combo','sword']],['DashAttack',['dashattack']],['DodgeCounter',['dodgecounter']],['StaggerPunish',['staggerpunish']]]], ['oracle', [['Idle',['idle','stand','rest','breath']],['Cast',['cast','spell','skill']],['Hit',['hit','hurt','damage','flinch','stagger']],['Slash',['slash']],['DoubleSlash',['doubleslash']],['Lunge',['lunge']],['Recover',['recover']],['Stagger',['stagger']]]]]) {
  test(`${role.toUpperCase()} shipping model has real skinned geometry, bounded 2K textures and valid required animation`, async () => {
    const path = fileURLToPath(new URL(`../src/assets/models/${role}-rigged.glb`, import.meta.url));
    const bytes = await readFile(path); assert.ok(bytes.length <= 8 * 1024 * 1024, 'character file budget <=8MiB');
    const { json, binary, accessor } = parse(bytes);
    assert.ok(json.skins?.length > 0 && json.nodes?.length > 0, 'actual skin and skeleton nodes');
    let vertices = 0, triangles = 0, minY = Infinity, maxY = -Infinity;
    const weightedJoints = new Set(); let skinnedPrimitives = 0;
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      assert.equal(p.mode ?? 4, 4, 'triangle geometry');
      const position = accessor(p.attributes.POSITION), uv = accessor(p.attributes.TEXCOORD_0);
      assert.equal(position.type, 'VEC3'); assert.equal(uv.type, 'VEC2'); assert.equal(uv.count, position.count, 'UV per vertex');
      if (p.attributes.NORMAL !== undefined) assert.equal(accessor(p.attributes.NORMAL).count, position.count);
      vertices += position.count;
      for (let i = 0; i < position.count; i++) { minY = Math.min(minY, position.values[i * 3 + 1]); maxY = Math.max(maxY, position.values[i * 3 + 1]); }
      if (p.indices !== undefined) {
        const indices = accessor(p.indices); assert.equal(indices.type, 'SCALAR'); assert.equal(indices.count % 3, 0);
        for (const index of indices.values) assert.ok(Number.isInteger(index) && index >= 0 && index < position.count, 'index references a real vertex');
        triangles += indices.count / 3;
      } else { assert.equal(position.count % 3, 0); triangles += position.count / 3; }
    }
    assert.ok(triangles > 0 && triangles <= 100000, 'rendered mesh budget <=100k triangles');
    assert.ok(maxY - minY >= .5 && maxY - minY <= 3, `plausible model height ${maxY - minY}m`);
    for (const node of json.nodes) if (node.mesh !== undefined && node.skin !== undefined) {
      const skin = json.skins[node.skin]; assert.ok(skin?.joints?.length >= 10, 'skin has meaningful joint list');
      for (const joint of skin.joints) assert.ok(Number.isInteger(joint) && json.nodes[joint], 'skin joint references an existing node');
      if (skin.inverseBindMatrices !== undefined) { const matrices = accessor(skin.inverseBindMatrices); assert.equal(matrices.type, 'MAT4'); assert.equal(matrices.count, skin.joints.length); }
      for (const p of json.meshes[node.mesh].primitives) {
        const position = accessor(p.attributes.POSITION), joints = accessor(p.attributes.JOINTS_0), weights = accessor(p.attributes.WEIGHTS_0);
        assert.equal(joints.type, 'VEC4'); assert.equal(weights.type, 'VEC4'); assert.equal(joints.count, position.count); assert.equal(weights.count, position.count);
        assert.ok([5121,5123].includes(joints.componentType), 'integer skin indices'); assert.equal(!!joints.normalized, false);
        for (let i = 0; i < position.count; i++) {
          let sum = 0;
          for (let k = 0; k < 4; k++) {
            const joint = joints.values[i * 4 + k], weight = weights.values[i * 4 + k];
            assert.ok(Number.isInteger(joint) && joint >= 0 && joint < skin.joints.length, 'joint index within skin');
            assert.ok(weight >= 0 && weight <= 1, 'nonnegative bounded skin weight'); sum += weight;
            if (weight > 1e-5) weightedJoints.add(skin.joints[joint]);
          }
          assert.ok(Math.abs(sum - 1) <= .01, `normalized skin weights at vertex ${i}: ${sum}`);
        }
        skinnedPrimitives++;
      }
    }
    assert.ok(skinnedPrimitives > 0); assert.ok(weightedJoints.size >= 10, `at least 10 actually weighted bones, got ${weightedJoints.size}`);
    assert.equal(json.images?.length, 3, 'all three embedded JPEG texture streams retained');
    for (const image of json.images) {
      assert.equal(image.mimeType, 'image/jpeg'); assert.equal(image.uri, undefined); assert.ok(Number.isInteger(image.bufferView));
      const view = json.bufferViews[image.bufferView]; assert.equal(view.buffer, 0); assert.ok((view.byteOffset ?? 0) + view.byteLength <= binary.length);
      const dimensions = jpegDimensions(binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
      assert.ok(dimensions.width > 0 && dimensions.width <= 2048 && dimensions.height > 0 && dimensions.height <= 2048, 'texture dimensions <=2048 per side');
    }
    assert.ok(json.animations?.length > 0, 'actual animation clips'); const animated = new Set();
    for (const clip of json.animations) {
      assert.ok(clip.name && clip.channels.length > 0 && clip.samplers.length > 0);
      let nonconstant = false;
      for (const channel of clip.channels) {
        const sampler = clip.samplers[channel.sampler]; assert.ok(sampler); assert.ok(json.nodes[channel.target.node], 'animation target exists');
        const input = accessor(sampler.input), output = accessor(sampler.output);
        assert.equal(input.type, 'SCALAR'); assert.equal(input.componentType, 5126); assert.ok(input.count > 0 && input.values[0] >= 0);
        for (let i = 1; i < input.count; i++) assert.ok(input.values[i] > input.values[i - 1], 'strictly increasing keyframe times');
        if (channel.target.path !== 'weights') {
          assert.equal(output.count, input.count * (sampler.interpolation === 'CUBICSPLINE' ? 3 : 1), 'animation value count matches keyframes');
          assert.equal(output.type, channel.target.path === 'rotation' ? 'VEC4' : 'VEC3');
        }
        for (let i = output.width; i < output.values.length; i++) if (Math.abs(output.values[i] - output.values[i % output.width]) > 1e-5) { nonconstant = true; break; }
      }
      if (nonconstant) animated.add(clip.name);
    }
    for (const [label, aliases] of required) {
      const matches = json.animations.filter(clip => clipMatches(clip, aliases)); assert.ok(matches.length, `${label} animation or accepted alias`);
      if (label !== 'Idle') assert.ok(matches.some(clip => animated.has(clip.name)), `${label} has changing pose values rather than a label-only static clip`);
    }
    console.log(JSON.stringify({ role, bytes: bytes.length, vertices, triangles, weightedBones: weightedJoints.size, clips: json.animations.map(c => c.name), height: maxY - minY }));
  });
}
