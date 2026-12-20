'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),test=require('node:test'),crypto=require('node:crypto');
const src=fs.readFileSync('candidate/monster-hero/src/parts/80-screen-rhythm-quest.jsx','utf8');
const app=fs.readFileSync('candidate/monster-hero/src/parts/60-app.jsx','utf8');
const base=fs.readFileSync('base/monster-hero/src/parts/80-screen-rhythm-quest.jsx','utf8');
const turnSrc=fs.readFileSync('base/monster-hero/src/parts/39-beat-quest-turn.jsx','utf8');
const select=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j);};
const code=(s,a,b)=>select(s,'const '+a+' =','const '+b+' =');
const flush=()=>new Promise(r=>setImmediate(r));
const defer=()=>{let done;return {p:new Promise(r=>done=r),done};};
function fixture({enabled=true,host=true,coverage=true}={}){
  let st={entryRead:'ready',party:{members:[],bank:{}},starter:{pick:'mocchi'},wok:false,trainDaily:3,battle:null,last:null,tavernPending:false};
  let run='run1',valid=true,updates=0,failAfterForm=false, failResultMark=false, failStoryDisplay=false, waveFence=Promise.resolve(true),holdCount=0,releaseCount=0;
  let postForm=()=>{};let savedMarks=[],offers=[],queue=Promise.resolve(),latestStoryCb=null,outer=0,whenGlowing=()=>{},nextId=0;
  const store={get:()=>st,update(fn){queue=queue.then(async()=>{
    await whenGlowing(); const p=fn(st);if(!p)return false;
    await postForm();if(failAfterForm){failAfterForm=false;return false;}
    if(failStoryDisplay&&p.last?.storySaving===false)return false;
    st={...st,...p};updates++;return true;
  });return queue;}};
  let over='win',end=true;
  const c=vm.createContext({console,globalThis:{crypto:{randomUUID:()=>String(++nextId)}},BEAT_QUEST_STORE:store,
    beatQuestStoryBossOf:no=>({no}), beatQuestStoryLoad:async()=>({cleared:[2],started:[]}),
    beatQuestStoryCanSkip:()=>true,beatQuestFieldParty:party=>party,beatQuestEquipOf:()=>({}),
    beatQuestStoryAt:()=>({ch:{chapter:1}}),beatQuestRunPlan:()=>[{}],beatQuestTurnStart:()=>({members:[],log:[]}),beatQuestRunStart:()=>({members:[],log:[],run:{}}),
    beatQuestTrainLevels:()=>[1],beatQuestTrainFocusKey:x=>x,beatQuestTrainChapter:()=>1,beatQuestTrainDailySpend:n=>n>0?n-1:null,beatQuestTrainLord:()=>({}),
    beatQuestTurnNow:()=>({who:'foe',i:0}),beatQuestTurnApply:b=>({...b,over,log:[],run:{...b.run,ended:end,exp:0,bossDealt:0}}),beatQuestRunSettle:x=>x,
    beatQuestGearPerf:()=>1,beatQuestPerfOf:()=>1,beatQuestMemberKey:()=>'',BEAT_QUEST_REST_ID:'rest',beatQuestFightExp:()=>0,
    beatQuestStoryMark:async(field,no)=>{savedMarks.push(field);return !(field==='cleared'&&failResultMark);},beatQuestStoryIdOf:()=>'',beatQuestStarterJoinFor:()=>[],
    beatQuestPlayStory:(id,cb)=>{latestStoryCb=cb;},beatQuestStoryEndingFirst:()=>false,
  });
  const hostObj={coverageComplete:coverage,hasActiveRun:()=>!!run,acquire(){const id=run;holdCount++;let released=false;return {runId:id,current:()=>valid&&!released&&id===run,drained:()=>waveFence,release(){assert.ok(!released);released=true;releaseCount++;}};},offerIntent:x=>offers.push({...x})};
  let pre=select(src,'const makeBqEncounterBoundary =','const BEAT_QUEST_STORE =').replace('const BEAT_QUEST_ENCOUNTER_INTENT_ENABLED = false;','const BEAT_QUEST_ENCOUNTER_INTENT_ENABLED = '+enabled+';');
  vm.runInContext(pre+code(src,'beatQuestStoryBegin','beatQuestStarterSave')+code(src,'beatQuestTrainBegin','useBeatQuestTrainDailyLeft')+code(src,'beatQuestTurnClose','beatQuestTurnDone')+code(src,'beatQuestTurnDone','beatQuestTurnResolve')+select(src,'const beatQuestTurnResolve =','// 番人の石')+select(src,'const beatQuestTurnAfter =','// ── 物語')+select(src,'const beatQuestStoryFinish =','// いま横の低い画面')+code(src,'beatQuestTurnRest','beatQuestSetTechs')+
  ';Object.assign(this,{story:beatQuestStoryBegin,train:beatQuestTrainBegin,finish:beatQuestTurnDone,rest:beatQuestTurnRest,idle:beatQuestTurnIdle,close:beatQuestTurnClose,after:beatQuestTurnAfter,ctl:BQ_ENCOUNTER,port:BEAT_QUEST_ENCOUNTER_PORT});',c);
  c.port.host=host?hostObj:null;
  return {st:()=>st,offers,savedMarks,c,daily:()=>st.trainDaily,held:()=>holdCount,released:()=>releaseCount,
    story:skip=>c.story(2,1,skip),train:()=>c.train({id:'grass'},1,1,'gear'),
    turn:()=>c.finish({questNotes:0},{turn:true}),guide:()=>latestStoryCb(),back:()=>c.ctl.forget(true),unmount:()=>c.ctl.forget(false),
    wave:p=>{waveFence=p;},run:v=>{run=v;},fail:()=>{failAfterForm=true;},failMark:()=>{failResultMark=true;},failDisplay:()=>{failStoryDisplay=true;},deferStore:fn=>{whenGlowing=fn;},afterForm:fn=>{postForm=fn;},outcome:(v,e=true)=>{over=v;end=e;}};
}
test('annotated candidate builds on pinned app; legacy WAVE reserve occurs before real setTimeout, releases after callback not returned Promise',async()=>{
  const body=select(app,'const onWaveResult=()=>','\n    return true;');
  const timer=[];let phase='open',n=0; const ctx=vm.createContext({BEAT_QUEST_ENCOUNTER_INTENT_ENABLED:true,runMode:'Q',autoRepeatRef:{current:true},isQuickMode:()=>true,defeatFxOn:false,battleMs:x=>x,defeatGeneration:3,runGenerationRef:{current:3},setDefeatFx(){},advanceRunStage(s){phase=s;},setTimeout:f=>timer.push(f),BEAT_QUEST_ENCOUNTER_PORT:{host:{trackWaveTimer(){n++;return {release(){n--;}};}}}});
  vm.runInContext('(()=>{'+body+'})()',ctx);await Promise.resolve();assert.equal(n,1);assert.equal(phase,'open');timer.shift()();assert.equal(n,0);assert.equal(phase,'WAVE_RESULT');
  vm.runInContext('(()=>{'+body+'})()',ctx);ctx.runGenerationRef.current=4;phase='back';timer.shift()();assert.equal(phase,'back');assert.equal(n,0);
});
test('story and training success each offer one only, exact run, no paid status',async()=>{for(const k of ['story','training']){const f=fixture();assert.equal(await(k==='story'?f.story(true):f.train()),true);await f.turn();await flush();assert.deepEqual(f.offers,[{battleId:'1',quickRunId:'run1',kind:k,loops:1}]);await f.turn();f.c.after();await flush();assert.equal(f.offers.length,1);assert.equal(f.released(),1);}});
test('story dialogue returns true before actual go; old callback after back does not start a fight',async()=>{const f=fixture();assert.equal(await f.story(false),true);assert.equal(f.st().battle,null);f.back();f.guide();await flush();assert.equal(f.st().battle,null);assert.equal(f.offers.length,0);});
test('deferred wave holds real training spend; concurrent second button rejected',async()=>{const f=fixture(),d=defer();f.wave(d.p);const a=f.train();await flush();assert.equal(f.daily(),3);assert.equal(await f.train(),false);d.done(true);assert.equal(await a,true);assert.equal(f.daily(),2);assert.equal(await f.train(),false);});
for(const type of ['unmount','back','changedRun'])test(type+' while draining prevents real training spend',async()=>{const f=fixture(),d=defer();f.wave(d.p);const a=f.train();await flush();type==='changedRun'?f.run('run2'):f[type]();d.done(true);assert.equal(await a,false);assert.equal(f.daily(),3);assert.equal(f.st().battle,null);assert.equal(f.held(),f.released());});
test('back during store queue before callback prevents training spend',async()=>{const f=fixture(),d=defer();f.deferStore(()=>d.p);const a=f.train();await flush();f.back();d.done(true);assert.equal(await a,false);assert.equal(f.daily(),3);});
test('explicit close cancels pending reward without affecting existing results',async()=>{const f=fixture();await f.train();await f.c.close();assert.equal(f.st().battle,null);assert.equal(f.released(),1);assert.equal(f.offers.length,0);});
test('loss/nonterminal win never emit',async()=>{for(const which of ['story','training'])for(const [out,end] of [['win',false],['lose',true]]){const f=fixture();await(which==='story'?f.story(true):f.train());f.outcome(out,end);await f.turn();await flush();assert.equal(f.offers.length,0);}});
test('store refused training entry, final turn, story mark retried but failed, result update failed',async()=>{
  const a=fixture();a.fail();assert.equal(await a.train(),false);assert.equal(a.daily(),3);assert.equal(a.released(),1);
  for(const stage of ['turn','mark','display']){const f=fixture();await f.story(true);if(stage==='turn')f.fail();else if(stage==='mark')f.failMark();else f.failDisplay();await f.turn();await flush();assert.equal(f.offers.length,0);if(stage==='mark')assert.deepEqual(f.savedMarks,['cleared','cleared']);if(stage!=='turn')assert.equal(f.released(),1);}
});
test('switched quick run before final gets no credit; old marks cannot complete a new run',async()=>{const f=fixture();await f.train();f.run('run2');await f.turn();await flush();assert.equal(f.offers.length,0);assert.equal(f.released(),1);});
test('unaudited producer coverage, missing port, OFF, no live run: ordinary training opens and no Quick side effects',async()=>{for(const opt of [{enabled:false},{host:false},{coverage:false},{}]){const f=fixture(opt);if(!Object.keys(opt).length)f.run(null);await f.train();await f.turn();await flush();assert.equal(f.daily(),2);assert.equal(f.offers.length,0);assert.equal(f.held(),0);}});
test('no host hold can award unauthenticated story results / weekly boss / forged battle',async()=>{const f=fixture();await f.story(true);let b=f.st().battle;
for(const run of [{...b.run,ended:true},{ended:true}])assert.equal(f.c.ctl.confirmed({...b,over:'win',run},{story:2,won:true},true),null);
assert.equal(f.offers.length,0);});
test('actual no-chart foe idle victory route reaches identical terminal observer',async()=>{const f=fixture();await f.train();await f.c.idle();await flush();assert.equal(f.offers.length,1);});
test('continuation: real beatQuestRunNext carries same in-memory ticket without serialization',async()=>{const f=fixture();await f.story(true);const c=vm.createContext({beatQuestTurnStart:()=>({}),BEAT_QUEST_RUN_HEAL:0});vm.runInContext(select(turnSrc,'const beatQuestRunNext =','// ── 装備')+'this.next=beatQuestRunNext;',c);
const initial=f.st().battle;const b={...initial,foe:{},over:'win',run:{...initial.run,nextPhase:0,step:0,foes:[{},{}]}};const next=c.next(b,{},{});const syms=Object.getOwnPropertySymbols(initial.run);assert.equal(syms.length,1);assert.equal(next.run[syms[0]],b.run[syms[0]]);assert(!JSON.stringify(next.run).includes('run1'));});

test('back AFTER store computed patch: committed game reports success, spend once; never credits abandoned Quick',async()=>{const f=fixture(),d=defer();let touched=false;f.afterForm(()=>{touched=true;return d.p;});const a=f.train();await flush();assert(touched);f.back();d.done(true);assert.equal(await a,true);assert.equal(f.daily(),2);await f.turn();assert.equal(f.offers.length,0);assert.equal(f.released(),1);});
test('rebound host cannot receive old session, even with same run string',async()=>{const f=fixture(),foreign=[];await f.train();f.c.port.host={...f.c.port.host,offerIntent:x=>foreign.push(x)};await f.turn();assert.equal(f.offers.length,0);assert.equal(foreign.length,0);assert.equal(f.released(),1);});
test('explicit quest chart roundtrip preserves active encounter, but going home from chart cancels',async()=>{for(const home of [false,true]){const f=fixture();await f.train();f.c.ctl.chart();f.c.ctl.route('RHYTHM_QUEST','RHYTHM_PLAY');f.unmount();f.c.ctl.route('RHYTHM_PLAY',home?'HOME':'RHYTHM_QUEST');await f.turn();assert.equal(f.offers.length,home?0:1);}});

