const http=require('http'),path=require('path'),fs=require('fs');const root='/home/user/monhero';const OUT=(process.env.OUT||'/tmp/talk-shots');fs.mkdirSync(OUT,{recursive:true});
const {chromium}=require('playwright');const seeds=require(root+'/tools/boot/quiet-boot-seed'),L=require(root+'/tools/assistant/life-browser-shared');
const src=fs.readFileSync(root+'/tools/browser/visual-life-shoot.js','utf8');const route=new Function(src.slice(src.indexOf('const fresh ='),src.indexOf('// ---- 画面の部品'))+';return route;')();
const SZ={t390:[390,844],t320:[320,568],y844:[844,390]};const zs=(process.argv[2]||'t390').split(','),mode=process.argv[3]||'probe';
(async()=>{const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':L.MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});await new Promise(r=>srv.listen(0,r));const P=srv.address().port,b=await chromium.launch();
await Promise.all(zs.map(async z=>{const[w,h]=SZ[z];const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,reducedMotion:'reduce',serviceWorkers:'block',hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>console.log(z,'ERR',e.message.slice(0,150)));
const j=new Date(Date.now()+9*36e5);j.setUTCHours(15,5,0,0);await p.clock.setFixedTime(new Date(j-9*36e5));
await p.addInitScript(()=>{window.__mhSupabaseStubbed=['assistant_life_friend'];Math.random=()=>.05});
for(const s of [seeds.quietBootSeed(),seeds.updateNoticeSeed(),seeds.oneTimeNoticeSeed()])await p.addInitScript(s);
await p.addInitScript(L.seed,{storyIds:L.STORY_IDS,introKeys:L.INTRO_KEYS,life:true,intro:false,bondAll:null});await p.route(/supabase|functions\/v1/,route);
await p.goto(`http://localhost:${P}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});await L.toHome(p);await L.waitFaces(p);await p.waitForTimeout(2500);
const st=()=>p.evaluate(()=>({waiting:ASSISTANT_PEER_STORE.state.homeWaiting,talk:document.querySelectorAll('[data-assistant-peer-talk]').length,mark:[...document.querySelectorAll('[data-home-peer-waiting],[data-home-peer-talk-mark]')].length,on:!!document.querySelector('.mh-home-assistant')}));
console.log(z,'開いた直後',JSON.stringify(await st()));await p.screenshot({path:`${OUT}/${z}-0.png`});
if(mode==='probe'){const sw=await p.evaluate(()=>{const e=document.querySelector('[data-home-assistant-toggle]');return e&&e.outerHTML.slice(0,300)});console.log(sw);
await p.evaluate(()=>ASSISTANT_PEER_STORE.set({homeOpenAt:Date.now()}));await p.waitForTimeout(900);console.log(z,'押した後',JSON.stringify(await st()));await p.screenshot({path:`${OUT}/${z}-1.png`});}
else await require('./talk-mock.js')(p,z,OUT);
await c.close()}));await b.close();srv.close()})();
