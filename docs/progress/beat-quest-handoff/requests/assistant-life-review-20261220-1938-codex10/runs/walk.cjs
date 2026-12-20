'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {browser,boot,ids}=require('./common.cjs');
const room=id=>'[data-assistant-life-room="'+id+'"]';
const back='[data-assistant-life-roomview-close]',talk='[data-assistant-peer-talk]',title='[data-alu-title]';
const view='[data-assistant-life-screen]',scene='[data-assistant-life-scene]',give='[data-assistant-life-room-act="give-solo"]',voice='[data-assistant-life-room-act="invite"]',play='[data-assistant-life-room-act="play"]';
const watch='[data-assistant-life-today-act="watch"]',done='[data-assistant-life-scene-done]',exit='[data-assistant-life-scene-back]',giveGo='[data-assistant-life-give-go]';
const sheet='[data-alu-sheet-close]',claim='[data-alu-result-next]';
const check=async (b,w,h)=>{
 const out=path.resolve(process.env.OUT||__dirname,'walk-'+w+(h?'-'+h:''));
 const s=await boot(b,{w,h,out});
 const {p,wait,log,tap,close,start,snapshot,save}=s;
 log.problems=[];log.assertions=[];log.lines=[];log.rooms=[];
 const expect=(what,ok,extra=null)=>{log.assertions.push({what,ok,extra});if(!ok){log.problems.push({what,extra});console.log('NG',w,what,JSON.stringify(extra).slice(0,111))}};
 const show=async(sel)=>await p.locator(sel).last().isVisible();
 const pic=async(name)=>{
  const st=await snapshot(name);save();
  expect(name+' 写真内の横幅と画像',st.vw+1>=st.scroll&&!st.images.length,{scroll:st.scroll,images:st.images});
  return st;
 };
 const first=async()=>{
   await start();await wait(room('mua'));
   expect('8人の部屋',await p.locator('[data-assistant-life-room]').count()===8);
   await pic('house');
 };
 const enter=async id=>{
   await tap(room(id));await wait(back);
   await p.waitForTimeout(240);
   const state=await p.evaluate(id=>{
     const tag=document.querySelector('[data-assistant-life-roomview-close]'),header=[...document.querySelectorAll('[data-alu-title]')].filter(x=>x.offsetWidth).at(-1);
     const displayed=[...document.querySelectorAll('[data-assistant-life-room-do]')].filter(x=>x.offsetWidth);
     const actions=displayed.map(x=>{const r=x.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
       return {key:x.dataset.assistantLifeRoomDo,label:x.innerText,off:x.disabled,hit:!!hit&&x.contains(hit),rect:[r.x,r.y,r.width,r.height].map(Math.round)}});
     return {id,who:assistantById(id)?.name,header:header?.innerText,width:header?.clientWidth,needed:header?.scrollWidth,back:!!tag,actions};
   },id);
   log.rooms.push(state);
   expect(id+' 部屋の名前と戻る場所',state.back&&state.header===state.who+'の部屋'&&state.width+1>=state.needed,state);
   expect(id+' 話す・贈る・誘う', ['invite','give-solo','play'].every(k=>state.actions.some(a=>a.key===k)),state.actions);
   return state;
 };
 const lines=async(key)=>{
   await wait(scene);await wait(talk);
   for(let j=0;j<16;j++){
    await p.waitForTimeout(120);
    if(!(await show(talk)))break;
    const st=await p.locator(talk).last().evaluate(el=>{
     const lines=[...el.querySelectorAll('[data-assistant-peer-line]')],rect=el.getBoundingClientRect();
     const boxes=lines.map(e=>{const range=document.createRange();range.selectNodeContents(e);const r=range.getBoundingClientRect();
       return {text:e.innerText,inside:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.bottom<=rect.bottom+1,rect:[r.x,r.y,r.width,r.height].map(Math.round),font:parseFloat(getComputedStyle(e).fontSize)}});
     const aria=el.innerText;
     return {id:el.dataset.assistantPeerTalk,who:[...el.querySelectorAll('[data-assistant-peer-face]')].map(q=>q.dataset.assistantPeerFace),phase:el.dataset.assistantPeerPhase,step:el.dataset.assistantPeerStep,text:aria,boxes};
    });
    log.lines.push({key,...st});
    expect(key+'-'+j+' 本文',!!st.text&&!/\{(name|c|0|1)\}|undefined|null/.test(st.text)&&st.boxes.every(e=>e.inside),st.boxes);
    if(!j||st.phase==='choice')await pic(key+(j?'-choice':''));
    if(st.phase==='choice')await tap(p.locator(talk+' button').first());
    else await tap(p.locator(talk).last(),240);
   }
   expect(key+' 最後まで進む',!await show(talk));
   await p.locator(done).waitFor({state:'attached'});await p.waitForTimeout(320);
   const st=await pic(key+'-done');
   log[key+'End']={hit:st.actions.filter(x=>x.hit).map(x=>x.name),message:await p.locator(done).innerText()};
   await tap(exit,490);
   if(await show(claim)){
     await pic(key+'-result');await tap(p.locator(sheet).last(),450);
   }
   save();
 };
 const currency=()=>p.evaluate(()=>{
   const read=k=>JSON.parse(localStorage.getItem(k)||'null');
   const items=read('mh_owned_items')||{};
   const state=ASSISTANT_LIFE_STORE.state;
   return {gift:items.peer_gift||0,token:items.peer_token||0,count:(state.life?.watched||[]).length,pair:ASSISTANT_PEER_STORE.state.bond?.['kiki-mua']??null};
 });
 try{
  await first();
  for(const id of ids){await enter(id);await pic('room-'+id);await tap(back,330);await wait(room(id))}
  console.log(w,'rooms',log.rooms.length);
  await enter('mua');await tap(voice);
  await lines('talk');
  expect('みゅあに話したときは、みゅあの台詞',log.lines.filter(x=>x.key==='talk').every(x=>x.who.every(id=>id==='mua')&&x.text.includes('みゅあ')));
  if(!await show(back))await enter('mua');
  await pic('after-talk');
  const before=await currency();
  await tap(give,500);await wait(giveGo);await pic('gifts');
  const cards=await p.locator('[data-assistant-life-give-kind]').count();
  const inventory=await p.evaluate(()=>[...document.querySelectorAll('[data-assistant-life-give-kind]')].map(x=>({k:x.dataset.assistantLifeGiveKind,label:x.innerText,owned:x.dataset.assistantLifeGiveKindState==='have'})));
  log.inventory=inventory;expect('贈り物を15種類から選べる',cards===15,cards);
  await tap('[data-assistant-life-give-kind="monplush"]',300);
  const lastSelected=await p.locator('[data-assistant-life-give-kind="monplush"]').getAttribute('aria-selected');
  expect('最後の品を選べる',lastSelected==='true',lastSelected);
  await pic('gift-last');
  await tap('[data-assistant-life-give-kind="gift"]');await tap(giveGo);
  await lines('gift');await p.waitForTimeout(550);
  const after=await currency();log.gift={before,after};
  expect('おやつバスケットだけ1個減る',before.gift===2&&after.gift===1&&after.token===before.token,{before,after});
  if(await show(back))await tap(back);
  await wait(watch);await tap(watch);await lines('watch');
  const watched=await currency();log.watched=watched;
  expect('見守りを1回だけ記録',watched.count===after.count+1,{after,watched});
  if(await show(back))await tap(back);
  await enter('atsu');await tap(play,410);await pic('invite');
  const closePlay=p.locator(sheet).last();if(await closePlay.isVisible())await tap(closePlay);
  if(await show(back))await tap(back);
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(570);
  // 初期化用の関数は保存済みの所持数と初回の印を上書きしない。
  const helper=require(process.cwd()+'/tools/assistant/life-browser-shared.js');
  await helper.toHome(p);await helper.waitFaces(p);await helper.finishTalk(p);
  await tap('[data-home-assistant-life]',450);await wait(view);await wait(room('mua'));await pic('reopened');
  const fresh=await currency();log.reopen=fresh;
  expect('読み直しても個数・見守りが残る',fresh.gift===1&&fresh.token===1&&fresh.count===watched.count,{fresh,watched});
  await enter('mua');await tap(give);await wait(giveGo);await tap('[data-assistant-life-give-kind="gift"]',380);
  const disabled=await p.locator(giveGo).isDisabled();await pic('gift-used');
  expect('同じ日に同じ品を2回贈れない',disabled,disabled);
  expect('例外・通信の失敗なし',!log.errors.length&&!log.responses.length,[log.errors,log.responses]);
  log.complete=true;
 }catch(e){
   log.failed=e.stack?.slice(0,1380);console.log('ERR',w,log.failed?.slice(0,332));await snapshot('stop').catch(()=>{});
 }finally{save();await close();}
 console.log('DONE',w,log.shots.length,log.assertions.length,log.problems.length,log.complete);
 if(!log.complete||log.problems.length)process.exitCode=1;
};
(async()=>{const b=await browser();try{for(let w of (process.env.WIDTHS||'320,844,390').split(','))await check(b,+w)}finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
