import * as THREE from 'three';
import { makeFootGroundingSampler, type FootGrounding } from './model-grounding';
import { makeLocomotionSupport, type LocomotionInfo } from './model-locomotion';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface ModelTiming { contacts: readonly number[] }
export type ModelState = 'charged-strike' | 'guard-heavy-strike' | 'protocol-record' | 'protocol-veil' | 'protocol-rewrite' | 'protocol-revoke' | 'enemy-audit' | 'enemy-delete' | 'enemy-seal' | 'enemy-inquiry' | 'heavy-charge' | 'guard-move' | 'idle' | 'run' | 'attack' | 'dodge' | 'feint' | 'cast' | 'hit' | 'exposed' | 'victory' | 'defeat' | 'attack1' | 'attack2' | 'attack3' | 'heavy-thrust' | 'heavy-sweep' | 'heavy-strike' | 'dodge-attack' | 'parry' | 'guard' | 'parry-counter' | 'guard-counter' | 'skill' | 'skill-followup' | 'ultimate' | 'dash-attack' | 'dodge-counter' | 'stagger-punish' | 'enemy-slash' | 'enemy-double-slash' | 'enemy-lunge' | 'enemy-recover' | 'enemy-stagger';
export interface ModelActor {
  group: THREE.Group;
  readonly info: { clipNames: string[]; bones: number; skinnedMeshes: number; activeState?: ModelState; activeClip?: string | null; readonly activeTime: number; readonly activeDuration: number; readonly motionPhase: 'anticipation' | 'contact' | 'recovery' | null; readonly motionRevision: string | null; gripCorrectiveVertices?: number; locomotion?: LocomotionInfo; contactMapping?: { source: number[]; actual: number[]; mode: 'exact' | 'count-mismatch' } };
  setState(state: ModelState, facing: number, duration?: number, actionKey?: string | number, timing?: ModelTiming): void;
  update(delta: number): void;
  sampleGrounding(): FootGrounding | null;
  dispose(): void;
}

