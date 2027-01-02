const quiet = '[data-beat-quest-cut],[data-beat-quest-scene],[data-bq-plain]';
await stage('1 戦いを始める', () => fresh(5), 2500);
await until('ally'); await calm(); await T(1500);
await stage('2 選ぶ間4秒', async () => {}, 4000);
await stage('3 味方の技', () => done(0.9), 4000); await until('ally'); await calm();
await stage('4 2回目の技', () => done(0.9), 4000); await until('foe'); await calm();
await stage('5 敵の番', () => done(0.6), 4000);
const win = () => ev(() => BEAT_QUEST_STORE.update((x) => { const F = x.battle.run.foes; return { battle: { ...x.battle, foe: { ...x.battle.foe, hp: 5, hpMax: 900 }, run: { ...x.battle.run, step: F.length - 1, exp: 400 } } }; }));
await until('ally'); await win(); await calm();
await stage('6 倒す→レベルアップ', () => done(0.9), 9000); await shot('win');
for (let k = 0; k < 20; k++) { await coach(); await T(150); }
await sample('result', 3); await shot('result');
