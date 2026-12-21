#!/usr/bin/env node
// モンヒロビートの曲(RHYTHM_SONGS・RHYTHM_PROTO_SONGS)の bgmTrackId が、BGM の一覧(BGM_TRACKS)に在るかを突き合わせる(2026-12-03)。
// 書き忘れ・綴り違いがあると「曲えらびには並ぶのに無音で始まる」。それまでは新曲のときに目で確かめていた(rhythm-song-add スキル 6 の注意)。
//
//   node tools/mode/rhythm-bgm-track-id-check.js
//
// ① すべての曲に bgmTrackId がある
// ② 公開中の曲(RHYTHM_SONGS)の bgmTrackId は BGM_TRACKS の id に在る。HELL・試作(RHYTHM_PROTO_SONGS)は BGM_TRACKS か
//    デバッグ専用の BGM_PROTO_TRACKS に在る(試作曲の音源は BGMアレンジに並べないため BGM_TRACKS に入れない・BGM_TRACK_BY_ID で引く)
// ③ その BGM_TRACKS の src のファイルが monster-hero/ の下に在る
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};

// BGM の一覧は parts の配列の書き方のまま切り出して動かす(生成物の game-system.jsx は開かない)
const parts=require('../mode/song-files/tracks').settings(read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'));
const start=parts.indexOf('const BGM_TRACKS = [');
const end=start<0?-1:parts.indexOf('\n];',start);
let tracks=[];
try{const ctx={};vm.runInNewContext(`${parts.slice(start,end+3)}\nthis.out=BGM_TRACKS;`,ctx);tracks=ctx.out;}catch(e){console.log(`BGM_TRACKS を読めない: ${e.message}`);}
ok('BGM_TRACKS を読めた',Array.isArray(tracks)&&tracks.length>10,`${tracks.length}曲`);
const byId=new Map(tracks.map(t=>[t&&t.id,t]));
let protoTracks=[];
{const ps=parts.indexOf('const BGM_PROTO_TRACKS = Object.freeze([');const pe=ps<0?-1:parts.indexOf('\n]);',ps);
  try{const c={};vm.runInNewContext(`${parts.slice(ps,pe+4)}\nthis.out=BGM_PROTO_TRACKS;`,c);protoTracks=c.out;}catch(e){console.log(`BGM_PROTO_TRACKS を読めない: ${e.message}`);}}
ok('BGM_PROTO_TRACKS(デバッグ専用の試作曲の音源)を読めた',Array.isArray(protoTracks)&&protoTracks.length>=1,`${protoTracks.length}曲`);
const protoById=new Map(protoTracks.map(t=>[t&&t.id,t]));

const ctx={};
vm.runInNewContext(`${read('monster-hero/data/rhythm-mode.js')}\nthis.out={songs:typeof RHYTHM_SONGS!=='undefined'?RHYTHM_SONGS:[],proto:typeof RHYTHM_PROTO_SONGS!=='undefined'?RHYTHM_PROTO_SONGS:[]};`,ctx);
const songs=[...ctx.out.songs.map(s=>['RHYTHM_SONGS',s]),...ctx.out.proto.map(s=>['RHYTHM_PROTO_SONGS',s])];
ok('曲の一覧を読めた',ctx.out.songs.length>10,`公開 ${ctx.out.songs.length}曲・HELL など ${ctx.out.proto.length}曲`);

const noId=[],unknown=[],missingFile=[];
for(const [where,s] of songs){const id=s&&s.bgmTrackId,name=`${where} ${s&&s.songId}`;
  if(!id){noId.push(name);continue;}
  const t=byId.get(id)||(where==='RHYTHM_PROTO_SONGS'?protoById.get(id):null);if(!t){unknown.push(`${name} → ${id}`);continue;}
  if(!t.src||!fs.existsSync(path.join(ROOT,'monster-hero',t.src)))missingFile.push(`${name} → ${id} → ${t.src||'(src なし)'}`);}
ok('すべての曲に bgmTrackId がある',noId.length===0,noId.slice(0,8).join(' / '));
ok('bgmTrackId が BGM の一覧に在る(無いと曲えらびに並ぶのに無音で始まる)',unknown.length===0,unknown.slice(0,8).join(' / '));
ok('その曲の音源ファイルが在る',missingFile.length===0,missingFile.slice(0,8).join(' / '));
console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
