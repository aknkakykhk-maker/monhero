#!/usr/bin/env node
// 裏の周回を回しながら曲えらびに居る時、戦いの1手ごとに曲えらびを作り直していないかを、本物の画面で確かめる(2026-12-24 r1223-166)。
//
//   node tools/mode/rhythm-select-quiet-check.js
//
// 【なぜ要るか】
//   周回の値は App(MonsterHeroGame)が持っているので、戦いの1手ごとに App 全体が作り直しになる。曲えらび(部品が約3,000個)も毎回まるごと
//   作り直していて、曲から戻って周回が追いつく間は1秒に約31回だった。いまは値の props が同じなら作り直さない(58-screen-rhythm.jsx の RhythmSongSelectQuiet)。
// 【見る物】
//   ・App の作り直しの間、曲えらびはほとんど作り直されない  ・それでも帯の WAVE は進む
//   ・飛ばしている間に押しても、古い値で動かない(アシストを2回押すと、入 → 切 になる)・曲と難易度を選べる
//   ・周回の詳しい窓を開いている間は、これまでどおり作り直す(たまった報酬の数字が進む)
//   ・試聴の円盤の描き直しが1秒15回(毎コマに戻すと、画面全体を塗り直し続ける)
// Playwright が無い環境では SKIP。
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(0); } }
const { passTitle } = require('../boot/pass-boot'), { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', m4a: 'audio/mp4', mp3: 'audio/mpeg' };

(async () => {
  const server = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'Content-Type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const BASE = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    const sb = createFakeSupabase(); await context.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(BASE) || /^(data|blob):/.test(u)) return r.continue(); if (/supabase\.co/.test(u)) return sb.handle(r).catch(() => r.abort()); return r.abort(); });
    await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
    // App の作り直しの回数と、曲えらびの部品を作り直した回数を数える
    await page.addInitScript(() => {
      window.__n = { app: 0, select: 0 }; let real;
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), inject() { return 1; }, onCommitFiberRoot() { window.__n.app++; }, onCommitFiberUnmount() {}, onScheduleFiberRoot() {}, onPostCommitFiberRoot() {} };
      const patch = (v) => { if (!v || v.__counted || !v.createElement) return v; v.__counted = 1; const o = v.createElement; v.createElement = function (t, ...r) { if (t && t.name === 'RhythmSongSelect') window.__n.select++; return o.call(this, t, ...r); }; return v; };
      Object.defineProperty(window, 'React', { configurable: true, get() { return patch(real); }, set(v) { real = v; } });
      const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi');
      for (const k of ['mh_onboarded', 'mh_intro_done', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      put('mh_clears_Beginner', 3); for (const d of ['Beginner', 'Easy', 'Normal', 'Hard', 'Expert', 'Master', 'GrandMaster', 'Hell']) put('mh_quick_clears_' + d, 3);
      put('mh_auto_settings_v1', { strategy: 'random', allies: [0, 1, 2].map(() => ({ rosterEntry: null, slot: null })), breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'Suezo', distance: 2, difficulty: 'Normal', autoStart: true } });
    });
    const wait = (ms) => page.waitForTimeout(ms), has = (q) => page.evaluate((s) => !!document.querySelector(s), q), until = async (q, ms = 40000) => { const t = Date.now(); while (!(await has(q))) { if (Date.now() - t > ms) throw new Error('出ない ' + q); await wait(200); } };
    const press = (re) => page.evaluate((s) => { const x = [...document.querySelectorAll('button,[role=button]')].filter((e) => e.getClientRects().length && !e.disabled).find((e) => new RegExp(s).test((e.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, re), close = async (n = 12) => { for (let i = 0; i < n; i++) { if (!(await press('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる|わかった)$'))) break; await wait(300); } };
    await page.addInitScript(require('../boot/quiet-boot-seed').expeditionOffSeed()); // 遠征が入る前の、裏で回る作りを見る
    await page.goto(BASE + '/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => document.body?.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true }); await passTitle(page, { timeout: 60000 });
    await until('[data-home-fac="rhythm"]', 60000); await wait(2000); await close(); await until('[data-quick-anywhere]', 40000);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await until('[data-rhythm-mode-solo]'); await wait(1200); await close();
    for (let i = 0; i < 4 && !(await has('[data-rhythm-song-row]')); i++) { await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]')?.click()); await wait(1500); } await until('[data-rhythm-song-row]'); await wait(1500); await close();
    const band = () => page.evaluate(() => (document.querySelector('[data-quick-run-band]')?.innerText || '').replace(/\s+/g, ' ').trim()), zero = () => page.evaluate(() => { window.__n.app = window.__n.select = 0; }), read = () => page.evaluate(() => ({ ...window.__n }));
    check('周回を回しながら、曲えらびに居る', /WAVE \d+\/10/.test(await band()), await band());
    await zero(); const b0 = await band(); await wait(10000); const n = await read();
    check('10秒の間に、App は何度も作り直されている(周回が進んでいる)', n.app >= 20, `${n.app}回`);
    check('その間、曲えらびはほとんど作り直されない', n.select <= 12 && n.select * 4 <= n.app, `曲えらび ${n.select}回 / App ${n.app}回`);
    let b1 = b0; for (let i = 0; i < 40 && b1 === b0; i++) { await wait(1000); b1 = await band(); } check('それでも、帯の WAVE は進む', b1 !== b0, `${b0} → ${b1}`);
    // 試聴の円盤。速さは16秒で1周のまま、描き直しは1秒15回。linear だと、小さな円盤1つのために画面を毎秒60回塗り直し続ける(r1223-286 社長の選択)
    for (let i = 0; i < 60 && !(await has('[data-rbt-listen="1"]')); i++) await wait(500);
    const disc = await page.evaluate(() => { const a = document.getAnimations().find((x) => x.animationName === 'rfbTurn'); return a ? { ms: a.effect.getTiming().duration, easing: [...new Set(a.effect.getKeyframes().map((k) => k.easing))].join('/'), state: a.playState } : null; });
    check('試聴の円盤は、16秒で1周・描き直しは1秒15回', !!disc && disc.ms === 16000 && /^steps\(240(, end)?\)$/.test(disc.easing) && disc.state === 'running', JSON.stringify(disc));
    // 飛ばしている間に押しても、古い値で動かない
    const assist = () => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('mh_rhythm_settings_v1') || '{}').assistMode === true; } catch { return null; } }), tapAssist = () => page.evaluate(() => { const e = document.querySelector('[data-rhythm-quick-toggle="assistMode"],[data-rhythm-assist-toggle]') || [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length).find((x) => /アシスト/.test((x.getAttribute('aria-label') || '') + (x.innerText || ''))); if (!e) return false; e.click(); return true; });
    const a0 = await assist(), hit = await tapAssist(); await wait(1500); const a1 = await assist(); await tapAssist(); await wait(1500); const a2 = await assist();
    check('アシストを2回押すと、入 → 切 になる(古い値で動かない)', hit && a1 === !a0 && a2 === a0, `${a0} → ${a1} → ${a2}`);
    const pick = await page.evaluate(async () => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((e) => e.getClientRects().length && !/ビートP|買う|🔒/.test(e.innerText)), r = rows.find((e) => e.getAttribute('aria-pressed') !== 'true' && e.getAttribute('aria-selected') !== 'true') || rows[1]; if (!r) return null; const id = r.getAttribute('data-rhythm-song-row'); r.click(); await new Promise((x) => setTimeout(x, 900)); const d = document.querySelector('[data-rhythm-difficulty="NORMAL"]'); if (d) d.click(); await new Promise((x) => setTimeout(x, 700)); return { id, on: document.querySelector(`[data-rhythm-song-row="${id}"]`)?.outerHTML.slice(0, 400).includes('true'), diff: document.querySelector('[data-rhythm-difficulty="NORMAL"]')?.getAttribute('aria-pressed') }; });
    check('曲と難易度を選べる', !!pick && pick.diff === 'true', JSON.stringify(pick));
    // 詳しい窓を開いている間は、これまでどおり作り直す
    await page.evaluate(() => document.querySelector('[data-quick-run-band]')?.click()); await wait(700); await zero(); await wait(5000); const o = await read(); check('周回の詳しい窓を開いている間は、これまでどおり作り直す', o.select >= Math.floor(o.app * .5) && o.app > 5, `曲えらび ${o.select}回 / App ${o.app}回`);
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} 件 NG` : 'すべて OK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 測れなかった', String(e && e.message || e).split('\n')[0]); process.exit(1); });
