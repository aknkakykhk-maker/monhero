'use strict';
// Reproducible, in-memory fixtures against the unchanged main checkout.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('node:assert/strict');
const root=process.argv[2];if(!root) throw Error('unchanged main checkout required');
const read=x=>fs.readFileSync(path.join(root,'monster-hero',x),'utf8');
const part=read('src/parts/80-screen-rhythm-quest.jsx');
const from=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);if(start<0||end<0)throw Error('source moved');return s.slice(start,end);};
const tx='mh_fixture_transaction', weapon='mh_beat_quest_weapons_v2', mark='mh_fixture_attr';
const ctx=vm.createContext({BEAT_QUEST_TX_KEY:tx,BEAT_QUEST_SAVE_KEYS:{weapons:weapon}});
vm.runInContext(from(part,'const beatQuestSaveOne =','// 酒場の入れ替えだけ'),ctx);
const run=(s,more)=>{Object.assign(ctx,more);return vm.runInContext(s,ctx);};
const mock=init=>{const m=new Map(Object.entries(init));return { map:m, get length(){return m.size}, key:i=>[...m.keys()][i]??null,
 getItem:k=>m.get(k)??null, setItem(k,v){if(this.fail===k)throw Error('fixture write failure');m.set(k,String(v));},removeItem:k=>m.delete(k)};};
const source=read('data/mhsave-backup.js');
function legacyClient(store){
 const cloud=read('src/parts/26-cloud-save.jsx');
 const c=vm.createContext({window:{localStorage:store},cloudIsOwnKey:k=>k.startsWith('mh_cloud_')});
 vm.runInContext('(function(){'+from(source,'  const EXTRA_BACKUP_KEYS =','  function fileStamp')+'})();',c);
 vm.runInContext(from(cloud,'const cloudCollectLocal =','// 窓に出す要約'),c);
 return c;
}
(async()=>{
 const old='{"uid":"same","v":0}',newest='{"uid":"same","v":1}', foreign='{"el":"fire"}',fresh='{"el":"water"}';
 const original=mock({[weapon]:newest,[mark]:fresh,mh_cloud_tmp:'excluded'}), first=legacyClient(original);
 const backup=vm.runInContext('cloudCollectLocal()',first);
 A.equal(backup[mark],fresh); A.equal(backup.mh_cloud_tmp,undefined);
 const recv=mock({[weapon]:old,[mark]:foreign}), second=legacyClient(recv);
 const apply=(data)=>{second.data=data; return vm.runInContext('window.mhApplyBackupRestore(data, Object.keys(data))',second);};
 apply({[weapon]:newest});
 A.deepEqual([recv.getItem(weapon),recv.getItem(mark)],[newest,foreign]); // legacy overlay retains unrelated sidecar
 recv.setItem(weapon,old); recv.fail=mark;
 A.throws(()=>apply(backup)); A.deepEqual([recv.getItem(weapon),recv.getItem(mark)],[newest,foreign]); // split write
 let rows=new Map([[weapon,old],[mark,foreign]]);
 const io={get:k=>rows.get(k),set:(k,v)=>{if(k===mark || (k===weapon&&v===old))return false;rows.set(k,v);return true;}};
 A.equal(await run('beatQuestSaveKeys(writes,io)',{io,writes:[[weapon,newest,old],[mark,fresh,foreign]]}),false);
 A.deepEqual([rows.get(weapon),rows.get(mark),rows.get(tx)],[newest,foreign,null]);
 rows=new Map([[weapon,old],[mark,foreign],[tx,{v:1,set:{[weapon]:newest,[mark]:fresh}}]]);
 const io2={get:k=>rows.get(k),set:(k,v)=>{rows.set(k,v);return true;}};
 A.equal(await run('beatQuestSaveReplay(io)',{io:io2}),true);
 A.deepEqual([rows.get(weapon),rows.get(mark),rows.get(tx)],[newest,foreign,null]);
 console.log('PASS 5 legacy observations: collect unknown mh key, stale overlay, half restore, rollback failure, old journal skips unknown key. In-memory fixtures only.');
})().catch(e=>{console.error(e);process.exitCode=1;});