/** Optional cel shading. Returned restore owns only replacement materials/gradient, never the shared source textures. */
export function applyToonStyle(root: THREE.Object3D): () => void {
  const gradient = new THREE.DataTexture(new Uint8Array([78, 165, 255]), 3, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.generateMipmaps = false; gradient.needsUpdate = true;
  const replacements = new Map<THREE.Material, THREE.MeshToonMaterial>();
  const originals: { mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }[] = [];
  function convert(source: THREE.Material) {
    const cached = replacements.get(source); if (cached) return cached;
    const input = source as THREE.MeshStandardMaterial;
    const toon = new THREE.MeshToonMaterial({
      color: input.color?.clone() ?? new THREE.Color('#ffffff'), map: input.map ?? null,
      alphaMap: input.alphaMap ?? null, alphaTest: input.alphaTest, transparent: input.transparent,
      opacity: input.opacity, side: input.side, depthTest: input.depthTest, depthWrite: input.depthWrite,
      vertexColors: input.vertexColors, gradientMap: gradient,
      normalMap: input.normalMap ?? null, normalScale: input.normalScale?.clone() ?? new THREE.Vector2(1, 1),
      aoMap: input.aoMap ?? null, aoMapIntensity: input.aoMapIntensity ?? 1,
      lightMap: input.lightMap ?? null, lightMapIntensity: input.lightMapIntensity ?? 1,
      emissive: input.emissive?.clone() ?? new THREE.Color('#000000'), emissiveMap: input.emissiveMap ?? null,
      emissiveIntensity: input.emissiveIntensity ?? 1,
    });
    toon.name = `${source.name || 'model'}-toon`; toon.alphaHash = input.alphaHash; toon.premultipliedAlpha = input.premultipliedAlpha;
    // SkinnedMesh and morph attributes remain on the unchanged mesh/geometry; Three derives shader flags from them.
    replacements.set(source, toon); return toon;
  }
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    originals.push({ mesh: object, material: object.material });
    object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material);
  });
  let restored = false;
  return () => {
    if (restored) return; restored = true;
    originals.forEach(({ mesh, material }) => { mesh.material = material; });
    replacements.forEach(material => material.dispose()); gradient.dispose();
  };
}
const ONE_SHOT = new Set<ModelState>(['charged-strike','guard-heavy-strike','protocol-record','protocol-veil','protocol-rewrite','protocol-revoke','enemy-audit','enemy-delete','enemy-seal','enemy-inquiry','attack', 'dodge', 'feint', 'cast', 'hit', 'victory', 'defeat', 'attack1', 'attack2', 'attack3', 'heavy-thrust', 'heavy-sweep', 'heavy-strike', 'dodge-attack', 'parry', 'parry-counter', 'guard-counter', 'skill', 'skill-followup', 'ultimate', 'dash-attack', 'dodge-counter', 'stagger-punish', 'enemy-slash', 'enemy-double-slash', 'enemy-lunge', 'enemy-recover', 'enemy-stagger']);
const FALLBACK: Partial<Record<ModelState, ModelState>> = { 'charged-strike':'heavy-strike','guard-heavy-strike':'heavy-strike','protocol-record':'skill','protocol-veil':'skill','protocol-rewrite':'skill','protocol-revoke':'ultimate','enemy-audit':'cast','enemy-delete':'cast','enemy-seal':'cast','enemy-inquiry':'cast', 'heavy-charge':'guard', 'guard-move':'guard', attack1: 'attack', attack2: 'attack', attack3: 'attack', 'heavy-thrust': 'attack', 'heavy-sweep': 'attack', 'heavy-strike': 'attack3', 'dodge-attack': 'attack', 'parry-counter': 'attack', 'guard-counter': 'attack', skill: 'cast', 'skill-followup': 'attack', ultimate: 'cast', 'dash-attack': 'dodge-attack', 'dodge-counter': 'parry-counter', 'stagger-punish': 'attack3', 'enemy-slash': 'cast', 'enemy-double-slash': 'cast', 'enemy-lunge': 'cast', 'enemy-recover': 'idle', 'enemy-stagger': 'exposed' };
const HINTS: Record<ModelState, RegExp> = {
 'charged-strike':/^chargedheavy$/, 'guard-heavy-strike':/^guardheavy$/, 'protocol-record':/^recordfield$/, 'protocol-veil':/^veilfield$/, 'protocol-rewrite':/^proofrewrite$/, 'protocol-revoke':/^revokeverdict$/, 'enemy-audit':/^auditcast$/, 'enemy-delete':/^deleteline$/, 'enemy-seal':/^sealarchive$/, 'enemy-inquiry':/^doubleinquiry$/,
  'heavy-charge': /^chargeheavy$|^heavycharge$/, 'guard-move': /^guardmove$|^guardwalk$/,
  idle: /idle|standing|breath|rest/, run: /run|sprint|walk|locomotion/,
  attack: /attack|slash|strike|punch|shoot|swing/, dodge: /dodge|evade|roll|dash/,
  feint: /feint|fake|bait/, cast: /cast|spell|magic|channel/,
  hit: /hit|hurt|impact|damage|flinch/, exposed: /exposed|stagger|dizzy|stun/,
  victory: /victory|celebrat|cheer|win/, defeat: /death|dying|dead|defeat|collapse|fall/,
  attack1: /attackone|attackfirst|lightone|lightfirst|comboone/, attack2: /attacktwo|attacksecond|lighttwo|lightsecond|combotwo/,
  attack3: /attackthree|attackthird|lightthree|lightthird|combothree/,
  'heavy-thrust': /heavythrust|thrust|lunge|chargeattack/, 'heavy-sweep': /heavysweep|sweep|spinattack|cleave/,
  'heavy-strike': /^heavy$|chargedheavy/,
  'dodge-attack': /dodgeattack|evadeattack|dashattack/, parry: /parry|deflect|perfectblock/,
  guard: /guard|block|defend/, 'parry-counter': /parrycounter|deflectcounter|riposte/,
  'guard-counter': /guardcounter|blockcounter/, skill: /skill|special|ability/,
  'skill-followup': /skillfollow|skillcombo|specialfollow/, ultimate: /ultimate|burst|finisher|overdrive/,
  'dash-attack': /^dashattack$|dodgeattack|evadeattack/,
  'dodge-counter': /dodgecounter|perfectdodgecounter|extremedodgecounter/,
  'stagger-punish': /staggerpunish|breakpunish|stunfinisher/,
  'enemy-slash': /^slash$|closeslash|enemyslash/,
  'enemy-double-slash': /doubleslash|enemydouble/,
  'enemy-lunge': /^lunge$|enemylunge/,
  'enemy-recover': /^recover$|enemyrecover/,
  'enemy-stagger': /^stagger$|enemystagger/,
};
function checkHeight(height: number) {
  if (!Number.isFinite(height) || height <= 0) throw new Error('Model height must be a positive finite number.');
}

