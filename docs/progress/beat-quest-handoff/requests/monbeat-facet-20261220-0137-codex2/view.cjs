'use strict';
const assert=require('node:assert/strict');
// Preview only. Keep the selected game palette, original beams, arrows, monsters and ribbons.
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
 // Match the ground arrow's visible 26 x 19 px and the two native gaps (2 px, 3 px).
 // Both use the same sprite including its padding. Only the arrow moves, never the red hit surface.
 const skyArrow="const sprite=dir?sideChevronSprite(dir):arrowSprite('flick',26,19,FLICK_ARROW_GLOWS,FLICK_ARROW_FILL);";
 insert(skyArrow,skyArrow+`
    if(window.depthView){
      const ds=Number(opts.depthScale)||1,scale=sizeScale*ds;
      const aw=dir?Math.min((sprite.tw+sprite.margin*2)*sizeScale,W+sprite.margin*2):(sprite.tw+sprite.margin*2)*sizeScale;
      const ah=(sprite.th+sprite.margin*2)*scale,ay=hd.cy-faceH/2-((dir?2:3)+sprite.th+sprite.margin)*scale;
      ctx.globalAlpha=opts.alpha;ctx.drawImage(sprite.canvas,hd.cx-aw/2,ay,aw,ah);ctx.globalAlpha=1;
      return;
    }`);
 // Give sky slide endings the same luminous pink tip. Preserve the enlarged ending and its center.
 const end="const sprite=skyFlick?arrowSprite('endFlickSky',SKY_END_FLICK.arrowW,SKY_END_FLICK.arrowH,SKY_END_FLICK_ARROW_GLOWS,END_FLICK_ARROW_FILL,'#ffffff')";
 insert(end,"const sprite=skyFlick&&window.depthView?arrowSprite('endAirTip',SKY_END_FLICK.arrowW,SKY_END_FLICK.arrowH,FLICK_ARROW_GLOWS,FLICK_ARROW_FILL,'#ffffff'):"+end.slice('const sprite='.length));
 // Isolate the light triangle from the light ribbon underneath it, once at sprite creation.
 const rim="if(edge){c.lineWidth=2.2;c.lineJoin='round';c.strokeStyle=edge;tri();c.stroke();}";
 insert(rim,`if(key==='endAirTip'){
       c.lineWidth=4.6;c.lineJoin='round';c.strokeStyle='#47143f';tri();c.stroke();
       c.lineWidth=1.7;c.strokeStyle='#fff8ff';tri();c.stroke();
     }else `+rim);
 const tip='ctx.drawImage(sprite.canvas,end.cx-aw/2,top-2-(sprite.th+sprite.margin),aw,ah);';
 insert(tip,tip.replace('top-2-', 'top-(skyFlick&&window.depthView?4:2)-'));
 const key='const L=RHYTHM_SKY_LOOK.line,y=28;';
 insert(key,key+`
    if(window.depthView){c.fillStyle='#9160ea';c.fillRect(4,y-3,VW-8,6);c.fillStyle='#fff5ff';c.fillRect(4,y-1,VW-8,2);return true;}`);
 const cover='stroke(ln,L.band,L.bandPx);stroke(ln,L.core,L.corePx);';
 insert(cover,"if(window.depthView){stroke(ln,'rgba(140,88,241,.76)',6);stroke(ln,'#fff2ff',2);}else{"+cover+"}");
 const burst='touch();glowBegin();if(hit.sky){';
 insert(burst,`touch();glowBegin();
          if(window.depthView&&!hitLight&&!lightweight&&effect!=='MINIMAL'&&hitLevel!=='MINIMAL'){
            ink.hit(ctx,hit,t,hitY,cssW,cssH,dpr,RHYTHM_SKY_LIFT.ratio,hitScale);
          }
          if(hit.sky){`);
 return code;
}
module.exports={renderScript,screenScript:code=>code};
