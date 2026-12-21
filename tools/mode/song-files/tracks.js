// 新しい音源を伴う曲だけ BGM_TRACKS の末尾へ。既存音源を使う曲は bgmTrackId だけでよい。
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {quote} = require('./additions');
const game = path.resolve(__dirname,'../../../monster-hero');
const begin = '  // <rhythm-song-tracks> ';
const end = '  // </rhythm-song-tracks>\n';
const genreStart = '  // <rhythm-song-genres> ';
const genreEnd = '  // </rhythm-song-genres>\n';
const digest = text => createHash('sha256').update(text).digest('hex');

function strip(source, begin, end) {
  const at = source.indexOf(begin);
  if (at !== -1) {
    const first = source.indexOf('\n',at), last = source.indexOf(end,first);
    if (last < first || source.slice(at+begin.length,first) !== digest(source.slice(first+1,last)))
      throw Error('曲別の音源一覧に直接の変更があります');
    source = source.slice(0,at)+source.slice(last+end.length);
  }
  if (source.includes(begin) || source.includes(end)) throw Error('曲別の音源一覧の印が不正です');
  return source;
}

function render(source, additions) {
  source = strip(strip(source,begin,end),genreStart,genreEnd);
  const songs = [...additions].sort((a,b)=>a[1].order-b[1].order);
  const tags = songs.filter(([,meta])=>meta.genreTags!==undefined);
  if (tags.length) {
    const start = source.indexOf('const RHYTHM_SONG_GENRE_TAGS = Object.freeze({');
    const pos = source.indexOf('\n});',start);
    if (start<0 || pos<0) throw Error('曲のジャンルの表がありません');
    const existing = new Set([...source.slice(start,pos).matchAll(/^\s*['"]?(\w+)['"]?:/gm)].map(m=>m[1]));
    let rows = '';
    for (const [id,{genreTags}] of tags) {
      if (existing.has(id) || !Array.isArray(genreTags) || !genreTags.length ||
          new Set(genreTags).size!==genreTags.length || !genreTags.every(tag=>typeof tag==='string' && /^[a-z0-9_]+$/.test(tag)))
        throw Error('曲のジャンルが不正・重複 '+id);
      rows += '  '+quote(id)+': Object.freeze(['+genreTags.map(quote).join(',')+']),\n';
    }
    source = source.slice(0,pos+1)+genreStart+digest(rows)+'\n'+rows+genreEnd+source.slice(pos+1);
  }
  const start = source.indexOf('const BGM_TRACKS = [');
  const pos = source.indexOf('\n];',start);
  const ids = new Set([...source.slice(start,pos).matchAll(/\bid:\s*['"]([^'"]+)['"]/g)].map(m=>m[1]));
  let rows = '';
  for (const [id,meta] of songs) {
    if (!meta.audio) continue;
    const {src,creator='',gain=1,name=meta.displayName} = meta.audio;
    if (ids.has(meta.bgmTrackId) || !/^audio\/[\w.-]+\.mp3$/.test(src||'') ||
        !Number.isFinite(gain) || gain<0 || gain>1.25) throw Error('曲の音源が不正・重複 '+id);
    ids.add(meta.bgmTrackId);
    rows += '  { id:'+quote(meta.bgmTrackId)+', name:'+quote(name)+', creator:'+quote(creator)+
      ', src:'+quote(src)+', gain:'+gain+', loop:true },\n';
  }
  if (!rows) return source;
  if (start<0 || pos<0 || !source.slice(start,pos).trimEnd().endsWith(',')) throw Error('BGM_TRACKS の末尾が不正です');
  return source.slice(0,pos+1)+begin+digest(rows)+'\n'+rows+end+source.slice(pos+1);
}

// 新曲の音源を連結時だけ加える。曲を足しただけで共通の部品を再記録しない。
// 旧来の手書きの一覧は不変。全音源と照合する --check には展開後を渡す。
const settingsName = '13-bgm-and-rhythm-settings.jsx';
const audioName = '14-audio.jsx';
const startKeys = '// <audio-cache-keys>\n';
const endKeys = '// </audio-cache-keys>';
function additions() {
  return require('./registry').readAdditions();
}
function keys(source) {
  const left=source.indexOf(startKeys),right=source.indexOf(endKeys);
  if (left<0 || right<left || left!==source.lastIndexOf(startKeys) || right!==source.lastIndexOf(endKeys))
    throw Error('音源の印の範囲が不正です');
  const from=left+startKeys.length;
  const rows=source.slice(from,right).trimEnd().split('\n').filter(Boolean);
  return {rows, write: lines=>source.slice(0,from)+lines.join('\n')+'\n'+source.slice(right)};
}
function audioRows(songs,read=src=>fs.readFileSync(path.join(game,src))) {
  const rows=new Map();
  for (const [id,meta] of songs) {
    if (!meta.audio) continue;
    const {src}=meta.audio;
    if (!/^audio\/[\w.-]+\.mp3$/.test(src) || rows.has(src)) throw Error('追加する音源を確認してください '+id);
    rows.set(src,digest(read(src)).slice(0,12));
  }
  return rows;
}
function rowKey(line) {
  const m=/^    ("(?:[^"\\]|\\.)+"): "[a-f0-9]{12}",$/.exec(line);
  if (!m) throw Error('音源の印の書式が不正です');
  return JSON.parse(m[1]);
}
function audio(source, added, reverse=false) {
  if (!added.size) return source;
  const {rows,write}=keys(source);
  if (rows.some((line,i)=>i && rowKey(line)<=rowKey(rows[i-1]))) throw Error('音源の印の並びが不正です');
  const keep=rows.filter(line=>!added.has(rowKey(line)));
  if (!reverse && keep.length!==rows.length) throw Error('曲別の音源と共通の音源が重なっています');
  const complete=keep.concat([...added].map(([src,hash])=>'    '+JSON.stringify(src)+': "'+hash+'",'));
  complete.sort((a,b)=>rowKey(a)<rowKey(b)?-1:rowKey(a)>rowKey(b)?1:0);
  if (reverse && source!==write(complete)) throw Error('曲別の音源の印に直接の変更があります');
  return write(reverse?keep:complete);
}
function part(name,source,reverse=false) {
  if (name===settingsName) {
    const plain=render(source,new Map()), checked=render(plain,additions());
    if (reverse && checked!==source) throw Error('曲別の音源一覧に直接の変更があります');
    if (!reverse && source!==plain) throw Error('曲別の音源一覧は連結したときだけ加えてください');
    return reverse ? plain : checked;
  }
  if (name===audioName) return audio(source,audioRows(additions()),reverse);
  return source;
}
function settings(source) {
  return part(settingsName,source);
}
module.exports={render,settings,part,audio,audioRows,additions};

// 両側の生成部分を検証して外した後、手書きの内容が同じ場合にだけ自動で解く。
function mergeTracks(ours,theirs) {
  const manual = render(ours,new Map());
  return manual === render(theirs,new Map()) ? manual : null;
}
module.exports.mergeTracks = mergeTracks;
