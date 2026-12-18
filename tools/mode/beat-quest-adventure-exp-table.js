// 体験版の育成の目安。全勝・基準成績の経験値で到達Lvを計算し、実際の戦闘式で別に勝率を測る。
'use strict';
const { Q, prepare, fieldOf, fight, recommended } = require('./beat-quest-measure');
const runs = Number(process.argv[2] || 100);
if (!Number.isInteger(runs) || runs < 1 || runs > 1000) throw Error('試行は1〜1000回');
const lvOf = (e) => Q.beatQuestLevelOf(e).lv;
const base = (lv) => Q.beatQuestAdventureBaseExp(lv);
const training = Q.BEAT_QUEST_TRAIN_SPOTS[1];
const setOf = (no, xp, plain) => {
  const g = recommended(no), field = fieldOf(no);
  const p = prepare({ ...g, field, lv: lvOf(xp[0]), noWeapon: plain || g.noWeapon, rarity: no >= 5 ? 'U' : 'N', armor: plain || no === 1 ? 'none' : 'standard' });
  p.party.members.forEach((m,i) => { m.exp = xp[i]; });
  return p;
};
const cell = (p, q, pct) => {
  let wins = 0, turns = 0;
  for (let i=0; i<runs; i++) {
    const s=fight(p,{...q, difficulty:2, seed:38100+i, mean:pct / 100, notes:true});
    if (s.win) { wins++; turns+=s.bossTurns; }
  }
  return [wins,wins ? +(turns/wins).toFixed(1) : null];
};
const modes=[[0,0,0],[0,0,0]];
for (let no=1; no<=10; no++) {
  const field=fieldOf(no), boss=Q.beatQuestStoryBossOf(no);
  const start=modes.map(x=>field.map((_,i)=>lvOf(x[i])).join('/'));
  const story=modes.map(x=>[false,true].map(plain=>[60,80].map(pct=>cell(setOf(no,x,plain),{boss,story:no},pct))));
  for (const x of modes) field.forEach((_,i)=>{x[i]+=base(no);});
  const spot=[...training].reverse().find(x=>x.after<=no);
  const tr=modes[1]; let chosen=[], trainFirst=null;
  if (spot) for (let round=0;round<5;round++) {
    const trainLv=Math.min(spot.hi,Math.max(spot.lo,lvOf(tr[0])));
    if (round===0) trainFirst=[60,80].map(pct=>cell(setOf(no,tr,false),{train:spot,trainLv},pct));
    chosen.push(trainLv);
    field.forEach((_,i)=>{tr[i]+=base(trainLv);});
  }
  console.log(JSON.stringify({no,start,storyExp:base(no),story,spot:spot?.name??null,chosen,trainFirst,end:modes.map(x=>field.map((_,i)=>lvOf(x[i])).join('/'))}));
}
