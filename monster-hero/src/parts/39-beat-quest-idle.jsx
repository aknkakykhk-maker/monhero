// ── ビートクエストの、じっと立つ姿の待機の動き(社長 r1226-850「立ち絵が止まってるから少し待機モーションほしいね」) ──
// 出す所は BeatQuestAnchoredBodyImage(39-beat-quest-body-place.jsx)の1か所だけ。見せるだけで、保存・戦いの計算には触らない
//   A 息 … 足もとを止めて、体・武器・装備を1枚のまま、ごく少し伸び縮みさせる(離れる物も、割れる所も無い)
//   B 揺れ … 絵を焼く時に1度だけ、尻尾・耳・羽・花と、体の後ろのマントを別の絵に切り分けておき、付け根を軸に少しだけ揺らす。息は体と同じ拍で一緒に動く
// 動かすのは transform だけ(Web Animations)。芯の置き場と大きさは translate・scale の個別の指定なので、ぶつからない
// 止める時: 画面の外・上に窓が重なった時・画面を閉じている時・端末の「動きを減らす」・設定の「待機中の動き」が止める・場面の側に動きがある絵(戦い・跳ねる所)
const BEAT_QUEST_STAND_IDLE = 'B'; // '' 止める / 'A' 息だけ / 'B' 息と揺れ
const beatQuestIdleMode = () => (typeof window !== 'undefined' && typeof window.__mhBqIdle === 'string' ? window.__mhBqIdle : BEAT_QUEST_STAND_IDLE);
// 息の形。[1回の長さ ms, 吸いきる所(0〜1), 横の伸び, 縦の伸び, 体の傾き(度)]。種族の性格は本編の待機(MONSTER_IDLE_RIGS の body)と同じ分け方
const BEAT_QUEST_IDLE_BREATH = Object.freeze({
  breathe: [3400, 0.42, 1.006, 1.018, 0], heavy: [4600, 0.46, 1.005, 1.011, 0], jelly: [2900, 0.4, 0.992, 1.024, 0], hop: [2500, 0.36, 0.994, 1.021, 0],
  sway: [3900, 0.5, 1.003, 1.013, 0.5], hover: [3000, 0.5, 1.002, 1.016, 0], glide: [3800, 0.5, 1.002, 1.014, 0.3], drift: [4200, 0.5, 1.003, 1.013, 0.3], swim: [3200, 0.5, 0.998, 1.015, 0.5],
});
const beatQuestIdleBreath = (sp) => { const r = typeof MONSTER_IDLE_RIGS === 'object' && Object.hasOwn(MONSTER_IDLE_RIGS, sp) ? MONSTER_IDLE_RIGS[sp] : null; return BEAT_QUEST_IDLE_BREATH[r ? r.body : 'breathe'] || BEAT_QUEST_IDLE_BREATH.breathe; };
// 部位の揺れは、本編の戦いの待機より小さく・ゆっくり(「少し」)
const BEAT_QUEST_IDLE_SOFT = 0.62, BEAT_QUEST_IDLE_SLOW = 1.9;

