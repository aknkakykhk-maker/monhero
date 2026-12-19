'use strict';
const assert=require('node:assert/strict');
// Preview only. Keep the selected game palette, original beams, arrows, FX, monsters and ribbons.
function renderScript(code){
 const insert=(needle,replacement)=>{
  assert.equal(code.split(needle).length,2,needle);
  code=code.replace(needle,()=>replacement);
 };
 const start='const x=cx-w/2,y=cy-h/2;';
 insert(start,start+`
   if(window.depthView&&!failed&&!monster&&!note._mhCharge&&!note._rhythmNodePlate&&!isSkyPlate(note)){
    const kind=rhythmNoteIsNodeBand(note)?'CHAIN':rhythmNoteVisualType(note);
    ink.head(ctx,note,kind,style,cx,cy,w,h,opts);ctx.globalAlpha=alpha;
   }else{`);
 const side="const sideDir=rhythmNoteVisualType(note)==='FLICK'&&!failed?";
 insert(side,'} '+side);
 insert('const drawGlassBox=(hd,opts)=>{','const drawGlassBox=(hd,opts,arrow=!!opts.skyArrow)=>{');
 const glass='const L=RHYTHM_SKY_LOOK.box,{faceH,thick,W}=skyBoxDims(hd,opts),x0=hd.cx-W/2,y0=hd.cy-faceH/2;';
 insert(glass,glass+`
    if(window.depthView&&!opts.failed){
      ink.sky(ctx,hd,opts,L,faceH,thick,W,arrow);return;
    }`);
 insert('drawGlassBox(geo.head,gopts);',"drawGlassBox(geo.head,gopts,rhythmNoteVisualType(note)==='FLICK');");
 const key='const L=RHYTHM_SKY_LOOK.line,y=28;';
 insert(key,key+`
    if(window.depthView){c.fillStyle='#9160ea';c.fillRect(4,y-3,VW-8,6);c.fillStyle='#fff5ff';c.fillRect(4,y-1,VW-8,2);return true;}`);
 const cover='stroke(ln,L.band,L.bandPx);stroke(ln,L.core,L.corePx);';
 insert(cover,"if(window.depthView){stroke(ln,'rgba(140,88,241,.76)',6);stroke(ln,'#fff2ff',2);}else{"+cover+"}");
 return code;
}
module.exports={renderScript,screenScript:code=>code};
