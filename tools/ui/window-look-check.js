#!/usr/bin/env node
// 直した窓を実際に開いて、見た目が石(絵のある面)のままか・平らなべた塗りのボタンが無いか・横に並んだボタンの高さと上下の位置がそろっているかを測る。
//   node tools/ui/window-look-check.js            … 縦390 と 縦320
//   見る窓は window-look-scenes.js で ok:true の物(新しい部品へ替えた窓に、そのつど付ける)。写真は window-look-shoot.js
//   2026-12-26 社長「ここもしょぼいまま」「ボタンふたつの位置とかサイズ違うのはわざと？」
// run-checks-timeout: 420
'use strict';
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openPage, openScene } = require('./window-look-shoot');
const { SCENES } = require('./window-look-scenes');
process.env.SHOT_DSF = process.env.SHOT_DSF || '1';
let failed = 0;
const NG = (t) => { failed += 1; console.log(`NG: ${t}`); };
(async () => {
  const list = SCENES.filter((x) => x.ok);
  // 窓が増えて1ページでは時間がかかるので、前半と後半を別のページで同時に開く(見る窓と条件は同じ。並びは続けて同じ画面を使うため崩さない)
  const main = list.filter((x) => !x.fresh), half = Math.ceil(main.length / 2), runs = ['tate', 's320'].flatMap((z) => [[z, [main.slice(0, half)]], [z, [main.slice(half), list.filter((x) => x.fresh)]]]);
  await Promise.all(runs.map(async ([z, parts]) => { for (const part of parts) {
    const s = await openPage(playwright, z);
    for (const sc of part) {
      const { r, err } = await openScene(s, sc), at = `${z} ${sc.name}`;
      if (err || !r.open) { NG(`${at}: 開けなかった ${err}`); continue; }
      const flat = r.btns.filter((b) => b.k === 'flat' && !(sc.allowFlat || []).some((t) => b.t.includes(t)));
      if (r.box !== 'skin') NG(`${at}: 窓の箱が石になっていない(${r.box} ${r.boxBg})`);
      if (flat.length) NG(`${at}: 平らなべた塗りのボタン ${flat.map((b) => `「${b.t}」`).slice(0, 4).join('・')}`);
      if (sc.says && r.says !== sc.says) NG(`${at}: 吹き出しが ${r.says} 個(${sc.says} 個のはず。文の切れ端ごとに分かれていないか)`);
      if (r.rows.length) NG(`${at}: 並んだボタンがずれている ${r.rows.slice(0, 3).map((d) => `「${d.a}」${d.ha}px と「${d.b}」${d.hb}px(上 ${d.top}・下 ${d.bottom}・字 ${d.text})`).join(' / ')}`);
      if (r.veil) NG(`${at}: 幕が不透明で、うしろの画面が見えない`);
      if (r.chip) NG(`${at}: 遠征の札が窓の上に乗っている`);
      if (s.errs.length) NG(`${at}: 実行時のエラー ${s.errs[0].slice(0, 120)}`);
      if (r.box === 'skin' && !flat.length && !r.rows.length && !r.chip && !r.veil && !s.errs.length && !(sc.says && r.says !== sc.says)) console.log(`OK: ${at}`);
    }
    await s.close();
  } }));
  console.log(failed ? `NG ${failed} 件` : `OK: ${list.length} 個の窓 × 2つの大きさ`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
