import * as THREE from 'three';
import { createProtocolSurfaceMaterial } from './combat-vfx';
export interface ProtocolFieldVisual {id:string|number;owner:'player'|'boss';kind:'record'|'veil'|'audit';x:number;z:number;radius:number;createdAt:number;expiresAt:number}
export interface ProtocolEventVisual {id:number;tick:number;kind:'proof'|'verdict'|'record'|'veil'|'reject';x:number;z:number;damage?:number}
export interface ProtocolFrame {tick:number;fields:readonly ProtocolFieldVisual[];events:readonly ProtocolEventVisual[];reduced:boolean}
/** Protocol graphics are flat inscriptions, deliberately distinct from elemental spells. */
export function createProtocolEffects(scene:THREE.Scene) {
 const root=new THREE.Group();root.name='protocol-inscriptions';scene.add(root);
 const resources=new Set<THREE.BufferGeometry|THREE.Material>();
 const keep=<T extends THREE.BufferGeometry|THREE.Material>(r:T):T=>{resources.add(r);return r;};
 const material=()=>keep(new THREE.LineBasicMaterial({color:'#c3d7d5',transparent:true,opacity:.5,depthWrite:false,toneMapped:false}));
 const line=(points:number[],mat:THREE.LineBasicMaterial,parent:THREE.Group)=>{const geometry=keep(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const mesh=new THREE.LineSegments(geometry,mat);mesh.renderOrder=1;parent.add(mesh);return mesh;};
 const rectangle=(r:number,cornerOnly=false)=>{const p:number[]=[];for(const[x,z]of[[-1,-1],[-1,1],[1,1],[1,-1]]){const nx=x*r,nz=z*r,dx=cornerOnly?-.25*x*r:-2*x*r,dz=cornerOnly?-.25*z*r:-2*z*r;p.push(nx,.025,nz,nx+dx,.025,nz,nx,.025,nz,nx,.025,nz+dz);}return p;};
 const fields=Array.from({length:8},()=>{
  const group=new THREE.Group();group.visible=false;root.add(group);const mat=material(),edgeMat=material();const grid:number[]=[];
  const surfaceMaterial=keep(createProtocolSurfaceMaterial()),surface=new THREE.Mesh(keep(new THREE.PlaneGeometry(2,2)),surfaceMaterial);surface.rotation.x=-Math.PI/2;surface.position.y=.012;surface.renderOrder=0;group.add(surface);
  for(let i=-3;i<=3;i++){const d=i/3*.8,extent=Math.sqrt(.9*.9-d*d);grid.push(-extent,.018,d,extent,.018,d,d,.018,-extent,d,.018,extent);}
  const boundary:number[]=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2,b=a+Math.PI*2/64*.7;boundary.push(Math.sin(a),.025,Math.cos(a),Math.sin(b),.025,Math.cos(b));}
  const record=line(grid,mat,group),audit=line(rectangle(.67,true),mat,group),edge=line(boundary,edgeMat,group);edge.name='actual-circular-range';
  const segments:number[]=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=a+.13;segments.push(Math.sin(a)*.88,.025,Math.cos(a)*.88,Math.sin(b)*.88,.025,Math.cos(b)*.88);}
  const veil=line(segments,mat,group),scan=line([-1,.022,0,1,.022,0],mat,group);
  return{group,mat,edgeMat,record,audit,edge,veil,scan,surface,surfaceMaterial};
 });
 const bursts=Array.from({length:10},()=>{const group=new THREE.Group();group.visible=false;root.add(group);const mat=material(),frame=line(rectangle(.7,true),mat,group),echo=line(rectangle(.42),mat,group);const glyph=line([-.12,.03,-.35,-.12,.03,.35,.12,.03,-.35,.12,.03,.35,-.3,.03,0,.3,.03,0],mat,group);return{group,mat,frame,echo,glyph,born:-1,kind:'proof' as ProtocolEventVisual['kind'],damage:0,key:0};});
 let lastTick=-1,disposed=false,spawned=0,dropped=0;const seen=new Map<number,number>();
 function reset(){fields.forEach(s=>s.group.visible=false);bursts.forEach(s=>{s.born=-1;s.group.visible=false;});seen.clear();spawned=dropped=0;lastTick=-1;}
 function render({tick,fields:inputs,events,reduced}:ProtocolFrame){
  if(disposed||!Number.isFinite(tick))return;if(tick<lastTick)reset();lastTick=tick;
  let index=0;for(const f of inputs){if(index>=fields.length)break;if(f.expiresAt<=tick||f.createdAt>tick||f.radius<=0)continue;const s=fields[index++];s.group.visible=true;s.group.position.set(f.x,0,f.z);s.group.scale.setScalar(f.radius);
   const ratio=THREE.MathUtils.clamp((f.expiresAt-tick)/Math.max(1,f.expiresAt-f.createdAt),0,1);s.mat.color.set(f.kind==='record'?'#a8c5d4':f.kind==='veil'?'#d7d8d0':'#d5bd96');s.mat.opacity=.3+ratio*.16;s.edgeMat.color.set(f.owner==='boss'?'#b86a72':'#afc3c0');s.edgeMat.opacity=.45;
   s.surfaceMaterial.uniforms.style.value=f.kind==='record'?0:f.kind==='veil'?1:2;s.surfaceMaterial.uniforms.progress.value=reduced?1:Math.min(1,(tick-f.createdAt+1)/24);s.surfaceMaterial.uniforms.opacity.value=reduced?.32:.55;s.surfaceMaterial.uniforms.color.value.set(f.kind==='record'?'#527d87':f.kind==='veil'?'#647e83':'#ab916a');
   s.record.visible=f.kind==='record';s.veil.visible=f.kind==='veil';s.audit.visible=f.kind==='audit';s.scan.visible=f.kind!=='veil';s.scan.position.z=reduced?0:(((tick-f.createdAt)%120)/120-.5)*1.35;s.scan.scale.x=Math.sqrt(.9*.9-s.scan.position.z*s.scan.position.z);s.audit.scale.setScalar(reduced?1:.9+ratio*.1);s.veil.rotation.y=0;
  }for(let i=index;i<fields.length;i++)fields[i].group.visible=false;
  for(const[id,born]of seen)if(tick-born>180)seen.delete(id);
  for(const e of events){if(seen.has(e.id)||e.tick>tick||tick-e.tick>36)continue;seen.set(e.id,e.tick);if(seen.size>256)seen.delete(seen.keys().next().value!);const s=bursts.find(s=>s.born<0||tick-s.born>=36);if(!s){dropped++;continue;}s.born=e.tick;s.kind=e.kind;s.damage=e.damage??0;s.key=e.id;s.group.position.set(e.x,0,e.z);spawned++;}
  for(const s of bursts){const age=tick-s.born;if(s.born<0||age<0||age>=36){s.group.visible=false;continue;}s.group.visible=true;const p=age/36,proof=s.kind==='proof',verdict=s.kind==='verdict';s.mat.color.set(s.kind==='reject'?'#b98285':verdict?'#dac4a1':proof?'#adddd2':'#becbd1');s.mat.opacity=(reduced?.32:s.damage>0?.85:.5)*(1-p);s.frame.scale.setScalar(reduced?1:verdict?1.5-p*.65:proof?.6+p*.5:.8+p*.25);s.echo.visible=proof||verdict;s.echo.scale.setScalar(reduced?1:1-p*.45);s.glyph.rotation.y=s.kind==='reject'?Math.PI/4:0;s.glyph.visible=s.kind!=='veil';s.frame.rotation.y=s.kind==='veil'?Math.PI/4:0;}
 }
 return{render,reset,diagnostics:()=>({fieldCapacity:8,eventCapacity:10,activeFields:fields.filter(s=>s.group.visible).length,activeEvents:bursts.filter(s=>s.group.visible).map(s=>({id:s.key,kind:s.kind,born:s.born})),spawned,dropped,seen:seen.size,tick:lastTick,disposed}),dispose(){if(disposed)return;disposed=true;scene.remove(root);resources.forEach(r=>r.dispose());resources.clear();seen.clear();}};
}
