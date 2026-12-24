// 特別編の音を、本物の画面で送りながら録る。 node rec.js <ROOT> <出力の頭> <音量> <話:段落-段落[:秒/段落]> …
//   段落ごとの送り時刻と、曲・環境音・全体の3つの録音(webm)を残す。外の網は全部止める(Tone.js は手元の同じ版を渡す)
const http=require('http'),path=require('path'),fs=require('fs');
const [ROOT,OUT,VOL,...JOBS]=process.argv.slice(2);
const M='/home/user/monhero',seeds=require(M+'/tools/boot/quiet-boot-seed'),{chromium}=require(M+'/tools/node_modules/playwright');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.svg':'image/svg+xml'};
const CH='monster-hero/game-system.compiled.js',cr=require('crypto');
let code=fs.readFileSync(ROOT+'/'+CH,'utf8');
const code0=code;code=code.replace(/(\n\s*const n = chapter ?\+ ?1;)/,'\n window.__xj=(c,l)=>{save({chapter:c-1,line:l});setReading(true);};$1');if(code===code0)throw Error('jump');
if(process.env.OWN){const c1=code;code=code.replace(/XMAS_SPECIAL_OWN_VOLUME = false/,'XMAS_SPECIAL_OWN_VOLUME = true');if(c1===code)throw Error('own');} // 別枠の音量を入にして試す
const html=fs.readFileSync(ROOT+'/monster-hero/index.html','utf8').replace(/("game\/80-screen-rhythm-assistant-session\.js",)"\w+",\d+/,(m,a)=>`${a}"${cr.createHash('sha256').update(code).digest('hex').slice(0,12)}",${code.length}`);
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u);
  if(u.endsWith(CH)){r.writeHead(200,{'Content-Type':'text/javascript'});return r.end(code);}if(u==='/monster-hero/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html);}
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{
  await new Promise(r=>server.listen(0,r));
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
  const W=390,H=844,video=process.env.VIDEO;
  const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
  await page.route(u=>u.hostname!=='localhost',r=>/supabase\.co/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):/[Tt]one(\.min)?\.js/.test(r.request().url())?r.fulfill({status:200,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(M+'/tools/node_modules/tone/build/Tone.js')}):r.abort());
  await page.addInitScript(vol=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
    put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
    put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_bgm_volume',vol);put('mh_se_volume',vol);put('mh_volume_curve_migrated_v1',true);put('mh_xmas_special_2026_v1',{last:13,chapter:0,line:0,thoughts:true});},+VOL);
  for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());
  await page.addInitScript(()=>{
    // 曲の出口(素の AudioContext)と、環境音・効果音の出口(Tone の AudioContext)は別々。両方の生の波形を同じ時計で取る
    const C=AudioNode.prototype.connect,taps=new Map();window.__taps=[];
    const src=`class P extends AudioWorkletProcessor{constructor(){super();this.on=false;this.b=[];this.port.onmessage=e=>{if(e.data==='go'){this.on=true;this.b=[];this.port.postMessage({t:currentTime});}else{this.on=false;let n=0;for(const x of this.b)n+=x.length;const o=new Float32Array(n);n=0;for(const x of this.b){o.set(x,n);n+=x.length;}this.port.postMessage({pcm:o},[o.buffer]);}}}process(i){if(this.on){const c=i[0],n=128,o=new Float32Array(n*2);if(c&&c[0]){for(let k=0;k<n;k++){o[2*k]=c[0][k];o[2*k+1]=(c[1]||c[0])[k];}}this.b.push(o);}return true;}}registerProcessor('tap',P);`;
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    AudioNode.prototype.connect=function(d,...a){const r=C.call(this,d,...a),c=this.context;
      if(d instanceof AudioDestinationNode&&c instanceof AudioContext){let t=taps.get(c);if(!t){t={g:c.createGain(),c};taps.set(c,t);window.__taps.push(t);t.ready=c.audioWorklet.addModule(url).then(()=>{t.w=new AudioWorkletNode(c,'tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});C.call(t.g,t.w);C.call(t.w,c.destination);});}C.call(this,t.g);}
      return r;};
    window.__go=async()=>{await Promise.all(window.__taps.map(t=>t.ready));window.__t0=performance.now();await Promise.all(window.__taps.map(t=>new Promise(r=>{t.w.port.onmessage=()=>{t.lag=performance.now()-window.__t0;r();};t.w.port.postMessage('go');})));window.__marks=[];};
    window.__end=async k=>{const t=window.__taps[k];return await new Promise(r=>{t.w.port.onmessage=e=>{const p=e.data.pcm,i=new Int16Array(p.length*1);for(let j=0;j<p.length;j++)i[j]=Math.max(-1,Math.min(1,p[j]))*32767;const f=new FileReader();f.onload=()=>r({rate:t.c.sampleRate,lag:t.lag,b:f.result.split(',')[1]});f.readAsDataURL(new Blob([i]));};t.w.port.postMessage('stop');});};
  });
  try{
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
  await require(M+'/tools/boot/pass-boot').passBoot(page,{timeout:110000});
  await page.locator('[data-home-xmas-entry]').first().waitFor({timeout:40000});
  const clear=async()=>{for(let i=0;i<8;i++){const b=page.getByRole('button',{name:/受け取る|^閉じる$|(?:始|はじ)める|^OK$/}).first();if(!(await b.count())||!(await b.isVisible().catch(()=>false)))break;await b.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}};
  await clear();await page.locator('[data-home-xmas-entry]').first().click({timeout:15000});await page.waitForTimeout(1000);await clear();
  await page.getByRole('tab',{name:'物語'}).first().click({timeout:8000}).catch(()=>{});await page.waitForTimeout(700);
  await page.locator('[data-xmas-special-entry]').click({timeout:15000});await page.locator('.fl-go').waitFor({timeout:20000});
  }catch(e){await page.screenshot({path:OUT+'ng.png'});console.log(errors);throw e}
  const lv=()=>page.evaluate(()=>{const o=Audio_.novelOutLevels();return {vol:Audio_.novelVolume(),bgm:+o.node.bgm.toFixed(4),amb:o.node.amb,pct:o.gamePct,key:localStorage.getItem('mh_xmas_special_volume_v1'),game:[localStorage.getItem('mh_bgm_volume'),localStorage.getItem('mh_se_volume')]};});
  await page.waitForTimeout(2500);const out={open:await lv(),btn:await page.locator('[data-xmas-special-volume]').count()};
  for(const [W2,H2] of [[390,844],[320,568],[844,390]]){
    await page.setViewportSize({width:W2,height:H2});await page.evaluate(()=>window.__xj(14,3));await page.waitForTimeout(700);await page.screenshot({path:`${OUT}read-${W2}.png`});
    if(await page.locator('[data-xmas-special-volume]').count()){await page.locator('[data-xmas-special-volume]').click();await page.waitForTimeout(500);await page.screenshot({path:`${OUT}sheet-${W2}.png`});
      if(W2===390){const p=page.getByRole('button',{name:/曲.*(上げる|増|＋|\+)|＋/}).first();if(await p.count()){await p.click();await page.waitForTimeout(700);out.plus=await lv();}}
      await page.getByRole('button',{name:'閉じる'}).last().click();await page.waitForTimeout(300);}
    out['head'+W2]=await page.locator('.mh-flower header').evaluate(h=>[h.scrollWidth<=h.clientWidth,...[...h.children].map(x=>{const r=x.getBoundingClientRect();return x.textContent+':'+Math.round(r.left)+'-'+Math.round(r.right)+' h'+Math.round(r.height)})]);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('.mh-flower header button').first().click();await page.waitForTimeout(300);await page.screenshot({path:OUT+'cover.png'});await page.locator('.mh-flower header button').first().click();await page.waitForTimeout(1500);
  out.closed=await lv();out.errors=errors;console.log(JSON.stringify(out,null,1));
  await browser.close();server.close();server.closeAllConnections?.();
})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
