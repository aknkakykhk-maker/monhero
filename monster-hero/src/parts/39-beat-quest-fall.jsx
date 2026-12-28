// ビートクエスト: 敵の技で、仲間のライフが 0 になった時に「倒れた」と分かるようにする(初めての人の通し N32)
//   技が当たり終わる → その場でひざから崩れて横たわる(体は暗くなる・小さい土けむり)→「モッチーは倒れた」→ 場面が閉じる。戦いの画面でも、横たわったまま残る
//   見た目と音だけ。減る量・番の進み・勝ち負けには触れない
// 時刻は、崩れ始めてからの ms。land … 地面に付く・say … 字が出る・len … 場面を延ばす長さ
const BEAT_QUEST_FALL_T = Object.freeze({ full: { rate: 1, land: 430, say: 500, len: 1450 }, short: { rate: 1.7, land: 253, say: 280, len: 700 } });
// この番で倒れた子。いなければ null。返す物 { who 隊の番号の並び, all 全員倒れているか, …時刻 }
const beatQuestFallPlan = (b, last) => {
  if (!b || !last || last.k !== 'foe' || !Array.isArray(last.h0) || !Array.isArray(last.h1)) return null;
  const who = b.members.map((_, i) => i).filter((i) => last.h0[i] > 0 && last.h1[i] <= 0); if (!who.length) return null;
  return { who, all: last.h1.every((v) => !(v > 0)), ...BEAT_QUEST_FALL_T[beatQuestFxLen() === 'short' || (b.run && b.run.lap) ? 'short' : 'full'] };
};
const beatQuestFallText = (b, plan) => (plan.all && b.members.length > 1 ? '全員 倒れた' : `${plan.who.map((i) => b.members[i].name || beatQuestMonName(b.members[i].sp)).join('・')}は倒れた`);
// 舞台(56-monsuc-boutfx-stage.jsx の opt.tip)へ渡す姿勢。p = いまの姿勢・q = 崩れ始めてからの ms・h = 体の高さ・x = 立っている所。後ろ(左)へ横たわる
const beatQuestFallPose = (p, q, h, x) => {
  if (!(q > 0)) return p; const n = (v, d) => (Number.isFinite(v) ? v : d), k = msxHop(q, 0, 200), u = msxI3(msxPr(q, 150, 280)), room = Math.max(0, h * 0.52 + 6 - x) /* 左の端で切れない分だけ右へ */, side = (h * 0.42 + room) * u;
  return { ...p, x: n(p.x, 0) * (1 - u) + side, tip: h * 0.42 * u, y: n(p.y, 0) * (1 - u) - msxHop(q, 430, 170) * h * 0.07 - msxHop(q, 600, 110) * h * 0.025 - h * 0.22 * u /* 横になった体の下半分が、地面と札にもぐらない高さ */, r: n(p.r, 0) * (1 - u) - 1.42 * u, spin: n(p.spin, 0) * (1 - u), sx: (1 + (n(p.sx, 1) - 1) * (1 - u)) * (1 + 0.06 * k), sy: (1 + (n(p.sy, 1) - 1) * (1 - u)) * (1 - 0.12 * k), dim: 0.45 * msxPr(q, 430, 320), land: q - 430 };
};
// 字と音。at … 崩れ始める時刻(場面の始めから)・spot … [横たわる体のまん中 x, 足の高さ y, 体の高さ h, 立っている仲間の頭の高さ](無ければ CSS の場所)。返す物 = 止める関数
const beatQuestFallPlay = (root, plan, { at, spot = null, muted = () => false }) => {
  const el = root && root.querySelector('[data-beat-quest-fell]'); if (!el) return () => {}; const anims = [], W = root.offsetWidth, w = el.offsetWidth, h = el.offsetHeight, still = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  if (spot && W) { const [x, y, z, head] = spot; /* head = 立っている仲間の頭の上の端。字をかけない */ Object.assign(el.style, { left: `${Math.round(Math.max(8, Math.min(W - w - 8, x - w / 2)))}px`, top: `${Math.round(Math.max(8, Math.min(y - z * 0.78, head - 4) - h))}px`, bottom: 'auto', translate: 'none' }); }
  if (el.animate) anims.push(el.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'translateY(3px)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 260, delay: at + plan.say, fill: 'both', easing: 'ease-out' }));
  const num = root.querySelector('.party .num'); if (num && num.animate) anims.push(num.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: at, fill: 'forwards', easing: 'ease-in' })); // 倒れる間は、数字を下げて絵を見せる
  anims.forEach((a) => { a.bqOwn = true; });
  const t = setTimeout(() => { if (!muted() && typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile(beatQuestSeFile('low-1'), { db: -5 + BEAT_QUEST_SE.master, now: true, rate: 0.84 }); }, at + plan.land);
  return () => { clearTimeout(t); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* もう終わった動き */ } }); };
};
const BEAT_QUEST_FALL_CSS = `
.mhqs .bqf-fell{position:absolute;z-index:6;left:50%;bottom:36%;translate:-50% 0;margin:0;max-width:92cqw;opacity:0;pointer-events:none;text-align:center;font:900 24px/1.25 var(--bq-serif);color:#fff;-webkit-text-stroke:5px #3d0f0c;paint-order:stroke;white-space:nowrap}
@container (max-width:360px){.mhqs .bqf-fell{font-size:20px}}
.mhqs .bqh .pl.dead,.mhqs .bqh .pl.dead.done:not(.up){background:#9a8b78;border-color:#4d2018}
.bqp-allies .f img.down{animation:none!important;opacity:.8!important;filter:grayscale(.55) brightness(.6)!important;transform:rotate(-82deg)!important;transform-origin:50% 82%!important}
.bqp-allies .p1 img.down{transform:translateX(16%) rotate(-82deg)!important}
`;
