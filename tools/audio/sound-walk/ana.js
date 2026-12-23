// node ana.js <jsonl> [--v] : まとめ
const fs=require('fs');const V=process.argv.includes('--v');
const NOTICE=/se-(rw-|rt-|ho-reset|lf-(gift|love|like|soso|bond|makeup)|su-(levelup|gather|win|lose|success))/;
for(const f of process.argv.slice(2).filter(x=>!x.startsWith('--'))){ if(!fs.existsSync(f)){console.log(f,'記録なし');continue}
 const pages={};fs.readFileSync(f,'utf8').trim().split('\n').forEach(l=>{const j=JSON.parse(l);const p=pages[j.p]=pages[j.p]||{ev:[],pk:[]};p.ev.push(...j.ev);p.pk.push(...j.pk)});
 for(const [id,p] of Object.entries(pages)){ p.ev.sort((a,b)=>a.t-b.t);const t0=p.ev[0]?.t||0,s=t=>((t-t0)/1000).toFixed(2);
  const B=p.ev.filter(e=>e.k==='buf'&&e.n!=='?0.00');const se=B.filter(e=>/^se-|voice|jingle/.test(e.n));
  const pk=p.pk;const mx=pk.reduce((m,x)=>x[1]>m[1]?x:m,[0,0]);const clip=pk.filter(x=>x[1]>=1);
  // 割れた所を 300ms でまとめる
  const cl=[];clip.forEach(x=>{const l=cl[cl.length-1];if(l&&x[0]-l.e<300){l.e=x[0];l.n+=x[2];l.p=Math.max(l.p,x[1])}else cl.push({s:x[0],e:x[0],n:x[2],p:x[1]})});
  const at=t=>B.filter(e=>{const st=e.t+e.lag;const en=p.ev.find(q=>(q.k==='end')&&q.id===e.id);return st<=t+30&&(en?en.t:e.loop?1e18:st+e.dur*1000)>=t-60}).map(e=>e.n.replace(/\.mp3$/,''));
  const dup=[],nn=[];for(let i=0;i<se.length;i++)for(let j=i+1;j<se.length&&se[j].t-se[i].t<400;j++){const d=(se[j].t+se[j].lag)-(se[i].t+se[i].lag);if(se[i].n===se[j].n&&Math.abs(d)<90)dup.push([s(se[i].t),se[i].n,Math.round(d)]);if(se[i].n!==se[j].n&&NOTICE.test(se[i].n)&&NOTICE.test(se[j].n)&&Math.abs(d)<250)nn.push([s(se[i].t),se[i].n,se[j].n,Math.round(d)])}
  const cnt={};B.forEach(e=>cnt[e.n]=(cnt[e.n]||0)+1);
  console.log(`\n## ${f.split('/').pop()} p${id} 音${B.length} 効果音${se.length} 合成${p.ev.filter(e=>e.k==='osc').length} media${p.ev.filter(e=>e.k==='media').length} 山=${mx[1]} 割れ${cl.length}か所 cap=${p.ev.some(e=>e.k==='cap')}`);
  if(!B.length)continue;if(V)console.log('  ',Object.entries(cnt).map(([k,v])=>k.replace('.mp3','')+'×'+v).join(' '));
  if(dup.length)console.log('   同じ音の重なり',JSON.stringify(dup.slice(0,12)),dup.length);if(nn.length)console.log('   お知らせが2つ',JSON.stringify(nn.slice(0,12)),nn.length);
  cl.sort((a,b)=>b.p-a.p).slice(0,8).forEach(c=>console.log(`   割れ ${s(c.s)}s 山${c.p} ${c.n}点 :`,at(c.s).join(' + ')));
  if(process.argv.includes('--tl'))p.ev.filter(e=>!['end','long','cap'].includes(e.k)).forEach(e=>console.log('    ',s(e.t),e.k,e.n||e.b||e.f||'',e.lag!==undefined?'+'+e.lag:'',e.loop?'loop':'',e.off?'off'+e.off.toFixed(1):''));
 }}
