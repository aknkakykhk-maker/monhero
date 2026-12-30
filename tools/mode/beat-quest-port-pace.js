#!/usr/bin/env node
// 第1章と港の同じ順番の山場を比較する。所要時間は機器次第なので、固定の速さを合否条件にしない。
// node tools/build.js の後で node tools/mode/beat-quest-port-pace.js > 描画.json
// 描画をソフトウェアに指定する場合は --swiftshader を追加する。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { openQuest } = require('./beat-quest-port-browser');

async function prepare() {
  await document.fonts.ready;
  document.querySelector('#root').style.display = 'none';
  const slot = document.createElement('div');
  slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate;overflow:hidden';
  document.body.append(slot);
  const app = ReactDOM.createRoot(slot), el = React.createElement, st = BEAT_QUEST_STORE.get();
  const noop = () => {}, render = (v) => ReactDOM.flushSync(() => app.render(v));
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const ready = () => [...slot.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0);
  const css = BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS
    + BEAT_QUEST_CAMP_CSS + BEAT_QUEST_POLISH_CSS + BEAT_QUEST_FOE_STAGE_CSS + BEAT_QUEST_PORT_BATTLE_CSS + BEAT_QUEST_EX_CSS;
  window.showBattle = async ({ no, attack }) => {
    render(null);
    await frame();
    const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 2150 }));
    const party = { members, bank: {}, techs: {} }, seed = 7667, ch = no <= 10 ? 1 : 2;
    const list = Array.from({ length: no }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat();
    const gift = beatQuestArmGiftGive({ ...st, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, no);
    const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(no), gear: { items: [] }, loadout: {} };
    const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(no), seed });
    let b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch });
    b.run = { step: 2, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: no, ch };
    b = beatQuestStoryFightBegin(b);
    if (ch === 2 && b.foe.port?.no !== no) throw Error('山場が違う ' + no);
    b.queue = b.queue.filter((x) => x.who !== 'foe');
    if (attack) {
      // どちらの章も3手目の攻撃。同じ成績で防御し、人数は技の対象に従う。
      b.foe.acts = 2;
      if (ch === 2) b.foe.port.acts = 2;
      if (no === 14 || no === 20) b.foe.port.next = 2;
      if (no === 20) b.foe.port.breath = 2;
      if (no === 16) b.foe.port.awake = 3;
      b.queue.unshift({ who: 'foe', i: 0 });
      b = beatQuestTurnApply(b, { rate: .86, marv: .7, just: .22, done: true, nJ: 20, mJ: 14 }, null);
      if (ch === 1) {
        BEAT_QUEST_BOUT.open(b, slot.clientWidth, slot.clientHeight);
        for (let i = 0; i < 200 && BEAT_QUEST_BOUT.state(b) === 'wait'; i++) await wait(50);
        if (BEAT_QUEST_BOUT.state(b) !== 'ready') throw Error('第1章の舞台が未準備 ' + no);
      }
      render(el('div', { style: { visibility: 'hidden' } }, b.members.map((m, i) =>
        el(BeatQuestSceneArt, { m, key: i, size: BEAT_QUEST_POLISH_ART, attacking: true }))));
      await wait(260);
      for (let i = 0; i < 40 && !ready(); i++) await wait(80);
      if (!ready()) throw Error('味方の絵が未準備 ' + no);
      render(null);
      render(el('div', { 'data-mh-screen': '', 'data-beat-quest': '', 'data-beat-quest-battle': '', className: 'mhbq bqv-camp' },
        el('style', null, css), el(BeatQuestScene, { b, onDone: noop })));
    } else {
      if (no !== 16) b.queue.push({ who: 'foe', i: 0 });
      if (no === 20) { b.foe.port.rest = true; b.foe.port.acts = 3; b.foe.adventureTaken = 1.8; }
      BEAT_QUEST_FOE_MET.delete(beatQuestFoeStageOf(b.foe).no);
      BEAT_QUEST_BOSS_SEEN.key = seed + '|2|0';
      BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b);
      render(el(BeatQuestBattle, { st: { ...st, ...gift, party, battle: b }, onBack: noop, onPlay: noop }));
      await wait(450);
      for (let i = 0; i < 36 && !slot.querySelector('.bqfl.live'); i++) await wait(150);
    }
    await Promise.all([...slot.querySelectorAll('img')].map((i) => i.decode()));
    await frame();
    await frame();
    const scene = attack ? (ch === 1 ? '.mhqs.bqbout' : '.mhqs[data-port-move]') : '.bqfl.live';
    if (!slot.querySelector(scene) || !ready()) throw Error('場面が未準備 ' + no + ' ' + scene);
    const last = b.log.at(-1);
    const count = slot.querySelectorAll('.bqp-hurt .h').length;
    if (attack && (last?.k !== 'foe' || count !== (last.target === 'all' ? 3 : 1))) throw Error('攻撃の対象が違う ' + no);
    return { move: attack ? last.tech : null, count };
  };
  window.timeBattle = async (ms) => {
    const times = [], calls = [];
    const start = performance.now();
    do {
      times.push(await frame());
      calls.push(performance.now());
    } while (calls.at(-1) - start < ms);
    if (!ready()) throw Error('絵の読み込み不足');
    return { times, calls };
  };
}

