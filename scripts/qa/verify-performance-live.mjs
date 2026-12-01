import {withBrowser,sleep} from './browser-session.mjs';
import {writeFile} from 'node:fs/promises';
await withBrowser(async({send,evaluate,key,errors})=>{
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'http://127.0.0.1:8881/'});
for(let i=0;i<150;i++){if(await evaluate("Boolean(window.__learningTest&&document.querySelector('.asset-note')?.textContent.includes('人物使用'))"))break;await sleep(100)}
await send('Runtime.evaluate',{expression:"document.querySelector('#start').click()",userGesture:true});
await evaluate(`window.__perf={deltas:[],start:performance.now(),previous:0,done:false};requestAnimationFrame(function sample(t){const p=window.__perf;if(p.previous)p.deltas.push(t-p.previous);p.previous=t;if(t-p.start<10000)requestAnimationFrame(sample);else p.done=true;});true`);
await key('KeyJ');await key('KeyU');await sleep(700);await key('KeyU','keyUp');await key('KeyO');await sleep(700);await key('KeyO','keyUp');
for(let i=0;i<30;i++){if(await evaluate('window.__perf.done'))break;await sleep(400)}
await key('KeyJ','keyUp');
const report=await evaluate(`(()=>{const p=window.__perf,a=p.deltas.slice().sort((a,b)=>a-b),s=window.__learningTest.snapshot(),gl=document.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return{viewport:[innerWidth,innerHeight],seconds:10,samples:a.length,medianFrameMs:a[Math.floor(a.length*.5)],p95FrameMs:a[Math.floor(a.length*.95)],meanFps:1000/(a.reduce((x,y)=>x+y,0)/a.length),slowFramesOver50:a.filter(x=>x>50).length,tick:s.game.tick,paused:s.paused,hp:s.game.hp,modelStatus:s.graphics.modelStatus,drawCalls:s.graphics.drawCalls,triangles:s.graphics.triangles,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'not exposed',boundary:'Headless native desktop Chrome RAF under actual J/U/O input, not physical display or mobile-device acceptance'}})()`);
report.errors=errors;await writeFile('design/LIVE_PERFORMANCE.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
});
