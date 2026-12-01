import * as THREE from 'three';

type Leg = { upper: THREE.Object3D; lower: THREE.Object3D; foot: THREE.Object3D; restUpper: THREE.Vector3; restLower: THREE.Vector3; neutral: THREE.Vector3; planted: THREE.Vector3; swingStart: THREE.Vector3; wasStance: boolean; initialized: boolean; recovery?: { start: THREE.Vector3; elapsed: number; duration: number } };
export interface LocomotionInfo { active: boolean; weight: number; speed: number; phase: number; supportSamples: number; maxSupportError: number; unreachableSamples: number; supportUnreachableSamples: number; correctiveSteps: number; mode?: 'authored' | 'procedural' }

/** Presentation-only two-bone support: displacement is measured after the arena
 * positions the actor. No collision, simulation time, mesh or bind data changes. */
export function makeLocomotionSupport(group: THREE.Group, source: THREE.Object3D) {
  const hips = source.getObjectByName('Hips');
  const names = ['Left', 'Right'];
  const chest=source.getObjectByName('Chest'), arms=names.map(side=>({upper:source.getObjectByName(side+'UpperArm'),fore:source.getObjectByName(side+'Forearm')}));
  group.updateMatrixWorld(true);
  const legs: Leg[] = [];
  for (const side of names) {
    const upper = source.getObjectByName(side + 'Thigh'), lower = source.getObjectByName(side + 'Shin'), foot = source.getObjectByName(side + 'Foot');
    if (!upper || !lower || !foot || lower.parent !== upper || foot.parent !== lower) return null;
    legs.push({ upper, lower, foot, restUpper: lower.position.clone(), restLower: foot.position.clone(), neutral: group.worldToLocal(foot.getWorldPosition(new THREE.Vector3())), planted: new THREE.Vector3(), swingStart: new THREE.Vector3(), wasStance: false, initialized: false });
  }
  if (!hips) return null;
  const saved: { object: THREE.Object3D; position: THREE.Vector3; quaternion: THREE.Quaternion }[] = [];
  const info: LocomotionInfo = { active: false, weight: 0, speed: 0, phase: 0, supportSamples: 0, maxSupportError: 0, unreachableSamples: 0, supportUnreachableSamples: 0, correctiveSteps: 0 };
  let previous: THREE.Vector3 | null = null, weight = 0, phase = 0;
  const parentRotation = new THREE.Quaternion(), groupRotation = new THREE.Quaternion();
  function restore() {
    for (const item of saved) { item.object.position.copy(item.position); item.object.quaternion.copy(item.quaternion); }
    saved.length = 0;
  }
  function remember(object: THREE.Object3D) { saved.push({ object, position: object.position.clone(), quaternion: object.quaternion.clone() }); }
  function solve(leg: Leg, target: THREE.Vector3, forward: THREE.Vector3, stance: boolean, authoredFootRotation: THREE.Quaternion) {
    const { upper, lower, foot } = leg;
    const hip = upper.getWorldPosition(new THREE.Vector3()), worldScale = upper.getWorldScale(new THREE.Vector3()).x;
    const l1 = leg.restUpper.length() * worldScale, l2 = leg.restLower.length() * worldScale;
    const direction = target.clone().sub(hip), originalDistance = direction.length();
    const distance = THREE.MathUtils.clamp(originalDistance, Math.abs(l1-l2)+.001, (l1+l2)*.999);
    direction.normalize();
    if (originalDistance > (l1+l2)*.999 + .003) { info.unreachableSamples++; if(stance&&weight>.999)info.supportUnreachableSamples++; }
    const along = (l1*l1 - l2*l2 + distance*distance) / (2*distance), height = Math.sqrt(Math.max(0,l1*l1-along*along));
    const bend = forward.clone().addScaledVector(direction, -forward.dot(direction)).normalize();
    if (bend.lengthSq() < .01) bend.set(0,0,1);
    const knee = hip.clone().addScaledVector(direction,along).addScaledVector(bend,height), ankle = hip.clone().addScaledVector(direction,distance);
    upper.parent!.getWorldQuaternion(parentRotation).invert();
    upper.quaternion.setFromUnitVectors(leg.restUpper.clone().normalize(),knee.clone().sub(hip).applyQuaternion(parentRotation).normalize());
    upper.updateWorldMatrix(false,true);
    upper.getWorldQuaternion(parentRotation).invert();
    lower.quaternion.setFromUnitVectors(leg.restLower.clone().normalize(),ankle.clone().sub(knee).applyQuaternion(parentRotation).normalize());
    lower.updateWorldMatrix(false,true);
    lower.getWorldQuaternion(parentRotation).invert();
    foot.quaternion.copy(parentRotation).multiply(authoredFootRotation.clone().slerp(groupRotation,weight));
    upper.updateWorldMatrix(false,true);
  }
  return { info, before: restore,
    after(delta: number, state: string | null, authoredGaitPhase?: number) {
      group.updateWorldMatrix(true,true);
      const position = group.getWorldPosition(new THREE.Vector3()), displacement = previous ? position.clone().sub(previous) : new THREE.Vector3();
      previous = position.clone(); displacement.y=0;
      const eligible = state === 'run' || state === 'guard-move', teleported = displacement.length() > .5;
      const velocity = displacement.multiplyScalar(1/Math.max(delta,1e-6)), speed = velocity.length();
      const moving = eligible && !teleported && speed > .04 && speed < 8;
      // A real retargeted gait owns the whole body. Replacing its pelvis, arms
      // and feet with the old independent sine/IK cycle made it look robotic.
      // Preserve that authored motion; use actual displacement only for speed
      // synchronisation and diagnostics. Legacy clips retain their support path.
      if (authoredGaitPhase !== undefined && eligible) {
        weight = 0; legs.forEach(leg => { leg.initialized = false; leg.recovery = undefined; });
        info.mode = 'authored'; info.active = moving; info.weight = moving ? 1 : 0; info.speed = moving ? speed : 0; info.phase = authoredGaitPhase;
        return;
      }
      info.mode = 'procedural';
      if (teleported) { weight=0; legs.forEach(leg=>{leg.initialized=false;leg.recovery=undefined;}); }
      // A combat action owns its authored upper body immediately. Only ordinary
      // stop/guard transitions keep a short support fade; never let a running
      // arm override an attack. Legs release in <=.06s, before the earliest
      // .08s contact; zero-startup parry/dodge/hit release immediately.
      const combatTransition=!eligible&&state!=='idle'&&state!=='guard';
      const urgent=state==='parry'||state==='dodge'||state==='hit';
      weight = combatTransition&&urgent ? 0 : THREE.MathUtils.clamp(weight + (moving ? delta/.10 : -delta/(combatTransition?.06:.12)),0,1);
      info.active=weight>0;info.weight=weight;info.speed=moving?speed:0;
      if (!weight) { legs.forEach(leg=>{leg.initialized=false;leg.recovery=undefined;}); return; }
      group.getWorldQuaternion(groupRotation);
      const forward = new THREE.Vector3(0,0,1).applyQuaternion(groupRotation);forward.y=0;forward.normalize();
      const guard=state==='guard-move',cycleDistance=guard?1.16:2.20,duty=guard?.60:.32;
      if (moving) phase=(phase+speed*delta/cycleDistance)%1;
      info.phase=phase;
      const authoredFeet=legs.map(leg=>({position:leg.foot.getWorldPosition(new THREE.Vector3()),rotation:leg.foot.getWorldQuaternion(new THREE.Quaternion())}));
      remember(hips);legs.forEach(leg=>{remember(leg.upper);remember(leg.lower);remember(leg.foot);});
      const sourceScale=hips.getWorldScale(new THREE.Vector3()).y;
      // Lower the pelvis enough for the planted leg to reach forward/backward
      // without stretching. Running includes a small natural vertical oscillation.
      hips.position.y -= (.12 + (guard?0:.012*(1-Math.cos(phase*Math.PI*4)))) * weight / sourceScale;
      if(state==='run' && moving){
        if(chest){remember(chest);chest.rotation.x+=.10*weight;}
        for(let i=0;i<arms.length;i++){const arm=arms[i],swing=Math.sin(phase*Math.PI*2+(i?Math.PI:0));
          if(arm.upper){remember(arm.upper);const target=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.32+swing*.48,0,i?-.10:.10));arm.upper.quaternion.slerp(target,weight);}
          if(arm.fore){remember(arm.fore);const target=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.85,0,0));arm.fore.quaternion.slerp(target,weight);}
        }
      }
      group.updateWorldMatrix(true,true);
      for (let index=0;index<legs.length;index++) {
        const leg=legs[index],localPhase=(phase+index*.5)%1,stance=localPhase<duty;
        const neutral=group.localToWorld(leg.neutral.clone()),cycleTime=cycleDistance/Math.max(speed,.1);
        let target:THREE.Vector3;
        if (!leg.initialized) {
          leg.planted.copy(neutral).addScaledVector(velocity,cycleTime*duty*.5);
          leg.swingStart.copy(neutral);leg.wasStance=stance;leg.initialized=true;
        }
        if (stance) {
          if (!leg.wasStance) leg.planted.copy(neutral).addScaledVector(velocity,cycleTime*duty*.5);
          target=leg.planted.clone();
        } else {
          if (leg.wasStance) leg.swingStart.copy(leg.planted);
          const u=(localPhase-duty)/(1-duty),smooth=u*u*(3-2*u);
          const landing=neutral.clone().addScaledVector(velocity,cycleTime*((1-localPhase)+duty*.5));
          target=leg.swingStart.clone().lerp(landing,smooth);
          target.y=neutral.y+Math.sin(u*Math.PI)*(guard?.075:.18);
        }
        let supported=stance;
        const hip=leg.upper.getWorldPosition(new THREE.Vector3()),reach=(leg.restUpper.length()+leg.restLower.length())*leg.upper.getWorldScale(new THREE.Vector3()).x;
        // A sudden strafe/reversal can exhaust the current support leg before
        // its nominal toe-off. Lift and place it as a visible corrective step;
        // never drag an unreachable planted foot along the ground.
        if(stance && !leg.recovery && target.distanceTo(hip)>reach*.995 && weight>.99){
          leg.recovery={start:leg.foot.getWorldPosition(new THREE.Vector3()),elapsed:0,duration:guard?.16:.18};info.correctiveSteps++;
        }
        if(leg.recovery){
          const r=leg.recovery;r.elapsed+=delta;const u=Math.min(1,r.elapsed/r.duration),smooth=u*u*(3-2*u),landing=neutral.clone().addScaledVector(velocity,.07);
          target=r.start.clone().lerp(landing,smooth);target.y=neutral.y+Math.sin(Math.PI*u)*.075;supported=false;
          if(u>=1){leg.planted.copy(landing);leg.swingStart.copy(landing);leg.recovery=undefined;}
        }
        leg.wasStance=stance;
        // Blend reachable world-space foot goals rather than leg rotations.
        // Rotation slerp alone took the shoe 5cm under the floor at half weight.
        const mixedTarget=authoredFeet[index].position.clone().lerp(target,weight);
        solve(leg,mixedTarget,forward,supported,authoredFeet[index].rotation);
        if (supported && weight>.999) {
          const actual=leg.foot.getWorldPosition(new THREE.Vector3()),error=Math.hypot(actual.x-target.x,actual.z-target.z);
          info.supportSamples++;info.maxSupportError=Math.max(info.maxSupportError,error);
        }
      }
    }, dispose: restore,
  };
}
