// 時計を止めてコマを進め、1コマの計算(JS)を版ごとに交互に測る: node moving-js.js <song> <diff> <view> <コマ数> <繰り返し> 名=root...
const S=require('../../../../../tools/mode/lib/rhythm-play-session'),{denseStart}=require('../../../../../tools/mode/rhythm-main-profile');
const [song,diff,view,N,runs,...V]=process.argv.slice(2);
(async()=>{const from=denseStart(song,diff),T={};for(let r=0;r<+runs;r++)for(const v of (r%2?V.slice().reverse():V)){const [name,root]=v.split('=');const p=await S.openPlay({song,diff,view,from,lead:700,raster:false,step:true,root,settings:{autoEffectDown:false}});
 try{await p.page.evaluate(ms=>window.__mhStep.start(ms),from);const a=await p.page.evaluate(async N=>{for(let i=0;i<60;i++)await window.__mhStep.frame(1000/60);const a=[];for(let i=0;i<N;i++)a.push(await window.__mhStep.frame(1000/60));return a;},+N);(T[name]=T[name]||[]).push(a);}finally{await p.browser.close();}}
 const med=a=>{const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1];},mean=a=>a.reduce((x,y)=>x+y,0)/a.length,p95=a=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length*.95)];};
 for(const v of V){const n=v.split('=')[0],R=T[n];console.log(`${song} ${diff} ${view} ${n}: 平均 ${med(R.map(mean)).toFixed(3)}ms・中央 ${med(R.map(med)).toFixed(3)}・重いコマ(95%) ${med(R.map(p95)).toFixed(3)} (平均 ${R.map(a=>mean(a).toFixed(3)).join(' ')})`);}
})().catch(e=>{console.error(e);process.exit(1);});
