'use strict';
// Starting from the repository's replay fixture, open all six changed episodes in one context.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),Module=require('node:module');
const file=path.resolve('tools/mode/beat-quest-story-browser-check.js');
let src=fs.readFileSync(file,'utf8');
const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b)};
function metric(){
 const d=document.querySelector('[data-event-story]');
 if(!d)return null;
 const rect=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(x=>Math.round(x*10)/10)};
 const seen=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
 const measure=(el,limit=el)=>{
  if(!seen(el)||!el.innerText.trim())return null;
  const r=document.createRange();r.selectNodeContents(el);const ink=rect(r),box=rect(limit);
  return {box,ink,text:el.innerText,font:parseFloat(getComputedStyle(el).fontSize),inside:ink[0]>=Math.max(0,box[0])-1.1&&ink[1]>=Math.max(0,box[1])-1.1&&ink[2]<=Math.min(box[2],innerWidth)+1.1&&ink[3]<=Math.min(box[3],innerHeight)+1.1};
 };
 const q=s=>d.querySelector(s),body=q('[data-story-body]'),btn=q('[data-story-buttons] button:last-child'),box=q('[data-story-line-box]');
 const item=btn?.getBoundingClientRect(),hit=!!(item&&btn.contains(document.elementFromPoint(item.x+item.width/2,item.y+item.height/2)));
 return {id:d.dataset.eventStory,step:+d.dataset.storyStep,memory:d.hasAttribute('data-story-memory'),opening:d.hasAttribute('data-story-opening'),last:!!d.querySelector('[data-story-ending]'),
  body:body?rect(body):null,label:q('[data-story-body]>p:last-child')?.innerText,buttons:btn?rect(btn):null,hit,button:btn?.innerText,stage:measure(q('[data-story-banner]')),speaker:q('[data-story-speaker]')?.dataset.storySpeaker,
  line:measure(q('[data-story-line-box]:not([data-story-idle])>span:last-child'),box),prose:measure(q('[data-bq0-prose-text]')),
  raw:(/\{[a-zA-Z_]+\}|<あなた>/.exec(d.innerText || '')||[])[0]||'',
  bad:[...d.querySelectorAll('img')].filter(im=>seen(im)&&im.complete&&!im.naturalWidth).map(im=>im.getAttribute('src')?.slice(-120)),wide:document.documentElement.scrollWidth>innerWidth+1};
}
async function walk({page,fs,path,epis,openEpisode,closeAll,setChapter,check,errors,W,H,dir,report,metric}){
 const assert=require('node:assert/strict');
 const out={w:W,h:H,episodes:[],errors,issues:[]};
 const save=()=>fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(out,null,1)+'\n');
 const norm=s=>String(s||'').replace(/[\u200b\u2060\ufeff\s]+/g,'').normalize('NFC');
 const ok=(cond,why,detail)=>{if(!cond){out.issues.push({why,detail});console.log('NG:',why,JSON.stringify(detail).slice(0,140))}};
 const wait=ms=>page.waitForTimeout(ms);
 try{
   for(const row of epis){
     const {chapter,episode,global,id,memories,cues}=row;
     setChapter(chapter);
     const script=await page.evaluate(n=>beatQuestStoryScript(n),global);
     assert.equal(script.length,row.after);
     const active=await openEpisode(episode);
     if(!active.ok)throw Error(id+' 回想の一覧から開けない '+JSON.stringify(active));
     ok(active.n===10,id+' 一覧',active.n);
     const rec={chapter,episode,id,length:script.length,pages:[],memory:0};out.episodes.push(rec);
     await wait(700);
     let prev='',repeats=0;
     for(let i=0;i<500;i++){
       const rs=await page.evaluate(metric);
       if(!rs)break;
       if(rs.opening){
         await page.locator('[data-story-opening-card]').first().dispatchEvent('click',{timeout:1600}).catch(async()=>page.evaluate(()=>document.querySelector('[data-story-sheet]')?.click()));
         await wait(240);continue;
       }
       if(rs.last||(!rs.button&&rec.pages.some(t=>t.step===script.length-1))){
          if(rs.last)await page.locator('[data-story-ending]').first().tap({timeout:2200}).catch(()=>{});
          await wait(340);continue;
       }
       const key=[rs.step,rs.label,rs.button].join('/');
       if(key===prev){if(++repeats>16)throw Error(id+' stopped '+key);await wait(150);}
       else{
         prev=key;repeats=0;
         const important=rs.memory||cues.includes(rs.step)||memories.includes(rs.step-1)||memories.includes(rs.step+1);
         if(important)await wait(295);
         await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('[data-event-story] img')].filter(im=>im.offsetWidth).map(im=>im.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
         const x=await page.evaluate(metric);
         if(!x||x.opening)continue;
         if(x.memory)rec.memory++;
         const pno=rec.pages.length+1;
         rec.pages.push(x);
         const tag=id+' p'+pno;
         ok(x.id===id&&!!script[x.step],tag+' 話と行番号',[x.id,x.step]);
         ok(x.memory===!!script[x.step]?.memory,tag+' 回想の色調',x.step);
         ok(x.buttons&&x.buttons[1]>=-1&&x.buttons[3]<=H+1&&x.buttons[2]<=W+1&&x.hit,tag+' 次または閉じる',[x.buttons,x.hit,x.button]);
         ok(!x.wide&&!x.raw&&!x.bad.length,tag+' 画像・横幅・置き換え',[x.bad,x.wide,x.raw]);
         if(important){
           for(const part of ['line','prose','stage']){
             if(x[part])ok(x[part].inside,tag+' '+part,x[part]);
           }
           if(x.memory||cues.includes(x.step))await page.screenshot({path:path.join(dir,id+'-'+pno+'.png')});
         }
       }
       if(!repeats&&Number(script[rs.step]?.holdMs)>0)await wait(Number(script[rs.step].holdMs)+60);
       if(rs.button)await page.locator('[data-event-story] [data-story-buttons] button:last-child').tap({timeout:5200});
       else await page.evaluate(()=>document.querySelector('[data-story-sheet]')?.click());
       await wait(130);
     }
     const visible=new Set(rec.pages.map(x=>x.step));
     ok(visible.size===script.length,id+' 全行',[visible.size,script.length]);
     const nums=rec.pages.map(x=>(x.label||'').match(/(\d+)\s*\/\s*(\d+)/));
     ok(nums.every((m,i)=>m&&+m[1]===i+1&&+m[2]===rec.pages.length),id+' 全頁の順番',rec.pages.map(x=>x.label));
     for(const j of memories){
       const same=rec.pages.filter(x=>x.step===j);
       const line=script[j];
       const whole=field=>[...new Set(same.map(x=>x[field]?.text||''))].join('');
       const text=norm(whole('stage')+whole('prose')+whole('line'));
       for(const k of ['fxText','t'])if(line[k])ok(text.includes(norm(line[k])),id+' '+j+' '+k,[line[k],text]);
     }
     if(await page.locator('[data-event-story]').count())throw Error(id+' 閉じられない');
     await wait(300);await closeAll();
     await page.evaluate(()=>{for(const s of ['[data-event-replay-back]','[data-event-replay-genre-back]'])document.querySelector(s)?.click()});
     await page.keyboard.press('Escape');await wait(300);
     console.log(id,rec.pages.length,'pages',rec.memory,'memories',out.issues.length,'issues');save();
   }
   ok(!errors.length,'例外',errors);out.complete=true;
 }catch(e){out.stopped=e.stack?.slice(0,640)||String(e);console.log('ERR',out.stopped);await page.screenshot({path:path.join(dir,'stop.png')}).catch(()=>{})}
 finally{save()}
 check(W+'x'+H+' 回想から6話',out.complete&&out.episodes.length===epis.length&&out.issues.length===0,out.issues.length);
}
replace('const PORT = 8961;', 'const PORT = '+Number(process.env.MEMORY_PORT||18361)+';');
replace("s.listen(PORT, () => r(s))","s.listen(PORT, '127.0.0.1', () => r(s))");
replace('http://localhost:', 'http://127.0.0.1:');
replace('const CHN = Number(process.env.BQ_CH) || 1;', 'let CHN = 1;');
replace('const IDS = EPS.map((n) => `bq_ch${CHN}_ep${n}`);', "const IDS = Array.from({length:6},(_,i)=>EPS.map(n=>'bq_ch'+(i+1)+'_ep'+n)).flat();");
replace('    const page = await ctx.newPage();',String.raw`    const page = await ctx.newPage();
    await page.route(/^https?:\/\/(?!localhost:|127\.0\.0\.1:)/,route=>route.fulfill({contentType:'application/json',body:'[]'}));
    const guide=page.locator('[data-xmas-special-home-guide]');
    await page.addLocatorHandler(guide,async()=>guide.getByRole('button',{name:'閉じる',exact:true}).click());
`);
const from=src.indexOf('    const stateOf = () => page.evaluate('),to=src.indexOf("    check('画面のエラーが無い'",from);
assert(from>0&&to>from);
const data=JSON.parse(fs.readFileSync(process.env.REPORT,'utf8')).changed;
src=src.slice(0,from)+'    await ('+walk.toString()+')({page,fs,path,epis:'+JSON.stringify(data)+',openEpisode,closeAll,setChapter:v=>{CHN=v},check,errors,W,H,dir:SHOT_DIR,metric:'+metric.toString()+'});\n'+src.slice(to);
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
