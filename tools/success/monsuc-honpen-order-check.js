#!/usr/bin/env node
// 同じ流れの中で「休む・遊ぶ・通院・トレーニング・季節の行事 → 助手のお話 → ふだんの出来事 → 育成ホーム」が、重ならずに順番どおり出るかを本物の画面で見る(先に node tools/build.js)
//   node tools/success/monsuc-honpen-order-check.js [--only 2,4] [--out <写真のフォルダ>] [--w 390 --h 844]
//   見る物: 画面のコマごとに、どの場面が出ているか(2つ同時に出たら NG)/ 出た順番 / お話が1回だけ出て、行が最初から順に出るか / 画面のエラー / 横のはみ出し
'use strict';
const fs = require('fs'), { open } = require('./monsuc-perf-run'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, OUT = opt('--out', ''), W = Number(opt('--w', 390)), H = Number(opt('--h', 844)), SLOW = Number(opt('--slow', 1)); if (OUT) fs.mkdirSync(OUT, { recursive: true });
//   --slow 6(処理を6倍遅く)・--times 20(同じ物を20回)・--par 4(同時に回す数)・--coarse 900(コマとコマの間を900ms あける。とても遅い機械のまね)
//   押すのは、いま出ている場面が1コマ描かれて控えに入ってから(CI の遅い機械では、描かれる前に次へ押して、場面が抜けたと数えていた。2027-01-01)。コマとは別に、画面の部品に出た順も比べる
// turn: 押すターン(お話はその次のターン)/ act: 押す物 / ev: お話の次に出す出来事 / want: 出る順番
const JOBS = [
  { name: '休む → 第1話 → ふだんの出来事', aid: 'mua', ep: 1, turn: 2, act: '休む', ev: 'ev.daily.night', want: ['care:rest', 'ho:q', 'ho:a', 'day:ev.daily.night', 'main'] },
  { name: '通院 → 第2話 → 助手の日々', aid: 'kiki', ep: 2, turn: 10, act: '通院', ev: 'uq', want: ['care:clinic', 'ho:q', 'ho:a', 'day:uq', 'main'] },
  { name: '遊ぶ → 第3話 → ふだんの出来事', aid: 'atsu', ep: 3, turn: 22, act: '遊ぶ', ev: 'ev.daily.dream', want: ['care:play', 'ho:q', 'ho:a', 'day:ev.daily.dream', 'main'] },
  { name: '遊ぶ → 特別な1話 → ふだんの出来事', aid: 'sorashido', ep: 'special', turn: 42, act: '遊ぶ', ev: 'ev.daily.night', want: ['care:play', 'ho:q', 'ho:a', 'day:ev.daily.night', 'main'] },
  { name: '第4話と同じターンにハロウィン', aid: 'kyuko', ep: 4, turn: 38, act: '休む', ev: 'ev.daily.night', then: '遊ぶ', want: ['care:rest', 'ho:q', 'ho:good', 'day:ev.daily.night', 'main', 'season'] },
  { name: 'トレーニング → 編成の出来事 → 第3話 → ふだんの出来事', aid: 'erubin', ep: 3, turn: 22, act: 'トレーニング', after: 'ev.team.hide', ev: 'ev.daily.dream', want: ['train', 'day:team', 'ho:q', 'ho:a', 'day:ev.daily.dream', 'main'] },
];
const only = opt('--only') ? opt('--only').split(',').map(Number) : null, jobs = Array.from({ length: Number(opt('--times', 1)) }, () => JOBS.map((j, i) => ({ ...j, i: i + 1 })).filter((j) => !only || only.includes(j.i))).flat();
// ページの中: 1コマごとに、出ている場面の名前を控える
const watch = (coarse) => {
  const log = window.__ord = { seq: [], both: [], ho: [], wide: 0, dom: [], at: '' }; window.__ordKey = () => { const e = document.querySelector('.care[data-msx-care],[data-msx-ho],[data-msx-day],[data-msx-season-show]'); return e ? `${e.dataset.msxCare || ''}|${e.dataset.msxHoPart || ''}${e.dataset.msxHoI || ''}|${e.dataset.msxDay || ''}` : document.querySelector('[data-msx-detail-open]') ? 'main' : '-'; }; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const f = () => {
    const now = []; const q = (s, g) => document.querySelectorAll(s).forEach((e) => { if (vis(e)) now.push(g(e)); });
    q('.care[data-msx-care]', (e) => `care:${e.dataset.msxCare}`); q('[data-msx-ho]', (e) => `ho:${e.dataset.msxHoPart}`); q('[data-msx-day]', (e) => `day:${e.dataset.msxDay}`); q('[data-msx-season-show]', () => 'season'); if (!now.length) q('.msx-evsc', () => '庭');
    if (now.length > 1) log.both.push(now.join(' と ')); const k = now[0] || (document.querySelector('[data-msx-detail-open]') ? 'main' : ''); if (k && log.seq[log.seq.length - 1] !== k) log.seq.push(k);
    const h = document.querySelector('[data-msx-ho]'); if (h) { const x = `${h.dataset.msxHoPart}${h.dataset.msxHoI}`; if (log.ho[log.ho.length - 1] !== x) log.ho.push(x); } log.wide = Math.max(log.wide, document.documentElement.scrollWidth - innerWidth); log.at = window.__ordKey(); coarse ? setTimeout(() => requestAnimationFrame(f), coarse) : requestAnimationFrame(f);
  }; f();
  const d = () => { const e = document.querySelector('.care[data-msx-care],[data-msx-ho],[data-msx-day],[data-msx-season-show]'), k = !e ? '' : e.dataset.msxCare ? `care:${e.dataset.msxCare}` : e.dataset.msxHo ? `ho:${e.dataset.msxHoPart}` : e.dataset.msxDay ? `day:${e.dataset.msxDay}` : 'season'; if (k && log.dom[log.dom.length - 1] !== k) log.dom.push(k); }; new MutationObserver(d).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-msx-ho-part', 'data-msx-day'] });
};
const one = async (j) => {
  const bad = [], t = await open({ dsf: 1, throttle: SLOW, w: W, h: H, aid: j.aid, init: () => { window.__MSX_SEASON = true; }, hook: (p) => p.evaluate((j) => {
    const R = JSON.parse(localStorage.getItem(MSX_KEYS.run)); let s = { ...R.s, sea: msxSuc.SUC.events.SEA_V, turn: j.turn, acted: false, aidLv: j.ep === 'special' ? 5 : 4, hp: 80, astory: j.ep === 'special' ? { ep: 4, path: 'good' } : { ...(R.s.astory || {}), ep: j.ep - 1, ...(j.ep === 4 ? { path: 'good' } : {}) }, ...(j.ep === 'special' ? { storyEnd: 'good' } : {}) };
    if (j.act === '通院') s = { ...s, yosu: { ...(s.yosu || {}), sabori: { visits: 0 } } };
    R.s = s; R.phase = 'main'; R.out = null; localStorage.setItem(MSX_KEYS.run, JSON.stringify(R));
    // くじは引かず、決めた出来事を決めたターンに1つだけ出す(本物の open に pend を渡す)
    const E = msxSuc.SUC.events, o0 = E.open; const id = j.ev === 'uq' ? Object.keys(MSX_DAY).find((k) => new RegExp(`^scn\\.${j.aid}\\.uq`).test(k)) : j.ev; window.__uq = id; const done = {};
    const my = (s, slot, o) => { const put = (id) => { const c = structuredClone(s); c.ev = { ...(c.ev || {}), pend: { id, slot, turn: s.turn, ...(/team/.test(id) ? { cheer: 0, cheer2: 1 } : {}) } }; return o0(c, slot, o); }; if (slot === 'start' && s.turn === j.turn + 1 && !done.a) { done.a = 1; return put(id); } if (slot === 'after' && j.after && !done.b) { done.b = 1; return put(window.__team = Object.keys(MSX_DAY).find((k) => /^ev\.team/.test(k))); } if (slot === 'start') return { state: s, out: { ev: null } }; return o0(s, slot, o); };
    try { E.open = my; } catch (e) { /* 凍っている */ } if (E.open !== my) { const SUC = { ...msxSuc.SUC, events: { ...E, open: my } }; msxSuc.SUC = SUC; } window.__ordOk = msxSuc.SUC.events.open === my;
  }, j) }), { p } = t;
  if (!(await p.evaluate(() => window.__ordOk))) bad.push('出来事を決めて出す仕掛けが入らない'); await p.evaluate(watch, Number(opt('--coarse', 0))); let n = 0, last = '', prev = '', stuck = 0, acted = 0; const t0 = Date.now();
  const tap = () => p.evaluate(({ j, acted }) => {
    if (window.__ord.at !== window.__ordKey()) return ''; /* いまの場面が、まだ1コマも描かれていない */ const v = (e) => e && !e.disabled && e.getBoundingClientRect().width > 0, B = [...document.querySelectorAll('.msx button')].filter(v), T = (e) => (e.innerText || '').replace(/[\u200b\u2060]/g, '').replace(/\s+/g, ' ').trim(), by = (re) => B.find((e) => re.test(T(e))), hit = (e, n) => { e.click(); return n; }, log = window.__ord, seq = log.seq;
    const cont = by(/^続きから/); if (cont) return hit(cont, '続きから'); const ho = document.querySelector('[data-msx-ho-next]'), opt = document.querySelector('.v-opt'); if (opt && v(opt)) return hit(opt, '選ぶ'); if (v(ho)) return hit(ho, '行');
    const box = document.querySelector('[data-msx-season-box]'); if (v(box)) return hit(box, '行事の箱'); const care = document.querySelector('[data-msx-care-go]'); if (v(care)) { const k = { 休む: 'rest', 遊ぶ: 'play', 通院: 'clinic' }[acted > 1 ? j.then : j.act], c = document.querySelector(`button[data-msx-care="${k}"]`); if (c && !c.disabled && !c.classList.contains('sel')) return hit(c, `${k} を選ぶ`); return hit(care, '行く'); }
    if (document.querySelector('[data-msx-detail-open]')) { const passed = seq.some((x) => /^ho:/.test(x)); if (passed && !j.then) return 'end'; if (passed && acted > 1) return ''; const a = by(new RegExp(`^.{0,3}${passed ? j.then : j.act}`)); return a ? `*${hit(a, '行動')}` : `?${B.map(T).join('/').slice(0, 300)}`; }
    const go = [...document.querySelectorAll('.msx .go,.msx [data-msx-season-next],.msx [data-msx-season-again]')].filter(v).pop() || by(/▶$|^次へ|^はい|^進む|なにもしない/); if (go) return hit(go, T(go)); const s = document.querySelector('[data-msx-season-show]'); if (s) { s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); s.click(); return '行事'; } return '';
  }, { j, acted });
  while (Date.now() - t0 < 150000) { const s = await p.evaluate(() => { const s = window.__ord.seq; return `${s.length}${s[s.length - 1]}`; }); if (OUT && s !== last) { await p.waitForTimeout(520); await p.screenshot({ path: `${OUT}/${j.i}-${String(n++).padStart(2, '0')}-${s.replace(/^\d+/, '').replace(/[:.]/g, '_')}.jpg`, type: 'jpeg', quality: 82 }); last = s; } const r = await tap(); if (A.includes('--v') && r && r !== prev) console.log(j.i, r.slice(0, 200)); stuck = r && r === prev && !/^(行|選ぶ|行事)$/.test(r) ? stuck + 1 : 0; prev = r; if (stuck > 25) { bad.push(`先へ進まない: ${r.slice(0, 120)}`); break; } if (r[0] === '*') acted++; if (r === 'end') break; await p.waitForTimeout(/^(行|選ぶ)$/.test(r) ? 170 : 260); if (acted > 1 && (await p.evaluate(() => window.__ord.seq.includes('season')))) { await p.waitForTimeout(1200); break; } }
  const g = await p.evaluate(() => ({ ...window.__ord, uq: window.__uq, team: window.__team })); const seq = g.seq.slice(g.seq[0] === 'main' ? 1 : 0), want = j.want.map((x) => (x === 'day:uq' ? `day:${g.uq}` : x === 'day:team' ? `day:${g.team}` : x)).filter((x) => x !== 'train');
  const got = seq.filter((x, i) => x !== 'main' || i === seq.length - 1 || want.slice(0, -1).includes('main')); if (OUT) await p.screenshot({ path: `${OUT}/${j.i}-${String(n++).padStart(2, '0')}-end.jpg`, type: 'jpeg', quality: 82 });
  if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`順番が違う: ${got.join(' → ')} / 決め ${want.join(' → ')}`); const dom = g.dom, wd = want.filter((x) => x !== 'main'); if (JSON.stringify(dom) !== JSON.stringify(wd)) bad.push(`画面の部品に出た順が違う: ${dom.join(' → ')}`); if (g.both.length) bad.push(`2つの場面が同時に出た ${g.both.length}コマ: ${g.both[0]}`);
  const q = g.ho.filter((x) => /^q\d/.test(x)).map((x) => Number(x.slice(1))); if (!q.length || q.some((x, i) => x !== i)) bad.push(`お話の行が最初から順に出ていない: ${g.ho.join(',')}`); if (g.wide > 0) bad.push(`横に ${g.wide}px はみ出す`); if (t.errors.length) bad.push(`画面のエラー ${t.errors[0]}`); await t.close(); return { j, bad, got };
};
(async () => { let ng = 0; const q = [...jobs]; await Promise.all(Array.from({ length: Number(opt('--par', 4)) }, (_, k) => k).map(async (k) => { await new Promise((ok) => setTimeout(ok, k * 900)); while (q.length) { const r = await one(q.shift()); if (r.bad.length) ng++; console.log(`${r.bad.length ? 'NG' : 'OK'} ${r.j.i} ${r.j.name}: ${r.got.join(' → ')}${r.bad.length ? `\n   ${r.bad.join('\n   ')}` : ''}`); } })); console.log(ng ? `NG ${ng}件` : `OK ${jobs.length}通り`); process.exit(ng ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
