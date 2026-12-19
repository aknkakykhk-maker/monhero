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
const asset=fs.readFileSync(process.env.GATE_IMG || path.resolve(__dirname,'../../bq-ch4-map-and-gate-20261219-chappy/bq4_bg_gate_candidate.jpg'));
const jpg='bq4_bg_gate_candidate.jpg';
const missing=new Set(),out={engine,errors:0,crashes:0};
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 out.version=b.version();out.shots={};out.requests=0;
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase();
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(file==='monster-hero/images/story-bg/'+jpg){
   out.requests++;
   return r.fulfill({body:asset,contentType:'image/jpeg'});
  }
  if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   console.warn('Missing file',file);missing.add(file);return r.fulfill({status:404,body:''});
  }
  let body=fs.readFileSync(f);
  if(file==='monster-hero/data/breeder.js'){
    const key='  bq_field_gate: STORY_BG_BQ_FIELD_GATE,';
    assert(body.includes(key));
    body=body.toString().replace(key,key+"\n  bq4_bg_gate_candidate: 'images/story-bg/"+jpg+"',");
  }
  if(file==='monster-hero/data/assistants.js'){
    const key="'<belcanto_gate・仮>': 'bq_field_gate'";
    assert(body.includes(key));
    body=body.toString().replace(key,"'<belcanto_gate・仮>': 'bq4_bg_gate_candidate'");
  }
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);await ctx.addInitScript(()=>{
  const episodes=Array.from({length:30},(_,i)=>i+1);
  localStorage.setItem('mh_beat_quest_story_v2',JSON.stringify({v:1,started:episodes,cleared:episodes}));
  localStorage.setItem('mh_beat_quest_tutorial_v2',JSON.stringify({v:1,seen:['drops','gear','wpn-drop','element','tech-wpn','weekly','ep3-techs']}));
  window.__mhBeatQuestAllChapters=true;
  let a=20261213;Math.random=()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296};
  performance.setResourceTimingBufferSize(10000);
 });
 const p=await ctx.newPage();
 p.on('crash',()=>{out.crashes++;console.error('WebKit crashed')});p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 const photo=async(name,sel)=>{
  const info=await p.evaluate(sel=>{
    const el=document.querySelector(sel);
    if(!el)throw Error('No '+sel);
    const r=el.getBoundingClientRect();
    const layers=[null,'::before','::after'].map(ps=>getComputedStyle(el,ps));
    const bg=layers.find(st=>st.backgroundImage.includes('bq4_bg_gate_candidate.jpg'));
    const origin=bg===layers[1]?'before':bg===layers[2]?'after':'element';
    const style=bg&&{left:bg.left,top:bg.top,width:bg.width,height:bg.height};
    const story=el.closest('[data-event-story]');
    const text=story?.innerText || document.body.innerText;
    const step=story?.getAttribute('data-story-step');
    return {rect:[r.x,r.y,r.width,r.height].map(Math.round),image:bg?.backgroundImage,
      position:bg?.backgroundPosition,size:bg?.backgroundSize,overflow:document.documentElement.scrollWidth-innerWidth,
      scene:el.dataset.storyBg,text:text.slice(-215),step,origin,style};
  },sel);
  const f=width+'-'+name+'.jpg';
  await p.screenshot({path:path.join(output,f),scale:'css',quality:94,type:'jpeg'});
  console.log(f,info.rect,info.position,info.size,info.step,info.text.slice(-70));
  out.shots[name]=info;
  assert(info.image?.includes(jpg));
  assert(info.overflow<=0);
 };
 // Same scene and UI. Test only the gate backdrop for these viewports.
 const compare=async(name,sel)=>{
   const css=sel.includes('story-bg')
     ? sel+'::before {'+(width===320 ?
       'background-position: center 70%; background-size: auto 148%;' :
       'background-position: left 40%; background-size: 168% auto;')+'}'
     : sel+'[data-bq-ch2-battle-bg] {'+(width===844 ?
       'background-position: left top; background-size: var(--bq-field-share) auto;' :
       'background-position: 58% top; background-size: auto 54%;')+'}';
   const h=await p.addStyleTag({content:css.replaceAll(';',' !important;')});
   try{await wait(300);await photo(name+'-fit',sel)}finally{await h.evaluate(el=>el.remove())}
 };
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
  const story='[data-event-story] [data-story-bg="bq4_bg_gate_candidate"]';
  const begin=await p.evaluate(async()=>{
    const known=await beatQuestStoryLoad();
    await BEAT_QUEST_STORE.update(s=>{
      const party=structuredClone(s.party);
      for(const m of party.members){m.exp=16608;party.bank[m.sp]=m.exp;}
      return {party};
    });
    return {known:known.cleared.at(-1),trial:BEAT_QUEST_TRIAL_LAST_CHAPTER,
        release:BEAT_QUEST_RELEASE,began:await beatQuestStoryBegin(31,2)};
  });
  out.begin=begin; console.log(begin);
  assert(begin.began&&begin.known===30&&begin.trial===1&&!begin.release);
  const next=async()=>p.evaluate(()=>{
    const button=[...document.querySelectorAll('[data-event-story] button')].find(b=>b.innerText.trim()==='次へ');
    (button||document.querySelector('[data-event-story] [data-story-sheet]'))?.click();
  });
  const advance=async rx=>{
    for(let n=0;n<110;n++){
      const text=(await p.locator('[data-event-story]').innerText({timeout:2800})).replace(/\s+/g,'');
      if(rx.test(text)&&await p.locator(story).count())return;
      await next();await wait(225);
    }
    throw Error('Not found '+rx);
  };
  await until(()=>document.querySelector('[data-event-story="bq_ch4_ep1_start"]'));
  await advance(/朝が二度来る/);
  await wait(1050);
  await photo('title',story);if(width===844)await compare('title',story);
  await advance(/今日は鐘の掃除/);
  await wait(1050);
  await photo('guard',story);if(width===844)await compare('guard',story);
  await advance(/朝から鐘/);
  await wait(1100);
  await photo('mua',story);if(width===844)await compare('mua',story);
  for(let i=0;i<12&&await p.locator('[data-event-story]').count();i++){
    await p.evaluate(()=>[...document.querySelectorAll('[data-event-story] button')].find(x=>/^スキップ/.test(x.textContent.trim()))?.click());
    await wait(320);
  }
  await until(()=>BEAT_QUEST_STORE.get().battle?.run?.story===31);
  out.boss=await p.evaluate(async()=>{
    await BEAT_QUEST_STORE.update(s=>{
      const old=s.battle;
      const b=beatQuestTurnStart({party:s.party,boss:old.run.foes[2],tier:old.tier,progression:true});
      b.run={...old.run,step:2,settled:1};
      b.queue=[{who:'ally',i:0}];
      return {battle:b};
    });
    const b=BEAT_QUEST_STORE.get().battle;
    return {story:b.run.story,foe:b.foe.name,bot:b.members[0].sp,level:b.members[0].lv};
  });
  assert.equal(out.boss.foe,'火の粉かじり');
  await until(()=>document.querySelector('[data-beat-quest-attack]'));
  await wait(2300);await photo('battle','[data-beat-quest-battle] .bqv-main');
  await compare('battle','[data-beat-quest-battle] .bqv-main');
  out.turn=await p.evaluate(async()=>{
    const b=BEAT_QUEST_STORE.get().battle;
    b.foe.hp=1;
    const id=beatQuestPickTechFor(b.members[0],.85);
    await beatQuestTurnDone({judgments:{MARVELOUS:20},precise:6,fullCombo:true,cleared:true},{turn:true,techId:id});
    const s=BEAT_QUEST_STORE.get().battle;
    return {status:s.over,tech:s.log.at(-1).tech};
  });
  console.log(out.turn);
  assert.equal(out.turn.status,'win');
  await until(()=>document.querySelector('[data-beat-quest-scene]'),4500);
  await wait(640);await photo('tech','[data-beat-quest-scene] .field-bg');
  await until(()=>document.querySelector('[data-beat-quest-run-result="win"]'));
  await wait(2100);await photo('result','[data-beat-quest-run-result] .stage');
  await p.evaluate(()=>document.querySelector('[data-beat-quest-result-skip]')?.click());
  await wait(650);
  await p.evaluate(()=>document.querySelector('[data-beat-quest-close]')?.click());
  await until(()=>document.querySelector('[data-event-story="bq_ch4_ep1_end"]'),5000);
  await advance(/一度も揺れない大鐘/);
  await wait(950);await photo('bell',story);if(width===844||width===320)await compare('bell',story);
  out.missing=[...missing];
  assert.deepEqual(out.viewport,[width,height,3]);
  assert(out.requests>0);
  assert.equal(out.errors+out.crashes+out.missing.length,0);
  fs.writeFileSync(path.join(output,width+'.json'),JSON.stringify(out,null,2)+'\n');
 }catch(err){
   console.error(out,await p.evaluate(()=>document.body.innerText.slice(-450)).catch(()=>'(page closed)'));
   throw err;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
