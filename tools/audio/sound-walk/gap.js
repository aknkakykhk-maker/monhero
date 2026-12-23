// 曲が鳴っている間に、出口が静かになった所・音の途切れ
const fs=require('fs');const ev=[],pk=[];fs.readFileSync(process.argv[2],'utf8').trim().split('\n').forEach(l=>{const j=JSON.parse(l);ev.push(...j.ev);pk.push(...j.pk)});ev.sort((a,b)=>a.t-b.t);pk.sort((a,b)=>a[0]-b[0]);
const t0=ev[0].t,m=ev.find(e=>e.n==='演奏へ'),song=ev.filter(e=>e.k==='buf'&&/^bgm-/.test(e.n)&&e.t>m.t)[0];const end=ev.find(e=>e.k==='end'&&e.id===song.id)||ev.find(e=>e.k==='stop'&&e.id===song.id);const s=x=>((x-t0)/1000).toFixed(2);
const a=song.t+song.lag,b=end?end.t:a+song.dur*1000;const w=pk.filter(x=>x[0]>=a&&x[0]<=b);const g=[];for(let i=1;i<w.length;i++)if(w[i][0]-w[i-1][0]>40)g.push([s(w[i-1][0]),Math.round(w[i][0]-w[i-1][0])]);
console.log(process.argv[2].split('/').pop(),song.n,'曲の長さ',song.dur,'始め',s(a),'終わり',s(b),'途切れ40ms超',g.length,JSON.stringify(g.slice(0,8)));
const L=ev.filter(e=>e.k==='long'&&e.st>a-8000&&e.st<b+9000);console.log(' 50ms超の処理(演奏の前後)',JSON.stringify(L.map(e=>[s(e.st),e.ms])));
const pl=ev.filter(e=>e.k==='buf'&&e.t>=a&&e.t<=b&&e!==song);const c={};pl.forEach(e=>{(c[e.dur]=c[e.dur]||[]).push(e.lag)});console.log(' 打音',pl.length,'遅れて予約(ms最大)',Object.entries(c).map(([k,v])=>`${k}s×${v.length}:${Math.max(...v)}`).join(' '));
let d=0;for(let i=1;i<pl.length;i++)for(let j=i-1;j>=0&&pl[i].t-pl[j].t<8;j--)if(pl[i].dur===pl[j].dur)d++;console.log(' 8ms以内に同じ打音',d);
const top=pk.reduce((q,x)=>x[1]>q[1]?x:q);console.log(' 山',top[1],s(top[0]),'割れた点',pk.reduce((q,x)=>q+x[2],0));
