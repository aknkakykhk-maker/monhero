const fs=require('fs'),pw=require('playwright'),path=require('path'),root=process.cwd(),req=require('module').createRequire(root+'/tools/harness.js');
const seeds=req('./boot/quiet-boot-seed'),{createFakeSupabase}=req('./playbot/lib/fake-supabase.js');
const shotdir=process.env.OUT||__dirname+'/shots';
async function init(b,width,game,transform){
 const height=width===390?844:width===320?568:390;
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:+process.env.DPR||1,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase(),missing=new Set(),errors=[];
 const code=game?Buffer.from(await (await fetch('http://127.0.0.1:8998/'+process.argv[2])).arrayBuffer()):null;
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   missing.add(file);return r.fulfill({status:404,body:''});
  }
  if(file.endsWith('/game-system.compiled.js')&&(code||transform)){
   let body=code||fs.readFileSync(f);
   if(transform)body=transform(body.toString());
   return r.fulfill({body,contentType:'application/javascript'});
  }
  return r.fulfill({path:f});
 });
 const source=fs.readFileSync('tools/mode/beat-quest-ch3-flow-shots.js','utf8');
 const seed=source.slice(source.indexOf('await page.addInitScript'),source.indexOf('    const clickText')).replace('length: 20','length: '+(process.env.START||90));
 await new Function('page','seeds','return (async()=>{'+seed+'})()')(ctx,seeds);
 await ctx.addInitScript(()=>{localStorage.setItem('mh_battle_tutorial_seen_v1','true');window.__mhSupabaseStubbed=['rankings','breeder_levels'];let a=20261213;Math.random=()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}});
 const p=await ctx.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,170))});
 const wait=t=>p.waitForTimeout(t),txt=()=>p.evaluate(()=>document.body.innerText.slice(-450));
 const shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:shotdir+'/'+name+'-'+width+'.png',scale:'css',timeout:5000})};
 const until=(fn,timeout=9000)=>p.waitForFunction(fn,null,{timeout,polling:60});
 const tap=async (sel,t=350)=>{await p.waitForSelector(sel,{timeout:8000});await p.evaluate(s=>document.querySelector(s).click(),sel);await wait(t)};
 async function home(){
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:70000});
  for(let i=0;i<32;i++){if(await p.locator('.mh-home-player').count())break;
    await p.getByRole('button',{name:/TAP TO START|トップ画面へ進む/}).first().click({timeout:650}).catch(()=>{});await wait(400)}
  for(let i=0;i<16;i++){const ok=await p.evaluate(()=>{let a=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$/.test(x.innerText.trim()));if(a){a.click();return true}});if(!ok)break;await wait(400)}
  await wait(550)
 }
 return {ctx,p,wait,txt,shot,until,tap,home,errors,missing};
}
module.exports={init,pw};
