export type PuppetPose = {
  boss?: boolean;
  scale?: number;
  facing?: number;
  time?: number;
  moving?: boolean;
  attack?: number;
  feint?: number;
  dodge?: number;
  hurt?: number;
  casting?: boolean;
  exposed?: boolean;
  reduced?: boolean;
  alpha?: number;
};

const ink = '#152334';
const paper = '#edf0e9';
const shade = '#b9c5c8';
const cyan = '#4de0d6';
const coral = '#ff7182';

function path(c: CanvasRenderingContext2D, points: number[][], fill: string) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill();
}
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
}
function limb(c: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, width: number, color: string) {
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineWidth = width; c.lineCap = 'round'; c.strokeStyle = ink; c.stroke();
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineWidth = width - 3; c.lineCap = 'round'; c.strokeStyle = color; c.stroke();
}

/** Original editable paper-cut puppet, drawn from vector primitives at runtime. */
export function drawPuppet(c: CanvasRenderingContext2D, x: number, floor: number, pose: PuppetPose = {}) {
  const boss = !!pose.boss, t = pose.reduced ? 0 : pose.time ?? 0;
  const moving = !!pose.moving && !pose.reduced, attacking = (pose.attack ?? 0) > 0, feint = (pose.feint ?? 0) > 0;
  const dodging = (pose.dodge ?? 0) > 0, casting = !!pose.casting && !pose.reduced;
  const beat = moving ? Math.sin(t * 15) : Math.sin(t * 2.4) * .035;
  const bob = dodging ? 3 : Math.abs(beat) * 3;
  const sc = pose.scale ?? 1, face = pose.facing ?? (boss ? -1 : 1), accent = boss ? coral : cyan;
  c.save(); c.translate(x, floor - bob); c.scale(sc * face, sc); c.globalAlpha *= pose.alpha ?? 1;

  // Ground shadow, low and unobtrusive.
  c.globalAlpha *= .24; ellipse(c, 0, 0, boss ? 35 : 30, 5, '#07111c'); c.globalAlpha = pose.alpha ?? 1;

  // ORACLE's detached hair ribbons sit behind the body and sway as one paper layer.
  if (boss) {
    c.save(); c.rotate(Math.sin(t * 2) * .035);
    path(c, [[-9,-103],[-23,-89],[-33,-48],[-45,-16],[-35,-19],[-20,-51],[-13,-74]], '#222737');
    path(c, [[8,-103],[25,-90],[39,-49],[50,-25],[40,-28],[22,-55],[15,-76]], '#151d2d');
    c.restore();
  }

  // Legs with alternating hips/knees; the white coat panels stay separate from the limbs.
  const stride = moving ? Math.sin(t * 15) * 11 : attacking ? -4 : dodging ? -9 : 0;
  const tuck = dodging ? 9 : 0;
  limb(c, -8, -44, -12 + stride, -22, 10, boss ? '#293044' : '#293847');
  limb(c, -12 + stride, -22, -15 + stride, -3 + tuck, 9, boss ? '#32384a' : '#34485a');
  limb(c, 8, -44, 11 - stride, -22, 10, boss ? '#293044' : '#293847');
  limb(c, 11 - stride, -22, 15 - stride, -3 + tuck, 9, boss ? '#32384a' : '#34485a');
  path(c, [[-23,-5],[-5,-5],[-3,0],[-25,0]], '#111d2b');
  path(c, [[8,-5],[27,-5],[30,0],[7,0]], '#111d2b');

  // Small torso and the distinctive split paper coat / Oracle robe.
  path(c, [[-15,-91],[15,-91],[19,-52],[13,-40],[-13,-40],[-19,-53]], boss ? '#30364a' : paper);
  path(c, [[-8,-87],[1,-86],[3,-48],[-8,-48]], boss ? '#1b2436' : '#243344');
  path(c, [[-17,-81],[-28,-71],[-31,-38],[-17,-32],[-7,-54]], boss ? '#444356' : shade);
  path(c, [[14,-82],[26,-72],[31,-45],[22,-38],[11,-57]], boss ? '#272b3c' : '#f7f4e8');
  if (!boss) {
    path(c, [[-12,-48],[-2,-50],[-8,-13],[-24,-2],[-20,-31]], '#d3dcda');
    path(c, [[4,-49],[15,-48],[24,-11],[15,-2],[3,-24]], paper);
    // ZERO's hem has a clear angular lab-coat silhouette, not a trailing gown.
    path(c, [[-15,-44],[-3,-45],[-13,-15],[-26,-4],[-22,-23]], '#f8f7ee');
  } else {
    path(c, [[-15,-49],[-3,-52],[-11,-12],[-23,-2],[-20,-27]], '#3d4052');
    path(c, [[4,-50],[17,-49],[24,-11],[15,-1],[5,-24]], '#f0eee5');
    path(c, [[-5,-47],[3,-48],[5,-7],[-3,-2],[-9,-26]], '#8d4057');
  }
  // Collar, pockets and the glowing identity light.
  path(c, [[-9,-90],[0,-78],[8,-90],[4,-68],[-3,-65],[-7,-72]], boss ? '#f0eee5' : '#f2f4ed');
  path(c, [[-12,-66],[-6,-65],[-8,-55],[-14,-56]], boss ? '#495064' : '#d1dcda');
  c.fillStyle = accent; c.fillRect(8, -76, 5, 10); c.fillStyle = '#ddffff'; c.fillRect(9, -74, 2, 4);

  // Arms pivot at the shoulder for attack/feint/cast poses.
  const armAngle = attacking ? -.72 : feint ? -.3 : casting ? -.85 : moving ? beat * .035 : .12;
  c.save(); c.translate(-20, -75); c.rotate(-armAngle * .45);
  limb(c, 0, 0, -5, 20, 9, boss ? '#3a4052' : '#d8e0dc'); ellipse(c, -5, 21, 5, 5, '#f0d4ca'); c.restore();
  c.save(); c.translate(20, -75); c.rotate(armAngle);
  limb(c, 0, 0, 5 + (attacking ? 15 : 0), 18 + (attacking ? -11 : 0), 9, boss ? '#30364a' : paper);
  ellipse(c, 5 + (attacking ? 15 : 0), 19 + (attacking ? -11 : 0), 5, 5, '#f0d4ca'); c.restore();

  // Face and hair are deliberately compact anime marks for readability at gameplay scale.
  ellipse(c, 0, -106, 14, 17, '#f2d9cf');
  if (boss) {
    path(c, [[-16,-113],[-13,-125],[-2,-130],[12,-125],[18,-114],[14,-101],[9,-116],[3,-108],[-2,-119],[-9,-108],[-13,-99]], '#151b2b');
    path(c, [[-13,-111],[-23,-102],[-24,-75],[-15,-83]], '#252b3b');
    path(c, [[12,-112],[23,-101],[28,-73],[18,-83]], '#1b2232');
    c.fillStyle = '#c94762'; c.fillRect(4, -107, 4, 2);
  } else {
    path(c, [[-15,-112],[-13,-124],[-4,-131],[8,-128],[17,-121],[17,-109],[11,-114],[8,-123],[2,-115],[-3,-123],[-9,-114],[-13,-105]], '#aebbc7');
    path(c, [[-14,-108],[-19,-99],[-16,-91],[-11,-101]], '#c4ced2');
    c.fillStyle = '#263345'; c.fillRect(2, -107, 4, 2);
  }
  c.strokeStyle = '#895f66'; c.lineWidth = 1; c.beginPath(); c.moveTo(3,-98); c.lineTo(7,-98); c.stroke();

  if (boss) {
    // Mechanical halo: broken ring with a few chunky paper tabs, not a detailed crown.
    c.save(); c.translate(0, -139 + (casting ? -4 : 0)); c.rotate(Math.sin(t * 1.3) * .045);
    c.strokeStyle = '#d5c8aa'; c.lineWidth = 4; c.beginPath(); c.ellipse(0,0,29,8,-.08,.22,Math.PI*1.92); c.stroke();
    c.strokeStyle = coral; c.lineWidth = 2; c.beginPath(); c.arc(0,0,29,.25,1.5); c.stroke();
    for (const a of [-2.35,-.65,.9,2.45]) { c.save(); c.rotate(a); path(c, [[-2,-10],[2,-10],[4,-18],[-3,-18]], '#e4d9bd'); c.restore(); }
    c.restore();
  }

  // Attack, dodge, wound, and exposed states are layered effects, not whole-sprite translations.
  if (attacking && !boss) {
    c.strokeStyle = '#d9ffff'; c.lineWidth = 4; c.beginPath(); c.arc(60,-64,95,-1.28,.42); c.stroke();
    c.strokeStyle = cyan; c.lineWidth = 2; c.beginPath(); c.arc(60,-64,100,-1.18,.38); c.stroke();
  }
  if (feint && !boss) {
    c.setLineDash([3,5]); c.strokeStyle = '#ecffff'; c.lineWidth = 2; c.beginPath(); c.arc(18,-65,37,-1.3,.35); c.stroke(); c.setLineDash([]);
  }
  if (dodging && !boss) {
    c.globalAlpha *= .3; c.translate(-face * 18, 0); ellipse(c,0,-68,21,46,'#8cf4ee'); c.globalAlpha = pose.alpha ?? 1;
  }
  if ((pose.hurt ?? 0) > 0) { c.globalAlpha *= .56; path(c, [[-23,-114],[-10,-129],[12,-126],[23,-105],[18,-48],[-19,-41]], '#ff7580'); }
  if (pose.exposed && boss) {
    c.strokeStyle = cyan; c.lineWidth = 2; c.setLineDash([4,5]); c.beginPath(); c.arc(0,-68,39,Math.PI*1.05,Math.PI*1.95); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#b9fff6'; c.beginPath(); c.moveTo(0,-91); c.lineTo(7,-80); c.lineTo(0,-69); c.lineTo(-7,-80); c.closePath(); c.fill();
  }
  c.restore();
}
