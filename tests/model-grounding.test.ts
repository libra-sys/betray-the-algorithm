import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeFootGroundingSampler } from '../src/model-grounding';
import { makeModelActorFromObject } from '../src/model-adapter';

test('ground sampling freezes bind-foot membership then applies real morph, skin and world transforms',()=>{
 const source=new THREE.Group();source.position.y=.02;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.2,0,0,.2,0,0,.1,0,.1,0,1,0],3));
 geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Array(16).fill(0),4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],4));
 geometry.morphTargetsRelative=true;geometry.morphAttributes.position=[new THREE.Float32BufferAttribute([0,.02,0,0,.02,0,0,.02,0,0,0,0],3)];
 const bone=new THREE.Bone(),mesh=new THREE.SkinnedMesh(geometry,new THREE.MeshBasicMaterial());source.add(bone,mesh);source.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton([bone]));
 const sample=makeFootGroundingSampler(source);mesh.morphTargetInfluences![0]=.5;bone.position.y=-.04;
 const result=sample()!;assert.equal(result.footVertices,3);assert.equal(result.nonfinite,0);assert.ok(Math.abs(result.minWorldY+.01)<1e-6);assert.equal(result.below5mm,3);assert.equal(result.below2cm,0);
 // A later pose cannot accidentally reclassify a low head/body vertex as a foot.
 bone.position.y=-2;assert.equal(sample()!.footVertices,3);geometry.dispose();(mesh.material as THREE.Material).dispose();mesh.skeleton.dispose();
});

test('dynamic locomotion blends world foot goals without sinking skinned soles at partial startup weights',()=>{
 const source=new THREE.Group(),hips=new THREE.Bone(),chest=new THREE.Bone();hips.name='Hips';hips.position.y=.89;chest.name='Chest';hips.add(chest);source.add(hips);
 const bones:THREE.Bone[]=[];for(const[side,x]of[['Left',.12],['Right',-.12]]as const){const thigh=new THREE.Bone(),shin=new THREE.Bone(),foot=new THREE.Bone();thigh.name=side+'Thigh';shin.name=side+'Shin';foot.name=side+'Foot';thigh.position.x=x;shin.position.y=-.42;foot.position.set(0,-.4,.025);hips.add(thigh);thigh.add(shin);shin.add(foot);bones.push(thigh,shin,foot);}bones.push(hips);
 const positions:number[]=[],indices:number[]=[],weights:number[]=[];
 for(const[x,joint]of[[.12,2],[-.12,5]])for(const dx of[-.045,.045])for(const z of[-.08,.15]){positions.push(x+dx,0,z);indices.push(joint,0,0,0);weights.push(1,0,0,0);}
 positions.push(0,1.7,0);indices.push(6,0,0,0);weights.push(1,0,0,0);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
 const mesh=new THREE.SkinnedMesh(geometry,new THREE.MeshBasicMaterial());source.add(mesh);source.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
 const clips=['Idle','Run','Guard','GuardMove'].map(name=>new THREE.AnimationClip(name,.65,[new THREE.NumberKeyframeTrack('Chest.rotation[x]',[0,.65],[0,0])]));
 const actor=makeModelActorFromObject(source,clips,1.7);actor.update(1/60);actor.setState('run',1);actor.group.rotation.y=0;
 for(let i=0;i<12;i++){actor.group.position.z+=4/60;actor.update(1/60);const s=actor.sampleGrounding()!;assert.ok(s.minWorldY>-.005,'skinned sole at startup '+i+': '+s.minWorldY);assert.equal(s.nonfinite,0);}
 actor.setState('idle',1);actor.group.rotation.y=0;for(let i=0;i<12;i++){actor.update(1/60);assert.ok(actor.sampleGrounding()!.minWorldY>-.005);}
 actor.dispose();
});
