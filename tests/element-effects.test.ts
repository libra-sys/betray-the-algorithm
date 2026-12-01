import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createElementEffects, type ElementEventVisual} from '../src/element-effects.ts';
test('element effects have bounded pools, freeze on game tick, clear on restart and ignore expiry',()=>{
 const scene=new THREE.Scene(), fx=createElementEffects(scene); let count=0;scene.traverse(()=>count++);
 const field={id:'a',owner:'boss' as const,element:'frost' as const,x:0,z:0,radius:2,createdAt:0,expiresAt:100};
 const events:ElementEventVisual[]=Array.from({length:30},(_,i)=>({id:i,tick:5,owner:'player',kind:'reaction',reaction:'superconduct',x:0,z:0,radius:1}));
 fx.render({tick:5,fields:[field],events,reduced:false});assert.equal(fx.diagnostics().activeFields,1);assert.equal(fx.diagnostics().activeBursts.length,12);assert.equal(fx.diagnostics().dropped,18);
 const before=scene.toJSON().object;fx.render({tick:5,fields:[field],events,reduced:false});assert.deepEqual(scene.toJSON().object,before);assert.equal(fx.diagnostics().spawned,12);
 for(let tick=6;tick<70;tick++)fx.render({tick,fields:[field],events:[],reduced:true});let afterCount=0;scene.traverse(()=>afterCount++);assert.equal(afterCount,count);assert.equal(fx.diagnostics().activeBursts.length,0);
 fx.render({tick:0,fields:[],events:[{id:'expiry',tick:0,owner:'boss',kind:'expire',x:0,z:0}],reduced:false});assert.equal(fx.diagnostics().spawned,0);assert.equal(fx.diagnostics().activeFields,0);assert.equal(fx.diagnostics().ignoredExpiry,1);
 fx.dispose();fx.dispose();assert.equal(scene.children.length,0);
});
