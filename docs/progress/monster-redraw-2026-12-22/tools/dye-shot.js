// 全モンスターを染めて、焼いた絵の画素の印を出す: node hash.js <配信フォルダ> <出力json> [on]
const path=require('path'),http=require('http'),fs=require('fs'),pw=require('playwright');const [root,out,on]=process.argv.slice(2);
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const req=[];const srv=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(root,u.replace(/^\/+/,''));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404);a.end();return;}if(/dye2\//.test(u))req.push(u);a.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});let b=fs.readFileSync(f);if(on&&/ally-monsters/.test(f))b=Buffer.from(b.toString().replace('var DYE_V2_OPEN = false;','var DYE_V2_OPEN = true;'));a.end(b);});await new Promise(r=>srv.listen(0,r));
const b=await pw.chromium.launch(),p=await b.newPage();await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});await p.waitForFunction(()=>typeof _bakeDyedLayers==='function'&&typeof ALL_PLAYER_MONSTERS!=='undefined',null,{timeout:60000});

if(process.env.SET)await p.evaluate(x=>{window.__set=x;},JSON.parse(process.env.SET));
for(const id of (process.env.IDS||'Mocchi,Ham,Undine,Yaobikuni').split(',')){const cols=(process.env.COL||'blue').split(',');
const r=await p.evaluate(async([id,cols])=>{
if(window.__set)for(const [k,v] of Object.entries(window.__set))MASU_COLOR_REGION_DYE[k]=v;
const load=u=>new Promise((k,e)=>{const im=new Image();im.onload=()=>k(im);im.onerror=e;im.src=u;});
const src=ALL_PLAYER_MONSTERS[id].imgUrl,art=await load(src),n=art.naturalWidth,h=art.naturalHeight;
const cv=(im)=>{const c=document.createElement('canvas');c.width=n;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';if(im)x.drawImage(im,0,0,n,h);return[c,x];};
const N=(MASU_COLOR_REGION_HUES[id]||[1]).length;const mk=await getDyeRegionMasks(id,src);
const sum=new Uint16Array(n*h);for(const m of mk){if(!m)continue;const [,x]=cv(await load(m));const d=x.getImageData(0,0,n,h).data;for(let i=0;i<n*h;i++)sum[i]=Math.min(255,sum[i]+d[i*4+3]);}
const [,ax]=cv(art);const ad=ax.getImageData(0,0,n,h).data;const on=i=>ad[i*4+3]>=32;
const [oc,ox]=cv(null);const od=ox.createImageData(n,h);const lum=[];let cnt=0,all=0;const box=[];
for(let y=0;y<h;y++)for(let x=0;x<n;x++){const i=y*n+x;if(!on(i))continue;const r=ad[i*4],g=ad[i*4+1],b=ad[i*4+2],M=Math.max(r,g,b),m=Math.min(r,g,b);
 od.data[i*4]=od.data[i*4+1]=od.data[i*4+2]=120+0.5*((r+g+b)/3);od.data[i*4+3]=255;
 if((M?(M-m)/M:0)<.1||M/255<.25)continue;const rim=[[x-3,y],[x+3,y],[x,y-3],[x,y+3]].some(([a,b])=>a<0||b<0||a>=n||b>=h||!on(b*n+a));if(rim)continue;all++;if(sum[i]<32){cnt++;box.push([x,y,r,g,b,sum[i]]);od.data[i*4]=255;od.data[i*4+1]=0;od.data[i*4+2]=0;}}
ox.putImageData(od,0,0);
const outs={bare:oc.toDataURL()};
for(const c of cols){const cs=_dyedColorsOf(id,Array(N).fill(c),src);const ent=await Promise.all(cs.map((c,i)=>Promise.resolve(getRecoloredImage(src,c,id,i)).then(u=>[_recoloredKey(i,c),u])));const {layers,key}=_dyedBakeOf(id,src,cs,mk,Object.fromEntries(ent));const u=await _bakeDyedLayers(key,src,layers);const [c2]=cv(await load(u));outs[c]=c2.toDataURL();}
return{outs,n,h,cnt,all,box};},[id,cols]);
for(const k in r.outs)fs.writeFileSync(path.join(out,`${process.env.TAG||''}${id}-${on?'on':'off'}-${k.replace(/[^a-z0-9]/gi,'')}.png`),Buffer.from(r.outs[k].split(',')[1],'base64'));fs.writeFileSync(path.join(out,`${id}-${on?'on':'off'}.json`),JSON.stringify(r.box));console.log(id,on||'off',r.n+'x'+r.h,'内側の塗り残し',r.cnt,(r.cnt/r.all*100).toFixed(2)+'%');}
await b.close();srv.close();})();
