'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const launch=require('./base.cjs');
async function check(engine){
 const {p,b,play,errors,missing}=await launch(390,engine);
 try{
  await play('amakakeru_tsubasa','facet');
  await p.evaluate(()=>movie.advance(741));
  const samples=[];
  let tick=741;
  async function snapshot(name,on=true){
    await p.waitForTimeout(260);
    await p.evaluate(t=>movie.advance(t),tick+=24);
    await p.waitForTimeout(80);
    const r=await p.evaluate(()=>{
      const main=document.querySelector('main[data-rhythm-tap-test]'),area=main.querySelector('[data-rhythm-play-area]');
      const count=s=>area.querySelectorAll(s).length,ground=area.querySelector('[data-rhythm-lane-svg]');
      const rect=s=>RHYTHM_VIEW_ROTATION.rectOf(area.querySelector(s));
      const line=rect('[data-rhythm-judgment-line]');
      return {stars:main.hasAttribute('data-rhythm-star-road'),bg:area.querySelector('[data-rhythm-night-sky]')?.style.backgroundImage.length||0,
        trim:count('[data-ground-trim]'),sky:count('[data-sky-bevel]'),gradients:count('[data-night-gradient]'),
        width:rect('[data-rhythm-lane-svg]').width,scale:ground.querySelector('[data-ground-trim]')?.getAttribute('transform'),
        pressed:count('[data-rhythm-svg-press]'),line:line?.width};
    });
    samples.push({name,...r});console.log(name,JSON.stringify(r));
    assert.equal(r.stars,on);assert.equal(r.trim,+on);assert.equal(r.sky,+on);
    assert.equal(r.gradients,on?5:0);assert.equal(r.pressed,6);
    if(on){assert(r.bg>10000);assert(Math.abs(+r.scale.slice(6).split(' ')[0]*r.width-1000)<1)}
    else assert(r.bg<10000);
  }
  await snapshot('portrait');
  await p.setViewportSize({width:844,height:390});
  await snapshot('rotated');
  await p.setViewportSize({width:390,height:844});
  await snapshot('returned');
  for(const mode of ['data-rhythm-listen-mv-on','data-rhythm-quest-back']){
    await p.evaluate(k=>document.querySelector('main[data-rhythm-tap-test]').setAttribute(k,'1'),mode);
    await snapshot(mode,false);
    await p.evaluate(k=>document.querySelector('main[data-rhythm-tap-test]').removeAttribute(k),mode);
    await snapshot('restored');
  }
  await p.evaluate(()=>{document.querySelector('[data-rhythm-lane-svg]').dataset.roadFactor='old';window.rhythmLaneSvgRefresh()});
  await snapshot('remounted');
  assert.equal(missing.size,0);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,engine+'.json'),JSON.stringify({engine,version:b.version(),samples},null,2)+'\n');
 }finally{await b.close()}
}
check(process.argv[2]||'chromium').catch(e=>{console.error(e);process.exitCode=1});
