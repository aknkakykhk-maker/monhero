const root=ReactDOM.createRoot(document.getElementById('gallery'))
const allSongs=rhythmDemoSongs(RHYTHM_SONGS)
const diffs=rhythmDemoDifficultyList(RHYTHM_PLAY_DIFFICULTIES)
const pickSong=allSongs.find(x=>x.songId==='stay_with_me')
const props={
  songs:allSongs,difficulties:diffs,bestRecords:{},songId:pickSong.songId,difficultyId:'HARD',
  onListen:(song,diff,options)=>traces.push([song.songId,song.bgmTrackId,diff.id,options||null]),
  onPlay:()=>{throw Error('演奏の誤動作')},
  onListenOptions:()=>traces.push('options'),
  onSongId:id=>traces.push(['song',id]),onDifficultyId:id=>traces.push(['diff',id]),soloPanel:true
}
const start=([k,sort='level'])=>{
  traces.length=0
  ReactDOM.flushSync(()=>root.render(React.createElement(parts[k],{...props,view:{sort}})))
  return [allSongs.length,diffs.length]
}
const get=selector=>{const e=document.querySelector(selector);if(!e)throw Error(selector);return e}
const click=sel=>ReactDOM.flushSync(()=>get(sel).click())
const enter=()=>click('[data-rhythm-song-art-zoom]')
async function sampleGain(){
  const id=traces.findLast(x=>Array.isArray(x)&&x[0]==='stay_with_me')[1]
  const track=BGM_TRACK_BY_ID[id]
  if(track.src!=='audio/bgm-pandora-boss.mp3')throw Error('音源不一致')
  const sound=new Float32Array(await (await fetch('/sample')).arrayBuffer())
  const result={}
  for(const [vol,enabled] of [[0,true],[50,true],[100,true],[200,true],[100,false]]){
    const ctx=new OfflineAudioContext(1,sound.length,44100)
    const src=ctx.createBufferSource(),gain=ctx.createGain()
    setGain(track,vol,gain,enabled)
    src.buffer=ctx.createBuffer(1,sound.length,44100)
    src.buffer.copyToChannel(sound,0);src.connect(gain);gain.connect(ctx.destination);src.start(0)
    const pcm=(await ctx.startRendering()).getChannelData(0)
    let peak=0,total=0
    for(const x of pcm){peak=Math.max(peak,Math.abs(x));total+=x*x}
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',pcm.buffer))
    result[enabled?vol:'mute']={gain:gain.gain.value,peak,rms:Math.sqrt(total/pcm.length),digest:Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')}
  }
  return result
}
const change=i=>click('[data-rhythm-listen-diff="'+(i%2?'HARD':'HELL')+'"]')
function batch(n){
  if(!get('[data-rhythm-listen-diff="HARD"]').matches('[aria-pressed="true"]'))throw Error('初期値')
  const t=performance.now()
  for(let i=0;i<n;i++)change(i)
  return performance.now()-t
}
function repeatCount(){
  counts=0;change(0)
  const n=counts
  if(!get('[data-rhythm-listen-diff="HELL"]').matches('[aria-pressed="true"]'))throw Error('選択')
  change(1);return n
}
function rows(){
  return Array.from(document.querySelectorAll('[data-rhythm-song-row]'),e=>[e.dataset.rhythmSongRow,e.querySelector('[data-rhythm-song-row-level-tone]').dataset.rhythmSongRowLevelTone,e.textContent,e.ariaPressed])
}
async function settle(){
  await Promise.all(Array.from(document.querySelectorAll('[data-rhythm-song-art-modal] img, [data-rhythm-song-lyric-full] img'), img=>img.decode()))
  await document.fonts.ready
  for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
}
