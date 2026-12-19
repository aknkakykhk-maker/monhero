/* Isolated reference harness. No DOM, storage, timer, network, production code, or game rewards. */
'use strict';
const assert = require('node:assert/strict');
const permitted = new Set(['story','train']);
const plain = {visible:true,overlay:false,restoring:false,committing:false};
const live = {runId:'synthetic:q1',quick:true,repeat:true,clearedDifficulty:true};
function quickAt(run,snapshot) {
  return !!(run && snapshot && typeof run.runId==='string' && run.runId && run.runId===snapshot.runId &&
    run.quick===true && run.repeat===true && run.clearedDifficulty===true && snapshot.quick===true &&
    snapshot.repeat===true && snapshot.clearedDifficulty===true);
}
function gate(flag,scene,q) {
  return flag === true && scene.visible===true && scene.overlay===false && scene.restoring===false &&
    scene.committing===false && ['map','gear'].includes(scene.area) && quickAt(q,q);
}
function begin(flag, battleId, kind, q) {
  if(flag!==true || !battleId || !permitted.has(kind) || !quickAt(q,q)) return null;
  return Object.freeze({battleId,kind,q:Object.freeze({...q})});
}
// A receipt and its synthetic award are a single immutable object. This does NOT establish that
// the game's independent async writes can be atomically persisted; a journal is a ship blocker.
function settle(flag, ledger, s, r, q, units) {
  if(flag!==true || !s || !r || !permitted.has(s.kind) || r.id!==s.battleId || r.kind!==s.kind ||
     !['win','lose','quit'].includes(r.outcome) || !r.terminal || !r.committed || !r.liveEvent ||
     Object.hasOwn(ledger,r.id)) return ledger;
  const loops=r.outcome==='win' && quickAt(q,s.q) && Number.isSafeInteger(units) && units>0 ? units : 0;
  return Object.freeze({...ledger,[r.id]:Object.freeze({loops,kind:r.kind,outcome:r.outcome})});
}
// Catch-up is independent from settlement. Must be disabled even on loss or abort at the source.
function useOriginalCatchup(flag, origin, legacyAllowed) {
  return legacyAllowed && !(flag===true && permitted.has(origin));
}
const f=true; const handle=begin(f,'synthetic:bq:1','story',live);
const end={id:'synthetic:bq:1',kind:'story',outcome:'win',terminal:true,committed:true,liveEvent:true};
const ledger=Object.freeze({}); let checks=0;
function ok(name, test){test();++checks;console.log('OK',name);}
for(const area of ['map','gear','battle','play','fx','result','recovery','storyDialogue','unknown']){
  ok('light-area gate: '+area,()=>assert.equal(gate(true,{...plain,area},live),['map','gear'].includes(area))); }
for(const [key,value] of [['visible',false],['overlay',true],['restoring',true],['committing',true]]){
  ok('veto: '+key,()=>assert.equal(gate(true,{...plain,area:'map',[key]:value},live),false));}
ok('flag off preserves gate and no receipt',()=>{assert.equal(gate(false,{...plain,area:'map'},live),false);assert.equal(begin(false,'x','story',live),null);assert.equal(settle(false,ledger,handle,end,live,2),ledger);});
for(const kind of ['story','train','week','debug']){ok('eligible kind: '+kind,()=>{
  const s=begin(true,'x',kind,live);assert.equal(!!s,permitted.has(kind));
  const result=settle(true,ledger,s,{...end,id:'x',kind},live,2);
  assert.equal(result.x?.loops||0,permitted.has(kind)?2:0);});}
ok('different runs and start-off',()=>{
  for(const q of [null,{...live,quick:false},{...live,repeat:false},{...live,clearedDifficulty:false}]){
    assert.equal(begin(f,'x','story',q),null);assert.equal(settle(f,ledger,handle,end,q,2)[end.id].loops,0);}
  assert.equal(settle(f,ledger,handle,end,{...live,runId:'new'},2)[end.id].loops,0);});
ok('early foe, retry turn, stale result, save failure and mismatching battle -> no settlement',()=>{
  for(const patch of [{terminal:false},{outcome:'unknown'},{liveEvent:false},{committed:false},{id:'old'},{kind:'train'}]){
    assert.equal(settle(f,ledger,handle,{...end,...patch},live,2),ledger);}});
for(const outcome of ['win','lose','quit']){ok('terminal '+outcome+': once including duplicate or reload of ledger',()=>{
  const r=settle(f,ledger,handle,{...end,outcome},live,2);assert.equal(r[end.id].loops,outcome==='win'?2:0);
  assert.equal(settle(f,r,handle,end,live,2),r);
  const restored=JSON.parse(JSON.stringify(r));assert.equal(settle(f,restored,handle,end,live,2),restored);});}
ok('new session with no trusted begin never pays a hydrated result',()=>assert.equal(settle(f,ledger,null,end,live,2),ledger));
ok('invalid units and zero do not pay',()=>{for(const units of [0,-1,0.8,NaN,Infinity]) assert.equal(settle(f,ledger,handle,end,live,units)[end.id].loops,0);});
ok('ordinary song and weekly catchup unchanged; no catchup for participating quest',()=>{
  for(const kind of ['story','train','week','demo']) {assert.equal(useOriginalCatchup(f,kind,true),!permitted.has(kind));assert.equal(useOriginalCatchup(false,kind,true),true);}
});
ok('one whole clear, no per-action floor; income after independent battles can be distinct',()=>{
 const first=settle(f,ledger,handle,end,live,1);
 const next=begin(f,'synthetic:bq:2','train',live);const r=settle(f,first,next,{...end,kind:'train',id:next.battleId},live,3);
 assert.deepEqual(Object.values(r).map(x=>x.loops),[1,3]);});
console.log(checks+' groups passed; logic only, no performance measurement or game writes.');
