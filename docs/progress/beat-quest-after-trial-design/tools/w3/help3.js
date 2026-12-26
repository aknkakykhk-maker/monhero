// 1話まるごと(手下→2戦目→ボス)。助っ人を何戦目で何回使うか [a,b,c]。1ラウンド1回・CAP=1回で減らせる最大ライフの割合・最後の一撃は不可
const W=require('./world.js');const {Q,build,sc,perf,perfOf,rnd,reseed,avg,lvFor,start}=W;const CAPB=Number(process.env.CAP||.25),FROM=Number(process.env.FROM||2);
const HP={minion:.48,elite:.75};
const helperOf=(n,lv,form,g)=>{const set=build({n,lv,sps:['Golem','Pixie','Mia'],forms:[[form,null,null,null],[null,null,null,null],[null,null,null,null]]});const m=start(10,set).members[0];for(const q of ['atk','pow','wise'])m[q]*=g;for(const t of Object.values(m.wt))t.fxUp*=1+Math.min(.34,(g-1)*.1);m.tl={fx:[],main:'',uq:'',prev:'',kinds:[],acted:0,streak:0,parry:0,hurt:0,mate:0,mates:0,weak:0,buff:0,told:0,sup:null,rest:0,free:0,box:0,cover:0,store:0,third:0,end:0,linger:0};return m;};
const play=(st0,plan,rate,H,uses,ex)=>{let st=JSON.parse(JSON.stringify(st0));st.nwMut=1;let n=0,own=0,left0=uses,last=0,share=0,k=0;while(!st.over&&n<90){const now=Q.beatQuestTurnNow(st);
 if(H&&left0>0&&now.who==='ally'&&st.round>=FROM&&last!==st.round&&plan[30+st.round%10]%5<4){last=st.round;left0--;n++;const hm=JSON.parse(JSON.stringify(H));hm.guts=100;st.members.push(hm);st.hate.push(0);st.rd.push(0);st.queue.unshift({who:'ally',i:3});const id=hm.techs.find(x=>/^wa:/.test(x)),b=st.foe.hp;
  st=Q.beatQuestTurnApply(st,perf(Q.beatQuestTechById(hm.sp,id,hm),rate),id);st.members.length=3;st.hate.length=3;st.rd.length=3;if(CAPB){const mx=Math.round(st.foe.hpMax*CAPB);if(b-st.foe.hp>mx)st.foe.hp=b-mx;}if(st.foe.hp<1)st.foe.hp=1;if(st.over==='win'){st.over=null;st.killed=false;}st.queue=st.queue.filter(q=>q.i!==3);share+=(b-st.foe.hp)/st.foe.hpMax;st.nwMut=1;continue;}
 n++;if(now.who==='foe'){st=Q.beatQuestTurnApply(st,perfOf(rate),null);st.log=st.log.slice(-2);continue;}
 if(ex&&plan[30+(own%10)]<20){const go=Q.beatQuestExReady(st);if(go.length){st=Q.beatQuestExFire(st,go);st.nwMut=1;if(st.over)break;}}
 const m=st.members[now.i],id=m.techs[plan[own++%30]%(m.techs.length+1)],t=id&&Q.beatQuestTechById(m.sp,id,m);if(t&&now.free)m.guts=Math.min(200,m.guts+Q.beatQuestTechCost(t));
 if(!t||Q.beatQuestTechCost(t)>m.guts){st=Q.beatQuestTurnApply(st,0,Q.BEAT_QUEST_REST_ID);continue;}st=Q.beatQuestTurnApply(st,perf(t,rate),id);if(st.log.length>3)st.log=st.log.slice(-2);
 if(st.want&&!st.over){const w=st.want-1;st.want=0;const c=[0,1,2].filter(i=>i!==w&&st.members[i].hp>0);if(st.wantAll)c.forEach(i=>st.queue.unshift({who:'ally',i,free:st.wantFree}));}}
 const left=st.members.reduce((a,m)=>a+Math.max(0,m.hp)/m.hpMax,0)/3;return {win:st.over==='win',n,left,share,st,v:st.over==='win'?n-left*4:200+100*st.foe.hp/st.foe.hpMax};};
