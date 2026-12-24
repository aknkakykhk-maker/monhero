// WebKit と Chromium で同じ撮影の道具を走らせ、撮るたびに全部品の位置も残すかぶせ(node -r)。外の網があると始まらない。使い方は ../README.md
// ENGINE=webkit|chromium  VP=WxH(任意で上書き)  RECDIR=<置き場>(撮った順の絵と位置)
const Module=require('module'),fs=require('fs'),path=require('path'),{Readable}=require('stream');
const ROOT='/home/user/monhero',GAME=ROOT+'/monster-hero/';
const ENGINE=process.env.ENGINE||'webkit',VP=(process.env.VP||'').split('x').map(Number),REC=process.env.RECDIR;
if(REC)fs.mkdirSync(REC,{recursive:true});
const os=require('os');if(Object.keys(os.networkInterfaces()).some(k=>k!=='lo')){console.error('外の網があるので動かしません');process.exit(9)}
for(const k of Object.keys(process.env))if(/proxy/i.test(k))delete process.env[k];
const pw=(()=>{return require('/opt/node-tools/node_modules/playwright')})();
const SA=`<style>:root{--xsa-top:0px;--xsa-bottom:0px;--xsa-left:0px;--xsa-right:0px}
@media (orientation:portrait) and (min-height:780px) and (max-width:500px){:root{--xsa-top:47px;--xsa-bottom:34px}}
@media (orientation:landscape) and (min-width:780px) and (max-height:500px){:root{--xsa-left:47px;--xsa-right:47px;--xsa-bottom:21px}}</style>`;
const hit=f=>typeof f==='string'&&f.startsWith(GAME)&&/\.(js|css|html)$/.test(f)&&fs.existsSync(f);
const cache=new Map();
const rfs=fs.readFileSync,crs=fs.createReadStream;
const conv=f=>{if(!cache.has(f)){let t=rfs.call(fs,f,'utf8');t=t.replace(/env\(\s*safe-area-inset-(top|bottom|left|right)/g,'var(--xsa-$1');if(f.endsWith('.html'))t=t.replace(/<head[^>]*>/,m=>m+SA);if(process.env.UNFIX){const n=t.length;t=t.replace('@supports (word-break: auto-phrase) { .mh-app','@supports (color: red) { .mh-app').replace('text-[10px] whitespace-normal text-white','text-[10px] text-white');if(t.length!==n)console.log('  直す前に戻した',f)}cache.set(f,Buffer.from(t))}return cache.get(f)};
fs.createReadStream=function(f,...a){return hit(f)&&!(a[0]&&a[0].start!=null)?Readable.from([conv(f)]):crs.call(fs,f,...a)};
fs.readFileSync=function(f,o){if(hit(f)&&/index\.html$|compiled|\.css$|data\//.test(f)&&!process.env.NOCONV){const b=conv(f);const e=typeof o==='string'?o:o&&o.encoding;return e?b.toString(e):Buffer.from(b)}return rfs.call(fs,f,o)};
const st=fs.statSync;fs.statSync=function(f,...a){const s=st.call(fs,f,...a);if(hit(f)&&s.isFile())s.size=conv(f).length;return s};
const seed=()=>{let s=20261224;Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
// 見えている部品の位置を全部とる
const geo=()=>{const out=[],W=innerWidth,H=innerHeight;const walk=(el,key,par)=>{const c=getComputedStyle(el);if(c.display==='none')return;const r=el.getBoundingClientRect();let me=par;
 const own=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join('').replace(/\s+/g,' ').trim().slice(0,30);
 out.push([key,el.tagName.toLowerCase(),+r.left.toFixed(1),+r.top.toFixed(1),+r.width.toFixed(1),+r.height.toFixed(1),par,own,(el.getAttribute('class')||'').slice(0,90)+' '+[...el.attributes].filter(a=>a.name.startsWith('data-')).slice(0,3).map(a=>a.name+'='+a.value.slice(0,15)).join(' '),el.scrollWidth-el.clientWidth,c.position+'/'+c.display+'/'+c.visibility+'/'+c.opacity+'/'+c.fontSize,el.tagName==='BUTTON'?[c.flexDirection,c.alignItems,c.justifyContent,c.flexWrap].join(' '):el.tagName==='WBR'&&/nowrap|pre$/.test(c.whiteSpace)?'WBRNOWRAP':'']);me=out.length-1;
 if(out.length>9000||el.tagName==='svg'||el.tagName==='SVG')return;const n={};for(const k of el.children){const t=k.tagName;if(/^(STYLE|SCRIPT|LINK|META|HEAD)$/.test(t))continue;n[t]=(n[t]||0)+1;walk(k,key+'>'+t.toLowerCase()+n[t],me)}};walk(document.body,'body',-1);const bad=[...document.images].filter(i=>i.getAttribute('src')&&i.complete&&!i.naturalWidth&&i.getClientRects().length).map(i=>(i.currentSrc||i.src).slice(0,160));return{W,H,out,bad}};
let no=0;
const wrapRoute=o=>{const r=o.route.bind(o);o.route=(m,h,...a)=>r(m,async(rt,...z)=>{if(/^(blob|data):/.test(rt.request().url()))return rt.continue();const f=rt.fulfill.bind(rt),q=rt.request();const H=()=>{const h=q.headers();return{'access-control-allow-origin':h.origin||'*','access-control-allow-headers':h['access-control-request-headers']||'*','access-control-allow-methods':'*, GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS','access-control-expose-headers':'content-range'}};
if(ENGINE==='webkit'&&/supabase/.test(q.url())&&q.method()==='OPTIONS')return f({status:204,headers:H()});
rt.fulfill=(x={})=>f(ENGINE==='webkit'&&/supabase/.test(q.url())&&!(x.headers&&Object.keys(x.headers).some(k=>/allow-origin/i.test(k)))?{...x,headers:{...(x.headers||{}),...H()}}:x);return h(rt,...z)},...a)};
const wrapPage=p=>{if(p.__w)return;p.__w=1;p.on('requestfailed',q=>{if(/localhost/.test(q.url()))console.log('  読込失敗',q.url().slice(-90),q.failure()&&q.failure().errorText)});p.on('response',r=>{if(r.status()>=400&&/localhost/.test(r.url()))console.log('  応答',r.status(),r.url().slice(-90))});wrapRoute(p);const o=p.screenshot.bind(p);p.screenshot=async(a={})=>{if(!REC)return o(a);const g=await p.evaluate(geo).catch(()=>null);const b=await o(a);if(g){const n=a.path?path.basename(a.path).replace(/\.\w+$/,''):String(++no).padStart(3,'0');try{const s=require(ROOT+'/tools/node_modules/sharp');}catch{}
 let q=path.join(REC,n);fs.writeFileSync(q+'.json',JSON.stringify(g));if(!a.path||1)fs.writeFileSync(q+'.png',b)}return b}};
const wrapCtx=c=>{wrapRoute(c);const np=c.newPage.bind(c);c.newPage=async()=>{const p=await np();wrapPage(p);return p};c.on('page',wrapPage);return c};
const fixCtx=(o={})=>{o={...o};if(VP[0]){const v=o.viewport||{width:0,height:0};if(!(process.env.VPONLY)||v.width===390)o.viewport={width:VP[0],height:VP[1]}}if(process.env.DSF)o.deviceScaleFactor=+process.env.DSF;delete o.permissions;delete o.defaultBrowserType;o.serviceWorkers='block';return o};
const wk=pw.webkit,cr=pw.chromium,wkl=wk.launch.bind(wk),crl=cr.launch.bind(cr);
const launch=async(o={})=>{let b;if(ENGINE==='webkit'){b=await wkl({headless:true,env:{...process.env},executablePath:ROOT+'/tools/out/pw-webkit/webkit-2359/pw_run.sh'})}else b=await crl({...o});
 const nc=b.newContext.bind(b);b.newContext=async o=>{const c=wrapCtx(await nc(fixCtx(o)));await require(ROOT+"/tools/boot/first-tap").attach(c);await c.addInitScript(seed);return c};b.newPage=async o=>{const c=await b.newContext(o);return c.newPage()};return b};
cr.launch=launch;
const load=Module._load;Module._load=function(r,...a){if(r==='playwright'||r==='playwright-core'||/node_modules\/playwright(-core)?$/.test(r))return pw;return load.call(this,r,...a)};
