// 対戦の合間の画面が替わるたびに撮る(shim.js のあとに -r で読む)
const pw=require('/opt/node-tools/node_modules/playwright'),l=pw.chromium.launch,path=require('path');
pw.chromium.launch=async o=>{const b=await l(o),nc=b.newContext.bind(b);b.newContext=async x=>{const c=await nc(x),np=c.newPage.bind(c);c.newPage=async()=>{const p=await np(),seen={};let busy=0,n=0;
setInterval(async()=>{if(busy)return;busy=1;try{const k=await p.evaluate(()=>{const e=[...document.querySelectorAll('.mh-phase,[data-wave-result],[data-champion-screen],[data-pick-screen],[data-reward-pick],.mh-result-fx')].pop();return e?(e.dataset.screen||e.dataset.pickScreen||[...e.attributes].map(a=>a.name).find(a=>a.startsWith('data-'))||e.className.slice(0,30)):''});
if(k&&(seen[k]=(seen[k]||0)+1)<=2){n++;await p.screenshot({path:path.join(process.env.SHOT_DIR,String(n).padStart(2,'0')+'-'+k.replace(/\W+/g,'_')+'.png')})}}catch(e){}busy=0},700);return p};return c};return b};
