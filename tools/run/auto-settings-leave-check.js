#!/usr/bin/env node
require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき)
// AUTO設定で「決定」を押さずに離れるとき、変更があれば確かめの窓を出すかを、本物の画面で確かめる。
//
//   node tools/run/auto-settings-leave-check.js
//   SHOT_DIR=<フォルダ> node tools/run/auto-settings-leave-check.js   … 窓の止め絵も撮る(縦390・縦320・横844)
//
// 見る物:
//   ① 何も変えていなければ、← も「遠征の編成へ」も、窓を出さずにそのまま移る
//   ② 変えてから離れると窓が出る。「キャンセル」なら画面も変更も残る。「変更を消して移る」なら移り、保存は変わらない
//   ③ 変えて元に戻したら、窓は出ない
//   ④ 「決定」は今までどおり、窓を出さずに保存して M/B管理へ戻る
const path = require('path');
const quiet = require('../boot/quiet-boot-seed');
const { passTitle } = require('../boot/pass-boot');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : ` — ${detail}`}`); if (!ok) failed++; };

const seed = () => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3);
  put('mh_auto_settings_v1', { strategy: 'offense', allies: [{ rosterEntry: 'Golem', slot: 0 }, { rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }] });
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
    const fatal = []; page.on('pageerror', (e) => fatal.push(e.message));
    await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed());
    await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).waitFor({ timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).dispatchEvent('pointerdown');
    await page.waitForTimeout(1500);
    await passTitle(page, { by: 'pointerdown' });

    // 字がちょうど同じ(または aria-label が同じ)ボタンを押す。助手の吹き出しは選ばない
    const press = (word) => page.evaluate((w) => {
      const b = [...document.querySelectorAll('button:not([data-bubble-tap])')].filter((x) => x.getClientRects().length)
        .find((x) => (x.innerText || '').trim() === w || x.getAttribute('aria-label') === w);
      if (b) b.click(); return !!b;
    }, word);
    const has = (sel) => page.evaluate((q) => !!document.querySelector(q), sel);
    const waitFor = (sel, state = 'attached') => page.waitForSelector(sel, { state, timeout: 6000 }).then(() => true, () => false);
    const POLICY = '[data-auto-settings-section="policy"]';
    const SHEET = '[data-confirm-sheet]';
    const tidy = async () => { for (let i = 0; i < 8; i++) { let hit = false; for (const w of ['確認', '受け取る', '閉じる', 'OK', 'スキップ', 'あとで読む', 'あとで']) if (await press(w)) { hit = true; await page.waitForTimeout(300); } if (!hit) return; } };
    // 押して、目印が出るまで待つ。出なければ案内の窓を閉じてもう1度(機械が重い時のため)
    const go = async (act, sel) => { for (let i = 0; i < 12; i++) { if (await has(sel)) return true; await act(); if (await page.waitForSelector(sel, { state: 'attached', timeout: 1500 }).then(() => true, () => false)) return true; await tidy(); } return false; };
    const openAuto = () => go(async () => { if (!(await press('AUTO設定'))) await press('M/B管理'); }, POLICY);
    const pick = (label) => page.evaluate(({ q, label }) => { const b = [...document.querySelectorAll(`${q} button`)].find((x) => (x.innerText || '').includes(label)); if (b) b.click(); return !!b; }, { q: POLICY, label });
    const picked = () => page.evaluate((q) => { const b = document.querySelector(`${q} button[aria-pressed="true"]`); return b ? b.innerText : ''; }, POLICY);
    const back = () => press('M/B管理'); // AUTO設定の左上の戻る
    const toExpedition = () => page.evaluate(() => { const b = document.querySelector('[data-auto-to-expedition]'); if (b) b.click(); return !!b; });
    const saved = () => page.evaluate(() => localStorage.getItem('mh_auto_settings_v1'));

    if (!(await openAuto())) { check('AUTO設定の画面を開ける', false); return; }
    check('AUTO設定の画面を開ける', true);
    const first = await saved();

    // ① 変更なし
    await back(); check('変更なし: ← で窓を出さずに戻る', await waitFor(POLICY, 'detached') && !(await has(SHEET)));
    await openAuto(); check('「遠征の編成へ」のボタンがある', await toExpedition());
    check('変更なし: 「遠征の編成へ」で窓を出さずに移る', await waitFor(POLICY, 'detached') && !(await has(SHEET)));

    // 遠征の編成 → 遠征 → ホーム と戻って、もう1度 AUTO設定を開く
    const reopen = () => go(async () => { for (const w of ['遠征へ戻る', 'ホームへ戻る', 'AUTO設定', 'M/B管理']) if (await press(w)) return; }, POLICY);

    for (const [name, leave] of [['←', back], ['「遠征の編成へ」', toExpedition]]) {
      check(`${name}: AUTO設定をもう1度開ける`, await reopen());
      await pick('耐久重視');
      await leave();
      const shown = await waitFor(SHEET);
      check(`変更あり: ${name} で窓が出る`, shown, await picked());
      if (!shown) continue;
      const text = await page.evaluate((q) => document.querySelector(q).closest('[role="dialog"]').innerText, SHEET);
      check(`${name}: 窓の題・文・ボタンが決めたとおり`, ['変更を決定せずに移りますか', '決定していないAUTO設定の変更は消えます', '変更を消して移る', 'キャンセル'].every((w) => text.replace(/\s/g, '').includes(w)), text);
      if (SHOT_DIR && name === '←') {
        for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOT_DIR, `after-${w}x${h}.png`) }); }
        await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400);
      }
      await press('キャンセル');
      check(`${name}: キャンセルなら、画面も変更も残る`, await waitFor(SHEET, 'detached') && /耐久重視/.test(await picked()), await picked());
      await leave(); await waitFor(SHEET); await press('変更を消して移る');
      check(`${name}: 「変更を消して移る」で移る`, await waitFor(POLICY, 'detached') && !(await has(SHEET)));
      check(`${name}: 保存は変わらない`, (await saved()) === first, await saved());
    }

    // ③ 変えて元に戻す
    check('消した変更は、開き直しても残っていない', await reopen() && /火力重視/.test(await picked()), await picked());
    await pick('耐久重視'); await pick('火力重視'); await back();
    check('変えて元に戻したら、窓を出さずに戻る', await waitFor(POLICY, 'detached') && !(await has(SHEET)));

    // ④ 決定
    await openAuto(); await pick('ガッツ重視'); await press('決定');
    check('「決定」は窓を出さずに M/B管理へ戻る', await waitFor(POLICY, 'detached') && !(await has(SHEET)));
    const last = JSON.parse(await saved() || '{}');
    check('「決定」で保存される(ほかの項目は残る)', last.strategy === 'guts' && last.allies && last.allies[0].rosterEntry === 'Golem' && last.allies[0].slot === 0, JSON.stringify(last));
    check('実行時エラーが出ない', fatal.length === 0, fatal.slice(0, 3).join(' / '));
  } finally { await browser.close(); }
})().catch((e) => { check('検査が最後まで進む', false, e.message.slice(0, 300)); }).finally(() => { console.log(failed ? `\nNG ${failed}件` : '\nすべてOK'); process.exit(failed ? 1 : 0); });
