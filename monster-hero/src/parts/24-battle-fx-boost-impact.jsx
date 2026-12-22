// ============================================================
// 当たりの部品(技の種類 × 属性 × 強さ)。24-battle-fx-boost-gl.jsx の面へ、いまある絵(images/fx/battle/boost-*.webp)だけで描く。
//   ビートクエストとモンサクの両方から呼ぶ。計算・保存には触れない。大きさと場所は、すべて面の px
//   q = 当たってからの ms。lv = 強さ(0 小さい / 1 ふつう / 2 強い / 3 見せ場)
// ============================================================
// 属性ごとの絵(組・体に重ねる大きな当たり・下から立つ形・破片)と色 [芯・中・濃い・背景の明るい所・背景の暗い所]
const BATTLE_FX_BOOST_ELEM_LOOK = Object.freeze({
  fire: { set: 'flame', hit: ['fh0', 'fh1', 'fh3'], up: ['fb1', 'fb2', 'fb3'], bits: ['rk0', 'rk1', 'rk2', 'rk3', 'rk4'], col: ['#fff1c9', '#ffa53a', '#ff4f14', '#c23a12', '#2a0706'] },
  water: { set: 'water', hit: ['wh0', 'wh1', 'wh3'], up: ['wb1', 'wb2', 'wb3'], bits: ['x-drop', 'x-drop', 'x-bubble'], col: ['#eafaff', '#5fcaff', '#1f7bff', '#1c6fc4', '#04142e'] },
  ice: { set: 'ice', hit: ['ih0', 'ih1', 'ih3'], up: ['ib1', 'ib2', 'ib3'], bits: ['is0', 'is1', 'is2', 'is3'], col: ['#f4fcff', '#a6ddff', '#3f8dff', '#3a7fc6', '#071831'] },
  wind: { set: 'floriel', hit: ['ribbon', 'ring'], up: ['gust0', 'gust2', 'gust3'], bits: ['leaf0', 'leaf1', 'leaf4', 'leaf6', 'leaf9'], tint: '#8dffb0', col: ['#f3ffe9', '#8ee6a0', '#1f7d47', '#1f6b43', '#03170b'] },
  earth: { set: 'acts', hit: ['mh0', 'mb2'], up: ['kb1', 'kb2'], bits: ['ks0', 'ks1', 'ks2', 'ks3'], col: ['#fff4d6', '#ffc06a', '#c4702a', '#a5642c', '#1e0f05'] },
  light: { set: 'light', hit: ['yh0', 'yh1', 'yh3'], up: ['yb1', 'yb2', 'yb3'], bits: ['ys0', 'ys1', 'ys2', 'ys3'], col: ['#fffdf0', '#ffe27a', '#ffb62e', '#c7922a', '#241703'] },
  dark: { set: 'dark', hit: ['dh0', 'dh1', 'dh3'], up: ['db1', 'db2', 'db3'], bits: ['ds0', 'ds1', 'ds2', 'ds3'], col: ['#fbe6ff', '#d97bff', '#7a2bff', '#6d2bb0', '#12041f'] },
});
const BATTLE_FX_BOOST_KIND = (() => { const o = {}; const put = (k, s) => s.split(' ').forEach((n) => { o[n] = k; }); put('strike', 'punch kick onetwo dempsey charge squash tumble airroll judo tail tremor spinner boo fart'); put('slash', 'slash card'); put('claw', 'claw'); put('bite', 'bite lick'); put('beam', 'ray zap cannon nova psyche glare square needle lance light2'); put('sound', 'sing kiss'); return Object.freeze(o); })();
const battleFxBoostLookSets = (elem) => { const L = BATTLE_FX_BOOST_ELEM_LOOK[elem]; return L ? (L.set === 'acts' ? ['acts'] : ['acts', L.set]) : ['acts']; };
const BFI = {
  ease: (v) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3,
  rnd: (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); },
  // 絵1枚。a = 濃さ、add = 光らせる
  pic(r, sp, x, y, w, h, a, rot = 0, add = 0, tint = 0) { if (!sp || a <= 0.01) return; r.save(); r.alpha = Math.min(1, a); r.add = add; r.tint = tint; r.translate(x, y); if (rot) r.rotate(rot); r.draw(sp, -w / 2, -h / 2, w, h); r.restore(); r.alpha = 1; r.add = 0; r.tint = 0; },
  fit(r, sp, x, y, s, a, rot, add, tint) { if (sp) BFI.pic(r, sp, x, y, s * sp.w / Math.max(sp.w, sp.h), s * sp.h / Math.max(sp.w, sp.h), a, rot, add, tint); },
};
const battleFxBoostImpactLen = (lv) => [360, 480, 620, 820][lv];
const battleFxBoostImpact = (r, q, { x, y, s, elem, kind = 'burst', lv = 1, seed = 1, dir = 1, soft = false }) /* soft = 続けて2回目の光。白い芯と後ろの光を弱める */ => {
  const L = BATTLE_FX_BOOST_ELEM_LOOK[elem], len = battleFxBoostImpactLen(lv); if (!L || q < 0 || q > len) return;
  const { rnd, ease, pic, fit } = BFI, A = (n) => r.sprite('acts', n), E = (n) => (n.startsWith('x-') ? A(n) : r.sprite(L.set, n)), T = (h) => battleFxBoostTint(h), [c0, c1, c2] = L.col, v = q / len, S = s * [0.8, 1.05, 1.3, 1.6][lv], base = L.tint ? battleFxBoostTint(L.tint, 0.72) : 0;
  const glow = A('x-nova'), pop = ease(q / 110), out = 1 - Math.max(0, (v - 0.35) / 0.65);
  // 1. 属性の光(後ろ)と、放射の筋
  if (glow) pic(r, glow, x, y, S * 1.9 * (0.5 + 0.6 * pop), S * 1.9 * (0.5 + 0.6 * pop), (0.5 + 0.08 * lv) * (soft ? 0.45 : 1) * out * out, 0, 1, T(c2));
  if (lv > 0) fit(r, A('x-rays'), x, y, S * (1.1 + 0.9 * ease(q / 260)), 0.9 * Math.max(0, 1 - q / (200 + lv * 60)), seed + q / 900, 1, T(c1));
  // 2. 属性の大きな絵。出た瞬間に大きく、少し戻る
  const n = Math.min(L.hit.length - 1, Math.floor(q / (90 + lv * 22))), z = S * (0.62 + 0.5 * pop + 0.12 * v);
  fit(r, E(L.hit[n]), x, y, z * 1.15, 0.98 * out, (rnd(seed) - 0.5) * 0.7, 0, base);
  // 3. 技の種類の形
  const k = Math.max(0, 1 - q / (210 + lv * 50));
  if (kind === 'strike') { fit(r, A('x-star'), x, y, S * (0.7 + 0.55 * pop), k, seed * 2, 0, 0); fit(r, A('x-star'), x, y, S * (0.4 + 0.5 * pop), k, seed * 2 + 0.6, 1, T(c0)); }
  else if (kind === 'slash' || kind === 'claw') { const m = kind === 'claw' ? 3 : 1 + Math.min(2, lv); for (let i = 0; i < m; i++) { const d = i * (kind === 'claw' ? 18 : 55), g = ease((q - d) / 90), f = Math.max(0, 1 - (q - d) / (230 + lv * 60)); if (q < d) continue; const rot = kind === 'claw' ? -0.95 * dir : [-0.7, 0.75, -0.05][i] * dir, off = kind === 'claw' ? (i - 1) * S * 0.24 : 0; pic(r, A('x-cut'), x + off, y + off * 0.25 * dir, S * 1.9 * g, S * (0.3 - 0.12 * (1 - f)), f, rot, 0, T(c1)); pic(r, A('x-cut'), x + off, y + off * 0.25 * dir, S * 1.75 * g, S * 0.13 * f + 2, f, rot, 1, T(c0)); } }
  else if (kind === 'bite') { const c = ease(q / 80), gap = S * 0.42 * (1 - c) + S * 0.1, f = Math.max(0, 1 - Math.max(0, q - 170) / 170), w = S * 1.35; pic(r, A('x-teeth'), x, y - gap, w, w * 0.36, f); pic(r, A('x-teeth'), x, y + gap, w, w * 0.36, f, Math.PI); }
  else if (kind === 'sound') for (let i = 0; i < 3 + lv; i++) { const e = (q - i * 70) / 420; if (e > 0 && e < 1) pic(r, A('x-hoop'), x, y, S * (0.4 + 2 * ease(e)), S * (0.4 + 2 * ease(e)), 0.95 * (1 - e), 0, 1, T(i % 2 ? c0 : c1)); }
  else if (kind === 'beam') { fit(r, A('x-glint'), x, y, S * (1.2 + pop), k, 0, 1, T(c0)); fit(r, A('x-glint'), x, y, S * (0.8 + pop), k, Math.PI / 4, 1, T(c1)); }
  // 4. 白い芯は、当たった一瞬だけ
  if (q < 90 && glow && !soft) pic(r, glow, x, y, S * 0.8, S * 0.8, 0.9 * (1 - q / 90), 0, 1, T('#ffffff'));
  // 5. 足もとへ広がる輪
  if (lv > 0) { const e = ease(q / (300 + lv * 90)); pic(r, A('x-hoop'), x, y + s * 0.42, S * (0.5 + 1.9 * e), S * (0.5 + 1.9 * e) * 0.3, 0.95 * (1 - e), 0, 1, T(c1)); }
  // 6. 破片。飛び出して落ちる(余韻)
  for (let i = 0, m = [4, 8, 13, 22][lv]; i < m; i++) { const a = rnd(seed + i) * Math.PI * 2, sp = (0.55 + 0.75 * rnd(seed + i * 3)) * S, u = q / len, d = sp * (0.22 + 0.78 * ease(u * 1.5)), sz = s * (0.09 + 0.13 * rnd(seed + i * 5)) * (1 + lv * 0.12); fit(r, E(L.bits[i % L.bits.length]), x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85 - s * 0.25 * Math.sin(Math.min(1, u * 1.3) * Math.PI) + s * 0.9 * u * u, sz * (1 - 0.45 * u), Math.min(1, (1 - u) * 2.2), a + (rnd(i) - 0.5) * 9 * u, 0, base); }
};
// 画面いっぱいに押し寄せる波(全体攻撃)。y0 → y1 へ横1列で進み、端は濃く・後ろへ薄く続く。u = 進んだ割合(0〜1)
const battleFxBoostWave = (r, u, { W, y0, y1, elem, sound = false, lv = 2, t = 0 }) => {
  const L = BATTLE_FX_BOOST_ELEM_LOOK[elem]; if (!L || u <= 0 || u >= 1.35) return; const { pic, fit, ease } = BFI, A = (n) => r.sprite('acts', n), T = (h) => battleFxBoostTint(h), base = L.tint ? battleFxBoostTint(L.tint, 0.72) : 0, f = u > 1 ? 1 - (u - 1) / 0.35 : Math.min(1, u * 5), at = (v) => y0 + (y1 - y0) * v;
  const e = Math.min(1, u) ** 1.35, big = 0.55 + 0.6 * e;
  if (sound) for (let i = 0; i < 5; i++) { const v = u * 1.25 - i * 0.13; if (v <= 0 || v > 1.25) continue; const w = W * (0.35 + 1.5 * v), y = at(Math.min(1.1, v)); pic(r, A('x-hoop'), W / 2, y, w, w * 0.42, 0.95 * Math.min(1, (1.25 - v) * 3), 0, 1, T(L.col[i % 2])); pic(r, A('x-hoop'), W / 2, y, w * 0.86, w * 0.34, 0.5 * Math.min(1, (1.25 - v) * 3), 0, 1, T(L.col[2])); }
  for (let row = 2; row >= 0; row--) { const y = at(e) - row * W * 0.13 * big, a = f * [1, 0.7, 0.4][row], m = 5, s = W * 0.44 * big * (1 - row * 0.12); if (row === 0) pic(r, A('x-nova'), W / 2, y, W * 2.1, W * 0.7 * big, 0.6 * f, 0, 1, T(L.col[2])); for (let i = 0; i < m; i++) { const x = W * (i + 0.5 + (row % 2 ? 0.35 : 0) - 0.15) / (m - 0.3), up = Math.sin(t / 70 + i * 1.9 + row) * W * 0.02; fit(r, r.sprite(L.set, L.up[(i + row) % L.up.length]), x, y + up, s, a, 0, 0, base); } }
};
// 体が砕ける。sp = その体の絵(actor)、box = 真ん中と大きさ。q = 砕け始めてからの ms
const battleFxBoostShatter = (r, q, sp, { x, y, w, h }, elem, len = 900) => {
  if (!sp || q < 0 || q > len) return; const C = (BATTLE_FX_BOOST_ELEM_LOOK[elem] || BATTLE_FX_BOOST_ELEM_LOOK.light).col, { rnd, ease } = BFI, nx = 9, ny = 10, cw = w / nx, ch = h / ny, u = q / len, hot = Math.max(0, 1 - q / 200);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i, dx = (i + 0.5) / nx - 0.5, dy = (j + 0.5) / ny - 0.5, late = 0.16 * rnd(n), v = Math.max(0, Math.min(1, (u - late) / (1 - late))), d = ease(v), px = x + dx * w * (1 + 1.5 * d) + (rnd(n + 9) - 0.5) * w * 0.5 * d, py = y + dy * h * (1 + 0.9 * d) - h * (0.28 + 0.5 * rnd(n + 4)) * d + h * 0.55 * v * v, a = Math.min(1, (1 - v) * 1.9), z = 1.05 * (1 - 0.72 * v);
    r.save(); r.translate(px, py); r.rotate((rnd(n + 2) - 0.5) * 7 * v); r.alpha = a; r.tint = hot > 0 ? battleFxBoostTint(C[0], 0.8 * hot) : 0; r.scale(1 - v + v * Math.cos(rnd(n + 6) * 6 + v * 15), 1); r.draw(sp, -cw * z / 2, -ch * z / 2, cw * z, ch * z, sp.w * i / nx, sp.h * j / ny, sp.w / nx, sp.h / ny); r.add = 1; r.alpha = a * (0.22 + 0.6 * hot); r.tint = battleFxBoostTint(C[1]); r.draw(sp, -cw * z / 2, -ch * z / 2, cw * z, ch * z, sp.w * i / nx, sp.h * j / ny, sp.w / nx, sp.h / ny); r.restore(); }
  r.alpha = 1; r.add = 0; r.tint = 0;
};
// 見せ場の背景: 属性の色 + 当たる所から広がる光の筋。1回だけ塗って、動かすのは濃さと変形だけ。返す物を呼ぶ側で動かす
const battleFxBoostScene = (elem, fx, fy) => {
  const C = (BATTLE_FX_BOOST_ELEM_LOOK[elem] || BATTLE_FX_BOOST_ELEM_LOOK.light).col, mk = (css) => { const e = document.createElement('i'); e.className = 'bfi-scene'; e.style.cssText = `position:absolute;pointer-events:none;${css}`; return e; };
  const back = mk(`inset:-30px;opacity:0;background:radial-gradient(90% 60% at ${fx}% ${fy}%,${C[3]},${C[4]} 88%);will-change:opacity`);
  // 光の筋は、小さい絵(400px)に1回だけ描いて引き伸ばす(大きな面の型抜きは、毎コマの塗りが重い)
  const rays = document.createElement('canvas'), n = 400, R = n / 2; rays.className = 'bfi-scene'; rays.width = rays.height = n; const g = rays.getContext('2d'), wedge = (a, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(R, R); g.arc(R, R, R, a, a + w); g.fill(); };
  for (let i = 0; i < 15; i++) { const a = i * Math.PI / 7.5; wedge(a + BFI.rnd(i) * 0.12, 0.045 + 0.05 * BFI.rnd(i + 5), `${C[2]}7a`); wedge(a + 0.2 + BFI.rnd(i + 9) * 0.1, 0.018, `${C[1]}66`); }
  const fade = g.createRadialGradient(R, R, R * 0.08, R, R, R); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.28, '#000'); fade.addColorStop(0.7, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0, 0, n, n);
  rays.style.cssText = `position:absolute;pointer-events:none;left:${fx}%;top:${fy}%;width:${n}px;height:${n}px;margin:${-R}px 0 0 ${-R}px;will-change:transform`;
  back.appendChild(rays); return { back, rays, z: Math.hypot(window.innerWidth, window.innerHeight) / R };
};
