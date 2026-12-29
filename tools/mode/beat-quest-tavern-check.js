#!/usr/bin/env node
// 酒場の入り口・個体の名簿・控えの上限・初めて受け取った武器の入り口を、実際の編成関数に通す。端末へ書かない。
'use strict';
const assert=require('assert/strict'), fs=require('fs'), path=require('path'), vm=require('vm');
const ROOT=path.resolve(__dirname,'../..'), read=p=>fs.readFileSync(path.join(ROOT,p),'utf8'), part=p=>read('monster-hero/src/parts/'+p+'.jsx');
const s=part('80-screen-rhythm-quest'), pick=(src,a,b)=>{assert(src.includes(a)&&src.includes(b));return src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));};
const ally=read('monster-hero/data/ally-monsters.js'), names=[...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g)||[])];
const ctx={console,__mhBeatQuestFull:true};vm.createContext(ctx); // 全部入りの形で見る。体験版の形は下の1つと beat-quest-trial-check.js
vm.runInContext([
  names.map(n=>'var '+n+" = '"+n+"';").join('\n'),ally,read('monster-hero/data/assistant-masmon-techs.js'),
  part('39-beat-quest'),part('39-beat-quest-turn'),part('39-beat-quest-weapon'),part('39-beat-quest-arm'),part('39-beat-quest-farm'), part('39-beat-quest-arm-can'), part('39-beat-quest-auto'),part('39-beat-quest-ex'),part('39-beat-quest-combo'),pick(part('39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','const beatQuestStarterCast'),
  pick(s,'const beatQuestWieldSpOf = ','const beatQuestWield = '),pick(s,'const beatQuestPartySwap = ','const useBeatQuestTavern = '),
  'const getMasuColors=x=>x.colors||[];',
  'this.z={open:beatQuestTavernOpen, parse:beatQuestTavernParse, owned:beatQuestTavernOwned, pool:beatQuestTavernPool, move:beatQuestTavernMove, key:beatQuestMemberKey, party:beatQuestNormalizeParty, valid:beatQuestTavernPartyReadable,wp:beatQuestWeaponMake,wield:beatQuestWieldOf};'
].join('\n'),ctx);
const z=ctx.z, clone=x=>JSON.parse(JSON.stringify(x)), eq=(a,b)=>assert.deepEqual(clone(a),clone(b));let count=0;
const selected=process.argv[2] || '';
function check(name,f){if(selected && !name.startsWith(selected))return;f();console.log('OK '+name);count++;}
check('最初の相棒選びが参照する属性ボタンの共通部品が残る',()=>{assert(part('39-beat-quest-starter').includes('items={beatQuestPickElItems()}'));assert(/const beatQuestPickElItems = \(\) => \[/.test(s));});
const st={v:1,pick:'Mocchi',joined:['Tiger','Suezo']},story={cleared:[1,2,3]}, before={cleared:[1,2]};
const party=z.party({members:[{sp:'Mocchi',exp:125},{sp:'Tiger',exp:73},{sp:'Suezo',exp:61}],techs:{Mocchi:['Mocchi:blast']},awake:{Mocchi:1},look:{Tiger:{name:'あお'}}});
const base={starter:st,party,wok:true,tavern:null,tavernBroken:false,wield:{},wsub:{},weapons:{v:1,items:[]}, loadout:{}};
const raw=[{id:'i1',baseId:'Golem',name:'赤いごろ',colors:['red',null,'gold'],exp:999999,lv:99,awake:2,techs:['強い技'],rank:'L',equipped:{a:1}},
           {id:'i2',baseId:'Golem',name:'青いごろ',colors:['blue'],exp:777777},{id:'gone',baseId:'Ham'},{id:'gone',baseId:'Mocchi'},{id:'bad id',baseId:'Pixie'},{id:'p',baseId:'constructor'}], owned=z.owned(raw);
const move=(s=base,k='m:i1',slot=0,story1=story,w=null,o=owned,expect=z.key(s.party.members[slot]))=>z.move(s,story1,o,slot,k,expect,w);
const apply=(s,p)=>({...s,...p});
check('第3話に3体そろった時点では編成不可、クリア後だけ開く',()=>{assert(!z.open(before,st));assert(!z.open(story,null));assert(!z.open(story,{...st,joined:['Tiger']}));assert(z.open(story,st));assert.equal(move(base,'m:i1',0,before),null);});
check('同種の本編個体は別ID、重複・欠落・不正IDは候補にしない。本編の強さは持ち込まない',()=>{eq(owned.map(z.key),['m:i1','m:i2']);eq(owned[0],{sp:'Golem',from:'i1',name:'赤いごろ',colors:['red',null,'gold']});assert.equal(z.owned(Array.from({length:62},(_,i)=>({id:'a'+i,baseId:'Mocchi'}))).length,62);});
check('最初の控え0、新しい仲間を対象外/戦歴のない種族名で作れない',()=>{assert.equal(z.pool(base,owned).knownCount,0);assert.equal(move(base,'Golem'),null);assert.equal(move(base,'m:missing'),null);assert.equal(move(base,'m:i1',0,story,null,owned,'Tiger'),null);});
const first=move(),s1=apply(base,first);
check('新規はLv1の経験値0。名前と染めとIDのみ。前の仲間の経験・技・装備を動かさない',()=>{eq(Object.keys(first).sort(),['party','tavern']);eq(first.party.members[0],{sp:'Golem',exp:0,from:'i1',name:'赤いごろ',colors:['red',null,'gold']});assert.equal(first.party.bank.Mocchi,125);eq(first.party.techs,party.techs);eq(first.party.awake,party.awake);eq(first.party.look,party.look);assert.equal(z.pool(s1,owned).knownCount,1);});
check('保存して読み直しても元の子を戻し、個体の技・名前・経験は維持、もう一度仲間にしても二重登録なし',()=>{const q=clone(s1);q.tavern=z.parse(q.tavern);q.party=z.party({...q.party,bank:{...q.party.bank,'m:i1':445},members:q.party.members.map((m,i)=>i?m:{...m,exp:445}),techs:{...q.party.techs,'m:i1':['Golem:blast']},look:{...q.party.look,'m:i1':{name:'ごろっち'}}});const q2=apply(q,move(q,'Mocchi'));assert.equal(q2.party.members[0].exp,125);const p=move(q2,'m:i1',0,story,null,[]);assert.equal(p.party.members[0].exp,445);assert.equal(p.party.members[0].name,'ごろっち');eq(p.party.techs,q.party.techs);assert.equal(p.tavern,undefined);});
check('同じ種族の2体は同時に別の枠。編成内の入れ替えでは増えない',()=>{const a=apply(s1,move(s1,'m:i2',1));eq(a.party.members.map(z.key),['m:i1','m:i2','Suezo']);const b=apply(a,move(a,'m:i2',0));eq(b.party.members.map(z.key),['m:i2','m:i1','Suezo']);assert.equal(z.pool(a,owned).knownCount,z.pool(b,owned).knownCount);});
for(const n of [99,100,101,145])check('控え'+n+'体：新規だけを上限で断り、登録済みの入れ替えは安全',()=>{const members=Array.from({length:n},(_,i)=>({sp:'Pixie',from:'h'+i,name:'仲間'+i})),a={...base,tavern:{v:1,members}};assert.equal(z.pool(a,owned).knownCount,n);assert.equal(!!move(a),n<100);const c=apply(a,move(a,'m:h0',1));assert.equal(z.pool(c,owned).knownCount,n);assert(members.every(x=>z.pool(c,owned).portraits.has(z.key(x))));});
check('種族不明の旧個体は推測しないが控え枠と元のデータを守る',()=>{const a={...base,party:{...party,bank:{...party.bank,'m:unknown':13}},wield:{'m:unknown':'weaponx'}};assert.equal(z.pool(a,owned).knownCount,1);assert.equal(z.pool(a,owned).unknownCount,1);assert.equal(move(a,'m:unknown'),null);assert.equal(move(a).party.bank['m:unknown'],13);});
check('古い種族仲間の記録は名簿に戻るが、戦歴のない別種族は仲間にならない',()=>{const a={...base,party:{...party,bank:{...party.bank,Ghost:222}},wield:{Ghost:'wx'}};assert.equal(move(a,'Ghost').party.members[0].exp,222);assert.equal(move(a,'Pixie'),null);});
const uid='testgot',sp='Golem',wp=z.wp({uid,sp,form:'hammer',rarity:'N',tier:1},()=>0.2),offer={uid,sp,id:'drop:first'},wbase={...base,battle:{run:{got:[offer.id],tryIn:[offer]}},weapons:{items:[wp]}};
check('受取済みの初物からも所有個体だけに装備し、外れた子の武器と経験を保持する',()=>{const prev=z.wp({uid:'oldw',sp:'Mocchi',form:'sword',rarity:'N',tier:1},()=>0.2),a={...wbase,weapons:{items:[wp,prev]},wield:{Mocchi:'oldw'}};const p=move(a,'m:i1',0,story,offer);assert(p);assert.equal(p.wield['m:i1'],uid);assert.equal(p.wield.Mocchi,'oldw');assert.equal(p.party.bank.Mocchi,125);assert.equal(move(a,'Golem',0,story,offer),null);assert.equal(move(a,'m:i1',0,before,offer),null);assert.equal(move(a,'m:i1',0,story,offer,[]),null);});
check('未受取・違う武器・すでに同種が編成中・袋の読み損ね・控え満員の新規は受取後も断る',()=>{for(const a of [{...wbase,wok:false},{...wbase,weapons:{items:[]}},{...wbase,battle:{run:{tryIn:[offer],got:[]}}},{...wbase,party:s1.party,tavern:s1.tavern},{...wbase,tavern:{v:1,members:Array.from({length:100},(_,i)=>({sp:'Pixie',from:'q'+i}))}}]) assert.equal(move(a,'m:i2',1,story,offer),null);assert.equal(move(wbase,'m:i1',0,story,{...offer,uid:'stale'}),null);});
check('壊れた・将来形式の名簿を上書きしない',()=>{assert.equal(z.parse(null),null);for(const x of [{v:2,members:[]},{v:1,members:'bad'},{v:1,members:[{sp:'Golem',from:'a'},{sp:'Mocchi',from:'a'}]},{v:1,members:[{sp:'Ghost',name:5}]}])assert.throws(()=>z.parse(x));assert.equal(move({...base,tavernBroken:true}),null);assert(z.valid(party));assert(!z.valid(null));assert(!z.valid({...party, future:1}));assert(!z.valid({...party,members:[party.members[0],party.members[0],party.members[1]]}));});
check('旧記録の並び順だけでは失敗しないが、個体の名前・色・覚醒が壊れていたら止める',()=>{const q=clone(party);q.look={Tiger:{colors:['#123456',null],name:'あお'}};assert(z.valid(q));for(const obj of [{name:99},{colors:['a'.repeat(33)]},{aw:2}])assert(!z.valid({...q,members:q.members.map((m,i)=>i===0?{...m,...obj}:m)}));});
check('本編保存への書き込みなし、候補の全件を描画しない、既存の結果・編成は同じ確定関数を通る',()=>{assert(!/storeSet\(\s*['"]mh_masu_mons['"]/.test(s));assert(s.includes('beatQuestTavernChoose(slot,detail,expected,weapon)'));assert(s.includes('roster.slice(at*12,(at+1)*12)'));assert(!s.includes('const beatQuestTryInParty =')&&!s.includes('const beatQuestSetMember ='));});
(async()=>{
  const name='初回登録の途中で1回だけ保存が失敗した時は両方戻る。途中で止まった印は読む時に書き切る';
  if(!selected || name.startsWith(selected)){
    vm.runInContext("const BEAT_QUEST_RANK_KEY='mh_beat_quest_rank_v1';const BEAT_QUEST_STORY_EQUIP_KEY='mh_beat_quest_open_story_equip_v1';\n"+pick(s,'const BEAT_QUEST_TX_KEY =','// 防具の段の控え')+"\nthis.ioTest={t:BEAT_QUEST_TAVERN_KEY,p:BEAT_QUEST_PARTY_KEY,j:BEAT_QUEST_TX_KEY,save:beatQuestSaveKeys,replay:beatQuestSaveReplay}",ctx);
    const api=ctx.ioTest, entries=[[api.t,first.tavern,null],[api.p,first.party,base.party]];
    for(const bad of [api.t,api.p]){
      const vals=new Map([[api.p,base.party],[api.t,null]]);
      let fail=true;
      const io={get:(k,d)=>vals.get(k)??d,set:(k,v)=>{if(k===bad&&fail){fail=false;return false;}vals.set(k,v);return true;}};
      assert.equal(await api.save(entries,io),false);eq(vals.get(api.p),base.party);eq(vals.get(api.t),null);eq(vals.get(api.j),null);
      assert.equal(await api.save(entries,io),true);eq(vals.get(api.p),first.party);eq(vals.get(api.t),first.tavern);
    }
    const vals=new Map([[api.j,{v:1,set:{[api.t]:first.tavern,[api.p]:first.party,mh_masu_mons:['書かない']}}],[api.t,first.tavern],[api.p,base.party]]);
    assert.equal(await api.replay({get:k=>vals.get(k),set:(k,v)=>{vals.set(k,v);return true;}}),true);
    eq(vals.get(api.p),first.party);eq(vals.get(api.t),first.tavern);eq(vals.get(api.j),null);assert(!vals.has('mh_masu_mons'));
    console.log('OK '+name);count++;
  }
  assert(count>0,'該当する酒場の検査なし');console.log(count+'項目合格');
})().catch(e=>{console.error(e);process.exitCode=1;});
