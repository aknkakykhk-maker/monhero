#!/usr/bin/env node
// モンヒロ事件簿の常設化と、クリスマス特別編が過去イベントから読めることを、時計を進めた本物の画面で確かめる(2026-12-22 社長)。
//   node tools/novel/casebook-permanent-browser-check.js      SHOT_DIR=<フォルダ> で止め絵を残す / ONLY=after-mid で1通りだけ
//   時刻: 終わりの直前 12/31 3:50 / 直後 4:05 / 年明け 1/5 12:00 × 人: まだ開いていない / 読みかけ / 読み終わり
//   HOME_REFRESH=1 … 刷新した新しいホーム(公開の印は切)で見る。公開の印が入っていれば、付けなくても新しいホームで見る。看板は期間中もいつもある(tools/ui/home-refresh-casebook-check.js が入れる)
//   ・直前は今までどおりイベントの札だけ。直後と年明けは、HOME の帯の場所とメニューから事件簿へ入れる
//   ・一覧 → 事件のページ → 読む画面が開き、読みかけは続きから。戻ると保存が変わっていない・ビートPとギフトが増えない
//   ・終わったあとは全国ランキングへ送らない・順位は見られる / 特別編は回想から開けて、しおりが残る
// run-checks-timeout: 420
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const REFRESH = process.env.HOME_REFRESH === '1' || require('../boot/boot-door-flag').readFlag(ROOT), ENTRY = REFRESH ? '[data-hr-case]' : '[data-home-casebook]';
const PORT = Number(process.env.PORT) || (process.env.HOME_REFRESH === '1' ? 9189 : 9187), SHOT = process.env.SHOT_DIR || '', ONLY = process.env.ONLY || '';
let failed = 0; const check = (n, ok, d = '') => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; return ok; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
// 本物の台本から、読みかけ(第3章の頭)と読み終わり(真の結末)の保存を作る
const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const box = vm.createContext({}); vm.runInContext(`${P('79-xmas-novel-engine.jsx')}\n${P('79-xmas-novel-script.jsx')}\nthis.E={S:XMAS_NOVEL_SCRIPT,N:xmasNovelNormalize,K:xmasNovelKeyOf,set:xmasNovelCaseSet};`, box);
const { S, N, K, set } = box.E;
const c3 = S.scenes.find((s) => s.chapter === 'C3' && !s.ending && !s.jumpOnly), first = S.scenes[0];
const readOf = (sc) => (sc.rows || []).filter((r) => r.id).slice(0, 3).map((r) => `${sc.id}:${r.id}`);
const mid = JSON.parse(JSON.stringify(N({ cur: { scene: c3.id, idx: 1, flags: {}, clues: [], ans: {}, panel: {} }, read: [...readOf(first), ...readOf(c3)] }, S)));
const done = JSON.parse(JSON.stringify(N({ cur: null, read: [...readOf(first), ...readOf(c3)], endings: ['END-G'], endAt: { 'END-G': '2026-12-20T12:00:00.000Z' } }, S)));
const PEOPLE = { none: { name: 'まだ開いていない人', state: 'まだ読んでいません' }, mid: { name: '読みかけの人', save: mid, special: { last: 4, chapter: 4, line: 12, thoughts: true }, state: '読みかけ' }, done: { name: '読み終わった人', save: done, special: { last: 13, chapter: 13, line: 0, thoughts: true }, state: '読み終えました' } };
const TIMES = { before: { name: '12/31 3:50', iso: '2026-12-31T03:50:00+09:00' }, after: { name: '12/31 4:05', iso: '2026-12-31T04:05:00+09:00', ended: true }, year: { name: '1/5 12:00', iso: '2027-01-05T12:00:00+09:00', ended: true } };
const clock = (iso) => `(()=>{const RD=Date,off=RD.parse(${JSON.stringify(iso)})-RD.now();class D extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}D.parse=RD.parse;D.UTC=RD.UTC;window.Date=D})()`;
const KEYS = ['mh_xmas_novel_v1', 'mh_xmas_novel_runs_v1', 'mh_xmas_novel_route_v1', 'mh_xmas_special_2026_v1', 'mh_rhythm_event_points_v1', 'mh_gifts', 'mh_gold'];

