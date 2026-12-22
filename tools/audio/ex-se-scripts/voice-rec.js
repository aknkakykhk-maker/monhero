#!/usr/bin/env node
// ロボットに本物のゲームでモンヒロビートを通しで遊ばせ、取れないノーツを探す(2026-09-29・ユーザー判断「1と2を進めて」)。
//
//   python3 tools/serve.py を起動した状態で
//   node tools/mode/rhythm-robot-play.js --song big_bridge_no_shitou --difficulty MASTER
//   node tools/mode/rhythm-robot-play.js --all [--difficulties EXPERT,MASTER] [--parallel 3] [--out <json>]
//   node tools/mode/rhythm-robot-play.js --song only_my_railgun --difficulty EASY \
//       --settings '{"climaxFx":true,"judgmentAtTap":true}' --shots 20000,60000 --shot-dir <dir>
//     --settings … 演奏の設定(mh_rhythm_settings_v1)をこの値で始める(演出を確かめるとき。重いときの自動調整は切る)
//     --release  … HOLD/SLIDEの終わりの扱い。correct(既定・終わりで離す)/late(+130ms)/past(+260ms)/hold(離さない)/early(0.6秒前)
//     --shots    … 曲のその時刻(ms)を過ぎたところで画面を撮る(--shot-dir へ <曲>-<難易度>-<時刻>.png)
//   node tools/mode/rhythm-robot-play.js --song <曲> --difficulty EASY --end-shots <dir> [--best-score 950000] [--viewport 844x390]
//     --end-shots   … 曲が終わったあと、フルコンボ以上のお祝い(--celebrate-times 既定 150,450,800,1400 ms)と結果の画面
//                     (--result-times 既定 250,900,1550,2700 ms)を、その時刻で動きを止めて撮る(<dir>/celebrate-<ms>.png・result-<ms>.png)。
//                     時刻をそろえるため、撮るあいだだけ お祝いの自動の進み(setTimeout)と結果の数え上げの描画の合図(requestAnimationFrame)をつかむ
//     --best-score  … 前の自己ベストをこの点にして始める(既定 1)。結果の「自己ベストまで あと」・越えた瞬間を撮るとき
//     --viewport    … 画面の大きさ(既定 390x844)
//   --rotate             … 曲えらびの「🔄横」を押してから始める(端末は縦のまま絵だけ横)
//   --init-script <js>   … ページを開く前に差し込む台本(ページの中で動く。結果の数え上げを毎コマ記録する時など)
//   --result-script <js> … 結果の画面が出たところで、その台本(module.exports=async(page)=>{})を呼ぶ(案の止め絵)
//   どちらのときも、演出が出たか(盛り上がりの光が点いた時刻・叩いた場所の判定の数・ランクが上がったときの文字)を最後に出す
//
// 【なぜ要るか】
// 譜面を作る道具の中の「押せる」(手のシミュレート)は、ゲームの判定そのものではない。
// 実際のゲームでは、隣のノーツに当たり判定を取られる・長押しの終わりが判定されない・スライドを追い切れない、などが起こりうる。
// そこで本物のゲームをブラウザで動かし、ロボットが「画面に見えたノーツ」を、その時刻ぴったりに本物のタッチ(TouchEvent)で押す。
//   ・押す位置: 判定ラインの高さで、ノーツの横の位置(rhythmNoteVisualSpan・スライドは rhythmSlideExpectedLane)の真ん中
//   ・TAP は押してすぐ離す。FLICK は押して横(向き付き)か上へ払う。HOLD / SLIDE は終わりまで押さえたまま位置を追い、終わりで離す(終点フリックは払う)
//   ・押す時刻はコマの頭(RHYTHM_PERF.songTime が呼ばれた所)。次のコマまでに来るノーツを、8ms 早めまで先取りして押す
// 曲が終わったら、ロボットが押したノーツごとにゲームが付けた判定(note._rhythmFinalJudgment)を集め、MARVELOUS でなかったものを並べる。
// ゲームの自己ベストなどはロボット用のブラウザの中だけ(本物のプレイヤーのデータには触らない)。
'use strict';
const fs=require('fs'),path=require('path');
const {chromium}=require('playwright');

