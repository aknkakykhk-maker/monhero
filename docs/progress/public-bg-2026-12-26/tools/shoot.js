// 使い方: node shoot.js <dungeon|life|monsuc> <幅x高さ> <before|after> [swap]   swap … 旧jpgの所に新しい絵を返す(#10962 が入る前の下見)
'use strict';
const R='/home/user/monhero',path=require('path'),fs=require('fs'),http=require('http');
const {chromium}=require('playwright');
const [,,kind,size,tag,swap]=process.argv; const [W,H]=size.split('x').map(Number);
const NEW=path.join(__dirname,'new'),OUT=path.join(__dirname,'shots');
const S=require(R+'/tools/assistant/life-browser-shared'),D=require(R+'/tools/mode/rhythm-dungeon-wide-walk'),q=require(R+'/tools/boot/quiet-boot-seed');
const seen=new Set();
const srv=http.createServer((req,res)=>{const f=path.join(R,decodeURIComponent(req.url.split('?')[0]));const m=/(bq_castle_cellar|bq_whisper_cave|bq_inn_room)\.(jpg|webp)$/.exec(f);if(m)seen.add(path.relative(R,f));
 if(m&&swap&&!f.includes('small-art')){res.writeHead(200,{'Content-Type':'image/webp'});return fs.createReadStream(path.join(NEW,m[1]+'.webp')).pipe(res);}
 if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':S.MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://localhost:${srv.address().port}/monster-hero/index.html`;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,serviceWorkers:'block',isMobile:true,hasTouch:true});
await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const page=await ctx.newPage();page.on('pageerror',e=>console.log('エラー',String(e.message).slice(0,140)));
const shot=async(n,w=700)=>{await page.waitForTimeout(w);await page.screenshot({path:path.join(OUT,`${n}-${size}-${tag}.png`)});console.log('撮った',n);};
const step=async(n,f)=>{try{await f();await shot(n);}catch(e){console.log('撮れず',n,String(e.message).split('\n')[0].slice(0,140));}};
const clk=(s)=>page.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent!==null)||document.querySelector(s);if(e)e.click();return !!e;},s);
if(kind==='dungeon'){await page.addInitScript(D.SEED);
 for(const c of ['beginner','middle']){ await page.addInitScript('');
  await D.openDungeon(page,url,false);
  await step(`dg-${c}-1gate`,()=>clk(`[data-rhythm-dungeon-course="${c}"]`));
  await step(`dg-${c}-2map`,async()=>{await clk('[data-rhythm-dungeon-start]');if(!await D.screenIs(page,'map'))throw Error('map が出ない');});
  await page.evaluate(async()=>{await RHYTHM_DUNGEON_STORE.update(s=>({run:{...s.run,floor:2,cleared:1,room:null,next:null,picksLeft:0,offer:[],found:null,doors:[{kind:'normal'},{kind:'curse',curses:['mirror']},{kind:'rest'}]}}));});
  await step(`dg-${c}-3door`,async()=>{await clk('[data-rhythm-dungeon-dive]');await page.waitForTimeout(300);await clk('[data-rhythm-dungeon-door="normal"]');});
  await page.evaluate(async()=>{await RHYTHM_DUNGEON_STORE.update(s=>{const {total,...r}=s.run;return{run:{...r,floor:5,cleared:4,room:null,next:null,doors:[]}}});});
  await D.openDungeon(page,url,false);
  await step(`dg-${c}-4map5`,async()=>{if(!await D.screenIs(page,'map'))throw Error('map が出ない');});
  await step(`dg-${c}-5boss`,async()=>{await clk('[data-rhythm-dungeon-dive]');if(!await D.screenIs(page,'reveal'))throw Error('reveal が出ない');await page.evaluate(async()=>{await RHYTHM_DUNGEON_STORE.update(s=>({run:{...s.run,room:{kind:'boss',fx:'dark',curses:[]}}}));});});
  await page.evaluate(async()=>{await RHYTHM_DUNGEON_STORE.update(()=>({run:null}));});
 }}
