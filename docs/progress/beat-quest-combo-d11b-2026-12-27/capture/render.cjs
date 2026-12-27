#!/usr/bin/env node
// 合体技の場面を、ゲームと同じ順番(暗転 → 出会い → 掛け合い → 技名 → 発見の札 → 場面)で撮る道具。保存・通信はしない。
// 先に node tools/build.js。その後 node docs/progress/beat-quest-combo-d12b-2026-12-27/capture/render.cjs d12 [--wide|--portrait]
//   --third Mocchi … 技に出ない3体目の子(d52 の受け手)/ --alone 2体だけの編成
//   --live     … 組み立て直さず、今の src/parts のその組の場面と体の部品を、組み立て済みの本体へ差し込んで撮る(直しながら見る時)
//   --times 1540,3970 … その時刻の静止画(場面の中の ms) / --sheet 20 --from 1700 --to 7530 … 等間隔のコマを1枚に並べる
//   --joints '1540:200:126:肩,…' … 時刻と画面の座標から5倍の拡大
const fs=require('fs'),path=require('path');
const base=path.resolve(__dirname,'../../../..')+path.sep,root=base+'monster-hero/', parts=root+'src/parts/39-beat-quest-';
const {chromium}=require(base+'tools/node_modules/playwright');
const {Q,setup,start}=require(base+'tools/mode/beat-quest-arm-balance');
const [id,...args]=process.argv.slice(2),out=(process.env.BQ_OUT||'/tmp/bq16')+'/film-'+id;
const {spawn}=require('child_process');
const startMs=Date.now(),tick=(...m)=>console.log(((Date.now()-startMs)/1000).toFixed(2),...m);
if(!/^[dt]\d\d$/.test(id))throw Error('Expected id');
const active=new Set();let session=null;
function encoder(tag,info){
 const {sounds,total}=info,n=Math.ceil(total*.03);
 const af=sounds.map(([t,s,db])=>[t,path.resolve(root,s.split('?')[0]),db]);
 const missing=af.filter(([t,s])=>!s.startsWith(root)||!fs.existsSync(s));
 if(missing.length)throw Error('Missing SE files '+JSON.stringify(missing));
 if(!af.length)throw Error('Silent capture');
 const v=['-nostdin','-y','-v','error','-xerror','-filter_complex_threads','1','-threads','1','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0'];
 af.forEach(x=>v.push('-i',x[1]));
 const f=af.map((x,i)=>'['+(i+1)+':a]aresample=44100,volume='+x[2]+'dB,adelay='+x[0]+':all=1[a'+i+']');
 f.push(af.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+af.length+':normalize=0:dropout_transition=0,alimiter=limit=0.9,apad[a]');
 const file=out+'/'+tag+'.mp4',tmp=file+'.tmp-'+process.pid+'.mp4';
 v.push('-filter_complex',f.join(';'),'-map','0:v','-map','[a]','-t',String(n/30),
  '-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0','-c:v','libx264','-threads','2','-pix_fmt','yuv420p',
  '-crf','23','-preset','fast','-c:a','aac','-b:a','128k','-movflags','+faststart',tmp);
 const ff=spawn('ffmpeg',v,{stdio:['pipe','ignore','inherit']});active.add(ff);
 const done=new Promise(resolve=>{
   ff.stdin.on('error',e=>console.error('ffmpeg pipe',e.message));
   ff.on('error',e=>console.error('ffmpeg',e.message));
   ff.on('close',code=>{active.delete(ff);resolve(code)});
 });
 let count=0;
 return {async put(buf,m){
  if(!ff.stdin.writable)throw Error('FFmpeg stopped before end');
  await new Promise((ok,err)=>ff.stdin.write(buf,e=>e?err(e):ok()));count+=m;
 },async finish(){
  ff.stdin.end();const code=await done;
  if(code!==0||count!==n)throw Error(tag+' encoding error code '+code+' frames '+count+' expected '+n);
  fs.renameSync(tmp,file);
  tick(file,count+' frames',af.length+' sounds',(fs.statSync(file).size/1e6).toFixed(2)+' MB');
 }};
}
const opt=(k,d='')=>args.includes('--'+k)?args[args.indexOf('--'+k)+1]:d;
const joints=opt('joints').split(',').filter(Boolean).map(s=>s.split(':'));
const times=joints.length?joints.map(q=>+q[0]):opt('times').split(',').filter(Boolean).map(Number),crop=joints.length?[0,0,+opt('size','330'),5]:opt('crop').split(',').filter(Boolean).map(Number),sheetN=+opt('sheet','0'),movie=times.length===0&&!sheetN;if(sheetN)for(let k=0;k<sheetN;k++)times.push(Math.round(+opt('from','1700')+(+opt('to','7530')-+opt('from','1700'))*(k+.5)/sheetN));
const read=f=>fs.readFileSync(f,'utf8');
const c=Q.BEAT_QUEST_COMBOS.find(q=>q.id===id),st=start(10,setup(10)),dyes=opt('dye').split('/').filter(Boolean).map(v=>v.split(','));
st.foe.quirks=[];st.foe.hp=st.foe.hpMax=args.includes('--kill')?1:90000;st.foe.look=opt('foe',id==='d25'?'Golem':'Golem');
c.sps.forEach((sp,i)=>{Object.assign(st.members[i],{sp,name:'',colors:dyes[i]||[]})});
if(c.sps.length<3){Object.assign(st.members[2],{sp:opt('third','Ham'),name:'',colors:[]});st.members[2].hp=60;if(args.includes('--alone'))st.members.length=2;}
st.members.forEach(m=>Object.assign(m,{x:100,xq:.8,xt:false}));
st.queue=st.members.map((_,i)=>({who:'ally',i})).concat({who:'foe',i:0});
const b=Q.beatQuestExFire(st,c.sps.map((_,i)=>i)),log=b.log.at(-1);
if(log.combo!==id||c.sps.includes(st.foe.look)) throw Error('Bad field '+JSON.stringify(log));
fs.mkdirSync(out,{recursive:true});

