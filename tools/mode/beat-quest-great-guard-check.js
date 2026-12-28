#!/usr/bin/env node
// ビートクエスト: 敵の番でよく防げた時の「GREAT GUARD!」の字(39-beat-quest-great-guard.jsx・r1226-366)。画面は開かない・1秒
//   node tools/mode/beat-quest-great-guard-check.js
// 見張る事: ①金色のシールドの時だけ出す(水色・割れる時・壁の無い番・味方の番・大技を受け止めた時・その一撃で味方が倒れた時は出さない)
//   ②字が、体・顔・ダメージの数字・ライフの板・技の札に重ならず、画面の外へ出ない(縦390・縦320・横844・横568)
'use strict';
const fs = require('fs'), path = require('path'), P = path.resolve(__dirname, '../../monster-hero/src/parts'), read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log(`${c ? 'OK' : 'NG'}: ${n}${d && !c ? ` — ${d}` : ''}`); };
const src = read('39-beat-quest-great-guard.jsx'), lv = /const beatQuestFoeGuardLv = .*;/.exec(read('39-beat-quest-bout.jsx'))[0];
const M = new Function('beatQuestCoachRectOf', 'beatQuestLifeRows', `${lv}\n${src}\nreturn { on: beatQuestGreatGuardOn, put: beatQuestGreatGuardPut, read: beatQuestGreatGuardRead };`)((e) => e.rect, (b) => b.rows);
const b = (x = {}) => ({ over: null, rows: [{ on: true, to: 100 }, { on: false, to: 0 }], ...x }), hit = (x) => ({ k: 'foe', rate: 95, quirk: [], ...x });
ok('金色のシールドの時は出す', M.on(b(), hit()) && M.on(b(), hit({ rate: 90 })));
ok('水色のシールドでは出さない', !M.on(b(), hit({ rate: 89 })) && !M.on(b(), hit({ rate: 60 })));
ok('割れる時は出さない', !M.on(b(), hit({ rate: 30 })));
ok('壁を張っていない番・味方の番では出さない', !M.on(b(), hit({ pre: true })) && !M.on(b(), hit({ k: 'ally' })) && !M.on(b(), hit({ k: 'heal' })));
ok('「受け止めた！」と同時には出さない', !M.on(b(), hit({ quirk: ['brace'] })));
ok('その一撃で味方が倒れた時は出さない', !M.on(b({ rows: [{ on: true, to: 0 }] }), hit()) && !M.on(b({ over: 'lose' }), hit()));
// ② 1体が受ける時・3体が受ける時の並びを、舞台の決めに近い割合で作って置く
const rc = (l, t, r, z) => ({ rect: { left: l, top: t, width: r - l, height: z - t, right: r, bottom: z } });
for (const [W, H] of [[390, 844], [320, 568], [844, 390], [568, 320]]) for (const team of [false, true]) {
  const land = W > H, fs9 = land ? Math.min(W * 0.06, H * 0.105) : Math.min(W * 0.105, 42), G = H * (land ? 0.9 : 0.72), ha = team ? H * (land ? 0.4 : 0.2) : Math.min(H * (land ? 0.55 : 0.3), W * 0.5), hb = Math.min(H * (land ? 0.6 : 0.34), W * 0.46), ax = W * (land ? 0.34 : 0.26), bx = W * (land ? 0.66 : 0.76), one = (x, h) => ({ x, y: G, w: h * 0.8, h, r: 0, spin: 0, face: 1 });
  const seats = [0, 1, 2, 3].map((i) => ({ to: one(ax, ha), home: one(ax, ha), me: one(bx - (3 - i) * W * 0.02, hb) })), mates = team ? [[ax - W * 0.11, G - H * (land ? 0.2 : 0.13), ha * 0.93], [ax + W * 0.12, G - H * (land ? 0.35 : 0.23), ha * 0.86]] : [];
  const num = Object.assign(land ? (team ? rc(W * 0.48, H * 0.72, W * 0.64, H * 0.87) : rc(W * 0.02, H * 0.3, W * 0.17, H * 0.47)) : rc(W * 0.2, H * 0.17, W * 0.66, H * 0.26), {}), life = rc(4, H * (land ? 0.89 : 0.76), W - 4, H * (land ? 0.99 : 0.86)), band = rc(4, 4, W * 0.55, 26), set = {}, cls = new Set();
  const el = { classList: { toggle: (c, v) => (v ? cls.add(c) : cls.delete(c)) }, children: [{ offsetWidth: fs9 * 3.5 }, { offsetWidth: fs9 * 4.2 }], get offsetWidth() { return cls.has('two') ? fs9 * 4.2 : fs9 * 7.9; }, get offsetHeight() { return fs9 * 1.02 * (cls.has('two') ? 2 : 1); } };
  const root = { ...rc(0, 0, W, H), offsetWidth: W, offsetHeight: H, querySelectorAll: (q) => (q === '[data-beat-quest-life]' ? [life] : [band]) }, F = (z) => [z.x, z.y - z.h * 0.7, z.h * 0.22];
  Object.assign(el, { style: { setProperty: (k, v) => { set[k] = parseFloat(v); } } }); const did = M.put({ el, read: M.read(root, el, num), seats, mates, base: [ax, G, ha], faceMe: F, faceTo: F }), k = set['--gg-k'], w = el.offsetWidth * k, h = el.offsetHeight * k, x = set['--gg-x'], y = set['--gg-y'], L = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], over = (r) => Math.min(L[2], r[2]) - Math.max(L[0], r[0]) > 1 && Math.min(L[3], r[3]) - Math.max(L[1], r[1]) > 1;
  const things = [['数字', num], ['ライフの板', life], ['技の札', band]].map(([n, e]) => [n, [e.rect.left, e.rect.top, e.rect.right, e.rect.bottom]]).concat([...seats.flatMap((z) => [['受けた子', z.to], ['敵', z.me]]).map(([n, z]) => [n, [z.x - z.w * 0.4, z.y - z.h, z.x + z.w * 0.4, z.y]]), ...mates.map(([mx, my, mh]) => ['ほかの味方', [mx - mh * 0.4, my - mh, mx + mh * 0.4, my]])]), on = [...new Set(things.filter(([, r]) => over(r)).map(([n]) => n))];
  ok(`${W}x${H} ${team ? '3体' : '1体'}が受けた時、何にも重ならず画面の中`, did && !on.length && L[0] >= 0 && L[1] >= 0 && L[2] <= W && L[3] <= H, `${on.join('・') || '画面の外'} ${L.map(Math.round)}`);
}
console.log(bad ? `${bad}件 NG` : 'すべて OK'); process.exit(bad ? 1 : 0);
