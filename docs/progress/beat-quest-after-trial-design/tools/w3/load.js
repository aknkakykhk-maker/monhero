// 写しの読み込み時だけ、新しい武器の効果を足す(本体のファイルは書き換えない)
const fs=require('fs');const orig=fs.readFileSync;
const OV=JSON.parse(process.env.NW||'{}'); // 数字の差し替え
const R={
 wave:{power:34,rank:4,guts:46,wave:.4}, key:{power:26,rank:4,guts:34,key:2}, ember:{power:22,rank:4,guts:42,ember:9,emberT:3},
 mfan:{power:14,rank:4,guts:36,parry:.4}, hour:{power:12,rank:5,guts:54,again:2}, bolt:{power:50,rank:5,guts:58,bolt:.3},
 still:{power:18,rank:5,guts:44,still:1}, morning:{power:14,rank:5,guts:56,heal:.3,revAll:.4}, bareS:{power:56,rank:5,guts:60,up:.3,bareIt:.3},
 bbaton:{power:10,rank:5,guts:54,atkUp:.09,defUp:.175,regen:.05,turns:2},
 songK:{power:54,rank:5,guts:58,spendBuff:.4,song:.5}, songG:{power:56,rank:5,guts:60,vsDefDown:.5,song:.5}, songS:{power:50,rank:5,guts:54,spendWeak:.5,drain:.25,song:.5}, songB:{power:14,rank:5,guts:36,regen:.1,turns:3,song:.5},
 twin:{power:40,rank:4,guts:46,twin:.25}, hbow:{power:36,rank:4,guts:48,lastMove:.4}, fdrum:{power:14,rank:4,guts:40,exUp:10},
 orb:{power:12,rank:4,guts:42,defDown:.1,atkDown:.175,elWeak:.15,turns:2}, chain:{power:36,rank:4,guts:48,vsStag:.6}, glaive:{power:48,rank:5,guts:58,half:.3},
 horn:{power:10,rank:5,guts:46,horn:1}, ram:{power:84,rank:5,guts:70,stun:1},
 // 比べる用の土台(効果なし)
 blank:{power:0.01,rank:1,guts:99},
};
for(const [k,v] of Object.entries(OV))R[k]={...(R[k]||{}),...v};
const rep=(s,a,b)=>{if(!s.includes(a))throw new Error('当て先なし: '+a.slice(0,80));return s.replace(a,()=>b);};
fs.readFileSync=(p,...a)=>{let s=orig(p,...a);const f=String(p);if(typeof s!=='string')return s;
 if(f.endsWith('39-beat-quest-arm.jsx')){
  s=rep(s,"  scythe: Object.freeze({ power: 27","  "+Object.entries(R).map(([k,v])=>`${k}: Object.freeze(${JSON.stringify({...v,say:k})}),`).join('\n  ')+"\n  scythe: Object.freeze({ power: 27");
  s=rep(s,"(R.vsDefDown && beatQuestArmOn(foe.ad, 'defDown') > 0 ? R.vsDefDown : 0);","(R.vsDefDown && beatQuestArmOn(foe.ad, 'defDown') > 0 ? R.vsDefDown : 0) + nwOwn(st, i, t, R);");
  s=rep(s,"const beatQuestArmApply = (st, i, t, p, dmg = 0) => {",`const nwOwn=(st,i,t,R)=>{const m=st.members[i],foe=st.foe;let a=0;if(R.up)a+=R.up;if(R.addGuts&&m.guts>=80)a+=R.addGuts;if(R.twin&&(R.twinRest?m.nwLast:m.nwPrev)===t.form)a+=R.twin;if(R.lastMove&&!st.queue.slice(1).some(q=>R.lastAlly?q.who==='ally':true))a+=R.lastMove;if(R.vsStag&&foe.stag>0)a+=R.vsStag;if(R.half&&foe.hp<=foe.hpMax/2)a+=R.half;if(st.nwNext&&!R.next)a+=st.nwNext;if(R.song){const k=st.nwForms||[];if(new Set(k).size>=2&&!k.includes(t.form))a+=R.song;}return a;};
const nwTop=(st)=>{const f=st.foe;for(const b of st.nwLate||[]){if(b.r<st.round&&b.t>0){const d=Math.min(f.hp,b.d);f.hp-=d;st.dealt+=d;b.t--;b.r=st.round;}}if(st.nwLate)st.nwLate=st.nwLate.filter(b=>b.t>0);if(st.nwR!==st.round){st.nwR=st.round;st.nwForms=[];}};
const nwK=(rate)=>Math.max(0,Math.min(1,(Number(rate)-.2)/.3));
const nwApply=(st,i,t,R,rate,dmg,up,p)=>{const m=st.members[i],f=st.foe,K=R.flat?nwK(p&&typeof p==='object'?p.rate:p):1,g=(R.flat?K:beatQuestArmGrade(rate))*(Number(t.fxUp)||1);const one=dmg/Math.max(1e-6,(beatQuestTechMul(p&&typeof p==='object'?p.rate:p,beatQuestStarsOf(t))+beatQuestSaeOf(p)))/(R.power||1);const late=(x)=>(st.nwLate=st.nwLate||[]).push({r:st.round,t:x.t||1,d:Math.round(one*x.p*K*(Number(t.fxUp)||1))});
 if(R.fWave)late({p:R.fWave});if(R.fEmber)late({p:R.fEmber,t:3});if(R.fBolt&&(!R.cond||(R.cond==='half'&&f.hp<=f.hpMax/2)||(R.cond==='stag'&&f.stag>0)||(R.cond==='last'&&!st.queue.slice(1).some(q=>q.who==='ally')))){const d=Math.min(f.hp,Math.round(one*R.fBolt*K*(Number(t.fxUp)||1)));f.hp-=d;st.dealt+=d;}
 if(R.fCounter)st.nwCtr=Math.round(one*R.fCounter*K*(Number(t.fxUp)||1));
 if(R.pay)m.hp=Math.max(1,m.hp-Math.round(m.hpMax*R.pay));
 if(R.fSong){const k=new Set((st.nwForms||[]));if(k.size>=3){const d=Math.min(f.hp,Math.round(one*R.fSong*K));f.hp-=d;st.dealt+=d;}}
 if(R.skip&&rate>=.5&&(st.nwSkip||0)<R.skip){st.nwSkip=(st.nwSkip||0)+1;const at=st.queue.findIndex(q=>q.who==='foe');if(at>=0)st.queue.splice(at,1);else st.foeSkip=1;}
 if(R.next)st.nwNext=R.next;
 const fu=(Number(t.fxUp)||1),hit=(p)=>{const d=Math.min(f.hp,Math.round(one*p*K*fu));if(d>0){f.hp-=d;st.dealt+=d;}};
 if(R.fGuts)st.members.forEach(x=>{if(x.hp>0&&Number.isFinite(x.guts))x.guts=Math.min(100,x.guts+Math.round(R.fGuts*K));});
 if(R.healOne){const l=st.members.filter(x=>x.hp>0).sort((a,b)=>a.hp/a.hpMax-b.hp/b.hpMax)[0];if(l)l.hp=Math.min(l.hpMax,l.hp+Math.round(l.hpMax*R.healOne*K));}
 if(R.cyc){const n=(m.nwCy=(Number(m.nwCy)||0)+1)%3;if(n===1)hit(R.cyc[0]);else if(n===2)st.aw=Math.max(Number(st.aw)||0,R.cyc[1]*K);else up.forEach(x=>{x.ab=x.ab||{};beatQuestArmPut(x.ab,'atkUp',R.cyc[2]*K,2);});}
 if(R.iceB&&m.nwIce)hit(R.iceB); if(R.redo&&m.nwLT&&!(beatQuestArmRoleOf(m.nwLT.form)||{}).redo){const d=Math.min(f.hp,Math.round((m.nwLD||0)*R.redo*K));f.hp-=d;st.dealt+=d;if(K>=.5){const lt=m.nwLT,ld=m.nwLD;st.nwIn=1;beatQuestArmApply(st,i,lt,p,0);st.nwIn=0;m.nwLT=lt;m.nwLD=ld;}}
 if(R.eatG){hit(R.eatG*(Number(m.guts)||0));m.guts=0;}
 if(R.dice){const n=((st.round*7+i*3+(st.nwDi=(Number(st.nwDi)||0)+1)*5)>>>0)%4;if(n===0)hit(R.dice[0]);else if(n===1)up.forEach(x=>{x.hp=Math.min(x.hpMax,x.hp+Math.round(x.hpMax*R.dice[1]*K));});else if(n===2)st.members.forEach(x=>{if(x.hp>0)x.guts=Math.min(100,x.guts+Math.round(R.dice[2]*K));});else if(f.hp>0)f.stag=Math.max(Number(f.stag)||0,R.dice[3]*K);}
 if(R.perUse){const n=Math.min(3,Number(m.nwCo)||0);hit(R.perUse*n);m.nwCo=(Number(m.nwCo)||0)+1;}
 if(R.fStag&&f.hp>0&&(!R.lim||(m.nwLim=(Number(m.nwLim)||0)+1)<=R.lim))f.stag=Math.max(Number(f.stag)||0,R.fStag*K);
 if(R.perBuff)hit(R.perBuff*(Number(st.nwBf)||0)); if(R.skill)hit(R.skill*Math.max(0,(rate-.7)/.3)/Math.max(.01,K)); if(R.lowhp)hit(R.lowhp*(1-m.hp/m.hpMax)); if(R.team)hit(R.team*Math.min(6,st.members.reduce((a,x)=>a+(x.hp>0?beatQuestArmCount(x.ab,BEAT_QUEST_ARM_BUFFS):0),0)));
 if(!st.nwIn){m.nwLT=t;m.nwLD=dmg;}
 if(R.wallN){st.aw=Math.max(Number(st.aw)||0,Math.min(.85,R.wallN*g));}
 if(R.healN)up.forEach(x=>{x.hp=Math.min(x.hpMax,x.hp+Math.round(x.hpMax*Math.min(.7,R.healN*g)));});st.nwUse=st.nwUse||{};st.nwUse[t.form]=(st.nwUse[t.form]||0)+1;
 if(R.wave)(st.nwLate=st.nwLate||[]).push({r:st.round,t:1,d:Math.round(dmg*R.wave)});
 if(R.ember){st.nwLate=(st.nwLate||[]).filter(b=>b.k!=='e');st.nwLate.push({k:'e',r:st.round,t:R.emberT,d:Math.round(dmg*R.ember/R.power)});}
 if(R.key&&(!R.flat||rate>=.5)&&(st.nwKey||0)<R.key){st.nwKey=(st.nwKey||0)+1;f.noq=1;if(f.hp>0&&R.keyWeak)f.stag=Math.max(f.stag||0,R.keyWeak*K);}
 if(R.parry){const v=Math.min(.7,R.parry*g);if(v>=(Number(st.aw)||0)){st.aw=v;}st.rf=v;st.rfB=R.back??.5;}
 if(R.again&&rate>=(R.flat?.5:.6)&&(st.nwHour||0)<R.again){st.nwHour=(st.nwHour||0)+1;st.want=i+1;st.wantFree=R.free?1:0;st.wantAll=R.both?1:0;}
 if(R.bolt&&rate>=(R.boltAt??.9)){const d=Math.min(f.hp,Math.round(dmg*R.bolt));f.hp-=d;st.dealt+=d;}
 if(R.still&&(!R.flat||rate>=.5))st.still=1;
 if(R.revAll&&!st.nwMorning){let n=0;st.members.forEach(x=>{if(!(x.hp>0)){x.hp=Math.max(1,Math.round(x.hpMax*Math.min(.8,R.revAll*g)));x.ab={};x.ac=null;n++;}});if(n)st.nwMorning=1;}
 if(R.bareIt)m.bare=Math.max(Number(m.bare)||0,R.bareIt);
 if(R.exUp)st.members.forEach(x=>{if(Number.isFinite(x.x))x.x=Math.min(100,x.x+Math.round(R.exUp*g));});
 if(R.horn)st.horn=st.round+1; if(R.stun)m.stun=1; if(R.stagIt&&f.hp>0)f.stag=Math.max(f.stag||0,Math.min(.85,R.stagIt*g));};
const beatQuestArmApply = (st, i, t, p, dmg = 0) => {{const R0=beatQuestArmRoleOf(t&&t.form)||{};if(R0.iceB)st.members[i].nwIce=beatQuestArmOn(st.foe.ad,'atkDown')>0?1:0;if(R0.perBuff)st.nwBf=beatQuestArmCount(st.members[i].ab,BEAT_QUEST_ARM_BUFFS);}if(dmg>0)st.nwNext=0;(st.nwForms=st.nwForms||[]).push(t&&t.form||'own');st.members[i].nwPrev=st.members[i].nwLast=t&&t.form||'own';`);
  s=rep(s,"  if (R.cover && m.hp > 0) {","  nwApply(st,i,t,R,rate,dmg,up,p);\n  if (R.cover && m.hp > 0) {");
  s=rep(s,"v * beatQuestArmGrade(rate) * (Number(t.fxUp) || 1)","v * (R.flat ? nwK(rate) : beatQuestArmGrade(rate)) * (Number(t.fxUp) || 1)");
  s=rep(s,"if (beatQuestExDodge(st, j, e)) return 0;","if (beatQuestExDodge(st, j, e)) return 0; if(st.rf&&st.foe.hp>0){const b=Math.round(e/(1-st.rf)*st.rf*st.rfB),w=st.foe.hp;st.foe.hp=Math.max(1,w-b);st.dealt+=w-st.foe.hp;}");
  s=rep(s,"const beatQuestArmFoeDone = (st) => { st.foe.stag = 0; st.aw = 0;","const beatQuestArmFoeDone = (st) => { st.foe.stag = 0; st.aw = 0; st.rf = 0; if(st.nwCtr){const d=Math.min(st.foe.hp,st.nwCtr);st.foe.hp-=d;st.dealt+=d;st.nwCtr=0;} st.foe.noq = 0;");
  s=rep(s,"const tick = (box) => Object.fromEntries(","const keep=st.still;st.still=0;const tick = (box) => keep ? (box || {}) : Object.fromEntries(");
  s=rep(s,"const beatQuestQuirkHas = (st, id) => Array.isArray(st.foe.quirks)","const beatQuestQuirkHas = (st, id) => !st.foe.noq && Array.isArray(st.foe.quirks)");
  s=rep(s,"const beatQuestArmOrder = (st, order) => {","const beatQuestArmOrder = (st, order0) => { let order = order0; if(st.members.some(x=>x.stun)){order=order.filter(x=>x.who==='foe'||!st.members[x.i].stun);st.members.forEach(x=>{x.stun=0;});} if(st.horn===st.round)order=[...order.filter(x=>x.who==='ally'),...order.filter(x=>x.who==='foe')];");
 }
 if(f.endsWith('39-beat-quest-turn.jsx')){
  s=rep(s,"const beatQuestTurnApply = (st0, perf, techId, act = null) => {\n  const st = JSON.parse(JSON.stringify(st0));","const NWS={wt:1,fx:1,techs:1,set:1,quirks:1,colors:1,subs:1,run:1};const nwClone=(o)=>{if(o===null||typeof o!=='object')return o;if(Array.isArray(o)){const a=new Array(o.length);for(let i=0;i<o.length;i++)a[i]=nwClone(o[i]);return a;}const r={};for(const k in o){const v=o[k];r[k]=v===null||typeof v!=='object'||NWS[k]?v:k==='log'?v.slice(-2):nwClone(v);}return r;};\nconst beatQuestTurnApply = (st0, perf, techId, act = null) => {\n  const st = st0.nwMut ? st0 : nwClone(st0);");
  s=rep(s,"  const p = perf && typeof perf === 'object' ? perf : { rate: perf, crit: false };\n  const r = beatQuestEffOf(p.rate);","  if (st.armed) nwTop(st);\n  const p = perf && typeof perf === 'object' ? perf : { rate: perf, crit: false };\n  const r = beatQuestEffOf(p.rate);");
  s=rep(s,"if (now.who === 'ally' && techId === BEAT_QUEST_REST_ID) {","if (now.who === 'ally' && techId === BEAT_QUEST_REST_ID) { st.members[now.i].nwPrev='rest';");
 }
 return s;};
const M=require('/tmp/bq3/tools/mode/beat-quest-arm-balance.js');
module.exports={...M,R,clone:nwClone0};
function nwClone0(o){return JSON.parse(JSON.stringify(o));}