/** Wrap the authored hierarchy without flattening, cloning or changing bones and bind matrices. */
export function normalizeCharacter(object: THREE.Object3D, height: number): THREE.Group {
  checkHeight(height);
  const group = new THREE.Group(); group.name = 'ModelActor';
  const pivot = new THREE.Group(); pivot.name = 'NormalizedModel'; pivot.add(object); group.add(pivot);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(pivot, true);
  const sourceHeight = box.max.y - box.min.y;
  if (box.isEmpty() || !Number.isFinite(sourceHeight) || sourceHeight <= 1e-8) {
    pivot.remove(object); throw new Error('Model has no finite visible height.');
  }
  const center = box.getCenter(new THREE.Vector3()), scale = height / sourceHeight;
  pivot.scale.setScalar(scale);
  pivot.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  group.updateMatrixWorld(true);
  return group;
}

function releaseObject(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>(), skeletons = new Set<THREE.Skeleton>();
  root.traverse(object => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material));
    }
    if (object instanceof THREE.SkinnedMesh) skeletons.add(object.skeleton);
  });
  materials.forEach(material => {
    Object.values(material).forEach(value => { if (value instanceof THREE.Texture) textures.add(value); });
    if (material instanceof THREE.ShaderMaterial) Object.values(material.uniforms).forEach(uniform => {
      if (uniform.value instanceof THREE.Texture) textures.add(uniform.value);
    });
  });
  const images = new Set<unknown>();
  textures.forEach(texture => { images.add(texture.source.data); texture.dispose(); });
  images.forEach(image => {
    if (typeof image === 'object' && image !== null && 'close' in image && typeof image.close === 'function') image.close();
  });
  skeletons.forEach(skeleton => skeleton.dispose());
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
}

/** Reversible right-hand grip morph: rest positions, topology, UVs and textures stay untouched.
 * The supplied model has fingers pointing along local +Z. Curl only the distal hand skin,
 * using its actual hand weights; never select forearm, sleeves, face or the other hand. */
