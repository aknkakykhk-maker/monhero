#!/usr/bin/env node
// 図鑑の技の画面(モンヒロサクセス)で、選んだ技の絵が列の端で切れずに全部見えるか(2026-12-25)。間合いごとに、右端 → 左端の技を選んで測る。
//   node tools/monster/dex-tech-pick-check.js      (約30秒。SHOT_DIR=… で止め絵も撮る)
'use strict'; const fs = require('fs'), path = require('path'), ROOT = process.env.MH_ROOT || path.resolve(__dirname, '../..'), lib = require('../battle/lib/tactics-battle-page'), SHOT = process.env.SHOT_DIR || '';
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  const P = Number(process.env.PORT) || 8948, server = await lib.serve(ROOT, P), br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errors = [];
  try {
    const pg = await br.newPage({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 }); pg.on('pageerror', (e) => errors.push(e.message.slice(0, 160))); await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort());
    await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof DexMonsucTechs === 'function' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
    await pg.evaluate(() => { document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.id = 'walk'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1020'; document.body.append(h); window.__rt = ReactDOM.createRoot(h); }); // eslint-disable-line no-undef
    for (const [w, h, name] of [[320, 568, '縦320'], [390, 844, '縦390'], [844, 390, '横844'], [568, 320, '横568']]) {
      await pg.setViewportSize({ width: w, height: h }); const bad = [], arrowBad = []; let n = 0, wide = 0, arrows = 0;
      for (const sp of ['Mocchi', 'Suezo', 'Golem']) {
        await pg.evaluate((id) => { ReactDOM.flushSync(() => window.__rt.render(React.createElement(MonsterAttackPreviewScreen, { key: `${id}${innerWidth}`, dexMonsterId: id, dexAttackPreview: null, unlockedMonsterIds: [id], masuMons: [], dexColorKey: null, onMissing() {}, onBackToDetail() {}, onStopPreview() {}, onPlayPreview() {} }))); [...document.querySelectorAll('#walk .dxm-seg button')].find((b) => b.textContent.includes('サクセス')).click(); }, sp); // eslint-disable-line no-undef
        await pg.waitForSelector('#walk [data-dex-monsuc-tech]', { timeout: 15000 }); await pg.waitForTimeout(400);
        const r = await pg.evaluate(async () => {
          const wait = () => new Promise((ok) => setTimeout(ok, 120)), out = [], arrow = [], q = (s) => [...document.querySelectorAll(`#walk ${s}`)]; let n = 0, wide = 0, arrows = 0;
          for (const d of q('[data-dex-monsuc-dist]')) { if (d.disabled) continue; if (d.getAttribute('aria-pressed') !== 'true') { d.click(); await wait(); }
            const box = q('.dxm-tiles')[0]; if (box.scrollWidth > box.clientWidth + 1) wide++;
            for (const at of [-1, 0]) { const b = q('[data-dex-monsuc-tech]').at(at); b.click(); await wait(); n++; const on = q('[data-dex-monsuc-tech][aria-pressed="true"]')[0], a = q('.dxm-tiles')[0].getBoundingClientRect(), c = on.getBoundingClientRect(); if (c.left < a.left - 0.5 || c.right > a.right + 0.5) out.push(`${on.textContent} 左${Math.round(c.left - a.left)} 右${Math.round(a.right - c.right)}`); }
            // 続きの矢印(r1223-815): 右に続きがある間だけ出る・絵と名前に重ならない・押すと送れて、送り切ったら消える
            const nx = () => q('[data-dex-monsuc-next]')[0], more = () => box.scrollWidth - box.clientWidth - box.scrollLeft > 4, tag = `${d.textContent}`; box.scrollLeft = 0; await wait(); if (!!nx() !== more()) arrow.push(`${tag} 左端で${nx() ? '出ている' : '出ない'}`);
            if (nx()) { const a = nx().querySelector('svg').getBoundingClientRect(), w = box.getBoundingClientRect(); if (a.right > innerWidth) arrow.push(`${tag} 画面の外`); for (const e of q('.dxm-tiles .dxm-pic,.dxm-tiles .dxm-w')) { const c = e.getBoundingClientRect(), x = Math.min(a.right, c.right, w.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (x > 0.5 && y > 0.5) arrow.push(`${tag} ${e.textContent || '絵'}に重なる ${x.toFixed(1)}`); }
              const was = box.scrollLeft; for (let i = 0; i < 6 && nx(); i++) { nx().click(); await new Promise((ok) => setTimeout(ok, 700)); } if (!(box.scrollLeft > was)) arrow.push(`${tag} 押しても送れない`); if (nx() || more()) arrow.push(`${tag} 送り切っても消えない`); arrows++; }
          } return { out, n, wide, arrow, arrows }; });
        n += r.n; wide += r.wide; arrows += r.arrows; arrowBad.push(...r.arrow.map((x) => `${sp} ${x}`)); bad.push(...r.out.map((x) => `${sp} ${x}`));
        if (SHOT && sp === 'Mocchi') { await pg.evaluate(async () => { const d = [...document.querySelectorAll('#walk [data-dex-monsuc-dist]')].filter((x) => !x.disabled).sort((x, y) => parseInt(y.querySelector('small').textContent, 10) - parseInt(x.querySelector('small').textContent, 10))[0]; if (d.getAttribute('aria-pressed') !== 'true') d.click(); await new Promise((ok) => setTimeout(ok, 150)); [...document.querySelectorAll('#walk [data-dex-monsuc-tech]')].at(-1).click(); }); await pg.waitForTimeout(1200); fs.mkdirSync(SHOT, { recursive: true }); await pg.screenshot({ path: path.join(SHOT, `図鑑-${name}.png`) }); }
      }
      check(`${name}: 選んだ技の絵が、端で切れずに全部見える`, n > 0 && bad.length === 0, bad.slice(0, 4).join(' / ') || `${n}回・列が画面より長い間合い ${wide}`); check(`${name}: 続きの矢印は、右に続きがある間だけ出て、押すと送れる`, arrows > 0 && !arrowBad.length, [...new Set(arrowBad)].slice(0, 5).join(' / ') || `${arrows}か所`);
    }
    check('エラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await br.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
