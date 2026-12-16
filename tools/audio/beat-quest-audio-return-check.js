#!/usr/bin/env node
// ビートクエスト: 音の準備・開始失敗と、技選択中にページを隠した後の復帰。
// 内容: 本体から抜き出した処理 + 実際のMP3 + ChromiumのWeb Audio。UI全体や実機そのものの試験ではない。
// CHROMIUM=<実行ファイル> node tools/audio/beat-quest-audio-return-check.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.env.BQ_ROOT || path.join(__dirname, '..', '..'));
const read = name => fs.readFileSync(path.join(root, 'monster-hero', name), 'utf-8');
const audio = process.env.BQ_AUDIO ? fs.readFileSync(process.env.BQ_AUDIO, 'utf-8') : read('src/parts/14-audio.jsx');
function section(source,from,to,at=0) {
  const a=source.indexOf(from,at), z=source.indexOf(to,a);
  assert(a>=0&&z>a,'本体の処理が見つからない: '+from);
  return source.slice(a,z);
}
const carry=section(read('src/parts/39-beat-quest-battle.jsx'),'const BEAT_QUEST_CARRY =','const BEAT_QUEST_WARM =');
const chart=read('src/parts/30-rhythm-play.jsx');
const playStart='if(!mountedRef.current||generation!==generationRef.current)';
const loading=section(chart,'const audio=await Audio_.startRhythmTrack(','const startBest=normalizeRhythmBestRecord(startBestValue)');
const cleanup=section(chart,'const disposeRun=useCallback(', '/* プレイエリアが');
const startAt=chart.lastIndexOf(playStart,chart.indexOf('audio.start()',chart.indexOf(loading)));
const play=section(chart,playStart,'scheduleTick();};',startAt)+'scheduleTick();';
const effect=section(read('src/parts/80-screen-rhythm-quest.jsx'),'const song = typeof BEAT_QUEST_CARRY','}, [bgmScene]);');
const visibilityEvents=section(read('src/parts/60-app.jsx'),'const onHidden = () => { Audio_.setPageHidden(true);','return () => {');

