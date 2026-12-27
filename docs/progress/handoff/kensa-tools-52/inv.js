// inv.js <場合>: 家の部屋から「モンヒロビートに誘う」を押し、出る字と、端末の保存で本当に減った物を比べる
//   free / ticket / none / visit / cancel(券で、やめる)/ late(無料で誘い、部屋に入る前に無料が無くなる)
const L=require('./lib'),path=require('path'),fs=require('fs');const R=process.env.ROOT,OUT=process.env.OUT;let C=process.argv[2],LAND=process.argv[3]==='yoko',OLD=process.argv[3]==='old';
const FAKE=eval('('+/const FAKE_WS = (\(\) => \{[\s\S]*?\n\});/.exec(fs.readFileSync(path.join(R,'tools/mode/rhythm-multi-no-song-check.js'),'utf8'))[1]+')');
const used={free:2,late:2,dbl:1}[C]??3, tk={none:0,free:7,late:7}[C]??5, who=C==='visit'?'momosuke':'mua';
(async()=>{const o=await L.start({view:LAND?{width:844,height:390}:{width:390,height:844}});await o.ctx.addInitScript(FAKE);const day=new Date(Date.now()+5*3600e3).toISOString().slice(0,10);
 const t=Date.now()+9*3600000,h=new Date(t).getUTCHours(),i=[0,5,10,14,18,21].filter(x=>h>=x).length-1;
 const life={v:2,salt:'check',abs:Math.floor(t/86400000)*12+Math.floor(h/2),slot:['late','morning','noon','afternoon','evening','night'][i],recent:[],nudges:{invite:[],introduce:[]},watched:[],moods:{},groups:[],solo:{}};
 for(const a of ['mua','kiki','dra','atsu','kyuko','sorashido','erubin'])life.solo[a]={doing:'idle',place:'home',reason:'mypace'};life.solo.momosuke={doing:'practice',place:'studio',reason:'mypace'};
 await L.seed(o.ctx,tk,{mh_rhythm_buddy_v1:{day,used,mons:{},calls:[]},mh_assistant_life_v1:life,mh_assistant_life_ui_v2:!OLD,mh_assistant_life_ui_v2_default_v1:true,mh_assistant_life_guide_seen_v1:true,mh_assistant_life_item_intro_v1:true,mh_rhythm_tutorial_seen_v1:true,mh_rhythm_hell_story_seen_v1:true});
 const p=await o.ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 const snap=()=>p.evaluate(()=>{const g=k=>JSON.parse(localStorage.getItem(k)||'null');const b=g('mh_rhythm_buddy_v1')||{};return {券:(g('mh_owned_items')||{}).session_ticket??0,無料を使った:b.used,目標:JSON.stringify((g('mh_assistant_life_goal_v1')||{}).done||null),控え:(b.calls||[]).map(c=>c.paid+(c.assistantId?':'+c.assistantId:''))};});
 const shot=n=>p.screenshot({path:`${OUT}/${C}-${process.argv[3]||'tate'}-${n}.png`});
 await L.home(p,o.url);await p.evaluate(()=>clearInterval(window.__iv));const a=await snap();
 await p.locator('[data-home-assistant-life]').first().click();await p.waitForSelector('[data-assistant-life-screen]',{timeout:20000});await p.waitForTimeout(2500);
 if(await p.locator('[data-lfn-rooms]').count()){await p.evaluate(()=>[...document.querySelectorAll('[data-lfn-rooms]')].find(b=>b.getClientRects().length).click());await p.waitForTimeout(900);}
 await p.locator(`[data-assistant-life-room="${who}"]`).first().click({timeout:8000});await p.waitForTimeout(1200);
 await p.locator('[data-assistant-life-room-do="play"]').first().click({timeout:6000}).catch(()=>{});await p.waitForTimeout(700);
 const row=()=>p.evaluate(()=>[...document.querySelectorAll('[data-assistant-life-room-do="beat"],[data-assistant-life-room-act="beat"],[data-assistant-life-roomview-act="beat"]')].filter(b=>b.getClientRects().length).map(b=>({字:(b.closest('.alu-row')||b.parentElement.parentElement).innerText.replace(/\s+/g,' ').slice(0,120),押せない:b.disabled||!!b.querySelector('button:disabled')})));
 let r=await row();if(!r.length)r='行が無い '+await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>[b.getAttributeNames().filter(n=>/^data/.test(n)).map(n=>n+'='+b.getAttribute(n)).join(' '),b.innerText.replace(/\s+/g,' ').slice(0,50)].join(' : ')).join('|').slice(0,300));
 console.log(C,'行',JSON.stringify(r));await shot('1room');
 if(process.env.DBL)await p.evaluate(()=>{window.__dbl=1;});const clicked=await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-assistant-life-room-do="beat"],[data-assistant-life-room-act="beat"],[data-assistant-life-roomview-act="beat"]')].filter(b=>b.getClientRects().length)[0];if(!b)return null;const t=b.tagName==='BUTTON'?b:b.querySelector('button')||b;t.click();if(window.__dbl){t.click();setTimeout(()=>t.click(),30);}return t.outerHTML.slice(0,120);});
 if(C==='late')await p.evaluate(()=>{void RHYTHM_BUDDY_STORE.update(st=>rhythmBuddyUseFree(st,rhythmBuddyDayKey(Date.now())));});
 await p.waitForTimeout(700);const dlg=()=>p.evaluate(()=>[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getClientRects().length).map(d=>d.innerText.replace(/\s+/g,' ').slice(0,160)).pop()||null);
 console.log(C,'押した',!!clicked,'確かめ',JSON.stringify(await dlg()),'家',await p.locator('[data-assistant-life-screen]').count());await shot('2ask');
 const ans=async w=>p.evaluate(w=>{const b=[...document.querySelectorAll('[role=dialog] button')].filter(b=>b.getClientRects().length&&b.innerText.trim()===w).pop();if(b){b.click();if(window.__dbl){b.click();setTimeout(()=>b.click(),20);}}return !!b;},w);
 if(C==='ticket')console.log('誘うを押した',await ans('誘う'));if(C==='cancel'){console.log('やめるを押した',await ans('やめる')||await ans('キャンセル'));}
 if(C==='cancel'||C==='none'){await p.waitForTimeout(2500);console.log(C,'終わり',JSON.stringify(a),'→',JSON.stringify(await snap()),'家',await p.locator('[data-assistant-life-screen]').count(),'部屋',await p.evaluate(()=>!!RHYTHM_MULTI.view()));}
 else{for(let k=0;k<40;k++){if(await p.evaluate(()=>{const v=RHYTHM_MULTI.view();return (v&&(v.myCpus||[]).length)||!!document.querySelector('[data-rhythm-buddy-sheet]');}))break;await p.waitForTimeout(400);}await p.waitForTimeout(500);
  console.log(C,'終わり',JSON.stringify(a),'→',JSON.stringify(await snap()),'呼んだ子',await p.evaluate(()=>((RHYTHM_MULTI.view()||{}).myCpus||[]).length),'呼ぶ窓',await p.locator('[data-rhythm-buddy-sheet]').count(),'使った知らせ',await p.evaluate(()=>document.querySelector('[data-rhythm-buddy-used]')?.innerText||null));await shot('3room');
  await p.waitForTimeout(6500);console.log(C,'6秒後の知らせ',await p.evaluate(()=>document.querySelector('[data-rhythm-buddy-used]')?.innerText||null));
  // 部屋を出たら返るか
  await p.evaluate(()=>{const v=RHYTHM_MULTI;(v.leave||v.close||(()=>{})).call(v);});await p.waitForTimeout(1800);console.log(C,'部屋を出た',JSON.stringify(await snap()));}
 console.log(C,'エラー',JSON.stringify([...new Set(errs)].slice(0,3)));await o.close();})().catch(e=>{console.log('NG',C,String(e).slice(0,500));process.exit(1);});
