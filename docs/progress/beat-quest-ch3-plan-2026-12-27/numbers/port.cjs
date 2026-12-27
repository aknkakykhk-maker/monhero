// 同じ隊と装備で港の最終話を実際の第2章の計算に通す。島の敵の補正や技は使わない。
'use strict';
const assert = require('node:assert/strict');
const { hasPort } = require('./draw.cjs');
const { roster, schedules, grow, storySeed, lapSeed } = require('./growth.cjs');
const { attempt } = require('./battle.cjs');
const table = require('./table.cjs');
assert(hasPort, '港の武器と素材が入った別の作業場所を BQ_PORT_ROOT で指定する');
const teams = roster(), rows = [];
for (const pct of [60,80,95]) {
  const rate=pct/100;
  for (const mode of ['半分','目安',...(pct===60 ? ['なし'] : [])]) {
    let story=0, laps=0, won=0;
    teams.forEach((entry,i)=>{
      const team=i+1, r=grow(entry,team,rate,schedules[mode],true), u=r[20];
      const first=attempt(20,u,0,storySeed(20,team),rate);
      const loop=u.beforeLap.map((v,j)=>attempt(20,v,0,lapSeed(20,team,j),rate,{lap:true}));
      assert.equal(first.second,u.second);
      assert.equal(loop.length,schedules[mode][9]);
      const mark = c=>c ? c.win ? '勝' : '負' : '';
      const wins=loop.filter(x=>x.win).length;
      story+=Number(first.win);
      laps+=loop.length;
      won+=wins;
      rows.push([team,pct,mode,u.lv,u.f,mark(first),first.stage,first.turns,first.boss,
        ...[0,1,2].flatMap(j=>[mark(loop[j]),loop[j]?.turns||'']),r[21].lv,r[21].f]);
    });
    console.log(pct,mode,'港の初勝利',story,'/ 32　周回',won,'/',laps);
  }
}
table('port','隊 成績% 配分 第20話開始Lv 現総合力20 物語 到達戦 全番 山場番 1周目 番1 2周目 番2 3周目 番3 第21話開始Lv 現総合力21',rows);
