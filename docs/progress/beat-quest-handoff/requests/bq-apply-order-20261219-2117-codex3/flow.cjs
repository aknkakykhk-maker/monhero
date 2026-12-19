// 全章を合わせたリポジトリ直下で node <この検査の場所>/flow.cjs 6 または 9 または all。
// 第99話上限の未修正時だけ、all に --isolated を足して読込をメモリ内で補う。
// 第6・9章の単独検査は元の読込を使う。ブラウザーの保存と通信は使わず、編集元への書き込みも行わない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const chapter = process.argv[2]==='all' ? 0 : Number(process.argv[2]);
assert(['6','9','all'].includes(process.argv[2]), '6、9、all のいずれかを指定してください');
const isolated = process.argv.includes('--isolated');
assert(!chapter||!isolated, '第6・9章の検査には、仮対応は不要です');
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
const norm = vm.runInNewContext(defs(screen,screen.includes('const BEAT_QUEST_STORY_NO_MAX = ')?['BEAT_QUEST_STORY_NO_MAX','beatQuestStoryNormalize']:['beatQuestStoryNormalize'])+'\nbeatQuestStoryNormalize;');
const probe = obj(norm(save));
log.original = {started:probe.started.at(-1),cleared:probe.cleared.at(-1)};
if(chapter){
  const needed=range(1,last+1);
  assert.deepEqual(probe.started.slice(0,last+1),needed);assert.deepEqual(probe.cleared.slice(0,last+1),needed);
} else if(isolated && probe.started.at(-1)===99 && probe.cleared.at(-1)===99) {
  const mark='n >= 1 && n <= 99))].sort((x, y) => x - y);';
  assert.equal(screen.split(mark).length,2);
  screen=screen.replace(mark,mark.replace('99','120'));
  log.fixtures.push('第99話で止まる読込を検査時だけ120話までとした');
} else if(!process.argv.includes('--probe')) {
  assert.deepEqual(probe.started,sample,'元の読込で第120話まで開始記録が残りません');
  assert.deepEqual(probe.cleared,sample,'元の読込で第120話までクリア記録が残りません');
}
const code=[
  defs(read('data/ally-monsters.js'),['HERO_ATK_NAMES']),read('data/assistant-masmon-techs.js'),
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
 weaponCap:BEAT_QUEST_WEAPON_BAG_MAX,gearCap:BEAT_QUEST_GEAR_MAX,skip:beatQuestSkipDrop,weapon:beatQuestIsWeaponDrop,train:beatQuestTrainBegin,spots:BEAT_QUEST_TRAIN_SPOTS,can:beatQuestTrainOpen,levels:beatQuestTrainLevels,left:beatQuestTrainDailyLeft,
 map:beatQuestMapOf,path:beatQuestMapPath,boss:beatQuestStoryBossOf,
 reload:()=>{state=JSON.parse(JSON.stringify({...state,battle:null,last:null}));box[BEAT_QUEST_STORY_KEY]=JSON.parse(JSON.stringify(box[BEAT_QUEST_STORY_KEY]));},
 all:on=>window.__mhBeatQuestAllChapters=on,release:BEAT_QUEST_RELEASE,limit:BEAT_QUEST_TRIAL_LAST_CHAPTER
})
`;
const all=require(path.resolve('tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS;
const q=vm.runInNewContext(code+'\n'+mock,{console,ALL_PLAYER_MONSTERS:all,setTimeout,clearTimeout,window:{dispatchEvent:()=>{}},Event,structuredClone});
const tick=()=>new Promise(r=>setTimeout(r,1));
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
    const {drop,replayDropIndex:i,seed}=run();
    const room=id=>q.weapon(id)?state().weapons.items.length<q.weaponCap:state().gear.items.length<q.gearCap;
    const pick=drop.find(id=>q.weapon(id)&&room(id))||drop.find(room);
    const nItems=()=>state().gear.items.length+state().weapons.items.length, before=nItems();
    if(!pick){
      assert(!chapter);assert(drop.every(id=>!room(id)));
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
    if(n===120&&b().foe.kind==='boss'){
      const phases=[];
      for(const phase of [0,1,2]){
        assert.equal(b().foe.phase,phase);assert.equal(b().foe.name,'ムー');
        phases.push({phase,name:b().foe.name,look:b().foe.look,gained:run().gained,choices:run().drop.length});
        if(phase===2){assert(run().ended);assert(run().gained>0);break;}
        assert.equal(run().nextPhase,phase+1);assert.equal(run().step,step);
        assert.equal(run().drop.length,0);assert.equal(run().gained,0);
        assert(!run().ended);assert(!(await q.load()).cleared.includes(120)||replay);
        await q.advance();assert.equal(run().step,step);await fight();
      }
      assert.deepEqual(phases.map(v=>v.look),['BqMoo','BqAwakeMoo','BqFadingMoo']);log.phases.push({replay,phases});
    }
    rewards+=await loot();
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
function mapCheck(chapter){
  const first=chapter*10-9,last=chapter*10;
  const map=q.map(chapter),spots=q.spots[chapter];
  assert.equal(map.nodes.length,14);assert.equal(spots.length,4);
  assert.deepEqual(obj(map.nodes.filter(n=>n.ep).map(n=>n.ep)),range(first,last));
  assert.deepEqual(obj(map.nodes.filter(n=>n.train).map(n=>n.train).sort()),obj(spots.map(s=>s.id).sort()));
  const openAt = chapter===3 ? [21,22,25,26] : chapter===4 ? [31,33,35,38] : [first,first+2,first+4,first+6];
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
// 旧版の第99話上限が実際の進行に与える影響を、処理を変えずに再現する。
async function boundaryProbe(){
  q.initial(99);
  await checkProgress(99);await openOnly(10,100);
  assert(await q.start(100,2));
  await watch(100,'start');const foes=await series(100);
  q.storyEnd(100,true);await tick();const end=await watch(100,'end');await q.close();
  assert.equal(end.replayId,q.id(100));q.reload();
  const p=await q.load(), record={
    title:q.episode(100).title,foes,lastStarted:p.started.at(-1),lastCleared:p.cleared.at(-1),
    canGoTo101:q.open(p,101),chapter:q.chapter(p),earned:state().weapons.items.length+state().gear.items.length
  };
  const capped=log.original.cleared===99;
  assert.equal(record.lastCleared,capped?99:100);assert.equal(record.lastStarted,capped?99:100);
  assert.equal(record.canGoTo101,!capped);assert.equal(record.chapter,capped?10:11);assert.equal(record.earned,3);
  console.log(JSON.stringify(record,null,2));
}
// 第21〜120話は同じ隊。クリア後の再戦と修行は、章ごとに分けて追加検査する。
async function through(){
  if(process.argv.includes('--probe')){assert(!isolated);return boundaryProbe();}
  const startAt=21, endAt=120;
  log.members=q.initial(startAt-1);log.maps=[];log.phases=[];log.skipped=0;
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
    const prevItems=obj(items()),prevSkipped=log.skipped;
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
    q.storyEnd(n,true);await tick();const end=await watch(n,'end');
    assert.equal(end.replayId,id);
    const joined=obj([...a.script,...end.script]);
    if(n===120){
      const phases=obj(e.battle);assert.equal(phases.length,14);
      assert.equal(m.script.length,joined.length+phases.length);
      assert.deepEqual(obj(m.script.slice(0,a.script.length)),obj(a.script));
      assert.deepEqual(obj(m.script.slice(-end.script.length)),obj(end.script));
      const inserted=obj(m.script.slice(a.script.length,-end.script.length));
      assert.deepEqual(inserted.map(s=>s.t||s.fxText),phases.map(s=>s.t||s.fxText));
    }else assert.deepEqual(joined,obj(m.script));
    assert(!m.script.some(line=>/^</.test(line.bg||'')||/^</.test(line.bgm||'')),'仮の名前が残っている '+n);
    await q.close();
    assert.equal(items().length,prevItems.length+3-(log.skipped-prevSkipped));
    const kept=new Map(items().map(item=>[item.uid,item]));assert.equal(kept.size,items().length);
    for(const old of prevItems)assert.deepEqual(obj(kept.get(old.uid)),old);
    const clear=await checkProgress(n);
    assert.deepEqual(obj(clear.started),range(1,n));
    if(n<120){assert(q.open(clear,n+1));assert(!q.open(clear,n+2));}
    else{assert.equal(q.chapter(clear),12);assert.equal(q.episode(121),null);assert.equal(q.id(121),'');}
    assert.deepEqual(startMembers(),members);
    assert(progressCap());
    for(const spot of q.spots[c]){
      assert.equal(q.can(clear,spot),n>=spot.after);
      assert.deepEqual(obj(q.levels(clear,spot)),n>=spot.after?range(spot.lo,spot.hi):[]);
    }
    log.episodes.push({n,title:e.title,foes,exp:state().party.members.map(m=>m.exp),spots:q.spots[c].filter(s=>q.can(clear,s)).length,start:a.script.length,end:end.script.length,memory:m.script.length,id,key:m.unlockedKey});
    if(i===1||i===10||n===99){
      await reload('第'+n+'話の終幕後',n);
      log.checkpoints.push({n,boss:foes.at(-1),exp:state().party.members.map(m=>m.exp),weapons:state().weapons.items.length,gear:state().gear.items.length,skipped:log.skipped,next:n<120?n+1:null});
    }
  }
  assert.equal(log.episodes.length,100);assert.equal(log.rewards.length,100);
  log.story={episodes:log.episodes.length,battles:log.episodes.length*3,rewardGroups:log.rewards.reduce((v,x)=>v+x.count,0),weapons:state().weapons.items.length,gear:state().gear.items.length,skipped:log.skipped};
  assert.equal(log.story.rewardGroups,300);assert.equal(items().length+log.skipped,300);
  log.unchangedRank=progressCap();
  for(const c of range(3,12)){
    const n=c*10;
    q.initial(n-1);
    assert(await q.start(n,2));await watch(n,'start');
    await fight(true);assert(run().ended);await loot();await checkProgress(n-1);
    assert(!q.open(await q.load(),n+1));assert(await q.start(n,2,false,b()));
    assert.equal(run().step,0);assert.equal(run().foes.length,3);
    const foes=await series(n);q.storyEnd(n,true);await tick();await watch(n,'end');
    await q.close();await checkProgress(n);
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
  assert.equal(log.train.length,40);assert.equal(log.retries.length,10);
  assert.equal(log.phases.length,3);
}
async function chapterRun(){
  assert.equal(q.release,false);assert.equal(q.limit,1);q.all(false);q.initial(10);
  assert.equal(q.chapters().length,1);assert.equal(q.episode(11),null);assert(q.trial());
  for(const c of range(2,12))assert(!q.live('bq_ch'+c+'_ep1_start'));log.trial=q.chapters();
  q.all(true);
  const names=['はじまりの草原','港町ミナトーン','宝箱の島','炎の山 ベルカント城','迷いの森','砂の楽市','雷の峠','からくりの町','霧の墓所','夜の城','黒い楽団の本拠','天空の舞台'];
  const extent=chapter?chapter+1:12;
  assert.deepEqual(obj(q.chapters()).slice(0,extent),range(1,extent),'前後の章を読み込めません');
  assert.deepEqual(obj(q.titles()).slice(0,extent),names.slice(0,extent));
  if(!chapter){await through();if(process.argv.includes('--probe'))return;console.log(JSON.stringify(log,null,2));return;}
  log.map=mapCheck(chapter);const prev=first-1;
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
  console.log(JSON.stringify(log,null,2));
}
chapterRun().catch(e=>{console.error(e.stack.slice(0,1300),log.episodes.length,b()?.over,b()?.foe?.name);process.exitCode=1;});
