#!/usr/bin/env node
// 楽器ごとに分けて拾った音(stems.py の書き出し)を、いつもの解析の形へ書き足す(2026-12-22)。
//
//   node tools/mode/stems/merge.js --track <曲> --stems <曲>-v4-stems.json --out <フォルダ> [--from <解析の場所>]
//
// 【考え方】生成器・自動修正・検査は、どれも <曲>-v3-audio.json と <曲>-v3-layers.json を読む。
// そこで中身だけを良くした同じ形のファイルを**別の場所に**作り、`--input-dir` で渡す。下流の道具は1つも変えない。
// 配信中の曲の解析(tools/mode/authoring/)へは書かない(⑩-2。書こうとしたら止まる)。
// 【何を変えるか】
//   ・打点の強さ … 前に出ている歌・旋律・スネア・キックの頭を強く、どのパートにも当たらない打点を弱く。鳴っているのに無かった打点を足す
//   ・音の高さ(pitchCurve)… 混ざった音からの推定をやめ、歌(前に出ている所)か旋律の音符の高さにする
//   ・伸びる音(sustains)… 歌の伸ばしを足す   ・層(layers)… 打楽器/旋律のどちらが前かを、分けた音の大きさで決める
// 量の目安(summary)・テンポ・区切り・盛り上がりは変えない。なので曲全体のノーツ数はほぼ同じで、「どの音を拾うか」だけが変わる。
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {partEvents,loudAt}=require('../rhythm-chart-yardstick.js');
const ROOT=path.resolve(__dirname,'..','..','..'),AUTHORING=path.join(ROOT,'tools/mode/authoring');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
const ranker=list=>{const s=list.slice().sort((a,b)=>a-b);return v=>{let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m]<v)lo=m+1;else hi=m;}return s.length>1?Math.min(1,lo/(s.length-1)):.5;};};

