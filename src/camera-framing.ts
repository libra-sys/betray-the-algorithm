import * as THREE from 'three';

export interface FramingActor { x: number; z: number; height: number; radius: number }
const probe = new THREE.Vector3();
/** Measure an authored body envelope in the actual camera pose; never changes the orbit or actor positions. */
export function portraitEncounterFov(camera: THREE.PerspectiveCamera, actors: readonly FramingActor[], verticalLimit = .34) {
  camera.updateMatrixWorld(true);
  const baseFov = 45, maximumFov = 78, tan = Math.tan(THREE.MathUtils.degToRad(baseFov / 2));
  let maxX = 0, maxY = 0, behind = 0, minimumDepth = Infinity;
  for (const actor of actors) for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [.03, actor.height]) {
    probe.set(actor.x + x * actor.radius, y, actor.z + z * actor.radius).applyMatrix4(camera.matrixWorldInverse);
    const depth = -probe.z; minimumDepth = Math.min(minimumDepth, depth);
    if (depth <= camera.near) { behind++; continue; }
    maxX = Math.max(maxX, Math.abs(probe.x) / (depth * tan * camera.aspect));
    maxY = Math.max(maxY, Math.abs(probe.y) / (depth * tan));
  }
  const scale = behind ? Infinity : Math.max(1, maxX / .88, maxY / verticalLimit);
  const requiredFov = THREE.MathUtils.radToDeg(2 * Math.atan(tan * scale));
  return { actorCount: actors.length, fov: THREE.MathUtils.clamp(requiredFov, baseFov, maximumFov), requiredFov, limited: requiredFov > maximumFov, behind, minimumDepth, baseEnvelope: { x: maxX, y: maxY }, limits: { x: .88, y: verticalLimit } };
}
