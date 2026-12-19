// Real MP3 frame boundaries and scheduler, synthetic decoding/clock. No audio output or network.
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const raw=fs.readFileSync('monster-hero/src/parts/14-audio.jsx','utf8');
const encoded=new Uint8Array(fs.readFileSync('monster-hero/audio/bgm-departure.mp3'));
const patch=fs.readFileSync(__dirname+'/head.patch','utf8').trimEnd().split('\n').slice(3);
const keep=prefix=>patch.filter(x=>x[0]!==prefix).map(x=>x.slice(1)).join('\n');
assert.equal(raw.split(keep('+')).length,2);
const after=raw.replace(keep('+'),()=>keep('-'));
function code(s){
  function grab(a,b){
    const i=s.indexOf(a),j=s.indexOf(b,i+1);
    assert(i>0&&j>i,a);
    return s.slice(i,j);
  }
  return [
    grab('  const LONG_SONG_SEC = ','  // 長い曲の mp3'),
    grab('  const MP3_BITRATE = ','  // ★メモリの少ない端末'),
    grab('  const androidDevice = ','  const RHYTHM_LOWMEM_LONG_SEC'),
    grab('  const openLongSong = ','  const questClockMoves = '),
    grab('  const startRhythmTrack = ','  const preloadBGM = '),
    'this.open=startRhythmTrack;this.parse=parseMp3Frames;'
  ].join('\n');
}
const idle=()=>new Promise(resolve=>setImmediate(resolve));
async function run(src,ua,{touch=1,loop=false,quest=false,exercise=false,autoStart=false,atMs=null,chunked=false}={}){
  const scheduled=[],decoded=[],callbacks=new Map(),noop=()=>{};
  const liveLongChunks=new Set();
  const audioCtx={currentTime:0,sampleRate:44100,state:'running',
    createGain:()=>({connect:noop,disconnect:noop,gain:{value:0,setValueAtTime:noop,linearRampToValueAtTime:noop}}),
    createBufferSource:()=>({connect:noop,stop:noop,start(when,offset){scheduled.push([when,offset]);}})};
  let job=0;
  const env={audioCtx,navigator:{userAgent:ua,maxTouchPoints:touch},liveLongChunks,
    pageHidden:false,questAudioNeedsClock:false,bgmRequest:0,previewRequest:0,questAudioEpoch:0,
    bgmLongBytes:new Map(),forcedSongBytes:new Map(),activeRhythmGains:new Set(),buffers:new Map(),loadingBuffers:new Map(),
    resolveTrack:key=>({src:key}),stopPreview:noop,stopJingles:noop,stopOthers:noop,
    resumeAudioCtxNoWait:()=>audioCtx,getAudioCtx:()=>audioCtx,ensureAudioCtxRunning:async()=>audioCtx,
    releaseIdleSongBuffers:noop,fetch:()=>{throw Error('network access')},rhythmLongSec:()=>50,
    decodedBytes:0,decodedCount:0,bufferBytes:v=>v.length*8,
    monoRange:()=>[0],longAligned:()=>false,
    stopSource:noop,safeTrackGain:()=>1,enabled:true,masterOut:{},RHYTHM_VOLUME_MAX:200,
    rhythmAudioOutputLatencyMs:()=>0,rhythmTouchFixOn:()=>false,
    setInterval(fn,ms){assert.equal(ms,250);callbacks.set(++job,fn);return job;},clearInterval(id){callbacks.delete(id);}};
  vm.runInNewContext(code(src),env);
  const map=env.parse(encoded);
  assert(map.offsets.length>10000);
  env.fetchSongBytes=async()=>({bytes:encoded,map,long:true});
  env.decode=async(ctx,bytes)=>{
    const m=env.parse(new Uint8Array(bytes));decoded.push(bytes.byteLength);
    const duration=m.offsets.length*m.spf/m.sr;
    return {sampleRate:ctx.sampleRate,length:Math.round(duration*ctx.sampleRate),duration,getChannelData:()=>[1]};
  };
  const song=await env.open('departure',100,{loop,autoStart,atMs,chunked,questCurrent:quest?()=>true:null});
  assert(song);assert(song.durationMs>290000&&song.durationMs<300000);
  async function advance(s){
    audioCtx.currentTime=s;
    for(const fn of callbacks.values())fn();
    await idle();
  }
  const checkHead=()=>[...liveLongChunks][0].has(0);
  assert(song.start());
  await idle();
  assert(checkHead());
  const sequence=[];
  for(let i=1;i<=1184;i++){
    await advance(i/4);
    if(i%20===0)sequence.push([song.songTimeMs(),song.info().chunked.held,checkHead()]);
  }
  assert.equal(song.info().chunked.late,0);assert.equal(song.info().chunked.failed,0);
  const k=scheduled.slice(),d=decoded.slice();
  if(exercise){
    song.pause();assert(song.paused());
    assert(await song.resume());await idle();assert(song.started());
    assert(await song.seek(1000));await idle();assert(checkHead());
    assert(await song.seek(150000));await idle();await advance(298);assert(!checkHead());
    assert(await song.restart());await idle();assert(checkHead());
    assert.equal(song.songTimeMs(),0);assert(!await song.seek(400000));
  }
  song.stop();assert.equal(liveLongChunks.size,0);assert.equal(callbacks.size,0);
  return {scheduled:k,decoded:d,sequence};
}
(async()=>{
  for(const [label,ua,options,change,retain] of [
    ['iPhone','iPhone', {exercise:true},true,false],
    ['iPad','iPad',{},true,false],
    ['iPad desktop UA','Macintosh',{touch:5},true,false],
    ['Mac','Macintosh',{touch:0},false,true],
    ['Android','Android',{},false,false],
    ['iOS preview','iPhone',{loop:true},false,true],
    ['Android preview','Android',{loop:true},false,true],
    ['iOS quest','iPhone',{quest:true},false,true],
    ['Android quest','Android',{quest:true},false,false],
    ['iPhone forced chunks','iPhone',{chunked:true},false,true],
    ['iPhone atMs','iPhone',{atMs:0},false,true],
    ['iPhone immediate / spectator','iPhone',{autoStart:true,atMs:0},false,true]
  ]){
    const a=await run(raw,ua,{...options,exercise:false}),b=await run(after,ua,options);
    assert.deepEqual(a.scheduled,b.scheduled);assert.deepEqual(a.decoded,b.decoded);
    assert.equal(a.sequence.length,59);
    for(let i=0;i<b.sequence.length;i++){
      const [ms,held,head]=b.sequence[i];
      assert.equal(ms,a.sequence[i][0]);
      assert.equal(head,ms<21000||retain);
      assert.equal(a.sequence[i][1]-held,change&&ms>21000?1:0);
    }
    console.log(label,'at 60s',a.sequence[11][1],'->',b.sequence[11][1], 'held,',a.scheduled.length,'identical source starts.');
  }
  console.log('OK: full schedule, simulated pause/resume, backward seek, forward seek, restart, invalid seek and stop.');
})().catch(e=>{console.error(e);process.exitCode=1});
