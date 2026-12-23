// 30秒の戦い。止まりごとに中身(関数)を出す。 node jank.js now|boost port [prof]
const {openBoostBattle}=require('/home/user/monhero/tools/battle/battle-fx-boost-stage');const fs=require('fs');
const [,,mode,port,prof]=process.argv,boost=mode==='boost';
const TEAM=['Undine','Ark','Golem','Floriel'];
const J=[[[2,'大パンチ'],[0,'アクアウェイブ'],[1,'神光よ汚れを祓え']],[[3,'風花よ宵を斬り裂け'],[2,'銀河破壊',1],[0,'アイスコフィン',1]],[[1,'聖光よ奇跡を灯せ',1],[3,'幽幻なる氷華の大輪',1],[2,'大キック']],[[0,'ブラッドミスト'],[1,'世界を揺らせ'],[2,'竜巻アタック',1]]];
const pss=(pid)=>{const m={};for(const x of fs.readdirSync('/proc'))if(/^\d+$/.test(x))try{m[x]=fs.readFileSync(`/proc/${x}/stat`,'utf8').split(') ').pop().split(' ')[1]}catch{}const own=new Set([String(pid)]);let n=0;while(n!==own.size){n=own.size;for(const k in m)if(own.has(m[k]))own.add(k)}const o={r:0,g:0};for(const k of own)try{const c=fs.readFileSync(`/proc/${k}/cmdline`,'utf8'),t=/type=renderer/.test(c)?'r':/type=gpu/.test(c)?'g':null;if(t)o[t]+=+/Pss:\s+(\d+)/.exec(fs.readFileSync(`/proc/${k}/smaps_rollup`,'utf8'))[1]/1024}catch{}return o};
(async()=>{const b=await openBoostBattle({port:+port,boost,dpr:2}),p=b.page,c=await b.ctx.newCDPSession(p),bc=await b.browser.newBrowserCDPSession();
const pid=(await bc.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
await p.waitForTimeout(1500);await p.evaluate(T=>window.__bt.setup({team:T.map((mon,slot)=>({slot,mon})),hp:9e6}),TEAM);
await c.send('Emulation.setCPUThrottlingRate',{rate:4});
await p.evaluate(()=>{const H=window.__h=[];const w=(o,k)=>{const f=o[k];if(typeof f!=='function')return;o[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(d>12)H.push([Math.round(t),Math.round(d),k,new Error().stack.split('\n').slice(2,9).map(x=>(/at (\S+)/.exec(x)||[])[1]).join('<')]);return r}};
for(const C of [WebGLRenderingContext.prototype,CanvasRenderingContext2D.prototype])for(const k of Object.getOwnPropertyNames(C)){const d=Object.getOwnPropertyDescriptor(C,k);if(d&&typeof d.value==='function'&&d.writable)w(C,k)}w(HTMLCanvasElement.prototype,'getContext');w(HTMLCanvasElement.prototype,'toBlob');w(Document.prototype,'getAnimations');w(Element.prototype,'getBoundingClientRect');w(window,'getComputedStyle');
const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(typeof f==='function'?(...z)=>{const t=performance.now();try{return f(...z)}finally{const d=performance.now()-t;if(d>45)H.push([Math.round(t),Math.round(d),'TIMER',f.name+' '+String(f).slice(0,90)])}}:f,ms,...a)});
await p.evaluate(()=>{const g=window.__g=[];let l=0;const f=n=>{if(l&&n-l>50)g.push([Math.round(l),Math.round(n-l)]);l=n;window.__n=(window.__n||0)+1;requestAnimationFrame(f)};requestAnimationFrame(f)});
if(prof){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:1000});await c.send('Profiler.start')}
const t0=await p.evaluate(()=>performance.now());const mk=[];let mx=0,mr=0,mg=0,go=true;const mem=(async()=>{while(go){const o=pss(pid);if(o.r+o.g>mx){mx=o.r+o.g;mr=o.r;mg=o.g}await new Promise(r=>setTimeout(r,500))}})();
let k=0;while(await p.evaluate(()=>performance.now())-t0<30000){const L=J[k++%J.length].map(([slot,name,u])=>({slot,name,mon:TEAM[slot],unique:!!u,crit:true}));
await p.waitForFunction(()=>{const q=window.__bt.props();return q&&!q.isBusy&&q.hand.length>=3},null,{timeout:30000});
mk.push([Math.round(await p.evaluate(l=>{window.__bt.cards(l);return performance.now()},L)),'手札'+k]);await p.waitForTimeout(700);
mk.push([Math.round(await p.evaluate(l=>{window.__bt.fire(l);return performance.now()},L)),'技'+k]);await p.waitForTimeout(400)}
const g=(await p.evaluate(()=>window.__g)).filter(x=>x[0]>=t0),n=await p.evaluate(()=>window.__n);go=false;await mem;
const lv=await p.evaluate(()=>BATTLE_FX_BOOST.quality.level);
console.log(mode,'50超',g.length,'100超',g.filter(x=>x[1]>100).length,'最長',Math.max(0,...g.map(x=>x[1])),'山',Math.round(mx),`(${Math.round(mr)}+${Math.round(mg)})`,'ターン',k,'コマ',n,lv,'誤',b.errors.length);
for(const h of await p.evaluate(()=>window.__h)){const m=mk.filter(x=>x[0]<=h[0]).pop();console.log(m?m[1]+'+'+(h[0]-m[0]):'前',...h.slice(1))}
if(prof){const {profile:P}=await c.send('Profiler.stop');const now=await p.evaluate(()=>performance.now());const M=new Map(P.nodes.map(n=>[n.id,n]));P.nodes.forEach(n=>(n.children||[]).forEach(q=>M.get(q).pa=n));const off=now-P.endTime/1000;let t=P.startTime/1000+off;const S=P.samples.map((s,i)=>{t+=P.timeDeltas[i]/1000;return [t,s,P.timeDeltas[i]/1000]});
const nm=n=>`${n.callFrame.functionName||'?'}@${(n.callFrame.url.split('/').pop()||'').slice(0,14)}:${n.callFrame.lineNumber}`;
for(const [a,d] of g.filter(x=>x[1]>90)){const self={},tot={};for(const [t,s,dt] of S)if(t>=a&&t<=a+d){const n=M.get(s);self[nm(n)]=(self[nm(n)]||0)+dt;const seen=new Set();for(let q=n;q;q=q.pa){const z=nm(q);if(!seen.has(z)&&!/react-dom|root\)/.test(z)){seen.add(z);tot[z]=(tot[z]||0)+dt}}}const top=(o,k)=>Object.entries(o).sort((x,y)=>y[1]-x[1]).slice(0,k).map(([a,b])=>a+'='+b.toFixed(0)).join(' ');const m=mk.filter(x=>x[0]<=a+d).pop();console.log(`\n${d}ms ${m?m[1]+'+'+(a-m[0]):''}\n  self ${top(self,6)}\n  tot ${top(tot,12)}`)}}
await b.close()})().catch(e=>{console.log('ERR',String(e).slice(0,400));process.exit(1)});
