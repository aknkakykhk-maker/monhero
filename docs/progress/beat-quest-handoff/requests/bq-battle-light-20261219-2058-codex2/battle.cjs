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
const guard=process.env.KO==="guard";
const missing=new Set(),out={engine,variant,guard,phases:{},errors:0};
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
  if(!files.has(file))files.set(file,{phase,bytes:body.length,prefetch:r.request().headers()['x-mh-prefetch']==='1'});
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);await ctx.addInitScript(()=>{
  let a=20261213;Math.random=()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296};
  performance.setResourceTimingBufferSize(10000);
 });
 const p=await ctx.newPage();
 p.on('crash',()=>console.error('WebKit crashed', Date.now()));p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 await p.exposeFunction("startMeter",name=>{phase=name});
 const wait=t=>p.waitForTimeout(t);
 p.on('crash',()=>console.error('crash recorded'));const until=(fn,timeout=30000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await press('button:has-text("TAP TO START")');await wait(2200);
  await press('button[aria-label="トップ画面へ進む"]');await wait(2500);await close();
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));
  out.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);

  const tap=async sel=>{await p.waitForSelector(sel,{timeout:30000});await p.evaluate(s=>document.querySelector(s).click(),sel);await wait(1400);await close()};
  console.error('HOME',out.viewport);p.on('console',msg=>{if(msg.text().startsWith('at '))console.error(msg.text())});
  await tap('[data-home-fac="rhythm"]');
  await tap('[data-rhythm-mode-hub]');
  await tap('[data-rhythm-hub-quest]');
  await until(()=>document.querySelector('[data-beat-quest-start]'));
  await wait(1500);
  console.error('quest');
  if(guard)await p.addStyleTag({content:'.mhqs.ko .foe img.art.hit{filter:none!important}'});
  await p.evaluate(()=>{
    const st=performance.now();
    const m=window.measure={st,rows:[],marks:[],snap:{},seen:new Set()};
    const screen=()=>document.querySelector('[data-rhythm-play-area]')?'play':
      document.querySelector('[data-beat-quest-scene]')?'scene':
      document.querySelector('[data-beat-quest-total]')?'total':
      document.querySelector('[data-beat-quest-over]')?'result':
      document.querySelector('[data-beat-quest-battle]')?'battle':'entry';
    let prev=0,phase='';
    function loop(){
      const t=Math.round(performance.now()-st),name=screen();
      m.rows.push([t,t-prev,name]);prev=t;
      if(phase!==name){
        m.marks.push([name,t]);phase=name;
        console.log('at',name,t,Date.now(),name==='scene'?document.querySelector('[data-beat-quest-scene]').className:'');
      }
      const elapsed=t-m.marks.at(-1)[1];
      const key=name==="scene"&&elapsed>=2150?"sceneAfter":name;
      if(elapsed>=1000&&!m.seen.has(key)){
        m.seen.add(key);
        const held=Object.fromEntries(MEM_HELD.list().map(x=>[x.name,x.mb]));
        const animations=document.getAnimations().filter(a=>a.animationName?.match(/^(bqv|mhqs)/));
        const names={};for(const a of animations)names[a.animationName]=(names[a.animationName]||0)+1;
        const faded=[...document.querySelectorAll('.bqv-back .bqv-faint .artbox,.bqv-back .bqv-mem .st,.bqv-back .bqv-mem .marks,.bqv-back .bqv-mem .gear,.bqv-back .bqv-mem .r1 small,.bqv-back .bqv-mem .r1 b,.bqv-back .bqv-g .lb,.bqv-back .bqv-g+.bqv-g,.bqv-back .bqv-order,.bqv-back .bqv-foe .info,.bqv-back .bqv-low')];
        m.snap[key]={t,held,total:+Object.values(held).reduce((x,y)=>x+y,0).toFixed(1),audio:Audio_.heldAudioMB(),names,finished:animations.filter(a=>a.playState==='finished').length,
          nodes:document.querySelectorAll('*').length,opacity:faded.map(el=>getComputedStyle(el).opacity),rect:faded.map(el=>[el.offsetWidth,el.offsetHeight]),notes:window.__mhTestHooks?.rhythmNotes?.()?.length};
      }
      if(elapsed>=1100&&elapsed<1600&&!m['logged'+name]){m['logged'+name]=true;console.log('at check',name,t,JSON.stringify(m.snap[name].names))}
      if(name==='result'&&elapsed>=4200){m.done=true;return}
      if(t<60000)requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  });
  const prepare=async()=>{
    const st=BEAT_QUEST_STORE.get(),boss=BEAT_QUEST_TURN_BOSSES.find(b=>b.songId==='evans');
    const b=beatQuestRunStart({party:st.party,boss,tier:2,seed:7});
    b.songId='evans';b.foe.hp=1;
    const i=b.queue.findIndex(t=>t.who==='ally');assertFirst(i);
    function assertFirst(i){if(i<0)throw Error('No ally');}
    b.queue=[b.queue[i],...b.queue.filter((_,j)=>j!==i)];
    await BEAT_QUEST_STORE.update(()=>({battle:b}));
    return {song:b.songId,foe:b.foe.sp,who:beatQuestTurnNow(b),party:b.members.map(m=>m.sp)};
  };
  out.fixture=await p.evaluate(prepare);console.error(out.fixture);
  await until(()=>document.querySelector('[data-beat-quest-attack]:not([disabled])'));await wait(2800);
  await p.evaluate(()=>{window.measure.tap=Math.round(performance.now()-window.measure.st);document.querySelector('[data-beat-quest-attack]').click()});
  await until(()=>document.querySelector('[data-rhythm-play-area]'));
  const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
  const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:'ios',dropRate:0,lateRate:0,touchSrc:touchInputSource};
  await p.evaluate('('+installPlayer.toString()+')('+JSON.stringify(bot)+')');
  console.error('playing');
  await until(()=>!document.querySelector('[data-rhythm-play-area]'),50000);
  console.error('scene');

  await until(()=>window.measure.done,20000);
  const data=await p.evaluate(()=>{
    const m=window.measure;
    const assets=performance.getEntriesByType('resource').filter(e=>e.name.startsWith('https://sky.test/')).map(e=>[e.startTime-m.st,decodeURIComponent(new URL(e.name).pathname).slice(1)]);
    return {tap:m.tap,marks:m.marks,rows:m.rows,snap:m.snap,assets,over:document.querySelector('[data-beat-quest-over]')?.innerText,visible:document.visibilityState};
  });
  out.tap=data.tap;out.marks=data.marks;out.held=data.snap;out.over=data.over;
  const seen=new Set();
  for(const [t,file] of data.assets)if(t<0)seen.add(file);
  for(const name of ['battle','play','scene','total','result']){
    const times=data.rows.filter(r=>r[2]===name),gaps=times.map(r=>r[1]).sort((a,b)=>a-b);
    if(!gaps.length)continue;
    const i=data.marks.findIndex(r=>r[0]===name);
    const lower=name==='battle'?0:name==='play'?data.tap:name==='scene'?(data.marks.find(([n,t])=>n==='entry'&&t>data.tap)?.[1]??data.marks[i][1]):data.marks[i][1];
    const upper=name==='battle'?data.tap:data.marks[i+1]?.[1]??Infinity;
    const paths=[...new Set(data.assets.filter(([t,f])=>t>=lower&&t<upper&&!seen.has(f)).map(([t,f])=>f))];
    paths.forEach(f=>seen.add(f));
    out.phases[name]={n:gaps.length,first:times[0][1],p95:gaps[Math.ceil(.95*gaps.length)-1],max:gaps.at(-1),over34:gaps.filter(x=>x>34).length,bytes:paths.reduce((n,f)=>n+(files.get(f)?.bytes||0),0),paths};
  }
  out.missing=[...missing];
  assert.equal(data.visible,'visible');assert(out.over&&out.phases.scene&&out.phases.play);
  assert.equal(out.errors,0);assert.equal(out.missing.length,0);
  console.log(JSON.stringify(out,null,2));
 }catch(err){console.error(await p.evaluate(()=>document.body.innerText.slice(-310)).catch(()=>'(page closed)'));throw err}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
