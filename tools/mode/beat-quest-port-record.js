#!/usr/bin/env node
// 第17・19話の合図と実際の大技を録画。ビルド後に node tools/mode/beat-quest-port-record.js 出力先
// ローカルの素材、Playwright、ffmpeg を使用。読み込み不足を四角い代替画像で済ませない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { openQuest } = require('./beat-quest-port-browser');

async function setup(no) {
  await document.fonts.ready;
  document.querySelector('#root').style.display = 'none';
  const slot = document.createElement('div');
  slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate;overflow:hidden';
  document.body.append(slot);
  const app = ReactDOM.createRoot(slot), st = BEAT_QUEST_STORE.get(), noop = () => {};
  const members = ['Mocchi', 'Tiger', 'Suezo'].map(sp => ({ sp, exp: 2150 }));
  const party = { members, bank: {}, techs: {} }, seed = 7667;
  const list = Array.from({ length: no }, (_, i) => beatQuestArmGiftsOf(i + 1).map(v => [i + 1, v])).flat();
  const gift = beatQuestArmGiftGive({ ...st, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, no);
  const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(no), gear: { items: [] }, loadout: {} };
  const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(no), seed });
  let b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch: 2, seed });
  b.run = { step: 2, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: no, ch: 2 };
  b = beatQuestStoryFightBegin(b);
  if (b.foe.port.no !== no || beatQuestFxLen() !== 'full') throw Error('話数または演出設定が違う');
  if (no === 17) { b.foe.port.open = true; b.foe.adventureTaken = 1.35; }
  if (no === 19) b.members.forEach(m => { m.guts = 90; });
  const render = () => ReactDOM.flushSync(() => app.render(React.createElement(BeatQuestBattle, {
    st: { ...st, ...gift, party, battle: { ...b } }, onBack: noop, onPlay: noop,
  })));
  const errors = [], scene = '.mhqs[data-port-move]';
  const boss = beatQuestFoeStageOf(b.foe).art.body;
  const bg = /url\("([^"]+)"\)/.exec(beatQuestStoryBattleBgStyle(b)['--bq-ch2-battle-bg'])[1];
  if (!boss.includes(no === 17 ? 'bq-tsukumo-harp.png' : 'bq-blackband-member.png')) throw Error('敵の原画が違う');
  const sources = { 敵: [boss], 味方: b.members.map(m => beatQuestMonImg(m.sp)), 背景: [bg] };
  const missing = { 敵: 0, 味方: 0, 背景: 0 };
  for (const [kind, urls] of Object.entries(sources)) {
    for (const url of urls) {
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
        if (img.naturalWidth < 2 || img.naturalHeight < 2) throw Error('空の絵');
      } catch { missing[kind]++; errors.push(kind + ' ' + url); }
    }
  }
  if (errors.length) throw Error(JSON.stringify({ no, missing, errors }));
  slot.addEventListener('error', e => {
    if (e.target instanceof HTMLImageElement) errors.push(e.target.src.slice(0, 140));
  }, true);
  let at = 0;
  const observer = new MutationObserver(() => {
    if (!at && slot.querySelector(scene)) at = performance.now();
  });
  observer.observe(slot, { childList: true, subtree: true });
  window.clip = {
    preview(i) {
      b.foe.port.next = i;
      b.foe.port.acts = b.foe.acts = 2;
      b.queue = b.queue.filter(q => q.who !== 'foe');
      if (i === 2) b.queue.unshift({ who: 'foe', i: 0 });
      else b.queue.push({ who: 'foe', i: 0 });
      BEAT_QUEST_BOSS_SEEN.key = seed + '|2|0';
      BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b);
      render();
    },
    async check() {
      const enemy = slot.querySelector('.bqp-foe-art img.art');
      const allies = [...slot.querySelectorAll('.bqp-allies .f')].map(x => x.querySelector('img'));
      const field = slot.querySelector('.bqp-bg');
      if (!enemy || !enemy.src.includes(boss.split('?')[0]) || allies.length !== 3 ||
          !field || !getComputedStyle(field).backgroundImage.includes(bg.split('?')[0])) throw Error('戦場の絵が揃わない');
      for (const img of [enemy, ...allies]) {
        if (!img || !img.getBoundingClientRect().height) throw Error('絵の枠なし');
        await img.decode();
        if (img.naturalWidth < 2 || img.naturalHeight < 2) throw Error('空画像 ' + img.src.slice(0, 120));
      }
      if (errors.length) throw Error(JSON.stringify(errors));
    },
    hit() {
      if (!slot.querySelector('.bqpt-alert')) throw Error('合図なし');
      b = beatQuestTurnApply(b, { rate: .86, marv: .7, just: .22, done: true, nJ: 20, mJ: 14 }, null);
      render();
      const log = b.log.at(-1);
      return { name: log.tech, sounds: beatQuestSceneSe(log), speed: BEAT_QUEST_POLISH_SPD };
    },
    async finish() {
      if (!at || slot.querySelector(scene)) throw Error('大技の開始か終了を確認できない');
      await this.check();
      observer.disconnect();
      app.unmount();
      slot.remove();
      return { at, missing, sources };
    },
  };
}

