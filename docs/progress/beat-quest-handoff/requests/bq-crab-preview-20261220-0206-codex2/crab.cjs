'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium,devices}=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const {createFakeSupabase}=require(path.resolve('tools/playbot/lib/fake-supabase.js'));
const root=process.env.ART||path.resolve(__dirname,'../bq-ep51-sand-shelf-crab-20261219-chappy');
const name='bq6-sand-shelf-crab.webp',asset=fs.readFileSync(path.join(root,name));
const out=(...p)=>path.join(__dirname,...p);
function boot(){
 window.__mhBeatQuestAllChapters=true;
 beatQuestTrainIntroSeen=true;
 document.getElementById('loading')?.remove();
 const party={members:['Mocchi','Tiger','Suezo'].map(sp=>({sp,exp:16608,aw:0}))};
 window.scene=(no,s)=>{
  window.clears=Array.from({length:no-1},(_,i)=>i+1);
  const props={key:'map'+no,party,tier:2,starter:'Mocchi',adventureEquip:null,trainDaily:null,onBack:()=>{}};
  const boss=beatQuestStoryBossOf(no),seed=20261220;
  const replayPlan=beatQuestRunPlan({party,boss,seed}),foe=replayPlan[replayPlan.length-1];
  const battle=beatQuestTurnStart({party,boss:foe,tier:2,progression:true});
  battle.run={step:0,foes:[foe],exp:0,bossDealt:0,ended:false,gained:0,seed,replayPlan,story:no,ch:6,firstClear:false};
  const st={...BEAT_QUEST_STORE.get(),party,battle,starter:'Mocchi',tier:2};
  const node=s==='map'?React.createElement(BeatQuestMapScreen,props):React.createElement(BeatQuestBattle,{key:'battle'+no,st,onBack:()=>{},onPlay:()=>{}});
  _root.render(React.createElement(React.Fragment,null,node,React.createElement('style',null,BEAT_QUEST_COACH_CSS,BEAT_QUEST_TRAVEL_CSS)));
  const f=battle.foe;
  return {sp:f.sp,look:f.look,name:f.name,hp:f.hp,atk:f.atk,def:f.def,techs:f.techs,song:battle.songId,ep21:BEAT_QUEST_STORY_FOES[21].look};
 };
}
async function install(ctx,trial){
 const sb=createFakeSupabase(),missing=new Set();
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true;let n=21;Math.random=()=>((n=Math.imul(1664525,n)+1013904223)>>>0)/4294967296;});
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(file==='monster-hero/images/monsters/'+name&&trial)return r.fulfill({body:asset,contentType:'image/webp'});
  if(!f.startsWith(path.resolve('monster-hero')+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   missing.add(file);console.warn('Missing file:',file);return r.fulfill({status:404,body:''});
  }
  if(!file.endsWith('/game-system.compiled.js'))return r.fulfill({path:f});
  const source=fs.readFileSync(f,'utf8'),stop=source.indexOf('_root.render(React.createElement(MhErrorBoundary');
  const load='const beatQuestStoryLoad = async () => {';
  assert(stop>0&&source.includes(load));
  let text=source.slice(0,stop).replace(load,load+'return beatQuestStoryNormalize({started:window.clears,cleared:window.clears});');
  if(trial){
   const row="name: '砂棚の小ガニ',\n    look: 'BqSandCrab'",key='  BqSandCrab: Object.freeze({';
   assert(text.includes(row)&&text.includes(key));
   text=text.replace(row,row.replace('BqSandCrab','BqSandShelfCrab')).replace(key,
    "  BqSandShelfCrab: Object.freeze({id:'BqSandShelfCrab',name:'砂棚の小ガニ',imgUrl:'images/monsters/"+name+"',baseGuts:100}),\n"+key);
  }
  return r.fulfill({body:text+'('+boot.toString()+')();',contentType:'application/javascript'});
 });
 return missing;
}
async function run(b,width,trial){
 const height=width===390?844:width===844?390:568,mode=trial?'candidate':'current';
 const ctx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,viewport:{width,height},locale:'ja-JP',serviceWorkers:'block'});
 const missing=await install(ctx,trial),p=await ctx.newPage(),errors=[],rows=[];
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message.slice(0,170))});
 p.setDefaultTimeout(5800);
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:60000});
  await p.waitForFunction(()=>!!window.scene);
  for(const no of [51,56])for(const s of ['map','battle']){
   const props=await p.evaluate(([no,s])=>scene(no,s),[no,s]);
   const sel=s==='map'?'[data-beat-quest-map-card]':'[data-beat-quest-foe]';
   console.log(mode,width,no,s,JSON.stringify(props).slice(0,160));
   if(s==='map')await p.waitForSelector('[data-beat-quest-story-ep="'+no+'"][aria-pressed="true"][data-open="1"]');
   await p.waitForSelector(sel);
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode().catch(()=>{})))});
   await p.waitForTimeout(350);
   const view=await p.locator(sel).first().evaluate((el,s)=>{
    const im=el.querySelector(s==='map'?'img.face':'.artbox img')||el.querySelector('img');
    const rect=e=>{if(!e)return null;let {x,y,width:w,height:h}=e.getBoundingClientRect();return [x,y,w,h].map(n=>Math.round(n*10)/10)};
    return {text:el.innerText,src:im?.getAttribute('src'),nw:im?.naturalWidth,image:rect(im),box:rect(el),overflow:document.documentElement.scrollWidth-innerWidth};
   },s);
   rows.push({mode,width,height,no,s,props,view});
   console.log(view.src,view.image,view.text.slice(0,30).replaceAll('\n',' '));
   await p.screenshot({path:out([width,mode,no,s].join('-')+'.png'),scale:'css',animations:'disabled'});
  }
  assert.deepEqual([...missing],[]);assert.deepEqual(errors,[]);
  return rows;
 }catch(e){console.log((await p.locator('body').innerText()).slice(-230));throw e}finally{await ctx.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  for(const width of process.argv.slice(2).map(Number)){
   const before=await run(b,width,false),after=await run(b,width,true);
   fs.writeFileSync(out(width+'.json'),JSON.stringify({before,after},null,2)+'\n');
   for(const [i,row] of after.entries()){
    const old=before[i],changed=row.no===51;
    assert.equal(row.props.look,changed?'BqSandShelfCrab':'BqSandCrab');
    assert.equal(row.props.ep21,'BqSandCrab');
    assert.deepEqual({...row.props,look:old.props.look},old.props);
    for(const k of ['text','box','overflow'])assert.deepEqual(row.view[k],old.view[k]);
    assert.equal(row.view.overflow,0);
    assert(row.view.nw>0&&old.view.nw>0);
    assert(row.view.src.includes(changed?name:'bq3-sand-crab.png'));
    assert(old.view.src.includes('bq3-sand-crab.png'));
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
