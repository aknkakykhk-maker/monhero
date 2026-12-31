#!/usr/bin/env node
// 試しの譜面(公開しない)を、ゲームの演奏画面で「音入りの動画」と「3倍ゆっくりの GIF」に撮る(2026-12-10・参考の型の見本)。
//
//   node tools/mode/rhythm-chart-sample-video.js --notes <見本.json> --song emerald_rush --marker emerald-rush-v3-master-notes \
//        --clips 23.5-28.5,38-58.5 --out <フォルダ> [--name ref-shapes] [--fps 20] [--w 390 --h 844] [--lyrics]
//
//   node tools/mode/rhythm-chart-sample-video.js --song <曲> --diff HELL --clips 84-116 --out <フォルダ>   … いまの譜面をそのまま撮る(HELL はこちらだけ)
//
// 見本.json は {notes:[ゲームの形のノーツ(ms)]}(rhythm-chart-ref-shapes.js の sampleRuntimeNotes の返り値)。
// 【やること】
//   ・ゲームの譜面データ(rhythm-mode.js)は**書き換えない**。撮るブラウザへ渡すときだけ、指定のマーカーの中身を見本に差し替える
//   ・曲の時計と描画を仮想の時間で進め(rhythm-slowmo-shot.js と同じ仕掛け)、ノーツの時刻ちょうどに自動で叩く(タップ・長押し・フリック・終点フリック)
//   ・区間ごとにコマを撮り、曲の音源の同じ区間を付けて mp4 にし、つなぐ。GIF は同じコマを3倍ゆっくり・幅320・音なし
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(ランキングの送信は撮る区間の途中では起きない)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path=require('path'),http=require('http'),fs=require('fs'),{execFileSync}=require('child_process');
const args0=process.argv.slice(2),rootAt=args0.indexOf('--root');
// --root … 配るゲームの場所(別の作業場所の枝のゲームで撮るとき。例: CHAIN SLIDE を描ける枝)。既定はこのリポジトリ
const ROOT=rootAt>=0?path.resolve(args0[rootAt+1]):path.resolve(__dirname,'..','..');
const args=process.argv.slice(2),argOf=(k,d)=>{const i=args.indexOf(k);return i>=0?args[i+1]:d;};
const NOTES=argOf('--notes'),SONG=argOf('--song','emerald_rush'),MARKER=argOf('--marker'),OUT=path.resolve(argOf('--out','.')),NAME=argOf('--name','sample');
const FPS=Number(argOf('--fps',20)),W=Number(argOf('--w',390)),H=Number(argOf('--h',844)),DIFF=argOf('--diff','MASTER');
const CLIPS=String(argOf('--clips','0-10')).split(',').map(x=>x.split('-').map(Number));
if(!NOTES&&!argOf('--song')||NOTES&&!MARKER){console.error('--song(いまの譜面をそのまま撮る)か、--notes と --marker を付ける');process.exit(1);}
const {markerBlock,runtimeRow}=require('./rhythm-runtime-notes.js');
const source0=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8');
// --notes を書かなければ、ビルド済みの譜面を1文字も変えずに撮る。HELL は必ずこちら
//   (差し替えの書き方 runtimeRow は空中の高さを持てず、空中のノーツが地上に落ちた画面が撮れて、自動演奏も途切れた・2026-12-26 さよならの前に)
const sample=NOTES?JSON.parse(fs.readFileSync(NOTES,'utf8')):{notes:require('vm').runInNewContext(source0+`\n;((${JSON.stringify(DIFF)}==='HELL'?RHYTHM_HELL_CHARTS[${JSON.stringify(SONG)}]:(RHYTHM_SONGS.find(s=>s.songId===${JSON.stringify(SONG)})||{difficulties:{}}).difficulties[${JSON.stringify(DIFF)}])||{notes:[]}).notes`,{})};
if(!sample.notes.length)throw new Error(`譜面が見つかりません: ${SONG} ${DIFF}`);
if(NOTES&&sample.notes.some(n=>Number(n.skyHeight)>0||(n.slidePoints||[]).some(p=>Number(p.sky)>0)))throw new Error('空中のノーツは差し替えでは撮れない。--notes を外して、いまの譜面をそのまま撮る');
// 行の形は runtimeRow と同じ。CHAIN SLIDE(nodeMs を持つ帯)だけ、5つ目に節の時刻を足す(mhSlideV2 の nodeMs)
const rowOf=n=>{if(n.type==='SLIDE'&&Array.isArray(n.nodeMs)){const pts=n.slidePoints.map(p=>`[${p.timeMs},${p.lane},${p.subLaneWidth}]`).join(',');
  return `s(${n.timeMs},${n.endTimeMs},[${pts}],${n.endFlick?1:0},${JSON.stringify(n.nodeMs)})`;}return runtimeRow(n);};
