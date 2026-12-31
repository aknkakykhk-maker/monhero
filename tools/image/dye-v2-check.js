// 染色の大型アップデート(印 DYE_V2_OPEN)の、切と入の両方を確かめる(2026-12-22 社長「染色も大型アプデ」)。
//
//   node image/dye-v2-check.js
//
//   ① 切: 新しいマスク・部位・濃さが、どれも使われない(前のまま)
//   ② 入: 新しい表がそのまま使われる・新しいマスクのファイルがある
//   ③ お詫び(染色もどき5個)は、切のあいだは届かず、入にすると1人に1回だけ届く
//   ④ 入にした形で、精度とギフトの検査が通る
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const GIFT = 'gift_compensation_20261222_dye_density';
if (process.argv[2] === '--dump') {
  const d = require('../harness').loadDyeModule();
  const count = Object.fromEntries(Object.entries(d.MASU_COLOR_REGION_HUES).map(([k, v]) => [k, v.length]));
  fs.writeFileSync(process.argv[3], JSON.stringify({ count, masks: d.EXACT_DYE_MASKS, dye: d.MASU_COLOR_REGION_DYE }));
  process.exit(0);
}
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
// CI ではこの検査の子だけに同じ本体の変換を渡す。印の切替と VM の初期化は毎回行う。
const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dye-v2-'));
process.once('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const env = (on) => ({
  ...process.env,
  ...(process.env.CI ? { MH_TRANSFORM_CACHE_DIR: dir } : {}),
  MH_OPEN_FLAGS: on ? 'DYE_V2_OPEN' : '',
});
const dump = (on) => {
  const f = path.join(dir, `${on}.json`);
  execFileSync('node', [__filename, '--dump', f], { env: env(on), stdio: 'ignore' });
  const v = JSON.parse(fs.readFileSync(f, 'utf8')); fs.unlinkSync(f); return v;
};
const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const live = /^var DYE_V2_OPEN = true;/m.test(fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8'));
const on = dump(true), s = part('15-dye-v2.jsx');
const pick = (name) => { const i = s.indexOf(`const ${name} = `); return new Function(`${s.slice(i, s.indexOf('});', i) + 3)}return ${name};`)(); };
const want = pick('DYE_V2_REGION_COUNT'), names = pick('DYE_V2_PARTS');
if (!live) {
  const off = dump(false);
  check('切: 新しいマスクをどの子も使わない', Object.values(off.masks).every((u) => !/dye2/.test(u)));
  check('切: 部位の数が前のまま', Object.entries({ Eiki: 3, Yggdrasil: 3, Snegurochka: 3, Mia: 3, Pixie: 3, Pandora: 5 }).every(([k, n]) => off.count[k] === n), JSON.stringify(off.count));
  check('切: 影(shade)の設定が無い', !JSON.stringify(off.dye).includes('"shade"'));
}
check('入: 部位の数が新しい表のとおり', Object.entries(want).every(([k, n]) => on.count[k] === n), JSON.stringify(want));
const v2 = Object.entries(on.masks).filter(([, u]) => /dye2/.test(u));
check('入: 新しいマスクのファイルがすべてある', v2.length >= 13 && v2.every(([, u]) => fs.existsSync(path.join(ROOT, 'monster-hero', u.split('?')[0]))), v2.map(([k]) => k).join(','));
{
  const { buildManifest } = require('../build-asset-manifest.js');
  const listed = (flag) => Object.keys(buildManifest({ dyeV2: flag }).manifest.files).filter((f) => f.startsWith('images/monsters/dye2/'));
  const files = fs.readdirSync(path.join(ROOT, 'monster-hero/images/monsters/dye2')).map((f) => `images/monsters/dye2/${f}`), yes = listed(true);
  check('切: まだ使わないマスクが、事前ダウンロードの一覧に載らない', listed(false).length === 0);
  check('入: 新しいマスクが全部、事前ダウンロードの一覧に載る', files.length > 0 && files.every((f) => yes.includes(f)), `${yes.length}件`);
}
check('部位の名前の数が、部位の数と同じ', Object.entries(want).every(([k, n]) => names[k] && names[k].length === n));
check('「元の色」の印は、印が入のときだけ選べる・保存できる', part('60-app.jsx').includes('DYE_V2_ON && c === MASU_COLOR_KEEP') && part('15-dye-and-art.jsx').includes('from=DYE_V2_ON?'));
{
  const src = part('17-release-changelog-login-missions.jsx'), i = src.indexOf('const COMPENSATION_GIFTS'), to = src.indexOf('\n];', i) + 3;
  const gifts = (flag) => new Function('DYE_V2_ON', `${src.slice(i, to)}return COMPENSATION_GIFTS.map((g) => g.id);`)(flag);
  check('お詫び: 切のあいだは一覧に無い', !gifts(false).includes(GIFT));
  check('お詫び: 入にすると一覧に1つだけある', gifts(true).filter((x) => x === GIFT).length === 1);
}
for (const f of ['image/dye-precision-check.js', 'image/dye-edge-check.js', 'boot/gift-login-check.js']) {
  let ok = true, out = '';
  try { execFileSync('node', [path.join(ROOT, 'tools', f)], { cwd: ROOT, env: env(true), encoding: 'utf8', maxBuffer: 1 << 26 }); } catch (e) { ok = false; out = String(e.stdout || e); }
  check(`入にした形で ${f} が通る`, ok, out.split('\n').filter((l) => l.startsWith('NG')).slice(0, 4).join(' / '));
}
console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