if(kind==='life'){const j=new Date(Date.now()+9*36e5);j.setUTCHours(15,0,0,0);await page.clock.setFixedTime(new Date(j-9*36e5));
 await page.addInitScript(()=>localStorage.setItem('mh_assistant_life_ui_v2','true'));await page.addInitScript(q.quietBootSeed());await page.addInitScript(q.updateNoticeSeed());await page.addInitScript(q.oneTimeNoticeSeed());
 await page.addInitScript(S.seed,{storyIds:S.STORY_IDS,introKeys:S.INTRO_KEYS,life:true});
 const open=async(town)=>{await page.goto(url,{waitUntil:'domcontentloaded'});await S.toHome(page);await S.waitFaces(page);await S.finishTalk(page);
  await page.evaluate((town)=>{const l=ASSISTANT_LIFE_STORE.state.life;ASSISTANT_LIFE_STORE.set({life:{...l,groups:town?[{ids:['dra','erubin'],doing:'practice',place:'studio'}]:[{ids:['dra','sorashido','erubin'],doing:'cards',place:'cardroom'}],solo:{...(town?{sorashido:{doing:'cards',place:'cardroom'}}:{}),mua:{doing:'idle',place:'home'},kiki:{doing:'snack',place:'cafe'},momosuke:{doing:'battle',place:'battle'},atsu:{doing:'idle',place:'home'},kyuko:{doing:'read',place:'library'}},moods:{},watched:[]}});},town);
  await page.waitForTimeout(500);await S.finishTalk(page);await page.locator('[data-home-assistant-life]').first().click({timeout:20000});await page.waitForTimeout(900);};
 if(!process.env.TOWN){ await open();
 await step('inn-1house',()=>page.locator('[data-assistant-life-room="dra"]').first().scrollIntoViewIfNeeded());
 await step('inn-2away',()=>page.locator('[data-assistant-life-room="dra"]').first().click({timeout:5000}));
 await step('inn-3scene',async()=>{const w=()=>page.locator('[data-assistant-life-roomview-act="watch"]:visible,[data-assistant-life-room-act="watch"]:visible').first();if(!await w().count()){await page.locator('[data-assistant-life-room-more]:visible').first().click({timeout:2000}).catch(()=>{});await page.waitForTimeout(300);}await w().click({timeout:4000});await page.locator('[data-assistant-life-scene]').waitFor({timeout:5000});await page.waitForTimeout(700);});
 }
 await open(true);
 await step('inn-4town',async()=>{await page.locator('[data-assistant-life-icon="where"]:visible').first().click({timeout:5000});await page.waitForTimeout(500);await page.locator('[data-assistant-life-town-see="cardroom"]').first().scrollIntoViewIfNeeded({timeout:4000});});
}
if(kind==='monsuc'){await page.addInitScript(q.quietBootSeed());await page.addInitScript(q.updateNoticeSeed());await page.addInitScript(()=>localStorage.setItem('mh_monsuc_beta_v1',JSON.stringify({v:1,seen:{open:1,firstend:1,prep:1,team:1,bring:1,turn:1,scn:1}})));
 await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof MonheroSuccessScreen==='function'&&typeof msxLoad==='function'&&typeof MASMON_CALC!=='undefined',undefined,{timeout:90000});
 await page.evaluate(()=>{const st={life:600,pow:700,wise:400,hit:500,eva:450,tough:650};localStorage.setItem('mh_monsuc_box_v1',JSON.stringify({v:1,cap:30,memory:[],mons:[{id:'b1',species:'Snegurochka',nick:'スネ',colors:[],gen:1,st,techs:[],mast:[],fav:['pow','tough'],coach:'mua',loy:80,pop:60,lv:8,rank:'A',grade:'A2',score:11800,raised:true,assists:[],titles:[]}]}));const el=document.createElement('div');document.body.append(el);ReactDOM.createRoot(el).render(React.createElement(MonheroSuccessScreen,{onClose(){},callNameOf:()=>'テスト',bondLvOf:()=>4,debug:false}));});
 await page.waitForSelector('[data-msx-view="home"]',{timeout:30000});
 await step('inn-5monsuc',async()=>{await clk('[data-msx-r3-openbox]');await page.waitForSelector('.mm-desk',{timeout:8000});await page.waitForTimeout(500);});
}
console.log('読んだ絵:',[...seen].join(' ')||'なし');await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});
