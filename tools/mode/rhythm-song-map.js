#!/usr/bin/env node
// 曲の読み取り(拍・小節の盛り上がり・場面・落差・静かな所)を、1つの形で渡す(2026-12-23)。
// 使う所: 難易度 SINGULARITY の視点の動き。ほかの道具も、曲の場面を知りたいときは解析を直に読まず、ここから取る。
//
//   node tools/mode/rhythm-song-map.js --track <曲> [--json]    … 1曲(--json で全部の値)
//   node tools/mode/rhythm-song-map.js --all                    … 公開中の全曲を1行ずつ
//   require('./rhythm-song-map.js').songMap('<曲>')             … 道具から
//
// 読むだけ。解析にも譜面にも書かない。乱数を使わないので、同じ解析なら毎回同じ値。
// source: 'stems' … 楽器ごとに分けた音で見た場面(chart-make-v2.js で作った新曲)。譜面を作ったときの場面と同じ
//         'plain' … いつもの解析だけで見た場面(公開中の曲)。歌の有無を見ないので inter(間奏)は出ず、見分けは粗い
'use strict';
const fs=require('fs'),path=require('path');
const {chorusScores}=require('./rhythm-chart-chorus.js'),{SCENES}=require('./rhythm-chart-scenes.js');
const VERSION=1,DIR=path.join(__dirname,'authoring');
const round=(x,k=3)=>Math.round(x*10**k)/10**k,big=k=>k==='chorus'||k==='final';

// 分けた音が無い曲の場面。区切りとサビの点数・小節の盛り上がりだけで決める。返り値: 小節 → {scene,sure}
const plainScenes=(audio,layers,energy)=>{
  const {sections}=chorusScores(audio,layers),bars=audio.structure.bars,by=new Map(),put=(b,scene,sure=true)=>by.set(b,{scene,sure});
  const mean=(a,b)=>{let s=0,n=0;for(let i=a;i<b;i++)if(energy.has(i)){s+=energy.get(i);n++;}return n?s/n:0;};
  const chorus=sections.filter(s=>s.chorus);let seen=0;
  sections.forEach((s,i)=>{
    for(let u=s.startBar;u<s.endBarExclusive;u+=4){const to=Math.min(s.endBarExclusive,u+4),e=mean(u,to);let k,sure=true;
      if(s.chorus){k=chorus.length>1&&s===chorus[chorus.length-1]?'final':'chorus';sure=s.score>=.8;}
      else if(i===0&&u-s.startBar<8)k='intro';
      else if(i===sections.length-1&&e<.45)k='outro';
      // 落ちサビ: サビのあとで急に静かになり、うしろにまだサビが残っている所
      else if(seen&&seen<chorus.length&&e<.4&&mean(u-4,u)-e>=.25){k='drop';sure=false;}
      else{k=e<.42?'verse':'bridge';sure=Math.abs(e-.42)>.05&&s.score<.68;}
      for(let b=u;b<to;b++)put(b,k,sure);}
    if(s.chorus)seen++;});
  for(const b of bars)if(!by.has(b.bar))put(b.bar,b.bar<(sections[0]?.startBar??Infinity)?'intro':'outro',false);
  // 盛り上がる前: サビの直前(手前の場面の長さの半分・4小節まで)。落ちサビと前奏の頭は変えない
  const order=[...by.keys()].sort((a,b)=>a-b),at=i=>by.get(order[i]).scene;
  order.forEach((b,i)=>{if(i===0||!big(at(i))||big(at(i-1))||at(i-1)==='drop')return;const k=at(i-1);let n=0;while(i-1-n>=0&&at(i-1-n)===k)n++;for(let x=1;x<=Math.min(4,n>>1);x++)put(order[i-x],'build',false);});
  return by;};

