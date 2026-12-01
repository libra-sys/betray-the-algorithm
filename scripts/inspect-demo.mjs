/** Post-capture inspection only. Does not start a browser, record, or alter the movie. */
import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const folder=resolve(process.argv[2]??'work/v11/recording-0700-take01');
const reportName=process.argv[4]??'recording-report.json';if(!/^[a-z0-9-]+\.json$/.test(reportName))throw Error('Use a local recording report basename');
const report=JSON.parse(await readFile(join(folder,reportName),'utf8'));
const revision=process.argv[3]??'initial';if(!/^[a-z0-9-]+$/.test(revision))throw Error('Use a short explicit QC revision label');
const suffix=revision==='initial'?'':`-${revision}`,output=join(folder,`media-qc${suffix}.json`),pictures=join(folder,`qc-stills${suffix}`);
try{await access(output);throw Error('Existing QC is protected; inspect it or choose another take');}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(pictures,{recursive:true});
async function run(binary,args){return new Promise((accept,reject)=>{const child=spawn(binary,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';child.stdout.on('data',data=>stdout=(stdout+data).slice(-2_000_000));child.stderr.on('data',data=>stderr=(stderr+data).slice(-2_000_000));child.on('error',reject);child.on('close',code=>accept({code,stdout,stderr}));});}
const probed=await run('ffprobe',['-v','error','-show_format','-show_streams','-of','json',report.output]);
if(probed.code)throw Error(probed.stderr);const probe=JSON.parse(probed.stdout),video=probe.streams.find(s=>s.codec_type==='video'),audio=probe.streams.find(s=>s.codec_type==='audio');
const decoded=await run('ffmpeg',['-hide_banner','-nostats','-v','error','-i',report.output,'-map','0:v:0','-map','0:a:0','-f','null','-']);
const sound=await run('ffmpeg',['-hide_banner','-nostats','-i',report.output,'-map','0:a:0','-vn','-af','aformat=sample_fmts=fltp,silencedetect=noise=-60dB:d=3,astats=reset=0','-f','null','-']);
const overall=sound.stderr.slice(sound.stderr.lastIndexOf('Overall'));
const metric=key=>{const found=overall.match(new RegExp(key+':\\s+([-+\\d.inf]+)'));return found?Number(found[1]):null;};
const audioMetrics={peakDb:metric('Peak level dB'),rmsDb:metric('RMS level dB'),nanSamples:metric('Number of NaNs'),infiniteSamples:metric('Number of Infs'),silenceEvents:sound.stderr.split('\n').filter(line=>line.includes('silence_start:')||line.includes('silence_end:'))};
const duration=Number(probe.format.duration),ratio=String(video?.avg_frame_rate??'0/1').split('/').map(Number),fps=ratio[0]/ratio[1];
const stageTimes=(report.milestones??[]).filter(m=>m.authorizations>0).map(m=>(report.gameplayVideoOffset??3.2)+m.wallSeconds+.15);
const times=[...new Set([1,5,...stageTimes,20,40,60,80,Math.max(0,duration-1)].map(t=>Math.min(duration-.1,Math.max(0,t)).toFixed(3)))].sort((a,b)=>Number(a)-Number(b));
const stills=[];for(const [index,time]of times.entries()){const file=join(pictures,`frame-${String(index).padStart(2,'0')}-at-${time}s.png`),result=await run('ffmpeg',['-hide_banner','-nostats','-v','error','-n','-ss',time,'-i',report.output,'-frames:v','1',file]);stills.push({time:Number(time),file,extracted:result.code===0,error:result.code?result.stderr:null});}
const end=report.finalGame,p=end?.position;
const checks={startedAtOrAfter0700:Date.parse(report.recordingStartedAt)>=Date.parse('2026-12-01T07:00:00+08:00'),expectedDimensions:video?.width===report.width&&video?.height===report.height,frameRate30:Math.abs(fps-30)<.01,adequateActualCaptureRate:report.captureAverageFps>=24&&report.p95CaptureGapSeconds<=.1,hasAudio:Boolean(audio),fullDecode:decoded.code===0&&!decoded.stderr.trim(),durationMatchesCapture:Math.abs(duration-report.duration)<.2,nonSilentAudio:sound.code===0&&Number.isFinite(audioMetrics.rmsDb)&&audioMetrics.rmsDb>-80,noNonFiniteAudio:audioMetrics.nanSamples===0&&audioMetrics.infiniteSamples===0,actualExit:Boolean(end?.result==='win'&&end.authorizations===3&&end.bossHp===0&&p&&Math.abs(p.x)<=1.35&&p.z<=-12),summaryVisible:end?.screen==='summary',captureHadNoRuntimeErrors:!(report.errors??[]).length,stillsExtracted:stills.every(s=>s.extracted)};
const qc={createdAt:new Date().toISOString(),revision,source:report.output,candidateManifest:report.candidateManifest,probe,checks,technicalPassed:Object.values(checks).every(Boolean),audioMetrics,decodeLog:decoded.stderr,soundAnalysisTail:sound.stderr.slice(-7000),stills,visualReview:'PENDING_DIRECT_INSPECTION',boundary:'Full decode, track metadata and waveform statistics are technical checks. Inspect the extracted actual frames and rhythm before accepting the film; numerical audio checks are not subjective listening or human playtesting. Original game mix only; recorder has no microphone input or narration source.'};
await writeFile(output,JSON.stringify(qc,null,2));console.log(JSON.stringify({output,checks,technicalPassed:qc.technicalPassed,audioMetrics,stills:stills.map(s=>s.file)}));if(!qc.technicalPassed)process.exitCode=1;
