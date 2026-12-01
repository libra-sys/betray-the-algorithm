/** ZERO-specific geometric initial weights. A candidate rig, not production skinning. */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { rigCharacter } from './rig-character.mjs';
import { parseGlb } from './optimize-character.mjs';

const inputPath = resolve(process.argv[2] ?? 'work/zero-seam-preserved.glb');
const outputPath = resolve(process.argv[3] ?? 'work/zero-rigged.glb');
const { json } = parseGlb(await readFile(inputPath));
const position = json.accessors[json.meshes[0].primitives[0].attributes.POSITION];
const base = position.min[1], height = position.max[1] - base;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function segmentDistance(p, a, b) {
  const d = b.map((n, i) => n - a[i]);
  const t = clamp(d.reduce((sum, n, i) => sum + n * (p[i] - a[i]), 0) / d.reduce((sum, n) => sum + n * n, 0));
  return Math.hypot(...p.map((n, i) => n - a[i] - t * d[i]));
}
function weightForVertex(p) {
  const x = p.x / height, y = (p.y - base) / height, z = p.z / height, ax = Math.abs(x);
  const side = x >= 0 ? 'Left' : 'Right';
  // Short hair, scalp and face stay with the head; a small neck blend avoids a hard collar seam.
  if (y >= .815 && ax < .155) {
    const head = smooth(.82, .875, y);
    return [{ bone: 'Head', weight: head }, { bone: 'Neck', weight: 1 - head }];
  }
  // These chains classify only the arm corridor; distant skirt/torso vertices never use nearest-arm weights.
  const point = [ax, y, z];
  const shoulder = [.14, .76, 0], elbow = [.19, .64, 0], wrist = [.235, .50, .015], hand = [.24, .465, .02];
  const armDistance = Math.min(segmentDistance(point, shoulder, elbow), segmentDistance(point, elbow, wrist), segmentDistance(point, wrist, hand));
  const rearCoat = y > .32 && y < .62 && z < -.055 && ax > .095;
  if (!rearCoat && y > .425 && y < .805 && ax > .105 && armDistance < .067) {
    const handWeight = 1 - smooth(.49, .56, y), upperWeight = smooth(.61, .69, y);
    const chestWeight = smooth(.755, .81, y) * .65, armWeight = 1 - chestWeight;
    return [
      { bone: `${side}UpperArm`, weight: upperWeight * (1 - handWeight) * armWeight },
      { bone: `${side}Forearm`, weight: (1 - upperWeight) * (1 - handWeight) * armWeight },
      { bone: `${side}Hand`, weight: handWeight * armWeight },
      { bone: 'Chest', weight: chestWeight },
    ];
  }
  // Back/side coat tails remain attached to the pelvis rather than being pulled by elbows or knees.
  if (rearCoat || y > .32 && y < .54 && ax > .135) return [{ bone: 'Hips', weight: 1 }];
  if (y < .535) {
    const hip = smooth(.475, .54, y), thigh = smooth(.245, .315, y), foot = 1 - smooth(.07, .13, y);
    const pelvis = ax < .018 && y > .445 ? Math.max(hip, .8) : hip;
    return [
      { bone: 'Hips', weight: pelvis },
      { bone: `${side}Thigh`, weight: thigh * (1 - foot) * (1 - pelvis) },
      { bone: `${side}Shin`, weight: (1 - thigh) * (1 - foot) * (1 - pelvis) },
      { bone: `${side}Foot`, weight: foot * (1 - pelvis) },
    ];
  }
  if (y < .655) { const spine = smooth(.555, .655, y); return [{ bone: 'Hips', weight: 1 - spine }, { bone: 'Spine', weight: spine }]; }
  if (y < .795) { const chest = smooth(.66, .755, y); return [{ bone: 'Spine', weight: 1 - chest }, { bone: 'Chest', weight: chest }]; }
  const neck = smooth(.795, .85, y); return [{ bone: 'Chest', weight: 1 - neck }, { bone: 'Neck', weight: neck }];
}

const report = await rigCharacter({ inputPath, outputPath, profile: { name: 'ZERO_GeometricInitialRig', weightForVertex } });
console.log(JSON.stringify(report));
