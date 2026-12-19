'use strict';
const assert = require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
function game(root) {
 const content=['data/assistant-masmon-techs.js',...['39-rhythm-dungeon','39-beat-quest-turn','39-beat-quest-weapon','39-beat-gear-common'].map(p=>'src/parts/'+p+'.jsx')].map(f=>fs.readFileSync(path.join(root,'monster-hero',f),'utf8')).join('\n;\n');
 const ally = fs.readFileSync(path.join(root,'monster-hero/data/ally-monsters.js'),'utf8');
 const imgNames=[...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g)||[])];
 const names = imgNames.map(n=>'var '+n+'="";').join('\n')+'\n'+ally;
 return vm.runInNewContext(names+'\n'+content+'\n;({BEAT_QUEST_GEAR_BY_ID,beatGearNormalize,beatGearNormalizeLoadout,beatQuestNormalizeGear,beatGearCommonFx,beatGearPlayFx,beatQuestGearFx,beatQuestNormalizeLoadout,beatGearSlotOf,beatQuestRunReward})',{console});
}
const old = game(process.argv[2]||process.env.GAME||'../monhero'), trial=game(process.argv[3]||process.env.SRC||process.cwd());
const names=Object.keys(old.BEAT_QUEST_GEAR_BY_ID);
function probe(g,it) {
 const base=g.BEAT_QUEST_GEAR_BY_ID[it.base], gear=g.beatGearNormalize({items:[it]}), slot=g.beatGearSlotOf(it), quest={Mocchi:{[slot]:it.uid}}, loadout=g.beatGearNormalizeLoadout({quest},gear);
 const oldGear=g.beatQuestNormalizeGear({items:[it]}), oldLoad=g.beatQuestNormalizeLoadout({Mocchi:{[base.slot]:it.uid}},oldGear);
 assert.equal(gear.items.length,1);
 assert.equal(oldGear.items.length,1);
 return [gear,oldGear,loadout,oldLoad,g.beatGearCommonFx({gear,loadout},'Mocchi'),g.beatGearPlayFx(it),g.beatQuestGearFx(oldLoad,oldGear,'Mocchi')];
}
let count=0;
for (const base of names) for (const tier of [0,1,4,10,11,14]) for(const plus of [0,10,24]) {
 const it={uid:'bqa-test',base,from:'quest',rarity:old.BEAT_QUEST_GEAR_BY_ID[base].rarity,...(tier?{armorTier:tier}:{}),plus,star:plus?3:1,lock:true};
 assert.equal(JSON.stringify(probe(trial,it)),JSON.stringify(probe(old,it)),JSON.stringify(it));
 count++;
}
console.log('旧品 '+names.length+' 種 / '+count+'件で持ち物・付け方・今週のボス向けの効き目・演奏の効き目が一致');
let weapons=0;
for(let seed=1;seed<=1024;seed++){
 const s={run:{cond:{tier:1+seed%5},weekFirst:seed%2===0,step:2,ch:1+seed%12,seed},tier:1+seed%5,foe:{kind:'boss',sp:'Mocchi'},members:[{fx:{drop:seed%3}}],over:seed%4?'win':'lose'};
 const a=old.beatQuestRunReward(s,false),b=trial.beatQuestRunReward(s,false);
 assert(a.drop.length>=3);
 if (a.drop.some(id=>id.startsWith('w:'))) weapons++;
 assert.equal(JSON.stringify(a),JSON.stringify(b));
}
assert.equal(weapons,768);
console.log('週ボス 1,024件の装備候補が一致（専用武器あり '+weapons+' 件、経験値計算は対象外）');
