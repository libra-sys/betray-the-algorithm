import {withBrowser,sleep} from './browser-session.mjs';
import {writeFile} from 'node:fs/promises';import{resolve}from'node:path';import{pathToFileURL}from'node:url';
await withBrowser(async({send,evaluate,key,capture,errors})=>{
 await send('Page.navigate',{url:pathToFileURL(resolve('dist/背叛算法.html')).href});
 let loaded=false;for(let i=0;i<200;i++){loaded=await evaluate("Boolean(document.querySelector('.asset-note')?.textContent.includes('人物使用'))");if(loaded)break;await sleep(150)}if(!loaded)throw Error('Models unavailable');
 const report={models:await evaluate("document.querySelector('.asset-note').textContent"),hook:await evaluate('typeof window.__learningTest')};
 await send('Runtime.evaluate',{expression:"document.querySelector('#sound').click()",userGesture:true});
 report.sound=await evaluate("document.querySelector('#sound').getAttribute('aria-pressed')");
 await sleep(500);await evaluate("document.querySelector('#start-duel').click()");await sleep(500);
 if(await evaluate("!document.querySelector('#overlay').classList.contains('hidden')")){report.warmupPause=true;await evaluate("document.querySelector('#start').click()");}
 await key('KeyU');await key('KeyU','keyUp');await sleep(620);await key('KeyP');await key('KeyP','keyUp');await sleep(390);
 report.reaction=await evaluate("document.querySelector('#impact-message').textContent");
 report.elementUi=await evaluate("document.querySelector('#element-route').textContent");
 await capture(resolve('design/visuals/v07-production-elements.png'));
 await key('KeyJ');await sleep(1800);await key('KeyJ','keyUp');
 report.boss=await evaluate("document.querySelector('#boss-health-label').textContent");
 await key('Escape');await key('Escape','keyUp');const before=await evaluate("document.querySelector('#stage-clock').textContent");await sleep(350);report.pauseStable=before===await evaluate("document.querySelector('#stage-clock').textContent");
 for(const [width,height]of[[390,844],[844,390]]){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});report[`layout${width}`]=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth})')}
 report.http=await evaluate("performance.getEntriesByType('resource').filter(e=>e.name.startsWith('http')).map(e=>e.name.slice(0,120))");report.errors=errors;
 report.passed=report.hook==='undefined'&&report.sound==='true'&&report.reaction.includes('过载')&&report.pauseStable&&report.http.length===0&&errors.length===0&&report.layout390.scrollWidth<=390&&report.layout844.scrollWidth<=844;
 await writeFile('design/PRODUCTION_BROWSER_V07.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
});
