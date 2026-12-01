/** Reconstruct actual wall-clock ordering without changing any source frames or game events. */
import {readFile,writeFile,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
const folder=resolve(process.argv[2]??''),report=JSON.parse(await readFile(join(folder,'recording-report.json'),'utf8'));
const original=JSON.parse(await readFile(join(folder,'frame-timestamps.json'),'utf8'));
const frames=[...original].sort((a,b)=>a.timestamp-b.timestamp||a.index-b.index);
const inversions=original.slice(1).flatMap((f,i)=>f.timestamp<original[i].timestamp?[{previousIndex:original[i].index,index:f.index,delta:f.timestamp-original[i].timestamp}]:[]);
if(!inversions.length)throw Error('No timestamp inversion; do not re-encode an unaffected take.');
const output=join(folder,'main-demo-actual-gameplay-chronological.mp4');
try{await access(output);throw Error('Corrected take already exists')}catch(e){if(e.code!=='ENOENT')throw e}
const end=frames.at(-1).timestamp+1/30,duration=end-frames[0].timestamp;
const quote=p=>`'${p.replaceAll(String.fromCharCode(92),'/').replaceAll("'","'\\''")}'`;
const image=f=>join(folder,'frames',`frame-${String(f.index).padStart(6,'0')}.jpg`);
const concat=frames.map((f,i)=>`file ${quote(image(f))}\nduration ${Math.max(.001,(frames[i+1]?.timestamp??end)-f.timestamp).toFixed(6)}`).join('\n')+`\nfile ${quote(image(frames.at(-1)))}\n`;
const concatFile=join(folder,'frames-chronological.ffconcat');await writeFile(concatFile,concat);
const correction={createdAt:new Date().toISOString(),inversions,source:report.output,output,sourceFrames:original.length,outputFrames:frames.length,allFramesPreserved:frames.length===original.length,framePixelsModified:false,audioReplaced:false,method:'Stable ascending sort by original Chrome capture timestamps; retain original image files and original game audio. No gameplay acceleration, fixture, visual replacement, or hidden removal of pauses.',originalNegativeGapClampExtraSeconds:inversions.reduce((s,v)=>s+.001-v.delta,0),duration};
await writeFile(join(folder,'timeline-repair.json'),JSON.stringify(correction,null,2));
await new Promise((resolve,reject)=>{const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-f','concat','-safe','0','-i',concatFile,'-i',join(folder,'game-original-audio.webm'),'-map','0:v:0','-map','1:a:0','-vf','fps=30,format=yuv420p','-af',`atrim=start=${report.audioVideoStartOffset.toFixed(6)},asetpts=PTS-STARTPTS,apad`,'-c:v','libx264','-preset','fast','-crf','18','-c:a','aac','-b:a','160k','-t',duration.toFixed(6),'-movflags','+faststart',output],{windowsHide:true,stdio:['ignore','ignore','pipe']});let tail='';child.stderr.on('data',data=>tail=(tail+data).slice(-4000));child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error(tail||`ffmpeg ${code}`)))});
const gaps=frames.slice(1).map((f,i)=>f.timestamp-frames[i].timestamp).sort((a,b)=>a-b);
const corrected={...report,output,duration,captureAverageFps:frames.length/duration,p95CaptureGapSeconds:gaps[Math.floor(gaps.length*.95)],maxCaptureGapSeconds:gaps.at(-1),timelineCorrection:correction,status:'CAPTURED_PENDING_MEDIA_QC'};
await writeFile(join(folder,'recording-report-chronological.json'),JSON.stringify(corrected,null,2));
console.log(JSON.stringify({output,inversions,frames:frames.length,duration}));
