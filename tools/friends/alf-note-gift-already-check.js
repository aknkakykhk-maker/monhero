// 置き手紙のビートPの表示(2026-12-26)。ブラウザは使わない。
//   node tools/friends/alf-note-gift-already-check.js
//   ① 届けた時は 50 と返す ② 画面を2つ開いていて、もう片方が先に届けていても 50 と返し、ギフトは1通のまま
//   ③ 保存できない時は 0 ④ 助手のおみやげ(go)は、もう届いていたら 0(1日の合計に2回足さない)
// 60-app の届ける口と 56-assistant-life-friend の alfGiveBeatP を、本体から切り出して動かす
const fs = require('fs'), path = require('path'), vm = require('vm');
const PARTS = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const cut = (file, from, to) => { const s = fs.readFileSync(path.join(PARTS, file), 'utf8'), a = s.indexOf(from), b = s.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`切り出せない: ${from}`); return s.slice(a, b); };
const partOf = (name) => fs.readdirSync(PARTS).find(f => f.endsWith('.jsx') && fs.readFileSync(path.join(PARTS, f), 'utf8').includes(`const ${name} = `));
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d === '' ? '' : ` — ${d}`}`); if (!ok) failed++; };
const box = { disk: { mh_gifts: [] }, deny: false };
const ctx = vm.createContext({ console, JSON, Object, Array, Number, Math, Promise, Date, Set, String, box, RELEASE_FLAGS: { assistantLifeFriend: true }, setGifts: () => {}, runGiftWrite: (f) => f(),
  storeGet: async (k, d) => (k in box.disk ? JSON.parse(JSON.stringify(box.disk[k])) : d), storeSet: async (k, v) => { if (box.deny) return false; box.disk[k] = JSON.parse(JSON.stringify(v)); return true; } });
const run = (c) => vm.runInContext(c, ctx);
run(cut('11-masu-progression.jsx', 'const saveStoredValuesOrRollback', 'const saveTranscendFruitPair'));
run('var normalizeGiftRewards = (g) => (g && g.rewards) || null;');
run(cut(partOf('grantGiftOnce'), 'const grantGiftOnce = ', '\n};') + '\n};');
run(cut('56-assistant-life-friend.jsx', 'const ALF_BEAT_P', '\n') + '\nvar _alfGiftSender = null; var assistantLifeFriendSetGiftSender = (f) => { _alfGiftSender = f; };\n' + cut('56-assistant-life-friend.jsx', 'const alfGiveBeatP', 'const alfAddKnown'));
run(cut('60-app.jsx', 'assistantLifeFriendSetGiftSender((gift) =>', '\n  }, []);'));
const give = (kind, id, beatP = 0) => run(`alfGiveBeatP('${kind}', '${id}', { beatP: ${beatP} })`);
(async () => {
  check('① 届けた時は 50', await give('look', 'alf_player_a') === 50 && box.disk.mh_gifts.length === 1);
  check('② もう届いていても 50。ギフトは1通のまま', await give('look', 'alf_player_a') === 50 && box.disk.mh_gifts.length === 1);
  box.deny = true; check('③ 保存できない時は 0', await give('look', 'alf_player_b') === 0 && box.disk.mh_gifts.length === 1); box.deny = false;
  const go = await give('go', 'alf_go_a'); check('④ おみやげは1回だけ数える', go > 0 && await give('go', 'alf_go_a') === 0 && box.disk.mh_gifts.length === 2, String(go));
  console.log(failed ? `NG ${failed}件` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
