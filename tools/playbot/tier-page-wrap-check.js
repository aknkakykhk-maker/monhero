// ティア表のページ(docs/playbot/dashboard/tier.html)で、短い札・名前が言葉の途中で折れていないかを見る(2026-10-22 窓口「モンスタ/ー」「組み合わ/せ」)。
//
//   node tools/playbot/tier-page-wrap-check.js            幅320と390で見る
//   SHOT_DIR=<フォルダ> を付けると、上のタブ・総合・向き・詳しい欄の写真を残す
//
//   ① 上のタブ・モンスターの名前・アシカの名前・段の札・表の見出しなど、12字までの短い字が2行に分かれていない
//   ② それらの字が枠からはみ出していない(切れて見えない)
//   ③ ページが横にはみ出さない
//   詳しい欄(<details>)は全部開いてから見る。長い文(理由・根拠)は日本語ではどこで折れても読めるので数えない
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'docs', 'playbot', 'dashboard', 'tier.html');
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  if (!fs.existsSync(PAGE)) { check('ページがある(node tools/playbot/tier-page.js で作る)', false); process.exit(1); }
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    for (const W of [320, 390]) {
      const page = await browser.newPage({ viewport: { width: W, height: 844 } });
      await page.goto('file://' + PAGE);
      await page.waitForTimeout(400);
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `tier-top-${W}.png`) }); }
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const range = document.createRange();
        const bad = [];
        const clipped = [];
        // 短い字だけを持つ要素(子に要素を持たないか、字だけ)。長い文は数えない
        const els = [...document.querySelectorAll('body *')].filter((el) => {
          if (['SCRIPT', 'STYLE'].includes(el.tagName)) return false;
          const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
          return own && [...own].length <= 12 && /[\u3040-\u30ff\u4e00-\u9fff]/.test(own) && el.getBoundingClientRect().width > 0;
        });
        for (const el of els) {
          const texts = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
          const tops = new Set();
          for (const n of texts) for (let i = 0; i < n.textContent.length; i++) { range.setStart(n, i); range.setEnd(n, i + 1); const rs = range.getClientRects(); if (rs.length) tops.add(Math.round(rs[0].top / 3)); }
          const label = texts.map((n) => n.textContent.trim()).join('');
          if (tops.size > 1) bad.push(label);
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') clipped.push(label);
        }
        const sw = document.documentElement.scrollWidth;
        const wide = sw > innerWidth + 1;
        // はみ出したとき、CI でも何が出たか分かるように、右端が画面を越えた要素を「越えた幅の大きい順」に出す(2026-12-15 CI だけで NG)
        const over = [];
        if (wide) {
          const pathOf = (el) => { const p = []; for (let e = el; e && e !== document.body && p.length < 4; e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : '')); return p.join('>'); };
          for (const el of document.querySelectorAll('body *')) {
            const b = el.getBoundingClientRect();
            if (!b.width || b.right <= innerWidth + 1) continue;
            // 祖先が同じだけ越えているなら、その祖先で足りる(いちばん奥の原因を出す)
            over.push({ el, px: Math.round(b.right - innerWidth), w: Math.round(b.width) });
          }
          // 箱が収まっていても、中の字だけが箱を越えて流れ出すことがある(CI で「越えた要素 0 個」だった)。字の並びも測る
          const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = tw.nextNode(); n; n = tw.nextNode()) {
            if (!n.textContent.trim()) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            const b = rg.getBoundingClientRect();
            if (!b.width || b.right <= innerWidth + 1) continue;
            over.push({ el: n.parentElement, px: Math.round(b.right - innerWidth), w: Math.round(b.width), text: n.textContent });
          }
          const inner = over.filter((o) => !over.some((x) => x !== o && o.el !== x.el && o.el.contains(x.el) && x.px >= o.px));
          inner.sort((a, b) => b.px - a.px);
          return { bad: [...new Set(bad)], clipped: [...new Set(clipped)], wide, sw, n: els.length,
            over: inner.slice(0, 6).map((o) => `${o.text ? '字 ' : ''}${pathOf(o.el)} 幅${o.w} 右へ${o.px}px「${(o.text || o.el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}」`), overN: inner.length,
            fonts: [...new Set([...document.querySelectorAll('body *')].slice(0, 400).map((e) => getComputedStyle(e).fontFamily))].slice(0, 3).join(' | ') };
        }
        return { bad: [...new Set(bad)], clipped: [...new Set(clipped)], wide, sw, n: els.length };
      });
      check(`① 幅${W}: 短い札・名前が2行に分かれていない(${r.n}か所)`, r.bad.length === 0, r.bad.slice(0, 8).join(' / '));
      check(`② 幅${W}: 短い札・名前が枠からはみ出して切れていない`, r.clipped.length === 0, r.clipped.slice(0, 8).join(' / '));
      check(`③ 幅${W}: ページが横にはみ出さない`, !r.wide, r.wide ? `ページの幅 ${r.sw}px(画面 ${W}px)・越えた要素 ${r.overN} 個: ${r.over.slice(0, 3).join(' / ')}` : '');
      // ↑ run-checks の要約(CI のログ)は「NG」を含む行しか残さないので、はみ出した要素は NG の行にも入れる
      if (r.wide) { for (const line of r.over) console.log(`    はみ出し: ${line}`); console.log(`    字体: ${r.fonts}`); }
      if (SHOT_DIR) {
        // ★要素だけを撮ると、上に貼り付くタブ(.jump)が途中に写り込んで本文を隠す(2026-10-22 カゲあつくん)。
        //   ページ全体を撮る形で、その要素の場所だけを切り抜く(ページの上のタブは、ページのいちばん上にだけ写る)
        const shotOf = async (sel, name) => {
          const box = await page.evaluate((q) => { const el = document.querySelector(q); if (!el) return null; const r = el.getBoundingClientRect(); return { x: 0, y: Math.round(r.top + scrollY), width: innerWidth, height: Math.round(r.height) }; }, sel);
          if (box) await page.screenshot({ path: path.join(SHOT_DIR, `tier-${name}-${W}.png`), fullPage: true, clip: box });
        };
        await page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('details').forEach((d) => { d.open = false; }); });
        await shotOf('#monsters', 'monsters');
        await shotOf('#monsters-role', 'role');
        // 詳しい欄: ザン(決め手の行が要る子)を開いて撮る
        const opened = await page.evaluate(() => { const d = [...document.querySelectorAll('#monsters details')].find((x) => /ザン/.test(x.querySelector('summary')?.textContent || '')); if (!d) return false; d.open = true; d.id = 'shot-detail'; return true; });
        if (opened) await shotOf('#shot-detail', 'detail');
      }
      await page.close();
    }
  } finally { await browser.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();
