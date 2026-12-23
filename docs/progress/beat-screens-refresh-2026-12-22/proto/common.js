// 2案で共通に使う小さな道具(見本用)
const g = require('./gear.js');
const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
// 角を落とした板の枠だけ(真ん中は抜く)。kind は金具の板と同じ形: main=大きく落とす / normal=小さく落とす / danger=えぐる
const frame = ({ rim = ['#fff3c0', '#d9a43c', '#8a5a18', '#f4d27c'], under = '#3b2a12', w = 3, c = 9, T = 5, line = '', down = false, kind = 'normal' }) => {
  const W = 60, H = 60, y = down ? T - 1 : 0, h = H - T;
  const shape = (i, top, ht) => { const l = i, r = W - i, t = top + i, m = top + ht - i, k = c - i * 0.6;
    return kind === 'danger' ? `M${l + k} ${t}H${r - k}V${t + k * 0.55}H${r}V${m - k * 0.55}H${r - k}V${m}H${l + k}V${m - k * 0.55}H${l}V${t + k * 0.55}H${l + k}Z` : `M${l + k} ${t}H${r - k}L${r} ${t + k}V${m - k}L${r - k} ${m}H${l + k}L${l} ${m - k}V${t + k}Z`; };
  const grad = `<linearGradient id='r' x1='0' y1='0' x2='.35' y2='1'><stop offset='0' stop-color='${rim[0]}'/><stop offset='.28' stop-color='${rim[1]}'/><stop offset='.55' stop-color='${rim[2]}'/><stop offset='.72' stop-color='${rim[3]}'/><stop offset='1' stop-color='${rim[2]}'/></linearGradient>`;
  const ring = (a, b) => `${shape(a, y, h)}${shape(b, y, h)}`;
  return uri(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><defs>${grad}</defs>${T ? `<path fill-rule='evenodd' d='${shape(0, T, h)}${shape(w - 0.5, y, h)}' fill='${under}'/>` : ''}<path fill-rule='evenodd' d='${ring(0, w)}' fill='url(#r)'/><path d='${shape(w + 0.6, y, h)}' fill='none' stroke='#05030c' stroke-opacity='.6' stroke-width='1.2'/>${line ? `<path d='${shape(w + 3.2, y, h)}' fill='none' stroke='${line}' stroke-width='1'/>` : ''}</svg>`);
};
const cut = (c, T = 0) => `polygon(${c}px 0,calc(100% - ${c}px) 0,100% ${c}px,100% calc(100% - ${c}px),calc(100% - ${c}px) 100%,${c}px 100%,0 calc(100% - ${c}px),0 ${c}px)`;
module.exports = { ...g, uri, frame, cut };
