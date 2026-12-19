const fs=require('fs'),path=require('path'),pw=require('playwright'),seeds=require(path.resolve('tools/boot/quiet-boot-seed')),babel=require('@babel/core');
const read=f=>fs.readFileSync(f,'utf8')
const transform=s=>babel.transformSync(s,{presets:[[require.resolve('@babel/preset-react'),{runtime:'classic'}]],babelrc:false,configFile:false,compact:false,comments:false,generatorOpts:{jsescOption:{minimal:true}},sourceType:'script'}).code
async function setup(b,w,opts){
 const root=path.resolve('monster-hero'),h=w===320?568:w===390?844:390;
 const ctx=await b.newContext({...pw.devices[w===320?'iPhone SE':w===844?'iPhone 13 landscape':'iPhone 13'],viewport:{width:w,height:h},deviceScaleFactor:opts.dpr||1,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const changed={},missing=new Set(),errors=[];
 let bundle=read(root+'/game-system.compiled.js');
 const edit=(n,s)=>{let old=read(root+'/game/'+n+'.js'); if(!bundle.includes(old))throw Error('missing '+n);changed['game/'+n+'.js']=s;bundle=bundle.replace(old,()=>s)}
 if(opts.change)opts.change(edit,read,root)
 changed['game-system.compiled.js']=bundle;
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',async r=>{
  let u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!=='https://game.test')return r.fulfill({contentType:'application/json',body:'[]'})
  let n=decodeURIComponent(u.pathname.slice(1)),f=path.resolve(root,n);
  if(changed[n])return r.fulfill({contentType:'application/javascript',body:changed[n]})
  if(f.startsWith(root+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f})
  missing.add(n);return r.fulfill({status:404,body:''})
 });
 const p=await ctx.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.message.slice(0,210))})
 const seed=read('tools/mode/beat-quest-ch3-flow-shots.js').split('await page.addInitScript(() => {')[1].split('localStorage.setItem(\'mh_beat_quest_preview_proto')[0]
 await p.addInitScript({content:'(()=>{'+seed+'})();'})
 for(let fn of [seeds.quietBootSeed,seeds.loginBonusDoneSeed,seeds.updateNoticeSeed])await p.addInitScript(fn())
 if(opts.seed)await p.addInitScript(opts.seed)
 const wait=t=>p.waitForTimeout(t), click=sel=>p.locator(sel).first().evaluate(e=>e.click())
 const boot=async()=>{await p.goto('https://game.test/index.html',{waitUntil:'domcontentloaded'})
 for(let i=0;i<15;i++){
 if(await p.locator('.mh-home-player').count())break;
 await p.getByRole("button",{name:/TAP TO START|トップ画面へ進む/}).first().tap({timeout:550}).catch(()=>{})
 await wait(250)}
 await wait(400)
 for(let i=0;i<12;i++){if(!(await p.evaluate(()=>{let el=[...document.querySelectorAll('button')].find(e=>e.offsetParent&&/^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$/.test(e.innerText.trim()));if(el)el.click();return !!el})))break;await wait(300)}
 }
 return {ctx,p,missing,errors,click,wait,boot}
}
module.exports={setup,pw,read,transform}
