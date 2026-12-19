// node report.cjs base.json [headlog.json] — takes paths relative to this script.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const round=n=>Math.round(n*10)/10;
const bucket=x=>Math.round(x.songMs/5000)*5;
const data=process.argv.slice(2).map(file=>JSON.parse(fs.readFileSync(path.resolve(__dirname,file))));
const mib=b=>b/1048576;
const pcm=x=>x.chunks.flat().reduce((n,e)=>n+e[1],0);
const stats=v=>{
 const a=v.filter(Number.isFinite).sort((a,b)=>a-b),n=a.length;
 return !n?null:[a[0],(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2,a[n-1]].map(round);
};
function report(d){
 const rows=d.samples,plays=rows.filter(x=>x.phase==='play');
 const keys=[...new Set(rows.flatMap(x=>Object.keys(x.held)))];
 const phase=k=>rows.find(v=>v.phase===k),first=plays[0],last=plays.at(-1);
 assert.equal(d.errors,0);assert.deepEqual(d.missing,[]);assert(!d.partial);
 assert.deepEqual(d.viewport,[390,844,3]);assert.equal(d.song,'departure');assert.equal(d.diff,'HARD');
 assert.equal(d.info.n,502);assert(d.bot.ok);
 assert(plays.length>=12&&first.songMs<3000);
 assert(plays.every((x,i)=>x.visible&&x.playing&&x.run?.song===d.song&&(!i||x.songMs>plays[i-1].songMs)));
 assert(rows.every(x=>!x.work.loss&&!x.work.hidden));
 console.log('\n'+d.variant,d.version,d.info,d.bot,d.mp3,d.short?'short':d.audit);
 console.log('Samples',plays.length,'music range (ms)',first.songMs,last.songMs,'real elapsed (ms)',last.ms-first.ms);
 console.log('Sampling gap (ms)',stats(plays.slice(1).map((x,i)=>x.songMs-plays[i].songMs)));
 if(!d.short){
   assert(last.songMs>290000);
   assert(phase('result').result&&phase('result5').result&&phase('songReturn'));
   assert(phase('homeReturn').home&&phase('home10').home);
   assert.equal(d.audit.counted,502);assert.equal(d.audit.done,502);
   assert.equal(d.audit.judgments,d.variant.includes('log')?0:502);assert.equal(d.audit.logMatch,true);
 }
 console.log('last audio',last.run.chunked);
 console.log('observed backend, hidden, loss, process names',d.info.backend,last.work.hidden,last.work.loss,d.processNames);
 assert(plays.every(x=>x.run.chunked&&x.run.chunked.failed===0&&x.run.chunked.late===0));
 assert(plays.every(x=>x.memory.webProcesses===1&&x.memory.webPss>0&&x.memory.webRss>=x.memory.webPss));
 if(!d.short)assert.equal(last.run.chunked.decoded,last.run.chunked.count);
 console.log('Time bins rounded to target sampling times; MiB triples are min, median and max.');
 console.log('bin n, PSS(all), PSS(web), RSS(web), MEM_HELD, decoded chunks, new detached canvas count, final log lengths (judge, input, press, release)');
 let prev=phase('song');
 for(let sec=0;sec<=bucket(last);sec+=60){
   const list=plays.filter(x=>bucket(x)>=sec&&bucket(x)<sec+60);
   assert(list.length);
   const after=list.at(-1),r=after.run;
   const cols=[x=>x.memory.pss,x=>x.memory.webPss,x=>x.memory.webRss,x=>x.total,x=>mib(pcm(x))].map(f=>stats(list.map(f))?.join('/')??'-');
   console.log(sec+'–'+bucket(after),list.length,...cols,after.work.count-prev.work.count,[r.judgments,r.inputs,r.starts,r.releases].join('/'));
   prev=after;
 }
 const steady=plays.filter(x=>bucket(x)>=25&&bucket(x)<280&&bucket(x)%20!==0);
 console.log('25…275s non-boundary samples', steady.length,'PCM (bytes)',stats(steady.map(pcm)),'MEM_HELD',stats(steady.map(x=>x.total)));
 for(const [label,fn] of Object.entries({PSS:x=>x.memory.pss,webPSS:x=>x.memory.webPss,webRSS:x=>x.memory.webRss,MEM_HELD:x=>x.total,PCM:x=>mib(pcm(x))})){
   const [peak]=plays.slice().sort((a,b)=>fn(b)-fn(a));
   console.log(label,'peak',round(fn(peak)),'MiB at',peak.songMs,'ms');
 }
 for(const key of keys){
   const v=stats(plays.map(x=>x.held[key]));
   if(v?.[2])console.log(key,v.join('/'));
 }
 for(const [label,fn] of Object.entries({images:x=>x.images,canvasBytes:x=>x.canvasBytes,tags:x=>x.tags,HUD:x=>x.hud.main,small:x=>x.hud.small,smallBytes:x=>x.hud.smallBytes,active:x=>x.run.active,feedback:x=>x.run.feedback})){
   console.log(label,stats(plays.map(fn)));
 }
 for(const x of rows.filter(x=>x.phase!=='play'||[first,last].includes(x)))
   console.log(x.phase,x.songMs,x.result,x.memory.webPss,x.memory.webRss,x.memory.pss,x.total,round(mib(pcm(x))),x.images,x.hud.main,x.work.count,round(mib(x.work.bytes)));
 return steady;
}
const [a,b]=data.map(report);
if(a&&b){
 const pairs=a.map(x=>[x,b.find(v=>bucket(v)===bucket(x))]).filter(y=>y[1]);
 const diff=pairs.map(([x,y])=>pcm(x)-pcm(y));
 console.log('Matched samples',pairs.length,'removed bytes',stats(diff),'MiB',stats(diff.map(mib)));
 if(data[0].variant==='base' && data[1].variant==='headlog'){
   assert(pairs.length>0);
   for(const [x,y] of pairs){
     assert.equal(x.chunks.length,1);assert.equal(y.chunks.length,1);
     assert.equal(x.chunks[0][0][0],0);
     assert.deepEqual(x.chunks[0].slice(1),y.chunks[0]);
     assert.equal(pcm(x)-pcm(y),x.chunks[0][0][1]);
     assert.equal(y.run.judgments,0);
   }
   console.log('Every matched pair differs only by the first PCM chunk in the active chunk map.');
   const all=data.map(d=>d.samples.filter(x=>x.phase==='play'&&bucket(x)>=25));
   const matched=all[0].map(x=>[x,all[1].find(v=>bucket(v)===bucket(x))]).filter(y=>y[1]);
   const identical=matched.filter(([x,y])=>x.chunks[0]?.[0]?.[0]===0&&
     JSON.stringify(x.chunks[0].slice(1))===JSON.stringify(y.chunks[0]));
   console.log('All times >=25s (including boundaries):',matched.length,'pairs,',identical.length,
     'same remaining chunks, removed bytes',stats(matched.map(([x,y])=>pcm(x)-pcm(y))));
   console.log('First change to visible canvas area (ms)',all.map(a=>a.find(x=>x.canvasBytes!==a[0].canvasBytes)?.songMs));

 }
}
