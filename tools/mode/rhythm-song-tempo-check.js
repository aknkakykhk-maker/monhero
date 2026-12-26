#!/usr/bin/env node
// 曲に登録した速さ(BPM)・拍の頭と、音から拾った打点が合っているかを見る(2026-12-26・台帳 r1226-105・106)。
//
//   node tools/mode/rhythm-song-tempo-check.js                 # 公開中の全曲。控えに無い曲がずれていたら赤
//   node tools/mode/rhythm-song-tempo-check.js --song <曲ID>    # その曲の数字と、いちばん合う速さを出す
//   node tools/mode/rhythm-song-tempo-check.js --report        # 全曲の数字(おかしい順)
//
// 【なぜ要るか】departure は音が 176 BPM なのに 156.25 BPM で登録され、譜面が丸ごと音とずれたまま公開された。押せるか・難しさの検査は
//   速さが違っても通る。「格子への乗り ±43ms」は速い候補ほど高く出て(16分の間隔が86ms以下なら、どんな音でも100%)、間違いに気づけない。
// 【見る物】音源は読まない。解析ファイル(authoring/<曲>-v3-audio.json)の打点の時刻と、公開する拍の表・譜面だけを比べる(読むだけ)。
//   ① 集まり … 強い打点が、登録の8分の格子(つなぎ目・曲線の分を引いたあと)の ±15ms に集まる割合が、でたらめの何倍か
//   ② ずれ   … EASY・MASTER のノーツと、いちばん近い打点との差(曲ごとの癖=真ん中の値を引く)の真ん中の値
//   ③ 隣     … EASY のノーツを16分1つぶん前後へずらしたほうが、強い打点とよく合うか
// 【控え】2026-12-26 に見つかった曲は rhythm-song-tempo-baseline.json に置く(直すかは社長が決める)。新しい曲は足さない(速さを直す)。
//   直した曲が合うようになったら、控えから外すまで赤にする(控えが残って次のずれを見逃さないため)。
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../..'),MODE='monster-hero/data/rhythm-mode.js',BASE=path.join(__dirname,'rhythm-song-tempo-baseline.json');
// しきい値。119曲の数字(docs/progress/beat/chart-timing-survey-2026-12-26)で、ノーツが合っている曲が当たらない所に置いた
const LIMIT={fit:1.8,fitWithGap:2.8,gap:{EASY:14,MASTER:13},side:1.3};
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1];};
const nearest=(o,t)=>{let l=0,h=o.length-1;while(h-l>1){const m=(l+h)>>1;if(o[m]<=t)l=m;else h=m;}return Math.abs(o[l]-t)<Math.abs(o[h]-t)?o[l]-t:o[h]-t;};
// 拍の表 [拍の長さ, 拍の頭, 小節の拍数, つなぎ目[[時刻,ずれ]…], 曲線[[時刻,ずれ]…]] の、その時刻のずれ
const shiftAt=(beats,t)=>{let s=0;for(const [at,v] of beats[3]||[])if(t>=at)s=v;const w=beats[4]||[];if(!w.length)return s;
  if(t<=w[0][0])return s+w[0][1];for(let i=1;i<w.length;i++)if(t<=w[i][0]){const a=w[i-1],b=w[i];return s+a[1]+(b[1]-a[1])*(t-a[0])/Math.max(1,b[0]-a[0]);}return s+w[w.length-1][1];};
// 8分の格子 ±15ms に集まる割合が、でたらめ(窓の幅÷格子)の何倍か。位相は全部試して、いちばん良い所
const gather=(times,bpm)=>{const g=30000/bpm,n=Math.ceil(g/2),k=g/n,h=new Float64Array(n),w=Math.round(15/k);for(const t of times)h[Math.min(n-1,Math.floor((((t%g)+g)%g)/k))]++;
  let sum=0,best=0;for(let i=-w;i<=w;i++)sum+=h[((i%n)+n)%n];for(let i=0;i<n;i++){if(sum>best)best=sum;sum+=h[(i+w+1)%n]-h[(((i-w)%n)+n)%n];}return best/Math.max(1,times.length)/((2*w+1)*k/g);};
function measure({onsets,beats,charts}){
  const list=onsets.map(o=>[o.timeMs,o.strength]).sort((a,b)=>a[0]-b[0]),all=list.map(o=>o[0]),line=median(list.map(o=>o[1])),strong=list.filter(o=>o[1]>=line).map(o=>o[0]);
  const bpm=60000/beats[0],fit=gather(strong.map(t=>t-shiftAt(beats,t)),bpm),gap={};let bias=0;
  for(const d of ['MASTER','EASY']){const e=charts[d].map(t=>nearest(all,t)).filter(x=>Math.abs(x)<=70),m=median(e);if(d==='MASTER')bias=m;gap[d]=median(e.map(x=>Math.abs(x-m)));}
  // ③ 16分1つ隣。癖は MASTER の値を共通で使う(EASY だけで引くと、丸ごとのずれが癖に見えて消える)
  const hit=s=>charts.EASY.filter(t=>Math.abs(nearest(strong,t+bias+s))<=20).length/Math.max(1,charts.EASY.length),here=hit(0),q=beats[0]/4,side=Math.max(hit(q),hit(-q))/Math.max(.05,here);
  const bad=[];if(fit<LIMIT.fit)bad.push('登録の速さ(か拍の頭)に打点が集まらない');
  if((gap.EASY>=LIMIT.gap.EASY||gap.MASTER>=LIMIT.gap.MASTER)&&fit<LIMIT.fitWithGap)bad.push('ノーツが打点から外れている');
  if(side>=LIMIT.side)bad.push('EASY は16分1つ隣のほうが音と合う(拍の頭のずれ)');
  return {bpm:Math.round(bpm*100)/100,fit:Math.round(fit*100)/100,gap,side:Math.round(side*100)/100,bad,strong};}
