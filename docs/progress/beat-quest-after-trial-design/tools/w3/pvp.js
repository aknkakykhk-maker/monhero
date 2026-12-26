// 直接対戦 3対3。攻めは本体の計算(相手1体を的に置く)、受けは本体の守りの計算。PV=ダメージの倍率・HV=回復の倍率・RMAX=ラウンド
const W=require('./world.js');const {Q,build,perf,perfOf,rnd,reseed,avg,start}=W;
const DEF={PV:.25,HV:.34,RMAX:6,FIRST:1,EXG:.34,ex:true,guard:'own',aim:'hate',GM:1};
const cl=o=>{if(o===null||typeof o!=='object')return o;if(Array.isArray(o))return o.map(cl);const r={};for(const k in o){const v=o[k];r[k]=v===null||typeof v!=='object'||k==='wt'||k==='fx'||k==='techs'||k==='set'?v:cl(v);}return r;};
const side=(set)=>{const st=start(10,set);st.run=null;st.nwMut=1;st.foe.kind='minion';st.foe.quirks=[];st.foe.hpMax=st.foe.hp=1e9;st.foe.adventureTaken=1;st.foe.acts=0;st.members.forEach(m=>{if(Number.isFinite(m.x))m.x=0;});return st;};
const alive=s=>s.members.filter(m=>m.hp>0).length,frac=s=>s.members.reduce((a,m)=>a+Math.max(0,m.hp)/m.hpMax,0)/3;
const face=(A,B,j)=>{const t=B.members[j],f=A.foe;f.tough=t.tough;f.pow=t.pow;f.wise=t.wise;f.sp=t.sp;f.el=t.el;f.hp=f.hpMax=1e9;};
const land=(A,B,j,d,q,o,mult=1)=>{if(!(d>0)||!(B.members[j].hp>0))return;const m=B.members[j],k='pow',g=q===null?Q.beatQuestGuardMul(0):Q.beatQuestGuardMul(Q.beatQuestGuardEff(q,2,false)),gr=Q.beatQuestDefFrac(m,k,1+(g-1)*o.GM)/Q.beatQuestDefFrac(m,k,1);{const e=d*o.PV*mult*gr*Q.beatQuestArmTake(B,j);Q.beatQuestArmHurt(B,j,Math.round(Math.min(e,m.hpMax*(o.CAPH||99))));if(land.log)land.log.push(Math.min(e,m.hpMax*(o.CAPH||99))/m.hpMax);}};
// 1手。id=技 / q=攻めの成績 / gq=受けの成績(null=防がない)
const snap=S=>JSON.stringify([S.members.map(m=>m.ab||{}),S.foe.ad||{},S.aw||0,S.foe.stag||0]);
const soft=(S,b0,o)=>{if((o.FXV??1)===1)return;const only=o.only;const [ab,ad,aw,stag]=JSON.parse(b0),f=(box,old)=>{for(const k in box||{}){if(only&&!only.includes(k))continue;const x=box[k],y=old&&old[k];if(!y||x.t>y.t||x.v>y.v+1e-9)if(!y||x.v>y.v+1e-9)x.v*=o.FXV;}};S.members.forEach((m,k)=>f(m.ab,ab[k]));f(S.foe.ad,ad);if((S.aw||0)>aw+1e-9)S.aw*=o.FXV;if(!only&&(S.foe.stag||0)>stag+1e-9)S.foe.stag*=o.FXV;};
const act=(A,B,i,id,q,gq,o,mult)=>{const b0=snap(A);const j=o.aim==='low'?B.members.reduce((b,m,k)=>m.hp>0&&(b<0||m.hp/m.hpMax<B.members[b].hp/B.members[b].hpMax)?k:b,-1):Q.beatQuestFoeAim(B);face(A,B,j);const hp0=A.members.map(m=>m.hp),d0=A.dealt;A.over=null;A.queue=[{who:'ally',i},{who:'foe',i:0}];
 const t=id===Q.BEAT_QUEST_REST_ID?null:Q.beatQuestTechById(A.members[i].sp,id,A.members[i]);let S=Q.beatQuestTurnApply(A,t?perf(t,q):0,id);S.log=S.log.slice(-1);S.nwMut=1;S.over=null;
 S.members.forEach((m,k)=>{if(m.hp>hp0[k])m.hp=Math.min(m.hpMax,Math.round(hp0[k]+(m.hp-hp0[k])*o.HV));});soft(S,b0,o);const d=S.dealt-d0;land(S,B,j,d,gq,o,mult);
 Q.beatQuestArmFoeDone(B);if(gq!==null)B.members.forEach(x=>{const b=x.x;Q.beatQuestExGain(x,'guard',gq);if(Number.isFinite(b))x.x=b+(x.x-b)*o.EXG;});return S;};
