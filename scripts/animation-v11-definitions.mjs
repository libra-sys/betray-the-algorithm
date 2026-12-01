/** Original V11 poses, metres and authored local rotations; no external animation data. */
const wave=t=>Math.sin(t*Math.PI*2);
export const zeroV11={
 ChargeHeavy:{duration:1.2,template:'Guard',loop:true,impact:.35,curves:{RightUpperArm:t=>[-1.02+wave(t)*.012,-.12,-.12],RightForearm:t=>[-1.12+wave(t)*.016,0,0],RightHand:()=>[-.24,0,-.1],LeftUpperArm:t=>[-.6+wave(t)*.008,.04,.24],LeftForearm:()=>[-.4,0,0],Chest:t=>[-.035+wave(t)*.006,-.16,-.018],Hips:()=>[.015,.08,0],LeftThigh:()=>[-.08,0,-.035],RightThigh:()=>[.04,0,.025],LeftShin:()=>[.11,0,0],RightShin:()=>[.045,0,0],Head:()=>[.025,.08,0]}},
 GuardMove:{duration:.78,template:'Guard',loop:true,impact:.5,curves:{LeftUpperArm:()=>[-1.02,.06,-.55],RightUpperArm:()=>[-1.08,-.08,.55],LeftForearm:()=>[-.9,0,-.1],RightForearm:()=>[-.78,0,.1],RightHand:()=>[-.18,0,-.15],Chest:t=>[.035,-wave(t)*.035,0],Hips:t=>[.025,wave(t)*.045,0],LeftThigh:t=>[-.04+wave(t)*.27,0,-.035],RightThigh:t=>[-.04-wave(t)*.27,0,.035],LeftShin:t=>[.08+Math.max(0,-wave(t))*.27,0,0],RightShin:t=>[.08+Math.max(0,wave(t))*.27,0,0],LeftFoot:t=>[-Math.max(0,wave(t))*.10,0,0],RightFoot:t=>[-Math.max(0,-wave(t))*.10,0,0],Head:t=>[0,wave(t)*.025,0]}}
};
zeroV11.Guard={duration:1,impact:.5,curves:{...zeroV11.GuardMove.curves,Chest:()=>[.035,0,0],Hips:()=>[.025,0,0],LeftThigh:()=>[-.04,0,-.035],RightThigh:()=>[-.04,0,.035],LeftShin:()=>[.08,0,0],RightShin:()=>[.08,0,0],LeftFoot:()=>[0,0,0],RightFoot:()=>[0,0,0],Head:()=>[0,0,0]}};
export const oracleV11={};