const ROOT='/home/user/monhero';
const arg=(name,fallback=null)=>{const i=process.argv.indexOf(name);return i>=0&&i+1<process.argv.length?process.argv[i+1]:fallback;};
const PAGE_URL=process.env.SMOKE_URL||'http://localhost:8899/monster-hero/index.html';
const DIFFICULTIES=['EASY','NORMAL','HARD','EXPERT','MASTER'];

// ロボット用のブラウザの初期値(はじめての案内を閉じた状態・全曲の全難易度を開けた状態)
const seed=({songIds,settings,bestScore})=>{
  const put=(k,v)=>{localStorage.setItem(k,JSON.stringify(v));};
  if(settings)put('mh_rhythm_settings_v1',{...settings,autoEffectDown:false});
  put('mh_breeder_name','ロボット');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);
  put('mh_rhythm_tutorial_seen_v1',true);
  const best={};for(const id of songIds){best[id]={};for(const d of ['EASY','NORMAL','HARD','EXPERT','MASTER'])best[id][d]={score:bestScore||1,bestScore:bestScore||1,played:true,clear:true,rank:'C',maxCombo:1};}
  put('mh_rhythm_best_v1',best);
};

// ページの中のロボット
const installRobot=()=>{
  const bot=window.__mhRobot={seen:new Map(),live:new Map(),nextId:1,started:0,log:[],song:null};
  const area=()=>document.querySelector('[data-rhythm-play-area]');
  const lineRatio=()=>RHYTHM_JUDGMENT_LINE_Y.ratio||.88;
  const originalType=note=>note._rhythmOriginalType||note.type;
  const pointAt=(note,t)=>{
    const el=area();if(!el)return null;
    const rect=RHYTHM_VIEW_ROTATION.rectOf(el),ratio=lineRatio();
    const visualLane=originalType(note)==='SLIDE'?rhythmSlideExpectedLane(note,t):Number(note.lane)||0;
    const span=rhythmNoteVisualSpan(note,visualLane,ratio,t);
    return {x:rect.left+rect.width*span.center,y:rect.top+rect.height*ratio,el};
  };
  const touchList=()=>[...bot.live.values()].map(entry=>entry.touch);
  const send=(type,entry)=>{
    const el=area();if(!el)return;
    const touches=type==='touchend'?touchList().filter(t=>t!==entry.touch):touchList();
    el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches,targetTouches:touches,changedTouches:[entry.touch]}));
  };
  const makeTouch=(id,p)=>new Touch({identifier:id,target:p.el,clientX:p.x,clientY:p.y,radiusX:8,radiusY:8,force:1});
  const perfSong=RHYTHM_PERF.songTime.bind(RHYTHM_PERF);
  // 演出の記録(盛り上がりの光が点いた・消えた時刻、叩いた場所の判定を出した数、ランクが上がったときの文字)
  const fx=bot.fx={climax:[],tapJudgments:0,rankPops:[],celebrate:null,band:null};
  new MutationObserver(records=>{for(const r of records){const el=r.target.nodeType===1?r.target:r.target.parentElement;if(!el)continue;
    if(!fx.celebrate){const c=document.querySelector('[data-rhythm-celebrate]');if(c)fx.celebrate=(c.innerText||'').replace(/\s+/g,' ').trim().slice(0,40)||'(出た)';}
    if(!fx.band&&r.type==='attributes'&&el.hasAttribute('data-rhythm-fullcombo-band')&&el.dataset.on==='1')fx.band={at:Math.round(bot.song||0),mode:el.dataset.mode,tier:el.dataset.tier,text:(el.textContent||'').trim()};
    if(r.type==='attributes'&&el.hasAttribute('data-rhythm-climax'))fx.climax.push([Math.round(bot.song||0),el.getAttribute('data-on')]);
    else if(r.type==='childList'&&el.tagName==='B'&&el.parentElement&&el.parentElement.hasAttribute('data-rhythm-tap-judgment'))fx.tapJudgments++;
    else if(el.closest&&el.closest('[data-rhythm-rank-pop]'))fx.rankPops.push([Math.round(bot.song||0),el.closest('[data-rhythm-rank-pop]').textContent]);}})
    .observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-on'],childList:true,characterData:true});
  RHYTHM_PERF.songTime=song=>{
    const result=perfSong(song);
    bot.song=song;
    try{
      // 押さえている指を動かす・離す
      for(const [id,entry] of [...bot.live]){
        const note=entry.note;
        if(entry.kind==='tap'&&song>=entry.upAt){send('touchend',entry);bot.live.delete(id);continue;}
        if(entry.kind==='flick'){
          if(!entry.moved&&song>=entry.moveAt){const p=entry.base;entry.touch=makeTouch(id,{...p,x:p.x+entry.dx,y:p.y+entry.dy});send('touchmove',entry);entry.moved=true;}
          else if(entry.moved&&song>=entry.upAt){send('touchend',entry);bot.live.delete(id);}
          continue;
        }
        if(entry.kind==='hold'){
          const end=rhythmReleaseTargetMs(note)||entry.endMs;
          const t=Math.min(song,end);const p=pointAt(note,t);
          if(p&&!entry.flicking){entry.touch=makeTouch(id,p);send('touchmove',entry);}
          // --release: correct=終わりで離す(既定) / late=終わりから+130ms(判定窓の中)で離す / past=+260ms(判定窓を過ぎて)で離す
          //            hold=離さず押しっぱなし / early=0.6秒前に離す。ホールド・スライドの終わりの決まりを確かめる用
          const rel=window.__mhRelease||'correct';
          if(rel==='hold')continue;
          const shift=rel==='late'?130:rel==='past'?260:rel==='early'?-600:0;
          if(song>=end+shift-8){
            if(entry.endFlick&&!entry.flicking){entry.flicking=true;entry.base=p||entry.base;entry.upAt=song+40;entry.touch=makeTouch(id,{...entry.base,x:entry.base.x+entry.dx,y:entry.base.y+entry.dy});send('touchmove',entry);}
            else if(!entry.endFlick||song>=entry.upAt){send('touchend',entry);bot.live.delete(id);}
          }
        }
      }
      // 来たノーツを押す(次のコマまでに来るもの・8ms 早めまで)
      for(const [note,info] of bot.seen){
        if(info.pressed||note.timeMs>song+8)continue;
        info.pressed=true;info.pressSong=song;bot.started++;
        const p=pointAt(note,note.timeMs);if(!p){info.error='位置が出せない';continue;}
        const id=bot.nextId++;
        const type=originalType(note);
        const dir=note.flickDir==='left'?-1:note.flickDir==='right'?1:0;
        const entry={note,touch:makeTouch(id,p),base:p,dx:dir?dir*48:0,dy:dir?-4:-48};
        if(type==='FLICK'){entry.kind='flick';entry.moveAt=song+16;entry.upAt=song+40;}
        else if(type==='HOLD'||type==='SLIDE'){entry.kind='hold';entry.endMs=Number(note.endTimeMs)||note.timeMs;entry.endFlick=note.endFlick===true||note.endFlick===1;}
        else {entry.kind='tap';entry.upAt=song+40;}
        bot.live.set(id,entry);send('touchstart',entry);
      }
    }catch(e){bot.log.push(String(e&&e.stack||e));}
    return result;
  };
  const draw=RHYTHM_CANVAS_RENDERER.drawNote.bind(RHYTHM_CANVAS_RENDERER);
  RHYTHM_CANVAS_RENDERER.drawNote=(note,geo,opts)=>{
    if(note&&!bot.seen.has(note)&&Number.isFinite(note.timeMs))bot.seen.set(note,{pressed:false});
    return draw(note,geo,opts);
  };
};

