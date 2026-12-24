#!/usr/bin/env node
// フレンド・図鑑・ランキングにも下のタブを出したときの確かめ(社長 r1223-514)。本物の画面で見る。
//   node tools/ui/tabbed-friends-dex-rank-check.js          … 4つの大きさ(縦390・縦320・背の低い縦・横844)
//   SHOT_DIR=<フォルダ> SHOT_NAME=before CHECK_ROOT=<前の版> SHOT_ONLY=1 … 止め絵だけ残す(前の版にも使える)
//   ・タブが端末の下の帯にかからない / 一覧のいちばん下の行がタブに隠れない
//   ・詳細などの窓を開いている間、タブが窓の上に出ない / 「戻る」の行き先は前と同じ
//   ・通信中に別のタブへ移っても、実行時エラーが出ない / 移った先が合っている
// run-checks-timeout: 240
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const { passTitle } = require('../boot/pass-boot');
const seeds = require('../boot/quiet-boot-seed');
const { createFakeFriendsServer } = require('../friends/fake-friends-server');
const ROOT = path.resolve(process.env.CHECK_ROOT || path.join(__dirname, '..', '..')), SHOT_DIR = process.env.SHOT_DIR || '', NAME = process.env.SHOT_NAME || 'after', SHOT_ONLY = !!process.env.SHOT_ONLY;
const NAV = '[data-home-refresh-nav]';
let failed = 0;
const check = (name, ok, detail = '') => { if (SHOT_ONLY) return; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
// [幅, 高さ, 上の帯, 下の帯, 横の帯, 呼び名]
const SIZES = [[390, 844, 47, 34, 0, '縦390'], [320, 568, 0, 0, 0, '縦320'], [375, 600, 20, 0, 0, '背の低い縦'], [844, 390, 0, 21, 47, '横844']];

const rankRows = (url) => {
  const u = decodeURIComponent(url), m = u.match(/difficulty=(?:in\.\("|eq\.)([^",&)]+)/);
  if (!/\/rankings\?/.test(u) || !m || Number((u.match(/offset=(\d+)/) || [])[1] || 0) > 0) return [];
  return Array.from({ length: 24 }, (_, i) => ({ user_name: `モンヒロくん${i + 1}`, score: 1000000 - i * 13579, level: 60 - i, icon: null, difficulty: m[1], hero: 'Mocchi', party: null, created_at: '2026-12-06T00:00:00Z' }));
};
const fakeFriends = () => {
  const f = createFakeFriendsServer();
  for (let i = 1; i <= 12; i++) {
    const id = `other-${i}`, code = `AAAA22${String(i).padStart(2, '0').replace(/0/g, 'Z').replace(/1/g, 'Y')}`;
    f.db.friend_codes.push({ breeder_id: id, friend_code: code, created_at: f.tick() });
    f.db.friend_links.push({ requester_id: id, target_id: 'self-user', status: 'accepted', blocked_by: null, created_at: f.tick(), updated_at: f.tick() });
    f.db.friend_profiles.push({ breeder_id: id, place: 'rhythm', started_on: '2026-09-01', play_seconds: 18000, best_bond: 20, best_bond_mon: 'Mocchi', best_power: 12345, best_power_mon: 'Pixie', favorite: { monsterId: 'Mocchi', name: 'モッチー', bondLevel: 20, power: 9876, detail: { v: 6, n: 'Mocchi' } }, updated_at: f.tick() });
    f.db.breeder_profiles.push({ breeder_id: id, user_name: `モンヒロくん${i}`, icon: null, profile_frame: null, updated_at: new Date().toISOString() });
  }
  return f;
};

