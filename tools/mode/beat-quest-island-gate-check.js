#!/usr/bin/env node
// 第2章・第3章の入口が、公開の印だけの端末では開かないことを、組み立てた本体で確かめる。先に node tools/build.js
//   第2章 … 試遊の設定(mh_beat_quest_preview_proto)と、手元の検査だけの一時的な印の両方 / 第3章 … さらに島の印。どの印も再読込で消える
//   デバッグの「試す」の全部の頁を実際に開き、第2・3章を開ける行が混ざっていないことも見る(体験版の公開で、試す行は外した)
// 外部通信・Service Worker なし。確認用の記録は新しいブラウザだけに入れる。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '../../monster-hero'), seeds = require('../boot/quiet-boot-seed');
const browser = require('playwright')[process.env.BQ_BROWSER || 'chromium'], dir = process.env.SHOT_DIR;
const upto = (n) => Array.from({ length: n }, (_, i) => i + 1);
async function run() {
  const b = await browser.launch({ executablePath: process.env.BQ_EXECUTABLE || require('./beat-quest-port-browser').chrome, headless: true });
  try {
    if (dir) fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (/supabase\.co|functions\/v1|rest\/v1/.test(u.href)) return route.fulfill({ contentType: 'application/json', body: '[]' });
      if (u.hostname !== '127.0.0.1' || !u.pathname.startsWith('/monster-hero/')) return route.abort();
      const file = path.resolve(root, decodeURIComponent(u.pathname.slice('/monster-hero/'.length)));
      return (file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile())
        ? route.fulfill({ path: file }).catch(() => {}) : route.fulfill({ status: 404, body: '' });
    });
    for (const seed of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await p.addInitScript(seed);
    // 第30話まで終えて、島の武器を持っている記録。公開中のキーと、その前の試遊のキーの両方に置く
    const story = { v: 2, started: upto(30), cleared: upto(30) };
    const arms = { v: 3, items: [
      { uid: 'trial-spear', uniq: 'island_spear', form: 'spear', rarity: 'L', tier: 4, plus: 0, dup: 0 },
      { uid: 'trial-claw', uniq: 'island_claw', form: 'claw', rarity: 'R', tier: 3, plus: 0, dup: 0 },
    ] };
    const save = Object.fromEntries(['mh_beat_quest_', 'mh_beat_quest_open_'].flatMap((k) => [[k + 'story_v2', story], [k + 'weapons_v3', arms]]));
    const boot = async () => {
      await p.waitForFunction(() => typeof DebugHub === 'function' && typeof DebugTrialsPanel === 'function' && typeof beatQuestLastChapter === 'function', null, { timeout: 45000 });
      // 本体と同じ外枠(DebugHub)に、頁を1つずつ開く
      return p.evaluate(() => {
        const box = document.createElement('div'), pages = ['', ...Object.keys(DEBUG_PAGES)], rows = [];
        box.id = 'test-panel';
        box.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#171922;overflow:auto;color:#fff;padding:12px';
        document.body.append(box);
        const noop = () => {};
        for (const page of new Set(pages)) {
          const historyRef = { current: [{ page, query: '', target: '' }] };
          ReactDOM.flushSync(() => ReactDOM.render(React.createElement(DebugHub, { key: 'p' + page, historyRef, onBack: noop, onTrial: noop, onQuest: noop, onRhythm: noop, battleTrials: [] }, React.createElement(DebugTrialsPanel)), box));
          rows.push({ page, panel: !!box.querySelector('[data-debug-trials]'), trials: Array.from(box.querySelectorAll('[data-debug-trial]'), (e) => e.dataset.debugTrial),
            chapters: Array.from(box.querySelectorAll('button,[data-tool]'), (e) => e.textContent + ' ' + Array.from(e.attributes, (a) => a.name).join(' ')).filter((s) => /第[23]章|宝箱の島|港町|quest-(port|island)-try/.test(s)) });
        }
        return rows;
      });
    };
    const panel = (rows) => {
      assert(rows.length > 3 && rows.some((r) => r.panel), 'デバッグの頁を開けない');
      assert(rows.some((r) => r.trials.length > 0), '「試す」の行が1つも出ない');
      for (const r of rows) {
        assert.deepEqual(r.chapters, [], 'デバッグに第2・3章を開く行がある: ' + r.page);
        assert(!r.trials.includes('beat_quest_preview'), '公開で外した試す行が出ている: ' + r.page);
      }
    };
    const read = () => p.evaluate(() => [BEAT_QUEST_RELEASE, BEAT_QUEST_TRIAL_LAST_CHAPTER, beatQuestOpen(), beatQuestLastChapter(),
      beatQuestStoryChapterList().map((c) => c.chapter), beatQuestTrialForm(), BEAT_QUEST_UQ_ON, beatQuestIslandRecipes({ cleared: Array.from({ length: 30 }, (_, i) => i + 1) }).length]);
    // last … 遊べる最後の章。体験版の形(第1章だけ)では、島の武器も作れない
    const expect = async (last, say) => assert.deepEqual(await read(), [true, 1, true, last, upto(last), last === 1, false, last === 3 ? 10 : 0], say);
    const set = (preview, port, island) => p.evaluate(([preview, port, island]) => {
      if (preview) localStorage.setItem(BEAT_QUEST_PREVIEW_KEY, '1'); else localStorage.removeItem(BEAT_QUEST_PREVIEW_KEY);
      for (const [k, on] of [['__mhBeatQuestPortTry', port], ['__mhBeatQuestIslandTry', island]]) if (on) globalThis[k] = true; else delete globalThis[k];
    }, [preview, port, island]);
    const keys = () => p.evaluate(() => Object.keys(localStorage).filter((k) => /^mh_beat_quest_/.test(k) && k !== BEAT_QUEST_PREVIEW_KEY).sort());
    const kept = async () => assert.deepEqual(await p.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, JSON.parse(localStorage.getItem(k))])), Object.keys(save)), save, '物語と武器の記録が変わった');

    await p.goto('http://127.0.0.1/monster-hero/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    panel(await boot());
    await p.evaluate((values) => { for (const [k, v] of Object.entries(values)) localStorage.setItem(k, JSON.stringify(v)); }, save);
    await expect(1, 'はじめ');
    const before = await keys();
    // 3つの印の、8通り全部
    for (const preview of [false, true]) for (const port of [false, true]) for (const island of [false, true]) {
      await set(preview, port, island);
      await expect(preview && port ? (island ? 3 : 2) : 1, JSON.stringify({ preview, port, island }));
    }
    if (dir) await p.screenshot({ path: path.join(dir, 'debug.png') });
    // 島まで開いたまま再読込 → 一時的な印は消えて第1章だけ。もう一度入れると、また開く
    await set(true, true, true); await expect(3, '再読込の前');
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }); panel(await boot());
    await expect(1, '再読込の後'); await kept();
    await set(true, true, false); await expect(2, '第2章だけ');
    await set(true, true, true); await expect(3, '島まで');
    await set(false, false, false); await expect(1, '全部切');
    await kept();
    assert.deepEqual(await keys(), before, '保存のキーが増えた・減った');
    assert.deepEqual(errors, []);
    console.log('OK 公開の印だけでは第1章だけ。3つの印の8通り・再読込・デバッグの全頁・物語と武器の保持。追加キーなし、専用武器の印は切');
  } finally { await b.close(); }
}
run().catch((e) => { console.error(e); process.exitCode = 1; });
