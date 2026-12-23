#!/usr/bin/env node
// 譜面の物差し(2026-12-22・譜面生成ツールの作り替え)。楽器ごとに分けた音(tools/mode/stems/)を正解にして測る。読むだけ。
//
//   node tools/mode/rhythm-chart-yardstick.js --stems <フォルダ> --released rising_hope,freedom_dive [--difficulty EXPERT,MASTER,HELL]
//   node tools/mode/rhythm-chart-yardstick.js --stems <フォルダ> --dir <書き出し> --tracks rising_hope [--json]
//
// いままでの物差し(rhythm-chart-review.js)は、譜面を作ったのと同じ解析で測るので、解析が聞き落とした音は見つけられない。
// 【音】 合う … ノーツの ±45ms に、分けた音のどれかがある割合 / でたらめ … 同じ数のノーツを格子にでたらめに置いたときの割合(比べる底)
//   ずれ … いちばん近い太鼓との時刻の差の中央値と、ばらつき / 線 … 2小節ごとに、1つのパートだけで説明できるノーツの割合(人の譜面は追う相手が決まっている)
//   歌・旋律・スネア … そのパートが前に出ている所の音のうち、ノーツになった割合 / 上下 … 旋律が上がる・下がるのと同じ向きへレーンが動く割合(でたらめなら5割)
// 【配置】 名のある形 … 速い4つの並びが、階段・行き来・左右交互・連打のどれかである割合 / くり返し … 同じリズムの小節が、前の同じ小節と同じ(左右反転も可)動きである割合
//   跳び・交差・届きにくい・片手 … rhythm-chart-review.js と同じ数え方
'use strict';
const fs=require('fs'),path=require('path');
const {measureChart,loadAuthoring,loadReleased}=require('./rhythm-chart-review.js');
const NEAR_MS=45;
const PARTS=['drums','vocal','lead','bass'];
const round=(v,k=2)=>Number.isFinite(v)?Math.round(v*10**k)/10**k:null;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
const median=a=>{if(!a.length)return NaN;const b=a.slice().sort((x,y)=>x-y);return b[b.length>>1];};
const nearest=(times,t)=>{let lo=0,hi=times.length;while(lo<hi){const m=(lo+hi)>>1;if(times[m]<t)lo=m+1;else hi=m;}
  const a=times[lo-1],b=times[lo];const i=a!=null&&(b==null||t-a<=b-t)?lo-1:lo;return times[i]==null?null:{i,d:times[i]-t};};
const readStems=(dir,track)=>{const file=path.join(dir,`${track.replace(/_/g,'-')}-v4-stems.json`);return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;};
// そのパートが前に出ているか(0.1秒ごとの大きさ)
const loudAt=(stems,part,t)=>{const l=stems.level[part],i=Math.floor(t/stems.levelStepMs);return Math.max(l[i]||0,l[i+1]||0);};
const partEvents=stems=>({
  drums:stems.drums.filter(d=>d[2]>=.03),
  vocal:stems.vocal.filter(n=>loudAt(stems,'vocals',n[0])>=.12&&n[4]>=.4),
  lead:stems.lead.filter(n=>loudAt(stems,'other',n[0])>=.08&&n[4]>=.5),
  bass:stems.bass.filter(n=>loudAt(stems,'bass',n[0])>=.1&&n[4]>=.45)});

const centerOf=n=>n.type==='SLIDE'&&n.slidePoints?Number(n.slidePoints[0].lane)+.5:(Number(n.subLane)+Number(n.subLaneWidth||2)/2)/2;
const groupsOf=notes=>{const out=[];for(const n of notes){const g=out[out.length-1],x=centerOf(n);if(g&&n.timeMs-g.t<5)g.xs.push(x);else out.push({t:n.timeMs,xs:[x]});}
  for(const g of out)g.x=mean(g.xs);return out;};