// Contact knots are explicit. Rest/windup/contact/follow-through/recover is
// authored independently from combat simulation and can be retimed per hit.
function keys(...frames){return t=>{let i=frames.findIndex(f=>f[0]>=t);if(i<0)i=frames.length-1;if(!i)return frames[0].slice(1);const a=frames[i-1],b=frames[i],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))),v=u*u*(3-2*u);return[1,2,3].map(k=>a[k]+(b[k]-a[k])*v);};}
function motion(duration,contact,kind,options={}){
 const c=contact/duration,w=c*.66,f=Math.min(.92,c+.16);const thrust=kind==='thrust',sweep=kind==='sweep',guard=kind==='guard',counter=kind==='counter',heavy=kind==='heavy';
 const turn=sweep?.48:thrust?.10:.25,lean=heavy?.22:thrust?.15:.10;
 return{duration,impact:c,contactTimes:[contact],...options,curves:{
  RightUpperArm:keys([0,-.35,0,-.12],[w,heavy?-1.18:guard?-.95:-.65,-turn,-.4],[c,thrust?-1.5:-.55,turn,sweep?.78:.25],[f,-.3,turn*.7,.35],[1,-.18,0,-.04]),
  RightForearm:keys([0,-.3,0,0],[w,heavy?-.95:-.75,0,0],[c,-.10,0,thrust?0:.08],[f,-.2,0,.05],[1,-.15,0,0]),
  RightHand:keys([0,-.1,0,-.08],[w,-.4,-.1,-.5],[c,heavy?.4:thrust?.05:.15,thrust?0:.1,sweep?1.1:thrust?0:.5],[f,.18,.1,.4],[1,0,0,0]),
  LeftUpperArm:keys([0,-.3,0,.2],[w,guard?-.98:-.6,.1,guard?-.4:.3],[c,-.45,-.1,.35],[f,-.25,0,.22],[1,-.15,0,.05]),
  LeftForearm:keys([0,-.2,0,0],[w,guard?-.85:-.45,0,0],[c,-.22,0,0],[1,-.1,0,0]),
  Chest:keys([0,.02,0,0],[w,-.08,-turn,-.025],[c,lean,turn,.035],[f,lean*.8,turn*.7,.025],[1,.015,0,0]),
  Spine:keys([0,0,0,0],[w,-.025,-turn*.25,0],[c,lean*.25,turn*.25,0],[1,0,0,0]),
  Hips:keys([0,.02,0,0],[w,-.015,turn*.35,0],[c,lean*.22,-turn*.4,.015],[1,.015,0,0]),
  LeftThigh:keys([0,-.06,0,-.025],[w,-.13,0,-.035],[c,-(heavy?.33:.23),0,-.055],[f,-.19,0,-.045],[1,-.04,0,-.02]),
  RightThigh:keys([0,.03,0,.02],[w,.06,0,.025],[c,.12,0,.055],[f,.08,0,.035],[1,.02,0,.02]),
  LeftShin:keys([0,.07,0,0],[w,.12,0,0],[c,heavy?.29:.20,0,0],[f,.17,0,0],[1,.06,0,0]),
  RightShin:keys([0,.04,0,0],[c,.10,0,0],[1,.04,0,0]),
  LeftFoot:keys([0,0,0,0],[c,-.025,0,0],[1,0,0,0]),RightFoot:keys([0,0,0,0],[c,-.035,0,0],[1,0,0,0]),
  Head:keys([0,0,0,0],[w,.02,turn*.25,0],[c,-lean*.25,-turn*.32,0],[1,0,0,0])
 },hips:keys([0,0,0,0],[w,0,-.006,-.008],[c,0,-.013,thrust?.04:.018],[f,0,-.009,.012],[1,0,0,0])};
}
for(const[name,duration,contact,kind]of[
 ['Thrust',.66,.20,'thrust'],['Sweep',.86,.28,'sweep'],['Heavy',.90,.34,'heavy'],
 ['DodgeAttack',.47,.09,'counter'],['Riposte',.56,.10,'thrust'],['GuardCounter',.52,.12,'guard'],
 ['SkillFollowup',.52,.12,'sweep'],['DashAttack',.42,.08,'thrust'],['DodgeCounter',.62,.10,'counter'],['StaggerPunish',.88,.30,'heavy'],
 ['ChargedHeavy',.96,.28,'heavy'],['GuardHeavy',.81,.26,'guard']
])zeroV11[name]=motion(duration,contact,kind,{template:name==='ChargedHeavy'||name==='GuardHeavy'?'Heavy':name});
function protocol(duration,contact,type,template='Skill'){
 const c=contact/duration,w=c*.65,f=Math.min(.93,c+.18),veil=type==='veil',rewrite=type==='rewrite',revoke=type==='revoke';
 const base=motion(duration,contact,revoke?'heavy':'guard',{template});
 base.curves.RightUpperArm=keys([0,-.32,0,-.1],[w,revoke?-1.35:veil?-1.02:-.85,-.15,veil?.3:-.15],[c,rewrite?-.7:revoke?-.75:-.6,.12,veil?.85:.28],[f,-.55,.08,.3],[1,-.18,0,-.04]);
 base.curves.LeftUpperArm=keys([0,-.3,0,.1],[w,revoke?-1.28:veil?-1.0:-.55,.12,veil?-.28:.4],[c,rewrite?-.6:revoke?-.8:-1.0,-.12,veil?-.85:-.35],[f,-.65,-.08,-.3],[1,-.15,0,.05]);
 base.curves.LeftForearm=keys([0,-.2,0,0],[w,veil?-1.05:-.7,0,0],[c,rewrite?-.9:-.25,0,0],[f,-.35,0,0],[1,-.12,0,0]);
 base.curves.RightForearm=keys([0,-.25,0,0],[w,-.85,0,0],[c,rewrite?-1.0:-.2,0,0],[1,-.15,0,0]);
 base.curves.Chest=keys([0,.02,0,0],[w,-.06,rewrite?-.22:0,0],[c,revoke?.18:.08,rewrite?.25:0,0],[f,.08,0,0],[1,.015,0,0]);return base;
}
zeroV11.RecordField=protocol(.66,.22,'record');
zeroV11.VeilField=protocol(.70,.28,'veil');
zeroV11.ProofRewrite=protocol(.64,.20,'rewrite');
zeroV11.RevokeVerdict=protocol(1.48,.62,'revoke','Ultimate');
// ORACLE: deliberately different read silhouettes. These four protocols do not
// masquerade as the same Cast clip, and DoubleInquiry has two explicit pulses.
for(const[name,duration,contact,type]of[['AuditCast',1.3,1.1,'record'],['DeleteLine',1.5,1.3,'rewrite'],['SealArchive',1.4,1.2,'veil'],['DoubleInquiry',2,1.2,'revoke']]){
 const def=protocol(duration,contact,type,'Cast');
 if(name==='DoubleInquiry'){
  def.contactTimes=[1.2,1.8];
  def.curves.LeftUpperArm=keys([0,-.12,0,.08],[.43,-1.12,0,-.3],[.6,-.62,0,-.65],[.75,-.9,0,-.25],[.9,-.4,0,-.7],[1,-.25,0,-.25]);
  def.curves.RightUpperArm=keys([0,-.12,0,-.08],[.43,-1.12,0,.3],[.6,-.62,0,.65],[.75,-.9,0,.25],[.9,-.4,0,.7],[1,-.25,0,.25]);
  def.curves.Chest=keys([0,0,0,0],[.43,-.04,0,0],[.6,.10,0,0],[.75,-.04,0,0],[.9,.12,0,0],[1,.04,0,0]);
 }
 oracleV11[name]=def;
}

oracleV11.Slash=motion(.9,.7,'sweep',{template:'Slash'});
oracleV11.Lunge=motion(1.15,.95,'thrust',{template:'Lunge'});
oracleV11.DoubleSlash=motion(1.5,.8,'sweep',{template:'DoubleSlash'});
oracleV11.DoubleSlash.contactTimes=[.8,1.3];
oracleV11.DoubleSlash.curves.RightUpperArm=keys([0,-.2,0,-.05],[.4,-.7,-.2,-.5],[.533333,-.65,.3,.65],[.7,-.45,.15,.3],[.866667,-.3,0,.15],[1,-.18,0,.04]);
oracleV11.DoubleSlash.curves.LeftUpperArm=keys([0,-.2,0,.05],[.533333,-.4,0,.3],[.7,-.7,.2,.5],[.866667,-.65,-.3,-.65],[1,-.25,-.05,-.15]);
oracleV11.DoubleSlash.curves.Chest=keys([0,.02,0,0],[.4,-.05,-.3,0],[.533333,.10,.34,.04],[.7,-.025,.28,.025],[.866667,.13,-.36,-.04],[1,.04,-.13,-.015]);
