'use strict';
// 特別編の台本から実際に選ぶ曲、効果音、元の音量計算と音声ファイルを調べる。端末の設定は読まない。
const {readFileSync:read,writeFileSync:write,mkdirSync,copyFileSync,mkdtempSync}=require('node:fs');
const path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),cp=require('node:child_process'),crypto=require('node:crypto');
const src=path.resolve(process.argv[2],'monster-hero'), file='src/parts/79-xmas-special.jsx';
const get=f=>read(path.join(src,f),'utf8'), input=get(file), temp=mkdtempSync(path.join(os.tmpdir(),'flower-'));
const copy=path.join(temp,'monster-hero',file);mkdirSync(path.dirname(copy),{recursive:true});write(copy,input);
cp.execFileSync('git',['init','-q'],{cwd:temp});
cp.execFileSync('git',['apply',path.join(__dirname,'flower.patch')],{cwd:temp});
const after=read(copy,'utf8'),book=JSON.parse(get('data/xmas-special-2026.json'));
const audio=get('src/parts/14-audio.jsx'), settings=get('src/parts/13-bgm-and-rhythm-settings.jsx');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function track(key){
  const line=settings.split('\n').find(row=>row.includes("id:'"+key+"'"));
  assert(line,key);
  return {src:line.match(/src:'([^']+)'/)[1],gain:Number(line.match(/gain:([\d.]+)/)[1])};
}
const defs=['MH_VOLUME_CURVE_K','mhVolumeCurve','_gainFromPct','_bgmGain','nvScale','nvBgmBase','nvSeBase','safeTrackGain','applyTrackGain'].map(name=>{
  const text=audio.split('\n').find(s=>s.includes('const '+name+' = '));assert(text,name);return text;
}).join('\n');
const bus=audio.slice(audio.indexOf('const nvApplyBuses ='),audio.indexOf('const nvBusOf ='));
const gain=Function('track','pct',[
  'const bgmVolumePct=pct,seVolumePct=pct,nvVol=null,bgmGain={gain:{cancelScheduledValues(){}}},Tone=true,nvAmbBus=null,nvClockBus=null;',
  'let seValue;const seBus={gain:{rampTo(v){seValue=v}}};',
  defs,bus,'nvApplyBuses();if(track)applyTrackGain(track);return track?bgmGain.gain.value:seValue;'
].join('\n'));
const rows=(s)=>s.slice(0,s.indexOf('const XmasSpecial ='))+'\n'+s.slice(s.indexOf('function useXmasSpecialSound'));
assert.equal(rows(input),rows(after));
async function run(s,last,thoughts){
  const effects=[],calls=[];let cursor=0,ref={current:null};
  const effectsApi=(f,deps)=>{
    const idx=cursor++,prev=effects[idx];
    if(prev&&deps.length===prev.deps.length&&prev.deps.every((val,j)=>Object.is(val,deps[j])))return;
    prev?.close?.();effects[idx]={deps,close:f()};
  };
  const sound={currentBgmKey:()=>null,playBGM:key=>calls.push(['bgm',key]),stopBGM:()=>calls.push(['stop']),
    fgPlaySeFile:async(src,o)=>{assert(o.wanted());calls.push(['se',src,o.db??0]);return{stop:seconds=>calls.push(['fade',seconds])}}};
  const {play,visible}=Function('Audio_','useRef','useEffect',rows(s)+'\nreturn {play:useXmasSpecialSound,visible:xmasVisible}')(sound,()=>ref,effectsApi);
  const invoke=(...args)=>{cursor=0;play(...args)};
  let count=0;
  invoke(false,null,null,0,0);
  for(const [ch,[,lines]] of book.entries()){
    for(const [i,row] of lines.entries()){
      if(!visible(row,ch+1,{last,thoughts}))continue;
      invoke(true,row[3],row[4],ch,i);await Promise.resolve();count++;
    }
    invoke(false,null,null,ch,0);
  }
  for(const e of effects)e.close?.();
  return {count,calls};
}
// 先頭4秒までをステレオ・44.1 kHz にそろえ、振幅をFloat32で比較する。無音の時は0になることも確認。
function measure(calls) {
  const files=[...new Map(calls.filter(([type])=>type==='bgm'||type==='se').map(c=>[c[1],c])).values()];
  return files.map(([type,id,db])=>{
    const song=type==='bgm'?track(id):null;
    if(!song)assert.equal(db,0);
    const asset=path.join(src,song?.src||id);
    const data=cp.execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i',asset,'-t','4','-vn','-ac','2','-ar','44100','-f','f32le','pipe:1'],{maxBuffer:2000000});
    const samples=new Float32Array(data.buffer,data.byteOffset,data.length/4);
    assert(samples.length);
    const levels=[0,50,100].map(pct=>{
      const factor=gain(song,pct);
      const result=Float32Array.from(samples,s=>s*factor);
      const rms=Math.sqrt(result.reduce((a,n)=>a+n*n,0)/result.length);
      assert(pct?rms>0:rms===0);
      return {pct,factor,rms,hash:sha(Buffer.from(result.buffer))};
    });
    return {type,id,samples:samples.length,asset:sha(read(asset)),levels};
  });
}
(async()=>{
  const conditions=[];let most=[];
  for(const last of [0,13])for(const thoughts of [true,false]){
    const a=await run(input,last,thoughts),b=await run(after,last,thoughts);
    assert.deepEqual(a,b);
    conditions.push({last,thoughts,rows:a.count,events:a.calls.length,hashes:[sha(JSON.stringify(a)),sha(JSON.stringify(b))]});
    if(last===13&&thoughts)most=[a.calls,b.calls];
  }
  const [a,b]=most.map(measure);assert.deepEqual(a,b);
  assert.equal(a.filter(x=>x.type==='bgm').length,6);assert.equal(a.filter(x=>x.type==='se').length,7);
  console.log(JSON.stringify({source:sha(rows(input)),after:sha(rows(after)),volumeLogic:sha(defs+bus),conditions,sources:a,comparison:[sha(JSON.stringify(a)),sha(JSON.stringify(b))]},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
