// 部位を増やした子で、前に染めた色の見え方が変わっていないか(2026-12-22 社長「大ざっぱな子は全部増やす」)。
//
//   node image/dye-parts-inherit-check.js
//
// 増やす前のマスク(tools/art-sources/dye-masks/<名>-dye-mask-<数>parts.png)と、配信中のマスクを比べる。
//   ① 前の部位の画素が、同じ部位か、その部位の色を引き継ぐ新しい部位(MASU_COLOR_FALLBACK_REGION)に入っている
//   ② 引き継ぎの無い新しい部位(選んだ人だけ染まる所)は、前から染まっていた所をほとんど取っていない
//   ③ どの部位にも染まる画素がある(中身の無い部位を画面に出さない)・部位の数が設定と同じ
process.env.MH_OPEN_FLAGS = [...new Set([...String(process.env.MH_OPEN_FLAGS || '').split(',').filter(Boolean), 'DYE_V2_OPEN'])].join(','); // 染色の大型アップデートの表を見る(印が切でも)
const fs = require('fs'), path = require('path');
const { loadDyeModule, createCanvas } = require('../harness');
const { loadImage } = require('canvas');
const ROOT = path.resolve(__dirname, '..', '..');
const C = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255], [0, 255, 255], [255, 128, 0], [0, 128, 255]];
const LIST = { Eiki: 'eiki', Yggdrasil: 'yggdrasil', Snegurochka: 'snegurochka', Mia: 'mia', Pixie: 'pixie', Pandora: 'pandora',
  Oboro: 'oboro', Plant: 'plant', Iblis: 'iblis', Ark: 'ark', Mitarashi: 'mitarashi', Yaobikuni: 'yaobikuni', Undine: 'undine',
  Tiger: 'tiger', Ham: 'ham', Golem: 'golem', Zan: 'zan', Suezo: 'suezo', Mocchi: 'mocchi', MelWhip: 'mel-whip', KenshiMocchi: 'kenshi-mocchi', Illumine: 'illumine' };
// 塗り間違いを直した分で前と変わってよい割合(%)。社長に見せて公開を決めた版の実測(エイキ7.02%・スネグーラチカ3.47%・ほか1.6%以下)より少し上
const MOVED_MAX = { Eiki: 8, Snegurochka: 5, default: 3 };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const labels = async (file) => {
  const im = await loadImage(file); const c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, im.width, im.height).data, L = new Int8Array(im.width * im.height).fill(-1);
  for (let i = 0; i < L.length; i++) if (d[i * 4 + 3] > 127) L[i] = C.findIndex((q) => Math.abs(q[0] - d[i * 4]) + Math.abs(q[1] - d[i * 4 + 1]) + Math.abs(q[2] - d[i * 4 + 2]) < 120);
  return L;
};
(async () => {
  const dye = loadDyeModule();
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/15-dye-v2.jsx'), 'utf8');
  const at = src.indexOf('const DYE_V2_FALLBACK = ');
  const FB = new Function(`${src.slice(at, src.indexOf('});', at) + 3)}return DYE_V2_FALLBACK;`)();
  const dir = path.join(ROOT, 'tools/art-sources/dye-masks');
  for (const [id, name] of Object.entries(LIST)) {
    const base = fs.readdirSync(dir).find((f) => new RegExp(`^${name}-dye-mask-\\dparts\\.png$`).test(f));
    if (!base) { check(`${id}: 増やす前のマスクがある`, false); continue; }
    const old = await labels(path.join(dir, base)), now = await labels(path.join(ROOT, 'monster-hero/images/monsters/dye2', `${name}.PNG`));
    const k = Number(base.match(/(\d)parts/)[1]), n = dye.MASU_COLOR_REGION_HUES[id].length, fb = FB[id] || {};
    let all = 0, moved = 0; const size = Array(n).fill(0), was = Array(n).fill(0);
    for (let i = 0; i < old.length; i++) {
      if (now[i] >= 0) size[now[i]]++;
      if (old[i] < 0) continue;
      all++;
      if (now[i] >= k && fb[now[i]] === undefined) was[now[i]]++;
      const as = now[i] < k ? now[i] : fb[now[i]];
      if (as !== old[i]) moved++;
    }
    const pct = (moved / all) * 100, max = MOVED_MAX[id] || MOVED_MAX.default;
    check(`${id}: 前に染めた色のまま見える`, pct <= max, `変わる画素 ${pct.toFixed(2)}%(上限${max}%)`);
    check(`${id}: ${n}部位すべてに染まる所がある`, now.every((v) => v < n) && size.every((v) => v > 500), size.join(' / '));
    // 選んだ人だけ染まる部位(引き継ぎ無し)が、前は染まっていなかったこと。前に染まっていた所を広く取ると、前に染めた人の色が消える
    const only = size.map((v, r) => (r >= k && fb[r] === undefined ? [r, was[r], (was[r] / v) * 100, (was[r] / all) * 100] : null)).filter(Boolean);
    if (only.length) check(`${id}: 選んだ人だけ染まる部位は、前に染まっていた所をほとんど取っていない`, only.every(([, , , b]) => b <= 3), only.map(([r, w, a, b]) => `${'①②③④⑤⑥⑦⑧'[r]} 前は染まっていた ${w}画素(部位の${a.toFixed(1)}%・染まる所全体の${b.toFixed(2)}%)`).join(' / '));
    check(`${id}: 引き継ぎ元は前からある部位`, Object.entries(fb).every(([a, b]) => (Number(a) >= k || (id === 'Tiger' && a === '2')) && b < k));
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
