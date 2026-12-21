// 流れの速さが変わる譜面(変動・速さの表 scrollChanges)を、どの曲にも同じ物差しで確かめる(2026-11-11 ヘンドウ)。
//
// ① 表を持つ全部の譜面(5難易度・HELL)・ノーツ速度1〜12のどれでも、判定より前に判定線へ触れてしまうノーツが0
//    (止まる・戻るの前後で、ノーツが一度判定線へ着いてから奥へ戻る見え方は読めない)。
//    公開中で残っているものは KNOWN に書き、増えたら止める(公開中の譜面はこの検査では直さない)
// ② 曲の終わりまで止まりっぱなし(最後の区切りが倍率0)の表が無い(Evans の撮影で演奏画面が固まった件。止めて終わるなら 0.1)
// ③ 1コマ(60fps)で動く量の最大が道の LIMIT_PER_FRAME 割以下(一気に来る所も目で追える)
// ④ 変動の口(rhythmScrollFxChart)が決めどおりに表と組を作るか(一般化した例で)
//    ・止まる・戻る間のノーツに組1が付く ・行って戻るの直後のノーツも早触れしないよう組1へ移る ・quiet の区間はノーツを外す ・書かなければ譜面はそのまま
// ⑥ マルチ観戦のレーン(77-screen-rhythm-multi.jsx の RhythmWatchLane)は、演奏画面と同じ位置で流す(2026-11-11 社長が選択)。
//    観戦用の位置 rhythmScrollLocal が、演奏画面の rhythmScrollPos と全譜面・全組で一致し、表の無い譜面は null。レーンがそれを使っている
// ⑤ 変動の口を使った譜面(scrollFx を持つ)は、演出の時刻が読めて種類が正しく、区間が重ならない
// ⑦ 止まる所だけ 0.15秒で滑らかに・一気に来る所の勢いは今のまま・描くための時計(2026-12-05 r1205-020)
// ⑧ 流れの演出は「音楽に合って理不尽でない」範囲に(2026-12-05 r1205-062 追記2・手本は公開中の6曲 LAMIA・3y3s・NNRT・Sheriruth・Grievous Lady・Evans)。
//    書き方や種類の名前ではなく、出来上がった流れの速さを演出1つずつ測る(数では縛らない・追記4): 一気に来る演出は止まり始めから2.5拍以上・山15倍まで、
//    叩くノーツは判定の前0.3秒に15倍より速く動かない(目で追える)、1拍以上続ける速さは0.5〜1.6倍。前の Thunderbolt・Almagest(悪い例 FX_BAD_OLD)が止まることも毎回確かめる。名前を挙げた例外は無い
// ⑨ HELL は手本の2曲(Sheriruth・Grievous Lady)に寄せる: まだ控えに無い HELL(作っている新曲)は、密度の山(4秒の最多÷平均1.6以上)・休み(1秒以上が1分に3回以上)・
//    (r1205-062 追記3)。演出の数では縛らない(追記4・演出1つずつは ⑧)
//   node tools/mode/rhythm-scroll-fx-check.js
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
let failed=0;
const ok=(name,cond,detail='')=>{if(!cond||process.env.VERBOSE)console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const ctx={Object,Number,Math,JSON,Array,String,Date,Infinity,NaN,Set,console};
vm.runInNewContext(`${fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8')}
this.out={probe:RHYTHM_SCROLL_FX_PROBE_TRAVEL,songs:RHYTHM_SONGS,hell:RHYTHM_HELL_CHARTS,rhythmScrollSet,rhythmScrollPos,rhythmScrollEarlyTouches,rhythmScrollFxChart,rhythmScrollFxBuild,rhythmScrollLocal,rhythmScrollFxMs,mhChart,rhythmScrollPosRaw,RHYTHM_VISUAL_CLOCK};`,ctx);
const R=ctx.out;
// ノーツ速度1〜12の、道を流れる時間(28-rhythm-shared.jsx の RHYTHM_NOTE_TRAVEL_MS_POINTS と同じ)
const src=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/28-rhythm-shared.jsx'),'utf8');
const base=Number((/const RHYTHM_NOTE_TRAVEL_BASE_MS=(\d+)/.exec(src)||[])[1]);
const pts=(/const RHYTHM_NOTE_TRAVEL_MS_POINTS=Object\.freeze\(\[([^\]]+)\]/.exec(src)||[])[1];
const TRAVEL=pts?pts.split(',').map(s=>s.trim()==='RHYTHM_NOTE_TRAVEL_BASE_MS'?base:Number(s)):[];
ok('ノーツ速度の表を読めた',TRAVEL.length===12&&TRAVEL.every(Number.isFinite),TRAVEL.join(','));
ok('変動の口の見張りの速度が、ゲーム本体のノーツ速度の表と同じ',JSON.stringify([...R.probe])===JSON.stringify(TRAVEL),`${[...R.probe]} / ${TRAVEL}`);
// 公開中で、判定より前に判定線へ触れるノーツ(曲/難易度/時刻ms)。直すのは窓口の判断(2026-11-11 窓口へ報告)。ここに無いものが出たら止める
const KNOWN=new Set(['evans/EXPERT/84687','evans/MASTER/84687','evans/HELL/84687']);
const LIMIT_PER_FRAME=.25;
const FRAME=1000/60;

const charts=[];
for(const s of R.songs)for(const [d,c] of Object.entries(s.difficulties||{}))if(c&&c.scrollChanges)charts.push([s.songId,d,c]);
for(const [id,c] of Object.entries(R.hell||{}))if(c&&c.scrollChanges)charts.push([id,'HELL',c]);
ok('速さの表を持つ譜面が見つかる',charts.length>=15,`${charts.length}譜面`);

let known=0,worstFrame=0,worstAt='';
for(const [id,d,c] of charts){
  const early=new Set();
  for(const t of TRAVEL)for(const n of R.rhythmScrollEarlyTouches(c.scrollChanges,c.notes,t,c.scrollGroups))early.add(`${id}/${d}/${n.timeMs}`);
  const fresh=[...early].filter(k=>!KNOWN.has(k));known+=early.size-fresh.length;
  ok(`① ${id} ${d}: 判定より前に判定線へ触れるノーツ0`,!fresh.length,fresh.slice(0,5).join(' '));
  const last=c.scrollChanges[c.scrollChanges.length-1];
  ok(`② ${id} ${d}: 終わりで止まりっぱなしにならない`,!(Array.isArray(last)&&typeof last[1]!=='string'&&Number(last[1])===0),JSON.stringify(last));
  // ③ 1コマで動く量(道の割合)。表の区切りの前後だけ細かく見る(一定の区間は端で最大)
  const from=Math.max(0,Number(c.scrollChanges[0][0])-1000),to=Math.min(Number(c.durationMs)||0,Number(last[0])+3000);
  for(const travel of [TRAVEL[0],TRAVEL[5],TRAVEL[11]]){
    R.rhythmScrollSet(c.scrollChanges,travel,c.scrollGroups);
    for(const g of [undefined,...Object.keys(c.scrollGroups||{})]){
      let prev=R.rhythmScrollPos(from,g);
      for(let t=from+FRAME;t<=to;t+=FRAME){const s=R.rhythmScrollPos(t,g),mv=Math.abs(s-prev)/travel;prev=s;
        if(mv>worstFrame){worstFrame=mv;worstAt=`${id} ${d} ${Math.round(t)}ms 速さ${TRAVEL.indexOf(travel)+1}`;}}
    }
    R.rhythmScrollSet(null);
  }
  // ⑤ 変動の口を使った譜面
  if(Array.isArray(c.scrollFx)){
    const kinds=new Set(['stop','back','backHold','rush','ease','speed']);
    const items=c.scrollFx.map(f=>({...f,at:R.rhythmScrollFxMs(f.at),len:Number(f.len)||0})).sort((a,b)=>a.at-b.at);
    ok(`⑤ ${id} ${d}: 演出の時刻・種類が読める`,items.every(f=>Number.isFinite(f.at)&&kinds.has(f.kind)),JSON.stringify(c.scrollFx).slice(0,160));
    const overlap=items.filter((f,i)=>i&&items[i-1].at+items[i-1].len>f.at);
    ok(`⑤ ${id} ${d}: 演出の区間が重ならない`,!overlap.length,overlap.map(f=>f.at).join(','));
  }
}
ok('③ 1コマで動く量が道の25%以下',worstFrame<=LIMIT_PER_FRAME,`最大 ${(worstFrame*100).toFixed(1)}%(${worstAt})`);

// ④ 変動の口
{
  const tap=(timeMs,lane=2)=>({type:'TAP',timeMs,lane,width:1});
  const notes=[];for(let t=1000;t<=20000;t+=250)notes.push(tap(t,(t/250)%6));
  notes.push(tap(8620,4));
  notes.push({type:'HOLD',timeMs:4800,endTimeMs:5300,lane:1,width:1});
  const chart=R.mhChart(30,notes,22000,6);
  ok('④ 書かなければ譜面はそのまま',R.rhythmScrollFxChart(chart,[])===chart&&R.rhythmScrollFxChart(chart,null)===chart);
  ok('④ 時刻は分:秒でも書ける',R.rhythmScrollFxMs('1:23.450')===83450&&R.rhythmScrollFxMs(5000)===5000&&Number.isNaN(R.rhythmScrollFxMs('x')));
  const fx=[{at:'0:05',kind:'stop',len:500},{at:8000,kind:'back',len:600,amount:.2},{at:12000,kind:'backHold',len:400,amount:.3,hold:true},{at:12400,kind:'stop',len:300,hold:true},
    {at:12700,kind:'rush',len:500},{at:15000,kind:'ease',len:1000,to:2},{at:17000,kind:'speed',to:1},{at:18000,kind:'stop',len:400,quiet:true}];
  const b=R.rhythmScrollFxBuild(fx);
  ok('④ 表の形',JSON.stringify(b.changes)===JSON.stringify([[5000,0],[5500,1],[8000,'GLIDE',-0.2,0.5],[8300,'GLIDE',0.2,0.5],[8600,1],[12000,'GLIDE',-0.3,0.5],[12400,0],[12700,'RUSH',0.97],[13200,1],[15000,'LERP',1],[16000,2],[17000,1],[18000,0],[18400,1]]),JSON.stringify(b.changes));
  const c=R.rhythmScrollFxChart(chart,fx);
  const g=t=>c.notes.find(n=>n.timeMs===t)?.scrollGroup;
  ok('④ 止まる間のノーツと、またがる長押しに組1',g(5000)===1&&g(5250)===1&&g(5500)===1&&g(4800)===1,`${g(5000)},${g(5250)},${g(5500)},${g(4800)}`);
  ok('④ 演出の外のノーツは組なし',g(3000)==null&&g(10000)==null);
  ok('④ quiet の区間はノーツを外す',!c.notes.some(n=>n.timeMs>=18000&&n.timeMs<=18400)&&c.notes.some(n=>n.timeMs===17750));
  const early=new Set();for(const t of TRAVEL)for(const n of R.rhythmScrollEarlyTouches(c.scrollChanges,c.notes,t,c.scrollGroups))early.add(n.timeMs);
  ok('④ 口で作った譜面は全速度で早触れ0(行って戻るの直後も)',!early.size,[...early].join(','));
  ok('④ 行って戻るの直後のノーツが組1へ移る',g(8620)===1&&g(8750)==null,`${g(8620)},${g(8750)}`);
  // r1115-182: 駆け込みの peak(だんだん速く→だんだん遅く)・組の区間 groupTo・遅い所の組2 groupSpeed
  {
    const b2=R.rhythmScrollFxBuild([{at:5000,kind:'stop',len:300,hold:true,groupTo:5600},{at:5300,kind:'rush',len:600,peak:.3},{at:9000,kind:'back',len:600,amount:.07,resume:.6,groupSpeed:.6}]);
    ok('④ peak を書いた駆け込みは段差のない GLIDE',JSON.stringify(b2.changes)===JSON.stringify([[5000,0],[5300,'GLIDE',0.97,0.3],[5900,1],[9000,'GLIDE',-0.07,0.5],[9300,'GLIDE',0.07,0.5],[9600,0.6]]),JSON.stringify(b2.changes));
    ok('④ groupTo で組の区間だけ伸びる・groupSpeed は区間に速さが付く',JSON.stringify(b2.windows)===JSON.stringify([[5000,5600],[9000,9600]])&&b2.windows[1].speed===.6&&b2.windows[0].speed==null);
    const c2=R.rhythmScrollFxChart(chart,[{at:5000,kind:'stop',len:300,hold:true,groupTo:5600},{at:5300,kind:'rush',len:600,peak:.3},{at:9000,kind:'back',len:600,amount:.07,resume:.6,groupSpeed:.6}]);
    const g2=t=>c2.notes.find(n=>n.timeMs===t)?.scrollGroup;
    ok('④ groupTo の区間のノーツに組1・groupSpeed の区間のノーツに組2',g2(5500)===1&&g2(9250)===2&&g2(10000)==null,`${g2(5500)},${g2(9250)},${g2(10000)}`);
    ok('④ 組2の表は演出だけ一定の速さ',JSON.stringify(c2.scrollGroups[2])===JSON.stringify([[5000,0],[5300,'GLIDE',0.97,0.3],[5900,1],[9000,0.6],[9600,0.6]]),JSON.stringify(c2.scrollGroups[2]));
    const e2=new Set();for(const t of TRAVEL)for(const n of R.rhythmScrollEarlyTouches(c2.scrollChanges,c2.notes,t,c2.scrollGroups))e2.add(n.timeMs);
    ok('④ peak・groupTo・groupSpeed の譜面も全速度で早触れ0',!e2.size,[...e2].join(','));
  }
  ok('④ 譜面の他の項目(Lv.・長さ)は保つ',c.level===30&&c.durationMs===22000&&c.totalNotes===c.notes.length);
}
// ⑥ 観戦
{
  let worst=0,where='';
  for(const [id,d,c] of charts){
    const local=R.rhythmScrollLocal(c,1800);R.rhythmScrollSet(c.scrollChanges,1800,c.scrollGroups);
    const end=Number(c.durationMs)||0;
    for(const g of [undefined,...Object.keys(c.scrollGroups||{})])for(let t=0;t<=end;t+=97){const diff=Math.abs(local(t,g)-R.rhythmScrollPos(t,g));if(diff>worst){worst=diff;where=`${id} ${d} ${t}ms 組${g??'なし'}`;}}
    R.rhythmScrollSet(null);
  }
  ok('⑥ 観戦の位置が演奏画面と同じ(全譜面・全組)',worst<1e-6,`最大のずれ ${worst}(${where})`);
  const plain=R.songs.flatMap(s=>Object.values(s.difficulties||{})).find(c=>c&&!c.scrollChanges);
  ok('⑥ 表の無い譜面は観戦も今までどおり(null)',plain&&R.rhythmScrollLocal(plain,1800)===null);
  const multi=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/77-screen-rhythm-multi.jsx'),'utf8');
  const lane=(/function RhythmWatchLane[\s\S]*?\n}\n/.exec(multi)||[''])[0];
  ok('⑥ 観戦のレーンが観戦用の位置を使う',/rhythmScrollLocal\(chart, RHYTHM_WATCH_LANE_SPAN_MS\)/.test(lane)&&/yOf\(n\.timeMs, n\.scrollGroup\)/.test(lane));
}

