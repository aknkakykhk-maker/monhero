'use strict';
// Six extra examples for mechanics outside the game's 14 built-in legend entries.
// Use the same heads, arrow sprites, end bars and event bitmaps as in play.
const extra=['SKY_UP','SKY_LEFT','SKY_RIGHT','SKY_END','CHARGE','FINALE'];
module.exports=function expand(code){
 const cases=`
        else if(kind==='CHARGE'||kind==='FINALE'){
          const fin=kind==='FINALE',n={type:'TAP',subLaneWidth:2,_mhCharge:fin?2:1,_mhLabel:fin};
          // Scale the whole view together so that the ribbon and sword fit the card.
          const s=fin?.46:.95,w=fin?34:44,nh=HEAD_H*(fin?1.9:1),nw=w*(fin?2.6:1);
          c.save();c.translate(36,42);c.scale(s,s);
          head(n,0,0,w);
          const rb=kikiBitmap('ribbon'),size=Math.max(18,nh*4.2);
          c.drawImage(rb,(fin?nw*.36:0)-size/2,-nh/2-size*.62,size,size);
          if(fin){
           const sword=kikiBitmap('sword'),d=w*1.75;
           c.drawImage(sword,-d/2,-nh/2-d*.86,d,d);
          }
          c.restore();
        }else if(kind==='SKY_END'){
          const note={type:'SLIDE',endFlick:true,hand:'L',slidePoints:[{sky:1},{sky:1}]};
          drawSkySlideZ(slideQuads(26,54,36,36,8,1),{...o,skySlideRgb:rhythmSkyTheme().rgb,skySlideCore:rhythmSkyTheme().core,skyHand:'L',skyColorByHeight:true},note);
          drawEndBar(note,{end:{cx:36,cy:36,w:26,scale:.75}},o);
        }else if(['SKY_UP','SKY_RIGHT','SKY_LEFT'].includes(kind)){
          const hd={cx:36,cy:42,w:54,h:HEAD_H},note={type:'FLICK',flickDir:kind==='SKY_UP'?undefined:kind.slice(4).toLowerCase()};
          drawGlassBox(hd,{...o,skyArrow:true});drawSkyFlickMark(note,hd,o);
        }
 `;
 return code
  .replace('c.scale(w/VW,h/VH);',"c.scale(w/VW,h/VH);if(kind==='CHAIN_SLIDE'||kind==='FLICK_LEFT'||kind==='FLICK_RIGHT'){c.translate(36,28);c.scale(.84,.84);c.translate(-36,-28)}")
  .replace('19,34,30);head({type:\'TAP\'},53,34,30);','14,34,20);head({type:\'TAP\'},58,34,20);')
  .replace('!RHYTHM_NOTE_SWATCH_KINDS.some(k=>k.id===kind)','(!RHYTHM_NOTE_SWATCH_KINDS.some(k=>k.id===kind)&&!'+JSON.stringify(extra)+'.includes(kind))')
  .replace("else if(kind==='SKY_LINE'){",cases+"else if(kind==='SKY_LINE'){")
  +'\nwindow.legend=[...RHYTHM_NOTE_SWATCH_KINDS.map(k=>k.id),...'+JSON.stringify(extra)+'];window.swatch=(...a)=>RHYTHM_CANVAS_RENDERER.drawSwatch(...a);';
};
