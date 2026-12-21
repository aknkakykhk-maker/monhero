// Fixed-main runtime synthetic checks for plan A; output only to stdout.
// node rules-fixtures.cjs /path/to/pinned-checkout (or data bundle containing runtime.js.gz)
const fs=require('fs'),vm=require('vm'),z=require('zlib'),assert=require('assert/strict'),dt=1000/120;
const path=require('path'),root=path.resolve(process.argv[2]||'.'),source=path.join(root,'monster-hero/data/rhythm-mode.js');
const raw=fs.existsSync(source)?fs.readFileSync(source):z.gunzipSync(fs.readFileSync(path.join(root,'runtime.js.gz')));
const crypto=require('node:crypto');
const verify=(b,sha)=>assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,'unexpected fixed-main input');
verify(raw,'7b1709de77ff8a2d3422e96d434907ecc1ac67d8');
const R=vm.runInNewContext(raw.toString()+'\n;({rhythmScrollLocal,rhythmScrollSet,rhythmScrollPos,rhythmScrollEarlyTouches,RHYTHM_SCROLL_FX_PROBE_TRAVEL,rhythmScrollFxChart,mhChart,RHYTHM_SONGS,RHYTHM_HELL_CHARTS,RHYTHM_DEMO_SONG_IDS});');
const official=fs.readFileSync(path.join(root,'tools/mode/rhythm-scroll-fx-check.js'),'utf8');
verify(Buffer.from(official,'utf8'),'53ae7f0128c08fac7f51cbc3754b80ded9976452');
const cut=(a,b)=>official.slice(official.indexOf(a),official.indexOf(b,official.indexOf(a))).trim();
const fxr=Function('return '+cut('Object.freeze({\n  travel:2150','// 前の版').replace(/;$/,''))();
const judge=Function('R','FX_RULE',cut('function fxJudge(c,beat){','\n{\n  const seen=new Set()')+';return fxJudge;')(R,fxr);
const pts=(start=4250,n=8,step=100,g)=>Array.from({length:n},(_,i)=>({type:i%3?'TAP':'FLICK',timeMs:start+i*step,lane:1+3*(i%2),subLaneWidth:2, ...(g==null?{}:{scrollGroup:g})}));
const ch=(changes,notes=pts(),groups)=>({durationMs:11000,laneCount:6,scrollChanges:changes,notes,scrollGroups:groups});
const fx=(f,notes)=>R.rhythmScrollFxChart(R.mhChart(30,notes,11000,6),f), ease=[[4000,'LERP',1],[4750,1.55],[5800,1.55],[6200,1]];
const C=[
 ['等速',ch([[0,1]]),0],
 ['無打停止',ch([[8500,0],[9000,1]]),0],
 ['合法停止',ch([[4000,0],[4200,1]]),1],
 ['合法逆走',ch([[4000,'MOVE',-.01],[4100,1]]),1],
 ['合法急送',fx([{at:4000,kind:'stop',len:900,hold:true},{at:4900,kind:'rush',len:500,peak:.5}],pts(5420)),1],
 ['滑らか加速',ch(ease),1],
 ['密集等速',ch([[0,1]],pts(4250,20,80)),0],
 ['密集滑らか',ch(ease,pts(4250,20,80)),1],
 ['個別のみ',ch([[0,1]],pts(4250,8,100,1),{1:[[0,.8]]}),0],
 ['保護組',ch([[4000,0],[4200,1]],pts(4250,8,100,1),{1:[[0,1]]}),0],
 ['短急送',fx([{at:4000,kind:'stop',len:160,hold:true},{at:4160,kind:'rush',len:160,peak:.3}],pts(4340)),0,'短い'],
 ['早触れ',ch([[4000,'MOVE',-.04],[4150,1]],pts(4070)),0,'早触れ'],
 ['末尾停止',ch([[8000,0]]),0,'末尾'],
 ['持続範囲外',ch([[4000,1.68],[5300,1]]),0,'続けている'],
 ['尾だけという抜け穴：まだ押す0.4倍',ch([[4000,.4],[8200,.1]],pts(4250,24,100)),0,'有効な譜面の後半'],
 ['本当の曲尾：最終操作より後の0.1倍',ch([[8000,.4],[9000,.1]],pts(4250,24,100)),0]

];
const gd=(x)=>x<0?Math.min(1,.75+.25*Math.min(1,-x)):x<=1?.75*(1-x):Math.min(1,Math.log(x)/Math.log(8)), res={};
for(const [name,c,positive,must] of C){
 const D=R.rhythmScrollLocal(c,2150),V=(t,g)=>(D(t+dt/2,g)-D(t-dt/2,g))/dt;
 const j=judge(c,400),errs=[...j.errs],early=new Set();for(const T of R.RHYTHM_SCROLL_FX_PROBE_TRAVEL)for(const n of R.rhythmScrollEarlyTouches(c.scrollChanges,c.notes,T,c.scrollGroups))early.add(n.timeMs);
 if(early.size)errs.push('早触れ');
 if(c.scrollChanges.at(-1)[1]===0)errs.push('末尾');
 // Additional private diagnosis: stop the survey after last playable head/release,
 // not at the last time velocity was >=.9 (the latter can hide an active slow tail).
 const lastAction=Math.max(...c.notes.map(n=>Math.max(n.timeMs,Number(n.endTimeMs)||0)));
 const plateau=[];for(let t=0;t<=lastAction;t+=dt)plateau.push(V(t));
 for(let i=0;i<plateau.length;){let j=i;while(j+1<plateau.length&&Math.abs(plateau[j+1]-plateau[i])<.002)j++;
  const v=plateau[i];if((j-i)>=Math.round(400/dt)&&v>.05&&(v<.5-1e-6||v>1.6+1e-6)&&!errs.some(x=>x.includes('続けている')))errs.push('有効な譜面の後半に範囲外の持続倍率 '+v.toFixed(2));i=j+1;}
 let worst=0;for(const T of [7000,2150,500]){const Dt=R.rhythmScrollLocal(c,T),F=1000/60; for(const g of [undefined,...Object.keys(c.scrollGroups||{})])for(let t=0;t<c.durationMs;t+=F)worst=Math.max(worst,Math.abs(Dt(t+F,g)-Dt(t,g))/T);}
 if(worst>.25)errs.push('1コマ25%超');
 const s=new Map();let min=1,peak=1;
 for(const n of c.notes){let xs=Array.from({length:36},(_,i)=>{const t=n.timeMs-300+i*dt,a=V(t),b=V(t,n.scrollGroup);min=Math.min(min,b);peak=Math.max(peak,b);return (a-1)*(b-1)>0?Math.min(gd(a),gd(b)):0;});s.set(n.timeMs,Math.max(s.get(n.timeMs)||0,.6*xs.reduce((a,b)=>a+b,0)/36+.4*Math.max(...xs)));}
 const ws=Array.from({length:Math.floor(c.notes.at(-1).timeMs/1000)+1},(_,i)=>Math.min(1,[...s].reduce((a,[ms,Q])=>a+(ms>=i*1000&&ms<i*1000+4000?Q:0),0)/8));
 const G0=.7*Math.max(...ws)+.3*ws.reduce((a,b)=>a+b,0)/ws.length,G=errs.length?0:G0;
 res[name]=[+G.toFixed(6),+G0.toFixed(6),+min.toFixed(3),+peak.toFixed(3),j.rush.map(x=>[+x.beats.toFixed(3),+x.peak.toFixed(3)]),[...early],errs]; console.log(name,JSON.stringify(res[name]));
 if(name.startsWith('尾だけ'))assert.equal(j.errs.length,0,'旧検査がこの尾を通す反例');
 assert.equal(+(G>1e-7),positive,name);if(must)assert.ok(errs.join().includes(must),name);
}
assert.ok(res['密集滑らか'][0]>res['滑らか加速'][0]);assert.ok(res['合法逆走'][2]<-.05);

