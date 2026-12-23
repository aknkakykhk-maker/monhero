// 染色の濃さ100%で、どの子のどの部位も、選んだ色がはっきり出るか(2026-12-22 社長「基本マックス濃くして自分で調整できるようにして」)。
//
//   node image/dye-density-check.js
//
// 薄くしたい人は濃さのつまみで下げる。子ごとの係数やマスクで薄めない。見るのは2つ:
//   ① 染める設定に、色を薄める sat(1未満)が無い
//   ② 部位の画素のまんなかの値で、選んだ色の彩度の85%以上が出る(つや・模様の淡い所は残してよい)
process.env.MH_OPEN_FLAGS = [...new Set([...String(process.env.MH_OPEN_FLAGS || '').split(',').filter(Boolean), 'DYE_V2_OPEN'])].join(','); // 染色の大型アップデートの表を見る(印が切でも)
const { currentLabels, dyeModule } = require('./dye-mask-lib');
const fs = require('fs');
const path = require('path');
const MIN_MID = 0.85;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  dyeModule();
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '15-dye-v2.jsx'), 'utf8');
  const i = src.indexOf('const DYE_V2_REGION_DYE = {');
  const table = new Function('FLORIEL_OPEN', `${src.slice(i, src.indexOf('\n};', i) + 3)}return DYE_V2_REGION_DYE;`)(true);
  const floor = Number((src.match(/const DYE_V2_GLOSS_FLOOR = (0\.\d+);/) || [])[1]);
  check('つやの所の下限が決まっている', floor >= 0.5, String(floor));
  for (const [id, row] of Object.entries(table)) {
    const list = Array.isArray(row) ? row : [row];
    check(`${id}: 薄める係数 sat が無い`, list.every((o) => !o || o.sat === undefined || o.sat >= 1));
    if (!list.some((o) => o && o.gloss)) continue;
    const c = await currentLabels(id);
    if (!c) continue;
    const mids = [];
    for (let r = 0; r < c.masks.length; r++) {
      const o = (Array.isArray(row) ? row[r] : row) || {};
      if (!o.gloss) continue;
      const v = [];
      for (let k = 0; k < c.W * c.H; k++) {
        if (c.L[k] !== r || c.srcData[k * 4 + 3] < 250) continue;
        const a = c.srcData[k * 4], b = c.srcData[k * 4 + 1], d = c.srcData[k * 4 + 2], m = Math.max(a, b, d);
        if (m >= 60) v.push(Math.max(floor, Math.min(1, (m - Math.min(a, b, d)) / m / (o.gloss === true ? 1 : o.gloss))));
      }
      if (v.length < 200) continue;
      v.sort((x, y) => x - y);
      mids.push([r + 1, v[v.length >> 1]]);
    }
    check(`${id}: 濃さ100%で選んだ色がはっきり出る`, mids.every(([, m]) => m >= MIN_MID), mids.map(([r, m]) => `${r}:${Math.round(m * 100)}%`).join(' '));
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
