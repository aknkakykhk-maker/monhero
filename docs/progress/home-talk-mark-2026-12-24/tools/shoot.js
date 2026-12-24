// node shoot.js <out> <sizes> [webkit]  囲いの中だけで使う
const http=require('http'),path=require('path'),fs=require('fs');const root='/home/user/monhero';const OUT=path.resolve(process.argv[2]);fs.mkdirSync(OUT,{recursive:true});
const pw=require('playwright');const seeds=require(root+'/tools/boot/quiet-boot-seed'),L=require(root+'/tools/assistant/life-browser-shared');
const src=fs.readFileSync(root+'/tools/browser/visual-life-shoot.js','utf8');const route=new Function(src.slice(src.indexOf('const fresh ='),src.indexOf('// ---- 画面の部品'))+';return route;')();
const SZ={t390:[390,844],t320:[320,568],y844:[844,390],m375:[375,667]};
(async()=>{const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':L.MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});await new Promise(r=>srv.listen(0,r));const P=srv.address().port,b=await pw[process.argv[4]||'chromium'].launch();
await Promise.all(process.argv[3].split(',').map(async z=>{try{const[w,h]=SZ[z];const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block',hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>console.log(z,'ERR',e.message.slice(0,200)));
await p.addInitScript(()=>{window.__mhSupabaseStubbed=['assistant_life_friend'];Math.random=()=>.05});
for(const s of [seeds.quietBootSeed(),seeds.updateNoticeSeed(),seeds.oneTimeNoticeSeed()])await p.addInitScript(s);
await p.addInitScript(L.seed,{storyIds:L.STORY_IDS,introKeys:L.INTRO_KEYS,life:true,intro:false,bondAll:null});await p.addInitScript(()=>localStorage.setItem('mh_assistant_life_ui_v2','true'));await p.route(/supabase|functions\/v1/,route);
await p.goto(`http://localhost:${P}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});await L.toHome(p);await L.waitFaces(p);await p.waitForTimeout(1500);
let i=0;const shot=async n=>{await p.waitForTimeout(500);await p.screenshot({path:`${OUT}/${z}-${String(i++).padStart(2,'0')}-${n}.png`})};
const st=()=>p.evaluate(()=>({wait:(ASSISTANT_PEER_STORE.state.homeWait||[]).map(x=>x.talk.id),saved:(JSON.parse(localStorage.getItem('mh_assistant_peer_home_wait_v1')||'[]')).length,day:ASSISTANT_PEER_STORE.state.talkDay.home,mark:!!document.querySelector('[data-home-talk-sign]'),win:!!document.querySelector('[data-assistant-peer-talk]'),dot:!!document.querySelector('[data-alf-dot]')}));
const log=async n=>console.log(z,n,JSON.stringify(await st()));
await p.evaluate(()=>{const s=document.querySelector('[data-quick-anywhere-slot]').getBoundingClientRect();const d=document.createElement('button');for(const[k,v]of Object.entries({'data-quick-anywhere':'','data-home-refresh':'','data-screen':'HOME'}))d.setAttribute(k,v);d.innerHTML='<span>10周目</span><span>W10/10</span>';d.style.cssText=`position:fixed;z-index:50;left:${s.left+3}px;top:${s.top}px;background:#234;color:#fff;border:2px solid #e3c27a;font-size:12px;font-weight:900`;document.body.appendChild(d)});
const back={abs:1,day:'2026-01-01',ids:['atsu'],host:'aoi-0001',name:'あおい',theirs:['kiki'],word:0,seen:false,rewarded:false};
await p.evaluate(b=>{const s=ALF_STORE.state;ALF_STORE.set({mode:'thin',st:{...s.st,out:{...b,abs:9e6,ids:['kyuko']},back:b,wait:[{...b,abs:2}],came:[{host:'aoi-0001',name:'あおい',aid:'erubin',mine:null,seen:false}]}})},back);await p.waitForTimeout(900);
await log('開いた直後');await shot('mark');
// 印を押さず、遊びのあとのひとことを足す。画面を離れて戻る
await p.evaluate(()=>ASSISTANT_PEER_STORE.set({playNote:{pair:['kiki','mua'],kind:'play'}}));await p.waitForTimeout(400);await log('遊びのあと');
await p.locator('[data-home-talk-sign]').click();await p.waitForTimeout(500);await log('印を押した');await shot('react');
await p.locator('[data-assistant-peer-close]').click();await p.waitForTimeout(400);await log('閉じた');
const put=(t,sp)=>p.evaluate(([t,sp])=>{assistantPeerHomeWaitSave([{talk:t,special:sp,reaction:false}])},[t,sp]);
const trio=await p.evaluate(()=>assistantPeerExtraTalks().trios[0]);await put(trio,false);await p.waitForTimeout(300);await shot('trio-mark');await p.locator('[data-home-talk-sign]').click();await shot('trio');await p.locator('[data-assistant-peer-close]').click();
const ch=await p.evaluate(()=>[...assistantPeerExtraTalks().events,...assistantPeerTalkList()].find(t=>t.choice&&t.choice.length>1));if(ch){await put(ch,false);await p.locator('[data-home-talk-sign]').click();for(let k=0;k<12&&!(await p.locator('[data-assistant-peer-choice]').count());k++){await p.locator('[data-assistant-peer-line]').click();await p.waitForTimeout(80)}await shot('choice');await p.locator('[data-assistant-peer-choice]').first().click();await p.waitForTimeout(200);await log('返事した');await p.locator('[data-assistant-peer-close]').click()}
const long=await p.evaluate(()=>{let m=null;for(const t of assistantPeerTalkList())for(const l of t.lines)if(!m||l.t.length>m.l.t.length)m={t,l};return{...m.t,special:true,lines:[m.l,...m.t.lines]}});await put(long,true);await p.locator('[data-home-talk-sign]').click();await shot('long');await p.locator('[data-assistant-peer-close]').click();
await p.evaluate(()=>HOME_ASSISTANT_COMMENT_STORE.setOn(true));await put(long,true);await p.waitForTimeout(500);await shot('bubble-mark');
await p.locator('[data-bubble-help-q]').click();await p.waitForTimeout(400);console.log(z,'説明の窓',await p.locator('[data-assistant-help-sheet]').count());await p.locator('[data-assistant-help-close]').click();
await p.locator('[data-home-talk-sign]').click();await shot('bubble-win');await p.locator('[data-assistant-peer-close]').click();
await p.locator('[data-home-assistant-toggle="hide"]').click();await log('吹き出しを隠した');await shot('dot');
await p.locator('[data-home-fac="life"]').first().click();await p.waitForTimeout(1500);await p.locator('[data-assistant-life-intro]').waitFor({state:'detached',timeout:6000}).catch(()=>{});await shot('life');
await p.locator('[data-assistant-life-icon="visit"]').first().click();await p.waitForTimeout(900);await p.evaluate(()=>{const e=document.querySelector('[data-alf-act="back"]');e&&e.scrollIntoView({block:'center'})});await shot('friend');
console.log(z,'NEW',await p.locator('[data-alf-new]').count(),'おかえり',await p.locator('[data-alf-act="back"]').count(),'保存',await p.evaluate(()=>localStorage.getItem('mh_assistant_life_friend_dot_v1')));
await p.evaluate(()=>ASSISTANT_LIFE_STORE.set({open:false}));await p.waitForTimeout(1000);await log('助手ライフから戻った');await shot('after');
}catch(e){console.log(z,'止まった',String(e.message).slice(0,400));}}));await b.close();srv.close()})();
