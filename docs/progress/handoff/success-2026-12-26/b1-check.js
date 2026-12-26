const L=require('/home/user/monhero/tools/success/load');const d=L.loadDeps();const A=require(L.CORE).create(L.depsFor(d));const B=require('/tmp/claude-0/s/647361656645/scratchpad/try/monster-hero/data/monhero-success.js').create(L.depsFor(d));const T=d.MONSTER_TYPE_OF;
let sub=0,add=0,same=0,bad=0,gem=0;const rv=[{id:'a',kind:'aid',breeder:'x',name:'n',species:'Mocchi'},{id:'b',kind:'aid',breeder:'y',name:'m',species:'Golem'}];
for(const sp of A.speciesList)for(let i=0;i<20;i++){const s0=A.newRun({id:'b'+i,species:sp,aid:'mua',team:[],rivals:rv});const t=T[sp]||{};const has=t.sub&&t.sub!==t.main;if(!i&&has)sub++;
 for(let n=1;n<=46;n++){const s={...s0,turn:n,debutWon:true};const a=A.cupsOf(s),b=B.cupsOf(s);if(JSON.stringify(b.slice(0,a.length))===JSON.stringify(a)){same++}else bad++;if(b.length>a.length&&!i){add++;const c=b[b.length-1];if(!c.entry.ok||c.sys!==t.sub)bad++;
  const w={...s,wonNow:[`${c.sys}:${c.star}`]};let g=false;for(let k=1;k<=46;k++)if(B.cupsOf({...w,turn:k}).some(x=>x.sys==='gem_'+t.sub&&x.entry.ok))g=true;if(g)gem++}}}
console.log({副タイプあり:sub,杯が増えた:add,記念大会に出られる:gem,前の並びと同じ:same,違い:bad});
