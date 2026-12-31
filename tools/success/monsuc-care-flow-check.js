#!/usr/bin/env node
// モンサク: 休む・遊ぶ・通院の結果の出し方(本物の画面)。先に node tools/build.js
//   2027-01-01 ミハリ75: ①待っている間に数の部品を透明で置いて、回復の音が2度鳴った ②途中で「次へ」を押すと、結果を見ないまま次の月へ進んだ
//   見る物: 途中の間は結果の文と数を出さない・音は動いた数の分だけ1回ずつで、結果の場面になってから・途中の「次へ」は結果の場面を見せ、もう1度で進む・素早い2度押しでも結果を見せる
//   使い方: node tools/success/monsuc-care-flow-check.js
'use strict';
const { open } = require('./monsuc-perf-run'); let fail = 0, pass = 0; const ok = (c, m) => { if (c) pass += 1; else { fail += 1; console.log(`NG: ${m}`); } };
const press = (p, re) => p.evaluate((re) => { const e = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width && !x.disabled).find((x) => new RegExp(re).test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (e) e.click(); return !!e; }, re);
const until = async (f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 40)); } return false; };
const look = (p) => p.evaluate(() => { const c = document.querySelector('[data-msx-care]'), l = document.querySelector('[data-msx-care-wait]'), g = document.querySelector('[data-msx-gfx]'); return { step: c ? c.dataset.msxCareStep : null, wait: !!l, hidden: !l || (getComputedStyle(l).color === 'rgba(0, 0, 0, 0)' && [...l.children].every((x) => getComputedStyle(x).opacity === '0')), gfx: !!g, stamp: [...document.querySelectorAll('.v-stamp')].some((x) => getComputedStyle(x).display !== 'none'), se: window.__se || [] }; });
(async () => {
  const t = await open({ dsf: 1, throttle: 1 }), { p } = t, base = await p.evaluate(() => localStorage.getItem(MSX_KEYS.run));
  const start = async (kind, over = {}) => {
    await p.evaluate(({ base, kind, over }) => { const R = JSON.parse(base), s = R.s; s.hp = 82; s.stress = 16; localStorage.setItem(MSX_KEYS.run, JSON.stringify({ ...R, s, phase: 'result', out: { ok: true, kind, hpFrom: 46, stFrom: 34, ...over } })); }, { base, kind, over });
    await press(p, '中断'); await until(() => press(p, 'ホームへ戻る')); await until(() => p.evaluate(() => { const e = document.querySelector('[data-home-monhero-success]'); if (e) e.click(); return !!e; }));
    await until(() => p.evaluate(() => [...document.querySelectorAll('button')].some((x) => /^続きから/.test((x.innerText || '').trim()))));
    await p.evaluate(() => { window.__se = []; SuccessSound.isActive = () => true; SuccessSound.se = (id) => { if (/^item(Heal|Use)$/.test(id)) window.__se.push([id, document.querySelector('[data-msx-care]') ? document.querySelector('[data-msx-care]').dataset.msxCareStep : '']); }; });
    await press(p, '^続きから'); ok(await until(async () => (await look(p)).step), `${kind}: 場面が出ない`);
  };
  for (const [kind, over, pre] of [['rest', { rest: 'normal' }, true], ['clinic', { cured: ['sabori'] }, true], ['clinic', { cured: [] }, true], ['play', {}, false]]) {
    const n = `${kind}${over.cured && !over.cured.length ? '(治らない)' : ''}`; await start(kind, over); const a = await look(p);
    if (pre) ok(a.step !== 'after' && a.wait && a.hidden && !a.gfx && !a.stamp && !a.se.length, `${n}: 途中の場面で、結果の文か数か題字か音が出ている ${JSON.stringify(a)}`);
    ok(await until(async () => { const x = await look(p); return x.step === 'after' && x.gfx && !x.wait && x.stamp; }), `${n}: 結果の場面で、文と数と題字がそろわない ${JSON.stringify(await look(p))}`);
    await p.waitForTimeout(1300); const b = await look(p); ok(b.se.length === 2 && b.se.every((x) => x[1] === 'after'), `${n}: 音は体力とストレスで1回ずつ・結果の場面で鳴るはず(鳴った: ${JSON.stringify(b.se)})`);
  }
  for (const [kind, over] of [['rest', { rest: 'great' }], ['clinic', { cured: [] }]]) {
    await start(kind, over); const a = await look(p); ok(a.wait, `${kind}: 途中の場面から始まらない`); await press(p, '^次へ'); await p.waitForTimeout(250); const b = await look(p);
    ok(b.step === 'after' && !b.wait && b.stamp && b.gfx, `${kind}: 途中の「次へ」で、結果の場面が出ない ${JSON.stringify(b)}`); await p.waitForTimeout(700); await press(p, '^次へ'); ok(await until(async () => !(await look(p)).step, 6000), `${kind}: 結果を見た後の「次へ」で進まない`);
    await start(kind, over); await press(p, '^スキップ'); ok(await until(async () => !(await look(p)).step, 6000), `${kind}: 「スキップ」で進まない`);
  }
  // 素早い2度押し: 結果の場面に替わった直後の押しは受けない。少し待てば進む
  for (const gap of [0, 60, 200]) {
    await start('clinic', { cured: ['sabori'] }); ok((await look(p)).wait, '2度押し: 途中の場面から始まらない');
    await p.evaluate(async (gap) => { const go = () => [...document.querySelectorAll('button')].find((x) => /^次へ/.test((x.innerText || '').trim()) && x.getBoundingClientRect().width).click(); go(); if (gap) await new Promise((r) => setTimeout(r, gap)); go(); }, gap);
    await p.waitForTimeout(350); const b = await look(p); ok(b.step === 'after' && b.stamp && b.gfx, `2度押し(間 ${gap}ms): 結果が見えないまま進む ${JSON.stringify(b)}`);
    await p.waitForTimeout(400); await press(p, '^次へ'); ok(await until(async () => !(await look(p)).step, 6000), `2度押し(間 ${gap}ms): 結果を見た後の「次へ」で進まない`);
  }
  ok(!t.errors.length, `画面のエラー ${t.errors.join(' / ')}`); await t.close(); console.log(fail ? `\n${fail}件のNGがあります` : `OK monsuc-care-flow-check: 休む・通院・遊ぶの結果は題字と同時・音は1回ずつ・途中の「次へ」は結果を見せる(確かめ ${pass}件)`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
