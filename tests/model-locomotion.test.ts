import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeModelActorFromObject } from '../src/model-adapter';

function actorFixture() {
  const source=new THREE.Group(),hips=new THREE.Bone();hips.name='Hips';hips.position.y=.89;source.add(hips);
  const chest=new THREE.Bone();chest.name='Chest';chest.position.y=.3;hips.add(chest);
  for(const[side,x]of[['Left',.12],['Right',-.12]] as const){
    const upper=new THREE.Bone(),lower=new THREE.Bone(),foot=new THREE.Bone();
    upper.name=side+'Thigh';lower.name=side+'Shin';foot.name=side+'Foot';upper.position.x=x;lower.position.y=-.42;foot.position.set(0,-.40,.025);hips.add(upper);upper.add(lower);lower.add(foot);
  }
  for(const side of['Left','Right']){const upper=new THREE.Bone(),fore=new THREE.Bone();upper.name=side+'UpperArm';fore.name=side+'Forearm';chest.add(upper);upper.add(fore);}
  const body=new THREE.Mesh(new THREE.BoxGeometry(.5,1.7,.3),new THREE.MeshBasicMaterial());body.position.y=.85;source.add(body);
  const clips=['Idle','Run','Guard','GuardMove'].map(name=>new THREE.AnimationClip(name,.65,[new THREE.NumberKeyframeTrack('Chest.rotation[x]',[0,.65],[0,0]),new THREE.NumberKeyframeTrack('RightUpperArm.rotation[x]',[0,.65],[0,0])]));
  for(const[name,value]of[['Attack1',1.2],['Parry',1],['Riposte',1.3],['Hit',-1]] as const)clips.push(new THREE.AnimationClip(name,.46,[new THREE.NumberKeyframeTrack('RightUpperArm.rotation[x]',[0,.46],[value,value]),new THREE.NumberKeyframeTrack('Hips.position[y]',[0,.46],[.89,.89])]));
  return{source,actor:makeModelActorFromObject(source,clips,1.7),hips};
}

for(const[state,speed]of[['run',4],['guard-move',1.8]] as const)test(`${state} plants its supporting feet under real four-direction displacement, including reversals`,()=>{
  const{actor}=actorFixture();actor.setState(state,1);actor.update(1/60);
  for(const[x,z]of[[0,1],[1,0],[0,-1],[-1,0],[0,1],[0,-1]])for(let i=0;i<90;i++){
    actor.group.rotation.y=state==='run'?Math.atan2(x,z):0;actor.group.position.x+=x*speed/60;actor.group.position.z+=z*speed/60;actor.update(1/60);
  }
  const info=actor.info.locomotion!;assert.ok(info.supportSamples>100);assert.ok(info.maxSupportError<.002,`${info.maxSupportError}m planted-foot drift`);assert.equal(info.supportUnreachableSamples,0);assert.ok(Math.abs(info.speed-speed)<1e-6);actor.dispose();
});
test('locomotion releases to the original pose after stopping and does not accumulate a pelvis offset',()=>{
  const{actor,hips}=actorFixture(),original=hips.position.y;actor.setState('run',1);actor.update(1/60);
  for(let i=0;i<100;i++){actor.group.position.z+=4/60;actor.update(1/60);}
  assert.ok(hips.position.y<original-.1);actor.setState('idle',1);for(let i=0;i<30;i++)actor.update(1/60);
  assert.equal(actor.info.locomotion!.active,false);assert.ok(Math.abs(hips.position.y-original)<1e-9);actor.dispose();
});

for(const[before,after,expected]of[['run','attack1',1.2],['guard-move','parry',.5],['guard-move','parry-counter',.65],['run','hit',-1]] as const)test(before+' to '+after+' gives the new action its authored arms before first contact',()=>{
 const{actor,source,hips}=actorFixture(),originalHip=hips.position.y;actor.setState(before,1);actor.update(1/60);
 for(let i=0;i<40;i++){actor.group.position.z+=(before==='run'?4:1.8)/60;actor.update(1/60);}
 actor.setState(after,1);actor.update(.05);
 assert.ok(Math.abs(source.getObjectByName('RightUpperArm')!.rotation.x-expected)<1e-6,source.getObjectByName('RightUpperArm')!.rotation.x.toString());
 if(after!=='parry'&&after!=='hit')actor.update(.011);assert.equal(actor.info.locomotion!.active,false);assert.ok(Math.abs(hips.position.y-originalHip)<1e-6);actor.dispose();
});

test('run-to-light restores procedural bones before newly bound animation tracks capture their blend baseline',()=>{
 const{actor,hips}=actorFixture();actor.setState('run',1);actor.update(1/60);for(let i=0;i<60;i++){actor.group.position.z+=4/60;actor.update(1/60);}
 const before=hips.getWorldPosition(new THREE.Vector3()).y;actor.setState('attack1',1,.46,5,{contacts:[.12]});actor.update(1/60);const first=hips.getWorldPosition(new THREE.Vector3()).y;
 assert.ok(first-before>=-.005&&first-before<.06,'first-frame pelvis delta '+(first-before));
 for(let i=1;i<5;i++)actor.update(1/60);assert.equal(actor.info.locomotion!.active,false);assert.ok(Math.abs(hips.position.y-.89)<1e-6);actor.dispose();
});
