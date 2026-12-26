// 使い方: node docs/progress/beat-dungeon-next-2026-12-26/shot.js <出力先> <before|after> <pr2|fav>  (前の版は SHOT_REV=<main のコミット> を付ける)
const path=require('path'),http=require('http'),fs=require('fs');const ROOT=path.resolve(__dirname,'../../..');
const {SEED,openDungeon,screenIs,click,setRun,closeOverlays}=require(ROOT+'/tools/mode/rhythm-dungeon-wide-walk');
const serveRev=require(ROOT+'/tools/browser/serve-rev');const FROM=serveRev.make(ROOT);
const OUT=process.argv[2],TAG=process.argv[3],SCENE=process.argv[4]||'pr1',DSF=2;
const MIME={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.m4a':'audio/mp4','.json':'application/json','.svg':'image/svg+xml'};
(async()=>{fs.mkdirSync(OUT,{recursive:true});
const server=await new Promise(r=>{const s=http.createServer((q,res)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));const t=MIME[path.extname(f)]||'application/octet-stream';if(serveRev.serve(FROM,ROOT,f,res,t))return;if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(res);}).listen(0,()=>r(s));});
const url=`http://localhost:${server.address().port}/monster-hero/index.html`;
const {chromium}=require(ROOT+'/tools/node_modules/playwright');const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const scenes=require('./scenes.js')[SCENE];
await Promise.all([[844,390],[390,844],[320,568]].map(async([W,H])=>{const c=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:DSF});
 await c.addInitScript(SEED);await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
 const shot=async n=>{await p.waitForTimeout(500);await p.screenshot({path:`${OUT}/${n}-${W}x${H}-${TAG}.png`});
  const m=await p.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('[data-rhythm-dungeon] *')){const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.bottom>innerHeight+1)&&!e.children.length&&e.textContent.trim())o.push(e.textContent.trim().slice(0,20)+' '+Math.round(r.right)+','+Math.round(r.bottom));}return o.slice(0,6);});
  console.log(`${n} ${W}x${H} ${TAG}`,m.length?'はみ出し: '+m.join(' / '):'');};
 try{await scenes({p,url,shot,W,H,TAG,openDungeon,screenIs,click,setRun,closeOverlays});}catch(e){console.log('NG',W,e.message.slice(0,300));}
 if(errs.length)console.log('エラー',W,errs.slice(0,3));await c.close();}));
await b.close();server.close();process.exit(0);})();
