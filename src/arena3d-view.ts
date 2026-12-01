/// <reference types="vite/client" />
import * as THREE from 'three';
import builtInZeroUrl from './assets/models/zero-combat-v13.glb?url';
import builtInOracleUrl from './assets/models/oracle-combat-v16-seamcut.glb?url';
import { MOVE_DEFINITIONS, ARENA3D_CONFIG, type Arena3DCombat, type CombatEvent, type MoveId } from './arena3d-engine';
import { createMeshActor, type MoveVisual, type ActorFeedback } from './arena3d-actors';
import { applyToonStyle, loadModelActor, type ModelActor, type ModelState, type ModelTiming } from './model-adapter';
import type { EnemyArea } from './enemy-combat';
import { createElementEffects } from './element-effects';
import { createJudgmentCourt } from './judgment-court-scene';
import { createProtocolEffects } from './protocol-effects';
import { createCombatVfx } from './combat-vfx';
import { createEnemyCombatVfx } from './enemy-combat-vfx';
import { impactPower } from './combat-impact';
import { portraitEncounterFov } from './camera-framing';

const MOVE_STATES: Record<MoveId, ModelState> = { light1: 'attack1', light2: 'attack2', light3: 'attack3', thrust: 'heavy-thrust', sweep: 'heavy-sweep', 'dodge-follow': 'dodge-attack', 'dash-attack': 'dash-attack', 'dodge-counter': 'dodge-counter', 'stagger-punish': 'stagger-punish', riposte: 'parry-counter', 'guard-counter': 'guard-counter', 'guard-heavy': 'guard-heavy-strike', skill: 'protocol-record', 'skill-follow': 'skill-followup', heavy: 'heavy-strike', 'charged-heavy': 'charged-strike', ultimate: 'protocol-revoke', parry: 'parry', feint: 'feint', 'frost-field': 'protocol-veil', 'thermal-burst': 'protocol-rewrite', 'overload-burst': 'protocol-rewrite', 'frost-shatter': 'heavy-strike', 'field-ultimate': 'protocol-revoke', 'arc-counter': 'dodge-counter' };
type FeedbackKind = 'impact' | 'parry' | 'guard' | 'damage' | 'perfect-dodge';
/** Missed swings have trails, but never get successful-contact sparks or camera impulses. */
export function feedbackKindForEvent(event: Pick<CombatEvent, 'kind' | 'hit'>): FeedbackKind | null {
  if (event.kind === 'perfect-dodge') return 'perfect-dodge';
  if (event.kind === 'impact') return event.hit === true ? 'impact' : null;
  if (event.kind === 'parry' || event.kind === 'guard') return event.kind;
  return event.kind === 'hit' ? 'damage' : null;
}

