'use strict';
// Read-only Playwright harness. Run from repo root. No game file is written.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const apply=require('./variants.cjs');
const root=process.cwd(), crypto=require('node:crypto');
const [variant='base',width='390',ms='8000']=process.argv.slice(2);
assert(['base','trial'].includes(variant)&&['390','844'].includes(width)&&+ms>=500);
const viewport={width:+width,height:1234-width};
const files=new Map(), missing=new Set(), out={variant,viewport,duration:+ms,phases:{},checks:{},errors:0};
let phase='boot';
function install(){
 const st={...BEAT_QUEST_STORE.get(),starter:{v:1,pick:'Mocchi',joined:['Tiger','Pixie']},entryRead:'ready'};
 const party=st.party,story=beatQuestStoryNormalize({started:[1,2,3],cleared:[1,2,3]});
 st.tavern=beatQuestTavernParse({v:1,members:BEAT_QUEST_SPECIES_IDS.slice(3).filter(sp=>MONSTER_FACE_CROP[sp]).slice(0,15).map(sp=>({sp}))});
 const items=[],seen=new Set();
 for(let armorTier=1;armorTier<=10;armorTier++)for(const base of BEAT_QUEST_ARMOR_BASE_IDS){
  const src=bqgArmorArt(base,armorTier);
  if(src&&!seen.has(src)&&items.length<60){seen.add(src);items.push({uid:'test'+items.length,base,armorTier});}
 }
 st.gear=beatQuestNormalizeGear({items});
 const mount=(cmp,props)=>_root.render(React.createElement('div',{className:'mh-app',style:{display:'flex',flexDirection:'column',height:'100%',width:'100%',minHeight:0}},React.createElement(cmp,props)));
 const onBack=()=>{};
 return {
  held:()=>({cache:beatQuestArtDone.size,heldImages:MEM_HELD.list().find(x=>x.name==='握る絵')?.mb,mb:+MEM_HELD.list().reduce((a,v)=>a+v.mb,0).toFixed(2)}),
  settled:()=>beatQuestArtQueue,
  show(mode){
   if(mode==='multi')window.__mhBeatQuestAllChapters=true;
   else delete window.__mhBeatQuestAllChapters;
   if(mode==='map'||mode==='multi')mount(BeatQuestMapScreen,{tier:1,party,trainDaily:st.trainDaily,adventureEquip:beatQuestEquipOf(st,true),starter:st.starter,onBack});
   if(mode==='tavern')mount(BeatQuestPickSheet,{slot:0,party,st,onClose:onBack});
   if(mode==='loadout')mount(BeatQuestGearScreen,{st,story,onBack});
   if(mode==='gear')document.querySelector('[data-beat-quest-gear-inv-open]').click();
   if(mode==='reset')_root.render(null);
  }
 };
}
function instrument(text,type=variant){
 if(type==='trial')for(const key of ['map','tavernCall','tavernLoad','gear'])text=apply(text,key);
 function replace(a,b){assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
 replace('const _loadDyeArtImage = url => _loadArtImage(url);','const _loadDyeArtImage = url => {window.dyeCalls.push(url);return _loadArtImage(url)};');
 const map='const map = beatQuestMapOf(ch ? ch.chapter : 1);';
 replace(map,map+' window.chapterCalls.push(ch?.chapter);');
 replace("_root.render(React.createElement(MhErrorBoundary, {\n  screen: 'root'\n}, React.createElement(MonsterHeroGame)));","window.probe = ("+install.toString()+")();");
 return text;
}
function meter([name,ms,scroll=null]){
 return new Promise((resolve,reject)=>requestAnimationFrame(()=>{
  const before=probe.held(),calls=dyeCalls.length;
  window.chapterCalls.length=0;
  const frames=[],start=performance.now();let prev=start,lastImgMs=null;
  function loaded(e){if(e.target instanceof HTMLImageElement)lastImgMs=Math.round(performance.now()-start)}
  document.addEventListener('load',loaded,true);
  function tick(){
   const t=performance.now();
   frames.push(t-prev);prev=t;
   if(t-start<ms){requestAnimationFrame(tick);return}
   document.removeEventListener('load',loaded,true);
   frames.sort((a,b)=>a-b);
   const imgs=[...document.querySelectorAll('#root img, .mhbq-tv img')];
   const ready=imgs.filter(i=>i.naturalWidth);
   const urls=new Map(ready.map(i=>[i.src,i.naturalWidth*i.naturalHeight*4]));
   const sum=Array.from(urls.values()).reduce((a,b)=>a+b,0);
   resolve({elapsed:Math.round(t-start),frames:{n:frames.length,p95:+frames[Math.ceil(frames.length*.95)-1].toFixed(2),max:+frames.at(-1).toFixed(2),over34:frames.filter(x=>x>34).length},
    before,after:probe.held(),lastImgMs,chapters:[...new Set(chapterCalls)],calls:dyeCalls.length-calls,images:imgs.length,ready:ready.length,unique:urls.size,rgbaBytes:sum,visible:document.visibilityState==='visible'});
  }
  try{
   if(scroll!==null){const list=document.querySelector('.mhqg-list');list.scrollTop=(list.scrollHeight-list.clientHeight)*scroll}
   else probe.show(name);
   requestAnimationFrame(tick)
  }catch(err){reject(err)}
 }));
}
async function snapshot(mode){
 const gear=mode==='gear', tv=mode==='tavern';
 const panel=document.querySelector(gear?'.mhqg-list':tv?'.mhbq-tv':'[data-beat-quest-map]');
 if(!panel)throw Error(mode+' missing '+document.body.innerText.slice(0,120));
 const box=panel.getBoundingClientRect();
 const imgs=[...panel.querySelectorAll(gear?'img.wart':'img')];
 const visible=imgs.filter(i=>{
  const r=i.getBoundingClientRect();
  return !gear||(r.bottom>box.top&&r.top<box.bottom&&r.width&&r.height);
 });
 const rows=[];
 for(const i of visible){
  const r=i.getBoundingClientRect(),c=document.createElement('canvas');
  c.width=i.naturalWidth;c.height=i.naturalHeight;
  if(!c.width)throw Error(mode+' blank '+i.outerHTML.slice(0,175));
  const ctx=c.getContext('2d');ctx.drawImage(i,0,0);
  const bytes=ctx.getImageData(0,0,c.width,c.height).data;
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  rows.push([Math.round(r.x),Math.round(r.y),i.width,i.height,c.width,c.height,[...digest].map(x=>x.toString(16).padStart(2,'0')).join('')]);
 }
 return {top:panel.scrollTop,chapter:panel.getAttribute('data-beat-quest-map-chapter'),nodes:panel.querySelectorAll('[data-beat-quest-story-ep]').length,
  chosen:panel.querySelector('[data-beat-quest-story-ep][aria-pressed=true]')?.dataset.beatQuestStoryEp||panel.querySelector('[data-beat-quest-train][aria-pressed=true]')?.dataset.beatQuestTrain||null,
  blob:visible.filter(i=>i.src.startsWith('blob:')).length,
  text:panel.innerText.replace(/\s+/g,' '),items:[...panel.querySelectorAll('[data-beat-quest-gear-uid]')].map(i=>i.dataset.beatQuestGearUid),
  total:imgs.length,visible:rows.length,rows};
}
function summary(phase){
 const paths=[...files].filter(([,v])=>v.phase===phase);
 const armor=paths.filter(([k])=>k.includes('/beat-quest-armor/'));
 return {count:paths.length,bytes:paths.reduce((s,[,v])=>s+v.bytes,0),armor:{count:armor.length,bytes:armor.reduce((s,[,v])=>s+v.bytes,0)},other:paths.filter(([k])=>!k.includes('/beat-quest-armor/')).map(([k,v])=>[k,v.bytes]).sort()};
}
function mime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
async function run(){
 const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
 const {createFakeSupabase}=require(path.resolve('tools/playbot/lib/fake-supabase.js'));
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 try{
  out.version=b.version();
  const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport,deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  const sb=createFakeSupabase();
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.protocol==='blob:')return r.continue();
   if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
   if(u.origin!=='https://sky.test')return r.abort();
   const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
   if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
    console.error('missing',file);missing.add(file);return r.fulfill({status:404,body:''});
   }
   let body=fs.readFileSync(f);
   if(file.endsWith('/game-system.compiled.js'))body=Buffer.from(instrument(body.toString()));
   if(mime(f).startsWith('image/')&&!files.has(file))files.set(file,{phase,bytes:body.length});
   return r.fulfill({body,contentType:mime(f)});
  });
  await ctx.addInitScript(()=>{
   window.__mhSupabaseStubbed=true;window.dyeCalls=[];window.chapterCalls=[];
   localStorage.setItem('mh_beat_quest_story_v2',JSON.stringify({v:1,started:[1,2,3],cleared:[1,2,3]}));
   localStorage.setItem('mh_beat_quest_train_intro_v1','true');localStorage.setItem('mh_masu_mons','[]');
  });
  const p=await ctx.newPage(), wait=t=>p.waitForTimeout(t);
  p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,200),e.stack?.slice(0,450))});
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await p.waitForFunction(()=>window.probe,null,{timeout:4000});
  await wait(1500);
  out.dimensions=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
  console.error(variant,out.dimensions);
  for(const mode of (process.env.TAVERN_FIRST==='1'?['tavern','gear']:['map','multi','tavern','gear'])){
   if(mode==='gear'){await p.evaluate(()=>probe.show('loadout'));await wait(1200);await p.evaluate(()=>probe.settled());await wait(220)}
   phase=mode;
   const s=await p.evaluate(meter,[mode,+ms]);
   phase='idle';
   s.first=summary(mode);out.phases[mode]=s;
   console.error(mode,s.first.bytes,s.first.count,s.ready,s.images,s.calls,s.frames,s.after);
   if(!s.visible)throw Error('page hidden');
   const checks=out.checks[mode]=[];
   const capture=async()=>{
    await p.evaluate(()=>probe.settled());
    await p.waitForFunction(()=>[...document.querySelectorAll('#root img[src], .mhbq-tv img[src]')].every(i=>i.complete),null,{timeout:4000});
    await wait(120);
    const q=await p.evaluate(snapshot,mode);
    console.error(mode,q.chapter,q.top,q.total,q.visible,q.text.slice(0,55));
    const {rows,text,items,...result}=q;
    const hash=k=>crypto.createHash('sha256').update(JSON.stringify(k)).digest('hex');
    checks.push({...result,items:items.length,content:hash([text,items]),
     placement:hash(rows.map(row=>row.slice(0,6))),pixels:hash(rows.map(row=>row[6]))});
   };
   await capture();
   if(mode==='gear'){
    phase='scroll';
    out.moves=[];
    for(const frac of [.33,.66,1,0]){
     out.moves.push(await p.evaluate(meter,['scroll',750,frac]));
     await capture();
    }
    out.scroll=summary('scroll');
    phase='tab';
    for(const all of [false,true]){
     await p.evaluate(all=>{
      const btns=[...document.querySelectorAll('[data-beat-quest-gear-tabs] button')];
      (all?btns[0]:btns.slice(1).find(b=>Number(b.querySelector('small')?.textContent)>0)).click();
     },all);
     await wait(500);await capture();
    }
   }else if(mode==='tavern'){
    for(const sel of ['.mhbq-tv-page button:last-child','.mhbq-tv-page button:first-child','.mhbq-tv-results button:first-child','.mhbq-tv-detail button']){
     await p.evaluate(sel=>{const a=sel==='.mhbq-tv-detail button'?[...document.querySelectorAll('button')].find(b=>b.textContent==='名簿へ'):document.querySelector(sel);if(!a)throw Error(sel);a.click()},sel);
     await wait(650);await capture();
    }
   }else{
    const steps=['[data-beat-quest-train][data-open="1"]','[data-beat-quest-story-ep="4"]'];
    if(mode==='multi')steps.push('[data-beat-quest-map-ch="5"]','[data-beat-quest-map-ch="1"]');
    for(const sel of steps){
     if(sel.includes('map-ch='))phase='chapter';
     await p.evaluate(sel=>{const a=document.querySelector(sel);if(!a)throw Error(sel);a.click()},sel);
     await wait(350);await capture();
    }
    if(mode==='multi')out.onChapterPick=summary('chapter');
   }
   phase='idle';await p.evaluate(()=>probe.show('reset'));await wait(180);
  }
  out.missing=missing.size;
  console.log(JSON.stringify(out));
  assert.equal(out.errors+out.missing,0);
 }finally{await b.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
module.exports=instrument;
