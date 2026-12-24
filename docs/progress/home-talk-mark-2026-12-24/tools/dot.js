// node shoot.js <out> <sizes> [webkit]  囲いの中だけで使う
const http=require('http'),path=require('path'),fs=require('fs');const root='/home/user/monhero';const OUT=path.resolve(process.argv[2]);fs.mkdirSync(OUT,{recursive:true});
const pw=require('playwright');const seeds=require(root+'/tools/boot/quiet-boot-seed'),L=require(root+'/tools/assistant/life-browser-shared');
const src=fs.readFileSync(root+'/tools/browser/visual-life-shoot.js','utf8');const route=new Function(src.slice(src.indexOf('const fresh ='),src.indexOf('// ---- 画面の部品'))+';return route;')();
const SZ={t390:[390,844],t320:[320,568],y844:[844,390],m375:[375,667]};
(async()=>{const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':L.MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});await new Promise(r=>srv.listen(0,r));const P=srv.address().port,b=await pw[process.argv[4]||'chromium'].launch();
await Promise.all(process.argv[3].split(',').map(async z=>{try{const[w,h]=SZ[z];const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,reducedMotion:'reduce',serviceWorkers:'block',hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>console.log(z,'ERR',e.message.slice(0,200)));
await p.addInitScript(()=>{window.__mhSupabaseStubbed=['assistant_life_friend'];Math.random=()=>.05});
for(const s of [seeds.quietBootSeed(),seeds.updateNoticeSeed(),seeds.oneTimeNoticeSeed()])await p.addInitScript(s);
await p.addInitScript(L.seed,{storyIds:L.STORY_IDS,introKeys:L.INTRO_KEYS,life:true,intro:false,bondAll:null});await p.addInitScript(()=>localStorage.setItem('mh_assistant_life_ui_v2','true'));await p.route(/supabase|functions\/v1/,route);
await p.goto(`http://localhost:${P}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});await L.toHome(p);await L.waitFaces(p);await p.waitForTimeout(1500);

await p.evaluate(()=>{const s=ALF_STORE.state;ALF_STORE.set({mode:'thin',st:{...s.st,came:[{host:'aoi-0001',name:'あおい',aid:'erubin',mine:null,seen:false}]}})});
const L8=['mua','kiki','momosuke','dra','atsu','kyuko','sorashido','erubin'];
for(const n of [3,1]){await p.evaluate(([n,L8])=>{const F=Object.entries(ASSISTANT_LIFE_SPOT_FAC).find(([k,v])=>v!=='life'&&v!=='card')[0],l=ASSISTANT_LIFE_STORE.state.life;ASSISTANT_LIFE_STORE.set({life:{...l,groups:[],solo:Object.fromEntries(L8.map((i,k)=>[i,{doing:'idle',place:k<n?'home':F}]))}})},[n,L8]);await p.waitForTimeout(1700);await p.screenshot({path:OUT+'/'+z+'-f'+n+'.png'});
console.log(z,n,await p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round).join()};return R(document.querySelector('[data-alf-dot]'))+' 顔 '+R(document.querySelector('[data-assistant-life-home-faces="life"]'))+' 絵 '+R(document.querySelector('[data-home-fac="life"] img'))}))}
await p.locator('[data-home-fac="life"]').first().click();await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/'+z+'-in.png'});await p.locator('[data-assistant-life-icon="visit"]').first().click();await p.waitForTimeout(1200);await p.screenshot({path:OUT+'/'+z+'-visit.png'});await p.evaluate(()=>ASSISTANT_LIFE_STORE.set({open:false}));await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/'+z+'-gone.png'});
}catch(e){console.log(z,'止まった',String(e.message).slice(0,400));}}));await b.close();srv.close()})();
