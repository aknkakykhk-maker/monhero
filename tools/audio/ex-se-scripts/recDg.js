require('/home/user/monhero/tools/shared-serve'); // :8899 が無ければ立てる
// ビートダンジョン(2026-12-10)を実際のブラウザで通す: モード選びの札 → 入口 → 地図 → 曲をめくる → 演奏が始まる →
// (1曲終えた所を rhythmDungeonFinishFloor で呼ぶ)→ 強化を選ぶ → 地図 → 帰還 → 結果。
// 公開の印が偽のままなので、デバッグの見る印(mh_rhythm_dungeon_preview_proto)を入れた端末で開く。印が無い端末では札が出ないことも見る。
//   node tools/mode/rhythm-dungeon-browser-check.js            縦 390×844
//   SHOT_DIR=<フォルダ> SHOT_W=320 SHOT_H=568 node …            止め絵も撮る(大きさは SHOT_W・SHOT_H)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR || '';
const TAG = process.env.SHOT_TAG || `${W}x${H}`;
let ng = 0;
const check = (name, ok, detail = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };

// HELL の段を開いた人(無料で HELL の譜面がある曲の MASTER を12曲クリアした記録)。検査のブラウザの中だけ
const vm = require('vm');
const hellSeedIds = (() => { try {
  const root = '/home/user/monhero'; const c = {};
  vm.runInNewContext(`${fs.readFileSync(path.join(root, 'monster-hero/data/rhythm-mode.js'), 'utf8')}\nthis.H=Object.keys(RHYTHM_HELL_CHARTS);this.P=RHYTHM_DEMO_SONG_IDS;`, c);
  const owned = fs.readFileSync(path.join(root, 'monster-hero/src/parts/39-rhythm-song-owned.jsx'), 'utf8');
  const paid = new Set([...(owned.match(/RHYTHM_SONG_PRICES = Object\.freeze\(\{([^}]*)\}/) || ['', ''])[1].matchAll(/([a-z0-9_]+):/g)].map((m) => m[1]));
  return c.H.filter((id) => c.P.includes(id) && !paid.has(id) && !/_short$/.test(id)).slice(0, 12);
} catch (e) { return []; } })();
const HELL_OPEN = process.env.HELL_OPEN === '1';
const seed = (preview) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  ${HELL_OPEN ? `put('mh_rhythm_best_v1', ${JSON.stringify(Object.fromEntries(hellSeedIds.map((id) => [id, { MASTER: { bestScore: 900000, maxCombo: 500, played: true, clear: true } }])))});` : ''}
  ${preview ? "localStorage.setItem('mh_rhythm_dungeon_preview_proto','1');" : "localStorage.removeItem('mh_rhythm_dungeon_preview_proto');"}
})()`;

const closeOverlays = async (page) => {
  for (let i = 0; i < 14; i++) {
    const closed = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK)$/.test((x.innerText || '').trim()));
      if (b) { b.click(); return true; }
      const dialog = document.querySelector('[role="dialog"]');
      if (dialog) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => /^(あとで読む|スキップ|閉じる|とじる|OK)$/.test(lb(x))) || bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
      return false;
    });
    if (!closed) break;
    await page.waitForTimeout(400);
  }
};
const openModeSelect = async (page) => {
  await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('TAP TO START')); b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.waitForTimeout(2200);
  await page.evaluate(() => { document.querySelector('button[aria-label="トップ画面へ進む"]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.waitForTimeout(2200);
  await closeOverlays(page);
  await page.evaluate(() => document.querySelector('button[aria-label="モンヒロビート"]')?.click());
  await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 30000 }).catch(() => {});
  await closeOverlays(page);
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${TAG}.png`) }); };
const screenIs = (page, id) => page.waitForSelector(`[data-rhythm-dungeon="${id}"]`, { timeout: 8000 }).then(() => true).catch(() => false);
const click = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
// 新しい階の数(12/17・更新から): 潜ると先に曲の3択が出る。1曲目を選んで曲の始まりへ(前の形の回ならそのまま)
const chooseIfAsked = async (page) => { await page.waitForTimeout(400); if (!(await page.$('[data-rhythm-dungeon="choose"]'))) return false; await click(page, '[data-rhythm-dungeon-song]'); await page.waitForTimeout(150); await click(page, '[data-rhythm-dungeon-choose]'); await page.waitForTimeout(300); return true; };
const dive = async (page) => { await click(page, '[data-rhythm-dungeon-dive]'); await chooseIfAsked(page); };

