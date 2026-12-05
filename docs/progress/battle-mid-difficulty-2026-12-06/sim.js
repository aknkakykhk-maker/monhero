// 冥界の段の固さ・ターン試算(本体の式を写した簡易模型)
// 2026-12-06: ACHERON = 強化前の COCYTUS − W1・2 のシールド2枚。COCYTUS = W3 から強化した今の形(COC_OLD は強化前・COC_X1/X3 は選ばなかった量)
const S=n=>n+0.3*n*(n-1)/2;                  // 層の合計(1枚目=1, 割るたび+30%)
const LAY={1:4,2:4,3:5,4:5,5:5,6:5,7:5,8:5,9:5,10:5}, BOSS=[3,5,7,9,10];
const mk=(o)=>o;
const D={
 EREBUS: mk({power:450,life:15,first:{d:1.8,9:2.6,10:3.0},rev:{10:1},bossGain:0.3,gain:0.2,psy:235}),
 A:      mk({power:475,life:27,first:{d:2.4,9:3.2,10:3.7},rev:{10:1},bossGain:0.25,gain:0.2}),
 B:      mk({power:465,life:21,first:{d:2.1,9:2.9,10:3.4},rev:{10:1},bossGain:0.3,gain:0.2}),
 C:      mk({power:485,life:35,first:{d:2.6,9:3.3,10:3.9},rev:{9:1,10:1},bossGain:0.2,gain:0.2}),
 ACHERON:mk({power:500,life:50,first:{d:3.0,9:3.8,10:4.4},rev:{9:1,10:2},bossGain:0.2,gain:0.2,lay:{1:2,2:2}}),
 COC_X1:mk({power:500,life:50,first:{d:3.0,3:3.6,4:3.6,5:3.6,6:3.6,7:3.6,8:3.6,9:4.6,10:5.3},rev:{9:1,10:2},bossGain:0.2,gain:0.2}),
 COCYTUS:mk({power:500,life:50,first:{d:3.0,3:3.9,4:3.9,5:3.9,6:3.9,7:3.9,8:3.9,9:4.9,10:5.7},rev:{9:1,10:2},bossGain:0.25,gain:0.25,gainFrom3:true}),
 COC_X3:mk({power:500,life:50,first:{d:3.0,3:4.5,4:4.5,5:4.5,6:4.5,7:4.5,8:4.5,9:5.7,10:6.6},rev:{9:1,10:2},bossGain:0.25,gain:0.25,gainFrom3:true}),
 COC_OLD:mk({power:500,life:50,first:{d:3.0,9:3.8,10:4.4},rev:{9:1,10:2},bossGain:0.2,gain:0.2}),
};
const level=w=>Math.ceil(w/2);
function waveHP(d,w){ const M=d.power*d.life*(w===9?1.3:1); const n=(d.lay&&d.lay[w])||LAY[w]; const f=d.first[w]||d.first.d;
  const boss=BOSS.includes(w); const shield=f*S(n)*M; let body=(boss?1+0.3*n:1)*M; let tot=shield+body;
  let mx=body; for(let i=0;i<(d.rev[w]||0);i++){mx*=1.5;tot+=mx;} return tot; }
function total(d){let t=0;for(let w=1;w<=10;w++)t+=waveHP(d,w);return t;}
function bossAtk(d,w){const n=(d.lay&&d.lay[w])||LAY[w];const g=(d.gainFrom3&&w<3)?0.2:(BOSS.includes(w)?d.bossGain:d.gain);return d.power*(1+g*n+0.2*(d.rev[w]||0))*(w===9?1.3:1);}
function run(d,Dmg){ let T=0; for(let w=1;w<=10;w++){ let hp=waveHP(d,w); const L=level(w); const rate=L>=5?0.02:0.0175, min=L>=5?0.10:0.15;
  while(hp>0){ T++; hp-=Dmg*Math.max(min,1-rate*T); if(T>1000)return {T:1000}; } }
  return {T, enemyTurn:1+0.0125*T}; }
const base=total(D.EREBUS);
// 火力の物差し: EREBUS を 120 ターンで抜ける火力を 1 とする
let lo=1,hi=1e9; for(let i=0;i<100;i++){const m=(lo+hi)/2; run(D.EREBUS,m).T>51?lo=m:hi=m;} const D0=hi;
function need(d,turns){let lo=1,hi=1e10;for(let i=0;i<100;i++){const m=(lo+hi)/2;run(d,m).T>turns?lo=m:hi=m;}return hi/D0;}
for(const [k,d] of Object.entries(D)){ const t=total(d), r=run(d,D0);
 console.log(k.padEnd(8),'敵ライフ1体',(d.power*d.life),'合計固さ比',(t/base).toFixed(2),'| 同じ火力のターン',r.T,'(敵の累計強化×'+(1+0.0125*r.T).toFixed(2)+')',
 '| 51ターンで抜ける火力',need(d,51).toFixed(2)+'倍','| W10ボス最終攻撃(EREBUS比)',(bossAtk(d,10)/bossAtk(D.EREBUS,10)).toFixed(2), 'W9',(bossAtk(d,9)/bossAtk(D.EREBUS,9)).toFixed(2));}
for(const k of Object.keys(D)){const row=[];for(let w=1;w<=10;w++)row.push((waveHP(D[k],w)/waveHP(D.EREBUS,w)).toFixed(2));console.log(k,'WAVEごとの固さ比',row.join(' '));}
