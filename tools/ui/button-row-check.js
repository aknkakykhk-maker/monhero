#!/usr/bin/env node
// 横に並んだ字のボタンの、高さ・上の端・下の端・字の中心がそろっているかを、実際の画面で測る見回り。
//   node tools/ui/button-row-check.js                         主な画面 × 縦390(検査)
//   node tools/ui/button-row-check.js --all --sizes tate,s320,yoko   見た目の点検の場面(visual-scenes.js)を全部
//   node tools/ui/button-row-check.js --only gift,mb --out <フォルダ>  場面を絞る / ずれた画面の写真を残す
//   node tools/ui/button-row-check.js --all --sizes … --write         一覧(button-row-known.json)を作り直す。新しいずれがある時は書かない(--first は初回だけ)
//   2026-12-26 社長「ボタンふたつの位置とかサイズ違うのはわざと？」。測り方は window-look-shoot.js の rowsOf
//   (同じ箱の中に並んだ、字だけのボタンどうし。1px 超のずれ・字の中心は 2px 超)。直し方: PlateRow に入れる(ui-rules §14)。
//   コードの書き方から見つける検査は old-window-check.js。こちらは、別々の部品・CSS のせいで画面でだけ出るずれを拾う
// run-checks-timeout: 300
'use strict';
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] || '' : ''; };
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
process.env.SHOT_DSF = process.env.SHOT_DSF || '1';
const { openPage, SIZES } = require('./window-look-shoot');
const { SCENES } = require('../browser/visual-scenes');
const KNOWN = path.join(__dirname, 'button-row-known.json');
// 検査で見る主な画面(窓・足のボタンがある所を、場所ごとに1つずつ)
const MAIN = ['home', 'profile', 'profile-looks', 'mission', 'gift', 'reward-receipt', 'confirm-sheet', 'temple', 'market', 'market-diamond', 'battle-menu', 'battle-diff', 'battle-hero', 'battle-play', 'beat-top', 'beat-songs', 'card-top', 'life-top', 'mb', 'mb-master', 'mb-party', 'mb-auto', 'settings', 'settings-sound', 'help'];
const only = opt('--only').split(',').filter(Boolean), all = argv.includes('--all'), sizes = (opt('--sizes') || 'tate').split(','), OUT = opt('--out');
const bad = [...sizes.filter((z) => !SIZES[z]), ...(only.length ? only : MAIN).filter((id) => !SCENES.some((x) => x.id === id))];
if (bad.length) { console.log(`NG: 知らない大きさ・場面: ${bad.join('・')}`); process.exit(1); }
const list = SCENES.filter((x) => (only.length ? only.includes(x.id) : all || MAIN.includes(x.id)));
const known = (() => { try { return JSON.parse(fs.readFileSync(KNOWN, 'utf8')).rows || {}; } catch (_) { return null; } })();
// 数・人の名前で変わらないよう、数字をそろえて控える
const keyOf = (z, id, d) => `${z}\t${id}\t${`${d.a}|${d.b}`.replace(/[\d,.:]+/g, '#')}`;
(async () => {
  const jobs = sizes.flatMap((z) => list.map((sc) => [z, sc])), seen = {}, fresh = [], miss = [];
  const workers = Math.max(1, Math.min(6, Number(opt('--workers')) || 4)), t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, async (_, w) => {
    // 同じ大きさの場面をまとめて受け持つ(ブラウザの開き直しを減らす)
    const mine = jobs.filter((_j, i) => Math.floor((i * workers) / jobs.length) === w); let s = null, at = '';
    for (const [z, sc] of mine) {
      if (at !== z) { if (s) await s.close(); s = await openPage(playwright, z); at = z; }
      let ok = false, why = ''; for (let t = 0; t < 2 && !ok; t++) try { await s.backHome(); await s.dismissOverlays(8); ok = await sc.go(s); } catch (e) { why = String(e.message || e).split('\n')[0]; }
      if (!ok) { miss.push(`${z} ${sc.id} ${why}`); continue; }
      await s.wait(600);
      const rows = await s.page.evaluate(() => window.__rowsAll());
      let shot = false;
      for (const d of rows) {
        const k = keyOf(z, sc.id, d); if (seen[k]) continue; seen[k] = `高さ ${d.ha}/${d.hb}・上 ${d.top}・下 ${d.bottom}・字 ${d.text}`;
        if (!known || !known[k]) { fresh.push(k); console.log(`NG: ${z} ${sc.name}(${sc.id}): 「${d.a}」と「${d.b}」… ${seen[k]}`); }
        shot = true;
      }
      if (shot && OUT) { fs.mkdirSync(OUT, { recursive: true }); await s.page.screenshot({ path: path.join(OUT, `${sc.id}-${z}.jpg`), type: 'jpeg', quality: 80 }); }
    }
    if (s) await s.close();
  }));
  for (const m of miss) console.log(`NG: 開けなかった ${m}`);
  if (argv.includes('--write')) {
    if (fresh.length && !argv.includes('--first')) { console.log(`NG: 新しいずれが ${fresh.length} 組。一覧は減らすためだけに作り直す。先に直す`); process.exit(1); }
    const looked = new Set(jobs.filter(([z, sc]) => !miss.some((m) => m.startsWith(`${z} ${sc.id} `))).map(([z, sc]) => `${z}\t${sc.id}`));
    const keep = Object.fromEntries(Object.entries(known || {}).filter(([k]) => !looked.has(k.split('\t').slice(0, 2).join('\t')))), rows = { ...keep, ...seen };
    fs.writeFileSync(KNOWN, `${JSON.stringify({ note: '元からずれている並び(大きさ・場面・ボタンの字 → 測った値)。直したら node tools/ui/button-row-check.js --all --sizes tate,s320,yoko --write。手で足さない', rows: Object.fromEntries(Object.keys(rows).sort().map((k) => [k, rows[k]])) }, null, 1)}\n`);
    console.log(`一覧を作り直した: ${Object.keys(rows).length} 組`); process.exit(miss.length ? 1 : 0);
  }
  if (!known) { console.log('NG: 一覧 button-row-known.json が読めない'); process.exit(1); }
  const n = fresh.length + miss.length;
  console.log(n ? `NG ${n} 件(${Math.round((Date.now() - t0) / 1000)}秒)。並べるボタンは PlateRow に入れる` : `OK: ${jobs.length} 画面で、並んだボタンに新しいずれは無い(元から有る ${Object.keys(seen).length} 組は一覧で見送り・${Math.round((Date.now() - t0) / 1000)}秒)`);
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
