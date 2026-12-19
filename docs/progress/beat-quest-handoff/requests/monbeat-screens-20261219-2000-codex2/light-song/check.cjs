// Only run the changed effect and noteSong on local dummy values. No persistence or requests.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=fs.readFileSync(path.join(__dirname,'mode.patch'),'utf8').split(/^--- a\//m).slice(1).map(chunk=>{
  const f=chunk.split('\n')[0],before=fs.readFileSync(f,'utf8');
  let after=before;
  for(const h of chunk.split(/^@@ .+? @@\n/m).slice(1)){
    const lines=h.trimEnd().split('\n');
    const without=c=>lines.filter(x=>!x.startsWith(c)).map(x=>x.slice(1)).join('\n');
    const src=without('+');
    assert.equal(after.split(src).length,2);
    after=after.replace(src,()=>without('-'));
  }
  return [before,after];
});
function run(variant,enabled,auto){
  const events=[],saves=[];
  const code=files[0][variant],fn=code.slice(code.indexOf('  const noteSong = '),code.indexOf('  const startAuto = '));
  const effect=files[1][variant].split('\n').find(s=>s.includes('ASSET_CACHE.noteSong(rhythmSelectedSongId'));
  const context={settings:{enabled,auto,songs:['a','b']},songPaths:id=>[id+'.mp3',id+'.jpg'],ASSET_RECENT_SONG_LIMIT:3,
    save:()=>saves.push(JSON.stringify(context.settings)),enqueue:(p,front)=>events.push([p[0],front]),useEffect:f=>f()};
  const api=vm.runInNewContext(fn+';const ASSET_CACHE={noteSong}; ({noteSong,step:(gameState,rhythmSelectedSongId)=>{'+effect+'}})',context);
  api.step('HOME','a');api.step('RHYTHM_MODE_SELECT','c');
  assert.equal(events.length,enabled&&auto&&!variant?1:0);
  api.step('RHYTHM_DEMO_HOME','c');api.step('RHYTHM_DEMO_HOME','b');
  api.step('RHYTHM_MODE_SELECT','b');api.step('HOME','b');api.noteSong('b',{front:false});
  assert.equal(saves.length,2);
  return {saves,events};
}
for(const enabled of [false,true])for(const auto of [false,true]){
  const a=run(0,enabled,auto),b=run(1,enabled,auto);
  assert.deepEqual(a.saves,b.saves);
  assert.deepEqual(b.events,enabled&&auto?[['c.mp3',true],['b.mp3',true],['b.mp3',false]]:[]);
}
console.log('OK: no enqueue on mode selection, next screen, changed selection, front=false, 4 combinations of flags, identical saved values');
