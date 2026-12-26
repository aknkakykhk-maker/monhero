const L=require('/home/user/monhero/tools/success/load');const B=require('/tmp/claude-0/s/647361656645/scratchpad/try/monster-hero/data/monhero-success.js').create(L.depsFor(L.loadDeps()));
const s={...B.newRun({id:'x',species:'Mocchi',aid:'mua',team:[]}),ama:10,fear:10};s.bag={license:1};
for(const u of [0,1]){const q={...s,yosu:u?{utsu:{visits:0}}:{}};const r=B.useItem(q,'license');console.log(u?'どんより':'ふつう','使える',B.itemUsable(q,'license'),r.out,'残り',r.state.bag.license,'甘え',r.state.ama)}
const all=Object.keys(B.ITEMS).filter(k=>B.ITEMS[k].use==='during');const stop=all.filter(k=>B.itemUsable({...s,yosu:{}},k)&&!B.itemUsable({...s,yosu:{utsu:{visits:0}}},k));console.log('どんよりで止まる物',stop.join());
