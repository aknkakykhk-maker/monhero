const assert = require('node:assert/strict');
for (const shape of ['portrait','landscape']){
  const [base,trial]=['base','trial'].map(name=>require('./'+shape+'-'+name+'.json'));
  console.log(shape);
  for (const run of [base,trial]) {
    const {boot,between,phases:{home,market}}=run;
    assert.equal(run.errors+run.missing+run.closed,0);
    assert.deepEqual(run.viewport,shape==='portrait'?[390,844,3]:[844,390,3]);
    assert(run.breeder.labels.includes('アイコン')&&run.breeder.iconCalls>market.iconCalls);
    assert.equal(market.iconCalls,run===base?market.marketRuns:0);
    assert(market.marketRuns>0);
    console.log(run.variant,'boot',run.readyMs,run.beforeHomeMs,boot.bytes,'gap',run.betweenMs,between.bytes,'total',boot.bytes+home.bytes+between.bytes+market.bytes);
    for (const [name,v] of Object.entries(run.phases)) {
      assert(v.accessible&&v.nextReady&&Number.isFinite(v.firstReady)&&Number.isFinite(v.firstSeen));
      assert(v.art[1]>0&&v.art[2]>0&&v.visible&&v.ok&&v.controls.length);
      console.log(name,v.firstSeen,v.firstReady,v.count,v.bytes,v.before.heldTotal,v.heldTotal,v.audio,v.low.length,v.marketRuns,v.iconCalls,...[v.frames,v.first,v.later].map(m=>[m.n,m.p95,m.max,m.over34].join('/')));
    }
  }
  for(const name of ['home','market']){
    const a=base.phases[name],b=trial.phases[name];
    assert.deepEqual(a.controls,b.controls);
    assert.deepEqual(a.art,b.art);
    assert.deepEqual(a.greeting,b.greeting);
    const audio=v=>Object.keys(v.files).filter(k=>k.endsWith('.mp3')).sort();
    assert.deepEqual(audio(a),audio(b));
    console.log('OK: controls, art and audio',name,a.controls.length,...a.art,...audio(a));
  }
  for(const run of [base,trial]){
    const {original,restored}=run.heightProbe;
    assert.deepEqual(restored,original);
    assert.equal(run.phases.market.low.length,0);
    assert(run.phases.market.greeting[0]);
    console.log('Height probe',run.variant,run.heightProbe);
  }
  assert.deepEqual(base.heightProbe,trial.heightProbe);
  assert.deepEqual(base.breeder.labels,trial.breeder.labels);
  const all=x=>({...x.boot.files,...x.phases.home.files,...x.between.files,...x.phases.market.files});
  // Split out the assistant face badges, which move between runs.
  const withoutFaces=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!k.includes('/assistant/face/')));
  assert.deepEqual(withoutFaces(base.phases.market.files),withoutFaces(trial.phases.market.files));
  const delta=o=>Object.entries(o).filter(([k])=>!all(trial)[k]);
  const removed=delta(withoutFaces(base.phases.home.files));
  assert.deepEqual(withoutFaces(base.boot.files),withoutFaces(trial.boot.files));
  for (const run of [base,trial]) {
    assert.equal(run.phases.home.controls.length,7);
    assert.equal(run.phases.market.controls.length,4);
    assert.equal(new Set(run.phases.home.low).size,run===base?15:7);
  }
  for (const [k] of removed) assert(k.includes('/images/monsters/')||k.endsWith('/moo.png')||k.endsWith('/home-background-xmas.jpg'),k);
  const total=removed.reduce((sum,[,v])=>sum+v,0);
  console.log('Removed from HOME through market, excluding assistant faces',total);
  for(const [a,b] of [[base,trial],[trial,base]]) {
    const files=all(b);
    console.log(a.variant+' only',Object.entries(all(a)).filter(([k])=>!files[k]).map(([k,v])=>k.split('/').pop()+' '+v));
  }
}
