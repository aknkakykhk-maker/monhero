// 決まった隊どうしの比べ: 役割を分けた隊 / 全員同じ4本 / 強そうな攻撃だけ / 支えだけ。node trio.js
const { best, W } = require('./role-sim'); const J = (a) => a.map((m) => m.split(','));
const T = { '崩し→重い一撃(斧・投げ輪→大剣)': J(['axe,chakram,whip,spear', 'baton,sword,stick,bell', 'greatsword,katana,bow,fan']), '強化をためて使い切る(タクト・剣→刀)': J(['baton,sword,stick,fan', 'bell,fan,sword,tome', 'katana,spear,claw,bow']), '弱体を集めて刈る(鞭・杖・斧→鎌)': J(['whip,staff,axe,chakram', 'staff,chakram,stick,dagger', 'scythe,dagger,flute,claw']), '守って長く戦う(笛・扇・手甲)': J(['gauntlet,hammer,tome,sword', 'flute,bell,fan,stick', 'bow,claw,spear,staff']),
  '全員が大剣・斧・刀・杖(攻撃だけ)': J(Array(3).fill('greatsword,axe,katana,staff')), '全員が 爪・槍・弓・剣(中くらいの攻撃だけ)': J(Array(3).fill('claw,spear,bow,sword')), '支えだけ': J(['bell,flute,fan,tome', 'baton,stick,gauntlet,bell', 'fan,tome,flute,stick']) };
console.log('| 隊 | ' + [60, 70, 80, 95].map((r) => `成績${r}%`).join(' | ') + ' |\n|---|---|---|---|---|');
for (const [n, p] of Object.entries(T)) console.log(`| ${n} | ` + [0.6, 0.7, 0.8, 0.95].map((r) => { const x = [0, 1, 2].map(() => best(p, r, 700)).sort((a, b) => a.score - b.score)[0]; return x.win ? `${x.turns}番・残${Math.round(x.left * 100)}%` : '負け'; }).join(' | ') + ' |');
