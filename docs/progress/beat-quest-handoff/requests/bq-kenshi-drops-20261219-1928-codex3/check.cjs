// 適用後のリポジトリ直下から node <この資料の場所>/check.cjs。保存・通信なし。
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = f => fs.readFileSync('monster-hero/' + f, 'utf8');
const ally = read('data/ally-monsters.js');
const imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const test = vm.runInNewContext([
  imgs.map(k => 'var ' + k + ' = "' + k + '";').join('\n'), ally, read('data/assistant-masmon-techs.js'),
  read('src/parts/39-beat-quest.jsx'),read('src/parts/39-beat-quest-turn.jsx'), read('src/parts/39-beat-quest-weapon.jsx'),
  '({list:BEAT_QUEST_KENSHI_SWORDS,offer:beatQuestKenshiSwordOffer, techs:ASSISTANT_MASMON_TECHS.species.KenshiMocchi,' +
  'fx:beatQuestWeaponFx,cap:beatQuestWeaponPlusMax,roll:beatQuestWeaponRollTier,rare:beatQuestWeaponRollRarity,' +
  'make:beatQuestWeaponFromDrop,settle:beatQuestRunSettle, rng:beatQuestRng, reward:beatQuestRunReward})'
].join('\n'));
const names = ['夜空の剣','エリュシデータ','ダークリパルサー','青薔薇の剣'];
const techNames = ['スターバースト・ストリーム','ジ・エクリプス','デュアル・サーキュラー','黒桜吹雪'];
const card = r => 'w:Mocchi:sword:U:t' + r;
assert.equal(new Set(test.list.map(s => s.id)).size, 4);
for (const [i,s] of test.list.entries()) {
  const t = test.techs.find(t => t.id === s.techId);
  assert.deepEqual([s.name,s.sp,s.form,s.rarity,s.tier,s.star,s.plus], [names[i],'KenshiMocchi','sword','U',i+11,1,0]);
  assert.deepEqual([t.name,t.rank,t.power],[techNames[i],[5,5,4,5][i],[54,61,60,66][i]]);
  assert.deepEqual([test.fx(s).atk,test.fx(s).atkFlat,test.cap(s.tier)],[[.50,.54,.58,.62][i],18,30+i*2]);
  const old = test.make('w:KenshiMocchi:sword:U:t'+s.tier);
  assert.equal(old.tier,s.tier);
  assert.deepEqual(test.fx(old),test.fx(s));
  assert(!Object.hasOwn(old,'techId'));
}
const state = story => ({run:{story,ch:Math.ceil(story/10),step:2},foe:{kind:'boss',phase:2},over:'win',tier:2,members:[]});
for (let no=1;no<=120;no++) {
  const st=state(no), c=st.run.ch;
  for(let r=1;r<=14;r++) {
    const expected = r>=11 && r>=c && r<=c+2 ? names[r-11] : undefined;
    for(const roll of [0,81/680-1e-10]) assert.equal(test.offer(st,card(r),roll)?.name,expected);
    for(const roll of [-1,81/680,1,NaN]) assert.equal(test.offer(st,card(r),roll),null);
  }
}
const st = state(111);
for(const f of ['',null,'w:Mocchi:sword:U:t99','w:Mocchi:sword:L:t14','w:Mocchi:sword:R:t14','w:Mocchi:sword:N:t14','w:Mocchi:sword:U:el:t14']) assert.equal(test.offer(st,f,0),null);
for(const bad of [{over:'lose'},{foe:{kind:'minion'}},{foe:{kind:'elite'}},{foe:{kind:'mimic'}},{run:{}},...['train','weekFirst'].map(k=>({run:{...st.run,[k]:true}})),{run:{...st.run,ch:11}}]) assert.equal(test.offer({...st,...bad},card(14),0),null);
const plan=[{kind:'minion'},{kind:'elite'},{kind:'boss',phase:0,phases:[{},{},{}]}];
for(const replay of [false,true]){
  const s=state(120);
  s.run={...s.run,seed:123,exp:0,bossDealt:0,...(replay?{foes:[plan[2]],step:0,replayPlan:plan}:{foes:plan})};
  s.log=[];s.dealt=1;
  for(const phase of [0,1]){
    s.foe={kind:'boss',phase};
    assert.equal(test.settle(s).run.drop.length,0);
    assert.equal(test.offer(s,card(14),0),null);
  }
  s.foe={kind:'boss',phase:2};
  const groups=[];
  // 既存の精算で報酬の組数を確認し、同じ渡し方で判定を確認する。
  const result=test.settle(s);
  assert.equal(result.run.ended,true);
  if (replay) {
    assert.equal(result.run.replayDrops.length,3);
    plan.forEach((foe,step)=>groups.push({...s,foe,run:{...s.run,step,foes:plan}}));
  } else groups.push(s);
  assert.equal(groups.filter(g=>test.offer(g,card(14),0)).length,1);
}
let u=0;
for(let i=0;i<45;i++) if(test.rare(()=>(i+.5)/45,'U')==='U')u++;
assert.equal(u,30);
let total=0;
for(let i=0;i<680;i++)if(test.offer(st,card(14),(i+.5)/680))total++;
assert.equal(total,81);
for(let c=8;c<=12;c++){
  const counts=[0,0,0,0];
  for(let i=0;i<100;i++){
    const r=test.roll({chapter:c,boss:true},()=>(i+.5)/100);
    const s=test.offer(state(c*10),card(r),0);
    if(s)counts[s.tier-11]++;
  }
  assert.deepEqual(counts,[[0,0,0,0],[26,0,0,0],[40,26,0,0],[30,40,26,0],[0,30,40,30]][c-8]);
  console.log('第'+c+'章',counts.map(n=>(n*u/45*total/680).toFixed(4)+'%').join(' / '));
}
console.log('4品・120話×14ランク・本人の技・通常剣との一致・初戦と再戦・入手範囲と抽選を確認');
// 山場の候補に残る割合を、実際の報酬処理と別に作った専用剣の判定値で照合する。
const tries=100000;
for(const c of [9,10,11,12]){
  const trial=state(c*10), found=[0,0,0,0];
  let kiki=0;
  for(let seed=1;seed<=tries;seed++){
    trial.run.seed=seed;
    const {drop}=test.reward(trial,false);
    if(drop.includes('kiki_ribbon_u'))kiki++;
    const s=test.offer(trial,drop.at(-1),test.rng((seed^0x76e75b53)>>>0)());
    if(s)found[s.tier-11]++;
  }
  const target=[[2.0647,0,0,0],[3.1765,2.0647,0,0],[2.3824,3.1765,2.0647,0],[0,2.3824,3.1765,2.3824]][c-9];
  console.log('第'+c+'章 各10万回',found,'リボン',kiki);
  found.forEach((v,i)=>assert(target[i] ? Math.abs(v/tries*100-target[i])<.25 : v===0));
  assert(Math.abs(kiki/tries-27/340)<.004);
}
