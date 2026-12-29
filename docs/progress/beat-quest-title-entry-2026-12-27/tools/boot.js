// 共通: いまのゲームを開いて HOME まで(保存は撮るブラウザの中だけ)
const path=require('path'),fs=require('fs'),http=require('http');const ROOT=path.resolve(__dirname,'../../../..');
const {passTitle}=require(ROOT+'/tools/boot/pass-boot'),{eventStorySeed}=require(ROOT+'/tools/boot/quiet-boot-seed');
const farm=fs.readFileSync(ROOT+'/tools/mode/beat-quest-farm-shots.js','utf8'),at=farm.indexOf('const SEED ='),SEED=eval(`(${farm.slice(at+12,farm.indexOf('\n};',at)+2)})`);
const TYPE={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
exports.ROOT=ROOT;
exports.serve=async()=>{const s=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPE[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);await new Promise(ok=>s.once('listening',ok));return s;};
exports.open=async(browser,server,W,H,init)=>{const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'});page.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));await page.route(u=>u.hostname!=='localhost'&&/^https?:$/.test(u.protocol),r=>r.abort());await page.addInitScript(SEED,{sps:['Mocchi','Tiger','Suezo'],book:null});await page.addInitScript(eventStorySeed());if(init)await page.addInitScript(init);
await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`,{waitUntil:'load',timeout:90000});await page.getByRole('button',{name:'TAP TO START'}).click({force:true,timeout:60000});await passTitle(page,{timeout:30000});await page.waitForSelector('main.mh-home-scene',{timeout:60000});
for(let i=0;i<24;i++){const c=await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent!==null&&/^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText||'').trim()));if(b)b.click();return !!b;});if(!c)break;await page.waitForTimeout(250);}
return page;};
