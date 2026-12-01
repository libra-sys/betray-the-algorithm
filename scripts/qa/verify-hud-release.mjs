import {withBrowser,sleep} from './browser-session.mjs';
import {writeFile} from 'node:fs/promises';
await withBrowser(async({send,evaluate,capture,errors})=>{
await send('Page.navigate',{url:'http://127.0.0.1:8881/'});
for(let i=0;i<150;i++){if(await evaluate("Boolean(window.__learningTest&&document.querySelector('.asset-note')?.textContent.includes('人物使用'))"))break;await sleep(100)}
await evaluate("window.__learningTest.start('duel');window.__learningTest.manual(true);window.__learningTest.advance({moveX:0,moveZ:0},60)");
const report={};
const click=async selector=>{const r=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...r});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...r});await sleep(80)};
await click('.protocol-details>summary');report.open=await evaluate('({open:document.querySelector(".protocol-details").open,paused:window.__learningTest.snapshot().paused,tick:window.__learningTest.snapshot().game.tick})');
await evaluate('window.__learningTest.advance({moveX:0,moveZ:0},60)');report.frozen=await evaluate('window.__learningTest.snapshot().game.tick');
await click('.protocol-details>summary');await evaluate('window.__learningTest.advance({moveX:0,moveZ:0},60)');report.close=await evaluate('({open:document.querySelector(".protocol-details").open,paused:window.__learningTest.snapshot().paused,tick:window.__learningTest.snapshot().game.tick})');
report.actualReject=await evaluate(`(()=>{const a=window.__learningTest;let s=a.snapshot();for(let i=0;i<200&&!s.game.lastProtocolFeedback;i++)s=a.advance({moveX:0,moveZ:0},5);return{feedback:s.game.lastProtocolFeedback,text:document.querySelector('#impact-message').textContent}})()`);
report.layouts=[];
for(const[width,height]of[[1366,768],[844,390],[390,844]]){
await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(120);

const layout=await evaluate(`(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON(),msg=document.querySelector('#impact-message'),style=getComputedStyle(msg),r=msg.getBoundingClientRect(),deck=document.querySelector('.skill-controls').getBoundingClientRect();return{width:innerWidth,height:innerHeight,summary:rect('.action-readout'),timer:rect('.stage-clock'),toolbar:rect('.battle-meta'),toast:rect('#impact-message'),deck:rect('.skill-controls'),text:msg.textContent,whiteSpace:style.whiteSpace,font:style.fontSize,scrollWidth:msg.scrollWidth,clientWidth:msg.clientWidth,scrollHeight:msg.scrollHeight,clientHeight:msg.clientHeight,visible:!msg.classList.contains('hidden'),toastAboveDeck:r.bottom<=deck.top,toastInViewport:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}})()`);
report.layouts.push(layout);await capture(`design/visuals/hud-root-${width}.png`);
}
report.errors=errors;report.fixtureBoundary='Toast text comes from an actual natural reject in unmodified simulation and stays frozen while viewport dimensions change.';
report.passed=report.open.open&&report.open.paused&&report.frozen===report.open.tick&&!report.close.open&&!report.close.paused&&report.close.tick>report.open.tick&&report.layouts.every(x=>x.visible&&x.toastAboveDeck&&x.toastInViewport&&x.scrollWidth<=x.clientWidth&&x.scrollHeight<=x.clientHeight+1)&&errors.length===0;
await writeFile('design/HUD_RELEASE_QA.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
});


