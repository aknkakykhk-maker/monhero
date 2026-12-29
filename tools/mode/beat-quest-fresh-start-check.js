#!/usr/bin/env node
// ビートクエスト体験版の再開・全員1から(社長 12/17「みんな最初からで1からのスタート」「ダンジョンの共通の装備はビークエでは使わせない」)を
//   実際のブラウザで確かめる。保存は試しの端末の中だけ。共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
//   A 試遊した端末(前の _v1 の相棒・物語・隊・武器・案内・今週の数・自己ベスト + ダンジョンの共通の装備 + ランキングの控え)でも、第1話の相棒選びから。
//     前の物は画面に出ない(隊・装備・物語)。選んだ相棒は _v2 に入り、前の _v1・共通の装備・ランキングの控えは1文字も変わらない。ダンジョンは共通の装備をそのまま読む
//   B 相棒を記録できなかった時: 後半と戦いへ進まず、選ぶ画面に一言を出して戻す(別の隊で戦わない)。「やめる」で閉じられる。直ったらもう一度選んで進める
//   node tools/mode/beat-quest-fresh-start-check.js
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-fresh-start-check.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8971;
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

// 試遊した端末の前の保存(_v1)。形は本物に近い架空の値(読まれないことを見るので中身の正しさは問わない)
const OLD = {
  mh_beat_quest_starter_v1: { v: 1, pick: 'Pixie', joined: ['Suezo', 'Mocchi'] },
  mh_beat_quest_story_v1: { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3] },
  mh_beat_quest_party_v1: { v: 1, members: [{ sp: 'Pixie', exp: 99999 }, { sp: 'Suezo', exp: 5000 }, { sp: 'Mocchi', exp: 5000 }] },
  mh_beat_quest_weapons_v1: { v: 1, items: [{ uid: 'oldw1', base: 'x', tier: 4 }] },
  mh_beat_quest_wield_v1: { v: 1 }, mh_beat_quest_wield_sub_v1: { v: 1 },
  mh_beat_quest_tutorial_v1: { v: 1, seen: ['hub', 'battle'] }, mh_beat_quest_weekly_v1: { v: 1, week: 'x', soul: 3 },
  mh_beat_quest_best_v1: { v: 1, wins: 7 }, mh_beat_quest_ui_v1: { v: 1 },
  mh_beat_quest_gear_v1: { items: [] }, mh_beat_quest_rank_v1: { week: 'x', score: 12345 },
};
const prep = (page, extra) => page.addInitScript(([old, ex]) => {
  if (sessionStorage.getItem('mh_check_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  if (ex) Object.entries(old).forEach(([k, v]) => put(k, v));
}, [OLD, extra]);

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const open = async (withOld) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await prep(page, withOld);
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); // 全部入りの形で見る(体験版は beat-quest-release-flip-check.js)
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (x) x.click(); return !!x; }, s);
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    return { ctx, page, errors };
  };
  const waitFor = async (page, fn, n = 40) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };
  const skipStory = async (page) => { for (let i = 0; i < 20 && (await page.locator('[data-event-story]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(400); } };
  const toQuest = async (page) => {
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
  };
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOT_DIR, `fresh-${name}-${W}x${H}.png`) }); };
  try {
    // ── A 試遊した端末 ──
    { const { ctx, page, errors } = await open(true);
      // ダンジョンの共通の装備(写し済み)に伝説の +10 を1つ置く(本物の土台の id を使う)
      const common = await page.evaluate(() => {
        const base = Object.keys(RHYTHM_DUNGEON_GEAR_BY_ID)[0];
        const g = { v: 1, items: [{ uid: 'dgear1', from: 'dungeon', base, rarity: 'L', plus: 10 }], mats: {} };
        localStorage.setItem('mh_gear_common_v1', JSON.stringify(g));
        localStorage.setItem('mh_gear_common_loadout_v1', JSON.stringify({ v: 1 }));
        localStorage.setItem('mh_gear_common_book_v1', JSON.stringify({ v: 1 }));
        localStorage.setItem('mh_gear_common_migrated_v1', JSON.stringify({ v: 1, at: 1 }));
        return base;
      });
      const snap = () => page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), [...Object.keys(OLD), 'mh_gear_common_v1', 'mh_gear_common_loadout_v1', 'mh_gear_common_book_v1', 'mh_gear_common_migrated_v1']);
      const before = await snap();
      await toQuest(page);
      await waitFor(page, () => !!document.querySelector('[data-event-story]'), 60);
      check('A 試遊した端末でも、入口を出さずに第1話の始まり(前半)が流れる', await page.locator('[data-event-story="bq_ch1_ep1_pre"]').count() === 1 && await page.locator('[data-rhythm-hub-stage]').count() === 0);
      const st = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { starter: s.starter, members: s.party.members.map((m) => m.sp), raw: JSON.stringify(s.party), gear: s.gear.items.length, weapons: (s.weapons && s.weapons.items || []).length, best: JSON.stringify(s.best) }; });
      check('A 前の相棒・隊・武器・装備は読まない(画面の状態は空から)', !st.starter && st.members.join(',') !== 'Pixie,Suezo,Mocchi' && !/99999/.test(st.raw) && st.gear === 0 && st.weapons === 0, JSON.stringify({ ...st, raw: undefined }));
      await skipStory(page);
      check('A 前半を閉じると相棒を選ぶ画面', await waitFor(page, () => !!document.querySelector('[data-beat-quest-starter]')));
      await shot(page, 'a-pick');
      await page.evaluate(() => document.querySelector('[data-beat-quest-starter-card="Undine"]')?.click());
      await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click());
      await waitFor(page, () => !!localStorage.getItem('mh_beat_quest_open_starter_v2'));
      const v2 = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_starter_v2') || 'null'));
      check('A 選んだ相棒は新しいキー(_v2)に入る', !!v2 && v2.pick === 'Undine' && v2.joined.length === 0, JSON.stringify(v2));
      const after = await snap();
      const changed = Object.keys(before).filter((k) => before[k] !== after[k]);
      check('A 前の _v1・ダンジョンの共通の装備・ランキングの控えは1文字も変わらない', changed.length === 0, changed.join(' '));
      const bq = await page.evaluate(async () => { const g = await BEAT_QUEST_GEAR_BAG.ready(); return g ? g.gear.items.length : -1; });
      const dg = await page.evaluate(async () => { const g = await BEAT_GEAR_COMMON.ready(); return g ? g.gear.items.map((x) => x.uid).join(',') : 'null'; });
      check('A ビートクエストの装備の袋は空(ダンジョンの伝説 +10 は入らない)', bq === 0, String(bq));
      check('A ダンジョンは共通の装備をそのまま読む', dg === 'dgear1', dg);
      check('A 画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
      await ctx.close(); }

    // ── B 相棒を記録できなかった時 ──
    { const { ctx, page, errors } = await open(false);
      await page.evaluate(() => {
        const orig = Storage.prototype.setItem; window.__mhFailBq = true;
        Storage.prototype.setItem = function (k, v) { if (window.__mhFailBq && /^mh_beat_quest_(?:open_)?(starter|party|tx)_v2$/.test(k)) throw new Error('QuotaExceededError'); return orig.call(this, k, v); };
      });
      await toQuest(page);
      await waitFor(page, () => !!document.querySelector('[data-event-story]'), 60);
      await skipStory(page);
      await waitFor(page, () => !!document.querySelector('[data-beat-quest-starter]'));
      await page.evaluate(() => document.querySelector('[data-beat-quest-starter-card="Mocchi"]')?.click());
      await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click());
      check('B 記録できなければ選ぶ画面に一言を出して戻る', await waitFor(page, () => !!document.querySelector('[data-beat-quest-starter-err]')) && /記録できませんでした/.test(await page.evaluate(() => document.querySelector('[data-beat-quest-starter]').innerText)));
      await shot(page, 'b-fail');
      check('B 後半のお話・戦いへは進まない(別の隊で戦わない)', await page.locator('[data-event-story="bq_ch1_ep1_post"]').count() === 0 && await page.evaluate(() => !BEAT_QUEST_STORE.get().battle && !BEAT_QUEST_STORE.get().starter));
      check('B 「やめる」が出る', await page.locator('[data-beat-quest-starter-quit]').count() === 1);
      await page.evaluate(() => { window.__mhFailBq = false; });
      await page.evaluate(() => document.querySelector('[data-beat-quest-starter-card="Mocchi"]')?.click());
      await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click());
      check('B 直ったらもう一度選んで進める(相棒が入る)', await waitFor(page, () => { const s = JSON.parse(localStorage.getItem('mh_beat_quest_open_starter_v2') || 'null'); return !!s && s.pick === 'Mocchi'; }));
      check('B 画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
      await ctx.close(); }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
