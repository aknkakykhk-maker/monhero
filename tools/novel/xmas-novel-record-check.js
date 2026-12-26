#!/usr/bin/env node
// 事件簿の記録の読み書き。書く前に端末の記録と合わせ、結末・読んだ印・一番はじめの答えを減らさないことを確かめる。
//   ゲームの本物の関数(25-storage.jsx の保存・79-xmas-novel-engine.jsx・79-screen-xmas-novel.jsx の「保存」の節)を、作り物の localStorage の上で動かす
//   使い方: node tools/novel/xmas-novel-record-check.js
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const P = (f) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8');
const cut = (src, from, to) => { const i = src.indexOf(from); const j = src.indexOf(to, i); if (i < 0 || j < 0) throw new Error(`切り出せない: ${from}`); return src.slice(i, j); };
const guide = P('79-xmas-novel-guide.jsx');
const code = [
  cut(P('25-storage.jsx'), 'const _memStore = {}', '// 古い記録の整理'), P('79-xmas-novel-engine.jsx'), P('79-xmas-novel-script.jsx'),
  cut(P('79-screen-xmas-novel.jsx'), '// ---- 保存 ----', '// 起動画面の物'), cut(guide, 'const XMAS_NOVEL_THROUGH_KEY', '// 問いの窓を出してから'),
  'this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelNormalize, xmasNovelLoad, xmasNovelStore, xmasNovelRunsLoad, xmasNovelRunsStore, xmasNovelRouteLoad, xmasNovelRouteStore, xmasNovelThroughLoad, xmasNovelThroughStore, xmasNovelGrowSave, setStorageWriteBlocked };',
].join('\n');
let bad = 0;
const J = JSON.stringify;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) bad += 1; };
const KEY = 'mh_xmas_novel_v1';
const boot = (init = {}) => {
  const data = new Map(Object.entries(init).map(([k, v]) => [k, typeof v === 'string' ? v : J(v)])); let full = false;
  const ls = { getItem: (k) => (data.has(k) ? data.get(k) : null), removeItem: (k) => { data.delete(k); }, setItem: (k, v) => { if (full && k.startsWith('mh_')) throw new Error('QuotaExceededError'); data.set(k, String(v)); } };
  const window = { localStorage: ls, addEventListener() {}, dispatchEvent() {} };
  const ctx = vm.createContext({ window, document: { visibilityState: 'visible', addEventListener() {} }, CustomEvent: function C() {}, console });
  vm.runInContext(code, ctx);
  return { E: ctx.E, put: (k, v) => data.set(k, typeof v === 'string' ? v : J(v)), get: (k) => (data.has(k) ? JSON.parse(data.get(k)) : null), raw: (k) => data.get(k), full: (v) => { full = v; } };
};
(async () => {
  const S = boot().E.S;
  const scenes = S.scenes.filter((x) => (x.rows || []).length > 6 && /^C\d/.test(x.id)); const [s1, s2] = scenes;
  const cur = (sc, idx) => ({ scene: sc.id, idx, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} });
  const old = { cur: cur(s1, 1), read: ['r1'], endings: ['END-M1'], first: { Q2a: { f: true } } }; // endAt・snaps・auto の無い古い形
  const ahead = { ...old, cur: cur(s2, 3), read: ['r1', 'r2'], endings: ['END-M1', 'END-B'], first: { ...old.first, Q3a: { f: false } }, endAt: { 'END-B': '2026-12-02T00:00:00.000Z' }, auto: 1 };
  { // 端末の方に、この画面に無い記録がある
    const b = boot({ [KEY]: old }); const mine = await b.E.xmasNovelLoad(); const sync = { base: mine }; b.put(KEY, ahead);
    const w = await b.E.xmasNovelStore({ ...mine, cur: cur(s1, 2), read: ['r1', 'r3'], first: { ...mine.first, Q3a: { f: true }, Q4a: { f: true } } }, S, sync); const v = b.get(KEY);
    check('結末・見た日時・読んだ印が減らない', J(v.endings) === J(['END-M1', 'END-B']) && !!v.endAt['END-B'] && J(v.read) === J(['r1', 'r2', 'r3']), J(v));
    check('一番はじめの答えは、先に残った方のまま。新しい答えは足す', v.first.Q2a.f === true && v.first.Q3a.f === false && v.first.Q4a.f === true, J(v.first));
    check('この画面で読み進めた続きの場所になる。変えていない自動送りは端末の物', v.cur.scene === s1.id && v.cur.idx === 2 && v.auto === 1, J([v.cur, v.auto]));
    check('書いた物を返し、画面へ結末を足せる(続きの場所は動かさない)', (() => { const g = b.E.xmasNovelGrowSave({ ...mine, cur: cur(s1, 5) }, w); return g.endings.includes('END-B') && g.cur.idx === 5 && b.E.xmasNovelGrowSave(g, w) === g; })());
    const text = b.raw(KEY); await b.E.xmasNovelStore(w, S, { base: w }); await b.E.xmasNovelStore(w, S, null);
    check('同じ物を何度書いても中身は変わらない', b.raw(KEY) === text);
    const m2 = { ...w, cur: cur(s1, 3) }; const s3 = { base: w }; await b.E.xmasNovelStore(m2, S, s3); await b.E.xmasNovelStore({ ...m2, cur: cur(s1, 4) }, S, s3); // 続けて書く(端末の文が前に書いた時のまま)
    check('続けて書いた時も、続きの場所と記録がそろう', s3.text === b.raw(KEY) && b.get(KEY).cur.idx === 4 && b.get(KEY).endings.length === 2);
    b.put(KEY, { ...b.get(KEY), endings: ['END-M1', 'END-B', 'END-G'] }); await b.E.xmasNovelStore({ ...m2, cur: cur(s1, 5) }, S, s3); await b.E.xmasNovelStore({ ...m2, cur: cur(s1, 6) }, S, s3);
    check('続けて書く途中で端末の記録が増えても、減らない', b.get(KEY).endings.length === 3 && b.get(KEY).cur.idx === 6, J(b.get(KEY).endings));
  }
  { // 読み進めていない画面が書く
    const b = boot({ [KEY]: old }); const mine = await b.E.xmasNovelLoad(); const sync = { base: mine }; b.put(KEY, ahead);
    await b.E.xmasNovelStore(mine, S, sync); await b.E.xmasNovelStore(mine, S, sync); const v = b.get(KEY);
    check('続きを変えていない時は、後から読んだ方の続きが残る', v.cur.scene === s2.id && v.cur.idx === 3 && v.endings.length === 2, J(v.cur));
    await b.E.xmasNovelStore({ ...mine, cur: null }, S, sync);
    check('最後まで読んで続きが空になった時は、空になる', b.get(KEY).cur === null && b.get(KEY).endings.length === 2);
  }
  { // 壊れている・無い・古い形
    const b = boot({ [KEY]: old }); const mine = await b.E.xmasNovelLoad(); b.put(KEY, '{"v":1,"endings":["END-');
    await b.E.xmasNovelStore({ ...mine, cur: cur(s1, 4) }, S, { base: mine }); const v = b.get(KEY);
    check('端末の記録が壊れていたら、この画面の記録で書き直し、壊れた文は退避する', v.endings[0] === 'END-M1' && v.cur.idx === 4 && b.raw(`mh_corrupt_${KEY}_v1`) === '{"v":1,"endings":["END-');
    for (const odd of ['{"v":1,', 'null', '[]', '7']) { const d = boot({ [KEY]: old }); const m = await d.E.xmasNovelLoad(); d.put(KEY, odd); await d.E.xmasNovelStore(m, S, { base: m }); check(`端末の中身が ${odd} の時、続きの場所も消えない`, !!d.get(KEY).cur && d.get(KEY).cur.idx === 1); }
    const c = boot({ [KEY]: '壊れた文' }); const none = await c.E.xmasNovelLoad(); c.put(KEY, ahead); await c.E.xmasNovelStore(none, S, { base: none });
    check('この画面が読めていなかった時は、端末の記録がそのまま残る', c.get(KEY).endings.length === 2 && c.get(KEY).cur.scene === s2.id && c.get(KEY).first.Q3a.f === false);
    for (const odd of ['null', '[]', '7', '{"endings":"x","read":3,"first":[],"snaps":null}']) { const d = boot({ [KEY]: old }); const m = await d.E.xmasNovelLoad(); d.put(KEY, odd); await d.E.xmasNovelStore(m, S, { base: m }); check(`端末の中身が ${odd} でも、この画面の結末と答えが残る`, d.get(KEY).endings[0] === 'END-M1' && d.get(KEY).first.Q2a.f === true); }
    const e = boot(); const m = await e.E.xmasNovelLoad(); const s = { base: m }; await e.E.xmasNovelStore({ ...m, cur: cur(s1, 0) }, S, s);
    check('はじめての端末でも書ける', e.get(KEY).cur.scene === s1.id && J(Object.keys(e.get(KEY))) === J(['v', 'cur', 'read', 'endings', 'first', 'snaps', 'endAt', 'auto']), J(Object.keys(e.get(KEY))));
  }
  { // 書けない・止めてある
    const b = boot({ [KEY]: old }); const mine = await b.E.xmasNovelLoad(); const sync = { base: mine }; const next = { ...mine, cur: cur(s1, 5) }; const before = b.raw(KEY);
    b.full(true); const w = await b.E.xmasNovelStore(next, S, sync);
    check('書けなかった時は null を返し、前の記録はそのまま', w === null && b.raw(KEY) === before && sync.base === mine);
    b.full(false); b.put(KEY, ahead); await b.E.xmasNovelStore(next, S, sync);
    check('次に書けた時、読み進めた続きも、増えていた結末も残る', b.get(KEY).cur.idx === 5 && b.get(KEY).endings.length === 2);
    const c = boot({ [KEY]: old }); const m = await c.E.xmasNovelLoad(); const sc = { base: m }; const last = { ...m, cur: cur(s1, 5) };
    c.full(true); await Promise.all([c.E.xmasNovelStore({ ...last, auto: 1 }, S, sc), c.E.xmasNovelStore(last, S, sc)]); c.full(false); await c.E.xmasNovelStore(last, S, sc);
    check('続けて2回書けなかった後も、次に書けた時に続きの場所が残る', sc.base !== m && c.get(KEY).cur.idx === 5, J(c.get(KEY).cur));
    b.E.setStorageWriteBlocked(true); const held = b.raw(KEY); const r = await b.E.xmasNovelStore({ ...next, cur: cur(s1, 6) }, S, sync);
    check('保存を止めてある間は書かない', r === null && b.raw(KEY) === held);
  }
  { // 周・分かれ道・通しの続き
    const RK = 'mh_xmas_novel_runs_v1'; const b = boot({ [RK]: { v: 1, run: 2, ans: { Q2a: { f: false } }, best: { n: 3, run: 1 } } });
    await b.E.xmasNovelRunsStore({ v: 1, run: 2, ans: { Q2a: { f: true }, Q3a: { f: true } }, best: { n: 2, run: 2 } }); let v = b.get(RK);
    check('周: 答えは先に残った方・最高は多い方', v.ans.Q2a.f === false && v.ans.Q3a.f === true && v.best.n === 3 && v.best.run === 1, J(v));
    await b.E.xmasNovelRunsStore({ v: 1, run: 1, ans: {}, best: { n: 4, run: 1 } }); v = b.get(RK); check('周: 番号は戻らない', v.run === 2 && !!v.ans.Q3a && v.best.n === 4, J(v));
    await b.E.xmasNovelRunsStore({ v: 1, run: 3, ans: {}, best: { n: 4, run: 1 } }); v = b.get(RK); check('周: 次の周へ進むと、その周の答えは空から', v.run === 3 && !Object.keys(v.ans).length, J(v));
    const qs = S.scenes.flatMap((sc) => (sc.rows || []).map((r, idx) => ({ sc, r, idx })).filter((x) => x.r.t === 'q' && /^C\d/.test(x.sc.id))).slice(0, 3); const TK = 'mh_xmas_novel_route_v1';
    const at = (list) => Object.fromEntries(list.map((q) => [`${q.r.id}|1`, cur(q.sc, q.idx)]));
    const c = boot(); await c.E.xmasNovelRouteStore({ v: 1, at: at([qs[0]]), back: cur(s1, 1), seeded: 1 }); const mine = await c.E.xmasNovelRouteLoad(); const sync = { base: mine };
    await c.E.xmasNovelRouteStore({ v: 1, at: at([qs[1]]), back: cur(s1, 1), seeded: 1 }); await c.E.xmasNovelRouteStore({ ...mine, at: { ...mine.at, ...at([qs[2]]) }, back: null }, S, sync); const r = await c.E.xmasNovelRouteLoad();
    check('分かれ道は減らない。戻る先を消したら消える', Object.keys(r.at).length === 3 && r.back === null && c.get(TK).v === 2, J(Object.keys(r.at)));
    const d = boot(); const p = (i) => ({ s: s1.id, i, c: 'C1' }); await d.E.xmasNovelThroughStore({ at: { 'END-A': p(1), 'END-B': p(1) } }); const t = await d.E.xmasNovelThroughLoad();
    await d.E.xmasNovelThroughStore({ at: { 'END-A': p(1), 'END-B': p(2), 'END-G': p(3) } }); await d.E.xmasNovelThroughStore({ at: { 'END-B': p(1) } }, { base: t }); const u = await d.E.xmasNovelThroughLoad();
    check('通しの続き: 見終えた結末の分だけ消え、ほかは残る', !u.at['END-A'] && u.at['END-B'].i === 2 && u.at['END-G'].i === 3, J(u.at));
  }
  console.log(bad ? `NG: ${bad} 件` : 'すべてOK'); process.exit(bad ? 1 : 0);
})();
