// 第10〜12章を合わせたリポジトリ直下から node <この検査の場所>/flow.cjs 10 または 11。
// 第6・9章または第100話以降の読込が未着の場合だけ --isolated を指定。
// 読込元のファイルは変えない。ブラウザーの保存先と通信は使わない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const chapter = Number(process.argv[2]);
assert([10,11].includes(chapter), '第10章か第11章を指定してください');
const isolated = process.argv.includes('--isolated');
const first = chapter*10-9, last = chapter*10;
const log = {chapter, isolated, fixtures:[], conditions:'仮の成績と体力で進みを点検。記録はメモリ上のみ。', episodes:[], train:[], reload:[], rewards:[], judgments:0};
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
let screen = part('80-screen-rhythm-quest');
const assist = read('data/assistants.js');
const sample = range(1,120), save = {started:sample,cleared:sample};
const norm = vm.runInNewContext(defs(screen,['beatQuestStoryNormalize'])+'\nbeatQuestStoryNormalize;');
const probe = obj(norm(save));
log.original = {started:probe.started.at(-1),cleared:probe.cleared.at(-1)};
if(isolated && probe.started.at(-1)===99 && probe.cleared.at(-1)===99) {
  const mark='n >= 1 && n <= 99))].sort((x, y) => x - y);';
  assert.equal(screen.split(mark).length,2);
  screen=screen.replace(mark,mark.replace('99','120'));
  log.fixtures.push('第99話で止まる読込を検査時だけ120話までとした');
} else {
  assert.deepEqual(probe.started,sample,'元の読込で第120話まで開始記録が残りません');
  assert.deepEqual(probe.cleared,sample,'元の読込で第120話までクリア記録が残りません');
}
function draft90(){
  const f='docs/progress/beat-quest-astra-2026-12-12/received/ch9-script-draft_v3.md';
  const body=slice(fs.readFileSync(f,'utf8'),'## 第10話「','## 相談したい所');
  const section=(a,b)=>slice(body,a,b).split('\n').filter(s=>s.startsWith('{')).map(s=>JSON.parse(s));
  const ep={no:10,title:body.match(/^## 第10話「([^」]+)」/)[1],
    card:section('### 題の札','### 始まり'),start:section('### 始まり','### 地図の1行'),
    side:section('### 寄り道','### ボスの前'),boss:section('### ボスの前','### 終わり'),
    end:section('### 終わり','## OUT-章末')};
  const outEnd=section('## OUT-章末');assert(ep.end.length && outEnd.length);
  return {ep,outEnd};
}
const extra=[];
for (const [c,title] of [[6,'砂の楽市'],[9,'霧の墓所']]) {
  if (assist.includes('const BEAT_QUEST_STORY_CH'+c+' = '))continue;
  assert(isolated, '第'+c+'章の取り込み待ち');
  const ch={chapter:c,title,out0:[],outEnd:[],episodes:range(1,10).map(no=>({no,title:'検査用',start:[],boss:[],end:[]}))};
  if(c===9){
    const {ep,outEnd}=draft90();ch.episodes[9]=ep;ch.outEnd=outEnd;
  }
  extra.push('const BEAT_QUEST_STORY_CH'+c+' = '+JSON.stringify(ch)+';');
  log.fixtures.push('第'+c+'章に10話分の仮枠'+(c===9?'。第90話のみ第3稿から読込':''));
}
const code=[
  ...extra, defs(read('data/ally-monsters.js'),['HERO_ATK_NAMES']),read('data/assistant-masmon-techs.js'),
  defs(part('32-tactics-units'),['tacticsClamp','TACTICS_TARGET_LOW_HP_BIAS','TACTICS_HATE','MONSTER_TYPES','MONSTER_TYPE_OF','monsterTypeOf','tacticsHateNum','tacticsHateProfile','tacticsHateGainLevel','tacticsHateStartOf','tacticsHateWeightMult']),
  part('39-beat-quest-starter').split('// ── 相棒を選ぶ画面')[0],part('39-beat-quest'),part('39-beat-quest-turn'),part('39-beat-quest-weapon'),part('39-beat-gear-common'),
  slice(assist,'const BEAT_QUEST_STORY_PROLOGUE = ','const EVENT_REPLAYS = '),
  'const memory=['+assist.split('\n').filter(s=>/^\s*\{ id: .bq_ch\d+_ep\d+./.test(s)).join('\n')+'];',
  defs(part('33-rhythm-buddy'),['rhythmBuddyDayKey']),
  slice(screen,'const BEAT_QUEST_TRAIN_DAILY_KEY = ','const beatQuestTrainDailySpend = '),
  defs(screen,['beatQuestNoGear','BEAT_QUEST_TIER_DIFF','BEAT_QUEST_RANK_MUL','beatQuestRankScore','beatQuestTrainDailySpend','beatQuestEquipOf','beatQuestRunAdvance','beatQuestTakeDrop','beatQuestSkipDrop','beatQuestTurnClose','beatQuestTurnDone','beatQuestTurnResolve','beatQuestTurnAfter','beatQuestFaceSrc','beatQuestMonName']),
  slice(screen,'const BEAT_QUEST_STORY_KEY = ','const beatQuestWideNow = '),
  slice(screen,'const BEAT_QUEST_TRAIN_SPOTS = ','const useBeatQuestTrainDailyLeft = '),
  slice(screen,'const BEAT_QUEST_MAP_PIC = ','const BeatQuestMapRoad = '),
].join('\n;\n');
const mock=`
const box={};let state;
const storeGet=async (k,def)=>box[k]===undefined?def:structuredClone(box[k]);
const storeSet=async (k,v)=>{box[k]=structuredClone(v);return true;};
const BEAT_QUEST_STORE={get:()=>state,update:async(f)=>{const patch=f(state);if(!patch)return false;Object.assign(state,patch);return true;}};
const initial=n=>{
  const exp=Array.from({length:n},(_,i)=>beatQuestAdventureBaseExp(i+1)).reduce((a,b)=>a+b,0);
  state={starter:{v:1,pick:'Mocchi',joined:beatQuestStarterMatesOf('Mocchi')},party:beatQuestStarterParty(null,'Mocchi'),wok:true,gear:{items:[]},loadout:{},weapons:{items:[],scores:{},plain:{}},wield:{},wsub:{},codex:{got:{}},best:{best:12345},rank:{best:67890},battle:null,last:null};
  state.party.members.forEach(m=>{m.exp=exp;state.party.bank[m.sp]=exp;});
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
 episode:beatQuestStoryEpisode,open:beatQuestStoryOpenNo,chapter:beatQuestStoryCurrentChapter,trial:beatQuestTrialOn,storyEnd:beatQuestStoryFinish,
 now:beatQuestTurnNow,pick:beatQuestPickTechFor,act:beatQuestTurnDone,advance:beatQuestRunAdvance,close:beatQuestTurnClose,take:beatQuestTakeDrop,
 weapon:beatQuestIsWeaponDrop,train:beatQuestTrainBegin,spots:BEAT_QUEST_TRAIN_SPOTS,can:beatQuestTrainOpen,levels:beatQuestTrainLevels,left:beatQuestTrainDailyLeft,
 map:beatQuestMapOf,path:beatQuestMapPath,boss:beatQuestStoryBossOf,
 reload:()=>{state=JSON.parse(JSON.stringify({...state,battle:null,last:null}));box[BEAT_QUEST_STORY_KEY]=JSON.parse(JSON.stringify(box[BEAT_QUEST_STORY_KEY]));},
 all:on=>window.__mhBeatQuestAllChapters=on,release:BEAT_QUEST_RELEASE,limit:BEAT_QUEST_TRIAL_LAST_CHAPTER
})
`;
const all=require(path.resolve('tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS;
const q=vm.runInNewContext(code+'\n'+mock,{console,ALL_PLAYER_MONSTERS:all,setTimeout,clearTimeout,window:{dispatchEvent:()=>{}},Event,structuredClone});
const tick=()=>new Promise(r=>setTimeout(r,2));
const state=q.get,b=()=>state().battle,run=()=>b().run;
const checkProgress = async n=>{
  const p=await q.load();assert.deepEqual(obj(p.cleared),range(1,n));
  assert.equal(new Set(p.started).size,p.started.length);return p;
};
const reload = async (label,n)=>{
  const snap=()=>obj([state().starter,state().party,state().trainDaily,state().gear,state().weapons,state().best,state().rank]);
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
    if(lose){b().members.forEach(m=>{if(m.hp>0)m.hp=1;});b().foe.atk=1000;}
    else b().foe.hp=1;
    const id=now.who==='ally'?q.pick(b().members[now.i],.85):null;
    await q.act({judgments:lose?{MISS:20}:{MARVELOUS:20},precise:lose?0:6,fullCombo:!lose,cleared:true},{turn:true,techId:id});
    log.judgments++;
  }
  assert.equal(b().over,lose?'lose':'win');await tick();
}
async function loot(){
  let count=0;
  while(run().drop?.length&&!run().dropTaken){
    const {drop,replayDropIndex:i,seed}=run(),pick=drop.find(q.weapon)||drop[0];
    const nItems=()=>state().gear.items.length+state().weapons.items.length, before=nItems();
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
    await fight();rewards+=await loot();
    if(run().ended)break;
    await q.advance();assert.equal(run().step,step+1);
  }while(true);
  assert.equal(foes.length,replay?1:3);
  assert.equal(foes.at(-1),q.boss(n).name);assert.equal(state().last.won,true);
  assert.equal(state().last.story,n);assert(!state().last.newBest);
  assert(state().party.members.every((m,i)=>m.exp>exp[i]));
  assert.equal(rewards,3);log.rewards.push({n,replay,count:rewards});
  return foes;
}
const openOnly=async (c,n)=>{
  const p=await q.load();assert.equal(q.chapter(p),c);
  const nodes=q.map(c).nodes.filter(x=>x.ep&&q.open(p,x.ep)&&!p.cleared.includes(x.ep));
  assert.deepEqual(obj(nodes.map(x=>x.ep)),[n]);
};
function mapCheck(){
  const map=q.map(chapter),spots=q.spots[chapter];
  assert.equal(map.nodes.length,14);assert.equal(spots.length,4);
  assert.deepEqual(obj(map.nodes.filter(n=>n.ep).map(n=>n.ep)),range(first,last));
  assert.deepEqual(obj(map.nodes.filter(n=>n.train).map(n=>n.train).sort()),obj(spots.map(s=>s.id).sort()));
  assert.deepEqual(obj(spots.map(s=>s.after)),[first,first+2,first+4,first+6]);
  for(const wide of [false,true]){
    const road=q.path(wide,map.nodes.filter(n=>n.ep));
    assert(!/NaN|undefined|Infinity/.test(road));assert.equal((road.match(/ C/g)||[]).length,9);
    const points=map.nodes.map(n=>wide?[n.wx,n.wy]:[n.x,n.y]);
    assert(points.flat().every(k=>Number.isFinite(k)&&k>0&&k<100));
    assert.equal(new Set(points.map(p=>p.join(','))).size,14);
  }
  log.map={pic:map.pic,episodes:10,spots:4,connections:9};
}
// 第10・11章の間で隊を作り直さず、前章の山場から第12章の最初まで連続して進める。
async function through(){
  const startAt=90, endAt=111;
  const track={members:q.initial(startAt-1),checkpoints:[]};
  const before=log.rewards.length;
  for(const n of range(startAt,endAt)){
    const c=Math.ceil(n/10), p=await checkProgress(n-1);
    assert.equal(q.chapter(p),c);assert(q.open(p,n));assert(!q.open(p,n+1));
    const items=()=>[...state().weapons.items,...state().gear.items];
    const previous=obj(items());
    assert(await q.start(n,2));await watch(n,'start');
    const foes=await series(n);
    q.storyEnd(n,true);await tick();const end=await watch(n,'end');
    assert.equal(end.replayId,q.id(n));await q.close();
    assert.equal(items().length,previous.length+3);
    const kept=new Map(items().map(item=>[item.uid,item]));
    for(const old of previous)assert.deepEqual(obj(kept.get(old.uid)),old);
    const clear=await checkProgress(n);
    assert(q.open(clear,n+1));assert(!q.open(clear,n+2));
    if([90,91,99,100,101,109,110,111].includes(n)){
      const snapshot=obj(state().party);q.reload();
      assert.deepEqual(obj(state().party),snapshot);assert.deepEqual(obj(await q.load()),obj(clear));
      track.checkpoints.push({n,boss:foes.at(-1),exp:state().party.members.map(m=>m.exp),items:items().length,next:n+1});
    }
  }
  track.episodes=log.rewards.splice(before).length;
  assert.equal(track.episodes,22);assert.equal(state().gear.items.length+state().weapons.items.length,66);
  track.battles=track.episodes*3;
  assert.equal(state().best.best,12345);assert.equal(state().rank.best,67890);
  return track;
}
async function chapterRun(){
  assert.equal(q.release,false);assert.equal(q.limit,1);q.all(false);q.initial(10);
  assert.equal(q.chapters().length,1);assert.equal(q.episode(11),null);assert(q.trial());
  assert(!q.live('bq_ch'+chapter+'_ep1_start'));log.trial=q.chapters();
  q.all(true);assert.deepEqual(obj(q.chapters()).slice(0,chapter+1),range(1,chapter+1),'前後の章を読み込めません');
  assert.deepEqual(obj(q.titles()).slice(8,chapter+1),['霧の墓所','夜の城','黒い楽団の本拠','天空の舞台'].slice(0,chapter-7));
  mapCheck();const prev=first-1;
  q.initial(prev-1);await checkProgress(prev-1);
  assert(!q.open(await q.load(),first));assert(await q.start(prev,2));
  const a=await watch(prev,'start');const prevFoes=await series(prev);
  q.storyEnd(prev,true);await tick();const z=await watch(prev,'end');await q.close();
  assert(z.script.some(line=>line.fxText?.includes(q.titles()[chapter-1])));
  log.prev={n:prev,title:q.episode(prev).title,foes:prevFoes,start:a.script.length,end:z.script.length};
  await reload('前章の終幕後',prev);await openOnly(chapter,first);
  log.initial=state().party.members.map(m=>[m.sp,m.exp]);
  for(const spot of q.spots[chapter]){
    assert(!q.can(await q.load(),spot));assert(!await q.train(spot,2,spot.lo,'weapon'));
  }
  assert.equal(q.left(state().trainDaily),5);
  for(let n=first;n<=last;n++){
    await checkProgress(n-1);await openOnly(chapter,n);
    const id=q.id(n),e=q.episode(n),mem=q.memory.filter(x=>x.id===id);
    assert.equal(mem.length,1,id);const [m]=mem;
    assert.equal(m.unlockedKey,'beatQuestCh'+chapter+'Ep'+(n-first+1)+'Seen');
    assert.equal(m.releaseFlag,'beatQuestStory');assert.equal(m.group,'beat_quest');
    assert.equal(q.memory.filter(x=>x.unlockedKey===m.unlockedKey).length,1);
    assert(!await q.start(n,2,true));assert(await q.start(n,2));
    const start=await watch(n,'start');
    assert.equal(run().story,n);assert.equal(run().step,0);assert.equal(run().foes.length,3);
    assert.equal(run().firstClear,true);assert.equal(start.title,m.title);
    assert(start.script.some(line=>line.bandBig&&line.fxText?.includes(e.title)),e.title);
    assert((await q.load()).started.includes(n));
    if(n===first+3){
      await fight(true);assert(run().ended);await loot();await checkProgress(n-1);
      assert(!q.open(await q.load(),n+1));assert(await q.start(n,2,false,b()));
      assert.equal(run().step,0);assert.equal(run().foes.length,3);log.lossRetry=n;
    }
    if(n===first+5||n===last){
      const count=q.events.length;
      await reload('第'+n+'話の冒頭後',n-1);
      assert(await q.start(n,2));await tick();assert.equal(q.events.length,count);
      assert.equal(run().step,0);assert.equal(run().story,n);
    }
    const foes=await series(n),p=await checkProgress(n);
    assert(!await q.start(n,2,true,b()),'初回の勝利直後に再戦できる');
    const exp=state().party.members.map(m=>m.exp);
    q.storyEnd(n,true);await tick();const end=await watch(n,'end');assert.equal(end.replayId,id);
    assert.deepEqual(obj([...start.script,...end.script]),obj(m.script));
    assert(!m.script.some(line=>/^</.test(line.bg||'')||/^</.test(line.bgm||'')),'仮の名前が残っている');
    if(n===last)assert(end.script.some(line=>line.fxText?.includes(q.titles()[chapter])));
    const live=q.spots[chapter].filter(x=>q.can(p,x));
    assert.equal(live.length,Math.min(4,Math.floor((n-first)/2)+1));
    for (const spot of q.spots[chapter])assert.deepEqual(obj(q.levels(p,spot)),n>=spot.after?range(spot.lo,spot.hi):[]);
    log.episodes.push({n,title:e.title,foes,exp,spots:live.length,start:start.script.length,end:end.script.length,memory:m.script.length,id,key:m.unlockedKey});
    await q.close();if([first+4,last-1,last].includes(n))await reload('第'+n+'話の終幕後',n);
  }
  await openOnly(chapter+1,last+1);
  assert(await q.start(last,2,true));assert(run().replayPlan);assert.equal(run().foes.length,1);assert.equal(run().firstClear,false);
  await fight(true);assert(run().ended);await loot();await checkProgress(last);
  assert(await q.start(last,2,false,b()));assert.equal(run().foes.length,1);
  log.replay=await series(last,true);await q.close();await checkProgress(last);
  for(const [i,spot] of q.spots[chapter].entries()){
    const lv=i%2?spot.hi:spot.lo, target=['weapon','armor','accessory','blade'][i];
    assert(!await q.train(spot,2,spot.lo-1,target));assert(!await q.train(spot,2,spot.hi+1,target));
    assert.equal(q.left(state().trainDaily),5-i);assert(await q.train(spot,2,lv,target));
    assert.equal(run().trainFocus,target);assert.equal(run().foes.length,1);assert.equal(run().ch,chapter);
    assert.equal(b().foe.name,spot.lord);await fight();assert(run().ended);
    const count=await loot();assert.equal(count,3);
    assert.equal(q.left(state().trainDaily),4-i);log.train.push({spot:spot.name,after:spot.after,lv,lo:spot.lo,hi:spot.hi,target,left:4-i,count});
    await q.close();
  }
  await reload('修行後',last);assert.equal(q.left(state().trainDaily),1);
  const next=last+1;await openOnly(chapter+1,next);assert(!await q.start(next,2,true));
  assert(await q.start(next,2));const na=await watch(next,'start');const nf=await series(next);
  q.storyEnd(next,true);await tick();const nz=await watch(next,'end');await q.close();
  assert.equal(nz.replayId,q.id(next));
  log.next={n:next,title:q.episode(next).title,foes:nf,start:na.script.length,end:nz.script.length};
  await reload('第'+next+'話の終幕後',next);await openOnly(chapter+1,next+1);
  assert.equal(state().best.best,12345);assert.equal(state().rank.best,67890);log.unchangedRank=true;
  log.through=await through();
  console.log(JSON.stringify(log,null,2));
}
chapterRun().catch(e=>{console.error(e.stack.slice(0,1300),log.episodes.length,b()?.over,b()?.foe?.name);process.exitCode=1;});
