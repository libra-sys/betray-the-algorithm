import * as THREE from 'three';
import type { EnemyPlan, EnemyPoint } from './enemy-combat';

/** ORACLE's visible discharge follows only the already committed hit geometry.
 * These strokes describe an executed attack, including a miss; they do not
 * produce contact rewards or change the simulation. */
export interface EnemyVfxFrame {
  tick: number; menu: boolean; reduced: boolean; active: boolean;
  plan: EnemyPlan | null; boss: EnemyPoint;
}

const SEGMENTS = 56, CAPACITY = 14;
export function createEnemyCombatVfx(scene: THREE.Scene) {
  const root = new THREE.Group(); root.name = 'oracle-authored-discharge'; scene.add(root);
  const slots = Array.from({ length: CAPACITY }, () => {
    const positions = new Float32Array(SEGMENTS * 18), uvs = new Float32Array(SEGMENTS * 12);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color('#f3b179') }, opacity: { value: 1 }, clock: { value: 0 } },
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform vec3 color;uniform float opacity,clock;
        void main(){float taper=pow(max(0.,sin(q.x*3.14159265)),.45);
        float transverse=pow(max(0.,sin(q.y*3.14159265)),.6);
        float core=exp(-abs(q.y-.48)*19.);
        float grain=.86+.14*sin(q.x*91.-clock*18.+q.y*13.);
        float a=opacity*taper*transverse*grain;if(a<.008)discard;
        gl_FragColor=vec4(mix(color,vec3(1.,.98,.86),core*.92),a);}`,
    });
    const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; root.add(mesh);
    return { mesh, geometry, material, positions, uvs };
  });
  let used = 0, lastTick = -1, lastPlan: number | null = null, lastKind = '', executedLobes = 0, disposed = false;
  const pointA = new THREE.Vector3(), pointB = new THREE.Vector3();
  function stroke(path: (t: number, out: THREE.Vector3) => void, width: number, alpha: number, color: string, vertical = true) {
    if (used >= slots.length || alpha <= .002) return;
    const slot = slots[used++]; slot.mesh.visible = true; slot.material.uniforms.color.value.set(color); slot.material.uniforms.opacity.value = alpha;
    slot.material.uniforms.clock.value = lastTick / 60;
    for (let i = 0; i < SEGMENTS; i++) {
      const u = i / SEGMENTS, v = (i + 1) / SEGMENTS;
      path(u, pointA); path(v, pointB);
      const wa = width * Math.pow(Math.max(.002, Math.sin(u * Math.PI)), .65), wb = width * Math.pow(Math.max(.002, Math.sin(v * Math.PI)), .65);
      const dx = pointB.x - pointA.x, dz = pointB.z - pointA.z, length = Math.hypot(dx, dz) || 1;
      const nx = vertical ? 0 : -dz / length, ny = vertical ? 1 : .04, nz = vertical ? 0 : dx / length;
      for (let j = 0; j < 6; j++) {
        const end = j === 2 || j === 4 || j === 5, side = j === 1 || j === 2 || j === 4 ? 1 : -1;
        const p = end ? pointB : pointA, w = end ? wb : wa, n = i * 6 + j;
        slot.positions.set([p.x + nx * w * side, p.y + ny * w * side, p.z + nz * w * side], n * 3);
        slot.uvs.set([end ? v : u, side > 0 ? 1 : 0], n * 2);
      }
    }
    slot.geometry.attributes.position.needsUpdate = true; slot.geometry.attributes.uv.needsUpdate = true;
  }
  function reset() { slots.forEach(s => s.mesh.visible = false); used = 0; lastPlan = null; lastKind = ''; executedLobes = 0; lastTick = -1; }
  function render(frame: EnemyVfxFrame) {
    if (disposed) return;
    if (frame.tick < lastTick) reset();
    lastTick = frame.tick; used = 0; slots.forEach(s => s.mesh.visible = false); executedLobes = 0;
    const plan = frame.plan;
    if (frame.menu || !frame.active || !plan) { lastPlan = null; lastKind = ''; return; }
    lastPlan = plan.id; lastKind = plan.kind;
    const reduced = frame.reduced, gain = reduced ? .34 : 1;
    for (const hit of plan.hits) {
      const age = (frame.tick - hit.time) / 60, area = hit.area;
      const color = hit.parryable ? '#ffb37b' : '#ed6588';
      const cx = area.x, cz = area.z;
      const direction = area.type === 'circle' ? { x: cx - frame.boss.x, z: cz - frame.boss.z } : area.direction;
      const yaw = Math.atan2(direction.x, direction.z), dx = Math.sin(yaw), dz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
      // A short, shaped charge rises from the committed origin, never from a
      // newly observed player position. Actual danger remains on the floor.
      if (age < 0 && age > -.38 && (plan.kind === 'red-wave' || plan.kind === 'locked-landing' || plan.kind === 'shock-seal')) {
        const charge = 1 + age / .38;
        for (let lane = 0; lane < 2; lane++) stroke((t, out) => {
          const a = yaw + t * Math.PI * 1.6 + lane * Math.PI, r = .2 + (1 - t) * .48;
          out.set(frame.boss.x + Math.sin(a) * r, .6 + t * .9, frame.boss.z + Math.cos(a) * r);
        }, .035, charge * .36 * gain, color);
      }
      if (age < 0 || age > .36) continue;
      executedLobes++;
      const p = age / .36, fade = (1 - p) ** 1.7;
      if (area.type === 'cone') {
        const reverse = hit.index % 2 === 1 ? -1 : 1, maxArc = area.halfAngle * 2;
        for (let layer = 0; layer < 3; layer++) {
          const radius = Math.min(area.range, area.range * (.66 + p * .25) - layer * .09);
          stroke((t, out) => {
            const a = yaw + reverse * ((t - .5) * maxArc + (p - .2) * .28);
            const tilt = reverse * (t - .5) * (plan.kind === 'double-slash' ? 1.05 : .65);
            out.set(cx + Math.sin(a) * radius, 1.02 + tilt + layer * .08, cz + Math.cos(a) * radius);
          }, (layer ? .038 : .15) * (reduced ? .65 : 1), fade * gain * (layer ? .3 : .76), layer ? '#fce3c2' : color);
        }
      } else if (area.type === 'lane') {
        const length = area.length, deleteLine = plan.kind === 'red-wave';
        for (let layer = 0; layer < 3; layer++) stroke((t, out) => {
          const along = .15 + t * (length - .15), spread = Math.sin(t * Math.PI) * area.width * .32;
          out.set(cx + dx * along + sx * (layer - 1) * spread, deleteLine ? .25 + Math.sin(t * Math.PI) * (1 - p) * 1.3 : .94 + (layer - 1) * .06, cz + dz * along + sz * (layer - 1) * spread);
        }, deleteLine ? .12 * (1 - p) + .025 : .055, fade * gain * (deleteLine ? .62 : .84), color);
      } else {
        // Distinct audit slam / seal / two-point inquiry silhouettes: descending
        // talons, a horizontal fracture, then a low receding circular wake.
        const inquiry = plan.kind === 'shock-seal', seal = plan.kind === 'frost-seal';
        const spokes = inquiry ? 3 : seal ? 4 : 5;
        for (let i = 0; i < spokes; i++) stroke((t, out) => {
          const angle = i * Math.PI * 2 / spokes + yaw, radius = area.radius * (.2 + t * .75);
          const height = (1 - t) ** 1.4 * (inquiry ? 2.1 : seal ? 1.1 : 1.7) * (1 - p);
          out.set(cx + Math.sin(angle) * radius, .08 + height, cz + Math.cos(angle) * radius);
        }, inquiry ? .055 : .08, fade * .65 * gain, color);
        stroke((t, out) => { const a = t * Math.PI * 2, r = area.radius * (.65 + .35 * p); out.set(cx + Math.sin(a) * r, .065, cz + Math.cos(a) * r); }, .04, fade * .55 * gain, color, false);
      }
    }
  }
  return { render, reset, diagnostics: () => ({ kind: lastKind, planId: lastPlan, visibleRibbons: used, capacity: CAPACITY, executedLobes, disposed }), dispose() { if (disposed) return; disposed = true; scene.remove(root); for (const s of slots) { s.geometry.dispose(); s.material.dispose(); } } };
}
