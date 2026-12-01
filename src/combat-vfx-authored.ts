import * as THREE from 'three';
import type { ProtocolEventVisual } from './protocol-effects';

/** Lightweight original surface used by the protocol inscriptions as well as VFX. */
export function createProtocolSurfaceMaterial(color = '#658d96') {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: .5 }, progress: { value: 1 }, style: { value: 0 }, clock: { value: 0 } },
    vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;uniform vec3 color;uniform float opacity,progress,style,clock;
float stroke(float d,float w){return 1.-smoothstep(w,w+max(fwidth(d),.002),abs(d));}
void main(){float r=length(q),a=0.;if(r>1. && style<2.5)discard;
if(style<.5){vec2 g=abs(fract(q*4.+.5)-.5);float grid=1.-smoothstep(.014,.032,min(g.x,g.y));float sweep=exp(-abs(q.y-(progress*1.8-.9))*25.);float boxes=stroke(max(abs(q.x)-.56,abs(q.y)-.56),.012);a=grid*.25+boxes*.85+sweep*.55;}
else if(style<1.5){float angle=atan(q.y,q.x);float dash=step(.35,fract(angle*5.1));a=stroke(r-.86,.018)*dash+stroke(max(abs(q.x)-.48,abs(q.y)-.48),.018)*step(.2,fract((q.x+q.y)*4.));a+=.14*step(.2,r)*step(r,.86);}
else if(style<2.5){float box=max(abs(q.x)-.56,abs(q.y)-.56);a=stroke(box,.022)+stroke(q.y-(progress-.5)*1.2,.013)*step(abs(q.x),.55);a+=.12*step(box,0.);}
else{float frame=max(abs(q.x)-.72,abs(q.y)-.75);a=stroke(frame,.035);a+=stroke(q.x+q.y*.5,.018)*step(abs(q.y),.48);a+=stroke(q.y-.25,.015)*step(abs(q.x),.45);a+=stroke(q.y+.2,.015)*step(abs(q.x),.45);a+=.18*step(frame,0.);}
float reveal=style<2.5?step(q.y,progress*2.2-1.1):1.;float alpha=clamp(a*opacity*reveal,0.,.8);if(alpha<.004)discard;gl_FragColor=vec4(mix(color,vec3(.94,.97,.93),min(a*.3,.3)),alpha);}`
  });
}

export interface CombatVfxFrame {
  tick: number; menu: boolean; dead: boolean; reduced: boolean; campaign: boolean;
  moveId: string | null; actionKey?: string | number; phase: string; progress: number;
  range?: number; arc?: number; player: { x: number; z: number }; boss: { x: number; z: number };
  facing: { x: number; z: number }; bladeBase: THREE.Vector3 | null; bladeTip: THREE.Vector3 | null;
  impacts: readonly { tick: number; kind: string; hit?: boolean; damage?: number; moveId?: string }[];
  protocolEvents: readonly ProtocolEventVisual[];
}

const HISTORY = 20;
const EVENT_CAPACITY = 10;
const SLASH_SEGMENTS = 36;
const FRAME_SEGMENTS = 8;
const LINK_SEGMENTS = 7;
const RIFT_SEGMENTS = 5;
const RIFT_PATTERN = [0, .045, -.032, .058, -.02, 0];
const DIRECTION_MARK: readonly [number, number, number, number][] = [[-.13, -.1, .14, 0], [.14, 0, -.13, .1], [-.28, 0, -.13, 0]];
const CURVE_TEMP = new Float32Array(18);
const CUT_PATHS: Record<string, readonly [number, number][]> = {
  light1: [[-1.18, 1.03], [-.78, 1.66], [.6, 1.62], [1.2, 1.2]],
  light2: [[1.02, 1.78], [.56, 1.42], [-.42, .9], [-1.04, .58]],
  light3: [[-1.03, .42], [-.58, .78], [.38, 1.53], [1.03, 1.86]],
  heavy: [[-1.26, 1.18], [-1.18, .34], [.84, .26], [1.42, 1.22]],
  'charged-heavy': [[-1.42, .64], [-1.15, 1.82], [.86, 1.95], [1.45, .62]],
  thrust: [[-.22, .9], [-.1, 1.05], [.08, 1.22], [.22, 1.42]],
  sweep: [[-1.48, .72], [-.92, .28], [.92, .28], [1.48, .72]],
  'dodge-follow': [[-.92, .62], [-.48, .95], [.4, 1.55], [1.04, 1.6]],
  'dash-attack': [[-1.12, .56], [-.48, .88], [.34, 1.54], [.98, 1.92]],
  'dodge-counter': [[.95, .58], [.42, .96], [-.48, 1.54], [-1.06, 1.9]],
  'arc-counter': [[-1.1, .58], [-.32, .92], [.42, 1.68], [1.12, 1.76]],
  'stagger-punish': [[1.3, 1.86], [.68, 1.35], [-.62, .8], [-1.34, .55]],
  riposte: [[-.86, .44], [-.42, 1.08], [.6, 1.68], [1.05, 1.78]],
  'guard-counter': [[.98, .5], [.55, 1.24], [-.42, 1.67], [-1.04, 1.76]],
  'guard-heavy': [[-1.32, .55], [-.98, 1.72], [.92, 1.88], [1.44, .54]],
  'frost-shatter': [[-.92, .48], [-.25, 1.12], [.54, 1.78], [1.26, 1.86]],
  'skill-follow': [[-1.08, 1.84], [-.45, 1.56], [.5, .78], [1.12, .44]]
};

type SurfaceLayer = { mesh: THREE.Mesh; geometry: THREE.BufferGeometry; positions: Float32Array; material: THREE.MeshBasicMaterial; segmentCount: number };
type EffectKind = 'hit' | 'verdict' | 'miss';
type ImpactSlot = {
  group: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh; shards: THREE.Mesh;
  ringMaterial: THREE.MeshBasicMaterial; coreMaterial: THREE.MeshBasicMaterial; shardMaterial: THREE.MeshBasicMaterial;
  shardPositions: Float32Array; shardGeometry: THREE.BufferGeometry; born: number; kind: EffectKind; x: number; z: number; yaw: number; heavy: boolean;
};

function material(color: string, opacity: number, depthTest = false) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest, side: THREE.DoubleSide, toneMapped: false });
}

function createLayer(root: THREE.Group, name: string, segments: number, color: string, opacity: number, renderOrder: number, depthTest = false): SurfaceLayer {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(segments * 18);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geometry, material(color, opacity, depthTest));
  mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = renderOrder; mesh.visible = false;
  root.add(mesh);
  return { mesh, geometry, positions, material: mesh.material as THREE.MeshBasicMaterial, segmentCount: segments };
}

function writeQuad(data: Float32Array, vertexOffset: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number) {
  const dx = bx - ax, dy = by - ay, length = Math.max(.0001, Math.hypot(dx, dy));
  const px = -dy / length * width * .5, py = dx / length * width * .5;
  const o = vertexOffset * 3;
  data[o] = ax + px; data[o + 1] = ay + py; data[o + 2] = az;
  data[o + 3] = ax - px; data[o + 4] = ay - py; data[o + 5] = az;
  data[o + 6] = bx - px; data[o + 7] = by - py; data[o + 8] = bz;
  data[o + 9] = ax + px; data[o + 10] = ay + py; data[o + 11] = az;
  data[o + 12] = bx - px; data[o + 13] = by - py; data[o + 14] = bz;
  data[o + 15] = bx + px; data[o + 16] = by + py; data[o + 17] = bz;
}

function writeOrientedSegment(layer: SurfaceLayer, vertex: number, centerX: number, centerY: number, centerZ: number, rx: number, rz: number, rotation: number, ax: number, ay: number, bx: number, by: number, width: number) {
  const c = Math.cos(rotation), s = Math.sin(rotation);
  const rax = ax * c - ay * s, ray = ax * s + ay * c, rbx = bx * c - by * s, rby = bx * s + by * c;
  writeQuad(layer.positions, vertex, centerX + rx * rax, centerY + ray, centerZ + rz * rax, centerX + rx * rbx, centerY + rby, centerZ + rz * rbx, width);
}

function curvePoint(out: Float32Array, offset: number, t: number, side: number, path: readonly [number, number][], frame: CombatVfxFrame, fx: number, fz: number, rx: number, rz: number, depth: number, width: number, offsetX: number, offsetY: number) {
  const u = 1 - t, [x0, y0] = path[0], [x1, y1] = path[1], [x2, y2] = path[2], [x3, y3] = path[3];
  const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
  const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
  const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2);
  const dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2);
  const length = Math.max(.001, Math.hypot(dx, dy)), taper = Math.sin(Math.PI * t) ** .55;
  const halfWidth = width * (.12 + .88 * taper) * side;
  const px = -dy / length * halfWidth, py = dx / length * halfWidth;
  out[offset] = frame.player.x + fx * depth + rx * (x + offsetX + px);
  out[offset + 1] = y + offsetY + py;
  out[offset + 2] = frame.player.z + fz * depth + rz * (x + offsetX + px);
}

function updateCurve(layer: SurfaceLayer, frame: CombatVfxFrame, yaw: number, path: readonly [number, number][], width: number, depth: number, amount = 1, offsetX = 0, offsetY = 0) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), count = layer.segmentCount;
  const tMax = THREE.MathUtils.clamp(amount, 0, 1);
  for (let i = 0; i < count; i++) {
    const t0 = tMax * i / count, t1 = tMax * (i + 1) / count;
    if (tMax < .002 || t0 >= tMax) { layer.positions.fill(0, i * 18, i * 18 + 18); continue; }
    curvePoint(CURVE_TEMP, 0, t0, 1, path, frame, fx, fz, rx, rz, depth, width, offsetX, offsetY);
    curvePoint(CURVE_TEMP, 3, t0, -1, path, frame, fx, fz, rx, rz, depth, width, offsetX, offsetY);
    curvePoint(CURVE_TEMP, 6, t1, -1, path, frame, fx, fz, rx, rz, depth, width, offsetX, offsetY);
    curvePoint(CURVE_TEMP, 9, t0, 1, path, frame, fx, fz, rx, rz, depth, width, offsetX, offsetY);
    curvePoint(CURVE_TEMP, 12, t1, -1, path, frame, fx, fz, rx, rz, depth, width, offsetX, offsetY);
    curvePoint(CURVE_TEMP, 15, t1, 1, path, frame, fx, fz, rx, rz, depth, width, offsetX, offsetY);
    layer.positions.set(CURVE_TEMP, i * 18);
  }
  layer.geometry.setDrawRange(0, Math.ceil(count * tMax) * 6); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = tMax > .002;
}

function updateFrameLayer(layer: SurfaceLayer, frame: CombatVfxFrame, yaw: number, centerDistance: number, halfWidth: number, halfHeight: number, cutLength: number, lineWidth: number, fracture: number, rotation: number) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const cx = frame.player.x + fx * centerDistance, cz = frame.player.z + fz * centerDistance, cy = 1.05;
  let vertex = 0;
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) {
    const shiftX = sx * fracture, shiftY = sy * fracture * .58;
    const x1 = sx * halfWidth + shiftX, y1 = sy * halfHeight + shiftY;
    const hX = sx * (halfWidth - cutLength) + shiftX, vY = sy * (halfHeight - cutLength) + shiftY;
    writeOrientedSegment(layer, vertex, cx, cy, cz, rx, rz, rotation, x1, y1, hX, y1, lineWidth); vertex += 6;
    writeOrientedSegment(layer, vertex, cx, cy, cz, rx, rz, rotation, x1, y1, x1, vY, lineWidth); vertex += 6;
  }
  layer.geometry.setDrawRange(0, vertex); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
}

function writeShards(slot: ImpactSlot, age: number, kind: EffectKind) {
  const count = kind === 'miss' ? 2 : 6;
  for (let i = 0; i < 6; i++) {
    if (i >= count) { slot.shardPositions.fill(0, i * 9, i * 9 + 9); continue; }
    const angle = i / count * Math.PI * 2 + slot.yaw * .35 + (kind === 'miss' ? .38 : 0);
    const spread = kind === 'miss' ? .42 : .25 + age * .48;
    const start = kind === 'miss' ? .12 + age * .12 : .08 + age * .04;
    const half = (kind === 'miss' ? .018 : .045) * (1 - age * .82);
    const ux = Math.cos(angle), uy = Math.sin(angle), px = -uy, py = ux;
    const baseX = ux * start, baseY = uy * start, tipX = ux * spread, tipY = uy * spread;
    const o = i * 9;
    slot.shardPositions[o] = baseX + px * half; slot.shardPositions[o + 1] = baseY + py * half; slot.shardPositions[o + 2] = 0;
    slot.shardPositions[o + 3] = tipX; slot.shardPositions[o + 4] = tipY; slot.shardPositions[o + 5] = 0;
    slot.shardPositions[o + 6] = baseX - px * half; slot.shardPositions[o + 7] = baseY - py * half; slot.shardPositions[o + 8] = 0;
  }
  slot.shardGeometry.setDrawRange(0, count * 3); slot.shardGeometry.attributes.position.needsUpdate = true;
}

export function createCombatVfx(scene: THREE.Scene) {
  const root = new THREE.Group(); root.name = 'authored-combat-vfx'; scene.add(root);
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  const keep = <T extends THREE.BufferGeometry | THREE.Material>(resource: T): T => { resources.add(resource); return resource; };

  const historyCountMax = HISTORY;
  const history = Array.from({ length: HISTORY }, () => ({ base: new THREE.Vector3(), tip: new THREE.Vector3(), tick: -100 }));
  let historyCount = 0, lastSample = -1, lastMove = '';
  const trailPositions = new Float32Array((HISTORY - 1) * 18), trailUvs = new Float32Array((HISTORY - 1) * 12);
  const trailGeometry = keep(new THREE.BufferGeometry());
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3).setUsage(THREE.DynamicDrawUsage));
  trailGeometry.setAttribute('uv', new THREE.BufferAttribute(trailUvs, 2).setUsage(THREE.DynamicDrawUsage));
  const trailMaterial = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { opacity: { value: 1 }, color: { value: new THREE.Color('#69e2d8') } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float opacity;uniform vec3 color;void main(){float age=pow(1.-v.x,1.65);float blade=pow(max(0.,sin(v.y*3.14159)),.72);float edge=smoothstep(0.,.18,v.y)*(1.-smoothstep(.82,1.,v.y));float core=1.-smoothstep(.10,.42,abs(v.y-.5));float a=age*blade*opacity*(.3+.7*edge);if(a<.012)discard;vec3 c=mix(color,vec3(.94,1.,.95),core*.85);gl_FragColor=vec4(c,a);}`
  }));
  const trail = new THREE.Mesh(trailGeometry, trailMaterial); trail.name = 'blade-afterimage'; trail.frustumCulled = false; trail.renderOrder = 3; trail.visible = false; root.add(trail);

  const slashOuter = createLayer(root, 'cut-shadow-silhouette', SLASH_SEGMENTS, '#08252c', .86, 3, true);
  const slashBody = createLayer(root, 'curved-algorithm-blade', SLASH_SEGMENTS, '#46d6cf', .9, 4, true);
  const slashCore = createLayer(root, 'white-hot-blade-core', SLASH_SEGMENTS, '#e9fff4', .98, 5, true);
  const echoSlash = createLayer(root, 'braking-afterimage', SLASH_SEGMENTS, '#719ba2', .54, 2, true);

  // U: a narrow hand-to-ground scan. The moving band reaches the floor before the field opens.
  const scanOuter = createLayer(root, 'record-scan-silhouette', 1, '#062d37', .75, 2);
  const scanCore = createLayer(root, 'record-scan-beam', 1, '#a5f4e6', .9, 4);
  const scanBand = createLayer(root, 'record-scan-front', 1, '#e8fff6', .92, 5);
  const scanGround = createLayer(root, 'record-ground-etch', 12, '#5ac7c1', .44, 1, true);

  // O: seven refracting fragments break the predictive thread in the air.
  const linkOuter = createLayer(root, 'broken-link-shadow', LINK_SEGMENTS, '#182d3c', .8, 2);
  const linkCore = createLayer(root, 'broken-link-fragments', LINK_SEGMENTS, '#b9dff0', .8, 4);
  const linkGlint = createLayer(root, 'broken-link-glints', LINK_SEGMENTS, '#f1fff8', .95, 5);

  // P: corner marks travel forward; they never fill the rectangle with a card.
  const frameOuter = createLayer(root, 'proof-frame-shadow', FRAME_SEGMENTS, '#351919', .8, 2);
  const frameBody = createLayer(root, 'proof-frame-break', FRAME_SEGMENTS, '#e86e50', .9, 4);
  const frameCore = createLayer(root, 'proof-frame-cut', FRAME_SEGMENTS, '#ffe1b6', .96, 5);
  const frameMark = createLayer(root, 'proof-direction-mark', 3, '#fff4d2', .96, 5);

  // I: converging strokes become a tall, jagged spatial cut, then seal and fade.
  const convergence = [0, 1, 2].map(i => createLayer(root, `verdict-charge-${i}`, 1, '#d9c89e', .8, 3));
  const riftOuter = createLayer(root, 'verdict-rift-shadow', RIFT_SEGMENTS * 2, '#17202a', .9, 2);
  const riftEdge = createLayer(root, 'verdict-rift-edge', RIFT_SEGMENTS * 2, '#dbc99e', .94, 4);
  const riftCore = createLayer(root, 'verdict-rift-core', RIFT_SEGMENTS * 2, '#fff6d8', .98, 5);

  const ringGeometry = keep(new THREE.TorusGeometry(.16, .014, 5, 28));
  // A quiet active-frame reach trace preserves readable collision reach beneath
  // the authored slash. It uses the committed facing/range, never the target.
  const reachEdge = createLayer(root, 'zero-protocol-projected-edge', 28, '#8edbd1', .18, 1, true);
  const reachSourceGeometry = keep(new THREE.BufferGeometry());
  const reachSourcePositions = new Float32Array(6);
  reachSourceGeometry.setAttribute('position', new THREE.BufferAttribute(reachSourcePositions, 3));
  const reachSource = new THREE.Line(reachSourceGeometry, keep(new THREE.LineBasicMaterial({ color: '#8edbd1', transparent: true, opacity: .16, depthWrite: false })));
  reachSource.name = 'zero-blade-projection-source'; reachSource.visible = false; reachSource.frustumCulled = false; root.add(reachSource);
  const coreGeometry = keep(new THREE.IcosahedronGeometry(.075, 1));
  const impactSlots: ImpactSlot[] = Array.from({ length: EVENT_CAPACITY }, (_, index) => {
    const group = new THREE.Group(); group.name = `impact-pool-${index}`; group.visible = false; root.add(group);
    const ringMaterial = keep(material('#b5fff3', .9));
    const ring = new THREE.Mesh(ringGeometry, ringMaterial); ring.name = 'impact-shear-ring'; ring.renderOrder = 6; group.add(ring);
    const coreMaterial = keep(material('#effff5', 1));
    const core = new THREE.Mesh(coreGeometry, coreMaterial); core.name = 'impact-hot-core'; core.renderOrder = 7; group.add(core);
    const shardGeometry = keep(new THREE.BufferGeometry()); const shardPositions = new Float32Array(6 * 9);
    shardGeometry.setAttribute('position', new THREE.BufferAttribute(shardPositions, 3).setUsage(THREE.DynamicDrawUsage));
    const shardMaterial = keep(material('#6fe1d5', .95));
    const shards = new THREE.Mesh(shardGeometry, shardMaterial); shards.name = 'impact-cut-shards'; shards.frustumCulled = false; shards.renderOrder = 6; group.add(shards);
    return { group, ring, core, shards, ringMaterial, coreMaterial, shardMaterial, shardPositions, shardGeometry, born: -100, kind: 'hit' as EffectKind, x: 0, z: 0, yaw: 0, heavy: false };
  });

  const seen = new Map<string, number>();
  let lastTick = -1, disposed = false, spawned = 0, dropped = 0, bladeTracked = false, projectedRange = 0, projectedArc = 0;
  let activeEffectName = 'none';

  const allLayers = [slashOuter, slashBody, slashCore, echoSlash, reachEdge, scanOuter, scanCore, scanBand, scanGround, linkOuter, linkCore, linkGlint, frameOuter, frameBody, frameCore, frameMark, ...convergence, riftOuter, riftEdge, riftCore];
  for (const layer of allLayers) { keep(layer.geometry); keep(layer.material); }
  function hideLayers() { for (const layer of allLayers) layer.mesh.visible = false; reachSource.visible = false; }
  function reset() {
    historyCount = 0; lastSample = -1; lastMove = ''; lastTick = -1; trail.visible = false; trailGeometry.setDrawRange(0, 0);
    hideLayers(); for (const slot of impactSlots) { slot.group.visible = false; slot.born = -100; }
    seen.clear(); spawned = dropped = 0; projectedRange = projectedArc = 0; activeEffectName = 'none';
  }

  function sample(frame: CombatVfxFrame) {
    const moveKey = `${frame.moveId ?? ''}:${frame.actionKey ?? ''}`;
    if (moveKey !== lastMove) { historyCount = 0; lastMove = moveKey; }
    const swinging = frame.phase === 'active' || frame.phase === 'startup' && frame.progress > .42;
    if (!swinging || !frame.bladeBase || !frame.bladeTip || frame.dead || frame.menu) { if (frame.phase !== 'recovery') historyCount = 0; return; }
    if (frame.tick === lastSample) return;
    lastSample = frame.tick;
    for (let i = Math.min(historyCount, HISTORY - 1); i > 0; i--) { history[i].base.copy(history[i - 1].base); history[i].tip.copy(history[i - 1].tip); history[i].tick = history[i - 1].tick; }
    history[0].base.copy(frame.bladeBase); history[0].tip.copy(frame.bladeTip); history[0].tick = frame.tick; historyCount = Math.min(HISTORY, historyCount + 1);
  }

  function writeTrail() {
    let vertex = 0;
    for (let i = 0; i < historyCount - 1; i++) {
      const a = history[i], b = history[i + 1];
      if (a.tick - b.tick > 2) break;
      const points = [a.base, a.tip, b.tip, a.base, b.tip, b.base];
      for (let n = 0; n < 6; n++) {
        const p = points[n], v = vertex++;
        trailPositions[v * 3] = p.x; trailPositions[v * 3 + 1] = p.y; trailPositions[v * 3 + 2] = p.z;
        trailUvs[v * 2] = (n === 0 || n === 1 || n === 3 ? i : i + 1) / Math.max(1, historyCount - 1);
        trailUvs[v * 2 + 1] = n === 1 || n === 2 || n === 4 ? 1 : 0;
      }
    }
    trailGeometry.setDrawRange(0, vertex); trailGeometry.attributes.position.needsUpdate = true; trailGeometry.attributes.uv.needsUpdate = true;
    trail.visible = vertex > 0;
  }

  function writeBeam(layer: SurfaceLayer, startX: number, startY: number, startZ: number, endX: number, endY: number, endZ: number, width: number) {
    writeQuad(layer.positions, 0, startX, startY, startZ, endX, endY, endZ, width);
    layer.geometry.setDrawRange(0, 6); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
  }

  function writeBand(layer: SurfaceLayer, frame: CombatVfxFrame, yaw: number, y: number, halfWidth: number, zOffset: number, width: number) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    writeQuad(layer.positions, 0, frame.player.x - rx * halfWidth + fx * zOffset, y, frame.player.z - rz * halfWidth + fz * zOffset, frame.player.x + rx * halfWidth + fx * zOffset, y, frame.player.z + rz * halfWidth + fz * zOffset, width);
    layer.geometry.setDrawRange(0, 6); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
  }

  function writeLink(layer: SurfaceLayer, frame: CombatVfxFrame, dx: number, dz: number, length: number, progress: number, width: number, layerOffset: number) {
    const mag = Math.max(.001, Math.hypot(dx, dz)), fx = dx / mag, fz = dz / mag, rx = fz, rz = -fx;
    for (let i = 0; i < LINK_SEGMENTS; i++) {
      const t = (i + .5) / LINK_SEGMENTS, half = .5 / LINK_SEGMENTS;
      const gap = i === Math.floor(LINK_SEGMENTS / 2) ? .12 + progress * .5 : .035;
      const start = Math.max(.08, t - half + gap / length), end = Math.min(.92, t + half - gap / length);
      const odd = i % 2 === 0 ? -1 : 1;
      const fracture = progress * .15 * (1 - Math.abs(t - .5) * 2) * odd + layerOffset;
      const x1 = frame.player.x + fx * (length * start) + rx * fracture;
      const z1 = frame.player.z + fz * (length * start) + rz * fracture;
      const x2 = frame.player.x + fx * (length * end) + rx * fracture;
      const z2 = frame.player.z + fz * (length * end) + rz * fracture;
      const y = 1.12 + Math.sin(t * Math.PI * 5) * .045 + Math.abs(fracture) * .24;
      const o = i * 18;
      writeQuad(layer.positions, o / 3, x1, y - width * .5, z1, x2, y + width * .5, z2, width);
    }
    layer.geometry.setDrawRange(0, LINK_SEGMENTS * 6); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
  }

  function writeDirectionMark(layer: SurfaceLayer, frame: CombatVfxFrame, yaw: number, distance: number, scale: number, width: number) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const cx = frame.player.x + fx * distance, cz = frame.player.z + fz * distance, cy = 1.05;
    for (let i = 0; i < DIRECTION_MARK.length; i++) {
      const [ax, ay, bx, by] = DIRECTION_MARK[i];
      writeQuad(layer.positions, i * 6, cx + rx * ax * scale, cy + ay * scale, cz + rz * ax * scale, cx + rx * bx * scale, cy + by * scale, cz + rz * bx * scale, width);
    }
    layer.geometry.setDrawRange(0, 18); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
  }

