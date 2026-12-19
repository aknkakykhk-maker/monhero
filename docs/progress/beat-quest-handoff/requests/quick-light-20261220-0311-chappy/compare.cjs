'use strict';
// node compare.cjs /path/to/monhero <unmodified-git-ref>
const fs=require('fs'), path=require('path'), cp=require('child_process'), assert=require('assert/strict');
const repo=path.resolve(process.argv[2]||'repo'), base=process.argv[3]||'HEAD', app='monster-hero/src/parts/60-app.jsx';
const r=(n)=>require(require.resolve(n,{paths:[path.join(repo,'tools')]}));
const {chromium}=r('playwright'), babel=r('@babel/core'), preset=r('@babel/preset-react');
const before=cp.execFileSync('git',['-C',repo,'show',base+':'+app],{maxBuffer:10e6,encoding:'utf8'}), after=fs.readFileSync(path.join(repo,app),'utf8');
function cut(s,a,b) { const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j); }
function fixture(s) {
 const newer=s.includes('function makeBattleLogStore()');
 const logView=newer?'<BattleLogEntries store={battleLogStore} />':cut(s,'          <div data-battle-log-list ','\n          </div>')+'\n          </div>';
 const logState=cut(s,newer?'  const [battleLogStore]':'  const [battleLog,','  const [showQuitConfirm');
 const lineFuncs=cut(s,'  const battleLogLineFromPopup','  // ★運しだい');
 const clear=cut(s,'    if (w === 1) { '+(newer?'battleLogStore.clear();':'setBattleLog([]);'),'\n');
 const source=(newer?cut(s,'const BATTLE_LOG_LIMIT','function MonsterHeroGame()'):'const BATTLE_LOG_LIMIT=60;')+`
 const {useState,useRef}=React; const BATTLE_LOG_TONE_STYLE={}; const isQuickMode=(m)=>m==='quick',isTacticsMode=()=>false,isEnemyDamagePopupText=(t)=>/^\\d+$/.test(t);
 let timerJobs=[],totalTimers=0,renders=0,popupSetters=0,seed=12648430,rngCalls=0;
 const setTimeout=(fn,ms)=>{timerJobs.push(fn);totalTimers++;}; const battleMs=(ms)=>ms;
 Math.random=()=>{rngCalls++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const runBackgroundAllowedRef={current:true},gameStateNowRef={current:'HOME'},autoRepeatRef={current:true}; let runMode='quick';
 function Game(){renders++;
 const [popups,rawSetPopups]=useState([]);const setPopups=(u)=>{popupSetters++;rawSetPopups(u)};
 const popupSlotRef=useRef(null);
 `+logState+'\n'+lineFuncs+`
 window.actions={addPopup,pushBattleLog,setShowBattleLog,reset(w){`+clear+`},peek:()=>({popupCount:popups.length,log:(`+(newer?'battleLogStore.get()':'battleLog')+`).map(x=>[x.id,x.text,x.tone]),rngCalls,seed})};
 return <main>{showBattleLog&&(`+logView+`)}</main>; }
 const root=ReactDOM.createRoot(document.querySelector('#r'));
 const flush=fn=>ReactDOM.flushSync(fn);
 flush(()=>root.render(<Game/>));
 const fire=(i)=>actions.addPopup(String(100+i),'enemy','yellow',i%13===0?false:'hit '+i);
 function drain(){const jobs=timerJobs;timerJobs=[];for(const f of jobs)flush(f);}
 function sample(n){const a=renders,b=totalTimers,c=popupSetters;for(let i=0;i<n;i++)flush(()=>fire(i));const peak=actions.peek().popupCount;drain();
 return {renders:renders-a,queuedTimers:totalTimers-b,popupSetters:popupSetters-c,peak};}
 const hidden=sample(240);const state1=actions.peek();
 flush(()=>actions.setShowBattleLog(true));const visibleLog=()=>Array.from(document.querySelectorAll('[data-battle-log-list] li'),e=>e.textContent);
 const dom1=visibleLog(),openedRenders=renders;flush(()=>actions.pushBattleLog('opened','ally'));const openDelta=renders-openedRenders,dom2=visibleLog();
 flush(()=>actions.setShowBattleLog(false));
 runBackgroundAllowedRef.current=false;gameStateNowRef.current='BATTLE';const foreground=sample(16),state2=actions.peek();
 runMode='classic';autoRepeatRef.current=false;runBackgroundAllowedRef.current=true;gameStateNowRef.current='PROFILE';const nonQuick=sample(5);
 flush(()=>actions.setShowBattleLog(true));flush(()=>actions.reset(1));const clearedDom=visibleLog();flush(()=>actions.pushBattleLog('fresh','ally')); const state3=actions.peek();
 window.answer={hidden,foreground,nonQuick,openDelta,dom1,dom2,clearedDom,state1,state2,state3};`;
 return babel.transformSync(source,{presets:[[preset,{runtime:'classic'}]],babelrc:false,configFile:false}).code;
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const run=async s=>{const page=await browser.newPage();await page.setContent('<main id="r"></main>');for (const f of ['react.production.min.js','react-dom.production.min.js']) await page.addScriptTag({path:path.join(repo,'monster-hero/vendor',f)});await page.addScriptTag({content:fixture(s)});const v=await page.evaluate(()=>window.answer);await page.close();assert(v);return v;};
 const old=await run(before),newer=await run(after);
 for(const k of ['state1','state2','state3','dom1','dom2','clearedDom','foreground','nonQuick'])assert.deepEqual(newer[k],old[k],k);
 assert.equal(newer.state1.log.length,60);assert.equal(newer.dom1.length,60);assert.equal(newer.dom2.at(-1),'opened');assert.equal(newer.clearedDom.length,0);assert.deepEqual(newer.state3.log,[[1,'fresh','ally']]);
 assert.equal(old.hidden.queuedTimers,240);assert.equal(newer.hidden.queuedTimers,0);assert.equal(newer.hidden.renders,0);assert.equal(newer.openDelta,0);
 console.log(JSON.stringify({method:'isolated Chromium+shipped React18; extracted live game functions, not FPS or heap',hidden:{before:old.hidden,after:newer.hidden},logOpenedParentRenders:[old.openDelta,newer.openDelta],foreground:newer.foreground,nonQuick:newer.nonQuick,records:newer.dom1.length,orderAndRng:'identical',resetAndSubscribe:'pass'},null,2));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
