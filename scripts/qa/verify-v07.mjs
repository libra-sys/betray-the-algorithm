import {withBrowser,sleep} from './browser-session.mjs';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
await withBrowser(async({send,evaluate,key,capture,errors})=>{
 await send('Page.navigate',{url:'http://127.0.0.1:8877/'});
 for(let i=0;i<200;i++){if(await evaluate("Boolean(window.__learningTest&&document.querySelector('.asset-note')?.textContent.includes('人物使用'))"))break;await sleep(150)}
 const start=()=>evaluate("window.__learningTest.start('duel');window.__learningTest.manual(true)");
 const advance=n=>evaluate(`window.__learningTest.advance({moveX:0,moveZ:0},${n});true`);
 const press=async code=>{await key(code);await evaluate('window.__learningTest.advanceUsingKeys(1);true');await key(code,'keyUp');await evaluate('window.__learningTest.advanceUsingKeys(1);true')};
 const summary=()=>evaluate("(()=>{const s=window.__learningTest.snapshot(),g=s.game;return{tick:g.tick,hp:g.hp,bossHp:g.bossHp,move:g.moveId,reactions:g.elementEvents.filter(e=>e.kind==='reaction'),fields:g.elements.fields,graphics:s.graphics.elements,model:s.graphics.modelInfo.zero.activeState,clip:s.graphics.modelInfo.zero.activeClip}})()");
 const routes={};
 for(const [name,a,b] of [['overload','KeyU','KeyP'],['shatter','KeyO','KeyH'],['superconduct','KeyU','KeyO'],['melt','KeyO','KeyP']]){
  await start();await press(a);await advance(35);await press(b);await advance(18);await sleep(150);routes[name]=await summary();
  if(name==='overload')await capture(resolve('design/visuals/v07-overload.png'));
  if(name==='superconduct')await capture(resolve('design/visuals/v07-fields.png'));
 }
 await evaluate("window.__learningTest.home();window.__learningTest.start('lesson');window.__learningTest.manual(true);document.querySelector('#demo').click()");
 const lesson=await evaluate("(()=>{const s=window.__learningTest.advance({moveX:0,moveZ:0},9000);return{result:s.game.result,updates:s.game.learner.updates,report:s.game.report}})()");
 const before=await evaluate('window.__learningTest.snapshot().game.tick');await evaluate('window.__learningTest.pause(true);window.__learningTest.advanceUsingKeys(60);true');const after=await evaluate('window.__learningTest.snapshot().game.tick');
 const report={routes,lesson,pauseStable:before===after,errors};
 report.passed=Object.entries(routes).every(([name,s])=>s.reactions.some(e=>e.reaction===name))&&lesson.result==='win'&&lesson.updates===30&&report.pauseStable&&errors.length===0;
 await writeFile('design/BROWSER_V07.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
});
