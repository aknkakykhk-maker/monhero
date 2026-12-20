'use strict';
// 既存検査の購入確定から、表示中の札の名前・開始と終了、これまでの読取区間との関係を測る。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve('tools/assistant/assistant-life-buygive-browser-check.js');
let src=fs.readFileSync(file,'utf8');
const dir=path.resolve(process.env.OUT||__dirname);fs.mkdirSync(dir,{recursive:true});process.env.OUT=dir;
function begin(){
 const ref=performance.now(),at=()=>Math.round(performance.now()-ref);
 const buf=window.__watchGift={rows:[],checks:[],start:null,firstRead:null};let last='';
 window.__giftNow=at;
 document.querySelector('[data-assistant-life-buy-go]').addEventListener('click',()=>{buf.start=at()},{once:true,capture:true});
 const snap=()=>{
  const data=[...document.querySelectorAll('.mh-gfx-chip')].map(c=>{
   const r=c.getBoundingClientRect(),cs=getComputedStyle(c);
   const text=c.innerText.replace(/\s+/g,' ').replace(/\s[♥✦]*$/g,'');
   const visible=r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&parseFloat(cs.opacity)>.8&&r.width>0;
   return {text,visible,box:[r.x,r.y,r.width,r.height].map(Math.round)};
  });
  const sig=data.map(o=>o.text.replace(/[♥✦]+/g,'')+' '+o.visible).join();
  const stamp=at();
  if(sig!==last){buf.rows.push({at:stamp,data});last=sig}
  if(stamp<14000)buf.next=requestAnimationFrame(snap);
 };
 snap();
}
const step="      await page.locator('[data-assistant-life-buy-go]').click(); await page.waitForTimeout(600); await finishTalk(page);";
const e=src.indexOf('      await page.evaluate(() => { const d = document.getElementById('),f=src.indexOf('  } catch (e) { console.log(\'NG: 途中で止まった');
assert(e>src.indexOf(step)&&f>e);
src=src.slice(0,e)+String.raw`
      await page.evaluate(()=>{window.__watchGift.stop=window.__giftNow()});
      await page.waitForTimeout(3000);
      const result=await page.evaluate(()=>{const a=window.__watchGift;cancelAnimationFrame(a.next);return a;});
      result.sampled=chipText;result.mode=quickLive;
      result.visible=[...new Set(result.rows.flatMap(r=>r.data.filter(x=>x.visible).map(x=>x.text.replace(/[♥✦]+/g,'').trim())))];
      result.errors=errors;
      fs.writeFileSync(path.join(process.env.OUT,'chips.json'),JSON.stringify(result,null,1)+'\n');
      console.log('購入時刻・既存検査の開始と終了',result.start,result.firstRead,result.stop,'実際の札',result.visible.join(' / '));
      await page.close();
    }
`+src.slice(f);
src=src.replace(step,'      await page.evaluate('+begin.toString()+');\n'+step+'\n      await page.evaluate(()=>{window.__watchGift.firstRead=window.__giftNow()});');
src=src.replace('PORT = 9247;','PORT = 18249;');
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