export function applyHandGripCorrective(root: THREE.Object3D) {
  root.updateMatrixWorld(true); const restores: (()=>void)[]=[]; let vertices=0;
  root.traverse(object=>{
    if(!(object instanceof THREE.SkinnedMesh))return;
    const index=object.skeleton.bones.findIndex(b=>b.name==='RightHand');if(index<0)return;
    const original=object.geometry,position=original.getAttribute('position'),normal=original.getAttribute('normal'),joints=original.getAttribute('skinIndex'),weights=original.getAttribute('skinWeight');if(!position||!joints||!weights)return;
    original.computeBoundingBox();const height=original.boundingBox!.max.y-original.boundingBox!.min.y;
    const hand=object.worldToLocal(object.skeleton.bones[index].getWorldPosition(new THREE.Vector3()));
    const deltas=new Float32Array(position.count*3),normals=normal?new Float32Array(position.count*3):null;
    const jointValues=new THREE.Vector4(),weightValues=new THREE.Vector4();let changed=0;
    for(let i=0;i<position.count;i++){
      jointValues.fromBufferAttribute(joints,i);weightValues.fromBufferAttribute(weights,i);let influence=0;for(let k=0;k<4;k++)if(jointValues.getComponent(k)===index)influence+=weightValues.getComponent(k);
      const z=position.getZ(i),start=hand.z+height*.018,length=z-start;if(influence<.45||length<=0||Math.abs(position.getX(i)-hand.x)>height*.065)continue;
      const strength=THREE.MathUtils.smoothstep(influence,.45,.9),radius=height*.032/2.1,angle=Math.min(2.35,length/radius),cs=Math.cos(angle),sn=Math.sin(angle);
      deltas[i*3]=-radius*(1-cs)*strength;deltas[i*3+2]=(start+radius*sn-z)*strength;
      if(normals&&normal){const nx=normal.getX(i),nz=normal.getZ(i);normals[i*3]=(nx*cs-nz*sn-nx)*strength;normals[i*3+2]=(nx*sn+nz*cs-nz)*strength;}
      changed++;
    }
    if(!changed)return;const geometry=original.clone(),oldDictionary=object.morphTargetDictionary,oldInfluences=object.morphTargetInfluences;
    geometry.morphTargetsRelative=true;geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(deltas,3)];geometry.morphAttributes.position[0].name='ZERO_RightGrip';
    if(normals)geometry.morphAttributes.normal=[new THREE.Float32BufferAttribute(normals,3)];
    object.geometry=geometry;object.updateMorphTargets();object.morphTargetInfluences![0]=1;
    (Array.isArray(object.material)?object.material:[object.material]).forEach(m=>m.needsUpdate=true);vertices+=changed;
    restores.push(()=>{object.geometry=original;object.morphTargetDictionary=oldDictionary;object.morphTargetInfluences=oldInfluences;geometry.dispose();});
  });
  let restored=false;return{vertices,restore(){if(restored)return;restored=true;restores.forEach(fn=>fn());}};
}

