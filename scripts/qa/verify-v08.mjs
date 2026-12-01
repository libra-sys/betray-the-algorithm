import {withBrowser,sleep} from './browser-session.mjs';
import {writeFile}from'node:fs/promises';import{resolve}from'node:path';
await withBrowser(async({send,evaluate,key,capture,errors})=>{
 await send('Page.navigate',{url:'http://127.0.0.1:8881/'});
 let ready=false;for(let i=0;i<200;i++){ready=await evaluate("Boolean(window.__learningTest&&document.querySelector('.asset-note')?.textContent.includes('人物使用'))");if(ready)break;await sleep(150)}if(!ready)throw Error('Game not ready');
 await capture(resolve('design/visuals/v08-main-menu.png'));
 await evaluate("window.__learningTest.start('duel');window.__learningTest.manual(true)");
 await evaluate("(async()=>{window.__v08Hit=(await import('/src/enemy-combat.ts')).isEnemyHit;return true})()");
 await key('KeyP');await evaluate('window.__learningTest.advanceUsingKeys(1);true');await key('KeyP','keyUp');
 const noProof=await evaluate("(()=>{const g=window.__learningTest.snapshot().game;return{move:g.moveId,proofs:g.protocol.proofs.length,count:g.combatActionCounts.thermal}})()");
 await key('KeyU');await evaluate('window.__learningTest.advanceUsingKeys(1);window.__learningTest.advance({moveX:0,moveZ:0},40);true');await key('KeyU','keyUp');
 await key('KeyL');await evaluate('window.__learningTest.advanceUsingKeys(70);true');await key('KeyL','keyUp');await sleep(100);
 const trained=await evaluate("(()=>{const s=window.__learningTest.snapshot();return{fields:s.game.protocol.fields,evidence:s.game.protocol.evidence.length,forecast:s.game.campaignPrediction,graphics:s.graphics.protocol,legacyElements:s.game.elements.fields.length}})()");
 await capture(resolve('design/visuals/v08-evidence-court.png'));
 // Fresh full run. This pilot uses visible plans, geometry, current positions and resources only.
 await evaluate("window.__learningTest.start('duel');window.__learningTest.manual(true)");
 await evaluate(`window.__v08Pilot = g => {
 const p=g.playerPosition,b=g.bossPosition,dist=Math.hypot(b.x-p.x,b.z-p.z),unit=(x,z)=>{const n=Math.hypot(x,z);return n?{x:x/n,z:z/n}:{x:0,z:0}},toward=unit(b.x-p.x,b.z-p.z),idle={moveX:0,moveZ:0};
 if(g.bossHp<=0){const d=unit(g.exitTarget.x-p.x,g.exitTarget.z-p.z);return{moveX:d.x,moveZ:d.z}}
 const next=g.enemyFrame?.nextHit,hit=(a)=>{const dx=p.x-a.x,dz=p.z-a.z;if(a.type==='circle')return Math.hypot(dx,dz)<=a.radius+.3;const len=Math.hypot(a.direction.x,a.direction.z),along=(dx*a.direction.x+dz*a.direction.z)/len,across=Math.abs((dx*-a.direction.z+dz*a.direction.x)/len);if(a.type==='lane')return Math.hypot(along-Math.max(0,Math.min(a.length,along)),Math.max(0,across-a.width/2))<=.3;return Math.hypot(dx,dz)<=a.range+.3&&Math.abs(Math.atan2(across,along))<=a.halfAngle+.1};
 const threat=next&&window.__v08Hit(next.area,p,.3);
 if(next&&next.time-g.tick<=10&&!g.dodgeTime&&threat)return{moveX:-toward.z,moveZ:toward.x,command:'dodge'};
 if(g.protocol.authorizations<3){if(g.enemyFrame?.plan&&next)return idle;const inside=g.protocol.fields.some(f=>f.owner==='player'&&f.kind==='record'&&f.expiresAt>g.tick&&Math.hypot(f.x-p.x,f.z-p.z)<=f.radius),movement={moveX:dist>1.95?toward.x:0,moveZ:dist>1.95?toward.z:0};if(!inside&&!g.skillCd)return{...movement,command:'skill'};const c=g.protocol.proofs.length&&!g.thermalCd?'thermal':g.energy>=100?'ultimate':'attack';return{...movement,command:dist<2.5&&inside?c:undefined,attackPressed:true}}
 if(g.dodgeCounterWindow>0)return{...idle,command:'attack',attackPressed:true};
 const safe=!next||!threat||next.time-g.tick>30,command=g.bossStaggerTime>0?'heavy':g.energy>=100?'ultimate':g.protocol.proofs.length&&!g.thermalCd?'thermal':'attack';
 return{moveX:dist>1.8?toward.x:0,moveZ:dist>1.8?toward.z:0,command:safe&&dist<2.3&&!g.dodgeTime?command:undefined,attackPressed:true};
 };window.__v08Milestones=[];true`);
 let outcome, capturedPermissions=false;
 for(let chunk=0;chunk<100;chunk++){
  outcome=await evaluate(`(()=>{const api=window.__learningTest;let s=api.snapshot();for(let i=0;i<120&&!s.game.result;i++){s=api.advance(window.__v08Pilot(s.game),1);if(!window.__v08Milestones.includes(s.game.protocol.authorizations))window.__v08Milestones.push(s.game.protocol.authorizations)}const g=s.game;return{result:g.result,tick:g.tick,hp:g.hp,boss:g.bossHp,auth:g.protocol.authorizations,proofEvents:g.protocolEvents.filter(e=>e.kind==='proof').length,position:g.playerPosition,updates:g.learner.updates,court:s.graphics.court,milestones:window.__v08Milestones}})()`);
  if(outcome.auth>=3&&outcome.boss>0&&!outcome.result&&!capturedPermissions){await capture(resolve('design/visuals/v08-permissions.png'));capturedPermissions=true;}
  if(outcome.result)break;
 }
 await sleep(250);await capture(resolve('design/visuals/release-exit-presentation.png'));
 await sleep(1200);await capture(resolve('design/visuals/v08-ending.png'));
 const ending=await evaluate("({screen:window.__learningTest.snapshot().screen,overlay:!document.querySelector('#overlay').classList.contains('hidden'),presentation:window.__learningTest.snapshot().graphics.outcomePresentation})");
 await evaluate("window.__learningTest.home();window.__learningTest.start('lesson');window.__learningTest.manual(true);document.querySelector('#demo').click()");
 const lesson=await evaluate("(()=>{const s=window.__learningTest.advance({moveX:0,moveZ:0},9000);return{result:s.game.result,updates:s.game.learner.updates,report:s.game.report}})()");
 const report={noProof,trained,outcome,ending,lesson,errors};report.passed=noProof.count===0&&trained.evidence>=3&&trained.legacyElements===0&&outcome.result==='win'&&outcome.auth===3&&outcome.position.z<=-12&&ending.screen==='summary'&&ending.overlay&&lesson.result==='win'&&lesson.updates===30&&errors.length===0;
 await writeFile('design/BROWSER_V08.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
});

