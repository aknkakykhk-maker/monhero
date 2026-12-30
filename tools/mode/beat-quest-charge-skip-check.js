#!/usr/bin/env node
// ビートクエストの演出を、途中で押して飛ばした時と「演出」を短くした時に、見せる中身が欠けないこと(#11230 のミハリの直し)
//   1. 「ガッツをためる」「何もしない」の演出を、どの時刻で押して飛ばしても、札のガッツとライフの数字が記録と同じになる
//   2. ボスの登場(名前と姿)は、「演出」が短くでも出る。ふつうの時は、切り替えの演出が1回だけ見せる(二重に出ない)
//   node tools/mode/beat-quest-charge-skip-check.js
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, has, coach, fresh, until }) => {
  const SHOW = '[data-beat-quest-charge]', quiet = async () => { for (let i = 0; i < 100 && await has('[data-beat-quest-scene],[data-bq-plain],[data-beat-quest-quick],[data-beat-quest-charge],[data-beat-quest-cut],[data-bq-scene-wait]'); i++) { await ev(() => document.querySelector('[data-beat-quest-scene],[data-bq-plain],[data-beat-quest-charge]')?.click()); await page.waitForTimeout(80); } await coach(); };
  await fresh(5); await quiet();
  const read = () => ev(() => { const b = BEAT_QUEST_STORE.get().battle, n = (e) => Number((e ? e.textContent : '').replace(/\D/g, '')); return [...document.querySelectorAll('[data-beat-quest-mem]')].map((e, i) => ({ g: n(e.querySelector('.gt b')), h: n(e.querySelector('.lf b')), G: Math.round(b.members[i].guts), H: b.members[i].hp })); });
  for (const kind of ['rest', 'idle']) {
    const bad = []; let seen = 0;
    for (const at of [40, 200, 380, 520, 700, 0]) { // 0 … 押さずに終わりまで見る
      await until(kind === 'rest' ? 'ally' : 'foe'); await quiet(); await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, guts: 20, hp: Math.round(m.hpMax * 0.5) })) } }))); await page.waitForTimeout(120);
      // 押すのは、画面の中の時計で数える(検査の機械が遅くても、決めた時刻に押す)
      const r = await ev(async ([k, ms, q]) => { const wait = (v) => new Promise((ok) => setTimeout(ok, v)); void (k === 'rest' ? beatQuestTurnRest() : beatQuestTurnIdle()); let e = null; const t0 = performance.now(); while (!(e = document.querySelector(q)) && performance.now() - t0 < 12000) await wait(10); if (!e) return false; /* 混んだ台では、演出が出るまでに2秒より長くかかる事がある */ if (ms) { await wait(ms); document.querySelector(q)?.click(); } for (let i = 0; i < 300 && document.querySelector(q); i++) await wait(10); await wait(60); return true; }, [kind, at, SHOW]);
      if (r) seen++; await quiet(); await page.waitForTimeout(150);
      // カードの数字は、動く演出(増えた分・減った分)が終わってから読む。演出は3秒より短い。それを過ぎても合わなければ NG
      for (let i = 0; i < 30 && (await read()).some((x) => x.g !== x.G || x.h !== x.H); i++) await page.waitForTimeout(100);
      const L = await read(); L.forEach((x, i) => { if (x.g !== x.G || x.h !== x.H) bad.push(`${at || '最後'}ms の${i + 1}体目 カード ガッツ${x.g}・ライフ${x.h} / 記録 ${x.G}・${x.H}`); });
    }
    must(seen === 6 && !bad.length, `${kind === 'rest' ? 'ガッツをためる' : '何もしない'}: どこで押しても、カードの数字が記録と同じ(${seen}回)${bad.length ? ' → ' + bad.slice(0, 4).join(' | ') : ''}`);
  }
  for (const len of ['full', 'short']) {
    await ev((v) => { BEAT_QUEST_FX_LEN.pick = () => v; }, len); await fresh(5); await quiet();
    const r = await ev(async () => { // 手下を倒した所 → 次がボス
      await BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, over: 'win', foe: { ...x.battle.foe, hp: 0 }, run: { ...x.battle.run, step: x.battle.run.foes.length - 2, dropTaken: 'x', drop: [] } } }));
      const out = { cut: 0, fight: 0, both: false, name: '' }, look = () => { const c = document.querySelector('[data-beat-quest-cut] .nm b'), f = document.querySelector('[data-beat-quest-boss-intro],[data-beat-quest-foe-entrance]'); if (c) { out.cut++; out.name = c.textContent; } if (f) { out.fight++; out.name = f.textContent; } if (c && f) out.both = true; };
      const t = setInterval(look, 16), ok = await beatQuestRunAdvance(); await new Promise((w) => setTimeout(w, 1200)); clearInterval(t); return { ...out, ok, foe: BEAT_QUEST_STORE.get().battle.foe.name };
    });
    must((len === 'full' ? r.cut > 0 && r.fight === 0 : r.fight > 0) && !r.both && r.name.replace(/\s/g, '').includes(r.foe), `「演出」${len === 'full' ? 'ふつう' : '短く'}: ボスの登場が1回出る(切り替え ${r.cut}コマ・戦い ${r.fight}コマ・「${r.name}」)`);
  }
});
