import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { normalizeCharacter, makeModelActorFromObject, loadModelActor, applyHandGripCorrective } from '../src/model-adapter';

function fixture() {
  const root = new THREE.Group(); root.name = 'Rig';
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 6, 3), new THREE.MeshStandardMaterial());
  body.name = 'Body'; body.position.set(8, 10, -4); root.add(body); return { root, body };
}
function rotationClip(name: string, axis: 'x' | 'y' | 'z', from = 0, to = 1) {
  return new THREE.AnimationClip(name, 1, [new THREE.NumberKeyframeTrack(`Body.rotation[${axis}]`, [0, 1], [from, to])]);
}
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test('normalization centers XZ, grounds feet and scales visible height without flattening hierarchy', () => {
  const { root, body } = fixture(); const group = normalizeCharacter(root, 212);
  const box = new THREE.Box3().setFromObject(group, true), center = box.getCenter(new THREE.Vector3());
  near(box.max.y - box.min.y, 212); near(box.min.y, 0); near(center.x, 0); near(center.z, 0);
  assert.equal(body.parent, root); assert.equal(root.parent?.name, 'NormalizedModel');
  assert.throws(() => normalizeCharacter(new THREE.Group(), 200), /visible height/);
  assert.throws(() => normalizeCharacter(new THREE.Group(), 0), /positive/);
});
test('Mixamo-prefixed one-shots advance without restarting on repeated render state updates', () => {
  const { root, body } = fixture();
  const actor = makeModelActorFromObject(root, [rotationClip('mixamo.com|Idle', 'y', 0, 0), rotationClip('Armature|Sword_Attack', 'z')], 200);
  actor.setState('attack', 1); actor.update(.3); const first = body.rotation.z;
  actor.setState('attack', 1); actor.update(.3); assert.ok(body.rotation.z > first + .2);
  actor.update(.8); near(body.rotation.z, 1); actor.setState('attack', -1); actor.update(.2); near(body.rotation.z, 1);
  near(actor.group.rotation.y, -Math.PI / 2);
  actor.setState('idle', 1); actor.update(.2); actor.setState('attack', 1); actor.update(.3); assert.ok(body.rotation.z < .5);
  actor.dispose();
});
test('run loops and missing action falls back to idle; no clips still display a normalized actor', () => {
  const { root, body } = fixture();
  const actor = makeModelActorFromObject(root, [rotationClip('mixamo.com|Standing_Idle', 'x', .2, .2), rotationClip('mixamo.com|Walking', 'z')], 200);
  actor.setState('run', 1); actor.update(1.25); near(body.rotation.z, .25);
  actor.setState('cast', 1); actor.update(.3); near(body.rotation.x, .2);
  actor.update(1.25); near(body.rotation.x, .2); actor.dispose();
  const plain = fixture(); const staticActor = makeModelActorFromObject(plain.root, [], 180);
  staticActor.setState('dodge', -1); staticActor.update(.2);
  near(new THREE.Box3().setFromObject(staticActor.group, true).min.y, 0); assert.equal(plain.body.parent, plain.root);
  staticActor.dispose();
});
test('dispose releases shared GPU resources once and is idempotent', () => {
  const { root, body } = fixture(); const texture = new THREE.Texture(); body.material.map = texture;
  let geometries = 0, materials = 0, textures = 0;
  body.geometry.addEventListener('dispose', () => geometries++); body.material.addEventListener('dispose', () => materials++); texture.addEventListener('dispose', () => textures++);
  const duplicate = new THREE.Mesh(body.geometry, body.material); root.add(duplicate);
  const actor = makeModelActorFromObject(root, [], 200); actor.dispose(); actor.dispose();
  assert.deepEqual([geometries, materials, textures], [1, 1, 1]);
});
test('invalid model configuration rejects before a network load', async () => {
  await assert.rejects(loadModelActor('', 200), /explicitly configured/);
  await assert.rejects(loadModelActor('https://example.invalid/model.glb', NaN), /positive/);
});

test('one-shot playback adapts to combat duration without changing collision timing or restarting each render', () => {
  const { root, body } = fixture();
  const actor = makeModelActorFromObject(root, [rotationClip('Idle', 'z', 0, 0), rotationClip('Attack1', 'z')], 1.7);
  actor.setState('attack1', 1, .5); actor.update(.2); near(body.rotation.z, .4);
  actor.setState('attack1', 1, .5); actor.update(.2); near(body.rotation.z, .8);
  actor.update(.2); near(body.rotation.z, 1); actor.dispose();
});

test('consecutive identical moves restart by action identity without restarting each render', () => {
  const { root, body } = fixture();
  const actor = makeModelActorFromObject(root, [rotationClip('Idle', 'z', 0, 0), rotationClip('Heavy', 'z')], 1.7);
  actor.setState('heavy-strike', 1, .5, 10); actor.update(.4); near(body.rotation.z, .8);
  actor.setState('heavy-strike', 1, .5, 10); actor.update(.1); near(body.rotation.z, 1);
  actor.setState('heavy-strike', 1, .5, 40); actor.update(.1); near(body.rotation.z, .2);
  actor.setState('heavy-strike', 1, .5, 40); actor.update(.1); near(body.rotation.z, .4);
  actor.dispose();
});

test('defensive and skill base states select their own clips ahead of similarly named counter and follow-up clips', () => {
  const { root, body } = fixture();
  const actor = makeModelActorFromObject(root, [rotationClip('GuardCounter', 'z', 1, 1), rotationClip('Guard', 'z', .2, .2), rotationClip('SkillFollowup', 'z', 2, 2), rotationClip('Skill', 'z', .4, .4)], 1.7);
  actor.setState('guard', 1); actor.update(.3); near(body.rotation.z, .2);
  actor.setState('skill', 1); actor.update(.3); near(body.rotation.z, .4); actor.dispose();
});

