#!/usr/bin/env node
// node roundtrip.cjs <旧版> <保存案の版> <再現用の初稿> <balance.csv>
// コーデックス7の rollback-check.cjs の読込部を使用。VMごとに実物のストアを開き直す。
// 保存はメモリー上だけ。外部の保存・ネットワークは使わない。
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const [main,trial,first,csv]=process.argv.slice(2);
const gearKey='mh_beat_quest_bag_v2', metaKey='mh_beat_quest_bag_armor_v2', bookKey='mh_beat_quest_bag_book_v2';
const get=(disk,key)=>Object.hasOwn(disk,key)?JSON.parse(disk[key]):null;
const clone=x=>JSON.parse(JSON.stringify(x));
function load(dir,disk,opt={}) {
  let count=0;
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
    storeGet:async(k,v)=>Object.hasOwn(disk,k)?get(disk,k):v,storeSet:async(k,v)=>{
      const n=++count;
      if(opt.fail===n && !opt.late) return false;
      localStorage.setItem(k,JSON.stringify(v));
      opt.frames?.push({key:k,disk:clone(disk)});
      return opt.fail!==n;
    }};
  const code=[
    read('data/assistant-masmon-techs.js'),part('39-beat-quest'),
    cut(part('39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','// ── 相棒を選ぶ画面'),
    ...['39-rhythm-dungeon','39-beat-quest-turn','39-beat-quest-weapon','39-beat-gear-common'].map(part),
    cut(part('80-screen-rhythm-dungeon'),'const BEAT_GEAR_NONE','// 保存の窓口。読み書きは1本'),
    quest.slice(0,quest.indexOf('const useBeatQuestStore')),
    cut(part('39-beat-quest-starter'),'const BEAT_QUEST_RESET_KEYS','const BeatQuestResetDebug'),
    cut(quest,'const beatQuestWornLoadout =','const beatQuestDiscardGear ='),
    cut(quest,'const beatQuestSalvageGear =','const beatQuestEquipAuto ='),
    '({salvage:beatQuestSalvageGear,lock:beatQuestSetGearLock,gain:beatQuestSalvageGain,reset:beatQuestResetSave,story:beatQuestStoryEquipRead,store:BEAT_QUEST_STORE,bag:BEAT_QUEST_GEAR_BAG,defs:BEAT_QUEST_GEAR_BY_ID,readMeta:beatGearArmorRead,normalize:beatQuestNormalizeGear,release:BEAT_QUEST_RELEASE,ranked:BEAT_QUEST_ARMOR_PROGRESS_RELEASE})'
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
const assistKey='mh_beat_quest_bag_assist_v1', storyKey='mh_beat_quest_story_equip_v1';
const loadoutKey='mh_beat_quest_bag_loadout_v2';
const all=[...existing,...extra.map((id,i)=>ranked(id,4+i))];
const view=g=>g.store.get();
const book=items=>Object.fromEntries(bases(items).map((id,i)=>[id,i+2]));
const opened=async(dir,disk,opt)=>{
  const a=load(dir,disk,opt);
  await a.store.load();
  assert.equal(view(a).entryRead,'ready','袋を開けない');
  assert.equal(a.bag.armorState(),'ok');
  return a;
};
const grant=(a,items)=>a.store.update(s=>({gear:a.normalize({items}),mats:{...s.mats,shard:31},codex:{got:book(items)}}));
const seed=async(items=all,dir=trial)=>{
  const disk={}, a=await opened(dir,disk);
  const expect=a.normalize({items}).items;
  assert.equal(expect.length,items.length);
  assert(await grant(a,items),'追加保存');
  same(view(a).gear.items,expect);
  same(view(a).codex.got,book(items),'初回の図鑑');
  return disk;
};
const add=a=>a.store.update(s=>({mats:{...s.mats,shard:s.mats.shard+1}}));
const take=(a,uid,other={})=>a.store.update(s=>({gear:{items:s.gear.items.filter(it=>it.uid!==uid)},mats:{...s.mats,shard:s.mats.shard+3},...other}));
const changed=(a,uid,patch)=>a.store.update(s=>({gear:{items:s.gear.items.map(it=>it.uid===uid?{...it,...patch}:it)}}));
const snapshot=a=>clone({items:view(a).gear.items,mats:view(a).mats,got:view(a).codex.got});
async function oldSave(disk) {
  const initial=disk[assistKey];
  const b=await opened(main,disk);
  assert(view(b).gear.items.every(it=>!extra.includes(it.base)));
  const current=view(b).mats.shard;
  assert(await add(b));
  assert.equal(get(disk,gearKey).mats.shard,current+1);
  assert.equal(disk[assistKey],initial,'旧版は新記録に触らない');
  assert(!b.writes.includes(assistKey));
  return b;
}
async function checkRead(disk,expected,delta=0) {
  const g=await opened(trial,disk);
  const result=snapshot(g);
  result.mats.shard-=delta;
  same(result,expected,'往復後の品・素材・図鑑');
  return g;
}
async function blocked(disk) {
  const a=load(trial,disk);
  await a.store.load();
  assert.equal(view(a).entryRead,'failed');
  assert.equal(a.bag.get(),null);
  assert(!await add(a));
  assert.equal(a.writes.length,0,'照合NGは上書き禁止');
}
async function exercise() {
  const disk=await seed(), a=await opened(trial,disk);
  const init=snapshot(a);
  assert.equal(init.items.length,11);
  assert.equal(get(disk,gearKey).items.length,6);
  assert.equal(get(disk,metaKey).current.items.length,4);
  const stored=get(disk,assistKey).current;
  assert.equal(stored.items.length,5);
  for(const id of extra) {
    assert(!Object.hasOwn(get(disk,bookKey).seen,'q:'+id));
    assert.equal(stored.seen['q:'+id],init.got[id]);
  }
  assert((await a.store.equipStory('Mocchi',0,all[6].uid)).ok);
  const eq=disk[storyKey];
  assert(!await take(a,all[6].uid),'装備中は消費しない');
  for(let i=1;i<=3;i++) {
    const b=await oldSave(disk);
    assert.equal(disk[storyKey],eq);
    assert.equal(view(b).gear.items[0].plus,11);
    const c=await checkRead(disk,init,i);
    const record=c.story(view(c).storyEquipRaw,c.bag.get()).record;
    same(record.members.Mocchi.acc,[all[6].uid,null,null]);
  }
  console.log('OK 旧版で素材だけ3回 31→34。新旧合わせて11個の全属性、図鑑10種の個数、物語の装備枠を保持。装着中の削除拒否');
  const b=await opened(main,disk);
  assert(await changed(b,existing[0].uid,{plus:12,lock:false}));
  assert(await take(b,'old-charm'));
  const c=await opened(trial,disk);
  const edited=view(c).gear.items.find(it=>it.uid===existing[0].uid);
  assert.equal(edited.plus,12);
  assert(!edited.lock);
  assert(!view(c).gear.items.some(it=>it.uid==='old-charm'));
  same(view(c).gear.items.filter(it=>extra.includes(it.base)),init.items.slice(6));
  same(view(c).codex.got,init.got);
  console.log('OK 旧版のきき+11→+12、鍵を外す、通常品を取り除く。新5品と図鑑は維持。消費済みの通常品は再発行なし');
  const u=all[7].uid;
  assert(await changed(c,u,{lock:false}));
  const stale=await opened(trial,disk);
  assert(await take(c,u));
  assert(!await changed(stale,u,{plus:2}),'更新前のページからの再発行禁止');
  const remaining=snapshot(c);
  await oldSave(disk);
  const d=await checkRead(disk,remaining,1);
  assert(!view(d).gear.items.some(it=>it.uid===u));
  same(view(d).codex.got,init.got);
  console.log('OK 試作で新1品を外して消費し、旧版で保存。再発行なし・図鑑は維持。古い試作画面からの再上書き拒否');
  const scrap=await seed(), game=await opened(trial,scrap);
  assert(!await game.salvage([u]),'鍵を掛けた品の分解不可');
  assert(await game.lock(u,false));
  const earned=game.gain(view(game).gear.items.find(it=>it.uid===u));
  assert(earned>0);
  assert(await game.salvage([u]));
  const expect=snapshot(game);
  assert.equal(expect.items.length,10);
  assert.equal(expect.mats.shard,31+earned);
  await oldSave(scrap);
  const back=await checkRead(scrap,expect,1);
  assert(!await back.salvage([u]),'二重分解拒否');
  same(view(back).codex.got,init.got);
  console.log('OK 本体の鍵と分解処理で拒否→鍵を外して分解、かけら+'+earned+'。旧版で再保存→10品、図鑑保持、二重分解拒否');
  // 旧版で別の物語枠を更新すると、旧版が知らない品の枠が空になる。現物は保護する。
  const slot=await seed(), fitted=await opened(trial,slot);
  assert((await fitted.store.equipStory('Mocchi',0,all[6].uid)).ok);
  const legacy=await opened(main,slot);
  assert((await legacy.store.equipStory('Mocchi',1,'old-charm')).ok);
  const rejoined=await checkRead(slot,init);
  const acc=rejoined.story(view(rejoined).storyEquipRaw,rejoined.bag.get()).record.members.Mocchi.acc;
  same(acc,[null,'old-charm',null]);
  console.log('保留 旧版で物語の別枠を付け替えると新5品の装着位置が空欄になる例を確認。所有11個・図鑑は不変。再装着が必要');
  assert((await rejoined.store.equipStory('Mocchi',0,all[6].uid)).ok);
  const rehealed=await checkRead(slot,init);
  same(rehealed.story(view(rehealed).storyEquipRaw,rehealed.bag.get()).record.members.Mocchi.acc,[all[6].uid,'old-charm',null]);
  const entries=fs.readFileSync(csv,'utf8').trim().split(/\r?\n/).slice(1).map((line,i)=>{
    const [id,,,,rank,rarity]=line.split(',');
    const base=id==='kiki-ribbon'?'kiki_ribbon_'+rarity.toLowerCase():id;
    return {...ranked(base,i),uid:'bqa-rank-'+i,armorTier:Number(rank),rarity,plus:i%11};
  });
  assert.equal(entries.length,200);
  for(let i=0;i<entries.length;i+=40) {
    const items=entries.slice(i,i+40);
    const disk=await seed(items);
    const expected=snapshot(await opened(trial,disk));
    same(expected.items.map(it=>[it.base,it.armorTier,it.rarity]),items.map(it=>[it.base,it.armorTier,it.rarity]));
    await oldSave(disk);
    await checkRead(disk,expected,1);
  }
  console.log('OK 全6品の初出〜Ⅹ・4色 200組を40件ずつ実際の新旧ストアで往復。同じ品の別個体も一致');
}

async function interrupts() {
  const disk=await seed(), uid=all.at(-1).uid;
  const a=await opened(trial,disk);
  assert(await changed(a,uid,{lock:false}));
  const original=clone(disk), before=snapshot(a), frames=[];
  const b=await opened(trial,disk,{frames});
  assert(await take(b,uid));
  const after=snapshot(b);
  assert.equal(after.items.length,10);
  const keys=[metaKey,assistKey,gearKey,loadoutKey,bookKey,metaKey,assistKey];
  same(frames.map(f=>f.key),keys);
  const commit=keys.indexOf(gearKey);
  for(const [i,f] of frames.entries()) {
    const exp=i>=commit?after:before;
    const item=clone(f.disk);
    await checkRead(item,exp);
    // 確定待ちのまま旧版へ移った場合も、印を見て旧版が元のほうを回復できるか。
    const through=clone(f.disk);
    await oldSave(through);
    const g=await checkRead(through,exp,1);
    assert(await add(g));
    await checkRead(through,exp,2);
    assert(!get(through,assistKey)?.pending);
    assert(!get(through,metaKey)?.pending);
    for(const late of [false,true]) {
      const failed=clone(original), x=await opened(trial,failed,{fail:i+1,late});
      const ok=await take(x,uid);
      // 本体・着け方・図鑑がそろった後の2回は、印で確定できる。
      assert.equal(ok,i>=5,'失敗段階 '+(i+1));
      await checkRead(failed,ok?after:before);
    }
  }
  console.log('OK 消費の全7書込箇所。突然終了の直後に試作へ直行／旧版で再保存後の14通り。直前・直後の書込み失敗14通り。元か確定後の一方にだけ一致');
  const fresh={}, firstFrames=[], newGame=await opened(trial,fresh,{frames:firstFrames});
  const empty=snapshot(newGame);
  assert(await grant(newGame,all));
  const added=snapshot(newGame);
  same(firstFrames.map(f=>f.key),keys);
  for(const [i,f] of firstFrames.entries()) {
    const exp=i>=commit?added:empty;
    const d=clone(f.disk);
    const reopened=await checkRead(d,exp);
    assert(await add(reopened));
    await checkRead(d,exp,1);
  }
  console.log('OK 初回の保存も7箇所で突然終了。追加前後が混ざらず、次回保存・再読込まで一致');
  for(const late of [false,true]) {
    const d=clone(original), broken=await opened(trial,d,{fail:8,late});
    assert(!await take(broken,uid,{party:view(broken).party}));
    await checkRead(d,before);
  }
  console.log('OK 袋の書込み後に隊の保存が失敗した場合も、品・図鑑・素材を戻す（前後2通り）');
}

async function limits() {
  const plain=i=>({uid:'normal-'+i,base:'plain_charm',rarity:'N',plus:i%10});
  for(const count of [5,60]) {
    const reserve=Array.from({length:count},(_,i)=>({...ranked(extra[i%5],i),uid:'bqa-full-'+i,plus:0}));
    const oldItems=Array.from({length:60-count},(_,i)=>plain(i));
    const disk=await seed([...oldItems,...reserve]);
    const b=await opened(main,disk);
    assert.equal(view(b).gear.items.length,60-count);
    const more=Array.from({length:count},(_,i)=>plain(60-count+i));
    assert(await b.store.update(s=>({gear:{items:[...s.gear.items,...more]}})));
    const c=await opened(trial,disk);
    assert.equal(view(c).gear.items.length,60);
    const wanted=[...oldItems,...reserve,...more].map(it=>it.uid).sort();
    same(c.bag.get().gear.items.map(it=>it.uid).sort(),wanted,'全品保持');
    assert(await add(c));
    await oldSave(disk);
    const again=await opened(trial,disk);
    same(again.bag.get().gear.items.map(it=>it.uid).sort(),wanted);
    const uid=view(again).gear.items[0].uid;
    assert(await changed(again,uid,{lock:false}));
    const refreshed=await opened(trial,disk);
    const del=view(refreshed).gear.items.find(it=>!it.lock)?.uid;
    assert(del);
    assert(await take(refreshed,del));
    const end=await opened(trial,disk);
    same(end.bag.get().gear.items.map(it=>it.uid).sort(),wanted.filter(id=>id!==del));
    assert.equal(view(end).gear.items.length,60);
    console.log('OK 旧版で満杯→内部'+wanted.length+'件、画面60件。再保存で全個体保持、1個消費後は'+(wanted.length-1)+'件・表示60件');
  }
  const guards={'mh_gear_common_v1':'{"test":1}','mh_beat_quest_rank_v1':'{"test":2}','mh_beat_quest_preview_proto':'1'};
  for(const dir of [main,trial]) {
    const disk={...await seed(),...guards};
    const g=await opened(dir,disk);
    assert(await g.reset());
    if(dir===trial)assert(!Object.hasOwn(disk,assistKey));
    const a=await opened(trial,disk);
    assert.equal(view(a).gear.items.length,0);
    same(view(a).codex.got,{});
    assert(await add(a));
    assert.equal(get(disk,assistKey),null);
    const b=await opened(trial,disk);
    assert.equal(view(b).gear.items.length,0);
    for(const [k,v] of Object.entries(guards))assert.equal(disk[k],v);
  }
  console.log('OK 新版と旧版の専用リセット。次の読込・再保存で復活なし。共通袋・ランキング・見る印のダミー値は不変');
}

// 復元は実物の共通関数。ローカルの符号化と復号だけを取り出し、送受信・ログインの関数は読み込まない。
function backupIO(dir,disk) {
  const read=name=>fs.readFileSync(path.join(dir,'monster-hero',name),'utf8');
  const backup=read('data/mhsave-backup.js'), cloud=read('src/parts/26-cloud-save.jsx');
  const localStorage={
    get length(){return Object.keys(disk).length;},key:i=>Object.keys(disk)[i],
    getItem:k=>disk[k]??null,setItem:(k,v)=>{disk[k]=String(v);},removeItem:k=>{delete disk[k];}
  };
  const ctx={window:{localStorage,crypto:require('node:crypto').webcrypto},btoa,atob,TextEncoder,TextDecoder,Blob,Response,CompressionStream,DecompressionStream};
  const f=backup.slice(backup.indexOf('const EXTRA_BACKUP_KEYS'),backup.indexOf('  function fileStamp'));
  const c=cloud.slice(cloud.indexOf('const CLOUD_BACKUP_STATE_KEY'),cloud.indexOf('const cloudRest ='));
  return vm.runInNewContext(f+'\n'+c+'\n;({collectBackupCode,decodeBackupCode,cloudCollectLocal,cloudEncode,cloudDecode,applyBackupRestore})',ctx);
}
async function backups() {
  const disk=await seed(), before=snapshot(await opened(trial,disk));
  await oldSave(disk);
  for(const dir of [main,trial]) {
    const tools=backupIO(dir,disk);
    const decoded=tools.decodeBackupCode(tools.collectBackupCode());
    const encoded=await tools.cloudEncode(tools.cloudCollectLocal());
    const cloud=await tools.cloudDecode(encoded.bytes);
    assert.equal(cloud.hash,encoded.hash);
    for(const {data,keys} of [decoded,cloud]) {
      assert(keys.includes(assistKey));
      const clean={};
      backupIO(trial,clean).applyBackupRestore(data,keys);
      for(const key of Object.keys(disk))assert.equal(clean[key],disk[key]);
      await checkRead(clean,before,1);
    }
  }
  console.log('OK 新旧2版の .mhsave・クラウド用形式の作成と復号、空の架空保存へ復元の計4通り。送受信なし、11品・図鑑・素材32が一致');
  const other=await seed([{...ranked('kiki_ribbon_n',1),uid:'bqa-unrelated'}],main);
  const decoded=backupIO(main,other).decodeBackupCode(backupIO(main,other).collectBackupCode());
  const mix=clone(disk);
  backupIO(trial,mix).applyBackupRestore(decoded.data,decoded.keys);
  assert.equal(mix[assistKey],disk[assistKey]);
  await blocked(mix);
  console.log('保留 既存端末に別の旧セーブを重ね戻しすると、ないキーは消えず残る。別の段の個体だけの例は読込失敗・再発行なし。復旧手順の決定が必要');
}
async function corrupt() {
  await backups();
  const disk=await seed(), orig=snapshot(await opened(trial,disk));
  const mutate=(f)=>{
    const d=clone(disk), x=get(d,assistKey);
    f(x,x.current.items);
    d[assistKey]=JSON.stringify(x);
    return d;
  };
  const damaged=[
    (x)=>{x.v=2;},
    (x)=>{delete x.current;},
    (_,r)=>{r[1].item.uid=r[0].item.uid;},
    (_,r)=>{r[0].item.uid=existing[0].uid;},
    (_,r)=>{r[0].at=-1;},
    (_,r)=>{r[0].item.base='plain_charm';},
    (_,r)=>{r[0].item.armorTier=100;},
    (_,r)=>{r[0].item.uid='bad uid';},
    (_,r)=>{r[0].item.plus=101;},
    (x)=>{x.current.seen['q:bad']=5;},
    (x)=>{delete x.current.seen['q:'+extra[0]];},
    (x)=>{x.current.seen['q:'+extra[0]]=0;},
    (x)=>{x.pending={before:'not-this',after:'not-that',next:null};},
    (x)=>{x.seal='another-branch';},
    (x)=>{x.links=['oops'];},
  ];
  for(const f of damaged)await blocked(mutate(f));
  const missing=clone(disk);delete missing[assistKey];
  await blocked(missing);
  await blocked({...disk,[assistKey]:'{broken'});
  await blocked({...disk,[metaKey]:'{broken'});
  await blocked({...disk,[gearKey]:'{broken'});
  console.log('OK 別版の印、UIDの重複・衝突、範囲外、図鑑異常、別記録の欠落、JSON破損等 '+(damaged.length+4)+'件を読込失敗として拒否。書込0件');
  const reordered=mutate((_,rows)=>{
    for(const r of rows)r.item=Object.fromEntries(Object.entries(r.item).reverse());
  });
  await checkRead(reordered,orig);
  console.log('OK バックアップで項目の並びだけが変わった場合は同一品として保持');
  const mixed=await seed([{...ranked('kiki_ribbon_n',0),uid:'bqa-other'}],main);
  mixed[assistKey]=disk[assistKey];
  await blocked(mixed);
  const legacy=await seed(all,first);
  const broken=clone(legacy);
  const old=load(main,broken);
  await old.store.load();
  assert.equal(old.bag.armorState(),'broken');
  assert(await add(old));
  await blocked(broken);
  const clean=await checkRead(legacy,orig);
  assert(await add(clean));
  assert.equal(get(legacy,assistKey).current.items.length,5);
  await oldSave(legacy);
  await checkRead(legacy,orig,2);
  console.log('OK 別の袋に旧記録を混ぜた場合と初稿で現物が既に消えた場合は上書き・自動再発行なし。無傷の初稿は試作で保存後、旧版を往復して保持');
  const plain=await seed(existing);
  assert(!Object.hasOwn(plain,assistKey));
  const oldPlain=await seed(existing,main);
  for(const c of [plain,oldPlain]) {
    const g=get(c,gearKey), m=get(c,metaKey);
    g.armorSeal=m.current.seal='same-seal';
    c[gearKey]=JSON.stringify(g);c[metaKey]=JSON.stringify(m);
  }
  same(plain,oldPlain,'旧品のみの書込みは乱数の印以外一致');
  console.log('OK 旧品だけなら保存の印の乱数を除き旧版と同一。新キーの作成なし');
}

(async()=>{
  await exercise();
  await interrupts();
  await limits();
  await corrupt();
  console.log('PASS 公開・段付き配布の印は両版ともOFF。全て隔離VMの架空記録。');
})().catch(err=>{console.error(err);process.exitCode=1;});
