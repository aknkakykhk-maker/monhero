'use strict';
// リポジトリ直下で source-checks.sh から呼ぶ。試作ソースを標準入力で受け取る。
const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path');
const {createHash}=require('node:crypto');
const file='monster-hero/src/parts/14-audio.jsx';
const base=fs.readFileSync(file,'utf8');
// patch --silent --fuzz=0 -o - monster-hero/src/parts/14-audio.jsx audio.patch | node check.cjs
const trial=fs.readFileSync(0,'utf8'); assert(trial.includes('const reuseSceneLong ='));
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=name=>fs.readFileSync(path.join('monster-hero',name),'utf8');
const tracks=read('src/parts/13-bgm-and-rhythm-settings.jsx');
const rhythm=read('data/rhythm-mode.js');
const vars=[tracks.match(/const BGM_TRACKS = \[[\s\S]+?\n\];/)[0],tracks.match(/^const BGM_TRACK_BY_ID = .+$/m)[0],
 tracks.match(/^const BGM_TRACK_BY_KEY = .+$/m)[0],rhythm.match(/^const RHYTHM_VOLUME_MAX = .+$/m)[0],
 rhythm.match(/^const RHYTHM_OUTPUT_LATENCY_MAX_MS=[\s\S]*?^};/m)[0]].join('\n');
// カウンターと読み取り口をメモリ内の試験対象にだけ足す。判定、解凍、波形は差し替えない。
function instrument(src) {
 assert.equal(src.split('const parseMp3Frames = (u8) => {').length,2);
 return vars+'\n'+src.replace('const parseMp3Frames = (u8) => {', '$& globalThis.obs.scans.push(u8.length);')
 .replace('  return { nvAmbient,', `  globalThis.probe = {
   buffers, bgmLongBytes, longSongBytes, forcedSongBytes, loadBuffer, parseMp3Frames,
   longEntryOf, fetchSongBytes, rhythmLongSec, MP3_BITRATE, MP3_RATE, mp3FrameAt, getAudioCtx,
   rememberBgmLong, seBufferOrder, activeRhythmGains, liveLongChunks, audioUrlWithKey, _gainFromPct, _bgmGain
 };
  return { nvAmbient,`);
}
function run() {
 const cbs=new Map(), MEM_HELD={add:(k,v)=>cbs.set(k,v)};
 const env=(src,userAgent)=>new Function('navigator','MEM_HELD','fetch',instrument(src)+'\nreturn Audio_;')({userAgent},MEM_HELD,()=>{throw Error('unexpected fetch')});
 globalThis.obs={scans:[]};
 const gains=src=>{env(src,'iPhone');return Array.from({length:101},(_,v)=>[probe._gainFromPct(v),probe._bgmGain(v)]);};
 assert.deepEqual(gains(base),gains(trial));
 const {MP3_BITRATE,MP3_RATE,mp3FrameAt}=probe;
 let min=Infinity,formats=0;
 for(const ver of [0,2,3]) for(let sr=0;sr<3;sr++) for(let br=1;br<15;br++) for(const pad of [0,1]) {
  const f=mp3FrameAt([255,224|ver<<3|2,br<<4|sr<<2|pad<<1,0],0);
  assert.equal(f.sr,MP3_RATE[ver][sr]);assert(MP3_BITRATE[ver===3?1:2][br]);
  min=Math.min(min,f.len*f.sr/f.spf);formats++;
 }
 assert(min>900);
 const song='audio/bgm-kiss-mystery.mp3', b=fs.readFileSync('monster-hero/'+song);
 const prepare=ua=>{
  env(trial,ua);
  const e=probe.longEntryOf(song,new Uint8Array(b));assert(e.sec>50&&e.sec<480&&!e.long);
  e.longMeta={rate:48000,duration:50};probe.rememberBgmLong(e);
  return e;
 };
 return (async()=>{
  for(const [ua,limit,target] of [['iPhone',50,'longSongBytes'],['Android',50,'longSongBytes'],['Desktop',0,'forcedSongBytes']]) {
   const e=prepare(ua);obs.scans=[];
   const v=await probe.fetchSongBytes(song,limit);
   assert.equal(v.bytes,e.bytes);assert.equal(v.map,e.map);assert(v.long);assert(!v.longMeta);
   assert.equal(probe[target].get(song),v);assert(!e.long);assert.equal(obs.scans.length,0);
   assert.equal(cbs.get('音・区切る曲の中身')(),b.length);
   probe.rememberBgmLong({url:'next'});probe.rememberBgmLong({url:'third'});
   assert(!probe.bgmLongBytes.has(song));assert.equal(probe[target].get(song),v);
  }
  const e=prepare('Desktop');assert.equal(probe.rhythmLongSec(),480);
  await assert.rejects(probe.fetchSongBytes(song),/unexpected fetch/);
  await assert.rejects(probe.fetchSongBytes(song,e.sec),/unexpected fetch/);
  await assert.rejects(probe.fetchSongBytes('absent',0),/unexpected fetch/);
  const se=fs.readdirSync('monster-hero/audio').filter(k=>/^se-.*\.mp3$/.test(k));
  let bypass=0;
  for(const k of se){
   const raw=fs.readFileSync('monster-hero/audio/'+k);
   const info=probe.longEntryOf(k,raw);
   if(raw.length<480*900){assert(!info.long);bypass++}
  }
  console.log(JSON.stringify({formats,minBytesPerSec:min,gainPairs:101,localSE:se.length,bypass,source:sha(base),trial:sha(trial)},null,2));
 })();
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={base,trial,sha,read,instrument};
