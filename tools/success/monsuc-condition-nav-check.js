// 実MsxPlayの修行画面。縦390×664・320×568・横844×390で条件→能力/熟練→戻るを確かめる。
// 合成データを使うため、本番プレイヤーの保存や通信は使わない。
'use strict';
const fs=require('fs'), path=require('path'),http=require('http'),assert=require('assert/strict');
const ROOT=path.resolve(__dirname,'..','..');
let chromium;try { ({chromium}=require('playwright')); } catch (_) { try { ({chromium}=require(path.join(ROOT,'tools/node_modules/playwright'))); } catch (_) { console.log('SKIP: playwright が入っていない');process.exit(0); } }
const {quietBootSeed,updateNoticeSeed}=require(path.join(ROOT,'tools/boot/quiet-boot-seed'));
const MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.PNG':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.css':'text/css','.json':'application/json'};
(async()=>{
 const server=http.createServer((req,res)=>{const f=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || '/opt/pw-browsers/chromium',args:['--mute-audio']});
 try{for(const [w,h] of [[390,664],[320,568],[844,390]]){
 const page=await browser.newPage({viewport:{width:w,height:h},serviceWorkers:'block'});page.setDefaultTimeout(15000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(quietBootSeed());await page.addInitScript(updateNoticeSeed());await page.route('**/*',r=>r.request().url().startsWith(url)&&!(/\.(mp3|wav|m4a|ogg|webm|mp4|opus)(?:$|\?)/i.test(r.request().url()))?r.continue():r.abort());
 await page.goto(url+'/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:90000});await page.getByRole('button',{name:'TAP TO START'}).click({force:true,timeout:1200}).catch(()=>{});await page.waitForFunction(()=>typeof MsxPlay==='function'&&typeof msxLoad==='function',undefined,{timeout:90000});
 await page.evaluate(async()=>{
  const {SUC:S}=await msxLoad();await msxBetaLoad();
  for(const k of ['open','scn','prep','team','bring'])msxBetaMark(k);
  const kit=msxKit(), cls='msx v3 '+msxLayout()+(msxPolOn()?' pol':'')+(kit?' kit kit-'+kit+(kit==='a'?'':' kit-w'):'');
  const el=Object.assign(document.createElement('div'),{className:cls,id:'feedback-test'});
  el.style.cssText='position:fixed;inset:0;z-index:99999999;display:flex;flex-direction:column';
  el.setAttribute('data-msx-view','play');if(msxKitWood('play',false)!==undefined)el.setAttribute('data-msx-wood','');
  if(kit)msxKitStyle(MSX_POL_CSS+MSX_KIT_CSS+MSX_KIT_ROOMS_CSS+MSX_KIT_LISTS_CSS+msxKitAidVars(),'');
  document.querySelectorAll('body > *').forEach(e=>{if(!['SCRIPT','STYLE','LINK'].includes(e.tagName))e.style.display='none'});document.body.appendChild(el);
  const root=ReactDOM.createRoot(el);let seq=0;
  const mk=kind=>{
    const species='Snegurochka';
    let s={...S.newRun({id:'fb3-'+kind,species,aid:'erubin',rankBeta3:true,rankBeta4:true,assistFit:true}),turn:19,debutWon:true,hp:100,pts:kind==='zero'?0:120,tickets:4,pop:100,stats:{life:450,pow:420,wise:349,hit:400,eva:400,tough:400}};
    const all=S.techsOf(species);
    if(kind!=='unlearned')s={...s,techs:[...new Set([...s.techs,'sk-0483'])],mastery:{...s.mastery,'sk-0483':39}};
    const available=S.learnable(s,'ice');
    if(!available.length)throw Error('修行可能な技がない');
    window.__fixture={available:available.map(t=>t.id),all:all.map(t=>[t.id,t.name,t.learn])};
    return {v:1,id:s.id,s,nick:'検査スネグーラチカ',phase:'main',out:null,log:[]};
  };
  const App=({value})=>{const [r,set]=React.useState(value);window.__run=r;return React.createElement(React.Fragment,null,React.createElement('style',null,MSX_CSS),React.createElement(MsxPlay,{owned:{},run:r,setRun:x=>{set(x);return Promise.resolve(true)},onPause(){},onQuit(){},callNameOf:()=>'',bondLvOf:()=>1,debug:true,onSub(){}}))};
  window.__draw=kind=>root.render(React.createElement(App,{key:++seq,value:typeof kind==='string'?mk(kind):kind}));window.__draw('normal');
 });
 const scope=page.locator('#feedback-test');
 const gotoQ=async()=>{const q=scope.locator('.v-act button.v-p').filter({hasText:'修行'});await q.click();await scope.locator('[data-msx-r3-course=ice]').click()};
 const focus=async(id)=>{await scope.locator('[data-msx-r3-tech="'+id+'"]').first().click();await scope.locator('[data-msx-r3-qtd="'+id+'"]').waitFor();};
 const raise=async(k)=>{const b=scope.locator('[data-msx-r3-raise="'+k+'"]');await b.waitFor();assert((await b.boundingBox()).height>=44);await b.click();};

 const back=()=>scope.locator('.v-hd .bk').click();
 const verifyVisible=async()=>{await page.waitForTimeout(200);const el=scope.locator('[data-msx-condition-focus]');const b=await el.boundingBox();assert(b.y>=0 && b.y+b.height<=h+1,JSON.stringify(b));console.log('visible',w,b.y,b.height);};

 const target='sk-0487',prereq='sk-0483';

 await gotoQ();
 const available=await page.evaluate(()=>__fixture.available);
 const avail=await scope.locator('.q-cell.ok').first().getAttribute('data-msx-r3-tech');
 assert(available.includes(avail));await focus(avail);
 assert.equal(await scope.locator('.q-cell.sel').count(),1); // 覚えられる技は、升を押すだけで選ばれる(r1226-634)
 await focus(target);const before=scope.locator('[data-msx-r3-raise="st-wise"]');await before.scrollIntoViewIfNeeded();

 assert.equal(await scope.locator('[data-msx-r3-raise="nd-'+prereq+'"]').count(),1);
 await raise('st-wise');
 await scope.locator('[data-msx-pts-row=wise][data-msx-condition-focus]').waitFor();
 assert.equal(await scope.locator('[data-msx-pt-tab=stat]').getAttribute('aria-selected'),'true');await verifyVisible();
 await scope.locator('[data-msx-pt-unit="1"]').click();
 const p0=await page.evaluate(()=>__run.s.pts);await scope.getByRole('button',{name:'かしこさを上げる'}).click();
 assert.equal(await page.evaluate(()=>__run.s.stats.wise),349);
 await scope.getByRole('button',{name:'決定',exact:true}).click();await page.waitForFunction(()=>__run.s.stats.wise===350);
 await back();
 await scope.locator('[data-msx-r3-qtd="'+target+'"]').waitFor();
 assert.equal(await scope.locator('[data-msx-r3-course=ice]').evaluate(e=>e.classList.contains('on')),true);
 assert.equal(await scope.locator('[data-msx-r3-raise=st-wise]').count(),0);
 assert.equal(await scope.locator('.q-cell.sel').count(),1);
 await raise('nd-'+prereq);
 await scope.locator('[data-msx-pts-mrow="'+prereq+'"][data-msx-condition-focus]').waitFor();
 assert.equal(await scope.locator('[data-msx-pt-tab=mastery]').getAttribute('aria-selected'),'true');await verifyVisible();
 await scope.locator('[data-msx-pt-unit="10"]').click();
 await scope.getByRole('button',{name:'アイスコフィンの熟練を上げる'}).click();
 await back();await scope.locator('[data-msx-leave-ask]').waitFor();
 await scope.locator('[data-msx-leave-yes]').click();
 await scope.locator('[data-msx-r3-qtd="'+target+'"]').waitFor();assert.equal(await page.evaluate(()=>__run.s.mastery['sk-0483']),39);
 await raise('nd-'+prereq);await scope.getByRole('button',{name:'アイスコフィンの熟練を上げる'}).click();await scope.getByRole('button',{name:'決定',exact:true}).click();
 await page.waitForFunction(()=>__run.s.mastery['sk-0483']===40);await back();
 await scope.locator('[data-msx-r3-qtd="'+target+'"]').waitFor();assert.equal(await scope.locator('[data-msx-r3-raise]').count(),0);
 assert((await scope.locator('[data-msx-r3-qtd="'+target+'"]').innerText()).includes('覚えられる'));
 assert(await page.evaluate(()=>__run.s.pts)<p0);

 if(w===390){
  await page.evaluate(()=>__draw('zero'));await gotoQ();await focus(target);await raise('st-wise');assert(await scope.getByRole('button',{name:'かしこさを上げる'}).isDisabled());await back();
  await page.evaluate(()=>__draw('unlearned'));await gotoQ();await focus(target);await raise('nd-'+prereq);await scope.locator('[data-msx-r3-qtd="'+prereq+'"]').waitFor();assert(await scope.locator('[data-msx-r3-tech="'+prereq+'"].foc').count());assert.equal(await scope.locator('[data-msx-ability]').count(),0);

 }
 assert.deepEqual(errors,[]);console.log('OK: '+w+'×'+h+' 条件から能力/熟練、復帰・確定と破棄を確認');await page.close();
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
