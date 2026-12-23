#!/usr/bin/env node
// 技の新しい演出を、本物の戦いの画面で見張る(印は、検査用のブラウザの中だけで入れる)。
//   1. フロリエルのAIコピーがふつうの技を打つ間、隠れるのはコピーの絵だけ。もとの枠の子は消えない
//   2. ボスの映像で絵を手放した後、配られた手札が前と同じ並びでも、絵を読み直す
'use strict';
const { openBoostBattle } = require('./battle-fx-boost-stage');
let bad = 0; const ok = (name, v, info) => { if (!v) bad += 1; console.log(`${v ? 'OK' : 'NG'}: ${name}${v || info === undefined ? '' : ` … ${JSON.stringify(info)}`}`); };
(async () => {
  const b = await openBoostBattle({ port: 9300 + Math.floor(Math.random() * 500), dpr: 1 }), p = b.page;
  try {
    const idle = () => p.waitForFunction(() => { const q = window.__bt.props(); return q && !q.isBusy && q.hand.length; }, null, { timeout: 30000 });
    await p.evaluate(() => { RELEASE_FLAGS.assistantSorashido = true; window.__bt.setup({ team: ['Floriel', 'Golem', 'Mocchi', 'Pixie'].map((mon, slot) => ({ slot, mon })), hp: 90000 }); });
    await p.waitForTimeout(400);
    // 手札を全部フロリエルのふつうの技にして、ソラシドのカードでコピーを出す
    const same = () => p.evaluate(() => window.__bt.cards(window.__bt.props().hand.map((_, i) => ({ slot: 0, mon: 'Floriel', name: HERO_ATK_NAMES.Floriel[i % 3] }))));
    await same();
    await p.evaluate(() => { const P = window.__bt.props(), h = P.hand[0], t = TEACHING_CARDS.find((x) => x.id === 'sorashido'), uid = h.uid; Object.keys(h).forEach((k) => delete h[k]); Object.assign(h, t, { uid, guts: 0, baseGuts: 0 }); P.setCardAssignments((a) => ({ ...a })); P.processTurn([{ card: h, handIndex: 0, slotIdx: 0 }]); });
    await p.waitForTimeout(500); await idle();
    ok('コピーが出ている', await p.evaluate(() => !!window.__bt.props().aiCopy && document.querySelectorAll('[data-ai-copy-art]').length === 1));
    await p.evaluate(() => { window.__seen = []; const f = () => { const P = window.__bt.props(), a = P && P.attackAnim, x = a && a.boost; if (x && x.copy) { const vis = (q) => { const e = document.querySelector(q); return e ? getComputedStyle(e).visibility : ''; }; window.__seen.push([x.kind, vis('[data-ai-copy-art]'), vis(`[data-boost-ally="${x.slotIndex}"]`), x.slotIndex]); } window.__raf = requestAnimationFrame(f); }; f(); });
    for (let k = 0; k < 3 && !(await p.evaluate(() => window.__seen.some((s) => s[0] === 'floriel'))); k++) {
      await same(); await p.waitForTimeout(900); await p.evaluate(() => { window.__bt.fire([{ slot: 1 }]); }); await p.waitForTimeout(600); await idle();
    }
    const seen = (await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__seen; })).filter((s) => s[0] === 'floriel');
    ok('コピーが、フロリエルの新しい演出で技を打った', seen.length > 3, seen.length);
    ok('技の間、コピーの絵が隠れる', seen.some((s) => s[1] === 'hidden'), seen.slice(0, 4));
    ok('技の間、もとの枠の子は消えない', seen.length > 0 && seen.every((s) => s[2] !== 'hidden'), seen.find((s) => s[2] === 'hidden'));

    // 2. 手放す → 同じ並びの手札を配る
    await same(); await p.waitForTimeout(1200);
    const has = () => p.evaluate(() => { const P = window.__bt.props(), r = BATTLE_FX_BOOST.renderer; return P.hand.map((h) => battleFxBoostKindOf('Floriel', h.name, false)).filter(Boolean).flatMap((i) => battleFxBoostSetsOf(i)).map((s) => r.hasSet(s.name)); });
    const before = await has(); ok('はじめは絵がそろっている', before.length > 0 && before.every(Boolean), before);
    await p.evaluate(() => BATTLE_FX_BOOST.slim([])); const gone = await has(); ok('手放すと無くなる', gone.some((v) => !v), gone);
    await p.evaluate(() => { const P = window.__bt.props(), L = [document.getElementById('root')].map((e) => e[Object.keys(e).find((k) => k.startsWith('__reactContainer'))].stateNode.current); while (L.length) { const f = L.pop(); let h = f.memoizedState; for (let n = 0; h && typeof h === 'object' && 'next' in h && n < 4000; n++, h = h.next) if (h.memoizedState === P.hand && h.queue && h.queue.dispatch) { h.queue.dispatch(P.hand.map((c) => ({ ...c }))); return; } if (f.sibling) L.push(f.sibling); if (f.child) L.push(f.child); } throw new Error('手札の入れ物が見つからない'); });
    await p.waitForTimeout(2500); const back = await has(); ok('同じ並びの手札でも読み直す', back.length > 0 && back.every(Boolean), back);
    ok('エラーが出ていない', b.errors.length === 0, b.errors.slice(0, 3));
  } finally { await b.close(); }
  console.log(bad ? `NG ${bad} 件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('NG:', String(e.stack || e).slice(0, 600)); process.exit(1); });
