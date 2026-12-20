'use strict';
// 元の地図検査と同じ「散らばる」「カード部屋に大勢」で枠と字と押せる範囲を実測。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve('tools/assistant/assistant-life-map-check.js');
let src=fs.readFileSync(file,'utf8');
const edit=(from,to)=>{assert.equal(src.split(from).length,2,from);src=src.replace(from,to)};
if(process.env.MAP_PORT)edit('PORT = 9247;', 'PORT = '+Number(process.env.MAP_PORT)+';');
function exact(){
 const stage=document.querySelector('[data-assistant-life-map]');
 const tag=k=>stage.querySelector('[data-assistant-life-map-place="'+k+'"]');
 const draw=k=>{
   const e=tag(k),t=e.querySelector(':scope > span')||e;
   const range=document.createRange();range.selectNodeContents(t);
   const snap=r=>({x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height});
   const button=snap(e.getBoundingClientRect()),frame=snap(t.getBoundingClientRect()),letters=snap(range.getBoundingClientRect());
   const mid=document.elementFromPoint(frame.x+frame.w/2,frame.y+frame.h/2);
   const targets=[...t.querySelectorAll('*')].filter(x=>x.children.length===0&&x.textContent).map(x=>{const range=document.createRange();range.selectNodeContents(x);return {text:x.innerText,rect:snap(range.getBoundingClientRect())}});
   return {k,button,frame,letters,targets,mid:e.contains(mid),label:e.innerText,css:[e.style.left,e.style.top],cut:t.scrollWidth>t.clientWidth+1};
 };
 const market=draw('market'),clinic=draw('clinic');
 const overlap=k=>{const a=market[k],b=clinic[k];return [Math.min(a.right,b.right)-Math.max(a.x,b.x),Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)]};
 return {w:innerWidth,h:innerHeight,market,clinic,overlap:overlap('frame'),text:overlap('letters'),ui:localStorage.getItem('mh_assistant_life_ui_v2')};
}
edit("    const page = await browser.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1 });",
     "    const page = await browser.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1,hasTouch:true,isMobile:true, locale:'ja-JP',timezoneId:'Asia/Tokyo' });\n"+
     String.raw`    await page.route(/^https?:\/\/(?!localhost:|127\.0\.0\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));`);
const mark='      // ⑤ 重ならない・収まる・町の札は建物の近く・いない場所は薄い・名札が切れない';
edit(mark,'      const diag=await page.evaluate('+exact.toString()+');\n'+String.raw`      if(process.env.LIFE_SHOT_DIR)fs.writeFileSync(path.join(process.env.LIFE_SHOT_DIR,v.id+'-'+mixName+'.json'),JSON.stringify(diag,null,1)+'\n');
      console.log('枠と字',M,diag.overlap,diag.text,diag.market.mid,diag.clinic.mid);
      for(const place of ['market','clinic']){
        await page.locator('[data-assistant-life-map-place="'+place+'"]').tap({timeout:6000});
        await page.locator('[data-assistant-life-map-sheet="'+place+'"]').waitFor({timeout:6000});
        await page.locator('[data-assistant-life-map-sheet] [data-assistant-life-map-sheet-close]').tap({timeout:6000});
        await page.waitForTimeout(300);
      }
`+mark);
if(process.env.MODERN){
 edit("    await page.addInitScript(seed,", "    await page.addInitScript(()=>{window.__mhLifeUiNoSeed=true;window.__mhKeepRoomFold=true});\n    await page.addInitScript(seed,");
 // 新UIの地図は、「家へ」に代わってタブと「戻る」がある。旧UIの検査と分けて記録する。
 const a=src.indexOf('      const faces = await homeFaces(page);'),b=src.indexOf('      if (process.env.LIFE_SHOT_DIR)',a);
 const end=src.indexOf('      // ⑤ 重ならない・収まる・町の札は建物の近く・いない場所は薄い・名札が切れない',b);
 const finish=src.indexOf('    await page.close();',end);
 assert(a>0&&a<b&&b<end&&end<finish);
 src=src.slice(0,a)+'      await openMap(page);\n'+src.slice(b,end)+'    }\n'+src.slice(finish);
}
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
