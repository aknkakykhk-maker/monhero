// 図鑑を開く人の手持ちと助手を固定する。実機やブラウザーの保存には触れない。
const root=ReactDOM.createRoot(document.querySelector('#slot'));
const owned=dexMonsterList().map(m=>m.id).filter((_,i)=>i%2===0);
const items=dexScreenEntries(owned);
const selected=dexScreenMainLineages().find(f=>items.filter(m=>dexEntryLineageOf(m).main.id===f.id).length>1);
let filter='all',actions=[],active=0;
const frame=()=>new Promise(requestAnimationFrame);
function render(k){
  ReactDOM.flushSync(()=>root.render(React.createElement(versions[k].view,{
    dexLineageFilter:filter,unlockedMonsterIds:owned,
    onSelectLineage:x=>{filter=x;actions.push('主血統 '+x);},
    onOpenDetail:id=>actions.push('詳細 '+id),
    onBackToManagement:()=>actions.push('M/B管理')
  })));
}
async function ready(){
  await document.fonts.ready;
  for(let i=0;i<4;i++) await frame();
  for(let i=0;i<50;i++){
    const list=document.querySelector('[data-dex-list]');
    const b=list.getBoundingClientRect();
    if(![...list.querySelectorAll('[data-dex-pending]')].some(el=>{
       const rect=el.getBoundingClientRect();return rect.bottom>b.top-264 && rect.top<b.bottom+264;
    }))break;
    await frame();
  }
  await Promise.all([...document.images].map(im=>im.decode()));
  await frame();await frame();
}
function checkDex(){
  const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('倍率の違い')};
  const [a,b]=versions;
  eq(a.checks(),b.checks());
  let samples=0;
  for(const list of [items,[],...dexScreenMainLineages().map(f=>items.filter(m=>dexEntryLineageOf(m).main.id===f.id))]){
    eq(a.scale(list),b.scale(list));
    samples+=list.length;
  }
  return {entries:items.length,owned:owned.length,filters:dexScreenMainLineages().length,styleChecks:samples,lookupChecks:a.checks().length,scaled:a.scale(items).filter(Boolean).length};
}
async function showDex([k,pos]){
  active=k;filter='all';actions=[];
  ReactDOM.flushSync(()=>root.render(null));
  Object.assign(versions[k].memo,{filter:null,top:0});
  render(k);await ready();
  let list=document.querySelector('[data-dex-list]');
  if(pos==='middle'||pos==='back')list.scrollTop=(list.scrollHeight-list.clientHeight)/2;
  if(pos==='last')list.scrollTop=list.scrollHeight;
  if(pos==='filter'){
    const i=dexScreenMainLineages().findIndex(f=>f.id===selected.id)+1;
    document.querySelectorAll('[data-dex-lineage-chips] button')[i].click();
    render(k);
  }
  if(pos==='back'){
    const top=list.scrollTop;
    const target=[...list.querySelectorAll('[data-dex-entry]')].find(b=>b.getBoundingClientRect().top>=list.getBoundingClientRect().top);
    target.click();
    ReactDOM.flushSync(()=>root.render(null));render(k);
    list=document.querySelector('[data-dex-list]');
    if(Math.abs(list.scrollTop-top)>1)throw Error('表示位置の復元');
  }
  await ready();
  const entries=[...list.querySelectorAll('[data-dex-entry]')];
  const payload=entries.map(node=>[node.getAttribute('aria-label'),node.dataset.dexEntryStatus,node.textContent,node.querySelector('img')?.getAttribute('src'),node.querySelector('img')?.style.transform]);
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload))));
  const bounds=list.getBoundingClientRect();
  const waiting=[...list.querySelectorAll('[data-dex-pending]')];
  const missVisible=waiting.filter(el=>{const r=el.getBoundingClientRect();return r.bottom>bounds.top && r.top<bounds.bottom;}).length;
  return {n:entries.length,pending:waiting.length,missVisible,images:list.querySelectorAll('img').length,missing:[...document.images].filter(im=>!im.naturalWidth).length,
    counts:document.querySelector('[data-dex-count-breakdown]').textContent,filter,actions,top:list.scrollTop,height:list.scrollHeight,
    labelsAndArt:Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')};
}
async function checkSound(k){
  filter='all';render(k);await ready();
  const pcm=new Float32Array(await (await fetch('/profile.raw')).arrayBuffer());
  const output=[];
  for(const pct of [0,50,100]){
    const ctx=new OfflineAudioContext(2,44100,44100);
    const sound=ctx.createBuffer(2,44100,44100);
    for(let c=0;c<2;c++){const s=sound.getChannelData(c);for(let i=0;i<s.length;i++)s[i]=pcm[i*2+c]}
    bgmVolumePct=pct;seVolumePct=pct;
    bgmGain=ctx.createGain();applyTrackGain(track);
    const node=ctx.createBufferSource();node.buffer=sound;node.connect(bgmGain);bgmGain.connect(ctx.destination);node.start(0);
    const data=await ctx.startRendering();
    let sum=0,peak=0;
    const waves=[];
    for(let c=0;c<2;c++){
      const channel=data.getChannelData(c);
      for(const sample of channel){sum+=sample*sample;peak=Math.max(peak,Math.abs(sample))}
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',channel));
      waves.push(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join(''));
    }
    output.push({pct,track:track.id,gain:bgmGain.gain.value,seGain:nvSeBase(),peak,rms:Math.sqrt(sum/(2*44100)),waves});
  }
  return output;
}
