// 曲ファイル1個の追加を作業ツリーに書かずに検証する。既存の曲は本物の一覧と一緒に組み立てる。
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {readSongs,sourceFile,assemble,catalog} = require('./song-files/build');
const {extend} = require('./song-files/additions');

const id = '4_chart_file_test';
// 実際の追加曲がある状態でも、最後に入れた検証曲の順番と書き戻しを照合する。
const {readAdditions} = require('./song-files/registry');
const order = 1 + Math.max(0,...Array.from(readAdditions().values(),song=>song.order));
const meta = {order,displayName:"Test's song",subtitle:'副題',debugDescription:'開発用の説明',bgmTrackId:'melo_chart_file_test',durationMs:5000,
  levels:{EASY:5,NORMAL:9,HARD:13,EXPERT:20,MASTER:25,HELL:35},beats:[500,0,4],climax:[[3000,4000,1]]};
const fns = Object.keys(meta.levels).map((d,i)=>d+':(t,h,f,s)=>[t('+(2000+i)+',1,1)]');
const text = "mhRegisterSong('"+id+"',{"+fns.join(',')+"},"+JSON.stringify(meta)+');';
const file = id+'.js';
const {versions,parts,additions} = readSongs({[file]:text});
const common = fs.readFileSync(sourceFile,'utf8');
const updated = require('../image/stamp-host')(extend(common,additions),sourceFile);
assert.throws(()=>extend(updated,additions),/不正/);
assert.throws(()=>extend(common,new Map([[id,{...meta,levels:{}}]])),/難易度/);
assert.throws(()=>readSongs({'other.js':text}),/曲 ID/);
const full = assemble(updated,parts);
const list = catalog(updated,versions,full);
const inspect = ';({ids:RHYTHM_DEMO_SONG_IDS,song:RHYTHM_SONGS.at(-1),hell:RHYTHM_HELL_CHARTS["'+id+
  '"],beats:RHYTHM_SONG_BEATS["'+id+'"],climax:RHYTHM_SONG_CLIMAX["'+id+'"]})';
const original = vm.runInNewContext(full+inspect);
const scripts = [];
const document = {createElement:()=>({remove(){}}),head:{appendChild(s){scripts.push(s);}}};
const context = vm.createContext({});
const lazy = vm.runInContext(list+inspect,context);
context.document=document;
assert.equal(lazy.ids.at(-1),id);
assert.equal(lazy.song.displayName,meta.displayName);
assert.equal(lazy.song.bgmTrackId,meta.bgmTrackId);
assert.equal(lazy.song.subtitle,meta.subtitle);
assert.equal(vm.runInContext('RHYTHM_PROTO_SONGS.at(-1).debugDescription',context),meta.debugDescription);
for (const [diff,level] of Object.entries(meta.levels)) {
  assert.equal((diff === 'HELL' ? lazy.hell : lazy.song.difficulties[diff]).level,level);
}
assert.equal(JSON.stringify(lazy.beats),JSON.stringify(meta.beats));
assert.equal(JSON.stringify(lazy.climax),JSON.stringify(meta.climax));
assert.equal(scripts.length,0);
const notes = () => lazy.song.difficulties.EASY.notes;
let waiting;
assert.throws(notes,e=>{waiting=e;return typeof e.then==='function';});
assert.throws(notes,e=>e===waiting);
assert.equal(scripts.length,1);
scripts.pop().onerror();
let error;
assert.throws(notes,e=>{error=e;return /譜面/.test(e.message);});
assert.throws(notes,e=>e===error);
assert.equal(scripts.length,0);
error.retryChart();
assert.throws(notes,e=>e!==waiting && typeof e.then==='function');
const [script] = scripts;
assert.equal(script.src,'rhythm-charts/'+file+'?v='+versions[id][0]);
assert.equal(script.integrity,'sha256-'+versions[id][1]);
document.currentScript=script;
vm.runInContext(text,context);
script.onload();
assert.equal(notes()[0].timeMs,2000);
assert.equal(lazy.hell.notes[0].timeMs,2005);
assert.equal(JSON.stringify(lazy),JSON.stringify(original));
assert.equal(scripts.length,1);
console.log('OK: 1ファイルで新曲の全難易度・曲順・拍・見せ場・HELLを登録。通信失敗と再取得、同時要求の一本化');

