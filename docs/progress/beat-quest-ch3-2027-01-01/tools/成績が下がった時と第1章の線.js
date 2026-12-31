const {Worker,isMainThread,workerData,parentPort}=require('worker_threads');const R='/home/user/monhero/tools/mode/';
const std={rate:.8,ex:true,laps:3,practice:3,forge:true,perks:true,armorForge:true,between:true,learn:true,lifeFromPort:true,measureFrom:1};
if(!isMainThread){const {journey}=require(R+'beat-quest-port-journey'),{fight,seedOf}=require(R+'beat-quest-port-run');const out=[];
 for(const [pick,k] of workerData)journey(pick,{...std,measure:(s,opt,settle)=>{const no=opt.no;
  const go=(t,o,tag,n)=>{const l=Array.from({length:n},(_,i)=>fight(structuredClone(t),{...opt,...o,seed:seedOf(k,no,19,i+1)},settle));out.push({tag,no,who:pick+k,force:l[0].force,need:l[0].need,shift:l[0].shift,n,win:l.filter(x=>x.win).length});};
  if([12,14,20].includes(no))for(const r of [.8,.7,.6])go(s,{rate:r},'r'+r,4);
  if(no<=10)for(const e of [1,.6,.35,.2,.1,.04,0])for(const bare of [0,1]){const t=structuredClone(s);t.party.members.forEach(m=>{m.exp=Math.floor(m.exp*e)});if(t.party.bank)for(const q in t.party.bank)t.party.bank[q]=Math.floor(t.party.bank[q]*e);t.arms.items.forEach(w=>{w.plus=0;w.dup=0});t.gear.items=[];t.storyEquipRaw=null;t.farm={...t.farm,perks:undefined};if(bare)t.arms.items=t.arms.items.filter(w=>w.uid.startsWith('gift-'));if(bare){const h=new Set(t.arms.items.map(w=>w.uid));for(const q in t.armWield)t.armWield[q]=t.armWield[q].map(u=>h.has(u)?u:null)}try{go(t,{},'weak',3)}catch(x){out.push({tag:'err',m:String(x).slice(0,120)})}}
  return fight(s,opt,settle)}},k,20);
 parentPort.postMessage(out);
}else{const {picks}=require(R+'beat-quest-port-journey');const jobs=[0,1,2].flatMap(k=>picks.map((p,i)=>[p,k*8+i]));
 Promise.all([0,1,2,3].map(j=>new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:jobs.filter((_,i)=>i%4===j)});w.on('message',ok);w.on('error',no)}))).then(p=>{const a=p.flat(),e=a.filter(r=>r.tag==='err');if(e.length)console.log('失敗',e.length,e[0].m);
  for(const no of [12,14,20])console.log(no,['r0.8','r0.7','r0.6'].map(t=>{const x=a.filter(r=>r.tag===t&&r.no===no);return t+':'+Math.round(100*x.reduce((s,r)=>s+r.win,0)/x.reduce((s,r)=>s+r.n,0))+'%'}).join(' '),'譜面の段',JSON.stringify(a.filter(r=>r.tag==='r0.8'&&r.no===no).reduce((o,r)=>(o[r.shift]=(o[r.shift]||0)+1,o),{})));
  for(let no=1;no<=10;no++){const L=a.filter(r=>r.tag==='weak'&&r.no===no).sort((x,y)=>x.force-y.force);const k=7,o=[];for(let i=0;i<k;i++){const x=L.slice(i*L.length/k|0,(i+1)*L.length/k|0);if(x.length)o.push(Math.round(x.reduce((s,r)=>s+r.force,0)/x.length)+':'+Math.round(100*x.reduce((s,r)=>s+r.win,0)/x.reduce((s,r)=>s+r.n,0)))}
   let m=L.reduce((s,r)=>s+Math.log(r.force),0)/L.length,A=0,B=5;for(let t=0;t<80;t++){let g0=0,g1=-B*.002,h0=1e-6,h1=0,h2=.002;for(const r of L){const x=Math.log(r.force)-m,q=1/(1+Math.exp(-(A+B*x))),w=r.n*q*(1-q);g0+=r.win-r.n*q;g1+=(r.win-r.n*q)*x;h0+=w;h1+=w*x;h2+=w*x*x}const d=h0*h2-h1*h1,z=Math.min(1,3/(Math.abs((h2*g0-h1*g1)/d)+1e-9));A+=z*(h2*g0-h1*g1)/d;B+=z*(h0*g1-h1*g0)/d}
   console.log('第'+no+'話 今の推奨',[...new Set(L.map(r=>r.need))].join('/'),'線80%',Math.round(Math.exp(m+(Math.log(4)-A)/B)),' 段ごと',o.join(' '))}
 })}
