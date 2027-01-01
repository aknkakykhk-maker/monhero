process.env.BQ_ALL31='1';const fs=require('fs'),R='/home/user/monhero/';
const{Q}=require(R+'tools/mode/beat-quest-measure'),{rankOf}=require(R+'tools/mode/beat-quest-tech-rank');
const ms=fs.readFileSync(R+'monster-hero/src/parts/39-beat-quest-arm-all-motion.jsx','utf8'),mv=fs.readFileSync(R+'monster-hero/src/parts/56-monsuc-boutfx-moves.jsx','utf8'),can=fs.readFileSync(R+'monster-hero/src/parts/39-beat-quest-arm-can.jsx','utf8');
const X=Function(/const MSX_FX_FAMILY = .*\n/.exec(mv)[0]+ms.split('// 種族 → { 技の名前')[0]+';return{F:MSX_FX_FAMILY,K:BEAT_QUEST_ARM_ALL_KEYS,M:BEAT_QUEST_ARM_ALL_MOTION,B:beatQuestArmAllBasic}')();
const CAN=Q.BEAT_QUEST_ARM_CAN||Function(can.slice(0,can.indexOf('const beatQuestArmCan ='))+';return BEAT_QUEST_ARM_CAN')();
const out=[];
for(const s in X.M){const K={...X.B(s),...Object.fromEntries(X.K[X.F[s]].split(' ').reduce((a,x)=>{if([...x][1]===':')a.push([x[0],x.slice(2)]);else a[a.length-1][1]+=' '+x;return a},[]))},rk=rankOf(s);
for(const l of X.M[s].trim().split(/[|\n]/)){const[k,c]=l.split(' '),S=Q.BEAT_QUEST_ARM_TRIAL[s][k];if(!S){out.push({s,k,err:1});continue}
[...c].forEach((m,i)=>{const t=S[i+2];out.push({s,k,i:i+1,m,n:t[0],mv:m==='-'?t[0]:K[m],r:rk.get(m==='-'?t[0]:K[m])||0,pw:t[1],can:!CAN[s]||CAN[s].includes(k.slice(0,-1)),fx:t.slice(2)})})}}
module.exports=out;
if(require.main===module){const big=out.filter(x=>x.r>=4&&x.i<=3&&x.pw>0);console.log('err',out.filter(x=>x.err).length,'big by rank',[1,2,3].map(i=>big.filter(x=>x.i===i).length),'can3',big.filter(x=>x.i===3&&x.can).length,'素',out.filter(x=>/素・/.test(x.mv)).length,'pw0',out.filter(x=>x.r>=4&&x.i<=3&&!x.pw).length);
const c={};big.filter(x=>x.i===3).forEach(x=>{(c[x.s]??=[]).push(`${x.k}${x.can?'':'×'} ${x.n}=${x.mv}`)});for(const s in c)console.log(s,c[s].length,c[s].join(' / '));}
