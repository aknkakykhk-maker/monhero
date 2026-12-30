#!/usr/bin/env node
// 始まりの画面・ビートクエストのお話・相棒を選ぶ画面の横向きボタン(社長 12/27・r1226-221)を、実際のブラウザで確かめる。
//   ・ボタンが画面の中にあり、44px 以上で、ほかのボタン・見出しと重ならない / 押しても次へ進まない
//   ・回しても、お話は同じ行のまま・選びかけの相棒はそのまま / もう一度押すと元の向きへ戻る
//   node tools/mode/beat-quest-turn-story-check.js [--sizes 390x844,320x568,844x390,568x320] [--out <止め絵のフォルダ>]
//   保存データは撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { passTitle } = require('../boot/pass-boot'), seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = argOf('--out', '') ? path.resolve(argOf('--out', '')) : ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const SIZES = argOf('--sizes', '390x844,320x568,844x390,568x320').split(',');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const INIT = () => {
  if (sessionStorage.getItem('mh_check_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1', 'mh_first_battle_done_v1', 'mh_masu_migrated']) put(k, true);
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); localStorage.setItem('mh_beat_quest_preview_proto', '1');
};
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const run = async (size) => {
    const [W, H] = size.split('x').map(Number), ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(INIT); for (const k of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[k]());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); window.__mhBeatQuestSkipOpening = false; });
    const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), until = async (f, n = 60) => { for (let i = 0; i < n; i++) { if (await ev(f)) return true; await wait(200); } return false; };
    const shot = async (n) => { if (OUT) await page.screenshot({ path: path.join(OUT, `${n}-${size}.jpg`), type: 'jpeg', quality: 85 }); };
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 20; i++) { if (!(await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }))) break; await wait(250); }
    await ev(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await wait(500); await ev(() => document.querySelector('[data-rhythm-mode-hub]').click());
    // root … 画面の根 / keep … 回しても変わらない物 / near … 重なってはいけない物
    const turn = async (say, root, keep, near) => {
      const look = () => ev(([root, near]) => { const R = document.querySelector(root), b = R && R.querySelector('[data-rhythm-orientation-toggle]'); if (!b) return null; const r = b.getBoundingClientRect(), hit = [];
        for (const e of R.querySelectorAll(near)) { if (e === b || e.contains(b) || b.contains(e) || e.getAttribute('aria-label') === '次へ') continue; const q = e.getBoundingClientRect(); if (q.width && q.height && Math.min(q.right, r.right) - Math.max(q.left, r.left) > 1 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 1) hit.push((e.innerText || e.className || e.tagName).slice(0, 14)); }
        const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, top: !!top && b.contains(top), hit, dir: b.getAttribute('data-orientation') }; }, [root, near]);
      const good = (v) => !!v && v.w >= 44 && v.h >= 44 && v.inside && v.top && !v.hit.length;
      const a = await look(), k0 = await ev(keep); check(`${size} ${say}: 横向きボタンが見えて押せる`, good(a), JSON.stringify(a)); await shot(`${say}-1`); if (!a) return;
      const press = async () => {
        const toggle = page.locator(`${root} [data-rhythm-orientation-toggle]`).first();
        const before = await toggle.getAttribute('data-orientation');
        await toggle.tap();
        // 本体の回転待ちだけで最大900ms。その後で表示を回す場合も、向きが変わってから案内を閉じる。
        await page.waitForFunction(({ root, before }) => {
          const button = document.querySelector(`${root} [data-rhythm-orientation-toggle]`);
          return button && !button.disabled && button.getAttribute('data-orientation') !== before;
        }, { root, before }, { timeout: 10000 });
        await ev(() => document.querySelector('[data-rhythm-orientation-note]')?.click());
        await wait(300);
      };
      await press(); const b = await look(), k1 = await ev(keep); await shot(`${say}-2`);
      check(`${size} ${say}: 回った画面でも見えて押せる`, good(b) && b.dir !== a.dir, JSON.stringify(b)); check(`${size} ${say}: 回しても続きのまま`, k0 === k1 && !!k0, `${k0} → ${k1}`);
      await press(); const c = await look(); check(`${size} ${say}: もう一度押すと元の向き・続きのまま`, good(c) && c.dir === a.dir && await ev(keep) === k0, JSON.stringify(c));
    };
    if (!(await until(() => !!document.querySelector('[data-beat-quest-opening-go]'), 90))) check(`${size} 題の画面が出る`, false);
    await wait(700); await turn('始まり', '[data-beat-quest-opening]', () => document.querySelector('[data-beat-quest-opening]')?.getAttribute('data-beat-quest-opening'), 'button,p,.bqtt-tag');
    await ev(() => document.querySelector('[data-beat-quest-opening-go]').click());
    for (const id of ['bq_ch1_ep1_parcel','bq_ch1_ep1_prologue']) {
      const active = () => ev((id) => !!document.querySelector('[data-event-story="' + id + '"]'), id);
      for (let i = 0; i < 40 && !(await active()); i++) await wait(250);
      check(size + ' ' + id + 'が開く', await active());
      for (let i = 0; i < 30 && await active(); i++) {
        await ev(() => { const e = document.querySelector('[data-event-story]'); const b = [...e.querySelectorAll('button')]; (b.find(x => /^(スキップ|スキップする|はい)$/.test(x.innerText.trim())) || b.pop() || e).click(); });
        await wait(300);
      }
      check(size + ' ' + id + 'を終える', !(await active()));
    }
    await until(() => !!document.querySelector('[data-beat-quest-opening="trip"]')); await wait(300);
    // 旅の絵の途中で回しても、旅の絵のまま続く(初めに戻らない・2回出ない)
    await turn('旅の絵', '[data-beat-quest-opening]', () => document.querySelector('[data-beat-quest-opening]')?.getAttribute('data-beat-quest-opening'), 'button,p'); await ev(() => document.querySelector('[data-beat-quest-opening-skip]')?.click()); await until(() => !!document.querySelector('[data-event-story]')); await wait(3600);
    const step = () => { const e = document.querySelector('[data-event-story]'); return e && `${e.getAttribute('data-event-story')}#${e.getAttribute('data-story-step')}`; };
    for (let i = 0; i < 3; i++) { await ev(() => [...document.querySelectorAll('[data-story-buttons] button')].pop()?.click()); await wait(500); }
    await turn('お話', '[data-event-story]', step, 'button,[data-story-banner],[data-story-guest-bubble],[data-story-guest]');
    await ev(() => [...document.querySelectorAll('[data-story-buttons] button')].find((b) => b.innerText.trim() === 'スキップ')?.click());
    for (let i = 0; i < 40 && !(await ev(() => !!document.querySelector('[data-beat-quest-starter]'))); i++) { await ev(() => { const b = [...document.querySelectorAll('[data-story-buttons] button')]; (b.find((x) => x.innerText.trim() === 'スキップ') || b.pop())?.click(); }); await wait(300); }
    await wait(700); await ev(() => document.querySelector('[data-beat-quest-starter-card="Tiger"]')?.click()); await wait(200);
    await turn('相棒選び', '[data-beat-quest-starter]', () => document.querySelector('[data-beat-quest-starter-card][aria-pressed="true"]')?.getAttribute('data-beat-quest-starter-card') || '', 'button,h2,p');
    check(`${size} 画面のエラーが無い`, !errors.length, errors[0] || ''); await ctx.close();
  };
  try { await Promise.all(SIZES.map((s) => run(s).catch((e) => check(`${s} 最後まで通る`, false, String(e.message).split('\n')[0])))); } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
