// 山場の姿の下絵。foes/specs.js の染めと小物はそのまま使い、体から浮いて見える小物だけを、手に持つ・体に付く形に替える。
// 手に持つ物は、届いた絵(tools/art-sources/beat-quest-materials/received/)から。第7・8話は専用の絵なので make.py が元の絵をそのまま読む
const fs = require('fs'), path = require('path'), S = require('../foes/specs.js'), { P, st, F, at, leaf, flower, book, drop } = require('../foes/props.js');
const cut = (s, from) => { const i = s.indexOf(from); if (i < 0) throw new Error('見つからない: ' + from); return i; }, O = {}, D = path.resolve(__dirname, '../../../../tools/art-sources/beat-quest-materials/received');
const pic = (n, x, y, w, t = '') => `<image href="data:image/png;base64,${fs.readFileSync(path.join(D, n + '.png')).toString('base64')}" x="${x}" y="${y}" width="${w}" height="${w}" ${t}/>`;
const upto = (n, mark) => ({ ...S[n], over: S[n].over.slice(0, cut(S[n].over, mark)) });
// 1 ハム: 浮いていた音符を外し、かじった音符の焼き菓子を手に持つ(絵の後ろに描いて、手が前に来る)
O[1] = { ...upto(1, '<g transform="translate(294 236)'), under: `<g transform="translate(300 206) scale(.84 1) rotate(8) scale(-1 1)">${pic('bq_mat_note', -84, -86, 168)}</g>` };
// 2 モッチー: 足もとに浮いていた葉と雲を外す。頭の花と眉はそのまま
O[2] = { ...S[2], over: flower(262, 30, 1.2) + flower(150, 36, 1) + F(P('M137 74L166 84M234 84L263 74', 'none', 'stroke="#7a4a52" stroke-width="7" stroke-linecap="round"')) };
// 3 手下: ばちを、根の手でにぎる(根の後ろに描く)
{ const a = S[3], i = cut(a.over, '<g transform="translate(300 300)'); O[3] = { ...a, over: a.over.slice(0, i), under: at(287, 324, .92, 36, F(P('M-5-44L5-44L4 52L-4 52Z', '#c98f4e', st('#5a3a18', 2.4)) + '<circle cy="-48" r="11" fill="#e6b878" stroke="#5a3a18" stroke-width="1.6"/>')) }; }
// 4 ロンド: 浮いていた風を外し、背に風車の柱を立てて手でにぎる(次の攻撃の札が左上に出るので、柱は右)。羽根(4枚組み)は回すので、make.py が別の1枚に焼く
O[4] = { ...S[4], over: '', under: F(P('M302 100L293 98L231 372L240 374Z', '#9a6a3a', st('#4a2c12', 2.6))) };
// 5 スエゾー: 目にかぶる棒を外し、麦わらを編んだ冠に、太い麦の穂を立てる(穂は体の後ろ)
{ const ear = (a, k) => at(200, 178, 1, a, `<path d="M0-84L0-${118 * k}" stroke="#7d5a1c" stroke-width="7"/><path d="M0-84L0-${118 * k}" stroke="#d9a63a" stroke-width="3.6"/>` + F([0, 1, 2, 3].map((i) => [-1, 1].map((d) => P(`M0 ${-112 * k - i * 11}C${d * 17} ${-116 * k - i * 11} ${d * 17} ${-132 * k - i * 11} ${d * 3} ${-134 * k - i * 11}Z`, i % 2 ? '#e2b04a' : '#f0c868', st('#7d5a1c', 2))).join('')).join('') + P(`M-6 ${-146 * k - 2}C-6 ${-160 * k} 0 ${-168 * k} 0 ${-172 * k}C0 ${-168 * k} 6 ${-160 * k} 6 ${-146 * k - 2}Z`, '#f0c868', st('#7d5a1c', 2))));
  O[5] = { ...S[5], under: [-58, -36, 36, 58].map((a) => ear(a, .98)).join('') + [-13, 13].map((a) => ear(a, 1.04)).join(''), over: F(P('M112 122C146 84 254 84 288 122L280 138C248 104 152 104 120 138Z', '#d9a63a', st('#6b4a14', 2.8)) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = 128 + i * 20.5, y = 121 - Math.sin((i + .5) / 8 * Math.PI) * 25; return `<path d="M${x - 9} ${y + 9}L${x + 7} ${y - 8}" stroke="#8a6018" stroke-width="2.6"/><path d="M${x - 5} ${y + 10}L${x + 11} ${y - 6}" stroke="#f6d98a" stroke-width="2"/>`; }).join('')) }; }
// 6 どろぼう: 浮いていた紙を外し、記録帳を大きくして、はみ出した紙ごと胸に抱える
O[6] = { ...S[6], over: at(150, 270, 1, 0, F(P('M-22-34L8-44L22 8L-10 14Z', '#fbf6e6', st('#8a7a5c', 2)) + P('M6-38L36-30L24 12L-2 10Z', '#f3ead0', st('#8a7a5c', 2)))) + book(150, 284, 1.36, -7) + drop(112, 196, .6, 6) + drop(194, 196, .6, -6) };
O[9] = S[9];
{ const a = S[10], i = cut(a.over, '<g fill="none" stroke="#7a2f00"'), j = a.over.indexOf('</g>', cut(a.over, '<g fill="none" stroke="#ffb638"')) + 4;
  // 10 ペザンテ: 股のすき間に浮いていた線のひびを外す(ひびは make.py が岩の面に彫る)
  O[10] = { ...a, over: a.over.slice(0, i) + a.over.slice(j) }; }
module.exports = O;