const collect=()=>{
  const bot=window.__mhRobot;
  const rows=[...bot.seen].map(([note,info])=>({timeMs:note.timeMs,type:note._rhythmOriginalType||note.type,subLane:note.subLane,width:note.subLaneWidth,
    lane:note.lane,flickDir:note.flickDir||'',endFlick:!!note.endFlick,judgment:note._rhythmFinalJudgment||null,delta:note._rhythmDeltaMs,pressed:info.pressed,error:info.error||null}));
  return {rows,log:bot.log.slice(0,5),fx:bot.fx};
};

const RELEASE=arg('--release','correct');
const SETTINGS=arg('--settings',null)?JSON.parse(arg('--settings')):null;
const END_SHOTS=arg('--end-shots',null);
const timesOf=(name,fallback)=>(arg(name,fallback)||'').split(',').map(Number).filter(n=>n>=0);
// 撮るあいだだけ時刻をつかむ仕掛け(ページの中)。__mhHoldTimeouts の間は、その長さの setTimeout をためておく。
// __mhRafNow が数のあいだは、requestAnimationFrame へ渡す時刻をその数にする(結果の数え上げを決めた時刻で止める)
const installEndHooks=holdMs=>{
  const st=window.setTimeout.bind(window),raf=window.requestAnimationFrame.bind(window);
  window.__mhHeld=[];
  window.setTimeout=(fn,ms,...rest)=>{if(window.__mhHoldTimeouts&&ms===holdMs){window.__mhHeld.push(fn);return -1;}return st(fn,ms,...rest);};
  window.requestAnimationFrame=fn=>raf(now=>fn(typeof window.__mhRafNow==='number'?window.__mhRafNow:now));
};
// 中の CSS の動きを止めて、その時刻に合わせる
const freezeAt=({selector,ms})=>{const root=document.querySelector(selector);if(!root)return 0;let n=0;
  for(const a of root.getAnimations({subtree:true})){try{a.pause();a.currentTime=ms;n++;}catch(_){}}return n;};
