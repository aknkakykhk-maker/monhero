// node cast.js <src|new> <out dir> : 場面を同じ送り方で録る(CDP の画面送り)
const fs=require('fs');const [src,O]=process.argv.slice(2);const SC=require('./scenes.json');
(async()=>{const a=await require('./lib').open({W:390,H:844,dpr:2,motion:'no-preference',...(src!=='new'?{src}:{})});fs.mkdirSync(O,{recursive:true});
const cdp=await a.page.context().newCDPSession(a.page);let on=null,k=0;
cdp.on('Page.screencastFrame',async f=>{if(on){const n=String(k++).padStart(5,'0')+'.jpg';fs.writeFileSync(O+'/'+n,Buffer.from(f.data,'base64'));on.push([f.metadata.timestamp,n])}cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});
const list=[];
for(const [si,sc] of SC.entries()){
  for(let i=sc.to;i>=sc.from;i--){await a.jump(sc.n,i)} // 先に絵を読ませる
  await a.page.waitForTimeout(500);
  on=[];await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});
  await a.page.waitForTimeout(100);const t0=Date.now()/1000;const marks=[];
  for(let i=sc.from;i<=sc.to;i++){const d=(sc.ms||{})[i]||sc.hold;const at=marks.reduce((x,y)=>x+y,0);marks.push(d);
    if(i>sc.from)await a.page.locator('.fl-page').dispatchEvent('click');
    const wait=t0+(at+d)/1000-Date.now()/1000;await a.page.waitForTimeout(Math.max(0,wait*1000));}
  await cdp.send('Page.stopScreencast');list.push({si,t0,dur:marks.reduce((x,y)=>x+y,0)/1000,frames:on});on=null;await a.page.waitForTimeout(100);
}
fs.writeFileSync(O+'/list.json',JSON.stringify(list));console.log(O,k,'こま',a.errors);await a.close();})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)});
