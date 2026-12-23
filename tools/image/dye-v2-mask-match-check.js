// 新しい染め方(印 DYE_V2_OPEN)のマスク(images/monsters/dye2/)が、ゲームの作るマスクへ、同じ場所・同じ部位の順で映るかを全員分見る(2026-12-23)。
//   node tools/image/dye-v2-mask-match-check.js [子の名前,…]
// 前の染め方を1体ずつ見ている検査(eiki・mia・mocchi・plant・undine・yaobikuni の dye-mask-check)と同じ見方で、
//   ・境目から離れた所の部位の取り違えは、1画素も許さない / 境目の帯のずれは、縮める分の範囲だけ
// 印がファイルで切でも入でも、同じように新しい形で見る。
process.env.MH_OPEN_FLAGS = [...new Set([...String(process.env.MH_OPEN_FLAGS || '').split(',').filter(Boolean), 'DYE_V2_OPEN'])].join(',');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { loadDyeModule, loadEmbeddedImages, imageForBaseId, decodeDataUrl, createCanvas, REPO_ROOT } = require('../harness');

const COLORS = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255], [0, 255, 255], [255, 128, 0], [0, 128, 255]];
const MARGIN_SOURCE_PX = 6;    // 境目とみなす距離(元の絵の画素)。eiki-dye-mask-check.js と同じ
const MAX_BOUNDARY_RATE = 0.3; // 帯の中のずれの上限。同上
const MIN_MATCH = 0.97;        // 全体の一致の下限。同上
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const pixelsAt = (image, w, h) => { const c = createCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(image, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };

(async () => {
  const dye = loadDyeModule(), images = loadEmbeddedImages();
  const only = process.argv[2] ? process.argv[2].split(',') : null;
  const all = Object.entries(dye.EXACT_DYE_MASKS).filter(([, u]) => /\/dye2\//.test(u));
  check('新しいマスクを使う子が全員そろっている', all.length >= 23, `${all.length}体`);
  for (const [id, url] of all.filter(([k]) => !only || only.includes(k))) {
    const [rel, v] = url.split('?v='), parts = (dye.MASU_COLOR_REGION_HUES[id] || []).length;
    const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO_ROOT, 'monster-hero', rel))).digest('hex').slice(0, 12);
    const src = imageForBaseId(id, images);
    const [art, mask, urls] = await Promise.all([decodeDataUrl(src), decodeDataUrl(rel), dye.getDyeRegionMasks(id, src)]);
    const bad = [];
    if (hash !== v) bad.push(`マスクの版が違う(${v} / 実物 ${hash})`);
    if (art.width !== mask.width || art.height !== mask.height) bad.push(`絵とマスクの大きさが違う(${art.width}x${art.height} / ${mask.width}x${mask.height})`);
    if (!urls || urls.length !== parts) { check(id, false, `マスクが ${urls ? urls.length : 0}枚(部位は${parts})`); continue; }
    const made = await Promise.all(urls.map(decodeDataUrl)), w = made[0].width, h = made[0].height;
    const A = pixelsAt(art, w, h), M = pixelsAt(mask, w, h), P = made.map((m) => pixelsAt(m, w, h));
    const want = new Int8Array(w * h).fill(-2), area = Array(parts).fill(0); let strange = 0;
    for (let i = 0; i < w * h; i++) {
      if (A[i * 4 + 3] < 20) continue;
      want[i] = -1;
      if (M[i * 4 + 3] < 20) continue;
      const k = COLORS.findIndex((c) => Math.abs(c[0] - M[i * 4]) + Math.abs(c[1] - M[i * 4 + 1]) + Math.abs(c[2] - M[i * 4 + 2]) < 60);
      if (k < 0 || k >= parts) { strange++; continue; }
      want[i] = k; area[k]++;
    }
    const m = Math.max(1, Math.round(MARGIN_SOURCE_PX * w / art.width));
    const near = (i) => { const x = i % w, y = (i - x) / w; for (let dy = -m; dy <= m; dy++) for (let dx = -m; dx <= m; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h || want[ny * w + nx] !== want[i]) return true; } return false; };
    let n = 0, hit = 0, band = 0, bandBad = 0, inner = 0;
    for (let i = 0; i < w * h; i++) {
      if (want[i] === -2) continue;
      n++;
      // 部位は番号の順に重ねて描くので、見えるのはいちばん後ろの番号(分かれた部位の下には、元の部位が敷いてある)
      let got = -1; for (let k = 0; k < parts; k++) if (P[k][i * 4 + 3] >= 128) got = k;
      const b = near(i); if (b) band++;
      if (got === want[i]) hit++; else if (b) bandBad++; else inner++;
    }
    if (strange) bad.push(`決めた色でない画素 ${strange}`);
    area.forEach((a, k) => { if (!a) bad.push(`部位${k + 1}に塗る所が無い`); });
    if (inner) bad.push(`境目から離れた所の取り違え ${inner}画素`);
    if (bandBad / Math.max(1, band) > MAX_BOUNDARY_RATE) bad.push(`境目のずれ ${(bandBad / band * 100).toFixed(1)}%`);
    if (hit / n < MIN_MATCH) bad.push(`全体の一致 ${(hit / n * 100).toFixed(2)}%`);
    if ((dye.MASU_COLOR_REGION_DYE[id] || []).length !== parts && dye.MASU_COLOR_REGION_DYE[id]) bad.push(`染め方が ${dye.MASU_COLOR_REGION_DYE[id].length}部位ぶん(部位は${parts})`);
    check(`${id}: ${parts}部位が、マスクどおりの場所と順に映る`, !bad.length, bad.join(' / ') || `一致 ${(hit / n * 100).toFixed(2)}%・境目のずれ ${(bandBad / Math.max(1, band) * 100).toFixed(1)}%`);
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
