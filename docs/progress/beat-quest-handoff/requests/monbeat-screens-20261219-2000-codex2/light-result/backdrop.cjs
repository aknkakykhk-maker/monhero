// Diagnostics after the original 8 s. The no-filter case is a control only, never patched.
'use strict';
module.exports=async function inspect(page){
  return page.evaluate(async()=>{
    const root=document.querySelector('[data-rhythm-result]');
    const el=root.querySelector('[data-rhythm-result-backdrop]');
    if(!el)throw Error('no backdrop');
    const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
    const data={width:rect.width,height:rect.height,dpr:window.devicePixelRatio,opacity:css.opacity,filter:css.filter,display:css.display,src:css.backgroundImage,mode:root.dataset.mbTicket,lightweight:root.dataset.rhythmLightweight,rank:root.dataset.rank,count:root.dataset.rhythmCountAnim,animatedSlots:root.querySelectorAll('[data-count-to]').length};
    const saved=el.style.cssText;
    const cases=[
      ['base',''],
      ['ownLayer','transform:translateZ(0)'],
      ['noFilterControl','filter:none'],
      ['baseAgain','']
    ];
    const out=[];
    try{
      for(const [name,style] of cases){
        el.style.cssText=saved+';'+style;
        const start=performance.now();
        const stamps=[];
        await new Promise(resolve=>{
          const tick=()=>{
            let t=performance.now()-start;
            stamps.push(t);
            if(t>=4000)resolve();else requestAnimationFrame(tick)
          };
          requestAnimationFrame(tick);
        });
        const gaps=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b);
        out.push({name,first:stamps[0],elapsed:stamps.at(-1),n:gaps.length,p95:gaps[Math.ceil(gaps.length*.95)-1]??null,over34:gaps.filter(x=>x>34).length});
      }
    }finally{el.style.cssText=saved}
    return {data,out};
  });
};
