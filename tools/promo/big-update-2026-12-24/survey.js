// 下見: 場面の一覧(visual-scenes)を、撮影と同じ大きさで開いて止め絵にする。  node survey.js <版のフォルダ> <出す先> id,id,…
const { open } = require('./cap');
(async () => { const [root, out, ids] = process.argv.slice(2); const s = await open({ root, out, storage: require('./seed').storage(), heroes: require('./seed').heroes });
  await s.boot(); await s.wait(1500);
  for (const id of ids.split(',')) { const t = Date.now(); const ok = await s.scenes[id].go(s).catch((e) => e.message.slice(0, 80)); await s.wait(900); await s.shot(id); console.log(id, ok, Date.now() - t); await s.backHome().catch(() => {}); }
  await s.close(); process.exit(0); })().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });
