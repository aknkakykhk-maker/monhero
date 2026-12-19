// From repo root: node replay.cjs chromium|webkit [path-to-alternate-source-tree]
const path=require('node:path'), assert=require('node:assert/strict');
const engine=process.argv[2], folder=path.resolve(process.argv[3]||'.');
async function replay(){
 const H=window.__mhTestHooks, area=document.querySelector('[data-rhythm-play-area]'), notes=H.rhythmNotes();
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const tap=async(index,mode,point)=>{
   const n=notes[index], id=index+1, coords=point||pointOf(n);
   const t={identifier:id,target:area,...coords};
   const stamp=performance.now();
   function touch(kind){
     const e=new Event('touch'+kind,{bubbles:true,cancelable:true});
     Object.defineProperties(e,{changedTouches:{value:[t]},touches:{value:kind==='start'&&mode!=='partial'?[t]:[]},
        timeStamp:{value:kind==='start'?stamp:performance.now()}});
     area.dispatchEvent(e);
   }
   function pointer(kind){
     const e=new PointerEvent('pointer'+kind,{...coords,bubbles:true,cancelable:true,pointerId:id+100,pointerType:'touch'});
     if(kind==='down')Object.defineProperty(e,'timeStamp',{value:stamp});
     area.dispatchEvent(e);
   }
   window.songClock=n.timeMs;
   if(mode==='pointer')Object.defineProperty(window,'songClock',{configurable:true,get:()=>n.timeMs+performance.now()-stamp});
   if(mode!=='touch')pointer('down');
   if(mode!=='pointer')touch('start');
   await wait(20);
   if(mode!=='touch')pointer('up');
   if(mode!=='pointer')touch('end');
   if(mode==='pointer'){
     await wait(50);
     Object.defineProperty(window,'songClock',{configurable:true,writable:true,value:n.timeMs+75});
   }
 };
 const overlap=pointOf({subLane:7,subLaneWidth:2});
 await tap(0,'partial');
 await wait(155);
 await tap(1,'touch',overlap);
 await wait(59);
 await tap(2,'pointer',overlap);
 await tap(3,'normal');
 await wait(74);
 await tap(4,'normal');
 await wait(85);
 window.songClock=3320;
 await wait(220);
 const st=window.bridge.snapshot();
 return {notes:H.rhythmNoteResults().slice(0,5).map((n,i)=>({time:notes[i].timeMs,judgment:n.judgment,delta:n.deltaMs})),
    routes:st.routes,endOnly:st.endOnly,recovered:st.recovered,matched:st.matched};
}
(async()=>{
 const {p,b,play,missing,errors}=await require('./launch.cjs')(390,engine,folder);
 try{
  await play('mu_itsuwari_no_gaika');
  const result=await p.evaluate(replay);
  console.log(JSON.stringify({engine,version:b.version(),...result,errors,missing:missing.size},null,2));
  assert.equal(errors.length,0);
  assert.equal(missing.size,0);
  if(process.env.EXPECT_FIXED){
    assert.deepEqual(result.routes,[4,0,1,0]);
    assert(result.notes.every(n=>n.judgment&&n.judgment!=='MISS'));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
