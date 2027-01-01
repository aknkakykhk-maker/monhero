#!/usr/bin/env node
// 第2章の山場で次の攻撃・効果・行動順と、選んだ技の予測が重ならないことを実際の画面で測る。
// node tools/mode/beat-quest-port-layout-check.js  先に node tools/build.js
//   7つの大きさを1本で回すと、CI の台では10分を超える。--part a〜d で分けて回せる(CI は自分で分ける。無ければ全部)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { openQuest } = require('./beat-quest-port-browser');

async function measure([from, to]) {
  await document.fonts.ready;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const slot = document.createElement('div');
  slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate';
  document.body.append(slot);
  const root = ReactDOM.createRoot(slot), noop = () => {}, state = BEAT_QUEST_STORE.get();
  const failures = [], q = (s) => slot.querySelector(s);
  const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 2150 }));
  const party = { members, bank: {}, techs: {} }, seed = 7667;
  const extra = { 13: ['敵の番'], 15: ['敵の番'], 11: ['敵の番'], 12: ['敵の番'], 14: ['周回', 'しおり', '敵の番'], 16: ['うたた寝','敵の番'], 17: ['弦','敵の番'], 18: ['周回','敵の番'], 19: ['封印', '敵の番'], 20: ['周回', '救出', '回復', 'ひと休み', '敵の番'] };
  // 潮吹き、次の反撃、残り1からの決着。帯の右端を、当たる前・直後・白い帯が追いついた後に測る。
  let bars = 0, avoided = 0;
  async function checkLife(b, label, dodge = false) {
    const act = beatQuestTurnNow(b), member = b.members[act.i], foe = act.who === 'foe';
    const attack = foe ? null : member.techs.find((id) => beatQuestPortAttack(beatQuestTechById(member.sp, id, member)));
    if (!foe && !attack) throw Error('攻撃技なし ' + label);
    const next = beatQuestTurnApply(b, { rate: .86, marv: .7, just: .2, done: true, nJ: 20, mJ: 14 }, attack);
    const el = React.createElement;
    ReactDOM.flushSync(() => root.render(el('div', { 'data-mh-screen': '', 'data-beat-quest': '', 'data-beat-quest-battle': '', className: 'mhbq bqv-camp' },
      el('style', null, BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_POLISH_CSS + BEAT_QUEST_LIFE_CSS + BEAT_QUEST_PORT_BATTLE_CSS),
      el(BeatQuestScene, { key: label, b: next, onDone: noop }))));
    const scene = q('.mhqs[data-port-move]');
    if (!scene) throw Error('港の技なし ' + label);
    const num = scene.querySelector('.num'), values = [num.textContent];
    const watch = new MutationObserver(() => values.push(num.textContent));
    watch.observe(num, { subtree: true, characterData: true, childList: true });
    const owners = foe ? next.members : [next.foe];
    const gauges = [...scene.querySelectorAll(foe ? '.ui [data-beat-quest-life] .hp' : '.ui .foe .hp')];
    if (gauges.length !== owners.length) throw Error('ライフの本数 ' + label);
    const start = performance.now();
    const anims = scene.getAnimations({ subtree: true });
    for (const t of [0, 1500, 2350]) {
      // 第1章と共通の味方の帯は、命中時に動きを作る。敵の帯は場面の始めからある。
      if (foe && t) {
        const at = 1350 / BEAT_QUEST_POLISH_SPD + (t === 1500 ? 70 : 900);
        await new Promise((done) => setTimeout(done, Math.max(0, start + at - performance.now())));
      }
      // 白い帯が追いつく動きは、技の演出の当たる時刻に合わせて後から作られる。作られるのを待ってから、最後まで進めて測る
      if (foe && t === 2350) for (let k = 0; k < 60; k++) {
        const late = gauges.filter((box) => {
          for (const a of box.getAnimations({ subtree: true })) a.finish();
          const g = box.querySelector('i.ghost'), u = owners[Number(box.closest('[data-beat-quest-life]').dataset.beatQuestLife)];
          return Math.abs(parseFloat(getComputedStyle(g).width) / box.clientWidth - Math.max(0, u.hp) / u.hpMax) > .01;
        });
        if (!late.length) break;
        await new Promise((done) => setTimeout(done, 50));
      }
      for (const a of anims) { a.pause(); a.currentTime = t; }
      await frame();
      for (const [i, box] of gauges.entries()) {
        const region = box.getBoundingClientRect(), css = getComputedStyle(box);
        const left = region.left + parseFloat(css.borderLeftWidth);
        const span = region.right - parseFloat(css.borderRightWidth) - left;
        if (span <= 0 || css.overflowX !== 'hidden') failures.push(label + ' 帯の枠 ' + i);
        const seat = foe ? Number(box.closest('[data-beat-quest-life]').dataset.beatQuestLife) : i;
        const unit = owners[seat], after = Math.max(0, unit.hp) / unit.hpMax;
        for (const kind of ['cur', 'ghost']) {
          const fill = box.querySelector('i.' + kind);
          const before = foe ? b.members[seat].hp / b.members[seat].hpMax : parseFloat(fill.style.getPropertyValue('--b')) / 100;
          const expected = (t < (kind === 'cur' ? 1350 : 2300) ? before : after) * span;
          const actual = fill.getBoundingClientRect().right - left;
          if (!(Math.abs(actual - expected) <= .65)) failures.push([label, t, i, kind, actual, expected].join(' '));
        }
      }
    }
    bars += gauges.length;
    // 数字は演出の時刻ではなく、実際の時刻で増える。最後の数値も確認してから文字幅を測る。
    const log = next.log.at(-1);
    if (dodge ? log.v !== 0 : !(log.v > 0)) throw Error('ダメージの条件 ' + label);
    // 2体以上に当たった時は「合計」が付く
    const many = foe && (log.vs || []).filter((v) => v > 0).length > 1;
    const expected = dodge ? 'ノーダメージ' : (many ? '合計 ' : '') + (foe ? '−' : '') + log.v.toLocaleString();
    for (let i = 0; i < 50 && num.textContent !== expected; i++) await new Promise((done) => setTimeout(done, 50));
    watch.disconnect();
    if (num.textContent !== expected || values.some((v) => /^[−-]?0$/.test(v))) failures.push(label + ' 数字 ' + values.join('→'));
    for (const t of [1490, 1600, 1720, 1960]) {
      for (const a of anims) a.currentTime = t;
      await frame();
      // 横長では「合計」を出さず、1体ずつの数字で見せる作り。その時は、当たった子の数字を全部見る
      const seats = getComputedStyle(num).display === 'none' ? [...scene.querySelectorAll('[data-beat-quest-lifes] .on .hd')] : [num];
      if (!seats.length) failures.push(label + ' 数字がどこにも無い ' + t);
      for (const num of seats) {
      // 1体ずつの数字が大きくなる動き(0.26秒)は、当たった時に後から作られ、上の anims に入らない。途中をたまたま測らないよう、最後まで進めてから測る
      for (const a of num.getAnimations()) if (!anims.includes(a)) a.finish();
      const r = num.getBoundingClientRect();
      if (!r.width || !r.height || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight
        || +getComputedStyle(num).opacity === 0) failures.push(label + ' 文字が切れる ' + t);
      }
    }
    if (dodge) avoided += gauges.length;
  }
  let total = 0;
  try {
    for (let ep = from; ep <= to; ep++) {
      const list = Array.from({ length: ep }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat();
      const gift = beatQuestArmGiftGive({ ...state, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, ep);
      const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(ep), gear: { items: [] }, loadout: {} };
      const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(ep), seed });
      for (const mode of ['満タン', ...(extra[ep] || [])]) {
        const label = '第' + ep + '話・' + mode;
        const b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch: 2 });
        const lap = mode === '周回';
        b.run = { step: lap ? 3 : 2, foes: lap ? [foes[0], ...foes] : foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: ep, ch: 2, lap };
        if (ep === 16 && mode !== 'うたた寝') b.round = 4;
        if (mode === 'しおり') b.foe.port.next = 2;
        if (mode === 'ひと休み') { b.foe.port.next = 2; b.foe.port.breath = 2; b.foe.acts = 3; beatQuestPortAfterFoe(b, {}); }
        // 第11話は初手が敵。味方の番の配置も敵が1回動いた状態で検査する。
        if (ep === 11) b.foe.port.acts = b.foe.acts = 1;
        b.queue = beatQuestPortOrder(b, [...b.queue.filter((u) => u.who === 'ally'), { who: 'foe', i: 0 }]);
        if (mode === '敵の番') {
          b.queue.unshift(b.queue.pop());
          b.foe.port.acts = b.foe.acts = 2;
          b.foe.port.next = 2;
          if (ep === 20) b.foe.port.breath = 5;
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
          const bell = beatQuestArmTech({ form: 'bell', uid: 'bell', tier: 2, rarity: 'N', dup: 0, plus: 0 }, m.sp);
          m.techs = [bell.id];
          m.wt = { ...m.wt, [bell.id]: bell };
          b.members[0].hp = Math.floor(b.members[0].hpMax / 2);
        }
        if (mode === '封印') { b.round = 2; b.foe.acts = 2; b.foe.port.next = 2;
          beatQuestPortAfterFoe(b, { aim: beatQuestPortSealTarget(b), vs: [1, 1, 1] }); }
        BEAT_QUEST_BOSS_SEEN.key = [seed, b.run.step, 0].join('|');
        ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestBattle, {
          key: label, st: { ...state, ...gift, party, battle: b }, onBack: noop, onPlay: noop,
        })));
        await frame(); await frame();
        for (const a of slot.getAnimations({ subtree: true })) if (a.animationName === 'bqpPop') a.finish();
        const need = ['[data-port-boss="' + ep + '"]', '.bqp-order'];
        if (mode === '敵の番') {
          need.push('.bqpt-alert', '.bqpt-signal');
          const text = { 13: '帆柱倒し', 15: '投網', 16: '大波', 17: '和音', 18: '沖つ波', 19: '影縫い', 11: 'ゆりかご', 12: '巻きもどし', 14: '嵐', 20: '潮吹き' };
          if (q('.bqpt-alert')?.textContent !== text[ep]) failures.push(label + ' 大技の合図が不一致');
        }
        if (mode === '敵の番') need.push('[data-beat-quest-guard-pick]', '.bqp-pred.def[data-beat-quest-hurt]');
        else need.push('.bqp-pred', '.bqx-g.full');
        if (mode === 'うたた寝' || mode === 'ひと休み') {
          if (q('.bqp-next') || b.queue.some((u) => u.who === 'foe') || !q('.bqpt-cue')?.innerText.includes(mode)) failures.push(label + ' 敵の休み中の予告');
        } else if (mode !== '敵の番') need.push('.bqp-next');
        if (mode === 'ひと休み') need.push('.bqpt-aim', '[data-port-attack="的"]');
        if (mode === '弦') need.push('[data-port-attack="弦"]');
        if (lap) need.push('.bqp-sub .tag + .tag', '.nmf.ln');
        if (mode === '救出') need.push('.bqp-pred em');
        if (mode === '回復') need.push('.bqp-pred.heal');
        for (const s of need) if (!q(s)?.getBoundingClientRect().height) failures.push(label + ' 表示なし ' + s);
        if (mode === '封印' && !b.foe.port.seal) failures.push(label + ' 封印なし');
        if (mode === 'しおり' && !q('.bqpt-cue')?.innerText.includes('しおりの合図')) failures.push(label + ' しおりの合図なし');
        const boxes = [...slot.querySelectorAll('.bqp-sub>.steps, .bqp-sub>.tag, .bqp-next, .bqp-pred, .bqp-order, .bqpt-aim, .bqpt-alert')];
        for (const [i, x] of boxes.entries()) {
          const a = x.getBoundingClientRect();
          if (a.left < -0.5 || a.right > innerWidth + 0.5 || a.top < -0.5 || a.bottom > innerHeight + 0.5) failures.push(label + ' 画面外 ' + x.className);
          for (const y of boxes.slice(i + 1)) {
            const c = y.getBoundingClientRect();
            if (Math.min(a.right, c.right) > Math.max(a.left, c.left) && Math.min(a.bottom, c.bottom) > Math.max(a.top, c.top)) failures.push(label + ' 重なり ' + x.className + '・' + y.className);
          }
        }
        total++;
        if (ep === 20 && ['敵の番', 'ひと休み', '救出'].includes(mode)) await checkLife(b, label);
        if (ep === 20 && mode === '敵の番') {
          await checkLife({ ...b, members: b.members.map((m) => ({ ...m, dodge: 1 })) }, label + ' 全員回避', true);
        }
      }
    }
  } finally { root.unmount(); slot.remove(); }
  return { failures, total, bars, avoided, width: innerWidth, height: innerHeight };
}

