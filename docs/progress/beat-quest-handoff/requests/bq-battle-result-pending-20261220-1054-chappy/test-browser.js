// Test-only fixture: generated game save values and terminal patches from pinned compiled functions.
(() => {
 if(location.hostname!=='127.0.0.1')throw Error('fixture origin only');
 const testScope={owner:'fake-owner',epoch:'e1',rev:0};
 const K={party:BEAT_QUEST_PARTY_KEY, story:BEAT_QUEST_STORY_KEY, weapons:BEAT_QUEST_WEAPONS_KEY, daily:BEAT_QUEST_TRAIN_DAILY_KEY,rank:BEAT_QUEST_RANK_KEY};
 const definitions=['authority','game','results','pending'];
 const pristine={owner:'fake-owner',epoch:'e1',rev:0};
 const model=window.indexedDB;
 const a=(ok,why)=>{if(!ok)throw Error(why);};
 const canonical=x=>x!==null&&typeof x==='object'?(Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))):x;
 const json=x=>JSON.stringify(canonical(x));
 const eq=(x,y,m)=>{if(json(x)!==json(y))throw Error(m+' '+json(x)+' != '+json(y));};
 const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
 const dbOpen=name=>{const r=model.open(name,1);r.onupgradeneeded=()=>{for(const n of definitions)r.result.createObjectStore(n);};return req(r);};
 const work=async(name,type,f)=>{
  const db=await dbOpen(name);
  try{return await new Promise((ok,no)=>{const t=db.transaction(definitions,type);let out,why;
   t.oncomplete=()=>ok(out);t.onabort=()=>no(why||t.error);
   Promise.resolve().then(()=>f(Object.fromEntries(definitions.map(n=>[n,t.objectStore(n)])))).then(v=>out=v,e=>{why=e;try{t.abort();}catch{}});
  });}finally{db.close();}
 };
 const read=name=>work(name,'readonly',async s=>({authority:await req(s.authority.get('active')),game:await req(s.game.get('active')),results:await req(s.results.getAll()),pending:await req(s.pending.getAll())}));
 const seed=(name,f,game=f.game)=>work(name,'readwrite',async s=>{
  await req(s.authority.put({...pristine,activeEncounter:f.input.ticket},'active'));await req(s.game.put(game,'active'));
 });
 const unchanged=f=>({authority:{...pristine,activeEncounter:f.input.ticket},game:f.game,results:[],pending:[]});
 const rawValues=()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
 const opt=(dbName,p={})=>({indexedDB:model,normalizeStory:beatQuestStoryNormalize,weaponsForSave:beatQuestWeaponsForSave,dbName,...p});
 const on=(name,p)=>makeBqDurableResultAcceptance(opt(name,{enabled:()=>true,authorityReady:()=>true,...p}));
 const rejects=async(p,why)=>{try{await p;}catch(e){a(e.message===why,'wrong rejection '+e.message+' vs '+why);return;}throw Error('missing rejection '+why);};
 const fixture=(kind,{withWeapon=true,loss=false,already=false,ep=2,intermediate=false,retire=false}={})=>{
   const party=beatQuestNormalizeParty({members:[{sp:'Mocchi',exp:142},{sp:'Tiger',exp:37},{sp:'Pixie',exp:81}],techs:{Mocchi:['wq:audit-w:n']},look:{Mocchi:{name:'隔離'}}});
   const weapon=withWeapon?beatQuestWeaponMake({uid:'audit-w',sp:'Mocchi',form:'sword',rarity:'N',tier:1},()=>0):null;
   if(withWeapon)a(weapon,'real weapon fixture missing');
   const weapons={items:weapon?[weapon]:[]}, wkeep=[{uid:'future-unreadable', future:true}];
   const story=kind==='story';
   const route=story?{story:ep}:kind==='training'?{train:'c1_gate'}:{};
   const daily=beatQuestTrainDailySpend({day:beatQuestTrainDayKey(Date.now()),used:1},Date.now());
   const starter=story?{pick:'Mocchi',joined:[]}:null;
   const fof={kind:'boss',id:'audit-boss',sp:'Ham'};
   const b={over:null,run:{...route,seed:771,ended:false,step:0,foes:[fof],exp:0,bossDealt:0},log:[]};
   const ended={...b,over:loss?'lose':'win',foe:fof,log:withWeapon?[{id:'wq:audit-w:n',k:'ally',rate:100,full:true}]:[],
     run:{...b.run,ended:!intermediate,exp:loss?18:66,bossDealt:loss?22:972}};
   const before={party,starter,trainDaily:daily,battle:b,weapons,wkeep,wok:true,rank:null};
   // This is the existing final-turn expression, running production resolver and weapon add functions.
   const resolved=retire?{battle:null}:beatQuestTurnResolve(before,ended);
   const wm=!retire&&withWeapon?beatQuestWeaponsAddFromLog(weapons,ended.log.slice(before.battle.log.length)):null;
   const patch=wm&&wm.weapons!==weapons?{...resolved,weapons:wm.weapons,...(wm.ups.length?{wup:{n:1,ups:wm.ups}}:{})}:resolved;
   if(withWeapon&&!retire)a(patch.weapons,'no weapon mastering in actual helper');
   const game={[K.party]:party,[K.weapons]:beatQuestWeaponsForSave(weapons,wkeep),[K.story]:beatQuestStoryNormalize({started:[1,2],cleared:already?[1,ep]:[1]}),[K.daily]:daily,[K.rank]:{fixture:'untouched'},'unrelated-field':false};
   return {game,input:{scope:testScope,ticket:{id:kind+'-r1',runId:'quick-r1',owner:testScope.owner,epoch:testScope.epoch,kind,source:story?ep:'c1_gate',seed:771},before,patch}};
 };
 window.testDurableAcceptancePre=async()=>{
  const originalRaw=rawValues();
  const report={faults:{},gate:[],nonIntents:[],eligibility:{},basePaths:{Story:['party','weapons (optional)','story cleared'],Training:['party','weapons (optional)','daily already spent at begin']}};
  const resume=[];
  for(const kind of ['story','training']){
   const f=fixture(kind);
   for(const fault of ['before','after'].flatMap(t=>['game','authority','result','pending'].map(k=>t+':'+k))){
    const name='fault-'+kind+'-'+fault;await seed(name,f);
    await rejects(on(name,{fault}).commit(f.input),fault);
    eq(await read(name),unchanged(f),'database reopened after rollback '+name);
    eq(await on(name).recover(testScope),[],'no pending after fail');
    eq((await on(name).commit(f.input)).status,'accepted','same encounter retried after rollback');
    (report.faults[kind]||=[]).push(fault);
   }
   const name='success-'+kind;await seed(name,f);
   const after=await on(name).commit(f.input);
   eq(after.status,'accepted','must commit');
   eq(Object.keys(after.result).sort(),['dealt','encounterId','epoch','exp','kind','owner','runId','seed','source','v'],'micro receipt');
   const disk=await read(name);
   eq(disk.game[K.party],f.input.patch.party,'real finish party and bank unchanged');
   eq(disk.game[K.party].members.map(x=>x.exp),kind==='story'?[208,37,81]:[208,103,147],'expected starting and authorized finish XP');
   eq(disk.game[K.weapons],beatQuestWeaponsForSave(f.input.patch.weapons,f.input.before.wkeep),'real mastery result, wkeep retained');
   eq(disk.game[K.daily],f.game[K.daily],'training entry use not duplicated');
   eq(disk.game[K.rank],f.game[K.rank],'rank unchanged');
   eq(disk.game[K.story],kind==='story'?{v:1,started:[1,2],cleared:[1,2]}:f.game[K.story],'story mark exact');
   eq(disk.authority.rev,1,'new generation revision');
   eq(disk.authority.activeEncounter,null,'start binding spent');
   eq((await on(name).commit(f.input)).status,'duplicate','first duplicate');
   eq((await on(name).commit(f.input)).status,'duplicate','second duplicate');
   eq(await read(name),disk,'no duplicate increments');
   await rejects(on(name).commit({...f.input,ticket:{...f.input.ticket,runId:'not-the-first-run'}}),'encounter-id-collision');
   await rejects(on(name).commit({...f.input,ticket:{...f.input.ticket,id:'not-this-id'}}),'stale-result-revision');
   await rejects(on(name).commit({...f.input,scope:{...testScope,rev:1},ticket:{...f.input.ticket,id:'not-this-id'}}),'unregistered-encounter');
   resume.push({name,expected:after.pending,game:disk.game,input:f.input});
   report.eligibility[kind]={finalExp:f.input.patch.party.members.map(x=>x.exp),spent:disk.game[K.daily].used,story:disk.game[K.story].cleared,duplicates:2,atomic:report.faults[kind].length};
   for(const [label,options] of [['defeat',{loss:true}],['mid-run-win',{intermediate:true}],['retire',{retire:true}]]){
    const h=fixture(kind,options);const n=kind+'-'+label;await seed(n,h);
    eq(await on(n).commit(h.input),{status:'not-eligible'},n);
    eq(await read(n),unchanged(h),n+' no writes');
    report.nonIntents.push(n);
   }
  }
  const f=fixture('story');
  const poison={open(){throw Error('storage touched on OFF')}};
  eq(await makeBqDurableResultAcceptance(opt('never',{indexedDB:poison})).commit(f.input),{status:'off'},'flag stays OFF');
  eq(await makeBqDurableResultAcceptance(opt('never',{indexedDB:poison,enabled:()=>true})).recover(testScope),[],'cannot enable without authority');
  report.gate.push('flag OFF and missing authority touch no DB');
  for(const ep of [100,120]){
   const old=fixture('story',{ep,withWeapon:false});const name='unsupported-story-'+ep;await seed(name,old);
   await rejects(on(name).commit(old.input),'story-mark-not-durable');
   eq(await read(name),unchanged(old),'unsupported story no partial values or pending');
  }
  report.gate.push('current story normalizer refuses 100 and 120; no pending');
  const weekly=fixture('story');weekly.input.before.battle.run.story=null;
  eq(await on('no-weekly').commit(weekly.input),{status:'not-eligible'},'weekly no intent');
  const mismatched=fixture('training');await seed('different-daily',mismatched,{...mismatched.game,[K.daily]:{day:'2026-12-20',used:1}});
  await rejects(on('different-daily').commit(mismatched.input),'daily-use-unconfirmed');
  const missing=fixture('story');await seed('unknown-final-field',missing);
  await rejects(on('unknown-final-field').commit({...missing.input,patch:{...missing.input.patch,rank:{}}}),'unexpected-final-write');
  const replay=fixture('story',{already:true,withWeapon:false});await seed('story-replay',replay);
  eq((await on('story-replay').commit(replay.input)).status,'accepted','replay separated by encounter id, old story mark no conflict');
  eq((await read('story-replay')).game[K.story],replay.game[K.story],'old mark remains exact');
  report.nonIntents.push('weekly');
  report.gate.push('training use missing / unexpected persisted field rejected');
  report.eligibility.story.alreadyClearedNewEncounter='accepted without changing clear mark';
  const concurrent=fixture('training');await seed('concurrent',concurrent);
  eq(rawValues(),originalRaw,'candidate did not change localStorage bytes from the baseline after startup');
  return {resume,report,parallel:concurrent.input};
 };
 window.testDurableAcceptanceDuplicate=async input=>(await on('concurrent').commit(input)).status;
 window.testDurableAcceptanceResume=async entries=>{
  const originalRaw=rawValues();
  for(const x of entries){
   for(let i=0;i<2;i++){
    eq(await on(x.name).recover(testScope),[x.expected],'read-only idempotent recovery, reopen');
    eq((await on(x.name).commit(x.input)).status,'duplicate','duplicate after completing page was destroyed');
   }
   eq((await read(x.name)).game,x.game,'recover did not alter durable game');
   await rejects(on(x.name).recover({...testScope,epoch:'e2'}),'authority-changed');
  }
  eq((await on('concurrent').recover(testScope)).length,1,'parallel tabs yielded one recoverable outbox item');
  eq(rawValues(),originalRaw,'recover did not change localStorage bytes after startup');
  return {freshPage:true,expectedEntries:entries.map(x=>x.expected.encounterId),idempotentReadsPerEntry:2,duplicateCallsPerEntry:2,staleAuthorityRejected:true,parallelPending:1};
 };
})();
