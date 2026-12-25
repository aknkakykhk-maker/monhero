#!/usr/bin/env node
// 遠征の最初の案内(45-expedition-ui.jsx・2026-12-25 社長 r1223-784・789)と、ホームの「NEW」・吹き出しを見る。
//   node tools/run/expedition-tutorial-check.js            計算と、本物のゲーム(約1分)
//   ONLY=skip,broken で、その場面だけ回せる
// 見る事: だれに出すか・ページの出し分け / 光らせた所と窓が重ならない(3つの大きさ) / そのまま力だめしが始まる / 見本の数を保存しない
//   / 1度出たら自分からは出ない・「遊び方」で見返せる / 使っている人には出ない / 保存が無い・壊れていても落ちない / 起動の告知と同じ起動では吹き出しを出さない
'use strict';
process.env.PORT = process.env.PORT || '8957';
const fs = require('fs'), path = require('path'), vm = require('vm'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'), KEY = 'mh_expedition_tutorial_v1', only = (process.env.ONLY || '').split(',').filter(Boolean);
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
// ---- 計算 ----
const core = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/45-expedition-core.jsx'), 'utf8'), guide = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/56-quick-guide.jsx'), 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(`${guide.slice(guide.indexOf('const QUICK_GUIDE_PAGES'), guide.indexOf('// ヘルプから見返すときのまとまり'))}\nconst expeditionPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);\n${core.slice(core.indexOf('const EXPEDITION_TUTORIAL_KEY'), core.indexOf('// ---- 読み物のあいだの3倍'))}\nthis.E = { normalizeExpeditionTutorial, expeditionTutorialWanted, expeditionHomeNew, expeditionTutorialPages, EXPEDITION_TUTORIAL_KEY };`, ctx);
const E = ctx.E, none = E.normalizeExpeditionTutorial(null), st = (o = {}) => ({ pace: {}, started: false, total: { trips: 0 }, ...o }), ids = ['Normal'], P = (...a) => E.expeditionTutorialPages(...a).map((p) => `${p.id}@${p.view}`).join();
check('保存は新しいキーだけ', E.EXPEDITION_TUTORIAL_KEY === KEY);
check('無い・壊れている値は「まだ」になる', [null, undefined, 'x', 3, [], true, { seen: 'yes', opened: 1, home: {} }].every((v) => { const n = E.normalizeExpeditionTutorial(v); return n.v === 1 && n.seen === false && n.opened === false && n.home === false; }));
check('後の版が足した項目は残す', E.normalizeExpeditionTutorial({ seen: true, later: 5 }).later === 5);
check('案内を出す: はじめての人・「あとで」だけ押した人・速さだけ決まっている人', [st(), st({ started: true }), st({ pace: { Normal: 1 } })].every((s) => E.expeditionTutorialWanted(s, none)));
check('案内を出さない: 受け取った人・測って出発した人・見た人・記録が読めない時', !E.expeditionTutorialWanted(st({ total: { trips: 1 } }), none) && !E.expeditionTutorialWanted(st({ started: true, pace: { Normal: 1 } }), none) && !E.expeditionTutorialWanted(st(), { ...none, seen: true }) && !E.expeditionTutorialWanted(st({ blocked: true }), none));
check('NEW: 出発できて、まだ開いていない人にだけ', E.expeditionHomeNew(st(), none, ids) && E.expeditionHomeNew(st({ pace: { Normal: 1 } }), none, ids) && !E.expeditionHomeNew(st(), none, []) && !E.expeditionHomeNew(st(), { ...none, opened: true }, ids) && !E.expeditionHomeNew(st({ started: true }), none, ids) && !E.expeditionHomeNew(st({ total: { trips: 1 } }), none, ids));
const head = 'x.trip@first,x.policy@get,x.claim@get';
check('最後のページは、次に押す物', P(st(), ids, true) === `${head},x.trial@first` && P(st(), [], true) === `${head},x.quick@first` && P(st(), ids, false) === `${head},x.auto@first` && P(st({ pace: { Normal: 1 } }), ids, true) === 'x.trip@get,x.policy@get,x.claim@get');
// ---- 本物のゲーム ----
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright'));
const mon = { id: 'q0', baseId: 'Mocchi', name: 'もちまる', bondXp: 90000, rebirthCount: 40, levelCap: 400, createdAt: 1, statPoints: { hp: 1e6, atk: 1e5, def: 1e5, guts: 200 } };
const seeded = ({ raw = '{"v":1}', trip = null, notices = false } = {}) => {
  const seed = `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify([mon])}); put('mh_masu_migrated',true); put('mh_breeder_xp',50000000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',['masu:q0']); localStorage.setItem('${KEY}',decodeURIComponent('${encodeURIComponent(raw)}'));${trip ? `put('mh_expedition_v1',${JSON.stringify(trip)});` : ''}`;
  let code = src.replace("put('mh_gold', 1000);", seed).replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'").replace("if (sessionStorage.getItem('__qaSeeded')) return;", "window.__mhExpeditionPreview = true; new MutationObserver(() => { if (document.querySelector('[data-home-update-guide],[data-update-guide-bundle]')) window.__sawNotice = true; if (document.querySelector('[data-expedition-hint]') && window.__sawNotice) window.__hintAfterNotice = true; }).observe(document, { childList: true, subtree: true }); if (sessionStorage.getItem('__qaSeeded')) return;");
  // 起動の告知を1つだけ読んでいない人にする
  if (notices) code = code.replace('quiet.updateNoticeSeed()', "{ content: quiet.updateNoticeSeed().content.replace(/\\\\\"update_notice_[a-z0-9_]+\\\\\",?/g, '') }");
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports;
};
const PACED = { v: 1, pace: { Normal: 72000 }, pool: { Normal: { laps: 86, units: 100 } }, since: { ms: 7200000 } };
const has = (p, s) => p.evaluate((q) => !!document.querySelector(q), s), click = (p, s) => p.evaluate((q) => { const b = document.querySelector(q); if (!b || b.disabled) return false; b.click(); return true; }, s), saved = (p, k) => p.evaluate((q) => localStorage.getItem(q), k);
const wait = (p, s, ms = 20000) => p.waitForSelector(s, { timeout: ms }).then(() => true).catch(() => false);
const geometry = (p) => p.evaluate(() => { const w = document.querySelector('[data-quick-guide-panel]')?.getBoundingClientRect(), s = document.querySelector('[data-quick-guide-spot]')?.getBoundingClientRect(); if (!w || !s) return '窓か光らせる所が無い'; const over = Math.min(w.right, s.right) - Math.max(w.left, s.left) > 1 && Math.min(w.bottom, s.bottom) - Math.max(w.top, s.top) > 1; return w.top < 0 || w.left < 0 || w.right > innerWidth + 1 || w.bottom > innerHeight + 1 ? '窓が画面の外' : over ? '窓と重なる' : ''; });
const pages = async (p, name, want) => { // 3つの大きさで、全部のページを見る
  const bad = [], seen = [];
  for (let i = 0; i < want.length; i++) {
    for (const [w, h] of [[320, 568], [844, 390], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(650); const g = await geometry(p); if (g) bad.push(`${i + 1}枚目 ${w}×${h} ${g}`); }
    seen.push(await p.evaluate(() => `${document.querySelector('[data-quick-guide-page]')?.dataset.quickGuidePage}@${document.querySelector('.xpd')?.dataset.expedition}`));
    if (i < want.length - 1) { await click(p, '[data-quick-guide-next]'); await p.waitForTimeout(200); }
  }
  check(`${name}: ページと画面の順`, seen.join() === want.join(), seen.join()); check(`${name}: 光らせた所と窓が重ならず、画面に収まる(320・横・縦)`, !bad.length, bad.join(' / '));
};
const SCENES = {
  first: [{}, async (p) => {
    check('はじめて: NEWと吹き出しが出る', await wait(p, '[data-expedition-hint]') && await has(p, '[data-expedition-new]')); await click(p, '[data-expedition-hint]'); check('はじめて: 吹き出しを押すと、遠征と案内が開く', await wait(p, '[data-quick-guide-panel]', 8000));
    await pages(p, 'はじめて', ['x.trip@first', 'x.policy@get', 'x.claim@get', 'x.trial@first']); const pool = JSON.parse(await saved(p, 'mh_expedition_v1') || '{}').pool?.Normal?.laps || 0; check('はじめて: 見本の30周は保存されない', pool < 1, String(pool));
    await click(p, '[data-quick-guide-next]'); check('はじめて: 最後のボタンで、力だめしが始まる', await wait(p, '[data-expedition-trial]', 15000) && !(await has(p, '[data-quick-guide]')));
  }],
  skip: [{}, async (p) => {
    await wait(p, '[data-expedition-chip]'); await click(p, '[data-expedition-chip]'); await wait(p, '[data-quick-guide-later]', 8000); await click(p, '[data-quick-guide-later]'); await p.waitForTimeout(400); check('スキップ: 閉じて、力だめしの画面に残る', !(await has(p, '[data-quick-guide]')) && await has(p, '[data-expedition="first"]'));
    await p.evaluate(() => [...document.querySelectorAll('.xpd button')].find((b) => /ホームへ戻る/.test(b.textContent)).click()); await wait(p, '[data-expedition-chip]'); await p.waitForTimeout(3000); check('スキップ: 戻ると、NEWも吹き出しも無い', !(await has(p, '[data-expedition-new]')) && !(await has(p, '[data-expedition-hint]')));
    await click(p, '[data-expedition-chip]'); await wait(p, '[data-expedition="first"]', 8000); await p.waitForTimeout(900); check('スキップ: 2回目は自分から出ない', !(await has(p, '[data-quick-guide]'))); await click(p, '[data-expedition-help]'); check('スキップ: 「遊び方」で見返せる', await wait(p, '[data-quick-guide-page="x.trip"]', 4000));
  }],
  paced: [{ trip: PACED }, async (p) => { check('速さが決まっている人: NEWと吹き出しが出る', await wait(p, '[data-expedition-hint]') && await has(p, '[data-expedition-new]')); await click(p, '[data-expedition-chip]'); await wait(p, '[data-quick-guide-panel]', 8000); await pages(p, '速さが決まっている人', ['x.trip@get', 'x.policy@get', 'x.claim@get']); check('速さが決まっている人: 自分の数で見せる(見本にしない)', await p.evaluate(() => Number(document.querySelector('[data-expedition-laps]').dataset.expeditionLaps) >= 86)); }],
  used: [{ trip: { ...PACED, started: true, total: { trips: 2, laps: 100, ms: 9 } } }, async (p) => { await wait(p, '[data-expedition-chip]'); await p.waitForTimeout(3000); const home = !(await has(p, '[data-expedition-new]')) && !(await has(p, '[data-expedition-hint]')); await click(p, '[data-expedition-chip]'); await wait(p, '[data-expedition="get"]', 8000); await p.waitForTimeout(1200); check('使っている人: ホームにも遠征にも出ない', home && !(await has(p, '[data-quick-guide]'))); }],
  broken: [{ raw: '{"seen":tr' }, async (p) => { check('保存が壊れている: ホームは「まだ」と同じに出る', await wait(p, '[data-expedition-hint]')); await click(p, '[data-expedition-chip]'); check('保存が壊れている: 案内が出る', await wait(p, '[data-quick-guide-panel]', 8000)); await click(p, '[data-quick-guide-later]'); await p.waitForTimeout(800); let row = null; try { row = JSON.parse(await saved(p, KEY)); } catch { /* 下で NG */ } check('保存が壊れている: 正しい形に書き直される', !!row && row.v === 1 && row.seen === true && row.opened === true, JSON.stringify(row)); }],
  notice: [{ notices: true }, async (p) => {
    await wait(p, '[data-expedition-new]'); await p.waitForTimeout(3500); const row = JSON.parse(await saved(p, KEY));
    check('起動の告知が出た起動: 吹き出しは出さず、NEWだけ。吹き出しは次の起動に残す', await p.evaluate(() => window.__sawNotice === true && !window.__hintAfterNotice) && !(await has(p, '[data-expedition-hint]')) && await has(p, '[data-expedition-new]') && row.home !== true, JSON.stringify({ saw: await p.evaluate(() => window.__sawNotice === true), row }));
  }],
};
(async () => {
  const { chromium } = require('playwright'), list = Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)), server = await seeded().serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await Promise.all([0, 1, 2].map(async () => { while (list.length) { const [name, [opt, run]] = list.shift(); const { page, fatal } = await seeded(opt).boot(browser, false, undefined, 'Normal'); await run(page); check(`${name}: エラーが出ない`, fatal.length === 0, fatal.join(' / ')); await page.close(); } }));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
