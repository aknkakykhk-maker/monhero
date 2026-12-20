'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = ['turn', 'common'].map(k => fs.readFileSync(path.join(process.env.SRC || __dirname, 'monster-hero/src/parts', k === 'turn' ? '39-beat-quest-turn.jsx' : '39-beat-gear-common.jsx'), 'utf8')).join('\n');
const tech = (id, opts = {}) => ({ id, name: id, rank: 1, dist: [0], kind: 'pow', power: 20, habit: 'eco', ...opts });
const species = {
  A: [tech('attack'),tech('strong', {power: 100}),tech('heal',{role:'heal'}),tech('buff',{role:'cheer'}),tech('guard',{role:'guard'}),tech('burn',{slot:'f',fxIds:['burn']}),tech('defUp',{slot:'f',fxIds:['defUp']})],
  F: [tech('one'),tech('all',{kind:'wise'}),tech('pierce',{habit:'sure'}),tech('fixed',{fixedTarget:0}),tech('powerful',{power:100}),tech('huge',{kind:'wise',power:100})]
};
species.B = species.C = species.A;
const api = vm.runInNewContext(src+'\n({ rank:beatQuestArmorTierOf, rarity:beatQuestArmorRarityOf, apply:beatQuestTurnApply, aim:beatQuestFoeAim, effect:beatQuestAssistEffect, next:beatQuestRunNext, weekly: BEAT_QUEST_TURN_BOSSES[0].id })', { ASSISTANT_MASMON_TECHS: { species } });
const clone = x => JSON.parse(JSON.stringify(x));
const member = e => ({ sp:'A',hp:5000,hpMax:5000,atk:200,pow:200,wise:200,tough:200,guts:100,fx:e?{assistGear:e}:{} });
const start = (equip,run={story:4}) => ({round:1,bossId:'x',members:equip.map(member),foe:{sp:'F',kind:'minion',hp:200000,hpMax:200000,atk:420,pow:420,wise:420,tough:180,techs:['one']},run,log:[],dealt:0});
const step = (s, i, id, rate=.5, act) => {
  const a = clone(s);
  if (i < 0) a.foe.techs = [id];
  a.queue = [i < 0 ? {who:'foe'} : {who:'ally',i}, {who:'foe'}];
  const result = api.apply(a, rate, i < 0 ? null : id, act);
  return result;
};
const attack = (s,i=0,id='attack',rate=.5) => step(s,i,id,rate);
const defend = (s,id='one',rate=.5,act) => step(s,-1,id,rate,act);
const last = s => s.log.at(-1);
const plain = s => { const x=clone(s); delete x.assist; if(x.run) delete x.run.assistUsed; x.members.forEach(m=>delete m.fx?.assistGear); return x; };
const hp = s => s.members.reduce((sum,m)=>sum+m.hp,0);
const compare = (s,i,id='attack',r=.5) => {
  const a=attack(s,i,id,r), b=attack(plain(s),i,id,r);
  const delta = last(a).v-last(b).v;
  assert.equal(a.dealt-b.dealt,delta);
  assert.equal(b.foe.hp-a.foe.hp,delta);
  assert.equal(a.rd[i]-b.rd[i],delta);
  assert.equal(a.members[i].guts,b.members[i].guts);
  return [a,delta,last(b).v];
};
const counts = { aid:10, cheer:10, copy:9, guard:6, reboot:10, watch:5 };
for(const [effect,n] of Object.entries(counts)) {
  const valid = Array.from({length:12},(_,r)=>api.effect(effect,r)).filter(Boolean);
  assert.equal(valid.length,n);
  for(let i=1;i<n;i++) assert.ok(valid[i-1].pct<=valid[i].pct && valid[i-1].cap<=valid[i].cap);
}
assert.deepEqual(clone(api.effect('aid',1)),{pct:1,cap:0,heal:4});
assert.deepEqual(clone(api.effect('aid',10)),{pct:5,cap:0,heal:8});
assert.equal(api.effect('guard',5).cap,28);
assert.equal(api.effect('guard',10).cap,43);
assert.equal(api.effect('watch',6).cap,36);
assert.equal(api.effect('watch',10).cap,52);
// 本人の最初の直接攻撃だけ記録。別の隊員・支援・ためる・再開・過剰なダメージ。
{
  let s = start([{copy:2},{copy:10}]);
  s = attack(s,0,'buff');
  assert.ok(!s.assist.copy);
  s = attack(s,0,'strong');
  const snapshot=clone(s);
  assert.equal(s.assist.copy.direct,last(s).v);
  assert.equal(compare(s,1)[1],0);
  s=attack(attack(s,1),0,'__rest');
  assert.ok(s.assist.copy);
  const [a,bonus]=compare(s,0);
  assert.equal(bonus,12);
  assert.equal(compare(a,0)[1],0);
  assert.equal(compare(a,1)[1],0);
  assert.equal(compare(snapshot,0)[1],12);
  assert.deepEqual(clone(attack(snapshot,0)),clone(attack(snapshot,0)));
  const first = attack(start([{copy:10}],{train:'practice'}),0);
  const [b,extra] = compare(first,0,'strong');
  assert.equal(extra,Math.round(last(first).v*.09));
  assert.equal(compare(b,0,'strong')[1],0);
}
// ききは実回復・強化の後の仲間の攻撃2回。うち1回がコピーと同時でも強い方だけ。追撃から火傷を増やさない。
{
  let s = start([{cheer:1},{copy:10},{cheer:10}]);
  s=attack(s,0,'heal');
  assert.ok(!s.assist.cheer);
  s=attack(s,1,'strong');
  s=attack(s,0,'buff');
  assert.equal(s.assist.cheer.left,2);
  s=attack(s,2,'buff');
  assert.equal(s.assist.cheer.i,0);
  assert.equal(compare(s,0)[1],0);
  const [a,bonus] = compare(s,1,'strong');
  assert.equal(bonus,36);
  assert.equal(a.assist.cheer.left,1);
  const [b,second,direct]=compare(a,2,'burn',.85);
  assert.equal(second,Math.min(10,Math.round(direct*.03)));
  assert.equal(b.foe.buffs.find(x=>x.id==='burn').base,direct);
  assert.equal(compare(b,2)[1],0);
  assert.equal(compare(attack(b,0,'buff'),1)[1],0);
  const defensive = defend(start([{cheer:1},null]),'one',.8,{i:0,techId:'guard'});
  assert.equal(defensive.assist.cheer.left,2);
  const [,d,base]=compare(defensive,1);
  assert.equal(d,Math.min(10,Math.round(base*.03)));
}
// みゅあはちょうど30%に到達なら発動。30%開始・30%超のまま・致死・再発は対象外。
{
  const s=start([{aid:10}]);
  const hit=last(defend(plain(s))).v;
  const at=hp=>{ s.members[0].hp=hp; return defend(s); };
  assert.ok(!at(1500).run.assistUsed.aid);
  assert.ok(!at(1501+hit).run.assistUsed.aid);
  assert.equal(at(hit).members[0].hp,0);
  assert.ok(!at(hit).run.assistUsed.aid);
  const a=at(1500+hit);
  assert.equal(a.members[0].hp,1900);
  assert.equal(a.members[0].tough,210);
  assert.equal(a.members[0].def,210);
  a.members[0].hp=1501;
  const b=defend(a);
  assert.ok(last(b).v<hit);
  assert.equal(b.members[0].hp,1501-last(b).v);
  assert.ok(!last(b).assist);
  const multi=start([{aid:1},{aid:10}]);
  multi.members.forEach(m=>m.hp=1501);
  const c=defend(multi,'all');
  assert.equal(c.members[1].hp-c.members[0].hp,400);
}
// きゅうこは最初の防御の次だけ。既存のかばうで戻さない。貫通・固定・全体・本人狙いは失効。
{
  for(const id of ['one','powerful']) {
    const s=start([null,null,null]);
    const aim=api.aim(s), other=(aim+1)%3;
    const original=last(defend(s,id)).v;
    s.members[other].fx.assistGear={guard:5};
    s.members[aim].buffs=[{id:'cover',v:50,turns:3}];
    const a=defend(s,id);
    assert.equal(last(a).aim,other);
    assert.equal(last(a).v,original-Math.min(28,Math.round(original*.12)));
    assert.equal(a.members[aim].hp,5000);
    assert.equal(a.members[other].hp,5000-last(a).v);
    assert.ok(!last(defend(a,id)).assist);
  }
  for(const id of ['all','pierce','fixed','one']) {
    const s=start([null,null,null]);
    const aim=api.aim(s), other=(aim+1)%3;
    s.members[id==='one'?aim:other].fx.assistGear={guard:10};
    const a=defend(s,id);
    assert.deepEqual(clone(last(a)),clone(last(defend(plain(s),id))));
    assert.equal(a.run.assistUsed.guard,true);
    assert.ok(!last(defend(a)).assist);
  }
  const s=start([null,null,null]), aim=api.aim(s);
  s.members[(aim+1)%3].fx.assistGear={guard:5};
  s.members[(aim+2)%3].fx.assistGear={guard:10};
  assert.equal(last(defend(s)).aim,(aim+2)%3);
  assert.ok(!defend(s,'one',.9,{idle:true}).run.assistUsed.guard);
  const a=attack(s,(aim+1)%3,'guard');
  assert.equal(last(defend(a)).aim,(aim+1)%3);
}
// 見守りは味方回復/強化後、次の全体だけ。個別に丸めず合計の上限で確認。
{
  for(const id of ['all','huge']) for(const n of [1,2,3,4]) {
    let s=start([{watch:6},...Array(n-1).fill(null)]);
    s.members[0].hp-=500;
    s=attack(s,0,'heal');
    assert.ok(s.assist.watch);
    const a=defend(s,id), b=defend(plain(s),id);
    assert.equal(hp(a)-hp(b),Math.min(36,Math.round((hp(s)-hp(b))*.05)));
    assert.ok(!last(defend(a,id)).assist);
  }
  let s=start([{watch:10},null,null]);
  assert.ok(!attack(s,0,'heal').assist.watch);
  assert.ok(!attack(s,0,'attack').assist.watch);
  assert.ok(attack(s,0,'defUp',.95).assist.watch);
  const a=defend(attack(s,0,'buff'),'one');
  assert.ok(!a.assist.watch);
  assert.equal(hp(defend(a,'all')),hp(defend(plain(a),'all')));
  const b=defend(s,'huge',.9,{i:0,techId:'buff'});
  assert.equal(hp(b)-hp(defend(plain(s),'huge',.9,{i:0,techId:'buff'})),52);
}
// 現行の敵は味方に攻防ダウンを付けない。受けた直後の状態を注入し、量のみ・通常のみ確認。
{
  for(const id of ['atkDown','defDown']) {
    const s=start([{reboot:1}]);
    const down={id,turns:3,v:20,bad:true};
    s.members[0].buffs=[{...down,bossOnly:true},{...down,fixed:true},{...down,id:'slow'}];
    const a=attack(s,0);
    assert.deepEqual(clone(a.members[0].buffs),s.members[0].buffs);
    assert.ok(!a.run.assistUsed.reboot);
    a.members[0].buffs=[down];
    const b=attack(a,0);
    assert.deepEqual(clone(b.members[0].buffs[0]),{...down,v:17});
    b.members[0].buffs=[down];
    assert.equal(attack(b,0).members[0].buffs[0].v,20);
  }
}
// 週ボス・遠征・対象外。新しい戦いでは前のコピーや待機を持ち込まず、使用済み効果を再取得しない。
{
  for(const run of [null,{}, {cond:'weekly'},{story:4,cond:'weekly'}]) {
    let s=start([{copy:10,guard:10,aid:10},{watch:10,cheer:10,reboot:10}],run);
    s.bossId=api.weekly;
    s.members[1].buffs=[{id:'atkDown',turns:3,v:20,bad:true}];
    let base=plain(s);
    for(const [i,id] of [[0,'attack'],[1,'buff'],[0,'strong'],[-1,'all'],[-1,'one']]) {
      s=step(s,i,id); base=step(base,i,id);
      assert.ok(!s.assist && !s.run?.assistUsed && !last(s).assist);
      assert.deepEqual(plain(s),clone(base));
    }
  }
  const items=[{uid:'i1',from:'quest',base:'soracido-tablet',armorTier:2,rarity:'N'},{uid:'i2',from:'quest',base:'kiki_ribbon_n',rarity:'N'}];
  const equip={common:{gear:{items},loadout:{quest:{}}},storyEquip:{members:{A:{acc:['i1','i2']}}}};
  const foe={id:'f',sp:'F',lv:10,hp:10000,atk:1,speed:20,kind:'minion'};
  for(const phase of [false,true]) {
    const run={story:phase?120:4,step:0,foes:[foe,foe]};
    if(phase) run.nextPhase=1;
    const s=attack(attack(start([{copy:2,cheer:1}],run),0,'buff'),0);
    assert.ok(s.assist.copy && s.assist.cheer);
    s.over='win';
    const next=api.next(s,{members:[{sp:'A'}]},equip);
    assert.deepEqual(clone(next.members[0].fx.assistGear),{copy:2,cheer:1});
    assert.ok(!next.assist);
    assert.ok(next.run.assistUsed.copy && next.run.assistUsed.cheer);
    const a=attack(attack(next,0,'buff'),0);
    assert.ok(!a.assist.copy && !a.assist.cheer);
    assert.equal(compare(a,0)[1],0);
  }
}
console.log('PASS: six assistant effects, rank gates and caps, support/attack/defense triggers, simultaneous effects, replay, story/training and weekly exclusions.');
// 同一の戦闘入力を変更前の関数にも通し、状態・ダメージ・ログを含めて比較する。
const baselinePath=process.env.TURN_BEFORE||path.join(process.env.GAME || '../monhero', 'monster-hero/src/parts/39-beat-quest-turn.jsx');
if (fs.existsSync(baselinePath)) {
  const previous=vm.runInNewContext(fs.readFileSync(baselinePath,'utf8')+'\nbeatQuestTurnApply',{ASSISTANT_MASMON_TECHS:{species}});
  let n=0;
  for(const run of [null,{}, {cond:'weekly'},{story:4},{train:'practice'}]) {
    for(const partySize of [1,2,3,4]) for(const rate of [0,.35,.75,1]) {
      const s=start(Array(partySize).fill(null),run);
      if(run?.cond) { s.bossId=api.weekly; s.foe.kind='boss'; }
      for (const [j,m] of s.members.entries()) {
        m.guts = 90;
        m.hp = 2000+j*700;
        m.fx={atk:.03};
        if (!j) m.buffs=[{id:'cover',v:50,turns:3}];
      }
      for (const foe of [true,false]) for (const {id} of species[foe?'F':'A']) {
        s.queue=[foe?{who:'foe'}:{who:'ally',i:0}];
        if(foe) s.foe.techs=[id];
        for (const act of foe?[null,{idle:true},{i:0,techId:'heal'}]:[null]) {
          assert.deepEqual(clone(api.apply(s,rate,foe?null:id,act)),clone(previous(s,rate,foe?null:id,act)));
          n++;
        }
      }
    }
  }
  console.log('PASS:',n,'baseline comparisons of complete battle state.');
}
// 同じ編成・装備1枠・成績で通常アクセと比較。各人は初期ガッツ100以内の行動だけを行う。
const setup = vm.runInNewContext(src+'\nbeatQuestTurnStart', {
  ASSISTANT_MASMON_TECHS: { species },
  beatQuestMemberStats: ({sp})=>({sp,lv:30,atk:300,pow:300,wise:300,tough:300,hp:3800,spd:30}),
});
const battle = (base,armorTier,rarity,rounds,stance,pre) => {
  const item={uid:'item001',from:'quest',base,armorTier,rarity};
  assert.equal(api.rank(item),armorTier);
  assert.equal(api.rarity(item),rarity);
  const equip={common:{gear:{items:[item]},loadout:{quest:{}}},storyEquip:{members:{A:{acc:[item.uid]}}}};
  const party={members:['A','B','C'].map(sp=>({sp}))};
  const boss={id:'balance',sp:'F',kind:'minion',lv:30,hp:100000,atk:1.3,speed:20};
  let s=setup({party,boss,tier:2,equip,progression:true});
  s.run={story:({1:4,2:15,5:43,6:54})[armorTier]||100};
  const effect=Object.keys(s.members[0].fx?.assistGear||{})[0];
  if (effect) assert.equal(s.members[0].fx.assistGear[effect],armorTier);
  s.members.forEach(m=>m.hp-=2300);
  let recovered=0;
  for(let j=0;j<rounds;j++) {
    for(let i=0;i<3;i++) {
      if(s.members[i].hp<=0) continue;
      const before=hp(s);
      s=attack(s,i,pre&&j===0&&i===0?'buff':'attack');
      recovered+=hp(s)-before;
    }
    // 固定技の指定ではなく、通常技の抽選結果が同じになるようにする。
    for(let k=0;k<100;k++) {
      s.bossId='balance'+k;
      if(api.aim(s)===(stance==='self'?0:1)) break;
    }
    const aid=s.run.assistUsed?.aid;
    s=defend(s,stance==='all'?'all':'one');
    if(!aid && s.run.assistUsed?.aid) recovered+=Math.round(api.effect('aid',armorTier).heal*s.members[0].hpMax/100);
    s.round++;
  }
  const used=s.run.assistUsed || {};
  assert.ok(!used.reboot);
  const triggered=s.log.some(l=>l.assist?.some(t=>t.startsWith('音でひきつける')||t.startsWith('みんなの見守り −')));
  if (effect==='guard') assert.equal(triggered,stance==='other');
  if (effect==='watch') assert.equal(triggered,pre && stance==='all');
  if (effect==='cheer') assert.equal(!!used.cheer,pre);
  if (effect==='copy') assert.equal(!!s.assist.copy,pre && rounds===2);
  return {dealt:s.dealt,hp:hp(s),recovered,effect,triggered};
};
const accessories=['feather_charm','plain_charm','heal_flower'];
const compareGear = (rank,rarity,ids) => {
  const assistants=ids.map(id=>id==='kiki'?'kiki_ribbon_'+rarity.toLowerCase():id);
  let cases=0, defenseEvents=0, maxAttackGap=-Infinity, minAttackGap=Infinity, minHealGap=Infinity, maxHPGap=-Infinity;
  for(const rounds of [2,8]) for(const stance of ['self','other','all']) for(const pre of [true,false]) {
    const b=Object.fromEntries([...assistants,...accessories].map(base=>[base,battle(base,rank,rarity,rounds,stance,pre)]));
    for(const id of assistants) {
      const a=b[id], msg=JSON.stringify({id,rank,rarity,rounds,stance,pre,b});
      assert.ok(a.effect,msg);
      assert.ok(a.dealt<=b.feather_charm.dealt||a.hp<=b.plain_charm.hp,msg);
      assert.ok(a.recovered<=b.heal_flower.recovered,msg);
      minHealGap=Math.min(minHealGap,b.heal_flower.recovered-a.recovered);
      maxHPGap=Math.max(maxHPGap,a.hp-b.plain_charm.hp);
      if(rounds===8&&!pre) {
        const gap=b.feather_charm.dealt-a.dealt;
        assert.ok(gap>0,msg);
        maxAttackGap=Math.max(maxAttackGap,gap);
        minAttackGap=Math.min(minAttackGap,gap);
      }
      if(a.triggered) defenseEvents++;
      cases++;
    }
  }
  console.log('PASS: matched',JSON.stringify({rank,rarity,assistants,cases,defenseEvents,featherAttackLead8NoSupport:[minAttackGap,maxAttackGap],minFlowerRecoveryLead:minHealGap,maxHPOverPlain:maxHPGap}));
  return cases;
};
const first=['mua-bunny-ears','soland-tablet','kiki'];
const second=[...first,'soracido-tablet'];
const fifth=['kyuko-boombox'], sixth=['erubin-oil'];
let early=0;
for(const rarity of ['N','U']) for(const [rank,ids] of [[1,first],[2,second],[5,fifth],[6,sixth]]) early+=compareGear(rank,rarity,ids);
assert.equal(early,216);
let previous=0;
for(const rank of [6,10]) previous+=compareGear(rank,'R',[...second,...fifth,...sixth]);
assert.equal(previous,144);
console.log('PASS:',early,'first-appearance and early comparisons +',previous,'prior comparisons, each with 3 ordinary accessories (2/8 rounds, self/other/all, support on/off).');
// きき＋ソラシド。大きい追撃の選択両方向と同値、追撃つきの初撃を記録する場合。
// 持ち物から効果を解決する。記録と火傷の基準は常に追撃前。勝ち負けにかかわらず両方の回数を消費。
const duel=(kr,cr,rarity)=>{
  const items=[{uid:'k01',from:'quest',base:'kiki_ribbon_'+rarity.toLowerCase(),armorTier:kr,rarity},
    {uid:'s01',from:'quest',base:'soracido-tablet',armorTier:cr,rarity}];
  const equip={common:{gear:{items},loadout:{quest:{}}},storyEquip:{members:{A:{acc:['k01']},B:{acc:['s01']}}}};
  const party={members:['A','B','C'].map(sp=>({sp}))};
  const boss={id:'duel',sp:'F',kind:'minion',lv:30,hp:100000,atk:1.3,speed:20};
  const s=setup({party,boss,tier:2,equip,progression:true});
  s.run={story:100};
  assert.deepEqual(clone(s.members[0].fx.assistGear),{cheer:kr});
  assert.deepEqual(clone(s.members[1].fx.assistGear),{copy:cr});
  return s;
};
for(const [kr,cr,selection] of [[2,10,'copy'],[10,2,'cheer'],[2,2,'tie']]) {
  const s=attack(attack(duel(kr,cr,'N'),1,'strong'),0,'buff');
  const initial=s.assist.copy.direct;
  assert.equal(s.assist.cheer.left,2);
  const [a,bonus,direct]=compare(s,1,'burn',.85);
  const copy=cr===2?12:36, cheer=kr===2?12:28;
  assert.ok(Math.round(direct*(kr===2?.03:.07))>=cheer);
  assert.ok(Math.round(initial*(cr===2?.05:.09))>=copy);
  assert.equal(bonus,Math.max(copy,cheer));
  assert.equal(a.assist.cheer.left,1);
  assert.ok(!a.assist.copy && a.run.assistUsed.copy && a.run.assistUsed.cheer);
  assert.equal(a.foe.buffs.find(b=>b.id==='burn').base,direct);
  assert.equal(a.log.length,s.log.length+1);
  assert.equal(last(a).assist.length,1);
  const [b,second]=compare(a,1,'strong');
  assert.equal(second,cheer);
  assert.ok(!b.assist.copy && !b.assist.cheer);
  const [c,lastBonus]=compare(attack(b,0,'buff'),1,'strong');
  assert.equal(lastBonus,0);
  assert.ok(!c.assist.copy && !c.assist.cheer);
  console.log('PASS: simultaneous',JSON.stringify({selection,kr,cr,copy,cheer,bonus,second,lastBonus,burnBase:direct}));
}
{
  const s=attack(duel(2,2,'U'),0,'buff');
  const [a,bonus,direct]=compare(s,1,'attack');
  assert.equal(bonus,12);
  assert.equal(a.assist.copy.direct,direct);
  assert.equal(a.assist.cheer.left,1);
  const [b,second]=compare(a,1,'burn',.85);
  assert.equal(second,12);
  assert.ok(!b.assist.cheer && !b.assist.copy);
  assert.equal(compare(b,1)[1],0);
  console.log('PASS: cheer on first hit excluded from recorded damage',JSON.stringify({bonus,direct,recorded:a.assist.copy.direct,second}));
}
// ソランド。通常の戦いは現行の技と敵の設定のまま。各話の道中2戦・山場で技の抽選を通し、
// 敵の技・攻撃力・ライフや弱体を差し替えず、その技を使う番だけを取り出して実行する。
{
  const root=process.env.SRC||__dirname;
  const read=name=>fs.readFileSync(path.join(root,'monster-hero',name),'utf8');
  const screen=read('src/parts/80-screen-rhythm-quest.jsx');
  const slice=(a,b)=>{
    const i=screen.indexOf(a),j=screen.indexOf(b,i+1);
    assert.ok(i>=0&&j>i);
    return screen.slice(i,j);
  };
  const ally=read('data/ally-monsters.js');
  const images=[...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g))];
  const live = vm.runInNewContext([
    ...images.map(id=>'var '+id+'="";'),ally,read('data/assistant-masmon-techs.js'),
    read('src/parts/39-beat-quest.jsx'),src,
    slice('const BEAT_QUEST_STORY_FOES =','const beatQuestStoryChapterAll ='),
    slice('const BEAT_QUEST_STORY_BALANCE =','const beatQuestStoryOpenNo ='),
    '({boss:beatQuestStoryBossOf,plan:beatQuestRunPlan,setup:beatQuestTurnStart,now:beatQuestFoeTechNow,apply:beatQuestTurnApply})'
  ].join('\n'));
  const party={members:['Mocchi','Suezo','Golem'].map(sp=>({sp,exp:150000}))};
  const items=party.members.map((m,i)=>({uid:'so'+i,base:'soland-tablet',from:'quest',armorTier:1,rarity:'N'}));
  const members=Object.fromEntries(party.members.map((m,i)=>[m.sp,{acc:[items[i].uid]}]));
  const equip={common:{gear:{items},loadout:{quest:{}}},storyEquip:{members}};
  let original=0,normal=0,boss=0,episodes=0,defenses=0,activations=0;
  const skills=new Set();
  for(let no=1;no<=120;no++) {
    const foes=live.plan({party,boss:live.boss(no),seed:1219+no});
    assert.equal(foes.length,3);
    episodes++;
    for(const [step,foe] of foes.entries()) {
      const state=live.setup({party,boss:foe,tier:2,equip,progression:true});
      state.run={story:no,step,foes};
      assert.ok(state.members.every(m=>m.fx.assistGear.reboot===1));
      const wanted=new Set(state.foe.techs);
      assert.ok(wanted.size);
      for(let round=1;round<=500 && wanted.size;round++) {
        const trial={...state,round,queue:[{who:'foe'},{who:'ally',i:0}]};
        const t=live.now(trial);
        if(!wanted.delete(t.chartId || t.id)) continue;
        const after=live.apply(trial,.75,null);
        assert.equal(last(after).tech,t.name);
        assert.equal(last(after).k,'foe');
        assert.ok(!after.members.some(m=>m.buffs?.some(b=>b.bad&&(b.id==='atkDown'||b.id==='defDown'))));
        if(after.run.assistUsed?.reboot) activations++;
        const baseline=live.apply(plain(trial),.75,null);
        assert.deepEqual(plain(after),clone(baseline));
        if(foe.kind==='boss') boss++; else normal++;
        if(t.chartId && t.chartId!==t.id) original++;
        skills.add(foe.sp+'/'+t.id);
        defenses++;
      }
      assert.equal(wanted.size,0);
    }
  }
  assert.equal(activations,0);
  assert.equal(episodes,120);
  console.log('PASS: ordinary enemy actions without injected debuffs',JSON.stringify({episodes,tier:2,normal,boss,original,defenses,skills:skills.size,activations}));
}
// 隔離試験。通常攻防ダウンを受けた状態のみ模擬。継続ターンや固定・ボス固有・2回目を変えない。
for(const [rank,expected] of [[1,17],[2,17],[10,14.6]]) for(const id of ['atkDown','defDown']) {
  const s=start([{reboot:rank}]);
  const incoming={id,turns:3,v:20,bad:true};
  s.members[0].buffs=[{...incoming,bossOnly:true},{...incoming,fixed:true},{...incoming,id:'slow'}];
  const a=attack(s,0);
  assert.deepEqual(clone(a.members[0].buffs),s.members[0].buffs);
  assert.ok(!a.run.assistUsed.reboot);
  a.members[0].buffs=[incoming];
  const b=attack(a,0);
  assert.equal(b.run.assistUsed.reboot,true);
  assert.deepEqual(clone(b.members[0].buffs[0]),{...incoming,v:expected});
  b.members[0].buffs=[incoming];
  const repeated=attack(b,0);
  assert.deepEqual(clone(repeated.members[0].buffs[0]),incoming);
  console.log('PASS: simulated debuff only',JSON.stringify({rank,id,incoming:20,first:expected,turns:3,repeat:20}));
}
