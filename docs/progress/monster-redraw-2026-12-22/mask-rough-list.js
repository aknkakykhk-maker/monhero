#!/usr/bin/env node
// 染色マスクの粗さを、ゲームが実際に使う部位分け(原寸)で測る。使い方: node mask-rough-list.js [id ...] [--mask <PNG>] → 1行に1体の JSON
//   edgeLeft  外の縁の塗り残し: 外の縁から3画素以内の染まらない画素で、2画素となりに色のほぼ同じ部位があるもの(縁の長さに対する%)
//   stair     段々の境目: 部位の境の角のうち、縦も横も3画素以上まっすぐな角(角の数に対する%)
//   mixed     色の混じり: ほかの部位に囲まれた60画素までの島で、まわりと色が近いもの(数)
//   scale     原寸の何画素がマスクの1画素か
'use strict';
const path = require('path'); const T = path.join(__dirname, '../../../tools');
const { currentLabels, getData, labelMap, decodeDataUrl } = require(path.join(T, 'image/dye-mask-lib'));
const args = process.argv.slice(2); const mi = args.indexOf('--mask'); const MASK = mi >= 0 ? args.splice(mi, 2)[1] : null;
const measure = (L, S, W, H) => {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? -2 : L[y * W + x];
  const diff = (i, j) => Math.hypot(S[i * 4] - S[j * 4], S[i * 4 + 1] - S[j * 4 + 1], S[i * 4 + 2] - S[j * 4 + 2]);
  let per = 0, left = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = at(x, y); if (v === -2) continue;
    if (at(x - 1, y) === -2 || at(x + 1, y) === -2 || at(x, y - 1) === -2 || at(x, y + 1) === -2) per++;
    if (v !== -1) continue;
    let near = false, same = false;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const n = at(x + dx, y + dy); if (n === -2) near = true;
      else if (n >= 0 && Math.abs(dx) <= 2 && Math.abs(dy) <= 2 && diff(y * W + x, (y + dy) * W + x + dx) < 40) same = true;
    }
    if (near && same) left++;
  }
  // 境目: 透明とのあいだは数えない
  const hE = new Uint8Array((W + 1) * (H + 1)), vE = new Uint8Array((W + 1) * (H + 1)); const w1 = W + 1; let len = 0;
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) {
    const a = at(x, y), u = at(x, y - 1), l = at(x - 1, y);
    if (a !== -2 && u !== -2 && a !== u) { hE[y * w1 + x] = 1; len++; } if (a !== -2 && l !== -2 && a !== l) { vE[y * w1 + x] = 1; len++; }
  }
  const run = (E, x, y, dx, dy) => { let n = 0; while (x >= 0 && y >= 0 && x < W && y < H && E[y * w1 + x]) { n++; x += dx; y += dy; } return n; };
  let corner = 0, st = 0;
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) {
    const R = hE[y * w1 + x], Lf = hE[y * w1 + x - 1], Dn = vE[y * w1 + x], U = vE[(y - 1) * w1 + x];
    if (R + Lf !== 1 || Dn + U !== 1) continue;
    const h = R ? run(hE, x, y, 1, 0) : run(hE, x - 1, y, -1, 0), v = Dn ? run(vE, x, y, 0, 1) : run(vE, x, y - 1, 0, -1);
    corner++; if (h >= 3 && v >= 3 && h < 24 && v < 24) st++;
  }
  // 島
  const seen = new Uint8Array(W * H); let mixed = 0;
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || L[i] < 0) continue; const q = [i]; seen[i] = 1; const rim = {}; let ed = 0, en = 0;
    for (let k = 0; k < q.length; k++) { const p = q[k], x = p % W, y = (p - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, y + dy), j = (y + dy) * W + x + dx; if (n === L[i]) { if (!seen[j]) { seen[j] = 1; q.push(j); } } else { rim[n] = (rim[n] || 0) + 1; if (n >= 0) { ed += diff(p, j); en++; } } } }
    if (q.length <= 60 && en && ed / en < 60) mixed++;
  }
  return { edgeLeft: +(left / per * 100).toFixed(2), stair: +(st / Math.max(1, corner) * 100).toFixed(1), corner, len, mixed };
};
module.exports = { measure };
if (require.main === module) (async () => {
  for (const id of args) {
    try { const c = await currentLabels(id); if (!c) { console.log(JSON.stringify({ id, none: true })); continue; }
      let L = c.L; let mw = c.maskW;
      console.log(JSON.stringify({ id, ...measure(L, c.srcData, c.W, c.H), scale: +(c.W / mw).toFixed(2) }));
    } catch (e) { console.log(JSON.stringify({ id, err: String(e).slice(0, 90) })); }
  }
})();
