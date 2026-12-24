// 山場の姿の下絵。foes/specs.js の染めと小物はそのまま使い、体から浮いて見える小物だけを、手に持つ・体に付く形に替える
const S = require('../foes/specs.js'), cut = (s, from) => { const i = s.indexOf(from); if (i < 0) throw new Error('見つからない: ' + from); return i; };
const O = {};
// 1 ハム: 浮いていた音符を外し、かじった音符を骨つき肉のように手に持つ(絵の後ろに描いて、手が棒の前に来る)
{ const a = S[1], over = a.over.slice(0, cut(a.over, '<g transform="translate(294 236)'));
  O[1] = { ...a, over, under: `<g stroke-linejoin="round" stroke-linecap="round" transform="translate(296 252) rotate(16)">
   <path d="M-8 34L-8 -44" stroke="#4a260c" stroke-width="13" fill="none"/><path d="M-8 34L-8 -44" stroke="#e39a2b" stroke-width="7" fill="none"/>
   <path d="M-8 34C2 30 14 34 16 48" stroke="#4a260c" stroke-width="13" fill="none"/><path d="M-8 34C2 30 14 34 16 48" stroke="#e39a2b" stroke-width="7" fill="none"/>
   <path d="M-13 -46C-18 -66 2 -84 22 -80C26 -79 29 -77 31 -75C24 -72 24 -65 29 -62C23 -60 22 -53 27 -50C18 -34 -8 -30 -13 -46Z" fill="#f5b53c" stroke="#4a260c" stroke-width="4"/>
   <path d="M31 -75C24 -72 24 -65 29 -62C23 -60 22 -53 27 -50L21 -50C17 -54 18 -60 23 -63C18 -66 19 -72 25 -76Z" fill="#fff0b8"/>
   <path d="M-6 -56C-4 -66 4 -72 13 -73" stroke="#ffeaa6" stroke-width="5" fill="none"/></g>` }; }
// 10 ペザンテ: 股のすき間に浮いていた線のひびを外す(ひびは make.py が岩の面に彫る)
{ const a = S[10], i = cut(a.over, '<g fill="none" stroke="#7a2f00"'), j = a.over.indexOf('</g>', cut(a.over, '<g fill="none" stroke="#ffb638"')) + 4;
  O[10] = { ...a, over: a.over.slice(0, i) + a.over.slice(j) }; }
module.exports = O;
