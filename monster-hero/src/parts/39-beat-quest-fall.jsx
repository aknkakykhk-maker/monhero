// ビートクエスト: 敵の技で、仲間のライフが 0 になった時に「倒れた」と分かるようにする(初めての人の通し N32)
//   見え方は社長の決め r1226-405「光と音符になって消える」: 技が当たり終わる → がくっと傾いて少し沈む → 体が武器ごと光になり、小さな玉へ集まる → はじけて音符になる →「モッチーは倒れた」
//   敵を倒した時(39-beat-quest-vanish.jsx)と同じ描き方。体は透かさない・つぶさない(同じ形の光で塗ってから、同じ割合で小さくする)。戦いの画面でも、その場所には出ない
//   見た目と音だけ。減る量・番の進み・勝ち負けには触れない
// 時刻は、傾き始めてからの ms。tilt … がくっと傾く長さ・go … 光になり始め・fade … 消える長さ・say … 字が出る・len … 場面を延ばす長さ・n … 粒の数・gap … 何体も倒れた時に、奥の子から1体ずつ遅らせる長さ(同時に光ると、ひとかたまりに見える)
const BEAT_QUEST_FALL_T = Object.freeze({ full: { tilt: 240, go: 340, fade: 700, say: 750, len: 1450, n: 32, gap: 170 }, short: { tilt: 130, go: 150, fade: 330, say: 335, len: 700, n: 20, gap: 60 } });
// この番で倒れた子。いなければ null。返す物 { who 隊の番号の並び, all 全員倒れているか, …時刻 }
const beatQuestFallPlan = (b, last) => {
  if (!b || !last || last.k !== 'foe' || !Array.isArray(last.h0) || !Array.isArray(last.h1)) return null;
  const who = b.members.map((_, i) => i).filter((i) => last.h0[i] > 0 && last.h1[i] <= 0); if (!who.length) return null;
  const brief = beatQuestFxLen() === 'short' || !!(b.run && b.run.lap), T = BEAT_QUEST_FALL_T[brief ? 'short' : 'full'], wait = (who.length - 1) * T.gap; return { who, all: last.h1.every((v) => !(v > 0)), ...T, wait, say: T.say + wait, len: T.len + (brief ? 0 : wait) /* 短い時は、場面の長さを変えない */ };
};
const beatQuestFallText = (b, plan) => (plan.all && b.members.length > 1 ? '全員 倒れた' : `${plan.who.map((i) => b.members[i].name || beatQuestMonName(b.members[i].sp)).join('・')}は倒れた`);
const BEAT_QUEST_FALL_INK = Object.freeze(['!#fffae6', '!#cfeaff', '!#ecd6ff']); // 光の色(1体目から。重なって立っていても、体の形が分かれて見える)
const BEAT_QUEST_FALL_UP = 0.14, BEAT_QUEST_FALL_LEAN = 0.26; // 光の玉が浮く高さ(体の高さを1)・傾き
// 舞台(56-monsuc-boutfx-stage.jsx の opt.tip)へ渡す姿勢。p = いまの姿勢・q = 傾き始めてからの ms・h = 体の高さ・T = beatQuestFallPlan・no = 何体目か。体と武器は1つの姿勢で動く
const beatQuestFallPose = (p, q0, h, T, no = 0) => {
  const q = q0 - no * T.gap; if (!(q > 0)) return p; const n = (v, d) => (Number.isFinite(v) ? v : d), u = msxEz(msxPr(q, 0, T.tilt)), b = msxBk(msxPr(q, 0, T.tilt)), v = (q - T.go) / T.fade, k = 1 - msxEz(msxPr(v, 0.22, 0.24)), up = msxEz(msxPr(v, 0.3, 0.28)) * BEAT_QUEST_FALL_UP * h, r = n(p.r, 0) * (1 - u) - BEAT_QUEST_FALL_LEAN * b, away = (1 - k) * h / 2, z = Math.max(0.001, k), one = (s) => (1 + (n(s, 1) - 1) * (1 - u)) * z;
  return { ...p, x: n(p.x, 0) * (1 - u) + Math.sin(r) * away, y: n(p.y, 0) * (1 - u) + h * 0.045 * b * k - Math.cos(r) * away - up, r, spin: n(p.spin, 0) * (1 - u), sx: one(p.sx), sy: one(p.sy), ink: BEAT_QUEST_FALL_INK[no % 3], lit: v >= 0 ? 1 : 0 /* 塗りかけは体が透けて見えるので、一瞬で光に変わる */, a: k > 0.02 ? n(p.a, 1) : 0, sh: k };
};
// 手前の子(A0)が、倒れる順を待つ間と、倒れずに立っている間の姿勢。技の受け方の動きは場面の長さの分しか無く、延ばした間に続きを出すと体が回るので、立ち姿へ戻して息だけさせる
const beatQuestFallRest = (p, q) => {
  if (!(q > 0)) return p; const n = (v, d) => (Number.isFinite(v) ? v : d), k = 1 - msxEz(msxPr(q, 0, 120)), s = 0.01 * (1 - k) * Math.sin(q / 330), turn = (v) => { const a = n(v, 0) % (Math.PI * 2); return (a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a) * k; };
  return { ...p, x: n(p.x, 0) * k, y: n(p.y, 0) * k, r: turn(p.r), spin: turn(p.spin), sx: 1 + (n(p.sx, 1) - 1) * k - s * 0.5, sy: 1 + (n(p.sy, 1) - 1) * k + s, a: 1 };
};
// 字を置く所。w・h … 字の幅と高さ・to … 出したい所(倒れた子のまん中)・bad … よける所 [左, 上, 右, 下, 重さ]・box … 置いてよい枠 [左, 上, 右, 下]。返す物 = 字のまん中
const beatQuestFallSpot = ({ w, h, to, bad, box }) => {
  let best = null, low = Infinity; const xs = Math.max(0, box[2] - box[0] - w), ys = Math.max(0, box[3] - box[1] - h);
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 40; j++) { const x = box[0] + w / 2 + xs * i / 24, y = box[1] + h / 2 + ys * j / 40; let c = Math.hypot(x - to[0], (y - to[1]) * 1.3) / 400; for (const [l, t, r, d, k] of bad) { const a = Math.min(x + w / 2, r) - Math.max(x - w / 2, l), e = Math.min(y + h / 2, d) - Math.max(y - h / 2, t); if (a > 0 && e > 0) c += k * (0.3 + a * e / (w * h)); } if (c < low) { low = c; best = [x, y]; } }
  return best;
};
const BEAT_QUEST_FALL_SE = Object.freeze({ full: [[0, 'xmas-love-shimmer', -8, 1], [60, 'bit-note', -4, 1.26], [240, 'bit-note', -4, 1.12], [440, 'bit-note', -4, 0.94]], short: [[0, 'bit-note', -5, 1.12], [110, 'bit-note', -5, 0.94]] }); // 敵を倒した時と同じ音を、下がる順に
// 光・字・音。at … 傾き始める時刻(場面の始めから)・seats(ms) … その時刻の { down 倒れた子(no = 何体目), up 立っている子(足もと x・y と高さ h), foe, face 敵の体と顔 }。舞台が無い時は null(字は CSS の場所)。返す物 = 止める関数
const beatQuestFallPlay = (root, plan, { at, seats = null, muted = () => false }) => {
  const el = root && root.querySelector('[data-beat-quest-fell]'); if (!el) return () => {}; const T0 = performance.now(), anims = [], timers = [], held = [], W = root.offsetWidth, H = root.offsetHeight, still = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })(); let dead = false, id = 0, cv = null;
  const later = (ms, f) => timers.push(setTimeout(f, Math.max(0, ms))), side = Math.max(16, ...beatQuestGuideSides().map((v) => (Number(v) || 0) + 12)); let w = el.offsetWidth + 6 /* ふちの線の分 */; if (w > W - side * 2) { el.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(el).fontSize) * (W - side * 2) / w)}px`; w = el.offsetWidth + 6; }
  const z0 = seats && W ? seats(at + plan.say) : null;
  if (z0 && z0.down.length) {
    const O = beatQuestCoachRectOf(root), h = el.offsetHeight, bad = [...root.querySelectorAll('.band,.ui .foe>.hp,.ui .bqp-foe-nm,[data-beat-quest-life]')].map((e) => { const r = beatQuestCoachRectOf(e); return [r.left - O.left - 6, r.top - O.top - 6, r.left - O.left + r.width + 6, r.top - O.top + r.height + 6, 9]; }).filter((r) => r[2] - r[0] > 12), mid = (k) => z0.down.reduce((v, z) => v + k(z), 0) / z0.down.length, [fx, fy, fr] = z0.face;
    for (const z of z0.up) bad.push([z.x - z.h * 0.34, z.y - z.h - 4, z.x + z.h * 0.34, z.y - z.h * 0.42, 9], [z.x - z.h * 0.3, z.y - z.h * 0.42, z.x + z.h * 0.3, z.y, 0.7]); // 立っている仲間: 顔はよける・足もとはなるべく
    bad.push([fx - fr * 1.2, fy - fr * 1.2, fx + fr * 1.2, fy + fr * 1.2, 9], [z0.foe.x - z0.foe.w * 0.4, z0.foe.y - z0.foe.h, z0.foe.x + z0.foe.w * 0.4, z0.foe.y, 0.7], W > H ? [0, H - 62, side + 120, H, 9] : [W / 2 - 66, H - 62, W / 2 + 66, H, 9] /* 「案内をやめる」のボタンの所 */);
    const p = beatQuestFallSpot({ w, h, to: [mid((z) => z.x), mid((z) => z.y - z.h * (0.5 + BEAT_QUEST_FALL_UP))], bad, box: [side, 12, W - side, H - 12] }); Object.assign(el.style, { left: `${Math.round(p[0])}px`, top: `${Math.round(p[1] - h / 2)}px`, bottom: 'auto', translate: '-50% 0' });
  }
  if (el.animate) anims.push(el.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.7, easing: 'ease-out' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: at + plan.say, fill: 'both', easing: 'ease-out' }));
  const num = root.querySelector('.party .num'); if (num && num.animate) anims.push(num.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: at, fill: 'forwards', easing: 'ease-in' })); // 倒れる間は、数字を下げて絵を見せる
  anims.forEach((a) => { a.bqOwn = true; });
  // 光の輪・玉・音符。体そのものは舞台が描く(beatQuestFallPose)。面は1枚で、終わったら手放す
  const host = root.querySelector('.bqx-host'), from = at + plan.go, free = () => { if (cv) { cv.remove(); cv.width = cv.height = 1; cv = null; } }, rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  if (z0 && host) later(from - 60, () => {
    if (dead) return; const q = Math.min(2, window.devicePixelRatio || 1, 1100 / Math.max(W, H)), s = Math.max(0.6, Math.min(1.3, Math.min(W, H) / 390)) * 0.85; cv = document.createElement('canvas'); cv.width = Math.round(W * q); cv.height = Math.round(H * q); cv.setAttribute('data-beat-quest-fall', ''); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none'; host.appendChild(cv); const g = cv.getContext('2d');
    const draw = () => { id = 0; if (dead || !cv) return; const now = performance.now() - T0, p = (now - from) / plan.fade, last = plan.wait / plan.fade; if (p >= 1.02 + last) { free(); return; } const z = p >= 0 ? seats(now) : null; if (z) { g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); for (const d of z.down) { const b = d.h * 0.62, p1 = p - d.no * plan.gap / plan.fade; if (p1 < 0 || p1 >= 1) continue; g.save(); g.translate(d.x - Math.sin(BEAT_QUEST_FALL_LEAN) * d.h / 2 - b / 2, d.y - Math.cos(BEAT_QUEST_FALL_LEAN) * d.h / 2 - b / 2); beatQuestVanishDraw(g, { w: b, h: b }, p1, plan.n, s, rnd, { x: b / 2, y: b / 2 - d.h * BEAT_QUEST_FALL_UP, rx: d.h * 0.36, ry: d.h * 0.36 }); g.restore(); } } id = requestAnimationFrame(draw); }; id = requestAnimationFrame(draw);
  });
  if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
    later(at + 40, () => { if (!muted()) Audio_.fgPlaySeFile(beatQuestSeFile('low-1'), { db: -5 + BEAT_QUEST_SE.master, now: true, rate: 0.84 }); });
    for (const [ms, n, db, rate] of BEAT_QUEST_FALL_SE[plan.len > 1000 ? 'full' : 'short']) later(from + ms, () => { if (muted()) return; Promise.resolve(Audio_.fgPlaySeFile(beatQuestVanishFile(n), { db: db + BEAT_QUEST_SE.master, now: true, ...(rate !== 1 ? { rate } : {}) })).then((h) => { if (!h || !/shimmer/.test(n)) return; if (dead) h.stop(0.05); else { held.push(h); later(from + plan.wait + plan.fade - (performance.now() - T0), () => { try { h.stop(0.45); } catch (e) { /* もう終わった音 */ } }); } }).catch(() => {}); });
  }
  return () => { dead = true; if (id) cancelAnimationFrame(id); timers.forEach(clearTimeout); held.forEach((h) => { try { h.stop(0.2); } catch (e) { /* もう終わった音 */ } }); free(); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* もう終わった動き */ } }); };
};
const BEAT_QUEST_FALL_CSS = `
.mhqs .bqf-fell{position:absolute;z-index:6;left:50%;bottom:36%;translate:-50% 0;margin:0;opacity:0;pointer-events:none;text-align:center;font:900 24px/1.25 var(--bq-serif);color:#fff;-webkit-text-stroke:5px #3d0f0c;paint-order:stroke;white-space:nowrap}
@container (max-width:360px){.mhqs .bqf-fell{font-size:20px}}
.mhqs .bqh .pl.dead,.mhqs .bqh .pl.dead.done:not(.up){background:#9a8b78;border-color:#4d2018}
.bqp-allies .f.gone{visibility:hidden}
`;