const block=NOTES?markerBlock(source0,MARKER):null;
if(NOTES&&!block)throw new Error(`マーカーが見つかりません: ${MARKER}`);
const patchText=(text,b)=>text.slice(0,b.from)+'\n  '+sample.notes.map(rowOf).join(',\n  ')+',\n'+text.slice(b.to);
const patched=NOTES?patchText(source0,block):source0;
// 譜面は曲ごとのファイルからも読まれる(#10434)。そちらも撮るブラウザへ渡すときだけ差し替える
const songPath=`/monster-hero/rhythm-charts/${SONG}.js`,songFile=path.join(ROOT,songPath),songText=fs.existsSync(songFile)?fs.readFileSync(songFile,'utf8'):null,songBlock=NOTES&&songText&&markerBlock(songText,MARKER);
const patchedSong=songBlock?patchText(songText,songBlock):null;
// ゲームは曲のファイルの照合値(integrity)を確かめる。差し替えた譜面を撮るブラウザに読ませるため、この手元の配り口が渡す一覧の値だけを計算し直す(ファイルは書き換えない)
const sha=t=>require('crypto').createHash('sha256').update(t).digest('base64'),listText=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-list.js'),'utf8');
if(patchedSong&&!listText.includes(sha(songText)))throw new Error('曲の一覧の照合値と曲のファイルが合わない(先に node tools/build.js)');
const patchedList=patchedSong?listText.split(sha(songText)).join(sha(patchedSong)):null;
fs.mkdirSync(OUT,{recursive:true});
const os=require('os'),TMP=fs.mkdtempSync(path.join(os.tmpdir(),'mh-sample-video-'));
const PORT=Number(argOf('--port',9411));
// --now <日時> … 撮るブラウザの時計だけをその時刻から始める(公開の時刻が来る前の曲を撮る。例: 2027-01-01T00:05:00+09:00)
const NOW=argOf('--now')?Date.parse(argOf('--now')):0;if(Number.isNaN(NOW)){console.error('--now の日時が読めない');process.exit(1);}

