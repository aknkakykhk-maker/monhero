#!/usr/bin/env node
// 参考の型(rhythm-chart-ref-shapes.js・MHB CHART ENGINE Rev.46)を見張る。
//
//   node tools/mode/rhythm-chart-ref-shapes-check.js
//
// 見ること:
//   1. 型の一覧: 出せる型はどれも組み立て方を持ち、どの難易度でも使える型は出せる型だけ。ノーツが足りない型・分からない型は組み立てない
//   2. 既定は切: 生成器は曲の一覧に refShapes を書いた曲か --ref-shapes のときだけ型を当てる(書いていない曲は1音も変わらない)
//   3. 同じ解析からは毎回同じ置き方(乱数を使わない)
//   4. 見本の曲(Emerald Rush の解析)で、出せる型が全部どこかに置け、型だけの譜面が手の決まり・押さえている帯の中で0件
//   4-2. CHAIN SLIDE の型(04・05・10・11 の白い斜めの階段は CHAIN SLIDE・2026-12-10 社長)は、長さ0.3〜1.0秒・節は帯の中の16分ごと
//   5. 型を当てた譜面で、モンスターノーツ・終わりの長押しは消えない。型どうし・前後のノーツと重ならない
'use strict';
const fs=require('fs'),path=require('path');
const R=require('./rhythm-chart-ref-shapes.js');
const H=require('./rhythm-chart-hand-rules.js');
let ng=0;const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?' — '+detail:''}`);if(!cond)ng++;};

// 1
{
  const tool=R.REF_SHAPE_CATALOG.filter(s=>s.status==='tool').map(s=>s.id);
  ok('型の一覧の状態は4つのどれか',R.REF_SHAPE_CATALOG.every(s=>['tool','existing','missing-note','unclear'].includes(s.status)));
  ok('どの型も画面の番号と置き方の説明を持つ',R.REF_SHAPE_CATALOG.every(s=>s.shots.length&&s.how&&s.name));
  ok('難易度ごとに使える型は出せる型だけ',Object.values(R.SHAPES_BY_DIFFICULTY).every(list=>list.every(id=>tool.includes(id))));
  ok('出せる型はどれも量の決まりを持つ',tool.every(id=>R.SHAPE_RULES[id]));
  ok('EASY〜HARD には当てない',['EASY','NORMAL','HARD'].every(d=>!R.SHAPES_BY_DIFFICULTY[d]));
}
// 2
{
  const src=fs.readFileSync(path.join(__dirname,'rhythm-chart-v3-generate.js'),'utf8');
  ok('生成器の既定は切(--ref-shapes を付けたときだけ)',/let REF_SHAPES_ON=process\.argv\.includes\('--ref-shapes'\)/.test(src));
  ok('曲の一覧の refShapes を書いた曲だけ入る',/entry\.refShapes===true\|\|Array\.isArray\(entry\.refShapes\)/.test(src));
  ok('型を当てるのは REF_SHAPES_ON のときだけ',/if\(REF_SHAPES_ON\)\{\s*const \{applyRefShapes\}/.test(src));
  const reg=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring','rhythm-song-registry.json'),'utf8'));
  const list=Array.isArray(reg)?reg:(reg.tracks||reg.songs||Object.values(reg));
  const using=(Array.isArray(list)?list:[]).filter(e=>e&&e.refShapes).map(e=>e.trackId||e.id);
  console.log(`  refShapes を書いた曲: ${using.length?using.join(', '):'なし'}`);
}
// 3・4
const audio=require('./authoring/emerald-rush-v3-audio.json');
{
  const a=JSON.stringify(R.planRefShapes(audio)),b=JSON.stringify(R.planRefShapes(audio));
  ok('同じ解析からは毎回同じ置き方',a===b);
  const placed=R.planRefShapes(audio);
  const ids=new Set(placed.map(p=>p.id));
  ok('見本の曲で出せる型が全部置ける',R.SHAPE_IDS_TOOL.every(id=>ids.has(id)),[...R.SHAPE_IDS_TOOL].filter(id=>!ids.has(id)).join(','));
  let overlap=0;for(let i=1;i<placed.length;i++)if(placed[i].start-R.MARGIN_GRIDS<=placed[i-1].end)overlap++;
  ok('型どうしは前後を空けて重ならない',overlap===0,String(overlap));
  const sample=R.sampleRuntimeNotes(audio);
  const rules=H.analyze(sample.notes),bad=Object.entries(rules).filter(([,v])=>v.length);
  ok('型だけの譜面で手の決まりが0件',!bad.length,bad.map(([k,v])=>`${k} ${v.length}`).join(' '));
  ok('型だけの譜面で押さえている帯の中が0件',!H.onHeldBand(sample.notes).some(x=>x.blocked));
  const chains=sample.notes.filter(n=>Array.isArray(n.nodeMs));
  ok('CHAIN SLIDE は長さ0.3〜1.0秒・節は帯の中で70ms以上あける',chains.length>0&&chains.every(n=>{const d=n.endTimeMs-n.timeMs;
    return d>=300&&d<=1000&&n.nodeMs.every((t,i)=>t>n.timeMs&&t<n.endTimeMs&&(i===0||t-n.nodeMs[i-1]>=70));}),`${chains.length}本`);
  ok('CHAIN SLIDE の帯は道の中(中心0.5〜5.5レーン)',chains.every(n=>n.slidePoints.every(p=>p.lane>=0&&p.lane<=5)));
  ok('ノーツは道の中(サブレーン0〜12)',sample.notes.every(n=>n.subLane>=0&&n.subLane+n.subLaneWidth<=12&&n.subLaneWidth>=1));
}
// 5
{
  const BEAT=audio.timing.subdivisionsPerBeat;
  // 拍ごとのタップと、モンスターノーツ・終わりの長押しの入った小さな譜面
  const notes=[];for(let g=0;g<4000;g+=BEAT)notes.push({type:'TAP',grid:g,lane:2,subLane:4,subLaneWidth:3});
  const monsters=[640,1280,1920,2560].map((g,i)=>{const n=notes.find(x=>x.grid===g);n.monsterSlot=i+1;return n;});
  const last=notes[notes.length-1];last.type='HOLD';last.durationGrids=8;last.endingHold=true;
  const res=R.applyRefShapes(notes,audio,{difficulty:'MASTER'});
  ok('型が当たる',res.placed.length>0,`${res.placed.length}か所`);
  ok('モンスターノーツは消えない',monsters.every(m=>res.notes.includes(m)));
  ok('終わりの長押しは消えない',res.notes.includes(last));
  ok('もとの notes は書き換えない',notes.length===1000);
  ok('EXPERT はくの字の階段・斜めの段を使わない',!R.applyRefShapes(notes,audio,{difficulty:'EXPERT'}).placed.some(p=>['chain_zigzag','flick_stair','chain_ladder_side_flicks','chain_diagonal_edge'].includes(p.id)));
  ok('HARD には当てない',R.applyRefShapes(notes,audio,{difficulty:'HARD'}).placed.length===0);
  ok('書いた型だけ当てる',R.applyRefShapes(notes,audio,{difficulty:'MASTER',shapes:['flick_stair']}).placed.every(p=>p.id==='flick_stair'));
}
console.log(ng?`NG ${ng}件`:'OK 全部');
process.exit(ng?1:0);
