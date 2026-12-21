// 譜面を作る道具と検査が使う対応表。以前の曲は例外の多い従来の対応表をそのまま使う。
// 新曲だけファイルを開く。全曲版へ書き込み中も正本の時刻・記号が使える。
'use strict';
const fs = require('node:fs');
const {readSongs,sourceFile} = require('./build');
function registry(additions) {
  const markers = {}, tracks = {}, hell = {};
  for (const [id,meta] of [...additions].sort((a,b)=>a[1].order-b[1].order)) {
    const track = meta.trackId || id;
    if (!/^[a-z0-9_]+$/.test(track)) throw Error('音源のIDが不正です '+id);
    const marker = track.replace(/_/g,'-')+'-v3';
    markers[id] = marker;
    tracks[id] = track;
    if (!Object.hasOwn(meta.levels,'HELL')) continue;
    const [beat,zero] = meta.beats;
    const levelRe = new RegExp('const mhNew_'+id+'HellChart=mhChart\\((\\d+),');
    hell[id] = {precision:true,variant:0,crosses:'auto',crossUpper:'mover',crossDepth:-1,
      ...meta.hell,marker,track,zero,beat,levelRe,source:'audio'};
  }
  return {markers,tracks,hell};
}
function readAdditions() {
  const legacy = new Set(Array.from(fs.readFileSync(sourceFile,'utf8').matchAll(/mhSongPart\('([a-z0-9_]+)',/g),m=>m[1]+'.js'));
  return readSongs({},file=>!legacy.has(file)).additions;
}
let current;
function readRegistry() {
  if (!current) current = registry(readAdditions());
  return current;
}
module.exports={readAdditions,readRegistry,registry};
