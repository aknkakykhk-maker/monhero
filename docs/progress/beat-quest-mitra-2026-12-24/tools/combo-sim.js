// 合体技の強さを、本体の計算で比べる: 撃ってから3ラウンドの合計と、別々に EX を撃った時との差。tools/mode/ へ写して node zz-sim.js t01,t11(案を比べる時は、写した場所の 39-beat-quest-combo.jsx の行を替えて回す)
const { Q, setup, start, perfOf } = require('./beat-quest-arm-balance');
const field=(sps,combo)=>{const st=start(10,setup(10));st.foe.quirks=[];st.foe.hp=st.foe.hpMax=9e7;sps.forEach((sp,i)=>{st.members[i].sp=sp;});st.members.forEach(m=>{m.x=100;m.xq=0.85;m.xt=false;m.el='none';m.tl=null;m.hp=m.hpMax=9e6;});st.foe.el='none';return st;};
// ターンを進めて、最初の味方の番に
const go=(sps,mode,rounds=3)=>{let st=field(sps);let g=0;while(Q.beatQuestTurnNow(st).who!=='ally'&&g++<9)st=Q.beatQuestTurnApply(st,perfOf(.85),null);const base=st.dealt;
 if(mode==='combo')st=Q.beatQuestExFire(st,[0,1,2]);else for(const i of [0,1,2]){const s=Q.beatQuestExFire(st,[i]);if(s!==st)st=s;}
 const fire=st.dealt-base,l=st.log[st.log.length-1];const r0=st.round;let foe=0,n=0;while(st.round<r0+rounds&&n++<40){const q=Q.beatQuestTurnNow(st);if(q.who==='foe')foe++;if(q.who==='ally'){st.members.forEach(m=>m.guts=100);st=Q.beatQuestTurnApply(st,perfOf(.85),st.members[q.i].techs[0]);}else st=Q.beatQuestTurnApply(st,perfOf(.85),null);}
 return{fire,cv:l.cv||0,all:st.dealt-base,foe};};
const ids=process.argv[2].split(',');for(const id of ids){const c=Q.BEAT_QUEST_COMBOS.find(x=>x.id===id),a=go(c.sps,'combo'),b=go(c.sps,'solo');console.log([id,c.kind,'合体の一撃',a.cv,'3ラウンドの合計',a.all,'別々に撃った時',b.all,'差',a.all-b.all,'敵の番',a.foe+'/'+b.foe,Q.beatQuestComboSay(c)].join(' '));}
