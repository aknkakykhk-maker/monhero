'use strict';
const {createContext,runInContext}=require('node:vm');
const fs=require('node:fs');
const A=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(process.argv[2]||'.');
const source=fs.readFileSync(path.join(root,'monster-hero/src/parts/25-storage.jsx'),'utf8');
const end=source.indexOf('// 「次の1件が書けるか」');
if(end<0)throw Error('storage audit source anchor moved');
const src=source.slice(0,end);
const out=[];
const X='fixture.quick.gain', R='fixture.quick.receipt', N='fixture.normal.save';
const fixture=({fail=new Set(),remote,canaryFails=false}={})=>{
 const disk=new Map([[X,'10'],[R,'null']]); let blockCanary=canaryFails;
 const window={localStorage:{
  getItem:k=>disk.get(k)??null,
  setItem(k,v){if(fail.has(k)||(k==='__mh_ls_test__'&&blockCanary))throw Object.assign(Error('quota'),{name:'QuotaExceededError'});disk.set(k,v)},
  removeItem:k=>disk.delete(k),
 }};
 if(remote)window.storage=remote;
 const vm=createContext({window,Date,JSON,Object,Number,Math,Array,String});
 const api=runInContext(src+'\n({storeGet,storeSet,getStorageHealth,setStorageWriteBlocked})',vm);
 return {api,disk};
};
const assertCase=async(name,fn)=>{const facts=await fn();out.push({name,...facts})};
(async()=>{
 await assertCase('positive ordinary storage persists',async()=>{const {api,disk}=fixture();A.equal(await api.storeSet(X,15),true);A.equal(await api.storeGet(X,0,false,true),15);A.equal(disk.get(X),'15');return{write:true,strictRead:15}});
 await assertCase('quota: ordinary read can observe in-memory grant not stored on disk',async()=>{const {api,disk}=fixture({canaryFails:true});A.equal(await api.storeSet(X,15),false);const ordinary=await api.storeGet(X,0),inspect=await api.storeGet(X,0,false,true);A.equal(ordinary,15);A.equal(inspect,10);A.equal(disk.get(X),'10');return{write:false,ordinary,inspect}});
 await assertCase('specific value fails while canary works',async()=>{const {api}=fixture({fail:new Set([X])});A.equal(await api.storeSet(X,15),false);A.equal(await api.storeGet(X,0),10);return{write:false}});
 await assertCase('preview returns true but writes nothing',async()=>{const {api,disk}=fixture();api.setStorageWriteBlocked(true);A.equal(await api.storeSet(X,15),true);A.equal(await api.storeGet(X,0,false,true),10);A.equal(disk.get(X),'10');return{write:true,persisted:false}});
 await assertCase('accepted first key and failing second is not atomic',async()=>{const {api,disk}=fixture({fail:new Set([R])});A.equal(await api.storeSet(X,15),true);A.equal(await api.storeSet(R,'first'),false);A.equal(disk.get(X),'15');A.equal(disk.get(R),'null');return{balance:15,receipt:null}});
 await assertCase('later unrelated success erases health evidence for earlier partial failure',async()=>{const {api,disk}=fixture({fail:new Set([R])});A.equal(await api.storeSet(X,15),true);await api.storeSet(R,'first');A.equal(api.getStorageHealth().failures,1);A.equal(await api.storeSet(N,123),true);A.equal(api.getStorageHealth().failures,0);A.equal(disk.get(R),'null');return{healthFailures:0,receipt:null}});
 await assertCase('throwing primary with successful local fallback is not proof of authoritative primary read',async()=>{const remote={set:async()=>{throw Error('adapter write unavailable')},get:async()=>({value:'10'})};const {api,disk}=fixture({remote});A.equal(await api.storeSet(X,15),true);A.equal(disk.get(X),'15');A.equal(await api.storeGet(X,0,false,true),10);return{write:true,local:15,primaryRead:10}});
 console.log(JSON.stringify({source:'4bb983e54d635dd9ac17c5e7e91dca9fa2caa5f3',all:out.length,cases:out,scope:'Actual storeGet/storeSet in fresh Node VM per case; all storage is fictional; no device/production claims.'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
