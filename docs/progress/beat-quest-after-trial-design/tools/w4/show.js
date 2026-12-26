const l=require('fs').readFileSync('/tmp/w4/'+(process.argv[2]||'cells.out'),'utf8').trim().split('\n').filter(x=>x[0]==='{').map(JSON.parse);const ns=[...new Set(l.map(x=>x.n))].sort((a,b)=>a-b);
for(const c of ['z60','h60','s60','l60','d60','z80','h80','s80','d80','z95','h95','s95','d95'])console.log(c,ns.map(n=>{const x=l.find(y=>y.n===n&&y.nm===c&&!y.low);return x?`${n}:${x.ra.toFixed(2)}/${Math.round(x.win*100)}%/${x.boss.toFixed(0)}番`:n+':-';}).join('  '));
for(const x of l.filter(y=>y.low))console.log('運が悪い',x.nm,x.n,x.low,x.ra,Math.round(x.win*100)+'%',x.boss);
