require('../shared-serve'); // :8899 が無ければ立てる
// タクティクス系のランキングを、タクティクスに無い難易度(GOD など)を持ったまま開いても
// 画面ごと落ちないかを確かめる(2026-12-06 社長の実機「unknown ranking difficulty: TacticsProBetaGOD / 場所 root」)。
//  1. 前に選んでいた難易度を GOD にしてから、モード選びのタクティクスプロの「ランキング」を押す
//     → 落ちず、タクティクスの難易度(Normal)のタブで開く
//  2. 開いた画面のまま、見ている難易度を GOD にする(覚えた選択が壊れていた場合)
//     → 落ちず、その画面の中に「この難易度のランキングはありません」を出す
// 止め絵: SHOT_DIR を渡すとそこへ撮る(docs/progress/ へ置く用)
//   node tools/ranking/tactics-ranking-unknown-difficulty-check.js
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const path = require('path');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '';
const SHOT_TAG = process.env.SHOT_TAG || 'after';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ' — ' + detail : ''}`); };

const seed = () => {
  const put = (key, value) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value)); };
  put('mh_breeder_name', 'テスト');
  put('mh_breeder_icon', 'Mocchi');
  put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true);
  put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_masu_migrated', true);
};

// MonsterHeroGame の useState を、いまの値で探して書き換える(検査専用)。
// nth: 同じ値の useState が複数あるときの順番(difficulty は 'Normal' の1つ目、rankingViewDiff は2つ目)
const setHookState = (page, current, next, nth) => page.evaluate(({ current, next, nth }) => {
  const rootEl = document.getElementById('root');
  const key = Object.keys(rootEl).find(k => k.startsWith('__reactContainer'));
  let fiber = rootEl[key];
  const stack = [fiber];
  let target = null;
  while (stack.length) {
    const f = stack.pop();
    if (!f) continue;
    if (typeof f.type === 'function' && f.type.name === 'MonsterHeroGame') { target = f; break; }
    if (f.sibling) stack.push(f.sibling);
    if (f.child) stack.push(f.child);
  }
  if (!target) return 'no-component';
  let hook = target.memoizedState, seen = 0;
  while (hook) {
    if (hook.queue && hook.queue.dispatch && hook.memoizedState === current) {
      if (seen === nth) { hook.queue.dispatch(next); return 'ok'; }
      seen++;
    }
    hook = hook.next;
  }
  return 'no-hook';
}, { current, next, nth });

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
  const fatal = [];
  page.on('pageerror', e => fatal.push(e.message));
  await page.addInitScript(seed);
  await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const down = (f) => page.evaluate((s) => {
    const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`)
      : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text));
    if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return !!b;
  }, f);
  await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
  await down({ text: 'TAP TO START' });
  await page.waitForTimeout(2500);
  await waitTitle(page, { timeout: 40000 });
  await passTitle(page, { by: 'pointerdown' });
  await page.waitForTimeout(3000);
  for (let i = 0; i < 8; i++) {
    const closed = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => /受け取|閉じる|あとで|スキップ|^確認$/.test(x.textContent.trim()));
      if (b) b.click();
      return !!b;
    });
    await page.waitForTimeout(600);
    if (!closed) break;
  }
  await page.evaluate(() => { const b = document.querySelector('button[aria-label="モンヒロバトル"]'); if (b) b.click(); });
  await page.waitForTimeout(600);
  await page.evaluate(() => { const b = document.querySelector('[data-battle-system="systemTactics"]'); if (b) b.click(); });
  await page.waitForTimeout(1500);

  // 1. 前に選んでいた難易度を GOD にしてから、タクティクスプロの「ランキング」を押す
  const set1 = await setHookState(page, 'Normal', 'GOD', 0);
  await page.waitForTimeout(500);
  const linked = await page.evaluate(() => { const b = document.querySelector('[data-mode-ranking-link="tacticsPro"]'); if (b) b.click(); return !!b; });
  await page.waitForTimeout(2500);
  const rootError = () => page.evaluate(() => /unknown ranking difficulty/.test(document.body.innerText));
  const err1 = await rootError();
  const tabs1 = await page.evaluate(() => !!document.querySelector('[data-score-ranking-tabs]'));
  if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `tactics-ranking-god-${SHOT_TAG}-1-open.png`) });
  check('前の難易度 GOD のままタクティクスプロのランキングを開ける', set1 === 'ok' && linked && !err1 && tabs1,
    `state=${set1} / link=${linked} / エラー画面=${err1} / タブ=${tabs1}`);

  // 2. 開いたまま、見ている難易度を GOD にする(壊れた選択が来た場合)
  let set2 = 'skip', err2 = err1, msg2 = false;
  if (!err1) {
    set2 = await setHookState(page, 'Normal', 'GOD', 0);
    await page.waitForTimeout(1200);
    err2 = await rootError();
    msg2 = await page.evaluate(() => !!document.querySelector('[data-score-ranking-unknown-diff]') && document.body.innerText.includes('この難易度のランキングはありません'));
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `tactics-ranking-god-${SHOT_TAG}-2-unknown.png`) });
  }
  check('知らない難易度でも画面ごと落ちず「この難易度のランキングはありません」を出す', set2 === 'ok' && !err2 && msg2,
    `state=${set2} / エラー画面=${err2} / 案内=${msg2}`);
  check('致命的なJSエラーが出ない', fatal.length === 0 && !err2, fatal.slice(0, 2).join(' / '));

  const ng = results.filter(r => !r).length;
  console.log(`\n${results.length - ng}/${results.length} 項目が成功`);
  await browser.close();
  process.exit(ng ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