const shapeOf=(a,b,c,d)=>{const s=[b-a,c-b,d-c];
  if(s.every(v=>Math.abs(v)<.3))return 'jack';
  if(s.every(v=>v>.2&&v<=1.75)||s.every(v=>v<-.2&&v>=-1.75))return 'stair';
  if(Math.abs(c-a)<=.55&&Math.abs(d-b)<=.55)return 'trill';
  // 左右の手が交互で、それぞれの手は1レーンまでしか動かない
  if((a<3)===(c<3)&&(b<3)===(d<3)&&(a<3)!==(b<3)&&Math.abs(c-a)<=1.05&&Math.abs(d-b)<=1.05)return 'alternate';
  if(Math.sign(s[0])===Math.sign(s[1])&&Math.sign(s[2])===-Math.sign(s[0])&&s.every(v=>Math.abs(v)<=1.25&&Math.abs(v)>.2))return 'turn';
  if(Math.sign(s[1])===Math.sign(s[2])&&Math.sign(s[0])===-Math.sign(s[1])&&s.every(v=>Math.abs(v)<=1.25&&Math.abs(v)>.2))return 'turn';
  return null;};

const yardstick=(chart,audio,stems)=>{
  const {beatMs,beatZeroMs,beatsPerBar}=audio.timing,gridMs=audio.timing.gridMs||beatMs/audio.timing.subdivisionsPerBeat;
  const notes=chart.notes.slice().sort((a,b)=>a.timeMs-b.timeMs),groups=groupsOf(notes),ev=partEvents(stems);
  const times=Object.fromEntries(PARTS.map(p=>[p,ev[p].map(e=>e[0]).sort((a,b)=>a-b)]));
  const all=PARTS.flatMap(p=>times[p]).sort((a,b)=>a-b);
  const hit=(list,t)=>{const n=nearest(list,t);return !!n&&Math.abs(n.d)<=NEAR_MS;};
  // 音
  const on=mean(groups.map(g=>hit(all,g.t)?1:0));
  const from=Math.round((groups[0].t-beatZeroMs)/gridMs),to=Math.round((groups[groups.length-1].t-beatZeroMs)/gridMs);
  const slots=[];for(let g=from;g<=to;g++)slots.push(beatZeroMs+g*gridMs);
  const chance=mean(slots.map(t=>hit(all,t)?1:0));
  const lags=groups.map(g=>nearest(times.drums,g.t)).filter(n=>n&&Math.abs(n.d)<=NEAR_MS).map(n=>n.d);
  const lag=median(lags),spread=median(lags.map(d=>Math.abs(d-lag)));
  const barMs=beatMs*beatsPerBar,line=[];
  for(let t=beatZeroMs;t<groups[groups.length-1].t;t+=barMs*2){const g=groups.filter(x=>x.t>=t-10&&x.t<t+barMs*2-10);if(g.length<5)continue;
    // 音の多いパートほど当たりやすいので、そのパートの音のうちノーツになった割合との調和平均で見る
    const f=PARTS.map(p=>{const own=times[p].filter(x=>x>=t-10&&x<t+barMs*2-10);if(own.length<4)return 0;
      const a=mean(g.map(x=>hit(times[p],x.t)?1:0)),gt=g.map(x=>x.t),b=mean(own.map(x=>hit(gt,x)?1:0));return a+b?2*a*b/(a+b):0;});
    line.push(Math.max(...f));}
  const gt=groups.map(g=>g.t),a0=gt[0]-50,a1=gt[gt.length-1]+50;
  const took=list=>{const l=list.filter(e=>e[0]>=a0&&e[0]<=a1);return l.length>=10?mean(l.map(e=>hit(gt,e[0])?1:0)):NaN;};
  const front=(part,other)=>e=>loudAt(stems,part,e[0])>=loudAt(stems,other,e[0])*.8;
  const vocalTook=took(ev.vocal.filter(e=>front('vocals','other')(e)&&e[1]-e[0]>=80));
  const leadTook=took(ev.lead.filter(e=>loudAt(stems,'other',e[0])>loudAt(stems,'vocals',e[0])&&e[5]>=.35));
  const snareTook=took(ev.drums.filter(d=>d[1].includes('snare')&&d[2]>=.25));
  const kickTook=took(ev.drums.filter(d=>d[1].includes('kick')&&d[2]>=.25));
  // 旋律の上下とレーンの上下
  let same=0,cmp=0;
  for(let i=1;i<groups.length;i++){const a=groups[i-1],b=groups[i];if(b.t-a.t>beatMs*1.05||a.xs.length>1||b.xs.length>1)continue;
    for(const p of ['vocal','lead']){const list=ev[p],ts=times[p],x=nearest(ts,a.t),y=nearest(ts,b.t);
      if(!x||!y||Math.abs(x.d)>NEAR_MS||Math.abs(y.d)>NEAR_MS||x.i===y.i)continue;
      const dp=list[y.i][2]-list[x.i][2],dx=b.x-a.x;if(!dp||Math.abs(dx)<.25||Math.abs(dp)>14)break;
      cmp++;if(Math.sign(dp)===Math.sign(dx))same++;break;}}
  // 形
  const shapes={};let quads=0,named=0;const unnamed=[];
  for(let i=3;i<groups.length;i++){const q=groups.slice(i-3,i+1);if(q.some(g=>g.xs.length>1)||q.slice(1).some((g,k)=>g.t-q[k].t>beatMs/2+4))continue;
    quads++;const s=shapeOf(...q.map(g=>g.x));if(s){named++;shapes[s]=(shapes[s]||0)+1;}else unnamed.push(Math.round(q[0].t));}
  const bars=new Map();for(const g of groups){const k=(g.t-beatZeroMs)/gridMs,len=beatsPerBar*audio.timing.subdivisionsPerBeat,b=Math.floor((k+.3)/len);
    if(!bars.has(b))bars.set(b,[]);bars.get(b).push({p:Math.round(k-b*len),x:g.x,c:g.xs.length});}
  const seen=new Map();let rep=0,repSame=0;
  for(const [,b] of [...bars].sort((x,y)=>x[0]-y[0])){if(b.length<4)continue;const key=b.map(n=>`${n.p}${n.c>1?'w':''}`).join(',');
    const step=b.slice(1).map((n,i)=>{const d=n.x-b[i].x;return Math.abs(d)<.3?0:Math.sign(d);});
    const prev=seen.get(key);if(prev){rep++;const r=m=>mean(step.map((v,i)=>v===m*prev[i]?1:0));repSame+=Math.max(r(1),r(-1))>=.85?1:0;}
    seen.set(key,step);}
  return {on:round(on),chance:round(chance),lagMs:round(lag,0),spreadMs:round(spread,0),line:round(mean(line)),vocalTook:round(vocalTook),leadTook:round(leadTook),snareTook:round(snareTook),kickTook:round(kickTook),
    contour:cmp>=15?round(same/cmp):null,contourN:cmp,named:quads?round(named/quads):null,shapes,quads,repeat:rep>=4?round(repSame/rep):null,repeatN:rep,unnamed};
};
module.exports={yardstick,readStems,partEvents,groupsOf,shapeOf,nearest,loudAt};

