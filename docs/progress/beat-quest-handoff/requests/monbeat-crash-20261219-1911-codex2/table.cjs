// Run in the directory containing the four synthetic comparison files.
const fs=require('node:fs'),assert=require('node:assert/strict');
console.log('|環境|向き|開始時の字|2.4秒後の字|約15秒後の字|開始後に作った2D Canvasの枚数|開始後に新設した画素の概算|');
console.log('|---|---|---:|---:|---:|---:|---:|');
for (const [engine,tag] of [['webkit','wk'],['chromium','c']])for(const route of ['fixed','rotate']){
  const a=JSON.parse(fs.readFileSync(tag+'-'+route+'.json','utf8'));
  assert.equal(a.engine,engine);assert.equal(a.route,route);assert.equal(a.missing,0);assert.equal(a.errors,0);assert.equal(a.info.n,116);
  const {start:s,after1:f,after6:e}=a.phases;
  assert.equal(s.light,6.1);assert.equal(s.playing,true);
  let prev=s;
  for(let i=1;i<=6;i++){
    const z=a.phases['after'+i];
    assert(z.playing&&z.visible);assert(z.songMs>prev.songMs);
    assert.equal(z.w,route==='rotate'&&i%2?s.h:s.w);assert.equal(z.lost,0);
    assert.equal(z.text,f.text);assert.equal(z.light,s.light);
    assert.equal(z.count,f.count);assert.equal(z.created,f.created);
    prev=z;
  }
  if(route==='fixed')assert.equal(f.text,s.text);
  else assert(f.text>s.text);
  console.log('|'+[engine+' '+a.info.backend,route==='fixed'?'縦固定':'縦横6回',s.text,f.text,e.text,e.count-s.count,(e.created-s.created).toFixed(2)].join('|')+'|');
}
