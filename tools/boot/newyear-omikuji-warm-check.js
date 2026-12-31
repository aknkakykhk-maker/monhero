#!/usr/bin/env node
// お正月イベントの始まり(1/1 0:00)と終わり(1/8 4:00)を、画面を開いたまま(読み込み直さずに)またいだ時を確かめる(2026-12-28・ぽっけの追加点検の案)。
//   node tools/boot/newyear-omikuji-warm-check.js [--only A,C]
// A HOME を開いたまま 0:00: お話が1回だけ始まる・飛ばして「あとで引く」→ HOME の帯から1回引ける・見返しも同じ紙・もうお話は流れない・ホームの絵がお正月に替わる
// B ほかの画面(ミッション)で 0:00: 割りこまない。HOME へ戻ると始まる
// C 引いた人が HOME のまま 4:00: 帯・5つの倍・フレンドへの送信が消える。1/4 の週のウィークリーだけ 1/11 4:00 まで緩和したまま。保存は変わらない
// D 画面の途中で 4:00: お話の途中(引いていない)→ 最後まで見ても引く画面は出ず HOME へ / 紙の途中 → バフの表 → 締め → HOME。結果は残る
// E 画面を隠したまま 3:50 → 4:30: 戻ると帯が消える
// F ミッションの窓を開いたまま 4:00: デイリーの緩和が消え、ウィークリーは残る。終わっていたウィークリーの受け取りは1回だけ
// 時計は検査の中だけで進め、30秒おきの見回りは1秒に縮める。外の網は全部切る(本番のサーバーには何も送らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot');
const ROOT = path.resolve(__dirname, '..', '..'), KEY = 'mh_newyear_2027_v1', argv = process.argv.slice(2);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
let bad = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === '' ? '' : ` — ${detail}`}`); if (!ok) bad++; };
(async () => {
  const { chromium } = require('playwright');
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (at, { save = null, seen = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await ctx.addInitScript(([iso, key, value]) => {
      const RD = Date, real = window.setInterval.bind(window); let off = RD.parse(iso) - RD.now();
      window.__to = (t) => { off = RD.parse(t) - RD.now(); };
      window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
      window.setInterval = (fn, ms, ...a) => real(fn, ms === 30000 ? 1000 : ms, ...a);
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mocchi']);
      ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1'].forEach((k) => put(k, true));
      if (value) put(key, value);
    }, [at, KEY, save]);
    await ctx.addInitScript(seeds.eventStorySeed(seen ? {} : { except: ['newyear_2027'] })); await ctx.addInitScript(seeds.oneTimeNoticeSeed()); await ctx.addInitScript(seeds.updateNoticeSeed());
    const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await passBoot(page, { timeout: 90000 }); await page.locator('.mh-home-scene').waitFor({ state: 'attached', timeout: 40000 }); await page.waitForTimeout(1200); // お話が先に始まると、うしろのホームは描かない(隠れている)ので、有る事だけを待つ
    return { ctx, page, errors, to: (t) => page.evaluate((x) => window.__to(x), t), saved: () => page.evaluate((k) => localStorage.getItem(k), KEY), story: page.locator('[data-event-story="newyear_2027"]'), nyo: page.locator('[data-newyear-omikuji]'), band: page.locator('[data-home-newyear]') };
  };
  const START = '2027-01-01T00:00:03+09:00', END = '2027-01-08T04:00:03+09:00', SAVE = { fortune: 'daikichi', no: 8, at: 1798729200000, sent: [] };
  const art = (page) => page.evaluate(() => [homeArtAuto(), titleArtAuto()].join());
  const draw = async (page) => { for (const n of [1, 1]) { await page.locator(`[data-newyear-option="${n}"]`).click({ timeout: 8000 }); await page.locator('[data-newyear-omikuji="react"]').waitFor(); await page.locator('[data-newyear-line]').click(); } await page.locator('[data-newyear-shake]').click(); await page.locator('[data-newyear-paper]').waitFor({ timeout: 9000 }); };
  const tests = {
    A: async () => {
      const t = await open('2026-12-31T23:59:00+09:00'), { page } = t; check('A 0:00 の前は何も出ない', (await t.band.count()) + (await t.story.count()) === 0 && (await art(page)) !== 'newyear,newyear'); await page.waitForTimeout(1500);
      await t.to(START); await t.story.waitFor({ timeout: 9000 }).then(() => check('A HOME を開いたまま0時をまたぐと、お話が始まる', true), () => check('A HOME を開いたまま0時をまたぐと、お話が始まる', false));
      check('A ホームとタイトルの絵もお正月になる', (await art(page)) === 'newyear,newyear', await art(page));
      await page.getByRole('button', { name: 'スキップ' }).first().click(); await page.locator('[data-newyear-omikuji="ask"]').waitFor({ timeout: 8000 }); await page.locator('[data-newyear-close]').click();
      await page.locator('[data-home-newyear="ready"]').waitFor({ timeout: 8000 }); await page.waitForTimeout(3000); check('A お話は1回だけ・まだ書いていない', (await t.story.count()) === 0 && (await t.saved()) === null);
      await page.locator('[data-home-newyear="ready"]').click(); await draw(page); const s = JSON.parse(await t.saved()), paper = page.locator('[data-newyear-paper]'), id = async () => `${await paper.getAttribute('data-newyear-paper')} ${await paper.getAttribute('data-newyear-paper-no')}`;
      check('A 帯から引けて、保存と同じ紙が出る', (await id()) === `${s.fortune} ${s.no}`); await paper.click({ position: { x: 60, y: 60 } }); await page.locator('[data-newyear-next]').click(); await page.locator('[data-newyear-next]').click(); await page.locator('[data-newyear-close]').click();
      await page.locator(`[data-home-newyear="${s.fortune}"]`).click({ timeout: 8000 }); await page.locator('[data-newyear-paper-again]').click(); check('A 見返しも同じ紙・2回目は引けない', (await id()) === `${s.fortune} ${s.no}` && (await page.locator('[data-newyear-shake],[data-newyear-option]').count()) === 0 && JSON.stringify(JSON.parse(await t.saved())) === JSON.stringify(s)); return t;
    },
    B: async () => {
      const t = await open('2026-12-31T23:59:00+09:00'), { page } = t; await page.getByRole('button', { name: /ミッション/ }).first().click(); await page.locator('.mh-home-scene').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {}); await page.waitForTimeout(600);
      await t.to(START); await page.waitForTimeout(3500); check('B ほかの画面の途中には割りこまない', (await t.story.count()) + (await t.nyo.count()) === 0);
      await page.getByRole('button', { name: /ホームへ戻る|^戻る/ }).first().click(); await t.story.waitFor({ timeout: 9000 }).then(() => check('B HOME へ戻るとお話が始まる', true), () => check('B HOME へ戻るとお話が始まる', false)); return t;
    },
    C: async () => {
      const t = await open('2027-01-08T03:59:00+09:00', { save: SAVE, seen: true }), { page } = t, first = await t.saved(); await page.locator('[data-home-newyear="daikichi"]').waitFor({ timeout: 9000 });
      const state = () => page.evaluate(() => ({ rate: ['beat', 'card', 'battle', 'bond', 'peer'].map((k) => newyearRateAt(k)).join(), beat: rhythmEventPointCampaignAt(Date.now()) ? 1 : 0, battle: xmasBattleBonusRateAt(Date.now()), card: cardEventBonusMult(), friend: newyearFriendSend(true), seen: !!newyearFriendFortune({ ny: 'kichi' }), daily: missionDefsAt('daily').filter((m) => m.newyear).length, weekly: missionDefsAt('weekly').filter((m) => m.newyear).length, monthly: missionDefsAt('monthly').filter((m) => m.newyear).length }));
      const a = await state(); check('C 3:59 は全部かかっている', a.rate === '6,1.65,1.65,2,2' && a.beat && a.battle === 1.65 && a.card === 1.65 && a.friend && a.seen && a.daily && a.weekly && a.monthly, JSON.stringify(a));
      await t.to(END); await t.band.waitFor({ state: 'detached', timeout: 9000 }).then(() => check('C 開いたまま 4:00 で帯が消える', true), () => check('C 開いたまま 4:00 で帯が消える', false));
      const b = await state(); check('C 倍・フレンドの運勢・デイリーとマンスリーの緩和が終わり、週のミッションだけ残る', b.rate === '1,1,1,1,1' && !b.beat && b.battle === 1 && b.card === 1 && !b.friend && !b.seen && !b.daily && b.weekly === a.weekly && !b.monthly, JSON.stringify(b)); check('C ホームとタイトルの絵が元に戻る', !(await art(page)).includes('newyear'), await art(page));
      await t.to('2027-01-11T03:59:30+09:00'); const c = await state(); await t.to('2027-01-11T04:00:03+09:00'); const d = await state(); check('C 週のミッションは 1/11 3:59 まで・4:00 からふだんどおり', c.weekly === a.weekly && d.weekly === 0, JSON.stringify([c.weekly, d.weekly])); check('C 保存は変わらない', (await t.saved()) === first); return t;
    },
    D: async () => {
      const t = await open('2027-01-08T03:58:00+09:00'), { page } = t; await t.story.waitFor({ timeout: 40000 }); await page.waitForTimeout(1500); await t.to(END); await page.waitForTimeout(2500); check('D お話の途中でまたいでも、お話は切れない', (await t.story.count()) === 1);
      for (let i = 0; i < 200 && await t.story.count(); i++) { await page.evaluate(() => { const b = document.querySelector('[data-event-story] [data-newyear-line]'); if (b) b.click(); }); await page.waitForTimeout(40); }
      await page.waitForTimeout(1500); check('D 見終わったら HOME へ(引く画面は出ない・何も書かない)', (await t.story.count()) + (await t.nyo.count()) + (await t.band.count()) === 0 && (await t.saved()) === null); return t;
    },
    D2: async () => {
      const t = await open('2027-01-08T03:58:00+09:00', { seen: true }), { page } = t; await page.locator('[data-home-newyear="ready"]').click({ timeout: 15000 }); await draw(page); const first = await t.saved(); await t.to(END); await page.waitForTimeout(2500);
      check('D 紙の途中でまたいでも、紙は残る', (await page.locator('[data-newyear-paper]').count()) === 1 && !!first); await page.locator('[data-newyear-paper]').click({ position: { x: 60, y: 60 } }); await page.locator('[data-newyear-next]').click(); await page.locator('[data-newyear-buffs]').waitFor(); await page.locator('[data-newyear-next]').click();
      for (let i = 0; i < 30 && await t.nyo.count(); i++) { await page.locator('[data-newyear-line]').click().catch(() => {}); await page.waitForTimeout(80); } await page.waitForTimeout(1500); check('D 紙 → バフの表 → 締め → HOME まで進める・結果は残る', (await t.nyo.count()) + (await t.band.count()) === 0 && (await t.saved()) === first); return t;
    },
    E: async () => {
      const t = await open('2027-01-08T03:50:00+09:00', { save: SAVE, seen: true }), { page } = t; await t.band.first().waitFor({ timeout: 9000 });
      const hide = (v) => page.evaluate((x) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => x }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (x ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, v);
      await hide(true); await t.to('2027-01-08T04:30:00+09:00'); await hide(false); await t.band.waitFor({ state: 'detached', timeout: 9000 }).then(() => check('E 隠したまま 4:00 を過ぎて戻ると、帯が消える', true), () => check('E 隠したまま 4:00 を過ぎて戻ると、帯が消える', false)); return t;
    },
    F: async () => {
      const t = await open('2027-01-08T03:59:00+09:00', { save: SAVE, seen: true }), { page } = t;
      // 週の「好きな遊び」を、緩和した回数(大吉 14回)ちょうどまで進めた形で開き直す
      await page.evaluate(() => { const s = normalizeMissions(JSON.parse(localStorage.getItem('mh_missions') || 'null')); s.weekly.battles = missionDefsAt('weekly').find((m) => m.id === 'weekly_battles').target; localStorage.setItem('mh_missions', JSON.stringify(s)); });
      await page.reload({ waitUntil: 'commit' }); await passBoot(page, { timeout: 90000 }); await page.locator('.mh-home-scene').waitFor({ timeout: 40000 }); await page.waitForTimeout(1000);
      await page.getByRole('button', { name: /ミッション/ }).first().click(); await page.locator('[data-mission-newyear]').first().waitFor({ timeout: 15000 });
      const stored = (k) => page.evaluate((x) => JSON.parse(localStorage.getItem(x) || 'null'), k), gifts = async () => ((await stored('mh_gifts')) || []).filter((g) => /weekly_battles/.test(g.id)).length;
      await t.to(END); await page.locator('[data-mission-newyear]').first().waitFor({ state: 'detached', timeout: 9000 }).then(() => check('F デイリーの緩和の印が、開いたままの画面から消える', true), () => check('F デイリーの緩和の印が、開いたままの画面から消える', false));
      await page.evaluate(() => [...document.querySelectorAll('[data-rfb="missions"] button')].find((b) => b.textContent.replace(/[^ァ-ヶー]/g, '') === 'ウィークリー').click()); const row = page.locator('[data-mission-id="weekly_battles"]'); await row.waitFor({ timeout: 8000 });
      check('F 終わっていた週のミッションは、またいだ後も終わったまま・緩和の印も残る', (await row.getAttribute('data-mission-state')) === 'ready' && (await page.locator('[data-mission-newyear]').count()) > 0, await row.getAttribute('data-mission-state'));
      const got = async () => (await gifts()) + ((await stored('mh_missions')).sentWeekly || []).filter((x) => x === 'weekly_battles').length * 10; check('F 受け取る前は、まだ届いていない', (await got()) === 0);
      await row.getByRole('button').first().dblclick().catch(() => {}); await page.waitForTimeout(1500); check('F 続けて2回押しても、受け取りは1回', (await got()) === 11 && (await row.getAttribute('data-mission-state').catch(() => 'sent')) === 'sent', String(await got())); return t;
    },
  };
  const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : Object.keys(tests);
  const run = async (k) => { let t = null; try { t = await tests[k](); check(`${k} 画面のエラーが無い`, t.errors.length === 0, t.errors.join(' / ')); } catch (e) { check(`${k} 通しで動く`, false, String(e.message).slice(0, 300)); } finally { if (t) await t.ctx.close(); } };
  await Promise.all([0, 1, 2].map(async (i) => { for (let k = i; k < only.length; k += 3) await run(only[k]); }));
  await browser.close(); server.closeAllConnections(); server.close();
  console.log(bad ? `NG ${bad}件` : 'お正月イベントの、開いたままの切りかわりは全部 OK'); process.exitCode = bad ? 1 : 0;
})();