async function run(browser, port, [w, h, top, safe, side, label]) {
  const LAND = w > h, LOOK = SHOT_ONLY || LAND; // 横画面にはタブを出さない(社長 r1223-526)ので、出ていない事だけを見る
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT_DIR ? 2 : 1, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [], fake = fakeFriends(); let slow = 0;
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => u.hostname !== 'localhost', async (r) => {
    const q = r.request(), url = q.url(); if (!/supabase\.co/.test(url)) return r.abort(); // 外へは1つもつながない
    const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: head });
    if (slow) await new Promise((ok) => setTimeout(ok, slow));
    const fr = /\/rest\/v1\/(friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /breeder_id=in\./.test(url));
    const out = fr ? fake.handle(url, q.method(), q.postData()) : { status: 200, body: q.method() === 'GET' ? rankRows(url) : [] };
    return r.fulfill({ status: out.status, contentType: 'application/json', headers: head, body: out.body === undefined ? '' : JSON.stringify(out.body) }).catch(() => {});
  });
  await page.addInitScript((b) => {
    window.__mhSupabaseStubbed = true;
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_breeder_id_v1', 'self-user'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_intro_done', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_rhythm_tutorial_seen_v1', true);
    const set = () => { const e = document.documentElement; if (e) Object.entries(b).forEach(([k, v]) => e.style.setProperty(`--mh-safe-${k}`, `${v}px`)); };
    set(); document.addEventListener('DOMContentLoaded', () => { set(); const st = document.createElement('style'); st.textContent = `body{padding-top:${b.top}px!important;padding-bottom:${b.bottom}px!important}`; document.head.appendChild(st); }); // 本物の body は env() で余白を取る
  }, { top, bottom: safe, left: side, right: side });
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const shot = async (n) => {
    if (!SHOT_DIR) return;
    await page.evaluate((s) => { const d = document.createElement('div'); d.id = 'chk-band'; d.style.cssText = `position:fixed;left:35%;right:35%;bottom:7px;height:5px;border-radius:3px;background:${s ? '#fff' : 'transparent'};z-index:999999;pointer-events:none`; document.body.appendChild(d); }, safe);
    await page.screenshot({ path: path.join(SHOT_DIR, `${NAME}-${n}-${w}x${h}.jpg`), type: 'jpeg', quality: 82 });
    await page.evaluate(() => document.getElementById('chk-band').remove());
  };
  const tap = async (q) => { const l = (typeof q === 'string' ? page.locator(q) : q).first(); await l.waitFor({ timeout: 12000 }); await l.evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.click(); }); await page.waitForTimeout(500); };
  const btn = (name) => page.getByRole('button', { name });
  const go = async (id, wait) => { await tap(`[data-home-refresh-destination="${id}"]`); await page.locator(wait).first().waitFor({ timeout: 12000 }); };
  const HOME = 'main.mh-home-scene';
  // タブの位置と、一覧を最後まで送ったときのいちばん下の行
  const none = async (name) => { if (LAND) check(`${label}: ${name}に下のタブを出さない`, await page.evaluate((q) => [...document.querySelectorAll(q)].every((e) => !e.getClientRects().length), NAV)); };
  const fit = async (name, last, frame) => {
    if (LAND) return none(name);
    const m = await page.evaluate(([nav, q, s, f]) => {
      const n = document.querySelector(nav); if (!n) return { why: 'タブが無い' };
      const r = n.getBoundingClientRect(), rows = [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length), e = rows[rows.length - 1]; if (!e) return { why: '行が無い' };
      e.scrollIntoView({ block: 'end' }); for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) p.scrollTop = 1e6;
      const b = e.getBoundingClientRect(), list = document.querySelector(f), box = list ? list.getBoundingClientRect() : b, x = b.left + b.width / 2, t = document.elementFromPoint(x, b.bottom - 4);
      const nr = [...n.querySelectorAll('button')].every((k) => { const c = k.getBoundingClientRect(), z = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return z && k.contains(z) && c.height >= 44 && c.bottom <= innerHeight - s + 1; });
      return { ok: b.bottom <= r.top + 1 && !!t && e.contains(t) && nr && r.width >= innerWidth - 100, row: Math.round(b.bottom), nav: [Math.round(r.top), Math.round(r.bottom)], w: Math.round(r.width), hit: !!t && e.contains(t), press: nr, list: Math.round(box.height) };
    }, [NAV, last, safe, frame || last]);
    check(`${label}: ${name} いちばん下の行がタブに隠れず、タブも押せる`, !!m.ok, JSON.stringify(m));
  };
  // 窓が開いている間、画面の下の端にタブが出ていない
  const covered = async (name, q) => {
    const m = await page.evaluate(([nav, box]) => { const n = document.querySelector(nav), d = document.querySelector(box); if (!d) return { ok: false, why: '窓が無い' };
      if (!n) return { ok: true }; const bad = [...n.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && n.contains(t); });
      const cut = [...d.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); if (!r.width) return false; b.scrollIntoView({ block: 'nearest' }); const c = b.getBoundingClientRect(), t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !t || !(b.contains(t) || t.contains(b)); }).map((b) => b.innerText.slice(0, 12));
      return { ok: !bad.length && !cut.length, over: bad.length, cut: cut.slice(0, 4) }; }, [NAV, q]);
    check(`${label}: ${name} の上にタブが出ず、窓のボタンが押せる`, m.ok, JSON.stringify(m));
  };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.locator('[data-home-refresh-destination="manage"]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1000);
    for (let i = 0; i < 8; i++) { const b = btn(/受け取る|^閉じる$|(?:始|はじ)める|^OK$/).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }

    // ---- 図鑑 ----
    const openDex = async () => { await go('manage', '[data-mb-entry]'); await tap(btn(/^モンスター図鑑/)); await page.locator('[data-dex-list]').waitFor({ timeout: 10000 }); await page.waitForTimeout(500); };
    await openDex(); await shot('dex'); await fit('図鑑の一覧', '[data-dex-entry]', '[data-dex-list]'); await shot('dex-end');
    await tap('[data-dex-entry][data-dex-entry-status="owned"]'); await page.waitForTimeout(500); await shot('dex-detail'); await none('図鑑の詳細');
    if (!LOOK) {
      // 「能力」を押すと1行目が見えて、最後の行まで送れる(低い画面では札を丸ごと送る)
      await tap(page.locator('.mhrc-dexcard button').filter({ hasText: /^能力$/ })); const row = async (first) => page.evaluate((f) => { const c = document.querySelector('.mhrc-dexcard'), rows = [...document.querySelectorAll('[data-dex-tab-stats]>div')], e = f ? rows[0] : rows[rows.length - 1];
        if (!f) for (let p = e.parentElement; p && p !== c.parentElement; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) p.scrollTop = 1e6;
        const r = e.getBoundingClientRect(), k = c.getBoundingClientRect(), t = document.elementFromPoint(r.left + 8, r.top + r.height / 2); return { ok: r.top >= k.top && r.bottom <= k.bottom + 1 && !!t && e.contains(t), row: [Math.round(r.top), Math.round(r.bottom)], card: [Math.round(k.top), Math.round(k.bottom)] }; }, first);
      let m = await row(true); check(`${label}: 図鑑の「能力」を押すと中身の1行目が見える`, m.ok, JSON.stringify(m)); await shot('dex-stats');
      m = await row(false); check(`${label}: 図鑑の「能力」を最後まで読める`, m.ok, JSON.stringify(m));
      check(`${label}: 「🔄横」で回している間は、下のタブを出さない`, await page.evaluate((q) => { const e = document.querySelector('.mh-app'), v = e.dataset.mhViewRotation; e.dataset.mhViewRotation = 'true'; const off = !document.querySelector(q).getClientRects().length; e.dataset.mhViewRotation = v; return off && !!document.querySelector(q).getClientRects().length; }, NAV));
      await tap('[data-dex-color-open]'); await page.waitForTimeout(300); await shot('dex-color'); await covered('図鑑の色の窓', '[data-dex-color-sheet]');
      await tap(page.locator('[data-dex-color-sheet] button').filter({ hasText: /^閉じる$/ }));
      await tap(btn(/染めてみる/)); await page.locator('[data-dex-try-dye]').waitFor({ timeout: 5000 }); await shot('dex-dye'); await covered('図鑑の「染めてみる」', '[data-dex-try-dye]');
      const cus = page.locator('[data-dex-try-dye] button').filter({ hasText: /カスタム|自由|好きな色/ });
      if (await cus.count()) { await tap(cus); const up = await page.evaluate(() => { const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!t && !t.closest('[data-dex-try-dye]'); }); await shot('dex-custom'); check(`${label}: 色を自分で作る窓が「染めてみる」の上に出る`, up); }
      else check(`${label}: 色を自分で作るボタンがある`, false);
      // 詳細から別のタブへ移り、もう1度図鑑を開くと、窓は残らず一覧の頭から
      await page.evaluate(() => document.querySelector('[data-home-refresh-destination="temple"]').click()); await page.waitForTimeout(900);
      check(`${label}: 図鑑の詳細から神殿へ移れる(窓も残らない)`, await page.evaluate(() => !document.querySelector('[data-dex-try-dye]') && document.querySelector('[data-home-refresh-destination="temple"]')?.getAttribute('aria-current') === 'page'));
      await openDex(); check(`${label}: 図鑑は一覧の頭から出る`, await page.evaluate(() => document.querySelector('[data-dex-list]').scrollTop === 0));
      await page.locator('[data-mh-screen] button').filter({ hasText: /M\/B管理/ }).first().click(); await page.locator('[data-mb-entry]').waitFor({ timeout: 6000 }); check(`${label}: 図鑑の「戻る」は M/B管理`, true);
      await go('home', HOME);
    } else { await page.reload(); await boot2(); }
    async function boot2() { await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.locator('[data-home-refresh-destination="manage"]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); }

    // ---- フレンド ----
    const openFriends = async (wait = true) => { await tap(btn('プロフィールを開く')); await tap(btn(/^フレンド/)); await page.locator('[data-friends-phase]').first().waitFor({ timeout: 10000 }); if (wait) { await page.locator('[data-friend-row]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(500); } };
    await openFriends(); await shot('friends'); await fit('フレンドの一覧', '[data-friend-row]', '[data-friends-phase]'); await shot('friends-end');
    await tap('[data-friend-row]'); await page.locator('[data-friends-profile]').waitFor({ timeout: 6000 }); await page.waitForTimeout(500); await shot('friend-profile'); await none('フレンドのプロフィール');
    if (!LOOK) {
      await fit('フレンドのプロフィール', '[data-friends-profile] button', '[data-friends-profile]');
      await tap(btn('フレンドを解除')); await page.locator('[data-confirm-sheet]').waitFor({ timeout: 5000 }); await covered('フレンド解除の確認', '.mh-mframe'); await shot('friend-confirm');
      await tap(page.locator('.mh-mframe button').filter({ hasText: 'キャンセル' }));
      await page.locator('[data-friends-profile] button').filter({ hasText: /一覧へ戻る/ }).first().click(); await page.locator('[data-friend-row]').first().waitFor({ timeout: 6000 });
      await page.locator('[data-friends-phase] button').filter({ hasText: /プロフィールへ戻る/ }).first().click(); await page.locator('[data-friends-phase]').waitFor({ state: 'detached', timeout: 6000 }); check(`${label}: フレンドの「戻る」はプロフィール`, true);
      await go('home', HOME);
      slow = 1500; await openFriends(false); await go('market', '[data-home-refresh-destination="market"][aria-current=page]'); await page.waitForTimeout(2200); slow = 0;
      check(`${label}: フレンドの通信中に移っても、移った先のまま`, await page.evaluate(() => !document.querySelector('[data-friends-phase]') && !!document.querySelector('[data-home-refresh-destination="market"][aria-current=page]')));
      await go('home', HOME);
    } else { await page.reload(); await boot2(); }

    // ---- バトルのランキング(ブリーダーLv など) ----
    const openSys = async () => { await tap(btn(/モンヒロバトル/)); await tap('[data-battle-system-ranking]'); await page.locator('[data-battle-system-rank]').waitFor({ timeout: 8000 }); };
    await openSys(); await page.waitForTimeout(1200); await shot('rank'); await none('ランキング'); 
    if (!LOOK) {
      await fit('ランキング', '[data-battle-system-rank] > p', '[data-battle-system-rank]');
      await tap(btn('戻る')); check(`${label}: ランキングの「戻る」はバトルの入口`, await page.locator('[data-battle-system-ranking]').count() === 1);
      slow = 1500; await tap('[data-battle-system-ranking]'); await go('manage', '[data-mb-entry]'); await page.waitForTimeout(2200); slow = 0; check(`${label}: 読み込み中に M/B管理へ移っても、移った先のまま`, await page.locator('[data-mb-entry]').count() === 1);
      await go('home', HOME); await tap(btn(/モンヒロバトル/)); check(`${label}: バトルを開き直すと、ランキングでなく入口が出る`, await page.locator('[data-battle-system-ranking]').count() === 1);
    } else { await tap(btn('戻る')); }
    // ---- モードごとのランキング ----
    await tap('[data-battle-system]'); await tap('[data-mode-ranking-link]'); await page.waitForTimeout(1500); await shot('mode-rank'); await none('モードのランキング');
    if (!LOOK) {
      check(`${label}: モードのランキングにタブが出る`, await page.locator(NAV).count() === 1);
      const m = await page.evaluate((nav) => { const n = document.querySelector(nav).getBoundingClientRect(), s = document.querySelector('.mhbs-screen').getBoundingClientRect(); const sc = [...document.querySelectorAll('.mhbs-screen *')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 0).map((e) => { e.scrollTop = 1e6; return Math.round(e.clientHeight); }); return { ok: s.bottom <= n.top + 1 && sc.some((x) => x > 60), sc }; }, NAV);
      check(`${label}: モードのランキングの一覧が送れて、タブの上で終わる`, m.ok, JSON.stringify(m)); await shot('mode-rank-end');
      await go('home', HOME);
      // ---- モンヒロビートの全国ランキング ----
    }
    if (LOOK) { await page.reload(); await boot2(); }
    await tap(btn(/モンヒロビート/)); await page.waitForTimeout(900);
    await tap(page.locator('[data-rhythm-mode-solo],[data-rhythm-mode="solo"]').or(btn(/ソロ|ひとりで/))); await page.waitForTimeout(1500);
    const rb = page.locator('[data-rhythm-demo-ranking]'); if (!(await rb.count())) await tap('[data-rhythm-song-card],[data-rhythm-song-id]');
    await tap(rb); await page.locator('[data-rhythm-ranking]').waitFor({ timeout: 8000 }); await page.waitForTimeout(1500); await shot('beat-rank'); await none('ビートのランキング');
    if (!LOOK) {
      await fit('モンヒロビートの全国ランキング', '[data-rhythm-ranking-list]>li', '[data-rhythm-ranking-scroll]'); await shot('beat-rank-end');
      await tap(page.locator('[data-rhythm-ranking] header button[aria-label="戻る"]')); check(`${label}: ビートのランキングの「戻る」は曲えらび`, await page.locator('[data-rhythm-ranking]').count() === 0 && await page.locator('[data-rhythm-demo-ranking]').count() > 0);
      slow = 1500; await tap('[data-rhythm-demo-ranking]'); await go('home', HOME); await page.waitForTimeout(2200); slow = 0;
      check(`${label}: ビートの読み込み中にホームへ移っても、移った先のまま`, await page.locator(HOME).count() === 1 && await page.locator('[data-rhythm-ranking]').count() === 0);
    }
    check(`${label}: 実行時エラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) { await shot('stop').catch(() => {}); if (SHOT_ONLY) console.log(label, String(e).slice(0, 300)); check(`${label}: 最後まで回れた`, false, String(e).slice(0, 400)); }
  await ctx.close();
}
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const only = (process.env.ONLY || '').split(',').filter(Boolean), queue = SIZES.filter((s) => !only.length || only.includes(String(s[0]))), port = server.address().port;
  await Promise.all([0, 1].map(async () => { while (queue.length) await run(browser, port, queue.shift()); }));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed} 件` : 'すべて OK'); process.exit(failed ? 1 : 0);
})();
