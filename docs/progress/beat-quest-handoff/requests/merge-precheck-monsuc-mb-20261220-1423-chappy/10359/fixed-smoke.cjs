'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
const deps='/workspace/shared/xmas-integrated-qa/source/tools/node_modules';
const babel=require(deps+'/@babel/core');
const jsx=require(deps+'/@babel/plugin-transform-react-jsx');
const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const source=fs.readFileSync('monster-hero/src/parts/56-monhero-success-arena.jsx','utf8');
const art=fs.readFileSync('monster-hero/src/parts/15-dye-and-art.jsx','utf8');
const fighter=source.slice(source.indexOf('function MsaFighter('),source.indexOf('// 1行ぶんの効果音'));
const form=art.slice(art.indexOf('const MONSTER_BEFORE_ARTS ='),art.indexOf('const _dyedColorsOf ='));
const compiled=babel.transformSync(fighter,{plugins:[jsx],babelrc:false,configFile:false}).code;
const vendor='/workspace/shared/xmas-integrated-qa/source/monster-hero/vendor';
(async()=>{
 const b=await chromium.launch({executablePath:'/workspace/shared/xmas-home-guide-agent/.browser/chrome-headless-shell-linux64/chrome-headless-shell'});
 try{
  const p=await b.newPage();
  await p.route('**/*',r=>r.abort());
  await p.setContent('<style>@keyframes mhFormFlash{from{opacity:.2}to{opacity:1}}</style><div id="root"></div>');
  for(const n of ['react.production.min.js','react-dom.production.min.js'])await p.addScriptTag({path:vendor+'/'+n});
  await p.addScriptTag({content:`
const {useRef,useEffect}=React, FLORIEL_OPEN=true, FLORIEL_BASE_IMG='/fixture-before.webp', MSA_GUTS_TIRED=15;
const mscMonImg=sp=>'/fixture-'+sp+'.webp';
const msaMotionMs=()=>({hit:0});
${form}
function DyedMonsterImage(p){return React.createElement('img',{src:p.src,className:p.className,'data-selected-colors':JSON.stringify(_dyeColorsForArt(p.baseId,p.src,p.masuColors))});}
${compiled}
const root=ReactDOM.createRoot(document.getElementById('root'));
const fixtureColors=['red',null,'cyan',null,'blue','violet'];
let flash=0; document.addEventListener('animationstart',e=>{if(e.animationName==='mhFormFlash')flash++;});
const anim=Element.prototype.animate;Element.prototype.animate=function(k,o){if(o?.duration===320)flash++;return anim.call(this,k,o);};
window.render=(s)=>{
 const colors=s.dye==='both'?withMonsterBeforeColors(fixtureColors,['green']):s.dye==='after'?fixtureColors:[];
 const member={species:s.species||'Floriel',name:'fixture',colors};
 ReactDOM.flushSync(()=>root.render(React.createElement(MsaFighter,{side:s.side||'A',member,x:.2,hpNow:100,foeX:{x:.7,w:390},reduce:!!s.reduce,idleOk:false,e:s.e,fx:{pre:0,stop:0},motionOn:true})));
 const img=document.querySelector('img');return {src:img.getAttribute('src'),dye:JSON.parse(img.dataset.selectedColors||'[]'),flashStyle:img.style.animation||null};
};
window.readFlash=()=>flash;
`});
  const cases=[];
  for(const side of ['A','B'])for(const dye of ['none','after','both'])for(const phase of ['neutral','ownTech','foeTech','guard']){
   const opp=side==='A'?'B':'A';
   const e=phase==='neutral'?{k:0}:phase==='guard'?{k:1,side,ev:'guard'}:{k:2,side:phase==='ownTech'?side:opp,ev:'tech',hit:true};
   const got=await p.evaluate(windowArgs=>window.render(windowArgs),{side,dye,e,reduce:true});
   const expected=phase==='ownTech'?'/fixture-Floriel.webp':'/fixture-before.webp';
   assert.equal(got.src,expected,JSON.stringify({side,dye,phase}));
   assert.equal(got.dye.some(Boolean),phase==='ownTech'?dye!=='none':dye==='both');
   cases.push({side,dye,phase,result:'pass'});
  }
  for(const variant of [{species:'Mocchi'},{species:'Ark',dye:'after'}]){
   const got=await p.evaluate(s=>window.render(s),{...variant,e:{k:3,side:'A',ev:'guard'}});
   assert.equal(got.src,'/fixture-'+variant.species+'.webp');
   assert.equal(got.flashStyle,null);
  }
  const starts=[];
  for(const e of [{k:11,ev:'start'},{k:12,ev:'guard',side:'A'},{k:13,ev:'charge',side:'A'},{k:14,ev:'tech',side:'A'}]){
   const g=await p.evaluate(e=>window.render({e}),e);
   await p.waitForTimeout(100);
   starts.push({ev:e.ev,src:g.src,flashCount:await p.evaluate(()=>window.readFlash())});
  }
  // Each consecutive unchanged pre-form event must not be treated as a switch.
  const falseFlashes=starts.slice(1,3).filter((x,i)=>x.flashCount>starts[i].flashCount).length;
  console.log(JSON.stringify({selectionCases:cases.length+2,starts,falseFlashes,scope:'Exact rebased MsaFighter and main form helpers; fixture art/dye wrapper, no full arena.'},null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
