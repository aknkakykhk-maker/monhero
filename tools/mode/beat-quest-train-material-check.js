#!/usr/bin/env node
// ビートクエスト第2章の修行の場で勝ったときの素材(BEAT_QUEST_TRAIN_MATERIAL)の受け取り(対象・二重受取・上限・保存失敗)を確かめる。
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const src=fs.readFileSync(process.argv[2] || require('node:path').join(__dirname,'../../monster-hero/src/parts/80-screen-rhythm-quest.jsx'),'utf8');
const start=src.indexOf('const BEAT_QUEST_TRAIN_MATERIAL = ');
const end=src.indexOf('// 落とし物を受け取らずに進む', start);
assert.ok(start>=0 && end>start);
let st,pass=true,n=0,chain=Promise.resolve(), writes=0;
const mat=v=>Number.isFinite(v)?Math.max(0,Math.min(9999999,Math.floor(v))):0;
const norm=v=>Object.fromEntries(['shard','stone','soul','keeper'].map(k=>[k,mat(v&&v[k])]));
const ctx={beatQuestMatNum:mat,beatQuestNormalizeMats:norm, beatQuestTrainGearFocus:(spot,ch)=>pass&&ch===2&&/^c2_(breakwater|pier|reef|undersea)$/.test(spot) ? {gear:[{}]}:null, BEAT_QUEST_STORE:{update:fn=>chain=chain.then(()=>{const out=fn(st); if(!out) return false; if (st.fail) return false; assert.deepEqual(Object.keys(out).sort(),['battle','mats']); st={...st,...out}; writes++; return true;})}};
const api=vm.runInNewContext(src.slice(start,end)+'\n({offer:beatQuestTrainMaterialOf,take:beatQuestTakeTrainMaterial})',ctx);
const fresh=(changes={}, b={}, mats={shard:12,stone:2,soul:8,keeper:4})=>({mats,gear:{items:[]},battle:{over:'win',foe:{kind:'boss'},run:{train:'c2_breakwater',ch:2,seed:17,step:2,foes:[{},{},{}],ended:true,settled:2,drop:['plain_charm','heavy_shield'],...changes},...b}});
const equal=(a,b)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),b); n++};
(async()=>{
  for (const spot of ['c2_breakwater','c2_pier','c2_reef','c2_undersea']) {
    st=fresh({train:spot}); const gear=st.gear;
    equal(api.offer(st.battle,st.mats),{shard:4,stone:1});
    equal(await Promise.all([api.take(),api.take()]),[true,false]);
    equal(st.mats,{shard:16,stone:3,soul:8,keeper:4}); assert.equal(st.gear,gear);
    equal(st.battle.run.dropTaken,'train-material');
  }
  for(const [d,b] of [[{ch:1,train:'c1_gate'},{}],[{train:'c2_forged'},{}],[{story:11},{}],[{cond:{}},{}],[{ended:false},{}],[{step:1,settled:1},{}],[{settled:1},{}],[{drop:[]},{}],[{dropTaken:'heavy_shield'},{}],[{dropTaken:'skip'},{}],[{},{over:'lose'}],[{},{over:'time'}],[{},{foe:{kind:'minion'}}]]) {
    st=fresh(d,b); equal(api.offer(st.battle,st.mats),null); equal(await api.take(),false);
  }
  st=fresh();pass=false;equal(await api.take(),false);pass=true;
  st=fresh({}, {}, {shard:9999998,stone:9999999});
  equal(api.offer(st.battle,st.mats),{shard:1,stone:0});
  equal(await api.take(),true);
  st=fresh({}, {}, {shard:9999999,stone:9999999});
  equal(await api.take(),false);
  st=fresh();st.fail=true;equal(await api.take(),false);
  equal(st.mats,{shard:12,stone:2,soul:8,keeper:4});
  assert.equal(st.battle.run.dropTaken,undefined);
  st.fail=false;equal(await api.take(),true);equal(await api.take(),false);
  assert.equal(writes,6);
  console.log(n+'条件 OK（対象、二重受取、素材上限、既存素材、保存失敗と再試行）');
})().catch(e=>{console.error(e);process.exitCode=1});
