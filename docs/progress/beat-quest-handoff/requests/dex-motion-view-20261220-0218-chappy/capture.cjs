'use strict';
// Run in disposable checkout of 5284521a7e4b7e4c576b0f055e5801741c2a0064, never against live data.
// Usage: CHROMIUM_PATH=... [BABEL_DIR=.../tools/node_modules] node capture.cjs CHECKOUT DEST LABEL [CANDIDATE_57.jsx]
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),crypto=require('crypto'),{chromium}=require('playwright');
const [repo,out,label,candidate]=process.argv.slice(2), dir=path.resolve(repo,'monster-hero'),read=(p)=>fs.readFileSync(p,'utf8'), ind=read(path.join(dir,'index.html'));
fs.mkdirSync(out,{recursive:true});
const appsrc=read(path.join(dir,'src/parts/60-app.jsx'));
const seq=appsrc.slice(appsrc.indexOf('  const stopDexAttackPreviewSe = '),appsrc.indexOf('  const [uniqueSkillPointDrafts')).trim();
assert(seq.includes('setTimeout(resolve,step.ms)'));
const jig=`const root=ReactDOM.createRoot(document.getElementById('fixture')); let id='Floriel', state=null, dexAttackPreviewRunRef={current:0},dexAttackPreviewSeRef={current:null}, dwell=[],clicks=[],stops=0,missing=0,backs=0; let pending; window.qaMode='manual';
const setDexAttackPreview=v=>{state=v;ReactDOM.flushSync(render);};
${seq.replace('await new Promise(resolve=>setTimeout(resolve,step.ms))','await new Promise(resolve=>{dwell.push(step.ms); if(window.qaMode==="manual") pending=resolve; else setTimeout(resolve,step.ms);})')}
function render(){root.render(React.createElement(MonsterAttackPreviewScreen,{key:id,dexMonsterId:id,dexAttackPreview:state,unlockedMonsterIds:[id],masuMons:[],dexColorKey:null,getAtkSkillLevels:()=>[],getUniqueSkillLevels:()=>[],onMissing:()=>++missing,onBackToDetail:()=>++backs,onStopPreview:()=>{stops++;stopDexAttackPreview();},onPlayPreview:(mon,kind,atk,skill)=>{clicks.push([mon.id,kind,atk,skill]);return playDexAttackPreview(mon,kind,atk,skill)}}))}
window.qa={shared:compact=>{stopDexAttackPreview();const m=ALL_PLAYER_MONSTERS.Undine;ReactDOM.flushSync(()=>root.render(React.createElement('section',{style:{width:'260px',height:'280px',padding:'48px',background:'#101827',margin:'55px auto'}},React.createElement(BattleAttackMotionPreview,{image:dexMonsterArtImage(m,m.name,false,null),baseId:m.id,anim:attackMotionPreviewSequence(m.atkMotion,m.id,null)[0].anim,compact}))))},mount:m=>{stopDexAttackPreview();id=m;dwell=[];clicks=[];ReactDOM.flushSync(render)},next:()=>{if(!pending)return false;const p=pending;pending=null;p();return true},info:()=>({state,steps:dwell,clicks,stops,missing,backs}),list:()=>Object.keys(ALL_PLAYER_MONSTERS),seq:(mon,k,sk)=>{const m=ALL_PLAYER_MONSTERS[mon];return k==='unique'?attackMotionUniquePreviewSequence(m.atkMotion,m.id,sk):attackMotionPreviewSequence(m.atkMotion,m.id,sk)}, freeze:t=>{for(const a of document.getAnimations()){a.pause();a.currentTime=t;}document.body.getBoundingClientRect();},seedTheme:()=>screenThemeFor(null,screenThemeCategory('MONSTER_ATTACK_PREVIEW',false))};`;
let bundle=read(path.join(dir,'game-system.compiled.js'));
if(candidate){
 const base=process.env.BABEL_DIR||path.join(repo,'tools','node_modules'),babel=require(path.resolve(base,'@babel/core')),preset=require(path.resolve(base,'@babel/preset-react'));
 const a=bundle.indexOf("const DEX_IDLE_MOTION_KEY ="),z=bundle.indexOf('function RhythmInfoScreen(',a);
 assert(a>0&&z>a);bundle=bundle.slice(0,a)+babel.transformSync(read(candidate),{presets:[preset],configFile:false,babelrc:false,comments:false,sourceType:'script'}).code+'\n'+bundle.slice(z);
}
bundle=bundle.slice(0,bundle.lastIndexOf("const rootEl = document.getElementById('root');"));
const scripts=[...ind.matchAll(/<script[^>]*\bsrc="((?:data|vendor)\/[^"]+)"[^>]*>/g)].map(x=>'<script src="'+x[1]+'"></script>').join('');
const styles=[...ind.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/g)].map(x=>x[0]).join('');
const html='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="tailwind.css">'+styles+'</head><body><div id="root" style="width:100vw;height:100dvh"><div class="mh-app h-full w-full bg-slate-950 text-white overflow-hidden relative select-none font-sans" data-mh-view-rotation="false" data-mh-portrait-layout="false" data-phase-look="rich" data-fx-level="NORMAL" data-mh-theme="classic"><div id="fixture" class="relative z-10 h-full flex flex-col"></div></div></div>'+scripts+'<script src="qa-bundle.js"></script><script src="qa-jig.js"></script></body></html>';
const cases=[
 ['floriel','Floriel','unique','幽幻なる氷華の大輪',700],
 ['kenshi','KenshiMocchi','normal','ガッチャー・クロス',465],
 ['projectile','Undine','normal',null,248],
 ['area','Ark','normal','神光よ汚れを祓え',535],
 ['floriel-charge','Floriel','unique','幽幻なる氷華の大輪',398]
];
const sizes=[[320,568],[390,844],[844,390]],records=[],dig=new Set();let cur;
const checkFrame=async(page,t)=>{await page.evaluate(t=>qa.freeze(t),t);return page.evaluate(()=>{
 const q=s=>document.querySelector(s),stage=q('[data-attack-preview-stage]'),art=q('[data-attack-preview-art]'),sr=stage.getBoundingClientRect(), get=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>+x.toFixed(2))}, vis=n=>{for(let i=n;i&&i!==document;i=i.parentElement){let c=getComputedStyle(i);if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.035)return false}return true}, imgs=[...art.querySelectorAll('img')].map(n=>({path:new URL(n.currentSrc).pathname,loaded:n.complete&&n.naturalWidth>0,box:get(n)}));
 const fx=[...document.querySelectorAll('[data-btfx],.water-burst-motion__shot,.water-burst-motion__impact>*,.kenshi-twin-slash__blade,.kenshi-twin-slash__speed,.kenshi-twin-slash__impact>*,.kenshi-twin-slash__shard,.ark-holy-rain__ray,.ark-holy-rain__impact>*,.ark-holy-rain__spark')].filter(vis).map(n=>({frame:n.dataset.btfxFrame,type:n.dataset.btfx||n.className||n.parentElement.className,box:get(n)})); 
 return {stage:get(stage),art:get(art),images:imgs,fx,overflow:document.documentElement.scrollWidth>innerWidth,state:qa.info().state,css:[...new Set(document.getAnimations().map(a=>a.animationName).filter(Boolean))],theme:qa.seedTheme(),dpr:devicePixelRatio,inner:[innerWidth,innerHeight],errors:window.errs||[]};
})};
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});try{
 for(const [width,height] of (process.env.QA_SHARED_ONLY?[[390,844]]:sizes)){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP'}),errs=[],miss=[];p.on('pageerror',e=>{errs.push(String(e));console.error(e.message)});
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='localhost'){throw Error('outbound request: '+u.hostname);}
 const rel=decodeURIComponent(u.pathname.slice(1));let body={'':html,'qa-bundle.js':bundle,'qa-jig.js':jig}[rel];if(body!==undefined)return r.fulfill({contentType:rel?'application/javascript':'text/html',body});
 let f=path.resolve(dir,rel);if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)){miss.push(rel);return r.fulfill({status:404,body:''})}if(rel.startsWith('images/')||rel.startsWith('audio/'))dig.add(rel);return r.fulfill({path:f});
 });
 await p.goto('http://localhost/',{waitUntil:'load'});await p.waitForFunction(()=>window.qa,{timeout:10000});
 if(process.env.QA_SHARED_ONLY){
  await p.evaluate(()=>qa.mount('Floriel')); await p.locator('[data-skill-motion="幽幻なる氷華の大輪"]').click();await p.waitForFunction(()=>!!qa.info().state);await p.evaluate(()=>qa.next());await p.waitForFunction(()=>qa.info().steps.length===2);
  for(const compact of [true,false]){await p.evaluate(compact=>qa.shared(compact),compact);await p.evaluate(()=>Promise.all([...document.images].map(n=>n.decode())));await p.evaluate(()=>qa.freeze(248));const name=compact?'monsuc-compact':'debug-default';assert.equal(await p.locator('[data-dex-theater],[data-dex-skill-stage],[data-battle-fx-renew]').count(),0);const buf=await p.screenshot({path:path.join(out,label+'-shared-'+name+'.png')});console.log(JSON.stringify({label,name,rawScreenshotSha256:crypto.createHash('sha256').update(buf).digest('hex'),missingAssets:[...new Set(miss)],errors:errs}));}
  await p.close();continue;}
 for(const [key,id,kind,skill,t] of cases){
 cur=label+'-'+key+'-'+width;await p.evaluate(id=>qa.mount(id),id);await p.locator('[data-attack-preview-stage]').waitFor();
 const spec=await p.evaluate(([id,k,s])=>qa.seq(id,k,s),[id,kind,skill]);
 const before=await p.locator('[data-attack-preview-stage]').boundingBox();let btn=p.locator(skill?'[data-skill-motion="'+skill+'"]':'[data-attack-preview-play="'+kind+'"]');
 if(!await btn.count()||!await btn.isVisible()){const open=p.getByRole('button',{name:/技を選ぶ|技一覧/});if(await open.count())await open.first().click();}
 await btn.click({timeout:3500});await p.waitForFunction(()=>qa.info().state);
 if(spec.length===2 && key!=='floriel-charge'){await p.evaluate(()=>qa.next());await p.waitForFunction(()=>qa.info().steps.length===2);}
 await p.waitForLoadState('networkidle',{timeout:8000});await p.evaluate(()=>Promise.all([...document.images].map(n=>n.decode().catch(()=>{}))));
 let res=await checkFrame(p,t);if(key==='floriel'){assert(res.fx.some(f=>f.frame==='2'),'expected third sprite frame')}if(key==='area'){assert(res.fx.some(f=>String(f.type).includes('__ray')))}assert.deepEqual(await p.evaluate(()=>qa.info().steps),spec.slice(0,key==='floriel-charge'?1:spec.length).map(x=>x.ms));assert.equal((await p.evaluate(()=>qa.info())).missing,0);assert(res.images.length>0&&res.images.every(x=>x.loaded));assert(!res.overflow);assert.deepEqual(errs,[]);
 const shot=path.join(out,cur+'.png');await p.screenshot({path:shot,animations:'allow'});if(key==='floriel-charge'){await p.evaluate(()=>qa.next());await p.waitForFunction(()=>qa.info().steps.length===2);}const end=await p.evaluate(()=>{qa.next();return true});await p.waitForFunction(()=>!qa.info().state);
 const finish=await p.evaluate(()=>qa.info());const timing=width===390?await (async()=>{await p.evaluate(()=>window.qaMode='wall');const replay=p.locator('[data-dex-motion-replay]');const from=Date.now();await (await replay.count()?replay:btn).click({timeout:4000});await p.waitForFunction(()=>!!qa.info().state);await p.waitForFunction(()=>!qa.info().state,undefined,{timeout:6000});const measured=Date.now()-from;const info=await p.evaluate(()=>qa.info());assert.deepEqual(info.steps.slice(-spec.length),spec.map(s=>s.ms));assert.equal(info.clicks.length,2);
if(await replay.count()){const close=p.locator('[data-dex-motion-close]');await replay.click();await p.waitForFunction(()=>!!qa.info().state);await close.click();await p.waitForFunction(()=>!qa.info().state);assert.equal(await replay.count(),0);assert(await btn.isVisible());assert.equal(await p.evaluate(()=>qa.info().backs),0)}else{assert(await btn.isEnabled());}
await p.evaluate(()=>window.qaMode='manual');return {actualWallClockMs:measured,expectedSequenceMs:spec.reduce((z,s)=>z+s.ms,0),repeated:true};})():null;assert.equal(finish.clicks.length,1);const rec={label,width,height,key,id,kind,skill,t,timing,steps:spec,before,candidateSha256:candidate?crypto.createHash('sha256').update(read(candidate)).digest('hex'):null,taken:res,missingAssets:[...new Set(miss)],errors:errs.slice(),callbacks:finish};records.push(rec);console.log(JSON.stringify({key:cur,stage:res.stage,art:res.art,fx:res.fx.length,images:res.images.length,miss:rec.missingAssets}));fs.writeFileSync(path.join(out,label+'-metrics.json'),JSON.stringify(records,null,2));
 }
 await p.close();
 }
 fs.writeFileSync(path.join(out,label+'-assets.json'),JSON.stringify([...dig].sort().map(rel=>[rel,crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,rel))).digest('hex')]),null,2));
}finally{await b.close()}})().catch(e=>{console.error('CASE',cur,e);process.exitCode=1})
