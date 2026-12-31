#!/usr/bin/env node
// ビートクエストの戦い: 低い縦画面で EX が満タンの時も敵と味方の絵が出ること・「何もしない」の説明が言葉の途中で折れないことを、本物の画面で確かめる。
//   node tools/mode/beat-quest-short-field-check.js [--only 375x553]   先に node tools/build.js
//   戦場の高さが150pxを切ると、39-beat-quest-ex-ui.jsx の決まりで敵と味方の絵が消える。技の枚数で操作の欄が1段増えると起きる(2026-12-31)。
//   第1・7・10話 × 隊2つ × 武器あり・なし × 味方3体の番と敵の番。保存は見るブラウザの中だけ
'use strict';
const at = process.argv.indexOf('--only'), SIZES = at > 0 ? [process.argv[at + 1]] : ['375x553', '320x568', '390x664', '390x844'];
require('./lib/beat-quest-battle-page')(async ({ page, ev, must }) => {
  await ev(() => beatQuestGuideStop(true));
  for (const size of SIZES) {
    const [width, height] = size.split('x').map(Number); await page.setViewportSize({ width, height });
    const rows = await ev(async () => {
      await document.fonts.ready;
      const slot = document.createElement('div'); slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate'; document.body.append(slot);
      const root = ReactDOM.createRoot(slot), noop = () => {}, state = BEAT_QUEST_STORE.get(), out = [], frame = () => new Promise((ok) => requestAnimationFrame(ok));
      for (const ep of [1, 7, 10]) for (const sps of [['Mocchi', 'Tiger', 'Suezo'], ['Mocchi', 'Pixie', 'Golem']]) for (const armed of [false, true]) {
        const party = { members: sps.map((sp) => ({ sp, exp: 900 })), bank: {}, techs: {} }; let equip = null;
        if (armed) {
          const list = Array.from({ length: ep }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat();
          const gift = beatQuestArmGiftGive({ ...state, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, ep);
          equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(ep), gear: { items: [] }, loadout: {} };
        }
        const boss = beatQuestStoryBossOf(ep), n = beatQuestTurnStart({ party, boss, tier: 2, equip, progression: true, ch: 1 }), ally = [0, 1, 2].map((i) => ({ who: 'ally', i })), foe = { who: 'foe', i: 0 };
        for (const turn of [0, 1, 2, 'foe']) {
          const battle = { ...n, armed, members: n.members.map((m) => ({ ...m, x: 100 })), queue: turn === 'foe' ? [foe, ...ally] : [ally[turn], ...ally.filter((a) => a.i !== turn), foe], round: turn === 'foe' ? 4 : 3, aw: 0,
            foe: { ...n.foe, quirks: beatQuestQuirksOf(n.bossId, 'boss'), acts: 3, actAt: 3 }, run: { step: 2, foes: [boss, boss, boss], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 7, story: ep, ch: 1 } };
          const label = `第${ep}話 ${sps.join('/')} ${armed ? '武器あり' : '武器なし'} ${turn === 'foe' ? '敵の番' : `${turn + 1}体目の番`}`;
          ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestBattle, { key: label, st: { ...state, party, battle, last: null }, onBack: noop, onPlay: noop }))); await frame(); await frame();
          const high = (s) => { const e = slot.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; }, bad = [], idle = [...slot.querySelectorAll('.bqv-tech.rest')].find((e) => e.textContent.includes('何もしない'));
          if (armed && !high('.bqx-g.full')) bad.push('EX が満タンになっていない'); if (!high('.bqp-foe-art')) bad.push('敵の絵が無い'); if (!high('.bqp-allies .f')) bad.push('味方の絵が無い');
          if (turn === 'foe' && !idle) bad.push('「何もしない」が無い');
          if (idle) for (const s of idle.querySelectorAll('small.wrap>span')) { const r = document.createRange(); r.selectNodeContents(s); if (new Set([...r.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.top))).size > 1) bad.push(`「${s.textContent}」が途中で折れる`); }
          for (const e of slot.querySelectorAll('.bqv-techs .bqv-tech,.bqv-options .bqgo')) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 44 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push(`「${e.textContent.slice(0, 8)}」が小さいか画面の外`); }
          for (const e of slot.querySelectorAll('[data-beat-quest-guard-tech] small.by span')) if (e.scrollWidth > e.clientWidth + 1) bad.push(`名前「${e.textContent}」が切れる`);
          out.push([label, high('.bqp-field'), bad]);
        }
      }
      root.unmount(); slot.remove(); return out;
    });
    const ng = rows.filter((r) => r[2].length); for (const r of ng.slice(0, 6)) console.log(`   ${size} ${r[0]}(戦場 ${r[1]}px): ${r[2].join('・')}`);
    must(rows.length === 48 && !ng.length, `${size}: ${rows.length}通りで、敵と味方が見え、説明が途中で折れない(戦場の最小 ${Math.min(...rows.map((r) => r[1]))}px)`);
  }
});
