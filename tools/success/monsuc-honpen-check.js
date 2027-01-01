#!/usr/bin/env node
// 助手のお話の場面の表(56-monsuc-honpen-eps.jsx の MSX_HO)と台本が合っているかを見る(ブラウザは使わない・1秒)。node tools/success/monsuc-honpen-check.js
//   1 遊べる助手6人の1〜4話と特別な1話の、どの仲良し度の段の、どの行にもカットがある(行が無いと、前の行のカットのまま話だけが進む)
//   2 台本に無い行の名前が表に残っていない・選んだ後の結果のカットがある・最後の行の名前(last)が合っている
//   3 表が使う場所・物・大写し・印・しぐさの名前がぜんぶある・絵のファイルがある・題字が5つある
//   4 選ぶ前も選んだ後も、行を切り詰めずに渡している(前は1画面4行で切り、最後のせりふが出ない話があった)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), P = ROOT + '/monster-hero/src/parts/', read = (f) => fs.readFileSync(f, 'utf8'); let ng = 0, ok = 0;
const must = (c, m) => { if (c) ok++; else { ng++; console.error('NG:', m); } };
const E = (() => { const sb = vm.createContext({}); sb.globalThis = sb; for (const f of fs.readdirSync(ROOT + '/monster-hero/data')) if (/^monhero-success-script/.test(f)) vm.runInContext(read(`${ROOT}/monster-hero/data/${f}`), sb); return sb.MONHERO_SUCCESS_SCRIPT_ENGINE; })();
const src = read(P + '56-monsuc-honpen.jsx'), pick = (n) => { const m = new RegExp(`const ${n} = Object\\.freeze\\((\\{[\\s\\S]*?\\n?\\})\\);`).exec(src); if (!m) throw Error(`${n} が読めない`); return vm.runInNewContext(`(${m[1]})`); };
const HO = vm.runInNewContext(`${read(P + '56-monsuc-honpen-eps.jsx')};MSX_HO`), PIC = pick('MSX_HO_PIC'), PROP = pick('MSX_HO_PROP'), WORD = pick('MSX_HO_WORD'), MARK = pick('MSX_HO_MSIZE'), AIDS = ['mua', 'atsu', 'kiki', 'sorashido', 'kyuko', 'erubin'], EPS = [1, 2, 3, 4, 'special'];
const key = (sc, id) => id.slice(sc.length + 1).replace(/(\d)[b-d]$/, '$1'), css = src.slice(src.indexOf('const MSX_HO_CSS'));
for (const aid of AIDS) for (const ep of EPS) {
  const sc = E.SCENE.story(aid, ep), T = HO[sc]; must(T, `${sc} が表に無い`); if (!T) continue; const used = new Set(['t', 'last']); let last = '';
  for (const bond of [1, 2, 5, 8, 9, 12, 16, 20]) {
    const c = { aid, name: 'な', mon: 'も', bond }, m = E.event(sc, c); m.lines.forEach((l) => { const k = key(sc, l.id); used.add(k); must(T[k], `${sc} の行 ${l.id} のカットが無い(仲良し度 ${bond})`); }); last = key(sc, m.lines[m.lines.length - 1].id);
    for (const part of ep === 4 ? ['good', 'bitter'] : ['a', 'b']) { const v = E.event(`${sc}.${part}`, c), L = [...v.lines, ...v.after, ...m.after]; must(ep === 'special' || L.length > 0, `${sc}.${part} に行が無い`); L.forEach((l) => { const k = key(sc, l.id); used.add(k); must(T[k], `${sc} の行 ${l.id} のカットが無い(仲良し度 ${bond})`); }); used.add(`${part}.res`); must(T[`${part}.res`], `${sc} に ${part}.res が無い`); }
  }
  must(T.last === last, `${sc} の last は ${last}(いまは ${T.last})`); Object.keys(T).forEach((k) => must(used.has(k), `${sc} の ${k} は台本に無い行`));
  const look = (x, at) => {
    must(PIC[x.at], `${at}: 場所 ${x.at} が無い`); [...(x.pr || []), ...(x.tb || [])].forEach(([n]) => must(PROP[n] || src.includes(`k === '${n}'`) || n === 'sheet', `${at}: 物 ${n} が無い`)); (x.em || []).forEach(([n]) => must(MARK[n] && src.includes(`k === '${n}'`), `${at}: 印 ${n} が無い`));
    if (x.ins && x.ins !== 'cloth') must(src.includes(`kind === '${x.ins}'`), `${at}: 大写し ${x.ins} が無い`); if (x.aid) { must(css.includes(`.ho-aid.${x.aid[2]}`) || /^(nap|bench)$/.test(x.aid[2]), `${at}: 助手の動き ${x.aid[2]} が無い`); must(!x.aid[3] || /^(normal|happy|wink|excited|troubled|crying|surprise|angry)$/.test(x.aid[3]), `${at}: 顔 ${x.aid[3]}`); }
    if (x.mon) must(css.includes(`.ho-mon.${x.mon[2]}`), `${at}: モンスターのしぐさ ${x.mon[2]} が無い`); if (x.foe) must(css.includes(`.ho-foe.${x.foe[2]}`), `${at}: 相手の動き ${x.foe[2]} が無い`); if (x.li) must(css.includes(`.ho-li.${x.li}`), `${at}: 光 ${x.li} が無い`); if (x.pan) must(css.includes(`.pan.${x.pan}`), `${at}: 絵の動き ${x.pan} が無い`);
    (x.koma || []).forEach((y, i) => look(y, `${at} コマ${i + 1}`));
  };
  Object.entries(T).forEach(([k, x]) => k !== 'last' && look(x, `${sc} ${k}`)); must(WORD[ep], `題字 ${ep} が無い`);
}
[...Object.values(PIC).map((x) => x[0]).filter((x) => x[0] !== '@'), ...Object.values(PROP), ...Object.values(WORD).map((x) => x[0])].forEach((f) => must(fs.existsSync(`${ROOT}/monster-hero/${f}`), `絵が無い ${f}`));
const main = read(P + '56-monhero-success-main.jsx'), hon = /const hon = [^;]+;/.exec(main); must(hon && !/slice\(/.test(hon[0]) && /afterLines/.test(hon[0]) && /main\.lines/.test(hon[0]), 'MsxEvent の hon が、行を切り詰めずに渡していない');
console.log(ng ? `NG ${ng}件(OK ${ok})` : `OK ${ok}項目(${AIDS.length}人 × ${EPS.length}話)`); process.exit(ng ? 1 : 0);
