// Exercise the patch with a virtual clock and object identities, without rebuilding the game.
'use strict';
const vm=require('node:vm'), assert=require('node:assert/strict'), path=require('node:path');
const file='monster-hero/src/parts/30-rhythm-stage-canvas.jsx';
const text=require('node:child_process').execFileSync('patch',['--silent','-o','-',file,path.join(__dirname,'trim.patch')],{encoding:'utf8'});
const a=text.indexOf('  const BAKE_KEEP_MAX='),b=text.indexOf('  let measureG=',a);
assert(a>0&&b>a);
const jobs=new Map();let home,uid=0;
const api=vm.runInNewContext(text.slice(a,b)+';({put:bakePut,get:bakeGet,change:trackLayout,cache:bakeCache,idle:bakeIdle,hold:bakeHold})',{
 MEM_HELD:{add(n,f,o){assert.equal(o.on,'HOME');home=o.release;}},
 setTimeout(f,ms){jobs.set(++uid,{f,ms});return uid;},clearTimeout(id){jobs.delete(id);}
});
function fire(ms){
 const j=[...jobs].find(([,v])=>v.ms===ms);
 assert(j,'missing timer '+ms);
 jobs.delete(j[0]);j[1].f();
}
function prepare(wide){
 const sprite=(name,v)=>({...api.get(name)||api.put(name,v)});
 const label=wide?'wide':'tall';
 api.change(wide,{judge:{shared:sprite('shared',{halo:{}}),m:sprite(label,{halo:{}})},
   combo:{first:{atlas:sprite('d-'+label,{canvas:{}})},dynamic:{atlas:null}}});
}
const keys=()=>[...api.cache.keys()].sort();
prepare(false);prepare(false);
assert.equal(jobs.size,0);
api.put('later',{canvas:{}});
prepare(true);
assert.equal(api.cache.size,6);
assert.equal(jobs.size,1);
assert.ok(api.get('later'));
api.put('during',{canvas:{}});
fire(3000);
assert.deepEqual(keys(),['d-wide','during','later','shared','wide']);
prepare(false);
const old=[...jobs.keys()][0];
prepare(true);assert(!jobs.has(old));assert.equal(jobs.size,1);
fire(3000);
assert.deepEqual(keys(),['d-wide','shared','wide']);
prepare(false);api.idle();assert.equal(jobs.size,2);
home();assert.equal(jobs.size,0);assert.equal(api.cache.size,0);
prepare(true);assert.equal(jobs.size,0);
prepare(false);api.idle();fire(3000);fire(90000);
assert.equal(api.cache.size,0);assert.equal(jobs.size,0);
for(let i=0;i<110;i++)api.put(i,{canvas:{}});
assert.equal(api.cache.size,96);
api.idle();api.hold();assert.equal(jobs.size,0);home();
console.log('OK: unchanged layout, shared judge, digit atlas, reused key, new key, reverse before deadline, HOME, 90 s, rapid retry and LRU cap');
