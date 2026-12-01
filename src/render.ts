import { Combat, CONFIG, LABELS } from './engine';
import { drawPuppet } from './puppets';

const cyan = '#65e7de';
const coral = '#ff7182';
const floor = 438;
const arenaState = (g: Combat) => g as Combat & { playerMoving?: boolean; bonusSpent?: boolean; lastDamage?: number };

function line(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke();
}
function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle=fill; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
}
function drawBackdrop(c: CanvasRenderingContext2D, t: number) {
  const bg = c.createLinearGradient(0,0,0,570);
  bg.addColorStop(0,'#101b2b'); bg.addColorStop(.58,'#263442'); bg.addColorStop(1,'#111c29');
  c.fillStyle=bg;c.fillRect(0,0,1200,570);
  // Deep observation windows: quiet geometry that keeps a clear strip behind the HUD.
  c.fillStyle='#192839';c.fillRect(0,82,1200,285);
  for(let i=0;i<5;i++) {
    const x=54+i*225;
    rounded(c,x,110,194,222,5,'#21374a');
    c.fillStyle=i===2?'#304b60':'#263d50';c.fillRect(x+5,115,184,210);
    c.fillStyle='#72b9c733';c.fillRect(x+13,124,3,190);
    c.fillStyle='#b7dce022';c.fillRect(x+23,126,2,188);
    c.fillStyle='#95d5dc';c.globalAlpha=.24;c.fillRect(x+22,155+(i%2)*30,150,2);c.globalAlpha=1;
    // distant equipment silhouettes, kept low contrast
    c.fillStyle='#142333';c.fillRect(x+45,252,24,62);c.fillRect(x+112,232,31,82);
    c.fillStyle='#65e7de44';c.fillRect(x+47,248,20,2);c.fillRect(x+115,228,24,2);
  }
  // Sparse cables and ceiling ribs add laboratory depth without cluttering the actors.
  for(let i=0;i<6;i++) {
    const x=90+i*204;
    line(c,x,82,x,105,'#6e8b9b55',2);
    c.fillStyle='#8fa7b6';c.globalAlpha=.4;c.fillRect(x-3,99,6,5);c.globalAlpha=1;
  }
  c.fillStyle='#101b28';c.fillRect(0,365,1200,74);
  line(c,0,367,1200,367,'#60798966',2);
  line(c,0,420,1200,420,'#536c7b66',1);
  // central observation chamber glass and its restrained cyan rim
  c.strokeStyle='#8bd7dd36';c.lineWidth=2;c.beginPath();c.ellipse(600,282,185,122,0,Math.PI,Math.PI*2);c.stroke();
  c.strokeStyle='#8bd7dd22';c.beginPath();c.ellipse(600,282,150,98,0,Math.PI,Math.PI*2);c.stroke();
  c.fillStyle='#e3fcff';c.globalAlpha=.48+.12*Math.sin(t*1.8);c.fillRect(594,156,12,3);c.globalAlpha=1;
  // lower machinery behind the play plane
  c.fillStyle='#172431';c.fillRect(0,390,1200,48);
  for(let x=20;x<1200;x+=80){c.fillStyle='#344856';c.fillRect(x,394,43,5);c.fillStyle='#101a26';c.fillRect(x+5,404,33,22);}
  // Horizon-lit floor.
  const fg=c.createLinearGradient(0,floor,0,570);fg.addColorStop(0,'#354a58');fg.addColorStop(.15,'#202f3e');fg.addColorStop(1,'#131e2b');
  c.fillStyle=fg;c.fillRect(0,floor,1200,132);line(c,0,floor,1200,floor,'#9ed5d244',2);
  for(let i=0;i<11;i++) {
    const x=600+(i-5)*102;
    line(c,600,floor,x,570,'#86a3af20',1);
  }
  for(let y=floor+17;y<570;y+=29) line(c,0,y,1200,y,'#86a3af19',1);
  for(let i=0;i<12;i++) {
    const x=i*110+16;
    c.fillStyle='#a9e3e022';c.fillRect(x,floor+8,42,2);
  }
  // low edge lights reinforce the side-scroller plane
  c.fillStyle='#0b1420';c.fillRect(0,514,1200,56);
  line(c,0,514,1200,514,'#5c7686aa',2);
  for(let x=36;x<1200;x+=76){c.fillStyle='#79e5dd';c.globalAlpha=.32;c.fillRect(x,522,24,2);c.globalAlpha=1;}
}

