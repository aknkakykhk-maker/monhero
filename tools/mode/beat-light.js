// 演奏中だけを測る。ビルドした手元のファイル以外に通信しない。
// 使い方と集計方法は docs/progress/beat-light/README.md を参照。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {createHash} = require('node:crypto');
const {once} = require('node:events');
const hash = b => createHash('sha256').update(b).digest('hex');
const dist = a => {
  const x = [...a].sort((m,n)=>m-n);
  const at = q => +(x[Math.ceil(x.length*q)-1] || 0).toFixed(3);
  return [at(.5),at(.95),at(1)];
};
const root = path.resolve(__dirname,'../..');
const origin = 'https://beat.test';
async function open(browser, dir, width=390, height=844) {
  const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,
    isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const base = path.resolve(dir,'monster-hero');
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(dir,'.'+decodeURIComponent(url.pathname));
    if (url.origin!==origin || !file.startsWith(base+path.sep) || !fs.existsSync(file) ||
        !fs.statSync(file).isFile() || route.request().method()!=='GET') return route.abort();
    if(/(game-system\.compiled|30-rhythm-play)\.js$/.test(file)){
      // 計測ページ内だけ、既存の読み取り口に演奏中の状態を加える。
      const body=fs.readFileSync(file,'utf8').replace(/rhythmSongMs:\s*\(\)\s*=>\s*\{/, m=>'__mhPerfRun:()=>runRef.current, '+m);
      return route.fulfill({body,contentType:'application/javascript'});
    }
    return route.fulfill({path:file});
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
  const page = await context.newPage();
  const errors=[];
  page.on('pageerror', e=>{errors.push(String(e)); console.error(e.stack?.slice(0,420));});
  page.on('console', m=>{if(process.env.DEBUG_BEAT && m.type()==='error')console.error(m.text().slice(0,160));});
  await page.addInitScript(() => {
    // 読み込み用の画面を描かず、同じ React の根へ演奏だけを置く。
    let react;
    Object.defineProperty(window,'ReactDOM',{configurable:true,get(){return react;},set(r){
      react=r;
      if(!r)return;
      let create;
      Object.defineProperty(r,'createRoot',{configurable:true,get(){return create;},set(fn){
        create=(...args)=>{
          const target=fn(...args);
          window.beatRoot=target;
          return {render(){}};
        };
      }});
    }});
  });
  await page.goto(origin+'/monster-hero/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>!!window.beatRoot,null,{timeout:12000}).catch(async e=>{
    console.log(await page.evaluate(()=>[document.body.innerText.slice(0,320),typeof RhythmTapTest,typeof ReactDOM,typeof RHYTHM_SONGS]));
    throw e;
  });
  return {context,page,errors};
}
// 計時と同時に画像を読み戻すと GPU の待ちが増える。画素は別の実行で比べる。
function probe() {
  const counts = {};
  const surfaces = [];
  const seen = new WeakSet();
  function wrap(proto, name, before) {
    const orig = proto[name];
    if(!orig)return;
    proto[name]=function(...args){
      before.call(this,...args);
      return orig.apply(this,args);
    };
  }
  wrap(HTMLCanvasElement.prototype,'getContext',function(type){
    if(!seen.has(this)){
      if(this.hasAttribute('data-rhythm-stage-gl'))window.beatStageAt=performance.now();
      seen.add(this);surfaces.push([new WeakRef(this),type]);
    }
  });
  for(const [proto,names] of [
    [CanvasRenderingContext2D.prototype,['fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','drawImage','putImageData']],
    ...[WebGLRenderingContext,WebGL2RenderingContext].map(ctor=>[ctor.prototype,['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','clear']])
  ]){
    for(const name of names)wrap(proto,name,()=>{counts[name]=(counts[name]||0)+1;});
  }
  // GL が要求した寸法の合計。実際の GPU 使用量や常駐量ではない。
  const resources={textures:0,deleted:0,emptyTex:0,emptyPx:0,upload:0};
  const gl=WebGLRenderingContext.prototype;
  wrap(gl,'texImage2D',(...a)=>{
    if(a.length===9&&a[8]===null){resources.emptyTex++;resources.emptyPx+=a[3]*a[4];}
    if(a.length===6)resources.upload++;
  });
  wrap(gl,'createTexture',()=>resources.textures++);
  wrap(gl,'deleteTexture',()=>resources.deleted++);
  window.beatResources=()=>({...resources});
  window.beatSizes=()=>surfaces.flatMap(([ref,type])=>{
    const c=ref.deref();
    return c?[[type,c.width,c.height,c.isConnected?1:0]]:[];
  });
  window.beatCounts=()=>({...counts});
}
async function startTrace(cdp, profile) {
  await cdp.send('Performance.enable');
  const events=[];
  const listener=({value})=>{
    for(const e of value)if(['MinorGC','MajorGC','RunTask','FireAnimationFrame'].includes(e.name))events.push(e);
  };
  cdp.on('Tracing.dataCollected',listener);
  if(profile){
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval',{interval:200});
    await cdp.send('Profiler.start');
  }
  await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline'});
  const metrics = async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const m = await metrics();
  return async()=>{
    const n = await metrics();
    const done=once(cdp,'Tracing.tracingComplete');
    await cdp.send('Tracing.end');
    await done;
    cdp.off('Tracing.dataCollected',listener);
    const frame = events.find(e=>e.name==='FireAnimationFrame');
    assert(frame,'演奏のフレームがありません');
    const pauses=events.filter(e=>e.tid===frame.tid && e.pid===frame.pid && /^(Minor|Major)GC$/.test(e.name) && e.ph==='X').map(e=>e.dur/1000);
    const stats={
      taskMs: +((n.TaskDuration-m.TaskDuration)*1000).toFixed(3),
      heapMiB:[m,n].map(v=>+(v.JSHeapUsedSize/1048576).toFixed(3)),
      gc: [pauses.length, +pauses.reduce((a,b)=>a+b,0).toFixed(3),dist(pauses)[2]]
    };
    if(profile){
      const {profile:p}=await cdp.send('Profiler.stop');
      const names={};
      for(const node of p.nodes){
        const name=(node.callFrame.functionName||'匿名')+'@'+(node.callFrame.lineNumber+1);
        if(node.hitCount)names[name]=(names[name]||0)+node.hitCount;
      }
      stats.samples=p.samples.length;
      stats.self=Object.entries(names).sort((a,b)=>b[1]-a[1]).slice(0,80);
    }
    return stats;
  };
}

