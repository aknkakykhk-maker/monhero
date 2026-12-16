#!/usr/bin/env node
// ビートクエスト: 譜面開始時に音が用意できない、開始を断られる、開始で例外、画面を離れる、の区別。
// node tools/audio/beat-quest-audio-start-check.js （Web Audio 実機試験ではない。開始箇所の分岐を検査）
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), vm=require('node:vm');
const src=fs.readFileSync(path.resolve(__dirname,'../../monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
function part(from,to,at=0) {
  const a=src.indexOf(from,at), z=src.indexOf(to,a);
  assert(a>=0&&z>a, '開始時の処理が見つからない: '+from);
  return src.slice(a,z);
}
// 使うのは本体の読み込み直後・開始直前・画面を離れる時の処理。プレイや判定は模擬しない。
const loading=part('const audio=await Audio_.startRhythmTrack(', 'const startBest=normalizeRhythmBestRecord(startBestValue)');
const cleanup=part('const disposeRun=useCallback(', '/* プレイエリアが');
const startAt=src.lastIndexOf('if(!mountedRef.current||generation!==generationRef.current)',src.indexOf('audio.start()',src.indexOf(loading)));
const play=part('if(!mountedRef.current||generation!==generationRef.current)', 'scheduleTick();};',startAt)+'scheduleTick();';
async function run(mode){
  const calls=[],noop=()=>{},tag=x=>()=>calls.push(x);
  let view={status:'loading'};
  const state={runRef:{current:null},startLockRef:{current:true},songIntroRef:{current:null},mountedRef:{current:true},generationRef:{current:1}};
  const handle={
    start(){ calls.push('start'); if(mode==='throw')throw Error('試験: 出力が始められない'); return mode!=='false'; },
    stop:tag('release'),
  };
  const dungeon = mode==='solo' ? null : {quest:{turn:true}};
  const ctx=vm.createContext({
    ...state,dungeon,dungeonRef:{current:dungeon},generation:1,questAtMs:41000,
    Audio_:{startRhythmTrack:async()=>mode==='noHandle'?null:handle},
    song:{songId:'test',bgmTrackId:'test',chunkAudio:true},settings:{bgmVolume:100},
    useCallback:f=>f, setView:f=>{view=typeof f==='function'?f(view):f;},
    setSongIntro:noop, rhythmSongPrepSignal:noop, rhythmSongPlaySignal:on=>{if(on)calls.push('playing');},
    stopFrame:noop, RHYTHM_NOTE_SE_RUNTIME:{holdStopAll:noop}, clearJudgmentTimer:noop, clearAbilityTimer:noop, clearCountdown:noop,
    RHYTHM_GESTURE_RUNTIME:{clear:noop},rhythmFloatingNotesClear:noop, setPressedLanes:noop,
    beatQuestCarryStop:tag('carryStop'),beatQuestCarryFade:tag('carryFade'),BEAT_QUEST_CARRY_FADE_MS:220,
    scheduleTick:tag('tick'),
    prepare(h){
      if(mode==='stale')state.generationRef.current+=1;
      if(mode==='unmount')state.mountedRef.current=false;
      state.startLockRef.current=false;
      state.runRef.current={audio:h,activePointers:new Set()};
      view={status:'playing'};
    },
  });
  await vm.runInContext(cleanup+'\n(async()=>{'+loading+'\nprepare(audio);\n'+play+'})()',ctx);
  const report={mode,calls,status:view.status,failed:!!view.audioStartFailed};
  console.log(JSON.stringify(report));
  if(mode==='noHandle'){
    assert.deepEqual(calls,['carryStop']);assert.equal(view.status,'error');assert(!view.audioStartFailed);
  }else if(mode==='false'||mode==='throw'){
    assert.deepEqual(calls,['start','release','carryStop']);assert.equal(view.status,'error');assert(view.audioStartFailed);
    assert.equal(state.runRef.current,null);assert.equal(state.startLockRef.current,false);
  }else if(mode==='stale'||mode==='unmount'){
    assert.deepEqual(calls,['release']);assert.notEqual(view.status,'error');
  }else if(mode==='solo')assert.deepEqual(calls,['start','playing','tick']);
  else assert.deepEqual(calls,['start','carryFade','playing','tick']);
}
(async()=>{for(const mode of ['noHandle','false','throw','stale','unmount','success','solo'])await run(mode);})()
 .catch(e=>{console.error(e);process.exitCode=1;});
