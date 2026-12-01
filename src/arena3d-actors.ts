import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { normalizeCharacter, type ModelState } from './model-adapter';

export type MoveVisual = { moveId: string | null; phase: 'idle' | 'startup' | 'active' | 'recovery'; progress: number; phaseProgress: number; guarding: boolean; parryWindow: number; oraclePhase?: 'observe' | 'warning' | 'strike' | 'recover'; oracleProgress?: number };
export type ActorFeedback = { damage: number; parry: number; guard: number };
export interface MeshActor { group: THREE.Group; animate(state: ModelState, time: number, moving: boolean, reduced: boolean, move?: MoveVisual, feedback?: ActorFeedback): void; dispose(): void }
/** Temporary, fully volumetric women with articulated limbs. No image planes or sprites are used. */
export function createMeshActor(kind: 'zero' | 'oracle'): MeshActor {
  const group = new THREE.Group(); group.name = `${kind}-mesh-placeholder`;
  const body = new THREE.Group(); group.add(body);
  const resources: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(value: T) => { resources.push(value); return value; };
  const oracle = kind === 'oracle', glow = oracle ? '#ef647a' : '#61e7dc';
  const gradient = keep(new THREE.DataTexture(new Uint8Array([78, 165, 255]), 3, 1, THREE.RedFormat));
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.generateMipmaps = false; gradient.needsUpdate = true;
  const make = (color: string) => keep(new THREE.MeshToonMaterial({ color, gradientMap: gradient }));
  const skin = make('#e5c7bf'), cloth = make(oracle ? '#24283b' : '#d5e0e2'), dark = make('#182332'), trim = make('#66768a');
  const hair = make(oracle ? '#111624' : '#bdc8da'), white = make('#eef0e8'), pupil = make(oracle ? '#ed536e' : '#3b8b9c');
  const light = keep(new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: .8, roughness: .35 }));
  const sphere = keep(new THREE.SphereGeometry(1, 18, 14)), capsule = keep(new THREE.CapsuleGeometry(1, 1, 6, 16)), cube = keep(new THREE.BoxGeometry(1, 1, 1));
  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    const item = new THREE.Mesh(geometry, material); item.position.set(x, y, z); item.scale.set(sx, sy, sz); item.castShadow = true; item.receiveShadow = true; parent.add(item); return item;
  }
  const torso = new THREE.Group(); torso.position.y = .99; body.add(torso);
  // Tapered jacket, open center, waist and actual fabric volume around the hips.
  mesh(torso, sphere, dark, 0, .17, 0, .185, .26, .115);
  for (const sign of [-1, 1]) {
    const panel = mesh(torso, capsule, cloth, sign * .14, .17, .025, .08, .13, .105); panel.rotation.z = sign * .09;
    const lapel = mesh(torso, cube, white, sign * .075, .27, .135, .045, .21, .022); lapel.rotation.z = sign * -.18;
    const tail = mesh(torso, keep(new THREE.CylinderGeometry(.115, .17, .48, 24, 1, false, 0, Math.PI)), cloth, sign * .12, -.22, -.035, 1, 1, .65); tail.rotation.y = sign * .4;
  }
  mesh(torso, cube, dark, 0, -.035, .045, .33, .06, .23);
  mesh(torso, cube, trim, 0, -.035, .17, .08, .045, .018);
  mesh(torso, cube, light, -.115, .285, .15, .045, .07, .023);
  mesh(torso, sphere, dark, 0, -.16, -.005, .175, .13, .11);
  mesh(body, capsule, skin, 0, 1.34, 0, .065, .04, .065);
  const head = new THREE.Group(); head.position.set(0, 1.49, 0); body.add(head);
  mesh(head, sphere, skin, 0, 0, .01, .125, .16, .118);
  const hairCap = mesh(head, keep(new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62)), hair, 0, .025, -.01, .14, .16, .14); hairCap.rotation.x = -.08;
  for (const sign of [-1, 1]) {
    mesh(head, capsule, hair, sign * .118, oracle ? -.12 : -.02, -.015, .035, oracle ? .13 : .06, .06);
    const bang = mesh(head, cube, hair, sign * .056, .085, .105, .083, .105, .031); bang.rotation.z = sign * -.2;
    mesh(head, sphere, white, sign * .046, .005, .117, .031, .018, .012);
    mesh(head, sphere, pupil, sign * .046, .003, .127, .013, .014, .006);
    const brow = mesh(head, cube, dark, sign * .046, .034, .125, .05, .009, .008); brow.rotation.z = sign * -.1;
  }
  mesh(head, sphere, skin, 0, -.028, .128, .013, .022, .02);
  mesh(head, cube, dark, 0, -.069, .115, .032, .004, .004);
  if (oracle) {
    mesh(head, sphere, hair, 0, -.23, -.085, .14, .35, .085);
    const ring = mesh(head, keep(new THREE.TorusGeometry(.185, .014, 6, 32)), trim, 0, .25, -.04, 1, 1, 1); ring.rotation.x = -.35;
    for (let i = 0; i < 6; i++) { const angle = i / 6 * Math.PI * 2; mesh(head, cube, i % 2 ? trim : light, Math.cos(angle) * .185, .25 + Math.sin(angle) * .185, -.04, .035, .024, .025); }
  } else {
    mesh(head, cube, trim, -.112, .07, .055, .025, .012, .07);
    mesh(head, cube, light, -.115, .057, .06, .027, .008, .065);
  }
  const arms: THREE.Group[] = [], elbows: THREE.Group[] = [];
  for (const sign of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(sign * .24, 1.27, 0); body.add(shoulder); arms.push(shoulder);
    mesh(shoulder, sphere, cloth, 0, 0, 0, .075, .085, .085);
    mesh(shoulder, capsule, cloth, 0, -.13, 0, .055, .085, .065);
    const elbow = new THREE.Group(); elbow.position.y = -.26; shoulder.add(elbow); elbows.push(elbow);
    mesh(elbow, capsule, oracle ? cloth : skin, 0, -.095, 0, .044, .068, .047);
    mesh(elbow, cube, dark, 0, -.165, .005, .08, .06, .085);
    mesh(elbow, sphere, dark, 0, -.22, .01, .044, .055, .039);
    if (sign === 1 && !oracle) {
      mesh(elbow, cube, trim, 0, -.255, .03, .035, .12, .035);
      const blade = mesh(elbow, keep(new THREE.ConeGeometry(.028, .43, 4)), light, 0, -.51, .03, 1, 1, 1); blade.rotation.z = Math.PI;
    }
  }
  const legs: THREE.Group[] = [], knees: THREE.Group[] = [];
  for (const sign of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sign * .093, .83, 0); body.add(hip); legs.push(hip);
    mesh(hip, capsule, dark, 0, -.18, 0, .072, .105, .077);
    const knee = new THREE.Group(); knee.position.y = -.37; hip.add(knee); knees.push(knee);
    mesh(knee, capsule, dark, 0, -.16, .003, .054, .105, .059);
    mesh(knee, cube, trim, 0, -.05, .058, .085, .065, .018);
    mesh(knee, cube, dark, 0, -.365, .035, .13, .13, .235);
    mesh(knee, cube, trim, 0, -.397, .04, .14, .035, .25);
  }
  const original = new Map<THREE.MeshToonMaterial, THREE.Color>();
  [skin, cloth, dark, trim, hair, white, pupil].forEach(material => original.set(material, material.color.clone()));
  // Merge only static siblings inside each articulated joint, preserving limb animation while reducing draw calls.
  const joints: THREE.Object3D[] = []; body.traverse(joint => { if (joint instanceof THREE.Group) joints.push(joint); });
  for (const joint of joints) {
    const materials = new Map<THREE.Material, THREE.Mesh[]>();
    joint.children.forEach(child => { if (child instanceof THREE.Mesh && !Array.isArray(child.material)) { const items = materials.get(child.material) ?? []; items.push(child); materials.set(child.material, items); } });
    for (const [material, items] of materials) {
      if (items.length < 2) continue;
      const transformed = items.map(item => { item.updateMatrix(); return item.geometry.clone().applyMatrix4(item.matrix); });
      const merged = mergeGeometries(transformed, false); transformed.forEach(geometry => geometry.dispose());
      if (!merged) continue;
      const combined = new THREE.Mesh(keep(merged), material); combined.castShadow = true; combined.receiveShadow = true;
      items.forEach(item => joint.remove(item)); joint.add(combined);
    }
  }
  group.remove(body); group.add(normalizeCharacter(body, oracle ? 1.85 : 1.7));
  const flashWhite = new THREE.Color('#ffffff'), damageRed = new THREE.Color('#ef6174'), parryGold = new THREE.Color('#ffe6a4'), guardBlue = new THREE.Color('#a8d8f6');
  return {
    group,
    animate(state, time, moving, reduced, move, feedback) {
      const gait = moving && !reduced ? Math.sin(time * 11) : 0;
      body.position.y = moving && !reduced ? Math.abs(Math.sin(time * 11)) * .025 : !reduced ? Math.sin(time * 2) * .008 : 0;
      body.rotation.set(0, 0, 0); torso.rotation.y = 0; head.rotation.y = !reduced ? Math.sin(time * .8) * .04 : 0;
      arms.forEach((arm, i) => { arm.rotation.set(gait * (i ? -.45 : .45), 0, (i ? -1 : 1) * .08); elbows[i].rotation.x = -.12; });
      legs.forEach((leg, i) => { leg.rotation.x = gait * (i ? .55 : -.55); knees[i].rotation.x = Math.max(0, gait * (i ? -1 : 1)) * .5; });
      if (state === 'attack' || state === 'feint') {
        const strength = state === 'attack' ? 1 : .5; arms[1].rotation.x = -1.5 * strength; arms[1].rotation.z = -.5 * strength; elbows[1].rotation.x = -.45; torso.rotation.y = !reduced ? Math.sin(time * 28) * .2 * strength : .1;
      }
      if (state === 'cast') { arms[0].rotation.x = -1.2; arms[1].rotation.x = -1.5; elbows.forEach(elbow => { elbow.rotation.x = -.4; }); }
      if (state === 'dodge') { body.rotation.x = .5; body.position.y -= .12; legs.forEach((leg, i) => { leg.rotation.x = i ? -.8 : .7; }); }
      if (state === 'exposed') { body.rotation.z = .12; head.rotation.x = .15; }
      else head.rotation.x = 0;
      if (state === 'victory') { arms[1].rotation.x = -2.6; }
      if (state === 'defeat') { body.rotation.x = .22; body.position.y -= .18; knees.forEach(knee => { knee.rotation.x = .9; }); arms.forEach(arm => { arm.rotation.x = -.25; }); }
      if (oracle && move?.oraclePhase && state !== 'defeat') {
        const p = THREE.MathUtils.clamp(move.oracleProgress ?? 0, 0, 1), smooth = p * p * (3 - 2 * p);
        if (move.oraclePhase === 'warning') {
          arms[0].rotation.set(-.25 - smooth * 1.15, .18, .12 + smooth * .3);
          arms[1].rotation.set(-.35 - smooth * 1.25, -.2, -.12 - smooth * .25);
          elbows[0].rotation.x = -.25 - smooth * .5; elbows[1].rotation.x = -.3 - smooth * .4;
          body.rotation.x = -.04 * smooth; torso.rotation.y = -.1 * smooth; head.rotation.x = -.04 * smooth;
        } else if (move.oraclePhase === 'strike') {
          arms[0].rotation.set(-1.7 + smooth * .25, .2, .35); arms[1].rotation.set(-1.78 + smooth * .18, -.18, -.32);
          elbows.forEach(elbow => { elbow.rotation.x = -.12; }); body.rotation.x = .13 * (1 - smooth * .4); torso.rotation.y = .08; head.rotation.x = -.05;
        } else if (move.oraclePhase === 'recover') {
          arms[0].rotation.set(-1.25 * (1 - smooth), .12 * (1 - smooth), .2 * (1 - smooth));
          arms[1].rotation.set(-1.4 * (1 - smooth), -.12 * (1 - smooth), -.18 * (1 - smooth));
          elbows.forEach(elbow => { elbow.rotation.x = -.12 - (1 - smooth) * .15; });
          torso.rotation.y = .08 * (1 - smooth); body.rotation.x = state === 'exposed' ? .08 : .05 * (1 - smooth);
          if (state === 'exposed') body.rotation.z = .08 * (1 - smooth);
        }
      }
      if (state === 'guard' || move?.guarding) {
        arms[0].rotation.set(-1.05, .35, .3); arms[1].rotation.set(-1.25, -.2, -.42);
        elbows[0].rotation.x = -.9; elbows[1].rotation.x = -.65; body.rotation.x = .06;
      }
      if (move?.moveId && move.phase !== 'idle') {
        const p = THREE.MathUtils.clamp(move.phaseProgress, 0, 1), start = move.phase === 'startup', active = move.phase === 'active';
        const strength = start ? p : active ? 1 : 1 - p;
        const stroke = start ? -p : active ? -1 + 2 * p : 1 - p;
        const right = arms[1], left = arms[0], rightElbow = elbows[1];
        if (move.moveId === 'light1' || move.moveId === 'light2') {
          const sign = move.moveId === 'light2' ? -1 : 1;
          torso.rotation.y = sign * stroke * .45; right.rotation.set(-1.25 * strength, sign * stroke * .5, sign * stroke * -.72);
          rightElbow.rotation.x = -.3 * (1 - Math.max(0, stroke)); left.rotation.x = -.55;
        } else if (move.moveId === 'light3') {
          right.rotation.x = start ? -1.5 - p * 1.1 : active ? -2.6 + p * 2.4 : -.2 * (1 - p);
          left.rotation.x = right.rotation.x * .65; right.rotation.z = -.15; body.rotation.x = (active ? p : 1 - p) * .2; knees[0].rotation.x = strength * .2;
        } else if (move.moveId === 'thrust' || move.moveId === 'dodge-follow') {
          right.rotation.set(-1.5 * strength, 0, -.12); rightElbow.rotation.x = start ? -.95 * p : active ? -.95 + p * .95 : 0;
          body.rotation.x = strength * (move.moveId === 'dodge-follow' ? .28 : .16); left.rotation.x = -.7;
          legs[0].rotation.x = -.3 * strength; legs[1].rotation.x = .4 * strength;
        } else if (move.moveId === 'sweep' || move.moveId === 'guard-heavy') {
          torso.rotation.y = stroke * 1.2; right.rotation.set(-1.1, stroke * .6, -.95 * strength); left.rotation.set(-.6, 0, .65 * strength);
          body.rotation.z = stroke * .08; legs[0].rotation.x = -.2 * strength;
          if (move.moveId === 'guard-heavy') { left.rotation.set(-1.4, .25, .35); right.rotation.x = -(.4 + (active ? p : 1 - p) * 1.7); body.position.y -= .06 * strength; body.rotation.x = -.12 * strength; legs[1].rotation.x = .25 * strength; }
        } else if (move.moveId === 'heavy' || move.moveId === 'charged-heavy') {
          const charged = move.moveId === 'charged-heavy';
          right.rotation.x = start ? -1.2 - p * 1.6 : active ? -2.8 + p * 2.6 : -.2 * (1 - p);
          left.rotation.x = right.rotation.x * .8; left.rotation.z = .1; right.rotation.z = -.1;
          body.rotation.x = active ? p * .38 : start ? -.08 * p : .38 * (1 - p); body.position.y -= (charged ? .12 : .06) * strength;
          knees.forEach(knee => { knee.rotation.x = strength * .25; });
        } else if (move.moveId === 'riposte') {
          right.rotation.set(-1.25, -.4 + stroke * .8, -.45); left.rotation.set(-1.1, .2, .35); rightElbow.rotation.x = start ? -.9 : active ? -.9 + p : 0; torso.rotation.y = stroke * -.5;
        } else if (move.moveId === 'guard-counter') {
          left.rotation.set(-1.45, .2, .35); right.rotation.set(-1.4 * strength, 0, -.2); rightElbow.rotation.x = -.8 * (start ? p : active ? 1 - p : 0); body.rotation.x = strength * .18;
        } else if (move.moveId === 'parry') {
          right.rotation.set(-1.2, -.25, -.5); left.rotation.set(-.9, .3, .45); rightElbow.rotation.x = -.75; torso.rotation.y = stroke * .25;
        } else if (move.moveId === 'skill') {
          right.rotation.set(-1.1 * strength, -.2, -.95 * strength); left.rotation.set(-1.1 * strength, .2, .95 * strength); body.position.y += .04 * strength;
        } else if (move.moveId === 'skill-follow') {
          right.rotation.set(-2 * strength, stroke, -.5); left.rotation.z = .9 * strength; torso.rotation.y = stroke * 1.3;
          body.position.y += (active ? Math.sin(p * Math.PI) : 0) * .2; legs.forEach(leg => { leg.rotation.x = .35 * strength; });
        } else if (move.moveId === 'ultimate') {
          right.rotation.set(start ? -2.5 * p : -2.5 + (active ? p : 1) * 1.1, 0, -.5 * strength);
          left.rotation.set(right.rotation.x, 0, .5 * strength); body.position.y += .08 * strength; torso.rotation.y = active ? Math.sin(p * Math.PI * 2) * .35 : 0;
        } else if (move.moveId === 'feint') {
          right.rotation.set(-.85 * strength, -.1, -.25); rightElbow.rotation.x = -.5 * strength; torso.rotation.y = -.12 * strength;
        }
      }
      const flash = reduced ? 0 : feedback ? 0 : state === 'hit' ? .6 : 0;
      original.forEach((color, material) => {
        material.color.copy(color).lerp(flashWhite, flash);
        if (!reduced && feedback) material.color.lerp(damageRed, feedback.damage * .52).lerp(parryGold, feedback.parry * .36).lerp(guardBlue, feedback.guard * .24);
      });
    },
    dispose() { resources.forEach(resource => resource.dispose()); group.removeFromParent(); group.clear(); },
  };
}
