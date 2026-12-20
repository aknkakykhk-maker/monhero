'use strict';
const {browser,boot,ids}=require('./common.cjs');
const path=require('node:path'),fs=require('node:fs');
// 掲示板を複製し、8人×31種×好みの変化4種類を同じフォントと部屋で測定。ゲーム内の文章と日記はそのまま。
async function sample({ids,phase}){
 const b=document.querySelector('[data-assistant-life-board]'),parent=b.parentElement;
 const frame=b.closest('.mhl-house'),item=b.querySelector('[data-assistant-life-board-item]'),title=b.querySelector('b');
 const who=ids.map(assistantLifeName),mons=amtAllMons().map(amtMonName);
 const all=[];
 for(const name of who)for(const mon of mons){
  all.push([name+'が',mon+'を','好きになってきたみたい'],[name+'は',mon+'が','苦手になってきたみたい'],[name+'は',mon+'が','前ほど苦手じゃ','なくなってきたみたい'],[name+'は',mon+'に','前ほど夢中じゃ','なくなったみたい']);
 }
 const offsetWidth=parseFloat(b.style.width);
 const house=frame.getBoundingClientRect().width+2;
 const rect=e=>e.getBoundingClientRect();
 const distance=(el,ref)=>rect(ref).left-rect(el).right;
 const door=parent.querySelector('.mhl-door'),nameTag=parent.querySelector('[data-assistant-life-living-name]');
 const render=(button,words)=>{
   const h=button.querySelector('b'),p=button.querySelector('p');
   if(phase!=='base'&&phase!=='installed')button.style.width=(Math.min(280,Math.max(offsetWidth,Math.min(170,house*.56))))+'px';
   const three=phase==='third';
   if(three){
     Object.assign(button.style,{top:'0px',bottom:'0px',padding:'1px 3px'});
     Object.assign(h.style,{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'1px',lineHeight:'13px',whiteSpace:'nowrap'});
     h.replaceChildren('📌 今日あったこと',Object.assign(document.createElement('span'),{textContent:'19:22 ›'}));
     Object.assign(p.style,{marginTop:'1px',lineHeight:'12.5px',padding:'1px 2px',webkitLineClamp:'3'});
   }
   p.replaceChildren();
   ((three||phase==='installed')?words:['19:22',...words]).forEach((word,i)=>{
      const span=document.createElement('span');span.className='whitespace-nowrap';span.dataset.assistantLifeChunk='';span.textContent=word;
      if(i)p.append(' ');p.append(span);
   });
 };
 const metrics=el=>{
   const p=el.querySelector('p'),h=el.querySelector('b'),pr=rect(p),br=rect(el),hr=rect(h);
   const r=document.createRange();r.selectNodeContents(p);
   const tr=r.getBoundingClientRect();
   const full=tr.left>=pr.left-1&&tr.right<=pr.right+1&&tr.bottom<=pr.bottom+1&&tr.top>=pr.top-1&&p.scrollWidth<=p.clientWidth+1&&p.scrollHeight<=p.clientHeight+1&&pr.bottom<=br.bottom+1&&pr.right<=br.right+1&&pr.left>=br.left-1;
   const header=h.clientWidth+1>=h.scrollWidth&&hr.bottom<=pr.top+1&&hr.height<20&&hr.left>=br.left&&hr.right<=br.right+1;
   const gap=Math.min(distance(el,door),distance(el,nameTag));
   return {full,header,gap,box:[br.width,br.height],p:[pr.width,pr.height,p.scrollWidth,p.scrollHeight],title:[hr.width,hr.height,h.scrollWidth],font:getComputedStyle(p).fontSize,spill:[tr.bottom-pr.bottom,tr.top-pr.top,tr.right-pr.right,pr.bottom-br.bottom],lines:new Set([...p.children].map(t=>rect(t).top)).size};
 };
 const result={w:innerWidth,h:innerHeight,house,phase,original:offsetWidth,who:who.length,species:mons.length,n:all.length,full:0,header:0,clear:0,ok:0,bad:[],first:null,types:[0,0,0,0]};
 const cells=[];
 try{
   for(let i=0;i<all.length;i++){
    const el=b.cloneNode(true);el.removeAttribute('data-assistant-life-board');el.style.visibility='hidden';el.style.pointerEvents='none';el.tabIndex=-1;
    render(el,all[i]);parent.appendChild(el);cells.push(el);
   }
   await document.fonts.ready;
   cells.forEach((el,i)=>{
      const m=metrics(el);if(!i)result.first=m;
      if(m.full)result.full++;if(m.header)result.header++;if(m.gap>=1)result.clear++;
      if(m.full&&m.header&&m.gap>=1){result.ok++;result.types[i%4]++}
      else if(result.bad.length<4)result.bad.push({text:all[i].join(' '),m});
   });
 }finally{cells.forEach(el=>el.remove())}
 if(phase==='third'){
   const el=b.cloneNode(true);
   render(el,['ソラシドは','スネグーラチカが','前ほど苦手じゃ','なくなってきたみたい']);
   el.dataset.dryPreview='yes';el.removeAttribute('data-assistant-life-board');el.style.zIndex='2';parent.appendChild(el);
   result.preview=metrics(el);
 }
 return result;
}
async function run(b,w,h){
 const s=await boot(b,{w,h,out:path.resolve(process.env.OUT||__dirname,'fit-'+w+'x'+h)});
 const {p,log,wait,start,save,close,tap,snapshot}=s;
 try{
  await start();await wait('[data-assistant-life-board]');
  await p.evaluate(()=>assistantLifeDiaryAdd('ソラシドは スネグーラチカが 前ほど苦手じゃ なくなってきたみたい',['sorashido'],{kind:'note',now:Date.parse('2026-12-20T19:22:00+09:00')}));
  await wait('[data-assistant-life-board-item]');
  await p.locator('[data-assistant-life-board]').scrollIntoViewIfNeeded();await snapshot('real');
  log.matrix=[];
  if(process.env.INSTALLED){
    const flag=await p.locator('[data-assistant-life-board]').getAttribute('data-assistant-life-board-note');
    if(flag!=='1')throw Error('試作の掲示板が無い');
  }
  for(let phase of (process.env.INSTALLED?['installed']:['base','wide','third'])){
     const result=await p.evaluate(sample,{ids,phase});log.matrix.push(result);
     console.log(phase,w,h,result.house,result.first.box,result.ok,result.n,result.header,result.full,result.types.join(','));save();
  }
  if(process.env.INSTALLED&&log.matrix.some(m=>m.ok!==m.n))throw Error('全組み合わせを読めない');
  if(!process.env.INSTALLED)await snapshot('layout-only');
  await p.evaluate(()=>document.querySelector('[data-dry-preview]')?.remove());
  log.complete=true;
 }catch(e){log.failed=e.stack?.slice(0,580);console.log('ERR',w,h,log.failed.slice(0,260));await snapshot('stop').catch(()=>{});}
 finally{save();await close()}
 if(!log.complete||log.errors.length||log.responses.length)process.exitCode=1;
}
(async()=>{const b=await browser();try{for(let v of (process.env.VIEWS||'320x568,390x844,844x390').split(','))await run(b,...v.split('x').map(Number))}finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
