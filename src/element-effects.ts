import * as THREE from 'three';

/** Structural inputs deliberately keep the visual layer independent of combat rules. */
export interface ElementFieldVisual { id: number | string; owner: 'player' | 'boss'; element: 'shock' | 'frost' | 'heat'; x: number; z: number; radius: number; createdAt: number; expiresAt: number }
export interface ElementEventVisual { id: number | string; tick: number; owner: 'player' | 'boss'; kind: 'field' | 'reaction' | 'detonation' | 'detonate' | 'pulse' | 'expire'; element?: 'shock' | 'frost' | 'heat'; reaction?: string; x: number; z: number; radius?: number; damage?: number }
export interface ElementEffectsFrame { tick: number; fields: readonly ElementFieldVisual[]; events: readonly ElementEventVisual[]; reduced: boolean }
const PALETTE = { shock: '#e2c76c', frost: '#86c7df', heat: '#e99572' };
const FIELD_CAP = 8, BURST_CAP = 12, SEGMENTS = 96, PARTICLES = 10;

/** Ground-only, fixed-capacity effects. No effect controls damage, collision or game time. */
export function createElementEffects(scene: THREE.Scene) {
  const root = new THREE.Group(); root.name = 'element-effects'; scene.add(root);
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  const keep = <T extends THREE.BufferGeometry | THREE.Material>(v: T): T => { resources.add(v); return v; };
  const mat = (color: string, opacity: number) => keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const diskGeometry = keep(new THREE.CircleGeometry(1, SEGMENTS));
  const ringGeometry = keep(new THREE.RingGeometry(.975, 1, SEGMENTS));
  const arcGeometry = keep(new THREE.RingGeometry(.65, .665, 48, 1, 0, Math.PI * .65));
  const shardGeometry = keep(new THREE.OctahedronGeometry(.045));
  const fields = Array.from({ length: FIELD_CAP }, () => {
    const group = new THREE.Group(); group.visible = false; root.add(group);
    const fillMaterial = mat('#ffffff', .09), edgeMaterial = mat('#ffffff', .65), flowMaterial = mat('#ffffff', .4);
    const fill = new THREE.Mesh(diskGeometry, fillMaterial), edge = new THREE.Mesh(ringGeometry, edgeMaterial);
    const countdownGeometry = keep(ringGeometry.clone()), countdownMaterial = mat('#ffffff', .65), countdown = new THREE.Mesh(countdownGeometry, countdownMaterial);
    const flow = new THREE.Mesh(arcGeometry, flowMaterial);
    for (const [i, mesh] of [fill, edge, countdown, flow].entries()) { mesh.rotation.x = -Math.PI / 2; mesh.position.y = .015 + i * .003; mesh.renderOrder = 1; group.add(mesh); }
    countdown.scale.setScalar(.94);
    return { group, fillMaterial, edgeMaterial, flowMaterial, countdownMaterial, countdownGeometry, flow };
  });
  const bursts = Array.from({ length: BURST_CAP }, () => {
    const group = new THREE.Group(); group.visible = false; root.add(group);
    const material = mat('#ffffff', .8), ring = new THREE.Mesh(ringGeometry, material), echo = new THREE.Mesh(ringGeometry, material);
    ring.rotation.x = echo.rotation.x = -Math.PI / 2; ring.position.y = .045; echo.position.y = .07;
    const shards = new THREE.InstancedMesh(shardGeometry, material, PARTICLES); shards.frustumCulled = false;
    const arcPositions = new Float32Array(24 * 3), geometry = keep(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
    const lineMaterial = keep(new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, toneMapped: false }));
    const arcs = new THREE.LineSegments(geometry, lineMaterial); arcs.frustumCulled = false;
    for (const mesh of [ring, echo, shards, arcs]) { mesh.renderOrder = 2; group.add(mesh); }
    return { group, material, lineMaterial, ring, echo, shards, arcs, arcPositions, born: -1, life: 42, radius: 1, style: 'heat', key: '' };
  });
  const transform = new THREE.Object3D();
  let lastTick = -1, disposed = false, spawned = 0, dropped = 0, ignoredExpiry = 0;
  const seen = new Map<string, number>();
  function clear() { for (const s of fields) s.group.visible = false; for (const s of bursts) { s.group.visible = false; s.born = -1; } seen.clear(); spawned = 0; dropped = 0; ignoredExpiry = 0; }
  function render(frame: ElementEffectsFrame) {
    if (disposed || !Number.isFinite(frame.tick)) return;
    const { tick, reduced } = frame;
    if (tick < lastTick || tick === 0 && lastTick > 0) clear();
    lastTick = tick;
    let fieldIndex = 0;
    for (const f of frame.fields) {
      if (fieldIndex === FIELD_CAP) break;
      if (f.expiresAt <= tick || f.createdAt > tick || !Number.isFinite(f.radius) || f.radius <= 0) continue;
      const s = fields[fieldIndex++], ratio = THREE.MathUtils.clamp((f.expiresAt - tick) / Math.max(1, f.expiresAt - f.createdAt), 0, 1), color = PALETTE[f.element];
      s.group.visible = true; s.group.position.set(f.x, 0, f.z); s.group.scale.setScalar(f.radius);
      s.fillMaterial.color.set(color); s.fillMaterial.opacity = f.owner === 'boss' ? .065 : .09;
      s.edgeMaterial.color.set(f.owner === 'boss' ? '#b85262' : '#c5d2cf');
      s.countdownMaterial.color.set(color); s.flowMaterial.color.set(color);
      s.countdownGeometry.setDrawRange(0, Math.max(0, Math.floor(SEGMENTS * ratio)) * 6);
      s.flow.rotation.z = reduced ? 0 : (tick - f.createdAt) / 120 * (f.element === 'heat' ? -1 : 1);
      s.flowMaterial.opacity = reduced ? .2 : .35;
    }
    for (let i = fieldIndex; i < FIELD_CAP; i++) fields[i].group.visible = false;
    for (const [key, when] of seen) if (tick - when > 180) seen.delete(key);
    for (const e of frame.events) {
      const key = `${e.owner}:${e.id}`;
      if (seen.has(key) || e.tick > tick || tick - e.tick > 90) continue;
      seen.set(key, e.tick);
      if (seen.size > 256) seen.delete(seen.keys().next().value!);
      if (e.kind === 'expire') { ignoredExpiry++; continue; }
      if (e.kind === 'field') continue;
      const slot = bursts.find(s => s.born < 0 || tick - s.born >= s.life);
      if (!slot) { dropped++; continue; }
      const reaction = e.reaction?.toLowerCase() ?? '';
      slot.style = (e.kind === 'detonation' || e.kind === 'detonate') ? 'detonation' : /overload|过载/.test(reaction) ? 'overload' : /melt|融/.test(reaction) ? 'melt' : /superconduct|超导/.test(reaction) ? 'superconduct' : /shatter|碎裂/.test(reaction) ? 'shatter' : /conduct|导电/.test(reaction) ? 'conduct' : e.element ?? 'shock';
      slot.born = e.tick; slot.life = e.kind === 'pulse' ? 24 : 42; slot.radius = THREE.MathUtils.clamp(e.radius ?? .85, .35, 4); slot.key = key;
      slot.group.position.set(e.x, 0, e.z); spawned++;
    }
    for (const s of bursts) {
      const age = tick - s.born; if (s.born < 0 || age < 0 || age >= s.life) { s.group.visible = false; continue; }
      s.group.visible = true;
      const p = age / s.life, frost = ['frost', 'superconduct', 'shatter'].includes(s.style), electric = ['shock', 'conduct', 'superconduct', 'overload'].includes(s.style), explosive = ['overload', 'detonation'].includes(s.style);
      const color = frost ? '#9dd9e8' : electric && !explosive ? '#dfce88' : s.style === 'melt' ? '#e8b295' : '#e69a7b';
      s.material.color.set(color); s.lineMaterial.color.set(color);
      s.material.opacity = reduced ? .28 * (1 - p) : .75 * (1 - p); s.lineMaterial.opacity = reduced ? 0 : .8 * (1 - p);
      const expansion = reduced ? .65 : .2 + .8 * (1 - (1 - p) ** 2);
      s.ring.scale.setScalar(s.radius * expansion); s.echo.scale.setScalar(s.radius * (reduced ? .5 : .12 + p * .65));
      s.echo.visible = explosive || s.style === 'melt'; s.shards.visible = frost && !reduced; s.arcs.visible = electric && !reduced;
      for (let i = 0; i < PARTICLES; i++) {
        const a = i * Math.PI * 2 / PARTICLES, d = s.radius * (.2 + p * .55);
        transform.position.set(Math.cos(a) * d, .06 + Math.sin(Math.PI * p) * (s.style === 'shatter' ? .24 : .13), Math.sin(a) * d);
        transform.rotation.set(p * 2 + i, i, p); transform.scale.setScalar((1 - p) * (s.style === 'shatter' ? 1.6 : 1)); transform.updateMatrix(); s.shards.setMatrixAt(i, transform.matrix);
      }
      s.shards.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI * 2 / 12, start = i * 6, d = s.radius * (.25 + p * .55), zig = Math.sin(i * 17 + Math.floor(age / 4) * 3) * .1;
        s.arcPositions[start] = Math.cos(a) * d * .45; s.arcPositions[start + 1] = .08; s.arcPositions[start + 2] = Math.sin(a) * d * .45;
        s.arcPositions[start + 3] = Math.cos(a + zig) * d; s.arcPositions[start + 4] = .1 + (i % 2) * .04; s.arcPositions[start + 5] = Math.sin(a + zig) * d;
      }
      s.arcs.geometry.attributes.position.needsUpdate = true;
    }
  }
  return { render, reset: () => { clear(); lastTick = -1; }, diagnostics: () => ({ fieldCapacity: FIELD_CAP, burstCapacity: BURST_CAP, activeFields: fields.filter(s => s.group.visible).length, activeBursts: bursts.filter(s => s.group.visible).map(s => ({ key: s.key, style: s.style, born: s.born })), spawned, dropped, ignoredExpiry, seen: seen.size, tick: lastTick, disposed }), dispose() { if (disposed) return; disposed = true; scene.remove(root); resources.forEach(r => r.dispose()); resources.clear(); seen.clear(); } };
}
