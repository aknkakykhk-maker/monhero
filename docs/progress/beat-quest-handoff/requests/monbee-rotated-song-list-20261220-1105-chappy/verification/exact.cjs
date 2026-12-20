const fs=require('fs'),http=require('http'),p=require('path');
const {chromium}=require('playwright');
const game=process.env.GAME_ROOT, port=+(process.env.PORT||54653), host='http://127.0.0.1:'+port, alt=process.env.QA_BUNDLE;
const type={json:'application/json',js:'text/javascript',css:'text/css',html:'text/html',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg'};
const srv=http.createServer((req,res)=>{
 let path=decodeURIComponent(new URL(req.url,host).pathname).replace(/^\/monster-hero\//,'').replace(/^\//,'')||'index.html';
 if(path.includes('..')){res.writeHead(400).end();return}
 let file=p.join(game,path);
 if(alt&&path==='game-system.compiled.js')file=alt;
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':type[path.split('.').pop()]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
}).listen(port,'127.0.0.1');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
try{
for(const [kind,w,h,rot] of [['forced',390,844,true]]){
const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:w,height:h},serviceWorkers:'block',locale:'ja-JP'}), pg=await ctx.newPage();
await pg.route('**/*',r=>r.request().url().startsWith(host+'/')&&r.request().method()==='GET'?r.continue():r.abort());
pg.on('pageerror',e=>console.log('error',String(e)));
await pg.goto(host+'/monster-hero/',{waitUntil:'domcontentloaded'});
await pg.waitForFunction(()=>typeof RhythmSongSelectScreen==='function');
await pg.evaluate(({rot,active})=>{
// Fixture only. Real screen, real title/sort data, actual orientation component and CSS; no quick battle runs and no game-save API.
const staticProps={quickRunProgress:active?{finished:false,loops:3,gold:0,xp:0}:null,wave:7,quickRunPendingRewards:()=>({xp:0,gold:0}),runStageRef:{current:''},rhythmBestRecords:{the_kiosk_beat:{HARD:{clear:true,played:true},MASTER:{played:true,clear:true,bestScore:940434,maxCombo:572}}},rhythmSettings:{},quickClearCounts:{},spotClass:()=>'',repeatTemplateForNewRun:()=>false};
function Fixture(){const style=useRhythmForcedRotationStyle(); const [,tick]=React.useState(0);React.useEffect(()=>{const iv=setInterval(()=>tick(j=>j+1),180);return()=>clearInterval(iv)},[]);const [id,si]=React.useState('the_kiosk_beat'),[d,sd]=React.useState('MASTER'),[v,sv]=React.useState({sort:'added',genre:'all'});const sr=React.useRef(null);
return React.createElement('div',{className:'mh-app h-full w-full bg-slate-950 text-white overflow-hidden relative select-none font-sans',style:style||{height:'100%'},'data-mh-view-rotation':style?'true':'false','data-mh-portrait-layout':'false'},React.createElement(RhythmSongSelectScreen,{...staticProps,rhythmSelectView:v,saveRhythmSelectView:sv,rhythmSelectedSongId:id,setRhythmSelectedSongId:si,rhythmSelectedDifficultyId:d,setRhythmSelectedDifficultyId:sd,rhythmSongListScrollRef:sr}));}

window.__mhHideStaticLoading?.(); _root.render(React.createElement(Fixture)); 
},{rot,active:process.env.QUICK!=='0'});
await pg.waitForSelector('[data-rhythm-song-list]',{timeout:8000});
if(rot){await pg.evaluate(()=>applyForcedRotation(true));await pg.waitForFunction(()=>!!document.querySelector('[data-mh-view-rotation="true"]'),{},{timeout:3000});}
await pg.waitForTimeout(700);
const info=()=>pg.evaluate(()=>{
 const e=document.querySelector('[data-rhythm-song-list]'),m=e.querySelector('[data-rhythm-song-block="main"]');
 const er=e.getBoundingClientRect();const boxes=[...e.querySelectorAll('[data-rhythm-song-block]')].map(x=>[x.dataset.rhythmSongBlock,x.offsetHeight,x.getBoundingClientRect().height,x.getBoundingClientRect().top]);
 const signature=Array.from({length:5},(_,i)=>{const v=(i+.5)/5, r=!!document.querySelector('[data-mh-view-rotation="true"]');return document.elementFromPoint(er.x+er.width*(r?v:.5),er.y+er.height*(r?.5:v))?.closest('button');});const row=(x)=>x?.getAttribute('data-rhythm-song-row')||x?.getAttribute('data-rhythm-song-row-loop');
 const cen=document.elementFromPoint(er.x+er.width/2,er.y+er.height/2)?.closest('button');
 return {top:Math.round(e.scrollTop),sh:e.scrollHeight,cl:e.clientHeight,main:m.offsetHeight,rect:m.getBoundingClientRect().height,window:[window.innerWidth,window.innerHeight],rot:!!document.querySelector('[data-mh-view-rotation="true"]'),boxes,visible:signature.map(row).join('|'),sel:e.querySelector('[data-rhythm-song-row][aria-pressed=true]')?.getAttribute('data-rhythm-song-row'),focus:document.activeElement.tagName,loop:e.dataset.rhythmSongLoop,wave:document.querySelector('[data-quick-run-band]')?.innerText};
});
console.log(kind,'initial',JSON.stringify(await info()));
for(const factor of [0.02,.6,1.46,1.75,2.45]){
 await pg.evaluate(f=>{const e=document.querySelector('[data-rhythm-song-list]');e.scrollTop=Math.round(e.scrollHeight/3*f)},factor);
 const out=[];
 for(let i=0;i<6;i++){await pg.waitForTimeout(80);const n=await info();out.push([n.top,n.sh,n.visible,n.boxes.map(b=>b[0]).join('/'),n.sel,n.focus]);}
 console.log(kind,'after input',factor,JSON.stringify(out));
}
await ctx.close();
}
}finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});
