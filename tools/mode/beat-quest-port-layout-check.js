#!/usr/bin/env node
// 第2章の山場で次の攻撃・効果・行動順と、選んだ技の予測が重ならないことを実際の画面で測る。
// node tools/mode/beat-quest-port-layout-check.js  先に node tools/build.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { passBoot } = require('../boot/pass-boot');
const seeds = require('../boot/quiet-boot-seed');

async function openQuest(browser) {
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
    return route.fulfill({ path: file });
  });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const seed of [seeds.quietBootSeed, seeds.loginBonusDoneSeed, seeds.updateNoticeSeed]) await page.addInitScript(seed());
  await page.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
    for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
    const cleared = Array.from({ length: 10 }, (_, i) => i + 1);
    put('mh_beat_quest_story_v2', { v: 1, started: cleared, cleared });
    put('mh_beat_quest_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
    localStorage.setItem('mh_beat_quest_preview_proto', '1');
    window.__mhBeatQuestPortTry = true;
  });
  await page.goto(origin + '/monster-hero/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await passBoot(page, { force: true, timeout: 60000 });
  await page.waitForSelector('main.mh-home-scene', { timeout: 30000 });
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click());
  await page.waitForSelector('[data-rhythm-mode-hub]');
  await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
  await page.waitForFunction(() => typeof BeatQuestBattle === 'function' && typeof BEAT_QUEST_STORE === 'object' && beatQuestPortTryOn());
  return { page, errors };
}

async function measure() {
  await document.fonts.ready;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const slot = document.createElement('div');
  slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate';
  document.body.append(slot);
  const root = ReactDOM.createRoot(slot), noop = () => {}, state = BEAT_QUEST_STORE.get();
  const failures = [], q = (s) => slot.querySelector(s);
  const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 2150 }));
  const party = { members, bank: {}, techs: {} }, seed = 7667;
  const extra = { 14: ['周回', 'しおり', '敵の番'], 16: ['うたた寝'], 17: ['弦'], 18: ['周回'], 19: ['封印', '敵の番'], 20: ['周回', '救出', '回復', 'ひと休み', '敵の番'] };
  let total = 0;
  try {
    for (let ep = 11; ep <= 20; ep++) {
      const list = Array.from({ length: ep }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat();
      const gift = beatQuestArmGiftGive({ ...state, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, ep);
      const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(ep), gear: { items: [] }, loadout: {} };
      const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(ep), seed });
      for (const mode of ['満タン', ...(extra[ep] || [])]) {
        const label = '第' + ep + '話・' + mode;
        const b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch: 2 });
        const lap = mode === '周回';
        b.run = { step: lap ? 3 : 2, foes: lap ? [foes[0], ...foes] : foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: ep, ch: 2, lap };
        if (ep === 16 && mode === '満タン') b.round = 4;
        if (mode === 'しおり') b.foe.port.acts = b.foe.acts = 2;
        if (mode === 'ひと休み') { b.foe.acts = 3; beatQuestPortAfterFoe(b, {}); }
        b.queue = beatQuestPortOrder(b, [...b.queue.filter((u) => u.who === 'ally'), { who: 'foe', i: 0 }]);
        if (mode === '敵の番') {
          b.queue.unshift(b.queue.pop());
          b.foe.port.acts = b.foe.acts = 2;
        }
        b.members[1].x = 100;
        if (mode === '弦') b.foe.port.marks = b.members.map((_, i) => i !== beatQuestTurnNow(b).i);
        if (lap) {
          b.members[0].name = 'クリスマスピクシー';
          b.foe.xd = { taken: { v: 0.25, t: 2 }, atkDown: { v: 0.1, t: 2 } };
        }
        if (mode === '救出') b.foe.hp = 1;
        if (mode === '回復') {
          const m = b.members[beatQuestTurnNow(b).i];
          m.fx = { ...m.fx, healer: true };
          b.members[0].hp = Math.floor(b.members[0].hpMax / 2);
        }
        if (mode === '封印') { b.round = 2; b.foe.acts = 2; beatQuestPortAfterFoe(b, {}); }
        BEAT_QUEST_BOSS_SEEN.key = [seed, b.run.step, 0].join('|');
        ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestBattle, {
          key: label, st: { ...state, ...gift, party, battle: b }, onBack: noop, onPlay: noop,
        })));
        await frame(); await frame();
        for (const a of slot.getAnimations({ subtree: true })) if (a.animationName === 'bqpPop') a.finish();
        const need = ['[data-port-boss="' + ep + '"]', '.bqp-order'];
        if (mode === '敵の番') need.push('[data-beat-quest-guard-pick]', '.bqp-next.now');
        else need.push('.bqp-pred', '.bqx-g.full');
        if (mode === 'うたた寝' || mode === 'ひと休み') {
          if (q('.bqp-next') || b.queue.some((u) => u.who === 'foe') || !q('.bqpt-cue')?.innerText.includes(mode)) failures.push(label + ' 敵の休み中の予告');
        } else need.push('.bqp-next');
        if (mode === 'ひと休み') need.push('.bqpt-aim', '[data-port-attack="的"]');
        if (mode === '弦') need.push('[data-port-attack="弦"]');
        if (lap) need.push('.bqp-sub .tag + .tag', '.nmf.ln');
        if (mode === '救出') need.push('.bqp-pred em');
        if (mode === '回復') need.push('.bqp-pred.heal');
        for (const s of need) if (!q(s)?.getBoundingClientRect().height) failures.push(label + ' 表示なし ' + s);
        if (mode === '封印' && !b.foe.port.seal) failures.push(label + ' 封印なし');
        if (mode === 'しおり' && !q('.bqpt-cue')?.innerText.includes('しおりの合図')) failures.push(label + ' しおりの合図なし');
        const boxes = [...slot.querySelectorAll('.bqp-sub>.steps, .bqp-sub>.tag, .bqp-next, .bqp-pred, .bqp-order, .bqpt-aim')];
        for (const [i, x] of boxes.entries()) {
          const a = x.getBoundingClientRect();
          if (a.left < -0.5 || a.right > innerWidth + 0.5 || a.top < -0.5 || a.bottom > innerHeight + 0.5) failures.push(label + ' 画面外 ' + x.className);
          for (const y of boxes.slice(i + 1)) {
            const c = y.getBoundingClientRect();
            if (Math.min(a.right, c.right) > Math.max(a.left, c.left) && Math.min(a.bottom, c.bottom) > Math.max(a.top, c.top)) failures.push(label + ' 重なり ' + x.className + '・' + y.className);
          }
        }
        total++;
      }
    }
  } finally { root.unmount(); slot.remove(); }
  return { failures, total, width: innerWidth, height: innerHeight };
}

(async () => {
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  try {
    const { page, errors } = await openQuest(browser);
    for (const [width, height] of [[320, 568], [375, 667], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height });
      const r = await page.evaluate(measure);
      assert.deepEqual([r.width, r.height], [width, height]);
      console.log(width + '×' + height, r.total + '場面', r.failures.length + '件');
      errors.push(...r.failures);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