// rhythm-play-session と同じ高さ補正で既存の指操作を再生する。
async function bot(page) {
    const { installPlayer } = require('../playbot/scenarios/rhythm');
    const { touchInputSource } = require('../playbot/lib/touch-input');
    const aim = 'const p = fingerAt(c, hab, null, now);';
    let src = installPlayer.toString();
    if (!src.includes(aim)) throw new Error('ボットの形が変わっている(空中の高さへの直しを当てられない)');
    src = src.replace(aim, 'const p = (() => { const q = fingerAt(c, hab, null, now); const sh = window.__botSky(n, now); if (!sh || typeof RHYTHM_SKY_LIFT === "undefined") return q; const rr = area.getBoundingClientRect(); return { x: q.x, y: q.y - rr.height * RHYTHM_SKY_LIFT.ratio * sh }; })();');
    // 押さえている間も同じ。前は空中のスライドを床の高さで押さえていて、床のレーンが光って見えた(社長 2026-12-23「押したタイミングが下のレーンのタップ判定から出てない？」)
    const hold = 'const pos = fingerAt(laneOfHold(a.n, now), a.hab, a.drift, now);';
    if (!src.includes(hold)) throw new Error('ボットの形が変わっている(押さえている指の高さの直しを当てられない)');
    src = src.replace(hold, `${hold} { const sh = window.__botSky(a.n, now); if (sh && typeof RHYTHM_SKY_LIFT !== 'undefined') pos.y -= area.getBoundingClientRect().height * RHYTHM_SKY_LIFT.ratio * sh; }`);
    await page.evaluate(() => { window.__botSky = (n, now) => { const note = window.__mhTestHooks.__mhPerfRun().notes[n.index]; return note && rhythmNoteIsSlide(note) && rhythmSlideHasSky(note) ? rhythmSlideSkyAt(note, Math.max(now, note.timeMs)) : Number(n.skyHeight) > 0 ? Number(n.skyHeight) : 0; }; });
    src = src.split('area.getBoundingClientRect()').join('(window.__botRect || (window.__botRect = area.getBoundingClientRect()))');
    src = src.replace('hooks.rhythmNotes ? hooks.rhythmNotes() : null', 'hooks.rhythmNotes ? hooks.rhythmNotes().filter(n => !n.done) : null');
    await page.evaluate(`(${src})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
}

async function mount(page,config) {
  return page.evaluate(async ({id,diff,style,view=false,preset='STANDARD'})=>{
    const song=[...RHYTHM_SONGS,...RHYTHM_PROTO_SONGS].find(s=>s.songId===id);
    if(!song)throw Error('曲を読み込めません '+id);
    let chart;
    for(let retry=0;retry<6;retry++){
      try{chart=song.difficulties[diff];if(chart?.notes?.length)break;}
      catch(e){if(!e?.then)throw e;await e;}
    }
    if(!chart?.notes?.length)throw Error('譜面がありません '+diff);
    const difficulty=RHYTHM_PLAY_DIFFICULTIES.find(d=>d.id===diff);
    const settings=normalizeRhythmSettings({...DEFAULT_RHYTHM_SETTINGS,
      ...RHYTHM_LOOK_PRESETS.find(x=>x.id===preset).values,
      noteDrawMode:'LIGHT',autoEffectDown:false,renderQuality:'HIGH',laneStyle:style,eclipseView:view});
    const durationMs=song.playDurationMs||chart.durationMs;
    const step=window.__mhStep;
    step.on=true;step.now=1e6;step.dateBase=1800000000000;step.song=0;
    const now=()=>step.song;
    Audio_.startRhythmTrack=async()=>({
      durationMs,songTimeMs:now,rawSongTimeMs:now,ended:()=>step.song>=durationMs,
      start(){window.playing=true;return true;},stop(){},pause(){},async resume(){return true;}
    });
    window.beatRoot.render(React.createElement('main',{style:{position:'relative',display:'flex',flexDirection:'column',width:'100vw',height:'100dvh'}},React.createElement(RhythmTapTest,{
      song,difficulty,settings,monsterEntries:[],regularSolo:true,
      onExit(){},onComplete(r){window.beatResult=r;}
    })));
    return {durationMs,count:chart.notes.length,sky:rhythmChartHasSky(chart.notes),
      view:rhythmPlayView({settings,hasSky:rhythmChartHasSky(chart.notes)})};
  },config);
}
async function advance(page,n,dt=1000/60) {
  return page.evaluate(async ([n,dt])=>{
    const a=[];
    for(let i=0;i<n;i++)a.push(await window.__mhStep.frame(dt));
    return a;
  },[n,dt]);
}

// 演奏の時計が同じでも、読み込み中に仮想時刻が進むと背景だけ先に動く。
// 絵と演奏部品が揃うまでは時刻を固定。曲を進める前に、背景にも毎回同じ準備時間を与える。
async function ready(page,dt=500){
  await page.evaluate(async dt=>{
    const v=window.__mhStep,begin=v.now;
    for(let i=0;i<40;i++){
      await v.frame(0);
      await new Promise(v.real.raf);
      if(RHYTHM_CANVAS_RENDERER.ready&&document.querySelector('[data-rhythm-play-area]')&&
         window.__mhTestHooks?.__mhPerfRun?.()?.audio)break;
    }
    if(!RHYTHM_CANVAS_RENDERER.ready)throw Error('演奏画面を開けません');
    await document.fonts.ready;
    await Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})));
    for(let i=0;i<12000/dt&&!window.playing;i++){
      await v.frame(dt);
      v.song=0;
      await new Promise(v.real.raf);
      // 道の出現は CSS の animationend で片付く。仮想のカウントダウンだけを
      // 速めると、片方にだけ出現用の線が残り、同一版同士でも絵が揃わない。
      const intro=document.querySelector('[data-rhythm-counting="1"] [data-rhythm-lane-intro]');
      if(intro){
        const lines=intro.getAnimations({subtree:true}).filter(a=>a.animationName==='mhRhythmLaneIntro');
        if(lines.length){
          await Promise.all(lines.map(a=>a.finished));
          await new Promise(v.real.raf);
          if(intro.isConnected)throw Error('道の出現が完了していません');
        }
      }
    }
    if(!window.playing)throw Error('開始できません '+document.body.innerText.slice(-100));
    v.now=begin+12000;
  },dt);
}

async function prepare(browser,dir,cfg,w,h,extraProbe) {
  const player=await open(browser,dir,w,h);
  const {page,context}=player;
  const cdp=player.cdp=await context.newCDPSession(page);
  await page.evaluate(probe);
  if(extraProbe)await page.evaluate(extraProbe);
  await page.evaluate(require('./lib/rhythm-play-session').STEP_INIT);
  player.info=await mount(page,cfg);
  await ready(page);
  await page.evaluate(ms=>{
    const run=window.__mhTestHooks.__mhPerfRun();
    run.notes.forEach(n=>{if(n.timeMs<ms){n.done=true;n._rhythmCanvasSettled=true;}});
    const idx=run.notes.findIndex(n=>!n.done);
    run._stageNoteIndex=idx<0?run.notes.length:idx;
    window.__mhStep.song=ms;
  },cfg.from-1000);
  await bot(page);
  await advance(page,60);
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})));
    await new Promise(window.__mhStep.real.raf);
  });
  return player;
}

async function measure(player, frames, profile) {
  const {page,cdp}=player;
  const before=await page.evaluate(()=>beatCounts());
  const finish=await startTrace(cdp,profile);
  const raw=await page.evaluate(async n=>{
    const intervals=[],cost=[];
    const V=window.__mhStep;
    let last=await new Promise(V.real.raf);
    for(let i=0;i<n;i++){
      cost.push(await V.frame(1000/60));
      const at=await new Promise(V.real.raf);
      intervals.push(at-last);
      last=at;
    }
    return {intervals,cost,counts:beatCounts(),time:V.song};
  },frames);
  const stats=await finish();
  const draws=Object.fromEntries(Object.entries(raw.counts).map(([k,v])=>[k,v-(before[k]||0)]));
  const surfaces=await page.evaluate(()=>beatSizes());
  const pixels=connected=>surfaces.reduce((s,[,w,h,c])=>s+(connected&&!c?0:w*h),0);
  const result=await page.evaluate(()=>{
    const h=window.__mhTestHooks;
    const run=h.__mhPerfRun();
    return [h.rhythmNoteResults(),h.rhythmTickCounts(),run.counts,run.maxCombo,run.life];
  });
  return {time:Math.round(raw.time),frames,interval:dist(raw.intervals),work:dist(raw.cost),
    draws,attachedPx:pixels(true),livePx:pixels(false),...stats,judgments:hash(JSON.stringify(result))};
}

async function capture(player,out,key){
  const {page}=player;
  await page.evaluate(async()=>{
    const t=window.__mhStep;
    await t.macro();
    await new Promise(t.real.raf);
    // CSS の開始時刻は壁時計に依存するため、写真だけ同じ経過時間にそろえる。
    for(const a of document.getAnimations()){
      a.pause();
      a.currentTime=t.now-1e6;
    }
    await new Promise(t.real.raf);
  });
  const clock=await page.evaluate(()=>{
    const t=window.__mhStep;
    return {intro:!!document.querySelector("[data-rhythm-lane-intro]"),songMs:Math.round(t.song),elapsedMs:Math.round(t.now-1e6),
      stageMs:window.beatStageAt==null?null:Math.round(t.now-window.beatStageAt)};
  });
  const file=path.join(out,key+'.png');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const image=await page.screenshot({path:file,timeout:90000});
  const {data,info}=await require('sharp')(image).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return {clock,px:hash(data),size:[info.width,info.height]};
}
async function lifetime(player){
  const {page,cdp}=player;
  // 強制回収は演奏区間の計時とは混ぜない。参照を握り続ける面だけを調べる。
  await cdp.send('HeapProfiler.collectGarbage');
  const {usedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage');
  return page.evaluate(heap=>{
    const surfaces=beatSizes();
    const live=surfaces.filter(([,w,h])=>w*h>0);
    return {
      ...heap,live:live.length,px:live.reduce((n,[,w,h])=>n+w*h,0),
      gl:live.filter(([t])=>t.includes('webgl')),
      resources:beatResources(),renderer:RHYTHM_CANVAS_RENDERER.ready,
      active:!!document.querySelector('[data-rhythm-play-area]'),
      status:window.__mhTestHooks.__mhPerfRun()?.finished?'終了':'演奏'
    };
  },{heapMiB:+(usedSize/1048576).toFixed(3),backingBytes:backingStorageSize});
}

const songs=[
  {id:'almagest',diff:'HELL',from:33500},
  {id:'sheriruth',diff:'HARD',from:15307},
  {id:'monster_hero',diff:'EASY',from:44000}
];
const views=[
  {style:'ECLIPSE',view:true,preset:'FULL'},
  {style:'ECLIPSE'},
  {style:'ECLIPSE_STILL'},
  {style:'CLASSIC'}
];
const cases=songs.flatMap(s=>views.map(v=>({...s,...v})));
cases.push({...songs[0],from:51584,style:'ECLIPSE',view:true});
const frames=Number(process.env.FRAMES||48);
const rounds=Number(process.env.ROUNDS||5);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function trial(browser,dirs,out,index){
  const cfg=cases[index];
  const players=[];
  try{
    for(const dir of dirs)players.push(await prepare(browser,dir,cfg));
    const info=players[0].info;
    for(const p of players){
      assert.deepEqual(p.info,info);
      assert.equal(await p.page.evaluate(()=>RHYTHM_CANVAS_RENDERER.backend),'webgl');
      await p.cdp.send('HeapProfiler.collectGarbage');
    }
    const initial=await players[0].page.evaluate(()=>beatResources());
    const rows=[];
    for(let i=0;i<rounds;i++){
      const row=[];
      for(const k of players.keys()){
        const n=i%2?players.length-1-k:k;
        const p=players[n];
        await p.page.bringToFront();
        await pause(80);
        const stats=await measure(p,frames,process.env.PROFILE==='1');
        assert.deepEqual(p.errors,[]);
        assert(stats.draws.drawArrays>0);
        row[n]=stats;
      }
      rows.push(row);
      console.error(index,i,row.map(x=>[x.time,x.work,x.draws.drawArrays]));
      assert.equal(row[0].time,row.at(-1).time);
      assert.equal(row[0].judgments,row.at(-1).judgments,'判定差');
    }
    const photos=[];
    for(const [i,p] of players.entries()){
      await p.page.bringToFront();
      photos.push(await capture(p,out,index+'-'+i));
    }
    const data={index,version:browser.version(),cfg,info,initial,rows,photos};
    fs.writeFileSync(path.join(out,index+'.json'),JSON.stringify(data,null,2)+'\n');
    assert.deepEqual(photos[0],photos.at(-1),'画素差 '+index);
  }finally{
    for(const p of players)await p.context.close();
  }
}
async function main() {
  const [out,base,after]=process.argv.slice(2);
  assert(out&&base,'出力先・基準のルート・比較先のルートを指定');
  fs.mkdirSync(out,{recursive:true});
  const dirs=[base,after].filter(Boolean).map(d=>path.resolve(d));
  const browser=await launch();
  try {
    const ids=process.env.CASES?process.env.CASES.split(',').map(Number):cases.map((_,i)=>i);
    for(const i of ids)await trial(browser,dirs,out,i);
  } finally {await browser.close();}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});

function launch(){
  return chromium.launch({
    executablePath:process.env.CHROMIUM||undefined,
    args:['--disable-gpu-compositing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking',
          '--host-resolver-rules=MAP * ~NOTFOUND','--enable-precise-memory-info']
  });
}
module.exports={open,ready,prepare,mount,probe,advance,bot,capture,lifetime,launch,hash};
