#!/usr/bin/env node
// 酒場の実際の保存口を、別の起動・書き損ね・元に戻す途中の中断で検査。本物の端末には書かない。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname,'../..'), part = n => read('monster-hero/src/parts/'+n+'.jsx');
const read = n => fs.readFileSync(path.join(root,n),'utf8');
const src = part('80-screen-rhythm-quest');
const slice = (s,a,b) => { const i=s.indexOf(a), j=s.indexOf(b,i); assert(i>=0&&j>i); return s.slice(i,j); };
const ally = read('monster-hero/data/ally-monsters.js');
const names = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g)||[])];
const keys = {
  t:'mh_beat_quest_open_tavern_v2', p:'mh_beat_quest_open_party_v2', j:'mh_beat_quest_open_tavern_tx_v2', shared:'mh_beat_quest_open_tx_v2',
  w:'mh_beat_quest_open_wield_v2', u:'mh_beat_quest_open_wield_sub_v2', b:'mh_beat_quest_open_weapons_v2', start:'mh_beat_quest_open_starter_v2',
  own:'mh_masu_mons', rank:'mh_beat_quest_rank_v1', root:'mh_masmon_party_v1'
};
const json = x => JSON.parse(JSON.stringify(x));
const eq = (a,b) => assert.deepEqual(json(a),json(b));
const compile = [
  names.map(n=>'var '+n+" = '"+n+"';").join('\n'), ally, read('monster-hero/data/assistant-masmon-techs.js'),
  part('39-beat-quest'),part('39-beat-quest-turn'),part('39-beat-quest-weapon'),part('39-beat-quest-arm'),part('39-beat-quest-farm'), part('39-beat-quest-arm-can'), part('39-beat-quest-auto'),part('39-beat-quest-ex'),part('39-beat-quest-combo'),
  slice(part('39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','const beatQuestStarterCast'),
  slice(src,'const BEAT_QUEST_RANK_KEY =','const useBeatQuestStore ='),
  slice(src,'const beatQuestWieldSpOf =','const beatQuestWield ='),
  slice(src,'const beatQuestPartySwap =','const useBeatQuestTavern ='),
  `const _memStore = {}, isStorageWriteBlocked=()=>block.write;
    const getMasuColors=x=>x.colors||[], beatQuestStoryLoad=async()=>({cleared:[1,2,3]});
    const beatGearQuestView=()=>({gear:{items:[]},loadout:{},codex:{},mats:{}});
    const storeGet=async(k,d)=>{const r=window.localStorage.getItem(k);return r === null ? (Object.hasOwn(_memStore,k)?_memStore[k]:d) : JSON.parse(r);};
    const storeSet=async(k,v)=>{_memStore[k]=v;try{window.localStorage.setItem(k,JSON.stringify(v));return true;}catch(_){return false;}};
    const parseStoredOrStash=(_k,raw)=>JSON.parse(raw);
    const beatGearStrictGet=storeGet;
    const beatGearArmorStrictGet=k=>storeGet(k,null);
    this.z={store:BEAT_QUEST_STORE,choose:beatQuestTavernChoose,move:beatQuestTavernMove,owned:beatQuestTavernOwned,pool:beatQuestTavernPool,
      party:beatQuestNormalizeParty,key:beatQuestMemberKey,wp:beatQuestWeaponMake,save:beatQuestTavernSave,restore:beatQuestTavernRestore,
      legacy:beatQuestSaveKeys,mem:_memStore,io:beatQuestTavernStorage};`
].join('\n');
const prog=new vm.Script('const BEAT_QUEST_STORY_EQUIP_KEY=\'mh_beat_quest_open_story_equip_v1\';const BEAT_QUEST_GEAR_BAG={subscribe(){},ready:async()=>({}),get:()=>null};\n'+compile);
function fresh(rows={},fault=null, hosted=false) {
  const physical = new Map(Object.entries(rows).map(([k,v])=>[k,JSON.stringify(v)]));
  const events=[], snaps=[];
  const values = () => Object.fromEntries([...physical].map(([k,v])=>[k,JSON.parse(v)]));
  const localStorage = {
    getItem(k){ if (fault?.('get',k)==='fail') throw new Error('disk read refused'); return physical.get(k) ?? null; },
    setItem(k,raw) {
      const v=JSON.parse(raw), result=fault?.('set',k,v);
      events.push([k,v,result||'ok']);
      if (result==='fail') throw Error('disk write refused');
      if (result==='silent') return false;
      physical.set(k,raw); snaps.push(values());
      if (result==='throwAfter') throw Error('connection closed after write');
      return true;
    },
  };
  const window = hosted ? {storage:{get:async k=>({value:localStorage.getItem(k)}),set:async(k,v)=>localStorage.setItem(k,v)},localStorage:{getItem(){throw Error('must not fall back');},setItem(){throw Error('must not fall back');}}} : {localStorage};
  const block={write:false}, context=vm.createContext({window,block,console,__mhBeatQuestFull:true});
  prog.runInContext(context);
  return {...context.z,context, values,events,snaps,block, physical, inject(k,v){physical.set(k,JSON.stringify(v));}};
}
const stuff=fresh();
const { t,p,w,u,b,j,shared,start,own,rank,root:other }=keys;
const baseRows = count => ({
  [p]:stuff.party({members:[{sp:'Mocchi',exp:197},{sp:'Tiger',exp:103},{sp:'Suezo',exp:55}],look:{Tiger:{colors:['#123456',null],name:'あお'}}}),
  [t]:count === 0 ? null : {v:1,members:Array.from({length:count},(_,i)=>({sp:'Pixie',from:'b'+i,name:'控え'+i}))},
  [w]: {Mocchi:'basicW'}, [u]: {Mocchi:[{u:'basicS',s:'u'}]}, [b]:{items:[...['basicW','basicS'].map(uid=>stuff.wp({uid,sp:'Mocchi',form:'sword',rarity:'N',tier:1},()=>.1)),stuff.wp({uid:'gift',sp:'Golem',form:'hammer',rarity:'N',tier:1},()=>.2)]},
  [start]:{v:1,pick:'Mocchi',joined:['Tiger','Suezo']}, [own]:[{id:'new1',baseId:'Golem',name:'新しい仲間',colors:['#d4a340'],exp:900}],[rank]:{week:'2026-12-14',bossId:'max',best:909,sent:909,party:['Mocchi']},[other]:['unchanged']
});
const withoutMarker = ({[j]:_j,...rows}) => rows;
let total=0;
const test=(name,fn)=>Promise.resolve().then(fn).then(()=>{++total; console.log('OK '+name);});
const verifyProtected = (s,expected) => { for(const k of [own,rank,other,shared]) assert.equal(JSON.stringify(s.values()[k]),JSON.stringify(expected[k]),k); };
(async()=>{
  await test('登録の後半と戻しが繰り返し失敗：印を残す。同じ画面からも再起動後も通常更新を通さず、読めてから元を出す',async()=>{
    const rows=baseRows(0); let out=true;
    const fault=(act,k,v)=>act==='set'&&out&&((k===p&&v?.members?.[0]?.from==='new1')||(k===t&&v===null))?'fail':null;
    const s=fresh(rows,fault); await s.store.load();
    assert.equal(await s.choose(0,'m:new1','Mocchi'),false);
    assert.equal(s.store.get().tavernPending,true); eq(s.store.get().party,rows[p]);
    assert.equal(s.values()[t].members.at(-1).from,'new1'); eq(s.values()[p],rows[p]); assert(s.values()[j]);
    assert.equal(s.mem[t],undefined); assert.equal(s.mem[p],undefined);
    const ordinary=()=>{throw Error('pending checked after caller');};
    assert.equal(await s.store.update(ordinary),false);
    assert.equal(await s.choose(0,'m:new1','Mocchi'),false);
    const reopened=fresh(s.values(),fault); let called=0; await reopened.store.load();
    assert.equal(reopened.store.get().tavernPending,true);
    assert.equal(await reopened.store.update(()=>{called++;return {last:true};}),false); assert.equal(called,0);
    out=false; await reopened.store.load(); assert.equal(reopened.store.get().tavernPending,false);
    eq(withoutMarker(reopened.values()),rows); eq(reopened.store.get().party,rows[p]); verifyProtected(reopened,rows);
    assert.equal(await reopened.choose(0,'m:new1','Mocchi'),true);
    const after=reopened.values(); assert.equal(after[p].members[0].exp,0); assert.equal(after[p].bank.Mocchi,197);
    assert.equal(await reopened.choose(0,'m:new1','Mocchi'),false);
    assert.equal(after[t].members.filter(x=>x.from==='new1').length,1); verifyProtected(reopened,rows);
  });
  await test('受取済み武器を持たせる4記録：各書き込み前後の中断の控えを新しい起動に渡し、未確定だけ戻す',async()=>{
    const rows=baseRows(0), initial=fresh(rows); await initial.store.load();
    const weapon={uid:'gift',sp:'Golem',id:'x'};
    assert.equal(await initial.store.update(()=>({battle:{run:{tryIn:[weapon],got:['x']}}})),true);
    assert.equal(await initial.choose(0,'m:new1','Mocchi',weapon),true);
    assert.deepEqual(initial.events.map(([k])=>k),[j,t,p,w,u,j]);
    const end=initial.values(), phases=[rows,...initial.snaps];
    assert.equal(end[w]['m:new1'],'gift'); assert.equal(end[w].Mocchi,'basicW'); eq(end[u],rows[u]);verifyProtected(initial,rows);
    for(let i=0;i<phases.length;i++){
      const phase=phases[i], reopen=fresh(phase); await reopen.store.load();
      assert.equal(reopen.store.get().tavernPending,false,'中断 '+i);
      eq(withoutMarker(reopen.values()),i===phases.length-1?withoutMarker(end):rows);
      assert.equal(reopen.values()[j]??null,null);verifyProtected(reopen,rows);
    }
  });
  await test('4記録を保存する操作：印・各記録・印の消し込みの1回失敗をすべて検査',async()=>{
    let tries=0;
    for(const failed of [1,2,3,4,6]) { // サブの5回目は前と同内容で、書かなくても物理結果が一致
      const rows=baseRows(0), weapon={uid:'gift',sp:'Golem',id:'x'};
      let n=0;
      const s=fresh(rows,(act)=>act==='set'&&++n===failed?'fail':null);await s.store.load();
      await s.store.update(()=>({battle:{run:{tryIn:[weapon],got:['x']}}}));
      assert.equal(await s.choose(0,'m:new1','Mocchi',weapon),false,'失敗 '+failed);
      eq(withoutMarker(s.values()),rows);assert.equal(s.values()[j]??null,null);++tries;
    }
    assert.equal(tries,5);
  });
  await test('戻す途中の中断：すべての戻しが終わるまでは印があり、再度戻せる',async()=>{
    const rows=baseRows(0), weapon={uid:'gift',sp:'Golem',id:'x'};
    let refuse=true;
    const s=fresh(rows,(act,k,v)=>act==='set'&&refuse&&k===j&&v===null?'fail':null);
    await s.store.load(); await s.store.update(()=>({battle:{run:{tryIn:[weapon],got:['x']}}}));
    assert.equal(await s.choose(0,'m:new1','Mocchi',weapon),false);
    assert(s.values()[j]);eq(withoutMarker(s.values()),rows);
    for(const f of s.snaps.slice(5)){
      assert(f[j]);const reopen=fresh(f);await reopen.store.load();
      eq(withoutMarker(reopen.values()),rows); assert.equal(reopen.values()[j],null);
    }
    refuse=false; await s.store.load();assert.equal(s.values()[j],null);
  });
  await test('新しい値でも前の値でもない行は優先し、手を加えず止める。共有の印や知らない版も残す',async()=>{
    const rows=baseRows(0), s=fresh(rows);await s.store.load();await s.choose(0,'m:new1','Mocchi');
    const dirty=s.snaps[1];
    for(const add of [{[p]:{...rows[p],newer:true}},{[shared]:{v:1,set:{[p]:rows[p]}}},{[j]:{v:2,before:{},after:{}}},{[j]:false}]){
      const r=fresh({...dirty,...add});await r.store.load();
      assert.equal(r.store.get().tavernPending,true);assert.equal(await r.store.update(()=>({last:'bad'})),false);
      eq(r.values(),{...dirty,...add}); assert.equal(r.events.length,0);
    }
  });
  await test('前から101体・145体の控えは戻しや入れ替えでも減らない。追加せず同じ子の二重登録もない',async()=>{
    for(const n of [100,101,145]){
      const rows=baseRows(n);let fail=true;
      const s=fresh(rows,(act,k,v)=>act==='set'&&fail&&((k===p&&v?.members?.[0]?.from==='b0')||(k===t&&v?.members?.length===n))?'fail':null);
      await s.store.load(); assert.equal(await s.choose(0,'m:new1','Mocchi'),false);assert.equal(s.events.length,0);
      assert.equal(await s.choose(0,'m:b0','Mocchi'),false); assert(s.values()[j]);
      fail=false;await s.store.load();eq(s.values()[t],rows[t]);eq(s.values()[p],rows[p]);
      assert.equal(await s.choose(0,'m:b0','Mocchi'),true);assert.equal(s.pool(s.store.get(),[]).knownCount,n);
      assert.equal(s.values()[t].members.filter(x=>x.from==='b0').length,1);verifyProtected(s,rows);
    }
  });
  await test('メモリの控えや成功とだけ返る保存を採用しない。保存禁止中も実データを動かさない',async()=>{
    const rows=baseRows(0);
    const s=fresh(rows,(act,k)=>act==='set'&&k===j?'silent':null); s.mem[j]={v:9};
    await s.store.load();assert.equal(await s.choose(0,'m:new1','Mocchi'),false);
    eq(s.values(),rows); assert.equal(s.store.get().tavernPending,false);
    const b=fresh(rows); b.block.write=true; await b.store.load(); assert.equal(await b.choose(0,'m:new1','Mocchi'),false);
    eq(b.values(),rows);assert.equal(b.events.length,0);
  });
  await test('記録の読み戻しに失敗したら未確定扱い。印を消した後に応答だけ失っても端末の一致を確認する',async()=>{
    const rows=baseRows(0);let unreadable=false,failRead=true;
    const s=fresh(rows,(act,k,v)=>{
      if(act==='set'&&k===p&&v?.members?.[0]?.from==='new1')unreadable=true;
      else if(act==='get'&&k===p&&unreadable&&failRead)return 'fail';
      return null;
    });
    await s.store.load();assert.equal(await s.choose(0,'m:new1','Mocchi'),false);assert(s.values()[j]);assert.equal(s.store.get().tavernPending,true);
    failRead=false;await s.store.load();eq(withoutMarker(s.values()),rows);
    const q=fresh(rows,(act,k,v)=>act==='set'&&k===j&&v===null?'throwAfter':null);
    await q.store.load();assert.equal(await q.choose(0,'m:new1','Mocchi'),true);assert.equal(q.values()[j],null);
  });
  await test('実際の保存先が window.storage ならローカルやメモリへ代用しない',async()=>{
    const rows=baseRows(0); let misread=false;
    const s=fresh(rows,(act,k)=>act==='get'&&k===j&&misread?'fail':null,true);
    assert.equal(await s.io.get(p).then(x=>x.members[0].sp),'Mocchi');
    misread=true;s.mem[j]={};await assert.rejects(s.io.get(j));
    await s.store.load();assert.equal(s.store.get().tavernPending,true);eq(s.values(),rows);
  });
  await test('通常の保存口と選択UIを維持し、酒場の印へ書く項目は限定',async()=>{
    const rows=baseRows(0),s=fresh(rows);await s.store.load();
    assert.equal(await s.store.update(q=>({party:{...q.party,bank:{...q.party.bank,Mocchi:198}}})),true);
    assert.deepEqual(s.events.map(([k])=>k),[p]);verifyProtected(s,rows);
    assert(src.includes('<BeatQuestTavernRecoveryScreen onBack={onBack} />')); assert(src.includes('記録を読み直す'));
  });
  await test('参考: 確定印の消去そのものは成功し、直後の読取で別の障害が起きた場合',async()=>{
    const rows=baseRows(0); let cleared=false, readable=false;
    const s=fresh(rows,(act,k,v)=>{
      if(act==='set'&&k===j&&v===null)cleared=true;
      if(act==='get'&&k===j&&cleared&&!readable)return 'fail';
      return null;
    });
    await s.store.load();
    assert.equal(await s.choose(0,'m:new1','Mocchi'),false); assert.equal(s.store.get().tavernPending,true);
    assert.equal(s.values()[j],null); assert.equal(s.values()[p].members[0].from,'new1');
    readable=true; await s.store.load();
    assert.equal(s.store.get().tavernPending,false); assert.equal(s.store.get().party.members[0].from,'new1');
    console.log('端末の保存自体は完了しているので、続けて読むと確定済み。押す前に戻すとは表示しない。');
  });
  await test('新しい起動で復旧した直後の旧編成が読めない：確認画面のまま動かさない',async()=>{
    const rows=baseRows(0); const prev=fresh(rows); await prev.store.load();assert.equal(await prev.choose(0,'m:new1','Mocchi'),true);
    const dirty=prev.snaps[1]; let restored=false; let readable=false;
    const s=fresh(dirty,(act,k,v)=>{
      if(act==='set'&&k===j&&v===null)restored=true;
      if(act==='get'&&k===p&&restored&&!readable)return 'fail';
      return null;
    });
    await s.store.load();
    assert.equal(restored,true);eq(s.values()[p],rows[p]);assert.equal(s.values()[j],null);
    assert.equal(s.store.get().tavernPending,true);
    assert.equal(await s.store.update(()=>{throw Error('should not run');}),false);
    readable=true;await s.store.load();assert.equal(s.store.get().tavernPending,false);eq(s.store.get().party,rows[p]);
  });
  await test('起動時に非同期の印・編成・相棒を待つ間は未読、全て読んでから保存された編成を公開する',async()=>{
    for(const hold of [j,p,start]){
      const rows=baseRows(0),s=fresh(rows,null,true),disk=s.context.window.storage;
      const read=disk.get.bind(disk);let release, entered;
      const waiting=new Promise(ok=>{entered=ok;});
      const gate=new Promise(ok=>{release=ok;});
      disk.get=async(...args)=>{if(args[0]===hold){entered();await gate;}return read(...args);};
      const seen=[];s.store.subscribe(q=>seen.push(q.entryRead));assert.equal(s.store.get().entryRead,'reading');
      const loading=s.store.load();await waiting;
      assert.equal(s.store.get().entryRead,'reading');assert(!seen.includes('ready'));assert.equal(s.events.length,0);
      release();await loading;assert.equal(s.store.get().entryRead,'ready');eq(s.store.get().party,rows[p]);assert.equal(s.events.length,0);
    }
  });
  await test('印や編成・相棒が読めない時は既定で進まず、再読込で再開。未作成の記録は正常な初回',async()=>{
    for(const key of [j,p,start]){
      let blocked=true;const rows=baseRows(0),s=fresh(rows,(action,k)=>action==='get'&&k===key&&blocked?'fail':null,true);
      await s.store.load();assert.equal(s.store.get().entryRead,'failed');
      let called=false;assert.equal(await s.store.update(()=>{called=true;return {party:{}};}),false);
      assert.equal(called,false);assert.equal(s.events.length,0);eq(s.values(),rows);
      blocked=false;await s.store.load();assert.equal(s.store.get().entryRead,'ready');eq(s.store.get().party,rows[p]);assert.equal(s.events.length,0);
    }
    for(const hosted of [false,true]){
      const s=fresh({},null,hosted);await s.store.load();assert.equal(s.store.get().entryRead,'ready');assert.equal(s.store.get().starter,null);assert.equal(s.events.length,0);
    }
  });
  await test('読み取れた形違いは初回と同じ安全な既定値を表示し、保存を作り直さない',async()=>{
    const rows={ [p]:{members:{invalid:true}}, [start]:{v:2,pick:'Mocchi'} };
    for(const hosted of [false,true]){
      const s=fresh(rows,null,hosted);await s.store.load();assert.equal(s.store.get().entryRead,'ready');
      eq(s.store.get().party,s.party(null));assert.equal(s.store.get().starter,null);
      eq(s.values(),rows);assert.equal(s.events.length,0);
    }
  });
  console.log(total+'項目合格');
})().catch(err=>{console.error(err);process.exitCode=1;});
