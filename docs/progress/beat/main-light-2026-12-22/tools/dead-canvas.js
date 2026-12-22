// 起動から数えて、だれが canvas を作り、曲の途中のごみ集めで何枚が始末されるか: node dead-canvas.js '<json>' { name, root, song, diff, sec, settings, from }
const S=require('../../../../../tools/mode/lib/rhythm-play-session');
const o=Object.assign({song:'sweet_trap',diff:'HELL',view:'縦',sec:20,from:30000,sigma:18,settings:{}},JSON.parse(process.argv[2]));
const INIT=`window.__mhForceLowMemAudio=true;(()=>{const L=window.__dc={made:{},dead:{},phase:'曲の前',log:[]};const fr=new FinalizationRegistry(k=>{L.dead[k]=(L.dead[k]||0)+1;});
 const who=()=>String(new Error().stack).split('\\n').slice(3).map(x=>(x.match(/at (?:new )?([\\w$.<>]+)/)||[])[1]||'').filter(x=>x&&!/^(Object|Array|HTML|b|Promise)/.test(x)).slice(0,4).join(' < ');
 const ce=Document.prototype.createElement;Document.prototype.createElement=function(t,...a){const e=ce.call(this,t,...a);const n=String(t).toLowerCase();if(n==='canvas'||n==='img'||n==='video'){const k=L.phase+' '+n+' '+(n==='canvas'?who():'');L.made[k]=(L.made[k]||0)+1;fr.register(e,k);}return e;};})();`;
(async()=>{const p=await S.openPlay({song:o.song,diff:o.diff,view:o.view,from:o.from,lead:700,raster:false,init:INIT,root:o.root,settings:o.settings,dpr:2.625,args:['--js-flags=--expose-gc --heap-growing-percent=900 --no-memory-reducer'],bot:{sigma:o.sigma}});
try{await p.page.evaluate(()=>{window.__dc.phase='曲の中';window.__dc.d0={...window.__dc.dead};});await p.page.waitForTimeout(o.sec*1000);
 const r=await p.page.evaluate(async()=>{const t=performance.now();gc({type:'major',execution:'sync'});const d=performance.now()-t;await new Promise(r=>setTimeout(r,600));return {d,made:window.__dc.made,dead:window.__dc.dead,d0:window.__dc.d0};});
 const now={};for(const [k,v] of Object.entries(r.dead)){const x=v-(r.d0[k]||0);if(x>0)now[k]=x;}
 const sum=(m,re)=>Object.entries(m).filter(([k])=>re.test(k)).reduce((s,[,v])=>s+v,0);
 console.log(`■ ${o.name||''} ${o.song} ${o.diff}: 作った canvas 曲の前 ${sum(r.made,/^曲の前 canvas/)}枚・曲の中 ${sum(r.made,/^曲の中 canvas/)}枚 / 曲の途中のごみ集め1回で始末した canvas ${sum(now,/ canvas /)}枚(曲が始まる前に始末済み ${sum(r.d0,/ canvas /)}枚)・img ${sum(now,/ img /)}`);
 for(const [k,v] of Object.entries(now).filter(([k])=>/ canvas /.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,14))console.log(`   ${v}枚 / 作った ${r.made[k]}枚  ${k}`);
if(o.made)for(const [k,v] of Object.entries(r.made).filter(([k])=>/^曲の中 canvas/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,12))console.log('   曲の中で作った '+v+'枚  '+k);
}finally{await p.browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
