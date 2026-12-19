'use strict';
// 変更案だけ標準入力で受け取る。全 HTTP と WebSocket を遮断しローカル素材のみで動かす。
const {base,trial,sha,read,instrument}=require('./check.cjs');
const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path');
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const out=path.resolve(process.argv[2]||__dirname);
fs.mkdirSync(out,{recursive:true});
const html=read('index.html'),js=read('game-system.compiled.js'),boot=read('src/parts/70-bootstrap.jsx');
const titleCss=boot.split('\n').filter(x=>/\.mh-title-(modal|dialog)\b|\.mh-dialog-/.test(x)).join('\n');
const fx=read('src/parts/24-battle-fx-renew.jsx').match(/const BATTLE_FX_RENEW_SE = Object\.freeze\({[\s\S]*?^}\);/m)[0];
const assets=Array.from(fx.matchAll(/'(audio\/se-[^']+\.mp3)'/g),m=>m[1]);
assert(assets.length>10);
const origin='https://local.invalid',key='melo_kiss_mystery',song='audio/bgm-kiss-mystery.mp3';
const paths=new Set([song,...assets]);
const bytes=Object.fromEntries([...paths].map(f=>[f,fs.readFileSync('monster-hero/'+f)]));
function part(begin,end,include=true){
 const i=js.indexOf(begin),j=js.indexOf(end,i);
 assert(i>=0&&j>i,begin);
 return js.slice(include?i:i+begin.length,j);
}
// 実際の音量設定（診断を閉じた状態）。本体と同じボタン、つまみ、シート、スタイル。
const ui=[
 'const {useState,useEffect,useRef}=React;',
 js.match(/^function _extends\(\).*$/m)[0],
 part('const VolumeSlider =','const AudioTroubleshootPanel ='),
 part('const LampToggle =','const FlipTag ='),
 part('const settingsBackdropProps =','function ArtPickerModal('),
 'window.showSettings = () => {',
 'const {bgmVolumePct:bgmVolume,seVolumePct:seVolume,enabled}=Audio_.diagnose();',
 'const audioMuted=!enabled,showAudioDiag=false,changeSeVolume=Audio_.setSeVolume,changeBgmVolume=Audio_.setBgmVolume;',
 'ReactDOM.flushSync(()=>ReactDOM.createRoot(document.getElementById("root")).render(',
 part(' : showAudioSettings ? ',' : showBgmArrangement ? ',false),
 '));};'
].join('\n');
new Function(ui);
const fixture=['<!doctype html><html lang="ja"><head><meta charset="utf-8">',html.match(/<meta name="viewport"[^>]+>/)[0],
 '<style>',read('tailwind.css'),'</style>', html.match(/<style>[\s\S]+?<\/style>/)[0],
 '<style>',titleCss,'</style></head><body><div id="root"></div></body></html>'].join('\n');
