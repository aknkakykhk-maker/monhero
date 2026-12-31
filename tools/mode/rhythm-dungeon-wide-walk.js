// ダンジョン・無限回廊の画面を、入口から順に1つずつ開いていく道筋(社長 12/17「横画面を全部作り直す」「縦横ボタンをいつでも」)。
// 写真を撮る道具(rhythm-dungeon-turn-shots.js)と、横画面の重なりを測る検査(rhythm-dungeon-wide-browser-check.js)が同じ道筋を使う。
//   walk(page, { url, rotate, visit }) … 画面を開くたびに await visit(name) を呼ぶ
//     rotate … 縦の大きさで開き、各画面で縦横ボタン(data-rhythm-orientation-toggle)を押して横にする(端末が縦のまま絵を回す形。社長のスマホと同じ)
// 保存データ(mh_*)は撮るブラウザの中だけ。めくる曲・落とし物は運しだいなので、画面を出すために保存の中身(run)を検査のブラウザの中で差し替える。
'use strict';

// 撮るブラウザの最初の保存データ(チュートリアル・案内は見たことにする)
const { passTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const SEED = `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
})();
${eventStorySeed().content}`; // 期間中のお話・HOME の案内も「見た」にする(画面を覆って押せなくなる)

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
const screenIs = (page, id) => page.waitForSelector(`[data-rhythm-dungeon="${id}"]`, { timeout: 8000 }).then(() => true).catch(() => false);
const click = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
// 新しい階の数(12/17・更新から)は、潜ると先に曲の3択が出る。1曲目を選んで曲の始まりへ進む
const chooseSong = async (page) => {
  if (!(await page.$('[data-rhythm-dungeon="choose"]'))) return false;
  await click(page, '[data-rhythm-dungeon-song]');
  await page.waitForTimeout(200);
  await click(page, '[data-rhythm-dungeon-choose]');
  await page.waitForTimeout(400);
  return true;
};
const setRun = (page, patch) => page.evaluate(async (p) => { await RHYTHM_DUNGEON_STORE.update((s) => (s.run ? { run: { ...s.run, ...p } } : null)); }, patch);

// 縦横ボタンで横にする(もう横なら何もしない)。出た案内(持ち替えてください)はタップで閉じる
const turnWide = async (page) => {
  const already = await page.evaluate(() => typeof orientationIsLandscape === 'function' && orientationIsLandscape());
  if (already) return true;
  const ok = await click(page, '[data-rhythm-dungeon] [data-rhythm-orientation-toggle]');
  await page.waitForTimeout(700);
  await click(page, '[data-rhythm-orientation-note]');
  await page.waitForTimeout(300);
  return ok && await page.evaluate(() => typeof orientationIsLandscape === 'function' && orientationIsLandscape());
};

// トップからモンヒロビート → ダンジョンの札。潜っている途中なら、その続きの画面が開く
const openDungeon = async (page, url, rotate) => {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('TAP TO START')); b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.waitForTimeout(2200);
  await passTitle(page, { by: 'pointerdown' });
  await page.waitForTimeout(2200);
  await closeOverlays(page);
  await page.evaluate(() => document.querySelector('button[aria-label="モンヒロビート"]')?.click());
  await page.waitForSelector('[data-rhythm-mode-dungeon]', { timeout: 30000 }).catch(() => {});
  await closeOverlays(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  await page.waitForSelector('[data-rhythm-dungeon]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
  if (rotate) await turnWide(page);
};

// 画面を順に開く。visit(name) の name は写真の名前にもなる(番号の順に並ぶ)
// part … 'dungeon'(ダンジョンと装備)/ 'endless'(無限回廊)。渡さなければ両方
const walk = async (page, { url, rotate = false, visit, log = () => {}, part = '' }) => {
  const at = async (id, name) => {
    if (!(await screenIs(page, id))) { log(`画面 ${id} が開けなかった(${name})`); return false; }
    if (rotate) await turnWide(page);
    await page.waitForTimeout(500);
    await visit(name, id);
    return true;
  };
  const go = () => openDungeon(page, url, rotate);

  if (part !== 'endless') {
  // ── ダンジョン ──
  await go();
  await click(page, '[data-rhythm-dungeon-course="middle"]');
  await at('entry', '01-entry');
  await click(page, '[data-rhythm-dungeon-start]');
  await at('map', '02-map');
  await click(page, '[data-rhythm-dungeon-dive]');
  // 新しい階の数: 曲の3択(12/17)
  if (await screenIs(page, 'choose')) { await at('choose', '03-choose'); await chooseSong(page); }
  await at('reveal', '03-reveal');
  // 1階を越えたことにする(演奏の結果)。強化を選ぶ画面へ
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 900000, maxCombo: 200, cleared: true, dungeonEndLife: 700 }); });
  await setRun(page, { found: null });
  await go();
  await at('pick', '04-pick');
  // 落とし物を拾った画面(宝箱から出た物も同じ画面)
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => { if (!s.run) return null; const it = { uid: 'wideshot01', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }, { k: 'boss', v: 10 }], plus: 0, floor: 2, isNew: true }; const band = { uid: 'wideshot02', base: 'mochi_band', rarity: 'N', affixes: [], plus: 0, floor: 1, isNew: false }; return { run: { ...s.run, loot: [band, it], gear: { arm: 'wideshot02' }, found: it } }; }); });
  await go();
  await at('found', '05-found');
  // 分かれ道(扉を選ぶ)。呪いの扉を選んだところ
  await setRun(page, { found: null, picksLeft: 0, offer: [], next: null, room: null, swap: false, note: '', floor: 2, cleared: 1, life: 700, doors: [{ kind: 'normal' }, { kind: 'curse', curses: ['mirror'] }, { kind: 'rest' }] });
  await go();
  await click(page, '[data-rhythm-dungeon-dive]');
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-door="curse"]');
  await at('doors', '06-doors');
  // 店
  await page.evaluate(async () => { await storeSet('mh_rhythm_event_points_v1', 1000, false); });
  await setRun(page, { next: null, room: null, floor: 2, cleared: 1, shopDone: false, doors: [{ kind: 'shop' }, { kind: 'normal' }] });
  await go();
  await click(page, '[data-rhythm-dungeon-dive]');
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-door="shop"]');
  await click(page, '[data-rhythm-dungeon-enter]');
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-shop="heal"]');
  await at('shop', '07-shop');
  await click(page, '[data-rhythm-dungeon-shop-leave]');
  // 番人の前室
  await setRun(page, { shop: null, next: null, room: null, floor: 2, cleared: 1, boons: ['life200', 'heal80'], doors: [{ kind: 'ante' }, { kind: 'normal' }] });
  await go();
  await click(page, '[data-rhythm-dungeon-dive]');
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-door="ante"]');
  await click(page, '[data-rhythm-dungeon-enter]');
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-swap="heal80"]');
  await at('ante', '08-ante');
  // ボスの階の始まり(曲をめくった所)
  await setRun(page, { swap: false, picksLeft: 0, offer: [], doors: null, floor: 3, cleared: 2, next: null, room: null, choices: null });
  await go();
  await click(page, '[data-rhythm-dungeon-dive]');
  await chooseSong(page);
  await at('reveal', '09-reveal-boss');
  // 帰還(結果)
  await setRun(page, { next: null });
  await go();
  await click(page, '[data-rhythm-dungeon-retreat]'); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); // 1回確かめる窓(2026-12-22)
  await at('result', '10-result');

  // ── 装備(違う遊び) ──
  await go();
  if (await click(page, '[data-rhythm-dungeon-gear-open]')) await at('gear', '11-gear');

  }
  if (part === 'dungeon') return;
  // ── 無限回廊 ──
  await go();
  await click(page, '[data-rhythm-dungeon-course="endless"]');
  await at('entry-endless', '12-endless-entry');
  await click(page, '[data-rhythm-dungeon-start]');
  await at('map', '13-endless-map');
  await click(page, '[data-rhythm-dungeon-dive]');
  if (await click(page, '[data-rhythm-dungeon-door]')) { await page.waitForTimeout(300); await click(page, '[data-rhythm-dungeon-enter]'); }
  await chooseSong(page);
  await at('reveal', '14-endless-reveal');
  await setRun(page, { next: null, picksLeft: 0, offer: [], found: null });
  await go();
  await click(page, '[data-rhythm-dungeon-retreat]'); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); // 1回確かめる窓(2026-12-22)
  await at('result', '15-endless-result');
};

module.exports = { SEED, walk, openDungeon, turnWide, screenIs, click, setRun, closeOverlays, chooseSong };
