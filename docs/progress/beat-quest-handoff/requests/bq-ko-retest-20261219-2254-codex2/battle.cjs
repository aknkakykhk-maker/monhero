// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const width=Number(process.argv[2]),height=({390:844,844:390,320:568})[width];
assert(height);const engine='webkit';
const output=path.resolve(process.argv[3]||__dirname);
fs.mkdirSync(output,{recursive:true});
const source=fs.readFileSync('tools/mode/beat-quest-route-measure.js','utf8');
const seed=source.slice(source.indexOf('const INIT = () => {'),source.indexOf('  // 技の短い譜面の曲の時計'))+'};INIT();';
const missing=new Set(),out={engine,errors:0,crashes:0};
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
  const body=fs.readFileSync(f);
  if(file.endsWith('/game-system.compiled.js')){
    const match=body.toString().match(/@keyframes mhqsKnock\{[^\n]+?60%\{[^}]*filter:brightness\(1\)\}\}/);
    out.hasFix=!!match;
  }
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);await ctx.addInitScript(()=>{
  let a=20261213;Math.random=()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296};
  performance.setResourceTimingBufferSize(10000);
 });
 const p=await ctx.newPage();
 p.on('crash',()=>{out.crashes++;console.error('WebKit crashed')});p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 const photo=name=>p.screenshot({path:path.join(output,width+'-'+name+'.png'),scale:'css'});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=30000)=>p.waitForFunction(fn,null,{timeout,polling:150});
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
  assert(out.hasFix);
  await p.evaluate(()=>{
    const st=performance.now();
    const m=window.measure={st,marks:[],events:[]};
    for(const ev of ['animationstart','animationend'])document.addEventListener(ev,e=>{
      if(['mhqsKnock','mhqsKo','mhqsStamp'].includes(e.animationName))
        m.events.push([ev,e.animationName,Math.round(performance.now()-st),Math.round(e.elapsedTime*1000)]);
    });
    const screen=()=>document.querySelector('[data-rhythm-play-area]')?'play':
      document.querySelector('[data-beat-quest-scene]')?'scene':
      document.querySelector('[data-beat-quest-total]')?'total':
      document.querySelector('[data-beat-quest-over]')?'result':
      document.querySelector('[data-beat-quest-battle]')?'battle':'entry';
    let phase='';
    function loop(){
      const t=Math.round(performance.now()-st),name=screen();

      if(phase!==name){
        m.marks.push([name,t]);phase=name;
        console.log('at',name,t,Date.now(),name==='scene'?document.querySelector('[data-beat-quest-scene]').className:'');
      }
      const elapsed=t-m.marks.at(-1)[1];
      if(name==='result'&&elapsed>=2400){m.done=true;return}
      if(t<65000)requestAnimationFrame(loop);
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
  await photo('battle');
  await p.evaluate(()=>{window.measure.tap=Math.round(performance.now()-window.measure.st);document.querySelector('[data-beat-quest-attack]').click()});
  await until(()=>document.querySelector('[data-rhythm-play-area]')&&window.__mhTestHooks?.rhythmNotes?.()?.length>0);
  const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
  const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};
  out.input=touch?'Touch':'pointerType touch';
  const botInfo=await p.evaluate('('+installPlayer.toString()+')('+JSON.stringify(bot)+')');
  out.notes=await p.evaluate(()=>window.__mhTestHooks.rhythmNotes().length);
  assert(botInfo.ok && out.notes>0);
  await wait(3000);await photo('play');
  await until(()=>!document.querySelector('[data-rhythm-play-area]'),50000);
  await until(()=>{const s=document.querySelector('[data-beat-quest-ko-stamp]');return s&&+getComputedStyle(s).opacity>0.95},13000);
  out.stamp=await p.locator('[data-beat-quest-ko-stamp]').textContent({timeout:1500});await photo('ko');
  await until(()=>window.measure.done,20000);
  await photo('result');
  Object.assign(out,await p.evaluate(()=>{
    const m=window.measure,b=BEAT_QUEST_STORE.get().battle;
    return {tap:m.tap,marks:m.marks,events:m.events,over:document.querySelector('[data-beat-quest-over]')?.innerText,
      tech:b.log.at(-1).tech,rate:b.log.at(-1).rate,foeHp:b.foe.hp,battle:b.over,visible:document.visibilityState,
      nextLabel:document.querySelector('[data-beat-quest-next]')?.innerText};
  }));
  assert(out.over?.includes('撃破')&&out.foeHp===0&&out.battle==='win');
  const first=p.locator('[data-beat-quest-drops] button:not([disabled])').first();
  if(await first.count()){
    out.firstReward=(await first.innerText()).split('\n')[0];
    await first.tap({timeout:8000});
  }
  await until(()=>document.querySelector('[data-beat-quest-next]'),10000);
  await wait(650);
  out.nextLabel=await p.locator('[data-beat-quest-next]').innerText();
  await p.locator('[data-beat-quest-next]').tap({timeout:8000});
  await until(()=>!document.querySelector('[data-beat-quest-over]')&&document.querySelector('[data-beat-quest-attack],[data-beat-quest-guard]'));
  await wait(1900);await photo('next');
  out.next=await p.evaluate(()=>{
    const b=BEAT_QUEST_STORE.get().battle;
    return {name:b.foe.name,species:b.foe.sp,foeHp:b.foe.hp,who:beatQuestTurnNow(b),ready:!!document.querySelector('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]:not([disabled])')};
  });
  out.missing=[...missing];
  assert.equal(out.visible,'visible');assert.deepEqual(out.viewport,[width,height,3]);
  assert(out.next.ready&&out.next.foeHp>0);
  for(const s of ['battle','play','scene','total','result'])assert(out.marks.some(([name])=>name===s));
  for(const n of ['mhqsKnock','mhqsKo','mhqsStamp'])assert(out.events.some(([event,name])=>event==='animationend'&&name===n),n);
  assert.equal(out.errors+out.crashes+out.missing.length,0);
  fs.writeFileSync(path.join(output,width+'.json'),JSON.stringify(out,null,2)+'\n');
  console.log(width,out.over,out.next);
 }catch(err){console.error(out,await p.evaluate(()=>document.body.innerText.slice(-310)).catch(()=>'(page closed)'));throw err}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
