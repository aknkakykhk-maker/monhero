'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.env.OUT||__dirname,dirs=[320,390,844],dest=process.argv[2]||path.join(root,'bundle');
const get=(subdir,w)=>JSON.parse(fs.readFileSync(path.join(root,subdir,String(w),'whole.json')));
const output=get('output',390),audio=output.audio,cuts=audio.filter(r=>r.n>0);
assert.deepEqual(output.errors,[]);assert.equal(output.summary.length,14);assert.deepEqual(output.cueErrors,[]);
assert.equal(cuts.length,136);assert.equal(audio.length,151);
function byArrangement(rows){
 const library=[...new Set(rows.filter(r=>r.track).map(r=>r.track))];
 const good=rows.filter(r=>r.outputSeen);
 return {count:rows.length,confirmed:good.length,confirmedMusic:good.filter(x=>x.track).length,confirmedAtmosphere:good.filter(x=>x.room!=='none').length,confirmedQuiet:good.filter(x=>!x.track&&x.room==='none').length,library,unconfirmed:rows.filter(x=>!x.outputSeen)};
}
const listening=byArrangement(cuts),cover=byArrangement(audio.filter(r=>r.n<0));
console.log('outputs',listening.confirmed,cover.confirmed,JSON.stringify(listening.unconfirmed.slice(0,2)));
const blocked={};
for(const w of dirs){
 const b=get('final',w);assert.equal(b.summary.length,14);assert.deepEqual(b.errors,[]);assert.deepEqual(b.issues,[]);
 const rows=b.audio.filter(r=>r.n>0);assert.equal(rows.length,136);
 const different=rows.filter(r=>r.room!==r.ambient||r.track!==r.key);
 assert.ok(different.every(e=>e.room!=='none'&&e.ambient==='none'&&e.track===e.key));
 blocked[w]={chapters:b.summary.length,body:b.summary.reduce((s,r)=>s+r.rows,0),cueMisses:different.length,didNotLoad:different.map(r=>[r.n,r.i,r.room]),markers:b.entryChecks};
 console.log(w,different.length);
}
const extra={};
for(const w of dirs){
 const f=path.join(root,'wk-off',String(w),'whole.json');if(!fs.existsSync(f))continue;
 const q=get('wk-off',w),stats=extra[w]={engine:q.engine,version:q.version,chapters:q.summary.length,pages:q.summary.reduce((s,r)=>s+r.rows,0),hidden:q.summary.reduce((s,r)=>s+r.hidden,0),markers:q.entryChecks,issues:q.issues,errors:q.errors,byChapter:q.summary.map(r=>[r.n,r.rows,r.hidden,r.maxLines,r.issues,r.resume])};
 console.log('WebKit',w,stats.chapters,stats.pages,stats.hidden,q.issues?.length,q.errors.length);
 assert.equal(stats.pages,4235);assert.equal(stats.hidden,47);assert.equal(stats.chapters,14);
 assert.deepEqual(q.errors,[]);
}
fs.mkdirSync(dest,{recursive:true});
fs.writeFileSync(path.join(dest,'output.json'),JSON.stringify({listening,cover,measurements:audio,withoutTone:blocked,webKitThoughtsOff:extra},null,1)+'\n');
