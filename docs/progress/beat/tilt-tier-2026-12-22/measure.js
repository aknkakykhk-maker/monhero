#!/usr/bin/env node
// HELL の上の「道が傾く段」の下調べ: 公開中の HELL 全譜面の傾きを、ゲームと同じ計算で測る(読むだけ。譜面も本体も変えない)。
//   node docs/progress/beat/tilt-tier-2026-12-22/measure.js [--json 出す先] [--calm] [--view]
// 傾きの元のスライドは #10564 と同じ(CHAIN SLIDE を数えない)。--calm … 揺れを譜面に合わせてならす案で測る。
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../../../..');
const CALM=process.argv.includes('--calm');
const src0=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8');
const OLD="const slides=(notes||[]).filter(n=>n.type==='SLIDE'&&n.endTimeMs>n.timeMs&&n.slidePoints?.length);";
const NEW="const slides=(notes||[]).filter(n=>n.type==='SLIDE'&&n.slidePoints?.length>0&&!rhythmNoteIsNodeBand(n)&&n.endTimeMs>n.timeMs);";
let src=src0;
if(src.includes(OLD))src=src.replace(OLD,NEW);
else if(!src.includes('rhythmEclipseCounts'))throw new Error('傾きの計算の形が変わっています');
const ctx={Object,Number,Math,JSON,Array,String,Date,Float32Array,Uint8Array,Map,Set,Infinity,NaN,isNaN,parseInt,parseFloat,console};
vm.runInNewContext(src+`\nthis.out={RHYTHM_SONGS,RHYTHM_HELL_CHARTS,RHYTHM_DEMO_SONG_IDS,slopeFor:rhythmEclipseSlopeFor,viewFor:rhythmEclipseViewFor,hasSky:rhythmChartHasSky,onRoad:rhythmChartOnRoad,withLevel:rhythmChartWithLevel};`,ctx);
const o=ctx.out;
// 画面(幅×高さ・地上の判定線・空中の高さ)。縦は既定の設定
const SCREENS={yoko:{rect:{width:844,height:390},ground:.8,lift:.39},tate:{rect:{width:390,height:797},ground:.8,lift:.25}};
const centerOf=n=>n.type==='SLIDE'?Number(n.slidePoints[0].lane)+.5:(Number(n.subLane)+(Number(n.subLaneWidth)||2)/2)/2;
const deg=s=>Math.atan(s)*180/Math.PI;
const STEP=25;
// 折り返しの数: 直前の山(谷)から min 以上戻ったら1回(1秒に何度も振れる所を数える)
const turnsOf=(v,min)=>{let hi=v[0],lo=v[0],dir=0;const out=[];for(let i=1;i<v.length;i++){const x=v[i];
  if(dir===0){hi=Math.max(hi,x);lo=Math.min(lo,x);if(x-lo>=min){dir=1;hi=x;}else if(hi-x>=min){dir=-1;lo=x;}}
  else if(dir>0){if(x>hi)hi=x;else if(hi-x>=min){out.push(i);dir=-1;lo=x;}}
  else{if(x<lo)lo=x;else if(x-lo>=min){out.push(i);dir=1;hi=x;}}}return out;};
