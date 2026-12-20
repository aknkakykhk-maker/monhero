'use strict';
// HOME の助手と期間限定のボスの重なり。ボスの描画領域と透明部分を区別して記録する。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve('tools/assistant/assistant-life-home-layout-check.js');
let src=fs.readFileSync(file,'utf8');
function bounds(){
 const bubble=document.querySelector('.mh-home-assistant'),text=document.querySelector('.mh-home-assistant [data-bubble-text]'),img=document.querySelector('img.mh-home-raid-jack-img');
 if(!bubble||!img)return {bubble:!!bubble,img:!!img};
 const info=r=>[r.left,r.top,r.width,r.height].map(v=>+v.toFixed(2));
 const base=bubble.getBoundingClientRect(),boss=img.getBoundingClientRect();
 const canvas=document.createElement('canvas');
 const iw=canvas.width=img.naturalWidth,ih=canvas.height=img.naturalHeight;
 const cx=canvas.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0);
 const data=cx.getImageData(0,0,iw,ih).data;
 const box=r=>{
   const x=Math.max(r.left,boss.left),y=Math.max(r.top,boss.top),w=Math.min(r.right,boss.right)-x,h=Math.min(r.bottom,boss.bottom)-y;
   let n=0,opaque=0,some=0;
   for(let a=0;a<w;a++)for(let b=0;b<h;b++){
    const i=Math.floor((x+a-boss.left)*iw/boss.width),j=Math.floor((y+b-boss.top)*ih/boss.height);
    const alpha=data[4*(j*iw+i)+3];n++;if(alpha>220)opaque++;if(alpha>12)some++;
   }
   return {box:info(r),width:+w.toFixed(2),height:+h.toFixed(2),pixels:n,opaque,some};
 };
 const words=text&&document.createRange();if(words)words.selectNodeContents(text);
 const bubbles=[...bubble.querySelectorAll('*')].filter(e=>e.offsetWidth&&e.offsetHeight&&e.offsetParent).map(e=>({name:e.tagName+' '+String(e.className).slice(0,65),...box(e.getBoundingClientRect())}));
 return {event:img.dataset.homeRaidBoss,src:img.getAttribute('src'),image:info(boss),heading:box(base),text:words&&box(words.getBoundingClientRect()),bubbles};
}
const dir=path.resolve(process.env.OUT||__dirname);fs.mkdirSync(dir,{recursive:true});
const edit=(from,to)=>{assert.equal(src.split(from).length,2,from);src=src.replace(from,to)};
edit("    await eachPage(VIEWS, async (v) => {","    await eachPage(VIEWS.filter(v=>!process.env.HOME_VIEWS||process.env.HOME_VIEWS.split(',').includes(v.id)), async (v) => {");
edit("      await page.goto(",String.raw`      await page.route(/^https?:\/\/(?!localhost:|127\.0\.0\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
      await page.clock.setFixedTime(new Date('2026-12-20T15:00:00+09:00'));
      await page.goto(`);
edit('      await finishTalk(page);', "      if(await page.locator('[data-xmas-special-home-guide]').isVisible()){ await page.locator('[data-xmas-special-home-guide]').getByRole('button',{name:'閉じる',exact:true}).click(); await page.waitForTimeout(500); }\n      await finishTalk(page);");
for(let postfix of ['','-long']){
 const mark='      if (SHOTS) await page.screenshot({ path: path.join(shotDir, `home-faces-${v.id}'+postfix+'.png`' +') });';
 edit(mark,'      { const f=path.join('+JSON.stringify(dir)+',v.id+'+JSON.stringify(postfix)+');const vals=await page.evaluate('+bounds.toString()+');fs.writeFileSync(f+".json",JSON.stringify(vals,null,1)+"\\n");await page.screenshot({path:f+".png"}); }');
}
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