const val=(A,B)=>{const on=(b,k)=>b&&b[k]&&b[k].t>0?b[k].v*Math.min(2,b[k].t):0;let v=frac(A)*3+alive(A)*.35-frac(B)*3-alive(B)*.35;for(const m of A.members)if(m.hp>0)v+=on(m.ab,'atkUp')*.35+on(m.ab,'defUp')*.35+on(m.ab,'regen')*.4+(m.guts||0)*.0012;v+=on(A.foe.ad,'defDown')*.9+on(A.foe.ad,'atkDown')*.9+on(A.foe.ad,'elWeak')*.2+(A.aw||0)*.3+(A.foe.stag||0)*.3;return v;};
const pick=(A,B,i,q,gq,o,eps)=>{const m=A.members[i];const L=[Q.BEAT_QUEST_REST_ID,...m.techs.filter(id=>{const t=id&&Q.beatQuestTechById(m.sp,id,m);return t&&Q.beatQuestTechCost(t)<=m.guts;})];if(rnd()<eps)return L[Math.floor(rnd()*L.length)];let b=null;for(const id of L){const a=cl(A),c=cl(B);const S=act(a,c,i,id,q,gq,o,1),v=val(S,c);if(!b||v>b.v)b={id,v};}return b.id;};
const nz=(q,s)=>{const u=(rnd()+rnd()+rnd()-1.5)/.5*s;return Math.max(0,Math.min(1,q+u));};
// qa,qb=2人の成績。offB: Bはその場にいない(防ぐ・攻めるはオートの成績 autoQ)
const match=(sa,sb,qa,qb,opt={})=>{const o={...DEF,...opt};let S=[side(sa),side(sb)];const Qs=[qa,qb],sd=o.sd??.05;let r=0,over=null,exN=0,hits=[0,0],kos=0;const bonus=rnd()<.5?0:1;
 for(r=1;r<=o.RMAX&&over===null;r++){const ord=[];S.forEach((s,k)=>{s.round=r;s.members.forEach((m,i)=>{if(m.hp>0)ord.push({k,i,v:(Number(m.speed)||50)+(k===(o.lead0??bonus)?.001:0)});});});
  if(o.order==='alt'){const by=[0,1].map(k=>ord.filter(x=>x.k===k).sort((a,b)=>b.v-a.v));const f=(r+(o.lead??bonus))%2;ord.length=0;for(let n=0;n<3;n++)for(const k of [f,1-f])if(by[k][n])ord.push(by[k][n]);}else ord.sort((a,b)=>b.v-a.v);
  if(o.order==='sim'){const by=[0,1].map(k=>ord.filter(x=>x.k===k).sort((a,b)=>b.v-a.v));ord.length=0;for(let n=0;n<3;n++){const f=rnd()<.5?0:1;for(const k of [f,1-f])if(by[k][n]){by[k][n].n=n;ord.push(by[k][n]);}}}
  let c=0,step=-1,up=null;for(let xi=0;xi<ord.length;xi++){const x=ord[xi];if(o.order==='sim'){if(x.n!==step){step=x.n;if(!alive(S[0])||!alive(S[1]))break;up=S.map(s=>s.members.map(m=>m.hp>0));}}
   const A=S[x.k],B=S[1-x.k],am=A.members[x.i];let ghost=false;if(!(am.hp>0)){if(o.order==='sim'&&up[x.k][x.i]){ghost=true;am.hp=1;}else continue;}if(o.order!=='sim'&&(!alive(A)||!alive(B)))break;if(!alive(B)){if(ghost)am.hp=0;continue;}if(B.foeSkip){B.foeSkip=0;if(ghost)am.hp=0;continue;}
   const q=nz(Qs[x.k],sd),gq=o.guard==='none'?null:o.guard==='auto'&&x.k===0?(o.autoQ??.5):nz(Qs[1-x.k],sd);const mult=r===1&&c<(o.firstN??0)?o.FIRST:1;c++;
   if(o.ex&&!ghost){const go=Q.beatQuestExReady(A);if(go.length){const l=o.exOne?[go[0]]:go;const j=Q.beatQuestFoeAim(B);face(A,B,j);const h0=A.members.map(m=>m.hp),d0=A.dealt;A.over=null;A.queue=[{who:'ally',i:l[0]},{who:'foe',i:0}];let E=Q.beatQuestExFire(A,l);E.nwMut=1;E.over=null;E.members.forEach((m,k)=>{if(m.hp>h0[k])m.hp=Math.min(m.hpMax,Math.round(h0[k]+(m.hp-h0[k])*o.HV));});S[x.k]=E;exN+=l.length;land(E,B,j,E.dealt-d0,gq,o,o.EXD??1);}}
   if(alive(B)){const A2=S[x.k],id=pick(A2,B,x.i,Qs[x.k],gq===null?null:Qs[1-x.k],o,.06);S[x.k]=act(A2,B,x.i,id,q,gq,o,mult);S[x.k].log=[];}
   if(ghost)S[x.k].members[x.i].hp=0;if(o.order!=='sim'&&!alive(B)){over=x.k;break;}}
  if(o.order==='sim'&&over===null){const a=alive(S[0]),b=alive(S[1]);if(!a||!b)over=a?0:b?1:2;}
  if(over===null)S.forEach(s=>{const h0=s.members.map(m=>m.hp);Q.beatQuestArmRoundEnd(s);s.members.forEach((m,k)=>{if(m.hp>h0[k])m.hp=Math.min(m.hpMax,Math.round(h0[k]+(m.hp-h0[k])*o.HV));});});}
 const ko=over!==null,f=S.map(frac);return {exN,draw:over===2,w:ko?(over===2?-1:over):Math.abs(f[0]-f[1])<1e-9?-1:f[0]>f[1]?0:1,ko,r:ko?r-1+0:o.RMAX,f,down:S.map(s=>3-alive(s)),lead:bonus};};
module.exports={match,side,...W,cl,act,face,land,frac,alive};
if(require.main===module){const set=()=>build({n:60,lv:60,perks:false});console.time('t');reseed(5);const l=[];for(let i=0;i<20;i++)l.push(match(set(),set(),.8,.8));console.timeEnd('t');console.log('倒し切り',avg(l,x=>x.ko),'ラウンド',avg(l,x=>x.r),'勝A',avg(l,x=>x.w===0),'残り',avg(l,x=>x.f[0]).toFixed(2),avg(l,x=>x.f[1]).toFixed(2),'倒れた',avg(l,x=>x.down[0]),avg(l,x=>x.down[1]));}
