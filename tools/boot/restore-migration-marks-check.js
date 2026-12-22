#!/usr/bin/env node
// 引き継ぎの復元(data/mhsave-backup.js の共通の口)の見張り。
//   node tools/boot/restore-migration-marks-check.js
//   ① 移し替えの印は、バックアップに無ければ消す(前から遊んでいる端末でも)。ギフトなどを配った印・一覧の外は触らない
//   ② 移し替えの印をコードに足したら、一覧にも足す(取りこぼしの見張り)
//   ③ 途中で端末がいっぱいになったら、1つも変えずに「空きが足りない」と知らせる
//   ④ 本物のゲーム: 古いバックアップを戻すと、自己ベストが縮み・編成が戻り・プレイ時間がバックアップのもののまま残る
require('../shared-serve');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const { eventStorySeed } = require('./quiet-boot-seed');
const ROOT = path.resolve(__dirname, '../..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/data/mhsave-backup.js'), 'utf8');

// 印を一覧に入れない理由
const NOT_IN_LIST = {
  mh_assistant_masmon_tech2_migrated_v1: '元の保存を別のキーへ写すだけの印。動かなくても遊びの中身は変わらない',
  mh_monsuc_tech2_migrated_v1: '元の保存を別のキーへ写すだけの印。動かなくても遊びの中身は変わらない',
  mh_monsuc_rank_pending_migrated_v1: 'ランキングの送信待ちを写す印。消すと、古いバックアップの記録をもう1度送ってしまう',
};

// 容量に上限のある偽の localStorage(limit は値の文字数の合計)
function device(initial, limit = Infinity) {
  const store = new Map(Object.entries(initial));
  const total = (skip) => [...store].reduce((n, [k, v]) => (k === skip ? n : n + v.length), 0);
  const win = { location: { reload() {} }, blocked: 0, localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null), removeItem: (k) => { store.delete(k); }, key: () => null, length: 0,
    setItem: (k, v) => { if (total(k) + String(v).length > limit) throw new Error('QuotaExceededError'); store.set(k, String(v)); } } };
  win.mhBlockStorageWrites = () => { win.blocked += 1; };
  const doc = { addEventListener() {}, querySelectorAll: () => [], documentElement: {}, readyState: 'loading' };
  const ctx = { window: win, document: doc, MutationObserver: class { observe() {} }, setTimeout: () => 0 };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { win, store, apply: (data) => win.mhApplyBackupRestore(data, Object.keys(data).filter((k) => k.startsWith('mh_'))) };
}

console.log('① 印');
const LIST = [...(device({}).win.MH_MIGRATION_MARK_KEYS || [])];
{
  const veteran = { mh_onboarded: 'true', mh_breeder_name: '"前の端末"', mh_breeder_icon: '"Mocchi"' };
  const had = Object.fromEntries(LIST.map((k) => [k, 'true']));
  const d = device({ ...had, mh_onboarded: 'true', mh_sorashido_gift_v1: 'true', mh_rhythm_grand_open_gift_v1: 'true', mh_bgm_volume: '5' });
  d.apply({ ...veteran, mh_volume_curve_migrated_v1: 'true' });
  check('前から遊んでいる端末でも、バックアップに無い移し替えの印は消える', LIST.length > 20 && LIST.every((k) => d.store.has(k) === (k === 'mh_volume_curve_migrated_v1')), `${LIST.length}個`);
  check('配った印・一覧の外は消さない', d.store.has('mh_sorashido_gift_v1') && d.store.has('mh_rhythm_grand_open_gift_v1') && d.store.get('mh_bgm_volume') === '5');
  check('戻したあと、開き直すまで保存を止める', d.win.blocked === 1);
}

