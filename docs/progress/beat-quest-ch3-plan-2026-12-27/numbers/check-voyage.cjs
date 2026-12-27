// 第2章で測った隊の持ち越し・物語・演奏した周回・全オートを独立集計する。
'use strict';
const assert=require('node:assert/strict');
const {schedules,pair}=require('./growth.cjs');
const Q=require('./engine.cjs');
module.exports=function verify(csv) {
  const landed=csv('landing'), details=csv('voyage'), groups=csv('voyage-summary');
  assert.deepEqual([landed.length,details.length,groups.length],[288,2880,90]);
  const id=r=>[r.隊,r['成績%'],r.配分].join('/');
  const group=r=>[r['成績%'],r.配分,r.話].join('/');
  const teams=new Map(),prev=new Map(),data=new Map();
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const count=(a,k)=>a.filter(x=>x[k]==='勝').length;
  const mean=(a,k)=>+(sum(a.map(x=>+x[k]))/a.length).toFixed(1);
  const median=(a,k)=>{
    const values=a.map(v=>+v[k]).sort((x,y)=>x-y);
    assert.equal(values.length,32);
    return Math.round((values[15]+values[16])/2);
  };
  const portArms=new Set(['短剣','投げ輪','爪','魔導書','ばち','弓','杖']);
  const worn=new Map();
  for(const row of landed) {
    const t=[1,2,3].map(i=>row[i+'体目']);
    assert.equal(new Set(t).size,3);
    if(teams.has(row.隊))assert.deepEqual(teams.get(row.隊),t);
    else teams.set(row.隊,t);
    const slots=[1,2,3].flatMap(i=>row['装備'+i].split('・'));
    assert.equal(slots.length,12);
    assert(slots.every(s=>!s.includes('undefined') && /＋\d+重\d+$/.test(s)));
    assert.equal(new Set(slots.map(s=>s.split('＋')[0])).size,12);
    const gifts=slots.filter(s=>portArms.has(s.split('＋')[0])).length;
    if(worn.has(row.隊))assert.equal(worn.get(row.隊),gifts);
    worn.set(row.隊,gifts);
    assert.equal(+row.第20話直前周数+Number(row.第20話後の周数),sum(schedules[row.配分]));
    assert.equal(row.物語,'勝');
    assert.equal(row.周回,'勝');
    assert(+row.ひびき石>=8&&+row.大岩の鼓石>=1);
    assert(!prev.has(id(row)));
    prev.set(id(row),{no:20,laps:0,lv:row.第21話開始Lv,power:row.第21話総合力,exp:+row.累計経験値});
  }
  assert.equal(teams.size,32);
  assert.deepEqual([7,6,5].map(n=>[...worn.values()].filter(v=>v===n).length),[19,9,4]);
  assert.equal(new Set([...teams.values()].map(v=>v.slice().sort().join('/'))).size,32);
  for(const r of details) {
    const key=id(r), b=prev.get(key), no=+r.話;
    assert.equal(no,b.no+1);
    assert.equal(+r.島の直前周数,b.laps);
    assert.equal(r.開始Lv,b.lv);
    assert.equal(r.総合力,b.power);
    const n=schedules[r.配分][no-21],gain=+r.経験値計;
    assert.equal(+r.予定周数,n);
    assert.equal(gain,Math.round(Q.beatQuestAdventureBaseExp(no)*(+r['成績%']/100/.8)) + Number(r.共通経験値));
    for (const key of ['物語','周回試行','全オート']) {
      const tested=key!=='全オート'||r['成績%']==='60';
      assert(tested ? ['勝','負'].includes(r[key]) : r[key]==='');
    }
    for(let i=1;i<=3;i++)assert(i<=n?['勝','負'].includes(r[i+'周目']):r[i+'周目']==='');
    if(n>0)assert.equal(r.周回試行,r['1周目']);
    const [a,z]=pair(no);
    assert.deepEqual([r.手下素材,r.ボス素材],[Q.BEAT_QUEST_MATS[a],Q.BEAT_QUEST_MATS[z]]);
    assert(Number(r.手下数)>=2&&Number(r.ボス数)>=1+n);
    assert.equal(Q.beatQuestLevelOf(b.exp).lv,+b.lv);
    assert.equal(Q.beatQuestLevelOf(b.exp+gain).lv,+r.周回後Lv);
    prev.set(key,{no,laps:b.laps+n,lv:r.周回後Lv,power:r.周回後総合力,exp:b.exp+gain});
    if(!data.has(group(r)))data.set(group(r),[]);
    data.get(group(r)).push(r);
  }
  assert([...prev.values()].every(v=>v.no===30));
  assert.equal(data.size,90);
  for(const g of groups) {
    const rows=data.get(group(g));
    assert.equal(new Set(rows.map(id)).size,32);
    assert.equal(rows.length,32);
    assert(rows.every(r=>r.開始Lv===g.開始Lv&&r.島の直前周数===g.島の直前周数&&r.周回後Lv===g.周回後Lv));
    for(const k of ['総合力','周回後総合力'])assert.equal(median(rows,k),+g[k]);
    for(const k of ['手数','ボス手数','周回手数','残ライフ%'])assert.equal(mean(rows,k),+g[k]);
    assert.equal(+g['4ラウンド前勝'],rows.filter(r=>r.物語==='勝'&&+r.ボスラウンド<4).length);
    for(const k of ['物語','周回試行','全オート']) {
      assert.equal(count(rows,k),+g[k+'勝']);
      assert.equal(rows.filter(r=>r[k]==='負').map(r=>r.隊).join('・'),g[k+'敗北番号']);
    }
    assert.equal(sum(rows.map(r=>+r.予定周数)),+g.周回数);
    assert.equal(sum([1,2,3].map(i=>count(rows,i+'周目'))),+g.周回勝);
    data.delete(group(g));
  }
  assert.equal(data.size,0);
  assert.equal(new Set([...teams.values()].flat()).size,31);
  assert.equal(sum(groups.map(g=>+g.周回数)),3648);
  const rewards=csv('rewards');
  for(const r of details) {
    const pct=r['成績%'], k='経験値'+pct+'%';
    const sample=rewards.filter(t=>t.配分===r.配分 && t.話===r.話);
    assert(+r.開始Lv<=+r.話+2 && +r.周回後Lv<=+r.話+2);
    if(r.配分==='なし') { assert.equal(+r.共通経験値,0); continue; }
    assert.equal(sum(sample.map(t=>+t[k])),+r.経験値計);
    assert.equal(sum(sample.slice(1).map(t=>+t[k])),+r.共通経験値);
  }
  const baseline=csv('tuning'),other=csv('redraw'),auto=csv('auto');
  const island=require('./island.cjs');
  assert.deepEqual([baseline.length,other.length,auto.length],[96,30,60]);
  for(const r of [...baseline,...other,...auto]) {
    const loss=r.敗北番号?r.敗北番号.split('・').map(Number):[];
    assert.equal(+r.勝利+loss.length,32);
    assert.equal(new Set(loss).size,loss.length);
    assert(loss.every(n=>n>=1&&n<=32));
  }
  for(const key of Object.keys(island.adjusted)) {
    const passing=baseline.filter(t=>t.話===key&&t.配分==='半分'&&+t.勝利===32)
      .filter(row=>baseline.some(t=>t.話===key&&t.配分==='目安'&&+t.勝利===32&&t.比較した攻撃===row.比較した攻撃));
    assert.equal(Math.max(...passing.map(row=>+row.比較した攻撃)),island.proposal(+key));
    for(const mode of ['なし','半分','目安']) {
      const main=groups.find(t=>t.話===key&&t.配分===mode&&t['成績%']==='60');
      const trial=baseline.filter(t=>t.話===key&&t.配分===mode);
      assert.equal(new Set(trial.map(x=>x.比較した攻撃)).size,8);
      assert.equal(trial.filter(t=>t.区分==='採用').length,1);
      const chosen=trial.find(t=>t.区分==='採用');
      assert.equal(+chosen.比較した攻撃,island.proposal(+key));
      assert.equal(chosen.敗北番号,main.物語敗北番号);
    }
  }
  for(let i=21;i<=30;i++) {
    const choices=auto.filter(v=>+v.話===i);
    assert.equal(choices.length,6);
    const actual=choices.filter(t=>t.区分==='採用');
    assert.equal(actual.length,1);
    const rule=island.lapsFor(i);
    assert.equal(+actual[0]['ライフ%'],100*rule.hp);
    assert.equal(+actual[0]['攻撃%'],100*rule.attack);
    const row=groups.find(g=>+g.話===i&&g.配分==='目安'&&g['成績%']==='60');
    assert.equal(actual[0].敗北番号,row.全オート敗北番号);
  }
  const main=groups.filter(r=>r.配分!=='なし');
  assert.equal(sum(main.map(g=>+g.物語勝)),1920);
  assert.equal(sum(main.map(g=>+g.周回勝)),3648);
  assert.equal(sum(other.map(r=>+r.勝利)),957);
  const fs=require('node:fs'), path=require('node:path');
  const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
  const text=read('README.md'), questions=read('../../../../QUESTIONS.md'), equipment=read('rewards.md');
  const render=(a,k)=>median(a,k).toLocaleString('en-US');
  for(let no=21;no<=30;no++) {
    const stage=groups.filter(r=>+r.話===no);
    const half=stage.filter(r=>r.配分==='半分');
    assert.equal(half.length,3);
    const plan=stage.find(x=>x.配分==='目安');
    const stats=[no+' '+Q.beatQuestStoryBossOf(no).name,island.stats(no,'minion').join('／'),
      island.rows[no][0]+'／'+island.proposal(no),half[0].島の直前周数+'／'+plan.島の直前周数,
      ...half.map(h=>(+h.ボス手数).toFixed(1))];
    assert(text.includes('|'+stats.join('|')+'|'),no+'話の表');
  }
  for(const key of ['なし','半分','目安']) {
    const laps=sum(schedules[key]);
    const p=landed.filter(b=>b.配分===key&&b['成績%']==='60');
    const landing=[laps?key+laps+'周':key,p[0].第20話直前周数,p[0].第20話開始Lv+'／'+render(p,'第20話総合力'),
      p[0].第20話後の周数,p[0].第21話開始Lv+'／'+render(p,'第21話総合力')];
    assert(text.includes('|'+landing.join('|')+'|'));
    if (laps) {
      const a=groups.filter(x=>x.配分===key&&x['成績%']==='60');
      assert(text.includes('|'+[key,...a.map(r=>r.全オート勝)].join('|')+'|'));
    }
    const reward=[];
    for(const rate of ['60','80','95']) {
      const rows=details.filter(x=>x.配分===key&&x['成績%']===rate), boss=rows.filter(x=>x.話==='30');
      const selected=groups.filter(x=>x.配分===key&&x['成績%']===rate);
      const wins=sum(selected.map(x=>+x.周回勝));
      assert.equal(rows.length,320);
      const totals=[rate+'％',laps,count(rows,'物語')+'/320',laps?wins+'/'+laps*32:'―',
        mean(rows,'手数').toFixed(1),boss[0].開始Lv+'／'+render(boss,'総合力'),
        boss[0].周回後Lv+'／'+render(boss,'周回後総合力')];
      assert(text.includes('|'+totals.join('|')+'|'),totals.join('|'));
      const first=rows.filter(x=>x.隊==='1');
      reward.push(['経験値計','共通経験値'].map(k=>sum(first.map(x=>+x[k])).toLocaleString('en-US')).join('／'));
    }
    if(laps)assert(equipment.includes('|'+reward.join('|')+'|'));
  }
  for(const [hp,attack] of [[70,45],[80,60],[70,40]]) {
    const a=auto.filter(t=>+t.話>=28&&+t['ライフ%']===hp&&+t['攻撃%']===attack);
    assert.equal(a.length,3);
    assert(questions.includes(a.map(t=>t.勝利).join('・')+'隊'));
  }
  console.log('港の32隊・288条件を引き継ぎ、島の2,880件・集計90行と照合');
};
