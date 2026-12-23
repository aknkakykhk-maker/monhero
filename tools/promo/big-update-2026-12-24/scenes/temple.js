// 撮影の場面。PROMO_WORK=<作業のフォルダ(中の wt/ に、印を真にして組んだ版を置く)> を付けて回す
const D=__dirname+'/..',S=process.env.PROMO_WORK;const { open } = require(D+'/cap'),seed=require(D+'/seed');
(async()=>{const w=process.argv[2];const s=await open({root:S+'/wt/b21',out:S+'/ex',heroes:seed.heroes,storage:seed.storage()});
if(w==='life')await s.page.addInitScript((x)=>{const j=new Date(Date.now()+9*3600e3);window.__capDate=((x-j.getUTCHours()+24)%24)*3600e3;},Number(process.argv[3]));
await s.boot();await s.dismissOverlays(8);
if(w==='tem'){await s.click('[data-home-fac="temple"]');await s.wait(1200);await s.dismissOverlays(4);await s.clickText(/^魂格進化/);await s.wait(900);await s.dismissOverlays(4);await s.clickText(/エイキ/);await s.wait(1200);await s.shot('tem1');console.log(await s.js(()=>[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>(b.innerText||'').replace(/\s+/g,' ').slice(0,18)).join('|').slice(-300)));
 await s.film('soul',9,{at:{0.6:()=>s.js(()=>{const b=[...document.querySelectorAll('button')].filter(b=>!b.disabled&&/進化(する|させる)\s*$/.test(b.innerText||'')).pop();if(b)b.click();return !!b;})}});}
if(w==='life'){await s.scenes['life-top'].go(s);await s.dismissOverlays(5);await s.wait(800);await s.shot('life-h'+process.argv[3]);const inn=await s.js(()=>[...document.querySelectorAll('[data-assistant-life-room-in]')].map(e=>e.getAttribute('data-assistant-life-room-in')).filter(Boolean));console.log(process.argv[3],inn);
 for(const a of inn.slice(0,3)){await s.js((a)=>{const e=document.querySelector(`[data-assistant-life-room="${a}"]`);(e.matches('button')?e:e.querySelector('button')||e.closest('button')||e).click();},a);await s.wait(1400);await s.dismissOverlays(3);await s.shot('room-'+process.argv[3]+'-'+a);await s.clickText(/^(←\s*)?戻る|閉じる/);await s.wait(700);}}
await s.close();process.exit(0)})().catch(e=>{console.log('ERR',e.stack.slice(0,400));process.exit(1)})