// いちばん合う速さ(60〜220。倍・半分は同じ格子の仲間なので、登録に近い数え方で出す)
const bestTempo=(strong,bpm)=>{let b=[0,0];for(let v=60;v<220;v+=.05){const f=gather(strong,v);if(f>b[0])b=[f,v];}const v=[.5,1,2,4].map(k=>b[1]*k).sort((x,y)=>Math.abs(x/bpm-1)-Math.abs(y/bpm-1))[0];return {bpm:Math.round(v*10)/10,fit:Math.round(b[0]*100)/100};};
function load(){
  const c=vm.runInNewContext(fs.readFileSync(path.join(ROOT,MODE),'utf8')+'\n;({m:RHYTHM_SONGS,b:RHYTHM_SONG_BEATS})',{}),{RELEASED_TRACKS}=require('./rhythm-runtime-notes.js'),out={};
  for(const [id,track] of Object.entries(RELEASED_TRACKS)){const song=c.m.find(s=>s.songId===id),file=path.join(__dirname,'authoring',track.replace(/_/g,'-')+'-v3-audio.json');if(!song)continue;
    out[id]={file,beats:c.b[id],charts:Object.fromEntries(['EASY','MASTER'].map(d=>[d,Array.from(song.difficulties[d].notes,n=>n.timeMs)])),get onsets(){return JSON.parse(fs.readFileSync(file,'utf8')).onsets;}};}
  return out;}
module.exports={measure,bestTempo,gather,shiftAt,LIMIT};
if(require.main===module){
  const args=process.argv.slice(2),at=args.indexOf('--song'),only=at>=0?args[at+1]:null,songs=load(),known=JSON.parse(fs.readFileSync(BASE,'utf8')).songs;let ng=0;
  const ok=(good,text)=>{console.log((good?'OK: ':'NG: ')+text);if(!good)ng++;};
  if(only&&!songs[only]){console.error('公開中の曲に無い: '+only);process.exit(1);}
  const rows={},missing=[];
  for(const [id,s] of Object.entries(songs)){if(only&&id!==only)continue;if(!s.beats||!fs.existsSync(s.file)){missing.push(id);continue;}rows[id]=measure({...s,onsets:s.onsets,beats:s.beats,charts:s.charts});}
  const line=(id,r)=>{const b=bestTempo(r.strong,r.bpm);return `${id}: 登録 ${r.bpm} BPM(集まり${r.fit}倍) / いちばん合う ${b.bpm} BPM(${b.fit}倍) / ずれ EASY ${r.gap.EASY}ms・MASTER ${r.gap.MASTER}ms / 隣 ${r.side}倍${r.bad.length?' … '+r.bad.join('・'):''}`;};
  if(args.includes('--report')||only)for(const [id,r] of Object.entries(rows).sort((a,b)=>b[1].bad.length-a[1].bad.length||a[1].fit-b[1].fit))console.log(line(id,r));
  ok(!missing.length,'拍の表と解析ファイルが全曲にある'+(missing.length?' — '+missing.join(' / '):''));
  const fresh=Object.entries(rows).filter(([id,r])=>r.bad.length&&!known[id]);
  ok(!fresh.length,'登録の速さと音から測った速さが合っている(控えの曲を除く)');for(const [id,r] of fresh)console.log('   '+line(id,r));
  if(fresh.length)console.log('   直し方: 速さは rhythm-audio-analyze-v3.js --bpm の候補を「±15ms」と、この検査の「集まり」で比べる(±43ms では選ばない)。直してから譜面を作り直す。控えには足さない');
  const done=Object.keys(known).filter(id=>rows[id]&&!rows[id].bad.length);
  ok(!done.length,'控えの曲で、もう合っている物が残っていない'+(done.length?' — 控えから外す: '+done.join(' / '):''));
  if(!only){ok(Object.keys(rows).length>=100,`検査が空振りしていない(${Object.keys(rows).length}曲・控え ${Object.keys(known).length}曲)`);
    // わざと壊した入力で赤になるか: 合っている曲の速さを 4/3 倍・8/9 倍で登録した形、ノーツを丸ごと16分1つずらした形
    const id='kiss_mystery',s=songs[id],on=s.onsets,b=[...s.beats];
    ok(!measure({onsets:on,beats:b,charts:s.charts}).bad.length&&[4/3,8/9,1.01].every(k=>measure({onsets:on,beats:[b[0]/k,b[1],b[2]],charts:s.charts}).bad.length),'自己検査: 速さを変えて登録すると赤になる');
    ok(measure({onsets:on,beats:b,charts:{...s.charts,EASY:s.charts.EASY.map(t=>t-b[0]/4)}}).bad.length>0,'自己検査: EASY を16分1つずらすと赤になる');}
  console.log(ng?`${ng}件のNG`:'すべてOK');process.exit(ng?1:0);}
