#!/usr/bin/env node
// 実機でしか分からないことの診断(stats.timing)と、直し方の切り替え(2026-10-07)が崩れていないかを見張る。
//
//   node tools/mode/rhythm-timing-diag-check.js
//
// 【なぜ要るか】ユーザー指示「実機で確認しないと直せないものは、直せる仕組みを作って」「人の手で調整する前提の作りにしないで」。
//   直し方は、ゲームが端末の記録から自分で入れ切りする。
//   ・診断: 入力の遅れの分布・補正の上限を超えた数・曲の時計の止まったコマ・アプリを離れた回数・端末の音の遅れ・曲の頭の無音
//   ・直し方: inputAgeCap(補正の上限を300msへ・コマ落ちが見えたときだけ・iPhone) / smoothSongClock(時計をなめらかに・止まるコマが多い端末だけ自動) / autoPauseOnHidden(離れたら一時停止・全端末)
//   ・ゲームが記録から決める入れ切り(rhythmTouchFixAutoFrom)と、デバッグ用の上書き(mh_rhythm_fix_override_v1・コンソールから)
//   ・報告ツール(rhythm-touch-diag.js)の timing の判定
// 既定のままでは、これまでの判定・スコアは1ミリも変わらないことを確かめる。
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
const runtime=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8');
const play=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
const audio=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/14-audio.jsx'),'utf8');
const app=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/60-app.jsx'),'utf8');
let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'✓':'✗'} ${name}${detail?` (${detail})`:''}`);if(!ok)failed++;};

// ── 判定側(rhythm-mode.js)を切り出して動かす ──
const pick=re=>runtime.match(re)?.[0]||'';
const ageBlock=pick(/const RHYTHM_INPUT_AGE_MAX_MS=80;[\s\S]*?const rhythmInputAgeMs=[\s\S]*?\n\};/);
const timingBlock=pick(/const RHYTHM_TIMING_DIAG=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/);
const capBlock=pick(/const RHYTHM_INPUT_AGE_CAP_WIDE_MS=300;[\s\S]*?const rhythmInputAgeCapMs=[^\n]*\n/);
const fixBlock=pick(/const RHYTHM_TOUCH_FIXES=\{[\s\S]*?const rhythmTouchFixesActive=[^\n]*\n/);
const platformBlock=pick(/const rhythmTouchPlatform=\(\)=>\{[\s\S]*?\n\};/);
check('必要なブロックを切り出せる',!!(ageBlock&&timingBlock&&capBlock&&fixBlock&&platformBlock));
if(!(ageBlock&&timingBlock&&capBlock&&fixBlock&&platformBlock)){console.log(`\n${failed}件のNGがあります`);process.exit(1);}

const makeContext=(ua,store={})=>{
  const clock={now:0};
  const ctx={navigator:{userAgent:ua,maxTouchPoints:5},performance:{now:()=>clock.now},localStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v);}},console};
  ctx.clock=clock;
  vm.createContext(ctx);
  // ageBlock は rhythmInputAgeMs を、timingBlock は RHYTHM_TIMING_DIAG を持つ。順番は本体と同じ(定数→診断→上限→年齢)
  // ageBlock には、上限の定数・診断(RHYTHM_TIMING_DIAG)・上限の関数・rhythmInputAgeMs がこの順で入っている
  vm.runInContext(`${ageBlock}\n${platformBlock}\n${fixBlock}\nthis.out={clock,rhythmInputRawExtraFor,rhythmInputAgeStaleMs,rhythmSmoothClockLiveCheck,rhythmInputAgeTypicalMs,rhythmRevealedAgeMs,rhythmTouchFixAutoSet,rhythmTouchFixAutoFrom,rhythmInputAgeMs,rhythmInputAgeResetFloor,RHYTHM_TIMING_DIAG,rhythmTouchFixOn,rhythmTouchFixSetOverride,rhythmTouchFixesActive,rhythmInputAgeCapMs,RHYTHM_TOUCH_FIXES};`,ctx);
  return ctx.out;
};
const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15';
const PC='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120';

// 1. 既定ではこれまでどおり
{
  const o=makeContext(IPHONE);
  // 2026-10-07 21時: inputAgeCap は標準で切った(ユーザー報告「タップ抜けがひどくなった」。補正の効きすぎを疑い、原因が分かるまで10/6夕方の動きへ戻す)
  check('標準: autoPauseOnHidden は入れてあり、inputAgeCap と smoothSongClock は標準では切',o.RHYTHM_TOUCH_FIXES.inputAgeCap===false&&o.RHYTHM_TOUCH_FIXES.autoPauseOnHidden===true&&o.RHYTHM_TOUCH_FIXES.smoothSongClock===false);
  check('iPhone: inputAgeCap は標準では入らない(いったん戻した)',o.rhythmTouchFixOn('inputAgeCap')===false);
  check('パソコン・Android: inputAgeCap は入らない(iPhoneの記録から決めた直し方)',makeContext(PC).rhythmTouchFixOn('inputAgeCap')===false);
  check('全端末: autoPauseOnHidden が入っている',makeContext(PC).rhythmTouchFixOn('autoPauseOnHidden')===true);
  check('標準: smoothSongClock は、記録から決めるまで切',o.rhythmTouchFixOn('smoothSongClock')===false);
  o.rhythmInputAgeResetFloor();
  check('20ms遅れた入力は20msのまま',o.rhythmInputAgeMs(1000,1020)===20);
  o.clock.now=5000;o.RHYTHM_TIMING_DIAG.frame(1);o.clock.now=5005;
  // 2026-11-14(社長が案A を選んだ): iPhone では、コマが止まっていないのに古い時刻の入力は、合図の時刻が当てにならないので「ふだんの遅れ」だけ戻す(まだ数が無いあいだは 25ms)
  check('iPhone: コマが止まっていないのに古い時刻の入力(200ms)は、ふだんの遅れ(まだ数が無ければ 25ms)+10ms だけ戻す(2026-11-17 案B)',o.rhythmInputAgeMs(4805,5005)===35);
  {const p=makeContext(PC);p.rhythmInputAgeResetFloor();p.rhythmInputAgeMs(1000,1020);p.clock.now=5000;p.RHYTHM_TIMING_DIAG.frame(1);p.clock.now=5005;
   check('パソコン・Android: 同じ入力は今までどおり 80ms で止める',p.rhythmInputAgeMs(4805,5005)===80);}
}
// 2. 診断の数え
{
  const o=makeContext(PC);o.rhythmInputAgeResetFloor();o.RHYTHM_TIMING_DIAG.reset();
  [10,30,60,100,200,400].forEach((age,i)=>o.rhythmInputAgeMs(1000*(i+1),1000*(i+1)+age));
  const snap=o.RHYTHM_TIMING_DIAG.snapshot();
  check('入力の遅れの分布を数える',JSON.stringify(snap.ageHist)==='[1,1,1,1,1,1]',JSON.stringify(snap.ageHist));
  check('80msを超えた入力を数える',snap.ageCapped===3,String(snap.ageCapped));
  o.RHYTHM_TIMING_DIAG.reset();[100,100,100.5,101,101,103].forEach(v=>o.RHYTHM_TIMING_DIAG.frame(v));o.RHYTHM_TIMING_DIAG.hidden();o.RHYTHM_TIMING_DIAG.pen();
  const s2=o.RHYTHM_TIMING_DIAG.snapshot();
  check('曲の時計が前と同じ値だったコマを数える',s2.frames===6&&s2.stalls===2&&s2.maxStepMs===2,JSON.stringify(s2));
  check('離れた回数・ペンを数える',s2.hidden===1&&s2.pen===1);
  o.RHYTHM_TIMING_DIAG.meta({outLatMs:30,baseLatMs:10,hasTs:true,rate:48000,headMs:103});
  check('端末の音の事情を持てる',o.RHYTHM_TIMING_DIAG.snapshot().headMs===103&&o.RHYTHM_TIMING_DIAG.snapshot().hasTs===true);
  check('診断の大きさは小さい(サーバーの上限4KBの十分内側。2026-11-17 に数を足して 400 → 560 未満へ)',JSON.stringify(o.RHYTHM_TIMING_DIAG.snapshot()).length<560,String(JSON.stringify(o.RHYTHM_TIMING_DIAG.snapshot()).length));
}
// 2b. ゲームが記録から自分で決める入れ切り
{
  const row=(frames,stalls,backed,unbacked)=>({stats:{timing:{frames,stalls,ageBacked:backed,ageUnbacked:unbacked}}});
  const o=makeContext(IPHONE);
  check('記録が3曲に足りないときは、何も決めない',JSON.stringify(o.rhythmTouchFixAutoFrom([row(5000,300,0,0),row(5000,300,0,0)]))==='{}');
  check('記録が無い・壊れていても落ちない',JSON.stringify(o.rhythmTouchFixAutoFrom(null))==='{}'&&JSON.stringify(o.rhythmTouchFixAutoFrom([null,{},{stats:5}]))==='{}');
  check('止まるコマが2%以上ある端末は、時計をなめらかにする(自動で入れる)',o.rhythmTouchFixAutoFrom([row(5000,150,0,0),row(5000,150,0,0),row(5000,150,0,0)]).smoothSongClock===true);
  check('止まるコマが少ない端末は、時計をいじらない',o.rhythmTouchFixAutoFrom([row(5000,10,0,0),row(5000,10,0,0),row(5000,10,0,0)]).smoothSongClock===undefined);
  check('遅れた入力に、止まりが見えないものが多い端末は、広げた上限を自分で切る',o.rhythmTouchFixAutoFrom([row(5000,0,1,5),row(5000,0,0,2),row(5000,0,0,2)]).inputAgeCap===false);
  check('止まりが見えた遅れた入力が多い端末は、広げた上限を切らない',o.rhythmTouchFixAutoFrom([row(5000,0,6,1),row(5000,0,3,0),row(5000,0,2,0)]).inputAgeCap===undefined);
  o.rhythmTouchFixAutoSet({smoothSongClock:true});
  check('自動で入れると決めた時計の直し方は、iPhone以外でも入る',makeContext(PC).rhythmTouchFixOn('smoothSongClock')===false&&(()=>{const p=makeContext(PC);p.rhythmTouchFixAutoSet({smoothSongClock:true});return p.rhythmTouchFixOn('smoothSongClock');})()===true);
  const q=makeContext(IPHONE);q.rhythmTouchFixAutoSet({inputAgeCap:false});
  check('自動で切ると決めた直し方は、iPhoneでも切れる',q.rhythmTouchFixOn('inputAgeCap')===false&&!q.rhythmTouchFixesActive().includes('inputAgeCap'));
  q.rhythmTouchFixAutoSet({});
  check('自動の決めを空にすると、標準(いまは切)へ戻る',q.rhythmTouchFixOn('inputAgeCap')===false);
}
// 3. この端末だけの上書き
{
  const store={};
  const o=makeContext(PC,store);
  check('パソコンでは、既定の「切る」のままなら入らない',o.rhythmTouchFixOn('inputAgeCap')===false);
  o.rhythmTouchFixSetOverride('inputAgeCap',true);
  check('この端末だけで入れると、パソコンでも入る',o.rhythmTouchFixOn('inputAgeCap')===true&&o.rhythmInputAgeCapMs()===300);
  check('上書きは新しい保存キーへ書く(既存のキーは触らない)',Object.keys(store).join()==='mh_rhythm_fix_override_v1'&&JSON.parse(store.mh_rhythm_fix_override_v1).inputAgeCap===true);
  check('入れた直し方は診断の fixes に残る',o.rhythmTouchFixesActive().includes('inputAgeCap'));
  o.rhythmInputAgeResetFloor();
  o.rhythmInputAgeMs(1000,1005); // 遅れの小さい入力を一度見る(時計の基準がそろっている印)
  // ゲームが本当に止まっていた(直前のコマが200ms前)ときだけ、広げた上限を使う
  o.clock.now=1000;o.RHYTHM_TIMING_DIAG.frame(1);o.clock.now=1200;
  check('入れると、コマが止まっていた間に遅れた入力(200ms)は200msのまま使う',o.rhythmInputAgeMs(1000,1200)===200);
  // 直前のコマがつい今来ていた(止まっていない)のに「200ms遅れた」と言う入力は、これまでの上限(80ms)で止める
  o.clock.now=2195;o.RHYTHM_TIMING_DIAG.frame(2);o.clock.now=2200;
  check('入れても、コマが止まっていないのに古い時刻の入力は、80msで止める(時刻が古いだけの疑い)',o.rhythmInputAgeMs(2000,2200)===80);
  // 300msを超える遅れは300msまで
  o.clock.now=3000;o.RHYTHM_TIMING_DIAG.frame(3);o.clock.now=3500;
  check('広げた上限は300msまで',o.rhythmInputAgeMs(3000,3500)===300);
  const snap=o.RHYTHM_TIMING_DIAG.snapshot();
  check('止まりが見えた/見えなかった遅れた入力を、別々に数える',snap.ageBacked===2&&snap.ageUnbacked===1,JSON.stringify([snap.ageBacked,snap.ageUnbacked]));
  check('入れても、基準がずれている端末(いつも大きい差)は使わない',(()=>{const p=makeContext(PC,{mh_rhythm_fix_override_v1:'{"inputAgeCap":true}'});p.rhythmInputAgeResetFloor();p.clock.now=1000;p.RHYTHM_TIMING_DIAG.frame(1);p.clock.now=1500;return p.rhythmInputAgeMs(1000,1500)===0;})());
  o.rhythmTouchFixSetOverride('inputAgeCap',null);
  check('上書きをやめると、既定へ戻る',o.rhythmTouchFixOn('inputAgeCap')===false&&o.rhythmInputAgeCapMs()===80);
  const broken=makeContext(PC,{mh_rhythm_fix_override_v1:'{壊れた'});
  check('壊れた保存値でも落ちず、既定のまま',broken.rhythmTouchFixOn('inputAgeCap')===false);
  check('名前の無い直し方・allPlatforms は上書きできない',o.rhythmTouchFixSetOverride('そんな名前',true)===false&&o.rhythmTouchFixSetOverride('allPlatforms',true)===false);
}
// 4. 本体のつなぎ
check('取りこぼしの回収は、ゲームが直前に本当に止まったときだけ長くする',/const rhythmMissReclaimMs=\(\)=>RHYTHM_INPUT_MATCH_WINDOW_MS\+\(rhythmTouchFixOn\('inputAgeCap'\)&&RHYTHM_TIMING_DIAG\.recentStall\(RHYTHM_RECLAIM_WIDE_WINDOW_MS\)\?RHYTHM_INPUT_AGE_CAP_WIDE_MS:RHYTHM_INPUT_AGE_MAX_MS\);/.test(runtime)&&/const RHYTHM_MISS_RECLAIM_MS=rhythmMissReclaimMs\(\);/.test(play));
check('曲の時計の止まったコマを、コマごとに、元の時計で数える',/RHYTHM_TIMING_DIAG\.frame\(songTimeMs,typeof run\.audio\.rawSongTimeMs==='function'\?run\.audio\.rawSongTimeMs\(\):null\)/.test(play)&&/rawSongTimeMs:\(\)=>rawSongTimeSeconds\(\)\*1000/.test(audio));
check('演奏の始めに数え直し、端末の音の事情を入れる',/RHYTHM_TIMING_DIAG\.reset\(\);RHYTHM_TIMING_DIAG\.meta\(audio\.info\?\.\(\)\);RHYTHM_TOUCH_BRIDGE\.reset\(\)/.test(play));
check('診断の行へ timing を入れる',/timing:RHYTHM_TIMING_DIAG\.snapshot\(\)/.test(play));
check('演奏の始めに、ゲームが記録から直し方の入れ切りを決める',/rhythmTouchFixAutoSet\(rhythmTouchFixAutoFrom\(await storeGet\(RHYTHM_TOUCH_DIAG_KEY,\[\]\)\)\)/.test(play));
check('人が触るパネルは置かない(人の手で調整する前提にしない)',!/RhythmFixOverridePanel/.test(play)&&!/RhythmFixOverridePanel/.test(app));
check('アプリを離れたら数え、直し方が入っていれば一時停止する',/visibilitychange/.test(play)&&/RHYTHM_TIMING_DIAG\.hidden\(\)/.test(play)&&/rhythmTouchFixOn\('autoPauseOnHidden'\)\)pause\(\)/.test(play));
check('音の時計の直し方(smoothSongClock)は、入っていないときは ctx.currentTime から作った値のまま',/const rawSongTimeSeconds=\(\)=>Math\.min\((?:buffer\.)?duration,Math\.max\(0,offsetSeconds\+\(playing\?ctx\.currentTime-startedAt-outputLatencySeconds:0\)\)\);/.test(audio)&&/if\(!playing\|\|!rhythmTouchFixOn\('smoothSongClock'\)\|\|typeof performance==='undefined'\)\{smoothPerf=0;return raw;\}/.test(audio));
check('端末の音の事情(info)を返す',/info:\(\)=>\(\{outLatMs:/.test(audio)&&/headMs/.test(audio));

// 5. 報告ツール
{
  const d=require('./rhythm-touch-diag.js');
  const mk=(platform,n,t,song='haruka')=>Array.from({length:n},(_,i)=>({platform,device_key:'d'+i,song_id:song,note_count:300,created_at:new Date().toISOString(),stats:{touchStarts:300,timing:t}}));
  const rows=[...mk('ios',12,{ageHist:[250,20,10,12,6,2],ageCapped:20,frames:5000,stalls:300,hidden:1,pen:0,outLatMs:0,baseLatMs:10,hasTs:false,headMs:140}),...mk('android',12,{ageHist:[300,0,0,0,0,0],ageCapped:0,frames:5000,stalls:5,hidden:0,pen:0,outLatMs:60,baseLatMs:20,hasTs:true,headMs:103})];
  const lines=d.timingLines(d.timingSummary(rows));
  check('報告ツール: 遅れて届いた入力・止まったコマ・離れた曲を見つけ、直し方を出す',JSON.stringify(d.timingFixesFor(lines))===JSON.stringify(['inputAgeCap','smoothSongClock','autoPauseOnHidden']),JSON.stringify(d.timingFixesFor(lines)));
  check('報告ツール: iPhone の出力遅延が小さい疑い・曲の頭の差を見つける',lines.some(l=>/出力遅延/.test(l.text))&&lines.some(l=>/曲の頭の無音/.test(l.text)));
  const calm=mk('ios',12,{ageHist:[300,0,0,0,0,0],ageCapped:0,frames:5000,stalls:5,hidden:0,pen:0});
  check('報告ツール: 問題のない記録では何も疑わない',d.timingLines(d.timingSummary(calm)).every(l=>l.level!=='found'));
  check('報告ツール: 記録が少ないあいだは判定しない',d.timingLines(d.timingSummary(mk('ios',3,{ageHist:[1,0,0,0,0,0],frames:10,stalls:0}))).some(l=>l.level==='wait'));
}

// 6. 同期の総点検(2026-11-11)
//   本番の記録で、曲の時計の直し(smoothSongClock)が入ったり切れたりをくり返していた(入れている間は、なめらかにした後の時計で止まりを数えるので 0 になり、自分で切れる)。
//   遅れて届いた入力の時刻を信じてよいかを決める数と、自分の touchstart なしに見えた指の内訳も足した。どれも判定には使わない
{
  const o=makeContext(IPHONE);o.RHYTHM_TIMING_DIAG.reset();
  // 元の時計は 100,100,120,120,140… と2コマに1回止まる。画面の時計はなめらかに進む
  [[100,100],[108,100],[116,120],[124,120],[132,140],[140,140]].forEach(([shown,raw])=>o.RHYTHM_TIMING_DIAG.frame(shown,raw));
  const s=o.RHYTHM_TIMING_DIAG.snapshot();
  check('止まったコマは元の時計で数える(なめらかにした時計を渡しても 0 にならない)',s.frames===6&&s.stalls===3&&s.stallsShown===0,JSON.stringify({frames:s.frames,stalls:s.stalls,shown:s.stallsShown}));
  // 直しを入れた回の記録だけが20曲たまっても、自分で切れない
  const onRows=Array.from({length:20},()=>({stats:{timing:{frames:5000,stalls:Math.round(5000*s.stalls/s.frames)}}}));
  check('直しを入れた回の記録だけになっても、入れ切りの決めは「入れる」のまま(くり返さない)',o.rhythmTouchFixAutoFrom(onRows).smoothSongClock===true);
  o.RHYTHM_TIMING_DIAG.reset();[100,100,108].forEach(v=>o.RHYTHM_TIMING_DIAG.frame(v));
  check('元の時計を渡さない呼び方は今までどおり',o.RHYTHM_TIMING_DIAG.snapshot().stalls===1&&o.RHYTHM_TIMING_DIAG.snapshot().stallsShown===1);
  // 遅れて届いた入力で取れた単押し
  o.rhythmInputAgeResetFloor();o.RHYTHM_TIMING_DIAG.reset();
  o.clock.now=1010;check('ふつうの入力の補正は今までどおり',o.rhythmInputAgeMs(1000,1010)===10);
  o.RHYTHM_TIMING_DIAG.bias(-20);
  o.clock.now=5000;o.RHYTHM_TIMING_DIAG.frame(1);o.clock.now=5005;
  check('遅れて届いた入力(200ms・コマは来ていた)は、iPhone ではふだんの遅れ(25ms)+10ms だけ戻す',o.rhythmInputAgeMs(4805,5005)===35);
  o.RHYTHM_TIMING_DIAG.bias(95);
  o.clock.now=5100;o.RHYTHM_TIMING_DIAG.bias(-25);
  const t=o.RHYTHM_TIMING_DIAG.snapshot();
  check('遅れた入力で取れた単押しは別に数え、合図の時刻まで戻したときのずれも残す',t.lateN===1&&t.lateActMs===95&&t.lateFullMs===-70&&t.lateExMs===165,JSON.stringify({n:t.lateN,act:t.lateActMs,full:t.lateFullMs,ex:t.lateExMs}));
  check('ふだんのずれ(biasMs)には混ぜない',t.biasN===2&&t.biasMs===-20,JSON.stringify({n:t.biasN,ms:t.biasMs}));
  o.clock.now=6010;o.rhythmInputAgeMs(6000,6010);o.RHYTHM_TIMING_DIAG.bias(-30);
  check('次のふつうの入力では消える',o.RHYTHM_TIMING_DIAG.snapshot().lateN===1&&o.RHYTHM_TIMING_DIAG.snapshot().biasN===3);
  check('診断の大きさは小さいまま',JSON.stringify(o.RHYTHM_TIMING_DIAG.snapshot()).length<480,String(JSON.stringify(o.RHYTHM_TIMING_DIAG.snapshot()).length));
  // 突き合わせの足した数
  const bridgeBlock=pick(/const RHYTHM_TOUCH_BRIDGE_WAIT_MS=45;[\s\S]*?const RHYTHM_TOUCH_BRIDGE=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/);
  const bctx={};vm.createContext(bctx);vm.runInContext(`${bridgeBlock}\nthis.B=RHYTHM_TOUCH_BRIDGE;`,bctx);const B=bctx.B;
  B.touchStart(1,100,700,1000,1005,5,{edgePx:10,live:1});B.touchStart(2,200,400,1000,1120,120,{edgePx:200,live:2});B.touchStart(3,200,400,1000,1400,400,{edgePx:30,live:2});
  let b=B.snapshot();
  check('遅れて届いた touchstart の分布・ふちからの近さ・ほかの指の有無を数える',JSON.stringify(b.lateHist)==='[0,1,0,1]'&&JSON.stringify(b.edgeAll)==='[1,1,0,1]'&&JSON.stringify(b.edgeLate)==='[0,1,0,1]'&&b.multiAll===2&&b.multiLate===2&&b.lateDelivery===2,JSON.stringify(b));
  B.reset();B.lateStart({id:7,type:'touchmove',stamp:2000,back:false});B.lateStart({id:8,type:'touchstart',stamp:2000,back:false});B.lateStart({id:9,type:'touchend',stamp:2000,back:true,guarded:true});
  check('自分の touchstart なしに見えた指の内訳を数える(lateStart の数え方は今までどおり)',(b=B.snapshot()).lateStart===2&&b.lsByMove===1&&b.lsByStart===1&&b.lsBack===1&&b.lsBackGuard===1&&b.lsByEnd===0,JSON.stringify(b));
  check('あとから届いた自分の touchstart は数え直さず、時刻の差を残す',B.lateFollow(7,1950)===true&&B.lateFollow(7,1950)===false&&B.lateFollow(99,1)===false&&(b=B.snapshot()).lsFollow===1&&b.lsFollowEarlier===1&&b.lsFollowMaxMs===50,JSON.stringify(b));
  check('足した数を入れても、突き合わせの数は小さい',JSON.stringify(B.snapshot()).length<520,String(JSON.stringify(B.snapshot()).length));
  // 演奏画面のつなぎ
  check('離しの合図なしに消えた指が戻っても、iPhone では新しく押した扱いにしない',/const changedStarts=e\.type==='touchstart'\?Array\.from\(e\.changedTouches\|\|\[\]\):null;/.test(play)&&/const ownStart=e\.type==='touchstart'&&changedStarts\.some\(t=>t\.identifier===touch\.identifier\);/.test(play)&&/guarded=back&&rhythmTouchPlatform\(\)==='ios'/.test(play)&&/if\(guarded\)\{RHYTHM_INPUT_REC\.event\('back',\{key:inputKey\}\);return;\}/.test(play));
  check('消えた指を覚えるのは、自分の離しの合図が無かったときだけ',/if\(!ownEnd\)\{current\.droppedNoEnd=current\.droppedNoEnd\|\|new Map\(\);/.test(play));
  check('戻ったと見る長さは 1.5秒',/const RHYTHM_TOUCH_BACK_MS=1500;/.test(runtime));
  // 報告ツール
  const d=require('./rhythm-touch-diag.js');
  const row=(dev,fixes,timing,extra={})=>({platform:'ios',device_key:dev,song_id:'haruka',note_count:300,created_at:new Date().toISOString(),stats:{touchStarts:300,fixes,timing,...extra}});
  const flap=[...Array.from({length:5},()=>row('a',['smoothSongClock'],{frames:5000,stalls:0})),...Array.from({length:4},()=>row('a',[],{frames:5000,stalls:400}))];
  check('報告ツール: 入ったり切れたりしている端末を見つける',d.syncLines(d.syncSummary(flap)).some(l=>/入ったり切れたり/.test(l)&&/1台/.test(l)));
  const steady=Array.from({length:9},()=>row('a',['smoothSongClock'],{frames:5000,stalls:400,stallsShown:2}));
  check('報告ツール: 入れたままの端末は疑わず、画面の時計の止まりで効き目を見る',d.syncLines(d.syncSummary(steady)).every(l=>!/入ったり切れたり/.test(l))&&d.syncLines(d.syncSummary(steady)).some(l=>/^◎/.test(l)&&/画面に出している時計/.test(l)));
  const trust=Array.from({length:6},()=>row('a',[],{frames:5000,stalls:0,biasN:200,biasMs:-30,lateN:6,lateActMs:60,lateFullMs:-28,lateExMs:90},{lateHist:[1,2,2,1],edgeAll:[10,10,10,270],edgeLate:[3,2,0,1],multiAll:60,multiLate:5,lateDelivery:6}));
  const tl=d.syncLines(d.syncSummary(trust));
  check('報告ツール: 合図の時刻まで戻したほうがふだんのずれに近ければ「時刻は本当」と出す',tl.some(l=>/合図の時刻は本当に指の触れた時刻/.test(l)),tl.join(' | ').slice(0,200));
  check('報告ツール: 遅れがふちに寄っていれば出す',tl.some(l=>/^●/.test(l)&&/ふち/.test(l)));
  const stale=Array.from({length:6},()=>row('a',[],{frames:5000,stalls:0,biasN:200,biasMs:-30,lateN:6,lateActMs:-27,lateFullMs:-120,lateExMs:90},{lateHist:[0,0,0,0]}));
  check('報告ツール: いまの判定のほうが近ければ「時刻だけ古い」と出す',d.syncLines(d.syncSummary(stale)).some(l=>/合図の時刻だけ古い/.test(l)));
}

// 7. 同期の総点検 2本目(2026-11-14・社長が案A を選んだ)
//   本番の記録(iPhone 107曲・4台)で、80ms を超えて遅れて届いた入力の合図の時刻は古すぎて当てにならないと分かった(取れた単押し 751回が、ふだんより約49ms 早い)。
//   iPhone だけ、そういう入力と「別の指の合図の中で初めて見えた指」は、その端末のふだんの遅れ(直近64回の中央値・上限50ms)だけ戻す。判定の窓・スコアは変えない
{
  const o=makeContext(IPHONE);o.rhythmInputAgeResetFloor();o.RHYTHM_TIMING_DIAG.reset();
  check('標準: lateStampTypical は iPhone だけに入っている',o.RHYTHM_TOUCH_FIXES.lateStampTypical===true&&o.rhythmTouchFixOn('lateStampTypical')===true&&makeContext(PC).rhythmTouchFixOn('lateStampTypical')===false);
  check('ふだんの遅れ: 8回たまるまでは 25ms',o.rhythmInputAgeTypicalMs()===25);
  [12,14,16,18,20,22,24,26,28].forEach((age,i)=>o.rhythmInputAgeMs(1000*(i+1),1000*(i+1)+age));
  check('ふだんの遅れ: 80ms 以下の遅れの中央値',o.rhythmInputAgeTypicalMs()===20,String(o.rhythmInputAgeTypicalMs()));
  o.clock.now=20000;o.RHYTHM_TIMING_DIAG.frame(1);o.clock.now=20005;
  check('iPhone: コマは来ていたのに 150ms 古い入力は、ふだんの遅れ(20ms)+10ms だけ戻す',o.rhythmInputAgeMs(19855,20005)===30);
  check('80ms を超えた遅れは、ふだんの遅れの数に入れない',o.rhythmInputAgeTypicalMs()===20);
  check('iPhone: 80ms 以下の遅れは今までどおりそのまま戻す',o.rhythmInputAgeMs(30000,30060)===60);
  // 本当にコマが止まっていたとき(直前のコマが遅れの6割以上前)は今までどおり 80ms
  o.clock.now=40000;o.RHYTHM_TIMING_DIAG.frame(2);o.clock.now=40200;
  check('iPhone: その間コマが本当に止まっていた遅れ(200ms)は、今までどおり 80ms 戻す',o.rhythmInputAgeMs(40000,40200)===80);
  // 上限 50ms
  const hi=makeContext(PC);hi.rhythmInputAgeResetFloor();hi.rhythmInputAgeMs(100,110);for(let i=0;i<12;i++)hi.rhythmInputAgeMs(1000*(i+2),1000*(i+2)+70);
  check('ふだんの遅れの上限は 50ms',hi.rhythmInputAgeTypicalMs()===50,String(hi.rhythmInputAgeTypicalMs()));
  // 別の指の合図の中で初めて見えた指
  check('見えた指: 合図の遅れがふだんより大きければ、ふだんの遅れまで',o.rhythmRevealedAgeMs(64)===o.rhythmInputAgeTypicalMs()&&o.rhythmRevealedAgeMs(5)===5);
  {const p=makeContext(PC);check('見えた指: iPhone 以外は合図の遅れのまま(今までどおり)',p.rhythmRevealedAgeMs(64)===64&&p.rhythmRevealedAgeMs(0)===0);}
  // 上書きで切れば前の動き
  o.rhythmTouchFixSetOverride('lateStampTypical',false);o.clock.now=50000;o.RHYTHM_TIMING_DIAG.frame(3);o.clock.now=50005;
  check('上書きで切ると、前の動き(80ms)へ戻る',o.rhythmInputAgeMs(49855,50005)===80&&o.rhythmRevealedAgeMs(64)===64);
  o.rhythmTouchFixSetOverride('lateStampTypical',null);
  // 足した数(50〜80ms の帯・見えた指)
  const d=makeContext(IPHONE);d.rhythmInputAgeResetFloor();d.RHYTHM_TIMING_DIAG.reset();
  [10,10,10,10,10,10,10,10,10].forEach((age,i)=>d.rhythmInputAgeMs(1000*(i+1),1000*(i+1)+age));
  d.clock.now=20060;d.rhythmInputAgeMs(20000,20060);d.RHYTHM_TIMING_DIAG.bias(-70);
  d.clock.now=21000;d.rhythmInputAgeMs(20995,21000);d.RHYTHM_TIMING_DIAG.revealed(true);d.RHYTHM_TIMING_DIAG.bias(-33);d.RHYTHM_TIMING_DIAG.revealed(false);d.RHYTHM_TIMING_DIAG.bias(-31);
  const t=d.RHYTHM_TIMING_DIAG.snapshot();
  check('50〜80ms 遅れた入力で取れた単押しを数え、ふだんの遅れだけ戻したときのずれも残す(biasMs にも今までどおり入る)',t.midN===1&&t.midActMs===-70&&t.midTypMs===-60&&t.biasN===2&&t.staleV===2,JSON.stringify({n:t.midN,act:t.midActMs,typ:t.midTypMs,biasN:t.biasN}));
  check('見えた指で取れた単押しは別に数え、biasMs に混ぜない',t.revN===1&&t.revActMs===-33);
  check('診断の大きさは小さいまま(足したあと)',JSON.stringify(t).length<600,String(JSON.stringify(t).length));
  // 曲の時計の直しを、その曲の中で入れる
  const c=makeContext(PC);c.RHYTHM_TIMING_DIAG.reset();c.rhythmTouchFixAutoSet({});
  for(let i=0;i<170;i++)c.RHYTHM_TIMING_DIAG.frame(i*8,Math.floor(i/2)*16);
  check('時計の直し: 3秒ぶん(180コマ)読むまでは決めない',c.rhythmSmoothClockLiveCheck()===false&&c.rhythmTouchFixOn('smoothSongClock')===false);
  for(let i=170;i<200;i++)c.RHYTHM_TIMING_DIAG.frame(i*8,Math.floor(i/2)*16);
  check('時計の直し: 元の時計の止まりが 2% 以上なら、その曲の中で入れる',c.rhythmSmoothClockLiveCheck()===true&&c.rhythmTouchFixOn('smoothSongClock')===true&&c.RHYTHM_TIMING_DIAG.snapshot().smoothLive===200);
  check('時計の直し: 入れたあとは何もしない',c.rhythmSmoothClockLiveCheck()===false);
  const calm=makeContext(PC);calm.RHYTHM_TIMING_DIAG.reset();calm.rhythmTouchFixAutoSet({});for(let i=0;i<400;i++)calm.RHYTHM_TIMING_DIAG.frame(i*8,i*8);
  check('時計の直し: 止まらない端末では入れない',calm.rhythmSmoothClockLiveCheck()===false&&calm.rhythmTouchFixOn('smoothSongClock')===false);
  const off=makeContext(PC);off.RHYTHM_TIMING_DIAG.reset();off.rhythmTouchFixAutoSet({});off.rhythmTouchFixSetOverride('smoothSongClock',false);for(let i=0;i<300;i++)off.RHYTHM_TIMING_DIAG.frame(i*8,Math.floor(i/2)*16);
  check('時計の直し: デバッグの上書きで切ってある端末では入れない',off.rhythmSmoothClockLiveCheck()===false&&off.rhythmTouchFixOn('smoothSongClock')===false);
  // 演奏画面のつなぎ
  check('毎コマ、その曲の中で時計の直しを入れるかを見る',/RHYTHM_TIMING_DIAG\.frame\(songTimeMs,[^;]*\);rhythmSmoothClockLiveCheck\(\);/.test(play));
  check('見えた指だけ分けて、ふだんの遅れより古くは戻さない',/const revealedStart=!ownStart;/.test(play)&&/\.\.\.\(revealedStart\?\{revealed:true\}:\{\}\)/.test(play)&&/const revealedStarts=rhythmTouchFixOn\('lateStampTypical'\)\?starts\.filter\(s=>s\.revealed\):\[\];/.test(play)&&/if\(!revealedStarts\.length\)\{if\(starts\.length\)inputStarts\(starts,ageMs\);\}/.test(play)&&/inputStarts\(revealedStarts,rhythmRevealedAgeMs\(ageMs\)\)/.test(play));
  check('判定の窓は変えていない(MARVELOUS 55・EXCELLENT 100・GREAT 150・GOOD 170・BAD 185)',/id:'MARVELOUS', windowMs:55,/.test(runtime)&&/id:'EXCELLENT', windowMs:100,/.test(runtime)&&/id:'GREAT', windowMs:150,/.test(runtime)&&/id:'GOOD', windowMs:170,/.test(runtime)&&/id:'BAD', windowMs:185,/.test(runtime));
  // 報告ツール
  const dd=require('./rhythm-touch-diag.js');
  const row=(fixes,timing)=>({platform:'ios',device_key:'a',song_id:'haruka',note_count:300,created_at:new Date().toISOString(),stats:{touchStarts:300,fixes,lateHist:[0,0,0,0],timing:{frames:5000,stalls:0,biasN:200,biasMs:-38,...timing}}});
  const good=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row(['lateStampTypical'],{lateN:6,lateActMs:-41,lateFullMs:-150,lateExMs:90}))));
  check('報告ツール: 直しのあと、ずれがふだんの ±15ms に入っていれば「効いている」',good.some(l=>/^◎/.test(l)&&/lateStampTypical/.test(l)),good.join(' | ').slice(0,200));
  const bad=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row(['lateStampTypical'],{lateN:6,lateActMs:5,lateFullMs:-150,lateExMs:90}))));
  check('報告ツール: 外れていれば「戻すことを考える」',bad.some(l=>/^▲/.test(l)&&/false へ戻す/.test(l)));
  const mid=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row(['lateStampTypical'],{midN:6,midActMs:-70,midTypMs:-36}))));
  check('報告ツール: 50〜80ms の帯も古いと分かれば出す',mid.some(l=>/^●/.test(l)&&/この帯も合図の時刻が古い/.test(l)));
}

// 8. 案B(2026-11-17・社長が選んだ): iPhone で、コマは来ていたのに 50ms を超えて古い入力は「ふだんの遅れ + 10ms」だけ戻す(80ms 超の帯も同じ・上限 60ms・合図の遅れより多くは戻さない)
//   11/14 の直しのあとの記録(iPhone 123曲・6台)で、50〜80ms の帯も合図の時刻が古いと分かった(合図の時刻まで戻すと ふだんより 29ms 早い・6台とも同じ向き)
{
  const o=makeContext(IPHONE);o.rhythmInputAgeResetFloor();o.RHYTHM_TIMING_DIAG.reset();
  [12,14,16,18,20,22,24,26,28].forEach((age,i)=>o.rhythmInputAgeMs(1000*(i+1),1000*(i+1)+age));
  o.clock.now=20000;o.RHYTHM_TIMING_DIAG.frame(1);o.clock.now=20005;
  check('iPhone: コマは来ていたのに 60ms 古い入力は、ふだんの遅れ(20ms)+10ms だけ戻す',o.rhythmInputAgeMs(19945,20005)===30);
  check('その入力は、ふだんの遅れの数に入れない',o.rhythmInputAgeTypicalMs()===20);
  check('iPhone: 50ms 以下の遅れは今までどおりそのまま戻す',o.rhythmInputAgeMs(19960,20005)===45);
  o.clock.now=30000;o.RHYTHM_TIMING_DIAG.frame(2);o.clock.now=30060;
  check('iPhone: その間コマが本当に止まっていた 60ms の遅れは、今までどおりそのまま戻す',o.rhythmInputAgeMs(30000,30060)===60);
  const p=makeContext(PC);p.rhythmInputAgeResetFloor();p.rhythmInputAgeMs(1000,1010);p.clock.now=20000;p.RHYTHM_TIMING_DIAG.frame(1);p.clock.now=20005;
  check('パソコン・Android: 60ms 古い入力は今までどおりそのまま戻す',p.rhythmInputAgeMs(19945,20005)===60);
  // 上限 60ms・合図の遅れより多くは戻さない(ふだんの遅れが上限の 50ms の端末)
  const hi=makeContext(IPHONE);hi.rhythmInputAgeResetFloor();hi.rhythmInputAgeMs(100,110);for(let i=0;i<12;i++)hi.rhythmInputAgeMs(1000*(i+2),1000*(i+2)+48);
  hi.clock.now=50000;hi.RHYTHM_TIMING_DIAG.frame(1);hi.clock.now=50005;
  check('戻す長さの上限は 60ms',hi.rhythmInputAgeTypicalMs()===48&&hi.rhythmInputAgeMs(49805,50005)===58&&hi.rhythmInputAgeStaleMs(500)===58);
  check('合図の遅れより多くは戻さない',hi.rhythmInputAgeMs(49950,50005)===55);
  o.rhythmTouchFixSetOverride('lateStampTypical',false);o.clock.now=40000;o.RHYTHM_TIMING_DIAG.frame(3);o.clock.now=40005;
  check('上書きで切ると、前の動き(60ms はそのまま・80ms 超は 80ms)へ戻る',o.rhythmInputAgeMs(39945,40005)===60&&o.rhythmInputAgeMs(39855,40005)===80);
  o.rhythmTouchFixSetOverride('lateStampTypical',null);
  // 曲の頭の 0 のコマは、その曲の中で時計の直しを入れるかの数に入れない
  const c=makeContext(PC);c.RHYTHM_TIMING_DIAG.reset();c.rhythmTouchFixAutoSet({});
  for(let i=0;i<12;i++)c.RHYTHM_TIMING_DIAG.frame(0,0);for(let i=1;i<300;i++)c.RHYTHM_TIMING_DIAG.frame(i*16,i*16);
  check('時計の直し: 曲の頭で時計が 0 のままのコマは「止まり」と数えない(止まりやすくない端末で入らない)',c.rhythmSmoothClockLiveCheck()===false&&c.RHYTHM_TIMING_DIAG.snapshot().stalls===11&&c.RHYTHM_TIMING_DIAG.stallShare().share===0);
  // 報告ツール
  const dd=require('./rhythm-touch-diag.js');
  const row=timing=>({platform:'ios',device_key:'a',song_id:'haruka',note_count:300,created_at:new Date().toISOString(),stats:{touchStarts:300,fixes:['lateStampTypical'],lateHist:[0,0,0,0],timing:{frames:5000,stalls:0,biasN:200,biasMs:-38,staleV:2,...timing}}});
  const good=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row({midN:6,midActMs:-31,midTypMs:-41,lateN:6,lateActMs:-40,lateFullMs:-150,lateExMs:90}))));
  check('報告ツール: 案B のあとの 50〜80ms の帯のずれを出す(±15ms なら効いている)',good.some(l=>/^◎/.test(l)&&/案B/.test(l)&&/50〜80ms/.test(l)),good.join(' | ').slice(0,300));
  check('報告ツール: 案B のあとの行は、前の比べ(この帯も古い)に混ぜない',good.every(l=>!/この帯も合図の時刻が古い/.test(l)));
}

// 9. r1117-002(2026-11-17・iPhone の両手の高速交互タップの抜け・社長「まず数える」)
//   ①取り戻して離した接触の近くの新しい接触を無視しない(正当な遅着は今までどおり無視) ②番号 0 の指 ③数えるもの(endOnly・経路・MISS の単押しの内訳・50〜80ms のほかの指あり/なし)
{
  const bridgeBlock=pick(/const RHYTHM_TOUCH_BRIDGE_WAIT_MS=45;[\s\S]*?const RHYTHM_TOUCH_BRIDGE=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/);
  const mk=()=>{const c={};vm.createContext(c);vm.runInContext(`${bridgeBlock}\nthis.B=RHYTHM_TOUCH_BRIDGE;`,c);return c.B;};
  let B=mk();B.pointerDown(1,100,100,1000,1000);B.pointerUp(1,1020,1020);B.sweep(1050);
  check('取り戻して離した接触の近くに、離したあとの時刻で来た新しい接触は無視しない',B.touchStart(2,100,100,1100,1100,0)==='normal'&&B.isIgnoredTouch(2)===false&&B.snapshot().newAfterRecovered===1&&B.snapshot().ignoredLateTouches===0);
  B=mk();B.pointerDown(1,100,100,1000,1000);B.pointerUp(1,1020,1020);B.sweep(1050);
  check('正当な遅着(同じ接触・時刻は押した時)は今までどおり無視する(二重に取らない)',B.touchStart(11,100,100,1000,1100,100)==='ignore'&&B.isIgnoredTouch(11)===true);
  check('そのあとの同じ場所の新しい接触は通す(1つの取り戻しに結ぶのは1本だけ)',B.touchStart(12,100,100,1200,1200,0)==='normal');
  B=mk();B.pointerDown(1,100,100,1000,1000);B.sweep(1050);
  check('まだ離していない取り戻しに遅れて届いたタッチは無視する',B.touchStart(11,101,101,1000,1090,90)==='ignore');
  B=mk();B.pointerDown(1,100,100,1000,1000);B.sweep(1050);B.pointerUp(1,1080,1075);
  check('取り戻したあとで離した接触も、離した時刻を覚える(そのあとの新しい接触は通す・前の時刻の遅着は無視)',B.touchStart(2,100,100,1150,1150,0)==='normal'&&B.touchStart(11,100,100,1002,1160,158)==='ignore');
  B=mk();B.pointerDown(1,100,100,1000,1000);B.sweep(1050);
  const r0=B.touchStart(0,100,100,1000,1060,60),r5=B.touchStart(5,102,101,1001,1070,69);
  check('番号 0 の指を結んだあと、近くの別の接触まで無視しない',r0==='ignore'&&r5==='normal'&&B.isIgnoredTouch(0)===true&&B.isIgnoredTouch(5)===false,JSON.stringify([r0,r5]));
  B=mk();B.pointerDown(1,100,100,1000,1000);B.pointerUp(1,1020,1020);B.sweep(1050);
  check('離れた位置の接触は今までどおり通す',B.touchStart(2,300,100,1100,1100,0)==='normal');
  B=mk();B.endOnly(0);B.endOnly(1);B.endOnly(2);B.route('own');B.route('own');B.route('rev');B.route('rec');B.route('syn');B.route('x');
  let b=B.snapshot();
  check('離しの合図だけ届いた接触と、入力の経路を数える',JSON.stringify(b.endOnly)==='[1,2]'&&JSON.stringify(b.routes)==='[2,1,1,1]',JSON.stringify([b.endOnly,b.routes]));
  B.reset();check('数え直すと 0 に戻る',JSON.stringify(B.snapshot().endOnly)==='[0,0]'&&JSON.stringify(B.snapshot().routes)==='[0,0,0,0]');
  check('足した数を入れても、突き合わせの数は小さい',JSON.stringify(B.snapshot()).length<600,String(JSON.stringify(B.snapshot()).length));
  // MISS になった単押しの内訳
  const missBlock=pick(/const RHYTHM_TAP_MISS_WINDOW_MS=200,[\s\S]*?const rhythmTapMissBreakdown=[\s\S]*?\n\};/);
  const mc={};vm.createContext(mc);vm.runInContext(`${missBlock}\nthis.f=rhythmTapMissBreakdown;`,mc);
  const N=(t,sub,j='MISS',type='TAP')=>({type,timeMs:t,subLane:sub,subLaneWidth:2,_rhythmFinalJudgment:j});
  const notes=[N(1000,2),N(2000,2),N(3000,2),N(4000,2),N(5000,2,'GREAT'),N(6000,2,'MISS','HOLD')];
  const log=[[950,9,7],[1100,10,8],/*1000: 右だけ叩いた=交互の抜け候補*/[2010,3,-1],/*2000: 近くで空打ち*/[2990,2.5,42],/*3000: 近くの入力が別のノーツを取った*/[5000,2,4]];
  const out=mc.f(notes,log);
  check('MISS の単押しを [交互の抜け候補, 別のノーツ, 空打ち, 入力なし] に分ける(TAP の MISS だけ)',JSON.stringify(out)==='[1,1,1,1]',JSON.stringify(out));
  check('記録が無い・壊れていても落ちない',JSON.stringify(mc.f(notes,null))==='[0,0,0,4]'&&JSON.stringify(mc.f(null,[[1,2]]))==='[0,0,0,0]');
  // 50〜80ms の帯: ほかの指あり/なし
  const d=makeContext(IPHONE);d.rhythmInputAgeResetFloor();d.RHYTHM_TIMING_DIAG.reset();
  [10,10,10,10,10,10,10,10,10].forEach((age,i)=>d.rhythmInputAgeMs(1000*(i+1),1000*(i+1)+age));
  d.RHYTHM_TIMING_DIAG.liveTouches(2);d.clock.now=20060;d.rhythmInputAgeMs(20000,20060);d.RHYTHM_TIMING_DIAG.bias(-40);
  d.RHYTHM_TIMING_DIAG.liveTouches(1);d.clock.now=21060;d.rhythmInputAgeMs(21000,21060);d.RHYTHM_TIMING_DIAG.bias(-20);
  const t=d.RHYTHM_TIMING_DIAG.snapshot();
  check('50〜80ms の帯の単押しを、ほかの指あり/なしで分ける',t.midN===2&&t.midMultiN===1&&t.midMultiActMs===-40&&t.midSingleN===1&&t.midSingleActMs===-20,JSON.stringify({n:t.midN,mn:t.midMultiN,ma:t.midMultiActMs,sn:t.midSingleN,sa:t.midSingleActMs}));
  check('診断の大きさは小さいまま(足したあと)',JSON.stringify(t).length<700,String(JSON.stringify(t).length));
  // 演奏画面のつなぎ
  check('離しの合図だけ届いた接触を数える(一覧から消えていた指の遅れた離しは数えない)',/if\(e\.type==='touchend'\|\|e\.type==='touchcancel'\)Array\.from\(e\.changedTouches\|\|\[\]\)\.forEach\(t=>\{\s*RHYTHM_TOUCH_BRIDGE\.forgetTouch\(t\.identifier,e\.timeStamp\);\s*const key=rhythmInputKey\('touch',t\.identifier\);if\(current\.activeTouchInputs\.has\(key\)\)return;if\(current\.droppedNoEnd\?\.has\(key\)\)\{current\.droppedNoEnd\.delete\(key\);return;\}RHYTHM_TOUCH_BRIDGE\.endOnly\(/.test(play));
  check('入力の経路を数える(自分の touchstart・見えた指・取り戻し・疑似タップ)',/RHYTHM_TOUCH_BRIDGE\.route\(revealedStart\?'rev':'own'\)/.test(play)&&/RHYTHM_TOUCH_BRIDGE\.route\('rec'\)/.test(play)&&/RHYTHM_TOUCH_BRIDGE\.route\('syn'\)/.test(play));
  check('入力の時刻・位置・取ったノーツを覚え、診断の行へ内訳を入れる',/log\.push\(\[now,Number\(input\.subLaneCoordinate\),target\?Number\(target\.index\):-1,/.test(play)&&/tapMiss:rhythmTapMissBreakdown\(notes,inputLog\)/.test(play)&&/inputLog:run\.inputLog/.test(play));
  // 報告ツール
  const dd=require('./rhythm-touch-diag.js');
  const row=(extra,timing={})=>({platform:'ios',device_key:'a',app_build:'2026-11-17 13:00',song_id:'haruka',difficulty:'MASTER',note_count:300,created_at:new Date().toISOString(),stats:{touchStarts:300,fixes:['lateStampTypical'],lateHist:[0,0,0,0],misses:10,...extra,timing:{frames:5000,stalls:0,biasN:200,biasMs:-38,staleV:2,...timing}}});
  const lines=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row({endOnly:[1,5],routes:[280,15,0,200],tapMiss:[4,1,2,1]}))));
  check('報告ツール: 離しの合図だけ届いた接触を 1000タッチあたりで出す',lines.some(l=>/離しの合図だけ届いた接触/.test(l)&&/20\.0/.test(l)),lines.join(' | ').slice(0,400));
  check('報告ツール: MISS の単押しの内訳と、入力の経路を出す',lines.some(l=>/MISS になった単押し/.test(l)&&/交互の抜け候補 24/.test(l))&&lines.some(l=>/入力の経路/.test(l)));
}

// 10. r1117-002 その2(2026-11-29): 交互の抜け候補になった MISS を「遅れて届いた・時刻は合う / 遅れて届いた・合わない / あとにも来ていない」に分ける(数えるだけ)
//   11/24〜11/29 の記録(iPhone 5台・35曲)で、交互の抜け候補は iPhone 0.78 / Android 0.13(1000ノーツあたり)。合図が届いていないのか、0.2秒以上遅れて届いているのかを分ける
{
  const blk=pick(/const RHYTHM_TAP_MISS_WINDOW_MS=200,[\s\S]*?const rhythmTapMissAltBreakdown=[\s\S]*?\n\};/);
  const mc={};vm.createContext(mc);vm.runInContext(`${blk}\nthis.alt=rhythmTapMissAltBreakdown;this.all=rhythmTapMissBreakdown;`,mc);
  const N=(t,sub,j='MISS',type='TAP')=>({type,timeMs:t,subLane:sub,subLaneWidth:2,_rhythmFinalJudgment:j});
  const notes=[N(1000,2),N(3000,2),N(5000,2),N(7000,2),N(9000,2),N(11000,2,'GREAT'),N(13000,2,'MISS','HOLD')];
  const log=[
    [1010,10,7,0],[1400,2.5,-1,390],        // 1000: 右は叩いた。同じ位置に 0.4秒あとの空打ち。合図の時刻まで戻すと 1010 → ぴったり
    [3005,10,8,0],[3350,3,21,340],          // 3000: あとの入力は次のノーツを取ったが、合図の時刻まで戻すと 3010 → ぴったり(1つずれた形)
    [5000,10,9,0],[5450,2,-1,20],           // 5000: あとに空打ちはあるが、合図の時刻まで戻しても 5430 → 合わない
    [7010,10,10,0],                         // 7000: あとにも来ていない
    [9000,2.2,-1,0],                        // 9000: 近くに入力がある(空打ち)= 交互の抜け候補ではない
  ];
  const out=mc.alt(notes,log);
  check('交互の抜け候補を [遅れて届いた・時刻は合う, 遅れて届いた・合わない, あとにも来ていない] に分ける',JSON.stringify(out)==='[2,1,1]',JSON.stringify(out));
  check('今までの内訳(tapMiss)は変わらない(4つ目の値を足しても同じ)',JSON.stringify(mc.all(notes,log))==='[4,0,1,0]'&&JSON.stringify(mc.all(notes,log.map(e=>e.slice(0,3))))==='[4,0,1,0]',JSON.stringify(mc.all(notes,log)));
  check('古い形の記録(3つの値)・記録なしでも落ちない',JSON.stringify(mc.alt(notes,log.map(e=>e.slice(0,3))))==='[0,2,2]'&&JSON.stringify(mc.alt(notes,null))==='[0,0,0]'&&JSON.stringify(mc.alt(null,log))==='[0,0,0]',JSON.stringify(mc.alt(notes,log.map(e=>e.slice(0,3)))));
  // 合図の時刻との差
  const o=makeContext(IPHONE);o.rhythmInputAgeResetFloor();
  o.clock.now=1010;const c1=o.rhythmInputAgeMs(1000,1010);
  check('ふつうの入力は、合図の時刻との差が 0',o.rhythmInputRawExtraFor(c1)===0);
  o.clock.now=5000;o.RHYTHM_TIMING_DIAG.frame(1);o.clock.now=5005;const c2=o.rhythmInputAgeMs(4605,5005);
  check('遅れて届いた入力(400ms・コマは来ていた)は、戻した分(35ms)との差 365ms を残す。判定に使う値は変わらない',c2===35&&o.rhythmInputRawExtraFor(c2)===365,JSON.stringify([c2,o.rhythmInputRawExtraFor(c2)]));
  o.clock.now=5020;
  check('その合図の処理が終わったあと(4ms を超えたら)は使わない',o.rhythmInputRawExtraFor(c2)===0);
  check('入力の記録に差を足し、診断の行へ内訳を入れる',/log\.push\(\[now,Number\(input\.subLaneCoordinate\),target\?Number\(target\.index\):-1,rhythmInputRawExtraFor\(ageMs\)\]\)/.test(play)&&/tapMissAlt:rhythmTapMissAltBreakdown\(notes,inputLog\)/.test(play));
  const dd=require('./rhythm-touch-diag.js');
  const row=extra=>({platform:'ios',device_key:'a',app_build:'2026-11-29 13:00',song_id:'haruka',difficulty:'MASTER',note_count:1000,created_at:new Date().toISOString(),stats:{touchStarts:1000,fixes:['lateStampTypical'],lateHist:[0,0,0,0],misses:10,endOnly:[0,0],routes:[900,20,0,300],tapMiss:[4,3,2,1],...extra,timing:{frames:5000,stalls:0,biasN:200,biasMs:-38,staleV:2}}});
  const a=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row({tapMissAlt:[3,0,1]}))));
  check('報告ツール: 遅れて届いて時刻が合うものが多ければ「拾える」と出す',a.some(l=>/^●/.test(l)&&/交互の抜け候補 24回の内訳/.test(l)&&/合図の時刻まで戻して拾う/.test(l)),a.filter(l=>/交互の抜け候補/.test(l)).join(' | ').slice(0,300));
  const b=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row({tapMissAlt:[0,1,3]}))));
  check('報告ツール: あとにも来ていないものが多ければ「届いていない」と出す',b.some(l=>/交互の抜け候補 24回の内訳/.test(l)&&/合図が届いていない/.test(l)));
}

// 11. r1117-002 その3(2026-11-29・社長の手がかり「両手で叩くと抜けるが、両手で滑らせると抜けない」): 抜けたとき・取れたときで、ノーツの前後に指が離れていたかを数える
{
  const blk=pick(/const RHYTHM_TAP_MISS_WINDOW_MS=200,[\s\S]*?const rhythmTapReleaseBreakdown=[\s\S]*?\n\};/);
  const mc={};vm.createContext(mc);vm.runInContext(`${blk}\nthis.rel=rhythmTapReleaseBreakdown;`,mc);
  const N=(t,sub,j='MISS',type='TAP')=>({type,timeMs:t,subLane:sub,subLaneWidth:2,_rhythmFinalJudgment:j});
  const notes=[N(1000,2),N(3000,2),N(5000,2),N(7000,2),N(9000,2),N(11000,2,'GREAT'),N(13000,2,'GREAT'),N(15000,2,'MISS','HOLD')];
  const log=[[1010,10,7,0],[3005,10,8,0],[5000,10,9,0],[7010,10,10,0],[9000,2.2,-1,0],[11000,2,5,0],[13000,2,6,0]];
  const rel=[[1040,10],          // 1000: 別の位置で、同じ頃に指が離れた
             [2850,2.5],         // 3000: 同じ位置で、150ms 前に指が離れた
             [4960,10],[4900,3], // 5000: 両方
                                 // 7000: どちらも無い
             [9020,10],          // 9000: 交互の抜け候補ではない(近くに入力あり)ので数えない
             [11060,9],          // 11000(取れた): 別の位置
             [12500,9]];         // 13000(取れた): 500ms 前は数えない
  const out=mc.rel(notes,log,rel);
  check('抜けたとき(交互の抜け候補)を [別の位置だけ, 同じ位置だけ, 両方, どちらも無い] に分ける',JSON.stringify(out.alt)==='[1,1,1,1]',JSON.stringify(out.alt));
  check('取れたとき(MISS でない単押し)も同じ分け方で数える(比べる土台)',JSON.stringify(out.hit)==='[1,0,0,1]',JSON.stringify(out.hit));
  check('記録が無くても落ちない',JSON.stringify(mc.rel(notes,log,null).alt)==='[0,0,0,4]'&&JSON.stringify(mc.rel(null,null,null))==='{"alt":[0,0,0,0],"hit":[0,0,0,0]}');
  check('指を離した時刻と位置を覚え(疑似タップは入れない)、診断の行へ入れる',/if\(Array\.isArray\(run\.inputTimes\)&&!RHYTHM_TOUCH_SPAN_RUNTIME\.isSyntheticTapKey\(input\.inputKey\)\)\{const st=run\.inputFeedbackState\?\.get\(input\.inputKey\),rl=run\.releaseLog\|\|\(run\.releaseLog=\[\]\);if\(st&&rl\.length<20000\)rl\.push\(\[now,Number\(st\.subLaneCoordinate\)\]\);\}/.test(play)&&/tapRel:rhythmTapReleaseBreakdown\(notes,inputLog,releaseLog\)/.test(play)&&/releaseLog:run\.releaseLog/.test(play));
  const dd=require('./rhythm-touch-diag.js');
  const row=tapRel=>({platform:'ios',device_key:'a',app_build:'2026-11-29 13:00',song_id:'haruka',difficulty:'MASTER',note_count:1000,created_at:new Date().toISOString(),stats:{touchStarts:1000,fixes:['lateStampTypical'],lateHist:[0,0,0,0],misses:10,endOnly:[0,0],routes:[900,20,0,300],tapMiss:[4,3,2,1],tapMissAlt:[0,1,3],tapRel,timing:{frames:5000,stalls:0,biasN:200,biasMs:-38,staleV:2}}});
  const a=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row({alt:[3,0,0,1],hit:[100,300,20,580]}))));
  check('報告ツール: 抜けたときだけ「別の位置で指が離れていた」が多ければ出す',a.some(l=>/^●/.test(l)&&/別の位置で指が離れていた/.test(l)&&/75\.0%/.test(l)&&/12\.0%/.test(l)),a.filter(l=>/指が離れていた/.test(l)).join(' | ').slice(0,300));
  const b=dd.syncLines(dd.syncSummary(Array.from({length:6},()=>row({alt:[1,0,0,3],hit:[250,300,20,430]}))));
  check('報告ツール: 差が無ければ疑わない',b.some(l=>/^・/.test(l)&&/別の位置で指が離れていた/.test(l)));
}

console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