function source(){
 let src=read(root+'game-system.compiled.js'),end=src.lastIndexOf('const rootEl = document.getElementById(\'root\');');
 if(end<0)throw Error('No mount');
 src=src.slice(0,end);
 const reg='const BEAT_QUEST_COMBO_SCENES = Object.freeze({',at=src.indexOf(reg);
 if(at<0)throw Error('No registry');
 const LIVE={d11:['rig-pixie','r-mia-dreamy','s-d11'],d43:['rig-float','rig-ghost','rig-kuromy','s-d43'],d25:['rig-undine','rig-snegurochka','rig-gift','s-d25'],d52:['rig-undine','rig-oboro','s-d52'],d45:['rig-undine','rig-oboro','s-d45'],d59:['rig-undine','rig-snegurochka','rig-spooky','rig-gift','s-d59'],d53:['rig-undine','rig-eiki','s-d53'],d12:['rig-pixie','rig-kuromy','s-d12']}[id];if(args.includes('--live')&&LIVE){const rd=f=>read(root+'src/parts/39-beat-quest-combo-'+f+'.jsx');const code='const __LIVE=(()=>{'+LIVE.map(rd).join('\n')+'\nreturn BEAT_QUEST_SCENE_'+id.toUpperCase()+';})();\n';if(!src.includes('mirrorNight:'))src=src.replace('rainField:',"mirrorNight: 'images/fx/battle/bq-scene-mirror-night.webp', mirrorBloom: 'images/fx/battle/bq-scene-mirror-bloom.webp', rainField:");const at2=src.indexOf(reg);src=src.slice(0,at2)+code+src.slice(at2).replace(reg,reg+id+': __LIVE,').replace(new RegExp('\\n\\s*'+id+': BEAT_QUEST_SCENE_'+id.toUpperCase()+','),'');}
 // Use the freshly built registry, including its helper and rig definitions, exactly once.
 const key='BEAT_QUEST_SCENE_'+id.toUpperCase();
 if(!args.includes('--live')&&(!src.includes('const '+key+' =') || !src.slice(at).includes(id+': '+key)))
   throw Error('Missing '+id+' in the compiled game. Assemble and build before capture.');
 const a=src.indexOf('const BeatQuestExShow ='),here=src.indexOf('const t0 = performance.now();',a);
 if(a<0||here<0)throw Error('No effect');
 src=src.slice(0,a)+src.slice(a,here).replace("if (P.phases[0][0] === 'scene') {","if (true) {").replace('wait.start();','').replace('wait.stop();','')+
 'clearTimeout(guard); await baked; await Promise.all(A.team.map(m=>beatQuestBakeArt("face",m.sp,b.members[m.i].colors,30,!!beatQuestBeforeSrc(m.sp)))); window.__film={P,A,setK,cv,draw:beatQuestExDraw,se:beatQuestExSe}; return;\n'+src.slice(here);
 return src.replace('if (alive && run.current.at === 0) finish();','/* offline */')+"\nwindow.__mount=p=>ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(BeatQuestExShow,{...p,onDone:()=>{}}));";
}
async function main(){
 const src=source();
 if(args.includes('--check')){
  new (require('vm').Script)(src,{filename:'capture.js'});
  console.log(id,'compiled replay syntax OK');
  return;
 }
 const html=read(root+'index.html'),font=read(parts+'battle.jsx').match(/@font-face\{font-family:BqImpactDigits;[^}]+\}/)[0];
 const shell='<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="stylesheet" href="tailwind.css"><style>'+font+' html,body,#root{margin:0;width:100%;height:100%;background:transparent;font-family:system-ui,sans-serif}</style><body><div id="root"></div>'+
 Array.from(html.matchAll(/<script src="((?:vendor|data)\/[^"]+)"/g),m=>'<script src="'+m[1]+'"></script>').join('\n')+'<script src="film.js"></script></body></html>';
 const server=require('http').createServer(async(req,res)=>{
  if(req.method==='POST'&&req.url==='/write'&&session){
   try{
    const chunks=[];for await(const b of req)chunks.push(b);
    await session.put(Buffer.concat(chunks),Number(req.headers['frames']));
    res.writeHead(200);res.end('ok');
   }catch(e){console.error(e);res.writeHead(500);res.end('fail')}
   return;
  }
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(shell)}
  if(u.pathname==='/film.js'){res.writeHead(200,{'content-type':'application/javascript'});return res.end(src)}
  const f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){console.warn('Missing '+u.pathname);res.writeHead(404);return res.end()}
  const mime={'.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));server.unref();
 tick(id,'assembled');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||(['/usr/bin/chromium','/opt/pw-browsers/chromium'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile())),args:['--no-sandbox','--disable-background-networking','--disable-gpu','--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=127.0.0.1','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 try{
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,serviceWorkers:'block',locale:'ja-JP'});
 page.setDefaultTimeout(120000);
 const origin='http://127.0.0.1:'+server.address().port;
 const errors=[];
 page.on('pageerror',e=>{console.error(e.stack||e); errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(0,250))});
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  return r.continue();
 });
 tick(id,'opened');await page.goto(origin+'/');tick(id,'loaded');
 if(errors.length)throw Error(errors[0]);
 await page.evaluate(p=>window.__mount(p),{b,log,fresh:!args.includes('--again')});
 await page.waitForFunction(()=>!!window.__film,null,{timeout:120000});
 tick(id,'ready');
 await page.addStyleTag({content:'html,body,#root,.bqe{background:transparent!important} .bqe canvas{visibility:hidden!important} .bqe *{animation:none!important} .bqe .got .who img{width:30px;height:30px;object-fit:cover}'});
 for(const [W,H] of [[844,390],[390,844]]){
 if(W>H&&args.includes('--portrait')||W<H&&args.includes('--wide'))continue;
 const tag=id+'-'+W+'x'+H;
 await page.setViewportSize({width:W,height:H});
 await page.waitForFunction(wide=>document.querySelector('.bqe').classList.contains('wide')===wide,W>H);
 const info=await page.evaluate(async ({W,H,crop,movie,dpr,oscale})=>{
  const {P,A,setK,cv,draw,se}=__film;if(document.querySelector('.bqe canvas')?.style.display==='none')throw Error('Guard expired');if(!A.scene||!A.bg||!A.foe||A.team.some(m=>!m.art))throw Error('Missing art');
  const phases=P.phases; let total=0,offsets=[],sounds=[];
  phases.forEach(ph=>{offsets.push(total);se(ph,A).forEach(([t,s,d])=>sounds.push([Math.round(t+total),s,d]));total+=ph[1]||1500});
  await document.fonts.load('900 100px BqImpactDigits');await document.fonts.ready;
  const g=cv.current.getContext('2d',{willReadFrequently:true}),output=document.createElement('canvas'),cg=output.getContext('2d',{alpha:false,willReadFrequently:true});
  const D=crop.length?crop[3]||5:dpr;
  g.canvas.width=Math.round(D*W);g.canvas.height=Math.round(D*H);
  const OS=crop.length?1:oscale;output.width=crop.length?crop[2]||400:Math.round(OS*W);output.height=crop.length?crop[4]||output.width:Math.round(OS*H);
  const bg=A.bg,s=Math.max(W/bg.width,H/bg.height),bw=bg.width*s,bh=bg.height*s;
  let low=0,layer=null,kind='';
  window.phase=async i=>{
   ReactDOM.flushSync(()=>setK(i));await Promise.all([...document.images].map(im=>im.decode().catch(()=>{}))); await document.fonts.ready;
   low=document.querySelector('.got')?.offsetHeight||0;
   kind=document.querySelector('.got')?'got':document.querySelector('.talk')?'talk':'';
   return kind||'base';
  };
  window.overlay=async data=>{layer=new Image();layer.src='data:image/png;base64,'+data;await layer.decode()};
  const render=([i,t,x,y])=>{
   const ph=phases[i];
   g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
   draw(g,{...A,W,H,wide:W>H,last:i===phases.length-1,low},ph,t,offsets[i]+t);
   cg.setTransform(1,0,0,1,0,0);cg.fillStyle='#0b0820';cg.fillRect(0,0,output.width,output.height);
   if(crop.length){cg.drawImage(g.canvas,Math.round(output.width/2-D*(x??crop[0])),Math.round(output.height/2-D*(y??crop[1])));}
   else{
    cg.setTransform(OS,0,0,OS,0,0);
    cg.drawImage(bg,(W-bw)/2,(H-bh)/2,bw,bh);cg.drawImage(g.canvas,0,0,W,H);
    if(layer){
     const a=1-Math.pow(1-Math.min(1,t/(kind==='got'?220:140)),1.65);
     if(kind==='talk'&&a<1){cg.drawImage(layer,0,0,layer.width,layer.height*.33,0,0,W,H*.33);cg.globalAlpha=a;cg.drawImage(layer,0,layer.height*.33,layer.width,layer.height*.67,0,H*.33+8*(1-a),W,H*.67);cg.globalAlpha=1;}
     else cg.drawImage(layer,0,kind==='got'?low*(1-a):0,W,H);
    }
   }
   if(movie){
    const data=output.toDataURL('image/jpeg',.95).slice(23);
    return Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
   }
   return output.toDataURL('image/png').split(',')[1];
  };
  window.framesOf=async jobs=>{
   if(!movie)return jobs.map(render);
   let pending=Promise.resolve(),dt=0;
   for(let i=0;i<jobs.length;i+=12){
    const batch=jobs.slice(i,i+12);
    const t=performance.now(),jpg=batch.map(render);dt+=performance.now()-t;
    const blob=new Blob(jpg);
    await pending;
    pending=fetch('/write',{method:'POST',body:blob,headers:{frames:String(batch.length)}}).then(async response=>{if(!response.ok)throw Error('Local encode failed');await response.text()});
   }
   await pending;return dt;
  };
  return {phases,offsets,sounds,total,hits:A.scene.hits,name:A.name,talk:A.talk,damage:A.v};
 },{W,H,crop,movie,dpr:Number(opt('dpr','1.5')),oscale:Number(opt('scale','1.5'))});
 tick(tag,info.name,'damage',info.damage,JSON.stringify(info.phases),info.total,'ms');
 fs.writeFileSync(out+'/'+tag+'-info.json',JSON.stringify(info,null,2));
 if(movie)session=encoder(tag,info);
 const {phases,offsets,sounds,total}=info;
 const jobs=movie?Array.from({length:Math.ceil(total*.03)},(_,n)=>{
  const ms=n*1000/30,i=offsets.findLastIndex(t=>t<=ms);
  return [i,ms-offsets[i],''];
 }):times.map((t,n)=>{
  const i=phases.findIndex(p=>p[0]==='scene'&&t>=p[3]&&t<p[4]);if(i<0)throw Error('No scene phase at '+t);
  const q=joints[n];
  return [i,t-phases[i][3],out+'/'+tag+'-'+t+(crop.length?'-crop':'')+(q?'-'+n:'')+'.png',...(q?[+q[1],+q[2]]:[])];
 });
 let baseLayer,current=-1;
 for(let n=0;n<jobs.length;){
  const i=jobs[n][0];
  if(i!==current&&!crop.length){
   const type=await page.evaluate(i=>phase(i),i);
   const data=(type==='base'&&baseLayer)|| (await page.screenshot({omitBackground:true,scale:'device',type:'png'})).toString('base64');
   if(type==='base')baseLayer=data;
   await page.evaluate(data=>overlay(data),data);current=i;
  }
  let e=n+1;while(e<jobs.length&&e<n+(movie?320:8)&&jobs[e][0]===i)e++;
  const result=await page.evaluate(j=>framesOf(j),jobs.slice(n,e).map(([i,t,file,...xy])=>[i,t,...xy]));
  if(!movie)result.forEach((data,k)=>fs.writeFileSync(jobs[n+k][2],Buffer.from(data,'base64')));
  if(movie&&(e===jobs.length||jobs[e][0]!==i))tick(tag,phases[i][0],e+'/'+jobs.length,(result/1000).toFixed(2)+' render s');
  n=e;
 }
 if(!movie&&!joints.length&&!args.includes('--each')){const cols=+opt('cols','0')||(W>H?5:10);require('child_process').execFileSync('ffmpeg',['-v','error','-y',...jobs.flatMap(j=>['-i',j[2]]),'-filter_complex',jobs.map((_,k)=>`[${k}:v]scale=${opt('cell',W>H?'420':'200')}:-2,pad=iw+4:ih+4:2:2:black[v${k}]`).join(';')+';'+jobs.map((_,k)=>`[v${k}]`).join('')+(jobs.length>1?`concat=n=${jobs.length},tile=${Math.min(cols,jobs.length)}x${Math.ceil(jobs.length/cols)}`:'null'),'-frames:v','1',out+'/'+tag+(opt('name','')||'')+'-sheet.jpg']);tick('sheet',out+'/'+tag+(opt('name','')||'')+'-sheet.jpg',times.join(' '));}
 if(joints.length){
  const cols=Math.min(+opt('cols','3'),jobs.length),size=crop[2];
  const pic=await page.evaluate(async ({cols,size,files,joints,title})=>{
   const c=document.createElement('canvas'),g=c.getContext('2d');
   c.width=cols*(size+8)+8;c.height=Math.ceil(files.length/cols)*(size+40)+54;
   g.fillStyle='#111923';g.fillRect(0,0,c.width,c.height);g.fillStyle='#caedff';g.font='bold 20px sans-serif';g.fillText(title,10,30,c.width-20);
   for(let n=0;n<files.length;n++){
    const im=new Image();im.src='data:image/png;base64,'+files[n];await im.decode();
    const x=(n%cols)*(size+8)+8,y=Math.floor(n/cols)*(size+40)+46;
    g.drawImage(im,x,y);g.fillStyle='#f0f7ff';g.font='bold 16px sans-serif';
    const [t,a,b,label='']=joints[n];g.fillText(t+' ms  '+label+'  ('+a+', '+b+')',x+2,y+size+22,size-4);
   }
   return c.toDataURL().split(',')[1];
  },{cols,size,joints,title:opt('title',tag+'  付け根と継ぎ目  ×5'),files:jobs.map(j=>fs.readFileSync(j[2]).toString('base64'))});
  fs.writeFileSync(out+'/'+tag+'-joints.png',Buffer.from(pic,'base64'));
 }
 if(movie){await session.finish();session=null;}
 if(errors.length)throw Error(errors.join('\n'));
 }
 }finally{
  for(const ff of active){ff.stdin.end();ff.kill();}
  await browser.close();server.close();
 }
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1});