// ⑦ 止まる所を滑らかに(2026-12-05 r1205-020 追記2・社長「その形で入れる」): 止まり始め・止まりからの動き出しだけ 0.15秒でならし、
//    一気に来る・戻る所の速さ(勢い)は今のまま。ノーツは判定の時刻ちょうどに判定線へ着く(ノーツと「いま」に同じ式)
{
  const dt=1000/60,lamia=R.songs.find(s=>s.songId==='lamia'),gl=R.songs.find(s=>s.songId==='grievous_lady'),nnrt=R.songs.find(s=>s.songId==='nnrt');
  const prof=(c,a,b,fn)=>{R.rhythmScrollSet(c.scrollChanges,2150,c.scrollGroups);let peak=0,step=0,prev=null;for(let t=a;t<=b;t+=dt){const v=(fn(t+dt/2)-fn(t-dt/2))/dt;peak=Math.max(peak,Math.abs(v));if(prev!=null)step=Math.max(step,Math.abs(v-prev));prev=v;}return {peak,step};};
  if(lamia&&gl&&nnrt){
    const L=lamia.difficulties.MASTER,G=gl.difficulties.MASTER,N=nnrt.difficulties.MASTER;
    const ls=prof(L,20400,21800,t=>R.rhythmScrollPos(t)),lr=prof(L,20400,21800,t=>R.rhythmScrollPosRaw(t));
    ok('⑦ LAMIA 0:20.7 の止まり・動き出しの段差が小さくなる',ls.step<lr.step*.5,`1コマの段差 ${lr.step.toFixed(2)} → ${ls.step.toFixed(2)}`);
    const keep=[[L,29800,31800],[N,96000,97800],[G,95900,97800]].map(([c,a,b])=>[prof(c,a,b,t=>R.rhythmScrollPos(t)).peak,prof(c,a,b,t=>R.rhythmScrollPosRaw(t)).peak]);
    ok('⑦ 一気に来る所のいちばん速い所は今のまま(LAMIA 0:31・NNRT 1:37・Grievous Lady 1:36)',keep.every(([a,b])=>Math.abs(a-b)<.05),keep.map(([a,b])=>`${b.toFixed(1)}→${a.toFixed(1)}`).join(' / '));
    let off=0;for(const c of [L,N,G]){R.rhythmScrollSet(c.scrollChanges,2150,c.scrollGroups);for(const n of c.notes){const p=1-(R.rhythmScrollPos(n.timeMs,n.scrollGroup)-R.rhythmScrollPos(n.timeMs,n.scrollGroup))/2150;if(p!==1)off++;}}
    ok('⑦ ノーツは判定の時刻ちょうどに判定線へ着く',off===0,`${off}個`);
    R.rhythmScrollSet(null);
  }
  // 描くための時計: 画面の更新の差で進み、曲の時計が10.7msごとにしか進まなくても1コマの進みが一定。40ms 以上離れたら合わせ直し、24ms より先へ行かない
  const C=R.RHYTHM_VISUAL_CLOCK;C.reset();const q=1024/48000*1000;let worst=0,lead=0,prevT=null;
  for(let k=0;k<240;k++){const now=1000+k*1000/60,song=Math.floor((now-1000)/q)*q+5000;const t=C.tick(song,now);if(prevT!=null&&k>60)worst=Math.max(worst,Math.abs((t-prevT)-1000/60));lead=Math.max(lead,t-song);prevT=t;}
  ok('⑦ 描く時計は1コマの進みが一定(曲の時計が段になっていても)',worst<1.5,`ずれの最大 ${worst.toFixed(2)}ms`);
  ok('⑦ 描く時計は曲の時計より24ms以上先へ行かない',lead<=24+1e-9,`${lead.toFixed(1)}ms`);
  const jumpT=C.tick(90000,1000+241*1000/60);ok('⑦ 描く時計は大きく飛んだら合わせ直す',jumpT===90000);
  for(let k=0;k<30;k++)C.tick(90000,1000+(242+k)*1000/60);ok('⑦ 曲の時計が止まっている間(一時停止)は描く時刻も曲の時計に合わせて止まる',C.t===90000,`${C.t}`);
  C.reset();
  const play=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
  ok('⑦ 演奏画面は描く時刻だけを描くための時計で出す(判定は songTimeMs)',/visualTime=RHYTHM_VISUAL_CLOCK\.tick\(songTimeMs,frameNowMs\)/.test(play));
}
// ⑧ 流れの演出は「音楽に合って理不尽でない」範囲に(2026-12-05 r1205-062 追記・社長「ほかは同じじゃなくてちゃんと音楽にあってと言うか理不尽じゃなかったよ。そういうのを見習ってほしい」)。
//    書き方(口 scrollFx・手書きの表)や種類の名前ではなく、出来上がった流れの速さ(組の無いノーツ・ノーツ速度6)を測って見る。
//    範囲は公開中の6曲(LAMIA・3y3s・NNRT・Sheriruth・Grievous Lady・Evans)の実測と、前の Thunderbolt・Almagest(悪い例)の間に引いた。
//    資料: docs/progress/beat/scroll-fx-good-bad-2026-12-05/README.md
const FX_RULE=Object.freeze({
  travel:2150,          // ノーツ速度6 の道の時間
  slow:.5,fast:1.8,     // 0.5倍より遅い・1.8倍より速い所を「演出」と見る(150ms 以内のすき間はひと続き)
  rushMinBeats:2.5,     // 一気に来る演出は、止まり始めから来終わるまで2.5拍以上(6曲 2.6〜7.6拍 / 前の2曲 0.9〜2.0拍)
  rushMaxPeak:15,       // 一気に来る速さの山は15倍まで(6曲 4.1〜14.6倍 / 前の2曲 16〜25倍)
  hitLookMs:300,        // 叩くノーツは、判定の前0.3秒に15倍(rushMaxPeak)より速く動かない=目で追える(6曲 最大12.9倍 / 前の2曲 23〜25倍)
  holdMin:.5,holdMax:1.6, // 1拍以上続ける速さは0.5〜1.6倍(6曲 0.55〜1.6倍)
});
// 前の版(悪い例・#8947 で直す前)。この決まりで止まることを毎回確かめる
const FX_BAD_OLD={
  thunderbolt:[{at:'0:07.620',kind:'ease',from:1,to:1.25,len:2553},{at:'0:15.280',kind:'ease',from:1.25,to:1,len:1277},
    {at:'0:48.790',kind:'stop',len:160,hold:true,groupTo:'0:49.109'},{at:'0:48.950',kind:'rush',len:159,peak:0.3},
    {at:'1:06.342',kind:'ease',from:1,to:0.7,len:1277},{at:'1:21.661',kind:'ease',from:0.7,to:1.3,len:3830},
    {at:'1:26.129',kind:'stop',len:400,hold:true,groupSpeed:1.3,groupTo:'1:26.768'},{at:'1:26.529',kind:'rush',len:239,peak:0.3,resume:1.3},
    {at:'1:38.257',kind:'stop',len:160,hold:true,groupSpeed:1.3,groupTo:'1:38.576'},{at:'1:38.417',kind:'rush',len:159,peak:0.3,resume:1.3},
    {at:'1:51.341',kind:'stop',len:160,hold:true,groupSpeed:1.3,groupTo:'1:51.661'},{at:'1:51.501',kind:'rush',len:159,peak:0.3,resume:1.3},
    {at:'1:56.129',kind:'stop',len:160,hold:true,groupSpeed:1.3,groupTo:'1:56.448'},{at:'1:56.289',kind:'rush',len:159,peak:0.3,resume:1.3},
    {at:'1:56.448',kind:'ease',from:1.3,to:1.5,len:3830},{at:'2:01.873',kind:'ease',from:1.5,to:0.1,len:1000}],
  almagest:[{at:'0:12.825',kind:'stop',len:169,hold:true,groupTo:'0:13.163'},{at:'0:12.995',kind:'rush',len:168,peak:0.3},
    {at:'0:14.174',kind:'ease',from:1,to:1.3,len:1348},{at:'0:38.439',kind:'ease',from:1.3,to:0.75,len:1348},{at:'0:46.528',kind:'ease',from:0.75,to:1,len:2696},
    {at:'0:49.898',kind:'backHold',len:337,amount:0.15,hold:true},{at:'0:50.235',kind:'stop',len:169,hold:true,groupSpeed:1,groupTo:'0:50.572'},
    {at:'0:50.404',kind:'rush',len:169,peak:0.3,resume:1.4},{at:'1:04.053',kind:'ease',from:1.4,to:1.1,len:1348},
    {at:'1:14.164',kind:'ease',from:1.1,to:0.25,len:169,hold:true},{at:'1:14.333',kind:'ease',from:0.25,to:1.1,len:505},
    {at:'1:18.882',kind:'ease',from:1.1,to:1.5,len:1348},{at:'1:25.286',kind:'stop',len:169,hold:true,groupSpeed:1.5,groupTo:'1:25.623'},
    {at:'1:25.455',kind:'rush',len:168,peak:0.3,resume:0.75},{at:'1:36.745',kind:'ease',from:0.75,to:0.1,len:1000}],
};
const beatMsOf=id=>{try{const t=JSON.parse(fs.readFileSync(path.join(ROOT,`tools/mode/authoring/${id.replace(/_/g,'-')}-v3-audio.json`),'utf8')).timing;const b=Number(t&&t.beatMs);return b>150&&b<1500?b:NaN;}catch(_){return NaN;}};
// 流れの速さを測って、演出(一気に来る所)と続ける速さを取り出し、決まりの外の物を返す
function fxJudge(c,beat){
  const DT=1000/120,T=FX_RULE.travel,vs=[];
  R.rhythmScrollSet(c.scrollChanges,T,c.scrollGroups);
  for(let t=0;t<c.durationMs;t+=DT)vs.push((R.rhythmScrollPos(t+DT/2)-R.rhythmScrollPos(t-DT/2))/DT);
  R.rhythmScrollSet(null);
  let endI=vs.length;for(let i=vs.length-1;i>=0;i--)if(vs[i]>=.9){endI=i+1;break;} // ここから先は終わりの減速(② が見る)
  const evs=[];let e=null;
  for(let i=0;i<endI;i++){const v=vs[i];if(v<FX_RULE.slow||v>FX_RULE.fast){if(!e||(i-e.b)*DT>150){e={a:i,b:i,peak:v};evs.push(e);}e.b=i;e.peak=Math.max(e.peak,v);}}
  const rush=evs.filter(x=>x.peak>FX_RULE.fast).map(x=>({at:x.a*DT,end:(x.b+1)*DT,beats:(x.b+1-x.a)*DT/beat,peak:x.peak}));
  const errs=[],sec=ms=>(ms/1000).toFixed(1)+'秒';
  for(const r of rush){
    if(r.beats<FX_RULE.rushMinBeats)errs.push(`${sec(r.at)} 止まってから来るまでが短い(${r.beats.toFixed(1)}拍・${FX_RULE.rushMinBeats}拍以上)`);
    if(r.peak>FX_RULE.rushMaxPeak)errs.push(`${sec(r.at)} 一気に来る速さが速すぎる(${r.peak.toFixed(1)}倍・${FX_RULE.rushMaxPeak}倍まで)`);
  }
  // 演出の最中・直後に叩くノーツは、数ではなく目で追えるか(判定の前0.3秒に、そのノーツ自身の組の速さが山の上限を超えない)
  R.rhythmScrollSet(c.scrollChanges,T,c.scrollGroups);
  const fastHits=[];
  for(const n of c.notes){const t0=Number(n.timeMs);if(!(t0<endI*DT))continue;let mx=0;
    for(let t=t0-FX_RULE.hitLookMs;t<=t0;t+=DT)mx=Math.max(mx,(R.rhythmScrollPos(t+DT/2,n.scrollGroup)-R.rhythmScrollPos(t-DT/2,n.scrollGroup))/DT);
    if(mx>FX_RULE.rushMaxPeak)fastHits.push(`${sec(t0)}(${mx.toFixed(0)}倍)`);}
  R.rhythmScrollSet(null);
  if(fastHits.length)errs.push(`叩く直前に目で追えない速さで来るノーツ ${fastHits.slice(0,3).join(' ')}(判定の前${FX_RULE.hitLookMs/1000}秒に${FX_RULE.rushMaxPeak}倍まで)`);
  // 1拍以上変わらない速さ
  const k=Math.round(beat/DT),holds=[];
  for(let i=0;i+k<endI;){let j=i;while(j+1<endI&&Math.abs(vs[j+1]-vs[i])<.002)j++;if(j-i>=k&&vs[i]>.05)holds.push([i*DT,vs[i]]);i=j+1;}
  for(const [t,v] of holds)if(v<FX_RULE.holdMin-1e-6||v>FX_RULE.holdMax+1e-6)errs.push(`${sec(t)} ${v.toFixed(2)}倍を続けている(${FX_RULE.holdMin}〜${FX_RULE.holdMax}倍)`);
  return {errs,rush,holds};
}
{
  const seen=new Set();let judged=0;
  const stat={beats:[],peak:[],hold:[]};
  for(const [id,d,c] of charts){
    const beat=beatMsOf(id);
    ok(`⑧ ${id}: 拍の長さが解析から読める`,Number.isFinite(beat),`tools/mode/authoring/${id.replace(/_/g,'-')}-v3-audio.json`);
    if(!Number.isFinite(beat))continue;
    const j=fxJudge(c,beat);judged++;
    ok(`⑧ ${id} ${d}: 流れの演出が音楽に合って理不尽でない範囲`,!j.errs.length,j.errs.slice(0,4).join(' / '));
    if(!seen.has(id)){seen.add(id);for(const r of j.rush){stat.beats.push(r.beats);stat.peak.push(r.peak);}for(const [,v] of j.holds)stat.hold.push(v);}
  }
  ok('⑧ 流れの演出の範囲で見る譜面がある',judged>=15,`${judged}譜面`);
  // 悪い例(前の Thunderbolt・Almagest)は止まる
  for(const [id,fx] of Object.entries(FX_BAD_OLD)){
    const s=R.songs.find(x=>x.songId===id),c=s&&s.difficulties.MASTER;
    if(!c){ok(`⑧ 悪い例 ${id} の譜面がある`,false);continue;}
    const bad=R.rhythmScrollFxChart(R.mhChart(c.level,c.notes.map(n=>{const {scrollGroup:_g,...rest}=n;return rest;}),c.durationMs,c.laneCount),fx);
    const j=fxJudge(bad,beatMsOf(id));
    ok(`⑧ 悪い例(前の ${id})はこの範囲で止まる`,j.errs.length>0&&j.rush.some(r=>r.beats<FX_RULE.rushMinBeats),`${j.errs.length}件`);
    if(process.env.VERBOSE)console.log(`   前の ${id}: ${j.errs.join(' / ')}`);
  }
  if(process.env.VERBOSE){const r=a=>a.length?`${Math.min(...a).toFixed(2)}〜${Math.max(...a).toFixed(2)}`:'なし';
    console.log(`   公開中の実測: 一気に来る演出の全体 ${r(stat.beats)}拍・山 ${r(stat.peak)}倍・続ける速さ ${r(stat.hold)}倍`);}
}
// ⑨ HELL は手本の2曲(Sheriruth・Grievous Lady)に寄せる(2026-12-05 r1205-062 追記3・社長「この2つは完璧のヘル演出だね。新しくなるにつれていまいちになってってる」)。
//    見るのは、まだ控え(rhythm-released-chart-lock.json)に無い HELL = 作っている途中の新曲だけ(公開中の HELL は変えない)。
//    手本2曲は毎回通り、Thunderbolt・Almagest(新しくなっていまいちになった例)は止まることも確かめる。資料: docs/progress/beat/hell-model-2026-12-05/README.md
const HELL_MODEL=Object.freeze({
  peakRatio:1.6,     // 4秒のノーツ数の最多 ÷ 平均(手本 1.72・2.10 / Thunderbolt 1.36・Almagest 1.39)
  restPerMin:3,      // 1秒以上ノーツの無い休みが1分に3回以上(手本 3.2・7.9 / Thunderbolt 0・Almagest 1.3)
  // 演出の数・最中のノーツの数では縛らない(2026-12-05 追記4 社長「演出が多いのが悪いんじゃなくて演出自体にわるいのがまざってる」)。演出1つずつは ⑧ が見る
});
// ⑨ を当てない HELL(社長が名前を挙げて決めた物だけ・理由を必ず書く)。数字は毎回出して見えるままにする。
//    deinos_phainein: 2026-12-21 社長「85を目指して」「ぽっけ版を信じて音の無い所も残して」。参考譜面(Inscribed 12)に沿った平らに濃い作りで、
//    山と休みを手本2曲に寄せると Lv.61 まで下がるため、この曲の HELL だけ ⑨ を当てない(窓口の会話で社長が決定・台帳 r1221)。
const HELL_MODEL_EXCEPTIONS=Object.freeze({
  deinos_phainein:'2026-12-21 社長: ボス曲 DEINOS PHAINEIN の HELL は参考譜面に沿って Lv.85 を目指す(山と休みは手本に寄せない)',
});
function hellModelJudge(c){
  const n=c.notes.map(x=>Number(x.timeMs)).filter(Number.isFinite).sort((a,b)=>a-b);
  const first=n[0],last=n[n.length-1],sec=(last-first)/1000;
  let max=0;for(let t=first;t<last;t+=500){let k=0;for(const x of n)if(x>=t&&x<t+4000)k++;max=Math.max(max,k);}
  const ratio=max/(n.length/sec*4);
  let rests=0;for(let i=1;i<n.length;i++)if(n[i]-n[i-1]>=1000)rests++;
  const restPerMin=rests/(sec/60);
  const DT=1000/120,ev=[];let e=null;
  if(Array.isArray(c.scrollChanges)){
    R.rhythmScrollSet(c.scrollChanges,FX_RULE.travel,c.scrollGroups);
    for(let t=first;t<last-500;t+=DT){const v=(R.rhythmScrollPos(t+DT/2)-R.rhythmScrollPos(t-DT/2))/DT;if(v<FX_RULE.slow||v>FX_RULE.fast){if(!e||t-e.b>150){e={a:t,b:t};ev.push(e);}e.b=t;}}
    R.rhythmScrollSet(null);
  }
  let places=0,prevEnd=-1e9;for(const x of ev){if(x.a-prevEnd>1500)places++;prevEnd=x.b;}
  const fxNotes=n.filter(t=>ev.some(x=>t>=x.a&&t<=x.b+DT)).length;
  const errs=[];
  if(ratio<HELL_MODEL.peakRatio)errs.push(`密度の山が小さい(4秒の最多÷平均 ${ratio.toFixed(2)}・${HELL_MODEL.peakRatio}以上)`);
  if(restPerMin<HELL_MODEL.restPerMin)errs.push(`休みが少ない(1秒以上の休み 1分に${restPerMin.toFixed(1)}回・${HELL_MODEL.restPerMin}回以上)`);
  return {errs,ratio,restPerMin,places,fxNotes};
}
{
  let locked=new Set();try{locked=new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT,'tools/mode/rhythm-released-chart-lock.json'),'utf8')).charts||{}));}catch(_){}
  ok('⑨ 公開中の譜面の控えが読める',locked.size>0);
  let fresh=0;
  for(const [id,c] of Object.entries(R.hell||{})){
    if(!c||!Array.isArray(c.notes)||c.notes.length<50||locked.has(`${id}/hell`))continue;
    fresh++;const j=hellModelJudge(c);
    if(HELL_MODEL_EXCEPTIONS[id]){ok(`⑨ ${id} HELL は社長の決めで ⑨ を当てない(${HELL_MODEL_EXCEPTIONS[id]})`,true);console.log(`   ⑨ ${id} HELL(例外): 山${j.ratio.toFixed(2)} 休み${j.restPerMin.toFixed(1)}/分 ${j.errs.join(' / ')}`);continue;}
    ok(`⑨ ${id} HELL(作っている新曲): 手本の2曲に寄せた密度の山と休み`,!j.errs.length,j.errs.join(' / '));
  }
  const show=(id,j)=>`${id} 山${j.ratio.toFixed(2)} 休み${j.restPerMin.toFixed(1)}/分 演出${j.places}か所 最中${j.fxNotes}個`;
  for(const id of ['sheriruth','grievous_lady']){const c=R.hell[id];const j=c&&hellModelJudge(c);ok(`⑨ 手本 ${id} HELL はこの範囲に入る`,!!j&&!j.errs.length,j?show(id,j)+' '+j.errs.join(' / '):'譜面が無い');}
  for(const id of ['thunderbolt','almagest']){const c=R.hell[id];const j=c&&hellModelJudge(c);ok(`⑨ いまいちになった例 ${id} HELL はこの範囲で止まる`,!!j&&j.errs.length>0,j?show(id,j):'譜面が無い');}
  if(process.env.VERBOSE)for(const id of ['evans','lamia','three_y_three_s','nnrt'])if(R.hell[id])console.log('   '+show(id,hellModelJudge(R.hell[id]))+' '+hellModelJudge(R.hell[id]).errs.join(' / '));
  if(process.env.VERBOSE)console.log(`   ⑨ 作っている新曲の HELL: ${fresh}譜面`);
}
console.log(failed?`NG ${failed}件`:`OK: 速さの表 ${charts.length}譜面・ノーツ速度1〜12(公開中の既知の早触れ ${known}件・1コマの最大 ${(worstFrame*100).toFixed(1)}%)`);
process.exit(failed?1:0);