if(require.main===module){
  const arg=(n,f=null)=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:f;};
  const diffs=arg('--difficulty','EASY,NORMAL,HARD,EXPERT,MASTER,HELL').split(','),rel=arg('--released'),out={};
  for(const track of (rel||arg('--tracks')).split(',')){
    let data;try{data=rel?loadReleased(track,{difficulties:diffs}):loadAuthoring(track,{dir:arg('--dir'),difficulties:diffs});}catch(e){console.error(`${track}: ${e.message}`);continue;}
    const stems=readStems(arg('--stems'),track);if(!stems){console.error(`${track}: 分けた音が無い`);continue;}
    for(const d of diffs){if(!data.charts[d])continue;const m=measureChart(data.charts[d],data.audio,{formula:data.formula,difficulty:d});
      out[`${track} ${d}`]={notes:m.notes,level:m.level,...yardstick(data.charts[d],data.audio,stems),jumpRate:m.jumpRate,jackRate:m.jackRate,cross100:m.crossPer100,reach100:m.reachPer100,oneHand:m.oneHandRun,energy:m.energyCorr};}
  }
  if(process.argv.includes('--json')){console.log(JSON.stringify(out));process.exit();}
  const cols=[['notes','ノーツ'],['level','Lv'],['on','合う'],['chance','でたらめ'],['spreadMs','ばらつき'],['line','線'],['vocalTook','歌'],['leadTook','旋律'],['snareTook','スネア'],['kickTook','キック'],['contour','上下'],['named','名のある形'],['repeat','くり返し'],['jumpRate','跳び'],['cross100','交差/100'],['reach100','届きにくい'],['oneHand','片手'],['energy','山']];
  console.log('| 譜面 | '+cols.map(c=>c[1]).join(' | ')+' |\n|'+' --- |'.repeat(cols.length+1));
  for(const [k,v] of Object.entries(out))console.log(`| ${k} | `+cols.map(c=>v[c[0]]??'-').join(' | ')+' |');
}