// 従来の譜面作りの道具による書き戻し。元の曲に1文字でも混じったら一切書き出さない。
const author = require('./song-files/author');
const blank = author.format(id,meta);
assert.ok(blank.includes('// <4-chart-file-test-v3-master-notes>'));
const initial = readSongs({[file]:blank});
const written = author.collect(id,full,initial);
assert.equal(author.render(readSongs({[file]:written})),full);
assert.throws(()=>author.collect(id,full+'\n',initial),/対象曲以外/);
assert.throws(()=>author.collect('evans',full,initial),/正本がありません/);
const judged=author.withJudgeLevels(id,written), judgedMeta=readSongs({[file]:judged}).additions.get(id);
assert.deepEqual({...judgedMeta.judgeLevels},{...judgedMeta.levels});
// 一度決めた判定用の Lv. は、表示の Lv. を変えても上書きしない
const pinned=author.format(id,{...judgedMeta,judgeLevels:{...judgedMeta.levels,EASY:7}},readSongs({[file]:judged}).parts);
assert.equal(author.withJudgeLevels(id,pinned),pinned);
console.log('OK: 新曲だけの書き戻しと、他の変更の拒否');

const {render:tracks} = require('./song-files/tracks');
const oldTracks = "const BGM_TRACKS = [\n  { id:'demo', name:'前の曲', src:'audio/demo.mp3' },\n];\n";
const audio = {src:'audio/test.mp3',creator:'作曲者',gain:0.9};
const added = new Map([[id,{...meta,audio}]]);
const generated = tracks(oldTracks,added);
const result = vm.runInNewContext(generated+';BGM_TRACKS');
assert.equal(result.length,2);
assert.equal(result[1].id,meta.bgmTrackId);
assert.equal(result[1].name,meta.displayName);
assert.equal(result[1].src,audio.src);
assert.equal(tracks(generated,added),generated);
assert.equal(tracks(generated,new Map()),oldTracks);
assert.throws(()=>tracks(generated.replace('test.mp3','edited.mp3'),added),/直接/);
assert.throws(()=>tracks(oldTracks,new Map([[id,{...meta,bgmTrackId:'demo',audio}]])),/重複/);
console.log('OK: 音源一覧への反映、重複と手書きの変更を検知');

const {registry} = require('./song-files/registry');
const prepared = registry(new Map([[id,{...meta,trackId:'new_track',hell:{variant:3}}]]));
assert.equal(prepared.tracks[id],'new_track');
assert.equal(prepared.markers[id],'new-track-v3');
const config = prepared.hell[id];
assert.equal(config.zero,meta.beats[1]);
assert.equal(config.beat,meta.beats[0]);
assert.equal(config.track,prepared.tracks[id]);
assert.equal(config.marker,prepared.markers[id]);
assert.equal(config.variant,3);
assert.equal(Number(config.levelRe.exec(full)[1]),meta.levels.HELL);
assert.equal(registry(new Map([[id,{...meta,levels:{EASY:1}}]])).hell[id],undefined);
console.log('OK: 音源・マーカー・HELL の設定は曲のファイルから取得');
const {mergeTracks} = require('./song-files/tracks');
const another = tracks(oldTracks,new Map([['other',{...meta,bgmTrackId:'other',audio}]]));
assert.equal(mergeTracks(generated,another),oldTracks);
assert.equal(mergeTracks(generated,another.replace('前の曲','別の曲')),null);
assert.throws(()=>mergeTracks(generated,another.replace('test.mp3','other.mp3')),/直接/);
console.log('OK: 別々の音源の追加を統合。手書きが異なるときは止める');

