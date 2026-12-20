const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=process.cwd(),quiet=require(root+'/tools/boot/quiet-boot-seed'),{SEED,closeOverlays,walk}=require(root+'/tools/mode/rhythm-dungeon-wide-walk');
const W=Number(process.env.W||390),H=W===320?568:W===844?390:844,url=process.env.SMOKE_URL||'http://localhost:8899/monster-hero/index.html';
const dir=path.resolve(process.env.OUT||__dirname,String(W));
fs.mkdirSync(dir,{recursive:true});
const metrics=fs.readFileSync(root+'/tools/mode/rhythm-dungeon-wide-browser-check.js','utf8');
const measure=eval(metrics.slice(metrics.indexOf('const MEASURE = ')+16,metrics.indexOf('\n};',metrics.indexOf('const MEASURE = '))+2));
const mode=process.env.MODE||'songs';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const c=await b.newContext({viewport:{width:W,height:H},hasTouch:true,deviceScaleFactor:1,isMobile:true,timezoneId:'Asia/Tokyo',locale:'ja-JP'});
 await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.fulfill({status:200,body:'[]',contentType:'application/json'}));
 for(const s of [SEED,quiet.quietBootSeed(),quiet.updateNoticeSeed(),quiet.loginBonusDoneSeed()])await c.addInitScript(s);
 await c.addInitScript(()=>{const real=localStorage.getItem('mh_update_notice_seen_v1');try{const a=JSON.parse(real);if(Array.isArray(a))localStorage.setItem('mh_update_notice_seen_v1',JSON.stringify([...a,'xmas_special_2026_home_v1']))}catch{}});
 const p=await c.newPage(),errors=[],rows=[];p.on('pageerror',e=>errors.push(String(e)));
 const snap=async(name,id)=>{
   await p.waitForTimeout(550);
   const result=await p.evaluate(()=>{
     const seen=el=>{const b=el.getBoundingClientRect();return b.width&&b.height&&b.top<innerHeight&&b.bottom>0&&b.left<innerWidth&&b.right>0&&getComputedStyle(el).visibility!=='hidden'};
     const info=el=>{const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
       return {text:(el.innerText||el.getAttribute('aria-label')||'').slice(0,50),box:[b.left,b.top,b.width,b.height].map(Math.round),hit:el.contains(document.elementFromPoint(x,y)),disabled:!!el.disabled,tag:el.getAttributeNames().find(n=>n.startsWith('data-rhythm'))}};
     return {text:document.body.innerText.slice(0,850),vw:innerWidth,vh:innerHeight,sw:document.documentElement.scrollWidth,buttons:[...document.querySelectorAll('button')].filter(seen).map(info),broken:[...document.images].filter(el=>seen(el)&&el.complete&&!el.naturalWidth).map(el=>el.src.slice(-100))};
   });
   if(id)result.layout=await p.evaluate(measure);
   rows.push({name,...result});console.log(name,result.buttons.length,result.broken.length,result.layout?.overlapCount,result.layout?.clippedCount);
   await p.screenshot({path:dir+'/'+name+'.png'});
 };
 const tap=async sel=>{await p.locator(sel).first().tap({timeout:7000});await p.waitForTimeout(350)};
 try{
 if(mode==='shop'){
  const {openDungeon,setRun}=require(root+'/tools/mode/rhythm-dungeon-wide-walk');
  const go=()=>openDungeon(p,url,false);
  await go();await tap('[data-rhythm-dungeon-course="middle"]');await tap('[data-rhythm-dungeon-start]');await p.waitForSelector('[data-rhythm-dungeon-dive]');
  await p.evaluate(async()=>{await storeSet('mh_rhythm_event_points_v1',1000,false)});
  await setRun(p,{found:null,picksLeft:0,offer:[],next:null,room:null,swap:false,note:'',floor:2,cleared:1,life:700,shopDone:false,doors:[{kind:'shop'},{kind:'normal'}]});
  await go();await tap('[data-rhythm-dungeon-dive]');await tap('[data-rhythm-dungeon-door="shop"]');await tap('[data-rhythm-dungeon-enter]');await tap('[data-rhythm-dungeon-shop="heal"]');await snap('shop-top','shop');
  const box='.mhdg-shop',item='[data-rhythm-dungeon-shop="item"]';
  const measureItem=async()=>p.evaluate(([b,i])=>{const target=document.querySelector(i),r=target.getBoundingClientRect(),el=document.querySelector(b),x=r.x+r.width/2,y=r.y+r.height/2;return{scrollTop:el.scrollTop,height:el.clientHeight,total:el.scrollHeight,visible:Math.max(0,Math.min(r.bottom,el.getBoundingClientRect().bottom)-r.top),target:r.height,hit:target.contains(document.elementFromPoint(x,y))}},[box,item]);
  rows.at(-1).card=await measureItem();
  if(rows.at(-1).card.height<rows.at(-1).card.total){
    const {x,y,width,height}=await p.locator(box).boundingBox();
    const client=await c.newCDPSession(p);
    for(let j=0;j<=11;j++){
     await client.send('Input.dispatchTouchEvent',{type:j===0?'touchStart':j===11?'touchEnd':'touchMove',touchPoints:j===11?[]:[{x:x+width/2,y:y+height*(.88-.06*j)}]});await p.waitForTimeout(38)
    }
  }
  await snap('shop-bottom','shop');rows.at(-1).card=await measureItem();console.log('shop',rows.map(r=>r.card));
  if(!rows.at(-1).card.hit)throw new Error('last card not reachable');
  await tap(item);await snap('shop-selected','shop');
  await tap('[data-rhythm-dungeon-shop-leave]');await p.waitForTimeout(900);await snap('shop-left');
 }else
 if(mode==='walk'){await walk(p,{url,visit:snap,log:e=>errors.push(e)})}
 else{
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('.mhb-start',{timeout:60000});await tap('.mhb-start');await tap('.mh-title-start');await p.waitForSelector('.mh-home-player');await p.waitForTimeout(1000);await closeOverlays(p);
 await tap('[data-home-fac="rhythm"]');await p.waitForSelector('[data-rhythm-mode-solo]');await closeOverlays(p);await snap('mode');
 await tap('[data-rhythm-mode-solo]');await p.waitForSelector('[data-rhythm-song-detail]');if(mode==='songs')await snap('songs');
 if(mode==='empty'){
   const tapItem=async(sel)=>{await tap(sel);await p.waitForTimeout(390)};
   await tapItem('[data-rhythm-song-favorite]');
   await tapItem('[data-rhythm-genre-open]');await tapItem('[data-rhythm-genre-option="favorite"]');await tapItem('[data-rhythm-song-favorite]');
   const state=async()=>p.evaluate(()=>{const title=document.querySelector('[data-rhythm-song-detail] [data-rhythm-song-title]');return {genre:document.querySelector('[data-rhythm-song-select]').dataset.rhythmSongGenre,empty:!!document.querySelector('[data-rhythm-song-empty]'),selected:title?.innerText,selectedLabel:document.querySelector('[data-rhythm-song-detail]')?.innerText.slice(0,75),randomDisabled:document.querySelector('[data-rhythm-song-random]')?.disabled,playDisabled:document.querySelector('[data-rhythm-demo-start]')?.disabled}});
   await snap('empty');const before=await state();rows.at(-1).state=before;
   await tapItem('[data-rhythm-song-random]');const after=await state();console.log('same',JSON.stringify(before)===JSON.stringify(after),before);await snap('after-random');rows.at(-1).state=after;
   // 相談用だけの見本。写真を撮ってから元に戻す
   const replace=async(undo)=>p.evaluate(undo=>{const b=document.querySelector('[data-rhythm-song-random]'),e=document.querySelector('[data-rhythm-song-empty]');
    if(undo){e.innerHTML=e.dataset.previous; b.disabled=false;b.style.removeProperty('opacity');return;}
    b.disabled=true;b.style.opacity='0.45';e.dataset.previous=e.innerHTML;e.textContent='お気に入りは0曲です。「ALL」で曲を選び、♡を押すと追加できます。';},undo);
   await replace(false);await snap('emptyB');await replace(true);
   await tapItem('[data-rhythm-demo-start]');await p.waitForSelector('[data-rhythm-play-area]');await snap('empty-start');
 }else
 if(mode==='touch'||mode==='return'){
  const wait=sel=>p.locator(sel).first().waitFor({state:'visible',timeout:16000});
  const song=p.locator('[data-rhythm-song-row][aria-pressed=true]').first();
  const attr='data-rhythm-song-row';
  const record=async(name)=>{await snap(name);rows.at(-1).song=await song.getAttribute(attr,{timeout:5000})};
  const hint='[data-rhythm-difficulty-lock-hint]';
  const style=fs.readFileSync(__dirname+'/hint.css','utf8');
  const capture=async(name)=>{
    const r=await p.evaluate((sel)=>{
     const el=document.querySelector(sel),b=el.getBoundingClientRect(),s=getComputedStyle(el);
     const range=new Range();range.selectNodeContents(el);
     return {hint:el.innerText,fg:s.color,size:s.fontSize,shadow:s.textShadow,box:[b.x,b.y,b.width,b.height],words:[...range.getClientRects()].map(x=>[x.x,x.y,x.width,x.height]),bottom:document.querySelector('[data-rhythm-demo-start]').getBoundingClientRect().top};
    },hint);await snap(name);rows.at(-1).color=r;
    const hide=await p.addStyleTag({content:hint+','+hint+' *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;}'});await p.screenshot({path:dir+'/'+name+'-bg.png'});await hide.evaluate(e=>e.remove());
  };
  if(mode==='touch'){
  await capture('guide');
  const tryout=await p.addStyleTag({content:style});await capture('guideB');await tryout.evaluate(e=>e.remove());
  const fav='[data-rhythm-song-favorite]';await tap(fav);await record('favorite');
  await tap('[data-rhythm-genre-open]');await snap('genre');const filters=await p.locator('[data-rhythm-genre-option]:enabled').evaluateAll(es=>es.map(e=>({name:e.dataset.rhythmGenreOption,t:e.innerText.slice(0,15)})));console.log(filters);
  const favorite=filters.find(x=>/お気に入り/.test(x.t));
  await tap('[data-rhythm-genre-option="'+favorite.name+'"]');await record('favorite-list');
  await tap(fav);await snap('favorite-removed');
  await tap('[data-rhythm-genre-open]');await tap('[data-rhythm-genre-option="all"]');await wait('[data-rhythm-song-detail]');
  await tap('[data-rhythm-difficulty="NORMAL"]');await record('normal');
  await tap('[data-rhythm-demo-start]');await wait('[data-rhythm-play-area]');if(await p.locator('[data-rhythm-song-intro]').count())await p.touchscreen.tap(W/2,H/2);
  await p.waitForSelector('[data-rhythm-song-intro]',{state:'hidden'});await p.waitForTimeout(3750);await p.waitForSelector('[data-rhythm-countdown]',{state:'hidden',timeout:12500});await p.waitForTimeout(1200);await snap('live');
  await tap('[data-rhythm-pause]');await wait('[data-rhythm-pause-menu]');await snap('pause');await tap('[data-rhythm-pause-exit]');
  await wait('[data-rhythm-song-detail]');await record('back');
  }
  await tap('[data-rhythm-song-select-back]');await wait('[data-rhythm-mode-dungeon]');await tap('[data-rhythm-mode-dungeon]');await wait('[data-rhythm-dungeon-course]');
  for(const k of ['middle','endless']){
   const x='[data-rhythm-dungeon-';
   const shotName=s=> (mode==='return'?'repeat-':'')+k+s;
   await tap(x+'course="'+k+'"]');if(k==='endless')await tap(x+'bare="1"]');await snap(shotName('-ready'));
   await tap(x+'start]');await wait(x+'dive]');await snap(shotName('-map'));await tap(x+'dive]');
   if(await p.locator(x+'door]').count()){await tap(x+'door]');await tap(x+'enter]')}
   if(await p.locator(x+'song]').count()){await tap(x+'song]');await snap(shotName('-choose'));await tap(x+'choose]')}
   await wait(x+'play]');await snap(shotName('-reveal'));await tap(x+'play]');await wait('[data-rhythm-play-area]');await p.waitForSelector('[data-rhythm-song-intro]',{state:'hidden'});await p.waitForTimeout(3750);await p.waitForSelector('[data-rhythm-countdown]',{state:'hidden',timeout:12500});await p.waitForTimeout(900);await snap(shotName('-live'));await tap('[data-rhythm-pause]');await wait('[data-rhythm-pause-menu]');await snap(shotName('-pause'));
   if(mode==='return'){
    const exit=p.locator('[data-rhythm-pause-exit]'),prev=await exit.innerText();if(prev!=='中断して曲選びへ戻る')throw Error(prev);
    await exit.evaluate((e,label)=>e.textContent=label,k==='middle'?'この挑戦を終えて帰還':'本日の挑戦を終えて帰還');
    await snap(shotName('-pauseB'));await exit.evaluate((e,label)=>e.textContent=label,prev);
   }
   await tap('[data-rhythm-pause-exit]');await p.waitForTimeout(900);await snap(shotName('-end'));
   if(mode==='return'){
    await p.evaluate(()=>{const band=document.querySelector('.mhdg-band b'),info=document.querySelector('.mhdg-depth-n small');
     if(band?.textContent==='潜らずに帰還')band.textContent='クリアした階なしで帰還';
     if(info?.textContent.includes('B0'))info.textContent='演奏を終えた階';
    });await snap(shotName('-endB'));
    if(k==='endless'){
      await p.getByText(/入口へ/).last().tap({timeout:7500});await p.waitForTimeout(650);await snap('return-entry');
      if(await p.locator(x+'course="endless"]').count()){await tap(x+'course="endless"]');await snap('return-endless');}
      const start=p.locator(x+'start]');if(!await start.isDisabled({timeout:3000}))throw Error('invalid second start');
      const size=async()=>start.evaluate(el=>{const b=el.getBoundingClientRect(),t=document.createTreeWalker(el,NodeFilter.SHOW_TEXT).nextNode(),a=new Range();a.selectNodeContents(t);const r=a.getBoundingClientRect();return{label:el.innerText,width:b.width,textWidth:r.width,left:r.left-b.left,right:b.right-r.right,disabled:el.disabled}});
      rows.at(-1).label=await size();await start.evaluate(el=>document.createTreeWalker(el,NodeFilter.SHOW_TEXT).nextNode().textContent='残り0回');await snap('return-endlessB');rows.at(-1).label=await size();console.log(rows.slice(-2).map(r=>r.label));
    }
   }
   if(k==='middle'){
    if(await p.locator(x+'retreat]').count())await tap(x+'retreat]');
    if(await p.locator('[data-rhythm-dungeon="result"]').count()){await p.getByText('モード選び',{exact:true}).first().tap({timeout:6000});}
    if(await p.locator('[data-rhythm-mode-dungeon]').count())await tap('[data-rhythm-mode-dungeon]');
    await wait(x+'course="endless"]');
   }
  }
 }else{

 await tap('[data-rhythm-song-sort]');await snap('sort');
 const options=await p.locator('[data-rhythm-sort-option]').evaluateAll(els=>els.map(el=>el.dataset.rhythmSortOption));console.log('options',options);
 await tap('[data-rhythm-sort-option="'+(options.includes('name')?'name':options[1])+'"]');
 if(await p.locator('[data-rhythm-sort-close]:visible').count())await tap('[data-rhythm-sort-close]');
 await snap('sorted');
 await tap('[data-rhythm-song-random]');await snap('random');
 const song=await p.locator('[data-rhythm-song-row][aria-pressed="true"]').first().getAttribute('data-rhythm-song-row',{timeout:3500});console.log('song',song);
 const ds=await p.locator('[data-rhythm-difficulty]').evaluateAll(els=>els.filter(el=>!el.disabled).map(el=>el.dataset.rhythmDifficulty));console.log('difficulty',ds);
 if(ds.length>1)await tap('[data-rhythm-difficulty="'+ds[1]+'"]');
 await snap('difficulty');
 if(await p.locator('[data-rhythm-demo-start]:enabled').count()){await tap('[data-rhythm-demo-start]');await snap('confirm')}
 }
 }
 }catch(e){errors.push(String(e));console.log('ERROR',e.message.slice(0,420));await snap(mode+'-last').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(dir+'/'+mode+'.json',JSON.stringify({rows,errors},null,2));console.log('end',rows.length,errors.slice(0,3));await b.close()}
})();