const SIZES = { a: [[320, 568], [375, 667]], b: [[390, 844], [844, 390]], c: [[568, 320], [375, 553]], d: [[390, 664]] };
const PARTS = require('../ci/parts').pick(['a', 'b', 'c', 'd']);
const only = process.argv.includes('--size') ? process.argv[process.argv.indexOf('--size') + 1] : ''; // 1つの大きさだけ見る
(async () => {
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  try {
    const errors = [];
    for (const [width, height] of PARTS.flatMap((x) => SIZES[x])) {
      if (only && only !== width + 'x' + height) continue;
      const { page, errors: pageErrors } = await openQuest(browser), cdp = await page.context().newCDPSession(page); // 前の大きさの絵を持ち越さないよう、毎回開き直す
      await page.setViewportSize({ width, height });
      // 30場面を続けて描くと、使い終わった絵で3GBを超える(CI の台で遅くなり、落ちる)。2話ごとに片づける
      const r = { failures: [], total: 0, bars: 0, avoided: 0 };
      for (let ep = 11; ep <= 20; ep += 2) {
        const x = await page.evaluate(measure, [ep, ep + 1]);
        assert.deepEqual([x.width, x.height], [width, height]);
        r.failures.push(...x.failures); r.total += x.total; r.bars += x.bars; r.avoided += x.avoided;
        await cdp.send('Memory.simulatePressureNotification', { level: 'critical' }); await cdp.send('HeapProfiler.collectGarbage');
      }
      assert.equal(r.total, 30);
      assert.equal(r.bars - r.avoided, 5);
      assert.equal(r.avoided, 3);
      console.log(width + '×' + height, r.total + '場面', 'ライフ' + r.bars + '本', r.failures.length + '件');
      errors.push(...pageErrors, ...r.failures);
      await page.context().close();
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