const q=(a,p)=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))];};
const rows=[];
for(const id of o.RHYTHM_DEMO_SONG_IDS){
  const raw=o.RHYTHM_HELL_CHARTS[id];if(!raw)continue;
  const song=o.RHYTHM_SONGS.find(s=>s.songId===id);
  const chart=o.withLevel(id,'HELL',o.onRoad(raw)),notes=chart.notes,sky=o.hasSky(notes);
  const slopeAt=o.slopeFor(notes),row={songId:id,name:(song?.displayName||id)+(song?.subtitle?' '+song.subtitle:''),lv:chart.level,notes:notes.length,sky,skyNotes:notes.filter(n=>Number(n.skyHeight)>0||(n.slidePoints||[]).some(p=>Number(p.sky)>0)).length,tilt:!!slopeAt&&sky};
  const last=Math.max(...notes.map(n=>Number(n.endTimeMs)||n.timeMs)),first=notes[0].timeMs;row.lenS=Math.round((last-first)/1000);
  if(row.tilt)for(const [k,s] of Object.entries(SCREENS)){
    const W=s.rect.width,v=[];for(let t=0;t<=last+1000;t+=STEP)v.push(slopeAt(t,s.rect,s.ground,s.lift));
    const d=v.map(deg),peak=Math.max(...d.map(Math.abs)),moving=d.filter(x=>Math.abs(x)>=.5).length/Math.max(1,(last-first)/STEP);
    // 折り返し(1度以上)。1秒以内に続く折り返しが2回以上の区間を「細かい揺れ」とする
    const T=turnsOf(d,1).map(i=>i*STEP);let runs=[],cur=[];for(const t of T){if(cur.length&&t-cur[cur.length-1]>1000){if(cur.length>=2)runs.push(cur);cur=[];}cur.push(t);}if(cur.length>=2)runs.push(cur);
    // ノーツごと: 押す時刻に、そのノーツの所の判定線が上下へどれだけずれているか(px)と、直前0.35秒に線がどれだけ動いたか(px)
    const off=[],move=[];for(const n of notes){const x=(centerOf(n)/6-.5)*W*.81,t=n.timeMs,a=slopeAt(t,s.rect,s.ground,s.lift);let hi=a,lo=a;for(let b=t-350;b<t;b+=25){const y=slopeAt(b,s.rect,s.ground,s.lift);if(y>hi)hi=y;if(y<lo)lo=y;}
      off.push(Math.abs(a*x));move.push((hi-lo)*Math.abs(x));}
    row[k]={peak:+peak.toFixed(2),moving:+moving.toFixed(3),turns:T.length,runs:runs.length,runs3:runs.filter(r=>r.length>=3).length,maxRun:Math.max(0,...runs.map(r=>r.length)),
      offAvg:+(off.reduce((a,b)=>a+b,0)/off.length).toFixed(2),offP90:+q(off,.9).toFixed(1),moveAvg:+(move.reduce((a,b)=>a+b,0)/move.length).toFixed(2),moveP90:+q(move,.9).toFixed(1),
      tilted:+(notes.filter(n=>Math.abs(deg(slopeAt(n.timeMs,s.rect,s.ground,s.lift)))>=1).length/notes.length).toFixed(3),
      speed:+(Math.max(...d.map((x,i)=>i>=4?Math.abs(x-d[i-4]):0))*10).toFixed(1)};
  }
  rows.push(row);
}
const ji=process.argv.indexOf('--json');if(ji>0)fs.writeFileSync(process.argv[ji+1],JSON.stringify(rows,null,1));
const ok=rows.filter(r=>r.tilt);
console.log(`公開中の曲 ${o.RHYTHM_DEMO_SONG_IDS.length}・HELL ${rows.length}・空中あり ${rows.filter(r=>r.sky).length}・道が傾く ${ok.length}`);
console.log('空中なし:',rows.filter(r=>!r.sky).map(r=>r.name).join('、')||'なし',' / 空中ありで傾かない:',rows.filter(r=>r.sky&&!r.tilt).map(r=>r.name).join('、')||'なし');
for(const k of ['yoko','tate']){const f=(n,p)=>q(ok.map(r=>r[k][n]),p);console.log(k,'最大の傾き 中央',f('peak',.5),'最小',f('peak',0),'最大',Math.max(...ok.map(r=>r[k].peak)),'| 傾いて押すノーツの割合 中央',f('tilted',.5),'10%',f('tilted',.1),'90%',f('tilted',.9),'| 折り返し/分 中央',q(ok.map(r=>r[k].turns/r.lenS*60),.5).toFixed(1),'| ずれ平均px 中央',f('offAvg',.5),'| 動き平均px 中央',f('moveAvg',.5),'90%',f('moveAvg',.9));}
