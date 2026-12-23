#!/usr/bin/env node
// 演奏中に文字や部品を1つ出し入れしただけで、画面全体の見た目(スタイル)を計算し直していないかを確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-has-recalc-check.js
//
// 【なぜ要るか】
//   CSS で body:has(…) や body:not(:has(…)) のあとに、ほかの部品を続けて書くと(例 body:not(:has(X)) .foo{…})、
//   Chrome は BODY に「中が変わるたびに、下の部品を全部調べ直す」印を付ける。この印は、その画面を離れても残る。
//   モード選びの画面の4行がこの形で(縦向きだけ有効)、そこを通ってきた演奏画面では、判定の文字が出る・消えるたびに
//   画面全体を計算し直していた(作業環境で1回 2.4〜3.8ms → 直して 0.1ms 未満)。見た目は変わらないので、測らないと気づけない。
//   同じ意味は、部品の側で見れば書ける(例 .foo:not([data-mh-view-rotation="true"] *))。
//   もう1つ、[style]・[style*=…] のように style 属性の中身を見る決まりが1つでもあると、ブラウザは「位置や濃さだけ変えた部品」を軽く済ませる近道を
//   使えず、どの画面でも、動かすたびにその部品へ全部の決まりを照らし直す(Chrome も Safari の中身 WebKit も同じ作り。
//   5つあったのを印(data-…)を見る形に替えて、演奏中の見た目の計算が 0.70 → 0.55ms/コマになった。2026-12-23)。
// 【見る物】
//   ① 画面の部品の書き方: html・body・#root を :has で調べて、その下の部品を変える決まりが増えていない(今ある物は下の一覧に理由つきで置く)
//   ①の2 style 属性の中身を見る決まりが、CSS に1つも無い(部品側に data-… の印を付けて、それを見る)
//   ② 実際の画面(縦・横): HOME → モード選び → 曲えらび → 演奏 と進んだあとで、判定の文字を出し入れしても全体の計算し直しが起きない
//      (同じ画面へ悪い決まりをわざと1つ足すと、起きる = 空振りしていない)
// Playwright が無い環境では ② を SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// ① 今ある物(どれも、めったに出ない部品のときだけ調べられる)。[ファイル, 含む文字, 理由]
const KNOWN = [
  ['77-screen-rhythm-multi.jsx', '[data-assistant-peer-talk^="react-play-"]', '演奏帰りの助手の一言が出ているときだけ調べられる'],
  ['77-screen-rhythm-multi.jsx', '.fixed:has(>div>[data-assistant-peer-talk', '同上'],
  ['79-screen-xmas-novel.jsx', '.mh-xmas-shell', 'クリスマスの読み物を開いているときだけ'],
  ['80-screen-rhythm-quest.jsx', '[data-beat-quest-coach="gear-slots"]', 'ビートクエストの装備の案内が出ているときだけ'],
  ['', '.mh-gfx-chips', 'ホームの演出の札。幅768以上の画面だけ'],
  ['69-home-refresh.jsx', 'button[data-quick-anywhere][data-screen="HOME"]', '裏クイックの札がホームに出ているときだけ'],
];
{
  const files = [...fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter(f => f.endsWith('.jsx')).map(f => 'monster-hero/src/parts/' + f), 'monster-hero/index.html'], fresh = [];
  let seen = 0;
  for (const f of files) {
    const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
    lines.forEach((raw, i) => {
      if (!raw.includes(':has(')) return;
      const line = raw.replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of line.matchAll(/(^|[\s,{}`'"])((?:html|body|:root|#root)(?:[.#[:](?:[^\s>+~,{()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*)?)\s*([>+~]?)\s*([^\s,{>+~][^{,]*)?/g)) {
        const anchor = m[2], rest = (m[4] || '').trim(); if (!anchor.includes(':has(') || !rest || rest.startsWith('/*')) continue; // 続きの無い物(body:has(X){…})は BODY 自身だけなので軽い
        seen++;
        if (!KNOWN.some(([file, part]) => f.endsWith(file) && line.includes(part))) fresh.push(`${f.split('/').pop()}:${i + 1} ${line.trim().slice(0, 110)}`);
      }
    });
  }
  check('① html・body・#root を :has で調べて下の部品を変える決まりが、増えていない', fresh.length === 0, fresh.join(' / ') || `知っている ${seen}か所だけ`);
}

{
  const dir = 'monster-hero/src/parts', files = [...fs.readdirSync(path.join(ROOT, dir)).filter(f => /\.jsx?$/.test(f)).map(f => `${dir}/${f}`), 'tools/site-source.html', 'tools/mode/song-files/common.txt',
    ...fs.readdirSync(path.join(ROOT, 'monster-hero/data')).filter(f => f.endsWith('.js') && !/^rhythm-(mode|list)\.js$/.test(f)).map(f => 'monster-hero/data/' + f)], bad = [];
  for (const f of files) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8'); if (!text.includes('[style')) continue;
    // コメントを空白に(行の数は保つ)。JS の配列の添え字(名前[style])と、querySelector などで探す文は、CSS の決まりではないので除く
    text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/\[style\s*(?:[*^$~|]?=[^\]]*)?\]/g)) { const before = line.slice(0, m.index); if (m[0] === '[style]' && /[\w$)\]}]$/.test(before)) continue; if (/(?:querySelector(?:All)?|closest|matches)\(\s*['"`][^'"`]*$/.test(before)) continue; if (/^\s*\/\//.test(line)) continue; bad.push(`${f.split('/').pop()}:${i + 1} ${line.slice(Math.max(0, m.index - 50), m.index + 40).trim()}`); }
    });
  }
  check('①の2 style 属性の中身を見る決まり([style]・[style*=…])が、CSS に1つも無い', bad.length === 0, bad.join(' / ') || `${files.length}ファイル`);
}

(async () => {
  try { require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { try { require('playwright'); } catch { console.log('SKIP ② playwright が無い'); process.exit(failed ? 1 : 0); } }
  const { openPlay } = require('./lib/rhythm-play-session');
  for (const view of ['縦', '横']) {
    const p = await openPlay({ song: 'evans', diff: 'HELL', view, from: 20000, lead: 700, raster: false, step: true });
    try {
      const cdp = p.cdp || await p.context.newCDPSession(p.page);
      await p.page.evaluate(() => window.__mhStep.start(20000));
      await p.page.evaluate(async () => { for (let i = 0; i < 30; i++) await window.__mhStep.frame(1000 / 60); });
      // 判定の文字を出して、消す。Chrome の「なぜ計算し直したか」の記録から、下の部品を全部やり直した親と、計算し直した部品の数を読む
      const toggle = async () => {
        const events = [], onData = e => events.push(...e.value); cdp.on('Tracing.dataCollected', onData);
        await p.page.evaluate(() => { const t = document.querySelector('[data-rhythm-judgment-text]'); t.textContent = ''; void document.body.offsetHeight; });
        const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
        await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.invalidationTracking'] } });
        await p.page.evaluate(() => { const t = document.querySelector('[data-rhythm-judgment-text]'); for (let i = 0; i < 3; i++) { t.textContent = 'MARVELOUS'; void document.body.offsetHeight; t.textContent = ''; void document.body.offsetHeight; } });
        await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', onData);
        const whole = events.filter(e => e.name === 'StyleInvalidatorInvalidationTracking' && /invalidates subtree/.test(e.args?.data?.reason || '')).map(e => e.args.data.nodeName);
        const text = events.filter(e => e.name === 'StyleRecalcInvalidationTracking' && /#text/.test(e.args?.data?.nodeName || '')).length;
        return { whole, text };
      };
      const styled = await p.page.evaluate(() => { const hit = []; const walk = rules => { for (const r of rules) { if (r.selectorText && r.selectorText.includes('[style')) hit.push(r.selectorText.slice(0, 80)); if (r.cssRules && r.cssRules.length) walk(r.cssRules); } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { } } return hit; });
      check(`①の2 ${view}: 実際の画面に効いている決まりにも、style 属性の中身を見る物が無い`, styled.length === 0, styled.slice(0, 3).join(' / '));
      const now = await toggle();
      check(`② ${view}: 判定の文字を出し入れしても、画面全体の見た目を計算し直さない`, now.whole.length === 0 && now.text >= 3, now.whole.length ? `下の部品を全部やり直した親: ${[...new Set(now.whole)].join('・')}(${now.whole.length}回)` : `文字の出し入れ ${now.text}回・全体のやり直し 0回`);
      // わざと悪い決まりを足す
      await p.page.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body:not(:has([data-check-none])) [data-rhythm-judgment-text]{outline-width:0}'; document.head.appendChild(s); void document.body.offsetHeight; document.querySelector('[data-rhythm-judgment-text]').textContent = 'GREAT'; void document.body.offsetHeight; });
      const bad = await toggle();
      check(`② ${view}: 悪い決まりを足すと、全体のやり直しが起きる(空振りしていない)`, bad.whole.length > 0, `${bad.whole.length}回`);
      check(`② ${view}: ページでエラーが出ていない`, p.errors.length === 0, p.errors.slice(0, 2).join(' / '));
    } finally { await p.browser.close(); }
  }
  console.log(failed ? `✗ ${failed}件` : '✓ 文字の出し入れで全体を計算し直さない: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