const SHOTS=(arg('--shots','')||'').split(',').map(Number).filter(n=>n>0).sort((a,b)=>a-b),SHOT_DIR=arg('--shot-dir',null);
const playOne=async(browser,songIds,songId,difficulty)=>{
  const [vw,vh]=(arg('--viewport','390x844')||'390x844').split('x').map(Number);
  const NAME=arg('--name','x'),DEG=arg('--deg','');const ctx=await browser.newContext({viewport:{width:vw||390,height:vh||844},hasTouch:true,isMobile:true,recordVideo:{dir:'/tmp/claude-0/s/714829606722/scratchpad/voice/rec',size:{width:390,height:844}}});const page=await ctx.newPage();const T0=Date.now();
  await page.route(/(game\/30-rhythm-play|game-system\.compiled)\.js/,async r=>{const q=await r.fetch();let t=await q.text();if(DEG==='UP')t=t.replace('run.counts[judgment]++','run.counts["MARVELOUS"]++');else if(DEG)t=t.replace('run.counts[judgment]++',"run.counts[judgment==='MARVELOUS'&&(window.__dn=(window.__dn||0)+1)%9===0?'"+DEG+"':judgment]++");await r.fulfill({response:q,body:t});});
  await page.route(/supabase/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await page.addInitScript(id=>localStorage.setItem('mh_assistant_selected_v1',JSON.stringify(id)),arg('--who','mua'));
  try{
    await page.addInitScript(seed,{songIds,settings:SETTINGS,bestScore:Number(arg('--best-score',1))||1});
    // --init-script <js> … ページを開く前に差し込む台本(ページの中で動く・結果の数え上げを毎コマ記録するときなど・2026-11-24)
    if(arg('--init-script',null))await page.addInitScript({path:path.resolve(arg('--init-script'))});
    const clickText=pattern=>page.evaluate(s=>{const rx=new RegExp(s);const b=[...document.querySelectorAll('button')].find(x=>rx.test((x.innerText||'').replace(/\s+/g,' ').trim()));if(!b)return false;b.click();return true;},pattern);
    await page.goto(PAGE_URL,{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>document.body&&document.body.innerText.includes('TAP TO START'),undefined,{timeout:90000});
    await page.getByRole('button',{name:'TAP TO START'}).click({force:true});
    await page.getByRole('button',{name:'トップ画面へ進む'}).click({timeout:30000});
    await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),undefined,{timeout:40000});
    for(let i=0;i<6;i++){if(!(await clickText('受け取る|閉じる|OK|閉じる')))break;await page.waitForTimeout(250);}
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    // 入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    // モンヒロビートは入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    await page.waitForSelector('[data-rhythm-demo-start]',{timeout:30000});
    for(let i=0;i<5;i++){if(!(await clickText('^確認$|受け取る|閉じる|OK|閉じる')))break;await page.waitForTimeout(300);}
    const picked=await page.evaluate(id=>{const row=document.querySelector(`[data-rhythm-song-row="${id}"]`);if(!row)return false;row.scrollIntoView();row.click();return true;},songId);
    if(!picked)return {songId,difficulty,error:'曲の行が無い '+await page.evaluate(()=>[...document.querySelectorAll('[data-rhythm-song-row]')].map(x=>x.dataset.rhythmSongRow).join(' ').slice(0,900))};
    await page.waitForTimeout(400);
    const diffOk=await page.evaluate(d=>{const b=document.querySelector(`[data-rhythm-difficulty="${d}"]`);if(!b||b.disabled)return false;b.click();return true;},difficulty);
    if(!diffOk)return {songId,difficulty,error:'難易度を選べない'};
    await page.waitForTimeout(300);
    // --rotate … 曲えらびの「🔄横」を押してから始める(端末は縦のまま絵だけ横にする)
    if(process.argv.includes('--rotate')){const rotated=await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^(🔄\s*)?横$/.test((x.innerText||'').replace(/\s+/g,' ').trim()));if(!b)return false;b.click();return true;});
      if(!rotated)return {songId,difficulty,error:'🔄横のボタンが無い'};await page.waitForTimeout(1500);}
    await page.evaluate(m=>{window.__mhRelease=m;},RELEASE);
    await page.evaluate(installRobot);
    await page.evaluate(()=>document.querySelector('[data-rhythm-demo-start]').click());
    await page.waitForSelector('[data-rhythm-play-area]',{timeout:30000});
    // 画面を撮る(曲のその時刻を過ぎたところで)
    if(SHOTS.length&&SHOT_DIR){fs.mkdirSync(SHOT_DIR,{recursive:true});
      for(const at of SHOTS){try{await page.waitForFunction(ms=>(window.__mhRobot&&window.__mhRobot.song||0)>=ms,at,{timeout:8*60*1000,polling:100});
        await page.screenshot({path:path.join(SHOT_DIR,`${songId}-${difficulty}-${at}.png`)});}catch(_){break;}}}
    // --band-shot <png> … 最後のノーツのあとの「FULL COMBO」の帯が出た 0.6秒後を撮る
    const bandShot=arg('--band-shot',null);
    if(bandShot){try{await page.waitForSelector('[data-rhythm-fullcombo-band][data-on="1"]',{state:'attached',timeout:8*60*1000});await page.waitForTimeout(600);await page.screenshot({path:bandShot});}catch(_){}}
    if(END_SHOTS){fs.mkdirSync(END_SHOTS,{recursive:true});
      const CELEBRATE_MS=1800;
      await page.evaluate(installEndHooks,CELEBRATE_MS);
      // ビートランクが上がった知らせ(別の重ね)は、撮るあいだだけ隠す
      await page.addStyleTag({content:'[data-player-rank-up-fx]{display:none!important}'});
      await page.evaluate(()=>{window.__mhHoldTimeouts=true;});
      const got=await page.waitForSelector('[data-rhythm-celebrate],[data-rhythm-result]',{timeout:8*60*1000}).then(()=>true).catch(()=>false);
      if(got&&await page.$('[data-rhythm-celebrate]')){
        const tier=await page.evaluate(()=>document.querySelector('[data-rhythm-celebrate]').dataset.tier);
        for(const ms of timesOf('--celebrate-times','150,450,800,1400')){await page.evaluate(freezeAt,{selector:'[data-rhythm-celebrate]',ms});await page.waitForTimeout(80);
          await page.screenshot({path:path.join(END_SHOTS,`celebrate-${tier}-${ms}.png`)});}
        await page.evaluate(()=>{window.__mhRafNow=1;window.__mhHoldTimeouts=false;const held=window.__mhHeld.splice(0);held.forEach(fn=>fn());});
      }else await page.evaluate(()=>{window.__mhHoldTimeouts=false;});
      // お祝いが出ないとき、結果の数え上げは先に始まっている。そのときは時刻をつかまず、出てからの実際の時間で待って撮る
      const fixed=await page.evaluate(()=>typeof window.__mhRafNow==='number');
      await page.waitForSelector('[data-rhythm-result]',{timeout:30000});
      const shownAt=Date.now();
      for(const ms of timesOf('--result-times','250,900,1550,2700')){
        if(fixed){await page.evaluate(t=>{window.__mhRafNow=t+1;},ms);await page.waitForTimeout(120);}
        else{const wait=ms-(Date.now()-shownAt);if(wait>0)await page.waitForTimeout(wait);}
        await page.evaluate(freezeAt,{selector:'[data-rhythm-result]',ms});await page.waitForTimeout(80);
        await page.screenshot({path:path.join(END_SHOTS,`result-${ms}.png`)});}
      await page.evaluate(()=>{window.__mhRafNow=undefined;});
    }
    // --result-script <js> … 結果の画面が出たら、その台本(module.exports=async(page)=>{})を呼ぶ(案の止め絵を撮るとき・2026-11-24)
    const resultScript=arg('--result-script',null);
    if(resultScript){await page.waitForSelector('[data-rhythm-result]',{timeout:8*60*1000});await require(path.resolve(resultScript))(page);}
    await page.evaluate(()=>{window.__vl=[];const p=RHYTHM_RESULT_VOICE.play;RHYTHM_RESULT_VOICE.play=async(...x)=>{__vl.push([Date.now(),'play',x[0],x[1]]);const r=await p(...x);__vl.push([Date.now(),'出た',JSON.stringify(r)]);return r;};});
    await page.waitForSelector('[data-rhythm-fullcombo-band][data-on="1"]',{state:'attached',timeout:8*60*1000});await page.evaluate(()=>__capStart());
    await page.waitForSelector('[data-rhythm-celebrate]',{timeout:60000});const cel=Date.now();await page.waitForTimeout(5200);
    const caps=await page.evaluate(()=>__capStop()),vl=await page.evaluate(()=>__vl);caps.forEach(([t,b],i)=>fs.writeFileSync(`/tmp/claude-0/s/714829606722/scratchpad/voice/rec/${NAME}-${i}.webm`,Buffer.from(b,'base64')));
    fs.writeFileSync(`/tmp/claude-0/s/714829606722/scratchpad/voice/rec/${NAME}.json`,JSON.stringify({T0,cel,caps:caps.map(c=>c[0]),vl}));const v=page.video();await ctx.close();fs.renameSync(await v.path(),`/tmp/claude-0/s/714829606722/scratchpad/voice/rec/${NAME}.webm`);console.log(NAME,JSON.stringify(vl.map(x=>[x[0]-cel,...x.slice(1)])));process.exit(0);
    // 曲が終わるまで待つ(結果の画面が出る・プレイエリアが消える)
    await page.waitForFunction(()=>!document.querySelector('[data-rhythm-play-area]')||/RESULT|リザルト|もう一度/.test(document.body.innerText),undefined,{timeout:8*60*1000,polling:1000});
    await page.waitForTimeout(500);
    const data=await page.evaluate(collect);
    return {songId,difficulty,...data};
  }catch(e){const text=await page.evaluate(()=>(document.body&&document.body.innerText||'').replace(/\s+/g,' ').slice(0,200)).catch(()=>'');return {songId,difficulty,error:`${String(e.message||e).split('\n')[0]}・画面: ${text}`};}
  finally{await page.close();}
};

