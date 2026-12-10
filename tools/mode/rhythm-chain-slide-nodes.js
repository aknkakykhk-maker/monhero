// CHAIN SLIDE の節の時刻(nodeMs)を、ゲームと同じ置き方で出す(2026-12-10・Rev.47)。
//   譜面を作る道具が chainSlide:true を付けた帯を、ゲームへ書き出すとき(rhythm-chart-v3-pipeline.js・rhythm-hell-mix.js)に使う。
//   置き方はゲーム本体の rhythmChainSlideNodeTimes(16分ごと・始まりと終わりの前後 40ms には置かない・遅い曲は32分)を
//   rhythm-mode.js から読んでそのまま回す(写しを持たない。rhythm-node-band-check.js が同じ関数で突き合わせる)。
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const RUNTIME=path.resolve(__dirname,'../../monster-hero/data/rhythm-mode.js');
const cache=new Map();
// source … rhythm-mode.js の中身(書き込み途中の物を渡せる。拍の表 RHYTHM_SONG_BEATS に新曲の行が入っていること)
const runtimeOf=source=>{
  const text=source||fs.readFileSync(RUNTIME,'utf8');
  if(cache.has(text))return cache.get(text);
  const ctx={console};vm.createContext(ctx);
  vm.runInContext(`${text}\nglobalThis.__x={rhythmSongBeatGrid,rhythmChainSlideNodeTimes,RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED};`,ctx);
  cache.clear();cache.set(text,ctx.__x);
  return ctx.__x;
};
// 節の時刻(ms の並び)。songId の拍の表が無ければ、ゲームと同じく 125ms ごと
const chainNodeTimes=(songId,startMs,endMs,source=null)=>{
  const rt=runtimeOf(source);
  return [...rt.rhythmChainSlideNodeTimes({timeMs:Math.round(startMs),endTimeMs:Math.round(endMs)},rt.rhythmSongBeatGrid(songId))];
};
module.exports={chainNodeTimes,runtimeOf};
