#!/usr/bin/env node
// 第3章の山場の絵・仕掛けの印・技の絵・お話の小道具を、組み立てた本体の部品で並べて見る。先に node tools/build.js
// 章の印・ユーザーの保存・外のサーバーは使わない。SHOT_DIR=<フォルダ> で写真も残す
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright'), { openQuest, chrome } = require('./beat-quest-port-browser');
const dir = process.env.SHOT_DIR;
// [絵, 場所]。戦場の絵と、お話で指し示す相手の絵が、この表と同じか
const scene = [
  ['bq3-sand-crab.png', 'beach'], ['bq-mimic.png', 'grove'], ['bq3-nest-bird.png', 'bell_town'], ['bq-story/24.webp', 'chest_cape'],
  ['bq-story/25.webp', 'herb_hill'], ['bq3-hermit-crab.png', 'island_quay'], ['bq3-tag-serpent.png', 'storehouse'],
  ['bq-blackband-member.png', 'island_quay'], ['bq-story/29.webp', 'beach'], ['bq-story/30.webp', 'chest_cape'],
];
function setup(scene) {
  BEAT_QUEST_FOE_GL.usable = () => false; // 動く絵の面を10枚同時には開かない。もとの絵で見る
  const box = document.createElement('div'); box.id = 'stage-test';
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#111;overflow:hidden';
  document.body.append(box);
  const style = document.createElement('style');
  style.textContent = '#stage-test>main{display:grid;grid-template-columns:repeat(5,1fr)}#stage-test>main>div{container-type:inline-size;min-width:0}#stage-test main .bqp-field{height:320px;position:relative;overflow:hidden;background-size:cover;background-position:50% 80%}#stage-test main .bqp-wide .bqp-field{height:160px}';
  document.head.append(style);
  const e = React.createElement, Css = ({ t }) => e('style', null, t), at = (no) => scene[no - 21];
  // 話ごとの、仕掛けの途中の形。n … 0〜3(進み具合)
  window.__state = (no, n, down) => {
    const port = { no, acts: n, next: n === 3 ? 2 : 0, since: n, ...{
      21: { sand: n < 2 }, 22: { lid: n % 2 === 1 }, 23: { futon: Math.max(0, 2 - n) }, 24: { steps: Math.min(2, n) }, 25: { cage: n * 8 },
      27: { pin: n === 3 ? 1 : null }, 28: { thread: 3 - (n % 3), loose: n === 3 }, 29: { heavy: n >= 2 }, 30: { left: 8 - 2 * (n + 1) },
    }[no] };
    return { sp: beatQuestStoryBossOf(no).sp, look: beatQuestStoryBossOf(no).look, name: 'x', port, kind: 'boss', acts: n, hp: down ? 0 : n > 1 ? 300 : 900, hpMax: 1000 };
  };
  let root = ReactDOM.createRoot(box);
  window.__draw = (n, down, wide) => ReactDOM.flushSync(() => root.render(e(React.Fragment, null, e(Css, { t: BEAT_QUEST_POLISH_CSS + BEAT_QUEST_FOE_STAGE_CSS + BEAT_QUEST_PORT_BATTLE_CSS + BEAT_QUEST_ISLAND_STAGE_CSS }),
    e('main', null, scene.map(([, bg], i) => {
      const foe = window.__state(i + 21, n, down), b = { foe, round: n + 1, over: down ? 'win' : '', members: [], log: [], run: { seed: 1, step: 2 } };
      return e('div', { className: wide ? 'bqp-wide' : '', key: i, 'data-ep': i + 21 }, e('div', { className: 'bqp-field', style: { backgroundImage: 'url(images/story-bg/bq3_bg_' + bg + '.jpg)' } },
        e(BeatQuestIslandField, { b, stage: beatQuestIslandStage(foe), down, wide })));
    })))));
  window.__waveSrc = () => BEAT_QUEST_ISLAND_STAGE.get(30)?.art.body || '';
  window.__cast = () => Object.values(BEAT_QUEST_ISLAND_CAST).map((m) => m.src());
  window.__rings = [];
  Audio_.fgPlaySeFile = (name, o) => { if (name === BEAT_QUEST_ISLAND_BELL) window.__rings.push(o.rate); };
  window.__cue = (fx, wide, live) => ReactDOM.flushSync(() => root.render(e('section', { style: { position: 'fixed', inset: 0, '--story-sheet-h': wide ? '229px' : '300px' /* 本物の画面で測った窓の高さ(横844は229px) */ } }, e(Css, { t: BEAT_QUEST_ISLAND_STORY_CSS }), e(BeatQuestIslandCue, { cue: fx, key: fx, live, wide }))));
  // 横長は、並びが敵の札(名前とライフの間)に入る。実際の戦いの画面で見る
  window.__battle = (no, n, over) => {
    root.unmount(); root = ReactDOM.createRoot(box);
    const state = BEAT_QUEST_STORE.get(), party = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 10421 })), bank: {}, techs: {} };
    const equip = { arms: beatQuestNormalizeArms({ items: [] }), armWield: {}, armSlots: 4, gear: { items: [] }, loadout: {} };
    const b = beatQuestTurnStart({ party, boss: beatQuestStoryBossOf(no), tier: 2, equip, progression: true, ch: 3 });
    b.run = { step: 2, foes: [b.foe, b.foe, b.foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 7, story: no, ch: 3 };
    Object.assign(b.foe.port, window.__state(no, n).port); if (over) b.foe.hp = 0; beatQuestIslandSync(b);
    b.queue = [...b.queue.filter((u) => u.who === 'ally'), { who: 'foe', i: 0 }];
    BEAT_QUEST_BOSS_SEEN.key = [7, 2, 0].join('|');
    const noop = () => {};
    ReactDOM.flushSync(() => root.render(e(BeatQuestBattle, { key: no + '/' + n, st: { ...state, party, battle: b }, onBack: noop, onPlay: noop })));
  };
  window.__moves = (w, h) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }), unit = Math.min(w, h), b = { foe: { kind: 'boss', port: { no: 30 } } };
    const foes = Object.values(BEAT_QUEST_ISLAND_FOES).flatMap((row) => [row.road, ...row.skills]).map((m) => [m.name, m.target, 'foe']);
    for (const [tech] of foes) if (!Object.hasOwn(BEAT_QUEST_ISLAND_MOVES, tech)) throw Error(tech + 'の絵が無い');
    // 表に残っている技も、全部描けるか
    const all = foes.concat(Object.keys(BEAT_QUEST_ISLAND_MOVES).filter((t) => !foes.some(([n]) => n === t)).map((t) => [t, 'one', t === BEAT_QUEST_ISLAND_LEGEND.move ? 'ally' : 'foe']));
    for (const [tech, target, k] of all) {
      const look = beatQuestPortMoveLook(b, { k, tech });
      if (look !== BEAT_QUEST_ISLAND_MOVES[tech] || beatQuestPortMoveLook({ foe: {} }, { k, tech })) throw Error(tech);
      const ends = target === 'all' ? [.16, .32, .49].map((x) => [w * x, h * .73]) : [[w * .3, h * .64]];
      for (const t of [690, 1150, 1500, 1610, 1870]) {
        g.clearRect(0, 0, w, h);
        beatQuestPortDraw(g, { w, h, unit, origin: [w * .67, h * .32], ends, walls: [], guard: null, spout: [w * .66, h * .27], roof: 18 }, look, t, false, {});
        if (t === 1610 && !new Uint32Array(g.getImageData(0, 0, w, h).data.buffer).some((x) => x)) throw Error(tech + 'の当たり');
      }
    }
    // 決着。第30話は波が引く絵、第24・29話は競走。ほかの話と、勝つ前には付かない
    const end = (no, over) => beatQuestPortMoveLook({ over, foe: { kind: 'boss', port: { no } } }, { k: 'ally', tech: '打撃' });
    for (let no = 21; no <= 30; no++) {
      const want = no === 30 ? BEAT_QUEST_ISLAND_END_WAVE : no === 24 || no === 29 ? BEAT_QUEST_ISLAND_FINISH : null;
      if (end(no, 'win') !== want || end(no, '')) throw Error('決着の絵 第' + no + '話');
    }
    return [foes.length, new Set(all.map((x) => x[0])).size, Object.keys(BEAT_QUEST_ISLAND_MOVES).length];
  };
}
async function run() {
  const b = await chromium.launch({ headless: true, executablePath: process.env.BQ_EXECUTABLE || chrome });
  try {
    if (dir) fs.mkdirSync(dir, { recursive: true });
    const { page: p, errors } = await openQuest(b, { island: true }), missing = [];
    p.on('response', (r) => { if (r.status() === 404 && /\/images\//.test(r.url())) missing.push(r.url()); });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(setup, scene);
    const pics = (sel = 'img') => p.evaluate((s) => Promise.all(Array.from(document.querySelectorAll('#stage-test ' + s), (im) => im.decode())), sel);
    const lit = (sel) => p.evaluate((s) => Array.from(document.querySelectorAll(s), (el) => [el.children.length, el.querySelectorAll('[data-lit]').length]), sel);
    const inside = (sel, frame) => p.evaluate(([sel, frame]) => { const all = Array.from(document.querySelectorAll(sel + ' i')); return all.length > 0 && all.every((el) => {
      const r = el.getBoundingClientRect(), f = el.closest(frame).getBoundingClientRect(); return r.left >= f.left && r.top >= f.top && r.right <= f.right && r.bottom <= f.bottom && r.width > 8; }); }, [sel, frame]);
    const PAWS = [2, 4, 6, 7]; // 第24話の足跡。着地で8つ
    for (const wide of [false, true]) {
      await p.setViewportSize({ width: wide ? 1600 : 1100, height: wide ? 320 : 640 });
      for (const n of [0, 1, 2, 3, 4]) {
        const down = n === 4, k = down ? 1 : n;
        await p.evaluate((a) => window.__draw(...a), [k, down, wide]);
        await p.waitForFunction(() => document.querySelectorAll('#stage-test [data-beat-quest-foe-stage]').length === 10 && window.__waveSrc().startsWith('blob:'), null, { timeout: 5000 });
        await pics();
        const stages = await p.evaluate(() => Array.from(document.querySelectorAll('#stage-test [data-beat-quest-foe-stage]'), (el) => [Number(el.dataset.beatQuestFoeStage), el.querySelector('.body .art').getAttribute('src').replace(/\?v=\w+$/, '')])); // 後ろの版の番号は見ない
        assert.deepEqual(stages.map((x) => x[0]), scene.map((_, i) => i + 21));
        stages.slice(0, 9).forEach(([no, src], i) => assert(src.endsWith(scene[i][0]), '第' + no + '話の絵 ' + src));
        if (wide) assert.equal(await p.locator('#stage-test .bqis-score').count(), 0, '横長では、戦場に並びを出さない');
        else {
          assert.deepEqual(await lit('#stage-test .bqis-score'), [[8, down ? 8 : PAWS[k]], [8, down ? 8 : 2 * (k + 1)]], '足跡と音符の数');
          assert(await inside('#stage-test .bqis-score', '.bqp-field'), '足跡と音符は八つとも戦場内');
        }
        // 弓の糸は残りの数だけ。ゆるんだ時は3本ともたるむ。決着の後は出さない
        const strings = p.locator('#stage-test .bqis-strings');
        assert.equal(await strings.locator('> i').count(), down ? 0 : k === 3 ? 3 : 3 - k);
        assert.equal(await p.locator('#stage-test .bqis-strings[data-loose]').count(), !down && k === 3 ? 1 : 0);
        // 話ごとの仕掛けの印(決着の後は、どれも消える)
        const badges = await p.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('#stage-test [data-ep]'), (el) => [el.dataset.ep, Array.from(el.querySelectorAll('.bqis-badge'), (x) => x.className.replace('bqis-badge ', '')).join()]).filter(([, v]) => v)));
        assert.deepEqual(badges, down ? {} : { 22: k % 2 ? 'note' : 'note shut', 25: 'leaf', ...(k === 3 ? { 27: 'tag pinned' } : {}), ...(k >= 2 ? {} : { 29: 'parcel' }) });
        assert.equal(await p.locator('#stage-test .island21 svg.bqpt-sign').count(), down ? 0 : 1, '第21話の砂の山');
        // チェレは戦いの相手にしない。奥に1人だけ
        assert.equal(await p.locator('#stage-test [data-beat-quest-foe-stage] [src*="/30.webp"]').count(), 0);
        assert.equal(await p.locator('#stage-test .bqis-far[src*="/30.webp"]').count(), 1);
        // 波は決着で引く。競走の相手(第24・29話)は倒れた絵にしない
        assert.equal(await p.locator('#stage-test .island30 img.down').count(), down ? 1 : 0);
        assert.equal(await p.locator('#stage-test .island24 img.down, #stage-test .island29 img.down').count(), 0);
        assert.equal(await p.locator('#stage-test img.down').count(), down ? 8 : 0);
        if (dir) await p.screenshot({ path: path.join(dir, (wide ? 'wide' : 'tall') + (n + 1) + '.png'), animations: 'disabled' });
      }
    }
    // 実際の戦いの画面での並び。縦は戦場の中、横長は敵の札の中(名前とライフの間)に、八つとも収まる
    for (const wide of [false, true]) {
      await p.setViewportSize(wide ? { width: 844, height: 390 } : { width: 390, height: 844 });
      for (const no of [24, 30]) for (const n of [0, 1, 2, 3]) {
        await p.evaluate((a) => window.__battle(...a), [no, n]); await pics('.bqis-score img');
        const row = '#stage-test ' + (wide ? '.bqp-plate .nm > .bqis-score' : '.bqp-field > .bqis-score'), say = (wide ? '横長' : '縦') + ' 第' + no + '話';
        assert.deepEqual(await lit('#stage-test .bqis-score'), [[8, no === 24 ? PAWS[n] : 2 * (n + 1)]], '並びは1つだけ ' + say);
        assert(await inside(row, wide ? '.bqp-plate' : '.bqp-field'), '足跡と音符は、八つとも枠の中 ' + say);
        if (wide) assert(await p.evaluate((s) => { const r = document.querySelector(s), a = r.previousElementSibling.getBoundingClientRect(), c = r.nextElementSibling.getBoundingClientRect(), x = r.getBoundingClientRect(); return a.right <= x.left + .5 && x.right <= c.left + .5; }, row), '名前とライフに重なる ' + say);
      }
    }
    for (const size of [[320, 568], [390, 844], [844, 390]]) assert.deepEqual(await p.evaluate((s) => window.__moves(...s), size), [40, 43, 43]);
    console.log('OK 40種の敵の技と、表の43種を3画面で描画・競走と波の決着');
    assert.deepEqual((await p.evaluate(() => window.__cast())).map((s) => s.replace(/^.*images\/monsters\/|\?v=\w+$/g, '')), scene.map(([n]) => n));
    const cues = ['address', 'unseal', 'ribbon', 'closed', 'open', 'herb', 'chest', 'bell', 'wave', 'shine', 'notes'];
    const draw = (fx, wide, live = false) => p.evaluate((a) => window.__cue(...a), [fx, wide, live]);
    for (const wide of [false, true]) {
      await p.setViewportSize(wide ? { width: 844, height: 390 } : { width: 390, height: 844 });
      for (const cue of cues) {
        await draw(cue, wide);
        assert.equal(await p.evaluate((x) => beatQuestIslandNext(x), cue), ({ closed: 'もう一度開ける', unseal: 'ふたを閉じる' })[cue] || '次へ');
        if (cue === 'address' || cue === 'closed') {
          const tag = p.locator('.bqic-tag');
          assert.equal(await tag.innerText(), 'チェレへ');
          assert(await tag.evaluate((e) => { const b = e.getBoundingClientRect(), r = e.closest('[data-bq-island-fx]').getBoundingClientRect(); return parseFloat(getComputedStyle(e).fontSize) >= 14 && b.left > r.left && b.right < r.right && b.top > r.top && b.bottom < r.bottom - 4; }));
        }
        await pics();
        assert(await p.evaluate(() => { const r = document.querySelector('.bqic-prop').getBoundingClientRect(); return r.width > 32 && r.height > 32 && r.left > 0 && r.top > 0 && r.right < innerWidth && r.bottom < innerHeight; }), cue + 'の位置');
        if (dir && ['address', 'unseal', 'closed', 'open'].includes(cue)) await p.locator('[data-bq-island-fx]').screenshot({ path: path.join(dir, cue + (wide ? '-wide' : '-tall') + '.png') });
      }
    }
    const rings = () => p.evaluate(() => window.__rings);
    await p.evaluate(() => { window.__rings.length = 0; }); // 戦いの画面で鳴った分は数えない
    await draw('chest', true); await draw('notes', true, true);
    await p.waitForFunction(() => window.__rings.length === 8, null, { timeout: 5000 });
    const notes = await rings();
    assert.deepEqual(notes.map((x) => Math.round(Math.log2(x / notes[0]) * 12)), [0, 2, 4, 2, 0, 2, 4, 7]);
    await draw('bell', false); await draw('notes', false, true);
    await p.waitForFunction(() => window.__rings.length === 9, null, { timeout: 3000 });
    await draw('open', false); await p.waitForTimeout(350);
    assert.equal((await rings()).length, 9);
    console.log('OK 既存の絵10体・' + cues.length + '種の合図・八音の順・話を送る時の停止');
    assert.deepEqual(errors, []); assert.deepEqual(missing, []);
    console.log('OK 10体・縦横・仕掛けの4段と決着・波の1コマと奥のチェレ・足跡と音符(横長は敵の札の中)');
  } finally { await b.close(); }
}
run().catch((e) => { console.error(e); process.exitCode = 1; });
