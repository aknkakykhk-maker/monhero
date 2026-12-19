// Run at repo root. Only vm contexts are affected. No files are generated or updated.
const fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const base=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const sizes=JSON.parse(/var SIZES = (.*);/.exec(fs.readFileSync('monster-hero/index.html','utf8'))[1]);
const js=Object.keys(sizes).filter(x=>x.endsWith('.js')).reduce((n,k)=>n+sizes[k],0);
const re=/^const ([A-Za-z0-9_]+)=mhLazyNotes\((\([a-zA-Z,]+\)=>\[[\s\S]*?^\]),(mhTap,.*?\);)/gm;
const defs=[...base.matchAll(re)].map(m=>m[1]);
assert.equal(defs.length,(base.match(/^const [A-Za-z0-9_]+=mhLazyNotes\(/gm)||[]).length);
const probe=vm.createContext({});
vm.runInContext(base+'\n;globalThis.defs={'+defs.join(',')+'};globalThis.cnt=mhLazyNotesCount;',probe);
const counts={},atLoad=new Set();
for (const name of defs) {
  const obj=probe.defs[name];
  if (obj.list)atLoad.add(name);
  counts[name]=probe.cnt(obj);
  assert.equal(counts[name],obj.build(...obj.parts).length);
}
function trial(split){
  return base.replace(re,(all,name,body,rest)=>{
    if(atLoad.has(name))return all;
    const def=split?'const '+name+'=mhLazyNotes((...p)=>packs.'+name+'(...p),'+rest:all;
    return def+name+'.count='+counts[name]+';';
  });
}
if(require.main!==module){module.exports=trial(false);return;}
function scan(){
  const ans=[];
  for(const s of RHYTHM_SONGS){
    const d=rhythmDemoDifficulties(s,RHYTHM_DIFFICULTIES);
    ans.push(s.songId,d.map(x=>x.id).join(','));
    for(const id of Object.keys(s.difficulties||{})){
      const c=s.difficulties[id];
      if(c)ans.push(id,rhythmChartHasNotes(c),c.totalNotes,c.level);
    }
  }
  return ans;
}
const bytes=s=>Buffer.byteLength(s),gzip=s=>zlib.gzipSync(s,{level:6}).length;
const variants={base,count:trial(false),catalog:trial(true)};
console.log({js,defs:defs.length,atLoad:atLoad.size,excluded:[...atLoad]});
const times={}, ref=[];
for(const [k,s] of Object.entries(variants)){
  times[k]=[];
  console.log(k,{bytes:bytes(s),gzip:gzip(s),jsPct:100*(bytes(base)-bytes(s))/js});
}
const keys=Object.keys(variants);
for(let i=0;i<6;i++){
 for(const k of i%2?[...keys].reverse():keys){
  const ctx=vm.createContext({});
  const src=variants[k]+'\n;globalThis.fn='+scan.toString()+';globalThis.stats=mhLazyNotesStats; //'+k+i;
  const t0=performance.now();
  const script=new vm.Script(src);
  const t1=performance.now();
  script.runInContext(ctx);
  const t2=performance.now();
  const vals=Array.from(ctx.fn());
  const t3=performance.now();
  if(!ref.length)ref.push(...vals);
  assert.deepEqual(vals,ref);
  if(!i)console.log(k,ctx.stats(),ref.length);
  else times[k].push([t1-t0,t2-t1,t3-t2,t3-t0]);
 }
}
for(const [k,rows] of Object.entries(times)){
 const median=rows[0].map((_,i)=>rows.map(r=>r[i]).sort((a,b)=>a-b)[2]);
 console.log(k, 'median 5 after warm-up [compile,init,fullScan,total] ms', median.map(x=>+x.toFixed(2)), 'scans',rows.map(r=>+r[2].toFixed(2)));
}
