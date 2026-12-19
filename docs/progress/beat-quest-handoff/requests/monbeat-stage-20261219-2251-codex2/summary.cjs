'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const sizes=process.argv.includes("--repeat")?[390]:[390,844,320];
const compare=(a,b)=>a-b;
let settings,engine;
for(const w of sizes) {
 let start;
 for(const s of ['base','A','B']){
  const name=w+'-'+s+'.json',file=path.join(__dirname,process.argv.includes("--repeat")?"repeat":"perf",name);
  if(!fs.existsSync(file)&&process.argv.includes('--progress'))continue;
  const r=JSON.parse(fs.readFileSync(file));
  settings||=r.settings;engine||=r.engine;
  assert.deepEqual(r.settings,settings);assert.equal(engine,r.engine);
  const f=r.frames,n=f.length;
  assert(n>50&&r.w===w&&r.s===s&&r.end.canvas===w*2&&r.end.stage);
  assert(f.every((x,i)=>x.ms>=22567&&x.ms<30567&&x.skin===s&&x.gap>0&&x.calls>0&&(!i||x.frameMs>f[i-1].frameMs)));
  const gaps=f.map(x=>x.gap).sort(compare),q=p=>gaps[Math.ceil(n*p)-1].toFixed(1);
  const calls=f.reduce((a,x)=>a+x.calls,0)/n;
  if(s==='base')start=calls;
  const drop=s==='base'?'—':Math.round((1-calls/start)*100)+'%';
  console.log('| '+w+' '+(s==='base'?'現行':s)+' | '+n+' | '+q(.5)+' | '+q(.95)+' | '+q(1)+' | '+gaps.filter(v=>v>25).length+' | '+calls.toFixed(1)+' | '+drop+' | [記録]('+ (process.argv.includes('--repeat')?'repeat':'perf') +'/'+name+') |');
 }
}
