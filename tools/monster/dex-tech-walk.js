#!/usr/bin/env node
// 図鑑の技の画面(モンヒロサクセス)で、全部の子の全部の技を1つずつ流し、コマごとに2体の場所を測る。時計はこちらで送るので、同じ物が撮れる
//   node tools/monster/dex-tech-walk.js [--size 390x844] [--part 1/4] [--only Mocchi,Zan] [--sheet <出す先>] [--step 90] [--foe Yggdrasil(相手を替えて流す)]
//   見る物: 描き始めない・途中で止まる / 技を出す子が画面の外へ出る・消えたまま / 絵が置けない / 終わったあと元の場所に2体とも戻るか
//   --sheet を付けると、子ごとに「技 × 4コマ(溜め・当たり・余韻・終わり)」の一覧を1枚ずつ出す。CI では回さない(全部で数分。手で回す)
'use strict'; const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), lib = require('../battle/lib/tactics-battle-page');
const opt = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, [W, H] = opt('--size', '390x844').split('x').map(Number), [pi, pn] = opt('--part', '1/1').split('/').map(Number), only = opt('--only', ''), sheet = opt('--sheet', ''), STEP = Number(opt('--step', 90));
const GO_OUT = ['大砲屁']; // 自分から画面の外へ飛んでいく振り付け(屁の反動で飛ばされて、しばらくして落ちてくる)
const foe = opt('--foe', '');
const dye = process.argv.includes('--dye'); // 染めた子で流す
(async () => {
  if (sheet) fs.mkdirSync(sheet, { recursive: true }); const P = 9000 + process.pid % 900; await lib.serve(ROOT, P);
  const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(), bad = [], look = []; let now = '';
  const err = (m) => { bad.push(`${now} ${m}`); }; pg.on('pageerror', (e) => err(`エラー ${e.message.slice(0, 160)}`)); pg.on('console', (m) => { if (/演出を止めました/.test(m.text())) err(m.text().slice(0, 200)); });
  await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort()); await pg.clock.install(); if (foe) await pg.addInitScript((f) => localStorage.setItem('mh_dex_tech_foe_v1', JSON.stringify(f)), foe); await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => typeof DexMonsucTechs === 'function' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
  await pg.evaluate(() => { window.__MSX_BOUT_KEEP = true; document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.id = 'walk'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1020'; document.body.append(h); window.__rt = ReactDOM.createRoot(h); });
  const ids = (await pg.evaluate(() => dexMonsterList().map((m) => m.id).filter(dexMonsucHas))).filter((x, i) => (only ? only.split(',').includes(x) : i % pn === pi - 1)); await pg.clock.pauseAt(new Date(Date.now() + 120000)); let n = 0; const t0 = Date.now();
  for (const sp of ids) {
    now = sp; await pg.evaluate(([id, dye, foe]) => { window.__msxFx = null; ReactDOM.flushSync(() => window.__rt.render(React.createElement(MonsterAttackPreviewScreen, { key: id, dexMonsterId: id, dexAttackPreview: null, unlockedMonsterIds: foe ? [id, foe] : [id], masuMons: [], dexColorKey: dye ? { colors: ['red', 'blue', 'green', 'gold', 'purple'] } : null, onMissing() {}, onBackToDetail() {}, onStopPreview() {}, onPlayPreview() {} }))); [...document.querySelectorAll('#walk .dxm-seg button')].find((b) => b.textContent.includes('サクセス')).click(); }, [sp, dye, foe]);
    let ok = false; for (let i = 0; i < 400 && !ok; i++) { await pg.clock.runFor(20); await pg.waitForTimeout(25); ok = await pg.evaluate(() => document.querySelector('[data-dex-monsuc-stage]')?.dataset.dexMonsucStage === 'live' && !!window.__msxFx); } if (!ok) { err('描き始めない'); continue; }
    const techs = await pg.evaluate(() => { const out = []; for (const b of document.querySelectorAll('[data-dex-monsuc-dist]')) out.push(Number(b.dataset.dexMonsucDist)); return out; }), rows = [];
    for (const d of techs) {
      const list = await pg.evaluate((d) => { const b = document.querySelector(`[data-dex-monsuc-dist="${d}"]`); if (b.getAttribute('aria-pressed') !== 'true') b.click(); return new Promise((ok) => queueMicrotask(() => ok([...document.querySelectorAll('[data-dex-monsuc-tech]')].map((x) => [x.dataset.dexMonsucTech, x.textContent])))); }, d);
      for (const [id, name] of list) {
        now = `${sp} ${name}`; n++; const r = await (async () => {
          await pg.evaluate((id) => { const g = window.__msxFx; for (const k in g.spots) delete g.spots[k]; window.__w = { L: [], th: [] }; document.querySelector(`[data-dex-monsuc-tech="${id}"]`).click(); }, id); let went = false, idle = 0;
          for (let i = 0; i < 130 && idle < 3; i++) { await pg.clock.fastForward(STEP); const s = await pg.evaluate(([name, sheet, id]) => { const g = window.__msxFx, r = g && g.row0(); if (!r) return null; const t = g.times(), on = r.e.ev === 'tech' && r.e.name === name, q = on && t ? performance.now() - r.at - t.hit : null, w = window.__w, cv = document.querySelector('#walk .mbx canvas'); if (on) { const mv = msxFxMoveOf(id, name) || msxFxRowFor(name, r.e.kind, r.e.d); w.L.push([Math.round(q), g.spots.A, g.spots.B, msxFxTexNeeds(mv).filter((k) => MSX_FX_TEX[k] && !g.has(k)).length]); }
            if (sheet) { const want = [-260, 60, 420][w.th.length]; if ((on && w.th.length < 3 && q >= want) || (!on && w.L.length && r.e.ev === 'rest' && w.th.length < 4 && w.th.length > 0)) { const k = document.createElement('canvas'), b = cv.parentElement.parentElement, box = document.querySelector('[data-dex-monsuc-stage]'); k.width = 190; k.height = Math.round(190 * box.clientHeight / box.clientWidth); const z = 190 / box.clientWidth; k.getContext('2d').drawImage(cv, 0, b.offsetTop * z, cv.clientWidth * z, cv.clientHeight * z); w.th.push(k.toDataURL('image/jpeg', 0.8)); } }
            w.end = { ...g.spots }; for (const k in g.spots) delete g.spots[k]; return { ev: r.e.ev, on }; }, [name, !!sheet, sp]); if (!s) return null; if (s.on) went = true; else if (went && s.ev === 'rest') idle++; } return went ? pg.evaluate(() => ({ L: window.__w.L, th: window.__w.th, end: window.__w.end, w: document.querySelector('[data-dex-monsuc-stage]').clientWidth })) : null; })();
        if (!r) { err('技が始まらない・止まった'); continue; }
        // 技を出す子: 体の幅の3割より多く外に出たコマ・描かれなかったコマ
        const out = r.L.filter(([, a]) => a && Math.max(-a[0], a[2] - r.w) > (a[2] - a[0]) * 0.4 + 2), none = r.L.filter(([, a]) => !a || a[4] < 0.3), foe = r.L.filter(([q, , b]) => q > -200 && q < 250 && b && Math.max(-b[0], b[2] - r.w) > (b[2] - b[0]) * 0.5);
        if (out.length > 2 && !GO_OUT.includes(name)) err(`出す子が外 ${out.length}コマ(${out[0][0]}〜${out[out.length - 1][0]}ms・いちばん ${Math.round(Math.max(...out.map(([, a]) => Math.max(-a[0], a[2] - r.w) / (a[2] - a[0]))) * 100)}%)`); if (none.length > r.L.length * 0.35) look.push(`${now} 立ち絵を使わないコマ ${none.length}/${r.L.length}`); // 分身・丸い玉・稲妻などに変わる振り付け。NG にはせず、一覧のコマを目で見る
        if (!r.end.A || !r.end.B || r.end.A[4] < 0.9 || r.end.A[0] < -r.w * 0.12 || r.end.B[2] > r.w * 1.12) err('終わったあと2体がそろっていない'); if (foe.length > 2) err(`相手が外 ${foe.length}コマ`); const m = Math.max(...r.L.map((x) => x[3])); if (m) err(`置けない絵 ${m}`);
        rows.push([name, r.th]);
      }
    }
    if (sheet) { const s2 = await br.newPage({ viewport: { width: 1640, height: 200 } }); await s2.setContent(`<body style="margin:6px;background:#222;color:#fff;font:700 12px sans-serif"><b>${sp}</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${rows.map(([nm, th]) => `<div>${nm}<br>${th.map((u) => `<img src="${u}" style="width:198px;margin-right:2px">`).join('')}</div>`).join('')}</div>`); await s2.screenshot({ path: `${sheet}/${sp}-${W}.jpg`, type: 'jpeg', quality: 72, fullPage: true }); await s2.close(); }
  }
  look.forEach((x) => console.log('見る', x)); bad.forEach((x) => console.log('NG', x)); console.log(`${W}x${H} ${ids.length}体 ${n}技 問題 ${bad.length} ${Math.round((Date.now() - t0) / 1000)}秒`); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });
