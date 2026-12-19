#!/usr/bin/env node
// node rollback-check.cjs <未適用main> <試作>
// 端末と通信は使わない。両版の実際の専用袋とストアに同じ架空保存を順に渡す。
// 0 は保持、2 は再保存による消失、1 は実行不備。
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const [main,trial]=process.argv.slice(2);
const gearKey='mh_beat_quest_bag_v2', metaKey='mh_beat_quest_bag_armor_v2', bookKey='mh_beat_quest_bag_book_v2';
const get=(disk,key)=>Object.hasOwn(disk,key)?JSON.parse(disk[key]):null;
const clone=x=>JSON.parse(JSON.stringify(x));
function load(dir,disk) {
  const read=p=>fs.readFileSync(path.join(dir,'monster-hero',p),'utf8');
  const part=p=>read('src/parts/'+p+'.jsx');
  const cut=(s,a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i+1); assert(i>=0&&j>i,a);return s.slice(i,j);};
  const quest=part('80-screen-rhythm-quest');
  const writes=[];
  const localStorage={
    get length(){return Object.keys(disk).length;},key:i=>Object.keys(disk)[i]||null,
    getItem:k=>disk[k]??null,setItem:(k,v)=>{writes.push(k);disk[k]=String(v);},removeItem:k=>{delete disk[k];}
  };
  const ctx={console,window:{localStorage},localStorage,
    storeGet:async(k,v)=>Object.hasOwn(disk,k)?get(disk,k):v,storeSet:async(k,v)=>{localStorage.setItem(k,JSON.stringify(v));return true;}};
  const code=[
    read('data/assistant-masmon-techs.js'),part('39-beat-quest'),
    cut(part('39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','// ── 相棒を選ぶ画面'),
    ...['39-rhythm-dungeon','39-beat-quest-turn','39-beat-quest-weapon','39-beat-gear-common'].map(part),
    cut(part('80-screen-rhythm-dungeon'),'const BEAT_GEAR_NONE','// 保存の窓口。読み書きは1本'),
    quest.slice(0,quest.indexOf('const useBeatQuestStore')),
    '({store:BEAT_QUEST_STORE,bag:BEAT_QUEST_GEAR_BAG,defs:BEAT_QUEST_GEAR_BY_ID,readMeta:beatGearArmorRead,normalize:beatQuestNormalizeGear,release:BEAT_QUEST_RELEASE,ranked:BEAT_QUEST_ARMOR_PROGRESS_RELEASE})'
  ];
  const game=vm.runInNewContext(code.join('\n;\n'),ctx);
  assert.equal(game.release,false); assert.equal(game.ranked,false);
  return {...game,writes};
}
const extra=['mua-bunny-ears','soland-tablet','soracido-tablet','kyuko-boombox','erubin-oil'];
const ranked=(base,i)=>({uid:'bqa-case-'+i,base,rarity:'NURL'[i%4],armorTier:6,plus:11+i,star:2,lock:true,insc:[{id:'hp',v:15}]});
const existing=[...Array.from('nurl',(letter,i)=>ranked('kiki_ribbon_'+letter,i)),
  {uid:'old-kiki',base:'kiki_ribbon_l',rarity:'L',plus:8,star:2},
  {uid:'old-charm',base:'plain_charm',rarity:'N',plus:3}];
