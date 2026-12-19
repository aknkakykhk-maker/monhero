// Exercise the actual auto-fetch loop with only an in-memory manifest, timer and cache.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('monster-hero/src/parts/25-asset-cache.jsx','utf8');
const variant=require('./prefetch.cjs');
const files={'a.jpg':{size:2},'b.jpg':{size:3},'c.jpg':{size:5}};
const names=Object.keys(files);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function start(trial) {
  const s=trial?variant(source):source;
  const loop=s.slice(s.indexOf('  const autoQueue = []'),s.indexOf('  const songPaths ='));
  assert(loop.includes('const pumpAuto = async'));
  const timers=[],fetched=[],cached=new Set();
  const env={
    count:'1',job:null,settings:{enabled:true,auto:true},supported:()=>true,
    window:{caches:{open:async()=>({match:async u=>cached.has(u),put:async u=>cached.add(u)})}},
    document:{hidden:false,querySelector(sel){
      assert.equal(sel,'[data-rhythm-result][data-rhythm-count-anim="1"]');
      return env.count==='1'?{}:null;
    }},
    navigator:{},ASSET_AUTO_BUDGET:{unknown:100},ASSET_CACHE_NAME:'memory',
    ensureManifest:async()=>({files}),absKey:u=>u,keyOf:u=>u,
    fetch:async(u,options)=>{
      assert.equal(options.headers['x-mh-prefetch'],'1');fetched.push(u);
      if(env.blockAfterFirst)env.count='1';
      return {ok:true}
    },
    setTimeout(fn,ms){
      if(ms===600)queueMicrotask(fn);else timers.push({fn,ms});
      return 1;
    }
  };
  vm.runInNewContext(loop+';this.enqueue=enqueue;this.queue=autoQueue;this.spent=()=>autoSpent;',env);
  env.enqueue(names);
  const tick=async ms=>{
    assert.equal(timers.length,1);const timer=timers.shift();
    assert.equal(timer.ms,ms);timer.fn();await flush();
  };
  return {env,tick,fetched,timers,cached};
}
(async()=>{
  for(const trial of [false,true]){
    const {env,tick,fetched,timers}=start(trial);
    await tick(1500);
    assert.deepEqual(fetched,trial?[]:names);
    if(trial){
      assert.deepEqual([...env.queue],names);assert.equal(env.spent(),0);
      await tick(5000);assert.deepEqual(fetched,[]);
      env.count='done';await tick(5000);
    }
    assert.deepEqual(fetched,names);assert.equal(env.spent(),10);assert.equal(timers.length,0);
  }
  for(const state of ['done',null]){
    const {env,tick,fetched}=start(true);env.count=state;await tick(1500);assert.deepEqual(fetched,names);
  }
  const run=start(true);
  run.env.count=null;run.env.blockAfterFirst=true;await run.tick(1500);
  assert.deepEqual(run.fetched,[names[0]]);assert.deepEqual([...run.env.queue],names.slice(1));assert.equal(run.env.spent(),2);
  run.env.blockAfterFirst=false;run.env.count='done';await run.tick(5000);assert.deepEqual(run.fetched,names);assert.equal(run.env.spent(),10);
  for(const [key,where] of [['__mhSongPrepBusy','window'],['__mhSongPlaying','window'],['hidden','document'],['job',null]]){
    const {env,tick,fetched}=start(true);env.count='done';const object=where?env[where]:env;
    object[key]=true;await tick(1500);assert.deepEqual(fetched,[]);
    object[key]=false;await tick(5000);assert.deepEqual(fetched,names);
  }
  console.log('counting: 3 -> 0 fetches; done: 3 resumed in order; disabled/absent count, mid-loop pause, song prep, play, hidden and manual job OK');
})().catch(e=>{console.error(e);process.exitCode=1});
