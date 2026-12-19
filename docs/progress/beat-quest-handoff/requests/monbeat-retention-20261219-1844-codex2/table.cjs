const fs=require('node:fs'),assert=require('node:assert/strict');
const names={homeBefore:'冒頭のHOME',song:'曲決定前',start:'演奏開始',result:'結果',result95:'結果でさらに95秒',homeReturn:'HOME到達から2秒',home95:'HOMEでさらに95秒'};
console.log('|戻り方|画面|光|文字|音源（圧縮）|展開音|PSS|\n|---|---|---:|---:|---:|---:|---:|');
assert.ok([4,5].includes(process.argv.length));
for(const [i,f] of process.argv.slice(2).entries()){
  const r=JSON.parse(fs.readFileSync(f));
  assert.equal(r.route,['hold','home','hold'][i]);
  assert.equal(r.engine,i===2?'webkit':'chromium');
  assert.equal(r.info.n,116);
  assert.equal(r.errors,0);assert.equal(r.missing,0);
  assert.deepEqual(Object.keys(r.phases),Object.keys(names).filter(k=>k!==(r.route==='home'?'result95':'home95')));
  for(const [k,s] of Object.entries(r.phases)){
    const h=s.held;
    const nums=[h['演奏の光の絵'],h['演奏の字の取り置き'],h['音・区切る曲の中身'],s.decoded,s.pss];
    assert(nums.every(x=>Number.isFinite(x) && x>=0));
    assert(s.documentVisible);
    assert(k.startsWith('home')===s.home);
    assert(k.startsWith('result')===s.clear);
    if(k.startsWith('result'))assert(nums[0]>0 && nums[1]>0);
    if(k==='result95')for(const name of ['演奏の光の絵','演奏の字の取り置き'])assert.equal(h[name],r.phases.result.held[name]);
    if(['homeBefore','homeReturn','home95'].includes(k))assert.deepEqual(nums.slice(0,2),[0,0]);
    console.log('|'+[i===2?'WebKit・結果で待機':r.route==='hold'?'結果で待機':'すぐ戻る',names[k],...nums].join('|')+'|');
  }
}
