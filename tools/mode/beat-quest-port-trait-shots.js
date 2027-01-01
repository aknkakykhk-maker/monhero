#!/usr/bin/env node
// 第2・3章のボスの特徴(シールド・復活・強化を奪う・ガッツを吸う…)が、戦いの画面で分かるかを見るための止め絵と動画。
//   node tools/mode/beat-quest-port-trait-shots.js --size 390x844 --out <出力先> [--eps 11,12] [--video] / --eps 21,22 … 宝箱の島  先に node tools/build.js
// 山場を本体の手番で進め、特徴が出る1手の前 → 当たった時 → 札 → 終わった後を撮る。--video はその1手をそのままの速さで録る(音も付ける)
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { openQuest, chrome } = require('./beat-quest-port-browser');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const [width, height] = arg('size', '390x844').split('x').map(Number), out = path.resolve(arg('out', 'tmp-port-trait')), video = process.argv.includes('--video');
const eps = arg('eps', '') ? arg('eps', '').split(',').map(Number) : Array.from({ length: 10 }, (_, i) => i + 11);

async function setup(no) {
  await document.fonts.ready;
  document.querySelector('#root').style.display = 'none';
  const slot = document.createElement('div');
  slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate;overflow:hidden';
  document.body.append(slot);
  const app = ReactDOM.createRoot(slot), st = BEAT_QUEST_STORE.get(), noop = () => {};
  const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: no > 20 ? 9000 : 5200 }));
  const party = { members, bank: {}, techs: {} }, seed = 7667;
  const list = Array.from({ length: no }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat();
  const gift = beatQuestArmGiftGive({ ...st, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, no);
  const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(no), gear: { items: [] }, loadout: {} };
  const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(no), seed });
  let b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch: Math.ceil(no / 10), seed });
  b.run = { step: 2, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: no, ch: Math.ceil(no / 10) };
  b = beatQuestItemBegin(beatQuestStoryFightBegin(b), 'dino', false, []);
  // 特徴が出る1手。before の手番を打つと after になる
  const hit = {
    11: (a, z, log) => log.shield === 'break', 12: (a, z, log) => log.revive > 0, 13: (a, z, log) => log.shield === 'break',
    14: (a, z, log) => log.port === 'bookmark' && z.foe.port.rage > 0, 15: (a, z) => z.round > a.round && z.foe.hp > a.foe.hp,
    16: (a, z) => z.round > a.round && z.foe.port.rage > 0, 17: (a, z, log) => log.port === 'chord', 18: (a, z) => z.round > a.round && z.foe.port.sh > a.foe.port.sh,
    19: (a, z, log) => log.port === 'seal', 20: (a, z, log) => log.port === 'spout',
    ...Object.fromEntries(Object.entries({ 21: 'sand', 22: 'lid', 23: 'futon', 24: 'land', 25: 'cage', 26: 'shell', 27: 'pin', 28: 'loose', 29: 'heavy', 30: 'ebb' }).map(([k, v]) => [k, v === 'lid' ? (a, z) => !a.foe.port.lid && z.foe.port.lid : (a, z, log) => log.port === v])),
  }[no];
  if (no > 20) b.members.forEach((m) => { m.hpMax *= 3; m.hp = m.hpMax; }); // 防具なしの隊なので、撮る間だけ厚くする
  let z = null;
  for (let n = 0; n < 400 && !z; n++) {
    const now = beatQuestTurnNow(b); if (!now) break;
    b.members.forEach((m) => { if (m.hp > 0) m.hp = Math.max(m.hp, Math.round(m.hpMax * 0.7)); m.guts = Math.max(m.guts, 60); }); // 撮る所まで倒れない隊にする(手順は本体のまま)
    const p = b.foe.port;
    if (now.who === 'foe' && { 14: 1, 19: 1, 20: 1 }[no]) p.next = no === 14 ? 1 : 2;
    if (no === 14 && now.who === 'foe') b.members.forEach((m) => { m.ab = { ...m.ab, atkUp: { t: 3, v: 0.2 } }; });
    const m = b.members[now.i], techs = now.who === 'ally' ? m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter((t) => t && beatQuestPortAttack(t) && t.guts <= m.guts).sort((x, y) => (no === 26 && p.next === 2 ? !!p[beatQuestKindOf(x)] - !!p[beatQuestKindOf(y)] : 0) || (no === 29 ? 1 : -1) * (x.power - y.power)) : [];
    const a = b, next = beatQuestTurnApply(b, { rate: 0.86, marv: 0.7, just: 0.22, done: true, nJ: 20, mJ: 14 }, techs[0] ? techs[0].id : null);
    if (next.over) break;
    if (hit(a, next, next.log[next.log.length - 1])) { z = next; break; }
    b = next;
  }
  if (!z) throw Error('第' + no + '話 特徴の1手まで進まない');
  const render = (x) => ReactDOM.flushSync(() => app.render(React.createElement(BeatQuestBattle, { st: { ...st, ...gift, party, battle: { ...x } }, onBack: noop, onPlay: noop })));
  window.traitClip = {
    before() { BEAT_QUEST_BOSS_SEEN.key = seed + '|2|0'; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); render(b); return beatQuestPortTraitMarks(b).map((x) => x.t); },
    hit() { render(z); const log = z.log[z.log.length - 1]; return { tech: log.tech, k: log.k, port: log.port, shield: log.shield, revive: log.revive, marks: beatQuestPortTraitMarks(z).map((x) => x.t), sounds: beatQuestSceneSe(log), speed: BEAT_QUEST_POLISH_SPD }; },
    end() { app.unmount(); slot.remove(); document.querySelector('#root').style.display = ''; },
  };
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  try {
    const { page, errors } = await openQuest(browser, { island: eps.some((n) => n > 20) });
    // 録画は画面の時計を SLOW 倍に遅くして撮り、あとで元の速さへ戻す(描画が遅い機械でもコマが粗くならない)
    const SLOW = 0.3, cdp = await page.context().newCDPSession(page);
    if (video) {
      await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: SLOW });
      await page.evaluate((k) => {
        const now = performance.now.bind(performance), t0 = now(), later = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window);
        performance.now = () => t0 + (now() - t0) * k;
        window.setTimeout = (f, ms = 0, ...a) => later(f, ms / k, ...a);
        window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
      }, SLOW);
    }
    await page.setViewportSize({ width, height });
    for (const no of eps) try {
      await page.evaluate(setup, no);
      const was = await page.evaluate(() => traitClip.before());
      await page.waitForFunction(() => { const l = [...document.querySelectorAll('.bqp-allies .f img, .bqp-foe-art img.art')]; return l.length >= 4 && l.every((i) => i.complete && i.naturalWidth > 1); }, null, { timeout: 15000 });
      await page.waitForTimeout(700);
      const name = (k) => path.join(out, `${width}-${no}-${k}`), shot = (k) => page.screenshot({ path: name(k) + '.jpg', type: 'jpeg', quality: 86 });
      if (!video) {
        await shot('1前');
        const r = await page.evaluate(() => traitClip.hit());
        await page.waitForTimeout(1500 / r.speed); await shot('2当たり');
        await page.waitForTimeout(500); await shot('3札');
        await page.waitForTimeout(3200); await shot('4後');
        console.log(no, JSON.stringify({ was, ...r, sounds: r.sounds.length }));
      } else {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-trait-')), at = [], t0 = performance.now(), clock = () => (performance.now() - t0) * SLOW; // 画面の中の時刻
        const take = async (ms) => { const until = clock() + ms; do { const t = clock(); fs.writeFileSync(path.join(dir, at.length + '.jpg'), await page.screenshot({ type: 'jpeg', quality: 90 })); at.push(t); } while (clock() < until); };
        await take(1400); const offset = clock(), r = await page.evaluate(() => traitClip.hit()); await take(3600);
        const end = clock();
        fs.writeFileSync(path.join(dir, 'frames'), at.map((t, i) => `file ${i}.jpg\nduration ${((at[i + 1] ?? end) - t) / 1000}`).concat(`file ${at.length - 1}.jpg`).join('\n') + '\n');
        const args = ['-y', '-loglevel', 'error', '-f', 'concat', '-i', path.join(dir, 'frames')];
        const tr = r.sounds.map((s, i) => { args.push('-i', path.resolve(__dirname, '../../monster-hero', s.src)); return `[${i + 1}:a]adelay=${Math.round(offset + s.at / r.speed)}:all=1[s${i}]`; });
        execFileSync('ffmpeg', [...args, ...(tr.length ? ['-filter_complex', [...tr, tr.map((_, i) => `[s${i}]`).join('') + `amix=inputs=${tr.length}:normalize=0,alimiter=limit=0.8,apad[o]`].join(';'), '-map', '0:v', '-map', '[o]', '-c:a', 'aac'] : []),
          '-vf', 'fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-t', String(end / 1000), '-movflags', '+faststart', name('特徴') + '.mp4']);
        fs.rmSync(dir, { recursive: true, force: true });
        console.log(no, at.length + 'コマ', (at.length / end * 1000).toFixed(1) + 'コマ/秒');
      }
      await page.evaluate(() => traitClip.end());
    } catch (e) { bad++; console.log('NG', no, String(e).slice(0, 300)); await page.evaluate(() => window.traitClip?.end()).catch(() => {}); }
    if (errors.length) { bad++; console.log('NG 画面のエラー', errors.slice(0, 3)); }
  } finally { await browser.close(); }
  process.exitCode = bad ? 1 : 0;
})();
