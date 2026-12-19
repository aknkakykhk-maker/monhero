'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium,devices}=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const {createFakeSupabase}=require(path.resolve('tools/playbot/lib/fake-supabase.js'));
const original=process.env.ART||path.resolve(__dirname,'../../bq-ch4-map-and-gate-20261219-chappy');
const candidate=fs.readFileSync(path.join(original,'bq4_map_belcanto_candidate.jpg'));
const nodes=require('./positions.json');
function boot(){
 window.__mhBeatQuestAllChapters=true;
 beatQuestTrainIntroSeen=true;
 document.getElementById('loading')?.remove();
 const party={members:['Mocchi','Tiger','Suezo'].map(sp=>({sp,exp:16608,aw:0}))};
 window.chooseMap=(mode,done)=>{
  window.clears=Array.from({length:done},(_,i)=>i+1);
  window.template=mode;
  const props={key:mode+done,party,tier:2,starter:'Mocchi',adventureEquip:null,trainDaily:null,onBack:()=>{}};
  _root.render(React.createElement(React.Fragment,null,React.createElement(BeatQuestMapScreen,props),React.createElement('style',null,BEAT_QUEST_COACH_CSS,BEAT_QUEST_TRAVEL_CSS)));
 };
}
async function install(ctx){
 const sb=createFakeSupabase(),missing=new Set();
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(file.endsWith('/bq4_map_belcanto_candidate.jpg'))return r.fulfill({body:candidate,contentType:'image/jpeg'});
  if(!f.startsWith(path.resolve('monster-hero')+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   missing.add(file);console.warn('Missing file:',file);return r.fulfill({status:404,body:''});
  }
  if(!file.endsWith('/game-system.compiled.js'))return r.fulfill({path:f});
  const source=fs.readFileSync(f,'utf8'),stop=source.indexOf('_root.render(React.createElement(MhErrorBoundary');
  const load='const beatQuestStoryLoad = async () => {',map='const map = beatQuestMapOf(ch ? ch.chapter : 1);';
  assert(stop>0&&source.includes(map)&&source.includes(load));
  const text=source.slice(0,stop).replace(load,load+'return beatQuestStoryNormalize({started:window.clears,cleared:window.clears});')
   .replace(map,`const baseMap=beatQuestMapOf(ch ? ch.chapter : 1);
     const map=ch?.chapter!==4||template==='current'?baseMap:{...baseMap,
      terrain:"images/story-bg/bq4_map_belcanto_candidate.jpg",
      nodes:template==='candidate'?baseMap.nodes:baseMap.nodes.map((n,i)=>({...n,...window.proposed[i]}))};`)
   +'window.proposed='+JSON.stringify(nodes)+';('+boot.toString()+')();';
  return r.fulfill({body:text,contentType:'application/javascript'});
 });
 return missing;
}
const area='[data-beat-quest-map-area]';
function inspect(){
 const a=document.querySelector('[data-beat-quest-map-area]'),box=a.getBoundingClientRect(),img=a.querySelector('.bg');
 const rect=n=>{const el=n.getBoundingClientRect();return {x:el.x-box.x,y:el.y-box.y,w:el.width,h:el.height}};
 const buttons=[...a.querySelectorAll('.node')].map(n=>{
  const {x,y,w,h}=rect(n),inside=document.elementFromPoint(box.x+x+w/2,box.y+y+h/2);
  return {id:n.dataset.beatQuestStoryEp||n.dataset.beatQuestTrain,x,y,w,h,hit:n.contains(inside),open:n.dataset.open==='1'};
 });
 const overlaps=[];
 for(const [i,m] of buttons.entries())for(const n of buttons.slice(i+1)){
  if(Math.max(m.x,n.x)<Math.min(m.x+m.w,n.x+n.w)&&Math.max(m.y,n.y)<Math.min(m.y+m.h,n.y+n.h))overlaps.push([m.id,n.id]);
 }
 return {size:[box.width,box.height],img:rect(img),natural:img.naturalWidth,fit:getComputedStyle(img).objectFit,
  heading:document.querySelector('[data-beat-quest-map-prog]').textContent,
  card:document.querySelector('[data-beat-quest-map-card]').innerText,overflow:document.documentElement.scrollWidth-innerWidth,
  buttons,overlaps};
}
async function run(b,width){
 const height=width===390?844:width===844?390:568;
 const ctx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,viewport:{width,height},locale:'ja-JP',serviceWorkers:'block'});
 const missing=await install(ctx),p=await ctx.newPage(),errors=[],out=[];
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message.slice(0,170))});
 p.setDefaultTimeout(12000);
 await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:60000});
 await p.waitForFunction(()=>!!window.chooseMap);
 await p.addStyleTag({content:"@media (orientation:portrait) and (max-width:359px) {html[data-map-study=plan] [data-beat-quest-map-chapter='4'] .mhbq-map-area .bg {transform:scale(1.32)}}"});
 for(const [mode,done] of [['current',30],['candidate',30],['plan',30],['plan',39]]){
  await p.evaluate(([m,n])=>{document.documentElement.dataset.mapStudy=m;chooseMap(m,n)},[mode,done]);
  await p.waitForSelector('[data-beat-quest-story-ep="'+(done+1)+'"][aria-pressed="true"][data-open="1"]');
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))});
  await p.waitForTimeout(260);
  const record=await p.evaluate(inspect);out.push({mode,done,...record});
  console.log(width,mode,done,record.size,record.natural,record.overlaps,record.card.split('\n').slice(0,2));
  const file=path.join(__dirname,width+'-'+mode+'-'+(done+1)+'.png');
  await p.screenshot({path:file,scale:'css'});
  if(mode==='plan'){
   assert.equal(record.buttons.length,14);assert(record.natural===1254);
   assert(record.buttons.every(({x,y,w,h,hit})=>hit&&x>=0&&y>=0&&w>=44&&h>=44&&x+w<=record.size[0]&&y+h<=record.size[1]));
   assert.equal(record.overlaps.length,0);
   record.picks=[];out[out.length-1].picks=record.picks;
   for(let i=0;i<14;i++){
    const el=p.locator(area+' button.node').nth(i);await el.tap();
    await p.waitForFunction(i=>document.querySelectorAll('[data-beat-quest-map-area] button.node')[i].getAttribute('aria-pressed')==='true',i);
    const after=await p.evaluate(inspect);assert(!after.overlaps.length,JSON.stringify([i,after.size,after.overlaps]));assert(after.buttons.every(n=>n.hit));
    record.picks.push({area:after.size,overlaps:after.overlaps,id:record.buttons[i].id,text:await p.locator('[data-beat-quest-map-card]').innerText()});
   }
  }
 }
 assert.equal(errors.length,0);assert(!missing.size);
 fs.writeFileSync(path.join(__dirname,width+'.json'),JSON.stringify(out,null,2)+'\n');
 await ctx.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{for(const w of process.argv[2]?[+process.argv[2]]:[320,390,844])await run(b,w)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
