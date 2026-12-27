// masu.js: 部屋でマスモンを2体・助手を1人まとめて呼び、使った券と「◯枚使いました(残り◯枚)」が合うか
const L=require('./lib'),path=require('path'),fs=require('fs');const R=process.env.ROOT,OUT=process.env.OUT;
const FAKE=eval('('+/const FAKE_WS = (\(\) => \{[\s\S]*?\n\});/.exec(fs.readFileSync(path.join(R,'tools/mode/rhythm-multi-no-song-check.js'),'utf8'))[1]+')');
(async()=>{const o=await L.start({view:{width:390,height:844}});await o.ctx.addInitScript(FAKE);const day=new Date(Date.now()+5*3600e3).toISOString().slice(0,10);
 const m=i=>({id:'masu_t'+i,name:'ためし'+i,baseId:'Mocchi',level:10,bondLevel:1,colors:[],createdAt:Date.now()-i*1000});
 await L.seed(o.ctx,9,{mh_rhythm_buddy_v1:{day,used:2,mons:{},calls:[]},mh_masu_mons:[m(1),m(2),m(3)],mh_rhythm_tutorial_seen_v1:true,mh_rhythm_hell_story_seen_v1:true});
 const p=await o.ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 const snap=()=>p.evaluate(()=>{const g=k=>JSON.parse(localStorage.getItem(k)||'null');const b=g('mh_rhythm_buddy_v1')||{};return {券:g('mh_owned_items').session_ticket,無料:b.used,控え:(b.calls||[]).map(c=>c.paid)};});
 await L.home(p,o.url);await L.mode(p);
 await p.locator('[data-rhythm-multi-free]').click();await p.locator('[data-rhythm-multi-free-create]').click();await p.waitForFunction(()=>RHYTHM_MULTI.canSummon(),null,{timeout:15000});
 await p.evaluate(()=>[...document.querySelectorAll('[data-rhythm-buddy-open]')].find(b=>b.getClientRects().length).click());await p.waitForTimeout(900);
 console.log('窓',await p.evaluate(()=>[...document.querySelectorAll('[data-rhythm-buddy-sheet] button,[data-rhythm-buddy-sheet] [role=button]')].map(b=>b.getAttributeNames().filter(n=>/^data/.test(n)).map(n=>n+'='+b.getAttribute(n)).join(' ')+':'+b.innerText.replace(/\s+/g,' ').slice(0,30)).join(' | ').slice(0,1500)));
 let cards=0;for(let k=0;k<3;k++){await p.locator('[data-rhythm-buddy-card]').nth(k).click();cards++;await p.waitForTimeout(400);}await p.waitForTimeout(600);await p.screenshot({path:OUT+'/masu-1.png'});
 const t=await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-rhythm-buddy-call-all]')].find(x=>x.getClientRects().length);const s=b&&b.innerText.replace(/\s+/g,' ');b&&b.click();return s;});await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/masu-2.png'});
 console.log('選んだ',cards,'ボタン',t,JSON.stringify(await snap()),'知らせ',await p.evaluate(()=>document.querySelector('[data-rhythm-buddy-used]')?.innerText||null),'呼んだ',await p.evaluate(()=>(RHYTHM_MULTI.view().myCpus||[]).length));
 await p.evaluate(()=>RHYTHM_MULTI.leave&&RHYTHM_MULTI.leave());await p.waitForTimeout(2000);console.log('部屋を出た',JSON.stringify(await snap()),'使った知らせ',await p.evaluate(()=>document.querySelector('[data-rhythm-buddy-used]')?.innerText||null));
 console.log('エラー',JSON.stringify(errs.slice(0,3)));await o.close();})().catch(e=>{console.log('NG',String(e).slice(0,400));process.exit(1);});
