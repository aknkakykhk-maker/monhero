// 部位の絵を、前の計算・今の画面側・裏の作業の3通りで作り、1画素ずつ比べる。通信はこの中で返す
const R=process.env.MH_ROOT,fs=require('fs'),path=require('path'),kind=process.argv[2]||'chromium';
const pw=require(process.env.PW||'playwright');
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.PNG':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg'};
const o=fs.readFileSync(__dirname+'/dye-old.jsx','utf8'),a=o.indexOf('const _smoothExactMaskAlphas = async'),old=o.slice(a,o.indexOf('  } catch (_) { return false; }\n};',a)+35).replace('_smoothExactMaskAlphas','__oldSmooth');
(async()=>{const b=await pw[kind].launch(kind==='chromium'?{executablePath:'/opt/pw-browsers/chromium'}:{});const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
if(!process.env.MH_NONET||await fetch('https://example.com',{signal:AbortSignal.timeout(3000)}).then(()=>1,()=>0)){console.log('外の網があるので止める');process.exit(1);}
await new Promise((s)=>require('http').createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));}).listen(8972,'127.0.0.1',s));
const p=await c.newPage(),err=[];p.on('pageerror',(e)=>err.push(String(e).slice(0,200)));await p.goto('http://127.0.0.1:8972/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await p.waitForFunction(()=>typeof getDyeRegionMasks==='function'&&typeof ALL_PLAYER_MONSTERS==='object',null,{timeout:120000});


const N=+(process.argv[3]||0);await p.waitForTimeout(2500);
const r=await p.evaluate(async(N)=>{const col=['#ff5a7a','#5ad1ff','#ffe066','#8cff8c','#c08cff','#ffa04a','#4affd0','#ff9ad5'];const ids=(N===1?['Pandora']:N===2?['Pandora','Tiger']:Object.keys(DYE_V2_SMOOTH_IDS)).filter((id)=>ALL_PLAYER_MONSTERS[id]);
const h=document.createElement('div');h.style.cssText='position:fixed;inset:0;z-index:99999;background:#fff;overflow:hidden';document.body.append(h);const one=(id)=>React.createElement('div',{key:id,'data-k':id,style:{width:90,height:90,display:'inline-block'}},React.createElement(DyedMonsterImage,{baseId:id,src:ALL_PLAYER_MONSTERS[id].imgUrl,masuColors:col.slice(0,MASU_COLOR_REGION_HUES[id].length),alt:'',className:'w-full h-full object-contain'}));
const t0=performance.now();ReactDOM.createRoot(h).render(ids.map(one));const st={};let back=0,frames=0,origMs=0,last=t0;const done=()=>ids.every((id)=>st[id]&&st[id].ok);
await new Promise((res)=>{const f=()=>{const t=performance.now();frames++;let any=false;for(const id of ids){const im=h.querySelector('[data-k="'+id+'"] img');if(!im)continue;const s=st[id]||(st[id]={first:null,ok:0});const shown=im.complete&&im.naturalWidth>0;if(im.src.startsWith('blob:')){if(shown&&!s.ok)s.ok=t-t0;}else if(shown){any=true;if(s.first===null)s.first=t-t0;if(s.ok)back++;}}if(any)origMs+=t-last;last=t;if((done()&&t-t0>800)||t-t0>20000)res();else requestAnimationFrame(f);};requestAnimationFrame(f);});
const ok=ids.map((id)=>st[id].ok),fs=ids.map((id)=>st[id].ok-(st[id].first??st[id].ok));const hash={};for(const id of ids){const im=h.querySelector('[data-k="'+id+'"] img');const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let a=2166136261;for(let i=0;i<d.length;i++)a=Math.imul(a^d[i],16777619)>>>0;hash[id]=im.src.slice(0,5)+c.width+'x'+c.height+':'+a;}
return{n:ids.length,最初に染まる:Math.round(Math.min(...ok)),全員染まる:Math.round(Math.max(...ok)),元の色が見えた平均:Math.round(fs.reduce((a,b)=>a+b,0)/fs.length),元の色へ戻ったコマ:back,コマ:frames,hash};},N);
fs.writeFileSync(process.env.OUT,JSON.stringify(r.hash));delete r.hash;console.log(JSON.stringify(r));
await b.close();process.exit(0);})().catch((e)=>{console.log('失敗',String(e).slice(0,500));process.exit(1);});
