// 写真と時間を測るため、所持する家具と8人の居場所を固定。保存や通信は行わない。
const {useState,useEffect}=React;
const RELEASE_FLAGS={assistantLifeRoomEdit:true,assistantLifeFurniture:true};
const assistantLifeEnabled=()=>true;
const ids=ASSISTANT_LIFE_HOUSE_ORDER;
const assistantById=id=>peopleData[id];
const assistantFaceSrc=a=>'images/assistant/face/'+a.imagePrefix+'_normal.PNG';
const assistantFullImage=(a,ex)=>'images/assistant/stand-normal/'+a.imagePrefix+'_'+ex+'.webp';
const assistantFullBodyImage=(a,ex)=>'images/assistant/fullbody-view/'+a.id+'__'+ex+'.webp';
const mhSmallArt=x=>x.replace('images/story-bg/','images/small-art/story-bg/');
const rooms=Object.fromEntries(ids.map(id=>[id,{in:[id],bub:''}]));
const metSet=new Set(ids),diary={items:[]};
let layoutState, gifts, used=0;
const useAssistantLifeLayoutState=()=>layoutState;
const useAssistantLifeGiftState=()=>gifts;
function fill(n) {
  let template=[
    ['sofa',.17,.76],['bear',.78,.76],['plant',.16,.5],['starpic',.19,.17],['bookshelf',.88,.45],['pendant',.47,.07],
    ['trophy',.34,.31],['record',.67,.5],['nyacushion',.33,.87],['heartmirror',.47,.49],['lantern',.69,.17],['mirrorball',.85,.13],
    ['windbell',.6,.23],['clock',.88,.65],['map',.33,.12],['guitar',.58,.6],['tv',.52,.87],['windowflower',.58,.39],['fishbowl',.09,.89],['garland',.14,.31]];
  layoutState={layout:{}};
  gifts={room:{}};
  for(const [j,id] of ids.entries()){
    const items=template.slice(0,n).map(([k,x,y],i)=>({k,x,y,z:i,a:y>.58,s:.83,f:i%2===0,r:((j+i)%3-1)*5,h:j*12,l:1,g:1}));
    layoutState.layout[id]={items};
    gifts.room[id]={got:Object.fromEntries(items.map(it=>[it.k,'2026-12-19']))};
  }
}
const root=ReactDOM.createRoot(document.getElementById('root'));
const land=innerWidth>innerHeight;
let openLog=[];
function draw(which) {
  ReactDOM.flushSync(()=>root.render(which==='house'
   ? <div data-assistant-life-land={land?'1':'0'}><AssistantLifeHouseStyle/><AssistantLifeHouseArt width={land?Math.min(innerWidth-8,646):innerWidth-8} land={land} look="noon" rooms={rooms} metSet={metSet} onOpen={id=>openLog.push(id)} diary={diary} onBoard={()=>openLog.push('board')} v2 typed/></div>
   : <AssistantLifeRoomScene id="mua" land={land} look="noon" people={['mua']} title="みゅあの部屋" layoutWho="mua" onBack={()=>openLog.push('back')} onPerson={id=>openLog.push('press-'+id)}/>));
}
const frame=()=>new Promise(requestAnimationFrame);
const ready=async (which,count)=>{
  openLog=[];fill(count);draw(which);
  if(which==='room')await assistantLifeStandBox('images/assistant/stand-normal/myua_happy.webp');
  await frame();await frame();
  await Promise.all([...document.images].map(im=>im.decode()));
  await document.fonts.ready;
  await frame();await frame();
  for(const a of document.getAnimations()){a.pause();a.currentTime=1350}
  await frame();await frame();
  return info(which)
};
function info(which){
 let items=[...document.querySelectorAll(which==='house'?'[data-assistant-life-room-furn]':'[data-assistant-life-roomview-furn]')];
 let nodes=items.map(x=>[x.outerHTML,x.getBoundingClientRect().toJSON()]);
 return {nodes,images:[...document.images].map(x=>[x.src,x.naturalWidth]),elements:document.querySelectorAll('#root *').length};
}
const test=(which)=>{
 const one=which==='house'?'[data-assistant-life-room-furn]':'[data-assistant-life-roomview-furn]';
 const read=()=>[document.querySelectorAll(one).length,document.querySelector(one)?.outerHTML];
 const steps=[read()];
 if(which==='house'){
   for(const b of document.querySelectorAll('[data-assistant-life-room]'))b.click();
   document.querySelector('[data-assistant-life-board]').click();
 }else{
   ReactDOM.flushSync(()=>document.querySelector('[data-assistant-life-roomview-furn="bear"]').click());
   steps.push(document.querySelector('[data-assistant-life-roomview-tip]').textContent);
   document.querySelector('[data-assistant-life-roomview-mini]').click();
   document.querySelector('[data-assistant-life-roomview-back]').click();
 }
 const old=layoutState.layout.mua;
 layoutState={layout:{...layoutState.layout,mua:{items:old.items.map(it=>({...it,x:1-it.x,a:!it.a,r:42,s:.65,h:178}))}}};
 draw(which);steps.push(read());
 gifts={room:{...gifts.room,mua:{got:{}}}};
 draw(which);steps.push(read());
 fill(20);draw(which);steps.push(read());
 fill(0);draw(which);steps.push(read());
 return {steps,openLog};
};
function batch(which,n){
 draw(which);
 used=0;const start=performance.now();
 for(let i=0;i<n;i++)draw(which);
 const elapsed=performance.now()-start;
 return {elapsed,used};
}
// 家具の前後・つまんで動かすときの配列交換・向き変更・押した先の変更も点検。
function alternate() {
  fill(6);
  const next=()=>layoutState.layout.mua.items;
  const calls=[];
  const render=(arr,w,top,label)=>{
    const geom={W:w,top,floorY:206,bottom:345}, onTip=t=>calls.push(label+' '+t);
    ReactDOM.flushSync(()=>root.render(<>
      <AssistantLifeRoomLayoutMini id="mua" w={w} h={220} given={arr}/>
      <AssistantLifeRoomLayoutLayer who="mua" items={arr} geom={geom} front={false} onTip={onTip}/>
      <AssistantLifeRoomLayoutLayer who="mua" items={arr} geom={geom} front onTip={onTip}/>
    </>));
    const first=document.querySelector('[data-assistant-life-roomview-furn="sofa"]');
    const mini=document.querySelector('[data-assistant-life-room-furn="mua:layout:sofa"]');
    first.click();
    return [first.dataset.assistantLifeLayoutItem,first.style.left,first.style.top,first.style.filter,mini.style.left,mini.style.top,mini.style.filter];
  };
  const arr=next(),a=render(arr,290,12,'a'),b=render(arr,290,12,'b'),c=render(arr,410,18,'c');
  const updated=arr.map(it=>({...it,a:!it.a,x:.8,y:.15,h:120}));
  const d=render(updated,410,18,'d');
  return {a,b,c,d,calls};
}
function tips(n){
 const controls=[...document.querySelectorAll('[data-assistant-life-roomview-furn]')];
 if(controls.length<2)throw Error('家具が足りません');
 used=0;
 const start=performance.now();
 for(let i=0;i<n;i++)ReactDOM.flushSync(()=>controls[i%controls.length].click());
 const elapsed=performance.now()-start;
 const shown=document.querySelector('[data-assistant-life-roomview-tip]').textContent;
 if(!shown.endsWith(controls[(n-1)%controls.length].ariaLabel || controls[(n-1)%controls.length].getAttribute('aria-label')))throw Error(shown);
 return {elapsed,used,shown};
}
window.probe={ready,draw,info,test,batch,alternate,tips};
