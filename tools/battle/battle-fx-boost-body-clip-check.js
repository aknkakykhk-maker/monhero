#!/usr/bin/env node
// 技の演出で使う味方の絵(戦いの始めに1枚へ写した物)の端が、切れていないかを全員で確かめる(2026-12-23 フロリエルの変身後の輪と足が切れた)。
//   元の絵の「体の縦と横の比」と、写した絵の「体の縦と横の比」を比べる。上下か左右が切れると比が変わる。
//   ★写した絵のふちに体が付いているだけでは落とさない(四角いっぱいに収めている子が多い)
//   見る物: 札の技で動く姿(変身のある子は前と後の両方)・EXスキルのカットインの立ち絵・分かれたパンドラの2人
//   node tools/battle/battle-fx-boost-body-clip-check.js
'use strict';
const { serve, loadPlaywright } = require('./lib/tactics-battle-page');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
(async () => {
  const port = 9840 + (process.pid % 100), server = await serve(ROOT, port), br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  try {
    const p = await br.newPage(); await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await p.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { try { return typeof battleFxBoostBake === 'function' && typeof ALL_PLAYER_MONSTERS === 'object'; } catch (e) { return false; } }, null, { timeout: 60000 });
    const out = await p.evaluate(async () => {
      const box = (im) => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data; let a = w, b = h, c = -1, e = -1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { if (i < a) a = i; if (i > c) c = i; if (j < b) b = j; if (j > e) e = j; } k.width = k.height = 1; return { w: c - a + 1, h: e - b + 1, W: w, H: h }; };
      const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };
      const R = [], judge = async (name, src, cv) => {
        if (!cv) { R.push({ name, pass: false, note: '絵を写せない' }); return; }
        const o = box(await load(src)), n = box(cv), gap = Math.max(Math.abs(n.w - o.w * n.h / o.h), Math.abs(n.h - o.h * n.w / o.w)); // px。縮めた時の丸めで 3px まではずれる
        R.push({ name, pass: gap <= Math.max(3.5, n.W * 0.008), note: `元 ${o.w}×${o.h} / 写し ${n.w}×${n.h}(canvas ${n.W}×${n.H})ずれ ${gap.toFixed(1)}px` }); cv.width = cv.height = 1;
      };
      for (const [id, m0] of Object.entries(ALL_PLAYER_MONSTERS)) {
        const m = { ...m0, id: m0.id || id, colors: null }; if (!m.imgUrl) continue;
        const forms = monsterHasBeforeForm(m.id) ? [['変身前', monsterBattleFormSrc(m.id, m.imgUrl, false), 320], ['変身後', monsterBattleFormSrc(m.id, m.imgUrl, true), 320]] : [['', m.imgUrl, 192]];
        for (const [t, src, size] of forms) await judge(`${m.name}${t}(札の技)`, src, await battleFxBoostBake(m, src, size));
        await judge(`${m.name}(EXスキル)`, m.imgUrl, await bakeDyedMonsterCanvas({ baseId: m.id, src: m.imgUrl, masuColors: null }, 560));
      }
      // 拡大して出す子(MONSTER_BATTLE_ART_SCALE)は、染めた色でも変身の前と後を見る(染めると焼き方の道が変わる)
      for (const key of Object.keys(MONSTER_BATTLE_ART_SCALE)) {
        const id = key.split(':')[0], base = Object.values(ALL_PLAYER_MONSTERS).find((v) => v.id === id) || ALL_PLAYER_MONSTERS[id], n = (MASU_COLOR_REGION_HUES[id] || []).length, m = { ...base, id, colors: Array.from({ length: n }, () => 'red') }; m.colors.colorsBefore = Array.from({ length: n }, () => 'red');
        for (const [t, on] of [['ふだん', false], ['技の間', true]]) { const src = monsterBattleFormSrc(id, m.imgUrl, on), a = await battleFxBoostBake({ ...m, colors: null }, src, 320), d = await battleFxBoostBake(m, src, 320), px = (c) => c.getContext('2d').getImageData(c.width >> 2, c.height >> 2, c.width >> 1, c.height >> 1).data, p0 = px(a), p1 = px(d); let dif = 0; for (let i = 0; i < p0.length; i += 4) if (Math.abs(p0[i] - p1[i]) > 24) dif++;
          if (!dif) R.push({ name: `${m.name}(染めた色・${t})`, pass: false, note: '色が変わっていない(染めた絵を見られていない)' }); a.width = a.height = 1; await judge(`${m.name}(染めた色・${t})`, src, d); }
      }
      for (const [n, src] of [['悪魔', PANDORA_DEVIL_IMG], ['天使', PANDORA_ANGEL_IMG]]) await judge(`パンドラの${n}(ダイスキライライ)`, src, await _bakeDyedMonsterCanvasRaw({ baseId: 'Pandora', src, masuColors: null }, 320));
      return R;
    });
    for (const x of out) if (!x.pass || process.argv.includes('--all')) console.log(`${x.pass ? 'OK' : 'NG'} ${x.name} … ${x.note}`);
    bad = out.filter((x) => !x.pass).length; if (out.length < 20) { console.log(`NG 見た絵が少なすぎる(${out.length}枚)`); bad++; }
    if (!bad) console.log(`技の演出の味方の絵: ${out.length} 枚とも端が切れていない`);
  } finally { await br.close(); server.close(); }
  if (bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