function encode(folder, file, frames, sounds, end) {
  const list = frames.map((t, i) => 'file ' + i + '.jpg\nduration ' + ((frames[i + 1] ?? end) - t) / 1000);
  fs.writeFileSync(path.join(folder, 'frames'), list.concat('file ' + (frames.length - 1) + '.jpg').join('\n') + '\n');
  const args = ['-n', '-loglevel', 'error', '-f', 'concat', '-i', path.join(folder, 'frames')];
  const tracks = sounds.map(({ src, time }, i) => {
    args.push('-i', path.resolve(__dirname, '../../monster-hero', src));
    return '[' + (i + 1) + ':a]adelay=' + Math.round(time) + ':all=1[s' + i + ']';
  });
  const mix = tracks.map((_, i) => '[s' + i + ']').join('') + 'amix=inputs=' + tracks.length + ':normalize=0,alimiter=limit=0.8,apad[out]';
  execFileSync('ffmpeg', [...args, '-filter_complex', [...tracks, mix].join(';'), '-map', '0:v', '-map', '[out]',
    '-vf', 'fps=25,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-t', String(end / 1000), '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', file]);
}

async function record(page, errors, no, out) {
  await page.evaluate(setup, no);
  await page.evaluate(() => clip.preview(0));
  // 装備を描き込んだ絵が完成するまで、味方の枠には1pxの仮画像が入る。
  await page.waitForFunction(() => {
    const imgs = [...document.querySelectorAll('.bqp-allies .f img')];
    return imgs.length === 3 && imgs.every(img => img.complete && img.naturalWidth > 1 && img.naturalHeight > 1);
  }, null, { timeout: 15000 });
  await page.evaluate(() => clip.check());
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-film-'));
  try {
    const frames = [], start = performance.now();
    async function take(ms) {
      const until = performance.now() + ms;
      do {
        const t = performance.now() - start;
        const pic = await page.screenshot({ type: 'jpeg', quality: 93 });
        fs.writeFileSync(path.join(folder, frames.length + '.jpg'), pic);
        frames.push(t);
      } while (performance.now() < until);
    }
    for (const i of [0, 1, 2]) {
      await page.evaluate(i => clip.preview(i), i);
      await take(i ? 1550 : 700);
    }
    const base = await page.evaluate(() => performance.now()), offset = performance.now() - start;
    const { name, sounds, speed } = await page.evaluate(() => clip.hit());
    await take(4000);
    const end = performance.now() - start;
    const { at, missing, sources } = await page.evaluate(() => clip.finish());
    assert.deepEqual(errors, []);
    assert.equal(name, no === 17 ? '三弦の和音' : '影縫い');
    assert(sounds.length && at >= base);
    const tracks = sounds.map(s => ({ src: s.src, time: offset + at - base + s.at / speed }));
    encode(folder, path.join(out, 'boss-' + no + '.mp4'), frames, tracks, end);
    console.log(JSON.stringify({ no, name, missing, sources, frames: frames.length, sounds: tracks.length }));
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
}

async function main() {
  const out = process.argv[2];
  if (!out) throw Error('空の出力先を指定してください');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const { page, errors } = await openQuest(browser);
    await page.setViewportSize({ width: 390, height: 664 });
    for (const no of [17, 19]) await record(page, errors, no, out);
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
