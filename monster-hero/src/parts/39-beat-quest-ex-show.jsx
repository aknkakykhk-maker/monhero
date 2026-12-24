// ── ビートクエストの EX と合体技の場面(社長 12/24・r1223-276〜284。派手さの見本は docs/progress/beat-quest-mitra-2026-12-24/combo/ の動画2本) ──
// 流れ: EX … 名乗り(1〜3体)→ 当たり / 編み出した合体技 … 暗転と影 → 掛け合い → 名前 → 「編み出した!」→ 技 → 当たり / 2回目からの合体技 … 名乗り+短い台詞 → 技 → 当たり
// 見た目と音だけ。計算は 39-beat-quest-ex.jsx の記録(k:'ex')を読むだけで、戦い・保存には触れない。1枚の canvas(2D)に時刻から描く。演奏の間は出ない
// 合体技ごとの見せ方 [光の種類, 動き, ちらす絵]。動き … ride 乗って突っこむ / dash 交差して斬る / slam 空から落ちる / beam 力を集めて撃つ / rain 降らせる / aura 包む
const BEAT_QUEST_COMBO_LOOK = Object.freeze(Object.fromEntries(`
d01 bolt ride star5|d02 light beam star5|d03 light slam mochi|d04 light aura mochi|d05 bolt rain glint|d06 light beam orb0|d07 flame dash bang|d08 ice slam flake|d09 flame slam bang|d10 bolt dash star5
d11 light aura note1|d12 dark dash heart|d13 light aura sakuraK|d14 light dash sakura0|d15 flame dash star5|d16 water rain candy|d17 dark aura card|d18 light aura candy|d19 light aura leaf5|d20 dark beam card
d21 dark beam orb6|d22 dark dash glint|d23 light beam glint|d24 ice aura flake|d25 water beam drop|d26 water aura bubble|d27 light aura coin|d28 dark slam cut|d29 flame dash sakura0|d30 water aura leaf5
d31 water aura drop|d32 flame rain star5|d33 flame dash leaf5|d34 light slam candy|d35 dark aura note1|d36 dark aura heart|d37 dark dash cut|d38 light dash sakura0|d39 light aura sakuraK|d40 light rain glint
d41 dark dash heart|d42 ice rain gift|d43 dark aura card|d44 flame rain candy|d45 water aura leaf5|d46 light rain candy|d47 light aura note2|d48 dark beam bang|d49 dark dash star5|d50 flame beam star5
d51 flame rain leaf5|d52 water aura drop|d53 water dash sakura0|d54 light dash cut|d55 flame slam heart|d56 light beam glint|d57 light aura candy|d58 dark dash heart|d59 ice slam flake|d60 light aura leaf5
d61 light aura note1|d62 light rain star5|t01 bolt ride star5|t02 dark slam cut|t03 dark aura card|t04 light beam note1|t05 dark rain glint|t06 ice aura flake|t07 light aura candy|t08 water rain drop
t09 flame slam mochi|t10 flame aura lantern|t11 dark rain star5|t12 light rain sakura0|t13 water beam bubble|t14 light dash card|t15 light aura star5|t16 bolt dash glint`.trim().split(/[|\n]/).map((x) => { const [id, el, move, bit] = x.split(' '); return [id, Object.freeze({ el, move, bit })]; })));
// 長い名前を2行に分ける所(何文字目の後か)。ここに無い名前は「、」「・」「の」で分ける
const BEAT_QUEST_COMBO_BREAK = Object.freeze({ d04: 7, d07: 6, d11: 4, d21: 7, d39: 7, d40: 7, d44: 8, d51: 4, t09: 4 });
// 1体の EX の見せ方(同じ並び)
const BEAT_QUEST_EX_LOOK_OF = Object.freeze(Object.fromEntries('Mocchi light aura star5|KenshiMocchi light dash cut|Mitarashi flame slam bang|Tiger bolt dash glint|Ham light dash star5|Suezo light beam glint|Golem flame slam bang|Pixie flame rain star5|Mia light aura note1|Pandora dark beam heart|Monol light slam glint|Zan dark dash cut|Eiki light dash sakura0|Ark light beam glint|Iblis dark beam orb6|Floriel light aura sakuraK|Snegurochka ice aura gift|Undine water aura drop|Yaobikuni water aura bubble|Yggdrasil light aura leaf5|MelWhip light rain candy|Melody light aura note1|Kuromy dark rain note2|Oboro water aura drop|Plant light aura leaf5|Ghost dark dash card|Spooky flame aura candy|Illumine dark dash cut|Dreamy light aura heart|Kyubi flame rain lantern|Orihime light rain star5'.split('|').map((x) => { const [sp, el, move, bit] = x.split(' '); return [sp, Object.freeze({ el, move, bit })]; })));
// 光の種類ごとの色と絵(24-battle-fx-boost-sheets.jsx の名前)と音。hot 芯 / glow 光 / deep 暗い地
const BEAT_QUEST_EX_LOOKS = Object.freeze({
  bolt: Object.freeze({ hot: '#ffffff', glow: '#b07bff', deep: '#1c0d52', burst: 'h1', orb: 'h2', rise: 'b1', wave: 'h3', se: 'bolt', sheet: 'bolt' }),
  dark: Object.freeze({ hot: '#ffd9ff', glow: '#b02ee8', deep: '#1d0730', burst: 'dh0', orb: 'dh1', rise: 'db0', wave: 'dh3', se: 'dark', sheet: 'dark' }),
  flame: Object.freeze({ hot: '#fff6cf', glow: '#ff7a24', deep: '#4a1206', burst: 'fh0', orb: 'fh1', rise: 'fb2', wave: 'fh3', se: 'fire', sheet: 'flame' }),
  ice: Object.freeze({ hot: '#ffffff', glow: '#7cd4ff', deep: '#0c2a55', burst: 'ib1', orb: 'ih0', rise: 'ib0', wave: 'ih3', se: 'ice', sheet: 'ice' }),
  light: Object.freeze({ hot: '#ffffff', glow: '#ffcf4a', deep: '#4d3208', burst: 'yh0', orb: 'yb1', rise: 'yb2', wave: 'yh3', se: 'holy', sheet: 'light' }),
  water: Object.freeze({ hot: '#f0ffff', glow: '#39c6f5', deep: '#06314d', burst: 'wb3', orb: 'wh3', rise: 'wb0', wave: 'wh2', se: 'water', sheet: 'water' }),
});
const BEAT_QUEST_EX_EL = Object.freeze({ fire: Object.freeze(['flame', '#c93a22', '#7e160d']), water: Object.freeze(['water', '#2f6fd8', '#123577']), wind: Object.freeze(['light', '#35a35f', '#0f4c33']), earth: Object.freeze(['light', '#c98a22', '#694008']), light: Object.freeze(['light', '#e0b43a', '#84600f']), dark: Object.freeze(['dark', '#7a2fb8', '#2f0d57']) });
const beatQuestExElOf = (sp) => BEAT_QUEST_EX_EL[beatQuestElOf(sp)] || BEAT_QUEST_EX_EL.light;

