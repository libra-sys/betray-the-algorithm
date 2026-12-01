import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {portraitEncounterFov,type FramingActor} from '../src/camera-framing';
const camera=()=>{const c=new THREE.PerspectiveCamera(45,390/844,.08,80);c.position.set(2.64,3.1,9.45);c.lookAt(0,1.05,2);return c;};
test('actual perspective projection contains lateral duel envelopes without changing camera orbit or world positions',()=>{
 const c=camera(),actors:FramingActor[]=[{x:-1.7,z:2,height:1.8,radius:.42},{x:1.7,z:2,height:2.1,radius:.55}],before={position:c.position.toArray(),quaternion:c.quaternion.toArray(),actors:JSON.stringify(actors)};
 const fit=portraitEncounterFov(c,actors);assert.equal(fit.limited,false);assert.ok(fit.fov>45);assert.deepEqual(c.position.toArray(),before.position);assert.deepEqual(c.quaternion.toArray(),before.quaternion);assert.equal(JSON.stringify(actors),before.actors);
 c.fov=fit.fov;c.updateProjectionMatrix();
 for(const actor of actors)for(const x of [-1,1])for(const z of [-1,1])for(const y of [.03,actor.height]){const p=new THREE.Vector3(actor.x+x*actor.radius,y,actor.z+z*actor.radius).project(c);assert.ok(Math.abs(p.x)<=.880001);assert.ok(Math.abs(p.y)<=.340001);assert.ok(p.z<1);}
});
test('a larger lateral gap demands more field of view and unframeable poses report the limit',()=>{
 const c=camera(),spread=(r:number)=>[{x:-r,z:2,height:1.8,radius:.42},{x:r,z:2,height:2.1,radius:.55}];
 const near=portraitEncounterFov(c,spread(.7)),far=portraitEncounterFov(c,spread(2.2));assert.ok(far.requiredFov>near.requiredFov);assert.ok(Number.isFinite(far.fov));
 const impossible=portraitEncounterFov(c,[{x:50,z:20,height:2,radius:.5}]);assert.equal(impossible.limited,true);assert.equal(impossible.fov,78);assert.ok(Number.isFinite(impossible.fov));
});
test('single-player framing preserves a deliberate close zoom when no nearby opponent needs encounter space',()=>{
 const c=new THREE.PerspectiveCamera(45,390/844,.08,80);c.position.set(0,1.9,3.8);c.lookAt(0,1.05,0);
 const fit=portraitEncounterFov(c,[{x:0,z:0,height:1.8,radius:.42}],.85);assert.equal(fit.fov,45);assert.equal(fit.actorCount,1);assert.equal(fit.limited,false);
});
