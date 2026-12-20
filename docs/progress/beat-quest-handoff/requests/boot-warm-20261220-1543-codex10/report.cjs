const fs=require('fs'),assert=require('node:assert/strict');
const med=a=>{a.sort((a,b)=>a-b);let i=Math.floor(a.length/2);return (a[i]+a[a.length-1-i])/2};
for(const filename of process.argv.slice(2)){
 const raw=JSON.parse(fs.readFileSync(filename)).slice(2);
 for(const s of new Set(raw.map(r=>r.s))){
  const cases=raw.filter(r=>r.s===s);
  for(const r of cases){
    assert.ok(!r.requests.length&&r.sw&&r.have&&!r.err.length);
    assert.equal(r.resources.length,s==='a'?2:1);
    assert.ok(r.resources.every(a=>a[4]>0&&a[3]===18116709));
    assert.deepEqual(r.audio,{bgm:38,se:54});assert.equal(r.bgm,'melo_dear_santa');
  }
  const t=k=>med(cases.map(x=>x[k]));
  console.log(filename,s,cases.length,...['react','start','title','home'].map(t),'min',Math.min(...cases.map(r=>r.home)),'max',Math.max(...cases.map(r=>r.home)));
 }
}