export function createArena3DView(canvas: HTMLCanvasElement) {
  // Failure is deliberately surfaced: this mode must never silently substitute a 2D character.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#8c9fa8'); scene.fog = new THREE.Fog('#8c9fa8', 20, 43);
  const elementEffects = createElementEffects(scene);
  const protocolEffects = createProtocolEffects(scene);
  const combatVfx = createCombatVfx(scene);
  const enemyCombatVfx = createEnemyCombatVfx(scene);
  const bladeBase = new THREE.Vector3(), bladeTip = new THREE.Vector3();
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, .08, 80);
  let yaw = .32, pitch = .24, distance = 4.8, disposed = false, previousElapsed = 0, previousTick = -1;
  let previousBossPosition: { x: number; z: number } | null = null, oracleMoving = false;
  const oracleTravelDirection = { x: 0, z: 1 };
  const target = new THREE.Vector3(0, 1.1, 2), targetWanted = new THREE.Vector3(), safeCameraWanted = new THREE.Vector3();
  let portraitFraming: ReturnType<typeof portraitEncounterFov> | null = null;
  let cameraSafety = { mode: 'court', targetZMin: -8.8, positionClamped: false, closeFraming: false };
  scene.add(new THREE.HemisphereLight('#e7f6fb', '#465665', 1.9));
  const key = new THREE.DirectionalLight('#fff4e0', 2.6); key.position.set(5, 13, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -13; key.shadow.camera.right = 13; key.shadow.camera.top = 13; key.shadow.camera.bottom = -13; key.shadow.camera.near = 1; key.shadow.camera.far = 35; key.shadow.bias = -.0003; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#84e5eb', 1.0); rim.position.set(-7, 6, -9); scene.add(rim);
  const resources: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(resource: T) => { resources.push(resource); return resource; };
  const gradient = keep(new THREE.DataTexture(new Uint8Array([78, 165, 255]), 3, 1, THREE.RedFormat));
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.generateMipmaps = false; gradient.needsUpdate = true;
  const colors = { cyan: keep(new THREE.MeshStandardMaterial({ color: '#7ae4d8', emissive: '#4ed7c7', emissiveIntensity: .55 })), coral: keep(new THREE.MeshStandardMaterial({ color: '#e37b89', emissive: '#d75770', emissiveIntensity: .35 })) };
  const dummy = new THREE.Object3D();
  function object(geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) { const mesh = new THREE.Mesh(keep(geometry), mat); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh; }
  const court = createJudgmentCourt(scene, gradient);

  const zero = createMeshActor('zero'), oracle = createMeshActor('oracle'); scene.add(zero.group, oracle.group);
  const models: { zero: ModelActor | null; oracle: ModelActor | null } = { zero: null, oracle: null };
  const actorFacing: Record<'zero' | 'oracle', { visual: number | null; physical: number }> = { zero: { visual: null, physical: 0 }, oracle: { visual: null, physical: 0 } };
  const recoilPose: Partial<Record<'zero' | 'oracle', { bone: THREE.Object3D; original: THREE.Quaternion }>> = {};
  const recoilAngles = { zero: 0, oracle: 0 };
  function restoreRecoil(kind: 'zero' | 'oracle') { const old = recoilPose[kind]; if (old) old.bone.quaternion.copy(old.original); delete recoilPose[kind]; recoilAngles[kind] = 0; }
  const restoreModels: Partial<Record<'zero' | 'oracle', () => void>> = {};
  const modelStatus: Record<'zero' | 'oracle', 'placeholder' | 'loading' | 'model' | 'failed'> = { zero: 'placeholder', oracle: 'placeholder' };
  // Separate, temporary game attachments: never fused into the authored body mesh.
  function addModelAttachment(actor: ModelActor, kind: 'zero' | 'oracle') {
    const bone = actor.group.getObjectByName(kind === 'zero' ? 'RightHand' : 'Head'); if (!bone) return;
    const sourceScale = actor.group.children[0]?.scale.x || 1, unitScale = 1 / sourceScale;
    const attachment = new THREE.Group(); attachment.name = kind === 'zero' ? 'separate-cyan-dagger' : 'separate-mechanical-halo';
    const attachmentGradient = new THREE.DataTexture(new Uint8Array([78, 165, 255]), 3, 1, THREE.RedFormat);
    attachmentGradient.minFilter = attachmentGradient.magFilter = THREE.NearestFilter; attachmentGradient.generateMipmaps = false; attachmentGradient.needsUpdate = true;
    const dark = new THREE.MeshToonMaterial({ color: '#20232b', gradientMap: attachmentGradient });
    const accent = new THREE.MeshStandardMaterial({ color: kind === 'zero' ? '#63e5e2' : '#ed4b65', emissive: kind === 'zero' ? '#1ca7ac' : '#b21735', emissiveIntensity: .4, roughness: .8 });
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, y = 0) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.y = y; mesh.castShadow = true; attachment.add(mesh); return mesh; };
    if (kind === 'zero') {
      attachment.scale.setScalar(unitScale); attachment.position.set(.03 * unitScale, -.01 * unitScale, .02 * unitScale);
      add(new THREE.CylinderGeometry(.018, .018, .11, 8), dark, -.025);
      add(new THREE.BoxGeometry(.09, .025, .035), dark, -.085);
      const shape = new THREE.Shape(); shape.moveTo(-.025, 0); shape.lineTo(.025, 0); shape.lineTo(.014, -.29); shape.lineTo(0, -.37); shape.lineTo(-.014, -.29); shape.closePath();
      const blade = add(new THREE.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: false }), accent, -.095); blade.position.z = -.006;
    } else {
      actor.group.updateMatrixWorld(true);
      const worldPoint = new THREE.Vector3(0, new THREE.Box3().setFromObject(actor.group, true).max.y + .15, 0);
      attachment.position.copy(bone.worldToLocal(worldPoint)); attachment.scale.setScalar(unitScale);
      add(new THREE.TorusGeometry(.23, .014, 8, 40), dark).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) { const segment = add(new THREE.TorusGeometry(.232, .015, 6, 12, .42), accent); segment.rotation.set(Math.PI / 2, 0, i * Math.PI * 2 / 3); }
    }
    bone.add(attachment);
  }
  function configuredModel(kind: 'zero' | 'oracle', url: unknown, height: number) {
    if (typeof url !== 'string' || !url.trim()) return;
    modelStatus[kind] = 'loading';
    void loadModelActor(url, height).then(actor => {
      if (disposed) { actor.dispose(); return; }
      models[kind] = actor; if (import.meta.env.VITE_MODEL_TOON !== 'false') restoreModels[kind] = applyToonStyle(actor.group);
      if (actor.info.bones > 0) addModelAttachment(actor, kind);
      actor.group.traverse(child => { if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; } }); scene.add(actor.group); modelStatus[kind] = 'model';
    }).catch(() => { if (!disposed) modelStatus[kind] = 'failed'; });
  }
  // Shipping models are bundled into the offline build; explicit URLs may override them.
  if (import.meta.env.VITE_USE_PROXY_CHARACTERS !== 'true') {
    configuredModel('zero', import.meta.env.VITE_ZERO_MODEL_URL || builtInZeroUrl, 1.7);
    configuredModel('oracle', import.meta.env.VITE_ORACLE_MODEL_URL || builtInOracleUrl, 1.85);
  }
  const warningMat = keep(new THREE.MeshBasicMaterial({ color: '#eb527b', transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  const hazard = object(new THREE.CircleGeometry(1, 48), warningMat, 0, .024, 0); hazard.rotation.x = -Math.PI / 2; hazard.castShadow = false; hazard.receiveShadow = false;
  const hazardRing = object(new THREE.RingGeometry(.95, 1, 64), keep(new THREE.MeshBasicMaterial({ color: '#ef6988', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })), 0, .026, 0); hazardRing.rotation.x = -Math.PI / 2; hazardRing.castShadow = false; hazardRing.renderOrder = 4; hazard.renderOrder = 3;
  const centerBoundary = object(new THREE.RingGeometry(.985, 1, 64), keep(new THREE.MeshBasicMaterial({ color: '#eaa6b6', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })), 0, .027, 0); centerBoundary.rotation.x = -Math.PI / 2; centerBoundary.castShadow = false;
  const strikeMat = keep(new THREE.MeshBasicMaterial({ color: '#fa99aa', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const strike = object(new THREE.CylinderGeometry(1, 1, 3, 40, 1, true), strikeMat, 0, 1.5, 0); strike.castShadow = false;
  const zeroCircle = object(new THREE.RingGeometry(.29, .32, 40), keep(new THREE.MeshBasicMaterial({ color: '#63e1d6', transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })), 0, .028, 0); zeroCircle.rotation.x = -Math.PI / 2; zeroCircle.castShadow = false;
  const exposed = object(new THREE.TorusGeometry(.7, .025, 6, 48), colors.cyan, 0, 1, 0); exposed.castShadow = false;
  const enemyStrikeMaterial = keep(new THREE.MeshBasicMaterial({ color: '#ff617e', transparent: true, opacity: .75, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  const enemySlashFx = object(new THREE.TorusGeometry(1.7, .035, 6, 40, Math.PI * .85), enemyStrikeMaterial, 0, .9, 0);
  const enemyLaneFx = object(new THREE.BoxGeometry(1, 1, 1), enemyStrikeMaterial, 0, .08, 0);
  const enemyLandingFx = object(new THREE.TorusGeometry(1, .045, 6, 48), enemyStrikeMaterial, 0, .045, 0); enemyLandingFx.rotation.x = Math.PI / 2;
  const duelAreaMaterial = keep(new THREE.MeshBasicMaterial({ color: '#efb66b', transparent: true, opacity: .17, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  const duelEdgeMaterial = keep(new THREE.LineBasicMaterial({ color: '#ffd294', transparent: true, opacity: .9, depthWrite: false, toneMapped: false }));
  const duelArea = new THREE.Mesh(new THREE.BufferGeometry(), duelAreaMaterial), duelEdge = new THREE.LineLoop(new THREE.BufferGeometry(), duelEdgeMaterial); scene.add(duelArea, duelEdge); duelArea.renderOrder = 3; duelEdge.renderOrder = 4;
  let areaKey = '', renderedAreaType: string | null = null;
  function setEnemyArea(area: EnemyArea, key: string) {
    if (areaKey === key) return; areaKey = key;
    const points: THREE.Vector3[] = [], add = (x: number, z: number) => points.push(new THREE.Vector3(x, .029, z));
    if (area.type === 'circle') { for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; add(area.x + Math.sin(a) * area.radius, area.z + Math.cos(a) * area.radius); } }
    else if (area.type === 'cone') {
      add(area.x, area.z); const angle = Math.atan2(area.direction.x, area.direction.z);
      for (let i = 0; i <= 48; i++) { const a = angle - area.halfAngle + i / 48 * area.halfAngle * 2; add(area.x + Math.sin(a) * area.range, area.z + Math.cos(a) * area.range); }
    } else {
      const length = Math.hypot(area.direction.x, area.direction.z) || 1, x = area.direction.x / length, z = area.direction.z / length;
      for (const [along, side] of [[0, -1], [area.length, -1], [area.length, 1], [0, 1]]) add(area.x + x * along - z * side * area.width / 2, area.z + z * along + x * side * area.width / 2);
    }
    const vertices: number[] = [];
    for (let i = 1; i < points.length - 1; i++) for (const point of [points[0], points[i], points[i + 1]]) vertices.push(point.x, point.y, point.z);
    duelArea.geometry.dispose(); duelEdge.geometry.dispose();
    duelArea.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    duelEdge.geometry = new THREE.BufferGeometry().setFromPoints(points); renderedAreaType = area.type;
  }
  const slash = object(new THREE.TorusGeometry(1.1, .035, 6, 32, Math.PI * .7), colors.cyan, 0, 1, 0); slash.castShadow = false;
  const attackFx = new THREE.Group(); attackFx.name = 'move-effects'; scene.add(attackFx); scene.remove(slash); attackFx.add(slash);
  const fxMaterial = keep(new THREE.MeshBasicMaterial({ color: '#b3fff2', transparent: true, opacity: .88, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  const goldFx = keep(new THREE.MeshBasicMaterial({ color: '#ffdd8c', transparent: true, opacity: .88, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  function fx(geometry: THREE.BufferGeometry, mat: THREE.Material = fxMaterial) { const mesh = new THREE.Mesh(keep(geometry), mat); attackFx.add(mesh); return mesh; }
  const backSlash = fx(new THREE.TorusGeometry(1.25, .025, 6, 36, Math.PI * .85));
  const thrustFx = fx(new THREE.ConeGeometry(.085, 2, 10)); thrustFx.rotation.x = Math.PI / 2;
  const verticalCut = fx(new THREE.TorusGeometry(1.08, .04, 7, 40, Math.PI * .85));
  const groundWave = fx(new THREE.TorusGeometry(1, .025, 6, 56)); groundWave.rotation.x = Math.PI / 2;
  const chargedWave = fx(new THREE.TorusGeometry(1, .035, 6, 56), goldFx); chargedWave.rotation.x = Math.PI / 2;
  const skillOrbs = Array.from({ length: 3 }, () => fx(new THREE.IcosahedronGeometry(.09, 1)));
  const ultimateRays = Array.from({ length: 6 }, () => fx(new THREE.ConeGeometry(.045, 2.8, 6), goldFx));
  const shieldMaterial = keep(new THREE.MeshBasicMaterial({ color: '#9ccfff', transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const shield = fx(new THREE.SphereGeometry(.61, 24, 16, 0, Math.PI), shieldMaterial);
  const shieldRim = fx(new THREE.TorusGeometry(.61, .018, 6, 40));
  const parryStar = new THREE.Group(); attackFx.add(parryStar);
  const starGeometry = keep(new THREE.BoxGeometry(.025, 1.0, .025));
  for (let i = 0; i < 4; i++) { const ray = new THREE.Mesh(starGeometry, goldFx); ray.rotation.z = i * Math.PI / 4; parryStar.add(ray); }
  let renderedMove: { id: string | null; phase: string; progress: number } | null = null;
  let renderedEffects: string[] = [];
  // Twelve reusable bursts, each rendered with one instanced spark mesh plus a core and ring.
  const feedbackGeometry = keep(new THREE.BoxGeometry(.018, .09, .018)), contactGeometry = keep(new THREE.OctahedronGeometry(.065)), contactRingGeometry = keep(new THREE.TorusGeometry(.18, .012, 5, 28));
  const feedbackSlots = Array.from({ length: 12 }, () => {
    const material = keep(new THREE.MeshBasicMaterial({ color: '#c6fff0', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    const group = new THREE.Group(); group.name = 'contact-feedback'; group.visible = false; scene.add(group);
    const sparks = keep(new THREE.InstancedMesh(feedbackGeometry, material, 8)); sparks.frustumCulled = false;
    const core = new THREE.Mesh(contactGeometry, material), ring = new THREE.Mesh(contactRingGeometry, material); group.add(sparks, core, ring);
    return { group, material, sparks, core, ring, kind: 'impact' as FeedbackKind, born: -100, life: .3, power: 1, key: '', direction: 0 };
  });
  const feedbackColor: Record<FeedbackKind, string> = { impact: '#b9fff0', parry: '#ffe096', guard: '#a3d7ff', damage: '#ee657b', 'perfect-dodge': '#9efffc' };
  const cameraOffset = new THREE.Vector3(), cameraLook = new THREE.Vector3();
  let presentationLast=0,unlockClock=0,victoryClock=0;
  let outcomePresentation={phase:'combat',unlockProgress:0,victoryProgress:0,paused:false,clockSource:'presentation-only-real-time',reduced:false};
  let observedGame: Arena3DCombat | null = null, eventCursor = 0, firstEvent: CombatEvent | undefined;
  let seenEvents = new WeakSet<CombatEvent>(); const seenKeys = new Set<string>(); const seenElementFeedback = new Set<string>();
  let consumedEvents = 0, missedImpacts = 0, spawnedFeedback = 0, lastFeedbackKey = '', lastFeedbackKind: FeedbackKind | null = null;
  let feedbackTime = 0, oraclePhase = '', oraclePhaseDuration = 1, oraclePoseProgress = 0;
  const playerFeedback: ActorFeedback = { damage: 0, parry: 0, guard: 0 }, oracleFeedback: ActorFeedback = { damage: 0, parry: 0, guard: 0 };
  const castOrb = object(new THREE.SphereGeometry(.08, 12, 9), colors.coral, 0, 1.2, 0); castOrb.castShadow = false;
  function resetFeedback(game: Arena3DCombat) {
    restoreRecoil('zero'); restoreRecoil('oracle');
    actorFacing.zero.visual = actorFacing.oracle.visual = null;
    areaKey = ''; renderedAreaType = null; presentationLast=unlockClock=victoryClock=0; elementEffects.reset(); protocolEffects.reset(); combatVfx.reset(); enemyCombatVfx.reset(); seenElementFeedback.clear();
    observedGame = game; eventCursor = 0; firstEvent = undefined; seenEvents = new WeakSet(); seenKeys.clear();
    consumedEvents = missedImpacts = spawnedFeedback = 0; lastFeedbackKey = ''; lastFeedbackKind = null;
    feedbackSlots.forEach(slot => { slot.born = -100; slot.group.visible = false; }); cameraOffset.set(0, 0, 0);
    previousTick = -1; previousElapsed = game.elapsed; oraclePhase = ''; oraclePoseProgress = 0; previousBossPosition = null; oracleMoving = false;
  }
  function updateFeedback(game: Arena3DCombat, menu: boolean, reduced: boolean) {
    if (game !== observedGame || game.tick < previousTick) resetFeedback(game);
    const log = game.combatLog;
    if (log[0] !== firstEvent || log.length < eventCursor) eventCursor = 0;
    firstEvent = log[0];
    for (let i = eventCursor; i < log.length; i++) {
      const event = log[i], key = `${event.tick}:${i}`;
      if (seenEvents.has(event) || seenKeys.has(key)) continue;
      seenEvents.add(event); seenKeys.add(key); consumedEvents++;
      if (seenKeys.size > 4096) { const oldest = seenKeys.values().next().value; if (oldest !== undefined) seenKeys.delete(oldest); }
      if (event.kind === 'impact' && event.hit !== true) missedImpacts++;
      const kind = feedbackKindForEvent(event); if (!kind) continue;
      const born = event.tick / ARENA3D_CONFIG.TICK_RATE, life = kind === 'parry' ? .34 : kind === 'guard' ? .2 : .28;
      if (menu || game.elapsed - born >= life || born > game.elapsed + 1e-6) continue;
      const slot = feedbackSlots.find(item => game.elapsed - item.born >= item.life) ?? feedbackSlots.reduce((oldest, item) => item.born < oldest.born ? item : oldest);
      slot.kind = kind; slot.born = born; slot.life = life; slot.key = key;
      slot.power = kind === 'perfect-dodge' ? .9 : impactPower(event);
      const player = game.playerPosition, boss = game.bossPosition;
      const dx = player.x - boss.x, dz = player.z - boss.z, length = Math.hypot(dx, dz) || 1;
      if (kind === 'impact') slot.group.position.set(boss.x + dx / length * .28, 1.05, boss.z + dz / length * .28);
      else slot.group.position.set(player.x + game.playerFacing.x * .28, 1.05, player.z + game.playerFacing.z * .28);
      slot.direction = Math.atan2(dx, dz); slot.material.color.set(feedbackColor[kind]);
      spawnedFeedback++; lastFeedbackKey = key; lastFeedbackKind = kind;
    }
    // Element contacts come only from engine-resolved damage events, never from field expiry or creation.
    for (const event of game.campaign ? [] : game.elementEvents) {
      const elementKey = 'element:' + event.id;
      if (seenElementFeedback.has(elementKey)) continue;
      seenElementFeedback.add(elementKey);
      if (seenElementFeedback.size > 256) seenElementFeedback.delete(seenElementFeedback.values().next().value!);
      if (menu || (event.damage ?? 0) <= 0 || !['reaction', 'detonation'].includes(event.kind)) continue;
      const born = event.tick / ARENA3D_CONFIG.TICK_RATE, life = .3;
      if (game.elapsed - born >= life || born > game.elapsed + 1e-6) continue;
      const slot = feedbackSlots.find(item => game.elapsed - item.born >= item.life) ?? feedbackSlots.reduce((oldest, item) => item.born < oldest.born ? item : oldest);
      slot.kind = event.owner === 'player' ? 'impact' : 'damage'; slot.born = born; slot.life = life; slot.key = 'element:' + event.id;
      slot.power = event.kind === 'detonation' || event.reaction === 'overload' ? 1.2 : .8;
      slot.direction = Math.atan2(game.playerFacing.x, game.playerFacing.z);
      const contact = event.owner === 'player' ? game.bossPosition : game.playerPosition;
      slot.group.position.set(contact.x, .75, contact.z);
      slot.material.color.set(event.element === 'frost' ? '#a1d9ed' : event.element === 'heat' ? '#f2b48d' : '#e8d794');
      spawnedFeedback++; lastFeedbackKey = slot.key; lastFeedbackKind = slot.kind;
    }
    for (const event of game.campaign ? game.protocolEvents : []) {
      const eventKey = 'protocol:' + event.id;
      if (seenElementFeedback.has(eventKey)) continue; seenElementFeedback.add(eventKey);
      if (seenElementFeedback.size > 256) seenElementFeedback.delete(seenElementFeedback.values().next().value!);
      if (menu || (event.damage ?? 0) <= 0 || !['verdict', 'reject'].includes(event.kind)) continue;
      const born = event.tick / ARENA3D_CONFIG.TICK_RATE;
      if (game.elapsed - born >= .3 || born > game.elapsed + 1e-6) continue;
      const slot = feedbackSlots.find(item => game.elapsed - item.born >= item.life) ?? feedbackSlots.reduce((oldest, item) => item.born < oldest.born ? item : oldest);
      slot.kind = event.kind === 'reject' ? 'damage' : 'impact'; slot.born = born; slot.life = .3; slot.key = eventKey; slot.power = event.kind === 'verdict' ? 1.1 : .8;
      slot.direction = Math.atan2(game.playerFacing.x, game.playerFacing.z); slot.group.position.set(event.x, .8, event.z); slot.material.color.set(event.kind === 'verdict' ? '#d9c8a9' : '#c88c92');
      spawnedFeedback++; lastFeedbackKey = eventKey; lastFeedbackKind = slot.kind;
    }
    eventCursor = log.length; feedbackTime = game.elapsed; cameraOffset.set(0, 0, 0);
    playerFeedback.damage = playerFeedback.parry = playerFeedback.guard = oracleFeedback.damage = 0;
    for (const slot of feedbackSlots) {
      const age = game.elapsed - slot.born, alive = !menu && !game.result && age >= 0 && age < slot.life;
      slot.group.visible = alive; if (!alive) continue;
      const progress = age / slot.life, fade = Math.pow(1 - progress, 1.35);
      slot.ring.visible = !(game.campaign && slot.kind === 'impact');
      slot.material.opacity = reduced ? .5 : fade * .9; slot.ring.quaternion.copy(camera.quaternion);
      slot.ring.scale.setScalar(reduced ? 1.15 * slot.power : (.75 + progress * 1.9) * slot.power);
      slot.core.visible = slot.sparks.visible = !reduced; slot.core.scale.setScalar((1 - progress) * slot.power);
      if (!reduced) for (let i = 0; i < 8; i++) {
        const angle = i / 8 * Math.PI * 2 + slot.direction, travel = age * 1.8 * slot.power;
        dummy.position.set(Math.cos(angle) * travel, Math.sin(angle) * travel * .65 + age * .25, Math.sin(angle * 2) * travel * .42);
        dummy.rotation.set(angle, 0, angle - Math.PI / 2); dummy.scale.setScalar(Math.max(.1, (1 - progress) * slot.power)); dummy.updateMatrix(); slot.sparks.setMatrixAt(i, dummy.matrix);
      }
      slot.sparks.instanceMatrix.needsUpdate = !reduced;
      if (slot.kind === 'impact') oracleFeedback.damage = Math.max(oracleFeedback.damage, fade * .45);
      if (slot.kind === 'damage') playerFeedback.damage = Math.max(playerFeedback.damage, fade * slot.power);
      if (slot.kind === 'parry') playerFeedback.parry = Math.max(playerFeedback.parry, fade);
      if (slot.kind === 'guard') playerFeedback.guard = Math.max(playerFeedback.guard, fade * slot.power);
      const impulseDuration = .16, impulseAge = age / impulseDuration;
      if (!reduced && impulseAge < 1) {
        const amount = (slot.kind === 'guard' ? .016 : slot.kind === 'damage' ? .06 : slot.kind === 'parry' ? .05 : .045) * slot.power;
        const envelope = Math.sin(impulseAge * Math.PI) * Math.exp(-impulseAge * 2.5) * amount;
        cameraOffset.x += Math.sin(age * 62 + slot.direction) * envelope;
        cameraOffset.y += Math.sin(age * 49 + .8) * envelope * .55;
        cameraOffset.z += Math.cos(age * 57 + slot.direction) * envelope * .35;
      }
    }
    if (cameraOffset.length() > .075) cameraOffset.setLength(.075);
  }

  let dragging: { id: number; x: number; y: number } | null = null;
  const previousTouchAction = canvas.style.touchAction; canvas.style.touchAction = 'none';
  const down = (event: PointerEvent) => {
    canvas.focus({ preventScroll: true });
    if (event.button !== 2 && event.pointerType !== 'touch') return;
    if (dragging) return; event.preventDefault(); dragging = { id: event.pointerId, x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => { if (!dragging || dragging.id !== event.pointerId) return; event.preventDefault(); yaw -= (event.clientX - dragging.x) * .006; pitch = THREE.MathUtils.clamp(pitch + (event.clientY - dragging.y) * .004, .2, 1.05); dragging.x = event.clientX; dragging.y = event.clientY; };
  const release = (event: PointerEvent) => { if (dragging?.id === event.pointerId) dragging = null; };
  const wheel = (event: WheelEvent) => { event.preventDefault(); distance = THREE.MathUtils.clamp(distance * Math.exp(event.deltaY * .001), 3.8, 11); };
  const context = (event: Event) => event.preventDefault();
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release); canvas.addEventListener('lostpointercapture', release); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('contextmenu', context);
  const clearDrag = () => { dragging = null; }; window.addEventListener('blur', clearDrag);
  // Keep the 3D buffer within the measured native-GPU action budget on HiDPI
  // displays. DOM text remains at the browser's full display resolution.
  function resize() {
    const width = Math.round(canvas.clientWidth), height = Math.round(canvas.clientHeight);
    // Home/start can hide the canvas between two identical visible layouts.
    // Retain the last real aspect during that zero-size interval: writing a
    // 16:9 fallback can survive because the final observed box did not change.
    if (width <= 0 || height <= 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
  }
  resize();
  const observer = new ResizeObserver(resize); observer.observe(canvas);
  function movementDirection(strafe: number, forward: number) {
    const x = Math.cos(yaw) * strafe - Math.sin(yaw) * forward, z = -Math.sin(yaw) * strafe - Math.cos(yaw) * forward, length = Math.hypot(x, z);
    return length > 0 ? { x: x / Math.max(1, length), z: z / Math.max(1, length) } : { x: 0, z: 0 };
  }
  function showActor(kind: 'zero' | 'oracle', position: { x: number; z: number }, facing: { x: number; z: number }, state: ModelState, time: number, dt: number, moving: boolean, reduced: boolean, move?: MoveVisual, feedback?: ActorFeedback, animationDuration?: number, actionKey?: string | number, timing?: ModelTiming) {
    restoreRecoil(kind);
    const placeholder = kind === 'zero' ? zero : oracle, model = models[kind], physicalAngle = Math.atan2(facing.x, facing.z), previous = actorFacing[kind].visual;
    // A running reversal turns through the shortest arc. Real contact and dodge orientation stay exact.
    const exact = previous === null || state === 'dodge' || state === 'parry' || move?.phase === 'active' || move?.phase === 'recovery' || move?.oraclePhase === 'strike';
    const difference = previous === null ? 0 : Math.atan2(Math.sin(physicalAngle - previous), Math.cos(physicalAngle - previous));
    const maxTurn = (state === 'run' || state === 'guard-move' ? 18 : 26) * dt;
    const angle = exact ? physicalAngle : previous! + THREE.MathUtils.clamp(difference, -maxTurn, maxTurn);
    actorFacing[kind] = { visual: angle, physical: physicalAngle };
    placeholder.group.visible = !model; placeholder.group.position.set(position.x, 0, position.z); placeholder.group.rotation.y = angle; placeholder.animate(state, time, moving, reduced, move, feedback);
    if (model) {
      const definition = move?.moveId && state !== 'hit' ? MOVE_DEFINITIONS[move.moveId as keyof typeof MOVE_DEFINITIONS] : undefined;
      const duration = animationDuration ?? (definition ? definition.startup + definition.active + definition.recovery : undefined);
      model.group.position.set(position.x, 0, position.z); model.setState(state, 1, duration, actionKey, timing); const recoil = reduced ? 0 : Math.min(1, feedback?.damage ?? 0);
      model.group.position.x -= Math.sin(angle) * recoil * .055; model.group.position.z -= Math.cos(angle) * recoil * .055;
      model.group.rotation.set(0, angle, 0); model.update(dt);
      // A whole-body tilt around the soles pushed real skinned boots into the floor.
      // Keep committed ORACLE attacks readable while recoiling only the upper body.
      const chest = model.group.getObjectByName('Chest');
      if (chest && recoil > 0) { recoilPose[kind] = { bone: chest, original: chest.quaternion.clone() }; chest.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-recoil * .11, 0, recoil * .025))); recoilAngles[kind] = -recoil * .11; }
    }
  }
  return {
    canvas, get mode() { return 'three-3d' as const; }, resize, movementDirection,
    render(game: Arena3DCombat, menu: boolean, reduced: boolean, presentationPaused = false) {
      if (disposed) return;
      updateFeedback(game, menu, reduced);
      const presentationNow=performance.now()/1000,presentationDt=presentationLast?Math.min(.1,Math.max(0,presentationNow-presentationLast)):0;presentationLast=presentationNow;
      const unlocked=!menu&&game.campaign&&(game.storyPhase==='escape'||game.storyPhase==='complete');
      if(!menu&&!presentationPaused&&game.result!=='lose'){unlockClock=unlocked?Math.min(1.2,unlockClock+presentationDt):0;victoryClock=game.result==='win'?Math.min(1.2,victoryClock+presentationDt):0;}
      outcomePresentation={phase:menu?'menu':game.result==='lose'?'defeat':game.result==='win'?'victory':unlocked?unlockClock<1.2?'unlock':'escape':'combat',unlockProgress:unlocked?(reduced?1:unlockClock/1.2):0,victoryProgress:game.result==='win'?(reduced?1:victoryClock/1.2):0,paused:presentationPaused,clockSource:'presentation-only-real-time',reduced};
      if (menu || game.campaign) elementEffects.reset();
      elementEffects.render({ tick: game.tick, fields: menu || game.campaign ? [] : game.elements.fields, events: menu || game.campaign ? [] : game.elementEvents, reduced });
      if (menu || !game.campaign) protocolEffects.reset();
      protocolEffects.render({ tick: game.tick, fields: menu || !game.campaign ? [] : game.protocol.fields, events: menu || !game.campaign ? [] : game.protocolEvents, reduced });
      const dt = game.tick < previousTick ? 0 : Math.min(.15, Math.max(0, game.elapsed - previousElapsed));
      previousElapsed = game.elapsed;
      // The battle is over, but its actual victory/defeat animation keeps playing during the outro.
      const actorDt = !menu && game.result ? presentationPaused ? 0 : presentationDt : dt;
      const player = game.playerPosition, boss = game.bossPosition;
      if (dt > 0) {
        const dx = previousBossPosition ? boss.x - previousBossPosition.x : 0, dz = previousBossPosition ? boss.z - previousBossPosition.z : 0, travel = Math.hypot(dx, dz);
        oracleMoving = !!previousBossPosition && travel / dt > .035;
        if (oracleMoving) { oracleTravelDirection.x = dx / travel; oracleTravelDirection.z = dz / travel; }
        previousBossPosition = { x: boss.x, z: boss.z };
      }
      const oracleLocomotion = !menu && !game.result && game.phase === 'observe' && oracleMoving;
      const definition = game.moveId ? MOVE_DEFINITIONS[game.moveId as keyof typeof MOVE_DEFINITIONS] : null;
      const phaseStart = definition ? game.movePhase === 'active' ? definition.startup : game.movePhase === 'recovery' ? definition.startup + definition.active : 0 : 0;
      const phaseLength = definition ? game.movePhase === 'startup' ? definition.startup : game.movePhase === 'active' ? definition.active : definition.recovery : 1;
      const moveVisual: MoveVisual = { moveId: game.moveId, phase: game.movePhase, progress: game.moveProgress, phaseProgress: THREE.MathUtils.clamp((game.moveElapsed - phaseStart) / Math.max(.01, phaseLength), 0, 1), guarding: game.guarding, parryWindow: game.parryWindow };
      const activeMove = !!game.moveId && game.movePhase !== 'idle';
      const physicallyStunned = game.hurtStun > 0 || game.playMode !== 'duel' && game.lastDefense === 'hit' && game.hurtFlash > 0;
      const zeroState: ModelState = menu ? 'idle' : game.result === 'lose' ? 'defeat' : game.result === 'win' ? 'victory' : physicallyStunned ? 'hit' : game.dodgeTime > 0 ? 'dodge' : activeMove ? MOVE_STATES[game.moveId!] ?? 'attack' : game.guarding ? game.playerMoving ? 'guard-move' : 'guard' : game.chargingHeavy && !game.playerMoving ? 'heavy-charge' : game.playerMoving ? 'run' : 'idle';
      const plan = game.enemyFrame?.plan;
      const enemyAction: ModelState = plan?.kind === 'close-slash' ? 'enemy-slash' : plan?.kind === 'double-slash' ? 'enemy-double-slash' : plan?.kind === 'lane-dash' ? 'enemy-lunge' : plan?.kind === 'locked-landing' ? 'enemy-audit' : plan?.kind === 'red-wave' ? 'enemy-delete' : plan?.kind === 'frost-seal' ? 'enemy-seal' : plan?.kind === 'shock-seal' ? 'enemy-inquiry' : 'cast';
      const oracleState: ModelState = menu ? 'idle' : game.bossHp <= 0 ? 'defeat' : game.bossStaggerTime > 0 ? 'enemy-stagger' : game.phase === 'warning' || game.phase === 'strike' ? enemyAction : game.bossFlash > 0 ? 'hit' : game.phase === 'recover' ? game.playMode === 'duel' ? 'enemy-recover' : game.exposed ? 'exposed' : 'idle' : oracleLocomotion ? 'run' : 'idle';
      const zeroActionKey = zeroState === 'dodge' ? 'dodge:' + (game.tick - Math.round((ARENA3D_CONFIG.DODGE_DURATION - game.dodgeTime) * 60)) : activeMove ? game.moveId + ':' + (game.tick - Math.round(game.moveElapsed * 60)) : undefined;
      showActor('zero', player, activeMove ? game.moveFacing : game.playerFacing, zeroState, game.elapsed, actorDt, game.playerMoving, reduced, menu || game.result ? undefined : moveVisual, playerFeedback, undefined, zeroActionKey, activeMove && definition ? { contacts: [definition.startup] } : undefined);
      if (game.phase !== oraclePhase) { oraclePhase = game.phase; oraclePhaseDuration = Math.max(.02, game.phaseTime); }
      oraclePoseProgress = THREE.MathUtils.clamp(1 - game.phaseTime / oraclePhaseDuration, 0, 1);
      const oracleVisual: MoveVisual = { moveId: null, phase: 'idle', progress: 0, phaseProgress: 0, guarding: false, parryWindow: 0, oraclePhase: game.phase, oracleProgress: oraclePoseProgress };
      const bossFace = { x: player.x - boss.x, z: player.z - boss.z };
      const lockedArea = plan?.hits[0].area;
      const bossDirection = lockedArea && (game.phase === 'warning' || game.phase === 'strike') ? lockedArea.type === 'circle' ? { x: lockedArea.x - boss.x, z: lockedArea.z - boss.z } : lockedArea.direction : bossFace;
      const attackDuration = plan ? (plan.hits.at(-1)!.time + 12 - plan.startedAt) / 60 : undefined;
      const oracleDuration = game.bossStaggerTime > 0 ? ARENA3D_CONFIG.BOSS_STAGGER_TIME : game.phase === 'warning' || game.phase === 'strike' ? attackDuration : game.playMode === 'duel' && game.phase === 'recover' ? oraclePhaseDuration : undefined;
      showActor('oracle', boss, oracleLocomotion ? oracleTravelDirection : bossDirection, oracleState, game.elapsed, actorDt, oracleLocomotion, reduced, menu ? undefined : oracleVisual, oracleFeedback, oracleDuration, game.phase === 'warning' || game.phase === 'strike' ? plan?.id : undefined, plan && (game.phase === 'warning' || game.phase === 'strike') ? { contacts: plan.hits.map(hit => (hit.time - plan.startedAt) / 60) } : undefined);
      // Follow ZERO; a small forward bias keeps the encounter visible without making camera movement alter collisions.
      const portraitDuel = camera.aspect < .85 && game.playMode === 'duel' && game.bossHp > 0;
      const gap = Math.hypot(bossFace.x, bossFace.z), portraitProximity = portraitDuel ? THREE.MathUtils.clamp((6.5-gap)/1.5,0,1) : 0;
      const followBias = .18 + .32 * portraitProximity, bias = Math.min(1.4 + 1.1 * portraitProximity, gap * followBias);
      targetWanted.set(player.x - (gap ? bossFace.x / gap * bias : 0), 1.05, player.z - (gap ? bossFace.z / gap * bias : 0));
      if (menu) targetWanted.set((player.x + boss.x) * .5, 2.3, (player.z + boss.z) * .5);
      else if (game.result) targetWanted.set(player.x, 1.0, player.z);
      const exitCamera = !menu && game.campaign && (game.storyPhase === 'escape' || game.storyPhase === 'complete');
      targetWanted.x = THREE.MathUtils.clamp(targetWanted.x, -8.8, 8.8); targetWanted.z = THREE.MathUtils.clamp(targetWanted.z, exitCamera ? -14 : -8.8, 8.8);
      if (menu || game.result || previousTick < 0 || game.tick < previousTick || target.distanceTo(targetWanted) > 4 || reduced) target.copy(targetWanted); else target.lerp(targetWanted, 1 - Math.exp(-12 * dt));
      // Preserve horizontal encounter space in portrait windows without rotating
      // the user's orbit. A fixed vertical FOV otherwise crops a nearby ORACLE.
      const portraitScale = menu ? 1 : THREE.MathUtils.clamp(.85 / camera.aspect,1,1.8);
      const shotDistance = (menu ? Math.max(11, distance) : game.result === 'win' ? distance * (1 + outcomePresentation.victoryProgress * .14) : game.result ? distance * .94 : distance) * portraitScale;
      const horizontal = Math.cos(pitch) * shotDistance;
      safeCameraWanted.set(target.x + Math.sin(yaw) * horizontal, target.y + Math.sin(pitch) * shotDistance, target.z + Math.cos(yaw) * horizontal);
      const inExitApproach = exitCamera && Math.abs(player.x) <= 1.65 && player.z < -8;
      const safeZ = THREE.MathUtils.clamp(safeCameraWanted.z, inExitApproach ? -14 : -9.45, 9.45), insideHall = inExitApproach && safeZ < -9.45;
      camera.position.set(THREE.MathUtils.clamp(safeCameraWanted.x, insideHall ? -1.7 : -9.45, insideHall ? 1.7 : 9.45), insideHall ? Math.min(3.8, safeCameraWanted.y) : safeCameraWanted.y, safeZ);
      cameraSafety = { mode: insideHall ? 'exit-corridor' : 'court', targetZMin: exitCamera ? -14 : -8.8, positionClamped: camera.position.distanceToSquared(safeCameraWanted) > 1e-8, closeFraming: false };
      camera.position.add(cameraOffset); cameraLook.copy(target).addScaledVector(cameraOffset, .3);
      const playerHorizontalDistance = Math.hypot(camera.position.x-player.x,camera.position.z-player.z);
      if (!menu && playerHorizontalDistance < 3.2) {
        camera.position.y = Math.min(insideHall ? 3.8 : Infinity, Math.max(camera.position.y, 1 + Math.sqrt(Math.max(0,3.3*3.3-playerHorizontalDistance*playerHorizontalDistance))));
        // At a wall the camera is closer than its requested orbit distance.
        // Keep a nearby opponent in the automatic composition instead of
        // overwriting the encounter bias with a player-only close-up.
        const nearWall = THREE.MathUtils.clamp((3.2-playerHorizontalDistance)/1.5,0,1);
        const encounterWeight = game.playMode === 'duel' && game.bossHp > 0 ? THREE.MathUtils.clamp((5-gap)/1.2,0,1) : 0;
        const encounterBias = .45 * encounterWeight;
        if (!insideHall) camera.position.y += Math.max(0,6-camera.position.y)*nearWall*encounterWeight;
        safeCameraWanted.set(player.x + (boss.x-player.x)*encounterBias,.95,player.z + (boss.z-player.z)*encounterBias);
        cameraLook.lerp(safeCameraWanted,nearWall);cameraSafety.closeFraming=true;
      }
      camera.lookAt(cameraLook);
      const frameBoth = portraitDuel && gap <= 5.5;
      portraitFraming = !menu && camera.aspect < .85 ? portraitEncounterFov(camera, [{ ...player, height: 1.8, radius: .42 }, ...(frameBoth ? [{ ...boss, height: 2.1, radius: .55 }] : [])], frameBoth ? .34 : .85) : null;
      const desiredFov = portraitFraming?.fov ?? 45;
      // Expand promptly to preserve a visible threat; ease the return to the
      // normal lens so a dash/recovery does not cause repeated zoom snaps.
      const nextFov = camera.aspect >= .85 || menu ? 45 : desiredFov >= camera.fov ? desiredFov : THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-6 * presentationDt));
      if (Math.abs(camera.fov - nextFov) > .001) { camera.fov = nextFov; camera.updateProjectionMatrix(); }
      feedbackSlots.forEach(slot => { if (slot.group.visible) slot.ring.quaternion.copy(camera.quaternion); });
      previousTick = game.tick;
      const active = !menu && game.playMode === 'lesson' && (game.phase === 'warning' || game.phase === 'strike'), radius = game.dangerRadius;
      hazard.visible = hazardRing.visible = centerBoundary.visible = active;
      for (const item of [hazard, hazardRing]) { item.position.x = game.lockedPosition.x; item.position.z = game.lockedPosition.z; item.scale.set(radius, radius, 1); }
      centerBoundary.position.set(game.lockedPosition.x, .027, game.lockedPosition.z); centerBoundary.scale.set(radius + game.playerRadius, radius + game.playerRadius, 1);
      warningMat.opacity = game.phase === 'strike' ? .55 : reduced ? .2 : .16 + (Math.sin(game.elapsed * 9) + 1) * .035;
      strike.visible = active && game.phase === 'strike'; strike.position.set(game.lockedPosition.x, 1.5, game.lockedPosition.z); strike.scale.set(radius, 1, radius); strikeMat.opacity = Math.min(.55, Math.max(0, game.phaseTime * 2));
      const enemyHit = game.enemyFrame?.nextHit ?? (game.lastEnemyHit && game.tick - game.lastEnemyHit.time < 12 ? game.lastEnemyHit : null);
      duelArea.visible = duelEdge.visible = !menu && game.playMode === 'duel' && !!enemyHit && game.bossStaggerTime <= 0;
      if (duelArea.visible && enemyHit) {
        setEnemyArea(enemyHit.area, enemyHit.id);
        const imminent = enemyHit.time - game.tick <= 11, fired = enemyHit.time <= game.tick;
        duelAreaMaterial.color.set(enemyHit.parryable ? '#efb66b' : '#ed476b'); duelEdgeMaterial.color.set(enemyHit.parryable ? '#ffd294' : '#ff7195');
        duelAreaMaterial.opacity = reduced ? .17 : fired ? .36 : imminent ? .27 : .12;
        duelEdgeMaterial.opacity = reduced ? .8 : imminent ? 1 : .75;
      } else renderedAreaType = null;
      enemySlashFx.visible = enemyLaneFx.visible = enemyLandingFx.visible = false;
      const executed = game.lastEnemyHit, strikeAge = executed ? (game.tick - executed.time) / 60 : 1;
      if (!menu && game.playMode === 'duel' && executed && strikeAge >= 0 && strikeAge < .2) {
        const area = executed.area, progress = strikeAge / .2; enemyStrikeMaterial.opacity = reduced ? .35 : (1 - progress) * .8;
        if (area.type === 'cone') {
          enemySlashFx.visible = true; enemySlashFx.position.set(area.x, 1, area.z);
          enemySlashFx.rotation.set(Math.PI / 2, 0, -Math.atan2(area.direction.x, area.direction.z) - Math.PI * .9 + (reduced ? .4 : progress) * Math.PI * .8);
        } else if (area.type === 'lane') {
          enemyLaneFx.visible = true; enemyLaneFx.position.set(area.x + area.direction.x * area.length / 2, .065, area.z + area.direction.z * area.length / 2);
          enemyLaneFx.rotation.y = Math.atan2(area.direction.x, area.direction.z); enemyLaneFx.scale.set(area.width * .7, .04, area.length);
        } else {
          enemyLandingFx.visible = true; enemyLandingFx.position.set(area.x, .045, area.z); enemyLandingFx.scale.setScalar(area.radius * (reduced ? 1 : .55 + progress * .8));
        }
      }
      zeroCircle.visible = !menu; zeroCircle.position.set(player.x, .028, player.z);
      exposed.visible = !menu && game.exposed && game.phase === 'recover'; exposed.position.set(boss.x, 1, boss.z); exposed.rotation.y = reduced ? 0 : game.elapsed * 1.5;
      attackFx.children.forEach(child => { child.visible = false; });
      const fxFacing = activeMove ? game.moveFacing : game.playerFacing;
      attackFx.position.set(player.x, 0, player.z); attackFx.rotation.y = Math.atan2(fxFacing.x, fxFacing.z);
      renderedMove = { id: game.moveId, phase: game.movePhase, progress: game.moveProgress }; renderedEffects = [];
      const id = game.moveId, p = moveVisual.phaseProgress, inSwing = game.movePhase === 'active', inStartup = game.movePhase === 'startup';
      const tail = game.movePhase === 'recovery' ? 1 - p : 1;
      fxMaterial.opacity = .85 * tail; goldFx.opacity = .88 * tail;
      fxMaterial.color.set(id === 'frost-field' || id === 'frost-shatter' ? '#a1d9ed' : id === 'thermal-burst' || id === 'overload-burst' ? '#efad86' : id === 'arc-counter' ? '#e5d184' : '#b3fff2');
      goldFx.color.set(id === 'field-ultimate' ? '#d3c8a1' : '#ffdd8c');
      if (!menu && game.chargingHeavy && !game.result) {
        const level = game.heavyChargeLevel;
        chargedWave.visible = true; chargedWave.position.set(0, .045, 0); chargedWave.scale.setScalar(.34 + level * .34);
        goldFx.color.set(level >= 1 ? '#ffe1a1' : '#9ee7df'); goldFx.opacity = .28 + level * .48;
        renderedEffects.push(level >= 1 ? 'held-heavy-ready' : 'held-heavy-charge');
      }
      if (!menu && (game.guarding || id === 'parry' || (game.lastDefense === 'guard' && game.guardCounterWindow > 0))) {
        shield.visible = shieldRim.visible = true; shield.position.set(0, 1, .42); shield.scale.set(1, 1, .65); shieldRim.position.set(0, 1, .42); renderedEffects.push('guard-volume');
      }
      if (!menu && game.lastDefense === 'parry' && game.counterWindow > 0) {
        parryStar.visible = true; parryStar.position.set(.05, 1.1, .7); parryStar.scale.setScalar(.32); parryStar.rotation.z = 0; renderedEffects.push('counter-ready');
      }
      if (!menu && activeMove) {
        if (['light1', 'light2', 'sweep', 'guard-heavy', 'dodge-follow', 'dash-attack', 'dodge-counter', 'arc-counter', 'guard-counter', 'skill-follow'].includes(id!)) {
          slash.visible = inSwing || (game.movePhase === 'recovery' && p < .2); slash.position.set(0, id === 'guard-heavy' ? .65 : 1.0, .2); slash.rotation.set(Math.PI / 2, 0, (id === 'light2' ? 1 : -1) * (p * 2.2 - .8)); slash.scale.setScalar(id === 'sweep' || id === 'guard-heavy' ? 1.35 : 1); if (slash.visible) renderedEffects.push(`arc-${id}`);
          if (id === 'skill-follow' || id === 'sweep') { backSlash.visible = inSwing; backSlash.position.set(0, .75, .25); backSlash.rotation.set(Math.PI / 2 + .25, 0, -p * 3); }
        }
        if (['thrust', 'dodge-follow', 'dash-attack', 'dodge-counter', 'arc-counter', 'riposte', 'guard-counter'].includes(id!)) {
          thrustFx.visible = inSwing; thrustFx.position.set(0, 1.0, 1.1); thrustFx.scale.set(.7, .5 + p * .6, .7); if (thrustFx.visible) renderedEffects.push(`thrust-${id}`);
        }
        if (['light3', 'heavy', 'charged-heavy', 'stagger-punish', 'frost-shatter'].includes(id!)) {
          verticalCut.visible = inSwing; verticalCut.position.set(0, 1.05, .7); verticalCut.rotation.set(0, Math.PI / 2, -.8 + p * 1.8); verticalCut.scale.setScalar(id === 'charged-heavy' ? 1.4 : 1); if (verticalCut.visible) renderedEffects.push('overhead-cut');
          if (id !== 'light3') { groundWave.visible = inSwing || game.movePhase === 'recovery'; groundWave.position.set(0, .04, .7); groundWave.scale.setScalar(.45 + (inSwing ? p : 1 + p) * .8); if (groundWave.visible) renderedEffects.push('heavy-ground-wave'); }
          if (id === 'charged-heavy') { chargedWave.visible = true; chargedWave.position.set(0, .045, inStartup ? 0 : .7); chargedWave.scale.setScalar(inStartup ? .5 + p * .5 : .8 + (inSwing ? p : 1 + p) * 1.1); renderedEffects.push('charged-ring'); }
        }
        if (!game.campaign && (id === 'skill' || id === 'skill-follow')) {
          skillOrbs.forEach((orb, i) => { orb.visible = inStartup || inSwing; const angle = i / 3 * Math.PI * 2 + (reduced ? 0 : game.elapsed * 3); orb.position.set(Math.cos(angle) * .7, 1 + Math.sin(angle) * .2, (inSwing ? p * 1.5 : 0) + Math.sin(angle) * .7); }); if (inStartup || inSwing) renderedEffects.push('skill-orbit');
        }
        if (!game.campaign && (id === 'frost-field' || id === 'thermal-burst' || id === 'overload-burst')) {
          // Low casting marks remain readable without suggesting an unconfirmed hit.
          groundWave.visible = inStartup || inSwing; groundWave.position.set(0, .04, id === 'frost-field' ? 0 : .7);
          groundWave.scale.setScalar(reduced ? .8 : inStartup ? .35 + p * .55 : .9 + p * .35);
          if (groundWave.visible) renderedEffects.push(id + '-cast');
        }
        if (!game.campaign && (id === 'ultimate' || id === 'field-ultimate')) {
          chargedWave.visible = true; chargedWave.position.set(0, .05, 0); const maxRadius = definition?.range ?? 4, radius = inStartup ? .65 + p : inSwing ? .6 + p * (maxRadius - .6) : maxRadius; chargedWave.scale.setScalar(radius);
          ultimateRays.forEach((ray, i) => { ray.visible = inSwing && !reduced; const angle = i / 6 * Math.PI * 2; ray.position.set(Math.sin(angle) * radius, 1.4, Math.cos(angle) * radius); ray.scale.y = .5 + Math.sin(p * Math.PI) * .6; }); renderedEffects.push(inStartup ? 'ultimate-charge' : 'ultimate-burst');
        }
      }
      castOrb.visible = !game.campaign && !menu && !game.result && (game.phase === 'warning' || game.phase === 'strike');
      castOrb.position.set(boss.x + bossFace.x / Math.max(.01, gap) * .38, 1.27, boss.z + bossFace.z / Math.max(.01, gap) * .38);
      castOrb.scale.setScalar(game.phase === 'warning' ? .5 + oraclePoseProgress : .9);
      for (const slot of feedbackSlots) if (slot.group.visible) renderedEffects.push(`contact-${slot.kind}`);
      const weapon = models.zero?.group.getObjectByName('separate-cyan-dagger');
      if (weapon) { models.zero!.group.updateMatrixWorld(true); weapon.localToWorld(bladeBase.set(0, -.09, 0)); weapon.localToWorld(bladeTip.set(0, -.465, 0)); }
      const reach = game.moveId ? MOVE_DEFINITIONS[game.moveId] : null;
      combatVfx.render({ tick: game.tick, menu, dead: !!game.result, reduced, campaign: game.campaign, moveId: game.moveId, actionKey: zeroActionKey, phase: game.movePhase, progress: moveVisual.phaseProgress, range: reach?.range, arc: reach?.arc, player, boss, facing: fxFacing, bladeBase: weapon ? bladeBase : null, bladeTip: weapon ? bladeTip : null, impacts: game.combatLog, protocolEvents: game.campaign ? game.protocolEvents : [] });
      enemyCombatVfx.render({ tick: game.tick, menu, reduced, active: game.campaign && !game.result && game.bossStaggerTime <= 0, plan: game.enemyFrame?.plan ?? null, boss });
      if (weapon) for (const oldTrail of [slash, backSlash, thrustFx, verticalCut]) oldTrail.visible = false;
      court.update(game.tick, reduced, !menu && game.campaign ? game.storyPhase : undefined, outcomePresentation.unlockProgress);
      court.setArchiveStatus(game.courtRecord);
      renderer.render(scene, camera);
    },
    sampleGrounding() { return { zero: models.zero?.sampleGrounding() ?? null, oracle: models.oracle?.sampleGrounding() ?? null }; },
    diagnostics() {
      const active = models.zero?.group ?? zero.group, world = active.getWorldPosition(new THREE.Vector3()); let meshes = 0; active.traverse(item => { if (item instanceof THREE.Mesh) meshes++; });
      return { cameraFov: camera.fov, cameraAspect: camera.aspect, cameraQuaternion: camera.quaternion.toArray(), cameraLookAt: cameraLook.toArray(), portraitFraming, actorFacing: { zero: { ...actorFacing.zero }, oracle: { ...actorFacing.oracle } }, telegraph: { type: renderedAreaType, key: areaKey }, cameraPosition: camera.position.toArray(), cameraYaw: yaw, cameraPitch: pitch, cameraDistance: distance, cameraTarget: target.toArray(), cameraSafety: { ...cameraSafety }, playerMeshWorld: { x: world.x, y: world.y, z: world.z }, modelStatus: { ...modelStatus }, modelInfo: { zero: models.zero?.info ?? null, oracle: models.oracle?.info ?? null }, characterMeshes: meshes, cameraType: camera.type, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, shaderPrograms: renderer.info.programs?.length ?? 0, celShaded: true, outcomePresentation: { ...outcomePresentation }, modelRecoil: { ...recoilAngles, mode: 'additive-chest' }, combatVfx: combatVfx.diagnostics(), enemyCombatVfx: enemyCombatVfx.diagnostics(), court: court.diagnostics(), protocol: protocolEffects.diagnostics(), elements: elementEffects.diagnostics(), move: renderedMove, effects: [...renderedEffects], feedback: { time: feedbackTime, consumedEvents, missedImpacts, spawned: spawnedFeedback, lastKey: lastFeedbackKey, lastKind: lastFeedbackKind, cameraOffset: cameraOffset.toArray(), poolSize: feedbackSlots.length, active: feedbackSlots.filter(slot => slot.group.visible).map(slot => ({ kind: slot.kind, key: slot.key, age: Number((feedbackTime - slot.born).toFixed(5)), position: slot.group.position.toArray() })) }, oraclePose: { phase: oraclePhase, progress: oraclePoseProgress } };
    },
    dispose() {
      if (disposed) return; disposed = true; observer.disconnect();
      restoreRecoil('zero'); restoreRecoil('oracle');
      observedGame = null; firstEvent = undefined; seenKeys.clear(); seenElementFeedback.clear(); seenEvents = new WeakSet();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', release); canvas.removeEventListener('pointercancel', release); canvas.removeEventListener('lostpointercapture', release); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('contextmenu', context); window.removeEventListener('blur', clearDrag); canvas.style.touchAction = previousTouchAction;
      court.dispose(); combatVfx.dispose(); enemyCombatVfx.dispose(); protocolEffects.dispose(); elementEffects.dispose(); zero.dispose(); oracle.dispose(); restoreModels.zero?.(); restoreModels.oracle?.(); models.zero?.dispose(); models.oracle?.dispose(); duelArea.geometry.dispose(); duelEdge.geometry.dispose(); resources.forEach(resource => resource.dispose()); key.shadow.dispose(); renderer.dispose(); scene.clear();
    },
  };
}




