const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||__dirname+'/preload.html','utf8');
const code=src.slice(src.indexOf('window.__mhBootStartGame ='),src.indexOf('window.__mhBootArtWait ='));
let total=0;
async function check(reply,expected,{timeout=false,throwLink=false,throwMsg=false,sw=true,missingBody=false}={}){
 const calls=[],done=[],timers=[];let port;
 const w={GAME_BUILD:'local',GAME_CHUNKS:[['g1','x',1],['g2','y',1]],MessageChannel:function(){this.port1={};port=this.port1;this.port2={}},
 navigator:{serviceWorker:{controller:sw?{postMessage(){if(throwMsg)throw Error('offline')}}:null}},
 setTimeout:f=>timers.push(f),
 fetch:async(url)=>{calls.push(url);return {ok:!missingBody,arrayBuffer:async()=>new ArrayBuffer(1)}},
 document:{createElement:()=>({}),head:{appendChild(el){if(throwLink)throw Error('no preload');assert.equal(el.rel,'preload');assert.equal(el.as,'script');calls.push(el.href);el.onload()}}},
 __mhBoot:{done:n=>done.push(n),bytes(){},prefetch(n,url,cb){calls.push('fetch:'+url);cb()}}};
 w.window=w;vm.runInNewContext(code,w);
 w.__mhBootStartGame();w.__mhBootStartGame();
 const answer=()=>port?.onmessage({data:reply});
 if(timeout)timers.forEach(cb=>cb());answer();timers.forEach(cb=>cb());answer();
 await Promise.race([w.__mhGameParts,new Promise((_,reject)=>setTimeout(()=>reject(Error('boot timeout')),250))]);
 assert.deepEqual(calls,expected);total++
}
(async()=>{
 const full=['fetch:game-system.compiled.js?v=local'],chunks=['g1?v=x','g2?v=y'],hit={ok:true,have:true};
 await check(hit,['game-system.compiled.js?v=local']);await check(hit,[],{throwLink:true});
 await check(hit,full,{timeout:true});await check(hit,full,{throwMsg:true});await check(hit,full,{sw:false});
 await check({ok:false,have:true},full);await check(null,full);await check({ok:true,have:false},chunks);await check({ok:true,have:false},chunks,{missingBody:true});
 console.log(total,'cases passed (cache hit, link failure, timeout and late reply, message failure, no SW, version mismatch, empty reply, chunks, chunk failure)');
})().catch(e=>{console.error(e);process.exitCode=1})
