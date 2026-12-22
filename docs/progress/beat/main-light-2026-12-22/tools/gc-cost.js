// 捨てた canvas・GPU の絵のどちらが効くか、どの段が伸びるかを分けて測る
const {chromium}=require('../../../../../tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--js-flags=--expose-gc','--enable-precise-memory-info']});const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2.625});const c=await p.context().newCDPSession(p);
await p.setContent('<!doctype html><canvas id=g width=1024 height=2216></canvas>');
await p.evaluate(()=>{window.keep=[];for(let i=0;i<260000;i++)keep.push({timeMs:i*1.5,lane:i%6,type:'TAP',w:{a:i,b:[i,i+1]}});const gl=window.gl=document.getElementById('g').getContext('webgl');
 window.make=(n,mode)=>{const M=new WeakMap();for(let i=0;i<n;i++){let c=null;if(mode!=='tex'){c=document.createElement('canvas');c.width=234;c.height=53;const g=c.getContext('2d');g.setTransform(2.625,0,0,2.625,0,0);g.font='900 12px sans-serif';g.fillStyle='#fff';g.fillText('SLOW '+i+'ms',2,14);}
   if(mode!=='cv'){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(c)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,234,53,0,gl.RGBA,gl.UNSIGNED_BYTE,null);if(c)M.set(c,{t});}}gl.bindTexture(gl.TEXTURE_2D,null);};});
await c.send('Emulation.setCPUThrottlingRate',{rate:4});const wait=ms=>p.waitForTimeout(ms);
const ev=[];c.on('Tracing.dataCollected',e=>ev.push(...e.value));
await c.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['v8','disabled-by-default-v8.gc','blink_gc','disabled-by-default-blink_gc','devtools.timeline','toplevel','blink.user_timing','cppgc','disabled-by-default-cppgc']}});
const res={};
for(let k=0;k<4;k++)for(const [n,mode] of [[0,'both'],[200,'both'],[200,'cv'],[200,'tex']])for(const how of ['sync','async']){await p.evaluate(()=>{gc();gc();});await wait(200);await p.evaluate(([n,m])=>make(n,m),[n,mode]);await wait(300);
 const t=await p.evaluate(async h=>{const t=performance.now();performance.mark('gcs');if(h==='sync')gc({type:'major',execution:'sync'});else await gc({type:'major',execution:'async'});const d=performance.now()-t;performance.mark('gce');
  // 集めたあと、合図が何ms遅れるか(後片付けがメインで走る分)
  let worst=0,last=performance.now();await new Promise(r=>{let i=0;const f=()=>{const now=performance.now();worst=Math.max(worst,now-last);last=now;++i<25?setTimeout(f,4):r();};setTimeout(f,0);});return [d,worst];},how);
 const key=`${n}枚 ${mode==='both'?'canvas+絵':mode==='cv'?'canvas だけ':'絵だけ'} ${how}`;(res[key]=res[key]||[]).push(t);}
const done=new Promise(r=>c.once('Tracing.tracingComplete',r));await c.send('Tracing.end');await done;
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];for(const [k,v] of Object.entries(res))console.log(`${k}: 集める ${med(v.map(x=>x[0])).toFixed(0)}ms(${v.map(x=>x[0].toFixed(0)).join(' ')})・そのあと最長の遅れ ${med(v.map(x=>x[1])).toFixed(0)}ms`);
await b.close();})().catch(e=>{console.error(e);process.exit(1);});