async function run(b,variant,width,height){
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width,height},screen:{width,height},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const files=[],errors=[],unserved=new Set();
 try{
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url()),f=decodeURIComponent(u.pathname.slice(1));
   if(u.origin!==origin){if(!u.pathname.endsWith('/Tone.js'))unserved.add(u.origin);return r.abort()}
   if(f==='')return r.fulfill({body:fixture,contentType:'text/html;charset=utf-8'});
   if(paths.has(f)){files.push(f);assert(u.search.startsWith('?v='));return r.fulfill({body:bytes[f],contentType:'audio/mpeg'})}
   if(/^vendor\/fonts\/[\w.-]+\.woff2$/.test(f)&&fs.existsSync('monster-hero/'+f))return r.fulfill({body:fs.readFileSync('monster-hero/'+f),contentType:'font/woff2'});
   unserved.add(f);return r.abort();
  });
  const p=await ctx.newPage();
  p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message.slice(0,100))});
  await p.clock.setFixedTime(new Date('2026-12-19T12:00:00Z'));
  await p.addInitScript(()=>{let seed=4347;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);});
  await p.goto(origin+'/');
  for(const f of ['react.production.min.js','react-dom.production.min.js'])await p.addScriptTag({content:read('vendor/'+f)});
  await p.addScriptTag({content:'const obs=window.obs={scans:[]},meters=new Map(),MEM_HELD={add:(k,v)=>meters.set(k,v)};\n'+
   instrument(variant==='base'?base:trial)+'\n'+ui+
   '\ndocument.addEventListener("pointerdown",()=>probe.getAudioCtx().resume(),{once:true});'});
  assert.deepEqual(errors,[]);
  await p.touchscreen.tap(2,2);
  const results=await p.evaluate(async({key,assets,song})=>{
    const ctx=probe.getAudioCtx();
    const sum=xs=>xs.reduce((n,x)=>n+x,0);
    const length=b=>b.numberOfChannels*b.length*4;
    const render=async(buffer,level)=>{
     const o=new OfflineAudioContext(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
     const src=o.createBufferSource(),amp=o.createGain();src.buffer=buffer;src.connect(amp);amp.connect(o.destination);
     amp.gain.value=level;src.start(0);
     const rendered=await o.startRendering();
     let peak=0,sq=0;
     const hash=[];
     for(let i=0;i<rendered.numberOfChannels;i++){
      const data=rendered.getChannelData(i);
      for(const v of data){peak=Math.max(peak,Math.abs(v));sq+=v*v}
      const digest=await crypto.subtle.digest('SHA-256',data);
      hash.push([...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join(''));
     }
     if(!(peak>0))throw Error('silent output');
     return {hash,peak,rms:Math.sqrt(sq/(rendered.length*rendered.numberOfChannels)),frames:rendered.length,rate:rendered.sampleRate,gain:amp.gain.value};
    };
    // CDN 版 Tone.js はオフライン。ファイル効果音の先読みと実際のデコードを使う。
    await Audio_.setEnabled(true);Audio_.setBgmVolume(85);Audio_.setSeVolume(65);
    const vol=Audio_.novelOutLevels();
    obs.scans=[];
    for(const f of assets)Audio_.preloadSE(f);
    await Promise.all(assets.map(f=>probe.loadBuffer(f)));
    const se={scanCount:obs.scans.length,scanInput:sum(obs.scans),kept:sum(assets.map(k=>length(probe.buffers.get(k)))),count:probe.seBufferOrder.length};
    const waves={};
    for(const f of assets)waves[f]=await render(probe.buffers.get(f),vol.want.se);
    obs.scans=[];
    Audio_.preloadBGM(key);
    if(!await Audio_.prepareBGM(key,15000)||!probe.bgmLongBytes.has(song))throw Error('scene preload failed');
    const pre=probe.bgmLongBytes.get(song);
    const ctrl=await Audio_.startRhythmTrack(key,75,{autoStart:false});
    if(!ctrl||!ctrl.info().chunked)throw Error('rhythm start failed');
    const chunks=[...probe.liveLongChunks][0],head=chunks.get(0).buffer;
    const cache=[...probe.bgmLongBytes.values(),...probe.longSongBytes.values(),...probe.forcedSongBytes.values()];
    const bgm={scanCount:obs.scans.length,scanInput:sum(obs.scans),kept:sum([...new Set(cache.map(e=>e.bytes.buffer))].map(x=>x.byteLength)),
     meter:meters.get('音・区切る曲の中身')(),map:sum([...new Set(cache.map(e=>e.map.offsets.buffer))].map(x=>x.byteLength)),
     pcm:length(head),durationMs:ctrl.durationMs,headMs:ctrl.info().headMs,frames:pre.map.offsets.length};
    if(!ctrl.start()||!ctrl.started())throw Error('rhythm did not start');
    const actual=[...probe.activeRhythmGains][0].node.gain.value;
    ctrl.stop();
    if(probe.liveLongChunks.size||probe.activeRhythmGains.size)throw Error('stop failed');
    waves.scene=await render(head,vol.want.bgm);waves.rhythm=await render(head,actual);
    showSettings();await document.fonts.ready;
    return {se,bgm,waves,ctx:ctx.state,viewport:[innerWidth,innerHeight,devicePixelRatio],
     volume:[...document.querySelectorAll('[data-volume-value]')].map(x=>x.innerText),level:vol.want};
  },{key,assets,song});
  assert.deepEqual(errors,[]);assert.deepEqual([...unserved],[]);
  assert.deepEqual(results.viewport,[width,height,3]);assert.deepEqual(results.volume,['65','85']);
  assert.equal(results.ctx,'running');
  assert.equal(results.bgm.kept,results.bgm.meter);
  assert.equal(results.se.count,assets.length);
  assert.deepEqual(files.filter(k=>k!==song).sort(),[...assets].sort());
  assert.equal(files.filter(k=>k===song).length,variant==='base'?2:1);
  assert.equal(results.se.scanCount,variant==='base'?assets.length:0);
  await p.locator('.mh-title-dialog').waitFor({state:'visible'});
  const png=await p.screenshot({type:'png',path:path.join(out,width+'-'+variant+'.png')});
  const dimensions=[png.readUInt32BE(16),png.readUInt32BE(20)];
  assert.deepEqual(dimensions,[width*3,height*3]);
  const fileBytes=files.reduce((sum,f)=>sum+bytes[f].length,0);
  console.log({variant,width,requests:files.length,fileBytes,png:sha(png),...results.bgm,se:results.se});
  return {png,stats:{requests:files.length,fileBytes,dimensions,png:sha(png),...results}};
 } finally {await ctx.close()}
}
(async()=>{
 const report={node:process.version,pw:require(require.resolve('playwright/package.json',{paths:[process.cwd(),path.resolve('tools')]})).version,
  source:sha(base),trial:sha(trial),assets:Object.fromEntries([...paths].map(k=>[k,{bytes:bytes[k].length,sha:sha(bytes[k])}])),pairs:{}};
 if(process.env.STATIC==='1'){console.log({files:assets.length,song,css:titleCss.length,ui:ui.length});return}
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 report.webkit=b.version();
 try {
  for (const [w,h] of [[390,844],[844,390],[320,568]]){
   const a=await run(b,'base',w,h),t=await run(b,'trial',w,h);
   assert(a.png.equals(t.png),'PNG mismatch '+w);
   assert.deepEqual(a.stats.waves,t.stats.waves);
   assert.deepEqual(a.stats.level,t.stats.level);
   for(const k of ['pcm','durationMs','headMs','frames'])assert.equal(a.stats.bgm[k],t.stats.bgm[k]);
   assert.equal(a.stats.se.kept,t.stats.se.kept);
   assert.equal(a.stats.bgm.kept,2*t.stats.bgm.kept);
   assert.equal(a.stats.bgm.map,2*t.stats.bgm.map);
   assert.equal(a.stats.fileBytes-t.stats.fileBytes,bytes[song].length);
   const {waves,...before}=a.stats,{waves:afterWaves,...after}=t.stats;
   report.pairs[w]={before,after,pngEqual:true,wavesEqual:true,wavesSha:sha(JSON.stringify(waves))};
   if(!report.waves)report.waves=waves;
   else assert.deepEqual(report.waves,waves);
  }
 } finally {await b.close()}
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
