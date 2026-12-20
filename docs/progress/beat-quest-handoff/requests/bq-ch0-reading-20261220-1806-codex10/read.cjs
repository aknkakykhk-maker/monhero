'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.resolve(process.cwd(),'tools/mode/beat-quest-opening-check.js');
let src=fs.readFileSync(file,'utf8');
const read=async({page,W,H,fs,path,dir,errors,check})=>{
 const subset=await page.evaluate(()=>BEAT_QUEST_STORY_PROLOGUE);
 const all=await page.evaluate(()=>beatQuestLiveStoryOf('bq_ch1_ep1_prologue').script);
 const offset=all.findIndex(l=>l.fxText?.startsWith('第0章'));
 const idof=(i)=>i-offset+1;
 const pages=[];const warnings=[],issues=[];
 const norm=s=>String(s||'').replace(/[\s\u200b\u2060]+/g,'');
 const clean=(()=>{let fn=s=>norm(s).replace(/\{name\}/g,'検査ブリーダー');return fn})();
 const selected=[1,8,10,12,14,19,21,27,31,33,34,35,36,37,40,41,43,45,46,48,52,53,56,59,65];
 await page.waitForTimeout(900);
 for(let k=0;k<170;k++){
  await page.waitForTimeout(200);
  const row=await page.evaluate(()=>{
   const d=document.querySelector('[data-event-story]');if(!d)return null;
   const body=d.querySelector('[data-story-body]'),num=body?.querySelector('p:last-child');
   const R=n=>{const b=n.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(x=>Math.round(x*10)/10)};
   const textR=e=>{const r=new Range();r.selectNodeContents(e);return R(r)};
   const nlines=e=>{
    if(!e)return 0;
    // 複数行にまたがるインライン要素そのものの矩形を除き、文字だけを行別に数える。
    const tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),heights=[];
    while(tw.nextNode()){
     if(!tw.currentNode.textContent.trim())continue;
     const r=new Range();r.selectNodeContents(tw.currentNode);
     for(const b of r.getClientRects()){
       const y=b.top+b.height/2;
       if(b.width>0&&b.height>0&&!heights.some(t=>Math.abs(t-y)<6))heights.push(y);
     }
    }
    return heights.length;
   };
   const metric=e=>e?{box:R(e),ink:textR(e),text:e.innerText,clip:e.scrollHeight-e.clientHeight}:null;
   const r={step:+d.dataset.storyStep,active:d.hasAttribute('data-bq0-active'),title:d.querySelector('[data-story-body]>p:first-child')?.innerText,text:d.innerText};
   if(!r.active||!body)return r;
   const talk=d.querySelector('[data-story-line-box]>span:last-child'),prose=d.querySelector('[data-bq0-prose-text]');
   return {...r,lines:nlines(talk),sheet:getComputedStyle(d.querySelector('[data-story-sheet]')).padding,body:R(body),over:body.scrollHeight-body.clientHeight,scrollTop:body.scrollTop,number:metric(num),speaker:metric(d.querySelector('[data-story-speaker]')),talk:metric(talk),prose:metric(prose),line:metric(d.querySelector('[data-story-line-box]')),bar:metric(d.querySelector('[data-story-buttons]')),caption:metric(body.firstElementChild),bad:[...d.querySelectorAll('img')].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.alt)};
  });
  if(!row)throw Error('reader closed');
  const id=idof(row.step);
  if(id>subset.length){if(id>subset.length+2||row.text.includes('起きて')){console.log('next chapter',row.step,row.text.slice(-80));break}}
  if(row.active&&!pages.some(a=>a.id===id&&a.text===row.text)){
   row.id=id;row.page=pages.length+1;
   const body=row.body;
   if(row.number&&row.number.box[2]){
    row.cut=Number((row.number.ink[3]-body[3]).toFixed(1));
    if(row.cut>0)warnings.push([id,row.page,row.cut]);
   }
   for(const key of ['talk','prose']){
    const item=row[key];if(!item?.box[2])continue;
    const p=item.ink,outer=key==='talk'&&row.line?row.line.box:body;
    if(p[0]<outer[0]-1||p[2]>outer[2]+1||p[1]<outer[1]-1||p[3]>Math.min(outer[3],body[3])+1)issues.push([id,key,p,outer]);
   }
   if(row.lines>3)issues.push([id,'lines',row.lines]);
   if(row.bad?.length)issues.push([id,'img',row.bad]);
   if(row.bar&&row.bar.box[3]>H+1)issues.push([id,'buttons']);
   pages.push(row);
   if((row.cut>0||[10,12,21,33,34,53,65].includes(id)||process.env.ALL_SHOTS&&selected.includes(id))&&process.env.PHOTOS){
     await page.waitForTimeout(300);await page.screenshot({animations:'disabled',path:path.join(dir,id+'-'+row.page+'.png')});
   }
  }
  await page.evaluate(()=>document.querySelector('[data-story-buttons] button:last-child')?.click());
 }
 for(const [i,row] of subset.entries()){
  const pp=pages.filter(p=>p.id===i+1);
  if(!pp.length)issues.push([i+1,'missing']);
  if(row.t&&norm(pp.map(p=>p.talk?.text).join(''))!==clean(row.t))issues.push([i+1,'line',row.t]);
  if(row.fxText&&!row.bandBig&&!norm(pp.map(p=>p.text).join('')).includes(clean(row.fxText)))issues.push([i+1,'narration',row.fxText]);
 }
 const splits=pages.filter(p=>pages.some(q=>q.id===p.id&&q.page!==p.page)).map(p=>[p.id,p.talk?.text]);
 fs.writeFileSync(path.join(dir,'reader.json'),JSON.stringify({W,H,offset,rows:subset.length,issues,errors,warnings,splits,pages},null,1)+'\n');
 console.log('pages',pages.length,'warnings',warnings.length,'issues',issues.length,'splits',splits.length,'errors',errors.length,JSON.stringify(issues.slice(0,2)).slice(0,260));
 if(process.env.EXPECT_FIT)check('見える番号が欠けず本文枠をスクロールせず読める',warnings.length===0&&pages.every(a=>a.over===0));
 check('65行の第0章を通読',subset.length===65&&issues.length===0&&errors.length===0);
};
const out=path.resolve(process.env.OUT||__dirname,process.env.SHOT_W||'390');fs.mkdirSync(out,{recursive:true});
const data=process.env.SCRIPT&&path.resolve(process.env.SCRIPT);
src=src.replace('const PORT = 8973;', 'const PORT = '+(+process.env.PORT||10500+Number(process.env.SHOT_W||390))+';')
 .replace("require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))","require('playwright')")
 .replace(/const browser = await chromium.launch\([^\n]+/, "const browser = await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost']});");
const i=src.indexOf('    // 閉じて開き直す'),j=src.indexOf('  } finally { await browser.close()');
if(i<0||j<i)throw Error('source changed');
const direct=!!process.env.DIRECT,pre=direct?src.indexOf('    await toQuest();'):i;
if(pre<0)throw Error('navigation changed');
src=src.slice(0,pre)+(direct?"    await page.evaluate(()=>window.mhBeatQuestPlayStory('bq_ch1_ep1_prologue'));\n":"")+'    await ('+read.toString()+')({page,W,H,fs,path,dir:'+JSON.stringify(out)+',errors,check});\n'+src.slice(j);
let init="    await page.route(/^https?:\\/\\/(?!localhost:|127\\.0\\.0\\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));\n";
if(process.env.SCRIPT)init+="    await page.route('**/data/assistants.js*',r=>r.fulfill({contentType:'text/javascript',path:"+JSON.stringify(data)+"}));\n";
src=src.replace('    await page.goto(',init+'    await page.goto(');
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
