#!/usr/bin/env node
// 無限回廊(週間ランキングあり)の演奏では、一時停止に「リスタート」が出ないことを、本物の画面で確かめる(2026-12-22 総点検666番・社長「無限回廊だけ出さない」)。
//
//   node tools/mode/rhythm-dungeon-endless-restart-browser-check.js [--ref 版]      (SHOT_DIR=<フォルダ> で止め絵)
//
// ・無限回廊: 一時停止は「再開」と「やめて帰還する」の2つ(縦・縦横ボタンで回した横)。帰還すると潜りは終わり、同じ階へは戻れない
// ・ふつうのダンジョン: いままでどおり「リスタート」が出る
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const ri = process.argv.indexOf('--ref'), REF = ri > 0 ? process.argv[ri + 1] : ''; let base = null; // --ref 版 … 前の版で動かす(直す前に落ちることの確かめ用)
const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
let failed = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) failed += 1; };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_monster_roster', ['Suezo', 'Golem', 'Mocchi']); localStorage.setItem('mh_rhythm_dungeon_preview_proto','1'); window.__mhSupabaseStubbed = true; })()`;
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: +(process.env.W||320), height: +(process.env.H||568) }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]), b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seed); await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage();
    const click = (q) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, q), text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close();
    
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-dungeon]').click()); await page.waitForSelector('[data-rhythm-dungeon="entry"]', { timeout: 10000 }); await close();
    const shot = async (n) => { const d = process.env.SHOT_DIR; if (d) { fs.mkdirSync(d, { recursive: true }); await page.screenshot({ path: path.join(d, `${n}.png`) }); } };
    const pauseButtons = () => page.evaluate(() => [...document.querySelectorAll('[data-rhythm-pause-actions] button')].map((b) => b.textContent.trim()));
    const dive = async (from) => {
      await page.waitForSelector(from); await click('[data-rhythm-dungeon-start]'); await page.waitForSelector('[data-rhythm-dungeon="map"]'); await page.waitForTimeout(400); await click('[data-rhythm-dungeon-dive]'); await page.waitForTimeout(600);
      if (await page.$('[data-rhythm-dungeon="choose"]')) { await click('[data-rhythm-dungeon-song]'); await page.waitForTimeout(200); await click('[data-rhythm-dungeon-choose]'); await page.waitForTimeout(500); }
      await page.evaluate(() => { const l = [...document.querySelectorAll('[data-rhythm-dungeon="reveal"] button')]; (l.find((x) => /始める|演奏|スタート|挑む|叩く/.test(x.textContent)) || l.pop()).click(); });
      await page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 500, null, { timeout: 40000 }); await click('[data-rhythm-pause]'); await page.waitForSelector('[data-rhythm-pause-exit]'); await page.waitForTimeout(300);
    };
    const leave = async () => { await click('[data-rhythm-pause-exit]'); await page.waitForTimeout(300); await text('^帰還する$'); await page.waitForSelector('[data-rhythm-dungeon="result"]', { timeout: 15000 }); };
    await dive('[data-rhythm-dungeon="entry"]'); const normal = await pauseButtons(); ok('ふつうのダンジョン: リスタートはいままでどおり出る', normal.includes('リスタート') && normal.length === 3, normal.join(' / ')); await leave();
    await text('ほかの難易度へ'); await page.waitForSelector('[data-rhythm-dungeon="entry"]'); await close(); await click('[data-rhythm-dungeon-course="endless"]'); await dive('[data-rhythm-dungeon="entry-endless"]');
    const tate = await pauseButtons(); ok('無限回廊(縦): リスタートが出ない', !tate.includes('リスタート') && tate.length === 2 && tate[0] === '再開', tate.join(' / ')); await shot('endless-pause-tate');
    await page.evaluate(() => document.querySelector('[data-rhythm-pause-orientation] button').click()); await page.waitForTimeout(900); await page.evaluate(() => { const e = [...document.querySelectorAll('button, div, p, span')].filter((x) => /タップで閉じる/.test(x.textContent)).pop(); if (e) e.click(); }); await page.waitForTimeout(500); const yoko = await pauseButtons(); ok('無限回廊(回した横): リスタートが出ない', !yoko.includes('リスタート') && yoko.length === 2, yoko.join(' / ')); await shot('endless-pause-yoko');
    if (process.env.REOPEN) { // 参考: 演奏中に閉じて開き直したときの様子(合否には入れない)
      const run = () => page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.load(); const r = RHYTHM_DUNGEON_STORE.get().run; return r && { course: r.course, floor: r.floor, life: r.life, next: r.next && r.next.songId }; });
      const a = await run(); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => typeof RHYTHM_DUNGEON_STORE !== 'undefined', null, { timeout: 60000 }); console.log('   開き直し', JSON.stringify(a), '→', JSON.stringify(await run()));
    } else { await leave(); ok('無限回廊: 帰還すると潜りが終わり、同じ階へ戻れない', await page.evaluate(() => !RHYTHM_DUNGEON_STORE.get().run)); }
  } catch (e) { ok('最後まで動かせた', false, String(e).split('\n')[0].slice(0, 200)); } finally { await browser.close(); }
  console.log(failed ? `\n${failed} 件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
