// 撮影の場面: 染色を決めた時の演出。PROMO_WORK=<作業のフォルダ> node dye-done.js floriel|tiger
const D=__dirname+'/..',S=process.env.PROMO_WORK;const { open } = require(D+'/cap'),seed=require(D+'/seed');
(async()=>{const [w]=process.argv.slice(2);const s=await open({root:S+'/wt/dyd',out:S+'/dd',heroes:seed.heroes,storage:seed.storage()});await s.boot();await s.dismissOverlays(8);
const [name,steps]={floriel:['フロリエル',[[0,'ピンク'],[1,'紫'],[2,'黒'],[3,'赤'],[4,'黄']]],tiger:['ライガー',[[0,'白'],[1,'青'],[2,'黄']]]}[w];
await s.scenes['mb-master'].go(s);await s.wait(800);await s.clickText(new RegExp(name));await s.wait(1000);await s.clickText(/を染色$/);await s.wait(1500);
for(const [r,c] of steps){await s.js((r)=>document.querySelectorAll('[data-dye-tabs] button')[r].click(),r);await s.wait(150);await s.js((c)=>[...document.querySelectorAll('[data-dye-sheet] button')].find(x=>(x.innerText||'').trim()===c||x.getAttribute('aria-label')===c).click(),c);await s.wait(250);}
await s.film(w,3.6,{at:{.1:()=>s.clickText(/^この色に染める$/)}});await s.close();process.exit(0)})().catch(e=>{console.log('ERR',e.stack.slice(0,400));process.exit(1)})
