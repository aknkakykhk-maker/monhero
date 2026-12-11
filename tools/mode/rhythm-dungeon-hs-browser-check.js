require('../shared-serve'); // :8899 が無ければ立てる
// ビートダンジョンのハクスラの追加(台帳 r1211-012)を実際のブラウザで通す。その1: 図鑑(装備の画面のタブ)/ その2: 刻印の名前とレア度の見た目 / その3: 付けている物との比べ / その4: 作り直し
// 公開の印が偽なので、見る印(mh_rhythm_dungeon_v2_preview_proto・mh_rhythm_dungeon_hs_preview_proto)を入れて開く。
//   node tools/mode/rhythm-dungeon-hs-browser-check.js            縦 390×844
//   SHOT_DIR=<フォルダ> SHOT_W=320 SHOT_H=568 node …            止め絵も撮る
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR || '';
const TAG = process.env.SHOT_TAG || `${W}x${H}`;
const HS_OFF = process.env.HS_OFF === '1'; // 見る印を入れずに開く(図鑑のタブが出ないこと)
let ng = 0;
const check = (name, ok, detail = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };
const seed = `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  localStorage.setItem('mh_rhythm_dungeon_v2_preview_proto', '1');
  ${HS_OFF ? "localStorage.removeItem('mh_rhythm_dungeon_hs_preview_proto');" : "localStorage.setItem('mh_rhythm_dungeon_hs_preview_proto', '1');"}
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

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.addInitScript(seed);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await openModeSelect(page);
  // 前からの持ち物(図鑑の記録は無い)と、図鑑の記録(持ち物に無い物も)
  const gearSeed = { items: [
    { uid: 'seedband01', base: 'mochi_band', rarity: 'N', affixes: [], plus: 2, floor: 3, isNew: false },
    { uid: 'seedplate1', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }], plus: 0, floor: 5, isNew: false },
    { uid: 'seedmua001', base: 'charm_mua', rarity: 'L', affixes: [{ k: 'heal', v: 15 }, { k: 'score', v: 1 }], plus: 0, floor: 10, isNew: false },
    { uid: 'seedband02', base: 'mochi_band', rarity: 'N', affixes: [{ k: 'score', v: 2 }], plus: 0, floor: 4, isNew: false },
  ], shards: 46 };
  await page.evaluate(async (g) => {
    await RHYTHM_DUNGEON_STORE.update(() => ({ gear: g, loadout: { arm: 'seedband01', chest: 'seedplate1', charm: 'seedmua001' }, codex: { seen: { mochi_band: 5, suezo_lens: 2, ham_pouch: 3, tiger_claw: 1, mia_score: 1 } } }));
    await RHYTHM_DUNGEON_STORE.load();
  }, gearSeed);
  check('保存は新しいキー mh_rhythm_dungeon_collection_v1', await page.evaluate(async () => { const c = await storeGet('mh_rhythm_dungeon_collection_v1', null); return !!c && c.seen.mochi_band === 5; }));
  await click(page, '[data-rhythm-mode-dungeon]');
  await screenIs(page, 'entry');
  await click(page, '[data-rhythm-dungeon-gear-open]');
  check('装備の画面', await screenIs(page, 'gear'));
  const hasTab = await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon-gear-tab="codex"]'));
  if (HS_OFF) {
    check('見る印が無いときは図鑑のタブを出さない', !hasTab);
  } else {
    check('見る印があると図鑑のタブ', hasTab);
    await click(page, '[data-rhythm-dungeon-gear-tab="codex"]');
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => ({
      all: document.querySelectorAll('[data-rhythm-dungeon-codex]').length,
      got: document.querySelectorAll('[data-rhythm-dungeon-codex][data-got="1"]').length,
      head: document.querySelector('.mhdg-cdx-n')?.innerText || '',
    }));
    check('図鑑: 記録5つ + 前からの持ち物2つ(もち肌は重ならない)で 7 つ', info.got === 7 && /7\s*\/\s*\d+/.test(info.head.replace(/\n/g, '')), JSON.stringify(info));
    await click(page, '[data-rhythm-dungeon-codex="mochi_band"]');
    check('拾った物: 効果と拾った数', await page.evaluate(() => /最大ライフ \+100/.test(document.querySelector('[data-rhythm-dungeon-codex-detail]')?.innerText || '') && /拾った数 5/.test(document.querySelector('[data-rhythm-dungeon-codex-detail]')?.innerText || '')));
    await shot(page, 'hs1-codex');
    await click(page, '[data-rhythm-dungeon-codex="guard_crown"]');
    check('まだの物: 名前を出さず手がかり', await page.evaluate(() => { const t = document.querySelector('[data-rhythm-dungeon-codex-detail]')?.innerText || ''; return /？？？/.test(t) && /B10 から先のボス/.test(t) && !/欠けた番人の冠/.test(t); }));
    await shot(page, 'hs1-codex-unknown');
    check('字が枠からはみ出さない(図鑑の札の名前)', await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-codex] .nm')].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis')));
    // 潜りを終えると図鑑へ足す(拾った物だけ。持ち込んだ物は数えない)
    await page.evaluate(async () => {
      const run = { ...rhythmDungeonNewRun('middle', Date.now(), RHYTHM_DUNGEON_STORE.today(), true), carried: ['seedband01'], loot: [{ uid: 'seedband01', base: 'mochi_band', rarity: 'N', affixes: [], plus: 2, floor: 1 }, { uid: 'newgreen01', base: 'oboro_leaf', rarity: 'N', affixes: [], plus: 0, floor: 2, isNew: true }] };
      await RHYTHM_DUNGEON_STORE.update((s) => rhythmDungeonCloseRun(s, rhythmDungeonRetreat({ ...run, next: null })));
    });
    // その2: 刻印の名前(装備の中身)とレア度の枠
    await click(page, '[data-rhythm-dungeon-gear-tab="all"]');
    await click(page, '[data-rhythm-dungeon-item="seedmua001"]');
    check('装備の中身: 刻印の名前(癒やしの みゅあのお守り・星)', await page.evaluate(() => (document.querySelector('[data-rhythm-dungeon-item-name]')?.innerText || '') === '癒やしの みゅあのお守り・星'));
    check('持ち物の札: 伝説は金の枠・レアは紫の枠', await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon-item="seedmua001"].rf-L') && !!document.querySelector('[data-rhythm-dungeon-item="seedplate1"].rf-R')));
    await shot(page, 'hs2-gear-names');
    // その3: 付けていない物を選ぶと、いまの腕と比べた ▲▼
    await click(page, '[data-rhythm-dungeon-item="seedband02"]');
    const cmp = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-compare] p')].map((p) => p.innerText.replace(/\s+/g, ' ').trim()));
    check('比べ: いまの腕と比べて ▼ 最大ライフ・▲ 点数', cmp.some((t) => /いまの腕「頑丈な もち肌の腕輪」と比べて|いまの腕「もち肌の腕輪」と比べて/.test(t)) && cmp.includes('▼ 最大ライフ −20') && cmp.includes('▲ 点数 +2%'), JSON.stringify(cmp));
    await shot(page, 'hs3-gear-compare');
    // その4: 作り直し(番人の石の胸当て レア・刻印1つ → かけら 24)
    await click(page, '[data-rhythm-dungeon-item="seedplate1"]');
    check('作り直し: 刻印の行に「作り直す」', await page.evaluate(() => /作り直す/.test(document.querySelector('[data-rhythm-dungeon-reforge="0"]')?.innerText || '')));
    await click(page, '[data-rhythm-dungeon-reforge="0"]');
    check('作り直し: 1回目は値段(かけら 24)', await page.evaluate(() => /かけら 24/.test(document.querySelector('[data-rhythm-dungeon-reforge="0"]')?.innerText || '')));
    await shot(page, 'hs4-reforge-armed');
    await click(page, '[data-rhythm-dungeon-reforge="0"]');
    check('作り直し: 2回目で刻印が変わり、かけら −24(保存も)', await page.waitForFunction(async () => { const g = await storeGet('mh_rhythm_dungeon_gear_v1', null); return g && g.shards === 22 && g.items.find((x) => x.uid === 'seedplate1').affixes.length === 1; }, null, { timeout: 4000 }).then(() => true).catch(() => false));
    await shot(page, 'hs4-reforge-done');
    check('潜りを終えると拾った物が図鑑に足される(持ち込んだ物は数えない)', await page.evaluate(async () => { const c = await storeGet('mh_rhythm_dungeon_collection_v1', null); return c.seen.oboro_leaf === 1 && c.seen.mochi_band === 5; }));
    // 拾った画面(伝説・刻印2つ)
    await page.evaluate(async () => {
      const it = { uid: 'hsfoundL01', base: 'guard_crown', rarity: 'L', affixes: [{ k: 'curse', v: 25 }, { k: 'boss', v: 12 }], plus: 0, floor: 10, isNew: true };
      const worn = { uid: 'hswornP01', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }], plus: 0, floor: 5, isNew: false };
      const run = { ...rhythmDungeonNewRun('middle', Date.now(), RHYTHM_DUNGEON_STORE.today(), true), floor: 10, cleared: 10, loot: [worn, it], gear: { chest: worn.uid }, found: it };
      await RHYTHM_DUNGEON_STORE.update(() => ({ run, last: null }));
    });
    await openModeSelect(page);
    await click(page, '[data-rhythm-mode-dungeon]');
    check('拾った画面: 名前に刻印の言葉・伝説の光', await screenIs(page, 'found') && await page.evaluate(() => (document.querySelector('[data-rhythm-dungeon-item-name]')?.innerText || '') === '魔除けの 欠けた番人の冠・討伐' && !!document.querySelector('.mhdg-loot-art.shine-L')));
    check('拾った画面: 名前が枠からはみ出さない', await page.evaluate(() => { const e = document.querySelector('[data-rhythm-dungeon-item-name]'); return !!e && e.scrollWidth <= e.clientWidth + 1; }));
    await shot(page, 'hs2-found-legend');
    check('拾った画面: いまの胸と比べた ▲▼', await page.evaluate(() => { const t = document.querySelector('[data-rhythm-dungeon-compare]')?.innerText || ''; return /いまの胸「頑丈な 番人の石の胸当て」と比べて/.test(t) && /▼\s*最大ライフ −60/.test(t) && /▲\s*ボスの階の減り −12%/.test(t); }));
    check('拾った画面: 比べの行が枠からはみ出さない', await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-compare] p')].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis')));
  }
  if (HS_OFF) {
    await page.evaluate(async () => {
      const it = { uid: 'hsfoundL02', base: 'guard_crown', rarity: 'L', affixes: [{ k: 'curse', v: 25 }, { k: 'boss', v: 12 }], plus: 0, floor: 10, isNew: true };
      const run = { ...rhythmDungeonNewRun('middle', Date.now(), RHYTHM_DUNGEON_STORE.today(), true), floor: 10, cleared: 10, loot: [it], found: it };
      await RHYTHM_DUNGEON_STORE.update(() => ({ run, last: null }));
    });
    await openModeSelect(page);
    await click(page, '[data-rhythm-mode-dungeon]');
    check('見る印が無いときは元の名前・光も無し', await screenIs(page, 'found') && await page.evaluate(() => (document.querySelector('[data-rhythm-dungeon-item-name]')?.innerText || '') === '欠けた番人の冠' && !document.querySelector('.mhdg-loot-art.shine-L')));
  }
  check('画面の失敗が出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  await browser.close();
  console.log(ng ? `NG ${ng} 件` : '全部 OK');
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
