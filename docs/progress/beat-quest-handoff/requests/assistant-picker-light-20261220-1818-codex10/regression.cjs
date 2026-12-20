'use strict';
const {browser,open,out,W}=require('./open.cjs');
const assert=require('node:assert/strict');
async function regression(){
 const b=await browser(),versions=(process.env.VERSIONS||'before after').split(' '),summaries=[];
 try{
   for(const version of versions){
    const x=await open(b,version),{p,home,log}=x;
    try{
     await home();
     const checks=await p.evaluate(()=>{
       const node=document.createElement('div');node.style.cssText='position:fixed;inset:0;z-index:90000;background:#14142e;overflow:auto';document.body.appendChild(node);
       const mount=ReactDOM.createRoot(node);const flush=fn=>ReactDOM.flushSync(fn);
       const presets=Object.keys(MASU_COLOR_TARGET);
       const update={colors:0,callbacks:0,custom:0,reset:0,slider:0,limits:0,layout:0,multiple:0,changeOnlyCallback:0};
       let values=[null,null,null,null,null,null,null],round=0,called=null;
       const test=(ok,desc)=>{if(!ok)throw Error(desc+' '+JSON.stringify({called,round,values}))};
       const render=(extra={})=>{
         const rev=++round;
         const properties={baseId:'Floriel',colors:[...values],onChange:(i,v)=>{called=[rev,i,v];values[i]=v},onCustom:i=>{called=[rev,i,'picker']},...extra};
         flush(()=>mount.render(React.createElement(DyeRegionColorControls,properties)));
       };
       const grids=()=>node.querySelectorAll('.grid-cols-6,.grid-cols-5');
       const click=(i,j,want,actualIndex=i)=>{called=null;flush(()=>grids()[i].children[j].click());
         test(called&&called[0]===round&&called[1]===actualIndex&&called[2]===want,'callback '+i+' '+j+' want '+want);++update.callbacks};
       const set=(i,val)=>{
         const slider=grids()[i].parentElement.querySelector('input[type=range]');
         Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(slider,val);
         flush(()=>slider.dispatchEvent(new Event('input',{bubbles:true})));
         test(called[0]===round&&called[1]===i&&colorAlphaOf(values[i])===val,'range');++update.slider;
       };
       const selected=(i,k)=>{
        const chosen=[...grids()[i].children].map((b,n)=>b.className.includes('ring-2')?n:null).filter(n=>n!=null);
        test(chosen.length===1&&chosen[0]===k,'selected '+k);
       };
       try{
         render();test(grids().length===7&&presets.length===27,'7 x 29');update.layout++;
         for(let i=0;i<7;i++){
          values[i]='red@50';render();set(i,35);render();selected(i,1);
          for(let j=0;j<presets.length;j++){
            const at=presets[j]+'@35';click(i,j+1,at);render();selected(i,j+1);++update.colors;
          }
          values[i]='custom:230:50:80@35';render();selected(i,28);
          const bg=()=>grids()[i].children[28].firstElementChild.style.background;
          const last=bg();set(i,85);render();test(bg()===last,'custom: opacity');++update.custom;
          values[i]='custom:49:50:80@85';render();test(bg()!==last,'custom: hue');++update.custom;
          render();click(i,28,'picker');render();click(i,28,'picker');update.changeOnlyCallback+=2;
          click(i,3,'yellow@85');render();selected(i,3);
          set(i,10);render();test(grids()[i].parentElement.querySelector('[data-dye-alpha-step="down"]').disabled,'low');++update.limits;
          set(i,100);render();test(grids()[i].parentElement.querySelector('[data-dye-alpha-step="up"]').disabled,'high');++update.limits;
          click(i,9,'blue');render();click(i,0,null);render();selected(i,0);++update.reset;
          test(!grids()[i].parentElement.querySelector('input'),'no slider for original');
         }
         values=['red@45','blue@50',null,null,null,'purple@50','yellow@75'];render();
         click(2,5,'green');render();test(values[0]==='red@45'&&values[6]==='yellow@75','other regions');++update.multiple;
         render({only:6,big:true,tone:'yellow'});test(grids().length===1&&grids()[0].classList.contains('grid-cols-5'),'big');
         selected(0,3);test(grids()[0].children[3].className.includes('ring-yellow-300'),'tone yellow');++update.layout;
         click(0,9,'blue@75',6);
         render({only:6,big:true});selected(0,9);test(grids()[0].children[9].className.includes('ring-fuchsia-400'),'tone pink');++update.layout;
         render({count:5,names:['髪','髪飾り','腕','耳','脚']});test(grids().length===5&&node.textContent.includes('髪飾り'),'before + labels');++update.layout;
         render({count:1});test(grids().length===1,'single row');++update.layout;
         render({count:7,only:4});click(0,1,'red',4);
         render({count:7,only:2});click(0,1,'red',2);update.multiple+=2;
         return {update,values};
       }finally{flush(()=>mount.unmount());node.remove()}
     });
     log.checks=checks;assert.deepEqual(log.errors,[]);summaries.push(checks);console.log(W,version,JSON.stringify(checks));
    }finally{x.save(version+'-controls');await x.context.close()}
   }
   if(summaries.length>1)assert.deepEqual(summaries[0],summaries[1]);
 }finally{await b.close()}
}
regression().catch(e=>{console.error(e.stack);process.exitCode=1});
