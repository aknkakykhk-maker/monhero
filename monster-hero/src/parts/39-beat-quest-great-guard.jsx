// ビートクエスト: 敵の番で、よく防げた時(金色のシールド)に出す「GREAT GUARD!」の字(社長 r1226-366「金色の時に字を足す」)。
//   出す時: 金色のシールドの時だけ(beatQuestFoeGuardLv が 2)。水色・割れる時・壁を張っていない時は出さない。
//   大技を受け止めた時は「受け止めた！」が出るので、そちらだけにする。その一撃で味方が倒れた時も出さない。
//   見た目だけ。防いだ割合・ダメージの計算には触れない。金色のシールドは舞台(39-beat-quest-bout.jsx)が描く。技の演出「なし」の時は、結果の札(39-beat-quest-aura.jsx)に1行で出す
const beatQuestGreatGuardOn = (b, last) => !!last && last.k === 'foe' && beatQuestFoeGuardLv(last) === 2 && !(last.quirk || []).includes('brace') && !b.over && !beatQuestLifeRows(b, last).some((r) => r.on && r.to <= 0);
// 出方は「CRITICAL!」と同じ: 大きく出て、少し縮んで止まる
const BEAT_QUEST_GREAT_GUARD_POP = (z) => [{ opacity: 0, scale: String(z) }, { opacity: 1, scale: '.92', offset: 0.5 }, { opacity: 1, scale: '1' }];
// 置き場所: ダメージの数字のすぐ上がいちばん(「CRITICAL!」と同じ並び)。ライフの板より下へは行かない。出ている間の体と顔・ダメージの数字・ライフの板・技の札をよける所を選ぶ。1行で入らない時は2行、それでも狭ければ字を縮める
//   seats … 出ている間の2体の場所(BEAT_QUEST_BOUT の seatAt)/ mates … 一緒に受ける子 [足もとの横, 縦, 背の高さ]・base … 狙われた子の同じ3つ(どちらも画面が寄る前)/ face … z(場所)から顔の [横, 縦, 半径] を返す関数
const beatQuestGreatGuardPut = ({ root, el, num, text, seats, mates, base, faceMe, faceTo }) => {
  if (!el || !seats.length) return false;
  const O = beatQuestCoachRectOf(root), W = root.offsetWidth, H = root.offsetHeight, at = (n) => { const r = beatQuestCoachRectOf(n); return [r.left - O.left, r.top - O.top, r.left - O.left + r.width, r.top - O.top + r.height]; };
  const keep0 = num && num.textContent; if (num) num.textContent = text; // 出ている時の数字の幅で測る
  const hard = [...root.querySelectorAll('.band,.ui .foe>.hp,.ui .bqp-foe-nm,[data-beat-quest-life]'), ...(num ? [num] : [])].map(at).filter((r) => r[2] > r[0]).map((r) => [r[0] - 5, r[1] - 5, r[2] + 5, r[3] + 5]); if (num) num.textContent = keep0;
  const face = [], body = []; seats.forEach((z) => { for (const [s, f] of [[z.to, faceTo], [z.me, faceMe]]) { face.push(f(s)); body.push([s.x - s.w * 0.46, s.y - s.h, s.x + s.w * 0.46, s.y]); } });
  if (base) for (const z of seats) { const k = z.home.h / base[2]; for (const [x0, y0, h0] of mates) { const x = z.home.x + (x0 - base[0]) * k, y = z.home.y + (y0 - base[1]) * k, h = h0 * k; face.push([x, y - h * 0.68, h * 0.34]); body.push([x - h * 0.42, y - h * 1.04, x + h * 0.42, y]); } } // 画面の寄りに合わせた場所
  const pl = [...root.querySelectorAll('[data-beat-quest-life]')].map(at), floor = pl.length ? Math.min(...pl.map((r) => r[1])) : H, n9 = num ? hard[hard.length - 1] : null, home = seats[0].home, [tx, ty, nh] = n9 && n9[2] - n9[0] > 12 ? [(n9[0] + n9[2]) / 2, (n9[1] + n9[3]) / 2, (n9[3] - n9[1]) / 2] : [home.x, home.y - home.h, 0], over = (x, y, w, h, r) => Math.max(0, Math.min(x + w / 2, r[2]) - Math.max(x - w / 2, r[0])) * Math.max(0, Math.min(y + h / 2, r[3]) - Math.max(y - h / 2, r[1])) / (w * h);
  let best = null, low = 1e9;
  for (const two of [false, true]) {
    el.classList.toggle('two', two); const w0 = el.offsetWidth, h0 = el.offsetHeight; if (!w0) continue;
    for (const k of [1, 0.88, 0.76, 0.64]) {
      const w = w0 * k + 8, h = h0 * k + w0 * k * 0.06 + 6; /* 斜めと、ふちの分 */ if (w > W - 8) continue;
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 36; j++) {
        const x = w / 2 + 4 + (W - w - 8) * i / 24, y = h / 2 + 4 + (H - h - 8) * j / 36; let c = Math.hypot(x - tx, y - (ty - nh - h / 2)) / Math.max(W, H) * 1.2 + (y + h / 2 > floor ? 3 : 0) + (1 - k) * 0.8 + (two ? 0.05 : 0);
        for (const r of hard) { const v = over(x, y, w, h, r); if (v > 0) c += 8 + v * 8; }
        for (const f of face) { const v = over(x, y, w, h, [f[0] - f[2], f[1] - f[2], f[0] + f[2], f[1] + f[2]]); if (v > 0) c += (1 + v * 6) * 4 / seats.length; }
        for (const r of body) c += over(x, y, w, h, r) * 14 / seats.length;
        if (c < low) { low = c; best = [x, y, k, two]; }
      }
    }
  }
  if (!best) return false; el.classList.toggle('two', best[3]);
  root.style.setProperty('--gg-x', `${Math.round(best[0])}px`); root.style.setProperty('--gg-y', `${Math.round(best[1])}px`); root.style.setProperty('--gg-k', String(best[2])); return true;
};
const BEAT_QUEST_GREAT_GUARD_CSS = `
.mhqs .great-guard{position:absolute;z-index:6;left:var(--gg-x,50%);top:var(--gg-y,30%);opacity:0;transform:translate(-50%,-50%) rotate(-4deg) scale(var(--gg-k,1));font:italic 900 min(10.5cqw,42px)/1.02 'Arial Black',sans-serif;letter-spacing:.01em;text-align:center;white-space:nowrap;pointer-events:none;color:#ffd84a;-webkit-text-stroke:7px #5b2f00;paint-order:stroke;text-shadow:0 3px 0 #2c1500,0 5px 8px #000a}
.mhqs .great-guard b{display:inline-block;font-weight:900}.mhqs .great-guard b:first-child{color:#fff3bd;margin-right:.28em}
.mhqs .great-guard.two b{display:block;margin:0}
@container (orientation:landscape){.mhqs .great-guard{font-size:min(6cqw,10.5cqh);-webkit-text-stroke-width:6px}}
`;
