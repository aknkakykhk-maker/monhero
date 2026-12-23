// 撮影の場面: 同じ1体を、続けて6色に染める(前の色 → 次の色へ、決まった時の演出でつながる)。PROMO_WORK=<作業のフォルダ> node dye-cycle.js   → dc/c0 … dc/c5
const D=__dirname+'/..',S=process.env.PROMO_WORK;const { open } = require(D+'/cap'),seed=require(D+'/seed');
// 部位の順: 髪・翼と耳・長い裾・ドレスの表地
const SET=[['ピンク','薄ピンク','ピンク','白'],['黒','紫','黒','紫'],['赤','橙','赤','黒'],['空色','青','青','白'],['黄緑','緑','緑','薄黄'],['白','黄','黄','黒']];
(async()=>{const s=await open({root:S+'/wt/dyd',out:S+'/dc',heroes:seed.heroes,storage:seed.storage()});await s.boot();await s.dismissOverlays(8);await s.scenes['mb-master'].go(s);await s.wait(800);await s.clickText(/フロリエル/);await s.wait(1000);
for(let n=0;n<SET.length;n++){for(let i=0;i<20&&!(await s.js(()=>!!document.querySelector('[data-dye-sheet]')));i++){await s.clickText(/を染色$/);await s.wait(400);}
for(let r=0;r<4;r++){await s.js((r)=>document.querySelectorAll('[data-dye-tabs] button')[r].click(),r);await s.wait(150);const ok=await s.js((c)=>{const b=[...document.querySelectorAll('[data-dye-sheet] button')].find(x=>(x.innerText||'').trim()===c||x.getAttribute('aria-label')===c);if(b)b.click();return !!b;},SET[n][r]);if(!ok)console.log('色が無い',SET[n][r]);await s.wait(200);}
await s.film('c'+n,n===5?3.2:1.6,{at:{.1:()=>s.clickText(/^この色に染める$/)}});await s.wait(2600);await s.js(()=>{const b=[...document.querySelectorAll('button')].filter(x=>(x.innerText||'').trim()==='閉じる');b[b.length-1].click();});await s.wait(900);}
await s.close();process.exit(0)})().catch(e=>{console.log('ERR',e.stack.slice(0,400));process.exit(1)})
