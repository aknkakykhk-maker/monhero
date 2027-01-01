#!/usr/bin/env node
// ビートクエストの案内の置き場所(39-beat-quest-guide.jsx の beatQuestGuidePlace)。画面は開かない・数秒
//   node tools/mode/beat-quest-guide-place-check.js
// 【見る事】 ①実際の戦いの並び(縦390・横844・縦320)で、吹き出しが顔・名前・ライフ・予測の数字にかからない ②窓の中では、窓の文にかからない
//   ③どんな場所を指しても、画面の外へ出ない・指す物を隠さない ④矢印は、指す物のすぐ上か下 ⑤案内の段が指す印が、画面の部品にある
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-guide.jsx'), 'utf8');
const a = src.indexOf('const beatQuestGuidePlace = '), b = src.indexOf('\n};', a); if (a < 0 || b < 0) { console.log('NG: beatQuestGuidePlace が見つからない'); process.exit(1); }
const place = new Function(`${src.slice(a, b + 3)}\nreturn beatQuestGuidePlace;`)();
let bad = 0; const must = (n, ok, more = '') => { if (!ok) bad++; if (!ok || !/^－/.test(n)) console.log(`${ok ? 'OK' : 'NG'}: ${n}${more && !ok ? ` — ${more}` : ''}`); };
{ // ⑤ 案内の段が指す印(data-beat-quest-…)が、画面の部品に実際にある(札の形を替えた時に、案内だけ黙って消えないように・12/28 点検)
  const dir = path.resolve(__dirname, '../../monster-hero/src/parts'), all = fs.readdirSync(dir).filter((f) => /beat-quest|rhythm-quest/.test(f) && f !== '39-beat-quest-guide.jsx' && f.endsWith('.jsx')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const steps = src.slice(src.indexOf('const BEAT_QUEST_TUTORIAL_STEPS'), src.indexOf('\n]);', src.indexOf('const BEAT_QUEST_TUTORIAL_STEPS'))), lost = []; let n = 0;
  for (const m of steps.matchAll(/id: '([\w-]+)'[^\n]*?sel: '([^\n]*?)', /g)) for (const w of m[2].match(/data-[\w-]+/g) || []) { n++; if (!new RegExp(`[\\s"'{\\[]${w}(?![\\w-])`).test(all)) lost.push(`${m[1]} → ${w}`); }
  const of = (id) => (steps.match(new RegExp(`id: '${id}'[^\\n]*?sel: '([^\\n]*?)', `)) || [])[1] || ''; must(`案内が指す印が、画面にある(${n}個)`, n >= 10 && !lost.length, lost.join(' / ')); must('予測の札を指す案内は、札の印で指す', /data-beat-quest-hurt/.test(of('b2-num')) && /data-beat-quest-kill/.test(of('kill-able')), `${of('b2-num')} / ${of('kill-able')}`);
}
const K = (rows) => rows.map(([l, t, r, btm, w]) => ({ l, t, r, b: btm, w })), hit = (x, y, w, h, k) => Math.min(x + w, k.r) - Math.max(x, k.l) > 1 && Math.min(y + h, k.b) - Math.max(y, k.t) > 1;
// 画面から写した並び [左, 上, 右, 下, 重さ]。3以上が、かかってはいけない物
const TATE = K([[114, 144, 390, 384, 6], [0, 264, 204, 396, 6], [0, 48, 390, 102, 3], [0, 126, 132, 168, 3], [0, 480, 390, 570, 1.6], [6, 612, 198, 690, 0.6], [198, 612, 384, 690, 0.6], [60, 750, 384, 804, 1.2]]);
const YOKO = K([[234, 90, 492, 306, 6], [48, 108, 222, 234, 6], [0, 42, 492, 102, 3], [48, 318, 492, 390, 1.6], [504, 90, 792, 168, 0.6], [504, 174, 792, 258, 0.6], [504, 264, 792, 324, 0.6], [552, 330, 798, 384, 1.2]]);
const SMALL = K([[150, 110, 320, 260, 6], [100, 140, 230, 230, 6], [0, 44, 320, 90, 3], [0, 114, 96, 144, 3], [0, 282, 320, 360, 1.6], [6, 400, 160, 456, 0.6], [164, 400, 318, 456, 0.6], [54, 506, 312, 560, 1.2]]);
const DIALOG = K([[10, 292, 366, 330, 4], [24, 356, 136, 468, 4], [148, 356, 340, 380, 4], [148, 384, 340, 440, 4], [148, 446, 340, 468, 4]]);
const at = (l, t, w, h) => ({ left: l, top: t, width: w, height: h });
for (const [n, o] of Object.entries({
  '縦390 予測ダメージ(読む)': { at: at(150, 398, 226, 74), box: { w: 338, h: 78 }, vw: 390, vh: 844, head: 40, keep: TATE },
  '縦390 1つ目の技(押す)': { tap: true, at: at(9, 616, 178, 70), box: { w: 190, h: 40 }, vw: 390, vh: 844, keep: TATE },
  '横844 予測ダメージ(読む)': { at: at(264, 215, 225, 69), box: { w: 276, h: 100 }, vw: 844, vh: 390, head: 35, keep: YOKO },
  // 戦利品の1枚目を指すと、その真上には第5話の題と副題がある。満杯の案内は「やめる」の左の空きに入る。
  '横844 戦利品が満杯(押す)': { tap: true, at: at(18, 67, 155.5, 310), beforeQuit: 665, box: { w: 264, h: 40 }, vw: 844, vh: 390, head: 50,
    keep: K([[12, 6, 150, 42, 6], [156, 18, 222, 36, 6], [528, 72, 822, 126, 6], [534, 132, 822, 180, 6], [576, 186, 774, 204, 6], [665, 5, 785, 45, 40]]) },
  // 小さい縦の大きな字。題の「クリア!」と副題、やめるボタンの下の空きに入る。
  '縦320 戦利品が満杯で文字を拡大(押す)': { tap: true, at: at(12, 104, 95, 217), beforeQuit: 133, box: { w: 200, h: 23 }, vw: 320, vh: 568, head: 90,
    keep: K([[12, 0, 107, 71, 6], [12, 67, 89, 89, 6], [133, 24, 253, 68, 40], [20, 332, 282, 400, 6], [42, 401, 271, 461, 6], [20, 470, 290, 501, 6], [11, 507, 309, 557, 12]]) },
  '横844 1つ目の技(押す)': { tap: true, at: at(506, 92, 290, 78), box: { w: 190, h: 40 }, vw: 844, vh: 390, keep: YOKO },
  '縦320 予測ダメージ(読む)': { at: at(0, 232, 316, 46), box: { w: 292, h: 100 }, vw: 320, vh: 568, head: 40, keep: SMALL },
  '縦390 窓の「装備する」(押す)': { tap: true, at: at(88, 484, 200, 48), box: { w: 152, h: 40 }, vw: 390, vh: 844, keep: DIALOG },
})) {
  const p = place({ pad: 4, ...o }), [x, y] = p.bubble, { w, h } = o.box, on = o.keep.filter((k) => k.w >= 3 && (hit(x, y, w, h, k) || (p.arrow && hit(p.arrow[0], p.arrow[1], 44, 40, k))));
  must(`${n}: 顔・名前・数字・窓の文にかからない`, !on.length, `${JSON.stringify(p)} が ${JSON.stringify(on)}`);
}
// どんな場所を指しても(大きさ・場所・避ける物を、決まった種で振る)
let s = 20261227; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }, out = [], over = [], far = [];
for (let i = 0; i < 1500; i++) {
  const [vw, vh] = [[390, 844], [844, 390], [320, 568], [568, 320]][i % 4], tap = i % 8 < 4, w = 44 + rnd() * (vw - 60), h = 30 + rnd() * 60, box = { w: 90 + rnd() * (Math.min(300, vw - 24) - 90), h: 40 + rnd() * (tap ? 20 : 60) };
  const t = at(rnd() * (vw - w), 44 + rnd() * (vh - h - 48), w, h), keep = K(Array.from({ length: 6 }, () => { const l = rnd() * vw * 0.8, y = rnd() * vh * 0.8; return [l, y, l + rnd() * vw * 0.5, y + rnd() * vh * 0.4, [6, 3, 1.6, 0.6][Math.floor(rnd() * 4)]]; }));
  const p = place({ tap, at: t, box, vw, vh, head: tap ? 0 : 40, keep }), [x, y] = p.bubble, say = JSON.stringify({ i, vw, vh, tap, t, box, p });
  if (x < 0 || y < 0 || x + box.w > vw + 0.5 || y + box.h > vh + 0.5 || (p.arrow && (p.arrow[0] < 0 || p.arrow[1] < 0 || p.arrow[0] + 44 > vw + 0.5 || p.arrow[1] + 40 > vh + 0.5))) out.push(say);
  const room = tap ? Math.max(t.top, vh - t.top - h) > 100 : false; if (room && hit(x, y, box.w, box.h, { l: t.left, t: t.top, r: t.left + w, b: t.top + h })) over.push(say);
  if (p.arrow && room) { const gap = p.up ? t.top - p.arrow[1] - 40 : p.arrow[1] - t.top - h; if (gap < 0 || gap > 12) far.push(say); }
}
{ const cut = []; for (let i = 0; i < 40; i++) { const o = { tap: i % 2 === 0, at: at(47 + i * 12, 60 + (i % 5) * 50, 120, 44), box: { w: 240, h: i % 2 ? 90 : 40 }, vw: 844, vh: 390, head: 40, side: [47, 34] }, p = place(o); if (p.bubble[0] < 47 || p.bubble[0] + 240 > 844 - 34) cut.push(JSON.stringify({ o, p })); } must('左右の切り欠きの下に、字を入れない', !cut.length, cut[0]); }
must('どんな場所を指しても、画面の外へ出ない(1500通り)', !out.length, out[0]); must('押す物を、吹き出しで隠さない', !over.length, over[0]); must('矢印は、押す物のすぐ上か下', !far.length, far[0]);
console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
