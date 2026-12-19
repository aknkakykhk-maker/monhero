'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const lines=fs.readFileSync('monster-hero/src/parts/39-beat-quest-battle.jsx','utf8').split('\n');
const css=lines.filter(l=>/^\.mhqs \.foe\{|^\.mhqs \.foe img\.art\{|^\.mhqs\.ko \.foe img\.art\.hit\{|^@keyframes mhqs(Knock|Ko)\{/.test(l)).join('\n');
const src='data:image/png;base64,'+fs.readFileSync('monster-hero/images/monsters/bq-noise.png').toString('base64');
const knock=lines.find(s=>s.startsWith('@keyframes mhqsKnock{'));
const mods={
  at60:knock.replace('filter:none','filter:brightness(1)'),
  at50:knock.replace(';filter:none}', '}50%{filter:none}'),
  at80:knock.replace(';filter:none}', '}80%{filter:none}'),
  passive:knock.replace(/transform:[^;}]+;?/g,''),
  flat:knock.replace(/;filter:[^;}]+/g,''),

  base:'',
  guard:'.mhqs.ko .foe img.art.hit{filter:none!important}',
  knock:'.mhqs.ko .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out}',
  ko:'.mhqs.ko .foe img.art.hit{animation:mhqsKo .8s 1.95s ease-in forwards}',
  shift:'.mhqs.ko .foe img.art.hit{animation-delay:1.85s,2.45s}',
  identity:lines.find(s=>s.startsWith('@keyframes mhqsKnock{')).replace('0%,100%{','0%,100%{filter:brightness(1);').replace('filter:none','filter:brightness(1)'),
};
function meter(){
 const children={},web=[];
 for(const pid of fs.readdirSync('/proc').filter(p=>/^\d+$/.test(p))){
  try{
   const s=fs.readFileSync('/proc/'+pid+'/status','utf8'),parent=/^PPid:\s+(\d+)/m.exec(s)[1];
   (children[parent]??=[]).push([pid,/^Name:\s+(\S+)/m.exec(s)[1]]);
  }catch{}
 }
 function visit(parent){
  for(const [pid,name] of children[parent]||[]){
   if(/WPEWebProcess|WebKitWebProces|WebProcess/.test(name))web.push(pid);
   visit(pid);
  }
 }
 visit(process.pid);
 return ()=>{
  const rows=[];
  for(const pid of web){
   try{
    const s=fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8');
    rows.push([Number(/^Pss:\s+(\d+)/m.exec(s)[1]),Number(/^Rss:\s+(\d+)/m.exec(s)[1])]);
   }catch{}
  }
  if(rows.length)return [rows.length,...[0,1].map(k=>Math.round(rows.reduce((sum,row)=>sum+row[k],0)/102.4)/10)];
 };
}
const [n='1',...modes]=process.argv.slice(2);
(async()=>{
 const browser=await pw.webkit.launch({executablePath:process.env.WK});
 try{
  for(let i=0;i<Number(n);i++)for(const width of [390,844])for(const mode of modes){
   assert(Object.hasOwn(mods,mode));
   const ctx=await browser.newContext({...pw.devices['iPhone 13'],viewport:{width,height:1234-width},deviceScaleFactor:3,serviceWorkers:'block'});
   await ctx.route('**/*',r=>r.abort());const p=await ctx.newPage();
   let timer,started=0,record={i,width,mode,events:[],version:browser.version()};
   p.on('console',m=>{if(m.text().startsWith('KO '))record.events.push(m.text().slice(3))});
   p.on('crash',()=>record.crashMs=Date.now()-started);
   try{
    await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>.mhqs{position:absolute;inset:0;--amp:1}'+css+'\n'+mods[mode]+'</style><div class="mhqs ko"><div class="foe"><img class="art" src="'+src+'"></div></div>');
    await p.evaluate(()=>document.querySelector('img').decode());
    const read=meter();
    record.memory=[];
    const take=()=>{const now=Date.now(),x=read();if(x)record.memory.push([now-started,...x]);};
    started=Date.now();if(process.env.SAMPLE==='1'){take();timer=setInterval(take,80)}

    await p.evaluate(()=>{
      const t=performance.now(),img=document.querySelector('img');
      for(const event of ['animationstart','animationend'])img.addEventListener(event,e=>console.log('KO',e.animationName,event,Math.round(performance.now()-t)));
      img.className='art hit';
    });
    await p.waitForTimeout(mode==='shift'?3550:3040);
    record.opacity=await p.evaluate(()=>getComputedStyle(document.querySelector('img')).opacity);
   }catch(e){if(!record.crashMs)throw e;}
   finally{clearInterval(timer);await ctx.close()}
   console.log(JSON.stringify(record));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
