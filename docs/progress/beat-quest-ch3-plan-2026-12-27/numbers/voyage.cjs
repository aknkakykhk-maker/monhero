// 第2章の計測を終えた同じ隊で第21〜30話を試す。総合力・成績による敵の再補正なし。
// 島の強さの提案はここでだけ使う。本体へ書き戻さない。
'use strict';
const assert = require('node:assert/strict');
const { records,Q } = require('./arrival.cjs')();
const { tune,perf } = require('./battle.cjs');
const { pair } = require('./draw.cjs');
const table = require('./table.cjs');
const island=require('./island.cjs');
const { proposal, lapsFor, lapCases }=island;
const mark = r => r ? (r.win?'勝':'負') : '';
const mean = a => +(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);
function median(a) {
  const seq=a.slice().sort((a,b)=>a-b);
  return Math.round((seq[(seq.length-1)>>1]+seq[seq.length>>1])/2);
}
const force = ({party,equip})=>Q.beatQuestForceSum(Q.beatQuestForceTeam(party,equip));
function fight(c,no,rate,seed,lap,auto=false,attack=proposal(no),weak=lapsFor(no)) {
  const args={...c.set(no),no,boss:Q.beatQuestStoryBossOf(no),ch:3,tier:2,progression:true,seed};
  let b=lap ? Q.beatQuestLapStart(args) : Q.beatQuestRunStart(args);
  Object.assign(b.run,{story:no,ch:3,firstClear:!lap});
  const r=Q.beatQuestRng((seed^0x83ac5)>>>0),p=perf(rate);
  const kinds=b.run.foes.map(f=>f.kind||'boss');
  assert.equal(kinds.length,lap?4:3);
  let turns=0,bossTurns=0;
  for(;;) {
    const boss=b.foe.kind==='boss';
    assert(!b.foe.port);
    tune(b.foe,no,1,boss ? {base:attack,...(lap?weak:{})} : undefined);
    while(!b.over) {
      assert(++turns<600);
      if(boss) bossTurns++;
      if(auto) b=Q.beatQuestAutoTurn(b,'',r);
      else {
        const a=Q.beatQuestTurnNow(b);
        const id=a.who==='foe' ? null : Q.beatQuestAutoPick(b,a.i,r);
        b=Q.beatQuestTurnApply(b,id===Q.BEAT_QUEST_REST_ID?0:p,id);
      }
    }
    if(b.over!=='win'||boss) break;
    const {party,equip}=c.set(no);
    b=Q.beatQuestRunNext(b,party,equip);
  }
  const left=mean(b.members.map(m=>Math.max(0,m.hp)/m.hpMax*100));
  return {kinds,win:b.over==='win',turns,bossTurns,round:bossTurns?b.round:0,left};
}
const episodes=[],landing=[],groups=new Map();
const trials=new Map(),repeats=new Map(),automatic=new Map();
function record(map,keys,i,trial) {
  const key=keys.join(',');
  if(!map.has(key)) map.set(key,{keys,stats:[]});
  map.get(key).stats.push({id:i+1,...trial});
}
const weapons=Object.fromEntries(Q.BEAT_QUEST_WEAPON_FORMS.map(f=>[f.id,f.name]));
for (const {c,i,team,mode,plan,pct,level,force:power,info,story:port,lap:portLap} of records) {
  const key=[i+1,pct,mode],rate=pct/100;
  const before=c.bag(),coast=c.set(21);
  const slots=coast.equip.armWield;
  const gear=coast.party.members.map((m,j)=>{
    assert.equal(team[j],m.sp);
    const names=slots[Q.beatQuestMemberKey(m)].map(id=>{
      const w=coast.equip.arms.items.find(x=>x.uid===id);
      return weapons[w.form]+'＋'+w.plus+'重'+w.dup;
    });
    assert.equal(names.length,4);
    return [Q.beatQuestMonOf(m.sp).name,names.join('・')];
  });
  landing.push([...key,...gear.flat(),info.laps,info.lv,power,mark(port),port.turns,mark(portLap),portLap.turns,
    plan[9],level,force(coast),before.exp,c.info().shared,before.stone,before.rock,before.shard]);
  for(let no=21;no<=30;no++) {
    const seed=no*10000+i*73, n=plan[no-21], x=c.info(), enter=force(c.set(no)), bag=c.bag();
    const story=fight(c,no,rate,seed,false);
    if(pct===60) {
      // 直近の港から持ち越した隊で攻撃力だけを変える。ライフ・予告・決め技・演奏の成績は固定。
      if(Object.hasOwn(island.adjusted,no)) for(let k=0;k<8;k++) {
        const old=island.rows[no][1], attack=5*Math.round(old*(1-.05*k)/5);
        const test=attack===proposal(no)?story:fight(c,no,rate,seed,false,false,attack);
        record(trials,[no,mode,old,attack,attack===proposal(no)?'採用':'比較'],i,test);
      }
      if(mode==='半分') for(const offset of [1000,2000,3000]) {
        record(repeats,[no,offset],i,fight(c,no,rate,seed+offset,false));
      }
    }
    c.grow(no,false,story.kinds);
    // 毎話クリア直後に1周。予定が0なら育ちへ反映しない。オートもここから別に測る。
    const first=fight(c,no,rate,seed+500,true);
    const auto=pct===60 ? fight(c,no,rate,seed+500,true,true) : null;
    if(pct===60&&mode==='目安') for(const weak of lapCases) {
      const same=weak===lapsFor(no);
      const test=same?auto:fight(c,no,rate,seed+500,true,true,proposal(no),weak);
      record(automatic,[no,weak.hp*100,weak.attack*100,same?'採用':'比較'],i,test);
    }
    const laps=[];
    for(let j=0;j<n;j++) {
      const lap=j===0?first:fight(c,no,rate,seed+500+j,true);
      laps.push(lap);
      c.grow(no,true,lap.kinds);
    }
    const next=c.info(),out=c.bag(),leave=force(c.set(no+1)),done=x.laps-plan.reduce((s,v)=>s+v,0);
    const [a,b]=pair(no);
    const count=k=>(out[k]||0)-(bag[k]||0);
    assert(count(a)>=2&&count(b)>=1&&next.laps-x.laps===n);
    episodes.push([...key,no,done,x.lv,enter,mark(story),story.turns,story.bossTurns,story.round,story.left,
      mark(first),first.turns,mark(auto),auto?.turns||'',n,...[0,1,2].map(j=>mark(laps[j])),
      count('exp'),next.shared-x.shared,Q.BEAT_QUEST_MATS[a],count(a),Q.BEAT_QUEST_MATS[b],count(b),
      next.lv,leave,out.shard]);
    const label=[pct,mode,no].join(',');
    if(!groups.has(label))groups.set(label,[]);
    groups.get(label).push({id:i+1,story,first,auto,laps,x,done,enter,next,leave});
  }
}
const summaries=[];
for (const [label,a] of groups) {
  assert.equal(a.length,32);
  const [pct,mode,no]=label.split(',');
  const wins=k=>a.filter(x=>x[k]?.win).length;
  const stat=(f,fn=mean)=>fn(a.map(f));
  const laps=a.flatMap(x=>x.laps);
  const losses=k=>a.filter(x=>x[k]&&!x[k].win).map(x=>x.id).join('・');
  summaries.push([pct,mode,no,a[0].done,a[0].x.lv,stat(x=>x.enter,median),wins('story'),stat(x=>x.story.turns),
    stat(x=>x.story.bossTurns),stat(x=>x.story.left),wins('first'),stat(x=>x.first.turns),a[0].auto?wins('auto'):'',
    laps.filter(x=>x.win).length,laps.length,a[0].next.lv,stat(x=>x.leave,median),
    a.filter(x=>x.story.win&&x.story.round<4).length,losses('story'),losses('first'),losses('auto')]);
}
function report(name,header,dict) {
  const rows=[];
  for(const {keys,stats} of dict.values()) {
    assert.equal(new Set(stats.map(x=>x.id)).size,32);
    rows.push([...keys,stats.filter(x=>x.win).length,mean(stats.map(x=>x.turns)),mean(stats.map(x=>x.left)),
      stats.filter(x=>!x.win).map(x=>x.id).join('・')]);
  }
  table(name,header+' 勝利 手数 残ライフ% 敗北番号',rows);
}
report('tuning','話 配分 最初の攻撃 比較した攻撃 区分',trials);
report('redraw','話 乱数の開始値への加算',repeats);
report('auto','話 ライフ% 攻撃% 区分',automatic);
table('landing','隊 成績% 配分 1体目 装備1 2体目 装備2 3体目 装備3 第20話直前周数 第20話開始Lv 第20話総合力 物語 手数 周回 手数周回 第20話後の周数 第21話開始Lv 第21話総合力 累計経験値 共通経験値 ひびき石 大岩の鼓石 残かけら',landing);
table('voyage','隊 成績% 配分 話 島の直前周数 開始Lv 総合力 物語 手数 ボス手数 ボスラウンド 残ライフ% 周回試行 周回手数 全オート 全オート手数 予定周数 1周目 2周目 3周目 経験値計 共通経験値 手下素材 手下数 ボス素材 ボス数 周回後Lv 周回後総合力 残かけら',episodes);
table('voyage-summary','成績% 配分 話 島の直前周数 開始Lv 総合力 物語勝 手数 ボス手数 残ライフ% 周回試行勝 周回手数 全オート勝 周回勝 周回数 周回後Lv 周回後総合力 4ラウンド前勝 物語敗北番号 周回試行敗北番号 全オート敗北番号',summaries);
console.log('第3章',summaries.length,'条件。成績60％の各話の勝利数');
for(const mode of ['なし','半分','目安']) {
  const g=summaries.filter(row=>row[0]==='60'&&row[1]===mode);
  for(const k of [6,10,12]) console.log(mode,['物語','周回','全オート'][k===6?0:k===10?1:2],g.map(row=>row[k]).join(' '));
}
