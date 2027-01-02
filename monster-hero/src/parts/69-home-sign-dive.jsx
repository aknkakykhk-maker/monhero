// ---- HOME の入口の絵の中へ入り込む動き(2027-01-01 r1226-843)。見本と測った数: docs/progress/home-entry-zoom-0101/ ----
// キャラの動き(HOME_SIGN_MOVES・0.28秒)の後半から、押した入口の絵へカメラが寄っていき、絵の中を抜けて次の画面へ出る。
//   ・HOME ごと同じ倍率で寄る(ほかの入口・ふち・題字は外へ流れる)。その上に、次の画面と同じ場所の大きい絵を、ぴったり重ねて出す
//   ・キャラは手前にいるので、奥の絵より速く大きくなり、左右へ抜ける
//   ・動かすのは transform と opacity だけ。次の画面を組み立てていても止まらない。覆い終えた後も、ゆっくり寄り続ける(止まった絵で待たせない)
//   ・次の画面が出たら、上の絵を薄くして消す。次の画面は、絵が残っていても、もう触れる
const HOME_DIVE_START_MS = 120, HOME_DIVE_COVER_MS = 340, HOME_DIVE_DRIFT_MS = 1500, HOME_DIVE_LEAVE_MS = 150, HOME_DIVE_FINE = 2, HOME_DIVE_SOFT = .06;
// src … 奥の絵 / size … その大きさ / cut … 入口の小さい絵が、その絵のどこに当たるか(左・上・幅・高さ) / at … 寄っていく先
const HOME_DIVE_ART = Object.freeze({
  rhythm: { src: 'images/home-refresh/scenes/beat.webp', size: [960, 355], cut: [644, 2, 311, 352], at: [793, 200] },
  battle: { src: 'images/home-refresh/home/arena.webp', size: [640, 427], cut: [274, 52, 324, 370], at: [436, 200] },
  success: { src: 'images/home-refresh/scenes/success.webp', size: [960, 640], cut: [22, 18, 834, 606], at: [300, 300] },
  case: { src: 'images/home-refresh/home/case-dive.webp', size: [960, 640], cut: [227, 252, 595, 210], at: [490, 330] },
  card: { src: 'images/home-refresh/scenes/card.webp', size: [1024, 683], cut: [34, 102, 882, 305], at: [512, 330] },
});
// 倍率の前に付ける、見た目の変わらない奥行き。これが無いと、ブラウザが「いちばん大きくなった時の細かさ」で HOME を先に描き直し、
// 押してから動き出すまでが約0.2秒おそくなる(録画で 270ミリ秒 → 67ミリ秒)
const HOME_DIVE_KEEP = 'perspective(99999px) ';
const homeDiveArt = {}; // 読みほぐした奥の絵(指が触れた入口の1枚だけ持つ)
let homeDiveWait = { kind: '', done: Promise.resolve() }; // 読みほぐしの途中の1枚
// sign なし … 5枚とも取り寄せだけしておく / あり … その入口の1枚を読みほぐす
const readyHomeDive = (sign) => {
  if (typeof Image === 'undefined') return;
  const kinds = Object.keys(HOME_DIVE_ART);
  if (!sign) { kinds.forEach((kind) => { new Image().src = HOME_DIVE_ART[kind].src; }); return; }
  const pair = sign.querySelector('.mh-hr-sign-pair'), kind = kinds.find((k) => pair && pair.classList.contains(`mh-hr-sign-pair--${k}`));
  if (!kind) return;
  kinds.forEach((k) => { if (k !== kind) delete homeDiveArt[k]; });
  const img = homeDiveArt[kind] || new Image(); if (!homeDiveArt[kind]) { img.decoding = 'sync'; img.src = HOME_DIVE_ART[kind].src; }
  // 前に使った絵も、もう一度読みほぐす(しまわれていると、出た1コマ目が欠ける)
  homeDiveWait = { kind, done: img.decode ? img.decode().then(() => { homeDiveArt[kind] = img; }, () => { delete homeDiveArt[kind]; }) : Promise.resolve() };
};
const homeDiveReady = (kind) => !!homeDiveArt[kind];
// 返り値 … { land: 覆い終えた形へそろえる, leave: 薄くして消す, drop: すぐ片づける }。動かせない時は null
// from … キャラが動き始めた時刻(写しも HOME も、その時刻から動いていた事にしてそろえる)
const homeSignDive = (sign, kind, from = null) => {
  const art = HOME_DIVE_ART[kind], home = sign.closest('.mh-home-refresh'), app = sign.closest('.mh-app'), land = sign.querySelector('.mh-hr-sign-land'), pair = sign.querySelector('.mh-hr-sign-pair');
  if (!art || !homeDiveArt[kind] || !home || !app || !land || !pair) return null;
  const K = HOME_DIVE_FINE, total = HOME_DIVE_COVER_MS + HOME_DIVE_DRIFT_MS, moves = [], undos = [], box = document.createElement('div');
  const followers = [home, ...app.querySelectorAll('[data-assistant-life-home-faces],[data-assistant-life-home-card-up],[data-expedition-chip]')], still = () => followers.forEach((el) => { el.style.transformOrigin = ''; el.style.willChange = ''; });
  const view = app.getBoundingClientRect(), W = view.width, H = view.height;
  const at = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - view.left, y: r.top - view.top, w: r.width, h: r.height }; };
  const L = at(land), P = at(pair), small = land.querySelector('img');
  if (!W || !H || !L.w || !L.h || !small.naturalWidth) return null;
  // 入口の小さい絵は object-fit:cover・50% 40%。そこから、奥の大きい絵が重なる場所を出す
  const fit = Math.max(L.w / small.naturalWidth, L.h / small.naturalHeight), px = small.naturalWidth * fit / art.cut[2], py = small.naturalHeight * fit / art.cut[3];
  const R = { x: L.x + (L.w - small.naturalWidth * fit) * .5 - art.cut[0] * px, y: L.y + (L.h - small.naturalHeight * fit) * .4 - art.cut[1] * py, w: art.size[0] * px, h: art.size[1] * py };
  // 絵のふちは薄くぼかす(HOME の上に四角い切れ目を見せない)。ぼかした所が画面の外へ出て、画面を覆い切る倍率 S と、その時の絵の左上。寄る先(at)は画面の上寄り(次の画面の大きい絵のあたり)へ来る
  const F = HOME_DIVE_SOFT, S = Math.max(2.6, 1.05 / (1 - 2 * F) * Math.max(W / R.w, H / R.h)), hold = (v, size, full) => Math.min(-size * F, Math.max(full - size * (1 - F), v));
  const end = { x: hold(W * .5 - art.at[0] * px * S, R.w * S, W), y: hold(H * .42 - art.at[1] * py * S, R.h * S, H) };
  const eye = { x: (end.x - S * R.x) / (1 - S), y: (end.y - S * R.y) / (1 - S) };
  // 倍率の進み方(0〜1)。倍率は掛け算で増えるので、対数でならして寄る速さをそろえる。覆い終えた後は、少しずつ寄り続ける
  const ease = (u) => u * u * (3 - 2 * u), STEPS = 14, times = [];
  for (let i = 0; i <= STEPS; i++) times.push([HOME_DIVE_START_MS + (HOME_DIVE_COVER_MS - HOME_DIVE_START_MS) * i / STEPS, ease(i / STEPS)]);
  times.push([HOME_DIVE_COVER_MS + HOME_DIVE_DRIFT_MS * .3, 1.07], [total, 1.14]);
  const run = (el, frames) => { const m = el.animate(frames, { duration: total, fill: 'both' }); moves.push(m); return m; };
  // c を動かない点にして、max 倍まで寄る
  const zoom = (rect, c, max, k) => [[0, 0], ...times].map(([t, e]) => { const s = Math.pow(max, e); return { offset: t / total, easing: 'linear', transform: `${HOME_DIVE_KEEP}translate(${c.x + s * (rect.x - c.x)}px,${c.y + s * (rect.y - c.y)}px) scale(${s / k})` }; });
  const appear = (el, from, to, a = 0.01, b = 1) => run(el, [{ opacity: a, offset: 0 }, { opacity: a, offset: from / total }, { opacity: b, offset: to / total }, { opacity: b, offset: 1 }]);
  const layer = (rect, k) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;width:${rect.w * k}px;height:${rect.h * k}px;transform-origin:0 0;will-change:transform,opacity`; box.appendChild(e); return e; };
  box.dataset.homeDive = kind; box.setAttribute('aria-hidden', 'true');
  box.style.cssText = `position:fixed;left:${view.left}px;top:${view.top}px;width:${W}px;height:${H}px;overflow:hidden;z-index:2147483000;contain:strict;touch-action:none`;
  // 入口の中の写し。show = 出す人物の番号(無ければ人物なし)。写しの中でも、同じ動きを同じ時に始める
  const copy = (rect, zooming, { show = -1, back = false } = {}) => {
    const rig = layer(rect, K), stage = document.createElement('span'), cast = document.createElement('span');
    stage.className = 'mh-hr-sign-land'; cast.className = 'mh-hr-sign-pair';
    stage.style.cssText = `position:absolute;left:${(L.x - rect.x) * K}px;top:${(L.y - rect.y) * K}px;width:${L.w * K}px;height:${L.h * K}px${back ? '' : ';display:none'}`;
    cast.style.cssText = `position:absolute;left:${(P.x - rect.x) * K}px;top:${(P.y - rect.y) * K}px;width:${P.w * K}px;height:${P.h * K}px${back ? ';display:none' : ''}`;
    [...pair.querySelectorAll('img:not([data-home-sign-fx])')].forEach((img, i) => { const c = img.cloneNode(); c.decoding = 'sync'; c.style.cssText = `position:absolute;left:${img.offsetLeft * K}px;top:${img.offsetTop * K}px;width:${img.offsetWidth * K}px;height:${img.offsetHeight * K}px;object-fit:contain;object-position:50% 100%${i === show ? '' : ';display:none'}`; cast.appendChild(c); });
    rig.append(stage, cast); undos.push(playHomeSign(rig, kind, K));
    if (show > 0) cast.querySelectorAll('[data-home-sign-fx]').forEach((e) => { e.style.display = 'none'; }); // 手を振る絵・火花は1人目の側だけ
    run(rig, zooming); const on = HOME_DIVE_START_MS / total, off = HOME_DIVE_COVER_MS / total; // 人物は、覆い終える時には画面の外。広い画面で端が残っても消えるように、終わりで薄くする
    run(rig, [{ opacity: .01, offset: 0 }, { opacity: .01, offset: on - .0001 }, { opacity: 1, offset: on }, { opacity: 1, offset: off * .86 }, { opacity: back ? 1 : 0, offset: off }, { opacity: back ? 1 : 0, offset: 1 }]);
  };
  // 使い回す絵(homeDiveArt)は、片づける時に部品から外す。入れたままだと、絵 → この部品 → 動きの片づけ(clear)→ followers とつながって、前の HOME が丸ごと(部品約220個と監視)残る(2027-01-03)。
  // 片づけは2回呼ばれる事があるので、もう次の動きが使っている絵には触らない
  const freeArt = () => { const img = homeDiveArt[kind]; if (img && box.contains(img)) img.remove(); };
  try {
    document.body.appendChild(box);
    const back = layer(R, 1.6), img = homeDiveArt[kind], veil = document.createElement('div'), soft = (to) => { const g = `linear-gradient(${to},#0000,#000 ${F * 100}%,#000 ${100 - F * 100}%,#0000)`; return `display:block;width:100%;height:100%;-webkit-mask-image:${g};mask-image:${g}`; };
    img.alt = ''; img.style.cssText = soft('90deg'); veil.style.cssText = soft('0deg'); veil.appendChild(img); back.appendChild(veil);
    run(back, zoom(R, eye, S, 1.6)); appear(back, HOME_DIVE_START_MS, HOME_DIVE_START_MS + 70);
    if (kind === 'rhythm') copy(L, zoom(L, eye, S, K), { back: true });
    const people = [...pair.querySelectorAll('img:not([data-home-sign-fx])')];
    people.forEach((el, n) => {
      // 人物の置き場所は、動き始める前の枠から出す(いま傾いているかは見ない)
      const i = people.length - 1 - n, img = people[i], w = img.offsetWidth, h = img.offsetHeight, c = { x: P.x + img.offsetLeft + w / 2, y: P.y + img.offsetTop + h / 2 };
      const max = S * 1.9, wide = Math.min(w, h) * max, to = { x: i ? W + wide * .8 : -wide * .8, y: H * .6 };
      copy(P, zoom(P, { x: (to.x - max * c.x) / (1 - max), y: (to.y - max * c.y) / (1 - max) }, max, K), { show: i });
    });
    // HOME ごと寄る(HOME の外に置いてある助手の顔の印・遠征の札も一緒に)。元のキャラは、写しが出て2コマおいてから消す(どちらも居ないコマを作らない)
    followers.forEach((el) => {
      const b = at(el), own = getComputedStyle(el).transform, was = own && own !== 'none' ? ` ${own}` : '', m = was && own.startsWith('matrix(') ? own.slice(7, -1).split(',').map(Number) : [], x = eye.x - b.x + (m[4] || 0), y = eye.y - b.y + (m[5] || 0);
      el.style.transformOrigin = '0 0'; el.style.willChange = 'transform';
      run(el, [[0, 0], ...times].map(([t, e]) => { const s = Math.pow(S, e), to = `${x * (1 - s)}px`, down = `${y * (1 - s)}px`; return { offset: t / total, easing: 'linear', transform: `${HOME_DIVE_KEEP}translate(${to},${down}) scale(${s})${was}` }; }));
    });
    appear(pair, HOME_DIVE_START_MS + 34, HOME_DIVE_START_MS + 35, 1, 0);
    if (from !== null) [...moves, ...box.getAnimations({ subtree: true })].forEach((m) => { m.startTime = from; });
  } catch (error) { moves.forEach((m) => m.cancel()); box.remove(); freeArt(); still(); return null; }
  const clear = () => { moves.forEach((m) => m.cancel()); undos.forEach((u) => u && u()); box.remove(); freeArt(); };
  let landed = false;
  return {
    drop: () => { still(); clear(); },
    land: () => {
      if (landed) return; landed = true; box.style.pointerEvents = 'none'; still();
      moves.forEach((m) => { if (m.effect.target === pair || followers.includes(m.effect.target)) m.cancel(); else if (Number(m.currentTime) < HOME_DIVE_COVER_MS) m.currentTime = HOME_DIVE_COVER_MS; });
    },
    leave: () => requestAnimationFrame(() => { // 次の画面の1コマ目が描かれてから薄くする
      const out = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: HOME_DIVE_LEAVE_MS, easing: 'ease-out', fill: 'forwards' });
      out.onfinish = clear; setTimeout(clear, HOME_DIVE_LEAVE_MS + 600);
    }),
  };
};
