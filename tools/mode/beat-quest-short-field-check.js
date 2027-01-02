#!/usr/bin/env node
// ビートクエストの戦い: 低い縦画面で EX が満タンの時も敵と味方の絵が出ること・「何もしない」の説明が言葉の途中で折れないことを、本物の画面で確かめる。
//   node tools/mode/beat-quest-short-field-check.js [--only 375x553]   先に node tools/build.js
//   戦場の高さが150pxを切ると、39-beat-quest-ex-ui.jsx の決まりで敵と味方の絵が消える。技の枚数で操作の欄が1段増えると起きる(2026-12-31)。
//   第1・7・10話 × 隊2つ × 武器あり・なし × 味方3体の番と敵の番。保存は見るブラウザの中だけ
//   そのあと「札が多い時」: 第4話の手下(ゴースト)とボス × 防御・支援の武器 3〜6本(札 5〜8枚)× 敵の番と味方の番を、EX 満タンと40%で並べる(2027-01-01)。
//   見る事 … 満タンの札が3枚ある(前の場面の控え BEAT_QUEST_GAUGE_SEEN・BEAT_QUEST_EX_SEEN を消さないと、満ちる途中を測ってうその結果になる)・敵と味方と順番の顔が出ている・
//   縦655以下では、満タンでも戦場の高さが変わらない・満タンの板のふちに、上のライフの数字と下の「ヘイト・苦手・得意」の字が隠れない・押せる広さが44px以上
'use strict';
const PARTS = require('../ci/parts').pick(['375x553', '360x560', '320x568', '320x540', '320x480', '390x664', '390x844']); // --part 375x553 のように大きさごとに分けて回せる(1本で回すと CI の台で10分を超えた。CI は自分で7つに分ける)
const at = process.argv.indexOf('--only'), SIZES = at > 0 ? [process.argv[at + 1]] : PARTS;
require('./lib/beat-quest-battle-page')(async ({ page, ev, must }) => {
  await ev(() => beatQuestGuideStop(true));
  const many = async (size, height) => {
    const rows = await ev(async () => {
      await document.fonts.ready;
      const slot = document.createElement('div'); slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate'; document.body.append(slot);
      const root = ReactDOM.createRoot(slot), noop = () => {}, state = BEAT_QUEST_STORE.get(), out = [], frame = () => new Promise((ok) => requestAnimationFrame(ok)), G = 'gauntlet1', B = 'bell1';
      for (const arms of [[[G], ['flag1'], [B]], [[G, B], ['flag1'], [B]], [[G, B], ['flag1', 'gauntlet2'], [B]], [[G, B], ['flag1', 'gauntlet2'], [B, 'baton1']]]) for (const step of [1, 2]) for (const turn of ['foe', 0]) {
        const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })), bank: {}, techs: {} }, boss = beatQuestStoryBossOf(4), plan = beatQuestRunPlan({ party, boss, seed: 7 }).map((f, i) => (i === 1 ? { ...f, sp: 'Ghost', name: 'ゴースト' } : f));
        const items = arms.flatMap((w, i) => w.map((k, n) => ({ uid: `w${i}${n}`, form: k.slice(0, -1), line: Number(k.slice(-1)), tier: 5, rarity: 'R', plus: 1, dup: 0, perks: [] }))), armWield = Object.fromEntries(party.members.map((m, i) => [beatQuestMemberKey(m), arms[i].map((_, n) => `w${i}${n}`)]));
        const n = beatQuestTurnStart({ party, boss: plan[step], tier: 2, equip: { arms: beatQuestNormalizeArms({ items }), armWield, armSlots: 2, gear: { items: [] }, loadout: {} }, progression: true, ch: 1 }), ally = [0, 1, 2].map((i) => ({ who: 'ally', i })), high = {}, bad = []; let cards = 0;
        for (const x of [100, 40]) {
          BEAT_QUEST_GAUGE_SEEN.clear(); BEAT_QUEST_EX_SEEN.clear();
          const battle = { ...n, armed: true, members: n.members.map((m) => ({ ...m, x, guts: 99, gutsMax: Math.max(99, m.gutsMax || 0) })), queue: turn === 'foe' ? [{ who: 'foe', i: 0 }, ...ally] : [...ally, { who: 'foe', i: 0 }], round: 1, aw: 0, run: { step, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 7, story: 4, ch: 1 } };
          ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestBattle, { key: `${arms}|${step}|${turn}|${x}`, st: { ...state, party, battle, last: null }, onBack: noop, onPlay: noop }))); await frame(); await frame();
          const at = (s) => [...slot.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0), f = at('.bqp-field')[0], full = slot.querySelectorAll('.bqx-g.full').length, t = `EX${x}% `; high[x] = f.height; cards = slot.querySelectorAll('.bqv-techs .bqv-tech').length;
          if (full !== (x === 100 ? 3 : 0)) bad.push(`${t}満タンの札が${full}枚`);
          const foe = at('.bqp-foe-art')[0]; if (!foe || foe.height < 14 || foe.bottom > f.bottom + 1 || foe.left < f.left || foe.right > f.right + f.width * 0.2) bad.push(`${t}敵の絵が無いか枠の外`);
          if (at('.bqp-allies .f').filter((r) => r.height >= 10).length !== 3) bad.push(`${t}味方の絵が3体そろわない`);
          if (f.height >= 128 && !at('.bqp-order img,.bqp-order canvas').length) bad.push(`${t}順番の顔が無い`);
          for (const m of slot.querySelectorAll('.bqp-mem')) { const g = m.querySelector('.bqx-g'), tube = g.querySelector('.tube').getBoundingClientRect(), ring = g.classList.contains('full') ? 4 : 0, c = m.querySelector('.marks .bqm-row').firstElementChild, life = m.querySelector('.lf b').getBoundingClientRect();
            if (g.tagName === 'BUTTON' && g.getBoundingClientRect().height < 43.5) bad.push(`${t}「撃つ」が44px より小さい`); if (tube.top - ring < life.bottom - 2) bad.push(`${t}ライフの数字が EX の板に隠れる`);
            if (c) { const r = document.createRange(); r.selectNodeContents(c); const w = (c.classList.contains('bqm') ? c : r).getBoundingClientRect() /* 印は絵なので、箱そのもの */, gap = w.top - (tube.bottom + ring), cut = w.bottom - m.getBoundingClientRect().bottom; if (gap < -2) bad.push(`${t}「${c.textContent}」が EX の板に ${(-gap).toFixed(1)}px 隠れる`); if (cut > 1.5) bad.push(`${t}「${c.textContent}」の下が切れる`); } }
          for (const e of slot.querySelectorAll('.bqv-techs .bqv-tech,.bqv-options .bqgo')) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 44 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push(`${t}「${e.textContent.slice(0, 8)}」が小さいか画面の外`); }
        }
        if (innerHeight <= 655 && Math.abs(high[100] - high[40]) > 0.6) bad.push(`満タンで戦場の高さが ${high[40]} → ${high[100]}px に変わる`);
        out.push([`第4話 ${step === 1 ? 'ゴースト' : 'ボス'} 札${cards}枚 ${turn === 'foe' ? '敵の番' : '味方の番'}`, Math.round(high[100]), bad]);
      }
      root.unmount(); slot.remove(); return out;
    });
    const ng = rows.filter((r) => r[2].length); for (const r of ng.slice(0, 6)) console.log(`   ${size} ${r[0]}(戦場 ${r[1]}px): ${[...new Set(r[2])].join('・')}`);
    must(rows.length === 16 && rows.some((r) => r[0].includes('札8枚')) && !ng.length, `${size}: 札が多い${rows.length}通り×EX 満タンと40%で、絵と字が見え、戦場の高さが変わらない(最小 ${Math.min(...rows.map((r) => r[1]))}px)`);
  };
  for (const size of SIZES) {
    const [width, height] = size.split('x').map(Number); await page.setViewportSize({ width, height });
    await many(size, height);
    if (height < 553) continue; // これより低い画面は、札が多い時の絵だけを見る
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
          BEAT_QUEST_GAUGE_SEEN.clear(); BEAT_QUEST_EX_SEEN.clear();
          const label = `第${ep}話 ${sps.join('/')} ${armed ? '武器あり' : '武器なし'} ${turn === 'foe' ? '敵の番' : `${turn + 1}体目の番`}`;
          ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestBattle, { key: label, st: { ...state, party, battle, last: null }, onBack: noop, onPlay: noop }))); await frame(); await frame();
          const high = (s) => { const e = slot.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; }, bad = [], idle = [...slot.querySelectorAll('.bqv-tech.rest')].find((e) => e.textContent.includes('何もしない'));
          if (armed && slot.querySelectorAll('.bqx-g.full').length !== 3) bad.push('EX が満タンになっていない'); if (!high('.bqp-foe-art')) bad.push('敵の絵が無い'); if (!high('.bqp-allies .f')) bad.push('味方の絵が無い');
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
