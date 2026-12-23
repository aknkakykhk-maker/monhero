// 撮影の場面。PROMO_WORK=<作業のフォルダ(中の wt/ に、印を真にして組んだ版を置く)> を付けて回す
const D=__dirname+'/..',S=process.env.PROMO_WORK;const { open } = require(D+'/cap'),seed=require(D+'/seed');
(async()=>{const [w]=process.argv.slice(2);const s=await open({root:S+'/wt/b21',out:S+'/dy',heroes:seed.heroes,storage:seed.storage()});await s.boot();await s.dismissOverlays(8);
if(w==='news'){await s.clickText(/^(更新履歴|お知らせ)/);await s.wait(1800);await s.shot('news0');await s.film('news',2.5);}
else{const [name,steps]={floriel:['フロリエル',[[0,'ピンク'],[1,'紫'],[2,'黒'],[3,'赤'],[4,'黄'],[5,'空色']]],tiger:['ライガー',[[0,'赤'],[1,'黒'],[2,'黄'],[0,'白'],[1,'青']]],undine:['ウンディーネ',[[0,'ピンク'],[1,'紫'],[2,'黄'],[0,'赤']]]}[w];
await s.scenes['mb-master'].go(s);await s.wait(800);await s.clickText(new RegExp(name));await s.wait(1000);await s.clickText(/を染色$/);await s.wait(1500);
const at={};steps.forEach(([r,c],i)=>{at[.5+i*.6930]=async()=>s.js(([r,c])=>{const t=[...document.querySelectorAll('[data-dye-tabs] button')][r];if(t)t.click();return new Promise(k=>{window.__cap.rst(()=>{const b=[...document.querySelectorAll('[data-dye-sheet] button')].find(x=>(x.innerText||'').trim()===c||(x.getAttribute('aria-label')||'')===c);if(b)b.click();k(!!t+','+!!b);},30);});},[r,c]);});
await s.film(w,.5+steps.length*.693+1.2,{at});}
await s.close();process.exit(0)})().catch(e=>{console.log('ERR',e.stack.slice(0,400));process.exit(1)})