// 主な処理の時計と、描画を含むブラウザの全プロセスの時計を別に取る。どちらも1秒当たりのミリ秒。
async function run() {
  const chromiumBin = '/opt/pw-browsers/chromium';
  const swiftshader = process.argv.includes('--swiftshader');
  const browser = await chromium.launch({
    ...(fs.existsSync(chromiumBin) ? { executablePath: chromiumBin } : {}),
    ...(swiftshader ? { args: ['--use-angle=swiftshader'] } : {}),
  });
  try {
    const { page, errors } = await openQuest(browser);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(prepare);
    const cdp = await page.context().newCDPSession(page), all = await browser.newBrowserCDPSession();
    await cdp.send('Performance.enable');
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const cpu = async () => new Map((await all.send('SystemInfo.getProcessInfo')).processInfo.map((p) => [p.id, p.cpuTime]));
    const rows = [], order = Array.from({ length: 10 }, (_, i) => [i + 1, i + 11]).flat();
    const round = (x) => Math.round(x * 100) / 100;
    const gaps = (a) => a.slice(1).map((t, i) => round(t - a[i]));
    // 最初のコンパイルと共通の読み込みを両章で済ませてから順方向・逆方向・順方向で3巡。
    for (const no of [1, 11]) for (const attack of [false, true]) {
      await page.evaluate((s) => window.showBattle(s), { no, attack });
      await page.evaluate(() => window.timeBattle(1600));
    }
    for (let trial = 1; trial <= 3; trial++) {
      for (const no of trial === 2 ? [...order].reverse() : order) for (const attack of [false, true]) {
        const scene = await page.evaluate((s) => window.showBattle(s), { no, attack });
        const before = await cpu(), a = await metrics();
        const { times, calls } = await page.evaluate((ms) => window.timeBattle(ms), attack ? 1340 : 1600);
        const b = await metrics(), after = await cpu();
        const seconds = b.Timestamp - a.Timestamp;
        assert(times.length > 1 && seconds > 0);
        const cost = (k) => round(1000 * (b[k] - a[k]) / seconds);
        const usage = [...after].reduce((sum, [i, t]) => sum + (before.has(i) ? t - before.get(i) : 0), 0);
        const row = { trial, no, ...scene, task: cost('TaskDuration'), js: cost('ScriptDuration'),
          layout: b.LayoutCount - a.LayoutCount, cpu: round(1000 * usage / seconds),
          frames: gaps(times), calls: gaps(calls) };
        assert([row.task, row.js, row.cpu].every((n) => Number.isFinite(n) && n >= 0));
        rows.push(row);
        console.error(trial, no, scene.move || '構え', row.frames.length, row.task, row.cpu);
      }
    }
    assert.deepEqual(errors, []);
    assert.equal(rows.length, 120);
    console.log(JSON.stringify({ chromium: browser.version(), swiftshader, rows }));
  } finally { await browser.close(); }
}

run().catch((e) => { console.error(e); process.exitCode = 1; });