const summarize=result=>{
  if(result.error)return `${result.songId} ${result.difficulty}: ✗ ${result.error}`;
  const rows=result.rows||[];
  const bad=rows.filter(r=>r.judgment!=='MARVELOUS');
  const counts={};for(const r of rows)counts[r.judgment||'判定なし']=(counts[r.judgment||'判定なし']||0)+1;
  return `${result.songId} ${result.difficulty}: ${rows.length}ノーツ ${Object.entries(counts).map(([k,v])=>`${k}${v}`).join(' / ')}`
    +(bad.length?`\n    ${bad.slice(0,8).map(r=>`${(r.timeMs/1000).toFixed(2)}s ${r.type}${r.flickDir?`(${r.flickDir})`:''}${r.endFlick?'(終点フリック)':''} 幅${r.width??'-'} → ${r.judgment||'判定なし'}${Number.isFinite(r.delta)?` ${Math.round(r.delta)}ms`:''}`).join('\n    ')}${bad.length>8?`\n    ほか${bad.length-8}個`:''}`:'')
    +(result.fx?`\n    最後のノーツのあとの帯: ${result.fx.band?`${result.fx.band.text}(${result.fx.band.mode}・${(result.fx.band.at/1000).toFixed(1)}s)`:'出ない'} / 曲の終わりのお祝い(FULL COMBO 等): ${result.fx.celebrate||'出ない'}`:'')
    +(result.log&&result.log.length?`\n    ロボットの失敗: ${result.log[0].split('\n')[0]}`:'')
    +(result.fx&&(result.fx.climax.length||result.fx.tapJudgments||result.fx.rankPops.length)?`\n    演出: 盛り上がりの光 ${result.fx.climax.map(([t,on])=>`${(t/1000).toFixed(1)}s${on==='1'?'点':'消'}`).join(' ')||'なし'} / 叩いた場所の判定 ${result.fx.tapJudgments}回 / ランク ${result.fx.rankPops.map(([t,x])=>`${(t/1000).toFixed(1)}s ${x}`).join(' ')||'なし'}`:'');
};

