import{withBrowser,sleep}from'./browser-session.mjs';import{writeFile}from'node:fs/promises';
await withBrowser(async({send,evaluate,errors})=>{
 await send('Page.navigate',{url:'http://127.0.0.1:8881/'});
 for(let i=0;i<100;i++){if(await evaluate('!!window.__learningTest'))break;await sleep(100)}
 const metrics=await evaluate(`(async()=>{const {renderAudioPreview}=await import('/src/game-audio.ts');const result=[];for(const scene of ['menu','combat','core-break','victory','defeat']){const b=await renderAudioPreview(scene,8);let peak=0,sum=0,invalid=0;for(let c=0;c<b.numberOfChannels;c++){const a=b.getChannelData(c);for(const x of a){if(!Number.isFinite(x))invalid++;peak=Math.max(peak,Math.abs(x));sum+=x*x}}result.push({scene,rate:b.sampleRate,seconds:b.duration,channels:b.numberOfChannels,peak,rms:Math.sqrt(sum/b.length/b.numberOfChannels),invalid})}return result})()`);
 const report={metrics,errors,passed:metrics.every(m=>m.invalid===0&&m.peak>.01&&m.peak<.98&&m.rms>.001)&&errors.length===0};await writeFile('design/AUDIO_RENDER_QA.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
});

