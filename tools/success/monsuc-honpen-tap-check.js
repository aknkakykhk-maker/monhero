#!/usr/bin/env node
// 助手のお話で、読み進める押し方のまま選択肢を選んでしまわないか・台本がおくれて来ても結果が先に出ないかを、本物の画面で見る(先に node tools/build.js。約1分)
//   node tools/success/monsuc-honpen-tap-check.js [--only tap|late]
//   tap  … 縦390・320幅で、画面の下の端から80px の所を 0.25 / 0.5 / 0.9秒おきに、選択肢が出た後も6秒間押し続ける → 選ばれない。その後、ひと息おいて札を押す → 選べる。0.5秒の組は「スキップ」から
//   late … 選んだ後の途中で閉じて開き直した形(助手の台本がおくれて来る。「続きから」を押して1.5秒後に届ける)→ 待つ間も、読んでいる途中も、結果と「次へ」が出ない。読み終えると出る(6人×1話ずつ + 特別な1話)
'use strict';
const { open } = require('./monsuc-perf-run'), A = process.argv.slice(2), only = A.includes('--only') ? A[A.indexOf('--only') + 1] : '', TURN = { 1: 3, 2: 11, 3: 23, 4: 39, special: 42 };
const jobs = [];
if (only !== 'late') [[390, 844], [320, 640]].forEach(([w, h], a) => [250, 500, 900].forEach((ms, b) => jobs.push({ k: 'tap', w, h, ms, aid: ['mua', 'atsu', 'kiki', 'sorashido', 'kyuko', 'erubin'][a * 3 + b], ep: [1, 2, 3, 4, 'special', 1][a * 3 + b], skip: b === 1 })));
if (only !== 'tap') [['mua', 3], ['atsu', 1], ['kiki', 2], ['sorashido', 1], ['kyuko', 2], ['erubin', 4], ['mua', 'special']].forEach(([aid, ep]) => jobs.push({ k: 'late', w: 390, h: 844, aid, ep }));
const look = () => { const e = document.querySelector('[data-msx-ho]'), R = JSON.parse(localStorage.getItem(MSX_KEYS.run) || '{}'), b = [...document.querySelectorAll('.v-opt')].map((x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return { part: e ? e.dataset.msxHoPart : '', i: e ? Number(e.dataset.msxHoI) : -9, end: !!e && e.classList.contains('end'), wait: !!document.querySelector('[data-msx-ho-wait]'), line: !!document.querySelector('.ho-say'), opts: b, go: !!document.querySelector('.v-ft .go'), picked: !!(R.out && R.out.picked) }; };
const one = async (j) => {
  let release; const held = new Promise((ok) => { release = ok; }); const bad = [], t = await open({ dsf: 1, throttle: 1, w: j.w, h: j.h, aid: j.aid, hook: async (p) => {
    if (j.k === 'late') await p.route(new RegExp(`monhero-success-script-${j.aid}\\.js`), async (r) => { await held; await r.continue().catch(() => {}); });
    j.had = await p.evaluate(({ j, turn }) => { const R = JSON.parse(localStorage.getItem(MSX_KEYS.run)), sp = j.ep === 'special'; R.s = { ...R.s, turn, acted: false, aidLv: sp ? 5 : 4, hp: 80, astory: sp ? { ep: 4, path: 'good' } : { ...(R.s.astory || {}), ep: j.ep - 1, ...(j.ep === 4 ? { path: 'good' } : {}) }, ...(sp ? { storyEnd: 'good' } : {}) }; R.phase = 'story'; R.out = { ep: j.ep };
      if (j.k === 'late') { const s = R.s, r = msxSuc.SUC.storyStep(s, 'a'), sc = `scn.${s.aid}.${sp ? 'sp' : `ep${j.ep}`}`; R.s = r.state; R.out.picked = { scenes: [r.out.ep === 4 && r.out.end ? `${sc}.${r.out.end}` : `${sc}.a`], before: s.stats, delta: r.out.delta || null, branch: !!r.out.branch, hp0: s.hp, st0: s.stress }; }
      localStorage.setItem(MSX_KEYS.run, JSON.stringify(R)); const q = globalThis.MONSUC_SCRIPT_PARTS; return !!(q && q[j.aid]); }, { j, turn: TURN[j.ep] });
  } }), { p } = t, L = () => p.evaluate(look), until = async (f, ms = 9000) => { const a = Date.now(); while (Date.now() - a < ms) { const x = await L(); if (f(x)) return x; await p.waitForTimeout(25); } return null; };
  const start = () => p.evaluate(() => { const e = [...document.querySelectorAll('.msx button')].find((x) => /^続きから/.test((x.innerText || '').trim())); if (e) e.click(); return !!e; });
  try {
    if (j.k === 'late') {
      if (j.had) bad.push('台本がもう来ていて、おくれて来る形を作れない'); const tr = p.evaluate((ms) => new Promise((ok) => { const o = [], a = performance.now(), f = () => { const h = document.querySelector('[data-msx-ho]'), e = h && h.classList.contains('end'), w = !!document.querySelector('[data-msx-ho-wait]'), r = !!document.querySelector('.v-ft .go,.v-opts') && !!document.querySelector('.msx-evsc'); const k = `${w ? 'wait' : h ? (e ? 'end' : 'read') : '-'}${r ? '+結果' : ''}`; if (o[o.length - 1] !== k) o.push(k); if (performance.now() - a > ms) ok(o); else requestAnimationFrame(f); }; f(); }), 4200);
      await until(start, 9000); await p.waitForTimeout(1500); release(); const log = await tr; if (log.some((x) => /^(wait|read|-)\+結果/.test(x))) bad.push(`読み終える前に、結果か「次へ」が出た: ${log.join(' → ')}`); j.log = log.join(' → '); if (j.ep !== 'special' && !log.includes('wait')) bad.push(`待つ間が無く、確かめられていない: ${j.log}`);
      if (j.ep !== 'special') { const a = await L(); if (a.end || a.go || !a.line || a.i !== 0) bad.push(`開き直した後、1行目から始まらない(${JSON.stringify(a)})`); for (let k = 0; k < 20; k++) { const x = await L(); if (x.end) break; if (x.go) { bad.push(`${x.i + 1}行目で、もう「次へ」が出ている`); break; } await p.waitForTimeout(150); await p.click('[data-msx-ho-next]').catch(() => {}); } }
      if (!(await until((x) => x.end && x.go, 3000))) bad.push('読み終えても、結果と「次へ」が出ない');
    } else {
      await start(); if (!(await until((x) => x.part === 'q'))) throw Error('お話の画面が出ない'); 
      // 時計は検査が進める(1押しごとに、ちょうど指の間隔ぶん)。機械の遅さで間がのびない
      const X = j.w / 2, Y = j.h - 80, step = (ms) => p.evaluate((ms) => { if (!window.__tap) { window.__tap = performance.now(); performance.now = () => window.__tap; } window.__tap += ms; return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); }, ms); await step(0); if (j.skip) await p.click('[data-msx-ho-skip]', { timeout: 5000 }); let seen = 0, over = 0; for (let k = 0; k < 90 && seen * j.ms <= 6000; k++) { const x = await L(); if (x.picked || (x.part && x.part !== 'q')) { bad.push(`${j.ms / 1000}秒おきに押していたら、選ばれた(札が出て ${seen}回目)`); break; } if (x.opts.length) seen++; if (x.opts.some(([, y]) => Math.abs(y - Y) < 30)) over = 1; await step(j.ms); await p.touchscreen.tap(X, Y); await p.waitForTimeout(40); }
      if (!seen) bad.push('選ぶ札が出ない'); j.log = `札が指の下${over ? 'に来た' : 'には来ない'}`;
      if (!bad.length) { await step(1250); const o = (await L()).opts[0]; await p.touchscreen.tap(o[0], o[1]); if (!(await until((x) => x.picked, 2500))) bad.push('ひと息おいて押しても、選べない'); }
    }
  } catch (e) { bad.push(e.message.split('\n')[0]); }
  if (t.errors.length) bad.push(`画面のエラー ${t.errors[0]}`); await t.close(); return bad;
};
(async () => { let ng = 0; const n = jobs.length; await Promise.all([0, 1, 2].map(async (k) => { await new Promise((ok) => setTimeout(ok, k * 900)); while (jobs.length) { const j = jobs.shift(), b = await one(j); if (b.length) ng++; console.log(`${b.length ? 'NG' : 'OK'} ${j.k === 'tap' ? `押し続け 幅${j.w} ${j.ms / 1000}秒${j.skip ? '(スキップから)' : ''}` : '台本がおくれる'} ${j.aid} ${j.ep === 'special' ? '特別な1話' : `第${j.ep}話`} ${j.log || ''}${b.length ? `\n   ${b.join('\n   ')}` : ''}`); } })); console.log(ng ? `NG ${ng}件` : `OK ${n}通り`); process.exit(ng ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
