const eventReplayList=()=>EVENT_REPLAYS;
const assistantBonds={},assistantCallStyles={},breederName='テスト',rhythmEventStorySeen=[];
const normalizeAssistantBond=v=>({points:0,...v}),assistantBondLevelOf=()=>1;
const withMonsterIdleArt=(id,art)=>art;
const els=document.querySelector('#root');
const ui=ReactDOM.createRoot(els),id='bq_ch3_ep1';
let position;
function Story(){
 const [eventReplay,setEventReplay]=useState({id,opened:true,step:1,sub:0});
 position=eventReplay.step;
 return <>{/*SCREEN*/}</>
}
const base=EVENT_REPLAYS.map(e=>e.script);
const shown=base.map(s=>eventScriptForPlayer(s,rhythmEventStorySeen));
const whoKey=who=>who.id;
const trial=[[{who:"kiki@secret"},null,{who:"kiki"},{who:"atsu@secret"},{who:"bad"}],[],null,undefined];
window.check=()=>{
 let reads=0;
 const casts=[...base,...shown,...trial].map(lines=>{
  const counted=lines?.map(l=>l&&({...l,get who(){reads++;return l.who}}));
  return storyCastOf(counted).map(w=>[w.id,[...ASSISTANT_LIST,...STORY_GUEST_LIST].indexOf(w)]);
 });
 const change=[{who:"mua"}];const c1=storyCastOf(change).map(whoKey);
 change[0].who='atsu';const c2=storyCastOf(change).map(whoKey);
 return {reads,casts,c1,c2,events:base.length,lines:base.reduce((sum,s)=>sum+s.length,0)};
};
window.show=()=>ReactDOM.flushSync(()=>ui.render(<Story/>));
window.ready=async()=>{
 await new Promise(requestAnimationFrame);
 await document.fonts.ready;
 await Promise.all(Array.from(document.images,i=>i.decode()));
 for(const a of document.getAnimations()){a.pause();a.currentTime=2400;}
 await new Promise(requestAnimationFrame);
 await new Promise(requestAnimationFrame);
 return {step:position,text:els.innerText,cast:[...els.querySelectorAll('img')].map(x=>x.getAttribute('src')),button:[...els.querySelectorAll('button')].map(b=>b.textContent)};
};
window.batch=loops=>{
 let sum=0;
 const t=performance.now();
 for(let i=0;i<loops;i++)for(const script of shown)sum+=storyCastOf(script).length;
 return [performance.now()-t,sum];
};
window.sound=async()=>{
 const s=eventScriptForPlayer(EVENT_REPLAYS.find(e=>e.id===id).script,rhythmEventStorySeen);
 const music=eventScriptBgmAt(s,position);
 if(music!==track.id)throw Error('曲の不一致 '+music);
 const pcm=new Float32Array(await (await fetch('/music.raw')).arrayBuffer());
 const data=[];
 for(const pct of [0,50,100]){
  const ctx=new OfflineAudioContext(2,44100,44100), b=ctx.createBuffer(2,44100,44100);
  for(let i=0;i<2;i++){const channel=b.getChannelData(i);for(let j=0;j<channel.length;j++)channel[j]=pcm[2*j+i]}
  bgmVolumePct=seVolumePct=pct;bgmGain=ctx.createGain();applyTrackGain(track);
  const src=ctx.createBufferSource();src.buffer=b;src.connect(bgmGain);bgmGain.connect(ctx.destination);src.start(0);
  const o=await ctx.startRendering(),waves=[];
  let peak=0, sum=0;
  for(let c=0;c<2;c++){
   const samples=o.getChannelData(c);
   for(const v of samples){peak=Math.max(peak,Math.abs(v));sum+=v*v}
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',samples));
   waves.push(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join(''));
  }
  data.push({music,pct,gain:bgmGain.gain.value,se:nvSeBase(),peak,rms:Math.sqrt(sum/88200),waves});
 }
 return data;
};
window.redraw = n => {
 const t=performance.now();
 for(let i=0;i<n;i++){
  ReactDOM.flushSync(()=>ui.render(<Story/>));
  if(!els.querySelector('[data-story-sheet]').getBoundingClientRect().width)throw Error('画面が空です');
 }
 return performance.now()-t;
};