const best=(st,rate,H,u,ex,tries)=>{const P=()=>Array.from({length:40},()=>Math.floor(rnd()*60));let p=P(),b=play(st,p,rate,H,u,ex);for(let i=0;i<tries;i++){const q=i%6===5?P():p.slice();if(i%6!==5)for(let k=0;k<=i%3;k++)q[Math.floor(rnd()*40)]=Math.floor(rnd()*60);const x=play(st,q,rate,H,u,ex);if(x.v<=b.v){b=x;p=q;}}return b;};
// K,P=敵の倍率と力の差の補正
const story=({n,ratio,rate,plv,perks=true,legend=[],H=null,uses=[0,0,0],K=1,P=0,tries=12})=>{const set=build({n,lv:lvFor(n,ratio),plv,perks,legend}),b=sc(n),x=K/Math.min(1,ratio/.85)**P;
 const bo=Q.beatQuestStoryBossOf(10),foes=Q.beatQuestRunPlan({party:set.party,boss:bo,seed:1+Math.floor(rnd()*1e6)}).map(f=>f.kind==='boss'?f:({...f,hp:Math.round(f.hp*b.hp*x),atk:f.atk*b.atk*x}));
 let st=Q.beatQuestTurnStart({party:set.party,boss:foes[0],tier:2,equip:set.equip,progression:true,ch:1});st.run={step:0,foes,exp:0,bossDealt:0,ended:false,gained:0,seed:7,story:10,ch:1};const out=[];
 for(let s=0;s<3;s++){const r=best(st,rate,H,uses[s],true,tries);out.push(r);if(!r.win)return {win:false,at:s,out};if(s<2){const nx=Q.beatQuestRunNext({...r.st,run:{...st.run,step:s}},set.party,set.equip);st=nx;if(s===1){st.foe.hp=st.foe.hpMax=Math.round(st.foe.hpMax*b.hp*x);for(const q of ['atk','pow','wise'])st.foe[q]=Math.max(1,st.foe[q]*b.atk*x);}}}
 return {win:true,out};};
module.exports={helperOf,story,...W};
if(require.main===module){const [,,n0,ratio,rate,g,form,K,P,part]=process.argv;const n=Number(n0);
 const CASES=[['助っ人なし',[0,0,0]],['手下に全部',[2,1,0]],['ボスに全部',[0,0,3]],['1回ずつ',[1,1,1]]].filter((_,i)=>part===undefined||i%2===Number(part));
 for(const [nm,u] of CASES){reseed(n*13+5);const H=u.some(x=>x)?helperOf(n,lvFor(n,1),form,Number(g)):null,l=Array.from({length:Number(process.env.R||14)},()=>story({n,ratio:Number(ratio),rate:Number(rate),plv:Math.round(n*.62+3),legend:JSON.parse(process.env.LEG||'[]'),H,uses:u,K:Number(K),P:Number(P),tries:Number(process.env.TR||12)})),w=l.filter(x=>x.win);
  console.log(`第${n}話 比${ratio} 成績${rate} 助っ人${g}倍 ${form}`,nm.padEnd(6),`勝${Math.round(w.length/l.length*100)}% 番 ${[0,1,2].map(s=>avg(w,x=>x.out[s].n).toFixed(1)).join('+')}=${avg(w,x=>x.out.reduce((a,y)=>a+y.n,0)).toFixed(1)} 残り ${[0,1,2].map(s=>Math.round(avg(w,x=>x.out[s].left)*100)).join('/')} 助っ人ぶん ${[0,1,2].map(s=>Math.round(avg(l.filter(x=>x.out[s]),x=>x.out[s].share)*100)).join('/')}%`);}}
