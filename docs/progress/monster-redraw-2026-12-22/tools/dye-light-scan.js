// 全モンスターを染めて、焼いた絵の画素の印を出す: node hash.js <配信フォルダ> <出力json> [on]
const path=require('path'),http=require('http'),fs=require('fs'),pw=require('playwright');const [root,out,on]=process.argv.slice(2);
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const req=[];const srv=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(root,u.replace(/^\/+/,''));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404);a.end();return;}if(/dye2\//.test(u))req.push(u);a.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});let b=fs.readFileSync(f);if(on&&/ally-monsters/.test(f))b=Buffer.from(b.toString().replace('var DYE_V2_OPEN = false;','var DYE_V2_OPEN = true;'));a.end(b);});await new Promise(r=>srv.listen(0,r));
const b=await pw.chromium.launch(),p=await b.newPage();await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});await p.waitForFunction(()=>typeof _bakeDyedLayers==='function'&&typeof ALL_PLAYER_MONSTERS!=='undefined',null,{timeout:60000});

if(process.env.SET)await p.evaluate(x=>{for(const k in x)MASU_COLOR_REGION_DYE[k]=x[k];},JSON.parse(process.env.SET));
const r=await p.evaluate(async(only)=>{const load=u=>new Promise((k,e)=>{const im=new Image();im.onload=()=>k(im);im.onerror=e;im.src=u;});const O=[];
for(const id of Object.keys(MASU_COLOR_REGION_HUES).filter(i=>ALL_PLAYER_MONSTERS[i]&&(!only||only.includes(i)))){const m=ALL_PLAYER_MONSTERS[id],src=m.formAfterImgUrl||m.imgUrl,art=await load(src);const z=Math.min(1,512/Math.max(art.naturalWidth,art.naturalHeight)),n=Math.round(art.naturalWidth*z),h=Math.round(art.naturalHeight*z);
const px=im=>{const c=document.createElement('canvas');c.width=n;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,n,h);return x.getImageData(0,0,n,h).data;};
const A=px(art),mk=await getDyeRegionMasks(id,src);const L=(d,i)=>(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2])/255;
for(let q=0;q<mk.length;q++){if(!mk[q])continue;const M=px(await load(mk[q]));const o={id,q:q+1,set:JSON.stringify((MASU_COLOR_REGION_DYE[id]||[])[q]||null)};let first=1;
for(const c of ['red','blue','green']){const D=px(await load(await Promise.resolve(getRecoloredImage(src,c,id,q))));let k=0,a=0,a2=0,b=0,b2=0,s=0,light=0;const e=[];
for(let i=0;i<n*h;i++){if(M[i*4+3]<230||A[i*4+3]<250||D[i*4+3]<250)continue;const l=L(A,i);if(l<.25)continue;const v=L(D,i);k++;a+=l;a2+=l*l;b+=v;b2+=v*v;s+=_rgbToHsv(A[i*4],A[i*4+1],A[i*4+2])[1];}
if(k<150)break;const ma=a/k,mb=b/k;o.n=k;o.l=+ma.toFixed(2);o.s=+(s/k).toFixed(2);o.cvA=+(Math.sqrt(a2/k-ma*ma)/ma).toFixed(3);o[c]=+((Math.sqrt(Math.max(0,b2/k-mb*mb))/mb)/Math.max(.004,o.cvA)).toFixed(2);}
if(o.n)O.push(o);}}return O;},process.env.ONLY?process.env.ONLY.split(','):null);
fs.writeFileSync(out,JSON.stringify(r));
await b.close();srv.close();})();
