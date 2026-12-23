// node room.js <出力dir> <場面,..> [--rev X] [--sizes t390,..] [--engine webkit] [--1x] [--tag x]
// 場面 = id:state(sleep|awake|away|pair):時:モン/モン/.. (モンは数字だけならその数)
const http=require('http'),path=require('path'),fs=require('fs');const root='/home/user/monhero';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf(n);return i>=0?a[i+1]:d};const OUT=path.resolve(a[0]);fs.mkdirSync(OUT,{recursive:true});
const SZ={t390:[390,844],t320:[320,568],y844:[844,390],t430:[430,932],pwa:[390,797]};const scenes=a[1].split(',').map(s=>{const[id,st,h,m]=s.split(':');return{id,st,h:+h||15,m:m||'4',n:[id,st,h,(m||'4').replace(/\//g,'')].join('-').slice(0,60)}});
const pw=require('playwright'),eng=opt('--engine','chromium');const B=require(root+'/tools/boot/quiet-boot-seed'),L=require(root+'/tools/assistant/life-browser-shared');
const src=fs.readFileSync(root+'/tools/browser/visual-life-shoot.js','utf8');
const route=new Function(src.slice(src.indexOf('const fresh ='),src.indexOf('// ---- 画面の部品'))+';return route;')();
const L8=['mua','kiki','momosuke','dra','atsu','kyuko','sorashido','erubin'],ANY=['Plant','Golem','Monol','Suezo','Pixie','Dino','Tiger','Gali','Mocchi','Hare'];
const at=h=>{const j=new Date(Date.now()+9*36e5);j.setUTCHours(h,0,0,0);return new Date(j-9*36e5)};
(async()=>{const SR=require(root+'/tools/browser/serve-rev'),FR=SR.make(root,opt('--rev',''));const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0])),ty=L.MIME[path.extname(f).toLowerCase()]||'application/octet-stream';if(FR&&SR.serve(FR,root,f,s,ty))return;if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':ty});fs.createReadStream(f).pipe(s)});
await new Promise(r=>srv.listen(0,r));const P=srv.address().port,b=await pw[eng].launch();
const run=async z=>{const[w,h]=SZ[z],c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:a.includes('--1x')?1:2,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();const T0=Date.now();
await p.clock.setFixedTime(at(scenes[0].h));p.on('pageerror',e=>console.log(z,'ERR',String(e.message).slice(0,200)));
await p.addInitScript(()=>{window.__mhSupabaseStubbed=['assistant_life_friend'];localStorage.setItem('mh_assistant_life_ui_v2','true');window.__mhKeepRoomFold=true;Math.random=()=>.37;const st=document.createElement('style');st.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';addEventListener('DOMContentLoaded',()=>document.head.appendChild(st))});
for(const s of [B.quietBootSeed(),B.updateNoticeSeed(),B.oneTimeNoticeSeed()])await p.addInitScript(s);
await p.addInitScript(L.seed,{storyIds:L.STORY_IDS,introKeys:L.INTRO_KEYS,life:true,intro:false,bondAll:null});
await p.addInitScript(()=>{const t=setInterval(()=>{try{if(typeof RELEASE_FLAGS!=='undefined'){RELEASE_FLAGS.assistantLifeFriend=true;RELEASE_FLAGS.assistantLifeFriendApi=true;clearInterval(t)}}catch{}},2)});
await p.route(/supabase|functions\/v1/,route);await p.goto(`http://localhost:${P}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});await L.toHome(p);await L.waitFaces(p);await L.finishTalk(p);
let opened=false;if(a.includes('--more'))await p.evaluate(()=>{ASSISTANT_LIFE_ROOM_MORE.open=true});
for(const s of scenes){try{await p.clock.setFixedTime(at(s.h));
if(!opened){if(await p.locator('[data-home-assistant-life]:visible').count())await p.locator('[data-home-assistant-life]:visible').first().click({timeout:5000});else await p.locator('button:visible').filter({hasText:/助手ライフ/}).last().click({timeout:8000});await p.locator('[data-assistant-life-intro]').waitFor({state:'detached',timeout:8000}).catch(()=>{});await p.waitForFunction(()=>ASSISTANT_MASMON_STORE.state.draw&&ASSISTANT_MASMON_STORE.state.draw.made.mua,null,{timeout:8000});opened=true}
await p.evaluate(([s,L8,ANY])=>{const l=ASSISTANT_LIFE_STORE.state.life,i0=s.id;const solo=Object.fromEntries(L8.map(i=>[i,{doing:i===i0&&s.st==='sleep'?'sleep':'idle',place:i===i0&&s.st==='away'?'cafe':'home'}]));let groups=[];if(s.st==='pair'){const o=L8.find(x=>x!==i0);groups=[{ids:[i0,o],doing:'snack',place:'home'}];delete solo[i0];delete solo[o]}
ASSISTANT_LIFE_STORE.set({life:{...l,groups,solo,moods:{},watched:[]}});
let mk=s.m.split('/');if(/^\d+$/.test(mk[0]))mk=[...new Set([...ANY,...ALL_PLAYER_MONSTERS.map?ALL_PLAYER_MONSTERS.map(m=>m.id||m.key):Object.keys(ALL_PLAYER_MONSTERS)])].filter(k=>assistantMasmonMon(k)).slice(0,+mk[0]);const S=ASSISTANT_MASMON_STORE,st=S.state,b=st.draw.made[i0];const made=[...b,...b.map((t,i)=>({...t,slot:b.length+i+1}))].slice(0,mk.length).map((t,i)=>mk[i]?{...t,monster:mk[i],nick:assistantMasmonMon(mk[i]).name,colors:i===0?['pink@64','sky@49','white@49'].slice(0,assistantMasmonRegions(mk[i])):[]}:t);
S.set({draw:{...st.draw,made:{...st.draw.made,[i0]:made},welcomed:{...st.draw.welcomed,[i0]:Object.fromEntries(made.slice(0,mk.length).map(t=>[t.monster,Date.now()]))}},pick:{...(st.pick||{}),[i0]:{}}})},[s,L8,ANY]);await p.waitForTimeout(150);await L.finishTalk(p);

if(s.st==='house'){await p.waitForTimeout(3000);await p.screenshot({path:`${OUT}/${z}-${s.n}${a.includes('--more')?'-more':''}${opt('--tag','')}.png`});continue}
await p.locator(`[data-assistant-life-room="${s.id}"]`).first().click({timeout:5000});
await p.waitForTimeout(500);await p.waitForFunction(()=>{const m=[...document.querySelectorAll('[data-assistant-life-roomview-masmon]')];return m.every(b=>{const i=b.querySelector('img');return i&&i.complete&&i.naturalWidth>0})},null,{timeout:9000}).catch(()=>console.log(z,s.n,'絵待ち切れ'));await p.waitForTimeout(500);
const m=await p.evaluate(()=>{const R=document.querySelector('[data-assistant-life-roomview]'),r=R.getBoundingClientRect(),f=e=>{const q=e.getBoundingClientRect();return[q.left-r.left,q.top-r.top,q.width,q.height].map(Math.round).join()};return{room:[r.width,r.height].map(Math.round).join('x'),mon:[...R.querySelectorAll('[data-assistant-life-roomview-masmon]')].map(f),mini:[...R.querySelectorAll('[data-assistant-life-roomview-mini]')].map(f),bed:[...R.querySelectorAll('.rfl-bed,.rfl-desk')].map(f)}});console.log(z,s.n,JSON.stringify(m));
await p.screenshot({path:`${OUT}/${z}-${s.n}${a.includes('--more')?'-more':''}${opt('--tag','')}.png`});await p.locator('[data-assistant-life-roomview-close]:visible').first().click({timeout:3000}).catch(()=>{});await p.waitForTimeout(250)}catch(e){console.log(z,s.n,'撮れず',String(e.message).split('\n')[0].slice(0,160));await p.screenshot({path:`${OUT}/${z}-${s.n}-ng.png`}).catch(()=>{})}}
await c.close();console.log(z,(Date.now()-T0)/1000|0,'秒')};
await Promise.all(opt('--sizes','t390').split(',').map(z=>run(z).catch(e=>console.log(z,String(e.message).slice(0,300)))));await b.close();srv.close()})();
