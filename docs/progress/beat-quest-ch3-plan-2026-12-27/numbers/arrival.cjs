// 第2章の試算をそのまま最終周まで進め、隊・装備・乱数の状態を第21話へ渡す。
// 元の集計90行と編成、周数が全て一致するまで島の試算をしない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const engine = require('./engine.cjs');
const { port, pair } = require('./draw.cjs');
function arrival() {
  const root = process.env.BQ_PORT_ROOT;
  assert(root && engine.measureIsland, '第2章の32隊を計測した版の場所を BQ_PORT_ROOT で指定する');
  const Q = engine.measureIsland();
  assert.equal(Q.beatQuestTrialForm(),false);
  assert.equal(Q.beatQuestFarmForms('',21).length,20);
  const upstream = JSON.parse(fs.readFileSync(path.resolve(root,
    'docs/progress/beat-quest-ch2-build-2026-12-27/balance.json'),'utf8'));
  const source = fs.readFileSync(path.resolve(root,'tools/mode/beat-quest-port-balance.js'),'utf8');
  const end = source.indexOf('const data = { parties, plans, results:[] };');
  assert(end>0);
  let code = source.slice(0,end);
  function add(before, after) {
    assert.equal(code.split(before).length,2,'港の測定器の変更を確認 '+before);
    code=code.replace(before,()=>after);
  }
  // 保存や出力部分は動かさず、持ち物の集計と最終周後の受け取りを追加する。
  add('let exp = 0, wins', 'const mats={}; let exp = 0, wins');
  add('if (lap) laps++;', `if (!lap) {
    const [a,b]=pair(no);
    mats[a]=(mats[a]||0)+2;
    mats[b]=(mats[b]||0)+1;
  }
  if (lap) laps++;`);
  add('chapter:2,owned','chapter:no>20?3:2,owned');
  add('shard += item.shard;', `shard += item.shard;
    for(const [k,v] of Object.entries(item.mats||{})) mats[k]=(mats[k]||0)+v;`);
  add('return { set,grow,gift, info:', 'return { set,grow,gift, bag:()=>({exp,shard,...mats}), info:');
  const last='for (let n=0;n<count;n++) c.grow(no,true,lap.kinds);';
  add(last,last+'\n      if(no===20) collect(c,i,force,info,story,lap);');
  const api = {...Q};
  // 第21話から素材の組だけを島へ。第20話までは港の抽選を通す。
  api.beatQuestLapRoll = (a,r) => (a.no>20 ? port.lap : Q.beatQuestLapRoll)(a,r);
  const pending=[];
  const {parties,plans,run}=vm.runInNewContext(code+'\n({parties,plans,run});',{
    require:id=>{
      if (id==='node:assert/strict') return assert;
      assert.equal(id,'./beat-quest-measure');
      return {measurePort:()=>api};
    }, pair,collect:(c,i,force,info,story,lap)=>pending.push({c,i,force,info,story,lap})
  });
  const records=[],results=[];
  for (const [mode,plan] of Object.entries(plans)) for (const pct of [60,80,95]) {
    const episodes=run(plan,pct/100);
    results.push({label:mode,rate:pct,episodes});
    assert.equal(pending.length,32);
    for (const row of pending.splice(0)) {
      const {c,i}=row;
      const {party,equip}=c.set(21);
      const level=c.info().lv;
      assert(party.members.every(m=>m.exp===c.bag().exp));
      assert.equal(c.info().laps,plan.reduce((a,b)=>a+b));
      assert.equal(equip.arms.items.length,19);
      records.push({...row,team:parties[i],mode,plan,pct,level});
    }
    assert.deepEqual(JSON.parse(JSON.stringify(results.at(-1))),upstream.results[results.length-1]);
  }
  assert.deepEqual(JSON.parse(JSON.stringify({parties,plans,results})),upstream);
  console.log('港の90行・32隊の組・配分がすべて一致。第20話を終えた状態を',records.length,'件引き継ぎ');
  return {records,Q};
}
module.exports = arrival;
