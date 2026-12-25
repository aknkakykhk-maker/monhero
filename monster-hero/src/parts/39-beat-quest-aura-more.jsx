// ============================================================
// ビートクエストの「効果の見え方」の続き(39-beat-quest-aura.jsx の表へ足す)。守りの強化・毎ラウンド回復・復活・延びる・使い切る・攻撃ダウン・属性の弱み・刈り取る・かばう・守りの幕・ガッツ
//   形も動きも効果ごとに変える。書き方と時刻の決まりは 39-beat-quest-aura.jsx の頭と同じ
// ============================================================
Object.assign(BEAT_QUEST_AURA_WORDS, {
  defUp: ['守りアップ', '#eaf8ff', '#46a8ff', '#06224e'], regen: ['毎ラウンド回復', '#fbffe0', '#8ed94a', '#1c3f08'], revive: ['復活', '#fffbe6', '#ffb52e', '#4e2400'], longBuff: ['強化が延びた', '#fffbe0', '#f2b21e', '#432600'],
  spendBuff: ['強化を使い切った', '#ffffff', '#ff5a4a', '#3a0410'], atkDown: ['攻撃ダウン', '#eef2ff', '#7d92c8', '#131a38'], elWeak: ['属性の弱み', '#ffeaff', '#ff62c8', '#40062e'], spendWeak: ['弱体を刈り取った', '#f0ffe8', '#9a4bff', '#1c0638'], longWeak: ['弱体が延びた', '#f4e6ff', '#a054ff', '#22063e'],
  cover: ['かばう', '#f2faff', '#5f8fe0', '#0a1c44'], wall: ['守りの幕', '#fdf6ff', '#8f7cff', '#1a1050'], teamGuts: ['ガッツ回復', '#fffbe0', '#ff9a1a', '#4a1c00'],
});
BEAT_QUEST_AURA_ART.push(() => {
  const T = MSX_FX_TEX, TAU = Math.PI * 2, lin = (x, a, b, c, d, st) => { const g = x.createLinearGradient(a, b, c, d); st.forEach(([p, k]) => g.addColorStop(p, k)); return g; }, poly = (x, P) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); };
  // 光の羽根
  T.aqFeather = [70, 170, (x) => { x.translate(35, 0); x.fillStyle = lin(x, 0, 0, 0, 170, [[0, '#fff'], [0.6, '#fff3cc'], [1, 'rgba(255,196,80,.5)']]); x.beginPath(); x.moveTo(0, 3); x.bezierCurveTo(34, 36, 30, 104, 5, 146); x.lineTo(0, 168); x.lineTo(-5, 146); x.bezierCurveTo(-30, 104, -34, 36, 0, 3); x.fill(); x.strokeStyle = 'rgba(214,150,40,.7)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 48 + i * 11); x.lineTo(s * 22, 28 + i * 11); x.stroke(); } x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 14); x.lineTo(0, 164); x.stroke(); }];
  // 三日月の刃(刈り取る)
  T.aqCres = [320, 320, (x) => { const c = (r, dx, f) => { x.fillStyle = f; x.beginPath(); x.arc(160, 160, r, -2.5, 0.9); x.arc(160 + dx, 160 + dx * 0.8, r * 0.88, 0.75, -2.35, true); x.closePath(); x.fill(); }; x.filter = 'blur(9px)'; c(148, 22, 'rgba(255,255,255,.75)'); x.filter = 'none'; c(144, 16, lin(x, 20, 20, 250, 250, [[0, 'rgba(255,255,255,.2)'], [0.45, '#fff'], [1, '#fff']])); }];
  // しるし(属性の弱み): 割れた結晶と、狙いの線
  T.aqPrism = [200, 220, (x) => { x.translate(100, 110); x.lineJoin = 'round'; const L = [[-6, -100], [-62, -28], [-40, 62], [-6, 98], [-16, 30], [4, -20]], R = [[6, -100], [62, -28], [40, 62], [6, 98], [-4, 34], [16, -16]]; for (const [P, a, b] of [[L, '#ffe6ff', '#c42a9a'], [R, '#ff9ae2', '#6a1078']]) { poly(x, P); x.strokeStyle = '#2c0428'; x.lineWidth = 12; x.stroke(); x.fillStyle = lin(x, -60, -100, 60, 100, [[0, '#fff'], [0.35, a], [1, b]]); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3.5; x.stroke(); } }];
  T.aqSight = [300, 300, (x) => { x.translate(150, 150); x.strokeStyle = x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 128, i / 3 * TAU + 0.2, (i + 1) / 3 * TAU - 0.2); x.stroke(); x.save(); x.rotate((i + 0.03) / 3 * TAU); poly(x, [[142, 0], [104, -13], [104, 13]]); x.fill(); x.restore(); } x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 112, 0, TAU); x.stroke(); }];
  // 光の頁(守りの幕): 五線と符が書かれた札
  T.aqPage = [110, 150, (x) => { x.fillStyle = lin(x, 0, 0, 110, 150, [[0, 'rgba(255,255,255,.92)'], [1, 'rgba(178,164,255,.8)']]); x.fillRect(5, 5, 100, 140); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(5, 5, 100, 140); x.strokeStyle = x.fillStyle = 'rgba(74,48,190,.85)'; x.lineWidth = 1.8; for (const y of [30, 86]) { for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(14, y + i * 7); x.lineTo(96, y + i * 7); x.stroke(); } for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(28 + i * 26, y + 22 - ((i * 13 + y) % 19), 6, 4.4, -0.3, 0, TAU); x.fill(); x.fillRect(32 + i * 26, y - 4 - ((i * 13 + y) % 19), 2.2, 26); } } }];
  // 太鼓の面のひびき(ガッツ)
  T.aqDrum = [300, 300, (x) => { x.translate(150, 150); x.strokeStyle = '#fff'; for (const [r, w, a] of [[138, 12, 1], [112, 4, 0.8], [84, 7, 0.9], [52, 3, 0.7]]) { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } x.globalAlpha = 1; x.fillStyle = '#fff'; for (let i = 0; i < 24; i++) { x.save(); x.rotate(i / 24 * TAU); x.beginPath(); x.arc(125, 0, 4.5, 0, TAU); x.fill(); x.restore(); } }];
});
// 使う小道具
const beatQuestAuraRope = (c, X, Y, rx, ry, u0, u1, w, a, col, front) => { const P = [], put = () => { if (P.length > 1) { c.add = 1; msxStrip(c, P, w * 3.4, w * 3.4, 'halo', a * 0.7, a * 0.7, col); c.add = 0; msxStrip(c, P, w * 0.6, w * 0.6, 'flat', a, a, '#ffffff'); } P.length = 0; }; for (let i = 0; i <= 26; i++) { const an = msxLp(u0, u1, i / 26) * Math.PI * 2, s = Math.sin(an); if ((s >= 0) === front) P.push([X + Math.cos(an) * rx, Y + s * ry]); else put(); } put(); };
const beatQuestAuraHop = (p, k, h, z = 1) => { const v = msxHop(k, 0, 300), d = msxDec(k, 0, 140), l = msxHop(k, 300, 180); return { ...p, y: (p.y || 0) - v * h, sx: (p.sx || 1) * (1 + (0.1 * d - 0.05 * v + 0.07 * l) * z), sy: (p.sy || 1) * (1 + (0.09 * v - 0.12 * d - 0.08 * l) * z) }; };
const beatQuestAuraShield = (c, x, y, z, a, r = 0) => msxPic(c, 'aqShW', x, y, z, a, r);
// 弱体をかけられた敵は、技で打ち上げられても足を地面に戻す(効果が体から離れないように)
const beatQuestAuraPlant = (p, k) => { const g = 1 - msxEz(msxPr(k, 0, 90)); return k > 0 ? { ...p, y: (p.y || 0) * g, spin: (p.spin || 0) * g } : p; };
Object.assign(BEAT_QUEST_AURA_KINDS, {
  // 守りの強化: 小さい盾が左右から次々に閉じて体を囲み(顔より下)、最後の1枚で「がちん」と鳴って、頭の上に大きい盾がともる
  defUp: {
    at: 330, stop: 90, end: 1150, team: true, tex: ['aqShW', 'aqGlint', 'aqRing'], col: ['#1f7dff', '#8ed4ff', '#fff2c4'],
    se: [[60, 'mb-p-clang', -17], [150, 'mb-p-clang', -16], [240, 'mb-p-clang', -15], [330, 'bt-guard', -5], [334, 'mb-p-clang', -9], [350, 'bq-low-1', -9]],
    pose: (p, q, i) => { const k = q - 330 - i * 20; return k > 0 ? { ...p, sx: (p.sx || 1) * (1 + 0.1 * msxDec(k, 0, 260)), sy: (p.sy || 1) * (1 - 0.1 * msxDec(k, 0, 260)) } : p; },
    ground(c, o, q, i) { const out = 1 - msxPr(q, 860, 280), k = q - 330, h = o.h; beatQuestAuraKit.add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.2, 0.6 * out * msxCl(q / 200), 0, 1, 1, this.col[0]); if (k > 0) msxPic(c, 'ring', 0, 0, h * (1 + 1.9 * msxO3(k / 420)), 1 - msxPr(k, 0, 420), 0, 1, 1, this.col[1]); }); },
    plates(c, o, q, i, near) { const h = o.h, out = 1 - msxPr(q, 900, 230), k = q - 330, rx = Math.max(o.w * 0.5, h * 0.42), Y = o.y + o.up - h * 0.21; for (let j = 0; j < 8; j++) { const s = j % 2 ? 1 : -1, n = j >> 1, an = Math.PI / 2 + s * (0.42 + n * 0.72), f = Math.sin(an) >= 0; if (f !== near) continue; const u = msxI3((q - 20 - j * 34 - i * 12) / 130), D = (1 - u) * h * 1.5, out2 = msxEz(msxPr(k, 520, 300)) * h * 0.2; if (u <= 0) continue; msxPic(c, 'aqShW', o.x + Math.cos(an) * (rx + D + out2), Y + Math.sin(an) * h * 0.10 - D * 0.25, h * 0.40 * (0.84 + 0.16 * Math.sin(an)), Math.min(1, u * 1.6) * out, s * 0.7 * (1 - u) - Math.cos(an) * 0.1, Math.max(0.42, Math.abs(Math.sin(an))), 1); } },
    back(c, o, q, V, i) { this.plates(c, o, q, i, false); },
    front(c, o, q, V, i) { const K = beatQuestAuraKit, C = this.col, k = q - 330 - i * 20, h = o.h, y = o.y + o.up - h * 0.45; if (q < 0) return; this.plates(c, o, q, i, true); if (k <= 0) return; V.body(o.id, 0.4 * msxDec(k, 0, 220), '!#cfeaff'); const u = msxBk(k / 130), sz = h * 0.46, top = Math.max(o.y + o.up - h - sz * 0.42 - h * 0.05 * msxO3(k / 500), V.eye ? (V.H * 0.14 - V.eye.ty) / V.eye.z + sz * 0.5 : -1e9); K.add(c, () => msxPic(c, 'orb', o.x, top, sz * 1.8, 0.5 * (1 - msxPr(q, 970, 160)), 0, 1, 1, C[0])); beatQuestAuraShield(c, o.x, top, sz * Math.max(0.1, u), 1 - msxPr(q, 970, 160)); K.burst(c, o.x, y, k, h * 0.32, C[0], C[1], 8, i * 3); K.add(c, () => { const v = msxPr(k, 90, 260); if (v > 0 && v < 1) msxPic(c, 'aqGlint', o.x - sz * 0.2, top - sz * 0.3, sz * 0.7 * Math.sin(Math.PI * v), 1, 0.3, 1, 1, '#ffffff'); K.motes(c, k, 8, { k: 'aqGlint', x: o.x, y, v: h, g: h * 0.3, life: 560, s: h * 0.12, c: [C[2], C[1]], sd: i * 5 }); }); },
  },
  // 毎ラウンド回復: 鈴の音の輪が上から3つ降り、足もとの若葉が1つずつ育って、葉の冠になる
  regen: {
    at: 440, stop: 50, end: 1180, team: true, tex: ['aqLeaf', 'aqBloom', 'aqGlint'], col: ['#6cc82c', '#d4ff8a', '#fff9c8'],
    se: [[0, 'mb-p-bell', -10], [170, 'mb-p-bell', -11], [340, 'mb-p-bell', -11], [440, 'mb-p-sprout', -6], [460, 'cb-heal', -8]],
    pose: (p, q, i) => { let s = 0; for (const t of [120, 290, 440]) s += msxHop(q - i * 25, t, 190); return { ...p, y: (p.y || 0) - s * 6, r: (p.r || 0) + 0.05 * Math.sin(q / 85) * msxEnv(q, 60, 900, 120, 200) }; },
    ground(c, o, q, i) { const h = o.h, out = 1 - msxPr(q, 860, 300); beatQuestAuraKit.add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.1, 0.45 * out * msxCl(q / 200), 0, 1, 1, this.col[0]); for (let j = 0; j < 3; j++) { const u = (q - 120 - j * 170 - i * 25) / 520; if (u > 0 && u < 1) msxPic(c, 'ring', 0, 0, h * (0.4 + 2.2 * msxO3(u)), 1 - u, 0, 1, 1, this.col[j % 2 ? 2 : 1]); } }); },
    wreath(c, o, q, i, near) { const h = o.h, k = q - 440 - i * 25, out = 1 - msxPr(q, 930, 220); if (k <= 0) return; const u = msxBk(k / 200); for (let j = 0; j < 10; j++) { const an = j / 10 * Math.PI * 2 + q / 700, s = Math.sin(an); if ((s >= 0) !== near) continue; msxPic(c, 'aqLeaf', o.x + Math.cos(an) * h * 0.34 * u, o.y + o.up - h * 1.06 + s * h * 0.1, h * 0.24 * u, out, Math.cos(an) * 1.1, 0.75, 1); } },
    back(c, o, q, V, i) { if (q < 0) return; const h = o.h; this.wreath(c, o, q, i, false); // 足もとの若葉
      const out = 1 - msxPr(q, 900, 250); for (let j = 0; j < 7; j++) { const u = msxBk(msxPr(q - i * 25, 110 + j * 55, 170)); if (u > 0) msxPic(c, 'aqLeaf', o.x + (j / 6 - 0.5) * h * 1.25, o.y - h * 0.13 * u + 3, h * 0.36 * u, out, (j / 6 - 0.5) * 1.5 + 0.08 * Math.sin(q / 120 + j), 0.8, 1); } },
    front(c, o, q, V, i) { if (q < 0) return; const K = beatQuestAuraKit, h = o.h, C = this.col, k = q - 440 - i * 25; K.add(c, () => { for (let j = 0; j < 3; j++) { const u = (q - j * 170 - i * 25) / 260; if (u > 0 && u < 1) for (const [z, t, a] of [[1, C[0], 0.8], [0.93, C[2], 0.9]]) msxPic(c, 'ring', o.x, o.y - h * (1.5 - 1.5 * msxEz(u)), h * 1.25 * z, a * Math.sin(Math.PI * u), 0, 1, 0.26, t); } });
      this.wreath(c, o, q, i, true); if (k > 0) { V.body(o.id, 0.32 * msxDec(k, 0, 260), '!#eaffc0'); K.burst(c, o.x, o.y + o.up - h * 1.04, k, h * 0.24, C[0], C[2], 7, i); K.add(c, () => K.motes(c, k, 9, { k: 'aqGlint', x: o.x, y: o.y - h * 0.3, w: h, v: h * 0.9, sp: 1, g: -h * 0.2, life: 760, lag: 200, s: h * 0.13, c: [C[2], C[1]], sd: i * 9 })); } },
  },
  // 復活: 倒れた影へ光の柱が落ち、羽根が開いて体を抱き起こす。だれが起きたかは risen
  revive: {
    at: 430, stop: 100, end: 1200, team: true, tex: ['aqFeather', 'aqShaft', 'aqGlint', 'aqBloom'], col: ['#ff9a1c', '#ffe08a', '#fffdf0'],
    se: [[40, 'mb-p-pillar', -9], [430, 'bt2-b-holy', -6], [450, 'mb-p-feather', -8]], who: (V, risen) => [risen || V.mates[0] || V.sd],
    pose: (p, q) => { if (q > 1000) return p; const u = msxEz(msxPr(q, 170, 260)), k = q - 430, v = msxEz(msxPr(k, 0, 160)) * (1 - msxEz(msxPr(k, 330, 260))); return { ...p, y: (p.y || 0) - 34 * (u * (1 - msxPr(k, 330, 260)) + 0.3 * v), r: (p.r || 0) + 1.35 * (1 - u), sy: (p.sy || 1) * (1 + 0.07 * v) }; },
    ground(c, o, q) { const h = o.h, out = 1 - msxPr(q, 900, 280), k = q - 430; if (q > 0) beatQuestAuraKit.add(c, () => { msxPic(c, 'aqBloom', 0, 0, h * (0.8 + 1.2 * msxO3(k / 200)), 0.9 * out * msxCl(q / 120), q / 1500, 1, 1, this.col[1]); msxPic(c, 'orb', 0, 0, h * 2.4, 0.6 * out, 0, 1, 1, this.col[0]); }); },
    back(c, o, q) { if (q < 0) return; const K = beatQuestAuraKit, h = o.h, C = this.col, k = q - 430, out = 1 - msxPr(q, 940, 250), y = o.y + o.up - h * 0.55; K.add(c, () => { for (const [w, t, a] of [[1.3, C[0], 0.8], [0.5, C[2], 0.8]]) msxPic(c, 'aqShaft', o.x, o.y - h * 1.5, h * 3.2, a * out * msxO3(q / 130), 0, w, 1, t); }); if (k > -150) for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const u = msxBk(msxPr(k, -150 + j * 22, 190)), flap = 0.16 * Math.sin(k / 80) * msxPr(k, 100, 100); msxPic(c, 'aqFeather', o.x + s * h * (0.2 + 0.115 * j) * u, y - h * (0.34 - 0.075 * j) * u, h * (0.92 - 0.075 * j) * u, out, s * (0.35 + 0.27 * j + flap) * u, 1, 1); } },
    front(c, o, q, V) { if (q < 0) return; const K = beatQuestAuraKit, h = o.h, C = this.col, k = q - 430, y = o.y + o.up - h * 0.5; V.body(o.id, 0.85 * (1 - msxEz(msxPr(q, 170, 330))), '!#3a3450'); if (k <= 0) return; V.body(o.id, 0.7 * msxDec(k, 0, 280), '!#fff3cc'); K.burst(c, o.x, y, k, h * 0.5, C[0], C[1], 12, 3); for (let j = 0; j < 9; j++) { const u = (k - j * 40) / 760; if (u > 0 && u < 1) msxPic(c, 'aqFeather', o.x + (K.H(j) - 0.5) * h * 2 + Math.sin(u * 7 + j) * h * 0.13, y - h * (0.9 - 1.3 * u), h * 0.24, msxEnv(u, 0, 1, 0.15, 0.3), Math.sin(u * 6 + j) * 0.9, 1, 1); } },
  },
  // 強化が延びる: 体のまわりの拍の輪がもう1周まき戻り、針が「かちっ」と1つ進む。いまの光がもう1度燃える
  longBuff: {
    at: 360, stop: 70, end: 1060, team: true, tex: ['aqRing', 'aqGlint', 'aqBlade'], col: ['#e88a10', '#ffd35a', '#fffbe0'],
    se: [[30, 'mb-p-clock', -7], [150, 'mb-p-spin', -13], [360, 'mb-p-ring-metal', -7], [370, 'mb-p-light-on', -9]],
    pose: (p, q, i) => beatQuestAuraHop(p, q - 360 - i * 25, 9),
    ring(c, o, q, i, near) { const h = o.h, C = this.col, u = msxEz((q - i * 25) / 360), out = 1 - msxPr(q, 800, 260), k = q - 360 - i * 25, Y = o.y + o.up - h * 0.42, rx = Math.max(o.w * 0.62, h * 0.56) * (1 + 0.16 * msxDec(k, 0, 220)), ry = rx * 0.27; if (u <= 0) return; beatQuestAuraRope(c, o.x, Y, rx, ry, 0.25, 0.25 - 0.999 * u, h * 0.045, out, C[0], near); for (let j = 0; j < 12; j++) { const f = j / 12; if (f > u) continue; const an = (0.25 - f) * Math.PI * 2, s = Math.sin(an); if ((s >= 0) === near) beatQuestAuraKit.add(c, () => msxPic(c, 'aqGlint', o.x + Math.cos(an) * rx * 1.12, Y + s * ry * 1.12, h * (0.15 + 0.12 * msxDec(k, 0, 200)), out, 0, 1, 1, C[1])); } },
    back(c, o, q, V, i) { this.ring(c, o, q, i, false); const k = q - 360 - i * 25, h = o.h; if (k > 0) beatQuestAuraKit.add(c, () => { for (let j = 0; j < 5; j++) { const f = j / 2 - 1, L = h * (1.45 - 0.5 * Math.abs(f)) * msxO3(k / 80) * (1 - 0.7 * msxPr(k, 130, 420)); msxPic(c, 'aqBlade', o.x + f * h * 0.42, o.y - L * 0.5, L, 1 - msxPr(k, 380, 250), f * 0.18, 1, 1, this.col[1]); } }); },
    front(c, o, q, V, i) { this.ring(c, o, q, i, true); const K = beatQuestAuraKit, h = o.h, k = q - 360 - i * 25, C = this.col, Y = o.y + o.up - h * 0.42; if (q > 0 && k < 160) { const u = msxEz((q - i * 25) / 360), an = (0.25 - u) * Math.PI * 2, rx = Math.max(o.w * 0.62, h * 0.56); K.add(c, () => { msxPic(c, 'orb', o.x + Math.cos(an) * rx, Y + Math.sin(an) * rx * 0.27, h * 0.42, 1 - msxPr(k, 0, 160), 0, 1, 1, C[1]); msxPic(c, 'dot', o.x + Math.cos(an) * rx, Y + Math.sin(an) * rx * 0.27, h * 0.13, 1 - msxPr(k, 0, 160)); }); } if (k > 0) { V.body(o.id, 0.4 * msxDec(k, 0, 240), '!#ffe08a'); K.burst(c, o.x, Y + h * 0.15, k, h * 0.26, C[0], C[1], 7, i); } },
  },
  // 弱体が延びる: 紫の輪が敵の体に2本はまり、締まって錠がかかる
  longWeak: {
    at: 300, stop: 90, end: 1080, team: false, tex: ['aqGlint'], col: ['#7a2cff', '#c79aff', '#f6eaff'],
    se: [[40, 'mb-p-spin', -11], [170, 'mb-p-chain', -8], [300, 'mb-p-clang', -6], [312, 'bt2-b-dark', -10]],
    pose: (p0, q) => { const p = beatQuestAuraPlant(p0, q), k = q - 300, v = msxPr(k, 0, 60) * (1 - msxEz(msxPr(k, 420, 260))); return k > 0 ? { ...p, sx: (p.sx || 1) * (1 - 0.13 * v), sy: (p.sy || 1) * (1 + 0.05 * v), x: (p.x || 0) + Math.sin(k / 17) * 6 * msxDec(k, 0, 330) } : p; },
    hoops(c, o, q, near) { const h = o.h, u = msxI3(q / 300), k = q - 300, out = 1 - msxPr(q, 860, 200); for (let j = 0; j < 3; j++) { const rx = Math.max(o.w * 0.5, h * 0.4) * msxLp(2.5, 0.96, msxCl(u * 1.2 - j * 0.1)) * (1 + 0.1 * msxDec(k, 60, 220)); beatQuestAuraRope(c, o.x, o.y + o.up - h * (0.24 + 0.25 * j), rx, rx * 0.26, q / 500 + j * 0.3, q / 500 + j * 0.3 + 0.97, h * 0.045, out * msxCl(q / 90), this.col[0], near); } },
    back(c, o, q) { if (q < 0) return; const h = o.h, k = q - 300; if (k > 0) beatQuestAuraKit.add(c, () => msxPic(c, 'orb', o.x, o.y - h * 0.5, h * 2, 0.8 * msxDec(k, 0, 380), 0, 1, 1, this.col[0])); this.hoops(c, o, q, false); },
    front(c, o, q, V) { if (q < 0) return; const K = beatQuestAuraKit, h = o.h, k = q - 300, C = this.col; this.hoops(c, o, q, true); if (k > 0) { V.body(o.id, 0.4 * (1 - msxPr(k, 400, 260)), '!#5a22b0'); for (let j = 0; j < 3; j++) K.burst(c, o.x + (j - 1) * o.w * 0.1, o.y - h * (0.24 + 0.25 * j) + h * 0.1, k - j * 45, h * 0.26, C[0], C[1], 7, j); } },
  },
  // 強化を使い切る: 当たる前に、まわりの光が刃の一点へ吸い込まれて静まる → 画面を断つ一本 → 遅れて裂ける
  spendBuff: {
    at: 130, stop: 0, end: 1100, team: false, dimFrom: -640, dimBy: 0.72, tex: ['aqGlint'], col: ['#ff2a1a', '#ffb25a', '#ffffff'],
    se: [[-600, 'mb-p-gather-l', -9], [0, 'mb-p-cut-thin', -5], [130, 'mb-p-cut-l', -5], [140, 'bt2-b-slash', -8], [150, 'bq-low-3', -8]],
    pose: (p, q) => { const k = q - 130; if (q < 0) return p; if (k < 0) return { ...p, x: 0, y: 0, r: 0, spin: 0, sx: 1, sy: 1 }; return { ...p, x: (p.x || 0) + 20 * msxDec(k, 0, 420), r: (p.r || 0) + 0.12 * msxDec(k, 0, 420) }; },
    back(c, o, q, V) { const k = q - 130; if (k > 0) beatQuestAuraKit.add(c, () => { msxPic(c, 'rays', o.x, o.y - o.h * 0.5, Math.max(V.W, V.H) * 1.3, 0.55 * msxDec(k, 0, 380), 0.3, 1, 1, this.col[0]); msxPic(c, 'orb', o.x, o.y - o.h * 0.5, o.h * 2, 0.85 * msxDec(k, 0, 420), 0, 1, 1, this.col[0]); }); },
    front(c, o, q, V) {
      const K = beatQuestAuraKit, C = this.col, h = o.h, k = q - 130, me = V.at(V.sd), S = V.sd[0] === 'A' ? 1 : -1, px = me.x + S * me.w * 0.3, py = me.y + me.up - me.h * 0.5;
      if (q < 0) { const u = msxPr(q, -640, 560); if (u <= 0) return; K.gather(c, px, py, me.h * 1.5, u, 26, C[1], 5); K.add(c, () => { ['#ff4a2a', '#3f9bff', '#6be04a'].forEach((t, j) => { const v = msxI3(u), an = j * 2.1 + u * 9, R = me.h * 0.95 * (1 - v); for (let n = 0; n < 5; n++) { const a2 = an - n * 0.2; msxPic(c, 'orb', px + Math.cos(a2) * R, py + Math.sin(a2) * R * 0.6, me.h * (0.34 - n * 0.05), (1 - n * 0.18) * (u < 1 ? 1 : 0), 0, 1, 1, t); } msxPic(c, 'dot', px + Math.cos(an) * R, py + Math.sin(an) * R * 0.6, me.h * 0.11, u < 1 ? 1 : 0); }); const g = msxPr(q, -190, 90); msxPic(c, 'orb', px, py, me.h * 0.8 * g, g, 0, 1, 1, C[0]); msxPic(c, 'aqGlint', px, py, me.h * 1.15 * g * (1 - 0.5 * msxPr(q, -80, 80)), g, 0, 1, 1); }); return; }
      const X = o.x, Y = o.y - h * 0.52, L = Math.max(V.W, V.H) * 0.72, A = [X - L, Y + L * 0.42], B = [X + L, Y - L * 0.42], g = msxO3(q / 70), w = h * (k < 0 ? 0.03 : 0.1 * (1 - msxEz(msxPr(k, 60, 260)))); if (w > 0.3) K.add(c, () => msxBlade(c, A, msxMix2(A, B, g), w, 1, C[0], 0.02));
      if (k < 0) return; V.body(o.id, 0.5 * msxDec(k, 0, 170), '!#ffd0b0'); K.burst(c, X, Y, k, h * 0.36, C[0], C[1], 9, 2); for (let j = 0; j < 3; j++) { const v = k - 60 - j * 55, r = h * (0.9 + 0.2 * j), a = [-0.95, 0.35, -0.2][j]; if (v > 0 && v < 260) K.add(c, () => msxBlade(c, [X - Math.cos(a) * r, Y - Math.sin(a) * r], [X + Math.cos(a) * r, Y + Math.sin(a) * r], h * 0.07 * (1 - msxPr(v, 40, 220)), 1, C[0], 0.05)); }
      K.add(c, () => K.motes(c, k, 20, { k: ['aqGlint', 'dot'], x: X, y: Y, v: h * 1.7, g: h * 0.5, life: 640, s: h * 0.13, c: ['#ff5a3a', '#5aa8ff', '#8af06a', '#fff'], sd: 4 }));
    },
  },
  // 弱体を刈り取る: 三日月の刃が敵を薙ぎ、体の中の紫の煙が引きはがされて、撃った子へ流れこみ緑の光になる
  spendWeak: {
    at: 110, stop: 90, end: 1200, team: false, dimBy: 0.62, tex: ['aqCres', 'aqGlint'], col: ['#8a2cff', '#d8a8ff', '#f8ecff'],
    se: [[-60, 'mb-p-soar', -14], [30, 'mb-p-cut-l', -6], [110, 'bt2-b-dark', -8], [122, 'bq-low-2', -11], [420, 'mb-p-shrink', -10], [760, 'cb-heal', -9]],
    pose: (p0, q) => { const p = beatQuestAuraPlant(p0, q), k = q - 110; return k > 0 ? { ...p, x: (p.x || 0) - 16 * msxEnv(k, 60, 560, 160, 200), r: (p.r || 0) * 0.6 - 0.08 * msxEnv(k, 60, 560, 160, 200) } : p; },
    back(c, o, q) { const k = q - 110; if (k > 0) beatQuestAuraKit.add(c, () => msxPic(c, 'orb', o.x, o.y - o.h * 0.5, o.h * 2.2, 0.8 * msxDec(k, 0, 480), 0, 1, 1, this.col[0])); },
    front(c, o, q, V) {
      if (q < 0) return; const K = beatQuestAuraKit, H = K.H, C = this.col, h = o.h, k = q - 110, X = o.x, Y = o.y - h * 0.5, S = V.sd[0] === 'A' ? 1 : -1, me = V.at(V.sd), mx = me.x, my = me.y + me.up - me.h * 0.5;
      const v = msxO3(q / 200), f = 1 - msxPr(q, 200, 260); K.add(c, () => { for (let j = 0; j < 4; j++) { const a = -1.5 + 3 * v - j * 0.18; for (const [z, t, al] of [[1, C[0], 0.9], [0.95, '#ffffff', j ? 0 : 0.9]]) msxPic(c, 'aqCres', X, Y, h * 1.85 * z, al * f * (1 - j * 0.24), a, S, 1, t); } });
      if (k > 0) { V.body(o.id, 0.55 * (1 - msxPr(k, 160, 420)), '!#6a2ab8'); K.burst(c, X, Y, k, h * 0.5, C[0], C[1], 10, 7); }
      for (let j = 0; j < 14; j++) { const u = (k - 90 - j * 24) / 520; if (u <= 0 || u >= 1) continue; const e = msxI3(u) * 0.8 + u * 0.2, a = H(j) * 6.28, R = h * 0.42 * Math.min(1, u * 5) * (1 - e), x = msxLp(X + Math.cos(a) * R, mx, e), y = msxLp(Y + Math.sin(a) * R, my, e) - Math.sin(Math.PI * e) * h * (0.35 + 0.35 * H(j * 3)), g = msxPr(u, 0.45, 0.4); msxPic(c, 'puff', x, y, h * 0.3 * (1 - 0.5 * u), 0.6 * (1 - g), u * 4, 1, 1, '#5a1ea8'); K.add(c, () => { msxPic(c, 'orb', x, y, h * 0.32, msxEnv(u, 0, 1, 0.1, 0.15), 0, 1, 1, g > 0.5 ? '#54e07a' : C[0]); msxPic(c, 'dot', x, y, h * 0.09, msxEnv(u, 0, 1, 0.1, 0.1)); }); }
      const z = k - 560; if (z > -120) { V.body(V.sd, 0.35 * msxEnv(z, -120, 460, 120, 280), '!#b8ffc4'); K.burst(c, mx, my, z, me.h * 0.34, '#2cc85a', '#c4ffc8', 8, 2); }
    },
  },
  // 攻撃ダウン: 敵の燃える力に光の縄が巻きつき、しぼられて火が消える。矢じりの紋が灰色になって落ちる
  atkDown: {
    at: 340, stop: 100, end: 1160, team: false, tex: ['aqBlade', 'aqAtk'], col: ['#3f63d8', '#a8bcff', '#eef2ff'],
    se: [[20, 'mb-p-fire-s', -10], [80, 'mb-p-whirl', -12], [200, 'mb-p-squeeze', -7], [340, 'mb-p-steam', -5], [350, 'bq-low-1', -8], [620, 'mb-p-stomp', -10]],
    pose: (p0, q) => { const p = beatQuestAuraPlant(p0, q), k = q - 340, sq = msxPr(q, 200, 140) * (1 - msxPr(k, 0, 200)), d = msxEz(msxPr(k, 0, 220)) * (1 - msxEz(msxPr(k, 560, 260))); return q < 0 ? p : { ...p, x: (p.x || 0) + Math.sin(q / 15) * 4 * sq, sx: (p.sx || 1) * (1 - 0.13 * sq + 0.05 * d), sy: (p.sy || 1) * (1 + 0.05 * sq - 0.13 * d), r: (p.r || 0) * (1 - d) - 0.05 * d }; },
    rope(c, o, q, near) { const h = o.h, u = msxEz(q / 220), t = msxPr(q, 190, 150), k = q - 340, out = 1 - msxPr(q, 820, 230); for (let j = 0; j < 4; j++) { const v = msxCl(u * 1.6 - j * 0.2), rx = Math.max(o.w * 0.5, h * 0.42) * (1.32 - 0.4 * t + 0.1 * msxDec(k, 0, 160)); if (v > 0) beatQuestAuraRope(c, o.x, o.y + o.up - h * (0.16 + 0.2 * j), rx, rx * 0.2, 0.55 + j * 0.13, 0.55 + j * 0.13 + 0.98 * v, h * 0.04, out, this.col[0], near); } },
    back(c, o, q) { if (q < 0) return; const h = o.h, H = beatQuestAuraKit.H, k = q - 340, f = msxCl(q / 90) * (1 - 0.45 * msxPr(q, 190, 150)) * (1 - msxPr(k, 0, 90)); beatQuestAuraKit.add(c, () => { for (let j = 0; j < 9; j++) { const e = (j / 8 - 0.5) * 2, L = h * (1.75 - 0.7 * Math.abs(e)) * (0.8 + 0.3 * H(j)) * f * (0.9 + 0.14 * Math.sin(q / 30 + j * 2)); for (const [w, t] of [[1.5, '#ff2a10'], [0.5, '#ffb03a']]) msxPic(c, 'aqBlade', o.x + e * o.w * 0.5, o.y - L * 0.5, L, 0.9, e * 0.16, w, 1, t); } }); if (k > 0) for (let j = 0; j < 8; j++) { const u = (k - j * 45) / 620; if (u > 0 && u < 1) msxPic(c, 'puff', o.x + (H(j) - 0.5) * o.w, o.y - h * (0.5 + 0.9 * u), h * (0.24 + 0.4 * u), 0.7 * (1 - u) * msxCl(u * 6), u * 2, 1, 1, '#c8cede'); } this.rope(c, o, q, false); },
    front(c, o, q, V) { if (q < 0) return; const K = beatQuestAuraKit, h = o.h, C = this.col, k = q - 340; this.rope(c, o, q, true); if (k <= 0) return; V.body(o.id, 0.34 * (1 - msxPr(k, 520, 260)), '!#33437a'); K.burst(c, o.x, o.y - h * 0.5, k, h * 0.45, C[0], C[1], 9, 3); // 紋: 頭の上で色を失い、重さで落ちて弾む
      const f = msxI3(msxPr(k, 130, 200)), b = msxHop(k, 330, 170) * h * 0.13; if (q < this.end) msxPic(c, 'aqAtk', o.x, o.y - h * (1.28 - 0.86 * f) - b, h * 0.5 * msxBk(k / 120), 1 - msxPr(k, 660, 150), 0, 1, -1, k < 90 ? '' : '#8a96b4'); if (k > 330) K.burst(c, o.x, o.y - h * 0.3, k - 330, h * 0.22, C[0], C[2], 6, 5); },
  },
  // 属性の弱み: 狙いの輪が3つ重なって絞られ、敵の胸に割れた結晶の印が焼きつく
  elWeak: {
    at: 340, stop: 100, end: 1160, team: false, tex: ['aqSight', 'aqPrism', 'aqGlint'], col: ['#ff2cae', '#ffa8e6', '#fff0ff'],
    se: [[20, 'mb-p-eye', -9], [160, 'mb-p-ray-thin', -13], [340, 'mb-p-ice-break', -6], [346, 'bt2-b-magic', -9], [356, 'bq-low-1', -9]],
    pose: (p0, q) => { const p = beatQuestAuraPlant(p0, q), k = q - 340; return k > 0 ? { ...p, x: (p.x || 0) + 12 * msxDec(k, 0, 300), r: (p.r || 0) * 0.6 + 0.09 * msxDec(k, 0, 360) } : p; },
    back(c, o, q, V) { const k = q - 340; if (k > 0) beatQuestAuraKit.add(c, () => { msxPic(c, 'orb', o.x, o.y - o.h * 0.5, o.h * 2.1, 0.8 * msxDec(k, 0, 420), 0, 1, 1, this.col[0]); msxPic(c, 'rays', o.x, o.y - o.h * 0.5, Math.max(V.W, V.H) * 1.3, 0.45 * msxDec(k, 0, 360), 0.7, 1, 1, this.col[0]); }); },
    front(c, o, q, V) { if (q < 0) return; const K = beatQuestAuraKit, h = o.h, C = this.col, k = q - 340, X = o.x, Y = o.y + o.up - h * 0.5, out = 1 - msxPr(k, 0, 130); K.add(c, () => { for (let j = 0; j < 3; j++) { const u = msxEz((q - j * 45) / 290); if (u > 0) for (const [z, t] of [[1, C[0]], [0.96, C[2]]]) msxPic(c, 'aqSight', X, Y, h * (msxLp(3 - j * 0.3, 0.62 + 0.26 * j, u) + 1.2 * msxPr(k, 0, 130)) * z, u * out * 0.9, (j % 2 ? -1 : 1) * (2.6 * (1 - u) + q / 900), 1, 1, t); } }); if (k < 0) return;
      V.body(o.id, 0.5 * msxDec(k, 0, 240), '!#ffc4f0'); K.burst(c, X, Y, k, h * 0.5, C[0], C[1], 12, 8); const s = msxEz(msxPr(k, 120, 200)), a = 1 - msxPr(k, 660, 150); msxPic(c, 'aqPrism', X, Y, h * 0.5 * msxLp(1.5, 1, msxO3(k / 110)) * (1 + 0.05 * Math.sin(q / 60) * s), a, 0.06 * Math.sin(k / 30) * msxDec(k, 0, 260)); K.add(c, () => { for (let j = 0; j < 6; j++) { const an = j / 6 * 6.28 + 0.4, L = h * (0.36 + 0.5 * msxO3(msxPr(k, 90, 200))); msxNeedle(c, X, Y, an, h * 0.3, L, h * 0.05, a * msxPr(k, 90, 80), C[0]); } K.motes(c, k, 12, { k: 'aqGlint', x: X, y: Y, v: h * 1.3, g: h * 0.4, life: 640, s: h * 0.16, c: [C[2], C[1]], sd: 12 }); }); },
  },
  // かばう: 撃った子が前へ踏み込み、隊の前へ重い大盾を突き立てる。石畳が割れ、盾の紋から仲間1体ずつへ光の帯が渡り、届いた子が守りの光をまとう
  cover: {
    at: 260, stop: 120, end: 1200, tail: 760, near: 1.02, shake: 17, team: true, tex: ['aqShW', 'aqGlint', 'aqRing'], col: ['#2a68e0', '#a4ccff', '#fff2c0'],
    se: [[40, 'mb-p-stance', -9], [256, 'mb-p-stomp', -3], [260, 'mb-p-clang', -7], [266, 'mb-p-crumble', -8], [276, 'bq-low-2', -6], [430, 'mb-p-chain', -13], [520, 'bt-guard', -7]],
    // 盾の場所: 隊のいちばん前の子の、さらに敵の側(だれの顔にもかからない)。z 高さ・x まん中・y 地面
    spot(V) { const S = V.sd[0] === 'A' ? 1 : -1, T = [V.sd, ...V.mates].map((m) => V.at(m)), h = T[0].h, z = h * 0.90; return { S, z, h, x: S * Math.max(...T.map((t) => S * (t.x - (t.p.x || 0)) + t.w * 0.5)) + S * z * 0.27, y: T[0].y + h * 0.03 }; },
    pose: (p, q, i, V) => { if (i) return beatQuestAuraHop(p, q - 500 - i * 40, 6); const u = msxEz(msxPr(q, 0, 240)) * (1 - msxEz(msxPr(q, 940, 240))), k = q - 260; return { ...p, x: (p.x || 0) * (1 - u) + (V.sd[0] === 'A' ? 1 : -1) * 10 * u, y: (p.y || 0) * (1 - u) - msxHop(q, 0, 250) * 22, sx: (p.sx || 1) * (1 + 0.13 * msxDec(k, 0, 220)), sy: (p.sy || 1) * (1 - 0.13 * msxDec(k, 0, 220)) }; },
    // 奥に敷く物: 地面の割れ・広がる輪・盾の影と後ろの光
    back(c, o, q, V, i) {
      if (i) { this.band(c, o, q, V, i); return; } /* 仲間への帯は体の後ろを通す(顔にかけない) */ if (q < 90) return; const K = beatQuestAuraKit, C = this.col, { z, x, y, h, S } = this.spot(V), k = q - 260, out = 1 - msxPr(q, 990, 190);
      beatQuestAuraGround(c, { ...o, x, y }, () => { msxPic(c, 'shad', -S * z * 0.06, 0, z * 0.5 * msxPr(q, 90, 170), 0.8 * out, 0, 1.5, 1); if (k <= 0) return; msxPic(c, 'crack', 0, 0, h * 1.5 * msxO3(k / 80), 0.95 * (1 - msxPr(k, 760, 260)), 0.3, 1, 1); msxPic(c, 'crack', 0, 0, h * 1.1 * msxO3(k / 60), 0.9 * (1 - msxPr(k, 760, 260)), 1.7, 1, 1); K.add(c, () => { for (let j = 0; j < 2; j++) { const u = (k - j * 90) / 460; if (u > 0 && u < 1) msxPic(c, 'ring', 0, 0, h * (0.6 + 2.8 * msxO3(u)), 1 - u, 0, 1, 1, C[j]); } }); });
      if (k > 0) K.add(c, () => { msxPic(c, 'orb', x, y - z * 0.5, z * 1.9, out * (0.34 + 0.5 * msxDec(k, 0, 260)), 0, 1, 1, C[0]); });
    },
    // 盾の紋から仲間へ渡る帯。先が届いてから、光の粒が流れ続ける
    band(c, o, q, V, i) {
      const K = beatQuestAuraKit, C = this.col, { z, x, y, S } = this.spot(V), h = o.h, k = q - 330 - i * 40, out = 1 - msxPr(q, 940, 200); if (k <= 0) return; const u = msxEz(msxPr(k, 0, 170)), A = [x - S * z * 0.02, y - z * 0.62], B = [o.x + S * o.w * 0.16, o.y + o.up - h * 0.34], up = z * (i ? 0.30 + 0.10 * i : 0.04), at = (f) => [msxLp(A[0], B[0], f), msxLp(A[1], B[1], f) - Math.sin(Math.PI * f) * up + Math.sin(f * 9 - q / 70) * 2], P = Array.from({ length: 13 }, (_, j) => at(j / 12 * u));
      K.add(c, () => { msxStrip(c, P, h * 0.10, h * 0.26, 'halo', 0.95 * out, 0.95 * out, C[0]); msxStrip(c, P, h * 0.05, h * 0.11, 'halo', out, out, C[1]); for (let j = 0; j < 4; j++) { const f = msxFr(k / 420 + j / 4); if (f < u) { const [a, b] = at(f); msxPic(c, 'orb', a, b, h * 0.16, out * Math.sin(Math.PI * f), 0, 1, 1, C[2]); } } if (u < 1) { const [a, b] = at(u); msxPic(c, 'orb', a, b, h * 0.5, 1, 0, 1, 1, C[1]); } }); msxStrip(c, P, h * 0.018, h * 0.03, 'flat', 0.95 * out, 0.95 * out, '#ffffff');
    },
    // 帯が届いた子: 体がともり、守りの輪が1度ひろがる
    arrive(c, o, q, V, i) {
      const K = beatQuestAuraKit, C = this.col, h = o.h, g = q - 500 - i * 40, out = 1 - msxPr(q, 940, 200); if (g > 0) { V.body(o.id, 0.34 * msxDec(g, 0, 260) + 0.08 * out, '!#a8d2ff'); K.add(c, () => { msxPic(c, 'orb', o.x, o.y + o.up - h * 0.42, h * 1.5, out * (0.22 + 0.4 * msxDec(g, 0, 260)), 0, 1, 1, C[0]); const v = g / 420; if (v < 1) msxPic(c, 'ring', o.x, o.y + o.up - h * 0.42, h * (0.5 + 1.0 * msxO3(v)), 1 - v, 0, 1, 1, C[1]); K.motes(c, g, 7, { k: 'aqGlint', x: o.x, y: o.y - h * 0.4, w: o.w, v: h * 0.6, g: -h * 0.2, life: 520, s: h * 0.13, c: [C[1], '#ffffff'], sd: i * 7 }); }); }
    },
    front(c, o, q, V, i) {
      if (q < 0) return; const K = beatQuestAuraKit, C = this.col, { z, x, y, h, S } = this.spot(V), k = q - 260; this.arrive(c, o, q, V, i); if (i) return; this.band(c, o, q, V, 0);
      const u = msxI3(msxPr(q, 90, 170)), a = msxPr(q, 90, 70) * (1 - msxPr(q, 1000, 180)), r = -S * 0.10 * (1 - u) + (k > 0 ? 0.035 * Math.sin(k / 21) * msxDec(k, 0, 300) : 0), sink = 0.085 * u, fall = h * 1.7 * (1 - u);
      if (u > 0 && u < 1) for (let j = 1; j < 4; j++) msxPic(c, 'aqShW', x, y - z * 0.5 - fall - z * 0.13 * j * u, z, a * (0.26 - 0.06 * j), r, S, 1, C[1]);
      // 地面へうまった分は描かない(とがった先が、石畳の下へ入って見える)
      const w = z * 260 / 386; c.save(); c.a *= Math.min(1, a); c.translate(x, y); if (r) c.rotate(r); c.scale(S, 1); c.img('aqShW', -w / 2, -z * (1 - sink) - fall, w, z * (1 - sink), [0, 0, 1, 1 - sink]); c.restore(); if (k <= 0) return;
      // 根もとの割れ石・土煙・火花
      const out = 1 - msxPr(q, 990, 190); for (let j = 0; j < 9; j++) { const f = (j - 4) / 4, b = msxBk(Math.max(0, k - j * 5) / 110); msxPic(c, `stone${j % 3}`, x + f * z * 0.25, y + z * (0.012 + 0.035 * (1 - f * f)) - z * 0.03 * b, z * (0.15 + 0.07 * K.H(j * 3)) * Math.max(0.1, b) * (1 - 0.25 * Math.abs(f)), out, f * 0.9 + K.H(j) * 2); }
      for (const d of [-1, 1]) msxPuff(c, x + d * z * 0.14, y + 4, k, z * 0.52, d, 6); msxPuff(c, x, y + 6, k - 40, z * 0.4, 0, 5);
      K.burst(c, x, y - z * 0.03, k, z * 0.42, C[0], C[1], 11, 4, 0.5); K.motes(c, k, 16, { k: ['stone0', 'stone1', 'stone2'], x, y: y - 2, an: -Math.PI / 2, sp: 2.1, v: z * 1.05, g: z * 1.25, life: 640, s: z * 0.15, spin: 3, sd: 2 });
      // 紋がともり、仲間へ光を渡す
      K.add(c, () => { const e = msxEnv(k, 60, 860, 90, 220), py = y - z * 0.62; msxPic(c, 'orb', x, py, z * 0.6, 0.26 * e, 0, 1, 1, C[2]); msxPic(c, 'aqGlint', x, py, z * 0.42 * msxHop(k, 60, 260), 1, 0.2, 1, 1, '#fffbe0'); msxPic(c, 'aqGlint', x - S * z * 0.24, y - z * 0.86, z * 0.34 * msxHop(k, 20, 220), 1, 0.4, 1, 1, '#ffffff'); });
    },
  },
  // 守りの幕(次の1回): 楽譜の頁が渦を巻いて隊の前にならび、つながって1枚の光の幕になる
  wall: {
    at: 420, stop: 80, end: 1160, team: true, tex: ['aqPage', 'aqGlint', 'aqRing'], col: ['#5a3cff', '#c0b4ff', '#ffffff'],
    se: [[20, 'mb-p-paper', -8], [120, 'mb-p-gust', -14], [260, 'mb-p-card-fan', -9], [420, 'mb-p-ring-metal', -9], [424, 'bt2-b-magic', -9]],
    pose: (p, q, i) => beatQuestAuraHop(p, q - 420 - i * 30, 6),
    back() {},
    front(c, o, q, V, i) {
      const K = beatQuestAuraKit, H = K.H, h = o.h, C = this.col, k = q - 420; if (q < 0) return; if (k > 0) V.body(o.id, 0.3 * msxDec(k, 0, 260), '!#dcd4ff'); if (i) return; // 幕は隊に1枚
      const T = [V.sd, ...V.mates].map((m) => V.at(m)), cx = T.reduce((s, t) => s + t.x, 0) / T.length, S = V.sd[0] === 'A' ? 1 : -1, half = Math.max(h * 1.15, (Math.max(...T.map((t) => t.x)) - Math.min(...T.map((t) => t.x))) * 0.62 + h * 0.25), out = 1 - msxPr(q, 900, 240), base = V.G + h * 0.08, top = h * 1.5;
      const N = 9, at = (f) => [cx + S * 8 + (f - 0.5) * 2 * half, base - Math.sin(Math.PI * f) * h * -0.12]; if (k > 0) K.add(c, () => { for (let j = 0; j < 12; j++) { const a = at(j / 12), b = at((j + 1) / 12), g = 0.5 + 0.3 * msxDec(k, 0, 240) + 0.1 * Math.sin(q / 70 + j); msxStrip(c, [[(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, a[1] - top * msxO3(k / 130)]], (b[0] - a[0]) * 1.8, (b[0] - a[0]) * 1.8, 'halo', 0.55 * g * out, 0.02, C[0]); } });
      for (let j = 0; j < N; j++) { const u = msxEz(msxPr(q, 20 + j * 18, 330)), f = (j + 0.5) / N, [bx, by] = at(f), an = j * 1.4 + (1 - u) * 5, R = h * 1.7 * (1 - u), y1 = by - h * (0.62 + 0.1 * Math.sin(q / 170 + j)); if (u > 0) msxPic(c, 'aqPage', msxLp(cx + Math.cos(an) * R, bx, u), msxLp(base - h * 0.7 + Math.sin(an) * R * 0.5, y1, u), h * 0.62 * (0.7 + 0.3 * u), msxCl(u * 3) * out * 0.8, (1 - u) * (3 + H(j) * 4), Math.max(0.2, Math.abs(Math.cos((1 - u) * 7 + (f - 0.5) * 0.7))), 1); }
      if (k > 0) { K.add(c, () => { const P = Array.from({ length: 13 }, (_, j) => { const a = at(j / 12); return [a[0], a[1] - h * 0.95]; }), Q = Array.from({ length: 13 }, (_, j) => at(j / 12)); for (const L of [P, Q]) msxStrip(c, L, h * 0.1, h * 0.1, 'halo', out, out, C[1]); const v = msxPr(k, 40, 330); if (v < 1) { const a = at(v); msxPic(c, 'orb', a[0], a[1] - h * 0.5, h * 1.3, 0.9 * Math.sin(Math.PI * v), 0, 0.4, 1, C[2]); } }); K.burst(c, cx, base - h * 0.6, k, h * 0.42, C[0], C[1], 9, 1); K.add(c, () => K.motes(c, k, 12, { k: 'aqGlint', x: cx, y: base - h * 0.4, w: half * 2, v: h * 0.8, sp: 0.7, life: 760, lag: 240, s: h * 0.14, c: [C[2], C[1]], sd: 6 })); }
    },
  },
  // ガッツ: 太鼓を3つ打つように輪が広がり、打つたびに火の玉が仲間の胸へ飛びこむ
  teamGuts: {
    at: 330, stop: 60, end: 1050, team: true, tex: ['aqDrum', 'aqGlint', 'aqBlade'], col: ['#ff6a10', '#ffc84a', '#fff6d0'],
    se: [[30, 'bq-low-1', -8], [30, 'mb-p-palm', -9], [180, 'bq-low-1', -7], [180, 'mb-p-palm', -8], [330, 'bq-low-2', -5], [334, 'mb-p-fire', -9]],
    pose: (p, q, i) => { let r = p; for (const [t, h] of [[30, 5], [180, 7], [330, 16]]) r = beatQuestAuraHop(r, q - t - (i ? 60 : 0), h, 0.7); return r; },
    ground(c, o, q, i) { if (i) return; const h = o.h; beatQuestAuraKit.add(c, () => { [30, 180, 330].forEach((t, j) => { const u = (q - t) / (j === 2 ? 560 : 400); if (u > 0 && u < 1) for (const [z, col] of [[1, this.col[0]], [0.94, this.col[2]]]) msxPic(c, 'aqDrum', 0, 0, h * (0.7 + (2.1 + j * 0.7) * msxO3(u)) * z, 1 - u, 0, 1, 1, col); }); }); },
    back(c, o, q, V, i) { const k = q - 330 - (i ? 60 : 0), h = o.h; if (k > 0) beatQuestAuraKit.add(c, () => { for (let j = 0; j < 5; j++) { const f = j / 2 - 1, L = h * (1.3 - 0.45 * Math.abs(f)) * msxO3(k / 90) * (0.9 + 0.1 * Math.sin(q / 34 + j)) * (1 - 0.6 * msxPr(k, 200, 380)); for (const [w, t] of [[1.7, this.col[0]], [0.6, this.col[1]]]) msxPic(c, 'aqBlade', o.x + f * h * 0.36, o.y - L * 0.5, L, 0.85 * (1 - msxPr(k, 420, 230)), f * 0.3, w, 1, t); } }); },
    front(c, o, q, V, i) { const K = beatQuestAuraKit, h = o.h, C = this.col, me = V.at(V.sd), A = [me.x, me.y - me.h * 0.55], B = [o.x, o.y + o.up - h * 0.5]; [30, 180, 330].forEach((t, j) => { const u = (q - t) / 170; if (u > 0 && u < 1) K.add(c, () => { for (let n = 0; n < 5; n++) { const v = msxCl(u - n * 0.07), a = i ? A : [A[0], A[1] - h * 1.1], x = msxLp(a[0], B[0], v), y = msxLp(a[1], B[1], v) - Math.sin(Math.PI * v) * h * 0.7; msxPic(c, 'orb', x, y, h * (0.42 - n * 0.06), 1 - n * 0.18, 0, 1, 1, n ? C[0] : C[1]); if (!n) msxPic(c, 'dot', x, y, h * 0.14, 1); } }); const k = q - t - 170; if (k > 0) { V.body(o.id, 0.35 * msxDec(k, 0, 180), '!#ffcf6a'); K.burst(c, B[0], B[1], k, h * (j === 2 ? 0.36 : 0.2), C[0], C[1], 7, i + j); } }); },
  },
});