(async () => {
  // 手元の Playwright の版と Chromium がずれていても動くよう、ある方を使う(ほかの検査と同じ)
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  // 2) 見る印あり: 通して遊ぶ
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: '/tmp/claude-0/s/714829606722/scratchpad/dgv', size: { width: 390, height: 844 } } });
  // 2026-12-14 04:00(JST)にダンジョンの違う遊び(v2)が始まり、新しい潜りは分かれ道の形になった。この検査は前からの潜り
  //   (「B2 へ潜る」の地図・強化を選ぶ)の流れを見るので、ページの時計を v2 の始まりより前に置く(時計は止めず、そこから進む)。
  //   v2 の流れは rhythm-dungeon-v2-browser-check.js が見る。見る項目は減らさない
  await ctx.clock.setSystemTime(new Date('2026-12-13T12:00:00Z'));
  await ctx.addInitScript(seed(true));
  // 週間ランキング(Supabase)は見本の答えに差し替える(本物の表には行かない)。送った中身を控える
  const puts = [];
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly_put/, (r) => { try { puts.push(JSON.parse(r.request().postData() || '{}')); } catch (_) {} r.fulfill({ status: 200, contentType: 'application/json', body: '"ok"' }); });
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly_place/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '58' }));
  await ctx.route(/\/rest\/v1\/rhythm_dungeon_weekly\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(
    ['あおぞら', 'ミルクティ', 'こだま', 'ねこまる', 'ひかり', 'ソラシド', 'もちもち', 'ゆうやけ'].map((n, i) => ({ breeder_id: `bot${i}xxxxx`, week: '2026-12-07', user_name: n, icon: null, profile_frame: null, depth: 41 - i * 3, score: 38000000 - i * 2500000, updated_at: '2026-12-08T00:00:00Z' }))) }));
  const page = await ctx.newPage(); const T0 = Date.now();
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await openModeSelect(page);
  check('見る印の端末でも、モード選びは「ダンジョン」1枚(追記53)', !!(await page.$('[data-rhythm-mode-dungeon]')) && !(await page.$('[data-rhythm-mode-endless]')));
  await shot(page, '1-mode');
  await click(page, '[data-rhythm-mode-dungeon]');
  check('札を押すと入口', await screenIs(page, 'entry'));
  check('段は5つ(初級・中級・上級・HELL・無限)', await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-course]')].map((b) => b.dataset.rhythmDungeonCourse).join() === 'beginner,middle,upper,hell,endless'));
  check('中級は始めた人でも選べる', await page.evaluate(() => !document.querySelector('[data-rhythm-dungeon-course="middle"]')?.disabled));
  check(HELL_OPEN ? 'HELL が開いた人は HELL の段を選べる' : 'HELL を開いていない人は HELL の段を選べない', await page.evaluate((open) => !!document.querySelector('[data-rhythm-dungeon-course="hell"]')?.disabled === !open, HELL_OPEN));
  await shot(page, '2-entry');
  if (HELL_OPEN) {
    await click(page, '[data-rhythm-dungeon-course="hell"]');
    await shot(page, '2-entry-hell');
    await click(page, '[data-rhythm-dungeon-course="middle"]');
  }
  await click(page, '[data-rhythm-dungeon-start]');
  check('潜るで階の地図(B1)', await screenIs(page, 'map'));
  const dly = await page.evaluate(async () => JSON.parse(localStorage.getItem('mh_rhythm_dungeon_daily_v1') || 'null'));
  check('潜り始めたら今日の回数を1つ使う(mh_rhythm_dungeon_daily_v1)', !!dly && dly.counts && dly.counts.middle === 1, JSON.stringify(dly));
  await shot(page, '3-map');

  const log = []; await page.exposeFunction('__seLog', (n, ok) => { log.push([Date.now() - T0, n, ok]); });
  await page.evaluate(() => { const p = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = async (src, o) => { __seLog(String(src), 0); return p(src, o); }; });
  const mark = (t) => log.push([Date.now() - T0, '#' + t]);
  const fin = (o) => page.evaluate(async (x) => { await rhythmDungeonFinishFloor({ score: 912345, maxCombo: 230, cleared: true, dungeonEndLife: 640, ...x }); }, o);
  const retreat = async () => { await click(page, '[data-rhythm-dungeon-retreat]'); await page.waitForTimeout(500); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); };
  await page.evaluate(async () => { const n = rhythmDungeonPickableIds()[0]; await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, choices: null, next: { songId: n, diffId: 'HARD', level: 9, owner: 'x' } } })); });
  await fin({}); await page.waitForTimeout(1500); await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-boon]')?.click()); await page.waitForTimeout(900);
  mark('take'); await click(page, '[data-rhythm-dungeon-take]'); await page.waitForTimeout(2500);
  mark('retreat'); await retreat(); await page.waitForTimeout(3500);
  const again = async (extra, res, name) => { await click(page, '[data-rhythm-dungeon="result"] .mhg-plate:not(.thin)'); await screenIs(page, 'entry'); await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ daily: { ...s.daily, counts: {} } })); });
    await click(page, '[data-rhythm-dungeon-course="beginner"]'); await click(page, '[data-rhythm-dungeon-start]'); await screenIs(page, 'map'); await page.waitForTimeout(1200);
    await page.evaluate(async (e) => { const n = rhythmDungeonPickableIds()[0]; await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, choices: null, ...e, next: { songId: n, diffId: 'HARD', level: 9, owner: 'x', boss: e.floor === 5 } } })); }, extra);
    mark(name); await fin(res); await page.waitForTimeout(3800); console.log(name, await page.evaluate(() => (document.querySelector('[data-rhythm-dungeon]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 90))); };
  await again({ floor: 5, cleared: 4 }, {}, 'clear');
  await again({ floor: 3, cleared: 2 }, { cleared: false, dungeonEndLife: 0 }, 'down');
  const v = page.video(); await ctx.close(); fs.renameSync(await v.path(), '/tmp/claude-0/s/714829606722/scratchpad/dgv/dg.webm'); fs.writeFileSync('/tmp/claude-0/s/714829606722/scratchpad/dgv/dg.json', JSON.stringify(log)); console.log(JSON.stringify(log)); console.log('errors', errors.join('|'));
  await browser.close(); process.exit(0);
})();