console.log('② 取りこぼし');
{
  const partsDir = path.join(ROOT, 'monster-hero/src/parts');
  const code = fs.readdirSync(partsDir).filter((f) => f.endsWith('.jsx')).map((f) => fs.readFileSync(path.join(partsDir, f), 'utf8')).join('\n');
  const found = [...new Set([...code.matchAll(/['"`](mh_[a-z0-9_]*(?:migrat|rescaled|restored|_default_|_split_|_kept_)[a-z0-9_]*)['"`]/g)].map((m) => m[1]))];
  const missing = found.filter((k) => !LIST.includes(k) && !NOT_IN_LIST[k]);
  check('コードにある移し替えの印は、全部一覧か「入れない理由」にある', found.length > 15 && missing.length === 0, missing.join(', ') || `${found.length}個`);
}

console.log('③ 端末がいっぱい');
{
  const before = { mh_gold: '5', mh_masu_mons: 'x'.repeat(400), mh_other: 'y'.repeat(300), mh_masu_migrated: 'true' };
  const d = device(before, 1000);
  let error = null;
  try { d.apply({ mh_breeder_name: '"n"', mh_gold: '999', mh_masu_mons: 'z'.repeat(900) }); } catch (e) { error = e; }
  check('入り切らないときは、端末のデータが1つも変わらない', !!error && JSON.stringify(Object.fromEntries([...d.store].sort())) === JSON.stringify(Object.fromEntries(Object.entries(before).sort())));
  check('空きが足りないと知らせる(保存も止めない)', /空きが足りない/.test(d.win.mhRestoreFailText(error, 'ちがう')) && d.win.mhRestoreFailText(new Error('x'), 'ちがう') === 'ちがう' && d.win.blocked === 0);
  const tight = device({ mh_a: 'x'.repeat(600), mh_b: '1' }, 1000);
  tight.apply({ mh_b: 'y'.repeat(600), mh_a: '1' });
  check('最後に収まるなら、書く順番のせいで失敗しない', tight.store.get('mh_b').length === 600 && tight.store.get('mh_a') === '1');
}

(async () => {
  console.log('④ 本物のゲーム');
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.addInitScript(() => {
      if (localStorage.getItem('mh_gold')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1']) put(k, true);
      put('mh_breeder_name', 'いまの端末'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 1);
    });
    await context.addInitScript(eventStorySeed());
    const page = await context.newPage();
    const url = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
    const loaded = () => page.waitForFunction(() => localStorage.getItem('mh_monster_roster_sets_migrated_v1') === 'true' && localStorage.getItem('mh_battle_score_shrink_migrated_v1') === 'true', null, { timeout: 60000 });
    const read = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), k);
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await loaded();
    const HOURS = 100 * 3600 * 1000, roster = ['Suezo', 'Mocchi', 'Tiger', 'Golem', 'Gali', 'Ham', 'Monol', 'Dino'];
    const old = await page.evaluate(({ HOURS, roster }) => {
      const data = { mh_onboarded: true, mh_breeder_name: '前の端末', mh_breeder_icon: 'Mocchi', mh_gold: 777, mh_hs_Normal: 123456789, mh_monster_roster: roster,
        mh_playtime_v1: { totalMs: HOURS, since: '2026-08-01', days: 50, today: { day: '2026-08-01', ms: 0 }, longest: { day: '2026-08-01', ms: 0 } } };
      for (const k of Object.keys(data)) data[k] = JSON.stringify(data[k]);
      window.mhApplyBackupRestore(data, Object.keys(data));
      return data;
    }, { HOURS, roster });
    check('保存を戻した直後', !!old && (await read('mh_gold')) === 777);
    await page.waitForTimeout(900);
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }).catch(() => {});
    await loaded();
    await page.waitForTimeout(1500);
    check('自己ベストが、いまの数え方に縮む', (await read('mh_hs_Normal')) === 123456, String(await read('mh_hs_Normal')));
    const sets = await read('mh_monster_roster_sets_v1');
    check('編成が、バックアップのものに戻る', sets.rosters[0].filter((x) => roster.includes(x)).length >= 6 && sets.rosters[0][0] === 'Suezo', JSON.stringify(sets.rosters[0]));
    const play = await read('mh_playtime_v1');
    check('プレイ時間と始めた日が、バックアップのもの', play.totalMs >= HOURS && play.totalMs < HOURS + 600000 && JSON.stringify(play.since).includes('2026-08-01'), JSON.stringify(play));
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
