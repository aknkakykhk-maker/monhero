#!/usr/bin/env node
// 音ゲーの区間再生(14-audio.jsx)を実際の Web Audio で動かす。
// ビートクエストで技を続けて鳴らす時の重なり、再生準備失敗時の解放、閉じた後の先読みを検査。
// node tools/audio/beat-quest-audio-life-check.js 本体は一時ページの中。セーブ・送信・公開フラグを触らない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.env.BQ_ROOT || path.join(__dirname, '..', '..'));
const read = name => fs.readFileSync(path.join(root, 'monster-hero', name), 'utf-8');
const audio = process.env.BQ_AUDIO ? fs.readFileSync(process.env.BQ_AUDIO, 'utf-8') : read('src/parts/14-audio.jsx');
const battle = read('src/parts/39-beat-quest-battle.jsx');
const carry = battle.slice(battle.indexOf('const BEAT_QUEST_CARRY ='), battle.indexOf('const BEAT_QUEST_WARM ='));
const chapter = read('src/parts/39-beat-quest-turn.jsx');
const table = read('data/assistant-masmon-techs.js');
const weekly = 'sheriruth', story = 'thunderbolt';
const songs = Object.fromEntries([weekly,story].map(id => [id, { id, src: 'audio/bgm-' + id + '.mp3' }]));
for (const s of Object.values(songs)) assert.ok(fs.statSync(path.join(root,'monster-hero',s.src)).size > 100000);
const src = [
  'const BGM_TRACK_BY_ID = ' + JSON.stringify(songs) + ', BGM_TRACK_BY_KEY = {}, RHYTHM_VOLUME_MAX = 200;',
  'const rhythmTouchFixOn = () => false, rhythmAudioOutputLatencyMs = () => 0, RHYTHM_LANE_COUNT = 6;',
  'const RHYTHM_SONGS = Object.keys(BGM_TRACK_BY_ID).map(k=>({songId:k, bgmTrackId:k,artwork:""}));',
  // 入れた区切りと鳴っている出力を数える。効果音(Tone)は使わない。
  audio.replace('let enabled = false;', 'let enabled = true;').replace('return { nvAmbient,', 'return { live:()=>({maps:liveLongChunks.size, gains:activeRhythmGains.size, chunks:[...liveLongChunks].map(m=>[...m.keys()])}),nvAmbient,'),
  carry, table, chapter,
  'Object.assign(window,{Audio_,beatQuestCarryFade,beatQuestCarrySong,beatQuestCarryStop,beatQuestTechSong,ASSISTANT_MASMON_TECHS,BEAT_QUEST_CARRY_FADE_MS});'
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
    const out=await page.evaluate(async ({scenario,weekly,story})=>{
      const sleep = ms => new Promise(r=>setTimeout(r,ms));
      const wait = async pred => { const start = performance.now(); while(!pred()){ if (performance.now()-start>4000) throw Error('音の準備が終わらない'); await sleep(12); } };
      const proto=AudioContext.prototype, decode=proto.decodeAudioData;
      let big=0, fails=0, bytes=0, pending=0, heldDecode, waiting=false;
      proto.decodeAudioData=function(data,success,error) {
        if(data.byteLength>100000){
          const index = ++big;
          if (scenario==='tail' && index%3!==1 || scenario==='offset' && index>=3 || scenario==='head') {
            fails++;const e=new Error('試験: 読み込み失敗');error(e);return Promise.reject(e);
          }
          if(scenario==='late' && index===4){
            waiting=true;
            return new Promise((resolve,reject)=>{heldDecode=()=>decode.call(this,data).then(b=>{success(b);resolve(b);},e=>{error(e);reject(e);});});
          }
        }
        pending++;
        return decode.call(this,data).then(b=>{pending--;bytes+=b.length*b.numberOfChannels*4;success(b);return b;}, e=>{pending--;error(e);throw e;});
      };
      const snap=()=>({mb:Audio_.heldAudioMB(), ...Audio_.live(), big, fails, sumMB:Math.round(bytes/1048576)});
      const at = async (id,offset)=>Audio_.startRhythmTrack(id,100,{autoStart:false,chunked:true,atMs:offset});
      const starts=[],acts=[];
      if(scenario==='seq'){
        for(const id of [weekly,story]) {
          for(const s of ['Mocchi','Tiger','Pixie','Mocchi','Tiger','Pixie']){
            const tech = ASSISTANT_MASMON_TECHS.species[s][0];
            const t = beatQuestTechSong(tech,{songId:id},2,false,'HARD');
            const h = await at(t.song.bgmTrackId,t.atMs);
            const ok = !!h&&h.start();
            beatQuestCarryFade(BEAT_QUEST_CARRY_FADE_MS);
            await sleep(60);await wait(()=>!pending);
            const mid=snap();
            const clock = h?.rawSongTimeMs();
            await sleep(248);
            if(!ok || !(clock>=t.atMs && clock<=t.atMs+2000) || !(h.rawSongTimeMs()>clock)) throw Error('区間の時計が進んでいない '+JSON.stringify({id,offset:t.atMs,clock,mid}));
            beatQuestCarrySong(h);
            acts.push({id,s,ms:t.atMs, mid, after:snap()});
          }
          beatQuestCarryStop();
          if(Audio_.heldAudioMB()!==0) throw Error('前の遠征の音が残っている');
        }
      } else if (scenario==='repeat') {
        // 1曲の同じ区間に2度入る。音の中身だけを共有し、時計も音量も別々にする。
        const a = await at(weekly,41000);
        if (!a?.start() || !a.canCarry() || !beatQuestCarrySong(a)) throw Error('前の技の音を預けられない');
        await sleep(280); await wait(()=>!pending);
        const first=snap(), b=await at(weekly,41000);
        if (!b?.start() || !b.canCarry()) throw Error('次の技を鳴らせない');
        await sleep(60); await wait(()=>!pending);
        const mid=snap(), shared=b.info().chunked.reused||0;
        if (!shared || mid.mb>first.mb+1 || mid.gains!==2 || !(a.rawSongTimeMs()>b.rawSongTimeMs()+100)) throw Error('時計が共通か、前の音を解き直した '+JSON.stringify({first,mid,shared}));
        const t=b.rawSongTimeMs();
        beatQuestCarryFade(BEAT_QUEST_CARRY_FADE_MS);
        await sleep(BEAT_QUEST_CARRY_FADE_MS+100);
        const after=snap();
        if (a.canCarry() || !b.canCarry() || !b.started() || after.gains!==1 || after.maps!==1 || !(b.rawSongTimeMs()>t)) throw Error('前の音を消したとき次の技が変わった');
        acts.push({first,mid,shared,after});
        b.stop();
        const silent=await Audio_.startRhythmTrack(weekly,0,{autoStart:false,chunked:true,atMs:41000});
        if(!silent?.start() || silent.canCarry())throw Error('音量0の曲を預けようとしている');
        silent.stop();await wait(()=>!pending);
      } else if(scenario==='late') {
        const h=await at(weekly,41000);if(!h?.start())throw Error('音が始まらない');
        await wait(()=>waiting);h.stop();heldDecode();await sleep(350);acts.push({released:h.info().chunked.held});
      } else if(scenario==='bgm'){
        Audio_.setBgmVolume(50);
        window.__mhTestLongBgmFromSec=1e6;
        for (let i=0;i<2;i++){
          let end=false;
          Audio_.setBgmOnce(weekly,{onEnd:()=>{end=true;}});
          await Audio_.playBGM(weekly);
          await wait(()=>end);acts.push(snap());
        }
      } else if (scenario==='retry') {
        const h=await at(weekly,41000);if(!h?.start())throw Error('音が始まらない');
        await sleep(110); h.pause();
        if(!await h.resume()||!await h.seek(22000)||!await h.restart())throw Error('再開・移動・頭からが失敗');
        await sleep(150); if(!(h.rawSongTimeMs()>0&&h.rawSongTimeMs()<2000)) throw Error('頭へ戻れない');
        h.stop();await wait(()=>!pending);
      } else {
        for(let i=0;i<(scenario==='offset'?1:3);i++){
          const h=await at(weekly,41000);
          starts.push(h?{started:h.start(),clock:h.rawSongTimeMs(),info:h.info().chunked.held}:null);
          if(h)h.stop();
          acts.push(snap());
        }
      }
      return {scenario,starts,acts,end:snap()};
    },{scenario,weekly,story});
    assert.deepEqual(errors,[]);
    return {profile,...out};
  } finally {await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/opt/pw-browsers/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
  const results=[];
  try {
    for(const profile of (process.env.UA || 'iphone,android').split(',')){
      for(const test of (process.env.CASES || 'seq,head,tail,offset,late,bgm,retry,repeat').split(',')){
        const r=await run(browser,profile,test);results.push(r);
        console.log(JSON.stringify(r));
      }
    }
  } finally {await browser.close();}
  for(const r of results){
    assert.equal(r.end.gains,0,r.scenario+' 音の出口');
    assert.equal(r.end.maps,0,r.scenario+' 区切りの置き場');
    assert.equal(r.end.mb,0,r.scenario+' 解いた音');
    if(['head','tail','offset'].includes(r.scenario)){
      assert.ok(r.end.fails>0&&r.starts.every(h=>h===null), r.scenario+' 失敗を通知');
    } else if (r.scenario==='late') {
      assert.equal(r.acts[0].released,0,'止めた後に区切りを戻さない');
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
