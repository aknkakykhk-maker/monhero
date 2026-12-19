// Run from the repository root on 72bfeba. No browser, build or network.
// @napi-rs/canvas 0.1.100 tested. The tools package's optional canvas can also be used.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync('monster-hero/' + file,'utf8');
const base = read('data/rhythm-mode.js');
const trial = require('./late-variant.cjs')(base);
const core = read('src/parts/10-core.jsx');
const bytes = core.slice(core.indexOf('  const canvasBytes = (v, depth = 0)'),core.indexOf('  const list = () =>',core.indexOf('  const canvasBytes = (v, depth = 0)')));
const samples = ['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD'].map(judgment=>({judgment}));
samples.push({judgment:'MARVELOUS',precise:true},{judgment:'MARVELOUS',monster:true});
let createCanvas;
try { ({createCanvas}=require('@napi-rs/canvas')); }
catch { ({createCanvas}=require(require.resolve('canvas',{paths:[process.cwd()+'/tools']}))); }

function make(src) {
  let now = 0, gradients = 0, onIdle;
  const marker='const hg=mc.createLinearGradient(x0,0,x1,0);';
  assert.equal(src.split(marker).length,2,'beam row gradient marker');
  const env = {
    MEM_HELD: vm.runInNewContext(bytes+';({canvasBytes})'),
    countGradient:()=>gradients++, window:{addEventListener(){}}, performance:{now:()=>now},
    setTimeout(fn,ms){if(ms===90000)onIdle=fn;return 1;}, clearTimeout(){onIdle=null;},
  };
  vm.runInNewContext(src.replace(marker,'countGradient();'+marker)+
    ';globalThis.r=RHYTHM_CANVAS_RENDERER;globalThis.spawn=rhythmSpawnHitEffect;',env);
  env.document={createElement(tag){assert.equal(tag,'canvas'); return createCanvas(1,1);}};
  const {r}=env, area={querySelector:()=>null};
  const [,held,cleanup]=env.window.__mhMemHeldLate.find(([name])=>name==='演奏の光の絵');
  const canvas=createCanvas(1,1); canvas.style={};
  return {
    get rows(){return gradients;}, held,
    attach(dpr,effect='LIGHT') {
      gradients=0; r.attach(canvas); r.enableHits(area); assert.ok(r.hitsFor(area));
      r.warmSprites({dpr,effect});
    },
    tap(hit,dpr) {
      now+=2000;
      env.spawn(area,{centerRatio:.5,widthRatio:.14,...hit});
      assert.ok(r.begin({width:390,height:700},{nowMs:now+72,dpr,effect:'LIGHT'}));
      assert.equal(r.drawHits(600),1);
      r.end();
      const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      const buf=Buffer.from(rgba.buffer,rgba.byteOffset,rgba.byteLength);
      assert.notEqual(buf.indexOf(255),-1,'empty frame');
      return buf;
    },
    release(home=true) {
      r.release(); assert.ok(held()>0); assert.equal(cleanup.on,'HOME');
      if (home) cleanup.release(); else onIdle();
      assert.equal(held(),0); assert.equal(r.spriteCount(),0);
    },
  };
}
const a=make(base), b=make(trial);
let frames=0;
function compare(hit,dpr){
  assert.ok(a.tap(hit,dpr).equals(b.tap(hit,dpr)),JSON.stringify({hit,dpr})); frames++;
}
for (const dpr of [1,1.5,2]) {
  a.attach(dpr); b.attach(dpr);
  const rows=200*dpr, size=64*dpr*rows*4;
  assert.equal(a.rows,0); assert.equal(b.rows,rows);
  assert.equal(b.held()-a.held(),size);
  for (let repeat=0;repeat<2;repeat++) for (const hit of samples) compare(hit,dpr);
  assert.equal(a.rows,rows*samples.length); assert.equal(b.rows,rows);
  assert.equal(b.held()-a.held(),size);
  console.log(`DPR ${dpr}: mask rows (prepare + play) 0+${a.rows} -> ${rows}+0, retained +${size} B`);
  a.release(); b.release();
}
// A mid-song DPR change invalidates the mask. Only the first new colour rebuilds it.
a.attach(2); b.attach(2);
for (const hit of samples.slice(0,2)) compare(hit,1);
assert.equal(b.rows,400+200);
assert.equal(b.held()-a.held(),64*200*4);
a.release(false); b.release(false);
a.attach(2,'MINIMAL'); b.attach(2,'MINIMAL');
assert.equal(a.rows,0); assert.equal(b.rows,0);
assert.equal(a.held(),b.held());
a.release(); b.release();
console.log(`PASS: ${frames} identical RGBA frames, HOME/90s cleanup, mid-play DPR change, MINIMAL without tap light`);
