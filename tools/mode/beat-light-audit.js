#!/usr/bin/env node
// 演奏の変更を、計測側とは別に調べる。画素は RGBA 全点、入力・判定・点は全件の完全一致を要求する。
// 初打の 50 ms 前から 2400 ms。曲の時計は仮想、演奏部品とプレビューのポインターは実コード。
// アプリ全体の起動・保存・実音・端末の速度は対象外。アニメーションの撮影位置を曲時刻に固定する。
// taskMs 等はその区間の CDP の合計をコマ数で割った値。elapsedPerFrameMs は読み戻し込みの実経過。
// allocatedBytes は背景に要求した RGBA 領域の延べバイト数であり、常駐量や最大使用量とは異なる。
// 実行例（前後両方のルートで node tools/build.js を実行しておく）
// node tools/mode/beat-light-audit.js --base ../before --after . --out ../audit
// 単独で赤も確かめる。--damage pixel と --damage judge はそれぞれ終了値 1 が正しい。
// --width 390 --repeat 1 を足すと動作確認だけを短く行える。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {parseArgs}=require('node:util');
const {chromium}=require('playwright'),babel=require('@babel/core'),sharp=require('sharp');
const {values:args}=parseArgs({options:{base:{type:'string'},after:{type:'string',default:'.'},out:{type:'string'},repeat:{type:'string',default:'5'},browser:{type:'string'},damage:{type:'string'},width:{type:'string'}}});
assert.ok(args.base&&args.out,'--base に変更前のルート、--out に保存先を指定');
assert.ok([undefined,'pixel','judge'].includes(args.damage),'--damage は pixel 又は judge');
const repeat=Number(args.repeat);
assert.ok(Number.isInteger(repeat)&&repeat>0,'--repeat は正の整数');
const base=path.resolve(args.base),after=path.resolve(args.after),out=path.resolve(args.out);
fs.mkdirSync(out,{recursive:true});
const digest=data=>createHash('sha256').update(data).digest('hex');
const html=`<!doctype html><html lang=ja><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=tailwind.css>
<script src=vendor/react.production.min.js></script><script src=vendor/react-dom.production.min.js></script>
<script src=data/rhythm-lane-svg.js></script><script src=data/rhythm-geometry-calibration.js></script><script src=data/rhythm-result-replay-remount.js></script><script src=data/rhythm-lyrics.js></script><script src=data/rhythm-mode.js></script>
<script>
const homeRefreshOn=()=>false;
const JA_LABEL_STYLE={},JA_WRAP_STYLE={},jaWrap=s=>s,storeGet=async (key,fallback)=>fallback;
const {useState,useRef,useEffect,useCallback,useLayoutEffect,useMemo}=React;
const Audio_={startRhythmTrack:async()=>({start(){window.startedAt=performance.now();},stop(){},durationMs:250000,ended:()=>false,songTimeMs:()=>window.startedAt==null?0:performance.now()-window.startedAt})};
</script><script src=sources.js></script>
</head><body><div id=root style="position:relative;display:flex;flex-direction:column;height:100dvh;width:100vw"></div></body></html>`;
const origin='https://audit.test';
async function prepare(browser,root,body,{width,height}){
  const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},isMobile:true,hasTouch:true});
  // 本番の CSS はアプリ全体を起動せずに当てる。
  const styles=fs.readFileSync(path.join(root,'tools','site-source.html'),'utf8').match(/<style\b[^>]*>[\s\S]*?<\/style>/g);
  assert.ok(styles?.length,'画面のスタイルを取得できません');
  const source=html.replace('</head>',()=>styles.join('\n')+'</head>');
  const dir=fs.realpathSync(path.join(root,'monster-hero'));
  // 前後で同じ素材を共有できる。許した 3 フォルダ内の実在する通常ファイルと CSS のみを配る。
  const folders=new Map(['vendor','images','data'].map(folder=>[folder,fs.realpathSync(path.join(dir,folder))]));
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin||route.request().method()!=='GET')return route.abort();
    const file=decodeURIComponent(u.pathname.slice(1));
    if(file==='')return route.fulfill({contentType:'text/html',body:source});
    if(file==='sources.js')return route.fulfill({contentType:'application/javascript',body});
    if(file==='tailwind.css')return route.fulfill({path:path.join(dir,file)});
    const [key,...rest]=file.split('/'),folder=folders.get(key);
    if(!folder)return route.abort();
    const name=path.resolve(folder,...rest);
    if(!name.startsWith(folder+path.sep)||!fs.existsSync(name)||!fs.realpathSync(name).startsWith(folder+path.sep)||!fs.statSync(name).isFile())return route.abort();
    return route.fulfill({path:name});
  });
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(300000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(watchStage);
  await page.clock.install({time:new Date('2026-12-27T00:00:00Z')});
  await page.goto(origin+'/');
  await page.clock.pauseAt(new Date('2026-12-27T00:01:00Z'));
  assert.deepEqual(errors,[],'準備中の例外');
  return {page,context,errors};
}
// ゲーム本体の起動や保存には依存しない。譜面と演奏部品はビルド済みの表・編集元から改めて読む。
function compile(root,negative=false){
  const read=name=>fs.readFileSync(path.join(root,'monster-hero','src','parts',name+'.jsx'),'utf8');
  const parts=['13-bgm-and-rhythm-settings','28-rhythm-shared','29-rhythm-screens',
    '30-rhythm-hit-light','30-rhythm-hud-look','30-rhythm-light-pen','30-rhythm-play',
    '30-rhythm-preview-hands','30-rhythm-result-voice','30-rhythm-scene-light','30-rhythm-stage-canvas'];
  const flags=read('17-release-changelog-login-missions').match(/^const RHYTHM_(?:CANVAS_NOTES_PUBLIC|HUD_LOOK|LIGHT|SCENE_LIGHT)_RELEASE\s*=\s*(?:true|false);/gm);
  assert.equal(flags?.length,4,'描画の印を読めません');
  const songName=read('20-market-notices-help').match(/const rhythmSongFullName = [^;]+;/);
  assert.ok(songName,'曲名を取得できません');
  let source=songName[0]+'\n'+parts.map(name=>read(name).split('const pandoraBossBgmForBattle =')[0]).join('\n');
  const style=read('70-bootstrap').split('createAnimationStyle();')[0]+'createAnimationStyle();';
  if(negative){
    // この試行の文字列だけ最初の成功を MISS にする。譜面、入力と、作業ツリーは一切書き換えない。
    const marker='const bareRaw=judgment;';
    assert.equal(source.split(marker).length,2,'判定の負例を挿せない');
    source=source.replace(marker,"if(!window.mutated&&judgment!=='MISS'){window.mutated=true;judgment='MISS';}"+marker);
  }
  const hell=read('17-release-changelog-login-missions').match(/^\s*rhythmHell:\s*(true|false),/m);
  assert.ok(hell,'HELL の印を読めません');
  const header=flags.join('\n')+'\nconst RELEASE_FLAGS={rhythmCanvasNotes:RHYTHM_CANVAS_NOTES_PUBLIC_RELEASE,rhythmHell:'+hell[1]+'};\n';
  return babel.transformSync(header+source+'\n'+style,{presets:[require('@babel/preset-react')],compact:true,babelrc:false,configFile:false}).code;
}
// 本物の WebGL 呼び出しの前後を記録する。解放済みの物を検査側で抱えないよう、弱参照で追う。
function watchStage() {
  const made={}, removed={}, ids=new WeakSet();
  let draws=0, uploads=0, allocations=0, allocatedBytes=0, lost=0;
  const isStage=gl=>gl.canvas.hasAttribute('data-rhythm-stage-gl');
  const observe=(method, callback)=>{
    const proto=WebGLRenderingContext.prototype, real=proto[method];
    proto[method]=function(...args){
      const result=real.apply(this,args);
      if(isStage(this))callback(args,result);
      return result;
    };
  };
  for(const type of ['Shader','Program','Buffer','Texture','Framebuffer']){
    observe('create'+type,(_,object)=>{
      if(object){ids.add(object);made[type]=(made[type]||0)+1;}
    });
    observe('delete'+type,([object])=>{
      if(ids.delete(object))removed[type]=(removed[type]||0)+1;
    });
  }
  observe('drawArrays',()=>draws++);
  observe('texImage2D',args=>{
    if(args.length===6&&args[5]?.width>1)uploads++;
    if(args.length===9&&args[8]===null){allocations++;allocatedBytes+=args[3]*args[4]*4;}
  });
  document.addEventListener('webglcontextlost',event=>{if(event.target?.hasAttribute('data-rhythm-stage-gl'))lost++;},true);
  window.stageAudit=()=>({made,removed,draws,uploads,allocations,allocatedBytes,lost});
}
// 読み取り口の保存と検証。判定済みの個数だけでなく、譜面、押した瞬間、長押し、全判定と点を比べる。
function readTrace(){
  const h=window.__mhTestHooks,notes=h.rhythmNotes(),results=h.rhythmNoteResults();
  const judged=results.filter(n=>n.done&&n.judgment);
  const counts={};
  for(const n of judged)counts[n.judgment]=(counts[n.judgment]||0)+1;
  return {
    chart:notes,actions:window.inputAudit,
    time:h.rhythmSongMs(),results,counts,ticks:h.rhythmTickCounts(),
    frames:RHYTHM_PLAY_WATCH.frames,stage:window.stageAudit(),
    area:[...document.querySelectorAll('[data-rhythm-play-area] canvas')].map(c=>[c.width,c.height]),
    backend:document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend,
  };
}
function compare(a,b,{input=true}={}){
  assert.deepEqual(a.chart,b.chart,'譜面・時刻が不一致');
  if(input)assert.deepEqual(a.actions,b.actions,'入力が不一致');
  assert.deepEqual(a.results,b.results,'判定が不一致');
  assert.deepEqual(a.ticks,b.ticks,'得点・コンボが不一致');
  assert.deepEqual(a.area,b.area,'面の大きさが不一致');
  assert.equal(a.backend,b.backend,'描画方式が不一致');
  assert.equal(a.frames,b.frames,'演奏コマ数が不一致');
  assert.equal(a.time,b.time,'曲の時計が不一致');
}
function pixels(a,b){
  assert.equal(a.length,b.length,'画面サイズが不一致');
  let changed=0,max=0;
  for(let i=0;i<a.length;i+=4){
    if(a.readUInt32LE(i)!==b.readUInt32LE(i)){
      changed++;
      for(let j=0;j<4;j++)max=Math.max(max,Math.abs(a[i+j]-b[i+j]));
    }
  }
  assert.equal(changed,0,'画素が不一致 '+changed+' 点 / 最大 '+max);
}
function mount({songId,diff,laneStyle}) {
  let seed=12345;
  rhythmStageGlSetPreference('webgl');
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const song=RHYTHM_SONGS.find(s=>s.songId===songId), difficulty=RHYTHM_PLAY_DIFFICULTIES.find(d=>d.id===diff);
  if(!song?.difficulties?.[diff])throw Error('対象譜面なし '+songId+' '+diff);
  window.startHands=()=>rhythmPreviewHandsStart(document.querySelector('[data-rhythm-play-area]'),{notes:song.difficulties[diff].notes});
  const settings=normalizeRhythmSettings({...DEFAULT_RHYTHM_SETTINGS,...RHYTHM_LOOK_PRESETS.find(p=>p.id==='FULL').values,laneStyle,renderQuality:'HIGH',autoEffectDown:false});
  const root=ReactDOM.createRoot(document.getElementById('root'));
  window.unmountAudit=()=>root.unmount();
  window.inputAudit=[];
  for(const type of ['pointerdown','pointermove','pointerup'])document.addEventListener(type,e=>{
    window.inputAudit.push([window.__mhTestHooks.rhythmSongMs(),type,e.pointerId,e.clientX,e.clientY]);
  },true);
  ReactDOM.flushSync(()=>root.render(React.createElement(RhythmTapTest,{song,difficulty,settings,monsterEntries:[],regularSolo:true,onComplete(){},onExit(){}})));
}
async function save(page,name,color){
  await page.evaluate(()=>{
    for(const anim of document.getAnimations()){
      anim.pause();
      anim.currentTime=window.__mhTestHooks.rhythmSongMs();
    }
  });
  if(color)await page.evaluate(rgb=>{
    const point=document.createElement('div');
    point.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;z-index:2147483647;background:rgb('+rgb.join(',')+')';
    document.body.appendChild(point);
  },color);
  const png=await page.screenshot(name?{path:path.join(out,name+'.png')}:{});
  return sharp(png).ensureAlpha().raw().toBuffer();
}
// 仮想の曲時刻と切り離し、描画の命令を送ったままの時間が混ざらないよう測定前後だけで読み戻す。
async function drain(page){
  await page.evaluate(()=>{
    const gl=document.querySelector('[data-rhythm-stage-gl]')?.getContext('webgl');
    if(!gl||gl.isContextLost())throw Error('ステージの描画先を取得できません');
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    if(gl.getError()!==gl.NO_ERROR)throw Error('ステージの描画で例外');
  });
}
async function metrics(client){
  const {metrics}=await client.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map(({name,value})=>[name,value]));
}
function timing(before,after,count){
  const ms=key=>+((after[key]-before[key])*1000/count).toFixed(4);
  return {frames:count,taskMs:ms('TaskDuration'),scriptMs:ms('ScriptDuration'),layoutMs:ms('LayoutDuration'),styleMs:ms('RecalcStyleDuration'),heapDelta:after.JSHeapUsedSize-before.JSHeapUsedSize};
}
async function run(browser,root,body,scenario,saveAs,negativePixel=false){
  const {page,context,errors}=await prepare(browser,root,body,scenario);
  try{
    await page.evaluate(mount,scenario);
    // 画像・フォント・カウントダウンの後、一定時刻の指を同じ譜面へ流す。
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
    for(let i=0;i<90;i++){
      await page.clock.fastForward(192);
      if(errors.length||await page.evaluate(()=>window.startedAt!=null))break;
    }
    assert.deepEqual(errors,[],'演奏開始の例外');
    const first=await page.evaluate(()=>{
      const h=window.__mhTestHooks;
      if(window.startedAt==null||!h?.rhythmNotes()?.length)throw Error('曲の起動失敗');
      const stop=window.startHands();
      window.stopHands=stop;
      return h.rhythmNotes()[0].timeMs-h.rhythmSongMs();
    });
    assert.ok(first>50,'初打が近すぎます');
    await page.clock.fastForward(Math.max(0,first-50));
    const client=await context.newCDPSession(page);
    await client.send('Performance.enable');
    const beforePlay=await page.evaluate(()=>({frames:RHYTHM_PLAY_WATCH.frames,stage:window.stageAudit()}));
    await drain(page);
    const m0=await metrics(client);
    const start=performance.now();
    await page.clock.runFor(2400);
    await drain(page);
    const elapsed=performance.now()-start;
    const m1=await metrics(client);
    const trace=await page.evaluate(readTrace);
    assert.deepEqual(errors,[],'演奏中の例外');
    const measured=timing(m0,m1,trace.frames-beforePlay.frames);
    measured.stageDraws=trace.stage.draws-beforePlay.stage.draws;
    measured.allocations=trace.stage.allocations-beforePlay.stage.allocations;
    measured.allocatedBytes=trace.stage.allocatedBytes-beforePlay.stage.allocatedBytes;
    console.log(scenario.width,saveAs||'反復',trace.time,trace.counts,trace.stage.draws,trace.stage.allocations);
    measured.elapsedPerFrameMs=+(elapsed/measured.frames).toFixed(3);
    assert.ok(measured.scriptMs>0&&measured.taskMs>0,'CDP の時間を取得できません');
    assert.ok(trace.stage.draws>0&&trace.stage.uploads>0,'ライブ背景又はジャケットを確認できません');
    assert.ok(measured.frames>100&&trace.results.some(n=>n.done&&n.judgment)&&trace.actions.length,'演奏の実行を確認できません');
    const image=await save(page,saveAs);
    assert.equal(image.length,scenario.width*scenario.height*4,'画面の大きさが不正');
    assert.ok(image.some((v,i)=>v!==image[i%4]),'画面が単一色');
    // 実画面の左上に赤成分だけ 1 違う 1 画素を重ね、通常と同じ撮影と比較をする。
    const negative=negativePixel?await save(page,'negative-pixel',[image[0]^1,image[1],image[2]]):null;
    await page.evaluate(()=>{window.stopHands();window.unmountAudit();});
    const release=await page.evaluate(()=>window.stageAudit());
    assert.deepEqual(release.made,release.removed,'ステージの解放が未完了');
    assert.deepEqual(errors,[],'終了時の例外');
    return {trace,measured,image,release,negative};
  }finally{await context.close();}
}
const scenarios=[
  {width:390,height:844,songId:'sheriruth',diff:'HELL',laneStyle:'ECLIPSE'},
  {width:844,height:390,songId:'monster_hero',diff:'HARD',laneStyle:'ECLIPSE_STILL'},
  {width:320,height:568,songId:'monster_hero',diff:'EASY',laneStyle:'CLASSIC'}
];
async function main(){
  const exe=args.browser||process.env.CHROMIUM_PATH;
  const browser=await chromium.launch({executablePath:exe,args:['--disable-background-networking','--disable-gpu-compositing','--host-resolver-rules=MAP * ~NOTFOUND','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const summary={browser:browser.version(),repeat,stage:'WebGL',quality:'HIGH',preset:'FULL',renderer:'SwiftShader',cases:[]};
  try{
    const aScript=compile(base),bScript=compile(after,args.damage==='judge');
    summary.source={before:digest(aScript),after:digest(bScript)};
    const selected=scenarios.filter(s=>!args.width||s.width===Number(args.width));
    assert.ok(selected.length,'対象幅なし');
    for(const item of selected){
      const key=item.width+'-'+item.diff;
      const results={...item,before:[],after:[],pairs:[]};
      summary.cases.push(results);
      for(let i=0;i<repeat;i++){
        const before=await run(browser,base,aScript,item,i?null:key+'-before');
        const candidate=await run(browser,after,bScript,item,i?null:key+'-after',!i&&summary.cases.length===1);
        compare(before.trace,candidate.trace);
        results.before.push(before.measured);
        results.after.push(candidate.measured);
        pixels(before.image,args.damage==='pixel'?candidate.negative:candidate.image);
        const pair={time:before.trace.time,rgba:digest(before.image),different:0,
          trace:digest(JSON.stringify([before.trace.chart,before.trace.actions,before.trace.results])),
          before:{draws:before.release.draws,allocatedBytes:before.release.allocatedBytes},
          after:{draws:candidate.release.draws,allocatedBytes:candidate.release.allocatedBytes}};
        results.pairs.push(pair);
        if(!i){
          const t=before.trace;
          results.same={time:t.time,backend:t.backend,notes:t.chart.length,actions:t.actions.length,counts:t.counts,ticks:t.ticks,trace:pair.trace,rgba:pair.rgba,different:0,area:t.area};
          results.resources={before:before.release,after:candidate.release};
          if(summary.cases.length===1){
            assert.throws(()=>pixels(before.image,candidate.negative),/画素が不一致 1 点/);
            const mutant=await run(browser,after,compile(after,true),item,null);
            assert.throws(()=>compare(before.trace,mutant.trace),/判定が不一致/);
            summary.negative={pixel:'1点の色差を検出',judge:'同じ入力で成功をMISSに変えた差を検出',counts:mutant.trace.counts};
          }
        }
        fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify(summary,null,2)+'\n');
        console.log(key,i+1,'入力・判定・得点・画素 一致',before.measured.taskMs,'→',candidate.measured.taskMs);
      }

    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1;});
