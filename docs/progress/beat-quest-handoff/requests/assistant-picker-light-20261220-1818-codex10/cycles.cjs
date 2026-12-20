'use strict';
// Set up on a live game window. Tracing React calls is separate from all timed samples.
module.exports=function install(mode){
 const sel=q=>document.querySelector(q);
 const target=mode==='wear'?'[data-picker-sheet="assistant-costume"]':mode==='tab'?'[data-dye-sheet]':'[data-dex-try-dye]';
 const header=()=>sel(target);
 const grid=mode==='tab'?'.grid-cols-5':'.grid-cols-6';
 const palette=()=>header().querySelector(grid);
 const close=()=>[...header().querySelectorAll('button')].find(t=>t.textContent===(mode==='tab'?'キャンセル':'閉じる'));
 const ctrl=()=>header().querySelector('input[type="range"]');
 const costume=id=>header().querySelector('[data-assistant-costume-option="'+id+'"]');
 const chip=id=>header().querySelector('[data-picker-chip="'+id+'"]');
 const flush=fn=>ReactDOM.flushSync(fn);
 const ensure=(b,s)=>{if(!b)throw new Error('assertion failed '+s)};
 const change=(el,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(n));el.dispatchEvent(new Event('input',{bubbles:true}))};
 const start=mode==='wear'?'[data-profile-tile="costume"]':mode==='tab'?'[aria-label="ハナを染色"]':'[data-dex-color-try]';
 const count=()=>{
   if(mode==='wear')return [...header().querySelectorAll('[data-assistant-costume-option]')].length;
   return header().querySelectorAll(grid+'>button').length;
 };
 const expected=mode==='wear'?4:mode==='dex'?203:29;
 ensure(count()===expected,'card count '+count());
 const begin=()=>{
   if(mode==='wear'){
     flush(()=>chip('mua').click());
     ensure(chip('mua').getAttribute('aria-selected')==='true','mua');
   }else{
     flush(()=>palette().children[1].click());
     flush(()=>change(ctrl(),60));
     ensure(ctrl().value==='60','60%');
   }
 };
 const event=(task,k)=>{
    if(task==='switch')return [chip(k%2?'mua':'kiki'),'click'];
    if(task==='lock')return [costume(k%2?'mua_card_master_v1':'mua_santa_2026'),'click'];
    if(task==='mount')return [sel(start),'click'];
    if(task==='color')return [palette().children[k%2?1:9],'click'];
    if(task==='alpha')return [ctrl(),k%2?60:65];
 };
 const verify=(task,k)=>{
   if(task==='switch')ensure(chip(k%2?'mua':'kiki').getAttribute('aria-selected')==='true','selected assistant');
   if(task==='lock')ensure(header().querySelector('[data-assistant-costume-locked-info]')?.textContent.includes(k%2?'デュエルマスター':'クリスマス'),'locked');
   if(task==='color')ensure(palette().children[k%2?1:9].className.includes('ring-2')&&ctrl().value==='60','preset selection and opacity');
   if(task==='alpha')ensure(ctrl().closest('div').textContent.includes(k%2?'60%':'65%'),'opacity readout');
   if(task==='mount')ensure(count()===expected,'mount '+count());
 };
 const run=(task,n,trace,render)=>{
   const list=[],counts={elements:0,buttons:0,palette:0,costume:0};
   const real=React.createElement;
   if(task!=='mount')begin();
   for(let k=0;k<n;k++){
     if(task==='mount'){
       const btn=close();ensure(btn,'close button');flush(()=>btn.click());ensure(!header(),'close');
       if(render)void document.body.offsetHeight;
     }
     const [el,action]=event(task,k);
     ensure(el,'target button');
     if(trace)React.createElement=function(type,props,...children){
       ++counts.elements;
       if(type==='button'){
         ++counts.buttons;
         if(props?.className?.includes('flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg'))++counts.palette;
         if(props?.['data-assistant-costume-option'])++counts.costume;
       }
       return real.call(this,type,props,...children);
     };
     try{
       const t=performance.now();
       flush(()=>action==='click'?el.click():change(el,action));
       const commit=performance.now();
       if(render) void document.body.offsetHeight;
       const layout=performance.now();
       list.push([Number((commit-t).toFixed(3)),Number((layout-t).toFixed(3))]);
     }finally{if(trace)React.createElement=real}
     verify(task,k);
   }
   return trace?counts:list;
 };
 const tasks=mode==='wear'?['mount','switch','lock']:['mount','alpha','color'];
 window.runComparison=({n=2,trace=false,render=true,reverse=false})=>{
  const stats={};
  for(const task of (reverse?[...tasks].reverse():tasks))stats[task]=run(task,n,trace,render);
  return stats;
 };
 return {expected,count:count(),tasks};
};