const merge=(audio,layers,stems)=>{
  const {beatZeroMs}=audio.timing,gridMs=audio.timing.gridMs||audio.timing.beatMs/audio.timing.subdivisionsPerBeat;
  const ev=partEvents(stems),had=new Map();
  for(const o of audio.onsets){const p=had.get(o.grid);if(!p||o.strength>p.strength)had.set(o.grid,o);}
  // 歌の頭は人の声なので前後にゆれる。両どなりの格子が同じくらい近いときは、打点か太鼓のあるほうへ寄せる
  const drumGrids=new Set(ev.drums.map(d=>Math.round((d[0]-beatZeroMs)/gridMs)));
  const gridOf=t=>{const q=(t-beatZeroMs)/gridMs,a=Math.floor(q),near=g=>Math.abs(q-g)*gridMs-((had.has(g)||drumGrids.has(g))?12:0)-(((g%2)+2)%2===0?4:0);return near(a)<=near(a+1)?a:a+1;};
  const vocalFront=t=>{let v=0,o=0;for(let d=-400;d<=800;d+=100){v+=loudAt(stems,'vocals',t+d);o+=loudAt(stems,'other',t+d);}return v>=o*.55&&v/13>=.1;};
  const table=(list,score)=>{const rank=ranker(list.map(score)),m=new Map();for(const e of list){const g=gridOf(e[0]),v={e,k:rank(score(e))},p=m.get(g);if(!p||p.k<v.k)m.set(g,v);}return m;};
  const vocal=table(ev.vocal,e=>e[3]*(.5+e[4]/2)),lead=table(ev.lead,e=>e[3]*(.4+e[4]*.6)*(1+Math.min(.5,e[5]))),bass=table(ev.bass,e=>e[3]),drum=table(ev.drums,e=>e[2]);
  const evidence=g=>{
    const t=beatZeroMs+g*gridMs,front=vocalFront(t),v=vocal.get(g),l=lead.get(g),b=bass.get(g),d=drum.get(g);
    const mel=Math.max(v?(.55+.4*v.k)*(front?1:.7):0,l?(.3+.5*l.k)*(front?.6:1):0);
    const kinds=d?d.e[1].split('+'):[],dr=d?(kinds.includes('snare')?.8:kinds.includes('kick')?.62:.25)*(.55+.45*d.k):0,ba=b?.2+.15*b.k:0;
    const all=[mel,dr,ba].sort((x,y)=>y-x);
    return {mel,dr,ba,kinds,front,v,l,sal:clamp(all[0]+.2*all[1],0,1)};};
  const grids=[...new Set([...had.keys(),...vocal.keys(),...lead.keys(),...drum.keys()])].sort((a,b)=>a-b);
  const samples={};for(const o of audio.onsets)(samples[o.character]=samples[o.character]||[]).push(o);
  const sals=grids.map(g=>evidence(g).sal).sort((a,b)=>a-b),big=sals[Math.floor(sals.length*.86)];
  // 静かな小節へ打点を足しすぎない: 量は小節の打点の数で配られるので、静かな所に細かい音を足すと、盛り上がりとノーツの量が逆になる。
  //   小節ごとに、もとの打点の数 × 上限(静かな小節1.0〜いちばん盛り上がる小節1.25)まで。目立つ音から順に足す
  const BAR=audio.timing.subdivisionsPerBeat*audio.timing.beatsPerBar,barOf=g=>Math.floor(g/BAR),energy=new Map(((audio.structure||{}).bars||[]).map(b=>[b.bar,b.intensity])),top=Math.max(.01,...energy.values());
  const baseCount=new Map(),allowed=new Set();for(const g of had.keys())baseCount.set(barOf(g),(baseCount.get(barOf(g))||0)+1);
  {const byBar=new Map();for(const g of grids)if(!had.has(g)){const b=barOf(g);if(!byBar.has(b))byBar.set(b,[]);byBar.get(b).push(g);}
    for(const [b,list] of byBar){const n=baseCount.get(b)||0,e=(energy.get(b)||0)/top,room=Math.max(n<3?2:0,Math.round(n*.25*e));
      list.sort((x,y)=>evidence(y).sal-evidence(x).sal||x-y).slice(0,room).forEach(g=>allowed.add(g));}}
  const onsets=[],layerOnsets=[];let added=0,weakened=0,raised=0;
  const maxMs=stems.durationMs;
  for(const g of grids){const o=had.get(g),x=evidence(g);
    if(!o&&(!allowed.has(g)||x.sal<.5||g*gridMs+beatZeroMs<0||g*gridMs+beatZeroMs>maxMs))continue;
    const melodic=x.mel>x.dr,percussive=x.dr>0&&(x.kinds.includes('kick')||x.kinds.includes('snare'));
    let character=x.sal>=big&&percussive&&x.mel>0?'FULL':melodic?'BODY':percussive?'PUNCH':x.dr>0?'LIGHT':o?o.character:'BODY';
    if(o&&o.character==='FULL'&&percussive)character='FULL';
    const strength=r3(x.sal>0?clamp(Math.max(x.sal,o?o.strength*.7+x.sal*.2:0),0,1):o.strength*.45);
    const note=x.mel>0?(x.v&&(x.front||!x.l)?x.v.e:x.l?x.l.e:x.v.e):null;
    // もとが無い打点は、同じ性格の打点の帯の割合を借りる(帯は後段の種類の見分けの材料。値の作り話はしない=借りた印を付ける)
    const pool=samples[character]||audio.onsets,base=o||pool.reduce((b,s)=>Math.abs(s.grid-g)<Math.abs(b.grid-g)?s:b,pool[0]);
    const out={...base,grid:g,strength,character};
    if(!o){out.timeMs=Math.round(beatZeroMs+g*gridMs);out.gridOffsetMs=0;out.fromStems=true;added++;}
    else if(strength<o.strength-.1)weakened++;else if(strength>o.strength+.1)raised++;
    if(note){const len=Math.max(0,note[1]-note[0]);out.pitchHz=r2(440*2**((note[2]-69)/12));out.pitchClarity=.8;out.sustainMs=Math.round(len);out.sustainGrids=Math.round(len/gridMs);}
    else if(percussive){out.pitchHz=0;out.pitchClarity=0;out.sustainMs=Math.min(60,out.sustainMs||0);out.sustainGrids=0;}
    onsets.push(out);
    layerOnsets.push({timeMs:out.timeMs,drums:x.kinds.filter(k=>k),kick:x.kinds.includes('kick')?14:3,kickShare:x.kinds.includes('kick')?.4:.1,snare:x.kinds.includes('snare')?14:3,hat:x.kinds.includes('hat')?14:3,
      percussiveShare:r2(x.dr/(x.dr+x.mel+.05))});}
  // 音の高さ。歌と旋律の楽器は高さの幅が違うので、別々に0〜1へ直す
  const span=list=>{const s=list.map(e=>e[2]).sort((a,b)=>a-b);const a=s[Math.floor(s.length*.05)],b=s[Math.floor(s.length*.95)];return m=>s.length?clamp((m-a)/Math.max(5,b-a),0,1):.5;};
  const hv=span(ev.vocal),hl=span(ev.lead);
  const sounding=(list,t)=>{let hit=null;for(const e of list){if(e[0]>t+gridMs*.45)break;if(e[1]>t-gridMs*.2)hit=e;}return hit;};
  const pitchCurve=(audio.pitchCurve||[]).map(p=>{const t=beatZeroMs+p.grid*gridMs,front=vocalFront(t),v=sounding(ev.vocal,t),l=sounding(ev.lead,t);
    const pick=front&&v?[v,hv]:l?[l,hl]:v?[v,hv]:null;if(!pick)return {...p,hz:0,clarity:Math.min(.4,p.clarity||0),semitone:null,height:null};
    return {grid:p.grid,hz:r2(440*2**((pick[0][2]-69)/12)),clarity:.8,semitone:pick[0][2],height:r3(pick[1](pick[0][2]))};});
  // 歌の伸ばし。前の音から途切れずに高さが移る所は1本につなぐ(なぞる帯の材料)
  const long=[];for(const e of ev.vocal){if(!vocalFront(e[0]))continue;const last=long[long.length-1];
    if(last&&e[0]-last.end<gridMs*.8&&e[5]<.35&&e[1]-last.from<gridMs*20){last.end=e[1];last.h.push(hv(e[2]));}else long.push({from:e[0],end:e[1],h:[hv(e[2])],c:e[4]});}
  const spans=long.map(s=>{const a=gridOf(s.from),b=Math.round((s.end-beatZeroMs)/gridMs);return {startGrid:a,endGrid:b,grids:b-a,fromHeight:r3(s.h[0]),toHeight:r3(s.h[s.h.length-1]),minHeight:r3(Math.min(...s.h)),maxHeight:r3(Math.max(...s.h)),
    moves:r2(Math.max(...s.h)-Math.min(...s.h)),clarity:r3(s.c),fromStems:true};}).filter(s=>s.grids>=3&&s.grids*gridMs>=280);
  const sustains=[...spans,...(audio.sustains||[]).filter(s=>!spans.some(v=>v.startGrid<=s.endGrid&&v.endGrid>=s.startGrid))].sort((a,b)=>a.startGrid-b.startGrid);
  const at=(part,g)=>loudAt(stems,part,beatZeroMs+g*gridMs),first=layers.grid.firstGrid,count=layers.series.lead.length;
  const series=f=>{const raw=Array.from({length:count},(_,i)=>f(first+i)),rank=ranker(raw);return raw.map(v=>v<=.01?0:r2(rank(v)));};
  // 押さえている音(歌か旋律)の大きさ。長押しの太さを変えてよいかを見る(phrase-lanes)
  const loudness={firstGrid:first,values:Array.from({length:count},(_,i)=>r3(Math.max(at('vocals',first+i),at('other',first+i))))};
  return {audio:{...audio,onsets,pitchCurve,sustains,loudness,stems:{type:stems.analysisType,added,raised,weakened,vocalSpans:spans.length}},
    layers:{...layers,onsets:layerOnsets,series:{...layers.series,percussive:series(g=>at('drums',g)),lead:series(g=>Math.max(at('vocals',g)*1.3,at('other',g)))}}};
};
module.exports={merge};

