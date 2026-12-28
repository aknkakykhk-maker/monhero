// ビートクエスト: 敵の番で、よく防げた時(金色のシールド)に出す「GREAT GUARD!」の字(社長 r1226-366「金色の時に字を足す」)。
//   出す時: 金色のシールドの時だけ(beatQuestFoeGuardLv が 2)。水色・割れる時・壁を張っていない時は出さない。
//   大技を受け止めた時は「受け止めた！」が出るので、そちらだけにする。その一撃で味方が倒れた時も出さない。
//   見た目だけ。防いだ割合・ダメージの計算には触れない。金色のシールドは舞台(39-beat-quest-bout.jsx)が描く。技の演出「なし」の時は、結果の札(39-beat-quest-aura.jsx)に1行で出す
const beatQuestGreatGuardOn = (b, last) => !!last && last.k === 'foe' && beatQuestFoeGuardLv(last) === 2 && !(last.quirk || []).includes('brace') && !b.over && !beatQuestLifeRows(b, last).some((r) => r.on && r.to <= 0);
// 出方は「CRITICAL!」と同じ: 大きく出て、少し縮んで止まる
const BEAT_QUEST_GREAT_GUARD_POP = (z) => [{ opacity: 0, scale: String(z) }, { opacity: 1, scale: '.92', offset: 0.5 }, { opacity: 1, scale: '1' }];
// 置き場所: ダメージの数字のすぐ上がいちばん(「CRITICAL!」と同じ並び)。ライフの板より下へは行かない。出ている間の体と顔・ダメージの数字・ライフの板・技の札をよける所を選ぶ。1行で入らない時は2行、それでも狭ければ字を縮める
// 画面から測る所は、数字の字を入れて測る beatQuestPopFit の中で1回だけ呼ぶ(測るたびに画面を並べ直すので、増やすと演出の始まりが止まる)。2行の形の大きさは、1行の形から出す
const beatQuestGreatGuardRead = (root, el, num) => {
  const O = beatQuestCoachRectOf(root), at = (n) => { const r = beatQuestCoachRectOf(n); return [r.left - O.left, r.top - O.top, r.left - O.left + r.width, r.top - O.top + r.height]; }, all = (q) => [...root.querySelectorAll(q)].map(at).filter((r) => r[2] > r[0]), w = el.offsetWidth, h = el.offsetHeight;
  return { W: root.offsetWidth, H: root.offsetHeight, size: [[w, h], [Math.max(...[...el.children].map((b) => b.offsetWidth)), h * 2]], bars: all('.band,.ui .foe>.hp,.ui .bqp-foe-nm'), life: all('[data-beat-quest-life]'), num: num ? at(num) : null };
};
//   read … beatQuestGreatGuardRead の結果 / numAt … 数字の場所を決め直した技の [横, 縦](画面を1とした割合)(数字のふくらみは、この字が出る時にはもう縮んでいるので見込まない)
//   seats … 出ている間の2体の場所(BEAT_QUEST_BOUT の seatAt)/ mates … 一緒に受ける子 [足もとの横, 縦, 背の高さ]・base … 狙われた子の同じ3つ(どちらも画面が寄る前)/ face … z(場所)から顔の [横, 縦, 半径] を返す関数
const beatQuestGreatGuardPut = ({ el, read, numAt = null, seats, mates, base, faceMe, faceTo }) => {
  if (!el || !read || !read.size[0][0] || !seats.length) return false;
  const { W, H, size, bars, life } = read, wide = (r) => [r[0] - 5, r[1] - 5, r[2] + 5, r[3] + 5]; let n9 = null;
  if (read.num) { const r = read.num, w = (r[2] - r[0]) / 2, h = (r[3] - r[1]) / 2, x = numAt ? W * numAt[0] : (r[0] + r[2]) / 2, y = numAt ? H * numAt[1] : (r[1] + r[3]) / 2; if (w > 0) n9 = wide([x - w, y - h, x + w, y + h]); }
  const hard = [...[...bars, ...life].map(wide), ...(n9 ? [n9] : [])];
  const face = [], body = []; seats.forEach((z) => { for (const [s, f] of [[z.to, faceTo], [z.me, faceMe]]) { face.push(f(s)); body.push([s.x - s.w * 0.46, s.y - s.h, s.x + s.w * 0.46, s.y]); } });
  if (base) for (const z of seats) { const k = z.home.h / base[2]; for (const [x0, y0, h0] of mates) { const x = z.home.x + (x0 - base[0]) * k, y = z.home.y + (y0 - base[1]) * k, h = h0 * k; face.push([x, y - h * 0.68, h * 0.34]); body.push([x - h * 0.42, y - h * 1.04, x + h * 0.42, y]); } } // 画面の寄りに合わせた場所
  const floor = life.length ? Math.min(...life.map((r) => r[1])) : H, home = seats[0].home, [tx, ty, nh] = n9 && n9[2] - n9[0] > 12 ? [(n9[0] + n9[2]) / 2, (n9[1] + n9[3]) / 2, (n9[3] - n9[1]) / 2] : [home.x, home.y - home.h, 0], over = (x, y, w, h, r) => Math.max(0, Math.min(x + w / 2, r[2]) - Math.max(x - w / 2, r[0])) * Math.max(0, Math.min(y + h / 2, r[3]) - Math.max(y - h / 2, r[1])) / (w * h);
  // 演出の始まりに1回だけ計算するので、軽くする: 目当てに近い点から順に見て、もう良い所より悪くなった点は、途中でやめる(選ぶ場所は、全部の点を最後まで計算した時と同じ)
  const n = seats.length, faces = face.map((f) => [f[0] - f[2], f[1] - f[2], f[0] + f[2], f[1] + f[2]]), far = Math.max(W, H), costAt = (x, y, w, h, c, low) => {
    for (const r of hard) { const v = over(x, y, w, h, r); if (v > 0) { c += 8 + v * 8; if (c >= low) return c; } }
    for (const r of faces) { const v = over(x, y, w, h, r); if (v > 0) { c += (1 + v * 6) * 4 / n; if (c >= low) return c; } }
    for (const r of body) { c += over(x, y, w, h, r) * 14 / n; if (c >= low) return c; }
    return c;
  };
  let best = null, low = 1e9;
  for (const two of [false, true]) {
    const [w0, h0] = size[two ? 1 : 0];
    for (const k of [1, 0.88, 0.76, 0.64]) {
      const w = w0 * k + 8, h = h0 * k + w0 * k * 0.06 + 6, more = (1 - k) * 0.8 + (two ? 0.05 : 0); /* 斜めと、ふちの分 */ if (w > W - 8 || more >= low) continue;
      const P = [];
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 36; j++) { const x = w / 2 + 4 + (W - w - 8) * i / 24, y = h / 2 + 4 + (H - h - 8) * j / 36, c = Math.hypot(x - tx, y - (ty - nh - h / 2)) / far * 1.2 + (y + h / 2 > floor ? 3 : 0) + more; if (c < low) P.push([c, x, y]); }
      P.sort((a, b) => a[0] - b[0]);
      for (const [c0, x, y] of P) { if (c0 >= low) break; const c = costAt(x, y, w, h, c0, low); if (c < low) { low = c; best = [x, y, k, two]; } }
    }
  }
  if (!best) return false; el.classList.toggle('two', best[3]);
  el.style.setProperty('--gg-x', `${Math.round(best[0])}px`); el.style.setProperty('--gg-y', `${Math.round(best[1])}px`); el.style.setProperty('--gg-k', String(best[2])); return true;
};
const BEAT_QUEST_GREAT_GUARD_CSS = `
.mhqs .great-guard{position:absolute;z-index:6;left:var(--gg-x,50%);top:var(--gg-y,30%);opacity:0;transform:translate(-50%,-50%) rotate(-4deg) scale(var(--gg-k,1));font:italic 900 min(10.5cqw,42px)/1.02 'Arial Black',sans-serif;letter-spacing:.01em;text-align:center;white-space:nowrap;pointer-events:none;color:#ffd84a;-webkit-text-stroke:7px #5b2f00;paint-order:stroke;text-shadow:0 3px 0 #2c1500,0 5px 8px #000a}
.mhqs .great-guard b{display:inline-block;font-weight:900}.mhqs .great-guard b:first-child{color:#fff3bd;margin-right:.28em}
.mhqs .great-guard.two b{display:block;margin:0}
@container (orientation:landscape){.mhqs .great-guard{font-size:min(6cqw,10.5cqh);-webkit-text-stroke-width:6px}}
`;
