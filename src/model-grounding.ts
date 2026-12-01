import * as THREE from 'three';

export interface FootGrounding {
  footVertices: number; minWorldY: number; maxWorldY: number; supportLow2: number;
  left: { count: number; min: number; low2: number }; right: { count: number; min: number; low2: number };
  below5mm: number; below2cm: number; nonfinite: number;
}

/** Explicit QA sampling only. Bind-pose foot membership is frozen before any
 * animation; sampling uses Three's real morph+skinning path after each update. */
export function makeFootGroundingSampler(source: THREE.Object3D): (() => FootGrounding | null) {
  source.updateWorldMatrix(true,true);
  const meshes: THREE.SkinnedMesh[]=[];source.traverse(o=>{if(o instanceof THREE.SkinnedMesh)meshes.push(o);});
  const bindBox=new THREE.Box3();
  for(const mesh of meshes){const p=mesh.geometry.getAttribute('position');if(p)bindBox.union(new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute).applyMatrix4(mesh.matrixWorld));}
  if(bindBox.isEmpty())return()=>null;
  const threshold=bindBox.min.y+(bindBox.max.y-bindBox.min.y)*.105,centerX=(bindBox.min.x+bindBox.max.x)*.5,point=new THREE.Vector3();
  const selections=meshes.map(mesh=>{const position=mesh.geometry.getAttribute('position'),indices:{index:number;left:boolean}[]=[];for(let i=0;i<position.count;i++){point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);if(point.y<threshold)indices.push({index:i,left:point.x>=centerX});}return{mesh,indices};});
  return()=>{
    source.updateWorldMatrix(true,true);
    const left:number[]=[],right:number[]=[];let below5mm=0,below2cm=0,nonfinite=0,maxWorldY=-Infinity;
    for(const{mesh,indices}of selections){mesh.skeleton.update();for(const{index,left:isLeft}of indices){mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld);const y=point.y;if(!Number.isFinite(y)){nonfinite++;continue;}if(y<-.005)below5mm++;if(y<-.02)below2cm++;maxWorldY=Math.max(maxWorldY,y);(isLeft?left:right).push(y);}}
    left.sort((a,b)=>a-b);right.sort((a,b)=>a-b);if(!left.length&&!right.length)return null;
    const stats=(a:number[])=>({count:a.length,min:a[0]??Infinity,low2:a[Math.floor(a.length*.02)]??Infinity}),l=stats(left),r=stats(right);
    return{footVertices:left.length+right.length,minWorldY:Math.min(l.min,r.min),maxWorldY,supportLow2:Math.min(l.low2,r.low2),left:l,right:r,below5mm,below2cm,nonfinite};
  };
}