async function one(browser, tk, pk, [W, H]) {
  const t = TIMES[tk], p = PEOPLE[pk], T = `[${t.name}・${p.name}・${W}×${H}] `, id = `${tk}-${pk}-${W}x${H}`;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 }), page = await ctx.newPage();
  const errors = [], sent = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/supabase\.co|functions\/v1/, (r) => { if (/xmas_novel_rank_submit/.test(r.request().url())) { sent.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":false,"reason":"closed"}' }); } return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  await page.addInitScript(clock(t.iso));
  if (REFRESH) await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
  await page.addInitScript(({ p }) => {
    window.__mhSupabaseStubbed = true; // にせの Supabase が受ける(本番へは出ない)
    if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_gold', 5000); put('mh_rhythm_event_points_v1', 1200);
    for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
    put('mh_inherited_unique_level_compensation_pending_v1', false);
    if (p.save) put('mh_xmas_novel_v1', p.save); if (p.special) put('mh_xmas_special_2026_v1', p.special);
  }, { p });
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const shot = async (n) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOT, `${id}-${n}.png`) }); } };
  const snap = () => page.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)])), KEYS);
  try {
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.locator('.mh-home-player').waitFor({ timeout: 30000 });
    for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(300); }
    await page.waitForTimeout(700); await shot('home');
    const has = (sel) => page.locator(sel).count().then((n) => n > 0);
    if (REFRESH) check(`${T}新しいホームで、事件簿の看板がいつもある・イベントの札は${t.ended ? '出ない' : '出る'}`, await has('.mh-home-refresh') && await has(ENTRY) && (await has('[data-home-xmas-entry]')) === !t.ended);
    else check(`${T}イベントの札は${t.ended ? '出ない' : '出る'}・事件簿の入口は${t.ended ? '出る' : 'まだ出ない'}`, (await has('[data-home-xmas-entry]')) === !t.ended && (await has('[data-home-casebook]')) === !!t.ended && (await has('[data-home-menu-casebook]')) === !!t.ended);
    check(`${T}ボスとボーナスは${t.ended ? '終わっている' : '続いている'}`, (await page.evaluate(() => [xmasNovelPlayableAt(Date.now()), RELEASE_FLAGS.xmasBattleBonus, RELEASE_FLAGS.cardXmasBonus].every(Boolean))) === !t.ended && (await has('[data-home-raid-jack]')) === !t.ended);
    const start = await snap();
    if (t.ended) {
      await page.locator(ENTRY).click(); await page.locator('[data-casebook="list"] [data-casebook-case]').waitFor({ timeout: 8000 });
      await page.waitForTimeout(500); await shot('list');
      const txt = await page.locator('[data-casebook-case="xmas_2026"]').innerText();
      check(`${T}一覧に1件目が並び、「${p.state}」と出る`, txt.includes(p.state) && txt.includes('事件 01'), txt.replace(/\s+/g, ' '));
      await page.locator('[data-casebook-case="xmas_2026"]').click(); await page.locator('[data-casebook-open]').waitFor(); await page.waitForTimeout(400); await shot('file');
      // 読みかけの人は「続きを読む」がすぐ続きの場面から始まる(casebook-pages-browser-check.js が見る)。ここでは「表紙を開く」から起動画面を見る
      check(`${T}「表紙を開く」は、読みかけの人だけに出る`, await has('[data-casebook-cover]') === (pk === 'mid'));
      await page.locator(pk === 'mid' ? '[data-casebook-cover]' : '[data-casebook-open]').click();
    } else {
      await page.locator('[data-home-xmas-entry]').first().click(); await page.locator('[data-xmas-novel-open]').click({ timeout: 10000 });
    }
    check(`${T}事件簿が開く`, await page.locator('[data-xmas-novel-host]').waitFor({ state: 'attached', timeout: 10000 }).then(() => true, () => false));
    await page.waitForTimeout(2500); await shot('novel');
    const novel = await page.locator('[data-xmas-novel-host]').innerText();
    check(`${T}${pk === 'mid' ? '「つづきから」が出る' : '起動画面が出る'}`, pk === 'mid' ? /つづき|続き/.test(novel) : /事件簿/.test(novel.replace(/\u200b/g, '')), novel.replace(/\s+/g, ' ').slice(0, 160));
    if (t.ended && pk === 'done') {
      // ためた出来事が残っていても、終わったあとは送らない。順位の画面の言葉も終わった形になる
      const r = await page.evaluate(async () => { xmasNovelRankNote({ k: 'end', id: 'END-G' }); await new Promise((x) => setTimeout(x, 1200)); return { flush: await xmasNovelRankFlush(XMAS_NOVEL_SCRIPT), pending: (await xmasNovelRankLoad()).pending.length }; });
      // 終わりから1日のあいだは送ってみて、サーバに断られる(時計が進んだ端末のため)。そのあとは送りもためもしない
      check(`${T}全国ランキングは${tk === 'year' ? 'もう送らない・ためない' : '送ってもサーバに任せる'}`, tk === 'year' ? r.flush === null && r.pending === 0 && sent.length === 0 : sent.length > 0, JSON.stringify({ ...r, sent: sent.length }));
      const b = page.locator('[data-xmas-novel-host] button', { hasText: /ほかの探偵|ランキング/ }).first();
      if (await b.count()) { await b.click(); await page.waitForTimeout(800); const x = await page.locator('[data-xmas-novel-rank-period]').innerText().catch(() => ''); check(`${T}順位の画面が開き、期間が終わった言葉になる`, /までの記録/.test(x), x); await shot('rank'); }
      else check(`${T}順位の画面への入口がある`, false);
    }
    for (let i = 0; i < 3 && await has('[data-xmas-novel-host]'); i++) { await page.locator('[data-xmas-novel-close]').first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700); }
    check(`${T}事件簿を閉じると元の画面へ戻る`, !(await has('[data-xmas-novel-host]')) && await has(t.ended ? '[data-casebook="file"]' : '[data-xmas-event]'));
    await page.waitForTimeout(900);
    const end = await snap();
    const same = (k) => { const n = (v) => (v == null ? null : JSON.stringify(N(JSON.parse(v), S))); return k === 'mh_xmas_novel_v1' ? n(start[k] ?? 'null') === n(end[k] ?? 'null') : start[k] === null || start[k] === end[k]; }; // 前から無いキーは、開くと既定の形ができるだけ
    check(`${T}開いて閉じただけでは、しおり・既読・ビートP・ギフト・ダイヤが変わらない`, KEYS.every(same) && (!!p.save || !JSON.parse(end.mh_xmas_novel_v1 || '{}').endings?.length), KEYS.filter((k) => !same(k)).join(' '));
    if (t.ended) {
      await page.locator('[data-casebook="file"] button').first().click(); await page.locator('[data-casebook="list"]').waitFor(); await page.locator('[data-casebook="list"] button').first().click();
      check(`${T}一覧から HOME へ戻る`, await page.locator('.mh-home-player').waitFor({ timeout: 8000 }).then(() => true, () => false));
      await page.locator('.mh-home-player').click(); await page.getByRole('button', { name: /思い出|イベント回想/ }).first().click({ timeout: 8000 });
      await page.locator('[data-event-replay-genre="event"]').click(); await page.locator('[data-event-replay-group="xmas"]').click();
      const row = page.locator('[data-event-replay-open="xmas_special_2026"]');
      if (check(`${T}過去イベントに特別編が並び、開ける`, await row.waitFor({ timeout: 6000 }).then(() => true, () => false))) {
        await row.scrollIntoViewIfNeeded(); await shot('replay'); await row.click(); await page.locator(p.special ? '.mh-flower [data-xmas-special-index]' : '.mh-flower .fl-go').waitFor({ timeout: 15000 }); /* 思い出から開くと、読んだ話が1話ずつ並ぶ(2027-01-02 社長) */ await page.waitForTimeout(700); await shot('special');
        const chapters = await page.locator('[data-xmas-special-chapter]').count(), resume = page.locator(p.special ? '[data-xmas-special-resume]' : '.mh-flower .fl-go'), go = (await resume.count()) ? await resume.innerText() : '', back = await page.locator('.mh-flower header button').first().innerText();
        check(`${T}特別編のしおりが残っている`, chapters === (p.special ? p.special.last + 1 : 0) && go === (!p.special ? '読みはじめる' : pk === 'mid' ? `第${p.special.last + 1}話のつづきから` : '') && /一覧へ/.test(back), `${chapters}話 / ${go} / ${back}`);
        await page.locator('.mh-flower header button').first().click();
        check(`${T}特別編を閉じると同じ一覧へ戻る`, await row.waitFor({ timeout: 6000 }).then(() => true, () => false) && (await snap()).mh_xmas_special_2026_v1 === start.mh_xmas_special_2026_v1);
        // 序章など、ほかのお話も終わったら誰でも読める
        check(`${T}序章も回想から開ける`, await has('[data-event-replay-open="xmas_story_00"]'));
      }
    }
  } catch (e) { check(`${T}最後まで進む`, false, String(e).slice(0, 300)); await shot('stuck'); }
  check(`${T}実行時エラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
}
// レイドの取り忘れ: 終わったあとに HOME へ来ると1回だけ届き、読み直しても2回届かない
async function raidReward(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage(); let me = '';
  const J = (r, x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
  await page.route(/supabase\.co|functions\/v1/, (r) => {
    const u = decodeURIComponent(r.request().url()), m = /breeder_id=eq\.([^&]+)/.exec(u);
    if (!/raid_xmas_2026/.test(u)) return J(r, []);
    if (/raid_jack_tier_totals/.test(u)) return J(r, [{ kind: 'a', tier: 1, total_damage: 8750000, player_count: 9, any_defeated: true }, { kind: 'b', tier: 1, total_damage: 5000, player_count: 2, any_defeated: false }]);
    if (/raid_jack_contributions/.test(u) && m) { me = m[1]; return J(r, [{ kind: 'a', tier: 1, total_damage: 90000 }, { kind: 'b', tier: 1, total_damage: 5000 }]); }
    if (/raid_jack_contributions|raid_jack_b_ranking/.test(u)) return J(r, [{ breeder_id: me, total_damage: 90000, last_hit_at: 't' }]);
    return J(r, []);
  });
  await page.addInitScript(clock('2026-12-31T04:05:00+09:00'));
  await page.addInitScript(() => { window.__mhSupabaseStubbed = true; if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣');
    for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true); put('mh_inherited_unique_level_compensation_pending_v1', false); });
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const visit = async () => { await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.locator('.mh-home-player').waitFor({ timeout: 30000 }); await page.waitForTimeout(6000); return page.evaluate(() => (JSON.parse(localStorage.getItem('mh_gifts') || '[]') || []).filter((g) => g && g.source === 'raidXmas').map((g) => g.id).sort()); };
  try {
    const a = await visit(), b = await visit();
    check('レイドの取り忘れた報酬が、終わったあとに HOME で届く(参加・討伐・順位)', a.length >= 4 && new Set(a).size === a.length, a.join(' '));
    check('読み直して HOME へ来ても、もう1度は届かない', JSON.stringify(a) === JSON.stringify(b), b.join(' '));
  } catch (e) { check('レイドの報酬の確かめが最後まで進む', false, String(e).slice(0, 300)); }
  await ctx.close();
}
(async () => {
  // 2件目からの保存は、1件目と混ざらない
  check('1件目の保存キーは今までのまま', K('mh_xmas_novel_v1', 'xmas_2026') === 'mh_xmas_novel_v1' && K('mh_xmas_novel_route_v1', 'xmas_2026') === 'mh_xmas_novel_route_v1');
  check('2件目からは事件ごとのキーに分かれる', K('mh_xmas_novel_v1', 'spring_2027') === 'mh_case_spring_2027_v1' && K('mh_xmas_novel_route_v1', 'spring_2027') === 'mh_case_spring_2027_route_v1');
  check('書き間違えた事件の名前では開かない(1件目の保存へ書かせない)・省いた時だけ1件目', set('spring-2027') === '' && set('Spring') === '' && set('../x') === '' && set(undefined) === 'xmas_2026');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので画面は確かめられません'); process.exit(failed ? 1 : 0); }
  await new Promise((r) => server.listen(PORT, r)); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // 縦は9通り、端末を横にした時は終わったあとの3人(HOME・事件簿・回想に縦横ボタンは無い)
  const tate = [390, 844], yoko = [844, 390];
  const jobs = [...Object.keys(TIMES).flatMap((t) => Object.keys(PEOPLE).map((p) => [t, p, tate])), ...Object.keys(PEOPLE).map((p) => ['after', p, yoko]), ['after', 'mid', [320, 568]], ['after', 'mid', [667, 375]]]
    .filter(([t, p, z]) => !ONLY || ONLY.split(',').includes(`${t}-${p}-${z.join('x')}`));
  if (!ONLY) await raidReward(browser);
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await one(browser, ...j); }));
  await browser.close(); server.close(); console.log(failed ? `NG ${failed} 件` : 'すべてOK'); process.exit(failed ? 1 : 0);
})();