// 場面の並び [名前, 長さ ms(0 は押すまで・掛け合いは文の長さから)]
const beatQuestExPlan = (log, fresh) => {
  const c = log.combo ? BEAT_QUEST_COMBOS.find((x) => x.id === log.combo) : null, n = log.list.length, hits = log.v > 0;
  const L = c && Object.hasOwn(BEAT_QUEST_COMBO_LINES, c.id) ? BEAT_QUEST_COMBO_LINES[c.id] : null, turn = log.list.reduce((s, x) => s + x.i, 0) + (log.v % 7);
  const sc = c && L && Object.hasOwn(BEAT_QUEST_COMBO_SCENES, c.id) ? BEAT_QUEST_COMBO_SCENES[c.id] : null; // 作り込んだ場面のある組(39-beat-quest-combo-scene.jsx)
  const short = L && !fresh ? L[1][turn % L[1].length] : null, len = c ? Array.from(c.name).length : 0;
  if (sc) { const ph = beatQuestScenePhases(sc, L[0], fresh, log.team.length, len); return { c, sc, phases: fresh ? ph : [['cut', 1000], ...(short || []).map((row, k) => ['talk', 560 + 62 * Array.from(row[1]).length, k]), ...ph], talk: fresh ? L[0] : short || [], hits }; }
  const phases = c && fresh ? [['dark', 700 + 480 * log.team.length], ['meet', 900], ...L[0].map((row, k) => ['talk', 900 + 95 * Array.from(row[1]).length, k]), ['name', 500 + 95 * len], ['found', 0], ['move', 1500], [hits ? 'hit' : 'boon', hits ? 1900 : 1700]]
    : c ? [['cut', 1000], ...(short || []).map((row, k) => ['talk', 560 + 62 * Array.from(row[1]).length, k]), ['move', 1300], [hits ? 'hit' : 'boon', hits ? 1700 : 1500]]
      : [['cut', n === 1 ? 1000 : 1250], ['move', n === 1 ? 850 : 1000], [hits ? 'hit' : 'boon', hits ? 1500 : 1400]];
  return { c, phases, talk: fresh && L ? L[0] : short || [], hits };
};
// 当たる回数(部品の3つ目の数字。見せる回数だけで、合計は記録のまま)
const beatQuestExBeats = (log, c, st) => { const n = [...(c ? c.parts : []), ...log.list.flatMap((x) => { const X = beatQuestExOf(st.members[x.i].sp); return X ? X.parts : []; })].filter((p) => p[0] === 'hit').reduce((m, p) => Math.max(m, Number(p[3]) || 1), 1); return Math.max(3, Math.min(8, n + log.list.length)); };

const BQE_CSS = `
.bqe{position:fixed;inset:0;z-index:62;overflow:hidden;background:#0b0820 var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center/cover no-repeat;color:#fff;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.bqe canvas{position:absolute;inset:0;width:100%;height:100%}
.bqe .skip{position:absolute;right:10px;top:calc(8px + var(--mh-sa-top,0px));min-width:64px;min-height:44px;border:0;background:#140d08b8;color:#ffe9b8;font:900 14px/1 inherit;border-bottom:2px solid #d8a24a}
.bqe .talk{position:absolute;left:12px;right:12px;bottom:calc(22px + var(--mh-sa-bottom,0px));min-height:92px;padding:12px 16px 14px;background:#fff6dc;color:#2c1a0c;border-bottom:4px solid var(--c,#d8a24a);animation:bqeIn .14s ease-out}
.bqe .talk b{display:inline-block;margin:-26px 0 6px -4px;padding:4px 12px;background:var(--c,#7a4a1c);color:#fff;font-size:14px;line-height:18px;font-weight:900}
.bqe .talk p{margin:0;font-size:19px;line-height:1.5;font-weight:900;word-break:auto-phrase;overflow-wrap:anywhere}
.bqe .talk.act{min-height:0;background:#140d08cc;color:#ffe9b8;border:0;text-align:center}.bqe .talk.act p{font-size:15px;font-weight:700}
.bqe .got{position:absolute;left:0;right:0;bottom:0;padding:14px 16px calc(14px + var(--mh-sa-bottom,0px));background:#2a1c12;border-top:3px solid #d8a24a;animation:bqeUp .22s ease-out;text-align:center}
.bqe .got .who{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap;font-size:15px;font-weight:900}.bqe .got .who u{display:inline-flex;align-items:center;gap:6px;text-decoration:none;white-space:nowrap}.bqe .got .who.n3{flex-wrap:nowrap;font-size:12px}.bqe .got .who.n3 u{flex-direction:column;gap:2px}.bqe .got .who i{font-style:normal;color:#d8a24a}
.bqe .got p{margin:10px 0 12px;font-size:16px;line-height:1.55;font-weight:900;word-break:auto-phrase}
.bqe .got .bqk{vertical-align:2px;padding:2px 9px;color:#fff;font:900 12px/17px inherit;font-style:normal}.bqe .got .bqk.atk{background:#a8281c}.bqe .got .bqk.mix{background:#7a4a1c}.bqe .got .bqk.aid{background:#205b45}
.bqe .got small{display:flex;justify-content:space-between;font-size:13px;font-weight:900;color:#ffd970}
@keyframes bqeIn{from{transform:translateY(8px);opacity:0}}@keyframes bqeUp{from{transform:translateY(100%)}}
.bqe.wide .talk{left:14%;right:14%;min-height:70px;padding:8px 16px 10px;bottom:calc(10px + var(--mh-sa-bottom,0px))}.bqe.wide .talk p{font-size:17px}
.bqe.wide .got{padding-block:8px calc(8px + var(--mh-sa-bottom,0px))}.bqe.wide .got .who.n3 u{flex-direction:row}.bqe.wide .got p{margin:4px 0;font-size:14px}
@media(prefers-reduced-motion:reduce){.bqe *{animation:none!important}}`;

// 絵: 子の絵(染めた色のまま)・敵の絵・光の絵。絵のある範囲を測っておき、足もとをそろえて重ねる
const beatQuestExArt = (() => {
  const box = new Map();
  const load = (src) => { let p = box.get(src); if (!p) { p = new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { box.delete(src); ok(null); }; im.src = src; }); box.set(src, p); while (box.size > 14) box.delete(box.keys().next().value); } return p; };
  const fit = (im) => { if (!im) return null; const w = im.naturalWidth, h = im.naturalHeight, k = 96 / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); let r = [0, 0, w, h], tone = null;
    try { const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = 0, f = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x + 1); f = Math.max(f, y + 1); } if (e > a && f > b) { const at = (Math.round(b + (f - b) * 0.56) * c.width + Math.round((a + e) / 2)) * 4; if (d[at + 3] > 200) tone = [d[at], d[at + 1], d[at + 2]]; } if (e > a && f > b) r = [a / k, b / k, (e - a) / k, (f - b) / k]; } catch (_) { /* 測れない時は絵の全体 */ }
    return { im, r, tone }; };
  const shade = (o, color) => { if (!o) return null; const c = document.createElement('canvas'); c.width = o.im.naturalWidth; c.height = o.im.naturalHeight; const g = c.getContext('2d'); g.drawImage(o.im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; };
  const mon = async (m) => { let src = null; try { src = await beatQuestBakeArt('body', m.sp, Array.isArray(m.colors) ? m.colors : [], BEAT_QUEST_POLISH_ART); } catch (_) { src = null; } const o = fit(await load(src || beatQuestMonImg(m.sp))); return o ? { ...o, dark: shade(o, '#0b0712'), white: shade(o, '#ffffff') } : null; };
  return { load, mon, foe: async (f) => { const o = fit(await load(beatQuestMonImg(f.look || f.sp))); return o ? { ...o, white: shade(o, '#ffffff') } : null; }, sheet: (k) => load(BATTLE_FX_BOOST_SHEETS[k].src) };
})();