/** Takes ownership of object and its GPU resources. Useful for GLTF scenes and headless contract tests. */
export function makeModelActorFromObject(object: THREE.Object3D, clips: readonly THREE.AnimationClip[], height: number): ModelActor {
  const grip = clips.some(c=>c.name==='Attack1') ? applyHandGripCorrective(object) : null;
  const group = normalizeCharacter(object, height), mixer = new THREE.AnimationMixer(object);
  const bones = new Set<THREE.Bone>(); let skinnedMeshes = 0;
  object.traverse(child => { if (child instanceof THREE.SkinnedMesh) { skinnedMeshes++; child.skeleton.bones.forEach(bone => bones.add(bone)); } });
  const mappings = new Map<ModelState, THREE.AnimationClip>();
  const normalizedName = (name: string) => name.toLowerCase().replace(/mixamo(?:\.com)?/g, '').replace(/1/g, 'one').replace(/2/g, 'two').replace(/3/g, 'three').replace(/[^a-z]/g, '');
  for (const state of Object.keys(HINTS) as ModelState[]) {
    // Prefer exact authored states: GuardCounter and SkillFollowup must not steal Guard or Skill.
    const exact = clips.find(candidate => normalizedName(candidate.name) === normalizedName(state));
    const clip = exact ?? clips.find(candidate => {
      const name = normalizedName(candidate.name);
      return HINTS[state].test(name) && (state === 'idle' || !HINTS.idle.test(name));
    });
    if (clip) mappings.set(state, clip);
  }
  let active: THREE.AnimationAction | null = null, activeOnce = false, requested: ModelState | null = null, requestedKey: string | number | undefined, disposed = false;
  const locomotion = makeLocomotionSupport(group, object), sampleGrounding = makeFootGroundingSampler(object);
  let elapsed = 0, timeMap: ((time: number) => number) | null = null;
  let lastGaitPosition: THREE.Vector3 | null = null;
  const visualPivot = group.children[0];
  let gaitFloorLift = 0;
  const actor: ModelActor = {
    group,
    info: { clipNames: clips.map(clip => clip.name), bones: bones.size, skinnedMeshes, gripCorrectiveVertices: grip?.vertices ?? 0, locomotion: locomotion?.info, get activeTime() { return active?.time ?? 0; }, get activeDuration() { return active?.getClip().duration ?? 0; },
      get motionRevision() { return (active?.getClip() as THREE.AnimationClip & { userData?: { motionRevision?: string } })?.userData?.motionRevision ?? null; },
      get motionPhase() {
        const clip = active?.getClip() as THREE.AnimationClip & { userData?: { motionPhases?: { anticipationEnd: number; recoveryStart: number } } };
        const phases = clip?.userData?.motionPhases;
        if (!active || !phases) return null;
        return active.time < phases.anticipationEnd ? 'anticipation' : active.time < phases.recoveryStart ? 'contact' : 'recovery';
      } },
    setState(state, facing, duration, actionKey, timing) {
      if (disposed) return;
      // A source model facing +Z turns to the arena's world +X or -X.
      group.rotation.y = facing < 0 ? -Math.PI / 2 : Math.PI / 2;
      if (requested === state && requestedKey === actionKey) return;
      // Release presentation overrides before a newly activated track captures
      // its original property value; otherwise a crouched IK pelvis can become
      // the next clip's blend baseline.
      locomotion?.before();
      // Explicit action identity distinguishes consecutive same-state moves even when
      // the renderer skips the idle simulation tick between them.
      requested = state; requestedKey = actionKey;
      let ownClip = mappings.get(state) ?? (FALLBACK[state] ? mappings.get(FALLBACK[state]!) : undefined);
      if (ownClip && state.startsWith('enemy-') && timing?.contacts.length) {
        const sourceCount = (ownClip as THREE.AnimationClip & { userData?: { contactTimes?: number[] } }).userData?.contactTimes?.length;
        if (sourceCount && sourceCount !== timing.contacts.length) {
          const echo = clips.find(candidate => candidate.name === ownClip!.name + 'Echo' && (candidate as THREE.AnimationClip & { userData?: { contactTimes?: number[] } }).userData?.contactTimes?.length === timing.contacts.length);
          if (echo) ownClip = echo;
        }
      }
      const clip = ownClip ?? mappings.get('idle');
      actor.info.activeState = state; actor.info.activeClip = clip?.name ?? null;
      if (!clip) { active?.fadeOut(.12); active = null; return; }
      const next = mixer.clipAction(clip), once = !!ownClip && ONE_SHOT.has(state);
      if (next === active && once === activeOnce && !once) return;
      const previous = active;
      elapsed = 0; timeMap = null;
      const speed = once && duration !== undefined && Number.isFinite(duration) && duration > 0 ? clip.duration / duration : 1;
      // Source contact metadata is authored with the pose. Only presentation time is
      // remapped: physical plans and hit windows are never changed here.
      const sourceContacts = (clip as THREE.AnimationClip & { userData?: { contactTimes?: number[] } }).userData?.contactTimes;
      actor.info.contactMapping = sourceContacts?.length && timing?.contacts.length ? { source: [...sourceContacts], actual: [...timing.contacts], mode: sourceContacts.length === timing.contacts.length ? 'exact' : 'count-mismatch' } : undefined;
      if (once && duration && duration > 0 && sourceContacts?.length && timing?.contacts.length) {
        const count = sourceContacts.length;
        const source = [0, ...sourceContacts.slice(0, count), clip.duration];
        const actual = [0, ...timing.contacts.slice(0, count), duration];
        const valid = count === timing.contacts.length && source.every((v,i)=>Number.isFinite(v) && (i===0 || v>source[i-1])) && actual.every((v,i)=>Number.isFinite(v) && (i===0 || v>actual[i-1]));
        if (valid) timeMap = time => {
          const t=THREE.MathUtils.clamp(time,0,duration); let i=1;
          while(i<actual.length-1 && t>actual[i])i++;
          return source[i-1]+(t-actual[i-1])/(actual[i]-actual[i-1])*(source[i]-source[i-1]);
        };
      }
      next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);
      next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
      next.clampWhenFinished = once; next.play();
      // Light contact occurs at .12/.16/.24s: a .14s blend erased most of the
      // first cut. Flinches must also reach their recoil before the .13s hit flash ends.
      const authoredBlend = (clip as THREE.AnimationClip & { userData?: { blendIn?: number } }).userData?.blendIn;
      const blend = typeof authoredBlend === 'number' && Number.isFinite(authoredBlend) && authoredBlend >= .01 && authoredBlend <= .15 ? authoredBlend : state === 'hit' ? .025 : state === 'attack1' || state === 'attack2' || state === 'attack3' ? .04 : .1;
      if (previous && previous !== next) previous.crossFadeTo(next, blend, false);
      else if (!previous) next.fadeIn(blend);
      active = next; activeOnce = once;
    },
    update(delta) {
      if (disposed || !Number.isFinite(delta) || delta <= 0) return;
      const worldPosition = group.getWorldPosition(new THREE.Vector3());
      const gaitDistance = lastGaitPosition ? Math.hypot(worldPosition.x - lastGaitPosition.x, worldPosition.z - lastGaitPosition.z) : 0;
      lastGaitPosition = worldPosition;
      let gait = (active?.getClip() as THREE.AnimationClip & { userData?: { authoredGait?: boolean; nominalSpeed?: number } })?.userData;
      if (active && requested === 'run' && gait?.authoredGait) {
        const speed = gaitDistance / delta;
        const desired = clips.find(c => c.name === (speed > .04 && speed < 2.4 ? 'Walk' : 'Run'));
        if (desired && desired !== active.getClip()) {
          const phase = active.time / Math.max(.01, active.getClip().duration), previous = active;
          active = mixer.clipAction(desired); active.reset().setEffectiveWeight(1).setLoop(THREE.LoopRepeat, Infinity).play();
          active.time = phase * desired.duration; previous.crossFadeTo(active, .12, false);
          actor.info.activeClip = desired.name;
          gait = (desired as THREE.AnimationClip & { userData?: { authoredGait?: boolean; nominalSpeed?: number } }).userData;
        }
        const nominal = gait?.nominalSpeed ?? 4;
        active.setEffectiveTimeScale(gaitDistance > .5 ? 1 : THREE.MathUtils.clamp(speed / nominal, .2, 1.8));
      }
      if (active && timeMap) active.setEffectiveTimeScale((timeMap(elapsed+delta)-timeMap(elapsed))/delta);
      if (gaitFloorLift) { visualPivot.position.y -= gaitFloorLift; gaitFloorLift = 0; }
      locomotion?.before(); mixer.update(delta); elapsed += delta;
      locomotion?.after(delta, requested, gait?.authoredGait && active ? active.time / Math.max(.01, active.getClip().duration) : undefined);
      // During the short idle/gait crossfade, mixed soles can dip below both
      // authored endpoints. Lift only the visual wrapper using actual skinning.
      if (gait?.authoredGait && requested === 'run' && elapsed <= .15) {
        group.updateMatrixWorld(true);
        const sole = sampleGrounding()?.minWorldY;
        const floor = group.getWorldPosition(new THREE.Vector3()).y;
        if (sole !== undefined && Number.isFinite(sole) && sole < floor - .002) {
          gaitFloorLift = Math.min(.09, floor - sole);
          visualPivot.position.y += gaitFloorLift;
          group.updateMatrixWorld(true);
        }
      }
    },
    sampleGrounding() { return disposed ? null : sampleGrounding(); },
    dispose() {
      if (disposed) return; disposed = true;
      locomotion?.dispose(); mixer.stopAllAction(); mixer.uncacheRoot(object);
      grip?.restore(); releaseObject(object); group.removeFromParent(); group.clear();
    },
  };
  actor.setState('idle', 1);
  return actor;
}

/** No fetch occurs until this explicit call. GLB should embed buffers/textures; remote URLs need CORS. */
export async function loadModelActor(url: string, height: number, onReady?: (actor: ModelActor) => void): Promise<ModelActor> {
  checkHeight(height);
  if (typeof url !== 'string' || !url.trim()) throw new Error('A model URL must be explicitly configured.');
  // Official loader supports URL/blob/data inputs. Draco/KTX2 compression requires an explicit future decoder setup.
  const gltf = await new GLTFLoader().loadAsync(url);
  let actor: ModelActor;
  try { actor = makeModelActorFromObject(gltf.scene, gltf.animations, height); }
  catch (error) { releaseObject(gltf.scene); throw error; }
  try { onReady?.(actor); return actor; }
  catch (error) { actor.dispose(); throw error; }
}