// ── 絵の切り分け(焼く時に1度だけ。beatQuestBakeArt が呼ぶ) ──
// front 体と手前の装備・武器 / back 体の後ろの装備(無ければ null) / side 体の絵の1辺。戻り値 … { body 切り分けた後の体の URL, parts [{ url, x, y, w, h 絵の中の四角(割合), o 付け根(四角の中の割合), … }] }
const beatQuestIdleCuts = new Map(); // いつもの1枚の URL → 切り分け
const beatQuestIdleCut = async (sp, front, back, side, baseArt) => {
  const rig = baseArt && typeof monsterIdleRigOf === 'function' ? monsterIdleRigOf(sp) : null, list = rig ? rig.parts : [], W = front.width, H = front.height, p = (W - side) / 2; if (!list.length && !back) return null;
  const masks = await Promise.all([rig && rig.bodyMask, ...list.map((q) => q.mask)].map((u) => (u ? msxFxLoadImg(u) : null))); if (list.length && masks.some((m) => !m)) { if (!back) return null; masks.fill(null); }
  const d = (baseArt && typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(sp, ALL_PLAYER_MONSTERS[sp].imgUrl, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 };
  // マスクは「正方形の枠に contain で置いた絵」の場所。焼いた絵では、体の四角(左右 p・上 2p の空きの内側)に当たる
  const at = (x, y) => [p + (0.5 + d.tx + (x - 0.5) * d.scale) * side, p * 2 + (0.5 + d.ty + (y - 0.5) * d.scale) * side], cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const put = (g, m) => { const k = Math.min(1 / m.naturalWidth, 1 / m.naturalHeight), w = m.naturalWidth * k, h = m.naturalHeight * k, [x, y] = at((1 - w) / 2, (1 - h) / 2); g.drawImage(m, x, y, w * side * d.scale, h * side * d.scale); };
  const box = (c) => { const n = 96, g = document.createElement('canvas'); g.width = g.height = n; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, n, n); const a = x.getImageData(0, 0, n, n).data; let l = n, t = n, r = 0, b = 0; for (let i = 0; i < n * n; i++) if (a[i * 4 + 3] > 6) { const X = i % n, Y = (i / n) | 0; if (X < l) l = X; if (X >= r) r = X + 1; if (Y < t) t = Y; if (Y >= b) b = Y + 1; } g.width = 0; return r > l ? [Math.max(0, l - 2) / n, Math.max(0, t - 2) / n, Math.min(n, r + 2) / n, Math.min(n, b + 2) / n] : null; };
  const out = async (c, o, more) => { const b = box(c); if (!b) return null; const [l, t, r, q] = [Math.round(b[0] * W), Math.round(b[1] * H), Math.round(b[2] * W), Math.round(b[3] * H)], k = document.createElement('canvas'); k.width = r - l; k.height = q - t; k.getContext('2d').drawImage(c, -l, -t); const url = await beatQuestCanvasUrl(k); return url ? { url, x: l / W, y: t / H, w: (r - l) / W, h: (q - t) / H, o: [(o[0] - l) / (r - l), (o[1] - t) / (q - t)], ...more } : null; };
  const parts = [], [hole, hg] = cv(); // hole … 体から抜く所(部位だけの所。付け根の重なりは体にも残す)
  if (back) { const b = box(back); if (b) { const q = await out(back, [W / 2, (b[1] + (b[3] - b[1]) * 0.12) * H], { anim: 'cape', dur: 4200, delay: 600, layer: 'back' }); if (q) parts.push(q); } }
  if (masks[0]) for (const [i, q] of list.entries()) {
    const m = masks[i + 1], [c, g] = cv(); put(g, m); { const [e, x] = cv(); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'destination-out'; put(x, masks[0]); hg.globalCompositeOperation = 'source-over'; hg.drawImage(e, 0, 0); e.width = 0; }
    g.globalCompositeOperation = 'source-in'; g.drawImage(front, 0, 0); const o = /(-?[\d.]+)%\s+(-?[\d.]+)%/.exec(q.origin), v = await out(c, at(+o[1] / 100, +o[2] / 100), { anim: q.anim, amp: q.amp, dur: q.dur, delay: q.delay, layer: q.layer }); c.width = 0; if (v) parts.push(v);
  }
  const [c, g] = cv(); g.drawImage(front, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(hole, 0, 0); hole.width = 0;
  const body = parts.length ? await beatQuestCanvasUrl(c) : null; if (!body) { parts.forEach((q) => URL.revokeObjectURL(q.url)); return null; }
  return { body, parts };
};
const beatQuestIdleCutPut = (url, cut) => { if (cut) beatQuestIdleCuts.set(url, cut); };
const beatQuestIdleCutDrop = (url) => { const c = beatQuestIdleCuts.get(url); if (!c) return; beatQuestIdleCuts.delete(url); for (const u of [c.body, ...c.parts.map((q) => q.url)]) try { URL.revokeObjectURL(u); } catch (_) { /* もう無い */ } };

// ── 動かす ──
const beatQuestIdleStill = () => { try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (_) { /* 見られない端末は動かす */ } try { const v = JSON.parse(localStorage.getItem('mh_battle_fx_v1') || 'null'); return !!v && v.idleMotion === 'OFF'; } catch (_) { return false; } };
// 姿の上に、画面いっぱいの物(窓・幕)が重なっているか。姿は押せない絵のことが多いので、一番上の物が「姿より後ろから出た、画面を覆う物」かで見る
const beatQuestIdleCovered = (img, r) => {
  const top = document.elementFromPoint(Math.max(0, Math.min(innerWidth - 1, r.left + r.width / 2)), Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2))); if (!top || top === img || top.contains(img)) return false;
  let c = img; while (c && !c.contains(top)) c = c.parentElement; if (!c) return false; let t = top; while (t.parentElement && t.parentElement !== c) t = t.parentElement; let a = img; while (a.parentElement && a.parentElement !== c) a = a.parentElement;
  const q = t.getBoundingClientRect(); return q.width >= innerWidth * 0.96 && q.height >= innerHeight * 0.96 && !!(a.compareDocumentPosition(t) & 4);
};
const beatQuestIdleAll = new Set(); let beatQuestIdleTimer = 0;
const beatQuestIdleLook = () => { const still = beatQuestIdleStill() || document.hidden; for (const o of beatQuestIdleAll) { let on = false; if (!still) { const r = o.img.getBoundingClientRect(); on = r.width > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && !beatQuestIdleCovered(o.img, r); } if (on !== o.on) { o.on = on; for (const a of o.list) if (on) a.play(); else a.pause(); } } };
const beatQuestIdleAdd = (o) => { beatQuestIdleAll.add(o); if (!beatQuestIdleTimer) beatQuestIdleTimer = setInterval(beatQuestIdleLook, 400); return () => { beatQuestIdleAll.delete(o); for (const a of o.list) a.cancel(); if (!beatQuestIdleAll.size) { clearInterval(beatQuestIdleTimer); beatQuestIdleTimer = 0; } }; };
const beatQuestIdlePartKeys = (q) => {
  const A = (q.amp || 0) * BEAT_QUEST_IDLE_SOFT, r = (v, more = '') => ({ transform: `rotate(${v.toFixed(2)}deg)${more}` }), flip = q.anim === 'flapR' ? -1 : 1;
  if (q.anim === 'cape') return [{ transform: 'skewX(-.7deg) scaleX(.997)' }, { transform: 'skewX(1deg) scaleX(1.008)' }, { transform: 'skewX(-.7deg) scaleX(.997)' }];
  if (q.anim === 'flapL' || q.anim === 'flapR') return [r(A * -0.2 * flip), r(A * 0.8 * flip, ' scaleX(.95)'), r(A * -0.2 * flip)];
  if (q.anim === 'wag') return [r(-A), r(A), r(-A)];
  if (q.anim === 'twitch') return [{ ...r(0), offset: 0 }, { ...r(0), offset: 0.8 }, { ...r(A), offset: 0.84 }, { ...r(0), offset: 0.88 }, { ...r(A * 0.5), offset: 0.92 }, { ...r(0), offset: 1 }];
  if (q.anim === 'bob') return [{ transform: 'translateY(0)' }, { transform: `translateY(${A}%)` }, { transform: 'translateY(0)' }];
  return q.anim === 'swingIn' ? [r(0), r(A), r(0)] : [r(A * -0.4), r(A), r(A * -0.4)];
};
// 切り分けた部位を、体の絵と同じ場所・同じ大きさに重ねる箱。体の絵の場所が決まるたびに呼ばれる(beatQuestBodyPut)
const beatQuestIdlePlace = (img, boxes) => {
  const w = img.clientWidth, h = img.clientHeight, s = Math.min(w, h); if (!(s > 0)) return; const t = getComputedStyle(img), [px, py] = t.objectPosition.split(' ').map((v) => (parseFloat(v) || 0) / 100), x = (w - s) * px, y = (h - s) * py;
  for (const el of boxes) { const set = (k, v) => el.style.setProperty(k, v, 'important'); set('max-width', 'none'); set('max-height', 'none'); set('min-height', '0'); set('aspect-ratio', 'auto'); set('width', `${s}px`); set('height', `${s}px`); const dx = img.offsetLeft + x - el.offsetLeft, dy = img.offsetTop + y - el.offsetTop; if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6) { set('left', `${(parseFloat(el.style.left) || 0) + dx}px`); set('top', `${(parseFloat(el.style.top) || 0) + dy}px`); } set('transform-origin', `${w / 2 - x}px ${h - y}px`); set('translate', img.style.translate || '0px'); set('scale', img.style.scale || '1'); set('filter', t.filter); set('opacity', t.opacity); }
};
// 1体ぶん。img 体の絵・boxes 部位の箱・slot 並びの中の何番め(拍をずらす)
const beatQuestIdleStart = (img, boxes, cut, sp) => {
  if (typeof img.animate !== 'function' || getComputedStyle(img).animationName !== 'none') return null; // 場面の側で動いている絵には足さない
  const room = img.closest('[data-bq-room]'), slot = room ? [...room.querySelectorAll('img[data-bq-stand-art]')].indexOf(img) : 0, [dur0, top, sx, sy, tilt] = beatQuestIdleBreath(sp), dur = Math.round(dur0 * (1 + [0, 0.07, -0.05][slot % 3])), now = performance.now(), from = (d, lag = 0) => -((now + lag + slot * 0.37 * d) % d); // 拍は時計で決める(絵を替えて動かし直しても、続きから)
  const base = getComputedStyle(img).transform, b = base && base !== 'none' ? `${base} ` : '', k = (x, y, r) => `${b}rotate(${r}deg) scale(${x},${y})`, soft = { duration: dur, iterations: Infinity }, ease = 'cubic-bezier(.42,0,.5,1)';
  const keys = tilt ? [{ transform: k(1, 1, -tilt), easing: ease }, { transform: k(sx, sy, 0), offset: 0.25, easing: ease }, { transform: k(1, 1, tilt), offset: 0.5, easing: ease }, { transform: k(sx, sy, 0), offset: 0.75, easing: ease }, { transform: k(1, 1, -tilt) }] : [{ transform: k(1, 1, 0), easing: ease }, { transform: k(sx, sy, 0), offset: top, easing: ease }, { transform: k(1, 1, 0) }], D = tilt ? dur * 2 : dur, T = { ...soft, duration: D, delay: from(D) };
  const list = [img, ...boxes].map((el) => el.animate(keys, T));
  if (cut) for (const el of boxes) for (const e of el.children) { const q = cut.parts[Number(e.dataset.i)]; if (!q) continue; const d = Math.round(q.dur * (q.anim === 'cape' || q.anim === 'twitch' ? 1 : BEAT_QUEST_IDLE_SLOW)); list.push(e.animate(beatQuestIdlePartKeys(q), { duration: d, iterations: Infinity, delay: from(d, q.delay), easing: q.anim === 'twitch' ? 'linear' : 'ease-in-out' })); }
  for (const a of list) a.pause(); // 見える所に居ると分かってから動かす
  return beatQuestIdleAdd({ img, list, on: false });
};
