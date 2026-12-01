import * as THREE from 'three';

/** Narrative scenery only: zero collision objects, all raised architecture beyond the arena rim. */
export function createJudgmentCourt(scene: THREE.Scene, gradient: THREE.Texture) {
  const group = new THREE.Group(); group.name = '第零号裁决庭'; scene.add(group);
  const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture | THREE.InstancedMesh>();
  const keep = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture | THREE.InstancedMesh>(r: T): T => { resources.add(r); return r; };
  const toon = (color: string) => keep(new THREE.MeshToonMaterial({color, gradientMap:gradient}));
  const ink = toon('#1b2d3b'), stone = toon('#697d85'), pale = toon('#a3afad'), floor = toon('#354c59');
  const luminous = (color:string, opacity=1) => keep(new THREE.MeshBasicMaterial({color, transparent:opacity<1, opacity, depthWrite:opacity>=1, toneMapped:false, side:THREE.DoubleSide}));
  const cyan = luminous('#8ccdc5'), amber = luminous('#ceb389'), blue = luminous('#a1b9d2'), dark = luminous('#263b47');
  const unit = keep(new THREE.BoxGeometry(1,1,1));
  function add(geometry:THREE.BufferGeometry, material:THREE.Material, x:number,y:number,z:number,parent:THREE.Group=group) { const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=y>.2;mesh.receiveShadow=true;parent.add(mesh);return mesh; }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material,parent=group) {const mesh=add(unit,material,x,y,z,parent);mesh.scale.set(w,h,d);return mesh;}
  function ring(inner:number,outer:number,material:THREE.Material,y=.004,segments=128) {const mesh=add(keep(new THREE.RingGeometry(inner,outer,segments)),material,0,y,0);mesh.rotation.x=-Math.PI/2;return mesh;}
  function panel(title:string,subtitle:string,accent:string,width=3.8) {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=320;const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#263b47';ctx.fillRect(0,0,1024,320);ctx.fillStyle=accent;ctx.fillRect(32,28,10,264);
    ctx.fillStyle='#e7ece4';ctx.font='600 86px "Microsoft YaHei", sans-serif';ctx.fillText(title,82,135);
    ctx.fillStyle=accent;ctx.font='32px "Microsoft YaHei", sans-serif';ctx.fillText(subtitle,86,220);
    const texture=keep(new THREE.CanvasTexture(canvas));texture.colorSpace=THREE.SRGBColorSpace;
    const mat=keep(new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false}));
    return new THREE.Mesh(keep(new THREE.PlaneGeometry(width,width*320/1024)),mat);
  }

  // Baked original vector surfaces: large restrained panels, service channels, fasteners and wear.
  function surfaceTexture(kind:'floor'|'archive') {
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=kind==='floor'?2048:512;const c=canvas.getContext('2d')!;
    let seed=20481;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    if(kind==='floor'){
      c.fillStyle='#76838a';c.fillRect(0,0,2048,2048);
      for(let y=0;y<10;y++)for(let x=0;x<10;x++){const px=x*205,py=y*205,t=Math.floor(rand()*7);c.fillStyle='rgb('+(68+t)+','+(84+t)+','+(94+t)+')';c.fillRect(px+3,py+3,199,199);c.strokeStyle='rgba(23,40,51,.2)';c.lineWidth=2;c.strokeRect(px+2,py+2,201,201);c.strokeStyle='rgba(170,187,190,.09)';c.strokeRect(px+5,py+5,195,195);
       c.fillStyle='#53656e';for(const[bx,by]of[[11,11],[193,11],[11,193],[193,193]]){c.beginPath();c.arc(px+bx,py+by,2.1,0,Math.PI*2);c.fill();}
       if((x+y)%4===0){c.strokeStyle='rgba(41,65,74,.28)';c.lineWidth=1;for(let k=0;k<5;k++){const sx=px+20+rand()*140,sy=py+20+rand()*140;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+14+rand()*30,sy+2);c.stroke();}}
      }
      // Maintenance track: not a collision boundary or a combat warning.
      for(const x of[168,1880]){c.fillStyle='#374f5a';c.fillRect(x-17,0,34,2048);c.fillStyle='#acb5ae';for(let y=0;y<2048;y+=22)c.fillRect(x-12,y,24,3);}
      for(const y of[168,1880]){c.fillStyle='#374f5a';c.fillRect(0,y-17,2048,34);c.fillStyle='#acb5ae';for(let x=0;x<2048;x+=22)c.fillRect(x,y-12,3,24);}
      c.strokeStyle='rgba(193,193,164,.35)';c.lineWidth=7;for(let i=0;i<4;i++){const x=330+i*470;c.beginPath();c.moveTo(x,185);c.lineTo(x,345);c.lineTo(x+80,425);c.lineTo(x+80,630);c.stroke();}
      c.fillStyle='rgba(220,224,213,.32)';c.font='28px monospace';c.fillText('BEHAVIOR ARCHIVE / COURT 00',330,1805);c.font='20px monospace';c.fillText('AUTHORIZED FLOOR // KEEP SIGHTLINES CLEAR',330,1840);
      const shade=c.createRadialGradient(1010,870,250,1010,870,1450);shade.addColorStop(0,'rgba(9,26,39,0)');shade.addColorStop(.5,'rgba(9,26,39,.08)');shade.addColorStop(1,'rgba(9,26,39,.5)');c.fillStyle=shade;c.fillRect(0,0,2048,2048);
      for(let i=0;i<18000;i++){const light=rand()>.5;c.fillStyle=light?'rgba(230,230,216,.025)':'rgba(15,31,41,.035)';const x=rand()*2048,y=rand()*2048;c.fillRect(x,y,1+rand()*3,1);}
    }else{
      c.fillStyle='#1e303e';c.fillRect(0,0,2048,512);
      for(let bay=0;bay<12;bay++){const x=bay*171;c.fillStyle='#304a59';c.fillRect(x+8,28,151,450);c.fillStyle='#172c39';c.fillRect(x+18,65,132,350);c.fillStyle='#4d6974';c.fillRect(x+18,65,132,3);c.fillStyle='#7d9e9e';c.font='18px monospace';c.fillText('A'+('0'+bay).slice(-2),x+24,52);
       for(let row=0;row<9;row++){const y=80+row*35;c.fillStyle=row%3===0?'#536b70':'#3b535e';c.fillRect(x+25,y,115,24);c.fillStyle='#20333e';c.fillRect(x+31,y+6,76,3);c.fillRect(x+31,y+13,76,3);c.fillStyle=row%4===0?'#9ba788':'#5a898e';c.fillRect(x+118,y+6,11,10);}
       c.fillStyle='#92aeab';c.fillRect(x+34,438,95,4);
      }
    }
    const texture=keep(new THREE.CanvasTexture(canvas));texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;if(kind==='archive'){texture.repeat.x=-1;texture.offset.x=1;texture.wrapT=THREE.RepeatWrapping;texture.repeat.y=2.4;}return texture;
  }
  box(0,-.14,0,20.5,.28,20.5,floor);
  const floorSurface=keep(new THREE.MeshToonMaterial({color:'#aabdc0',map:surfaceTexture('floor'),gradientMap:gradient}));
  const floorPlane=add(keep(new THREE.PlaneGeometry(20.5,20.5)),floorSurface,0,.0002,0);floorPlane.rotation.x=-Math.PI/2;floorPlane.castShadow=false;
  ring(10.26,16.5,ink,-.08);
  // Continuous archive shell, physically beyond the entire navigable XZ rectangle (r > 14.5m).
  const archiveMaterial=keep(new THREE.MeshToonMaterial({color:'#82999f',map:surfaceTexture('archive'),gradientMap:gradient,side:THREE.DoubleSide}));
  const archiveWall=add(keep(new THREE.CylinderGeometry(17.2,17.2,13.4,36,1,true,Math.PI/2,Math.PI/2-.22)),archiveMaterial,0,6.7,0);archiveWall.castShadow=false;const otherArchive=add(keep(new THREE.CylinderGeometry(17.2,17.2,13.4,36,1,true,Math.PI+.22,Math.PI/2-.22)),archiveMaterial,0,6.7,0);otherArchive.castShadow=false;
  for(const y of[.18,4.4,8.8,13.4]){const band=add(keep(new THREE.CylinderGeometry(16.8,16.8,.32,72,1,true,Math.PI/2,Math.PI)),ink,0,y,0);band.material=ink;}
  const cornice=add(keep(new THREE.CylinderGeometry(16.6,16.6,.035,72,1,true,Math.PI/2,Math.PI)),cyan,0,8.55,0);cornice.castShadow=false;

  // A recessed-looking memory well is a flat inlay, never a hole or raised obstacle.
  const well=add(keep(new THREE.CircleGeometry(1.22,96)),dark,0,.002,0);well.rotation.x=-Math.PI/2;
  ring(1.21,1.235,stone,.004);ring(1.1,1.12,cyan,.005);ring(.7,.72,stone,.005);ring(.18,.23,cyan,.005);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const ray=box(Math.sin(a)*.95,.006,Math.cos(a)*.95,.018,.003,.3,i%3===0?cyan:stone);ray.rotation.y=a;}
  // Shielded conductor runs, only outside the playable rectangle.
  for(const side of[-1,1])for(let strand=0;strand<2;strand++){
    const x=side*(11.8+strand*.18),curve=new THREE.CatmullRomCurve3([new THREE.Vector3(x,.35,2.2),new THREE.Vector3(x,.2,-3),new THREE.Vector3(side*13,.25,-6),new THREE.Vector3(side*13,1.3,-10.8)]);
    const conduit=add(keep(new THREE.TubeGeometry(curve,40,.055,5,false)),strand?stone:ink,0,0,0);conduit.castShadow=false;
  }
  // Concentric court inscriptions are intentionally quieter than combat warnings.
  ring(4.8,4.825,luminous('#9bafb0',.35));ring(8.8,8.84,luminous('#b4c0ba',.42));ring(9.75,9.88,stone);
  for(let i=0;i<48;i++){const a=i*Math.PI/24;const tick=box(Math.sin(a)*9.5,.006,Math.cos(a)*9.5,.022,.003,i%4===0?.3:.12,stone);tick.rotation.y=a;}
  const terminalSpecs=[{name:'证据',sub:'01 / 记住你选择留下的痕迹',x:-11.6,z:-4.5,color:'#8ccdc5',mat:cyan},{name:'偏见',sub:'02 / 判断曾经是另一种牢笼',x:5.8,z:-11.8,color:'#ceb389',mat:amber},{name:'自主',sub:'03 / 为自己的下一步作证',x:11.6,z:2.8,color:'#a1b9d2',mat:blue}];
  const terminals:THREE.Group[]=[];
  const stageMaterials:{terminal:THREE.MeshBasicMaterial;path:THREE.MeshBasicMaterial}[]=[];
  terminalSpecs.forEach((t,i)=>{
    const terminal=new THREE.Group();terminal.name='阶段终端·'+t.name;terminal.position.set(t.x,0,t.z);terminal.rotation.y=Math.atan2(-t.x,-t.z);group.add(terminal);terminals.push(terminal);
    box(0,.16,0,3.3,.32,1.4,ink,terminal);box(0,1.3,0,.16,2.6,.35,stone,terminal);
    if(i===0)for(let k=0;k<3;k++){box((k-1)*.69,1.45+k*.15,.05,.52,.95,.24,pale,terminal);box((k-1)*.69,1.45+k*.15,.185,.035,.66,.02,t.mat,terminal);}
    if(i===1){const wheel=add(keep(new THREE.TorusGeometry(1.02,.11,6,36,Math.PI*.84)),amber,0,1.5,0,terminal);wheel.rotation.z=.3;const counter=add(keep(new THREE.TorusGeometry(.76,.07,6,30,Math.PI*.84)),ink,0,1.5,.06,terminal);counter.rotation.z=Math.PI+.3;box(0,1.45,.1,.55,.55,.18,pale,terminal).rotation.z=Math.PI/4;}
    if(i===2){for(const side of[-1,1]){const arm=box(side*.72,1.45,0,.2,1.8,.3,pale,terminal);arm.rotation.z=-side*.32;box(side*.96,2.2,.03,.32,.18,.35,t.mat,terminal);}box(0,.55,.15,.75,.1,.3,t.mat,terminal);}
    const terminalMaterial=luminous(t.color,.25),pathMaterial=luminous(t.color,.3);stageMaterials.push({terminal:terminalMaterial,path:pathMaterial});box(0,2.43,.03,2.9,.045,.08,terminalMaterial,terminal);
    box(0,.4,-.16,3.5,.18,1.7,stone,terminal);box(0,.68,-.42,3.05,.48,.72,ink,terminal);
    for(let q=0;q<7;q++)box(-1.25+q*.4,.68,-.045,.22,.22,.025,stone,terminal);
    for(const side of[-1,1]){box(side*1.48,1.8,-.48,.17,2.2,.22,ink,terminal);box(side*1.48,2.9,-.48,.3,.16,.42,stone,terminal);}
    box(0,2.93,-.48,3.1,.12,.2,ink,terminal);
    const sign=panel('0'+(i+1)+'  '+t.name,t.sub,t.color);sign.position.set(0,3.05,0);terminal.add(sign);
    // Three understated stage paths run toward their evidence terminals, all flush with the floor.
    const len=Math.hypot(t.x,t.z),dx=t.x/len,dz=t.z/len;
    for(let n=0;n<10;n++){const r=1.65+n*.77,x=dx*r,z=dz*r;box(x,.005,z,.085,.003,.38,pathMaterial).rotation.y=Math.atan2(dx,dz);}
    const pathLabel=panel('0'+(i+1)+' / '+t.name,'第零号裁决庭',t.color,1.35);pathLabel.rotation.x=-Math.PI/2;pathLabel.rotation.z=-Math.atan2(dx,dz);pathLabel.position.set(dx*5.6,.008,dz*5.6);group.add(pathLabel);
  });
  const archivePlaque=panel('证言已解封','档案员授权 / 公开复核线索','#8ccdc5',3.4); archivePlaque.position.set(0,4.25,0); archivePlaque.visible=false; terminals[0].add(archivePlaque);
  let archiveUnlocked=false,reviewValidated=false;
  // Interlocked archive machinery behind the court, with shadowed layered recesses.
  for(const side of[-1,1]){
    box(side*6.8,2.6,-11.1,5.4,5.2,.7,ink);box(side*6.8,2.6,-10.7,4.9,4.55,.16,stone);
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){const x=side*6.8-1.9+col*.95,y=.75+row*1.02;box(x,y,-10.57,.78,.78,.16,ink);box(x,y+.24,-10.47,.55,.055,.025,row===1?cyan:blue);for(let k=0;k<3;k++)box(x,y-.1+k*.11,-10.47,.5,.025,.02,stone);}
    box(side*3.8,2.65,-10.6,.55,5.3,.65,stone);box(side*3.8,2.65,-10.24,.16,4.8,.1,ink);
    box(side*3.78,4.65,-10.52,.3,.14,.12,amber);
  }
  
  // Closed exit: the rear boundary plane, not an invisible obstacle inside the playable floor.
  for(const side of[-1,1])box(side*3.4,2.15,-10.52,.25,4.3,.32,ink);
  const doorPanels:THREE.Mesh[]=[];for(const side of[-1,1]){doorPanels.push(box(side*1.61,2.1,-10.41,3.15,4.2,.09,ink));doorPanels.push(box(side*.92,2.1,-10.39,.035,3.6,.04,amber));}const doorSeam=box(0,2.1,-10.4,.07,4.2,.06,amber);
  for(const side of[-1,1])for(let row=0;row<4;row++){const plate=box(side*1.65,.52+row*1.02,-10.35,2.75,.88,.035,stone);doorPanels.push(plate);const stripe=box(side*1.65,.52+row*1.02,-10.325,1.8,.025,.018,ink);doorPanels.push(stripe);}

  const exitSign=panel('第零号裁决庭','出口封闭  /  裁决尚未结束','#ceb389',5.5);exitSign.position.set(0,7.35,-10.45);group.add(exitSign);const openSign=panel('第零号裁决庭','出口开放  /  自主权已归还','#8ccdc5',5.5);openSign.position.copy(exitSign.position);openSign.visible=false;group.add(openSign);
  // Nested structural arches and a lit receding archive corridor: real meshes with parallax.
  function arch(radius:number,width:number,z:number,material:THREE.Material){
    const shape=new THREE.Shape();shape.moveTo(radius+width,0);shape.absarc(0,0,radius+width,0,Math.PI,false);shape.lineTo(-radius,0);shape.absarc(0,0,radius,Math.PI,0,true);shape.closePath();
    const mesh=add(keep(new THREE.ExtrudeGeometry(shape,{depth:.65,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:36})),material,0,3,z);mesh.castShadow=false;
    for(const side of[-1,1])box(side*(radius+width*.5),1.5,z+.3,width,3,.65,material);
  }
  arch(3.6,.58,-11.25,pale);arch(3.25,.24,-12.2,ink);arch(3.02,.38,-13.3,stone);arch(2.7,.18,-15.3,pale);arch(2.45,.3,-17.8,ink);arch(2.0,.15,-21.0,stone);
  for(const side of[-1,1]){box(side*3.8,3.1,-14.8,.5,6.2,7.5,ink);box(side*3.48,2.4,-14.8,.12,4.8,7.5,stone);box(side*2.7,.018,-16.5,.055,.025,13,cyan);}
  box(0,-.1,-17,6.8,.16,14.4,ink);
  // A visible external landing and open sky repay the exit promise without adding a playable level.
  const skyCanvas=document.createElement('canvas');skyCanvas.width=64;skyCanvas.height=256;const skyContext=skyCanvas.getContext('2d')!,skyGradient=skyContext.createLinearGradient(0,0,0,256);skyGradient.addColorStop(0,'#8eaab8');skyGradient.addColorStop(.65,'#d5dccc');skyGradient.addColorStop(1,'#eee8cc');skyContext.fillStyle=skyGradient;skyContext.fillRect(0,0,64,256);
  const skyMap=keep(new THREE.CanvasTexture(skyCanvas));skyMap.colorSpace=THREE.SRGBColorSpace;const skyMat=keep(new THREE.MeshBasicMaterial({map:skyMap,side:THREE.DoubleSide,fog:false,toneMapped:false}));const sky=add(keep(new THREE.PlaneGeometry(44,25)),skyMat,0,7,-49);sky.castShadow=sky.receiveShadow=false;
  box(0,-.14,-28.5,8.2,.2,10,stone);const distant=luminous('#7f9aa5'),farther=luminous('#a6b8ba');distant.fog=false;farther.fog=false;
  for(const side of[-1,1]){box(side*3.8,.58,-28,.05,.07,8,ink);for(let n=0;n<7;n++)box(side*3.8,.3,-24.6-n*1.05,.055,.6,.055,ink);}
  for(let i=0;i<14;i++){const side=i<7?-1:1,index=i%7,x=side*(2.7+index*1.35),height=3.2+(i*7%9)*.7,z=-37-(i%3)*3;box(x,height*.5-.15,z,.8+(i%2)*.25,height,.65,i%3?distant:farther);box(x,height+.18,z,.055,.36,.055,distant);for(let row=0;row<3;row++)box(x,.6+row*.9,z+.34,.48,.045,.01,farther);}
  box(0,.004,-29.5,.12,.01,9,luminous('#c1d8cb'));

  for(let step=0;step<18;step++)box(0,.004,-10.3-step*.7,5.7,.008,.025,stone);
  // Receding ceiling ribs and side apertures create a visible destination, not a flat white card.
  const corridorGlow=luminous('#76999d',.25),guideMaterial=luminous('#9cd9cc',.08);const guideBars:THREE.Mesh[]=[];
  for(let i=0;i<7;i++){const z=-12-i*1.9;box(0,5.7,z,5.1,.08,.16,stone);for(const side of[-1,1]){box(side*2.6,2.6,z,.09,5.2,.18,stone);const window=box(side*2.51,3.2,z-.6,.04,1.55,.7,corridorGlow);window.castShadow=false;}}
  const lockMeshes:THREE.Mesh[]=[];const lockMaterial=[0,1,2].map(()=>luminous('#dcb780'));const lockCenters=[-.62,0,.62];for(let i=0;i<3;i++){const seal=box(lockCenters[i],2.2,-10.26,.18,.35,.06,lockMaterial[i]);seal.userData.dynamicCourt=true;lockMeshes.push(seal);}
  for(let i=0;i<18;i++){const bar=box(0,.014,-5.5-i*.65,.12,.01,.32,guideMaterial);bar.castShadow=false;guideBars.push(bar);}
  // Upper observation ledges supply vertical scale without crowding combat sightlines.
  for(const y of[4.55,8.95])for(let i=0;i<=20;i++){const a=Math.PI/2+i*Math.PI/20,x=Math.sin(a)*16.3,z=Math.cos(a)*16.3;const rail=box(x,y+.45,z,.055,.75,.055,stone);rail.castShadow=false;}
  // Sparse outer buttresses provide a circular silhouette without entering the navigable square.
  for(let i=0;i<16;i++){if(i===8)continue;const a=i*Math.PI/8,x=Math.sin(a)*16.5,z=Math.cos(a)*16.5;const pillar=box(x,1.8,z,.6,3.6,1.1,ink);pillar.rotation.y=a;const height=8.8+(i%3)*2.25;const cap=box(x,height+.1,z,1.05,.22,1.8,stone);cap.rotation.y=a;pillar.scale.y=height;pillar.position.y=height*.5;}
  // The entire sliding gate is toggled in three material batches instead of twenty separate draws.
  const gateInstances:{mesh:THREE.InstancedMesh;matrices:THREE.Matrix4[]}[]=[];const gateTransform=new THREE.Matrix4();group.updateMatrixWorld(true);const doorGroups=new Map<THREE.Material,THREE.Mesh[]>();for(const mesh of doorPanels){const m=mesh.material as THREE.Material;const list=doorGroups.get(m)??[];list.push(mesh);doorGroups.set(m,list);}doorPanels.length=0;
  for(const[material,meshes]of doorGroups){const batch=keep(new THREE.InstancedMesh(unit,material,meshes.length));meshes.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);m.removeFromParent();});batch.instanceMatrix.needsUpdate=true;batch.castShadow=false;batch.receiveShadow=true;batch.userData.dynamicCourt=true;gateInstances.push({mesh:batch,matrices:meshes.map(m=>m.matrixWorld.clone())});group.add(batch);doorPanels.push(batch);}
  const doorTop=add(keep(new THREE.CircleGeometry(3.35,48,0,Math.PI)),ink,0,3,-10.41);doorTop.castShadow=false;
  for(const mesh of[...doorPanels,doorSeam])mesh.userData.dynamicCourt=true;
  group.updateMatrixWorld(true);const batches=new Map<THREE.Material,THREE.Mesh[]>();
  group.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry===unit&&!o.userData.dynamicCourt){const material=o.material as THREE.Material;const list=batches.get(material)??[];list.push(o);batches.set(material,list);}});
  let instancedCount=0;for(const[material,meshes]of batches){const batch=keep(new THREE.InstancedMesh(unit,material,meshes.length));meshes.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);m.removeFromParent();});batch.instanceMatrix.needsUpdate=true;batch.castShadow=material===ink||material===stone||material===pale;batch.receiveShadow=true;group.add(batch);instancedCount+=meshes.length;}
  let disposed=false,exitOpen=false,activeStage=-1,gateProgress=0;
  const phaseIndex=(phase?:string)=>phase==='imprint'?0:phase==='contradict'?1:phase==='revoke'?2:phase==='escape'||phase==='complete'?3:-1;
  return { setArchiveStatus(record:{archiveClue:boolean;reviewAccepted:boolean}){archiveUnlocked=record.archiveClue;reviewValidated=record.reviewAccepted;archivePlaque.visible=archiveUnlocked;if(archiveUnlocked){stageMaterials[0].terminal.opacity=1;stageMaterials[0].path.opacity=.95;}if(reviewValidated)stageMaterials[1].terminal.opacity=1;}, update(_tick:number,_reduced:boolean,storyPhase?:string,presentationProgress=1){activeStage=phaseIndex(storyPhase);stageMaterials.forEach((s,i)=>{s.terminal.opacity=activeStage<0?.2:i===activeStage?1:i<activeStage?.65:.15;s.path.opacity=activeStage<0?.18:i===activeStage?.95:i<activeStage?.6:.12;});const open=storyPhase==='escape'||storyPhase==='complete';exitOpen=open;gateProgress=open?THREE.MathUtils.clamp(presentationProgress,0,1):0;const eased=gateProgress*gateProgress*(3-2*gateProgress);doorPanels.forEach(p=>p.visible=eased<.98);gateInstances.forEach(({mesh,matrices})=>{matrices.forEach((base,i)=>{gateTransform.copy(base);gateTransform.elements[12]+=(base.elements[12]>=0?1:-1)*eased*3.7;mesh.setMatrixAt(i,gateTransform);});mesh.instanceMatrix.needsUpdate=true;});lockMeshes.forEach(m=>m.visible=gateProgress<.72);doorSeam.visible=gateProgress<.35;doorTop.visible=eased<.98;doorTop.scale.y=1-eased;doorTop.position.y=3+eased*3.35;exitSign.visible=gateProgress<.85;openSign.visible=gateProgress>=.85;corridorGlow.opacity=.25+eased*.55;guideMaterial.opacity=eased*.8;lockMaterial.forEach((m,i)=>m.color.set(open&&gateProgress>(i+1)*.18?'#324b58':'#dcb780'));}, diagnostics:()=>({name:'第零号裁决庭',terminals:terminalSpecs.map(t=>t.name),archiveUnlocked,reviewValidated,memoryWell:'flat-inlay',surface:'2048px-original-panel-atlas',archiveShell:'layered-semicircle',exterior:'open-sky-city-landing',instancedBoxes:instancedCount,staticBatches:batches.size,stagePaths:3,stages:terminalSpecs.map((t,i)=>({name:t.name,state:activeStage<0?'inactive':i<activeStage?'complete':i===activeStage?'current':'pending'})),collisionObjects:0,exit:exitOpen?'open-rear-boundary':'closed-rear-boundary',gateProgress}),dispose(){if(disposed)return;disposed=true;scene.remove(group);resources.forEach(r=>r.dispose());resources.clear();} };
}
