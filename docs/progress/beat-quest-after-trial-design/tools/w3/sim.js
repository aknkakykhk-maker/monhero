const {Q,start,perfOf,R}=require('./load.js');
const DROP=[0,0,.02,.06,.1,.12];let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};const reseed=(s)=>{seed=s;};
const perf=(t,r)=>perfOf(Math.max(0,r-DROP[Q.beatQuestTechRank(t)]*(1-r)/.2));
const expAt=lv=>{let e=0;for(let l=1;l<lv;l++)e+=Q.beatQuestExpToNext(l);return e;};
// 隊: sps・Lv・各自の武器の種類の並び
const team=(sps,lv,forms,{plus=5,rar='N',tier=1,dup=0}={})=>{const members=sps.map(sp=>({sp,exp:expAt(lv)})),items=[],W={};members.forEach((m,i)=>{W[Q.beatQuestMemberKey(m)]=[0,1,2,3].map(s=>{const f=forms[i][s];if(!f)return null;const uid=`a${i}_${s}`;items.push({uid,form:f,rarity:rar,tier,plus,dup});return uid;});});
 const arms=Q.beatQuestNormalizeArms({items});if(arms.items.length!==items.length)throw new Error('武器が落ちた '+arms.items.length+'/'+items.length);return {party:{members,bank:{},techs:{}},equip:{gear:{items:[]},loadout:{},arms,armWield:W,armSlots:4}};};
const SH={wt:1,fx:1,techs:1,set:1,quirks:1,run:1};const cp=(o)=>{if(o===null||typeof o!=='object')return o;if(Array.isArray(o))return o.map(cp);const r={};for(const k in o){const v=o[k];r[k]=v===null||typeof v!=='object'||SH[k]?v:cp(v);}return r;};const lite=(s)=>{const r=cp(s);r.nwMut=1;return r;};
const play=(st0,plan,rate,ex=null)=>{let st=lite(st0),n=0,own=0,fired=0,k=0;while(!st.over&&n<90){const now=Q.beatQuestTurnNow(st);n++;
  if(now.who==='foe'){st=Q.beatQuestTurnApply(st,perfOf(rate),null);st.log=st.log.slice(-2);continue;}
  if(ex&&plan[30+(own%10)]<4){const go=Q.beatQuestExReady(st).filter(i=>ex.includes(i));if(go.length){st=Q.beatQuestExFire(st,go);fired+=go.length;if(st.over)break;}}
  const m=st.members[now.i],id=m.techs[plan[own++%30]%(m.techs.length+1)],t=id&&Q.beatQuestTechById(m.sp,id,m);
  if(t&&now.free)m.guts=Math.min(200,m.guts+Q.beatQuestTechCost(t));if(!t||Q.beatQuestTechCost(t)>m.guts){st=Q.beatQuestTurnApply(st,0,Q.BEAT_QUEST_REST_ID);continue;}
  st=Q.beatQuestTurnApply(st,perf(t,rate),id);if(st.log.length>3)st.log=st.log.slice(-2);
  if(st.want&&!st.over){const w=st.want-1;st.want=0;const c=st.members.map((x,i)=>i).filter(i=>i!==w&&st.members[i].hp>0);if(st.wantAll)c.forEach(i=>st.queue.unshift({who:'ally',i,free:st.wantFree}));else if(c.length)st.queue.unshift({who:'ally',i:c[plan[29-(k++)]%c.length],free:st.wantFree});}}
 const left=st.members.reduce((a,m)=>a+Math.max(0,m.hp)/m.hpMax,0)/st.members.length;return {win:st.over==='win',n,left,fired,use:st.nwUse||{},v:st.over==='win'?n-left*1.5:200+100*st.foe.hp/st.foe.hpMax,st};};
const best=(st,rate,tries=90,ex=null)=>{const P=()=>Array.from({length:40},()=>Math.floor(rnd()*60));let p=P(),b=play(st,p,rate,ex);for(let i=0;i<tries;i++){const q=i%27===26?P():p.slice();if(i%27!==26)for(let k=0;k<=i%3;k++)q[Math.floor(rnd()*(ex?40:30))]=Math.floor(rnd()*60);const x=play(st,q,rate,ex);if(x.v<=b.v){b=x;p=q;}}return b;};
const avg=(l,f)=>l.reduce((a,x)=>a+f(x),0)/Math.max(1,l.length);
module.exports={Q,R,start,perfOf,perf,team,play,best,rnd,reseed,avg,expAt};
