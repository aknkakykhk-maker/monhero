// 第2章・第3章の配置と描画の計測に共通の入口。island … 第20話クリア後に「第3章を試す」も入れた形。毎回新しい検査用のブラウザを使う。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { passBoot } = require('../boot/pass-boot');
const seeds = require('../boot/quiet-boot-seed');

async function openQuest(browser, { slot = 2, table = null, island = false } = {}) {
  if (![1, 2, 3].includes(slot)) throw Error('検査用データの番号が不正');
  // ブラウザは毎回空から始める。手元の本体だけを返し、外にはつながない。
  const app = path.resolve(__dirname, '../../monster-hero');
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await context.setOffline(true);
  await context.routeWebSocket(/.*/, (s) => s.close());
  const origin = 'http://127.0.0.1:8432';
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === 'blob:' && url.origin === origin) return route.continue();
    if (url.origin !== origin || !url.pathname.startsWith('/monster-hero/')) return route.abort();
    const file = path.resolve(app, decodeURIComponent(url.pathname.slice('/monster-hero/'.length)));
    if (!file.startsWith(app + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return route.fulfill({ status: 404, body: '' });
    // table … 直す前の写真を撮る時だけ、推奨の総合力の表を差し替えて返す(beat-quest-force-line-shots.js)
    if (table && file.endsWith('.js') && fs.readFileSync(file, 'utf8').includes('BEAT_QUEST_FORCE_LINE = ')) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(file, 'utf8').replace(/BEAT_QUEST_FORCE_LINE = Object\.freeze\(\{[^}]*\}\)/, 'BEAT_QUEST_FORCE_LINE = Object.freeze(' + JSON.stringify(table) + ')') });
    return route.fulfill({ path: file });
  });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const seed of [seeds.quietBootSeed, seeds.loginBonusDoneSeed, seeds.updateNoticeSeed]) await page.addInitScript(seed());
  await page.addInitScript(([slot, island]) => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
    for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
    const cleared = Array.from({ length: island ? 30 : 10 }, (_, i) => i + 1);
    // 空の検査用端末で、本流のデータ選択を通した後の記録を作る。装備の袋は共通。
    const prefix = 'mh_beat_quest_open_', own = prefix + (slot === 1 ? '' : 'slot' + slot + '_');
    put(prefix + 'slot_v1', { n: slot, rev: 1 });
    put(own + 'story_v2', { v: 1, started: cleared, cleared });
    put(own + 'starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
    localStorage.setItem('mh_beat_quest_preview_proto', '1');
    window.__mhBeatQuestPortTry = true;
    if (island) window.__mhBeatQuestIslandTry = true; // 宝箱の島まで開く(第30話まで終えた記録)
  }, [slot, island]);
  await page.goto(origin + '/monster-hero/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await passBoot(page, { force: true, timeout: 60000 });
  await page.waitForSelector('main.mh-home-scene', { timeout: 30000 });
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click());
  await page.waitForSelector('[data-rhythm-mode-hub]');
  await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
  await page.waitForFunction(() => typeof BeatQuestBattle === 'function' && typeof BEAT_QUEST_STORE === 'object' && beatQuestPortTryOn());
  const ok = await page.evaluate(async ([slot, island]) => BEAT_QUEST_SLOT === slot && beatQuestLastChapter() === (island ? 3 : 2)
    && (await beatQuestStoryLoad())?.cleared.length === (island ? 30 : 10), [slot, island]);
  if (!ok) throw Error('選んだデータの第10話クリアを読み込めない');
  return { page, errors };
}

// 入れてあるブラウザをそのまま使う(版の違う物を取りに行かない)
const installed = '/opt/pw-browsers/chromium';
const chrome = process.env.CHROMIUM_PATH || (fs.existsSync(installed) ? installed : undefined);
module.exports = { openQuest, chrome };
