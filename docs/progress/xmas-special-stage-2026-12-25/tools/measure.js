// node measure.js W H 話,話 : 全段落で、人とうさぎの大きさがそろい、話者の顔が画面の中にあるか
const [W,H,E]=process.argv.slice(2);const {book}=require('./flow.js');
(async()=>{const a=await require('./lib').open({W:+W,H:+H});const size={},ng=[];let k=0;
for(const n of E.split(',').map(Number))for(let i=0;i<book[n-1][1].length;i++){
 await a.page.evaluate(([n,i])=>window.__xj(n,i),[n,i]);
 const d=await a.page.evaluate(async()=>{const im=()=>[...document.querySelectorAll('.fl-stage img')];const t=performance.now();while(performance.now()-t<5000&&im().some(x=>!x.complete||!x.naturalWidth))await new Promise(r=>setTimeout(r,8));await new Promise(r=>requestAnimationFrame(r));
  const box=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.width,b.height]};const p=document.querySelector('.fl-paper').getBoundingClientRect();
  return {bad:im().filter(x=>!x.naturalWidth).map(x=>x.src),paper:[p.left,p.top,p.right,p.bottom],tag:document.querySelector('.fl-paper b')?.textContent||'',fig:[...document.querySelectorAll('.fl-figure')].map(e=>({id:e.dataset.person||e.dataset.xmasGuest||(e.classList.contains('fl-pet')?'rabbit':'grown'),b:box(e),x:+getComputedStyle(e).getPropertyValue('--cx'),foot:+getComputedStyle(e).getPropertyValue('--foot'),quiet:!!e.dataset.quiet,z:+e.style.zIndex,src:e.querySelector('img')?.src.split('/').pop().split('?')[0]}))}});
 k++;const at=n+'-'+i;if(d.bad.length)ng.push(at+' 絵が無い '+d.bad);if(d.paper[2]>W+.5||d.paper[3]>+H+.5||d.paper[1]<40)ng.push(at+' 窓 '+d.paper.map(Math.round));
 for(const f of d.fig){const key=f.id+'|'+f.src;const h=Math.round(f.b[3]);(size[key]=size[key]||{})[h]=(size[key][h]||0)+1;
  const ex=f.b[0]+f.b[2]*f.x,ey=f.b[1]+f.b[3]*(1-f.foot);
  if(d.fig&&document0(f.id)&&f.id!=='dra'&&(ex<8||ex>W-8||ey<44||ey>d.paper[1]))ng.push(at+' '+f.id+' 目が外 '+[ex,ey].map(Math.round));}
 const sp=d.fig.filter(f=>document0(f.id));const lit=sp.filter(f=>!f.quiet);if(d.tag&&sp.some(f=>f.quiet)&&lit.length!==1)ng.push(at+' 話者の明るさ');}
function document0(id){return ['mua','momosuke','atsu','kiki','kyuko','sorashido','erubin','dra','hakase'].includes(id)}
const vary=Object.entries(size).filter(([,h])=>Object.keys(h).length>1);
console.log(W+'x'+H,E,k+'段落','NG',ng.length,ng.slice(0,12).join(' / '),'| 大きさが2つ以上:',vary.map(([a,h])=>a+JSON.stringify(h)).join(' ').slice(0,700),'エラー',a.errors.slice(0,2));await a.close();})().catch(e=>{console.log(String(e).slice(0,400));process.exit(1)});
