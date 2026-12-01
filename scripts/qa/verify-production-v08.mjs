import {withBrowser,sleep}from'./browser-session.mjs';import{writeFile}from'node:fs/promises';import{resolve}from'node:path';import{pathToFileURL}from'node:url';
await withBrowser(async({send,evaluate,key,capture,errors})=>{
 await send('Page.navigate',{url:pathToFileURL(resolve('dist/背叛算法.html')).href});
 let ready=false;for(let i=0;i<200;i++){ready=await evaluate("Boolean(document.querySelector('.asset-note')?.textContent.includes('人物使用'))");if(ready)break;await sleep(150)}if(!ready)throw Error('Models did not load');
 const report={hook:await evaluate('typeof window.__learningTest'),menu:await evaluate("document.querySelector('#overlay-description').textContent")};
 await send('Runtime.evaluate',{expression:"document.querySelector('#sound').click();document.querySelector('#start').click()",userGesture:true});await sleep(400);
 if(await evaluate("!document.querySelector('#overlay').classList.contains('hidden')")){report.warmupPause=true;await evaluate("document.querySelector('#start').click()");}
 await key('KeyP');await key('KeyP','keyUp');await sleep(50);
 report.rejected=await evaluate("document.querySelector('#combat-state').textContent");
 await key('KeyU');await key('KeyU','keyUp');await sleep(730);await key('KeyL');await sleep(1580);await key('KeyL','keyUp');
 report.samples=await evaluate("document.querySelector('#protocol-counts').textContent");report.phase=await evaluate("document.querySelector('#stage-title').textContent");report.gate=await evaluate("document.querySelector('#protocol-gate').textContent");
 report.noElementCopy=await evaluate("!(/电荷|凝霜|热爆|过载|超导|融解/.test(document.body.textContent))");
 await capture(resolve('design/visuals/v08-production-court.png'));
 await key('Escape');await key('Escape','keyUp');const before=await evaluate("document.querySelector('#stage-clock').textContent");await sleep(350);report.pauseStable=before===await evaluate("document.querySelector('#stage-clock').textContent");
 for(const [width,height]of[[390,844],[844,390]]){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});report[`layout${width}`]=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth})')}
 report.http=await evaluate("performance.getEntriesByType('resource').filter(e=>e.name.startsWith('http')).map(e=>e.name.slice(0,160))");report.errors=errors;
 report.passed=report.hook==='undefined'&&Number(report.samples.match(/\d+/)?.[0])>=3&&report.phase.includes('推翻预测')&&report.noElementCopy&&report.pauseStable&&report.http.length===0&&errors.length===0&&report.layout390.scrollWidth<=390&&report.layout844.scrollWidth<=844;
 await writeFile('design/PRODUCTION_BROWSER_V08.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
});