const mapFrom=(track,audio,layers=null)=>{
  const t=audio.timing,src=audio.structure.bars,max=Math.max(.001,...src.map(b=>b.intensity)),energy=new Map(src.map(b=>[b.bar,b.intensity/max]));
  const stems=!!audio.scenes,by=stems?new Map(Object.entries(audio.scenes.byBar).map(([b,k])=>[Number(b),{scene:k,sure:!(audio.scenes.unsure||{})[b]}])):plainScenes(audio,layers,energy);
  const bars=src.map(b=>({bar:b.bar,startMs:b.startMs,endMs:b.endMs,energy:round(energy.get(b.bar)),...(by.get(b.bar)||{scene:'bridge',sure:false})}));
  const runs=[];for(const b of bars){const r=runs[runs.length-1];if(r&&r.scene===b.scene){r.toBar=b.bar;r.endMs=b.endMs;r.list.push(b);}else runs.push({scene:b.scene,fromBar:b.bar,toBar:b.bar,startMs:b.startMs,endMs:b.endMs,list:[b]});}
  for(const r of runs){r.energy=round(r.list.reduce((s,b)=>s+b.energy,0)/r.list.length);r.sure=r.list.every(b=>b.sure);delete r.list;}
  // 落差: 前の2小節と、うしろの2小節の盛り上がりの差。近い所(2小節以内)では、いちばん大きい1つだけ残す
  const e=i=>bars[Math.max(0,Math.min(bars.length-1,i))].energy,all=[];
  for(let i=1;i<bars.length;i++){const d=(e(i)+e(i+1)-e(i-1)-e(i-2))/2;if(Math.abs(d)>=.2)all.push({i,ms:bars[i].startMs,bar:bars[i].bar,kind:d>0?'rise':'fall',size:round(Math.min(1,Math.abs(d)))});}
  const drops=[];for(const d of all.slice().sort((x,y)=>y.size-x.size||x.i-y.i))if(!drops.some(o=>Math.abs(o.i-d.i)<=2))drops.push(d);
  drops.sort((x,y)=>x.i-y.i);for(const d of drops)delete d.i;
  // 静かな所: 盛り上がりが山の3割より下の小節が、2小節以上続く所
  const quiet=[];let run=[];for(const b of [...bars,null]){if(b&&b.energy<.3){run.push(b);continue;}if(run.length>=2)quiet.push({startMs:run[0].startMs,endMs:run[run.length-1].endMs});run=[];}
  return {v:VERSION,track,source:stems?'stems':'plain',timing:{bpm:t.bpm,beatMs:t.beatMs,beatZeroMs:t.beatZeroMs,beatsPerBar:t.beatsPerBar},bars,runs,drops,quiet};};

const read=(dir,track,kind)=>{const f=path.join(dir,`${track.replace(/_/g,'-')}-v3-${kind}.json`);return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;};
const songMap=(track,{dir=DIR}={})=>{const audio=read(dir,track,'audio');if(!audio)throw new Error(`解析が無い: ${track}`);return mapFrom(track,audio,read(dir,track,'layers'));};
module.exports={VERSION,songMap,mapFrom};

if(require.main===module){const arg=n=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:null;},track=arg('--track'),dir=arg('--dir')||DIR;
  const time=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms%60000/1000)).padStart(2,'0')}`,has=(m,k)=>m.runs.filter(r=>r.scene===k).length;
  if(process.argv.includes('--all')){const {RELEASED_TRACKS}=require('./rhythm-runtime-notes.js');for(const tr of [...new Set(Object.values(RELEASED_TRACKS))]){const m=songMap(tr,{dir});console.log(`${tr} BPM${m.timing.bpm} ${m.bars.length}小節 サビ${has(m,'chorus')+has(m,'final')} 落ちサビ${has(m,'drop')} 落差${m.drops.length} 静か${m.quiet.length} ${m.source}`);}}
  else if(!track){console.error('--track <曲> か --all を付ける');process.exit(1);}
  else{const m=songMap(track,{dir});if(process.argv.includes('--json'))console.log(JSON.stringify(m));
    else{console.log(`${track} BPM${m.timing.bpm}・${m.timing.beatsPerBar}拍子・${m.source==='stems'?'分けた音で見た場面':'いつもの解析だけで見た場面(粗い)'}`);
      for(const r of m.runs)console.log(`${time(r.startMs)}〜${time(r.endMs)} ${SCENES[r.scene].name} 盛り上がり${r.energy}${r.sure?'':'  ← 自信なし'}`);
      console.log('落差: '+(m.drops.map(d=>`${time(d.ms)} ${d.kind==='rise'?'上がる':'下がる'}${d.size}`).join(' / ')||'なし')+'\n静かな所: '+(m.quiet.map(q=>`${time(q.startMs)}〜${time(q.endMs)}`).join(' / ')||'なし'));}}}