// Compare the exact existing threshold, but restrict the range to last playable head or held-note end.
// There is no scan-and-skip fallback: missing authoring BPM is disclosed, never "pass".
let seen=0, missing=[], moved=[], noFX=0;
for(const id of R.RHYTHM_DEMO_SONG_IDS){
 const s=R.RHYTHM_SONGS.find(s=>s.songId===id);
 for(const d of ['EASY','NORMAL','HARD','EXPERT','MASTER','HELL']){
  const c=d==='HELL'?R.RHYTHM_HELL_CHARTS[id]:s?.difficulties[d]; if(!c?.scrollChanges?.length){noFX++;continue;}
  const author=path.join(root,'tools/mode/authoring',id.replace(/_/g,'-')+'-v3-audio.json');
  let beat;try{beat=Number(JSON.parse(fs.readFileSync(author)).timing.beatMs);}catch{} if(!(beat>150&&beat<1500)){missing.push([id,d]);continue;}
  const D=R.rhythmScrollLocal(c,2150),end=Math.max(...c.notes.map(n=>Math.max(n.timeMs,Number(n.endTimeMs)||0))),vs=[];
  for(let t=0;t<=end;t+=dt)vs.push((D(t+dt/2)-D(t-dt/2))/dt);
  const hold=[];const k=Math.round(beat/dt);
  for(let i=0;i<vs.length;){let j=i;while(j+1<vs.length&&Math.abs(vs[j+1]-vs[i])<.002)j++;const v=vs[i];if(j-i>=k&&v>.05&&(v<.5-1e-6||v>1.6+1e-6))hold.push([i*dt,j*dt,v]);i=j+1;}
  seen++;if(hold.length)moved.push([id,d,hold]);
 }
}
assert.equal(seen+noFX+missing.length,R.RHYTHM_DEMO_SONG_IDS.length*6);
console.log('active-tail-survey',JSON.stringify({published:R.RHYTHM_DEMO_SONG_IDS.length,measured:seen,noFX,missing,outside:moved}));
