'use strict';
// 第0章の同じ場面を止め、背景の位置だけをそのページ内で比べる。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.join(__dirname,'read.cjs');
let src=fs.readFileSync(file,'utf8');
const compare=async({page,W,H,fs,path,dir,errors,check})=>{
 const key='[data-story-bg="bq_inn_room"]';
 const built=!!process.env.BUILT;
 const css=built?'':fs.readFileSync(process.env.POSITION_CSS,'utf8');
 const script=await page.evaluate(()=>beatQuestLiveStoryOf('bq_ch1_ep1_prologue').script);
 const first=script.findIndex(l=>l.fxText?.startsWith('第0章'));
 const results=[];
 const root=page.locator('[data-event-story]');
 await root.waitFor({state:'visible',timeout:25000});
 const style=await page.addStyleTag({content:'/* position */'});
 const acc=async()=>{
  await page.evaluate(()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f))));
  return await page.evaluate(()=>{
   const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(t=>Math.round(t))};
   const bg=document.querySelector('[data-story-bg]'),p=getComputedStyle(bg,'::before');
   const sprites=[...document.querySelectorAll('[data-story-figures] [data-story-monster]')].map(el=>({name:el.dataset.storyMonster,box:box(el),img:box(el.querySelector('img')),visible:!!el.offsetWidth}));
   return {position:p.backgroundPosition,frame:[p.top,p.left,p.width,p.height],sprites,text:document.querySelector('[data-story-body]')?.innerText};
  });
 };
 for(let step=0;step<220;step++){
  await page.waitForTimeout(205);
  const id=Number(await root.getAttribute('data-story-step'))-first+1;
  if(id>46)break;
  const hold=Number(script[id-1+first]?.holdMs)||0;
  if(hold>0)await page.waitForTimeout(hold+45);
  if([32,33,34,35,36,37,39,46].includes(id)&&!results.some(e=>e.id===id)){
   await page.waitForTimeout(850);
   if(!(await page.locator(key).count()))throw Error('背景が違います '+id);
   const a=await acc();
   const take=[33,34,35,36,46].includes(id);
   const shot=label=>page.screenshot({animations:'disabled',path:path.join(dir,id+'-'+label+'.png')});
   if(take&&!built)await shot('before');
   await style.evaluate((el,css)=>{el.textContent=css},css);
   await page.waitForTimeout(240);const b=await acc();
   if(take)await shot(built?'built':'after');
   results.push({id,before:a,after:b});
   await style.evaluate(el=>{el.textContent=''});
  }
  await page.evaluate(()=>document.querySelector('[data-story-buttons] button:last-child').click());
 }
 fs.writeFileSync(path.join(dir,'positions.json'),JSON.stringify({W,H,built,results,errors},null,1)+'\n');
 console.log('調べた行',results.map(r=>r.id).join('・'));
 const active=W>H&&H>=351&&H<=520&&W/H>=1.6;
 check('8場面を同じ画面で比較',results.length===8&&results.every(r=>r.before.text===r.after.text&&JSON.stringify(r.before.frame)===JSON.stringify(r.after.frame)));
 if(built)check('ビルド後の位置は指定どおり',results.every(r=>r.before.position===(active?'50% 90%':'50% 42%')&&r.after.position===r.before.position));
 else check('対象の横画面だけ背景位置が変わる',results.every(r=>active?r.before.position!==r.after.position:r.before.position===r.after.position));
 check('実行時エラーがない',!errors.length);
};
const start=src.indexOf('const read=async'),end=src.indexOf('const out=path.resolve');
if(start<0||end<=start)throw Error('read.cjs を確認');
src=src.slice(0,start)+'const read='+compare.toString()+';\n'+src.slice(end);
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(src,file);