const bases=items=>items.map(i=>i.base);
const same=(a,b,msg)=>assert.deepEqual(clone(a),clone(b),msg);
const preserved=(items,ref)=>same(items.filter(it=>!extra.includes(it.base)),ref.filter(it=>!extra.includes(it.base)),'既存品');
async function probe(ids,details=false) {
  const disk={}, a=load(trial,disk);
  await a.store.load();
  assert.equal(a.bag.armorState(),'ok');
  const items=[...existing,...ids.map((id,i)=>ranked(id,4+i))];
  const gear=a.normalize({items});
  assert.equal(gear.items.length,items.length);
  const got=Object.fromEntries(bases(items).map(id=>[id,2]));
  assert(await a.store.update(s=>({gear,mats:{...s.mats,shard:31},codex:{got}})));
  assert(a.writes.includes(metaKey)); assert(a.writes.includes(gearKey));
  const initial=clone(a.store.get().gear.items);
  same(initial,gear.items,'試作で最初に保存');
  same(a.store.get().codex.got,got);
  const checkpoint=clone(disk);
  const old=load(main,disk);
  for(const id of extra)assert(!old.defs[id],'旧版に新5品が入っている');
  await old.store.load();
  const oldStatus=old.bag.armorState();
  let code='none';
  try{old.readMeta(get(disk,gearKey),get(disk,metaKey));}catch(e){code=e.code||e.name;}
  assert.equal(old.writes.length,0); same(disk,checkpoint,'旧版で読むだけ');
  const oldItems=clone(old.store.get().gear.items);
  assert.equal(old.store.get().mats.shard,31);
  const readOnly=load(trial,clone(disk));
  await readOnly.store.load();
  same(readOnly.store.get().gear.items,initial,'旧版で読んだだけなら全品復元');
  assert.equal(readOnly.bag.armorState(),'ok');
  const ok=await old.store.update(s=>({mats:{...s.mats,shard:s.mats.shard+1}}));
  assert(ok,'旧版で素材+1の保存に失敗');
  assert(old.writes.includes(gearKey));
  assert.equal(get(disk,gearKey).mats.shard,32);
  const back=load(trial,disk);
  await back.store.load();
  assert.equal(back.writes.length,0);
  const result=back.store.get();
  assert.equal(result.mats.shard,32);
  preserved(result.gear.items,initial);
  const missing=initial.filter(it=>!result.gear.items.some(x=>x.uid===it.uid));
  const orphan=get(disk,metaKey).current.items.filter(it=>!get(disk,gearKey).items.some(x=>x.uid===it.uid));
  const lostBook=ids.filter(id=>!get(disk,bookKey).seen['q:'+id]);
  if(details){
    console.log('試作で保存  装備'+initial.length+'件、段の控え'+get(checkpoint,metaKey).current.items.length+'件、素材31');
    console.log('main 読込   armorState='+oldStatus+'、控え単独照合='+code+'、画面用装備'+oldItems.length+'件、書込0。試作に戻れば全品保持');
    const k=oldItems.find(it=>it.uid==='bqa-case-0');
    console.log('main 上のきき  位'+(k.armorTier||'なし')+'、+'+k.plus);
    console.log('main 素材だけ+1  成功。書込キー '+old.writes.join(', '));
    console.log('保存後の袋本体 '+get(disk,gearKey).items.length+'件。控えは'+(disk[metaKey]===checkpoint[metaKey]?'元のまま':'変更あり')+'。本体にない控え'+orphan.length+'件、図鑑から消えた新規ID'+lostBook.length+'件');
    console.log('試作で再読込  armorState='+back.bag.armorState()+'、素材32。きき4土台・段なしきき・通常品はUID、位、レア度、強化、★、鍵、刻印まで一致');
    console.log('復元できなかった品 '+(bases(missing).join(', ')||'なし'));
  }
  if(!missing.length) same(result.gear.items,initial);
  console.log((missing.length?'NG':'OK')+' '+(details?'新5品混在':ids[0]||'既存品だけ')+'  旧版='+oldStatus+'、試作再読込='+result.gear.items.length+'/'+initial.length+'件');
  return missing.length;
}
(async()=>{
  console.log('再保存互換検査  試作 → 未適用main → 試作。独立VM、架空の専用袋。公開・段付き配布は両版ともOFF');
  assert.equal(await probe([]),0);
  const lost=await probe(extra,true);
  let single=0;
  for(const id of extra)single+=await probe([id]);
  console.log('結論  既存品は保持。新5品混在時の消失'+lost+'件、単品ずつでの消失'+single+'件。');
  if(lost||single)process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=1;});
