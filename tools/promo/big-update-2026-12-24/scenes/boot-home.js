// 撮影の場面。PROMO_WORK=<作業のフォルダ(中の wt/ に、印を真にして組んだ版を置く)> を付けて回す
const D=__dirname+'/..',S=process.env.PROMO_WORK;const { open } = require(D+'/cap'),seed=require(D+'/seed');
(async()=>{const w=process.argv[2];
if(w==='boot'){const s=await open({root:S+'/wt/boot',out:S+'/bt',storage:seed.storage(),heroes:seed.heroes});await s.page.addInitScript(()=>{const j=new Date(Date.now()+9*3600e3);window.__capDate=((12-j.getUTCHours()+24)%24)*3600e3;});await s.page.goto(s.url,{waitUntil:'load'});await s.page.waitForFunction(()=>!!document.querySelector('.mhb-start'),null,{timeout:40000});await s.wait(2500);
 await s.film('door',11,{at:{5.52:()=>s.js(()=>{document.querySelector('.mhb-start').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1,isPrimary:true}));})}});await s.close();}
if(w==='home'){const s=await open({root:S+'/wt/beat',out:S+'/hm',storage:seed.storage(),heroes:seed.heroes});
 const h=Number(process.argv[3]);await s.page.addInitScript((x)=>{const jst=new Date(Date.now()+9*3600e3);window.__capDate=((x-jst.getUTCHours()+24)%24)*3600e3;},h);await s.boot();await s.dismissOverlays(8);await s.wait(1200);await s.film('home'+h,4);await s.close();}
process.exit(0)})().catch(e=>{console.log('ERR',e.stack.slice(0,500));process.exit(1)})
