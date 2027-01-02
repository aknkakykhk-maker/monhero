// 技の演出の中の仕事: 本体の処理の内わけ(Chrome・遅くしない)
await fresh(5);await until('ally');await calm();await T(500);await done(.9);await T(3000);await until('ally');await calm();
await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
await cdp.send('Profiler.start');await done(.9);await T(2700);const {profile:p}=await cdp.send('Profiler.stop');
const id=new Map(p.nodes.map(n=>[n.id,n])),self=new Map(),par=new Map();p.nodes.forEach(n=>(n.children||[]).forEach(c=>par.set(c,n.id)));let tot=0;
p.samples.forEach((s,i)=>{const d=(p.timeDeltas[i]||0)/1000;self.set(s,(self.get(s)||0)+d);tot+=d;});
const nm=n=>(n.callFrame.functionName||'(無名)')+':'+(n.callFrame.lineNumber+1),inc={},own={};
for(const [s,d] of self){own[nm(id.get(s))]=(own[nm(id.get(s))]||0)+d;const seen=new Set();for(let k=s;k;k=par.get(k)){const q=nm(id.get(k));if(!seen.has(q)){seen.add(q);inc[q]=(inc[q]||0)+d;}}}
const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>v.toFixed(0)+'ms '+k).join('\n  ');
console.log('全部',tot.toFixed(0),'ms\n 自分の分\n  '+top(own,16)+'\n 中も入れて\n  '+top(inc,34));
