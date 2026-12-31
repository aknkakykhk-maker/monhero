require('../shared-serve'); // :8899 が無ければ立てる
// ビートダンジョンの「違う遊び」(r1210-102 段1)を実際のブラウザで通す: 入口 → B1 → 強化 → B2 の分かれ道 → 呪いの部屋 → 曲(呪いの印)→
// 演奏が始まる → 越える(ビートP ×1.5)→ 休憩所 → 番人の前室(強化の取り替え)。違う遊びの公開の印が偽なので、見る印(mh_rhythm_dungeon_v2_preview_proto)を入れて開く。
//   node tools/mode/rhythm-dungeon-v2-browser-check.js            縦 390×844
//   SHOT_DIR=<フォルダ> SHOT_W=320 SHOT_H=568 node …            止め絵も撮る(大きさは SHOT_W・SHOT_H)
const { passTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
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
  const root = path.resolve(__dirname, '..', '..'); const c = {};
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
  await passTitle(page, { by: 'pointerdown' });
  await page.waitForTimeout(2200);
  await closeOverlays(page);
  await page.evaluate(() => document.querySelector('button[aria-label="モンヒロビート"]')?.click());
  await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 30000 }).catch(() => {});
  await closeOverlays(page);
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${TAG}.png`) }); };
const screenIs = (page, id) => page.waitForSelector(`[data-rhythm-dungeon="${id}"]`, { timeout: 8000 }).then(() => true).catch(() => false);
const click = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
// 新しい階の数(12/17・更新から): 曲の階に入ると先に曲の3択が出る(無限回廊も)。出たら1曲目を選んで曲の始まりへ(前の形の回ならそのまま)
const chooseIfAsked = async (page) => { await page.waitForTimeout(400); if (!(await page.$('[data-rhythm-dungeon="choose"]'))) return false; await click(page, '[data-rhythm-dungeon-song]'); await page.waitForTimeout(150); await click(page, '[data-rhythm-dungeon-choose]'); await page.waitForTimeout(300); return true; };
const dive = async (page) => { await click(page, '[data-rhythm-dungeon-dive]'); await chooseIfAsked(page); };
const enter = async (page) => { await click(page, '[data-rhythm-dungeon-enter]'); await chooseIfAsked(page); };

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.addInitScript(seed(true));
  await ctx.addInitScript(eventStorySeed()); // 期間中のお話(お正月など)が画面を覆わないように
  await ctx.addInitScript(() => { localStorage.setItem('mh_rhythm_dungeon_v2_preview_proto', '1'); });
  const gearPuts = [];
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly_gear_put/, (r) => { try { gearPuts.push(JSON.parse(r.request().postData() || '{}')); } catch (_) {} r.fulfill({ status: 200, contentType: 'application/json', body: '"ok"' }); });
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly(_gear)?_place/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '12' }));
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly_put/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '"ok"' }));
  await ctx.route(/\/rest\/v1\/rhythm_dungeon_weekly(_gear)?\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(['あおぞら', 'こだま', 'ひかり', 'もちもち'].map((n, i) => ({ breeder_id: `bot${i}xxxxx`, week: '2026-12-07', user_name: n, icon: null, profile_frame: null, depth: 30 - i * 4, score: 20000000 - i * 1000000, updated_at: '2026-12-10T00:00:00Z' }))) }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  check('入口', await screenIs(page, 'entry'));
  await click(page, '[data-rhythm-dungeon-start]');
  check('潜るで B1 の地図', await screenIs(page, 'map'));
  check('潜りに違う遊びの印(v2)', await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run?.v2 === true));
  // この検査は前の形(10階・5階ごとにボス)の部屋の仕組みを確かめる。12/17 の更新で新しく始める回は短い形(中級3階・3曲から選ぶ)になったので、
  // 「更新の前に始めて途中の回」(階の数 total を持たない)にして続ける。前の形の回も更新のあと最後まで遊べることの確かめにもなる。新しい形の画面は rhythm-dungeon-wide-browser-check が通す
  check('いま始めた回は新しい形(中級 total 3)', await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run?.total === 3));
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => { if (!s.run) return null; const { total, ...r } = s.run; return { run: r }; }); });
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  check('前の形の回(total なし)として続きから B1 の地図', await screenIs(page, 'map') && await page.evaluate(() => !(RHYTHM_DUNGEON_STORE.get().run?.total > 0)));
  check('B1 は扉なしで潜る', await page.evaluate(() => /B1 へ潜る/.test(document.querySelector('[data-rhythm-dungeon-dive]')?.innerText || '')));
  await dive(page);
  await screenIs(page, 'reveal');
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 900000, maxCombo: 200, cleared: true, dungeonEndLife: 700 }); });
  // ミッションの「◯階クリア」(2026-12-26)。越えた階だけ1つ進む
  const missionFloors = () => page.evaluate(() => { const x = JSON.parse(localStorage.getItem('mh_missions') || '{}'); return (x.daily && x.daily.dungeonFloors) || 0; });
  await page.waitForTimeout(400); check('階を越えると、ミッションの「越えた階」が1つ進む', await missionFloors() === 1, String(await missionFloors()));
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => (s.run && s.run.found ? { run: { ...s.run, found: null } } : null)); }); // 落とし物は運しだいなので、ここでは拾った画面を飛ばす(段2の画面は後で見る)
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  check('越えたら強化を選ぶ', await screenIs(page, 'pick'));
  await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-boon]')?.click());
  await click(page, '[data-rhythm-dungeon-take]');
  check('B2 の地図は「分かれ道へ」', await screenIs(page, 'map') && await page.evaluate(() => /B2 の分かれ道へ/.test(document.querySelector('[data-rhythm-dungeon-dive]')?.innerText || '')));
  await dive(page);
  check('分かれ道の画面(B2 は扉2つ・普通の部屋が1つ)', await screenIs(page, 'doors') && await page.evaluate(() => { const d = [...document.querySelectorAll('[data-rhythm-dungeon-door]')].map((b) => b.dataset.rhythmDungeonDoor); return d.length === 2 && d.includes('normal'); }));
  check('扉を選ぶまで「この部屋へ」は押せない', await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon-enter]')?.disabled));
  // 止め絵のため3つの扉(宝箱は段2)に差し替える: 普通・呪い(左右反転)・休憩所
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, floor: 3, cleared: 2, doors: [{ kind: 'normal' }, { kind: 'curse', curses: ['mirror'] }, { kind: 'rest' }] } })); });
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-door="curse"]');
  check('呪いの扉を選ぶと呪いの中身が出る', await page.evaluate(() => /左右反転/.test(document.querySelector('[data-rhythm-dungeon="doors"]')?.innerText || '')));
  await shot(page, 'v2-1-doors');
  await enter(page);
  check('呪いの部屋に入ると曲がめくれて呪いの印が出る', await screenIs(page, 'reveal') && await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-curse]')?.dataset.rhythmDungeonCurse === 'mirror'));
  await shot(page, 'v2-2-reveal-curse');
  const cfg = await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; return rhythmDungeonPlayConfig(r); });
  check('演奏へ渡す値に呪い(左右反転)', Array.isArray(cfg.curses) && cfg.curses.join() === 'mirror');
  await click(page, '[data-rhythm-dungeon-play]');
  await page.waitForTimeout(2500);
  check('呪いの階の演奏が始まる', await page.evaluate(() => !document.querySelector('[data-rhythm-dungeon]')));
  await shot(page, 'v2-3-play-mirror');
  const breaks = await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run.boons.includes('cursebreak'));
  const before = await page.evaluate(async () => (await storeGet('mh_rhythm_event_points_v1', 0, false)) || 0);
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 800000, maxCombo: 150, cleared: true, dungeonEndLife: 600 }); });
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => (s.run && s.run.found ? { run: { ...s.run, found: null } } : null)); }); // 落とし物は運しだいなので、ここでは拾った画面を飛ばす(段2の画面は後で見る)
  const after = await page.evaluate(async () => (await storeGet('mh_rhythm_event_points_v1', 0, false)) || 0);
  check('呪い1つの階を越えたらビートP ×1.5(+60・呪い返しを取っていれば ×2 の +80)', after - before === (breaks ? 80 : 60), `${before} → ${after}${breaks ? ' 呪い返し' : ''}`);
  check('設定(mh_rhythm_settings)は呪いで書き換えない', await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mh_rhythm_settings_v1') || localStorage.getItem('mh_rhythm_settings') || '{}'); return s.mirrorChart !== true; }));
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  await screenIs(page, 'pick');
  await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-boon]')?.click());
  await click(page, '[data-rhythm-dungeon-take]');
  await screenIs(page, 'map');
  // 休憩所
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, life: 300, doors: [{ kind: 'rest' }, { kind: 'normal' }] } })); });
  await dive(page);
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="rest"]');
  await enter(page);
  check('休憩所: ライフ +300 で1階進み、地図に一言', await screenIs(page, 'map') && await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; return r.life === 600 && r.floor === 5 && /休憩所でライフ \+300/.test(document.querySelector('[data-rhythm-dungeon-note]')?.innerText || ''); }));
  check('B5(ボスの階)は扉なし', await page.evaluate(() => /B5 へ潜る/.test(document.querySelector('[data-rhythm-dungeon-dive]')?.innerText || '')));
  await shot(page, 'v2-4-map-rest');
  // 番人の前室(B4 で選んだことにする)
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, floor: 4, cleared: 3, note: '', boons: ['life200', 'heal80'], maxLife: 1200, life: 900, doors: [{ kind: 'ante' }, { kind: 'normal' }] } })); });
  await page.evaluate(() => { [...document.querySelectorAll('button')].find((b) => /分かれ道へ/.test(b.innerText || ''))?.click(); });
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="ante"]');
  await enter(page);
  check('番人の前室: 手放す強化を選ぶ画面', await screenIs(page, 'ante') && await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-swap]').length === 2));
  await click(page, '[data-rhythm-dungeon-swap="heal80"]');
  await shot(page, 'v2-5-ante');
  await click(page, '[data-rhythm-dungeon-swap-take]');
  check('手放すと3枚から選び直す', await screenIs(page, 'pick') && await page.evaluate(() => !RHYTHM_DUNGEON_STORE.get().run.boons.includes('heal80')));
  // ── 段2: 落とし物を拾った画面・宝箱と祭壇の扉 ──
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => { const it = { uid: 'testgolem01', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }, { k: 'boss', v: 10 }], plus: 0, floor: 5, isNew: true }; const band = { uid: 'testband001', base: 'mochi_band', rarity: 'N', affixes: [], plus: 0, floor: 2, isNew: false }; return { run: { ...s.run, loot: [band, it], gear: { arm: 'testband001' }, found: it } }; }); });
  check('落とし物を拾った画面', await screenIs(page, 'found') && await page.evaluate(() => /番人の石の胸当て/.test(document.querySelector('[data-rhythm-dungeon="found"]')?.innerText || '') && /レア/.test(document.querySelector('[data-rhythm-dungeon="found"]')?.innerText || '')));
  await shot(page, 'v2-6-found');
  const maxBefore = await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run.maxLife);
  await click(page, '[data-rhythm-dungeon-found-equip]');
  check('すぐ付けると胸の枠に入り、最大ライフが +60', await screenIs(page, 'pick') && await page.evaluate((m) => { const r = RHYTHM_DUNGEON_STORE.get().run; return r.gear.chest === 'testgolem01' && r.maxLife === m + 60 && !r.found; }, maxBefore));
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, picksLeft: 0, offer: [], floor: 7, cleared: 6, next: null, room: null, swap: false, note: '', life: 900, doors: [{ kind: 'treasure' }, { kind: 'altar' }, { kind: 'normal' }] } })); });
  check('地図に装備の列', await screenIs(page, 'map') && await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-gear] .mhdg-gic').length === 3));
  await shot(page, 'v2-7-map-gear');
  await dive(page);
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="treasure"]');
  await shot(page, 'v2-8-doors-treasure');
  await click(page, '[data-rhythm-dungeon-door="altar"]');
  await enter(page);
  check('祭壇: ライフ −300 で落とし物の画面', await screenIs(page, 'found') && await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; return r.life === 600 && r.floor === 8 && ['R', 'L'].includes(r.found.rarity); }));
  // ── 段3: 装備の画面・持ち込み・持ち帰り・ランキングを分ける ──
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => (s.run ? rhythmDungeonCloseRun(s, rhythmDungeonRetreat({ ...s.run, next: null })) : null)); await RHYTHM_DUNGEON_STORE.update(() => ({ last: null })); });
  const gearSeed = { items: [
    { uid: 'seedband01', base: 'mochi_band', rarity: 'N', affixes: [], plus: 2, floor: 3, isNew: false },
    { uid: 'seedplate1', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }, { k: 'boss', v: 10 }], plus: 0, floor: 5, isNew: false },
    { uid: 'seedmia001', base: 'mia_score', rarity: 'U', affixes: [{ k: 'heal', v: 20 }], plus: 0, floor: 7, isNew: true },
    { uid: 'seedpix001', base: 'tiger_claw', rarity: 'U', affixes: [{ k: 'score', v: 2 }], plus: 1, floor: 4, isNew: false },
    { uid: 'seedmono01', base: 'monol_mirror', rarity: 'L', affixes: [{ k: 'curse', v: 20 }, { k: 'life', v: 40 }], plus: 0, floor: 12, isNew: false },
    { uid: 'seedleaf01', base: 'oboro_leaf', rarity: 'N', affixes: [], plus: 0, floor: 2, isNew: false },
    { uid: 'seedham001', base: 'ham_pouch', rarity: 'N', affixes: [], plus: 0, floor: 6, isNew: false },
    { uid: 'seedeye001', base: 'suezo_lens', rarity: 'N', affixes: [], plus: 0, floor: 3, isNew: false },
    { uid: 'seedmua001', base: 'charm_mua', rarity: 'L', affixes: [{ k: 'heal', v: 15 }, { k: 'score', v: 1 }], plus: 0, floor: 10, isNew: false },
  ], shards: 46 };
  await page.evaluate(async (g) => { await RHYTHM_DUNGEON_STORE.update(() => ({ gear: g, loadout: { arm: 'seedband01', chest: 'seedplate1', charm: 'seedmua001' } })); }, gearSeed);
  // ビートクエストの公開(12/15)で、装備は共通のキーへ一度だけ写り、その後は共通のキーを読み書きする(台帳 追記40)。写した端末は共通のキーで、写していない端末は今のキーで確かめる
  check('装備の保存(写す前は mh_rhythm_dungeon_gear_v1・loadout_v1 / 写した後は mh_gear_common_v1・loadout_v1)', await page.evaluate(async () => {
    const mark = await storeGet('mh_gear_common_migrated_v1', null);
    if (mark && mark.v === 1) { const g = await storeGet('mh_gear_common_v1', null); const l = await storeGet('mh_gear_common_loadout_v1', null); return !!g && g.items.filter((x) => x.from === 'dungeon').length === 9 && !!l && !!l.dungeon && l.dungeon.chest === 'seedplate1'; }
    const g = await storeGet('mh_rhythm_dungeon_gear_v1', null); const l = await storeGet('mh_rhythm_dungeon_loadout_v1', null); return !!g && g.items.length === 9 && l && l.chest === 'seedplate1';
  }));
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  await screenIs(page, 'entry');
  check('入口に「装備」', !!(await page.$('[data-rhythm-dungeon-gear-open]')));
  await click(page, '[data-rhythm-dungeon-gear-open]');
  check('装備の画面(枠3つ・持ち物9つ)', await screenIs(page, 'gear') && await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-slot]').length === 3 && document.querySelectorAll('[data-rhythm-dungeon-item]').length === 9));
  await click(page, '[data-rhythm-dungeon-item="seedmia001"]');
  check('NEW の物を選ぶと NEW が外れる', await page.waitForFunction(() => !document.querySelector('[data-rhythm-dungeon-item="seedmia001"] .nw'), null, { timeout: 4000 }).then(() => true).catch(() => false));
  await shot(page, 'v2-9-gear');
  await click(page, '[data-rhythm-dungeon-wear]');
  check('付けるとお守りの枠が入れ替わる', await page.waitForFunction(() => RHYTHM_DUNGEON_STORE.get().loadout.charm === 'seedmia001', null, { timeout: 4000 }).then(() => true).catch(() => false));
  await click(page, '[data-rhythm-dungeon-item="seedleaf01"]');
  await click(page, '[data-rhythm-dungeon-salvage]');
  check('分解は2回押すと(1回目は かけら +2 の確かめ)', await page.evaluate(() => /かけら \+2/.test(document.querySelector('[data-rhythm-dungeon-salvage]')?.innerText || '')));
  await click(page, '[data-rhythm-dungeon-salvage]');
  check('分解すると持ち物が減り、かけら +2', await page.waitForFunction(() => { const g = RHYTHM_DUNGEON_STORE.get().gear; return g.items.length === 8 && g.shards === 48; }, null, { timeout: 4000 }).then(() => true).catch(() => false));
  await click(page, '[data-rhythm-dungeon-item="seedband01"]');
  await click(page, '[data-rhythm-dungeon-forge]');
  check('鍛える: もち肌 +2 → +3(かけら −12)', await page.waitForFunction(() => { const g = RHYTHM_DUNGEON_STORE.get().gear; return g.items.find((x) => x.uid === 'seedband01').plus === 3 && g.shards === 36; }, null, { timeout: 4000 }).then(() => true).catch(() => false));
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /入口へ戻る/.test(b.innerText))?.click());
  // 無限回廊: 装備で潜る(持ち込み)と素潜り
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ daily: { ...s.daily, counts: { ...s.daily.counts, endless: 0 } } })); });
  await openModeSelect(page);
  // 無限回廊はダンジョンの段の「無限」から(追記53・社長 12/15)
  await click(page, '[data-rhythm-mode-dungeon]');
  await screenIs(page, 'entry');
  await click(page, '[data-rhythm-dungeon-course="endless"]');
  check('無限回廊の入口に 装備で潜る / 素潜り', await screenIs(page, 'entry-endless') && await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-bare]').length === 2));
  await shot(page, 'v2-10-endless-entry');
  await click(page, '[data-rhythm-dungeon-start]');
  // 記録とランキングを見るため、この回は公開した後と同じ扱いにする(見る印の回は記録に入らない・別に確かめる)
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, preview: false } })); });
  check('装備で潜ると持ち込み(最大ライフ 1000 + 130 + 60)', await screenIs(page, 'map') && await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; return r.geared === true && r.loot.length === 3 && r.maxLife === 1190; }));
  await dive(page); await screenIs(page, 'reveal');
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 900000, maxCombo: 200, cleared: true, dungeonEndLife: 800 }); });
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, picksLeft: 0, offer: [], found: null, loot: [...s.run.loot.filter((x) => s.run.carried.includes(x.uid)), { uid: 'homeclaw01', base: 'tiger_claw', rarity: 'U', affixes: [{ k: 'boss', v: 9 }], plus: 0, floor: 1, isNew: true }] } })); });
  await screenIs(page, 'map');
  await click(page, '[data-rhythm-dungeon-retreat]'); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); // 1回確かめる窓(2026-12-22)
  check('帰還すると拾った物を持ち帰る(結果に1個)', await screenIs(page, 'result') && await page.evaluate(() => /拾った物を 1個 持ち帰った/.test(document.querySelector('[data-rhythm-dungeon="result"]')?.innerText || '') && RHYTHM_DUNGEON_STORE.get().gear.items.some((x) => x.uid === 'homeclaw01' && x.isNew)));
  check('装備ありの回は記録の endlessGear に入る(素潜りの endless は変えない)', await page.evaluate(() => { const b = RHYTHM_DUNGEON_STORE.get().best; return b.endlessGear && b.endlessGear.weekDepth === 1; }));
  await shot(page, 'v2-11-endless-result');
  await page.waitForTimeout(1500);
  check('装備ありの回は rhythm_dungeon_weekly_gear_put へ送る', gearPuts.length >= 1 && gearPuts[gearPuts.length - 1].p_depth === 1);
  await click(page, '[data-rhythm-dungeon="result"] .mhg-plate:not(.thin)');
  await screenIs(page, 'entry-endless');
  await click(page, '[data-rhythm-dungeon-ranking]');
  check('ランキングは 素潜り / 装備あり の2つ', await screenIs(page, 'ranking') && await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-rank-kind] button').length === 2));
  await page.waitForTimeout(600);
  await shot(page, 'v2-12-ranking');
  // ── 段4: ボスの仕掛け・消えるノーツ ──
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ daily: { ...s.daily, counts: { ...s.daily.counts, middle: 0 } }, last: null })); });
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  await screenIs(page, 'entry');
  await click(page, '[data-rhythm-dungeon-course="middle"]');
  await click(page, '[data-rhythm-dungeon-start]');
  await screenIs(page, 'map');
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => { const { total, ...r } = s.run; return { run: { ...r, floor: 5, cleared: 4, room: null, doors: [] } }; }); /* 前の形の回(total なし)で B5 のボス */ });
  await dive(page);
  check('ボスの階をめくると番人の仕掛けと、難易度に合った撃破の点が出る', await screenIs(page, 'reveal') && await page.evaluate(() => (() => { // 新しい見た目のボスの階は部品が替わり、名札の代わりに番人の力の名前と説明が並ぶ
    if (document.querySelector('[data-rhythm-dungeon-bossfx]')) return true; const box = document.querySelector('[data-rhythm-dungeon="reveal"][data-rfd-boss]'), fx = RHYTHM_DUNGEON_BOSS_FX_BY_ID[(RHYTHM_DUNGEON_STORE.get().run.room || {}).fx], text = (box?.innerText || '').replace(/[\u200b\s]/g, ''); return !!fx && text.includes(fx.name.replace(/\s/g, '')) && text.includes(fx.desc.replace(/\s/g, '')); })() && (() => { const hp = rhythmDungeonGuardHp(RHYTHM_DUNGEON_STORE.get().run.next.diffId); return hp >= 810000 && hp <= 900000 && (document.querySelector('[data-rhythm-dungeon="reveal"]')?.innerText || '').replace(/,/g, '').includes(`${hp}点で撃破`); })()));
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, room: { kind: 'boss', fx: 'dark', curses: [] } } })); });
  await page.waitForTimeout(300);
  await shot(page, 'v2-13-reveal-boss');
  await click(page, '[data-rhythm-dungeon-play]');
  await page.waitForTimeout(3000);
  check('重い足音: 演奏の上に何も重ならず、流れの速さの表が入る', await page.evaluate(() => !document.querySelector('[data-rhythm-dungeon-fx="dark"]') && typeof RHYTHM_SCROLL !== 'undefined' && Array.isArray(RHYTHM_SCROLL.points) && RHYTHM_SCROLL.points.length > 10));
  await shot(page, 'v2-14-play-stomp');
  // 止め絵を撮るときだけ: 足音で流れが変わる前後も見えるよう、数え読みが終わってから4秒おきにあと3枚(確かめる項目は変えない)
  if (SHOT_DIR) { for (const k of ['b', 'c', 'd']) { await page.waitForTimeout(4000); await shot(page, `v2-14${k}-play-stomp`); } }
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 950000, maxCombo: 300, cleared: true, dungeonEndLife: 700 }); });
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, found: null, picksLeft: 0, offer: [], room: { kind: 'curse', curses: ['hidden'] }, next: { songId: s.run.used[0], owner: s.run.used[0], diffId: 'HARD', level: 10, boss: false } } })); });
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  check('番人を撃破すると地図に一言', await screenIs(page, 'reveal') && await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run.slainCount === 1));
  await click(page, '[data-rhythm-dungeon-play]');
  await page.waitForTimeout(3000);
  check('消えるノーツ: 判定ラインの手前に帯', await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon-fx="hidden"]')));
  await shot(page, 'v2-15-play-hidden');
  // ── 段5: ビートPの店・助手の部屋(助手が一緒に叩く)・片手だけ ──
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 800000, maxCombo: 200, cleared: true, dungeonEndLife: 700 }); });
  await page.evaluate(async () => { await storeSet('mh_rhythm_event_points_v1', 1000, false); await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, found: null, picksLeft: 0, offer: [], room: null, next: null, note: '', floor: 8, cleared: 7, life: 400, shopDone: false, doors: [{ kind: 'shop' }, { kind: 'curse', curses: ['onehand'] }, { kind: 'normal' }] } })); });
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  await screenIs(page, 'map');
  await dive(page);
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="shop"]');
  await shot(page, 'v2-16-doors-shop');
  await enter(page);
  check('店: 品物は回復・強化3枚・落とし物', await screenIs(page, 'shop') && await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-shop]').length === 5));
  check('店: 持っているビートPを出す', await page.waitForFunction(() => /1,000/.test(document.querySelector('[data-rhythm-dungeon-wallet]')?.innerText || ''), null, { timeout: 4000 }).then(() => true).catch(() => false));
  await click(page, '[data-rhythm-dungeon-shop="heal"]');
  await shot(page, 'v2-17-shop');
  const P = await page.evaluate(() => RHYTHM_DUNGEON_SHOP_PRICES);
  await click(page, '[data-rhythm-dungeon-shop-buy]');
  check('店: 回復を買うとライフ +300・ビートPが減る', await page.waitForFunction((p) => RHYTHM_DUNGEON_STORE.get().run.life === 700 && /買った/.test(document.querySelector('[data-rhythm-dungeon-shop="heal"]')?.innerText || ''), P, { timeout: 4000 }).then(() => true).catch(() => false)
    && await page.evaluate(async (p) => (await storeGet('mh_rhythm_event_points_v1', 0, false)) === 1000 - p.heal, P));
  await click(page, '[data-rhythm-dungeon-shop="item"]');
  await click(page, '[data-rhythm-dungeon-shop-buy]');
  check('店: 落とし物を買うと拾った画面', await screenIs(page, 'found') && await page.evaluate(async (p) => (await storeGet('mh_rhythm_event_points_v1', 0, false)) === 1000 - p.heal - p.item, P));
  await click(page, '[data-rhythm-dungeon-found-next]');
  check('拾った画面の次は店へ戻る', await screenIs(page, 'shop'));
  await page.evaluate(async () => { await storeSet('mh_rhythm_event_points_v1', 10, false); });
  await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-shop^="boon:"]')?.click());
  await page.evaluate(async () => { const r = await RHYTHM_DUNGEON_STORE.buy(RHYTHM_DUNGEON_SHOP_PRICES.boon, (s) => { const id = s.run.shop.offer[0]; return rhythmDungeonShopBuy(s.run, 'boon', id); }); window.__mhShopNg = r; });
  check('店: ビートPが足りなければ買えない(潜りもビートPもそのまま)', await page.evaluate(async () => window.__mhShopNg && window.__mhShopNg.reason === 'points' && !RHYTHM_DUNGEON_STORE.get().run.shop.bought.includes('boon') && (await storeGet('mh_rhythm_event_points_v1', 0, false)) === 10));
  await click(page, '[data-rhythm-dungeon-shop-leave]');
  check('店を出ると地図(行に「ビートPの店」・次の階)', await screenIs(page, 'map') && await page.evaluate(() => /ビートPの店/.test(document.querySelector('[data-rhythm-dungeon="map"]')?.innerText || '') && RHYTHM_DUNGEON_STORE.get().run.floor === 9 && RHYTHM_DUNGEON_STORE.get().run.played > 0));
  // 助手の部屋
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, floor: 6, cleared: 5, doors: [{ kind: 'helper' }, { kind: 'normal' }, { kind: 'rest' }] } })); });
  await dive(page);
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="helper"]');
  await enter(page);
  check('助手の部屋: 次の階に助手が付く(地図に一言)', await screenIs(page, 'map') && await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run.buddyNext === true && /一緒に叩いて/.test(document.querySelector('[data-rhythm-dungeon-note]')?.innerText || '')));
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, doors: [{ kind: 'normal' }, { kind: 'rest' }] } })); });
  await dive(page);
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="normal"]');
  await enter(page);
  check('曲の画面に「わたしが叩くね」', await screenIs(page, 'reveal') && !!(await page.$('[data-rhythm-dungeon-buddy]')));
  await shot(page, 'v2-18-reveal-buddy');
  await click(page, '[data-rhythm-dungeon-play]');
  await page.waitForTimeout(3000);
  check('助手と一緒に: 演奏の上に助手のレーンと顔', await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon-fx="buddy"]') && !!document.querySelector('[data-rhythm-dungeon-fx="buddy-face"]')));
  check('助手と一緒に: 助手が叩いて判定が出る(何もしなくてもノーツが取れる)', await page.waitForFunction(() => { const h = window.__mhTestHooks; const r = h && h.rhythmNoteResults ? h.rhythmNoteResults() : null; return Array.isArray(r) && r.some((x) => x && x.judgment && x.judgment !== 'MISS'); }, null, { timeout: 15000, polling: 200 }).then(() => true).catch(() => false));
  check('演奏のライフの数字は整数(端数を出さない)', await page.evaluate(() => /^(\d+|DOWN)$/.test((document.querySelector('[data-rhythm-life-value]')?.innerText || '').trim())));
  await shot(page, 'v2-19-play-buddy');
  // 片手だけ(呪いの部屋)。演奏の中で力尽きて潜りが終わっていたら、この先は見ない
  if (!(await page.evaluate(() => !!RHYTHM_DUNGEON_STORE.get().run))) { check('助手の演奏のあとも潜りが続いている', false); }
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 800000, maxCombo: 200, cleared: true, dungeonEndLife: 700 }); });
  check('助手の部屋の印は演奏した階で外れる', await page.evaluate(() => !RHYTHM_DUNGEON_STORE.get().run.buddyNext));
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, found: null, picksLeft: 0, offer: [], room: { kind: 'curse', curses: ['onehand'] }, next: { songId: s.run.used[0], owner: s.run.used[0], diffId: 'HARD', level: 10, boss: false } } })); });
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  check('片手だけの呪いの印', await screenIs(page, 'reveal') && await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-curse]')?.dataset.rhythmDungeonCurse === 'onehand'));
  await click(page, '[data-rhythm-dungeon-play]');
  check('片手だけ: 演奏のノーツはぜんぶ左の3レーン', await page.waitForFunction(() => { const h = window.__mhTestHooks; const n = h && h.rhythmNotes ? h.rhythmNotes() : null; return Array.isArray(n) && n.length > 0 && n.every((x) => (x.subLane == null || Number(x.subLane) + (Number(x.subLaneWidth) || 2) <= 6) && (!x.slidePoints || x.slidePoints.every((p) => Number(p.lane) <= 2.5))); }, null, { timeout: 15000, polling: 300 }).then(() => true).catch(() => false));
  await page.waitForTimeout(7000);
  await shot(page, 'v2-20-play-onehand');
  check('ページのエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  await browser.close();
  console.log(ng ? `NG ${ng} 件` : '全部 OK');
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
