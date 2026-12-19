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
window.qa={mount:m=>{stopDexAttackPreview();id=m;dwell=[];clicks=[];ReactDOM.flushSync(render)},next:()=>{if(!pending)return false;const p=pending;pending=null;p();return true},info:()=>({state,steps:dwell,clicks,stops,missing,backs}),list:()=>Object.keys(ALL_PLAYER_MONSTERS),seq:(mon,k,sk)=>{const m=ALL_PLAYER_MONSTERS[mon];return k==='unique'?attackMotionUniquePreviewSequence(m.atkMotion,m.id,sk):attackMotionPreviewSequence(m.atkMotion,m.id,sk)}, freeze:t=>{for(const a of document.getAnimations()){a.pause();a.currentTime=t;}document.body.getBoundingClientRect();},seedTheme:()=>screenThemeFor(null,screenThemeCategory('MONSTER_ATTACK_PREVIEW',false))};`;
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
const cases=[['eiki','Eiki','normal',null,0],['mia','Mia','normal',null,0],['pandora','Pandora','normal',null,0]]; const sizes=[[320,568],[390,844],[844,390]],dig=new Set();let cur;(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});try{
 for(const [width,height] of sizes){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP'}),errs=[],miss=[];p.on('pageerror',e=>{errs.push(String(e));console.error(e.message)});
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='localhost'){throw Error('outbound request: '+u.hostname);}
 const rel=decodeURIComponent(u.pathname.slice(1));let body={'':html,'qa-bundle.js':bundle,'qa-jig.js':jig}[rel];if(body!==undefined)return r.fulfill({contentType:rel?'application/javascript':'text/html',body});
 let f=path.resolve(dir,rel);if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)){miss.push(rel);return r.fulfill({status:404,body:''})}if(rel.startsWith('images/')||rel.startsWith('audio/'))dig.add(rel);return r.fulfill({path:f});
 });
 await p.goto('http://localhost/',{waitUntil:'load'});await p.waitForFunction(()=>window.qa,{timeout:10000});
 for(const [key,id,kind,skill,t] of cases){
 cur=label+'-'+key+'-'+width;await p.evaluate(id=>qa.mount(id),id);
 const spec=await p.evaluate(([id,k,s])=>qa.seq(id,k,s),[id,kind,skill]);
 let btn=p.locator(skill?'[data-skill-motion="'+skill+'"]':'[data-attack-preview-play="'+kind+'"]');
 if(!await btn.count()||!await btn.isVisible()){const open=p.getByRole('button',{name:/技を選ぶ|技一覧/});if(await open.count())await open.first().click();}
 await btn.click({timeout:3500});await p.waitForFunction(()=>qa.info().state);

 await p.waitForFunction(()=>qa.info().state);
 const rec=await p.evaluate(({hull,key,ceil})=>{
 const stage=document.querySelector('[data-attack-preview-stage]'),art=stage.querySelector('[data-attack-preview-art]'),r=stage.getBoundingClientRect();
 const motion=art.querySelector('img'); if(!motion)throw Error('Noimg');
 const parent=key==='kenshi'?art.querySelector('.kenshi-twin-slash'):null;
 const qs=['.eiki-sakura__petal','.mia-song-notes__stage i','.mia-song-notes__note','.mia-song-notes__mic-base','.mia-song-notes__spark','.mia-song-notes__waves i','.mia-song-notes__impact-ring','.pandora-dual-bolt','.pandora-dual-orb','.pandora-dual-strike__bolt','.pandora-dual-strike__ring','.kenshi-twin-slash__blade','.kenshi-twin-slash__shard','.kenshi-twin-slash__speed','.kenshi-twin-slash__impact-ring','.ark-holy-rain__sky','.ark-holy-rain__ray','.ark-holy-rain__impact-ring','.water-burst-motion__shot','.water-burst-motion__impact'];
 const tags=[...art.querySelectorAll(qs.join(','))];const members={};
 if(parent){const hullParent=document.createElement('span'); hullParent.style.cssText='position:absolute;inset:0;pointer-events:none';parent.appendChild(hullParent);
 for(const [x,y] of hull){const pt=document.createElement('i');pt.style.cssText='position:absolute;width:0;height:0;left:'+100*x+'%;top:'+100*y+'%';pt.setAttribute('data-hull','');hullParent.appendChild(pt); tags.push(pt)}}
 for(let ms=0;ms<ceil;ms+=8){qa.freeze(ms);for(const n of tags){
 if(!n.hasAttribute('data-hull')){let vis=true;for(let a=n;a&&a!==art;a=a.parentElement){const c=getComputedStyle(a);if(+c.opacity<.1||c.display==='none'||c.visibility==='hidden'){vis=false;break}}if(!vis)continue}
 const k=n.hasAttribute('data-hull')?'actor':n.className;const box=n.getBoundingClientRect();const g=[box.left-r.left,r.right-box.right,box.top-r.top,r.bottom-box.bottom];let m=members[k]||(members[k]=[[1e9,0],[1e9,0],[1e9,0],[1e9,0]]);for(let i=0;i<4;i++)if(g[i]<m[i][0])m[i]=[Math.round(g[i]*10)/10,ms];}}
 return {width:r.width,height:r.height,members,monSrc:motion.src};},{hull:[[0.12201, 0.76555], [0.172249, 0.102871], [0.186603, 0.074163], [0.188995, 0.07177], [0.521531, 0.050239], [0.815789, 0.07177], [0.820574, 0.076555], [0.830144, 0.095694], [0.832536, 0.102871], [0.87799, 0.770335], [0.87799, 0.77512], [0.866029, 0.799043], [0.856459, 0.813397], [0.84689, 0.825359], [0.834928, 0.839713], [0.741627, 0.942584], [0.739234, 0.944976], [0.73445, 0.947368], [0.72488, 0.949761], [0.710526, 0.952153], [0.688995, 0.954545], [0.311005, 0.954545], [0.287081, 0.952153], [0.272727, 0.949761], [0.263158, 0.947368], [0.258373, 0.944976], [0.255981, 0.942584], [0.165072, 0.842105], [0.15311, 0.827751], [0.145933, 0.818182], [0.141148, 0.811005], [0.129187, 0.789474], [0.124402, 0.777512], [0.12201, 0.770335]],key,ceil:spec.at(-1).ms});
 console.log(cur,JSON.stringify(rec)); await p.evaluate(()=>qa.next());}
 await p.close();}
 }finally{await b.close()}})().catch(e=>{console.error(cur,e);process.exitCode=1});
