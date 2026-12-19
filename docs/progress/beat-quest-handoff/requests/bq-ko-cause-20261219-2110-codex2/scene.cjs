// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [variant='base',orientation='tall']=process.argv.slice(2),engine='webkit',wk=true;
assert(['base','trial'].includes(variant)&&['webkit','chromium'].includes(engine));

const wide=process.argv[3]==='wide', width=wide?844:390,height=wide?390:844;
const source=fs.readFileSync('tools/mode/beat-quest-route-measure.js','utf8');
const seed=source.slice(source.indexOf('const INIT = () => {'),source.indexOf('  // 技の短い譜面の曲の時計'))+'};INIT();';
const missing=new Set(),out={engine,variant,phases:{},errors:0};
function meter(){
 const children={},web=[];
 for(const pid of fs.readdirSync('/proc').filter(p=>/^\d+$/.test(p))){
  try{
   const s=fs.readFileSync('/proc/'+pid+'/status','utf8'),parent=/^PPid:\s+(\d+)/m.exec(s)[1];
   (children[parent]??=[]).push([pid,/^Name:\s+(\S+)/m.exec(s)[1]]);
  }catch{}
 }
 function visit(parent){
  for(const [pid,name] of children[parent]||[]){
   if(/WPEWebProcess|WebKitWebProces|WebProcess/.test(name))web.push(pid);
   visit(pid);
  }
 }
 visit(process.pid);
 return ()=>{
  const rows=[];
  for(const pid of web){
   try{
    const s=fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8');
    rows.push([Number(/^Pss:\s+(\d+)/m.exec(s)[1]),Number(/^Rss:\s+(\d+)/m.exec(s)[1])]);
   }catch{}
  }
  if(rows.length)return [rows.length,...[0,1].map(k=>Math.round(rows.reduce((sum,row)=>sum+row[k],0)/102.4)/10)];
 };
}
const files=new Map();let phase='boot';
(async()=>{
 const b=await pw[engine].launch(wk?{executablePath:process.env.WK}:{executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices[wk?'iPhone 13':'Pixel 5'],viewport:wk?{width,height}:{width:360,height:740},deviceScaleFactor:wk?3:2,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase();
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   console.warn('Missing file',file);missing.add(file);return r.fulfill({status:404,body:''});
  }
  let body=fs.readFileSync(f);
  if(variant==='trial'&&file.endsWith('/game-system.compiled.js'))body=Buffer.from(require('./variant.cjs')(body.toString('utf8')));
  if(file.endsWith('/game-system.compiled.js')){
    const str=body.toString(),pos=str.indexOf('_root.render(React.createElement(MhErrorBoundary');
    assert(pos>0);
    body=Buffer.from(str.slice(0,pos)+"document.getElementById('loading')?.remove(); window.readyTest=true;");
  }
  if(!files.has(file))files.set(file,{phase,bytes:body.length,prefetch:r.request().headers()['x-mh-prefetch']==='1'});
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);await ctx.addInitScript(()=>{
  let a=20261213;Math.random=()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296};
  performance.setResourceTimingBufferSize(10000);
 });
 const p=await ctx.newPage();
 let zero=0,timer;
 Object.assign(out,{width,height,events:[],memory:[]});
 p.on('crash',()=>{out.crashMs=Date.now()-zero});
 p.on('pageerror',()=>out.errors++);
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await p.waitForFunction(()=>window.readyTest);
  const read=meter();
  p.on('console',msg=>{if(msg.text().startsWith('KO '))out.events.push([Date.now()-zero,msg.text().slice(3)])});
  zero=Date.now();
  const take=()=>{const t=Date.now()-zero,x=read();if(x)out.memory.push([t,...x]);};
  take();timer=setInterval(take,100);
  await p.evaluate(()=>{
    document.addEventListener('animationstart',e=>{if(e.animationName.startsWith('mhqs'))console.log('KO',e.animationName)});
    document.addEventListener('animationend',e=>{if(e.animationName.startsWith('mhqs'))console.log('KO','end',e.animationName)});
    const a=beatQuestRunStart({party:beatQuestNormalizeParty(null),boss:BEAT_QUEST_TURN_BOSSES[2],tier:2,seed:7});
    a.foe.hp=1;
    const i=2;a.queue=[{who:'ally',i}];
    const b=beatQuestTurnApply(a,{rate:1,base:0,critForce:false,marv:0,full:false},a.members[i].techs[0]);
    console.log('KO',JSON.stringify(b.log.at(-1)));
    const st={...BEAT_QUEST_STORE.get(),battle:b};

    _root.render(React.createElement(BeatQuestBattle,{st,onBack:()=>{},onPlay:()=>{}}));
  });
  await p.waitForTimeout(6300);
  out.result=await p.evaluate(()=>document.querySelector('[data-beat-quest-over]')?.innerText);
  assert(out.result.includes('撃破'));
 }catch(e){if(!out.crashMs)throw e;}
 finally{clearInterval(timer);await b.close()}
 out.missing=[...missing];assert(!out.errors&&!out.missing.length);
 console.log(JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1});
