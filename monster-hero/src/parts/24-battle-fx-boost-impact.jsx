// ============================================================
// 当たりの部品(何が起きる技か × 強さ。属性は色だけ)。24-battle-fx-boost-gl.jsx の面へ、いまある絵(images/fx/battle/boost-*.webp)だけで描く。
//   ビートクエストとモンサクの両方から呼ぶ。計算・保存には触れない。大きさと場所は、すべて面の px
//   what = 何が起きる技か(battleFxBoostWhatOf)。q = 当たってからの ms。lv = 強さ(0 小さい / 1 ふつう / 2 強い / 3 見せ場)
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
// 何が起きる技か(社長 12/22「属性ぽくしないで。もっと技に合わせたエフェクトで」)。当たりの形は、まずこれで決める。属性は色にだけ使う
//   [名前の言葉, 起きる事, 飛び散る物]。上から順に見て、無ければ動きの型(ACT)から。属性そのものの技(炎・水・氷・光・闇)だけが、属性の大きな絵を使う
const BATTLE_FX_BOOST_WHAT = Object.freeze({
  words: [
    [/ベロビンタ/, 'spit', 'drop'], [/狐火|ひのこ|フレア|蒼火|火炎車/, 'fire', 'glint'], [/アクアブラスト|アクアウィップ/, 'water', 'drop'],
    [/ピコピコ|ハンマー|ステッキ|シールドバッシュ|モーニングスター/, 'strike', 'star5'], [/ハエ|はり手|ビンタ|掌打|暗けい|スラップ|合掌|ガッチャー$/, 'palm', 'glint'], [/でこぴん/, 'strike', 'star5'],
    [/ツバ/, 'spit', 'drop'], [/ミツ/, 'spit', 'dropY'], [/メリークリスマス/, 'bomb', 'gift star5'], [/ボム|爆弾|グレネード|ピンクバースト/, 'bomb', 'puff star5'], [/苺/, 'splat', 'heart star5'], [/コスモフルーツ/, 'splat', 'orb star5'],
    [/コイン/, 'strike', 'coin'], [/カード|スリーセブン/, 'cut', 'card'], [/提灯/, 'fire', 'lantern'], [/キャンディ/, 'strike', 'candy'], [/らっきょう|おとしもの/, 'splat', 'drop'], [/ライスシャワー/, 'strike', 'star5 glint'], [/音符|ジングル|ピアノ|メロディ/, null, 'note1 note2'],
    [/雪だるま/, 'body', 'flake'], [/さくら|ざくら|桜|花|咲き|百合|グリンネーション/, null, 'sakura0 sakura1'], [/葉|翠|種|蔓|グリーン/, null, 'leafS'], [/雪|氷|霜|冷気|アイス|クリスタル|ブリザード|冬/, null, 'flake ice'], [/雷撃コンボ/, null, 'glint'], [/メテオ/, 'quake', 'rock'],
  ],
  act: { squash: ['body', 'rock'], tumble: ['body', 'puff'], airroll: ['body', 'puff'], charge: ['body', 'puff'], judo: ['quake', 'rock'], tremor: ['quake', 'rock'], rock: ['quake', 'rock'], root: ['quake', 'leafS'], punch: ['fist', 'star5'], onetwo: ['fist', 'star5'], dempsey: ['fist', 'star5'], kick: ['foot', 'star5'], spinner: ['body', 'puff'], square: ['cut', 'glint'],
    bite: ['teeth', 'glint'], claw: ['claw', 'glint'], slash: ['cut', 'glint'], lick: ['spit', 'drop'], tail: ['whip', 'puff'], ray: ['beam', 'glint'], glare: ['beam', 'glint'], cannon: ['blast', 'glint'], zap: ['bolt', 'glint'], sing: ['sound', 'note1 note2'], kiss: ['heart', 'heart'], psyche: ['mind', 'glint'], blink: ['mind', 'glint'], card: ['strike', 'card'],
    storm: ['gust', 'sakura0 sakura1'], rain: ['strike', 'glint'], mist: ['gas', 'puff'], fart: ['gas', 'puff'], needle: ['thrust', 'glint'], lance: ['thrust', 'glint'], boo: ['bang', 'star5'], nova: ['blast', 'star5'], power: ['mind', 'star5'], wobble: ['heart', 'candy'], bubble: ['water', 'drop'], cover: ['strike', 'glint'],
    fire2: ['fire', 'glint'], water2: ['water', 'drop'], ice2: ['ice', 'flake ice'], light2: ['light', 'glint'], dark2: ['dark', 'glint'] },
});
const battleFxBoostWhatOf = (act, name) => { const A = BATTLE_FX_BOOST_WHAT.act[act] || ['strike', 'star5']; let k = '', bits = ''; for (const [rx, w, b] of BATTLE_FX_BOOST_WHAT.words) { if (!rx.test(name || '')) continue; if (w && !k && !bits) k = w; bits = b; break; } return { k: k || A[0], bits: (bits || A[1]).split(' ') }; };
// 属性の大きな絵を使うのは、名前どおり炎・水・氷・光・闇が起きる技だけ
const BATTLE_FX_BOOST_WHAT_ELEM = Object.freeze({ fire: 'fire', water: 'water', ice: 'ice', light: 'light', dark: 'dark' });
const battleFxBoostWhatSets = (k) => { const L = BATTLE_FX_BOOST_ELEM_LOOK[BATTLE_FX_BOOST_WHAT_ELEM[k]]; return L ? ['acts', L.set] : ['acts']; };
// いまの絵に無い形(手のひら・拳・足のうら・はねた しみ)は、ここで1回だけ描いて面へ送る。白い形に濃いふち
const battleFxBoostShape = (r, name) => {
  const key = `shape:${name}`, had = r.actorOf(key); if (had) return had;
  const n = 192, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); g.lineJoin = g.lineCap = 'round';
  const P = new window.Path2D(), pill = (x, y, w, h, a) => { const q = new window.Path2D(); q.roundRect ? q.roundRect(-w / 2, -h, w, h, w / 2) : q.rect(-w / 2, -h, w, h); P.addPath(q, new window.DOMMatrix().translate(x, y).rotate(a)); }, oval = (x, y, a, b, t = 0) => { const q = new window.Path2D(); q.ellipse(0, 0, a, b, 0, 0, 7); P.addPath(q, new window.DOMMatrix().translate(x, y).rotate(t)); };
  if (name === 'palm') { oval(0, 30, 40, 42); pill(-29, 10, 21, 66, -16); pill(-10, 0, 22, 76, -5); pill(11, 0, 22, 74, 5); pill(31, 10, 20, 62, 15); pill(34, 48, 24, 58, 62); }
  else if (name === 'foot') { oval(0, 48, 25, 30); oval(-5, 2, 23, 34, 6); oval(-3, -26, 34, 27, -8); oval(-32, -60, 13, 15); oval(-10, -68, 10, 13); oval(9, -65, 9, 12); oval(25, -57, 8, 11); oval(38, -45, 7, 9); }
  else if (name === 'fist') { for (let i = 0; i < 4; i++) oval(-42 + i * 27, -20 + Math.abs(i - 1.3) * 3, 17, 30); oval(0, 22, 58, 34); pill(-46, 42, 26, 66, 72); }
  else { for (let i = 0; i < 11; i++) { const a = i * 0.571, d = 34 + ((i * 29) % 17) * 2.4; oval(Math.cos(a) * d * 0.6, Math.sin(a) * d * 0.6, 12, d * 0.62, a * 180 / Math.PI + 90); oval(Math.cos(a + 0.2) * (d + 24), Math.sin(a + 0.2) * (d + 24), 7, 9, a * 57 + 90); } oval(0, 0, 36, 34); }
  g.lineWidth = 11; g.strokeStyle = '#2a1408'; g.stroke(P); const F = g.createRadialGradient(-14, -22, 6, 0, 0, 90); F.addColorStop(0, '#ffffff'); F.addColorStop(0.62, '#fff6df'); F.addColorStop(1, '#ffd992'); g.fillStyle = F; g.fill(P);
  if (name === 'fist') { g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-28 + i * 27, -34); g.lineTo(-28 + i * 27, 4); g.stroke(); } g.beginPath(); g.moveTo(-54, 14); g.lineTo(40, 12); g.stroke(); }
  if (name === 'palm') { g.lineWidth = 4; g.strokeStyle = '#c98a4a'; g.beginPath(); g.arc(26, 50, 40, 2.6, 4.2); g.stroke(); g.beginPath(); g.moveTo(-28, 22); g.quadraticCurveTo(0, 34, 26, 14); g.stroke(); }
  const sp = r.actor(key, c, n); c.width = c.height = 1; return sp;
};
const BFI = {
  ease: (v) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3,
  rnd: (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); },
  // 絵1枚。a = 濃さ、add = 光らせる
  pic(r, sp, x, y, w, h, a, rot = 0, add = 0, tint = 0) { if (!sp || a <= 0.01) return; r.save(); r.alpha = Math.min(1, a); r.add = add; r.tint = tint; r.translate(x, y); if (rot) r.rotate(rot); r.draw(sp, -w / 2, -h / 2, w, h); r.restore(); r.alpha = 1; r.add = 0; r.tint = 0; },
  fit(r, sp, x, y, s, a, rot, add, tint) { if (sp) BFI.pic(r, sp, x, y, s * sp.w / Math.max(sp.w, sp.h), s * sp.h / Math.max(sp.w, sp.h), a, rot, add, tint); },
};
const battleFxBoostImpactLen = (lv) => [360, 480, 620, 820][lv];
const battleFxBoostImpact = (r, q, { x, y, s, elem, what, lv = 1, seed = 1, dir = 1, soft = false }) => { // soft = 続けて2回目の光。白い芯と後ろの光を弱める
  const C = (BATTLE_FX_BOOST_ELEM_LOOK[elem] || BATTLE_FX_BOOST_ELEM_LOOK.light).col, len = battleFxBoostImpactLen(lv); if (q < 0 || q > len) return;
  const { rnd, ease, pic, fit } = BFI, k = what.k, A = (n) => r.sprite('acts', n), T = (h) => battleFxBoostTint(h), [c0, c1, c2] = C, v = q / len, S = s * [0.8, 1.05, 1.3, 1.6][lv], pop = ease(q / 110), out = 1 - Math.max(0, (v - 0.4) / 0.6), glow = A('x-nova'), hold = Math.max(0, 1 - Math.max(0, q - 120 - lv * 40) / (170 + lv * 40));
  const slam = q < 70 ? 1.7 - 0.8 * ease(q / 70) : 0.9 + 0.1 * ease((q - 70) / 90), turn = (rnd(seed) - 0.5) * 0.5;
  // 1. 後ろの光(属性の色)と放射の筋
  if (glow) pic(r, glow, x, y, S * 1.7 * (0.5 + 0.6 * pop), S * 1.7 * (0.5 + 0.6 * pop), (0.42 + 0.08 * lv) * (soft ? 0.5 : 1) * out * out, 0, 1, T(c2));
  if (lv > 0) fit(r, A('x-rays'), x, y, S * (1.1 + 0.9 * ease(q / 260)), 0.85 * Math.max(0, 1 - q / (200 + lv * 60)), seed + q / 900, 1, T(c1));
  const star = (z, a = 1) => { fit(r, A('x-star'), x, y, S * z * (0.55 + 0.5 * pop), hold * a, seed * 2, 0, 0); fit(r, A('x-star'), x, y, S * z * 0.62 * (0.55 + 0.5 * pop), hold * a, seed * 2 + 0.6, 1, T(c0)); }, stamp = (n, z) => fit(r, battleFxBoostShape(r, n), x, y, S * z * slam, hold, turn, 0, 0), hoops = (n, w, flat = 1) => { for (let i = 0; i < n; i++) { const e = (q - i * 70) / 420; if (e > 0 && e < 1) pic(r, A('x-hoop'), x, y, S * w * (0.3 + 0.9 * ease(e)), S * w * (0.3 + 0.9 * ease(e)) * flat, 0.95 * (1 - e), 0, 1, T(i % 2 ? c0 : c1)); } }, dust = (n, w) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = S * w * ease(v * 1.4); fit(r, A('x-puff'), x + Math.cos(a) * d, y + s * 0.3 + Math.sin(a) * d * 0.4, S * (0.28 + 0.2 * v), 0.6 * (1 - v), a, 0, 0); } };
  // 2. 何が起きる技か
  const E = BATTLE_FX_BOOST_ELEM_LOOK[BATTLE_FX_BOOST_WHAT_ELEM[k]];
  if (E) { const n = Math.min(E.hit.length - 1, Math.floor(q / (90 + lv * 22))), sp = r.sprite(E.set, E.hit[n]); fit(r, sp || A('x-star'), x, y, S * 1.15 * (0.62 + 0.5 * pop + 0.12 * v), 0.98 * out, turn, 0, 0); }
  else if (k === 'palm' || k === 'fist' || k === 'foot') { star(1.25); stamp(k, 0.86); }
  else if (k === 'spit' || k === 'splat') { const d = q > 160 ? (q - 160) / 340 : 0, z = S * 0.8 * slam; pic(r, battleFxBoostShape(r, 'splat'), x, y + d * s * 0.2, z * (1 - 0.1 * d), z * (1 + 0.28 * d), 0.94 * Math.max(0, 1 - Math.max(0, q - 200) / 260), turn, 0, battleFxBoostTint(what.bits[0] === 'dropY' ? '#ffd257' : k === 'splat' ? '#ff9db6' : '#cfeeff', 0.8)); }
  else if (k === 'teeth') { const c = ease(q / 80), gap = S * 0.42 * (1 - c) + S * 0.1, w = S * 1.3; star(0.7, 0.8); pic(r, A('x-teeth'), x, y - gap, w, w * 0.36, hold); pic(r, A('x-teeth'), x, y + gap, w, w * 0.36, hold, Math.PI); if (q > 120) fit(r, A('x-marks'), x, y, S * 0.9, 0.9 * out, 0, 0, 0); }
  else if (k === 'cut' || k === 'claw') { const cl = k === 'claw', m = cl ? 3 : 1 + Math.min(2, lv); for (let i = 0; i < m; i++) { const d = i * (cl ? 18 : 55), g = ease((q - d) / 90), f = Math.max(0, 1 - (q - d) / (230 + lv * 60)), off = cl ? (i - 1) * S * 0.24 : 0, rot = cl ? -0.95 * dir : [-0.7, 0.75, -0.05][i] * dir; if (q < d) continue; pic(r, A('x-cut'), x + off, y + off * 0.25 * dir, S * 1.9 * g, S * (0.3 - 0.12 * (1 - f)), f, rot, 0, T(c1)); pic(r, A('x-cut'), x + off, y + off * 0.25 * dir, S * 1.75 * g, S * 0.13 * f + 2, f, rot, 1, T(c0)); } }
  else if (k === 'body' || k === 'quake') { if (k === 'quake') fit(r, A(q < 260 ? 'kb1' : 'kb2'), x, y + s * 0.2, S * 1.5 * (0.6 + 0.45 * pop), 0.95 * out, 0, 0, 0); else star(1.5); fit(r, A('x-crack'), x, y + s * 0.42, S * 1.7 * pop, out, 0, 0, 0); dust(8, 0.95); }
  else if (k === 'whip') { fit(r, A('x-swoosh'), x, y, S * 1.5 * (0.7 + 0.4 * pop), hold, turn - 0.6 + q / 260, 0, 0); fit(r, A('x-swoosh'), x, y, S * 1.35 * (0.7 + 0.4 * pop), hold, turn - 0.6 + q / 260, 1, T(c1)); star(0.8); }
  else if (k === 'thrust') { for (let i = 0; i < 3 + lv; i++) { const e = ease((q - i * 26) / 90), f = Math.max(0, 1 - (q - i * 26) / 260), a = -0.75 + (i - (2 + lv) / 2) * 0.2; if (q > i * 26) pic(r, A('x-cut'), x, y, S * 1.7 * e, S * 0.12 * f + 2, f, a * dir, i % 2, T(c0)); } star(0.8); }
  else if (k === 'sound') { hoops(3 + lv, 2.1); fit(r, A('x-voice'), x - S * 0.55, y, S * 0.7 * (0.8 + 0.5 * v), hold, Math.PI, 1, T(c0)); fit(r, A('x-voice'), x + S * 0.55, y, S * 0.7 * (0.8 + 0.5 * v), hold, 0, 1, T(c0)); }
  else if (k === 'beam') { const g = Math.max(0, 1 - q / 230); fit(r, A('x-glint'), x, y, S * (1.3 + pop), 0.85 * g, 0, 1, T(c1)); fit(r, A('x-glint'), x, y, S * (0.7 + pop), 0.7 * g, Math.PI / 4, 1, T(c1)); hoops(2, 1.3); }
  else if (k === 'bolt') { for (let i = 0; i < 1 + Math.min(2, lv); i++) if (Math.floor(q / 45 + i) % 3 < 2) pic(r, A('bb1'), x + (i - 0.5 * Math.min(2, lv)) * S * 0.45, y - S * 0.3, S * 0.8, S * 1.7, hold, (i - 1) * 0.16, 0, 0); fit(r, A('x-glint'), x, y, S * (1.2 + pop), hold, 0.4, 1, T('#fff3b0')); }
  else if (k === 'heart') { fit(r, A('x-heart'), x, y, S * 0.95 * slam, hold, turn, 0, 0); hoops(2, 1.5); }
  else if (k === 'mind') { for (let i = 0; i < 3; i++) { const e = ((q / len) * 1.4 + i / 3) % 1; fit(r, A('x-mind'), x, y, S * (0.4 + 1.5 * e), (1 - e) * out, e * 2 + i, 1, T(c1)); } }
  else if (k === 'gas') { for (let i = 0; i < 7; i++) { const a = i * 0.9, d = S * 0.62 * ease(v * 1.3); fit(r, A('x-puffV'), x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - s * 0.2 * v, S * (0.5 + 0.5 * v), 0.75 * (1 - v), a, 0, 0); } }
  else if (k === 'bang') { fit(r, A('x-bang'), x, y - s * 0.1, S * 0.95 * slam, hold, turn * 0.4, 0, 0); star(1.1, 0.7); }
  else if (k === 'gust') { fit(r, A('x-swoosh'), x, y, S * 1.6, hold, q / 120, 1, T(c1)); fit(r, A('x-swoosh'), x, y, S * 1.2, hold, q / 120 + Math.PI, 1, T(c0)); }
  else if (k === 'bomb') { star(1.6); for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed, d = S * 0.5 * ease(v * 1.6); fit(r, A(i % 2 ? 'x-puffR' : 'x-puffW'), x + Math.cos(a) * d, y + Math.sin(a) * d, S * (0.5 + 0.35 * v), 0.85 * out, a, 0, 0); } hoops(2, 1.7); }
  else if (k === 'break') hoops(3, 2.2); // とどめで砕ける時。体の破片が見えるよう、上に絵を重ねない
  else if (k === 'blast') { fit(r, A('x-orb0'), x, y, S * 0.5 * (1 + pop), hold, 0, 1, T(c1)); star(1.3); hoops(2 + (lv > 1 ? 1 : 0), 1.6); }
  else star(1.35);
  // 3. 白い芯は、当たった一瞬だけ
  if (q < 80 && glow && !soft) pic(r, glow, x, y, S * 0.62, S * 0.62, 0.85 * (1 - q / 80), 0, 1, T('#ffffff'));
  // 4. 足もとへ広がる輪
  if (lv > 0) { const e = ease(q / (300 + lv * 90)); pic(r, A('x-hoop'), x, y + s * 0.42, S * (0.5 + 1.9 * e), S * (0.5 + 1.9 * e) * 0.3, 0.95 * (1 - e), 0, 1, T(c1)); }
  // 5. 技に合った物が飛び散って落ちる(余韻)
  for (let i = 0, m = [4, 9, 14, 24][lv]; i < m; i++) { const a = rnd(seed + i) * Math.PI * 2, u = v, d = (0.55 + 0.75 * rnd(seed + i * 3)) * S * (0.22 + 0.78 * ease(u * 1.5)); battleFxBoostBit(r, what.bits[i % what.bits.length], i, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85 - s * 0.25 * Math.sin(Math.min(1, u * 1.3) * Math.PI) + s * 0.9 * u * u, s * (0.11 + 0.13 * rnd(seed + i * 5)) * (1 + lv * 0.12) * (1 - 0.35 * u), Math.min(1, (1 - u) * 2.2), a + (rnd(i) - 0.5) * 9 * u, c1); }
};
const BATTLE_FX_BOOST_BITS = Object.freeze({ rock: ['ks0', 'ks1', 'ks2', 'ks3'], ice: ['is0', 'is1', 'is2', 'is3'], orb: ['x-orb0', 'x-orb1', 'x-orb2', 'x-orb3'] });
const battleFxBoostBit = (r, n, i, x, y, z, a, rot, col) => { const L = BATTLE_FX_BOOST_BITS[n], yel = n === 'dropY', sp = r.sprite('acts', L ? L[i % L.length] : `x-${yel ? 'drop' : n}`), still = n === 'note1' || n === 'note2' || n === 'heart'; BFI.fit(r, sp, x, y, z * (n === 'puff' ? 1.7 : n === 'glint' ? 1.2 : L ? 1.4 : 1), n === 'puff' ? a * 0.6 : a, still ? Math.sin(rot) * 0.4 : rot, n === 'glint' ? 1 : 0, n === 'glint' ? battleFxBoostTint(col) : yel ? battleFxBoostTint('#ffd257', 0.8) : 0); };
// 画面いっぱいに押し寄せる波(全体攻撃)。y0 → y1 へ横1列で進み、端は濃く・後ろへ薄く続く。u = 進んだ割合(0〜1)
const battleFxBoostWave = (r, u, { W, y0, y1, elem, what, t = 0 }) => {
  const L = BATTLE_FX_BOOST_ELEM_LOOK[elem]; if (!L || u <= 0 || u >= 1.35) return; const { pic, fit, ease, rnd } = BFI, A = (n) => r.sprite('acts', n), T = (h) => battleFxBoostTint(h), sound = what.k === 'sound', body = BATTLE_FX_BOOST_ELEM_LOOK[BATTLE_FX_BOOST_WHAT_ELEM[what.k]] || (what.wet ? L : null), f = u > 1 ? 1 - (u - 1) / 0.35 : Math.min(1, u * 5), at = (v) => y0 + (y1 - y0) * v;
  const e = Math.min(1, u) ** 1.35, big = 0.55 + 0.6 * e;
  if (sound) for (let i = 0; i < 5; i++) { const v = u * 1.25 - i * 0.13; if (v <= 0 || v > 1.25) continue; const w = W * (0.35 + 1.5 * v), y = at(Math.min(1.1, v)); pic(r, A('x-hoop'), W / 2, y, w, w * 0.42, 0.95 * Math.min(1, (1.25 - v) * 3), 0, 1, T(L.col[i % 2])); pic(r, A('x-hoop'), W / 2, y, w * 0.86, w * 0.34, 0.5 * Math.min(1, (1.25 - v) * 3), 0, 1, T(L.col[2])); }
  if (!body) { // 音・花びら・岩・星など、技に合った物が横いっぱいに飛んでくる
    pic(r, A('x-nova'), W / 2, at(e), W * 2, W * 0.6 * big, 0.45 * f, 0, 1, T(L.col[2]));
    for (let i = 0; i < 34; i++) { const v = u * 1.3 - rnd(i * 3) * 0.42; if (v <= 0 || v > 1.12) continue; const x = W * (0.5 + (rnd(i) - 0.5) * (0.5 + 0.75 * v)); battleFxBoostBit(r, what.bits[i % what.bits.length], i, x + Math.sin(t / 90 + i) * 9, at(v), W * (0.07 + 0.09 * rnd(i + 7)) * (0.6 + 0.7 * v), Math.min(1, (1.12 - v) * 5) * f, i + t / 140, L.col[1]); }
    return;
  }
  for (let row = 2; row >= 0; row--) { const y = at(e) - row * W * 0.13 * big, a = f * [1, 0.7, 0.4][row], m = 5, s = W * 0.44 * big * (1 - row * 0.12); if (row === 0) pic(r, A('x-nova'), W / 2, y, W * 2.1, W * 0.7 * big, 0.6 * f, 0, 1, T(L.col[2])); for (let i = 0; i < m; i++) { const x = W * (i + 0.5 + (row % 2 ? 0.35 : 0) - 0.15) / (m - 0.3), up = Math.sin(t / 70 + i * 1.9 + row) * W * 0.02; fit(r, r.sprite(body.set, body.up[(i + row) % body.up.length]), x, y + up, s, a, 0, 0, 0); } }
};
// 体が砕ける。sp = その体の絵(actor)、box = 真ん中と大きさ。q = 砕け始めてからの ms
const battleFxBoostShatter = (r, q, sp, { x, y, w, h }, elem, len = 900) => {
  if (!sp || q < 0 || q > len) return; const C = (BATTLE_FX_BOOST_ELEM_LOOK[elem] || BATTLE_FX_BOOST_ELEM_LOOK.light).col, { rnd, ease } = BFI, nx = 9, ny = 10, cw = w / nx, ch = h / ny, u = q / len, hot = Math.max(0, 1 - q / 200);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i, dx = (i + 0.5) / nx - 0.5, dy = (j + 0.5) / ny - 0.5, late = 0.16 * rnd(n), v = Math.max(0, Math.min(1, (u - late) / (1 - late))), d = ease(v), px = x + dx * w * (1 + 1.5 * d) + (rnd(n + 9) - 0.5) * w * 0.5 * d, py = y + dy * h * (1 + 0.9 * d) - h * (0.28 + 0.5 * rnd(n + 4)) * d + h * 0.55 * v * v, a = Math.min(1, (1 - v) * 1.9), z = 1.05 * (1 - 0.72 * v);
    r.save(); r.translate(px, py); r.rotate((rnd(n + 2) - 0.5) * 7 * v); r.alpha = a; r.tint = hot > 0 ? battleFxBoostTint(C[0], 0.8 * hot) : 0; r.scale(1 - v + v * Math.cos(rnd(n + 6) * 6 + v * 15), 1); r.draw(sp, -cw * z / 2, -ch * z / 2, cw * z, ch * z, sp.w * i / nx, sp.h * j / ny, sp.w / nx, sp.h / ny); r.add = 1; r.alpha = a * (0.22 + 0.6 * hot); r.tint = battleFxBoostTint(C[1]); r.draw(sp, -cw * z / 2, -ch * z / 2, cw * z, ch * z, sp.w * i / nx, sp.h * j / ny, sp.w / nx, sp.h / ny); r.restore(); }
  r.alpha = 1; r.add = 0; r.tint = 0;
};
// 見せ場の背景: 属性の色 + 当たる所から広がる光の筋。1回だけ塗って、動かすのは濃さと変形だけ。返す物を呼ぶ側で動かす
//   光の筋の絵は属性ごとに1回だけ描いて使い回す(3枚まで。戦いを出る時に battleFxBoostSceneDrop で手放す)
const battleFxBoostRays = new Map();
const battleFxBoostSceneDrop = () => { battleFxBoostRays.forEach((c) => { c.width = c.height = 1; }); battleFxBoostRays.clear(); };
const battleFxBoostRay = (elem) => {
  const had = battleFxBoostRays.get(elem); if (had) return had; const C = (BATTLE_FX_BOOST_ELEM_LOOK[elem] || BATTLE_FX_BOOST_ELEM_LOOK.light).col;
  const rays = document.createElement('canvas'), n = 400, R = n / 2; rays.width = rays.height = n; const g = rays.getContext('2d'), wedge = (a, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(R, R); g.arc(R, R, R, a, a + w); g.fill(); };
  for (let i = 0; i < 15; i++) { const a = i * Math.PI / 7.5; wedge(a + BFI.rnd(i) * 0.12, 0.045 + 0.05 * BFI.rnd(i + 5), `${C[2]}7a`); wedge(a + 0.2 + BFI.rnd(i + 9) * 0.1, 0.018, `${C[1]}66`); }
  const fade = g.createRadialGradient(R, R, R * 0.08, R, R, R); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.28, '#000'); fade.addColorStop(0.7, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0, 0, n, n);
  if (battleFxBoostRays.size > 2) { const [k, c] = battleFxBoostRays.entries().next().value; c.width = c.height = 1; battleFxBoostRays.delete(k); }
  battleFxBoostRays.set(elem, rays); return rays;
};
//   far … 画面の対角の長さ。呼ぶ側が、画面に手を入れる前に測って渡す(ここで window.innerWidth を読むと、画面の並べ直しがもう1回起きて止まる)
const battleFxBoostScene = (elem, fx, fy, far) => {
  const C = (BATTLE_FX_BOOST_ELEM_LOOK[elem] || BATTLE_FX_BOOST_ELEM_LOOK.light).col, mk = (css) => { const e = document.createElement('i'); e.className = 'bfi-scene'; e.style.cssText = `position:absolute;pointer-events:none;${css}`; return e; };
  const back = mk(`inset:-30px;opacity:0;background:radial-gradient(90% 60% at ${fx}% ${fy}%,${C[3]},${C[4]} 88%);will-change:opacity`);
  // 光の筋は、小さい絵(400px)に1回だけ描いて引き伸ばす(大きな面の型抜きは、毎コマの塗りが重い)
  const rays = battleFxBoostRay(elem), n = rays.width, R = n / 2; rays.className = 'bfi-scene';
  rays.style.cssText = `position:absolute;pointer-events:none;left:${fx}%;top:${fy}%;width:${n}px;height:${n}px;margin:${-R}px 0 0 ${-R}px;will-change:transform`;
  back.appendChild(rays); return { back, rays, z: far / R };
};
