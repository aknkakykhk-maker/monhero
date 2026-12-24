#!/usr/bin/env node
// 演奏の一時停止(ポーズ)のボタンを、本物の画面で、指の操作(touchstart → touchend)だけで押して、ちゃんと働くかを確かめる。
//
//   node tools/mode/rhythm-pause-touch-check.js [--only 回|縦|横] [--root <見る版の置き場>]
//
// 【なぜ要るか】2026-12-24 r1223-551 社長(iPhone・縦持ちで横画面・SINGULARITY)「ヘルに変えてやりなおすがおせない」。
//   ポーズの画面は演奏エリアの中にあり、指の既定の動きが止められているので、橋渡し(data/rhythm-result-replay-remount.js)が無いボタンには click が来ない。
//   マウスの click で押す検査では気づけないので、指の操作で通す。ボタン1つずつの細かい順番は rhythm-pause-bridge-check.js
// 【見る物】
//   回(縦持ちで「横画面」): 再開 → 続きから / リスタート → 同じ難易度で頭から / HELL に変えてやり直す → HELL で頭から。
//     そのまま終わりの手前へ飛んで終え、記録が HELL に入り、SINGULARITY には入らないこと
//   縦・横: HELL に変えてやり直す → HELL で頭から / 中断 → 曲選びへ戻る
// 本物の Supabase へは送らない(rhythm-play-session.js の作り物)。Playwright が無い環境では SKIP
'use strict';
const path = require('path');
const opt = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const ROOT = opt('--root') ? path.resolve(opt('--root')) : path.resolve(__dirname, '../..'), ONLY = opt('--only'), SONG = 'deinos_phainein', SHOT = process.env.SHOT_DIR || '';
let S; try { S = require('./lib/rhythm-play-session'); } catch (e) { console.log('SKIP: 演奏を開く部品が使えない', String(e.message || e).split('\n')[0]); process.exit(0); }
const BOT = require('../playbot/scenarios/rhythm').installPlayer, TOUCH = require('../playbot/lib/touch-input').touchInputSource;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed += 1; };
// MASTER までクリア済み(SINGULARITY が開く)。HELL は低い自己ベストを持たせて、上がったことを見る
const BEST = JSON.stringify({ [SONG]: { ...Object.fromEntries(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER'].map((d) => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])), HELL: { bestScore: 1000, maxCombo: 1, played: true, clear: false } } });

const run = async (view) => {
  let p; try { p = await S.openPlay({ song: SONG, diff: 'SINGULARITY', view, raster: false, dpr: 1, root: ROOT, settings: { autoEffectDown: false }, storage: { mh_rhythm_singularity_notice_v1: '1', mh_rhythm_best_v1: BEST } }); }
  catch (e) { const m = String(e.message || e); if (/Executable doesn't exist|Cannot find module|playwright/i.test(m)) { console.log('SKIP: ブラウザが無い', m.split('\n')[0]); process.exit(0); } throw e; }
  const pg = p.page, sent = [], label = { 回: '縦持ちで横画面', 縦: '縦', 横: '横' }[view];
  pg.on('request', (r) => { if (r.method() === 'POST' && /supabase\.co/.test(r.url())) sent.push(r.postData() || ''); });
  // 指で1回押す。見えていて、いちばん手前にある時だけ押したことにする
  const tap = async (sel) => {
    const q = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return t && e.contains(t) ? { x, y } : null; }, sel);
    if (q) await pg.touchscreen.tap(q.x, q.y); return !!q;
  };
  const look = () => pg.evaluate(() => ({ pause: !!document.querySelector('[data-rhythm-pause-menu]'), diff: document.querySelector('[data-rhythm-hud]')?.getAttribute('data-hl-diff') || '', ms: window.__mhTestHooks?.rhythmSongMs?.() ?? -1 }));
  const until = (fn, a, ms = 15000) => pg.waitForFunction(fn, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
  const pause = async () => { await pg.waitForTimeout(300); await tap('[data-rhythm-pause]'); return until(() => !!document.querySelector('[data-rhythm-pause-menu]')); };
  const closed = () => until(() => !document.querySelector('[data-rhythm-pause-menu]'), null, 3000), playing = (from) => until((n) => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > n, from);
  try {
    if (view === '回') {
      const before = (await look()).ms; check(`${label}: 一時停止が開く`, await pause());
      await tap('[data-rhythm-pause-resume]'); check(`${label}: 「再開」を指で押すと、続きから始まる`, await closed() && await playing(before + 300), `押す前 ${Math.round(before)}ms`);
      await pause(); await tap('[data-rhythm-pause-restart]'); const again = await closed(); await pg.waitForTimeout(200); const r = await look();
      check(`${label}: 「リスタート」を指で押すと、同じ難易度で頭から始まる`, again && r.ms < before && r.diff === 'SINGULARITY' && await playing(500), JSON.stringify(r));
    }
    await pause(); if (SHOT) await pg.screenshot({ path: path.join(SHOT, `pause-${view}.png`) });
    const there = await tap('[data-rhythm-pause-hell]'), went = await closed(); await pg.waitForTimeout(200); const h = await look();
    check(`${label}: 「HELL に変えてやり直す」を指で押すと、HELL で頭から始まる`, there && went && h.diff === 'HELL' && h.ms < 1000 && await playing(500), JSON.stringify(h));
    if (!went) return;
    if (view === '回') {
      // ボットは始めの演奏(SINGULARITY)を見ているので、HELL の演奏へ付け直す。終わりの8秒前へ飛んで、残りを叩いて終える
      await pg.evaluate(`(${BOT})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: TOUCH })})`);
      await pg.evaluate(async () => { const run = window.__mhTestHooks.__mhPerfRun(), last = Math.max(...run.notes.map((n) => Number(n.timeMs) || 0)), to = last - 8000; run.notes.forEach((n) => { if ((Number(n.timeMs) || 0) < to + 900) { n.done = true; n._rhythmCanvasSettled = true; } }); run._stageNoteIndex = Math.max(0, run.notes.findIndex((n) => !n.done)); await run.audio.seek(to); });
      const ended = await until(() => !!document.querySelector('[data-rhythm-result]'), null, 60000); await pg.waitForTimeout(1500);
      const r = await pg.evaluate((s) => { const g = (k) => { try { return (JSON.parse(localStorage.getItem(k) || 'null') || {})[s] || {}; } catch { return {}; } }, of = (d) => Math.max(...['mh_rhythm_best_v1', 'mh_rhythm_best_v2'].map((k) => Number((g(k)[d] || {}).bestScore) || 0)); return { hell: of('HELL'), sing: of('SINGULARITY'), text: (document.querySelector('[data-rhythm-result]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 60) }; }, SONG);
      check(`${label}: 終えると、記録は HELL に入り、SINGULARITY には入らない`, ended && /HELL/.test(r.text) && !/SINGULARITY/.test(r.text) && r.hell > 1000 && r.sing === 0, JSON.stringify(r));
      const mixed = sent.filter((b) => /"SINGULARITY"/.test(b)); check(`${label}: 送る記録にも SINGULARITY が混ざらない`, !mixed.length, mixed.map((b) => b.slice(0, 120)).join(' / '));
    } else {
      await pause(); await tap('[data-rhythm-pause-exit]');
      check(`${label}: 「中断」を指で押すと、曲選びへ戻る`, await until(() => !document.querySelector('[data-rhythm-play-area]') && !!document.querySelector('[data-rhythm-song-row]')));
    }
    check(`${label}: 画面の中で誤りが出ていない`, !p.errors.length, p.errors.slice(0, 2).join(' / '));
  } catch (e) { check(`${label}: 最後まで通せる`, false, String((e && e.message) || e).split('\n')[0]); } finally { await p.browser.close(); }
};

(async () => {
  for (const v of ['回', '縦', '横']) if (!ONLY || ONLY === v) await run(v);
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
