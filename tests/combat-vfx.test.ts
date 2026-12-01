import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';import{createCombatVfx,type CombatVfxFrame}from'../src/combat-vfx.ts';
const frame=(tick:number):CombatVfxFrame=>({tick,menu:false,dead:false,reduced:false,campaign:true,moveId:'light1',phase:'active',progress:.5,player:{x:0,z:0},boss:{x:0,z:-2},facing:{x:0,z:-1},bladeBase:new THREE.Vector3(tick*.02,1,0),bladeTip:new THREE.Vector3(tick*.04,1.2,-.4),impacts:[],protocolEvents:[]});
test('proof mark reaches the committed range at contact and does not track the target',()=>{
 const scene=new THREE.Scene(),fx=createCombatVfx(scene),f={...frame(1),moveId:'thermal-burst',range:3.8,phase:'startup',progress:.95};fx.render(f);
 const glyph=scene.getObjectByName('proof-frame-break') as THREE.Mesh,points=glyph.geometry.getAttribute('position');
 assert.ok(-points.getZ(0)>3.5,'mark has travelled before the rule impact');
 fx.render({...f,tick:2,phase:'active',progress:0});for(let i=0;i<points.count;i++)assert.ok(Math.abs(-points.getZ(i)-3.8)<1e-5,'contact plane agrees with committed range');
 const contact=Array.from(points.array);fx.render({...f,tick:2,phase:'active',progress:0,boss:{x:99,z:99}});assert.deepEqual(Array.from(points.array),contact);assert.equal(fx.diagnostics().spawned,0,'cast alone cannot invent a hit');fx.dispose();
});
test('both verdict fracture edges are fully drawn on the first impact tick',()=>{
 const scene=new THREE.Scene(),fx=createCombatVfx(scene);fx.render({...frame(1),moveId:'ultimate',phase:'active',progress:0});
 for(const name of ['verdict-rift-shadow','verdict-rift-edge','verdict-rift-core']){
  const mesh=scene.getObjectByName(name) as THREE.Mesh,points=mesh.geometry.getAttribute('position');assert.equal(mesh.visible,true);assert.ok(mesh.geometry.drawRange.count<=points.count,'no draw exceeds its GPU vertex buffer');
  const xs=Array.from({length:points.count},(_,i)=>points.getX(i));assert.ok(Math.min(...xs)<-.1&&Math.max(...xs)>.1,'both sides of the fracture open with contact');
 }
 fx.dispose();
});
test('releasing the effect frees every unique GPU geometry and material exactly once',()=>{
 const scene=new THREE.Scene(),fx=createCombatVfx(scene),resources=new Set<THREE.BufferGeometry|THREE.Material>();
 scene.traverse(object=>{const mesh=object as THREE.Mesh;if(mesh.geometry)resources.add(mesh.geometry);for(const mat of Array.isArray(mesh.material)?mesh.material:mesh.material?[mesh.material]:[])resources.add(mat);});
 const released=new Map([...resources].map(resource=>[resource,0]));for(const resource of resources)resource.addEventListener('dispose',()=>released.set(resource,released.get(resource)!+1));
 fx.dispose();fx.dispose();assert.ok(resources.size>30);assert.ok([...released.values()].every(count=>count===1));
});
test('projected melee edge follows real range and frozen facing even on a miss, without a target impact',()=>{
 const scene=new THREE.Scene(),fx=createCombatVfx(scene),f={...frame(1),range:2.3,arc:Math.PI*.75};fx.render(f);
 assert.equal(fx.diagnostics().projectedRange,2.3);assert.equal(fx.diagnostics().spawned,0);
 const edge=scene.getObjectByName('zero-protocol-projected-edge') as THREE.Mesh,points=edge.geometry.getAttribute('position');
 for(let i=0;i<points.count;i++){const x=points.getX(i),z=points.getZ(i),r=Math.hypot(x,z);assert.ok(r<=2.300001&&r>=2.25499);assert.ok(-z/r>=Math.cos(f.arc/2)-1e-6);}
 const old=Array.from(points.array);fx.render({...f,boss:{x:99,z:99}});assert.deepEqual(Array.from(points.array),old,'no target tracking');
 const source=scene.getObjectByName('zero-blade-projection-source') as THREE.Line,start=source.geometry.getAttribute('position');assert.ok(Math.abs(start.getX(0)-f.bladeTip!.x)<1e-6);
 fx.render({...f,tick:2,phase:'recovery',progress:.9});assert.equal(fx.diagnostics().projectedEdge,false);
 fx.render({...f,tick:3,dead:true});assert.equal(fx.diagnostics().projectedRange,0);fx.dispose();
});
test('real blade samples freeze with game tick, pool stays bounded and death/restart clear every layer',()=>{const scene=new THREE.Scene(),fx=createCombatVfx(scene);let baseline=0;scene.traverse(()=>baseline++);fx.render(frame(1));fx.render(frame(2));assert.equal(fx.diagnostics().historySamples,2);assert.equal(fx.diagnostics().trailVertices,6);const before=scene.toJSON().object;fx.render(frame(2));assert.deepEqual(scene.toJSON().object,before);fx.render({...frame(3),moveId:'thermal-burst',impacts:[{tick:3,kind:'impact',hit:false,damage:0}],protocolEvents:[]});assert.equal(fx.diagnostics().spawned,0);for(let tick=4;tick<50;tick++)fx.render({...frame(tick),impacts:[{tick,kind:'impact',hit:true,damage:10}]});assert.ok(fx.diagnostics().activeEvents<=10);let count=0;scene.traverse(()=>count++);assert.equal(count,baseline);fx.render({...frame(50),dead:true});assert.equal(fx.diagnostics().historySamples,0);assert.equal(fx.diagnostics().trailVertices,0);assert.equal(fx.diagnostics().activeEvents,0);assert.equal(fx.diagnostics().activePanels,0);fx.render({...frame(0),moveId:'skill',phase:'startup'});assert.equal(fx.diagnostics().spawned,0);assert.ok(fx.diagnostics().activePanels>0);fx.dispose();fx.dispose();assert.equal(scene.children.length,0);});
