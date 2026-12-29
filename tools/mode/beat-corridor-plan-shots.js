#!/usr/bin/env node
// 追記53(社長 12/15): 旧ダンジョンの無限回廊を、ダンジョンの段の1つ「無限」にまとめた形を、見る印の端末で確かめて止め絵を撮る。
//   モード選び(ダンジョン1枚)・段選び(5つ目に無限)・無限の入口・ビートクエストの入口まとめ(下の2枚は新しい遊びで準備中)。社長 12/15「今の本番もまとめる」で見る印なしの端末も同じ。
//   node tools/mode/beat-corridor-plan-shots.js / SHOT_DIR=<フォルダ>。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8975;
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `flow-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      // 第1章の第2話までクリアした端末
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2] });
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
    const boot = async () => {
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 80; i++) {
        if (await page.locator('.mh-home-player').count()) break;
        await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      // 助手のお知らせ(「新しいれんしゅう」など)も送り切って閉じる
      for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    };
    const toModes = async () => {
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-solo]').count()); i++) await page.waitForTimeout(300);
      await page.waitForTimeout(900);
    };
    // 曲を開いた端末にする(ダンジョンの段は開いた曲の数で開く)。全曲の MASTER をクリアした記録を試しの端末の中だけに置く
    await boot();
    await page.evaluate(() => { const ids = (typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : []).map((x) => x.id).filter(Boolean); const best = {}; ids.forEach((id) => { best[id] = { MASTER: { bestScore: 900000, maxCombo: 500, played: true, clear: true }, EXPERT: { bestScore: 900000, maxCombo: 500, played: true, clear: true } }; }); localStorage.setItem('mh_rhythm_best_v1', JSON.stringify(best)); });
    // 1) 今の公開(見る印なし): 旧ダンジョンの2枚(このまま)
    await page.evaluate(() => localStorage.removeItem('mh_beat_quest_preview_proto'));
    await boot(); await toModes();
    // 社長 12/15 選択「今の本番もまとめる」: 見る印なしの端末も「ダンジョン」1枚・段選びの5つ目に「無限」
    check('見る印なし: モード選びは「ダンジョン」1枚(無限回廊の札は無い)', (await page.locator('[data-rhythm-mode-dungeon-one]').count()) === 1 && (await page.locator('[data-rhythm-mode-endless]').count()) === 0);
    await shot(page, '0-mode-public');
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-dungeon-one]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-dungeon="entry"]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(800);
    const tiers0 = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-course]')].map((b) => b.getAttribute('data-rhythm-dungeon-course')));
    check('見る印なし: 段選びの5つ目に「無限」', tiers0.length === 5 && tiers0[4] === 'endless', tiers0.join(' '));
    await shot(page, '0b-dungeon-tiers-public');
    // 2) 見る印あり(追記53): モード選びは「ダンジョン」1枚
    await page.evaluate(() => localStorage.setItem('mh_beat_quest_preview_proto', '1'));
    await boot(); await toModes();
    const one = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-mode-dungeon-one]'); return { one: !!b, endless: !!document.querySelector('[data-rhythm-mode-endless]'), txt: b ? b.innerText.replace(/\s+/g, ' ') : '' }; });
    check('① モード選びは「ダンジョン」1枚(無限回廊の札は無い)', one.one && !one.endless, JSON.stringify(one));
    await shot(page, '1-mode-dungeon-one');
    // 3) ダンジョンの段選び: 初級・中級・上級・HELL・無限
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-dungeon-one]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-dungeon="entry"]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(800);
    const tiers = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-course]')].map((b) => `${b.getAttribute('data-rhythm-dungeon-course')}${b.disabled ? '(閉)' : ''}`));
    check('② 段選びに「無限」が5つ目にある', tiers.length === 5 && /^endless/.test(tiers[4]), tiers.join(' '));
    await shot(page, '2-dungeon-tiers');
    // 4) 「無限」を押すと無限の入口(今の無限回廊と同じ遊び・記録)。戻ると段選び
    await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-course="endless"]')?.click());
    for (let i = 0; i < 20 && !(await page.locator('[data-rhythm-dungeon="entry-endless"]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    const h = await page.evaluate(() => (document.querySelector('[data-rhythm-dungeon="entry-endless"] .mhdg-h1')?.innerText || ''));
    check('③ 段「無限」で無限の入口が開く(題「ダンジョン 無限」)', h === 'ダンジョン 無限', h);
    await shot(page, '3-dungeon-endless');
    await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-back]')?.click());
    await page.waitForTimeout(600);
    check('③ 戻ると段選び', (await page.locator('[data-rhythm-dungeon="entry"]').count()) === 1);
    // 5) ビートクエストの入口まとめ: 下の2枚(ビートアタック・無限回廊)は新しい遊びで、旧ダンジョンへ飛ばない(準備中)
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /モード選びへ戻る/.test(b.innerText || ''))?.click());
    for (let i = 0; i < 20 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-endless]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(900);
    const pics = await page.evaluate(() => ['dungeon', 'endless'].map((k) => { const b = document.querySelector(`[data-rhythm-hub-${k}]`); return b ? `${b.innerText.replace(/\s+/g, ' ')}${b.disabled ? '(押せない)' : ''}` : '無'; }));
    check('④ 入口まとめの下の2枚は旧ダンジョンへ飛ばない(準備中)', pics.every((x) => /押せない/.test(x)) && /無限回廊/.test(pics[1]), pics.join(' / '));
    await shot(page, '4-quest-hub');
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