// 名乗りの板での顔の置き方(社長 r1223-491「最初のアークがきれてた」)。立ち絵の透明でない所を1として [顔のまん中の横, 縦, 顔の高さ]。MONSTER_FACE_CROP と立ち絵から測った
const BEAT_QUEST_EX_FACE = Object.freeze(Object.fromEntries('Mocchi:0.48,0.23,0.56 Suezo:0.5,0.36,0.9 Golem:0.49,0.12,0.32 Tiger:0.34,0.21,0.74 Ham:0.52,0.34,0.34 Pixie:0.46,0.12,0.36 Mia:0.5,0.22,0.29 Pandora:0.5,0.21,0.34 Monol:0.5,0.5,1.1 Oboro:0.5,0.46,0.96 Plant:0.5,0.53,1.12 Zan:0.5,0.2,0.46 Eiki:0.5,0.12,0.25 KenshiMocchi:0.5,0.24,0.58 Mitarashi:0.5,0.31,0.69 Ark:0.5,0.32,0.8 Iblis:0.5,0.36,0.68 Snegurochka:0.5,0.19,0.31 Undine:0.41,0.16,0.34 Yaobikuni:0.4,0.15,0.31 Yggdrasil:0.5,0.32,0.37 MelWhip:0.55,0.33,0.28 Melody:0.51,0.31,0.27 Kuromy:0.57,0.38,0.34 Ghost:0.5,0.33,0.67 Spooky:0.44,0.32,0.64 Illumine:0.49,0.24,0.46 Dreamy:0.47,0.23,0.47 Kyubi:0.53,0.23,0.34 Orihime:0.56,0.23,0.33 Floriel:0.5,0.32,0.33'.split(' ').map((x) => { const [k, v] = x.split(':'); return [k, Object.freeze(v.split(',').map(Number))]; })));
// 顔を基準に置く: 顔は板の高さの6割(8割まで)、顔のまん中は板の上から42%。羽や帽子の大きい子でも、顔が隣の板に隠れない
const beatQuestExFaceFit = (sp, w, h) => { const [fx, fy, fh] = BEAT_QUEST_EX_FACE[sp] || [0.5, 0.25, 0.45], body = Math.min(Math.max(h, Math.min(h * 0.6, w * 0.5) / fh), (h * 0.8) / fh, h * 2.1), top = Math.min(h * 0.42 - fy * body, h * 0.42 - fh * body * 0.5 < 0 ? fh * body * 0.5 - fy * body : h); return { fx, body, foot: top + body }; };