(async()=>{
  const runtimeNotes=require('/home/user/monhero/tools/mode/rhythm-runtime-notes.js');
  const songIds=Object.keys(runtimeNotes.RELEASED_MARKERS);
  const jobs=[];
  if(process.argv.includes('--all')){
    const diffs=(arg('--difficulties','')||DIFFICULTIES.join(',')).split(',').filter(Boolean);
    const only=(arg('--songs','')||'').split(',').filter(Boolean);
    for(const s of (only.length?only:songIds))for(const d of diffs)jobs.push([s,d]);
  }else jobs.push([arg('--song','big_bridge_no_shitou'),arg('--difficulty','MASTER')]);
  const parallel=Math.max(1,Math.min(4,Number(arg('--parallel',1))||1));
  const out=arg('--out',null);
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
  const results=[];
  try{
    let next=0;
    const worker=async()=>{while(next<jobs.length){const [s,d]=jobs[next++];const r=await playOne(browser,songIds,s,d);results.push(r);console.log(summarize(r));
      if(out)fs.writeFileSync(out,JSON.stringify(results,null,1));}};
    await Promise.all(Array.from({length:parallel},worker));
    // 並べて遊ばせると、コマが止まってロボットの押すのが遅れることがある(2026-09-29 の初回: 3本並べて 125譜面中8譜面・
    // 長押しの押し始めが 67〜264ms 遅れた。1本ずつ遊ばせ直すと8譜面とも全部 MARVELOUS)。
    // MARVELOUS でなかった譜面は、最後に1本ずつ遊ばせ直し、その結果で置き換える
    if(parallel>1){
      for(let i=0;i<results.length;i++){
        const r=results[i];
        if(!(r.error||(r.rows||[]).some(x=>x.judgment!=='MARVELOUS')))continue;
        const again=await playOne(browser,songIds,r.songId,r.difficulty);
        console.log(`1本で遊ばせ直し: ${summarize(again)}`);
        results[i]={...again,retried:true};
        if(out)fs.writeFileSync(out,JSON.stringify(results,null,1));
      }
    }
  }finally{await browser.close();}
  const bad=results.filter(r=>r.error||(r.rows||[]).some(x=>x.judgment!=='MARVELOUS'));
  console.log(`\n${results.length}譜面・MARVELOUS でないノーツのある譜面 ${bad.length}`);
})().catch(e=>{console.error(e);process.exit(1);});