const weekly = 'sheriruth', story = 'thunderbolt',scene='senjou_no_shippuu';
const songs = Object.fromEntries([weekly,story,scene].map(id => [id, { id, src: 'audio/bgm-' + id.replace(/_/g,'-') + '.mp3' }]));
for (const s of Object.values(songs)) assert.ok(fs.statSync(path.join(root,'monster-hero',s.src)).size > 100000);
const src = [
  'const BGM_TRACK_BY_ID = ' + JSON.stringify(songs) + ', BGM_TRACK_BY_KEY = {}, RHYTHM_VOLUME_MAX = 200;',
  'const rhythmTouchFixOn = () => false, rhythmAudioOutputLatencyMs = () => 0, RHYTHM_LANE_COUNT = 6;',
  'const RHYTHM_SONGS = Object.keys(BGM_TRACK_BY_ID).map(k=>({songId:k, bgmTrackId:k,artwork:""}));',
  // 入れた区切りと鳴っている出力を数える。効果音(Tone)は使わない。
  audio.replace('let enabled = false;', 'let enabled = true;').replace('return { nvAmbient,', 'return { rebuildForTest:rebuildAudioCtx,ctx:()=>audioCtx,live:()=>({maps:liveLongChunks.size, gains:activeRhythmGains.size,enabled,pageHidden,currentKey,bgmSourceKey,t:audioCtx?.currentTime,state:audioCtx?.state,healOnGesture,actual:[...activeRhythmGains].map(g=>g.node.gain.value),raw:[...activeRhythmGains].map(g=>g.raw), chunks:[...liveLongChunks].map(m=>[...m.keys()])}),nvAmbient,'),
  carry,
  'Object.assign(window,{Audio_,beatQuestCarryFade,beatQuestCarrySong,beatQuestCarryStop,BEAT_QUEST_CARRY,BEAT_QUEST_CARRY_FADE_MS});'
].join('\n');
const {chromium} = require(require.resolve('playwright-core', { paths:[path.join(root,'tools'),root] }));
const origin = 'http://localhost:48521';
const ua = {
  iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  android:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36',
};
async function run(browser, profile, scenario) {
  const page = await browser.newPage({ userAgent:ua[profile] });
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>{
    const url = new URL(r.request().url());
    if (url.origin !== origin) return r.abort();
    if (url.pathname === '/') return r.fulfill({body:'<!doctype html><title>試験</title>',contentType:'text/html'});
    const song = Object.values(songs).find(song=>'/'+song.src===url.pathname);
    return song ? r.fulfill({path:path.join(root,'monster-hero',song.src),contentType:'audio/mpeg'}) : r.abort();
  });
  try {
    await page.goto(origin);
    await page.addScriptTag({content:src});
    assert.deepEqual(errors,[]);

    await page.addScriptTag({content:`
      const bgmScene='minion';
      window.scenes=[];window.visibility=[];
      document.addEventListener('visibilitychange',()=>visibility.push(document.visibilityState));
      const stopAllAuto=()=>{}, resumeAutoAfterVisibleRef={current:null};
      ${visibilityEvents}
      function beatQuestSetBgmScene(k){scenes.push(k);if(k==='carry')Audio_.stopBGM();else Audio_.playBGM('senjou_no_shippuu');}
      window.questEffect=()=>{${effect}};
      window.snap=()=>({ ...Audio_.live(), mb:Audio_.heldAudioMB(), starts:window.calls, scenes:scenes.slice(), visibility:visibility.slice(), hidden:document.hidden, replaced:!!window.oldctx&&oldctx!==Audio_.ctx(), held:!!BEAT_QUEST_CARRY.audio, clock:Math.round(BEAT_QUEST_CARRY.audio?.rawSongTimeMs?.()||window.runRef?.current?.audio?.rawSongTimeMs?.()||0)});
      window.begin=async(mode)=>{
        window.calls=[]; const no=()=>{},useCallback=f=>f;
        const runRef=window.runRef={current:null},startLockRef={current:true},songIntroRef={current:null},mountedRef={current:true},generationRef={current:1},generation=1;
        const dungeon={quest:{turn:true}},dungeonRef={current:dungeon},questAtMs=41000;
        const song={songId:'thunderbolt',bgmTrackId:'thunderbolt',chunkAudio:true},settings={bgmVolume:mode==='zero'?0:100};
        let view={status:'loading'};
        const setView=f=>{view=typeof f==='function'?f(view):f;calls.push(view.audioStartFailed?'start-error':view.status);},setSongIntro=no,rhythmSongPrepSignal=no,rhythmSongPlaySignal=x=>x&&calls.push('playing'),stopFrame=no,RHYTHM_NOTE_SE_RUNTIME={holdStopAll:no},clearJudgmentTimer=no,clearAbilityTimer=no,clearCountdown=no,RHYTHM_GESTURE_RUNTIME={clear:no},rhythmFloatingNotesClear=no,setPressedLanes=no,scheduleTick=()=>calls.push('tick');
        ${cleanup}
        const orig=AudioContext.prototype.decodeAudioData, origStart=AudioBufferSourceNode.prototype.start;
        let reads=0;
        if(mode==='ready')AudioContext.prototype.decodeAudioData=function(a,ok,bad){
          if(a.byteLength>100000 && ++reads>=3){
            calls.push('decode-error');const e=Error('試験: 素材の準備失敗');bad(e);return Promise.reject(e);
          }
          return orig.apply(this,arguments);
        };
        try{
          if(mode==='goneBeforeLoad'){
            // 退場した旧画面は預かりを返し、新画面が別の曲を取った後に旧設定の読み込みが戻る。
            beatQuestCarryStop();
            await Audio_.playBGM('senjou_no_shippuu');
            mountedRef.current=false;
          }
          if(mode.startsWith('cancel')){
            const orig=Audio_.startRhythmTrack;
            Audio_.startRhythmTrack=async(...args)=>{
              const h=await orig(...args);
              if(h)calls.push('stale-handle');
              return h;
            };
            setTimeout(()=>{
              if(mode==='cancelScene')void Audio_.playBGM('senjou_no_shippuu');
              if(mode==='cancelStop')Audio_.stopBGM();
              if(mode==='cancelUnmount')mountedRef.current=false;
              if(mode==='cancelGeneration')generationRef.current++;
            },100);
          }
          ${loading}
          runRef.current={audio,activePointers:new Set()};
          if(mode==='introScene')await Audio_.playBGM('senjou_no_shippuu');
          if(mode==='introStale'){
            generationRef.current++;
            calls.push(audio.start()?'stale-start':'cancelled');
            audio.stop();
            return;
          }
          if(mode==='introFrozen'||mode==='introMuted'){
            // 区間は用意済みだが、演奏開始はまだ。ここにだけ割込みを入れる。
            const ctx=window.oldctx=Audio_.ctx();
            await ctx.suspend();
            Object.defineProperty(ctx,'state',{configurable:true,value:'running'});
            for (const hidden of [true,false]){
              Object.defineProperties(document,{hidden:{configurable:true,value:hidden},visibilityState:{configurable:true,value:hidden?'hidden':'visible'}});
              document.dispatchEvent(new Event('visibilitychange'));
            }
          }
          if(mode==='false'){audio.start=()=>{calls.push('start-false');return false;};}
          if(mode==='throw')AudioBufferSourceNode.prototype.start=function(){calls.push('throw');throw Error('試験: 出力失敗');};
          ${play}
        }finally{AudioContext.prototype.decodeAudioData=orig;AudioBufferSourceNode.prototype.start=origStart;}
      };
    `});
    assert.deepEqual(errors,[]);
    await page.evaluate(async mode=>{
      Audio_.setBgmVolume(mode==='bgm0'?0:80);
      const a=await Audio_.startRhythmTrack('sheriruth',mode==='zero'?0:100,{autoStart:false,chunked:true,atMs:41000});
      if(!a?.start())throw Error('最初の技の開始失敗');
      beatQuestCarrySong(a);
      window.clean=questEffect();
      if(mode.startsWith('cancel')||['mute','mutedHide','mutedPending','mutedFrozen','introMuted'].includes(mode))void Audio_.setEnabled(false);
      if(mode==='bgm0')Audio_.setBgmVolume(0);
    },scenario);
    await page.waitForTimeout(400);
    const obs=()=>page.evaluate(()=>snap()), before=await obs();
    const cancellation=scenario.startsWith('cancel');
    const afterHide=cancellation||['hide','stalled','suspended','early','immediate','frozenClock','mutedHide','earlyPending','earlyBrokenClock','latePending','slowResume','blocked','mutedPending','mutedFrozen'].includes(scenario);
    const rapid=cancellation||['immediate','earlyPending','earlyBrokenClock','slowResume','blocked','mutedPending','mutedFrozen'].includes(scenario);
    if(afterHide){
      const change=async(hidden)=>page.evaluate(v=>{Object.defineProperties(document,{hidden:{configurable:true,value:v},visibilityState:{configurable:true,value:v?'hidden':'visible'}});document.dispatchEvent(new Event('visibilitychange'));},hidden);
      if(!['hide','mutedHide'].includes(scenario))await page.evaluate(async mode=>{
        const ctx=window.oldctx=Audio_.ctx();
        await ctx.suspend();
        if(['frozenClock','earlyBrokenClock','mutedFrozen'].includes(mode))Object.defineProperty(ctx,'state',{configurable:true,value:'running'});
        if(mode.startsWith('cancel')||['earlyPending','latePending','mutedPending'].includes(mode))ctx.resume=()=>new Promise(()=>{});
        if(mode==='slowResume'){
          let pending;
          const resume=ctx.resume.bind(ctx);
          ctx.resume=()=>pending ||= new Promise(resolve=>setTimeout(resolve,630)).then(resume);
        }
        if(mode==='blocked'){
          // 新しい出力の時計も止める。停止が解けた後は同じターンをやり直せること。
          const proto=AudioContext.prototype, previous=Object.getOwnPropertyDescriptor(proto,'currentTime');
          Object.defineProperty(proto,'currentTime',{configurable:true,get:()=>20});
          window.unblock=()=>{if(previous)Object.defineProperty(proto,'currentTime',previous);else delete proto.currentTime;};
        }
        if(['stalled','early','immediate','frozenClock'].includes(mode)){ctx.resume=()=>Promise.reject(Error('試験: OSが復帰させない'));}
      },scenario);
      await change(true);await page.waitForTimeout(500);
      await change(false);await page.waitForTimeout(rapid||scenario==='early'?25:1660);
    }
    const middle=await obs();
    if(afterHide)await page.mouse.click(30,30);
    if(scenario==='mute')await page.evaluate(()=>{void Audio_.setEnabled(true)});
    await page.waitForTimeout(rapid?0:550);
    const returned=await obs();
    await page.evaluate(()=>{if(window.clean)clean();Audio_.stopBGM()});
    let freshScene;
    if(['staleRestore','restoreScene','newScene'].includes(scenario)){
      await page.evaluate(async mode=>{
        beatQuestCarryStop();
        await Audio_.playBGM('senjou_no_shippuu');
        const ctx=window.oldctx=Audio_.ctx(), close=ctx.close.bind(ctx);
        ctx.close=async()=>{await new Promise(resolve=>setTimeout(resolve,180));return close();};
        window.rebuilding=Audio_.rebuildForTest();
        if(mode==='newScene')await Audio_.playBGM('thunderbolt');
      },scenario);
      if(scenario!=='staleRestore'){
        await page.evaluate(()=>window.rebuilding);
        await page.waitForTimeout(550);
        freshScene=await obs();
      }
    }
    const startTurn=(mode)=>page.evaluate(async mode=>{let timer;try{await Promise.race([begin(mode),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('次の演奏を準備できない')),4500)})]);}finally{clearTimeout(timer);}},mode);
    await startTurn(scenario);
    if(scenario==='staleRestore')await page.evaluate(()=>window.rebuilding);
    await page.waitForTimeout(cancellation?1600:460);
    const next=await obs();
    let retry;
    if(['blocked','introFrozen','introMuted'].includes(scenario)){
      if(scenario==='blocked')await page.evaluate(()=>unblock());
      await page.mouse.click(30,30);
      await startTurn('success');
      await page.waitForTimeout(460);
      retry=await obs();
    }
    await page.evaluate(()=>{beatQuestCarryStop();window.runRef?.current?.audio?.stop();Audio_.stopBGM();});
    await page.waitForTimeout(140);
    const end=await obs();
    let nextTap;
    if(scenario==='slowResume'){
      await page.mouse.click(30,30);
      await page.waitForTimeout(450);
      nextTap=await obs();
    }
    const full={profile,scenario,before,middle,returned,freshScene,next,retry,end,nextTap,errors};
    console.log(JSON.stringify(full));
    assert.deepEqual(errors,[]);
    if(scenario==='introStale'){
      // ここだけは画面を離れず、世代だけを偽装する。別の所有者が預けた音を奪ってもいけない。
      assert.equal(next.held,before.held);assert.equal(next.gains,before.gains);
      assert.equal(next.maps,before.maps);assert(next.clock>before.clock);
    }else assert.equal(next.held,false);
    if(scenario==='zero'){
      assert.equal(before.held,false);
      assert.equal(before.gains,0);
      assert.deepEqual(before.scenes,['minion']);
    }else{
      assert.equal(before.held,true);
      assert.equal(before.gains,1);
      assert.equal(before.bgmSourceKey,null);
      assert.deepEqual(before.scenes,['carry']);
    }
    if(scenario==='mute'){assert.deepEqual(before.actual,[0]);assert.deepEqual(returned.actual,[1]);}
    if(scenario==='bgm0')assert.deepEqual(before.actual,[1]);
    if(afterHide){
      assert.deepEqual(middle.visibility,['hidden','visible']);assert(!middle.held);
      assert.deepEqual(middle.scenes,['carry','minion']);
      assert.equal(middle.gains,0);
      if(scenario==='mutedHide')assert.equal(returned.bgmSourceKey,null);
    }
    if(freshScene){
      const wanted=scenario==='newScene'?'thunderbolt':'senjou_no_shippuu';
      assert.equal(freshScene.currentKey,wanted);assert.equal(freshScene.bgmSourceKey,wanted);
    }
    if(cancellation){
      assert(!next.replaced);assert(!next.healOnGesture);
      assert.equal(next.gains,0);assert.equal(next.maps,0);
      assert.equal(next.currentKey,scenario==='cancelScene'?'senjou_no_shippuu':null);
      assert.deepEqual(next.starts,['cancelUnmount','cancelGeneration'].includes(scenario)?[]:['error']);
    }else if(scenario==='goneBeforeLoad'){
      assert.equal(next.currentKey,'senjou_no_shippuu');assert.equal(next.bgmSourceKey,'senjou_no_shippuu');
      assert.deepEqual(next.starts,[]);assert.equal(next.gains,0);
    }else if(scenario==='introStale'){
      assert.deepEqual(next.starts,['cancelled']);
    }else if(scenario==='introScene'){
      assert.deepEqual(next.starts,['start-error']);assert.equal(next.gains,0);
      assert.equal(next.currentKey,'senjou_no_shippuu');assert.equal(next.bgmSourceKey,'senjou_no_shippuu');
    }else if(['ready','false','throw','blocked','introFrozen','introMuted'].includes(scenario)){
      assert.equal(next.gains,0);assert.equal(next.maps,0);
      assert.equal(next.starts.at(-1),['ready','blocked'].includes(scenario)?'error':'start-error');
      assert(!next.starts.includes('tick'));
      if(['blocked','introFrozen','introMuted'].includes(scenario)){
        if(scenario==='introMuted'){assert.deepEqual(retry.actual,[0]);assert(!retry.enabled);}
        assert.deepEqual(retry.starts,['playing','tick']);assert.equal(retry.gains,1);
        assert.equal(retry.state,'running');assert(retry.clock>41100);
      }
      if(scenario==='ready')assert.equal(next.starts.filter(x=>x==='decode-error').length,2);
    }else{
      assert.deepEqual(next.starts,['playing','tick']);assert.equal(next.gains,1);
      assert.equal(next.state,'running');assert(next.clock>41100);
      if(['stalled','immediate','early','frozenClock','earlyPending','earlyBrokenClock','latePending'].includes(scenario))assert(next.replaced);
      if(scenario==='slowResume'){
        assert(!next.replaced);assert(!next.healOnGesture);
        assert(!nextTap.replaced);assert.equal(nextTap.state,'running');
      }
      if(scenario==='staleRestore')assert.equal(next.currentKey,null);
      if(scenario==='mutedPending'||scenario==='mutedFrozen'){
        assert(next.replaced);assert(!next.enabled);assert.deepEqual(next.actual,[0]);
      }
      assert.equal(next.bgmSourceKey,null);
      if(['mutedHide','zero'].includes(scenario))assert.deepEqual(next.actual,[0]);
    }
    assert.equal(end.gains,0);assert.equal(end.maps,0);
    return full;
  }finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/opt/pw-browsers/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
 try{for(const p of (process.env.PROFILES ||'iphone android').split(' ')){
   let tests=(process.env.CASES||'success mute zero bgm0 ready false throw hide suspended stalled early immediate frozenClock mutedHide earlyPending earlyBrokenClock latePending slowResume blocked mutedPending mutedFrozen introFrozen introMuted staleRestore restoreScene newScene cancelScene cancelStop cancelUnmount cancelGeneration introScene introStale goneBeforeLoad').split(' ');
   for(const test of tests)await run(browser,p,test);
 }} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