(async()=>{
 const server=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);
  if(url==='/monster-hero/data/rhythm-mode.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(patched);return;}
  if(patchedList&&url==='/monster-hero/data/rhythm-list.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(patchedList);return;}
  if(patchedSong&&url===songPath){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(patchedSong);return;}
  const f=path.join(ROOT,url);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  const t={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.json':'application/json'}[path.extname(f)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(res);}).listen(PORT);
 const {chromium}=require(path.join(__dirname,'..','node_modules','playwright'));
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 // 音源は曲の一覧(authoring/rhythm-song-registry.json)から引く。曲の id と音源の名前が違う曲がある(MF × ICHIKA MIX・綺季一閃・Stay With Me)
const audioFile=(()=>{const t=require('./rhythm-runtime-notes.js').RELEASED_TRACKS[SONG]||SONG,e=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring/rhythm-song-registry.json'),'utf8')).songs[t];
  return path.join(ROOT,e&&e.audio||`monster-hero/audio/bgm-${SONG.replace(/_/g,'-')}.mp3`);})();
 const clipFiles=[];let gifFrames=[];
 for(const [from,to] of CLIPS){
  const page=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'});page.on('requestfailed',r=>{if(!/supabase/.test(r.url()))console.error('読めなかった',r.url().slice(0,160),r.failure()?.errorText);});page.on('pageerror',e=>console.error('画面のエラー',e.message));page.on('console',m=>{if(m.type()==='error')console.error('画面の記録',m.text().slice(0,300));});
  await page.route(/supabase\.co/,r=>r.abort());
  if(NOW)await page.addInitScript(shift=>{const D=Date;class Shifted extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+shift);}static now(){return D.now()+shift;}}window.Date=Shifted;},NOW-Date.now());
  await page.addInitScript(({song,lyrics})=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
   put('mh_breeder_name','テスト');put('mh_breeder_icon','🐣');put('mh_intro_done',true);put('mh_onboarded',true);
   put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);
   put('mh_assistant_selected_v1','mua');put('mh_assistant_unlock_seen_v1',true);put('mh_update_notice_seen_v1',true);
   put('mh_rhythm_tutorial_seen_v1',true);put('mh_rhythm_play_defaults_restored_v1',true);put('mh_rhythm_six_lane_seen_v1',true);put('mh_rhythm_look_intro_seen_v1',true);
   put('mh_inherited_unique_level_compensation_v1',true);
   // 撮るブラウザの中だけ: 1つ下までクリア済みにして MASTER・HELL を開く
   put('mh_rhythm_best_v1',{[song]:{HARD:{clear:true},EXPERT:{clear:true},MASTER:{clear:true}}});
   // 撮るブラウザの中だけ: 有料の曲も持っている扱いにする(beat-stage-capture.js と同じ)
   put('mh_rhythm_owned_songs_v1',[song]);
   if(lyrics)put('mh_rhythm_settings_v1',{lyricsDisplay:true});   // --lyrics … 歌詞を出して撮る(演奏中の初めの設定は出ない)
   {const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(()=>cb(performance.now()));}
   const proto=BaseAudioContext.prototype,desc=Object.getOwnPropertyDescriptor(proto,'currentTime');
   Object.defineProperty(proto,'currentTime',{configurable:true,get(){const f=window.__mhFrozen;if(f&&f.ctx===this)return f.base!=null?f.base+(performance.now()-f.p0)/1000:f.t;return desc.get.call(this);}});
   const start=AudioBufferSourceNode.prototype.start;
   // 曲の音源は撮るあいだ loop にする(2026-12-10 MŪ：偽りの凱歌)。曲の時計は止めて撮るが本物の音は進むので、曲の終わり近くの区間を撮ると
   //   撮り終える前に本物の音が終わり(ended)、演奏が途中で結果の画面になっていた(1:54 で FAILED)。終わりは曲の時計で決まる
   AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&this.buffer.duration>30){const now=desc.get.call(this.context),when=Number(a[0])||0;window.__mhSong={ctx:this.context,t:when>now?when:now,offset:Number(a[1])||0};this.loop=true;}return start.apply(this,a);};
   window.__mhFreezeSong=sec=>{const s=window.__mhSong;if(!s)return false;const lat=typeof rhythmAudioOutputLatencyMs==='function'?rhythmAudioOutputLatencyMs(s.ctx)/1000:0;window.__mhFrozen={ctx:s.ctx,t:s.t+(sec-s.offset)+lat};return true;};
  },{song:SONG,lyrics:args.includes('--lyrics')});
  const clickText=p=>page.evaluate(s=>{const rx=new RegExp(s);const x=[...document.querySelectorAll('button')].find(x=>rx.test((x.innerText||'').replace(/\s+/g,' ').trim()));if(!x)return false;x.click();return true;},p);
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:90000});
  await page.getByRole('button',{name:'TAP TO START'}).click({force:true,timeout:90000});
  await passTitle(page, {timeout:30000});
  await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),null,{timeout:60000});
  for(let i=0;i<6;i++){if(!(await clickText('受け取る|閉じる|OK')))break;await page.waitForTimeout(250);}
  await page.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]')?.click());
  await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});
  await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
  for(let i=0;i<5;i++){if(!(await clickText('^確認$|受け取る|閉じる|OK')))break;await page.waitForTimeout(300);}
  // 版のある曲(Monster Hero -Another- など)は、一覧には頭の曲の名前だけが出る。頭の曲を選んでから、版のボタンを押す
  const [display,verLabel,own]=await page.evaluate(id=>{const n=i=>(RHYTHM_SONGS.find(s=>s.songId===i)||{}).displayName,h=typeof rhythmSongVersionHead==='function'?rhythmSongVersionHead(id):id;return [n(h),h!==id||argLabel(id)?argLabel(id):'',n(id)];function argLabel(i){return typeof rhythmSongVersionLabel==='function'?rhythmSongVersionLabel(i):'';}},SONG);
  // 題名は副題が付いて出ることがあるので、始まりが同じ行を選ぶ。版(short ver. など)は、そのあと版のボタンで選ぶ
  await page.evaluate(t=>{const L=[...document.querySelectorAll('[data-rhythm-song-list] button, [data-rhythm-song-list] [role=button]')],ls=x=>(x.innerText||'').split('\n').map(l=>l.trim());const el=L.find(x=>ls(x).some(l=>l===t))||L.find(x=>ls(x).some(l=>l.startsWith(t+' ')));if(el){el.scrollIntoView();el.click();}},display);
  await page.waitForTimeout(600);const VER=argOf('--ver')||verLabel;if(VER)console.log('版',VER,await clickText('^'+VER.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'));
  await page.waitForTimeout(800);
  await clickText('^\\d+ '+DIFF);await page.waitForTimeout(300);
  await page.screenshot({path:path.join(TMP,'select.png')});
  // 曲選びの試し聴きも長い音源なので、演奏の音源だけを拾うよう、始める直前に消す(2026-12-10 頭から撮ると試し聴きの時計で止めて、ゲームと5秒ずれていた)
  await page.evaluate(()=>{window.__mhSong=null;document.querySelector('[data-rhythm-demo-start]').click();});
  await page.waitForSelector('[data-rhythm-play-area]',{timeout:30000}).catch(async e=>{const f=path.join(OUT,NAME+'-fail.png');await page.screenshot({path:f});console.error('演奏が始まらない。画面の写し:',f);throw e;});
  await page.waitForFunction(()=>!!window.__mhSong,null,{timeout:30000});
  // 選び損ねると一覧のいちばん上の曲が始まる。違う曲を撮らないよう、ここで止める
  {const t=await page.evaluate(()=>document.querySelector('[data-rhythm-play-area]')?.closest('body').innerText||''),N=x=>x.replace(/\s+/g,'').toLowerCase();if(!N(t).includes(N(own).slice(0,12))||!t.includes(DIFF)){console.error('✗ 違う曲か難易度が始まった:',t.replace(/\s+/g,' ').slice(0,120));process.exit(3);}}
  await page.waitForFunction(sec=>{const s=window.__mhSong;return s&&(s.ctx.currentTime-s.t)>=sec-0.6;},from,{timeout:(from+60)*1000,polling:50});
  // 曲の頭から撮るとき、題の絵や「3・2・1」の間に時計を止めると、自動演奏だけが先に進んでしまう(2026-12-22 通しの動画の最初が全部 MISS になった)。
  //   ゲームの画面の曲の時間が進み始めるのを待ってから止める
  await page.waitForFunction(([sec,songId])=>{const text=(document.querySelector('[data-rhythm-play-area]')?.closest('body')||document.body).innerText,m=/(\d+):(\d\d)\s*\/\s*\d+:\d\d/.exec(text),left=/残り\s*(\d+):(\d\d)/.exec(text);
    /* 時間の表示が「残り 0:40」だけの画面では、曲の長さから引いて今の時間にする */const total=Number(((RHYTHM_SONGS.find(s=>s.songId===songId)||{}).difficulties||{}).EASY?.durationMs)/1000,at=m?Number(m[1])*60+Number(m[2]):left&&total?total-Number(left[1])*60-Number(left[2]):-1;return at>=Math.max(1,Math.floor(sec));},[from,SONG],{timeout:(from+90)*1000,polling:30});
  console.log('演奏画面',await page.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,60)));
  await page.evaluate(sec=>window.__mhFreezeSong(sec),from);
  await page.addStyleTag({content:'[data-rhythm-life],[data-rhythm-life-down-slam],[data-rhythm-down-vignette]{visibility:hidden!important}'});
  await page.waitForTimeout(800);
  await page.evaluate(([from,songId,diff])=>{const f=window.__mhFrozen;f.base=f.t;f.p0=performance.now();f.song=from;
    const chart=RHYTHM_SONGS.find(x=>x.songId===songId).difficulties[diff];
    const notes=[...chart.notes].sort((a,b)=>a.timeMs-b.timeMs);const area=document.querySelector('[data-rhythm-play-area]');
    const r=area.getBoundingClientRect();const line=area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect();const y=line.top+line.height/2,yr=(y-r.top)/r.height;
    const songNow=()=>f.song*1000+(performance.now()-f.p0);
    let i=notes.findIndex(n=>n.timeMs>=songNow()-5);if(i<0)i=notes.length;let id=900;const active=new Map();
    const touch=(tid,x,yy)=>new Touch({identifier:tid,target:area,clientX:x,clientY:yy,radiusX:10,radiusY:10,force:.5});
    const send=(kind,t)=>{if(kind==='touchend')active.delete(t.identifier);else active.set(t.identifier,t);
      area.dispatchEvent(new TouchEvent(kind,{bubbles:true,cancelable:true,touches:[...active.values()],targetTouches:[...active.values()],changedTouches:[t]}));};
    const swipe=(tid,x,dx,dy,after,y0=y)=>{setTimeout(()=>send('touchmove',touch(tid,x+dx*25,y0+dy*25)),after+12);setTimeout(()=>send('touchmove',touch(tid,x+dx*70,y0+dy*70)),after+24);setTimeout(()=>send('touchend',touch(tid,x+dx*70,y0+dy*70)),after+40);};
    // なぞる帯(SLIDE・CHAIN SLIDE): 帯の中心を毎コマ追う
    const slides=new Map();
    // 空中のノーツ(HELL)は空中の線の高さで叩く(2026-12-10 MŪ：偽りの凱歌 r1210-100「MISS が出ない形で撮る」)。
    //   ゲームは指が地上と空中の線の真ん中より上なら空中と見る(rhythmSkyGroundFeedback)。空中のスライドは、その時刻の高さで地上・空中を選ぶ
    const skyRatio=typeof rhythmSkyLineRatio==='function'?rhythmSkyLineRatio():yr,ySky=r.top+r.height*skyRatio;
    const skyAt=(n,t)=>{const pts=Array.isArray(n.slidePoints)?n.slidePoints:null;if(!pts||!pts.length)return Number(n.skyHeight)||0;
      if(t<=pts[0].timeMs)return Number(pts[0].sky)||0;for(let k=1;k<pts.length;k++)if(t<=pts[k].timeMs){const a=pts[k-1],b=pts[k],u=(t-a.timeMs)/Math.max(1,b.timeMs-a.timeMs);return (Number(a.sky)||0)+((Number(b.sky)||0)-(Number(a.sky)||0))*u;}
      return Number(pts[pts.length-1].sky)||0;};
    const rowOf=(n,t)=>skyAt(n,t)>=.5?{ry:skyRatio,py:ySky}:{ry:yr,py:y};
    const slideX=(n,t)=>{const lane=rhythmSlideExpectedLane(n,t),w=rhythmSlideWidthAt(n,t)/2,c=lane+.5,ry=rowOf(n,t).ry;
      return r.left+r.width*(rhythmProjectBoundary(c-w/2,ry)+rhythmProjectBoundary(c+w/2,ry))/2;};
    const step=()=>{const now=songNow();
      // 終わりを払うスライド(終点フリック)は、長押しと同じく終わりの少し前から上へ払う(2026-12-28 Kanon。離すだけだと MISS になっていた)
      for(const [tid,n] of slides){if(n.endFlick&&now>=n.endTimeMs-30){slides.delete(tid);swipe(tid,slideX(n,n.endTimeMs),0,-1,0,rowOf(n,n.endTimeMs).py);}else if(now>=n.endTimeMs){send('touchend',touch(tid,slideX(n,n.endTimeMs),rowOf(n,n.endTimeMs).py));slides.delete(tid);}else send('touchmove',touch(tid,slideX(n,now),rowOf(n,now).py));}
      while(i<notes.length&&notes[i].timeMs<=now){const n=notes[i++];
        if(n.type==='SLIDE'){const tid=id++;send('touchstart',touch(tid,slideX(n,n.timeMs),rowOf(n,n.timeMs).py));slides.set(tid,n);continue;}
        if(!['TAP','HOLD','FLICK'].includes(n.type))continue;
        const sub=Number.isFinite(n.subLane)?n.subLane:n.lane*2,w=Number(n.subLaneWidth)||2,row=rowOf(n,n.timeMs);
        const x=r.left+r.width*(rhythmProjectBoundary(sub/2,row.ry)+rhythmProjectBoundary((sub+w)/2,row.ry))/2;const tid=id++,y=row.py;
        send('touchstart',touch(tid,x,y));
        if(n.type==='FLICK'){const dir=typeof rhythmFlickDir==='function'?rhythmFlickDir(n):'';swipe(tid,x,dir==='left'?-1:dir==='right'?1:0,dir?0:-1,0,y);continue;}
        if(n.type==='HOLD'){const dur=Math.max(40,n.endTimeMs-n.timeMs);if(n.endFlick)swipe(tid,x,0,-1,dur-30,y);else setTimeout(()=>send('touchend',touch(tid,x,y)),dur);continue;}
        setTimeout(()=>send('touchend',touch(tid,x,y)),45);}
      requestAnimationFrame(step);};
    requestAnimationFrame(step);
  },[from,SONG,DIFF]);
  // 板(RHYTHM_STAGE_HUD)で描いているときは、要素の字は桁数だけの「000」なので、板へ渡される数を読む(2026-12-26)
  // 自動演奏が外れていないかを、画面のコンボで見張る(切れた回数と、いちばん大きいコンボ)
  await page.evaluate(()=>{window.__mhCombo={max:0,breaks:[],last:0};
    if(typeof RHYTHM_STAGE_HUD==='object'&&RHYTHM_STAGE_HUD){const give=RHYTHM_STAGE_HUD.combo;RHYTHM_STAGE_HUD.combo=function(el,v,tier){window.__mhComboNow=Number(v)||0;return give.call(this,el,v,tier);};}
    const read=()=>{const el=document.querySelector('[data-rhythm-combo]'),v=Number.isFinite(window.__mhComboNow)?window.__mhComboNow:el?Number((/\d+/.exec(el.innerText||'')||[0])[0]):0,c=window.__mhCombo;
    if(v<c.last&&!(v===0&&!el&&c.last<2))c.breaks.push([c.last,v,Math.round((window.__mhFrozen.song*1000+performance.now()-window.__mhFrozen.p0))]);c.last=v;c.max=Math.max(c.max,v);requestAnimationFrame(read);};requestAnimationFrame(read);});
  const cdp=await page.context().newCDPSession(page);
  const advance=ms=>new Promise(res=>{cdp.once('Emulation.virtualTimeBudgetExpired',res);cdp.send('Emulation.setVirtualTimePolicy',{policy:'advance',budget:ms});});
  const frames=Math.round((to-from)*FPS),dir=path.join(TMP,`clip-${from}`);fs.mkdirSync(dir,{recursive:true});
  for(let k=0;k<frames;k++){await advance(1000/FPS);await page.screenshot({path:path.join(dir,String(k).padStart(5,'0')+'.png')});
    if(k%100===0)process.stdout.write(`  ${from}秒〜: ${k}/${frames}\n`);}
  const combo=await page.evaluate(()=>window.__mhCombo),expect=sample.notes.filter(n=>n.timeMs>=from*1000&&n.timeMs<to*1000).length;
  console.log(`自動演奏 ${from}〜${to}秒: いちばん大きいコンボ ${combo.max}(ノーツ ${expect})・途中で切れた ${combo.breaks.length}回${combo.breaks.length?' '+JSON.stringify(combo.breaks.slice(0,6)):''}`);
  if(combo.breaks.length||combo.max<expect*.8){console.error('✗ 自動演奏が外れている。この動画は見せない');process.exitCode=2;}
  await cdp.send('Emulation.setVirtualTimePolicy',{policy:'advance'}).catch(()=>{});
  await page.close();
  const mp4=path.join(TMP,`clip-${from}.mp4`);
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(FPS),'-i',path.join(dir,'%05d.png'),'-ss',String(from),'-t',String(to-from),'-i',audioFile,
    '-map','0:v','-map','1:a','-c:v','libx264','-pix_fmt','yuv420p','-crf','26','-c:a','aac','-b:a','128k','-shortest',mp4]);
  clipFiles.push(mp4);gifFrames.push(dir);
 }
 const list=path.join(TMP,'list.txt');fs.writeFileSync(list,clipFiles.map(f=>`file '${f}'`).join('\n'));
 const video=path.join(OUT,`${NAME}.mp4`);
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy',video]);
 // GIF: 同じコマを3倍ゆっくり(1コマを3倍の長さで見せる)・幅320・音なし
 const all=path.join(TMP,'all');fs.mkdirSync(all,{recursive:true});let n=0;
 for(const dir of gifFrames)for(const f of fs.readdirSync(dir).sort())fs.copyFileSync(path.join(dir,f),path.join(all,String(n++).padStart(6,'0')+'.png'));
 const gif=path.join(OUT,`${NAME}-slow3x.gif`),gifFps=(FPS/3).toFixed(4);
 execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',gifFps,'-i',path.join(all,'%06d.png'),
   '-vf',`scale=320:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`,gif]);
 fs.copyFileSync(path.join(TMP,'select.png'),path.join(OUT,`${NAME}-select.png`));
 console.log('動画',video,'GIF',gif);
 await b.close();server.close();
})().catch(e=>{console.error(String(e&&e.stack||e));process.exit(1);});
