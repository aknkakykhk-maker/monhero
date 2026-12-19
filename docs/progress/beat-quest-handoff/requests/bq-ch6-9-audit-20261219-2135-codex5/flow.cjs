// 第6〜9章と次章入口の点検。第10章までを手元に適用したリポジトリ直下から node /置き場所/flow.cjs。
// bq-apply-order-20261219-2117-codex3/flow.cjs の試験用保存を使用。敵・味方の体力を変更しない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const log={episodes:[],train:[],reload:[],rewards:[],judgments:0,rests:0};
const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i);
const obj = x=>JSON.parse(JSON.stringify(x));
const read = s=>fs.readFileSync('monster-hero/'+s,'utf8');
const part = s=>read('src/parts/'+s+'.jsx');
const slice = (s,a,b) => {
  const i=s.indexOf(a), j=b ? s.indexOf(b,i+1) : s.length;
  assert(i>=0&&j>i,a+' の範囲');return s.slice(i,j);
};
const defs = (s,names) => names.map(n=>{
  const z=slice(s,'const '+n+' = '), head=z.split('\n',1)[0];
  if(/;\s*(?:\/\/.*)?$/.test(head))return head;
  const m=/^\}\)?;/m.exec(z);assert(m,n);return z.slice(0,m.index+m[0].length);
}).join('\n');
const screen = part('80-screen-rhythm-quest');
const assist = read('data/assistants.js');
const code=[
  defs(read('data/ally-monsters.js'),['HERO_ATK_NAMES']),read('data/assistant-masmon-techs.js'),
  defs(part('32-tactics-units'),['tacticsClamp','TACTICS_TARGET_LOW_HP_BIAS','TACTICS_HATE','MONSTER_TYPES','MONSTER_TYPE_OF','monsterTypeOf','tacticsHateNum','tacticsHateProfile','tacticsHateGainLevel','tacticsHateStartOf','tacticsHateWeightMult']),
  part('39-beat-quest-starter').split('// ── 相棒を選ぶ画面')[0],part('39-beat-quest'),part('39-beat-quest-turn'),part('39-beat-quest-weapon'),part('39-beat-gear-common'),
  slice(assist,'const BEAT_QUEST_STORY_PROLOGUE = ','const EVENT_REPLAYS = '),
  'const memory=['+assist.split('\n').filter(s=>/^\s*\{ id: .bq_ch\d+_ep\d+./.test(s)).join('\n')+'];',
  defs(part('33-rhythm-buddy'),['rhythmBuddyDayKey']),
  slice(screen,'const BEAT_QUEST_TRAIN_DAILY_KEY = ','const beatQuestTrainDailySpend = '),
  defs(screen,['beatQuestTurnRest','beatQuestNoGear','BEAT_QUEST_TIER_DIFF','BEAT_QUEST_RANK_MUL','beatQuestRankScore','beatQuestTrainDailySpend','beatQuestEquipOf','beatQuestRunAdvance','beatQuestTakeDrop','beatQuestSkipDrop','beatQuestTurnClose','beatQuestTurnDone','beatQuestTurnResolve','beatQuestTurnAfter','beatQuestFaceSrc','beatQuestMonName']),
  slice(screen,'const BEAT_QUEST_STORY_KEY = ','const beatQuestWideNow = '),
  slice(screen,'const BEAT_QUEST_TRAIN_SPOTS = ','const useBeatQuestTrainDailyLeft = '),
  slice(screen,'const BEAT_QUEST_MAP_PIC = ','const BeatQuestMapRoad = '),
].join('\n;\n');
const mock=`
const box={};let state;let fault;
const storeGet=async (k,def)=>box[k]===undefined?def:structuredClone(box[k]);
const storeSet=async (k,v)=>{
  if(fault&&k===BEAT_QUEST_STORY_KEY&&v.cleared.includes(fault.n)){
    fault.attempts++;
    if(fault.attempts<=fault.failures){
      if(fault.mode==='throw')throw Error('一時エラー');
      return false;
    }
  }
  box[k]=structuredClone(v);return true;
};
const BEAT_QUEST_STORE={get:()=>state,update:async(f)=>{const patch=f(state);if(!patch)return false;Object.assign(state,patch);return true;}};
const initial=n=>{
  const exp=Array.from({length:n},(_,i)=>beatQuestAdventureBaseExp(i+1)).reduce((a,b)=>a+b,0);
  state={starter:{v:1,pick:'Mocchi',joined:beatQuestStarterMatesOf('Mocchi')},party:beatQuestStarterParty(null,'Mocchi'),wok:true,gear:{items:[]},loadout:{},weapons:{items:[],scores:{},plain:{}},wield:{},wsub:{},codex:{got:{}},best:{best:12345},rank:{best:67890},battle:null,last:null};
  state.party.members.forEach(m=>{m.exp=exp;state.party.bank[m.sp]=exp;});
  state.party=beatQuestNormalizeParty(state.party);
  state.starter=beatQuestNormalizeStarter(state.starter);
  state.gear=beatQuestNormalizeGear(state.gear);
  const tier=6, wield={};
  const items=state.party.members.map(({sp},i)=>{
    const uid='sw'+i+'_0',form=beatQuestWeaponFormsOf(sp)[0];
    wield[sp]=uid;
    const w=beatQuestWeaponMake({uid,sp,form,rarity:'N',tier},()=>0);
    return {...w,plus:Math.floor(beatQuestWeaponPlusMax(tier)/2),star:1};
  });
  Object.assign(state,beatQuestWeaponState({v:1,items,scores:{},plain:{}},wield,{},state.party));
  const arr=Array.from({length:n},(_,i)=>i+1);box[BEAT_QUEST_STORY_KEY]={started:arr,cleared:arr};
  return state.party.members.map(m=>[m.sp,m.exp]);
};
const events=[];
window.mhBeatQuestPlayStory=id=>events.push(id);
Date.now=()=>Date.parse('2026-12-19T10:00:00Z');
Math.random=beatQuestRng(20261219);
({memory, events, initial, get:()=>state,
 chapters:()=>beatQuestStoryChapterList().map(c=>c.chapter), titles:()=>beatQuestStoryChapterList().map(c=>c.title),
 load:beatQuestStoryLoad,start:beatQuestStoryBegin,live:beatQuestLiveStoryOf,id:beatQuestStoryIdOf,closeStory:beatQuestStoryClosed,
 episode:beatQuestStoryEpisode,open:beatQuestStoryOpenNo,chapter:beatQuestStoryCurrentChapter,trial:beatQuestTrialOn,end:async n=>{await beatQuestTurnClose();beatQuestPlayStory(beatQuestStoryIdOf(n,'end'),null);},
 fault:f=>fault=f,
 restId:BEAT_QUEST_REST_ID,rest:beatQuestTurnRest,now:beatQuestTurnNow,pick:beatQuestPickTechFor,act:beatQuestTurnDone,advance:beatQuestRunAdvance,close:beatQuestTurnClose,take:beatQuestTakeDrop,
 weaponCap:BEAT_QUEST_WEAPON_BAG_MAX,gearCap:BEAT_QUEST_GEAR_MAX,skip:beatQuestSkipDrop,weapon:beatQuestIsWeaponDrop,train:beatQuestTrainBegin,spots:BEAT_QUEST_TRAIN_SPOTS,can:beatQuestTrainOpen,levels:beatQuestTrainLevels,left:beatQuestTrainDailyLeft,
 map:beatQuestMapOf,path:beatQuestMapPath,boss:beatQuestStoryBossOf,
 reload:()=>{
   state=JSON.parse(JSON.stringify({...state,battle:null,last:null}));
   state.party=beatQuestNormalizeParty(state.party);
   state.starter=beatQuestNormalizeStarter(state.starter);
   state.gear=beatQuestNormalizeGear(state.gear);
   Object.assign(state,beatQuestWeaponState(state.weapons,state.wield,state.wsub,state.party));
   box[BEAT_QUEST_STORY_KEY]=JSON.parse(JSON.stringify(box[BEAT_QUEST_STORY_KEY]));
 },
 all:on=>window.__mhBeatQuestAllChapters=on,release:BEAT_QUEST_RELEASE,limit:BEAT_QUEST_TRIAL_LAST_CHAPTER
})
`;
const all=vm.runInNewContext(read('data/images/images-ally.js')+'\n'+read('data/ally-monsters.js')+'\nALL_PLAYER_MONSTERS');
const q=vm.runInNewContext(code+'\n'+mock,{console,ALL_PLAYER_MONSTERS:all,setTimeout,clearTimeout,window:{dispatchEvent:()=>{}},Event,structuredClone});
const tick=()=>new Promise(r=>setTimeout(r,1));
const state=q.get,b=()=>state().battle,run=()=>b().run;
const checkProgress = async n=>{
  const p=await q.load();assert.deepEqual(obj(p.cleared),range(1,n));
  assert.equal(new Set(p.started).size,p.started.length);return p;
};
const reload = async (label,n)=>{
  const snap=()=>obj([state().starter,state().party,state().trainDaily,state().gear,state().weapons,state().wield,state().wsub,state().best,state().rank]);
  const saved=snap(),p=obj(await checkProgress(n));
  q.reload();assert.deepEqual(obj(await q.load()),p);assert.deepEqual(snap(),saved);assert.equal(b(),null);
  log.reload.push({label,started:p.started.at(-1),cleared:p.cleared.at(-1)});
};
const watch = async (n,part)=>{
  const id=q.id(n,part);assert.equal(q.events.at(-1),id);
  const live=q.live(id);assert(live.script.length);assert(live.noEnding);
  q.closeStory(id);await tick();return live;
};
async function fight(lose=false){
  for(let k=0;k<90&&!b().over;k++){
    const now=q.now(b());assert(now);
    const id=now.who==='ally'?(lose?q.restId:q.pick(b().members[now.i],1)):null;
    if(id===q.restId){await q.rest();log.rests++;continue;}
    await q.act({judgments:lose?{MISS:20}:{MARVELOUS:20},precise:lose?0:6,fullCombo:!lose,cleared:true},{turn:true,techId:id});
    log.judgments++;
  }
  assert.equal(b().over,lose?'lose':'win');await tick();
}
async function loot(){
  let count=0;
  while(run().drop?.length&&!run().dropTaken){
    const {drop,replayDropIndex:i,seed}=run();
    const room=id=>q.weapon(id)?state().weapons.items.length<q.weaponCap:state().gear.items.length<q.gearCap;
    const pick=drop.find(id=>q.weapon(id)&&room(id))||drop.find(room);
    const nItems=()=>state().gear.items.length+state().weapons.items.length, before=nItems();
    if(!pick){
      assert(drop.every(id=>!room(id)));
      for(const id of drop)assert(!await q.take(id,i,seed),'満杯でも受け取れてしまう');
      assert(await q.skip(i,seed));assert(!await q.skip(i,seed));
      assert.equal(nItems(),before);log.skipped++;
      assert(++count<7);continue;
    }
    assert(await q.take(pick,i,seed),'受け取り '+pick);
    assert.equal(nItems(),before+1);
    assert(!await q.take(pick,i,seed),'同じ戦利品の二重受け取り');
    assert.equal(nItems(),before+1);
    assert(++count<7);
  }
  return count;
}
async function series(n,replay=false){
  const foes=[],exp=state().party.members.map(m=>m.exp), ch=Math.ceil(n/10);
  let rewards=0;
  do{
    const step=run().step;assert.equal(step,foes.length);assert.equal(run().ch,ch);
    assert.equal(b().foe.kind==='boss',replay||step===2);
    foes.push(b().foe.name);assert(foes.length<=3);
    await fight();
    rewards+=await loot();
    if(run().ended)break;
    await q.advance();assert.equal(run().step,step+1);
  }while(true);
  assert.equal(foes.length,replay?1:3);
  assert.equal(foes.at(-1),q.boss(n).name);assert.equal(state().last.won,true);
  assert.equal(state().last.story,n);assert(!state().last.newBest);
  assert(state().last.exp>0);
  assert(state().party.members.every((m,i)=>m.exp===exp[i]+state().last.exp&&state().party.bank[m.sp]===m.exp));
  if(!replay) assert.equal(state().last.exp,Math.round(29*(n+1)*1.25));
  assert.equal(rewards,3);log.rewards.push({n,replay,count:rewards});
  return foes;
}
const openOnly=async (c,n)=>{
  const p=await q.load();assert.equal(q.chapter(p),c);
  const nodes=q.map(c).nodes.filter(x=>x.ep&&q.open(p,x.ep)&&!p.cleared.includes(x.ep));
  assert.deepEqual(obj(nodes.map(x=>x.ep)),[n]);
};
function mapCheck(chapter){
  const first=chapter*10-9,last=chapter*10;
  const map=q.map(chapter),spots=q.spots[chapter];
  assert.equal(map.nodes.length,14);assert.equal(spots.length,4);
  assert.deepEqual(obj(map.nodes.filter(n=>n.ep).map(n=>n.ep)),range(first,last));
  assert.deepEqual(obj(map.nodes.filter(n=>n.train).map(n=>n.train).sort()),obj(spots.map(s=>s.id).sort()));
  const openAt = [first,first+2,first+4,first+6];
  assert.deepEqual(obj(spots.map(s=>s.after)),openAt);
  for(const wide of [false,true]){
    const road=q.path(wide,map.nodes.filter(n=>n.ep));
    assert(!/NaN|undefined|Infinity/.test(road));assert.equal((road.match(/ C/g)||[]).length,9);
    const points=map.nodes.map(n=>wide?[n.wx,n.wy]:[n.x,n.y]);
    assert(points.flat().every(k=>Number.isFinite(k)&&k>0&&k<100));
    assert.equal(new Set(points.map(p=>p.join(','))).size,14);
  }
  return {pic:map.pic,episodes:10,spots:4,connections:9,openAt};
}
async function through(){
  const startAt=51, endAt=90;
  log.members=q.initial(startAt-1);log.maps=[];log.skipped=0;
  log.wield=obj(state().wield);log.initialItems=obj(state().weapons.items);
  assert.equal(Object.keys(log.wield).length,3);
  log.crossings=[];log.checkpoints=[];log.retries=[];
  const items=()=>[...state().weapons.items,...state().gear.items];
  const progressCap=()=>state().best.best===12345&&state().rank.best===67890;
  const startMembers=()=>obj(state().party.members.map(m=>m.sp));
  const members=startMembers();
  for(const n of range(startAt,endAt)){
    const c=Math.ceil(n/10), p=await checkProgress(n-1),i=(n-1)%10+1;
    assert.equal(q.chapter(p),c);assert(q.open(p,n));assert(!q.open(p,n+1));
    if(i===1)log.maps.push({chapter:c,title:q.titles()[c-1],...mapCheck(c)});
    await openOnly(c,n);
    const beforeActions=log.judgments+log.rests,prevItems=obj(items()),prevSkipped=log.skipped;
    const id=q.id(n),e=q.episode(n),mem=q.memory.filter(x=>x.id===id);
    assert.equal(e.no,i);
    assert.equal(id,'bq_ch'+c+'_ep'+i);
    assert.equal(mem.length,1,id);const [m]=mem;
    assert.equal(m.unlockedKey,'beatQuestCh'+c+'Ep'+i+'Seen');
    assert.equal(m.releaseFlag,'beatQuestStory');assert.equal(m.group,'beat_quest');
    assert.equal(q.memory.filter(x=>x.unlockedKey===m.unlockedKey).length,1);
    assert(!await q.start(n,2,true));
    assert(await q.start(n,2));const a=await watch(n,'start');
    assert.equal(run().story,n);assert.equal(run().step,0);assert.equal(run().foes.length,3);
    assert.equal(run().firstClear,true);assert.equal(a.title,m.title);
    assert(a.script.some(line=>line.bandBig&&line.fxText?.includes(e.title)),e.title);
    assert((await q.load()).started.includes(n));
    if(i===1){
      const prev=q.memory.find(x=>x.id===q.id(n-1));
      const notice=prev.script.find(line=>line.fxText?.includes('第'+c+'章')&&line.fxText.includes(q.titles()[c-1]));
      assert(notice,'前章の予告がありません '+n);
      log.crossings.push({from:n-1,to:n,notice:notice.fxText,title:e.title});
    }
    const foes=await series(n);
    await q.end(n);const end=await watch(n,'end');
    assert.equal(end.replayId,id);
    if(i===10)assert(end.script.some(line=>line.fxText?.includes(q.titles()[c])));
    const joined=obj([...a.script,...end.script]);
    assert.deepEqual(joined,obj(m.script));
    assert(!m.script.some(line=>/^</.test(line.bg||'')||/^</.test(line.bgm||'')),'仮の名前が残っている '+n);
    assert.equal(items().length,prevItems.length+3-(log.skipped-prevSkipped));
    const kept=new Map(items().map(item=>[item.uid,item]));assert.equal(kept.size,items().length);
    for(const old of prevItems){
      const now=obj(kept.get(old.uid));
      if(Object.values(log.wield).includes(old.uid)){
        for(const [j,t] of old.techs.entries()){
          const curr=now.techs[j];
          assert.equal(curr.slot,t.slot);
          const stage=x=>x.stage??x.lv??0;
          assert(stage(curr)>stage(t)||(stage(curr)===stage(t)&&curr.mastery>=t.mastery));
        }
        now.techs=old.techs;
      }
      assert.deepEqual(now,old);
    }
    const clear=await checkProgress(n);
    assert.deepEqual(obj(clear.started),range(1,n));
    assert(q.open(clear,n+1));assert(!q.open(clear,n+2));
    assert.deepEqual(startMembers(),members);
    assert(progressCap());
    for(const spot of q.spots[c]){
      assert.equal(q.can(clear,spot),n>=spot.after);
      assert.deepEqual(obj(q.levels(clear,spot)),n>=spot.after?range(spot.lo,spot.hi):[]);
    }
    log.episodes.push({n,title:e.title,foes,turns:log.judgments+log.rests-beforeActions,got:items().length-prevItems.length,exp:state().party.members.map(m=>m.exp),spots:q.spots[c].filter(s=>q.can(clear,s)).length,start:a.script.length,end:end.script.length,memory:m.script.length,id,key:m.unlockedKey});
    {
      await reload('第'+n+'話の終幕後',n);
      await openOnly(Math.ceil((n+1)/10),n+1);
      log.checkpoints.push({n,boss:foes.at(-1),exp:state().party.members.map(m=>m.exp),weapons:state().weapons.items.length-log.initialItems.length,gear:state().gear.items.length,skipped:log.skipped,next:n+1});
    }
  }
  assert.equal(log.episodes.length,40);assert.equal(log.rewards.length,40);
  log.story={episodes:log.episodes.length,battles:log.episodes.length*3,rewardGroups:log.rewards.reduce((v,x)=>v+x.count,0),weapons:state().weapons.items.length-log.initialItems.length,gear:state().gear.items.length,skipped:log.skipped};
  assert.equal(log.skipped,0);assert.equal(log.story.rewardGroups,120);assert.equal(items().length+log.skipped-log.initialItems.length,120);
  log.unchangedRank=progressCap();
  await openOnly(10,91);
  assert(await q.start(91,2));await watch(91,'start');assert.equal(run().story,91);
  log.next={n:91,title:q.episode(91).title,foe:b().foe.name};
  for(const c of range(6,9)){
    const n=c*10;
    q.initial(n-1);
    assert(await q.start(n,2));await watch(n,'start');
    await fight(true);assert(run().ended);await loot();await checkProgress(n-1);
    assert(!q.open(await q.load(),n+1));assert(await q.start(n,2,false,b()));
    assert.equal(run().step,0);assert.equal(run().foes.length,3);
    const foes=await series(n);await q.end(n);await watch(n,'end');
    await checkProgress(n);
    assert(await q.start(n,2,true));assert(run().replayPlan);assert.equal(run().foes.length,1);
    assert.equal(run().firstClear,false);await fight(true);assert(run().ended);
    await loot();await checkProgress(n);
    assert(await q.start(n,2,false,b()));assert.equal(run().foes.length,1);
    const replay=await series(n,true);await q.close();await checkProgress(n);
    log.retries.push({n,foes,replay});
    for(const [i,spot] of q.spots[c].entries()){
      const lv=i%2?spot.hi:spot.lo,target=['weapon','armor','accessory','blade'][i];
      assert(!await q.train(spot,2,spot.lo-1,target));assert(!await q.train(spot,2,spot.hi+1,target));
      assert.equal(q.left(state().trainDaily),5-i);assert(await q.train(spot,2,lv,target));
      assert.equal(run().trainFocus,target);assert.equal(run().foes.length,1);assert.equal(run().ch,c);
      assert.equal(b().foe.name,spot.lord);await fight();assert(run().ended);
      const count=await loot();assert.equal(count,3);
      assert.equal(q.left(state().trainDaily),4-i);log.train.push({c,spot:spot.name,after:spot.after,lv,lo:spot.lo,hi:spot.hi,target,left:4-i,count});
      await q.close();
    }
    await reload('第'+c+'章の修行後',n);assert.equal(q.left(state().trainDaily),1);
    assert(progressCap());
  }
  assert.equal(log.train.length,16);assert.equal(log.retries.length,4);

}
// 結果を閉じる際は終幕を開くだけ。勝利の印を検査側から書き直さない。
async function probeWrites(){
  const rows=[];
  for(const n of [60,70,80,90])for(const mode of ['false','throw'])for(const failures of [0,1,2]){
    q.initial(n-1);
    assert(await q.start(n,2));await watch(n,'start');
    const f={n,mode,failures,attempts:0};
    q.fault(f);await series(n);await q.end(n);await watch(n,'end');q.fault(null);q.reload();
    const p=await q.load();
    assert.equal(p.started.at(-1),n);
    assert.equal(p.cleared.at(-1),f.attempts>failures?n:n-1);
    assert.equal(q.open(p,n+1),f.attempts>failures);
    rows.push({...f,cleared:p.cleared.at(-1),nextOpen:q.open(p,n+1)});
  }
  console.log(JSON.stringify(rows,null,2));
}
async function chapterRun(){
  assert.equal(q.release,false);assert.equal(q.limit,1);q.all(false);q.initial(10);
  assert.equal(q.chapters().length,1);assert.equal(q.episode(11),null);assert(q.trial());
  for(const c of range(2,12))assert(!q.live('bq_ch'+c+'_ep1_start'));log.trial=q.chapters();
  q.all(true);
  const names=['はじまりの草原','港町ミナトーン','宝箱の島','炎の山 ベルカント城','迷いの森','砂の楽市','雷の峠','からくりの町','霧の墓所','夜の城','黒い楽団の本拠','天空の舞台'];
  const extent=10;
  assert.deepEqual(obj(q.chapters()).slice(0,extent),range(1,extent),'前後の章を読み込めません');
  assert.deepEqual(obj(q.titles()).slice(0,extent),names.slice(0,extent));
  if(process.argv.includes('--writes'))return probeWrites();
  await through();console.log(JSON.stringify(log,null,2));
}
chapterRun().catch(e=>{console.error(e.stack.slice(0,1300),log.episodes.length,b()?.over,b()?.foe?.name);process.exitCode=1;});
