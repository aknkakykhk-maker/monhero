'use strict';
const {open,browser,out,W,pick,chip,cloth}=require('./open.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),nav=require('./nav.cjs'),install=require('./cycles.cjs');
const dex='[data-dex-try-dye]',tab='[data-dye-sheet]';
const tapOn=async (p,l)=>{
 const t=l.first();await t.scrollIntoViewIfNeeded({timeout:3000});
 const {x,y}=await t.evaluate(el=>{
   el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
   const r=el.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;
   if(!el.contains(document.elementFromPoint(x,y)))throw Error('tap hidden '+el.textContent+' w='+r.width+' h='+r.height+' x='+x+' y='+y);
   return {x,y}
 });
 await p.touchscreen.tap(x,y);await p.waitForTimeout(190);
};
const read=async(p)=>p.evaluate(()=>Object.fromEntries(['mh_assistant_costume_owned_v1','mh_assistant_costume_worn_v1','mh_masu_mons','mh_owned_items'].map(s=>[s,JSON.parse(localStorage.getItem(s))])));
const click=async (p,root,name)=>{await p.locator(root).getByRole('button',{name,exact:true}).first().tap({timeout:5500});await p.waitForTimeout(170)};
const costumes=async x=>{
 const {p,shot,log,tap,wait}=x;
 const locked=pick+' [data-assistant-costume-locked-info]';
 const chips=await p.locator(pick+' [data-picker-chip]').evaluateAll(bs=>bs.map(b=>b.dataset.pickerChip));
 assert.equal(chips.length,8);
 const options=async()=>p.locator(pick+' [data-assistant-costume-option]').evaluateAll(bs=>bs.map(b=>[b.dataset.assistantCostumeOption,b.getAttribute('aria-pressed'),b.dataset.assistantCostumeLocked]));
 const catalog={};
 await shot('wear-default',pick,1500);
 await tapOn(p,p.locator(cloth('mua_card_master_v1')));
 await wait(locked);
 assert.match(await p.locator(locked).innerText(),/MASTER/);
 assert.deepEqual(await read(p),log.storage);
 await shot('wear-master',pick);
 await tap(chip('kiki'));assert.equal(await p.locator(locked).count(),0);
 for(const a of chips){
   await tap(chip(a));catalog[a]=await options();
   const current=catalog[a].find(t=>t[1]==='true');
   assert.equal(current?.[0],a==='kiki'?'kiki_halloween_2026':'original',a);
 }
 log.steps.push({catalog});
 await tap(chip('mua'));await tap(cloth('mua_halloween_2026'));
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('mh_assistant_costume_worn_v1'))?.mua==='mua_halloween_2026',null,{timeout:4200});
 const dressed=await read(p);
 assert.deepEqual(dressed.mh_assistant_costume_worn_v1,{mua:'mua_halloween_2026',kiki:'kiki_halloween_2026'});
 log.steps.push(dressed.mh_assistant_costume_worn_v1);
 await shot('wear-changed',pick,650);
 await tap(cloth('original'));
 await p.waitForFunction(()=>!JSON.parse(localStorage.getItem('mh_assistant_costume_worn_v1'))?.mua,null,{timeout:4200});
 await tap(chip('kiki')); await click(p,pick,'閉じる');
 await tap('[data-profile-tile="costume"]');await wait(pick);
 assert.equal(await p.locator(chip('mua')).getAttribute('aria-selected'),'true');
 assert.equal(await p.locator(locked).count(),0);
 assert.deepEqual(await read(p),log.storage);
 log.steps.push('restored and reopened');
};
const dye=async(x,mode)=>{
 const {p,shot,tap,log,wait}=x;
 const root=mode==='dex'?dex:tab;
 const rows=p.locator(root+(mode==='dex'?' .grid-cols-6':' .grid-cols-5'));
 const sliders=p.locator(root+' input[type=range]');
 const choose=async(row,label)=>{const btn=rows.nth(row).getByRole('button',{name:label,exact:true});await tapOn(p,btn)};
 const step=async id=>tapOn(p,p.locator(root+' [data-dye-alpha-step="'+id+'"]'));
 const panel=async()=>rows.evaluateAll(rs=>rs.map(r=>({total:r.children.length,selected:[...r.children].find(b=>b.className.includes('ring-2'))?.textContent,alpha:r.parentNode.querySelector('[data-dye-alpha-steppers] span')?.textContent||null})));
 const top=async()=>p.locator(root+' .mh-scroll').last().evaluate(e=>{e.scrollTop=0});
 const setAlpha=async(n,i=0)=>sliders.nth(i).evaluate((el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))},n);
 const expected=mode==='dex'?7:1;
 assert.equal(await rows.count(),expected);
 let q=await panel();log.steps.push(q);assert.ok(q.every(x=>x.total===29));
 await shot(mode+'-default',root,1650);
 if(mode==='dex'){
   const scrollInfo=await p.evaluate(async()=>{
     const wait=()=>new Promise(requestAnimationFrame);
     const els=[...document.querySelectorAll('[data-dex-try-dye] .grid-cols-6')],box=els[0].closest('.mh-scroll');
     const info=[];
     for(const i of [0,1,2,3,4,5,6,0,6,2,0]){
       const el=els[i];el.scrollIntoView({block:'center',behavior:'instant'});
       await wait();await wait();
       const mid=el.children[13],rect=mid.getBoundingClientRect();
       info.push({i,box:box.clientHeight,scroll:box.scrollHeight,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,buttons:el.children.length,readable:mid.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))});
     }
     box.scrollTop=0;await wait();
     return info;
   });
   log.steps.push(scrollInfo);
   assert.ok(scrollInfo.every(e=>e.scroll===scrollInfo[0].scroll&&e.height===scrollInfo[0].height&&e.buttons===29));
   assert.ok(scrollInfo[5].readable&&scrollInfo[2].readable);
   assert.equal(await p.locator(dex).getByRole('button',{name:'カスタム',exact:true}).count(),7);
 }
 if(mode==='tab'){
   assert.equal(await p.locator('[data-dye-tabs] button').count(),7);
   await tap('[data-dye-form="before"]');assert.equal(await p.locator('[data-dye-tabs] button').count(),5);
   await p.locator('[data-dye-tabs] button').nth(2).tap();await p.waitForTimeout(190);
   assert.equal((await panel())[0].alpha,'濃さ80%');await choose(0,'赤');
   await top();await shot('tab-before3',root,1100);
   await tap('[data-dye-form="after"]');await p.locator('[data-dye-tabs] button').nth(0).tap();await p.waitForTimeout(180);
 }
 await choose(0,'赤');await setAlpha(55);
 await step('up');assert.equal((await panel())[0].alpha,'濃さ56%');
 await choose(0,'青');
 q=await panel();assert.equal(q[0].selected,'青');assert.equal(q[0].alpha,'濃さ56%');
 log.steps.push(q);
 await top();await shot(mode+'-blue',root,1250);
 await choose(0,'カスタム');await wait('[data-custom-color-alpha]');
 assert.match(await p.locator('[data-custom-color-alpha]').innerText(),/56%/);
 await p.getByRole('button',{name:'この色に決定',exact:true}).first().tap({timeout:5400});await p.waitForTimeout(260);
 q=await panel();assert.equal(q[0].selected,'カスタム');assert.equal(q[0].alpha,'濃さ56%');
 await step('down');assert.equal((await panel())[0].alpha,'濃さ55%');
 log.steps.push(await panel());
 if(mode==='dex'){
  await choose(6,'黄');await setAlpha(35,1);await choose(6,'紫');
  q=await panel();assert.equal(q[6].alpha,'濃さ35%');assert.equal(q[6].selected,'紫');assert.equal(q[0].selected,'カスタム');
  await p.locator(dex+' .mh-scroll').last().evaluate(e=>e.scrollTop=e.scrollHeight);
  await shot('dex-region7',root,1300);log.steps.push(q);
  await choose(6,'元の色');assert.equal(await sliders.count(),1);
  await click(p,dex,'元の色に戻す');assert.equal(await sliders.count(),0);
 }else{
  await choose(0,'元の色');assert.equal(await sliders.count(),0);
  await p.locator('[data-dye-tabs] button').nth(1).tap();await p.waitForTimeout(150);
  assert.equal((await panel())[0].alpha,'濃さ70%');
  await p.locator('[data-dye-tabs] button').nth(0).tap();await p.waitForTimeout(150);
  assert.equal(await sliders.count(),0);
 }
 assert.deepEqual(await read(p),log.storage);
};
const run=async (mode,b)=>{
 const versions=(process.env.VERSIONS||'before after').split(' '),contexts=[];
 try{
  for(const version of versions){
   const x=await open(b,version);contexts.push(x);
   const {p,home,profile,log,save}=x;log.mode=mode;
   if(mode==='wear'){await home();await profile()}else await nav(x,mode);
   log.storage=await read(p);
   log.prototype=await p.evaluate(()=>typeof AssistantCostumePicker==='function');
   assert.equal(log.prototype,version==='after');
   if(!process.env.SPEED_ONLY){
     if(mode==='wear')await costumes(x);else await dye(x,mode);
     log.after=await read(p);assert.deepEqual(log.storage,log.after);
     assert.deepEqual(log.errors,[]);console.log(W,version,mode,'touch OK',log.screens.length,'photos',log.exceptions.slice(0,2));
   }
   save(version+'-'+mode);
   if(!process.env.TOUCH_ONLY){
    log.info=await p.evaluate(install,mode);
    log.trace=await p.evaluate(()=>runComparison({n:2,trace:true}));
    log.stats=[];log.frames=[];
    if(mode==='dex'&&!process.env.WK){
      x.cdp=await x.context.newCDPSession(p);await x.cdp.send('Performance.enable');
    }
    console.log('trace',W,version,mode,JSON.stringify(log.trace));
    save(version+'-'+mode);
   }else await x.context.close();
  }
  if(!process.env.TOUCH_ONLY){
   const n=Number(process.env.STEPS||12),r=Number(process.env.BLOCKS||8);assert.ok(n%2===0&&r%2===0);
   for(let i=-1;i<r;i++){
    for(const x of (i%2?[...contexts].reverse():contexts)){
     const {p,log,version,save}=x;
     await p.bringToFront();await p.waitForTimeout(410);
     const t=await p.evaluate(opt=>runComparison(opt),{n:i===-1?4:n,reverse:(i%4)>=2});
     if(i>=0)log.stats.push(t);
     if(x.cdp&&!process.env.FAST){
       await p.waitForTimeout(320);
       const metrics=async()=>Object.fromEntries((await x.cdp.send('Performance.getMetrics')).metrics.map(a=>[a.name,a.value]));
       const a=await metrics();
       const elapsed=await p.evaluate(async()=>{
        const frame=()=>new Promise(requestAnimationFrame),data=[];
        for(let k=0;k<5;k++){
          const dlg=document.querySelector('[data-dex-try-dye]'),close=[...dlg.querySelectorAll('button')].find(b=>b.textContent==='閉じる');
          close.click();await frame();await frame();
          const btn=document.querySelector('[data-dex-color-try]'),t=performance.now();
          btn.click();await frame();await frame();
          const duration=performance.now()-t;
          const rs=document.querySelectorAll('[data-dex-try-dye] .grid-cols-6');
          if(rs.length!==7||!rs[0].children[4].getBoundingClientRect().height)throw Error('empty palette after two frames');
          data.push(duration);
        }
        return data;
       });
       const b=await metrics(),ms=k=>Number(((b[k]-a[k])*200).toFixed(4));
       if(i>=0)log.frames.push({pairs:5,elapsed,layout:ms('LayoutDuration'),style:ms('RecalcStyleDuration'),script:ms('ScriptDuration'),task:ms('TaskDuration')});
     }
     assert.deepEqual(log.errors,[]);
     save(version+'-'+mode);
    }
   }
   for(const x of contexts){
    const {p,log,version}=x;assert.deepEqual(await read(p),log.storage);assert.deepEqual(log.errors,[]);
    console.log(W,version,mode,'speed OK',log.stats.length,n);
   }
  }
 }catch(e){
  for(const x of contexts){
    if(!x.p.isClosed()){x.save(x.version+'-'+mode+'-error');await x.p.screenshot({path:out+'/error-'+mode+'-'+x.version+'.png',timeout:3500}).catch(()=>{})}
  }
  throw e;
 }finally{for(const x of contexts)await x.context.close()}
};
(async()=>{const b=await browser();try{for(const mode of process.argv.slice(2)){try{await run(mode,b)}catch(e){console.error('FAIL',W,mode,e.stack.slice(0,670));process.exitCode=1}}}finally{await b.close()}})();
