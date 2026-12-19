'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const original=process.argv[2]||path.join(__dirname,'../monbeat-notes-20261219-2331-codex2');
const get=f=>fs.readFileSync(path.join(original,f),'utf8'),save=(f,c)=>fs.writeFileSync(path.join(__dirname,f),c);
const replace=(src,a,b)=>{assert.equal(src.split(a).length,2,a);return src.replace(a,()=>b)};
let src=get('base.cjs');
src=src.replace(/  if\(photo\)\{[^]*?  const options=/,`  const audio=Audio_.startRhythmTrack;
  Audio_.startRhythmTrack=async(...args)=>{
   const track=await audio(...args);
   return new Proxy(track,{get(obj,k){
    if(k==='start')return (...a)=>{const result=track.start(...a);movie.start();return result};
    if(k==='ended')return ()=>movie.ms>=obj.durationMs;
    if(k==='songTimeMs'||k==='rawSongTimeMs')return ()=>movie.ms;
    return obj[k];
   }});
  };
  const options=`)
 .replace(/  window.skin=variant;[^]*?  _root.render/,`  film(RHYTHM_CANVAS_RENDERER,RHYTHM_STAGE_HUD,variant,RHYTHM_VISUAL_CLOCK);
  _root.render`)
 .replace(/  \/\/ For the separate[^]*?  \/\/ This playbot/,'  // This playbot')
 .replace(/  const controls=id===[^]*?  const botResult=/,`  const controls=player;
  const botResult=`)
 .replace("await p.waitForFunction(()=>window.__mhTestHooks?.rhythmSongMs?.()>200);","await p.waitForFunction(()=>window.movie?.active,null,{polling:50,timeout:35000});")
 .replace("async function launch(width=390,engine='chromium')","async function launch(width=390,engine='chromium',dpr=2)")
 .replace("deviceScaleFactor:2","deviceScaleFactor:dpr")
 .replace("'preview.js'","'film.js'")
 .replace("args:['--autoplay-policy=no-user-gesture-required']","args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--hide-scrollbars','--force-device-scale-factor=2']");
src=replace(src,'const controls=player;',`const controls=player.replace('if(n.skyHeight>0)', 'if(n.skyHeight>0||rhythmSlideSkyAt(real.get(n.index)||n,now)>.5)')
   .replace('const pos = fingerAt(laneOfHold(a.n, now), a.hab, a.drift, now);',
    'const pos = fingerAt(laneOfHold(a.n, now), a.hab, a.drift, now); const lift=rhythmSlideSkyAt(real.get(a.n.index)||a.n,now); if(lift>0)pos.y-=area.getBoundingClientRect().height*RHYTHM_SKY_LIFT.ratio*lift;');`);
save('base.cjs',src);
let view=get('view.cjs');
view=replace(view,' return code;\n}',` add('const drawOneHit=(h,p,hitY,elapsed=0)=>{',\`
   if(window.gold&&!h.big&&!h.far){
    if(h.plume)drawPlume(h,elapsed,hitY);
    ink.flash(ctx,h,p,hitY,cssW,dpr);return;
   }\`);
 return code;
}`);
save('view.cjs',view);
let ink=get('ink.js');
ink=replace(ink,"const t=round()?'86,245,251':'255,211,125';","const t=window.gold?'255,187,64':round()?'86,245,251':'255,211,125';");
ink=replace(ink,"t=A?'96,255,252':'255,207,93';","t=window.gold?'255,184,46':A?'96,255,252':'255,207,93';");
ink=replace(ink,' return {skyLight,press,stamp,',fs.readFileSync(path.join(__dirname,'flash.js'),'utf8')+'\n return {flash,skyLight,press,stamp,');
save('ink.js',ink);
save('preview.css',get('preview.css'));
save('backdrop.js',get('backdrop.js'));
