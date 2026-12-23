#!/usr/bin/env node
// 判定用の Lv. の控え(RHYTHM_CHART_JUDGE_LEVELS)が、公開中の全曲・全難易度(HELL も)にそろい、公開後に変わっていないかを見張る(2026-12-22)。
//
//   node tools/mode/rhythm-judge-level-lock-check.js            # 見張る(CI でも回す)
//   node tools/mode/rhythm-judge-level-lock-check.js --update   # 新しく公開する曲の行だけを控えに足す(前からある行は変えない)
//
// 【なぜ要るか】スライドの判定の間隔・相棒の上手さは、表示の Lv. ではなくこの控えで動く(2026-12-10 r1210-090)。
//   控えに行が無い曲は表示の Lv. で動くので、表示を付け直すと点まで変わる。12/10 のあとに足した5曲で抜けていた。
// 【抜けていたら】曲ファイル(monster-hero/rhythm-charts/<曲ID>.js)の第3引数に "judgeLevels" を足す。
//   node tools/mode/song-files/author.js collect <曲ID> が、無ければいまの Lv. から書く。
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..'),LOCK=path.join(__dirname,'rhythm-judge-level-lock.json');
const DIFFS=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
const ctx={console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8')+
  '\n;globalThis.__x={RHYTHM_SONGS,RHYTHM_DEMO_SONG_IDS,RHYTHM_HELL_CHARTS,RHYTHM_CHART_JUDGE_LEVELS,rhythmChartJudgeLevel,rhythmSlideCheckpointIntervalMs};',ctx);
const rt=ctx.__x,ids=new Set(rt.RHYTHM_DEMO_SONG_IDS),now={},missing=[];
for(const song of rt.RHYTHM_SONGS){if(!ids.has(song.songId))continue;
  for(const d of DIFFS){const chart=d==='HELL'?rt.RHYTHM_HELL_CHARTS[song.songId]:song.difficulties[d];if(!chart)continue;
    const row=rt.RHYTHM_CHART_JUDGE_LEVELS[song.songId],own=row&&row[d];
    if(!Number.isSafeInteger(own)||own<=0){missing.push(`${song.songId}/${d}`);continue;}
    // 値と、そこから出るスライドの判定の間隔。わざと別の表示 Lv. を渡しても控えが勝つことも一緒に見る
    const used=rt.rhythmChartJudgeLevel(song.songId,d,{level:999});
    (now[song.songId]=now[song.songId]||{})[d]=[used,Math.round(rt.rhythmSlideCheckpointIntervalMs(d,used)*1000)/1000];}}
let ng=0;const check=(name,ok,detail='')=>{console.log(`${ok?'OK':'NG'} ${name}${ok||!detail?'':` — ${detail}`}`);if(!ok)ng++;};
check(`公開中の ${Object.keys(now).length}曲の全難易度に判定用の Lv. の控えがある`,!missing.length&&Object.keys(now).length>0,`${missing.join(' ')} → 曲ファイルに judgeLevels を足す(node tools/mode/song-files/author.js collect <曲ID>)`);
const lock=fs.existsSync(LOCK)?JSON.parse(fs.readFileSync(LOCK,'utf8')):{note:'公開中の曲の判定用の Lv. と、スライドの判定の間隔(ms)。変えると点が変わるので、前からある行は変えない。新曲の行は rhythm-judge-level-lock-check.js --update で足す',songs:{}};
const changed=[],unlisted=[];
for(const [id,row] of Object.entries(lock.songs))for(const [d,v] of Object.entries(row)){const n=(now[id]||{})[d];if(!n||n[0]!==v[0]||n[1]!==v[1])changed.push(`${id}/${d} ${v} → ${n||'無い'}`);}
for(const [id,row] of Object.entries(now))for(const d of Object.keys(row))if(!(lock.songs[id]||{})[d])unlisted.push(`${id}/${d}`);
check('公開中の曲の判定用の Lv. とスライドの判定の間隔が変わっていない',!changed.length,changed.slice(0,8).join(' / '));
if(process.argv.includes('--update')){
  if(ng){console.log('NG があるので控えは更新しない');process.exit(1);}
  for(const [id,row] of Object.entries(now))lock.songs[id]={...row,...lock.songs[id]};
  fs.writeFileSync(LOCK,`{\n"note":${JSON.stringify(lock.note)},\n"songs":{\n${Object.entries(lock.songs).map(([k,v])=>`${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n}\n`);
  console.log(`控えに足した: ${unlisted.length}譜面`);
}else check('公開中の全譜面が控えに載っている',!unlisted.length,`${unlisted.slice(0,8).join(' ')} → --update`);
console.log(ng?`${ng}件 NG`:'すべて合格');process.exit(ng?1:0);
