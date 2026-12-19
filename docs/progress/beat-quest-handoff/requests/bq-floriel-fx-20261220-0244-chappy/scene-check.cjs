'use strict';
// node scene-check.cjs <candidate checkout> <directory containing served game assets> <report dir>
// Install react, react-dom, esbuild, playwright-core in NODE_PATH; set CHROMIUM to an available executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),A=require('node:assert/strict');
const esbuild=require('esbuild'),{chromium}=require('playwright-core'),[root,assets,out]=process.argv.slice(2);
const read=x=>fs.readFileSync(path.join(root,'monster-hero',x),'utf8');
const body=read('src/parts/39-beat-quest-battle.jsx'),ren=read('src/parts/24-battle-fx-renew.jsx'),mon=read('data/ally-monsters.js'),turn=read('src/parts/39-beat-quest-turn.jsx');
function slice(s,a,b){let x=s.indexOf(a),y=s.indexOf(b,x+1);if(x<0||y<0)throw Error('source moved '+a);return s.slice(x,y);}
const n=JSON.parse(mon.match(/Floriel:\s*(\["雪芽[^\]]+\])/)[1]),u=JSON.parse(mon.match(/names:(\["戴け凍て星[^\]]+\])/)[1]);
const selfSrc=slice(turn,'const BEAT_QUEST_FLORIEL_SELF_MOTION =','const beatQuestFlorielSelfCard =');
const field='images/ui/beat-quest-battle/battle-bg.png';
const scene=slice(body,'const BEAT_QUEST_SCENE_MS =','// 演奏中の札(');
const css=slice(body,'const BEAT_QUEST_BATTLE_CSS =','// 攻撃の動き(PLAN');
const src=`const React=require('react'),{createRoot}=require('react-dom/client');
${selfSrc}
const names={n:${JSON.stringify(n)},u:${JSON.stringify(u)}},beatQuestWeaponNamesOf=()=>names;
const self=Object.entries(BEAT_QUEST_FLORIEL_SELF_MOTION).map(([id,k])=>({id,name:names[k[0]][+k[1]-1]})), beatQuestTechsOf=()=>self;
const BATTLE_FX_RENEW_SHEETS=Object.freeze(${ren.match(/const BATTLE_FX_RENEW_SHEETS = Object.freeze\((\{[\s\S]*?\})\);/)[1]});
const BATTLE_FX_RENEW_SE_LAZY=Object.freeze(${ren.match(/const BATTLE_FX_RENEW_SE_LAZY = Object.freeze\((\{[\s\S]*?\})\);/)[1]});
const BATTLE_FX_RENEW_FLORIEL=Object.freeze(${ren.match(/const BATTLE_FX_RENEW_FLORIEL = Object.freeze\((\{[\s\S]*?\})\);/)[1]});
const beatQuestSplitOf=(b,l)=>({fin:l.v}),beatQuestMonName=sp=>sp==='Floriel'?'フロリエル':'モッチー';
const beatQuestMonImg=sp=>sp==='Floriel'?'images/monsters/floriel.png':'images/monsters/mocchi.png',beatQuestMonOf=sp=>({imgUrl:beatQuestMonImg(sp)});
const beatQuestFaceSrc=sp=>beatQuestMonImg(sp);
const BeatQuestBodyImage=({className,src})=><img className={className} alt="" src={src}/>;
const beatQuestStoryBattleBgStyle=()=>({'--bq-ch2-battle-bg':'url(${field})'});
const called=[],Audio_={fgPlaySeFile:(src,{wanted}={})=>{called.push({src,wanted});return Promise.resolve({stop:()=>called.push({stopped:src})});}};
${css}
${scene}
const root=createRoot(document.getElementById('root'));let count=0;
window.results={names,self,called,rule:(b,l)=>beatQuestFlorielScene(b,l),se:beatQuestSceneSe,render(o){
 const k=o.k||'u8',tech=names[k[0]][+k[1]],id=o.id||'wq:demo:'+k[0];
 const last={k:'ally',i:0,tech,id,rate:88,v:o.v??850,habit:'crit',...(o.last||{})};
 const b={members:[{sp:o.sp||'Floriel',colors:o.colors||[],hp:100,hpMax:100}],run:o.run||{story:3,seed:1},foe:{sp:'Mocchi',hp:100,hpMax:950},log:[last]};
 root.render(<><style>{BEAT_QUEST_BATTLE_CSS}</style><BeatQuestScene key={++count} b={b} onDone={()=>root.render(null)} /></>);
}};
`;
(async()=>{const build=await esbuild.build({stdin:{contents:src,loader:'jsx',resolveDir:require.resolve('react').split('/node_modules/')[0]},nodePaths:require.resolve.paths('react'),bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}});
const data=build.outputFiles[0].contents;
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost/').pathname;
if(url==='/'){res.setHeader('content-type','text/html;charset=utf-8');return res.end('<style>body{margin:0;color:white;font-family:sans-serif}</style><div id=root></div><script src=/test.js></script>');}
if(url==='/test.js'){res.setHeader('content-type','application/javascript');return res.end(data);}
if(!/^\/(images|audio)\//.test(url)){res.writeHead(404);return res.end();}
const f=path.join(assets,url);if(!fs.existsSync(f)){res.writeHead(404);return res.end();} res.end(fs.readFileSync(f));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage'],headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto('http://127.0.0.1:'+server.address().port);
const counts=await p.evaluate(async()=>{const {rule, names,self,se}=results,keyset=new Set(),selfset=new Set();
const b={members:[{sp:'Floriel'}],run:{story:3}}, base={k:'ally',i:0,rate:88,v:300};
const ac=new AudioContext();let minMs=Infinity;
for(const [slot,l] of Object.entries(names)) for(const [i,tech] of l.entries()) {
 const last={...base,tech,id:'wq:test:'+slot}, f=rule(b,last);if(!f||f.key!==slot+i)throw Error('missing '+slot+i);
 keyset.add(f.sheet+'|'+f.src);
 const image=new Image();image.src=f.sheet;await image.decode();if(image.naturalWidth!==4*image.naturalHeight)throw Error('not four horizontal cells');
 const buf=await ac.decodeAudioData(await(await fetch(f.src)).arrayBuffer());minMs=Math.min(minMs,buf.duration*1000);
 if(se(last,f).filter(s=>s.local).length!==1)throw Error('wrong sound count');
 for(const q of [{...b,run:{}},{...b,members:[{sp:'Ark'}]}]) if(rule(q,last))throw Error('leak');
 if(rule(b,{...last,k:'foe'})||rule(b,{...last,id:'wq:test:f'})||rule(b,{...last,tech:'神剣よ断罪を下せ'}))throw Error('wrong move accepted');
}
for(const l of self){const f=rule(b,{...base,tech:l.name,id:l.id}); if(!f)throw Error('self missing');selfset.add(f.key);}
await ac.close();return {assetPairs:keyset.size,selfKeys:selfset.size,minAudioMs:Math.floor(minMs)};});A.equal(counts.assetPairs,18);A.equal(counts.selfKeys,17);
const screens=[];
for(const [w,h] of [[320,568],[390,844],[844,390]]){
 await p.setViewportSize({width:w,height:h});
 await p.evaluate(()=>results.render({k:'u8'}));await p.waitForSelector('[data-bq-floriel-fx="u8"]',{state:'attached'});
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('.mhqs img')).every(i=>i.complete&&i.naturalWidth>0));
 const row=await p.evaluate(()=>{const sheet=document.querySelector('[data-bq-floriel-fx]'),box=sheet.getBoundingClientRect(),ani=sheet.getAnimations()[0],pose=document.querySelector('.bq-floriel-armed'),bouquet=document.querySelector('.bq-floriel-bouquet');
 if(!document.querySelector('[data-bq-floriel-armed-ready]')) throw Error('missing armed');
 const set=(t)=>document.querySelectorAll('.mhqs,.mhqs *').forEach(e=>e.getAnimations().forEach(a=>{a.pause();a.currentTime=t;}));
 const frames=[945,1140,1351,1610].map(t=>{set(t);return getComputedStyle(sheet).backgroundPositionX;});set(1351);
 const both=[getComputedStyle(bouquet).opacity,getComputedStyle(pose).opacity];set(1480);
 return {frames,both,post:[getComputedStyle(bouquet).opacity,getComputedStyle(pose).opacity],bounds:[box.left,box.top,box.right,box.bottom],stage:[innerWidth,innerHeight]};});
 A.deepEqual(row.frames,['0%','33.3333%','66.6667%','100%']);A.deepEqual(row.both,['0','1']);A.deepEqual(row.post,['1','0']);
 A(row.bounds[0]>=0&&row.bounds[1]>=0&&row.bounds[2]<=w&&row.bounds[3]<=h);
 const freezeHit=()=>p.evaluate(()=>document.querySelectorAll('.mhqs,.mhqs *').forEach(e=>e.getAnimations().forEach(a=>{a.pause();a.currentTime=1351;})));
 await freezeHit();await p.screenshot({path:path.join(out,'floriel-bq-'+w+'x'+h+'.png')});screens.push(row);
 if(w!==320){
   await p.evaluate(()=>results.render({k:'u5',id:results.self.find(t=>t.name===results.names.u[5]).id,last:{k:'heal',onAttack:true}}));
   await p.waitForSelector('[data-bq-floriel-fx="u5"]',{state:'attached'});await freezeHit();
   const source=await p.locator('[data-bq-floriel-fx]').evaluate(e=>({self:e.parentElement.className,bounds:e.getBoundingClientRect().toJSON(),frame:getComputedStyle(e).backgroundPositionX}));
   A.equal(source.self,'shake'); A.equal(source.frame,'66.6667%'); A(source.bounds.left>=0 && source.bounds.right<=w && source.bounds.top>=0 && source.bounds.bottom<=h);
   await p.screenshot({path:path.join(out,'floriel-bq-heal-'+w+'x'+h+'.png')});
 }
}
await p.evaluate(()=>results.render({k:'u8',colors:['#ff9900']}));await p.waitForFunction(()=>!document.querySelector('.bq-floriel-armed'));A.equal(await p.locator('[data-bq-floriel-fx]').count(),1);
await p.clock.install();await p.evaluate(()=>{results.called.length=0;results.render({k:'u5'});});await p.waitForSelector('[data-bq-floriel-fx="u5"]',{state:'attached'});
await p.clock.runFor(450);let sound=await p.evaluate(()=>results.called.filter(c=>c.wanted).map(x=>x.src));A(sound.includes('audio/se-bt-floriel-u6.mp3'));
await p.locator('.mhqs').dispatchEvent('click');await p.clock.runFor(2000);
A(await p.evaluate(()=>results.called.some(c=>c.stopped==='audio/se-bt-floriel-u6.mp3')));A.deepEqual(errors,[]);
const report={...counts,viewports:screens,stoppedEarly:true,dyedKeepsColor:true,consoleErrors:errors,browser:browser.version()};fs.writeFileSync(path.join(out,'scene-results.json'),JSON.stringify(report,null,2)+'\n');console.log(report);
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
