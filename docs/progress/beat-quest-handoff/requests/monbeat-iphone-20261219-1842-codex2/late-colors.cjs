// Compare identical cold and repeated hits on a real browser's isolated 2D canvas.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.cwd(),pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const src=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const samples=['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD'].map(judgment=>({judgment}));
samples.push({judgment:'MARVELOUS',precise:true},{judgment:'MARVELOUS',monster:true});
const marker='const hg=mc.createLinearGradient(x0,0,x1,0);';
function test(src) {
  assert.equal(src.split(marker).length,2);
  // The app uses elapsed time for the envelope. Use a fixed point for every image.
  return '(()=>{let rows=0;\n'+src.replace(marker,'rows++;'+marker)+
     '\nreturn {r:RHYTHM_CANVAS_RENDERER,spawn:rhythmSpawnHitEffect,n:()=>rows}})()';
}
async function compare(engine) {
  const b=await pw[engine].launch(engine==='webkit'?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium'});
  try {
    const p=await b.newPage({serviceWorkers:'block'});
    await p.route('**/*',r=>r.abort());
    await p.routeWebSocket('**/*',w=>w.close());
    await p.evaluate(()=>{window.now=0; Object.defineProperty(performance,'now',{value:()=>window.now})});
    for (const [id,value] of [['a',src],['b',require('./late-variant.cjs')(src)]])
      await p.addScriptTag({content:'window.'+id+'='+test(value)});
    const result=await p.evaluate(samples=>{
      function make({r,spawn,n}){
        const canvas=document.createElement('canvas'),area={querySelector:()=>null};
        r.attach(canvas); r.enableHits(area);
        if(!r.hitsFor(area))throw Error('hits disabled');
        r.warmSprites({dpr:2,effect:'LIGHT'});
        const pre=n();
        return {pre,play:()=>n()-pre,draw(hit) {
          spawn(area,{centerRatio:.5,widthRatio:.14,...hit});
          if(!r.begin({width:390,height:700},{nowMs:window.now+72,dpr:2,effect:'LIGHT'})||r.drawHits(600)!==1)throw Error('no hit');
          r.end();
          return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        }};
      }
      const x=make(window.a),y=make(window.b);
      let frames=0;
      for(let i=0;i<2;i++)for(const hit of samples){
        window.now+=2000;
        const a=x.draw(hit),b=y.draw(hit);
        if(!a.includes(255)||a.length!==b.length)throw Error('empty image or wrong size');
        for(let j=0;j<a.length;j++)if(a[j]!==b[j])throw Error('different pixel at '+j);
        frames++;
      }
      return {frames,base:[x.pre,x.play()],trial:[y.pre,y.play()]};
    },samples);
    console.log(engine,b.version(),result);
    assert.deepEqual(result,{frames:14,base:[0,2800],trial:[400,0]});
  }finally{await b.close()}
}
(async()=>{for(const k of ['webkit','chromium'])await compare(k)})().catch(e=>{console.error(e);process.exitCode=1});
