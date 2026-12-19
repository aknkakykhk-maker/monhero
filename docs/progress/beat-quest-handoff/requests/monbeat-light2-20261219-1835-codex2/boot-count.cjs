// Based on the 16:34 boot-count.cjs. Load the real table as a separate classic script.
// Run in repo root after applying count.patch. Inputs are read-only, including index.html.
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const zlib = require('node:zlib'), path = require('node:path');
const mod = require(path.resolve(process.env.COUNT_TOOL || 'tools/mode/rhythm-count-table.js'));
const src = fs.readFileSync('monster-hero/data/rhythm-mode.js', 'utf8');
const html = fs.readFileSync('monster-hero/index.html', 'utf8');
const next = mod.render(html, src);
const code = next.match(/<script id="mh-rhythm-counts">([\s\S]*?)<\/script>/)[1];
const url = html.match(/<script src="(data\/rhythm-mode.js\?v=[0-9a-f]+)"/)[1];
const doc = {currentScript:{previousElementSibling:{getAttribute:k=>k==='src'?url:null}}};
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
const defs = [...src.matchAll(/^const (\w+)=mhLazyNotes\(/gm)].map(m=>m[1]);
const meta = 'globalThis.scan='+scan.toString()+';globalThis.stats=mhLazyNotesStats;';
const getDefs = '['+defs.join(',')+']';
const old = /\n<script id="mh-rhythm-counts">[\s\S]*?<\/script>/;
const strip = s=>s.replace(old,'');
const size = s=>Buffer.byteLength(s), zip = s=>zlib.gzipSync(s,{level:6}).length;
assert.equal(strip(next),strip(html));
mod.checkTable(next,src);
const stale = next.replace(/(\[\w+Notes,)(\d+),/,(_,a,n)=>a+(Number(n)+1)+',');
assert.notEqual(stale,next);
assert.throws(()=>mod.checkTable(stale,src),/古い/);
assert.throws(()=>mod.checkTable(strip(next),src),/古い/);
assert.throws(()=>mod.checkTable(next,src+'\n'),/不一致/);
assert.throws(()=>mod.checkTable(next.replace(old,m=>m+m),src),/位置/);
const ctx=vm.createContext({});
vm.runInContext(src,ctx);
const defsAll=vm.runInContext(getDefs,ctx), original=Array.from(defsAll,z=>z.count);
function fallback(label,script,document=doc) {
  ctx.document=document;
  vm.runInContext(script,ctx);
  assert.deepEqual(Array.from(defsAll,z=>z.count),original,label);
}
fallback('old url',code,{currentScript:{previousElementSibling:{getAttribute:()=>url+'0'}}});
fallback('missing reference',code.replace(defs.at(-2),'unknownChartForTest'));
fallback('corrupt count',stale.match(/<script id="mh-rhythm-counts">([\s\S]*?)<\/script>/)[1]);
const tmp=defsAll[0].build;
defsAll[0].build=()=>[];
fallback('old source, same url',code);
defsAll[0].build=tmp;
vm.runInContext(code,ctx);
const filled=defsAll.filter((z,i)=>original[i]===-1&&z.count>=0).length;
assert.equal(filled,original.filter(n=>n===-1).length);
for(const z of defsAll)assert.equal(z.count,z.build(...z.parts).length);
console.log('source',url,'table bytes',size(next)-size(strip(next)),'HTML gzip6 delta',zip(next)-zip(strip(next)));
console.log('defs',defs.length,'primed',filled,'existing',defs.length-filled,'drift and fallback checks OK');
const times={base:[],table:[]}, expected=[];
for(let i=0;i<6;i++)for(const k of i%2?['table','base']:['base','table']){
  const c=vm.createContext({});
  const text=src+'\n// boot-count-'+k+i;
  const t0=performance.now();
  const base=new vm.Script(text);
  const t1=performance.now();
  base.runInContext(c);
  const t2=performance.now();
  c.document=doc;
  if(k==='table')new vm.Script(code).runInContext(c);
  const t3=performance.now();
  vm.runInContext(meta,c);
  const t4=performance.now();
  const vals=Array.from(c.scan());
  const t5=performance.now();
  if(!expected.length)expected.push(...vals);
  assert.deepEqual(vals,expected);
  assert.equal(c.stats().builds,defs.length-filled);
  if(i)times[k].push([t1-t0,t2-t1,t3-t2,t5-t4,t3-t0+t5-t4]);
}
console.log('same values',expected.length,'[compile, init, prime, fullScan, total] ms, 1 warmup + 5');
for(const [k,rows] of Object.entries(times)){
  const median=rows[0].map((_,i)=>rows.map(r=>r[i]).sort((a,b)=>a-b)[2]);
  console.log(k,'median',median.map(n=>+n.toFixed(2)),'totals',rows.map(r=>+r[4].toFixed(2)));
}
