'use strict';
// Run against source at the base named in README. Refuse drift at any edited anchor.
const fs=require('fs'),path=require('path');
const [src,out]=process.argv.slice(2);const f=n=>path.join(src,'monster-hero/src/parts',n);
let s=fs.readFileSync(f('80-screen-rhythm-quest.jsx'),'utf8'),app=fs.readFileSync(f('60-app.jsx'),'utf8');
function rep(str,old,next,count=1){if(str.split(old).length-1!==count)throw Error('anchor drift: '+old);return str.split(old).join(next);}
const core=fs.readFileSync(path.join(__dirname,'adapter.js'),'utf8');
s=rep(s,"const BEAT_QUEST_STORE = (() => {",core+`
const BEAT_QUEST_ENCOUNTER_INTENT_ENABLED = false;
// Reserved port, no real-wallet or live-Quick implementation until the independent safety gates pass.
const BEAT_QUEST_ENCOUNTER_PORT = { host: null };
const BQ_ENCOUNTER = makeBqEncounterBoundary({enabled:()=>BEAT_QUEST_ENCOUNTER_INTENT_ENABLED,
  provider:()=>BEAT_QUEST_ENCOUNTER_PORT.host,nextId:()=>globalThis.crypto.randomUUID()});
const bqEncounterTurnUpdate=fn=>BEAT_QUEST_ENCOUNTER_INTENT_ENABLED
  ? BQ_ENCOUNTER.observeUpdate(f=>BEAT_QUEST_STORE.update(f),fn) : BEAT_QUEST_STORE.update(fn);
const BEAT_QUEST_STORE = (() => {`);
s=rep(s,"  const boss = beatQuestStoryBossOf(no); if (!boss) return false;","  const stamp = BQ_ENCOUNTER.stamp();\n  const boss = beatQuestStoryBossOf(no); if (!boss) return false;");
s=rep(s,"  const go = (direct = false) => BEAT_QUEST_STORE.update((s) => {","  const go = (direct = false) => BQ_ENCOUNTER.begin(stamp,'story',fn=>BEAT_QUEST_STORE.update(fn),(s) => {");
s=rep(s,"  const p = await beatQuestStoryLoad();\n  if (!beatQuestTrainLevels(p, spot).includes(lv))","  const stamp = BQ_ENCOUNTER.stamp();\n  const p = await beatQuestStoryLoad();\n  if (!beatQuestTrainLevels(p, spot).includes(lv))");
s=rep(s,"  const focus = beatQuestTrainFocusKey(target);\n  return BEAT_QUEST_STORE.update((s) => {","  const focus = beatQuestTrainFocusKey(target);\n  return BQ_ENCOUNTER.begin(stamp,'training',fn=>BEAT_QUEST_STORE.update(fn),(s) => {");
for(const [a,b] of [['beatQuestTurnRest','beatQuestTurnIdle'],['beatQuestTurnIdle','beatQuestSetTechs'],['beatQuestTurnDone','beatQuestTurnResolve']]){
  const start=s.indexOf('const '+a+' ='),end=s.indexOf('const '+b+' =',start);
  const part=s.slice(start,end);
  s=s.slice(0,start)+rep(part,'await BEAT_QUEST_STORE.update((s) => {','await bqEncounterTurnUpdate((s) => {')+s.slice(end);
}
// Only the exact result produced by a successfully committed turn may complete the story intent.
// Capture the turn's battle and result identity before the async story-clear write; reject a stale result.
s=rep(s,"    if (result) void BEAT_QUEST_STORE.update((s) => s.last === result\n      ? { last: { ...result, storySaving: false, storySaveFailed: !saved } } : null);",`    if (result) {
      let committedBattle=null;
      void BEAT_QUEST_STORE.update((s) => {
        if(s.last!==result)return null;
        committedBattle=s.battle;
        return {last:{...result,storySaving:false,storySaveFailed:!saved}};
      }).then(ok=>{if(BEAT_QUEST_ENCOUNTER_INTENT_ENABLED){
        if(ok===true)BQ_ENCOUNTER.confirmed(committedBattle,result,!!saved);
        else BQ_ENCOUNTER.rejectedStory(result);
      }});
    }`);
s=rep(s,"const beatQuestTurnClose = () => BEAT_QUEST_STORE.update(() => ({ battle: null }));","const beatQuestTurnClose = () => { if (BEAT_QUEST_ENCOUNTER_INTENT_ENABLED) BQ_ENCOUNTER.forget(true); return BEAT_QUEST_STORE.update(() => ({ battle: null })); };");
s=rep(s,"const BeatQuestScreenMain = ({ onBack, onPlay }) => {","const BeatQuestScreenMain = ({ onBack, onPlay }) => {\n  React.useLayoutEffect(()=>()=>{if(BEAT_QUEST_ENCOUNTER_INTENT_ENABLED)BQ_ENCOUNTER.forget(false);},[]);");
s=rep(s,"  const back = () => { if (firstMode &&", "  const back = () => { if(BEAT_QUEST_ENCOUNTER_INTENT_ENABLED)BQ_ENCOUNTER.forget(true); if (firstMode &&");
// A single pinned legacy callback. Register *before* enqueue, including its exception path.
// This counter is NOT completeness evidence: React WAVE_RESULT/defeat/mission descendants still need a host lease.
const timer="setTimeout(()=>{setDefeatFx(null); if(runGenerationRef.current!==defeatGeneration)return; advanceRunStage('WAVE_RESULT');},battleMs(defeatFxOn?1600:500));";
app=rep(app,timer,`const onWaveResult=()=>{setDefeatFx(null); if(runGenerationRef.current!==defeatGeneration)return; advanceRunStage('WAVE_RESULT');};
    const delay=battleMs(defeatFxOn?1600:500);
    if(typeof BEAT_QUEST_ENCOUNTER_INTENT_ENABLED!=='undefined' && BEAT_QUEST_ENCOUNTER_INTENT_ENABLED && isQuickMode(runMode) && autoRepeatRef.current && BEAT_QUEST_ENCOUNTER_PORT.host?.trackWaveTimer){
      const ticket=BEAT_QUEST_ENCOUNTER_PORT.host.trackWaveTimer(defeatGeneration);
      try { setTimeout(()=>{try{onWaveResult();}finally{ticket.release();}},delay); }
      catch(error){ticket.release();throw error;}
    }else setTimeout(onWaveResult,delay);`);
app=rep(app,"if (stopStrayGameState(next)) return; gameStateNowRef.current = next;","if (stopStrayGameState(next)) return; if (typeof BEAT_QUEST_ENCOUNTER_INTENT_ENABLED!=='undefined' && BEAT_QUEST_ENCOUNTER_INTENT_ENABLED) BQ_ENCOUNTER.route(gameStateNowRef.current,next); gameStateNowRef.current = next;");
app=rep(app,"setRhythmPlay({song,difficulty,from:'quest',dungeon:config});setGameState('RHYTHM_PLAY');","setRhythmPlay({song,difficulty,from:'quest',dungeon:config});if (typeof BEAT_QUEST_ENCOUNTER_INTENT_ENABLED!=='undefined' && BEAT_QUEST_ENCOUNTER_INTENT_ENABLED && config?.quest?.turn) BQ_ENCOUNTER.chart();setGameState('RHYTHM_PLAY');");
for(const [n,x] of [['80-screen-rhythm-quest.jsx',s],['60-app.jsx',app]]){const p=path.join(out,'monster-hero/src/parts',n);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,x);}

