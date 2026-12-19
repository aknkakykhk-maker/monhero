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
window.qa={mount:m=>{stopDexAttackPreview();id=m;dwell=[];clicks=[];ReactDOM.flushSync(render)},next:()=>{if(!pending)return false;const p=pending;pending=null;p();return true},info:()=>({state,steps:dwell,clicks,stops,missing,backs}),lists:m=>skillMotionListsOf(ALL_PLAYER_MONSTERS[m]),list:()=>Object.keys(ALL_PLAYER_MONSTERS),seq:(mon,k,sk)=>{const m=ALL_PLAYER_MONSTERS[mon];return k==='unique'?attackMotionUniquePreviewSequence(m.atkMotion,m.id,sk):attackMotionPreviewSequence(m.atkMotion,m.id,sk)}, freeze:t=>{for(const a of document.getAnimations()){a.pause();a.currentTime=t;}document.body.getBoundingClientRect();},seedTheme:()=>screenThemeFor(null,screenThemeCategory('MONSTER_ATTACK_PREVIEW',false))};`;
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
const cases=[['kenshi','KenshiMocchi','normal','ガッチャー・クロス',240],['ark','Ark','normal',null,0],['projectile','Undine','normal',null,0]]; const sizes=[[320,568],[390,844],[844,390]],dig=new Set();let cur;(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});try{
 for(const [width,height] of sizes){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP'}),errs=[],miss=[];p.on('pageerror',e=>{errs.push(String(e));console.error(e.message)});
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='localhost'){throw Error('outbound request: '+u.hostname);}
 const rel=decodeURIComponent(u.pathname.slice(1));let body={'':html,'qa-bundle.js':bundle,'qa-jig.js':jig}[rel];if(body!==undefined)return r.fulfill({contentType:rel?'application/javascript':'text/html',body});
 let f=path.resolve(dir,rel);if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)){miss.push(rel);return r.fulfill({status:404,body:''})}if(rel.startsWith('images/')||rel.startsWith('audio/'))dig.add(rel);return r.fulfill({path:f});
 });
 await p.goto('http://localhost/',{waitUntil:'load'});await p.waitForFunction(()=>window.qa,{timeout:10000});

 const flCases=await p.evaluate(()=>qa.lists('Floriel').flatMap(([kind,label,names])=>names.map((name,i)=>[kind,i,name])));
 for(const [kind,index,skill] of flCases){
 const id='Floriel';cur=label+'-'+width+'-'+kind+'-'+index;await p.evaluate(id=>qa.mount(id),id);
 const spec=await p.evaluate(([id,k,s])=>qa.seq(id,k,s),[id,kind,skill]);
 let btn=p.locator('[data-skill-motion="'+skill+'"]');
 if(!await btn.count()||!await btn.isVisible()){const open=p.getByRole('button',{name:/技を選ぶ|技一覧/});if(await open.count())await open.first().evaluate(e=>e.click());}
 await btn.first().evaluate(e=>e.click());await p.waitForFunction(()=>qa.info().state);
 if(spec.length===2){await p.evaluate(()=>qa.next());await p.waitForFunction(()=>qa.info().steps.length===2);}
 await p.waitForFunction(()=>document.querySelector('[data-battle-fx-renew]'));
 const rec=await p.evaluate(({ceil})=>{
 const stage=document.querySelector('[data-attack-preview-stage]'), art=stage.querySelector('[data-attack-preview-art]'), r=stage.getBoundingClientRect();
 const past=[];let visible=0;const bounds=[1e3,1e3,1e3,1e3];
 const hull=[[0.32031, 0.94727], [0.1875, 0.50781], [0.17969, 0.44531], [0.17969, 0.36523], [0.20312, 0.30469], [0.20703, 0.29688], [0.24805, 0.21875], [0.25195, 0.21289], [0.40039, 0.05273], [0.4043, 0.04883], [0.44141, 0.02734], [0.49805, 0.00977], [0.5, 0.00977], [0.55859, 0.02734], [0.5918, 0.04883], [0.5957, 0.05273], [0.75, 0.2168], [0.75391, 0.22266], [0.79297, 0.29688], [0.79492, 0.30078], [0.81836, 0.36328], [0.82031, 0.43555], [0.82031, 0.44336], [0.8125, 0.50586], [0.67773, 0.94922], [0.67188, 0.95508], [0.65625, 0.96289], [0.64453, 0.9668], [0.63672, 0.96875], [0.62695, 0.9707], [0.53711, 0.98828], [0.46289, 0.98828], [0.37109, 0.9707], [0.35547, 0.9668], [0.33789, 0.96094], [0.33008, 0.95703], [0.32422, 0.95312], [0.32227, 0.95117]],actor=[1e3,1e3,1e3,1e3];let exact=0,best=0,too=[],when=[];
 const imgs=[...art.querySelectorAll('img')];
 function poly(img){
 let M=new DOMMatrix(),layers=[];for(let n=img;n;n=n.parentElement)layers.push(n);
 for(const n of layers.reverse()){const c=getComputedStyle(n);if(+c.opacity<.10||c.display==='none'||c.visibility==='hidden')return false;
 if(c.rotate!=='none'){const parts=c.rotate.split(' ');M.rotateSelf(parseFloat(parts.at(-1)));}
 if(c.scale!=='none'){const [a,b]=c.scale.split(' ').map(Number);M.scaleSelf(a,isFinite(b)?b:a);}
 if(c.transform!=='none')M.multiplySelf(new DOMMatrix(c.transform));
 }
 let w=img.offsetWidth,h=img.offsetHeight;const x=[0,w*M.a,h*M.c,w*M.a+h*M.c],y=[0,w*M.b,h*M.d,w*M.b+h*M.d];let box=img.getBoundingClientRect();
 // Use real transformed element rect to absorb offsets, css transform-origin and translates. Basis accounts for rotation/skew.
 if(!w||!h||!box.width||!box.height)return false;
 let d=Math.max(Math.abs(box.width-(Math.max(...x)-Math.min(...x))),Math.abs(box.height-(Math.max(...y)-Math.min(...y))));best=Math.max(best,d);
 if(d>1.2)return false;
 const ox=box.x-Math.min(...x),oy=box.y-Math.min(...y);
 const size=Math.min(w,h),xx=(w-size)/2,yy=(h-size)/2;
 let lo=[1e3,1e3,1e3,1e3];
 for(const [vx,vy] of hull){const X=size*vx+xx,Y=size*vy+yy;const dx=M.a*X+M.c*Y+ox,dy=M.b*X+M.d*Y+oy;[dx-r.left,r.right-dx,dy-r.top,r.bottom-dy].forEach((v,i)=>lo[i]=Math.min(lo[i],v));}
 return lo;
 }
 const fx=[...document.querySelectorAll('[data-btfx]')];
 for(let ms=0;ms<ceil;ms+=16){qa.freeze(ms);
 for(const img of imgs){const rects=poly(img);if(rects){exact++;rects.forEach((v,i)=>{if(v<actor[i]){when[i]=ms;actor[i]=Math.round(v*10)/10}})}}for(const n of fx){const c=getComputedStyle(n);if(+c.opacity<.1)continue;++visible;const box=n.getBoundingClientRect();
 [box.left-r.left,r.right-box.right,box.top-r.top,r.bottom-box.bottom].forEach((v,i)=>bounds[i]=Math.min(bounds[i],Math.round(v*10)/10));}}
 return {sheets:fx.length,visible,bounds,actor,when,exact,best};},{ceil:spec.at(-1).ms});
 console.log(cur,JSON.stringify(rec));await p.evaluate(()=>qa.next());await p.waitForFunction(()=>!qa.info().state);}
 await p.close();}
 }finally{await b.close()}})().catch(e=>{console.error(cur,e);process.exitCode=1});