if(require.main===module){
  const arg=(n,f=null)=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:f;};
  const track=arg('--track'),out=path.resolve(arg('--out')),from=path.resolve(arg('--from',AUTHORING)),dashed=track.replace(/_/g,'-');
  const registry=JSON.parse(fs.readFileSync(path.join(AUTHORING,'rhythm-song-registry.json'),'utf8')).songs;
  if(out===AUTHORING&&(!registry[track]||registry[track].stemsV4!==true)){console.error('この場所へは書かない: 曲の一覧に stemsV4:true を書いた新曲だけ(配信中の曲の解析は変えない・⑩-2)');process.exit(1);}
  const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
  const audio=read(path.join(from,`${dashed}-v3-audio.json`));
  if(audio.stems){console.error('もう書き足してある解析です。元の解析から作り直してください');process.exit(1);}
  const result=merge(audio,read(path.join(from,`${dashed}-v3-layers.json`)),read(arg('--stems')));
  fs.mkdirSync(out,{recursive:true});
  // 場面と曲調(rhythm-chart-scenes.js)。もとの解析の盛り上がりと、分けた音の大きさで決める。--style で曲調を人が決められる
  result.audio.scenes=require('../rhythm-chart-scenes.js').scenesFor(audio,read(path.join(from,`${dashed}-v3-layers.json`)),read(arg('--stems')),{style:arg('--style'),hand:registry[track]&&registry[track].scenesByHand});
  const text=JSON.stringify(result.audio);fs.writeFileSync(path.join(out,`${dashed}-v3-audio.json`),text);
  result.layers.basedOn={...result.layers.basedOn,sha256:crypto.createHash('sha256').update(text).digest('hex')};
  fs.writeFileSync(path.join(out,`${dashed}-v3-layers.json`),JSON.stringify(result.layers));
  console.log(`${track}: 打点 ${audio.onsets.length} → ${result.audio.onsets.length}`,JSON.stringify(result.audio.stems));
}
