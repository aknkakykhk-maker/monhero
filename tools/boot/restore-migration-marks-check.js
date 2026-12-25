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
    getItem: (k) => (store.has(k) ? store.get(k) : null), removeItem: (k) => { store.delete(k); }, key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; },
    setItem: (k, v) => { if (total(k) + String(v).length > limit) throw new Error('QuotaExceededError'); store.set(k, String(v)); } } };
  win.mhBlockStorageWrites = () => { win.blocked += 1; };
  const doc = { addEventListener() {}, querySelectorAll: () => [], documentElement: {}, readyState: 'loading' };
  const ctx = { window: win, document: doc, MutationObserver: class { observe() {} }, setTimeout: () => 0 };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { win, store, apply: (data) => win.mhApplyBackupRestore(data, Object.keys(data).filter((k) => k.startsWith('mh_'))) };
}

console.log('① 印');
const LIST = [...(device({}).win.MH_MIGRATION_MARK_KEYS || [])];
const SHRINK = 'mh_battle_score_shrink_migrated_v1', LEFT = 'mh_restore_score_leftover_v1';
{
  const veteran = { mh_onboarded: 'true', mh_breeder_name: '"前の端末"', mh_breeder_icon: '"Mocchi"' };
  const had = Object.fromEntries(LIST.map((k) => [k, 'true']));
  const other = { mh_onboarded: 'true', mh_sorashido_gift_v1: 'true', mh_rhythm_grand_open_gift_v1: 'true', mh_other: '5' };
  // 移し替える元のキーを全部持った古いバックアップ
  const SOURCES = ['mh_rhythm_best_v1', 'mh_extreme_clears_INFERNO', 'mh_monster_roster', 'mh_se_volume', 'mh_bgm_volume', 'mh_bgm_arrangement', 'mh_rhythm_settings_v1', 'mh_battle_fx_v1', 'mh_rhythm_dungeon_gear_v1', 'mh_assistant_life_daily_v1',
    'mh_assistant_life_room_v1', 'mh_assistant_life_ui_v2', 'mh_assistant_masmon_train_v1', 'mh_card_pack_pity_v1', 'mh_card_point_v1', 'mh_rhythm_event_points_v1', 'mh_bond_xp', 'mh_masu_mons', 'mh_gold', 'mh_breeder_points', 'mh_breeder_xp', 'mh_hs_Normal', 'mh_changelog_seen_ids_update'];
  const full = device({ ...had, ...other });
  full.apply({ ...veteran, ...Object.fromEntries(SOURCES.map((k) => [k, '1'])), mh_volume_curve_migrated_v1: 'true' });
  const stayed = LIST.filter((k) => full.store.has(k));
  check('元のキーがバックアップにあれば、無い印は消える(前から遊んでいる端末でも)', LIST.length > 20 && stayed.join() === 'mh_volume_curve_migrated_v1', `${LIST.length}個・残った物 ${stayed.join()}`);
  check('配った印・一覧の外は消さない', full.store.has('mh_sorashido_gift_v1') && full.store.has('mh_rhythm_grand_open_gift_v1') && full.store.get('mh_other') === '5');
  check('戻したあと、開き直すまで保存を止める', full.win.blocked === 1);
  // 元のキーが無いバックアップでは、端末に残った「もう移し替えた記録」に2回目を走らせない
  const none = device({ ...had, ...other });
  none.apply(veteran);
  check('元のキーがバックアップに無ければ、印は1つも消さない', LIST.every((k) => none.store.has(k)), LIST.filter((k) => !none.store.has(k)).join());
  const half = device({ ...had }); half.apply({ ...veteran, mh_bgm_volume: '50', mh_breeder_points: '3', mh_card_point_v1: '9', mh_bond_xp: '{"Mocchi":5}' });
  check('元のキーがそろっていないときも消さない(音量の片方だけ・ポイントだけ など)', LIST.every((k) => k === 'mh_masu_migrated' || half.store.has(k)), LIST.filter((k) => !half.store.has(k)).join());
  const withMasu = device({ ...had, mh_masu_mons: '[{"id":"a"}]' }); withMasu.apply({ ...veteran, mh_bond_xp: '{"Mocchi":5}', mh_gold: '9' });
  check('マスモンより前のバックアップは、端末にマスモンがいるとき移し替えを動かさない(増え続けない)', withMasu.store.has('mh_masu_migrated') && withMasu.store.has('mh_masu_level_cap_migrated_v1'));
  // スコアの縮め直し: 端末に残ったキーを控える。続けて2回復元しても、控えが正しい
  const score = device({ [SHRINK]: 'true', mh_hs_Hard: '5000', mh_extreme_hs_GOD: '800000', mh_rank_Hard: '[]', 'mh_rank_Tactics-Hard': '[]', mh_hs_Normal: '5000' });
  score.apply({ ...veteran, mh_hs_Normal: '123456789' });
  const left = () => JSON.parse(score.store.get(LEFT) || 'null');
  check('縮め直し: 端末に残ったスコアのキーを控える', !score.store.has(SHRINK) && left().sort().join() === 'mh_extreme_hs_GOD,mh_hs_Hard,mh_rank_Hard', JSON.stringify(left()));
  score.apply({ ...veteran, mh_hs_Normal: '1', mh_hs_Hard: '9000000' });
  check('縮め直し: 開き直す前にもう1度復元しても、戻した物だけが控えから外れる', left().sort().join() === 'mh_extreme_hs_GOD,mh_rank_Hard', JSON.stringify(left()));
  // 縮め直しが済む前に取ったバックアップを、別の端末へ戻す: バックアップの中の控え(もう縮んでいる)も引き継ぐ
  const moved = device({ [SHRINK]: 'true', mh_pro_hs_Hard: '700' });
  moved.apply({ ...veteran, mh_hs_Normal: '123456789', mh_hs_Hard: '5000', [LEFT]: '["mh_hs_Hard"]' });
  check('縮め直し: 済む前に取ったバックアップの控えも引き継ぐ', JSON.parse(moved.store.get(LEFT)).sort().join() === 'mh_hs_Hard,mh_pro_hs_Hard', moved.store.get(LEFT));
  score.apply({ ...veteran, mh_hs_Normal: '5000', [SHRINK]: 'true' });
  check('縮め直し: 縮め終えたバックアップなら、控えは要らない', score.store.get(SHRINK) === 'true' && !score.store.has(LEFT));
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
    // 端末に残る「もう移し替えた記録」(バックアップには無い)
    const kept = { mh_hs_Hard: 5000, mh_extreme_hs_GOD: 800000, mh_rank_Hard: [{ userName: 'a', score: 5000, level: 1, hero: 'x', party: [], clearId: 'c1', at: 1, nationalSaved: false }],
      mh_rhythm_best_v1: { 'song-x': { HELL: { bestScore: 1050000, played: true } } }, mh_breeder_points: 7, mh_se_volume: 55, mh_bgm_volume: 44,
      mh_quick_hs_Hard: 4000, mh_pro_hs_Hard: 3000, mh_species_challenge_progress_v1: { species: { mocchi: { cleared: {}, records: { Hard: { bestScore: 6000 } } } } }, mh_card_pack_pity_v1: { p1: 3 }, mh_card_point_v1: 40, mh_rhythm_event_points_v1: 900,
      mh_masu_mons: [{ id: 'k1', baseId: 'Mocchi', name: '残った子', bondXp: 5000, colors: [], levelCap: 100, rebirthCount: 5, reincarnateCount: 0, distAptPoints: 54, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], fusionHistory: [], createdAt: 1 }] };
    await page.evaluate((v) => { for (const [k, x] of Object.entries(v)) localStorage.setItem(k, JSON.stringify(x)); }, kept);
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
    // 数の入った所を全部ならべて比べる(起動のときの整形で項目が足されるのは構わない。元の数が変わらないこと)
    const nums = (v, at = '') => (typeof v === 'number' ? [[at, v]] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => nums(x, `${at}/${k}`)) : []);
    const nowKept = await page.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, JSON.parse(localStorage.getItem(k))])), Object.keys(kept));
    check('バックアップに無くて端末に残った自己ベスト・送信待ちが、二重に縮まない', nowKept.mh_hs_Hard === 5000 && nowKept.mh_extreme_hs_GOD === 800000 && nowKept.mh_rank_Hard[0].score === 5000, JSON.stringify([nowKept.mh_hs_Hard, nowKept.mh_extreme_hs_GOD, nowKept.mh_rank_Hard[0].score]));
    check('HELL の自己ベスト・ポイント・音量も、端末に残った物は変わらない', nowKept.mh_rhythm_best_v1['song-x'].HELL.bestScore === 1050000 && nowKept.mh_breeder_points === 7 && nowKept.mh_se_volume === 55 && nowKept.mh_bgm_volume === 44, JSON.stringify([nowKept.mh_breeder_points, nowKept.mh_se_volume, nowKept.mh_bgm_volume]));
    const moved = Object.keys(kept).flatMap((k) => { const now = new Map(nums(nowKept[k])); return nums(kept[k]).filter(([at, n]) => now.get(at) !== n).map(([at, n]) => `${k}${at}: ${n}→${now.get(at)}`); });
    check('端末に残った記録の数が、1つも変わらない', moved.length === 0, moved.join(' / ') || `${Object.keys(kept).length}キー`);
    // 縮め直しの途中で閉じた・書けなかったときも、次の起動でちょうど1回だけ縮む(本物の関数・メモリの保存で)
    const stop = await page.evaluate(async (LEFT) => {
      const mem = new Map([['mh_hs_Normal', 123456789], ['mh_hs_Hard', 5000], [LEFT, ['mh_hs_Hard']]]);
      const get = async (k, d) => (mem.has(k) ? mem.get(k) : d), list = async (p) => [...mem.keys()].filter((k) => k.startsWith(p)), out = [];
      const run = async (fail) => { await migrateBattleScoresToShrunk(get, async (k, v) => { mem.set(k, v); return true; }, list, async (entries, g, set) => { if (fail) return false; for (const e of entries) await set(e.key, e.next); return true; }); out.push([mem.get('mh_hs_Normal'), mem.get('mh_hs_Hard'), JSON.stringify(mem.get(LEFT))]); };
      await run(true); await run(false); await run(false);
      return out;
    }, LEFT);
    check('途中で閉じても、次の起動でちょうど1回だけ縮む', JSON.stringify(stop) === JSON.stringify([[123456789, 5000, '["mh_hs_Hard"]'], [123456, 5000, 'null'], [123456, 5000, 'null']]), JSON.stringify(stop));
    check('縮め直しが済むと、控えは空になる', (await read(LEFT)) === null);
    const sets = await read('mh_monster_roster_sets_v1');
    check('編成が、バックアップのものに戻る', sets.rosters[0].filter((x) => roster.includes(x)).length >= 6 && sets.rosters[0][0] === 'Suezo', JSON.stringify(sets.rosters[0]));
    const play = await read('mh_playtime_v1');
    check('プレイ時間と始めた日が、バックアップのもの', play.totalMs >= HOURS && play.totalMs < HOURS + 600000 && JSON.stringify(play.since).includes('2026-08-01'), JSON.stringify(play));
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