test('charge and guarded locomotion are looping poses rather than release attacks',()=>{const{root,body}=fixture();const actor=makeModelActorFromObject(root,[rotationClip('Idle','x',0,0),rotationClip('ChargeHeavy','z'),rotationClip('GuardMove','y')],1.7);actor.setState('heavy-charge',1);actor.update(.3);near(body.rotation.z,.3);actor.update(1.1);near(body.rotation.z,.4);actor.setState('guard-move',1);actor.update(.3);near(body.rotation.y,.3);actor.update(1.1);near(body.rotation.y,.4);actor.dispose();});

test('grip corrective changes only weighted distal hand morph and restores source geometry',()=>{const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,1.146,0,-.24,.56,.055,-.24,.58,.005],3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute([0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0],4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],4));const root=new THREE.Group(),base=new THREE.Bone(),hand=new THREE.Bone();hand.name='RightHand';hand.position.set(-.269,.573,0);base.add(hand);root.add(base);const mesh=new THREE.SkinnedMesh(geometry,new THREE.MeshStandardMaterial());root.add(mesh);mesh.bind(new THREE.Skeleton([base,hand]));const before=Array.from(geometry.attributes.position.array),corrective=applyHandGripCorrective(root);assert.equal(corrective.vertices,1);assert.deepEqual(Array.from(mesh.geometry.attributes.position.array),before);assert.ok(mesh.geometry.morphAttributes.position![0].getX(2)<0);near(mesh.geometry.morphAttributes.position![0].getX(3),0);assert.equal(mesh.morphTargetInfluences![0],1);corrective.restore();assert.equal(mesh.geometry,geometry);corrective.restore();geometry.dispose();(mesh.material as THREE.Material).dispose();});


test('piecewise contact timing preserves both authored strikes even when attack recovery changes',()=>{
 const{root,body}=fixture(); const clip=rotationClip('DoubleSlash','z');
 (clip as THREE.AnimationClip & {userData:object}).userData={contactTimes:[.3,.7]};
 const actor=makeModelActorFromObject(root,[rotationClip('Idle','z',0,0),clip],1.7);
 actor.setState('enemy-double-slash',1,2,1,{contacts:[.8,1.5]});
 actor.update(.8);near(body.rotation.z,.3); actor.update(.7);near(body.rotation.z,.7);
 actor.update(.5);near(body.rotation.z,1);actor.dispose();
});
test('one-hit enemy plans select the base clip and audit follow-ups select an Echo with both contacts mapped',()=>{
 const{root,body}=fixture();const clip=rotationClip('Slash','z');
 (clip as THREE.AnimationClip & {userData:object}).userData={contactTimes:[.7]};
 const echo=new THREE.AnimationClip('SlashEcho',1.5,[new THREE.NumberKeyframeTrack('Body.rotation[z]',[0,1.5],[0,1.5])]);
 (echo as THREE.AnimationClip & {userData:object}).userData={contactTimes:[.7,1.2]};
 const actor=makeModelActorFromObject(root,[rotationClip('Idle','z',0,0),clip,echo],1.7);
 actor.setState('enemy-slash',1,1.2,1,{contacts:[.9]});assert.equal(actor.info.activeClip,'Slash');actor.update(.9);near(body.rotation.z,.7);
 actor.setState('enemy-slash',1,1.8,2,{contacts:[.9,1.5]});assert.equal(actor.info.activeClip,'SlashEcho');
 assert.deepEqual(actor.info.contactMapping,{source:[.7,1.2],actual:[.9,1.5],mode:'exact'});
 actor.update(.9);near(body.rotation.z,.7);actor.setState('enemy-slash',1,1.8,2,{contacts:[.9,1.5]});actor.update(.6);near(body.rotation.z,1.2);actor.dispose();
});
test('missing legacy follow-up metadata is reported as a count mismatch instead of silently dropping a contact',()=>{
 const{root}=fixture();const clip=rotationClip('Slash','z');
 (clip as THREE.AnimationClip & {userData:object}).userData={contactTimes:[.7]};
 const actor=makeModelActorFromObject(root,[clip],1.7);actor.setState('enemy-slash',1,1.7,2,{contacts:[.7,1.2]});
 assert.deepEqual(actor.info.contactMapping,{source:[.7],actual:[.7,1.2],mode:'count-mismatch'});actor.dispose();
});

test('ending diagnostics expose read-only clip time, continue past .45 seconds and clamp at the full terminal pose',()=>{
 const{root}=fixture(),victory=rotationClip('Victory','z'),defeat=rotationClip('Defeat','x');victory.duration=1.2;
 const actor=makeModelActorFromObject(root,[rotationClip('Idle','y',0,0),victory,defeat],1.7);
 actor.setState('victory',1);near(actor.info.activeTime,0);near(actor.info.activeDuration,1.2);
 actor.update(.45);near(actor.info.activeTime,.45);actor.setState('victory',1);actor.update(.5);near(actor.info.activeTime,.95);
 actor.update(.5);near(actor.info.activeTime,1.2);actor.update(2);near(actor.info.activeTime,1.2);
 assert.equal(Object.getOwnPropertyDescriptor(actor.info,'activeTime')?.set,undefined);
 actor.setState('defeat',1);near(actor.info.activeTime,0);near(actor.info.activeDuration,1);actor.update(1.3);near(actor.info.activeTime,1);actor.dispose();
});