function drawWarning(c: CanvasRenderingContext2D,g: Combat,t: number) {
  const radius=g.radius+CONFIG.PLAYER_HALF_WIDTH, left=Math.max(0,g.lockedX-radius), right=Math.min(1200,g.lockedX+radius), width=right-left;
  const active=g.phase==='warning'||g.phase==='strike';
  if(!active)return;
  // This grounded span matches transition()'s abs(playerX - lockedX) < radius + PLAYER_HALF_WIDTH test.
  c.fillStyle=g.phase==='strike'?'#ff566c66':'#ff69701f';c.fillRect(left,floor-1,width,49);
  c.fillStyle=g.phase==='strike'?'#ff667d':'#ff778355';c.fillRect(left,floor+8,width,4);
  c.setLineDash([7,6]);c.strokeStyle=coral;c.lineWidth=2;c.strokeRect(left,floor+1,width,45);c.setLineDash([]);
  for(let x=left+7;x<right-2;x+=23){
    c.beginPath();c.moveTo(x,floor+43);c.lineTo(x+11,floor+13);c.lineTo(x+16,floor+13);c.lineTo(x+5,floor+43);c.closePath();
    c.fillStyle=g.phase==='strike'?'#ffe4e877':'#ff9da633';c.fill();
  }
  // Aim marker and countdown anchor sit over the same fixed x as the floor danger span.
  line(c,g.lockedX,floor-8,g.lockedX,floor-30,coral,2);
  c.fillStyle=coral;c.beginPath();c.moveTo(g.lockedX,floor-37);c.lineTo(g.lockedX-6,floor-28);c.lineTo(g.lockedX+6,floor-28);c.closePath();c.fill();
  rounded(c,Math.max(38,Math.min(1050,g.lockedX-70)),floor+52,140,20,4,'#151e2b');
  c.fillStyle='#ffe8e8';c.font='bold 11px monospace';c.textAlign='center';
  c.fillText(g.phase==='warning'?`锁定 ${Math.max(0,g.phaseTime).toFixed(1)}s`:'执行反制',g.lockedX,floor+66);
  c.textAlign='left';
  // Thin execution beam clarifies the strike, but remains behind the boss sprite.
  if(g.phase==='strike'){
    c.globalAlpha=.35;c.fillStyle=coral;c.fillRect(g.lockedX-3,190,6,floor-190);c.globalAlpha=1;
  }
  void t;
}

/** Legacy signature retained for existing callers; new gameplay uses the articulated puppet. */
export function character(c: CanvasRenderingContext2D,x: number,y: number,boss: boolean,scale=1,pose=0,facing=1) {
  drawPuppet(c,x,y,{boss,scale,facing,time:0,attack:pose?1:0,casting:boss&&!!pose});
}

export function render(c: CanvasRenderingContext2D,g: Combat,menu: boolean,reduced: boolean) {
  const t=reduced?0:g.elapsed, state=arenaState(g);
  c.clearRect(0,0,1200,570);drawBackdrop(c,t);
  c.fillStyle='#c1d1d5';c.globalAlpha=.72;c.font='10px monospace';c.fillText('NEURAL OBSERVATORY  /  SECTOR 07',36,102);c.globalAlpha=1;
  if(!menu)drawWarning(c,g,t);

  // Shadows are behind all combat figures and contained in the ground plane.
  for(const [x,w] of [[g.playerX,34],[g.bossX,43]]){
    c.fillStyle='#08121c55';c.beginPath();c.ellipse(x,floor+1,w,7,0,0,Math.PI*2);c.fill();
  }
  const dodge=g.dodgeTime>0;
  if(dodge&&!reduced){
    for(let i=3;i>=1;i--)drawPuppet(c,g.playerX-g.facing*i*13,floor,{scale:1.02,facing:g.facing,time:t,moving:true,reduced,alpha:.065*i});
  }
  drawPuppet(c,g.playerX,floor,{
    scale:1.03,facing:g.facing,time:t,moving:!!state.playerMoving,
    attack:g.attackFlash,feint:g.feintFlash,dodge:g.dodgeTime,hurt:g.hurtFlash,reduced,
  });
  drawPuppet(c,g.bossX,floor,{
    boss:true,scale:1.07,facing:Math.sign(g.playerX-g.bossX)||-1,time:t,moving:false,
    casting:g.phase==='warning'||g.phase==='strike',exposed:g.exposed&&!state.bonusSpent,
    hurt:g.bossFlash,reduced,
  });

  if (g.bossFlash > 0 && g.lastDamage > 0) {
    c.textAlign='center';c.font=`bold ${g.lastDamage===CONFIG.EXPOSED_DAMAGE?24:17}px monospace`;
    c.fillStyle=g.lastDamage===CONFIG.EXPOSED_DAMAGE?cyan:'#f4f1e7';
    c.fillText(`−${g.lastDamage}`,g.bossX,floor-170-(reduced?0:(.13-g.bossFlash)*80));
    c.textAlign='left';
  }

  // Small paper-cut labels, anchored below the feet and never covering the HUD.
  c.textAlign='center';c.font='11px monospace';
  rounded(c,g.playerX-36,floor+17,72,18,4,'#111d2bdf');c.fillStyle=cyan;c.fillText('零 / ZERO',g.playerX,floor+30);
  rounded(c,g.bossX-49,floor+17,98,18,4,'#111d2bdf');c.fillStyle=coral;c.fillText('先知 / ORACLE',g.bossX,floor+30);c.textAlign='left';
  if(!menu){
    rounded(c,28,540,1144,22,5,'#101a27cc');
    c.fillStyle=g.phase==='warning'?coral:g.exposed?cyan:'#d2e1e2';c.font='12px monospace';
    const status=g.phase==='warning'?`预测 ${LABELS[g.prediction.action]} · 锁定位置，不再追踪`:
      g.phase==='strike'?'反制执行 · 命中区与红色地面标记一致':
      g.exposed?(state.bonusSpent?'失衡延续 · 本轮重击已兑现':'预测落空 · 先知失衡！靠近攻击'):
      g.phase==='observe'?'观察中 · 先知正在学习你的习惯':'恢复阶段 · 趁现在调整距离';
    c.fillText(status,42,555);
    c.textAlign='right';c.fillStyle='#abc5c4';c.font='11px monospace';
    c.fillText('A/D 移动  ·  J 攻击  ·  K 闪避  ·  L 佯攻',1158,555);c.textAlign='left';
  }
}