// 1コマを描く。A … { W, H, wide, mons:[{art, m, look}], foe, sheets, look, bit, name, beats, v, calm, kill }
const beatQuestExDraw = (g, A, ph, t, T) => {
  const { W, H, wide } = A, U = Math.min(W, H * (wide ? 0.9 : 1)), cx = W / 2, L = A.look, cl = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - cl(x)) ** 3, inn = (x) => cl(x) ** 3, back = (x) => { const y = cl(x) - 1; return 1 + 2.7 * y ** 3 + 1.7 * y ** 2; };
  const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, tick = Math.floor(T / 55), p = cl(t / ph[1]);
  const alpha = (a, fn, op) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.min(1, a); if (op) g.globalCompositeOperation = op; fn(); g.restore(); };
  const sp = (key, name, x, y, size, rot = 0, a = 1, op = 'lighter') => { const im = A.sheets[key], S = BATTLE_FX_BOOST_SHEETS[key], r = S && S.sprites[name]; if (!im || !r) return; const k = im.naturalWidth / S.size[0], z = size / Math.max(r[2], r[3]); alpha(a, () => { g.translate(x, y); g.rotate(rot); g.scale(z, z); g.drawImage(im, r[0] * k, r[1] * k, r[2] * k, r[3] * k, -r[2] / 2, -r[3] / 2, r[2], r[3]); }, op); };
  const mon = (o, x, foot, h, { flip = false, rot = 0, a = 1, skin = 'im', op, sx = 1, sy = 1 } = {}) => { if (!o) return; const r = o.r, z = h / r[3], k = Math.min(1, (h * 1.5) / (r[2] * z), (W * 0.96) / (r[2] * z)); alpha(a, () => { g.translate(x, foot); g.rotate(rot); g.scale((flip ? -1 : 1) * z * k * sx, z * k * sy); g.drawImage(o[skin] || o.im, r[0], r[1], r[2], r[3], -r[2] / 2, -r[3], r[2], r[3]); }, op); };
  const fill = (c, a = 1) => alpha(a, () => { g.fillStyle = c; g.fillRect(-60, -60, W + 120, H + 120); });
  const flash = (a, c = '#ffffff') => fill(c, A.calm ? Math.min(0.3, a) : a);
  const glow = (x, y, r, c, a) => alpha(a, () => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, `${c}00`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }, 'lighter');
  const rays = (x, y, c, a, spin) => alpha(a, () => { g.translate(x, y); g.rotate(spin); g.fillStyle = c; const R = W + H; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * 0.075); g.lineTo(R, R * 0.075); g.fill(); } });
  const rush = (x, y, a, c = '#ffffff') => alpha(a, () => { g.fillStyle = c; const R = W + H; for (let i = 0; i < 34; i++) { const th = rnd(i + tick * 3.7) * Math.PI * 2, r0 = U * (0.32 + rnd(i * 2.3 + tick) * 0.4), w = 0.004 + rnd(i * 5.1) * 0.012; g.beginPath(); g.moveTo(x + Math.cos(th) * r0, y + Math.sin(th) * r0); g.lineTo(x + Math.cos(th - w) * R, y + Math.sin(th - w) * R); g.lineTo(x + Math.cos(th + w) * R, y + Math.sin(th + w) * R); g.fill(); } });
  const ring = (x, y, r, c, w, a) => alpha(a, () => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, Math.max(1, r), Math.max(1, r), 0, 0, 7); g.stroke(); }, 'lighter');
  // 光の筋: 雷はぎざぎざ、ほかはうねる帯
  const vein = (x1, y1, x2, y2, seed, w, a = 1, look = L) => alpha(a, () => { const n = 9, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, jag = look.se === 'bolt', pts = []; for (let i = 0; i <= n; i++) { const u = i / n, o = i === 0 || i === n ? 0 : (jag ? (rnd(seed + i * 3.1 + tick * 7) - 0.5) * len * 0.2 : Math.sin(u * 9 + seed + T / 90) * len * 0.05); pts.push([x1 + dx * u + nx * o, y1 + dy * u + ny * o]); }
    g.lineJoin = 'round'; g.lineCap = 'round'; for (const [c, k, al] of [[look.glow, 4.6, 0.3], [look.glow, 2.4, 0.75], [look.hot, 1, 1]]) { g.strokeStyle = c; g.lineWidth = w * k; g.globalAlpha = Math.min(1, a) * al; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); if (jag) for (const i of [3, 6]) { g.beginPath(); g.moveTo(...pts[i]); g.lineTo(pts[i][0] + (rnd(seed + i + tick) - 0.5) * len * 0.3, pts[i][1] + len * 0.13); g.lineWidth = w * k * 0.55; g.stroke(); } } }, 'lighter');
  const bits = (n, fn) => { for (let i = 0; i < n; i++) fn(i, rnd(i * 3.3 + 1), rnd(i * 7.7 + 2), rnd(i * 1.9 + 3)); };
  const text = (s, x, y, size, { c = '#ffffff', edge = '#2a1055', k = 0.2, font = '"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",sans-serif', align = 'center', rot = 0, z = 1, a = 1, max = W * 0.94 } = {}) => alpha(a, () => { g.translate(x, y); g.rotate(rot); g.scale(z, z); g.font = `900 ${size}px ${font}`; const w = g.measureText(s).width; if (w > max) g.scale(max / w, max / w); g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = size * k; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); });
  const shake = (d) => { if (!A.calm && d > 0) g.translate((rnd(tick) - 0.5) * d, (rnd(tick + 9) - 0.5) * d); };
  const bitName = `x-${A.bit}`, N = A.mons.length, team = A.team, G = team.length || N;
  const dusk = (a = 0.5) => { fill('#0a0716', a); };

  // 合体した子を並べる: ride・slam は積み重ね、ほかは横に並ぶ。z … 大きさ
  const stack = (x, foot, h, o = {}) => { const top = team.slice(0, -1), base = team[G - 1], col = A.scene && A.scene.pile; if (A.pile && col) { const q = h * 0.5; [...col.entries()].reverse().forEach(([lv, k]) => mon(team[k].art, x, foot - q * 0.6 * lv, q * (lv ? 1 : 1.04), o)); } else if (A.pile) { const hb = h * 0.84; mon(base.art, x, foot, hb, o); top.forEach((q, i) => mon(q.art, x + (top.length > 1 ? (i - 0.5) * h * 0.34 : 0), foot - hb * 0.79, h * (top.length > 1 ? 0.5 : 0.6), o)); } else [...team.keys()].sort((a, b) => (a % 2) - (b % 2)).forEach((i) => mon(team[i].art, x + (i - (G - 1) / 2) * Math.min(h * (G > 2 ? 0.62 : 0.8), W * (G > 2 ? 0.31 : 0.46)), foot + (i % 2 && G > 2 ? h * 0.06 : 0), G < 2 ? h : Math.min(h * (G > 2 ? 0.68 : 0.78), W * (G > 2 ? 0.52 : 0.7)), { ...o, flip: G === 2 && i === 0 ? !o.flip : o.flip })); };
  const standH = wide ? H * 0.72 : Math.min(H * 0.42, W * 0.98), standY = wide ? H * 0.86 : H * 0.66;
  // 名前。長い名前は2行に分ける
  const nameRows = (() => { const s = A.name || '', a = Array.from(s); if (wide || a.length <= 8) return [a]; if (A.cut) return [a.slice(0, A.cut), a.slice(A.cut)]; const cut = a.findIndex((ch, i) => i >= 2 && i < a.length - 2 && '、・'.includes(ch)); let at = cut >= 0 ? cut + 1 : Math.ceil(a.length / 2); if (cut < 0 && a.lastIndexOf('の') > 1 && a.lastIndexOf('の') < a.length - 2) at = a.lastIndexOf('の') + 1; return [a.slice(0, at), a.slice(at)]; })();
  const nameAt = (y, size, when, a = 1) => nameRows.forEach((row, r) => { const s = Math.min(size, (W * 0.92) / Math.max(4, row.length)), before = r ? nameRows[0].length : 0; row.forEach((ch, i) => { const d = when - (before + i) * 95; if (d < 0) return; const z = 1 + 2.4 * (1 - out(d / 170)); text(ch, cx + (i - (row.length - 1) / 2) * s, y + (r - (nameRows.length - 1) / 2) * size * 1.12, s * 0.98, { z, a: a * cl(d / 60), edge: L.deep, k: 0.26, rot: (1 - out(d / 170)) * 0.3, c: '#ffffff' }); }); });

  g.save();
  if (ph[0] === 'cut') { // 名乗り: 子の数だけ画面を割る
    A.mons.forEach((q, k) => { const [, c1, c2] = q.el, a = k / N, b = (k + 1) / N, tilt = wide ? W * 0.05 : H * 0.035, side = k % 2 ? 1 : -1, slide = (1 - out(t / 240)) * side * (wide ? H : W);
      g.save(); g.beginPath(); const e0 = k ? tilt : 0, e1 = k < N - 1 ? tilt : 0; if (wide) { g.moveTo(W * a + e0, 0); g.lineTo(W * b + e1, 0); g.lineTo(W * b - e1, H); g.lineTo(W * a - e0, H); } else { g.moveTo(0, H * a + e0); g.lineTo(W, H * a - e0); g.lineTo(W, H * b - e1); g.lineTo(0, H * b + e1); } g.closePath(); g.clip();
      if (wide) g.translate(0, slide); else g.translate(slide, 0);
      const x0 = wide ? W * a : 0, y0 = wide ? 0 : H * a, w = wide ? W / N : W, h = wide ? H : H / N, mx = x0 + w * (wide ? 0.5 : side < 0 ? 0.66 : 0.4), q1 = g.createLinearGradient(x0, y0, x0 + w, y0 + h); q1.addColorStop(0, c1); q1.addColorStop(1, c2); g.fillStyle = q1; g.fillRect(-W, -H, W * 3, H * 3);
      alpha(0.5, () => { g.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { const y = y0 + rnd(i + k * 20) * h, l = w * (0.15 + rnd(i * 2) * 0.5); g.fillRect(((rnd(i * 5) * 2 * w + side * T * 1.4) % (2 * w) + 2 * w) % (2 * w) - w * 0.5 + x0, y, l, 1 + rnd(i * 9) * 3); } });
      glow(mx, y0 + h * 0.5, h * 0.7, BEAT_QUEST_EX_LOOKS[q.el[0]].glow, 0.55); if (N === 1 || !q.art) mon(q.art, mx + side * -10 * p, y0 + h * 0.98, h * 0.8, {}); else { const o = q.art.r, F = beatQuestExFaceFit(q.sp, w, h), z = F.body / o[3]; g.drawImage(q.art.im, o[0], o[1], o[2], o[3], mx + side * -10 * p - F.fx * o[2] * z, y0 + F.foot - F.body, o[2] * z, F.body); }
      const s = Math.min(N === 1 ? (wide ? 40 : 50) : wide ? 26 : 32, (w * 0.62) / Math.max(5, Array.from(q.ex).length)), left = !wide && side < 0, tx = wide ? x0 + w / 2 : left ? 14 : W - 14, ty = y0 + h * (N === 1 ? 0.8 : wide ? 0.82 : 0.7), al = wide ? 'center' : left ? 'left' : 'right';
      text(q.name, tx, ty - Math.max(20, s) * 0.95, 15, { align: al, edge: '#1a0d08', max: w * 0.9, a: cl((t - 180) / 100) }); text(q.ex, tx, ty, Math.max(18, s), { align: al, c: '#ffe66b', edge: '#1a0d08', max: w * 0.9, z: 1 + 0.7 * (1 - out((t - 200) / 160)), a: cl((t - 200) / 80) }); if (q.best) text('真EX', tx, ty + Math.max(18, s) * 1.05, 17, { align: al, c: '#ffffff', edge: '#b3261e', k: 0.34, a: cl((t - 300) / 90) }); g.restore(); });
    for (let k = 1; k < N; k++) { const d = cl(t / 160); if (wide) vein(W * k / N + W * 0.05, 0, W * k / N - W * 0.05, H * d, k * 7, 3, 1, L); else vein(0, H * k / N + H * 0.035, W * d, H * k / N - H * 0.035, k * 7, 3, 1, L); }
    flash(0.85 * (1 - cl(t / 130))); flash(cl((t - ph[1] + 120) / 120));
  } else if (ph[0] === 'dark') { // 暗転 → 光が1体ずつ影を照らす
    fill('#050308'); const step = 480, k = Math.floor((t - 560) / step), d = (t - 560) - k * step;
    if (t < 560) { const s = U * 0.08 * (0.5 + inn(t / 560) * 1.5); sp('acts', 'x-glint', cx, H * 0.5, s * 2, T / 300, cl(t / 200)); glow(cx, H * 0.5, s * 3, L.glow, 0.8); }
    else if (k < G) { fill(L.deep); fill(L.glow, 0.34); alpha(1 - cl(d / 300), () => fill(L.glow, 0.75)); const x = cx + (k % 2 ? 1 : -1) * W * 0.1; vein(x + U * 0.16, -10, x, H * 0.42, k * 11, 6, 1 - cl((d - 220) / 180)); mon(team[k].art, x, standY, standH, { skin: 'dark' }); glow(x, standY - standH, U * 0.3, L.hot, 0.7 * (1 - cl(d / 260))); }
  } else if (ph[0] === 'meet' || ph[0] === 'talk' || ph[0] === 'name' || ph[0] === 'found') {
    const meet = ph[0] === 'meet', talk = ph[0] === 'talk', m0 = meet ? out(t / 420) : 1, big = ph[0] === 'found', low = talk || meet ? 0 : 1;
    dusk(talk ? 0.45 : 0.55); rays(cx, standY - standH * 0.45, L.glow, big ? 0.5 : 0.2, T / 2600); if (meet) rush(cx, standY - standH * 0.4, 0.8 * (1 - p), L.hot);
    if (!talk) sp(L.sheet, L.orb, cx, standY - standH * 0.42, U * (big ? 1.5 : 1.15), T / 1500, big ? 0.6 : 0.34);
    const row = talk ? A.talk[ph[2]] : null, say = row && Number.isInteger(row[0]) ? row[0] : -1, all = row && row[0] === '*';
    if (talk || meet) { const h = G > 2 ? 0.6 : 0.74; const seat = A.team.map((q, i) => ({ q, i, on: say === i || all || meet })); seat.sort((x, y) => x.on - y.on).forEach(({ q, i, on }) => { const x = cx + (i - (G - 1) / 2) * W * (G > 2 ? 0.31 : 0.46) + (i < (G - 1) / 2 ? -1 : 1) * (1 - m0) * W, hop = on && talk ? Math.abs(Math.sin(Math.min(1, t / 260) * Math.PI)) * U * 0.035 : 0, hh = Math.min(standH * h, W * (G > 2 ? 0.42 : 0.6)); mon(q.art, x, standY - hop, hh, { flip: i < (G - 1) / 2 }); if (!on) mon(q.art, x, standY, hh, { flip: i < (G - 1) / 2, skin: 'dark', a: 0.5 }); }); }
    else { stack(cx, standY - (big ? Math.sin(T / 260) * 3 + (wide ? H * 0.12 : H * (nameRows.length > 1 ? 0.13 : 0.05)) : 0), standH * (big && wide ? 0.72 : big && A.pile && nameRows.length > 1 ? 0.84 : 1) * (1 + (big ? 0.05 * (1 - out(t / 240)) : 0))); for (let i = 0; i < 4; i++) vein(cx + (i - 1.5) * U * 0.2, standY - standH, cx + (i - 1.5) * U * 0.34, standY + U * 0.04, i * 13 + 5, 2, 0.75); bits(16, (i, a, b, c) => sp('acts', bitName, a * W, H * (1 - ((b + T / (2600 + c * 2000)) % 1)), U * (0.05 + c * 0.05), T / 700 + i, low * 0.9, 'source-over')); }
    if (ph[0] === 'name') { fill('#0a0716', 0.35); nameAt(wide ? H * 0.8 : H * 0.8, Math.min(W * 0.15, wide ? H * 0.17 : 64), t); flash(inn((t - ph[1] + 200) / 200)); }
    if (big) { flash(1 - cl(t / 380)); const pop = 1 + 1.2 * (1 - back(t / 320)); text('編み出した!', cx, wide ? H * 0.11 : H * 0.085, Math.min(W * 0.13, wide ? H * 0.14 : 54), { c: '#ffe04d', edge: '#7c1810', k: 0.3, rot: -0.05, z: pop }); const z = Math.min(W * 0.15, H * 0.1, wide ? H * 0.17 : 64), room = Math.min(H * 0.5, A.low || H * 0.28); nameAt(H - room - 12 - z * nameRows.length * 0.56, z, 1e6); /* 下の札のすぐ上 */ }
    if (meet) flash(0.8 * (1 - cl(t / 160)), L.hot);
  } else if (ph[0] === 'move') {
    const mv = A.move, u = t / ph[1]; shake(U * 0.012);
    if (mv === 'ride') { // 光の線路の奥から、乗ったまま突っこんでくる
      const q = g.createRadialGradient(cx, H * 0.33, 0, cx, H * 0.33, H * 0.8); q.addColorStop(0, L.glow); q.addColorStop(0.35, L.deep); q.addColorStop(1, '#06030f'); g.fillStyle = q; g.fillRect(-60, -60, W + 120, H + 120); rush(cx, H * 0.33, 0.45, L.hot);
      for (let i = 0; i < 11; i++) { const d = ((i / 11 + T / 620) % 1) ** 2.4, y = H * (0.35 + 0.68 * d), w = W * (0.03 + 0.62 * d); alpha(0.75, () => { g.fillStyle = L.glow; g.fillRect(cx - w, y, w * 2, 2 + 9 * d); }, 'lighter'); }
      for (const s of [-1, 1]) for (const e of [0, 1]) vein(cx + s * W * 0.03, H * 0.35, cx + s * W * 0.6, H * 1.02, s * 5 + e * 17 + 40, 4);
      const z = 0.1 + 1.55 * inn(u); glow(cx, H * (0.34 + 0.3 * u), U * (0.3 + z * 0.4), L.glow, 0.9); sp(L.sheet, L.orb, cx, H * (0.32 + 0.24 * u), U * (0.3 + z), -T / 300, 0.7); stack(cx, H * (0.37 + 0.66 * inn(u)), standH * z);
    } else if (mv === 'slam') { // 跳び上がり、空から落ちる
      dusk(0.35); const up = u < 0.42, e = up ? out(u / 0.42) : cl((u - 0.42) / 0.58) ** 2, foot = up ? standY - e * H * 1.15 : -H * 0.12 + e * H * 0.94; rush(cx, up ? H * 1.2 : -H * 0.3, 0.7, L.hot); if (!up) { for (let i = 0; i < 5; i++) vein(cx + (i - 2) * U * 0.13, -20, cx + (i - 2) * U * 0.1, foot - standH * 0.6, i * 9, 3, 0.8); sp(L.sheet, L.rise, cx, foot - standH * 0.75, U * 1.2, Math.PI, 0.9); } stack(cx, foot, standH * (up ? 1 : 1.12), { rot: up ? 0 : 0.03, sy: 1 + (up ? 0.12 * (1 - e) : 0.1 * e) });
    } else if (mv === 'dash') { // 左右から交差して斬る
      fill(L.deep, 0.86); alpha(0.7, () => { g.fillStyle = L.hot; for (let i = 0; i < 26; i++) g.fillRect(((rnd(i) * 2 * W - T * 2.2) % (2 * W) + 2 * W) % (2 * W) - W * 0.5, rnd(i * 3) * H, W * (0.2 + rnd(i * 7) * 0.5), 1 + rnd(i * 5) * 3); }); const k = G > 2 ? 6 : 5, s = Math.min(k - 1, Math.floor(u * k)), d = u * k - s, who = team[s % G], dir = s % 2 ? 1 : -1, y = H * (0.42 + 0.4 * rnd(s * 3 + 2)), x = cx + dir * W * (0.95 - 1.9 * out(d)); for (let j = 4; j >= 0; j--) mon(who.art, x + dir * j * U * 0.13, y + standH * 0.2, standH * 0.82, { flip: dir < 0, a: j ? 0.28 - j * 0.05 : 1, skin: j ? 'white' : 'im', rot: -dir * 0.12 });
      for (let j = 0; j <= s; j++) { const a = j === s ? cl(d * 3) : 1 - (s - j) * 0.3; const yy = H * (0.42 + 0.4 * rnd(j * 3 + 2)) - standH * 0.1; vein(-20, yy + (j % 2 ? 1 : -1) * H * 0.12, W + 20, yy - (j % 2 ? 1 : -1) * H * 0.12, j * 31, 5, a); }
    } else if (mv === 'beam') { // 力を集めて、まとめて撃つ
      dusk(0.62); const oy = wide ? H * 0.3 : H * 0.3, go = cl((u - 0.68) / 0.12); rays(cx, oy, L.glow, 0.3 * cl(u * 2), T / 900); stack(cx, standY + H * 0.12, standH * 0.86); team.forEach((_, i) => vein(cx + (i - (G - 1) / 2) * W * 0.3, standY - standH * 0.3, cx, oy, i * 23, 4, cl(u * 3))); bits(18, (i, a, b, c) => { const e = (b + u * 2.2) % 1, th = a * 7; sp(L.sheet, L.burst, cx + Math.cos(th) * U * 0.7 * (1 - e), oy + Math.sin(th) * U * 0.7 * (1 - e), U * 0.12 * (1 - e) + 6, th, e); });
      const r = U * (0.2 + 0.75 * out(u)); glow(cx, oy, r, L.glow, 1); sp(L.sheet, L.orb, cx, oy, r * 1.25, T / 260, 1); sp(L.sheet, L.burst, cx, oy, r * 0.8, -T / 500, 0.9); if (go) { alpha(go, () => { const w = W * 0.5 * go, q = g.createLinearGradient(cx - w, 0, cx + w, 0); q.addColorStop(0, `${L.glow}00`); q.addColorStop(0.3, L.glow); q.addColorStop(0.5, '#ffffff'); q.addColorStop(0.7, L.glow); q.addColorStop(1, `${L.glow}00`); g.fillStyle = q; g.fillRect(cx - w, -10, w * 2, oy + 10); }, 'lighter'); }
    } else if (mv === 'rain') { // 空から、光とちらす絵を降らせる
      dusk(0.6); rays(cx, -H * 0.1, L.glow, 0.34, T / 1800); stack(cx, standY + H * 0.14, standH * 0.84, {}); bits(22, (i, a, b, c) => { const e = ((b + u * 1.9 + i * 0.05) % 1), x = a * W * 1.1 - W * 0.1 + e * W * 0.18, y = -H * 0.12 + e * H * 0.95; if (u * 1.9 < b * 0.5) return; vein(x - U * 0.05, y - U * 0.28, x, y, i * 3, 2, 0.6); if (i % 2) sp(L.sheet, L.rise, x, y, U * (0.24 + c * 0.2), 0.2, 0.95); else sp('acts', bitName, x, y, U * (0.14 + c * 0.14), T / 200 + i, 1, 'source-over'); });
    } else { // aura: 光が包み、ちらす絵がまわる
      dusk(0.5); const my = standY - standH * 0.42; rays(cx, my, L.glow, 0.5 * cl(u * 3), T / 1400); sp(L.sheet, L.wave, cx, standY - standH * 0.05, U * (0.7 + 0.9 * out(u)), T / 900, 0.85); glow(cx, my, U * (0.4 + 0.5 * u), L.glow, 0.7); stack(cx, standY - Math.sin(cl(u * 1.4) * Math.PI) * U * 0.06, standH); for (let k = 0; k < 3; k++) ring(cx, my, U * (((u * 1.6 + k / 3) % 1) * 0.95), L.hot, 5, 1 - ((u * 1.6 + k / 3) % 1)); bits(20, (i, a, b, c) => { const th = a * 7 + T / 420, r = U * (0.3 + 0.3 * b + 0.2 * u); sp('acts', bitName, cx + Math.cos(th) * r, my + Math.sin(th) * r * 0.72 - u * U * 0.1, U * (0.08 + c * 0.08), th, cl(u * 4), 'source-over'); });
    }
    if (A.short) nameAt(H * (wide ? 0.14 : 0.12), Math.min(W * 0.13, wide ? H * 0.15 : 54), t * 2.4, 1 - cl((u - 0.8) / 0.12)); flash(0.8 * (1 - cl(t / 140))); flash(inn((u - 0.88) / 0.12));
  } else if (ph[0] === 'hit') { // 当たり: 数字が積み上がる
    const n = A.beats, gap = Math.min(150, 760 / n), fx = wide ? W * 0.68 : W * 0.6, foot = wide ? H * 0.8 : H * 0.6, fh = wide ? H * 0.66 : Math.min(H * 0.4, W * 0.92), my = foot - fh * 0.52, k = Math.min(n, Math.floor((t - 60) / gap) + 1), last = 60 + (n - 1) * gap, end = t - last, big = end >= 0;
    shake(U * (big ? 0.07 * (1 - cl(end / 520)) : 0.022)); dusk(0.3); rush(fx, my, big ? 0.9 * (1 - cl(end / 600)) : 0.6, L.hot); if (big) rays(fx, my, L.glow, 0.45 * (1 - cl(end / 900)), T / 700);
    const jolt = k > 0 ? (rnd(k) - 0.5) * 0.24 * (1 - cl((t - 60 - (k - 1) * gap) / 160)) : 0, gone = A.kill && big ? cl((end - 260) / 420) : 0; mon(A.foe, fx + jolt * U * 0.5, foot + gone * U * 0.1, fh, { rot: jolt + gone * 0.35, a: 1 - gone }); if (A.foe && k > 0 && (t - 60 - (k - 1) * gap) < 46 && !A.calm) mon(A.foe, fx + jolt * U * 0.5, foot, fh, { rot: jolt, skin: 'white', a: 0.8 });
    const me = team.length ? team : A.mons, lh = fh * (me.length > 2 ? 0.46 : 0.58), lx = wide ? W * 0.2 : W * 0.24; if (A.pile) stack(lx, foot + H * 0.13, fh * 0.86, { flip: true }); else me.forEach((q, i) => mon(q.art, lx + (i - (me.length - 1) / 2) * lh * 0.62, foot + (wide ? H * 0.1 : H * 0.12) + (i % 2) * lh * 0.12, lh, { flip: true }));
    for (let i = 0; i < k; i++) { const d = t - 60 - i * gap, lim = i === n - 1 ? 620 : 300; if (d > lim) continue; const q = d / lim, x = fx + (rnd(i * 5) - 0.5) * fh * 0.5 * (i === n - 1 ? 0 : 1), y = my + (rnd(i * 9) - 0.5) * fh * 0.6 * (i === n - 1 ? 0 : 1), s = U * (i === n - 1 ? 1.5 : 0.72) * (0.5 + 0.6 * out(q * 2)); sp(L.sheet, L.burst, x, y, s, i * 1.7, 1 - q ** 2); if (i === n - 1) { sp(L.sheet, L.orb, x, y, s * 1.1, T / 300, 0.8 * (1 - q)); ring(x, y, U * 1.2 * out(q), L.hot, 12 * (1 - q), 1 - q); } else vein(x + U * 0.12, -10, x, y, i * 19, 4, 1 - q); }
    bits(16, (i, a, b, c) => { const d = t - 60 - Math.floor(a * n) * gap; if (d < 0) return; const th = b * 7; sp('acts', bitName, fx + Math.cos(th) * d * U * 0.0011 * (0.5 + c), my + Math.sin(th) * d * U * 0.001 + d * d * U * 0.0000009, U * (0.05 + c * 0.07), th + d / 200, 1 - cl(d / 900), 'source-over'); });
    if (k > 0 && !A.demo) { const v = big ? A.v : Math.round(A.v * (k / n) * 0.86), since = t - 60 - (k - 1) * gap; text(v.toLocaleString(), wide ? W * 0.5 : cx, wide ? H * 0.8 : H * 0.77, Math.min(W * 0.24, wide ? H * 0.27 : 104), { c: '#ffe04d', edge: '#4a160b', k: 0.2, font: "BqImpactDigits,'Arial Black',sans-serif", z: 1 + (big ? 0.7 : 0.3) * (1 - out(since / 140)), rot: -0.05 }); }
    if (big && A.note) text(A.note, cx, wide ? H * 0.96 : H * 0.85, wide ? 14 : 16, { edge: L.deep, k: 0.32, a: cl((end - 160) / 160) }); flash(big ? 0.75 * (1 - cl(end / 160)) : 0); flash(cl((t - ph[1] + 160) / 160));
  } else if (ph[0] === 'scene') { // 作り込んだ場面: 絵は表の draw、ダメージの数字はここで共通に出す
    const sc = A.scene, ts = Math.min(ph[4], ph[3] + t), K = beatQuestSceneKit({ g, W, H, wide, U, cx, L, T, tick, cl, out, inn, back, rnd, alpha, sp, mon, fill, flash, glow, rays, rush, ring, vein, bits, text, shake }, A); fill('#0a0716'); sc.draw(K, ts);
    const n = sc.hits.length, k = sc.hits.filter((x) => ts >= x).length, since = k ? ts - sc.hits[k - 1] : 0, big = k === n, at = sc.num ? sc.num(ts, wide) : [0.5, 0.17];
    if (k && A.v > 0 && !A.demo && !(big && since > 1500)) text((big ? A.v : Math.round(A.v * (k / n) * 0.86)).toLocaleString(), W * at[0], H * at[1], Math.min(W * 0.24, wide ? H * 0.24 : 104) * (big ? 1 : at[2] || 1), { c: '#ffe04d', edge: '#4a160b', k: 0.2, font: "BqImpactDigits,'Arial Black',sans-serif", z: 1 + (big ? 0.7 : 0.3) * (1 - out(since / 140)), rot: -0.05, a: 1 - cl((since - (big ? 1250 : 420)) / 250) });
    if (A.short && ts - ph[3] < 1500) nameAt(H * (wide ? 0.14 : 0.1), Math.min(W * 0.12, wide ? H * 0.14 : 48), (ts - ph[3]) * 2.6, 1 - cl((ts - ph[3] - 1250) / 250));
    if (big && since > 300 && A.note) text(A.note, cx, wide ? H * 0.95 : H * 0.9, wide ? 14 : 16, { edge: L.deep, k: 0.32, a: cl((since - 300) / 160) * (ph[2] >= 0 ? 0 : 1) });
    const veil = sc.stage ? '#0a0716' : '#ffffff'; /* 舞台のある場面は、白い全面の光を決まる瞬間の1回だけにする */ flash(ph[3] === 0 || A.short ? 0.8 * (1 - cl(t / 140)) : 0, veil); if (A.last) flash(cl((t - ph[1] + 160) / 160), veil);
  } else if (ph[0] === 'boon') { // 攻撃でない時: 仲間が光り、効き目の文を出す
    const me = team.length ? team : A.mons, h = Math.min(standH * (me.length > 2 ? 0.6 : 0.8), W * (me.length > 1 ? 0.52 : 0.9)); dusk(0.4); rays(cx, standY - h * 0.5, L.glow, 0.45, T / 1700); sp(L.sheet, L.wave, cx, standY, U * (0.6 + 0.8 * out(p)), T / 800, 0.8); for (let k = 0; k < 2; k++) ring(cx, standY - h * 0.4, U * (((p * 2 + k / 2) % 1) * 0.9), L.hot, 5, 1 - ((p * 2 + k / 2) % 1)); me.forEach((q, i) => { const x = cx + (i - (me.length - 1) / 2) * W * 0.32; mon(q.art, x, standY - Math.sin(cl(t / 420) * Math.PI) * U * 0.09, h); glow(x, standY - h * 0.4, h * 0.6, L.glow, 0.5 * (1 - p)); });
    bits(22, (i, a, b, c) => sp('acts', i % 3 ? bitName : 'x-glint', a * W, H * (0.95 - ((b + t / 1500) % 1) * 0.9), U * (0.05 + c * 0.07), T / 500 + i, 0.95, i % 3 ? 'source-over' : 'lighter')); if (A.note) text(A.note, cx, wide ? H * 0.93 : H * 0.76, wide ? 18 : 20, { edge: L.deep, k: 0.32, z: 1 + 0.4 * (1 - out(t / 200)), a: cl(t / 120) }); flash(0.8 * (1 - cl(t / 160))); flash(cl((t - ph[1] + 160) / 160));
  }
  g.restore();
};
// 場面の節目の音 [ずらす ms, 音, dB]
const beatQuestExSe = (ph, A) => {
  const e = A.look.se, S = BEAT_QUEST_SE.master, f = beatQuestSeFile, hit = f(`bt2-b-${e}`), small = f(`bt2-h-${e}`);
  const L = ph[0] === 'cut' ? [[0, f('foe-wave'), -4], [40, f('boss-slam'), -5]] : ph[0] === 'dark' ? [[0, f('rise'), -4], ...A.team.map((_, k) => [560 + k * 480, small, -1])] : ph[0] === 'meet' ? [[0, f('boss-slam'), -2], [60, small, -5]]
    : ph[0] === 'name' ? [...Array.from(A.name).map((_, i) => [i * 95, f(i % 2 ? 'k-fist-1' : 'k-fist-2'), -9]), [Math.max(0, ph[1] - 420), f('rise'), -4]] : ph[0] === 'found' ? [[0, hit, 0], [0, f('low-3'), -2], [60, 'audio/se-raid-gong.mp3', -8], [200, f('crit-ring'), -6]]
      : ph[0] === 'move' ? [[0, f('foe-wave'), -4], ...(A.move === 'dash' ? [0, 1, 2, 3, 4].map((i) => [i * 260, f(`k-cut-${1 + (i % 2)}`), -4]) : A.move === 'rain' ? [200, 480, 760].map((x) => [x, small, -6]) : [[260, small, -5]]), [Math.max(0, ph[1] - 640), f('rise'), -3]]
        : ph[0] === 'hit' ? [...Array.from({ length: A.beats - 1 }, (_, i) => [60 + i * Math.min(150, 760 / A.beats), small, -4 - (i % 2) * 2]), [60 + (A.beats - 1) * Math.min(150, 760 / A.beats), hit, 1], [60 + (A.beats - 1) * Math.min(150, 760 / A.beats), f('low-3'), -1], ...(A.kill ? [[420 + A.beats * Math.min(150, 760 / A.beats), f('ko-shatter'), 0]] : [])] : ph[0] === 'boon' ? [[0, f('bt2-h-holy'), -1], [120, f('crit-ring'), -7]] : [];
  if (ph[0] === 'scene') return A.scene.se.filter(([at]) => at >= ph[3] && at < ph[4]).map(([at, key, db]) => [at - ph[3], f(key), db + S]);
  return L.map(([at, src, db]) => [at, src, db + S]);
};
// 場面。log は k:'ex' の記録。fresh … 今はじめて編み出した時だけ真(全部を見せる)
const BeatQuestExShow = ({ b, log, fresh = false, demo = false, onDone }) => {
  const wide = useBeatQuestWideView(), P = React.useMemo(() => beatQuestExPlan(log, fresh), []), cv = React.useRef(null), done = React.useRef(false), run = React.useRef({ k: 0, at: 0, t0: 0 }), [k, setK] = React.useState(-1), timers = React.useRef([]);
  const nameOf = (m) => m.name || beatQuestMonName(m.sp), ph = k >= 0 ? P.phases[k] : null;
  // 場面の後に、効果の板(39-beat-quest-fx-board.jsx)。場面の絵は消して、戦いの背景だけにする(最後の白い光が残って灰色に見えるため)。戦いが終わった時は出さない
  const rows = React.useMemo(() => (b.over ? [] : beatQuestFxRows(b, log)), []), [board, setBoard] = React.useState(false);
  const finish = () => { if (done.current) return; done.current = true; timers.current.forEach(clearTimeout); if (rows.length) setBoard(true); else onDone(); };
  const go = (n) => { timers.current.forEach(clearTimeout); timers.current = []; if (n >= P.phases.length) { finish(); return; } run.current.k = n; run.current.at = performance.now(); setK(n); const A = run.current.A; if (A && typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') for (const [at, src, db] of beatQuestExSe(P.phases[n], A)) timers.current.push(setTimeout(() => { if (!done.current) Audio_.fgPlaySeFile(src, { db, now: true }); }, at)); };
  React.useEffect(() => {
    let alive = true, raf = 0; const c = P.c, first = b.members[log.list[0].i], look = c ? BEAT_QUEST_COMBO_LOOK[c.id] : BEAT_QUEST_EX_LOOK_OF[first.sp] || BEAT_QUEST_EX_LOOK_OF.Mocchi, L = BEAT_QUEST_EX_LOOKS[look.el], team = (log.team || []);
    const note = c ? beatQuestComboSay({ ...c, parts: c.parts.filter((p) => p[0] !== 'hit') }) : log.list.length === 1 ? (beatQuestExOf(first.sp) || {}).say : '', head = String(note || '').split(/[・。]/).filter(Boolean).slice(0, 2).join('・');
    (async () => {
      const art = await Promise.all(log.list.map((x) => beatQuestExArt.mon(b.members[x.i]))), foe = await beatQuestExArt.foe(b.foe), acts = await beatQuestExArt.sheet('acts'), own = await beatQuestExArt.sheet(L.sheet), bgSrc = P.sc ? (((beatQuestStoryBattleBgStyle(b) || {})['--bq-ch2-battle-bg'] || '').match(/url\("(.+)"\)/) || [])[1] || 'images/ui/beat-quest-battle/battle-bg.png' : '', bg = bgSrc ? await beatQuestExArt.load(bgSrc) : null, ks = P.sc ? log.list.findIndex((x) => b.members[x.i].sp === 'KenshiMocchi') : -1, kenshi = ks >= 0 ? await beatQuestSceneKenshi(art[ks], beatQuestExArt.load) : null; if (!alive) return;
      const mons = log.list.map((x, i) => ({ i: x.i, sp: b.members[x.i].sp, art: art[i], name: nameOf(b.members[x.i]), ex: x.name, best: !!x.best, el: beatQuestExElOf(b.members[x.i].sp) }));
      const A = run.current.A = { scene: P.sc || null, bg, kenshi, mons, team: c ? c.sps.map((s) => mons.find((q) => team.includes(q.i) && b.members[q.i].sp === s)).filter(Boolean) : mons, foe, sheets: { acts, [L.sheet]: own }, look: L, bit: look.bit, move: look.move, pile: !!c && ['ride', 'slam'].includes(look.move), name: c ? c.name : '', cut: c ? BEAT_QUEST_COMBO_BREAK[c.id] || 0 : 0, short: !fresh, talk: P.talk, beats: beatQuestExBeats(log, c, b), v: log.v, note: rows.length ? '' : head, board: rows.length > 0, /* 板が出る時は、場面の下の小さい字を出さない */ demo, kill: !demo && b.foe.hp <= 0, calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches };
      if (A.scene && A.scene.stage) { const w = A.scene.stage; A.stage = beatQuestStageArt(A); const made = A.stage.ready(w.tex, [...A.team.map((q, i) => [q.art, c.sps[i], w.team[i] || []]), [foe, '', w.foe || []]]); if (P.phases[0][0] === 'scene') await made; /* 初めての時は、掛け合いの間に作る */ if (!alive) return; }
      const t0 = performance.now(); go(0);
      let was = t0, pace = 16, fine = 1; // 舞台のある場面だけ: 1コマが36msより長い時が続いたら、絵の細かさを少しずつ下げる(0.7まで)
      const frame = () => { if (!alive || done.current) return; const el = cv.current, now = performance.now(); pace = pace * 0.88 + Math.min(120, now - was) * 0.12; was = now; if (A.stage && pace > 36 && fine > 0.7) { fine -= 0.1; pace = 20; } const R = run.current, q = P.phases[R.k], t = now - R.at; if (q[1] && t >= q[1]) { go(R.k + 1); if (done.current) return; } if (el) { const W = el.clientWidth, H = el.clientHeight, d = Math.min(A.stage ? 1.5 : 2 /* 舞台の絵は重ねる量が多いので、少しだけ粗くして軽くする */, window.devicePixelRatio || 1, Math.sqrt(2.2e6 / Math.max(1, W * H))) * fine; if (el.width !== Math.round(W * d) || el.height !== Math.round(H * d)) { el.width = Math.round(W * d); el.height = Math.round(H * d); } const g = el.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); try { beatQuestExDraw(g, { ...A, W, H, wide: W > H, last: R.k === P.phases.length - 1, low: q[0] === 'found' && el.parentElement ? (el.parentElement.querySelector('.got') || {}).offsetHeight : 0 }, P.phases[R.k], performance.now() - R.at, now - t0); } catch (e) { console.error('[bqe]', e); finish(); return; } } raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    })().catch((e) => { console.error('[bqe]', e); finish(); });
    const guard = setTimeout(() => { if (alive && run.current.at === 0) finish(); }, 4000); // 絵が読めない時は、戦いを止めない
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(guard); timers.current.forEach(clearTimeout); };
  }, []);
  const talking = (q) => (q && (q[0] === 'talk' || (q[0] === 'scene' && q[2] >= 0)) ? q[2] : -1);
  const tap = () => { if (!ph || board) return; if (talking(ph) >= 0 || ph[0] === 'found') go(k + 1); else if (!fresh) finish(); };
  const row = talking(ph) >= 0 ? P.talk[ph[2]] : null, sp = row && Number.isInteger(row[0]) ? P.c.sps[row[0]] : '', who = row ? (row[0] === '*' ? 'みんな' : sp ? row[2] || nameOf(b.members.find((m, i) => m.sp === sp && log.team.includes(i)) || { sp }) : '') : '';
  return (
    <div className={`bqe${wide ? ' wide' : ''}`} data-beat-quest-ex-show={ph ? ph[0] : 'load'} role="dialog" aria-label={P.c ? P.c.name : 'EX'} style={beatQuestStoryBattleBgStyle(b)} onClick={tap}>
      <style>{BQE_CSS}</style><canvas ref={cv} aria-hidden="true" style={board ? { display: 'none' } : undefined} />
      {board ? <BeatQuestFxBoard b={b} log={log} rows={rows} wide={wide} onDone={onDone} /> : null}
      {row && !board ? <div key={k} className={`talk${who ? '' : ' act'}`} style={sp ? { '--c': beatQuestExElOf(sp)[1] } : undefined}>{who ? <b>{who}</b> : null}<p>{row[1].replace('{名}', P.c.name)}</p></div> : null}
      {ph && !board && ph[0] === 'found' ? <div className="got"><div className={`who n${P.c.sps.length}`}>{P.c.sps.map((s, i) => { const m = b.members.find((x, j) => x.sp === s && log.team.includes(j)) || { sp: s }; return <React.Fragment key={s}>{i ? <i>×</i> : null}<u><BeatQuestFace m={m} size={30} /><span>{nameOf(m)}</span></u></React.Fragment>; })}</div><p><BeatQuestComboKind c={P.c} /> {beatQuestComboSay(P.c)}</p><small><span>合体技の一覧に載った</span><span>▼</span></small></div> : null}
      {fresh && ph && !board && ph[0] !== 'found' ? <button type="button" className="skip" data-beat-quest-ex-skip onClick={(e) => { e.stopPropagation(); finish(); }}>飛ばす</button> : null}
    </div>
  );
};
