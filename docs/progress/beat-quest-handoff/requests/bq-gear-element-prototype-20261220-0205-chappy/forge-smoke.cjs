'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [repo,compiled,fixture,screenDir]=process.argv.slice(2), assets=path.resolve(repo,'monster-hero');
const pageSource=fs.readFileSync(path.join(assets,'index.html'),'utf8');
const src=fs.readFileSync(compiled,'utf8');
const marker=src.lastIndexOf("const rootEl = document.getElementById('root');");
assert(marker>=0,'could not find React mounting boundary');
const bundle=src.slice(0,marker);
const scripts=[...pageSource.matchAll(/<script[^>]*\bsrc="((?:data|vendor)\/[^"]+)"[^>]*>/g)].map(x=>'<script src="'+x[1]+'"></script>').join('');
const styles=[...pageSource.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/g)].map(x=>x[0]).join('');
const sheet='<link rel="stylesheet" href="tailwind.css">';
const smoke=fixture ? fs.readFileSync(fixture,'utf8') : `{
const refs = BEAT_QUEST_STORE.get();
const pick = Object.values(BEAT_QUEST_GEAR_BY_ID).find(x => x.id === 'plain_charm');
const m = {uid:'qa-plain-charm',base:pick.id,rarity:pick.rarity,insc:[{id:'hp',v:3}]};
const st = {...refs,gear:{items:[m]},mats:{...refs.mats,shard:100,stone:4}};
const p = {cleared:[1,2,3,4,5,6,7,8]};
window.qaRoot=ReactDOM.createRoot(document.getElementById('root'));
window.qaMount=()=>ReactDOM.flushSync(()=>window.qaRoot.render(React.createElement(BeatQuestGearForge,{st,it:m,story:p,onBack:()=>{}})));
window.qaMount();
}`;
const html='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+styles+sheet+'</head><body><div id="root" style="width:100vw;height:100dvh"></div>'+scripts+'<script src="qabundle.js"></script><script src="smoke.js"></script></body></html>';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[320,568],[390,844],[844,390]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true});
   const errs=[], remote=[];p.on('pageerror',e=>errs.push(String(e)));
   await p.route('**/*',r=>{
    const url=new URL(r.request().url());if(url.hostname!=='localhost'){remote.push(url.hostname);return r.abort();}
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:html});
    if(url.pathname==='/qabundle.js')return r.fulfill({contentType:'text/javascript',body:bundle});
    if(url.pathname==='/smoke.js')return r.fulfill({contentType:'text/javascript',body:smoke});
    const target=path.resolve(assets,'.'+url.pathname);
    if(!target.startsWith(assets+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return r.fulfill({status:404,body:''});
    return r.fulfill({path:target});
   });
   await p.goto('http://localhost/',{waitUntil:'load'});
   await p.waitForSelector('[data-beat-quest-gear="forge"]',{timeout:10000});
   const tabs=await p.locator('[data-beat-quest-gear-forge-tab]').evaluateAll(ns=>ns.map(n=>({text:n.textContent,id:n.dataset.beatQuestGearForgeTab})));
   if(screenDir){fs.mkdirSync(screenDir,{recursive:true});await p.screenshot({path:path.join(screenDir,'forge-'+width+'x'+height+'.png')});}
   assert.deepEqual(errs,[]);
   assert(tabs.some(t=>t.id==='reroll'));
   console.log(JSON.stringify({width,height,tabs,abortedRemoteRequests:remote.length,errors:errs}));
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
