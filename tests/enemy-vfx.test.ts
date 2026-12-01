import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import * as THREE from 'three';
import { createEnemyCombatVfx } from '../src/enemy-combat-vfx';
import type { EnemyPlan } from '../src/enemy-combat';

const plan: EnemyPlan = {
  id: 12, kind: 'double-slash', label: '二连', policyAction: 'attack', startedAt: 0, firstTime: 48,
  recoverUntil: 144,
  hits: [48, 78].map((time, index) => ({ id: `12:${index}`, time, index, damage: 8, parryable: true,
    area: { type: 'cone' as const, x: 2, z: -1, direction: { x: 0, z: 1 }, range: 2.6, halfAngle: .7 } })),
};
test('ORACLE discharge stays on committed geometry when the caster has moved', () => {
  const scene = new THREE.Scene(), fx = createEnemyCombatVfx(scene), before = JSON.stringify(plan);
  const frame = { tick: 49, menu: false, reduced: false, active: true, plan, boss: { x: 2, z: -1 } };
  fx.render(frame);
  const root = scene.getObjectByName('oracle-authored-discharge')!;
  const mesh = root.children.find(child => child.visible) as THREE.Mesh<THREE.BufferGeometry>;
  const original = Array.from(mesh.geometry.getAttribute('position').array);
  fx.render({ ...frame, boss: { x: -7, z: 8 } });
  assert.deepEqual(Array.from(mesh.geometry.getAttribute('position').array), original);
  assert.equal(JSON.stringify(plan), before);
  assert.equal(fx.diagnostics().executedLobes, 1);
  fx.dispose();
});
test('a canceled plan, rewind, and menu cannot leave a ghost discharge', () => {
  const scene = new THREE.Scene(), fx = createEnemyCombatVfx(scene);
  const frame = { tick: 49, menu: false, reduced: false, active: true, plan, boss: { x: 2, z: -1 } };
  fx.render(frame); assert.ok(fx.diagnostics().visibleRibbons > 0);
  fx.render({ ...frame, active: false }); assert.equal(fx.diagnostics().visibleRibbons, 0);
  fx.render(frame); fx.render({ ...frame, tick: 0 }); assert.equal(fx.diagnostics().executedLobes, 0);
  fx.render(frame); fx.render({ ...frame, menu: true }); assert.equal(fx.diagnostics().visibleRibbons, 0);
  let disposed = 0;
  scene.getObjectByName('oracle-authored-discharge')!.children.forEach(child => {
    const mesh = child as THREE.Mesh; mesh.geometry.addEventListener('dispose', () => disposed++);
  });
  fx.dispose(); fx.dispose();
  assert.equal(disposed, 14); assert.equal(scene.children.length, 0);
});
