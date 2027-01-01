#!/usr/bin/env node
// 第2章(第11〜20話)のお話を、始まり・1戦目の後・ボスの前・終わりまで全部のページを実際の画面で送り、止め絵を撮る。
//   node tools/mode/beat-quest-port-story-shots.js --size 390x844 --out <出力先> [--eps 11,12] [--every]  先に node tools/build.js
// ついでに見る事: 字が紙からはみ出さない・紙とボタンが画面の外へ出ない・ト書きが先で台詞が後・絵が読めている・画面のエラーなし
//   --every を付けると全ページを撮る。付けないと、場面ごとの初めの2ページと最後のページだけ
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { openQuest, chrome } = require('./beat-quest-port-browser');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const [width, height] = arg('size', '390x844').split('x').map(Number), out = path.resolve(arg('out', 'tmp-port-story'));
const eps = arg('eps', '') ? arg('eps', '').split(',').map(Number) : Array.from({ length: 10 }, (_, i) => i + 11), every = process.argv.includes('--every');

// いまのページを読み、紙・ボタン・字の収まりを測る
function readPage() {
  const root = document.querySelector('[data-event-story]'); if (!root) return null;
  const m = /(\d+)\s*\/\s*(\d+)/.exec(root.innerText || ''), bad = [], shown = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0; };
  const box = (sel, name) => { for (const el of root.querySelectorAll(sel)) { if (!shown(el)) continue; const r = el.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`${name}が画面の外 ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); } };
  box('[data-story-sheet]', '紙'); box('[data-story-buttons] button', 'ボタン'); box('[data-story-banner]', '帯');
  for (const el of root.querySelectorAll('[data-story-body],[data-story-banner],[data-story-sheet]')) if (shown(el) && (el.scrollWidth > el.clientWidth + 1 || (getComputedStyle(el).overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 6))) bad.push(`字があふれる ${el.scrollWidth - el.clientWidth},${el.scrollHeight - el.clientHeight}`);
  for (const i of root.querySelectorAll('img')) if (shown(i) && i.complete && !i.naturalWidth) bad.push('絵が読めない ' + (i.getAttribute('src') || '').slice(-50));
  return { at: m ? +m[1] : 0, total: m ? +m[2] : 0, text: [...root.querySelectorAll('[data-story-body],[data-story-banner]')].filter(shown).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' / '), bad };
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), notes = [], log = [];
  let pages = 0;
  try {
    const { page, errors } = await openQuest(browser, { island: eps.some((n) => n > 20) });
    await page.setViewportSize({ width, height });
    for (const no of eps) for (const kind of ['start', 'mid', 'boss', 'end']) {
      const ch = Math.ceil(no / 10), id = `bq_ch${ch}_ep${no - (ch - 1) * 10}_${kind}`;
      // 1行の並びも確かめる: 同じ行に両方ある時は、ト書きだけのページが台詞より先
      const order = await page.evaluate((id) => {
        const s = beatQuestLiveStoryOf(id) || beatQuestLiveStoryOf(id.replace(/_(mid|boss)$/, '_gift')); if (!s) return null;
        return { id: s.id, rows: s.script.length, both: s.script.filter((r) => r.fxText && r.t).length };
      }, id);
      if (!order) { notes.push(`${id} お話が無い`); continue; }
      if (order.both) notes.push(`${id} ト書きと台詞が同じページに出る行 ${order.both}`);
      await page.evaluate((id) => { beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(id); }, order.id);
      await page.waitForFunction(() => /\d+\s*\/\s*\d+/.test(document.querySelector('[data-event-story]')?.innerText || ''), null, { timeout: 15000 });
      let last = 0;
      for (let guard = 0; guard < 400; guard++) {
        const p = await page.evaluate(readPage); if (!p) break;
        if (p.at !== last) {
          last = p.at; pages++;
          await page.waitForTimeout(every || last <= 2 || last === p.total ? 450 : 60);
          // 動きを最後まで進めてから測る
          await page.evaluate(() => { for (const a of document.querySelector('[data-event-story]')?.getAnimations({ subtree: true }) || []) { const t = a.effect.getComputedTiming(); if (Number.isFinite(t.endTime)) try { a.finish(); } catch (_) { /* 終わらない動きは、そのまま */ } } });
          const q = await page.evaluate(readPage); if (!q) break;
          log.push(`${id} ${q.at}/${q.total} ${q.text}`); for (const b of q.bad) notes.push(`${id} ${q.at}ページ ${b}`);
          if (every || last <= 2 || last === p.total) await page.screenshot({ path: path.join(out, `${width}-${no}-${kind}-${String(last).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 82 });
        }
        await page.evaluate(() => document.elementFromPoint(innerWidth / 2, 12)?.click());
        await page.waitForTimeout(40);
      }
      if (await page.evaluate(() => !!document.querySelector('[data-event-story]'))) { notes.push(`${id} 最後まで進まない`); await page.evaluate(() => [...document.querySelectorAll('[data-event-story] button')].find((b) => /スキップ|閉じる/.test(b.innerText))?.click()); }
      await page.waitForTimeout(150);
    }
    notes.push(...errors);
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out, `log-${width}.txt`), log.join('\n'));
  console.log(`${width}×${height} ${pages}ページ・気になる所 ${notes.length}件`); for (const n of notes) console.log('  ' + n);
  process.exitCode = notes.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
