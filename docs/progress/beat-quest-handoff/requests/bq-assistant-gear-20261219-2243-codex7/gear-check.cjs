#!/usr/bin/env node
// node gear-check.cjs <作業ツリー> <6品版balance.csv> [変更前の作業ツリー]
// 実端末や保存には触れず、配布の印はテスト用のVMだけで切り替える。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || '.'), csv = process.argv[3], previous = process.argv[4];
const plain = x => JSON.parse(JSON.stringify(x));
const same = (x,y,note) => assert.deepEqual(plain(x),plain(y),note);
const game = (dir, enabled = false, trial = false, old = false) => {
  const read = p => fs.readFileSync(path.join(dir, 'monster-hero', p), 'utf8');
  const part = p => read('src/parts/' + p + '.jsx');
  const ally = read('data/ally-monsters.js');
  const images = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g))];
  const turn = part('39-beat-quest-turn'), mode = part('39-beat-quest');
  const src = [
    ...images.map(id => 'var ' + id + ' = "";'), ally, read('data/assistant-masmon-techs.js'),
    mode.replace('const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_RELEASE = ' + enabled + ';')
      .replace('const BEAT_QUEST_TRIAL_NO_GEAR = false;', 'const BEAT_QUEST_TRIAL_NO_GEAR = ' + trial + ';'),
    part('39-rhythm-dungeon'),
    turn.replace('const BEAT_QUEST_ARMOR_PROGRESS_RELEASE = false;', 'const BEAT_QUEST_ARMOR_PROGRESS_RELEASE = ' + enabled + ';'),
    part('39-beat-quest-weapon'), part('39-beat-gear-common'),
    '({ BEAT_QUEST_GEAR_BY_ID, beatQuestRunReward, beatQuestTrainDropGroups, beatQuestAdventureGearOffer, beatQuestArmorNewDropsOn,',
    'beatQuestNormalizeGear, beatQuestNormalizeCodex, beatGearNormalizeCodex, beatQuestArmorDropMeta, beatQuestArmorProfileOf,',
    'beatQuestItemFx, beatGearPlayFx, beatGearCommonFx, beatQuestGearFx, beatQuestStoryEquipFx, beatQuestArmorArtOf,',
    'beatGearNormalizeLoadout, beatGearQuestAuto5, beatQuestAutoEquip, beatGearArmorPlan, beatGearArmorRead, beatGearArmorJoin,',
    old ? '' : 'beatQuestAssistGearOf, beatQuestAssistEffect, BEAT_QUEST_ASSIST_GEAR_BASES,',
    '})'
  ];
  return vm.runInNewContext(src.join('\n'), { BEAT_QUEST_GEAR_BAG: { get:()=>({}), armorState:()=>'ok' } });
};
const ordinary = game(root), test = game(root, true), trial = game(root, true, true);
const baseline = previous && game(previous, false, false, true);
assert.equal(ordinary.beatQuestArmorNewDropsOn(), false);
assert.equal(trial.beatQuestArmorNewDropsOn(), false);
assert.equal(test.beatQuestArmorNewDropsOn(), true);
const names = test.BEAT_QUEST_ASSIST_GEAR_BASES.map(b => b.id);
assert.equal(names.length,5);
const [columns,...rows] = fs.readFileSync(csv,'utf8').trim().split(/\r?\n/).map(r=>r.split(','));
assert.equal(rows.length,200);
const unique = new Set(), icons = new Set();
const bag = item => ({gear:{items:[item]},loadout:{quest:{Mocchi:{[test.BEAT_QUEST_GEAR_BY_ID[item.base].slot]:item.uid}}}});
const storyFx = item => test.beatQuestStoryEquipFx(bag(item), {members:{Mocchi:{acc:[item.uid,null,null]}}},'Mocchi');
for(const row of rows) {
  const x=Object.fromEntries(columns.map((name,i)=>[name,row[i]])), rank=Number(x.rank), rarity=x.rarity;
  const kiki=x.id==='kiki-ribbon', base=kiki?'kiki_ribbon_'+rarity.toLowerCase():x.id;
  const b=test.BEAT_QUEST_GEAR_BY_ID[base], meta=test.beatQuestArmorDropMeta(base,rank,rarity);
  assert(meta); assert.equal(b.name,x.name); assert.equal(b.slot,x.slot); assert.equal(b.start||1,Number(x.start));
  const note=[base,rank,rarity].join('/'); unique.add(note);
  const item={from:'quest',uid:'bqa-assist',...meta};
  const profile=test.beatQuestArmorProfileOf(base,rank), fx=storyFx(item);
  for (const [k,label] of [['hpFlat','Hp'],['atkFlat','Atk'],['defFlat','Def']]){
    assert.equal(profile.flat[k]||0,Number(x['base'+label]),note);
    assert.equal(fx[k]||0,Number(x['resolved'+label]),note);
  }
  assert.equal(fx.atk,undefined,note);
  same(fx.assistGear,{[x.effect]:rank},note);
  assert.equal(test.beatQuestAssistEffect(x.effect,rank).pct, Number(x.rankEffect),note);
  const saved=test.beatGearArmorPlan(bag(item),{items:[],seal:''},'check-1');
  const record=test.beatGearArmorRead(saved.gear,saved.final).record;
  const loaded=test.beatGearArmorJoin(saved.gear,record).items[0];
  same(test.beatQuestNormalizeGear({items:[loaded]}).items,[{uid:item.uid,...meta}],note);
  same(storyFx(loaded),fx,note);
  const book={[base]:7}, seen={['q:'+base]:7};
  same(test.beatQuestNormalizeCodex({got:book}).got,book);
  same(test.beatGearNormalizeCodex({seen}).seen,seen);
  if (kiki) {
    assert(test.beatGearCommonFx(bag(item),'Mocchi').atk>0);
    const oldItem={from:'quest',base,uid:'old',rarity};
    assert.equal(storyFx(oldItem).assistGear.cheer,1);
    assert.equal(storyFx(oldItem).atk,undefined);
    const engraved={...item,insc:[{id:'atk',v:20}]};
    assert(storyFx(engraved).atk>0);
    const dungeon={...item,from:'dungeon'};
    assert.equal(test.beatQuestAssistGearOf(dungeon),null);
    assert.equal(storyFx(dungeon).assistGear,undefined);
    if (baseline) for(const it of [item,oldItem,engraved,dungeon]){
      same(test.beatGearCommonFx(bag(it),'Mocchi'),baseline.beatGearCommonFx(bag(it),'Mocchi'),note);
      same(test.beatGearPlayFx(it),baseline.beatGearPlayFx(it),note);
      same(test.beatQuestArmorArtOf(it),baseline.beatQuestArmorArtOf(it),note);
    }
  } else {
    const art=test.beatQuestArmorArtOf(item); icons.add(art);
    assert(fs.existsSync(path.join(root,'monster-hero',art)),art);
    same(test.beatGearCommonFx(bag(item),'Mocchi'),{});
    same(test.beatQuestGearFx(bag(item).loadout.quest,bag(item).gear,'Mocchi'),{});
    same(test.beatGearPlayFx(item),{});
    same(test.beatGearNormalizeLoadout(bag(item).loadout,bag(item).gear),{quest:{},dungeon:{}});
    same(test.beatGearQuestAuto5({...bag(item),loadout:{quest:{}}},'Mocchi'),{Mocchi:{}});
    same(test.beatQuestAutoEquip({},bag(item).gear,'Mocchi'),{});
  }
}
assert.equal(unique.size,200); assert.equal(icons.size,40);
console.log('OK 6品200組の固定値・効果・保存と再読込、専用絵40枚、旧きき・刻印と週ボス・演奏の分離');
const cleared=[1,14,42,53], got=new Set(), rarities=new Set();
const reward=(g,st)=>g.beatQuestRunReward(st,false);
let count=0;
const check=(g,valid,level)=>{
  for (const [at,id] of g.drop.entries()) if(names.includes(id)){
    assert(valid.includes(id),'条件前の落とし物 '+id);
    assert(at<g.drop.length-1);
    const v=g.armorOffers.find(o=>o.at===at && o.base===id);
    assert(v && v.armorTier>=Math.ceil(level/10) && v.armorTier>=test.BEAT_QUEST_GEAR_BY_ID[id].start && v.armorTier<=10);
    got.add(id); rarities.add(v.rarity);
  }
  count++;
};
for(const [level,done,allow] of [
  [1,[],2],[14,[1],2],[14,[1,14],3],[42,[1,14],3],[42,[1,14,42],4],
  [52,[1,14,42],4],[53,[1,14,42],5],[60,cleared,5],[100,cleared,5],[101,cleared,0]
]) {
  for(const train of [false,true]){
    const valid=names.slice(0,allow).filter(id=>!train || (id!==names[0] || done.includes(1)) && (id!==names[4] || done.includes(53)));
    got.clear();
    for(let seed=1;seed<=420;seed++){
      const run={seed,storyCleared:done,ch:Math.ceil(level/10),step:seed%3,...(train?{train:true,trainLv:level,trainFocus:'accessory'}:{story:level})};
      const st={over:'win',members:[],tier:2,foe:{kind:'boss'},run};
      const result=reward(test,st);
      check(result,valid,level);
      const off=reward(ordinary,st);
      check(off,[],level);
      assert.equal(result.drop.length,off.drop.length);
      assert.match(result.drop.at(-1),/^w:/);
      assert.equal(result.drop.at(-1),off.drop.at(-1));
      if(train) for(const g of test.beatQuestTrainDropGroups(st)) check(g,valid,level);
      if(seed<15){
        same(reward(test,st),result);
        same(reward(trial,st).drop,[]);
        check(reward(test,{...st,over:'lose'}),[],level);
        if(baseline) same(off,reward(baseline,st));
      }
    }
    same([...got].sort(),[...valid].sort(),JSON.stringify({level,train}));
  }
}
assert.equal(rarities.size,4);
for(let seed=1;seed<=512;seed++){
  const weekly={over:'win',members:[],tier:3,foe:{kind:'boss'},run:{seed,ch:6,step:2,weekFirst:true}};
  const award=reward(test,weekly);
  check(award,[],60);
  if(baseline) same(award,reward(baseline,weekly));
}
const legendary=test.beatQuestAdventureGearOffer(['kiki_ribbon_l','plain_sword'],6,()=>0,{story:60,storyCleared:cleared});
assert(names.includes(legendary.id));
console.log('OK 落とし物 '+count+'組、初登場・クリアの前後、Ⅰ〜Ⅹ・4色、専用武器、伝説の札、修行の狙い、敗北・体験版・週ボス');