// 原曲に初めて別の版を足す場合と、すでに組がある場合。元の並び順に割り込まない。
const lyricCards=['images/song-lyrics/test-1.jpg','images/song-lyrics/test-2.jpg'];
for(const original of ['monster_hero','evans']) {
  const withInfo = extend(common,new Map(additions).set(id,{...meta,lyricCards,version:{original,label:'別の版'}}));
  const info = vm.runInNewContext(assemble(withInfo,parts)+';({group:rhythmSongVersionGroup("'+id+
    '"),cards:RHYTHM_SONG_LYRIC_CARDS["'+id+'"]})');
  assert.ok(info.group.some(([key])=>key===original));
  assert.deepEqual(Array.from(info.group.at(-1)),[id,'別の版']);
  assert.deepEqual(Array.from(info.cards),lyricCards);
}
assert.throws(()=>extend(common,new Map([[id,{...meta,version:{original:'no_such_song',label:'別の版'}}]])),/元になる曲/);
console.log('OK: 歌詞カードと別の版を同じ曲ファイルから登録');

// 連結時だけ曲の音源を足す。順番・ハッシュ・書き戻し・既存の行への混入も確認。
const trackTools = require('./song-files/tracks');
const oldAudio = '// <audio-cache-keys>\n    "audio/demo.mp3": "0123456789ab",\n    "audio/z.mp3": "9876543210ff",\n// </audio-cache-keys>';
const extraAudio = trackTools.audioRows(added, src=>{assert.equal(src,audio.src);return 'abc';});
const allAudio = trackTools.audio(oldAudio,extraAudio);
assert.equal(allAudio,oldAudio.replace('    "audio/z.mp3"','    "audio/test.mp3": "ba7816bf8f01",\n    "audio/z.mp3"'));
assert.equal(trackTools.audio(allAudio,extraAudio,true),oldAudio);
assert.throws(()=>trackTools.audio(allAudio,extraAudio),/重なって/);
assert.throws(()=>trackTools.audio(allAudio.replace('ba7816bf8f01','000000000000'),extraAudio,true),/直接/);
assert.throws(()=>trackTools.audio(oldAudio.replace('demo.mp3','zz.mp3'),extraAudio),/並び/);
assert.throws(()=>trackTools.audioRows(new Map([...added,['b',{audio}]]),()=>''),/確認/);
assert.equal(trackTools.audio(oldAudio,new Map()),oldAudio);
console.log('OK: 曲別の音源の印は連結時だけ反映し、部品に残さない');

const oldGenre = oldTracks+"const RHYTHM_SONG_GENRE_TAGS = Object.freeze({\n  old_song: Object.freeze(['boss']),\n});\n";
const tagged = new Map([[id,{...meta,genreTags:['boss'],audio}]]);
const withGenre = tracks(oldGenre,tagged);
assert.deepEqual(Array.from(vm.runInNewContext(withGenre+';RHYTHM_SONG_GENRE_TAGS["'+id+'"]')),['boss']);
assert.equal(tracks(withGenre,tagged),withGenre);
assert.equal(tracks(withGenre,new Map()),oldGenre);
assert.throws(()=>tracks(withGenre.replaceAll('boss','other'),tagged),/直接/);
assert.throws(()=>tracks(oldGenre,new Map([['old_song',{genreTags:['boss']}]])),/重複/);
assert.throws(()=>tracks(oldGenre,new Map([[id,{genreTags:['boss','boss']}]])),/重複/);
console.log('OK: ボス曲のジャンルを曲別ファイルから連結し、他の曲の印を保つ');

// 難易度が違う別版と画像が共通でも縮小版の登録は1枚。小さい元画像は対象外。
const artSong = {...meta, artwork:'images/song-art/4-chart-file-test.jpg', thumbHash:'1234567890ab'};
const otherArt = {...artSong, order:order+1};
const artPath = 'images/song-art-thumbs/4-chart-file-test.jpg';
const artTable = extend(common,new Map([[id,artSong],['other_art',otherArt]]));
assert.equal(artTable.split(artPath).length,2);
assert.ok(!extend(common,new Map([[id,{...artSong,thumbHash:'-'+artSong.thumbHash}]])).includes(artPath));
assert.throws(()=>extend(common,new Map([[id,{...artSong,thumbHash:'x'}]])),/指紋/);
console.log('OK: 新曲のジャケットの登録、重複の統合、小さい画像の除外');
