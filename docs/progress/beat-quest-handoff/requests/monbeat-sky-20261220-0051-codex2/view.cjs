'use strict';
const assert=require('node:assert/strict');
// Only the HTTP responses for this comparison change. Keep each insertion anchored
// to a named rendering routine in main 2270b23.
function renderScript(code){
 const add=(point,extra,after=true)=>{
  assert.equal(code.split(point).length,2,point);
  code=code.replace(point,()=>after?point+extra:extra+point);
 };
 const alt="(window.skin==='ring'||window.skin==='prism')";
 add('const x=cx-w/2,y=cy-h/2;',`
   if(${alt}&&!failed){
    const original=rhythmNoteVisualType(note),flick=original==='FLICK';
    const kind=monster?'MONSTER':(original==='TAP'&&note._mhCharge)?(finale?'FINALE':'CHARGE'):note._rhythmNodePlate?'STEP':rhythmNoteIsNodeBand(note)?'CHAIN':
      isSkyPlate(note)?'SKY':flick?(rhythmFlickDir(note)||'up').toUpperCase():original;
    ink.head(ctx,note,kind,cx,cy,w,h,opts);ctx.globalAlpha=alpha;
   }else{`);
 add("const sideDir=rhythmNoteVisualType(note)==='FLICK'&&!failed?",'} ',false);
 add('const span=rhythmProjectSubLaneRange(index,1,line),pts=skyFarColumn(span.left,span.left+span.width,slices);',
  "if("+alt+"&&pts){ink.skyLight(ctx,pts,skyPressedAlpha);painted++;continue;}");
 add('const drawHoldSpark=(note,geo,opts)=>{',"if("+alt+"&&geo.head){ink.press(ctx,geo.head,opts,frameNow);return;}");
 add('const drawGlassBox=(hd,opts)=>{',`
    if(${alt}&&!opts.failed){
     const dim=skyBoxDims(hd,opts);ink.stamp(ctx,opts.skyArrow?'SKY_ARROW':'SKY',hd.cx,hd.cy+dim.thick/2,dim.W,dim.faceH+dim.thick,opts.alpha);return;
    }`);
 add('drawGlassBox(geo.head,gopts);', '/* Original glass bounds retained. */');
 code=code.replace('drawGlassBox(geo.head,gopts);','drawGlassBox(geo.head,window.skin!==\'base\'&&rhythmNoteVisualType(note)===\'FLICK\'?{...gopts,skyArrow:true}:gopts);');
 add('const drawSkyTap=(hd,opts)=>{',`
   if(${alt}&&!opts.failed){ink.stamp(ctx,'SKY',hd.cx,hd.cy,hd.w*sizeScale,hd.h,opts.alpha);return;}`);
 add('const drawBand=(geo,opts)=>{',`
   if(${alt}&&!opts.failed&&geo.band?.length>1){
     ink.ribbon(ctx,geo.band.map(e=>[...sizeX(e.left,e.right),e.y]),opts,'hold');return;
   }`);
 add('const drawSkySlideZ=(quads,opts,note)=>{',`
   if(${alt}&&!opts.failed){ink.slide(ctx,quads,opts,true);return;}`);
 add('const drawSlide=(geo,opts,note)=>{',`
   if(${alt}&&!opts.failed&&geo.slide?.length&&sizeScale===1){
      ink.slide(ctx,geo.slide,opts,!!opts.skySlideRgb);return;
   }`);
 add('const drawNodeMarks=(geo,opts)=>{',`
   if(${alt}&&!opts.failed&&geo.nodeLines){
    for(const l of geo.nodeLines)ink.stamp(ctx,'STEP',(l.x1+l.x2)/2,l.y,l.x2-l.x1,6,opts.alpha);
    return;
   }`);
 add('baseW,x=end.cx-w/2,top=end.cy-h/2;',`
   if(${alt}&&!failed){
    const type=endBarKind(note,flick);
    ink.stamp(ctx,flick?'END':type==='NODE'?'CHAIN':type,end.cx,end.cy,w,h,alpha,false,false,true);
   }else{`);
 add("if(flick&&!failed){\n      const sprite=skyFlick?",'} ',false);
 add("else if(kind==='CHORD'){",`
    if(${alt})ink.connect(ctx,24,48,34);`);
 add('const L=RHYTHM_SKY_LOOK.line,y=28;',`
    if(${alt}){
     if(window.depthView){c.fillStyle='#9160ea';c.fillRect(4,y-3,VW-8,6);c.fillStyle='#fff5ff';c.fillRect(4,y-1,VW-8,2);return true}
     c.fillStyle='#d9b8ff';c.fillRect(4,y-1,VW-8,2);
     c.strokeStyle=skin==='ring'?'#d9b8ff':'#fff6fa';c.setLineDash(skin==='ring'?[4,9]:[2,12]);
     c.lineWidth=skin==='ring'?6:8;c.beginPath();c.moveTo(4,y);c.lineTo(VW-4,y);c.stroke();
     return true;
    }`);
 add('stroke(ln,L.band,L.bandPx);stroke(ln,L.core,L.corePx);',`if(${alt}){
   if(window.depthView){stroke(ln,'rgba(140,88,241,.76)',6);stroke(ln,'#fff2ff',2);}else stroke(ln,skin==='ring'?'#e2b8ff':'#c3b8ff',2);
   }else{`,false);
 code=code.replace('stroke(ln,L.band,L.bandPx);stroke(ln,L.core,L.corePx);','$&}');
 add('const drawOneHit=(h,p,hitY,elapsed=0)=>{',`
   if(window.gold&&!h.big&&!h.far){
    if(h.plume)drawPlume(h,elapsed,hitY);
    ink.flash(ctx,h,p,hitY,cssW,dpr);return;
   }`);
 return code;
}
function screenScript(code){
 const needle='for (const chunk of chunks) {';
 assert.equal(code.split(needle).length,2);
 return code.replace(needle,`
 if(window.skin==='ring'||window.skin==='prism'){
   ink.light(ctx,w,h,left,right,steps,window.floorRatio);
 }else `+needle);
}
module.exports={renderScript,screenScript};