function updateRift(layer: SurfaceLayer, frame: CombatVfxFrame, yaw: number, distance: number, opening: number, side: number, sideIndex: number, width: number, jitter: number) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const cx = frame.player.x + fx * distance + rx * side * opening, cz = frame.player.z + fz * distance + rz * side * opening;
    for (let i = 0; i < RIFT_SEGMENTS; i++) {
      const t0 = i / RIFT_SEGMENTS, t1 = (i + 1) / RIFT_SEGMENTS;
      const x0 = side * (.09 + opening * .5) + RIFT_PATTERN[i] * jitter;
      const x1 = side * (.09 + opening * .5) + RIFT_PATTERN[i + 1] * jitter;
      const y0 = .12 + t0 * 1.95, y1 = .12 + t1 * 1.95;
      const ax = cx + rx * x0, az = cz + rz * x0, bx = cx + rx * x1, bz = cz + rz * x1;
      writeQuad(layer.positions, (sideIndex * RIFT_SEGMENTS + i) * 6, ax, y0, az, bx, y1, bz, width * (1 - t0 * .5));
    }
    layer.geometry.setDrawRange(0, RIFT_SEGMENTS * 2 * 6); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
  }

  function updateGroundArc(layer: SurfaceLayer, frame: CombatVfxFrame, yaw: number, radius: number, start: number, end: number, width: number) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), count = layer.segmentCount;
    for (let i = 0; i < count; i++) {
      const a0 = start + (end - start) * i / count, a1 = start + (end - start) * (i + 1) / count;
      const r0 = radius - width * .5, r1 = radius + width * .5;
      const ax = frame.player.x + fx * .25 + rx * Math.sin(a0) * r0, az = frame.player.z + fz * .25 + rz * Math.sin(a0) * r0;
      const bx = frame.player.x + fx * .25 + rx * Math.sin(a0) * r1, bz = frame.player.z + fz * .25 + rz * Math.sin(a0) * r1;
      const cx = frame.player.x + fx * .25 + rx * Math.sin(a1) * r1, cz = frame.player.z + fz * .25 + rz * Math.sin(a1) * r1;
      const dx = frame.player.x + fx * .25 + rx * Math.sin(a1) * r0, dz = frame.player.z + fz * .25 + rz * Math.sin(a1) * r0;
      const o = i * 18;
      layer.positions[o] = ax; layer.positions[o + 1] = .035; layer.positions[o + 2] = az;
      layer.positions[o + 3] = bx; layer.positions[o + 4] = .035; layer.positions[o + 5] = bz;
      layer.positions[o + 6] = cx; layer.positions[o + 7] = .035; layer.positions[o + 8] = cz;
      layer.positions[o + 9] = ax; layer.positions[o + 10] = .035; layer.positions[o + 11] = az;
      layer.positions[o + 12] = cx; layer.positions[o + 13] = .035; layer.positions[o + 14] = cz;
      layer.positions[o + 15] = dx; layer.positions[o + 16] = .035; layer.positions[o + 17] = dz;
    }
    layer.geometry.setDrawRange(0, count * 6); layer.geometry.attributes.position.needsUpdate = true; layer.mesh.visible = true;
  }

  function emit(key: string, tick: number, kind: EffectKind, x: number, z: number, yaw: number, frameTick: number, power = false) {
    if (seen.has(key) || tick > frameTick || frameTick - tick > 30) return;
    seen.set(key, tick); if (seen.size > 512) seen.delete(seen.keys().next().value!);
    const slot = impactSlots.find(item => frameTick - item.born >= 36);
    if (!slot) { dropped++; return; }
    slot.born = tick; slot.kind = kind; slot.x = x; slot.z = z; slot.yaw = yaw; slot.heavy = power; spawned++;
  }

  function render(frame: CombatVfxFrame) {
    if (disposed || !Number.isFinite(frame.tick)) return;
    if (frame.tick < lastTick) reset(); lastTick = frame.tick; bladeTracked = !!frame.bladeTip;
    if (frame.menu || frame.dead) { reset(); lastTick = frame.tick; return; }
    hideLayers(); sample(frame); writeTrail();
    const p = THREE.MathUtils.clamp(frame.progress, 0, 1), yaw = Math.atan2(frame.facing.x, frame.facing.z);
    const fade = frame.phase === 'recovery' ? Math.max(0, 1 - p * 2.7) : 1;
    const isAttack = frame.phase === 'active' || frame.phase === 'startup' && p > .36 || frame.phase === 'recovery' && p < .22;
    let opacity = frame.reduced ? .62 : 1;
    trailMaterial.uniforms.opacity.value = frame.reduced ? .24 : frame.phase === 'recovery' ? Math.max(0, .7 - p * 3) : .82;
    trailMaterial.uniforms.color.value.set(frame.moveId === 'charged-heavy' || frame.moveId === 'heavy' ? '#d8c492' : '#72e6dc');

    const id = frame.moveId ?? '';
    const cold = id === 'frost-field' || id === 'frost-shatter';
    const hot = id === 'thermal-burst' || id === 'overload-burst';
    const ultimate = id === 'ultimate' || id === 'field-ultimate';
    const heavy = ['heavy', 'charged-heavy', 'guard-heavy', 'stagger-punish', 'frost-shatter'].includes(id);
    activeEffectName = id || 'none';
    slashOuter.material.color.set(heavy ? '#10282d' : cold ? '#182a3c' : hot ? '#381c18' : ultimate ? '#30291c' : '#08272d');
    slashBody.material.color.set(heavy ? '#c3ad79' : cold ? '#93c7eb' : hot ? '#f17a53' : ultimate ? '#d4c49b' : '#49e0d4');
    slashCore.material.color.set(heavy ? '#fff2cc' : cold ? '#f0fbff' : hot ? '#fff0d3' : ultimate ? '#fff7df' : '#f0fff4');

    projectedRange = 0; projectedArc = 0;
    const melee = id && !['skill', 'frost-field', 'thermal-burst', 'overload-burst', 'ultimate', 'field-ultimate', 'parry', 'feint'].includes(id);
    if (melee && frame.phase === 'active' && frame.bladeTip && Number.isFinite(frame.range) && frame.range! > 0) {
      projectedRange = frame.range!; projectedArc = THREE.MathUtils.clamp(frame.arc ?? Math.PI * .75, 0, Math.PI * 2);
      const inner = Math.max(0, projectedRange - .045), segments = reachEdge.segmentCount;
      for (let i = 0; i < segments; i++) {
        const a = yaw - projectedArc / 2 + projectedArc * i / segments, b = yaw - projectedArc / 2 + projectedArc * (i + 1) / segments;
        const point = (angle: number, radius: number) => [frame.player.x + Math.sin(angle) * radius, .96, frame.player.z + Math.cos(angle) * radius];
        reachEdge.positions.set([...point(a, inner), ...point(a, projectedRange), ...point(b, projectedRange), ...point(a, inner), ...point(b, projectedRange), ...point(b, inner)], i * 18);
      }
      reachEdge.geometry.attributes.position.needsUpdate = true; reachEdge.geometry.setDrawRange(0, segments * 6); reachEdge.mesh.visible = true;
      reachEdge.material.opacity = frame.reduced ? .1 : .18;
      reachSourcePositions.set([frame.bladeTip.x, frame.bladeTip.y, frame.bladeTip.z, frame.player.x + Math.sin(yaw) * projectedRange, .96, frame.player.z + Math.cos(yaw) * projectedRange]);
      reachSourceGeometry.attributes.position.needsUpdate = true; reachSource.visible = true;
    }
    if (isAttack && frame.bladeTip && id && !['skill', 'frost-field', 'thermal-burst', 'overload-burst', 'ultimate', 'field-ultimate', 'parry', 'feint'].includes(id)) {
      const path = CUT_PATHS[id] ?? CUT_PATHS.light1;
      const amount = frame.reduced ? 1 : frame.phase === 'startup' ? THREE.MathUtils.clamp((p - .42) * 1.7, .12, .62) : frame.phase === 'active' ? .82 + .18 * p : 1;
      const depth = id === 'thrust' || id === 'dash-attack' ? 1.02 : .84;
      const width = heavy ? .21 : id === 'light3' ? .145 : .12;
      const attackFade = fade * opacity * (frame.phase === 'startup' ? .5 + p * .5 : 1);
      updateCurve(slashOuter, frame, yaw, path, width * 1.52, depth - .045, amount);
      updateCurve(slashBody, frame, yaw, path, width, depth, amount);
      updateCurve(slashCore, frame, yaw, path, width * .28, depth + .026, amount);
      slashOuter.material.opacity = .78 * attackFade; slashBody.material.opacity = (heavy ? .98 : .88) * attackFade; slashCore.material.opacity = .98 * attackFade;
      const echoFade = frame.reduced ? .18 : frame.phase === 'recovery' ? fade : frame.phase === 'active' ? .12 + p * .12 : .08;
      updateCurve(echoSlash, frame, yaw, path, width * 1.92, depth - .09, amount, -.045, -.035);
      echoSlash.material.opacity = (frame.reduced ? .12 : .32) * echoFade;
    }

    if (frame.campaign && id === 'skill' && frame.phase !== 'idle') {
      activeEffectName = 'U · record scan';
      const scanP = frame.reduced ? 1 : frame.phase === 'startup' ? p : frame.phase === 'active' ? 1 : Math.max(0, 1 - p * 2.1);
      const yawF = Math.atan2(frame.facing.x, frame.facing.z), fx = Math.sin(yawF), fz = Math.cos(yawF), rx = Math.cos(yawF), rz = -Math.sin(yawF);
      const hand = frame.bladeBase ?? frame.bladeTip;
      const topX = hand?.x ?? frame.player.x + fx * .18, topY = hand?.y ?? 1.45, topZ = hand?.z ?? frame.player.z + fz * .18;
      const footX = frame.player.x + fx * .2, footZ = frame.player.z + fz * .2;
      const scanEndY = topY - (topY - .055) * scanP;
      const beamBottomX = footX + fx * scanP * .12, beamBottomZ = footZ + fz * scanP * .12;
      writeBeam(scanOuter, topX, topY, topZ, beamBottomX, scanEndY, beamBottomZ, .13);
      writeBeam(scanCore, topX + rx * .012, topY, topZ + rz * .012, beamBottomX + rx * .012, scanEndY, beamBottomZ + rz * .012, .038);
      scanOuter.material.opacity = .62 * opacity * scanP; scanCore.material.opacity = .9 * opacity * scanP;
      const bandY = Math.max(.07, topY - (topY - .07) * scanP);
      writeBand(scanBand, frame, yawF, bandY, .3 + .46 * scanP, .2, .055);
      scanBand.material.opacity = .82 * opacity * (frame.phase === 'recovery' ? scanP : 1);
      if (frame.phase === 'active' || frame.phase === 'recovery') {
        const radius = frame.reduced ? .62 : .28 + .48 * (frame.phase === 'active' ? p : 1 - p);
        updateGroundArc(scanGround, frame, yawF, radius, -1.1, 1.1, .035);
        scanGround.material.opacity = (frame.reduced ? .22 : .43) * (frame.phase === 'recovery' ? 1 - p : .9);
      }
    }

    if (frame.campaign && id === 'frost-field' && frame.phase !== 'idle') {
      activeEffectName = 'O · predictive link fracture';
      const dx = frame.boss.x - frame.player.x, dz = frame.boss.z - frame.player.z, distance = Math.hypot(dx, dz);
      const length = Math.min(3.1, Math.max(.8, distance - .6));
      const fracture = frame.reduced ? .24 : frame.phase === 'active' ? p : frame.phase === 'startup' ? p * .16 : Math.max(0, 1 - p * 2.2);
      const layerShift = frame.reduced ? 0 : .012;
      writeLink(linkOuter, frame, dx, dz, length, fracture, .104, -.016);
      writeLink(linkCore, frame, dx, dz, length, fracture, .044, 0);
      writeLink(linkGlint, frame, dx, dz, length, fracture, .012, layerShift);
      linkOuter.material.opacity = .66 * opacity * fade; linkCore.material.opacity = .82 * opacity * fade; linkGlint.material.opacity = (frame.reduced ? .35 : .78) * fade;
    }

    if (frame.campaign && hot && frame.phase !== 'idle') {
      activeEffectName = 'P · directed proof break';
      // The rule impact happens at the first active tick. Travel during the
      // windup so the proof mark arrives with that impact, rather than after it.
      const travel = frame.reduced ? 1 : frame.phase === 'startup' ? p : 1;
      const frameFade = frame.phase === 'recovery' ? Math.max(0, 1 - p * 2.2) : frame.phase === 'startup' ? .48 + .38 * p : 1;
      const range = Math.max(0, (frame.range ?? 3.8) - .52);
      const distance = .52 + travel * range;
      const size = frame.phase === 'startup' ? .64 + p * .1 : .72 + Math.sin(p * Math.PI) * .1;
      const fracture = frame.phase === 'active' ? p * .12 : frame.phase === 'recovery' ? .12 + p * .16 : 0;
      const turn = frame.reduced ? 0 : (frame.phase === 'active' ? (p - .5) * .12 : 0);
      updateFrameLayer(frameOuter, frame, yaw, distance, size, size * .78, .22, .105, fracture, turn);
      updateFrameLayer(frameBody, frame, yaw, distance, size, size * .78, .22, .06, fracture, turn);
      updateFrameLayer(frameCore, frame, yaw, distance, size, size * .78, .22, .022, fracture, turn);
      writeDirectionMark(frameMark, frame, yaw, distance, size, .028);
      frameOuter.material.opacity = .72 * frameFade * opacity; frameBody.material.opacity = .88 * frameFade * opacity; frameCore.material.opacity = .92 * frameFade * opacity; frameMark.material.opacity = .88 * frameFade * opacity;
    }

    if (frame.campaign && ultimate && frame.phase !== 'idle') {
      activeEffectName = 'I · verdict rift';
      const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const centerX = frame.player.x + fx * 1.05, centerZ = frame.player.z + fz * 1.05;
      if (frame.phase === 'startup') {
        const pCharge = frame.reduced ? 1 : p;
        for (let i = 0; i < 3; i++) {
          const side = i - 1, sx = centerX + rx * side * (1.15 - pCharge * .82), sz = centerZ + rz * side * (1.15 - pCharge * .82);
          const ex = centerX + rx * side * .12, ez = centerZ + rz * side * .12;
          writeBeam(convergence[i], sx, .45 + (2 - i) * .42, sz, ex, 1.08 + (i - 1) * .035, ez, .08 - i * .012);
          convergence[i].material.opacity = (frame.reduced ? .42 : .78) * (.35 + pCharge * .65);
        }
      } else {
        const activeP = frame.phase === 'active' ? p : 1;
        // The full fracture appears with the hit; later active frames settle
        // and split its edges instead of delaying the visual strike.
        const open = frame.reduced ? .68 : frame.phase === 'recovery' ? .78 * Math.max(0, 1 - p * 2.8) : 1 - activeP * .22;
        const distance = 1.1 + (frame.reduced ? 0 : activeP * .42);
        const edgeJitter = frame.reduced ? 0 : .8;
        updateRift(riftOuter, frame, yaw, distance, .2 * open, -1, 0, .12, edgeJitter);
        updateRift(riftOuter, frame, yaw, distance, .2 * open, 1, 1, .12, edgeJitter);
        updateRift(riftEdge, frame, yaw, distance, .2 * open, -1, 0, .052, edgeJitter);
        updateRift(riftEdge, frame, yaw, distance, .2 * open, 1, 1, .052, edgeJitter);
        updateRift(riftCore, frame, yaw, distance, .2 * open, -1, 0, .018, edgeJitter * .4);
        updateRift(riftCore, frame, yaw, distance, .2 * open, 1, 1, .018, edgeJitter * .4);
        const riftFade = frame.phase === 'recovery' ? Math.max(0, 1 - p * 3.1) : 1;
        riftOuter.material.opacity = .82 * riftFade * opacity; riftEdge.material.opacity = .92 * riftFade * opacity; riftCore.material.opacity = (frame.reduced ? .54 : .96) * riftFade;
      }
    }

    for (const [key, born] of seen) if (frame.tick - born > 180) seen.delete(key);
    for (const event of frame.impacts) {
      if (event.kind !== 'impact' || !event.moveId) continue;
      if (event.hit === true && (event.damage ?? 0) > 0) emit(`hit:${event.tick}:${event.moveId}`, event.tick, 'hit', frame.boss.x, frame.boss.z, yaw, frame.tick, ['heavy', 'charged-heavy', 'guard-heavy', 'stagger-punish', 'frost-shatter'].includes(event.moveId));
      else if (event.hit === false) {
        const point = frame.bladeTip;
        const x = point ? point.x : frame.player.x + Math.sin(yaw) * .8;
        const z = point ? point.z : frame.player.z + Math.cos(yaw) * .8;
        emit(`miss:${event.tick}:${event.moveId}`, event.tick, 'miss', x, z, yaw, frame.tick, false);
      }
    }
    for (const event of frame.protocolEvents) {
      if (event.kind === 'verdict' && (event.damage ?? 0) > 0) emit(`verdict:${event.id}`, event.tick, 'verdict', event.x, event.z, yaw, frame.tick, true);
    }
    for (const slot of impactSlots) {
      const ageTicks = frame.tick - slot.born, lifespan = slot.kind === 'miss' ? 9 : 24;
      if (slot.born < 0 || ageTicks < 0 || ageTicks >= lifespan) { slot.group.visible = false; continue; }
      const t = ageTicks / lifespan, eased = 1 - (1 - t) * (1 - t);
      slot.group.visible = true; slot.group.position.set(slot.x, slot.kind === 'miss' ? .92 : 1.05, slot.z); slot.group.rotation.set(0, slot.yaw, 0);
      writeShards(slot, eased, slot.kind);
      if (slot.kind === 'miss') {
        slot.ring.visible = false; slot.core.visible = false; slot.shardMaterial.color.set('#76aeb0'); slot.shardMaterial.opacity = (frame.reduced ? .18 : .33) * (1 - t); slot.group.position.x += Math.sin(slot.yaw) * t * .16; slot.group.position.z += Math.cos(slot.yaw) * t * .16;
      } else {
        const verdict = slot.kind === 'verdict', baseColor = verdict ? '#d3c397' : slot.heavy ? '#d6bd7f' : '#65e7dc';
        slot.ring.visible = true; slot.ringMaterial.color.set(baseColor); slot.ringMaterial.opacity = (frame.reduced ? .32 : verdict ? .76 : .88) * (1 - t);
        slot.ring.scale.setScalar(frame.reduced ? .9 : .6 + eased * (verdict ? 2.1 : 1.45));
        slot.core.visible = t < .46; slot.core.scale.setScalar(Math.max(.05, 1.35 * (1 - t * 2.2))); slot.coreMaterial.color.set(verdict ? '#fff1ce' : '#f2fff5'); slot.coreMaterial.opacity = (1 - t * 2.2) * (frame.reduced ? .58 : 1);
        slot.shardMaterial.color.set(verdict ? '#ddc99c' : baseColor); slot.shardMaterial.opacity = (frame.reduced ? .4 : .94) * (1 - t);
      }
    }
  }

  return {
    render, reset,
    diagnostics: () => ({
      historyCapacity: historyCountMax, eventCapacity: EVENT_CAPACITY, historySamples: historyCount, bladeTracked,
      trailVertices: trailGeometry.drawRange.count, projectedEdge: reachEdge.mesh.visible, projectedRange, projectedArc,
      activePanels: allLayers.filter(layer => layer.mesh.visible).length,
      activeEvents: impactSlots.filter(slot => slot.group.visible).length,
      activeEventDetails: impactSlots.filter(slot => slot.group.visible).map(slot => ({ kind: slot.kind, born: slot.born })),
      activeEffectName, spawned, dropped, tick: lastTick, disposed
    }),
    dispose() {
      if (disposed) return; disposed = true; scene.remove(root);
      for (const resource of resources) resource.dispose(); resources.clear(); seen.clear();
    }
  };
}
