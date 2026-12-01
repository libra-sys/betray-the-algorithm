import test from 'node:test';import assert from 'node:assert/strict';import*as T from'three';import{makeModelActorFromObject}from'../src/model-adapter';
test('V12 authored short blend reaches the attack before contact and phase follows retimed source time',()=>{
 const root=new T.Group(),body=new T.Mesh(new T.BoxGeometry(1,2,1),new T.MeshBasicMaterial());body.name='Body';root.add(body);
 const idle=new T.AnimationClip('Idle',1,[new T.NumberKeyframeTrack('Body.rotation[z]',[0,1],[0,0])]);
 const clip=new T.AnimationClip('Attack1',.46,[new T.NumberKeyframeTrack('Body.rotation[z]',[0,.12,.46],[0,1,0])]);
 (clip as T.AnimationClip&{userData:object}).userData={blendIn:.022,motionRevision:'v12-independent-poses',contactTimes:[.12],motionPhases:{anticipationEnd:.055,recoveryStart:.22}};
 const actor=makeModelActorFromObject(root,[idle,clip],1.7);actor.setState('idle',1);actor.update(.1);actor.setState('attack1',1,.8,'a',{contacts:[.2]});assert.equal(actor.info.motionPhase,'anticipation');actor.update(.2);assert.ok(Math.abs(body.rotation.z-1)<1e-5);assert.equal(actor.info.motionPhase,'contact');assert.equal(actor.info.motionRevision,'v12-independent-poses');actor.update(.6);assert.equal(actor.info.motionPhase,'recovery');assert.equal(Object.getOwnPropertyDescriptor(actor.info,'motionPhase')?.set,undefined);actor.dispose();
});
