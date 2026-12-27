const fs=require('fs'),P='/home/user/monhero/monster-hero/src/parts/';
const t=fs.readFileSync(P+'39-beat-quest-weapon.jsx','utf8'),m=fs.readFileSync(P+'39-beat-quest-arm-moves.jsx','utf8'),a=fs.readFileSync(P+'39-beat-quest-arm.jsx','utf8');
const pick=(s,n)=>{const i=s.indexOf('const '+n+' = '),j=s.indexOf('\n});',i);return s.slice(i,j+4)};
const code=pick(t,'BEAT_QUEST_WEAPON_TIERS').replace('const','var')+'\n'+pick(m,'BEAT_QUEST_ARM_MOVES').replace('const','var')+'\n'+pick(a,'BEAT_QUEST_ARM_ROLES').replace('const','var');
eval(code);
const forms=[...t.matchAll(/id: '(\w+)', name: '([^']+)', n:/g)].map(x=>[x[1],x[2]]);
console.log(JSON.stringify({forms,tiers:BEAT_QUEST_WEAPON_TIERS,moves:BEAT_QUEST_ARM_MOVES,roles:BEAT_QUEST_ARM_ROLES}));
