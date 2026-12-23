#!/usr/bin/env node
// 譜面の「顔」の違いを測る(2026-12-22 社長「曲調や場面にあわせてバリエーションを」)。読むだけ。
//
//   node tools/mode/rhythm-chart-faces-report.js --analysis <書き足した解析の場所> --dir <書き出し> --tracks a,b,c [--difficulty MASTER]
//   node tools/mode/rhythm-chart-faces-report.js --analysis <…> --released a,b,c --difficulty MASTER,HELL
//
// 顔 = ノーツ1つずつを 長押し・スライド・フリック・同時押し・階段・行き来・左右交互・折り返し・連打・ばらばら・間のある単打 に分けた割合。
// 違い = 2つの顔の割合の距離(0=同じ・1=まったく別)。ノーツが少ないと偶然でも違って見えるので、ノーツをでたらめに混ぜて分けたときの距離を引いて出す。
//   場面の違い … 1曲の中の、ノーツが20以上ある場面どうしの平均 / 曲の違い … 曲全体の顔どうしの平均
'use strict';
const fs=require('fs'),path=require('path');
const {groupsOf,shapeOf}=require('./rhythm-chart-yardstick.js'),{SCENES,STYLES}=require('./rhythm-chart-scenes.js'),{loadAuthoring,loadReleased}=require('./rhythm-chart-review.js');
const KINDS=['長押し','スライド','フリック','同時押し','階段','行き来','左右交互','折り返し','連打','ばらばら','単打'],NAME={stair:'階段',trill:'行き来',alternate:'左右交互',turn:'折り返し',jack:'連打'};
const kindsOf=(chart,beat)=>{const notes=chart.notes.slice().sort((a,b)=>a.timeMs-b.timeMs),g=groupsOf(notes),at=new Map();for(const n of notes){if(!at.has(n.timeMs))at.set(n.timeMs,[]);at.get(n.timeMs).push(n);}
  return g.map((x,i)=>{const l=at.get(x.t)||[];if(x.xs.length>1)return [x.t,'同時押し'];const n=l[0];if(n&&n.type==='SLIDE')return [x.t,'スライド'];if(n&&n.type==='HOLD')return [x.t,'長押し'];if(n&&n.type==='FLICK')return [x.t,'フリック'];
    // このノーツを含む速い4つの並び(前・後ろのどちらか)に名前があればそれ
    let quad=false;for(const s of [i-3,i-2,i-1,i]){if(s<0||s+3>=g.length)continue;const q=g.slice(s,s+4);if(q.some(v=>v.xs.length>1)||q.slice(1).some((v,k)=>v.t-q[k].t>beat/2+4))continue;quad=true;const k=shapeOf(...q.map(v=>v.x));if(k)return [x.t,NAME[k]];}
    return [x.t,quad?'ばらばら':'単打'];});};
const dist=list=>{const o=Object.fromEntries(KINDS.map(k=>[k,0]));for(const k of list)o[k]++;for(const k of KINDS)o[k]/=Math.max(1,list.length);return o;};
const js=(p,q)=>{let s=0;for(const k of KINDS){const m=(p[k]+q[k])/2;if(p[k])s+=p[k]*Math.log2(p[k]/m)/2;if(q[k])s+=q[k]*Math.log2(q[k]/m)/2;}return Math.sqrt(Math.max(0,s));};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN,pairs=l=>{const o=[];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)o.push(js(dist(l[i]),dist(l[j])));return mean(o);};
const beyondChance=l=>{if(l.length<2)return null;const all=l.flat(),r=pairs(l);let seed=7,sum=0;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let t=0;t<30;t++){const a=all.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}let k=0;sum+=pairs(l.map(x=>a.slice(k,k+=x.length)));}return Math.round((r-sum/30)*100)/100;};
module.exports={KINDS,kindsOf,dist,js,beyondChance};
if(require.main===module){const arg=(n,f=null)=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:f;},rel=arg('--released'),songs=[];
  for(const d of arg('--difficulty','MASTER').split(',')){const whole=[],scenesGap=[];
    for(const t of (rel||arg('--tracks')).split(',')){const a=JSON.parse(fs.readFileSync(path.join(arg('--analysis'),`${t.replace(/_/g,'-')}-v3-audio.json`),'utf8')),L=rel?loadReleased(t,{difficulties:[d]}):loadAuthoring(t,{dir:arg('--dir'),difficulties:[d]}),c=L.charts[d];if(!c)continue;
      const ks=kindsOf(c,a.timing.beatMs),bar=a.timing.beatMs*a.timing.beatsPerBar,by={};for(const [time,k] of ks){const s=a.scenes.byBar[Math.floor((time+20-a.timing.beatZeroMs)/bar)]||'bridge';(by[s]=by[s]||[]).push(k);}
      const big=Object.entries(by).filter(([,l])=>l.length>=20),gap=beyondChance(big.map(([,l])=>l));scenesGap.push(gap);whole.push(ks.map(k=>k[1]));console.log(`■ ${t} ${d}(${STYLES[a.scenes.style.id].name}) 場面の違い ${gap}`);
      if(!process.argv.includes('--short'))for(const [s,l] of big){const p=dist(l);console.log('  '+SCENES[s].name.padEnd(8,'　')+` ${String(l.length).padStart(3)}  `+KINDS.filter(k=>p[k]>=.04).sort((x,y)=>p[y]-p[x]).map(k=>`${k}${Math.round(p[k]*100)}`).join(' '));}}
    console.log(`${d}: 場面の違い 平均 ${mean(scenesGap.filter(Number.isFinite)).toFixed(2)}・曲の違い ${beyondChance(whole)}`);}}
