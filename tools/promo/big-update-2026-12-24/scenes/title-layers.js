// タイトル画面の部品を分けて撮る(石の台だけ・円盤石まで・全部)。PROMO_WORK=<作業のフォルダ> node title-layers.js → tl/{slab,coin,all}.png
const D=__dirname+'/..',S=process.env.PROMO_WORK;const { open } = require(D+'/cap'),seed=require(D+'/seed');
(async()=>{const s=await open({root:S+'/wt/boot',out:S+'/tl',storage:seed.storage(),heroes:seed.heroes});await s.page.goto(s.url,{waitUntil:'load'});await s.page.waitForFunction(()=>!!document.querySelector('.mhb-start'),null,{timeout:40000});await s.wait(2500);
const hide=(c)=>s.js((c)=>{let e=document.getElementById('zz');if(!e){e=document.createElement('style');e.id='zz';document.head.append(e);}e.textContent=c+'[data-atsutool-entry],.bd-ver{visibility:hidden!important}';},c);
for(const [n,c] of [['all',''],['slab','.bd-seat,.bd-seat *,.bd-ring,.bd-ring *,.bd-disc,.bd-disc *,.bd-btn,.bd-btn *,.bd-start{visibility:hidden!important}'],['coin','.bd-btn,.bd-btn *,.bd-start{visibility:hidden!important}']]){await hide(c);await s.wait(300);await s.page.screenshot({path:S+'/tl/'+n+'.png',scale:'device'});}
await s.close();process.exit(0)})().catch(e=>{console.log('ERR',e.stack.slice(0,300));process.exit(1)})
