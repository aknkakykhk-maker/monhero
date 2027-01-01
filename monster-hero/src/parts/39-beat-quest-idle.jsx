// ── ビートクエストの、じっと立つ姿の待機の動き(社長 r1226-850「立ち絵が止まってるから少し待機モーションほしいね」) ──
// 出す所は BeatQuestAnchoredBodyImage(39-beat-quest-body-place.jsx)の1か所だけ。見せるだけで、保存・戦いの計算には触らない
//   息 … 足もとを止めて、体・武器・装備を1枚のまま、ごく少し伸び縮みさせる。装備を着けた姿が出たら、止まった形からゆっくり始まる
//   揺れ … 尻尾・耳・羽・花と、体の後ろのマントを、付け根を軸に少しだけ揺らす。先にいつもの1枚を出し、見えている間に裏で切り分けて、できたら重ねた絵(<bq-idle>)と入れ替える。揺れは止まった姿から、ゆっくり始まる
// いつもの1枚の <img> は、場所と大きさの元としてそのまま残す(入れ替えた後は visibility だけ隠す)。影などの filter は重ねた絵の全体に1度だけ掛けるので、継ぎ目に影は出ない
// 動かすのは transform だけ(Web Animations)。芯の置き場と大きさは translate・scale の個別の指定なので、ぶつからない
// 止める時: 画面の外・上に窓が重なった時・画面を閉じている時・端末の「動きを減らす」・設定の「待機中の動き」が止める・場面の側に動きがある絵(戦い・跳ねる所)
const BEAT_QUEST_STAND_IDLE = 'B'; // '' 止める / 'A' 息だけ / 'B' 息と揺れ(窓口が B に決めた)
const beatQuestIdleMode = () => (typeof window !== 'undefined' && typeof window.__mhBqIdle === 'string' ? window.__mhBqIdle : BEAT_QUEST_STAND_IDLE);
// 息の形。[1回の長さ ms, 吸いきる所(0〜1), 横の伸び, 縦の伸び, 体の傾き(度)]。種族の性格は本編の待機(MONSTER_IDLE_RIGS の body)と同じ分け方
const BEAT_QUEST_IDLE_BREATH = Object.freeze({
  breathe: [3400, 0.42, 1.006, 1.018, 0], heavy: [4600, 0.46, 1.005, 1.011, 0], jelly: [2900, 0.4, 0.992, 1.024, 0], hop: [2500, 0.36, 0.994, 1.021, 0],
  sway: [3900, 0.5, 1.003, 1.013, 0.5], hover: [3000, 0.5, 1.002, 1.016, 0], glide: [3800, 0.5, 1.002, 1.014, 0.3], drift: [4200, 0.5, 1.003, 1.013, 0.3], swim: [3200, 0.5, 0.998, 1.015, 0.5],
});
const beatQuestIdleBreath = (sp) => { const r = typeof MONSTER_IDLE_RIGS === 'object' && Object.hasOwn(MONSTER_IDLE_RIGS, sp) ? MONSTER_IDLE_RIGS[sp] : null; return BEAT_QUEST_IDLE_BREATH[r ? r.body : 'breathe'] || BEAT_QUEST_IDLE_BREATH.breathe; };
// 部位の揺れは、本編の戦いの待機より小さく・ゆっくり(「少し」)
const BEAT_QUEST_IDLE_SOFT = 0.62, BEAT_QUEST_IDLE_SLOW = 1.9;
const BEAT_QUEST_IDLE_CALM = Object.freeze({ Ham: 0.65, Spooky: 0.55, Kuromy: 0.5 }); // 大きく揺らすと、切り分けの境目が輪郭に1px ほどの段になって見える子は、さらに小さく

// ── 絵の切り分け(見えている姿の分だけ・1枚につき1度) ──
// beatQuestBakeArt が、焼いた絵の URL ごとに作り方(make)を置いていく。体の後ろの装備(マント)がある時だけ、もう1度同じ絵を作り、後ろを分けて受け取る。無ければ、出ている絵からそのまま切り分ける
const beatQuestIdleBox = new Map(); // いつもの1枚の URL → { sp, side 体の絵の1辺, art ふだんの立ち絵か, rear 体の後ろの装備があるか, make, job 切り分けの約束, cut, refs 出ている数, gone 控えから外れた }
const beatQuestIdleHas = (sp) => { const r = typeof monsterIdleRigOf === 'function' ? monsterIdleRigOf(sp) : null; return !!(r && r.parts.length); }; // 揺らす部位がある種族か
const beatQuestIdleKeep = (url, o) => { beatQuestIdleBox.set(url, { ...o, job: null, cut: null, refs: 0, gone: false }); };
const beatQuestIdleFree = (o) => { const c = o.cut; o.cut = null; o.job = null; if (c) for (const u of [c.body, ...c.parts.map((q) => q.url), ...[...c.shades.values()].filter(Boolean).flatMap((v) => v.all.map((q) => q.url))]) try { URL.revokeObjectURL(u); } catch (_) { /* もう無い */ } };
const beatQuestIdleDrop = (url) => { const o = beatQuestIdleBox.get(url); if (!o) return; beatQuestIdleBox.delete(url); o.gone = true; if (!o.refs) beatQuestIdleFree(o); }; // 出ている間は、絵を消さない
const BEAT_QUEST_IDLE_N = 192; // 重なりを調べる小さな面の1辺
// 体だけの絵(1辺 side)を、装備を着けた絵(1辺 W)の中の場所へ置いた、小さな写し
const beatQuestIdleSmall = (cv, W, side) => { const n = BEAT_QUEST_IDLE_N, c = document.createElement('canvas'), p = (W - side) / 2, k = n / W; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); if (side) g.drawImage(cv, p * k, p * 2 * k, side * k, side * k); else g.drawImage(cv, 0, 0, n, n); return c; };
const beatQuestIdleRead = (c) => { const n = c.width, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, n, n).data; c.width = 0; return d; };
const beatQuestIdleGap = (a, b, i) => Math.abs(a[i + 3] - b[i + 3]) + (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) * Math.min(a[i + 3], b[i + 3]) / 255;
// front 体と手前の装備・武器 / back 体の後ろの装備(無ければ null) / plain 装備の無い体の小さな写し(無ければ null)
// 戻り値 … { body 切り分けた後の体の URL, W 絵の1辺, parts [{ url, x, y, w, h 絵の中の四角, o 付け根(四角の中), … }] }(どれも絵の画素)。揺らす物が無ければ null
const beatQuestIdleCut = async ({ sp, side, art }, front, back, plain) => {
  const rig = art && typeof monsterIdleRigOf === 'function' ? monsterIdleRigOf(sp) : null, W = front.width, H = front.height, p = (W - side) / 2; let list = rig ? rig.parts : []; if (!list.length && !back) return null;
  const masks = await Promise.all([rig && rig.bodyMask, ...list.map((q) => q.mask)].map((u) => (u ? msxFxLoadImg(u) : null))); if (list.length && masks.some((m) => !m)) { if (!back) return null; list = []; }
  const d = (art && typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(sp, ALL_PLAYER_MONSTERS[sp].imgUrl, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 };
  // マスクは「正方形の枠に contain で置いた絵」の場所。焼いた絵では、体の四角(左右 p・上 2p の空きの内側)に当たる
  const at = (x, y) => [p + (0.5 + d.tx + (x - 0.5) * d.scale) * side, p * 2 + (0.5 + d.ty + (y - 0.5) * d.scale) * side], cv = (n = 0) => { const c = document.createElement('canvas'); c.width = n || W; c.height = n || H; return [c, c.getContext('2d')]; };
  const put = (g, m) => { const k = Math.min(1 / m.naturalWidth, 1 / m.naturalHeight), w = m.naturalWidth * k, h = m.naturalHeight * k, [x, y] = at((1 - w) / 2, (1 - h) / 2); g.drawImage(m, x, y, w * side * d.scale, h * side * d.scale); };
  const box = (c) => { const n = 96, a = (() => { const s = document.createElement('canvas'); s.width = s.height = n; s.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, n, n); return beatQuestIdleRead(s); })(); let l = n, t = n, r = 0, b = 0; for (let i = 0; i < n * n; i++) if (a[i * 4 + 3] > 2) { const X = i % n, Y = (i / n) | 0; if (X < l) l = X; if (X >= r) r = X + 1; if (Y < t) t = Y; if (Y >= b) b = Y + 1; } return r > l ? [Math.max(0, l - 2) / n, Math.max(0, t - 2) / n, Math.min(n, r + 2) / n, Math.min(n, b + 2) / n] : null; };
  const out = async (c, o, more) => { const b = box(c); if (!b) return null; const [l, t, r, q] = [Math.round(b[0] * W), Math.round(b[1] * H), Math.round(b[2] * W), Math.round(b[3] * H)], k = document.createElement('canvas'); k.width = r - l; k.height = q - t; k.getContext('2d').drawImage(c, -l, -t); const url = await beatQuestCanvasUrl(k); return url ? { url, x: l, y: t, w: r - l, h: q - t, o: [o[0] - l, o[1] - t], ...more } : null; };
  // 装備・武器・持ち上げた腕が掛かっている部位は揺らさない(一緒に切れて、装備が割れるため)
  const gear = plain ? (() => { const a = beatQuestIdleRead(beatQuestIdleSmall(front, W, 0)), b = beatQuestIdleRead(plain), g = new Uint8Array(a.length / 4); for (let i = 0; i < g.length; i++) g[i] = beatQuestIdleGap(a, b, i * 4) > 90 ? 1 : 0; return g; })() : null;
  const worn = (m) => { if (!gear) return false; const n = BEAT_QUEST_IDLE_N, [c, g] = cv(n); g.scale(n / W, n / H); put(g, m); const a = beatQuestIdleRead(c); let all = 0, hit = 0; for (let i = 0; i < gear.length; i++) if (a[i * 4 + 3] > 60) { all++; if (gear[i]) hit++; } return hit > Math.max(3, all * 0.012); };
  const rest = () => new Promise((ok) => setTimeout(ok, 16)); await rest(); // 1つ切るごとに画面へ手を返す
  const parts = [], [hole, hg] = cv(); // hole … 体から抜く所(部位だけの所。付け根の重なりは体にも残す)
  if (back) { const b = box(back); if (b) { const q = await out(back, [W / 2, (b[1] + (b[3] - b[1]) * 0.12) * H], { anim: 'cape', dur: 4200, delay: 600, layer: 'back' }); if (q) parts.push(q); } }
  for (const [i, q] of list.entries()) {
    const m = masks[i + 1]; if (worn(m)) continue; const [c, g] = cv(); put(g, m); { const [e, x] = cv(); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'destination-out'; put(x, masks[0]); hg.drawImage(e, 0, 0); e.width = 0; }
    g.globalCompositeOperation = 'source-in'; g.drawImage(front, 0, 0); const o = /(-?[\d.]+)%\s+(-?[\d.]+)%/.exec(q.origin), v = await out(c, at(+o[1] / 100, +o[2] / 100), { anim: q.anim, amp: q.amp * (BEAT_QUEST_IDLE_CALM[sp] || 1), dur: q.dur, delay: q.delay, layer: q.layer }); c.width = 0; if (v) parts.push(v); await rest();
  }
  if (!parts.length) { hole.width = 0; return null; }
  const [c, g] = cv(); g.drawImage(front, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(hole, 0, 0); hole.width = 0;
  const body = await beatQuestCanvasUrl(c); if (!body) { parts.forEach((q) => URL.revokeObjectURL(q.url)); return null; }
  return { body, W, parts, shades: new Map() };
};
// ── 影 ──
// 影(drop-shadow)を動く絵の全体に掛けると、毎コマ掛け直しになって重い。場面の影と同じ物を、体と部位の1枚ずつに焼いておき、絵の後ろで一緒に動かす(動くのは transform だけになる)
//   css 場面の影の書き方 / all [{ url, i 部位の番号(体は -1), x, y, w, h, o }]。影が1つでない・読めない時は null(場面の影をそのまま全体に掛ける)
const beatQuestIdleShade = async (cut, filter, side) => {
  const m = /drop-shadow\((rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px\)/g, hit = [...String(filter).matchAll(m)]; if (hit.length !== 1 || !(side > 0)) return null;
  const [css, color, ...n] = hit[0], k = cut.W / side, [dx, dy, blur] = n.map((v) => Number(v) * k), key = `${css}|${Math.round(k * 20)}`; if (cut.shades.has(key)) return cut.shades.get(key);
  const Q = 0.5, M = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) + blur * 3) + 2, all = []; // ぼけているので、半分の細かさで足りる
  for (const [i, q] of [...cut.parts.map((v, j) => [j, v]), [-1, { url: cut.body, x: 0, y: 0, w: cut.W, h: cut.W, o: [0, 0] }]]) {
    const im = await msxFxLoadImg(q.url); if (!im) return null; const c = document.createElement('canvas'); c.width = Math.ceil((q.w + M * 2) * Q); c.height = Math.ceil((q.h + M * 2) * Q); const g = c.getContext('2d'), far = c.width * 2; g.shadowColor = color; g.shadowBlur = blur * 2 * Q; g.shadowOffsetX = dx * Q + far; g.shadowOffsetY = dy * Q; g.drawImage(im, M * Q - far, M * Q, q.w * Q, q.h * Q);
    const w = c.width / Q, h = c.height / Q, url = await beatQuestCanvasUrl(c); if (!url) return null; all.push({ url, i, x: q.x - M, y: q.y - M, w, h, o: [q.o[0] + M, q.o[1] + M] }); await new Promise((ok) => setTimeout(ok, 16));
  }
  const out = { css, all }; cut.shades.set(key, out); return out;
};
// 切り分けを頼む。絵を焼く列が空いてから、その後ろで1枚ずつ(先に出す絵を待たせない)。始める時に、どこにも出ていなければ(refs が0)やめる。頼んだ画面が閉じても、同じ絵がほかの画面に出ていれば続ける
const beatQuestIdleAsk = (url) => {
  const o = beatQuestIdleBox.get(url); if (!o) return Promise.resolve(null); if (o.job) return o.job;
  if (!o.rear && !(o.art && beatQuestIdleHas(o.sp))) return (o.job = Promise.resolve(null)); // 揺らす物が無い(モッチー・スエゾーなど)。息だけ
  const job = (async () => {
    for (let q = null; q !== beatQuestArtQueue;) { q = beatQuestArtQueue; await q; await new Promise((ok) => setTimeout(ok, 60)); }
    if (o.refs < 1) { o.job = null; return null; }
    const split = { back: null, plain: null }; let front = null;
    const run = async () => {
      const shown = await msxFxLoadImg(url), rest = () => new Promise((ok) => setTimeout(ok, 16)); if (!shown) return null;
      if (!o.rear) { front = document.createElement('canvas'); front.width = front.height = shown.naturalWidth; front.getContext('2d').drawImage(shown, 0, 0); split.plain = o.plain; o.plain = null; await rest(); return beatQuestIdleCut(o, front, null, split.plain); }
      front = await o.make(split); if (!front) return null; await rest();
      // 後から読めた装備などで、いま出ている絵と違う物ができた時は使わない(入れ替わる時に、姿が変わって見えるため)
      if (front.width !== shown.naturalWidth) return null; const s = beatQuestIdleSmall(front, front.width, 0), g = s.getContext('2d'); if (split.back) { g.globalCompositeOperation = 'destination-over'; g.drawImage(split.back, 0, 0, s.width, s.height); } const a = beatQuestIdleRead(s), c = document.createElement('canvas'); c.width = c.height = front.width; c.getContext('2d').drawImage(shown, 0, 0); /* 縮め方をそろえるため、1度同じ大きさの面へ写す */ const b = beatQuestIdleRead(beatQuestIdleSmall(c, c.width, 0)); c.width = 0; await rest(); let off = 0; for (let i = 0; i < a.length; i += 4) if (beatQuestIdleGap(a, b, i) > 120) off++; if (off > 12) return null;
      return beatQuestIdleCut(o, front, split.back, split.plain);
    }, turn = beatQuestArtQueue.then(run).catch(() => null); beatQuestArtQueue = turn.then(() => {}, () => {});
    const cut = await turn; for (const c of [front, split.back, split.plain]) if (c && c.width) c.width = 0;
    o.cut = cut; if (o.gone && !o.refs) { beatQuestIdleFree(o); return null; } return cut;
  })();
  o.job = job; return job;
};
const beatQuestIdleOpen = (cut, shade) => Promise.all([cut.body, ...cut.parts.map((q) => q.url), ...(shade ? shade.all.map((q) => q.url) : [])].map((u) => { const im = new Image(); im.src = u; return im.decode ? im.decode().catch(() => {}) : null; }));

// ── 動かす ──
const beatQuestIdleStill = () => { try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (_) { /* 見られない端末は動かす */ } try { const v = JSON.parse(localStorage.getItem('mh_battle_fx_v1') || 'null'); return !!v && v.idleMotion === 'OFF'; } catch (_) { return false; } };
// 姿の上に、画面いっぱいの物(窓・幕)が重なっているか。姿は押せない絵のことが多いので、一番上の物が「姿より後ろから出た、画面を覆う物」かで見る
const beatQuestIdleCovered = (img, r) => {
  const top = document.elementFromPoint(Math.max(0, Math.min(window.innerWidth - 1, r.left + r.width / 2)), Math.max(0, Math.min(window.innerHeight - 1, r.top + r.height / 2))); if (!top || top === img || top.contains(img)) return false;
  let c = img; while (c && !c.contains(top)) c = c.parentElement; if (!c) return false; let t = top; while (t.parentElement && t.parentElement !== c) t = t.parentElement; let a = img; while (a.parentElement && a.parentElement !== c) a = a.parentElement;
  const q = t.getBoundingClientRect(); return q.width >= window.innerWidth * 0.96 && q.height >= window.innerHeight * 0.96 && !!(a.compareDocumentPosition(t) & 4);
};
// 場面の側の動き(跳ねる・のぞく・武器を替えた時のはね)の途中か。終わった動きは数えない
const beatQuestIdleBusy = (img) => { for (let e = img, n = 0; e && e !== document.body && n < 6; e = e.parentElement, n++) { if (typeof e.getAnimations === 'function' && e.getAnimations().some((a) => !a.__bqIdle && a.playState === 'running')) return true; if (e !== img && e.hasAttribute('data-bq-room')) break; } return false; };
// 絵を焼く列が空いているか。ほかの姿がまだ着替えている間は、新しく動き始めない(そろうのを遅らせないため。動いている物は止めない)
let beatQuestIdleLine = null, beatQuestIdleCalm = false;
const beatQuestIdleFreeLine = () => { const q = beatQuestArtQueue; if (q !== beatQuestIdleLine) { beatQuestIdleLine = q; beatQuestIdleCalm = false; q.then(() => { if (q === beatQuestIdleLine) beatQuestIdleCalm = true; }); } return beatQuestIdleCalm; };
const beatQuestIdleAll = new Set(); let beatQuestIdleTimer = 0;
const beatQuestIdleLook = () => { const still = beatQuestIdleStill() || document.hidden, calm = beatQuestIdleFreeLine(); for (const o of [...beatQuestIdleAll]) { let on = false; if (!still && (calm || o.on || o.img.__bqMoved)) { const r = o.img.getBoundingClientRect(); on = r.width > 0 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight && !beatQuestIdleCovered(o.img, r) && !beatQuestIdleBusy(o.img); } if (o.img.__bqIdle) beatQuestIdleTint(o.img, o.img.__bqIdle); if (on !== o.on) { o.on = on; for (const a of o.list) if (on) a.play(); else a.pause(); if (on) { o.img.__bqMoved = true; o.seen(); } } } };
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
// 影・明るさ・重なりの順は、いつもの1枚に掛かっている物をそのまま写す(お話の夜の色などは、途中で変わる)
const beatQuestIdleTint = (img, box) => {
  const t = getComputedStyle(img), L = box.querySelector('[data-shade]'), css = L && L.dataset.shade, own = !!css && t.filter.includes(css); if (L) { const v = own ? 'inherit' : 'hidden'; if (L.style.visibility !== v) L.style.visibility = v; } // 焼いた影と同じ影の間だけ、焼いた方を使う
  for (const [k, v] of [['filter', own ? t.filter.replace(css, '').trim() || 'none' : t.filter], ['z-index', t.zIndex], ['opacity', box.dataset.on ? t.opacity : '0.01']]) if (box.style.getPropertyValue(k) !== v) box.style.setProperty(k, v, 'important');
};
// 切り分けた絵の箱を、いつもの1枚と同じ場所・同じ大きさに重ねる。場所が決まるたびに呼ばれる(beatQuestBodyPut)
const beatQuestIdlePlace = (img, el) => {
  const t = getComputedStyle(img), w = parseFloat(t.width) || img.clientWidth, h = parseFloat(t.height) || img.clientHeight, s = Math.min(w, h); if (!(s > 0)) return; const [px, py] = t.objectPosition.split(' ').map((v) => (parseFloat(v) || 0) / 100), x = (w - s) * px, y = (h - s) * py; // 大きさと場所は、画素の端数まで合わせる(ずれると、入れ替わる時に輪郭がにじむ)
  const set = (k, v) => el.style.setProperty(k, v, 'important'); set('max-width', 'none'); set('max-height', 'none'); set('min-height', '0'); set('aspect-ratio', 'auto'); set('width', `${s}px`); set('height', `${s}px`); if (el.firstChild) el.firstChild.style.transform = `scale(${s / Number(el.dataset.w)})`;
  set('transform-origin', `${w / 2 - x}px ${h - y}px`); set('translate', img.style.translate || '0px'); set('scale', img.style.scale || '1'); beatQuestIdleTint(img, el);
  // 四角の差を、置き場の差へ直す。広げる軸は2つとも同じ点なので、自分の広がり(S)の分と、外側の枠の広がり(K)の分を分けて数える
  const a = img.getBoundingClientRect(), b = el.getBoundingClientRect(), m = new window.DOMMatrix(t.transform === 'none' ? '' : t.transform), z = parseFloat(t.scale) || 1, K = a.width / (w * z * Math.abs(m.a)); if (!(K > 0)) return;
  const dx = (a.left - b.left) / K + x * z * Math.abs(m.a), dy = (a.top - b.top) / K + y * z * m.d; if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) { set('left', `${(parseFloat(el.style.left) || 0) + dx}px`); set('top', `${(parseFloat(el.style.top) || 0) + dy}px`); }
};
// 動かし始め・動かし直しで跳ばないように、いまの形(from)から新しい動きへ、ゆっくりつなぐ
const beatQuestIdleEase = (el, from, ms = 1100) => {
  if (typeof window.KeyframeEffect !== 'function' || !('composite' in window.KeyframeEffect.prototype)) return null; // 動きを足し合わせられない古い端末では、つながない
  try { const t = getComputedStyle(el).transform, m = new window.DOMMatrix(t === 'none' ? '' : t).invertSelf().multiplySelf(from); if (![m.a - 1, m.b, m.c, m.d - 1].some((v) => Math.abs(v) > 0.0004) && Math.abs(m.e) + Math.abs(m.f) < 0.05) return null; return el.animate([{ transform: m.toString() }, { transform: 'matrix(1,0,0,1,0,0)' }], { duration: ms, easing: 'cubic-bezier(.4,0,.3,1)', composite: 'add' }); } catch (_) { return null; }
};
// 1体ぶん。img いつもの1枚・box 切り分けた絵の箱(まだなら null)・seen 見えた時に呼ぶ
const beatQuestIdleStart = (img, box, cut, sp, seen) => {
  if (typeof img.animate !== 'function' || getComputedStyle(img).animationName !== 'none') return null; // 場面の側で動いている絵には足さない
  const room = img.closest('[data-bq-room]'), slot = room ? [...room.querySelectorAll('img[data-bq-stand-art]')].indexOf(img) : 0, [dur0, top, sx, sy, tilt] = beatQuestIdleBreath(sp), dur = Math.round(dur0 * (1 + [0, 0.07, -0.05][slot % 3])), now = performance.now(), from = beatQuestIdleStill() ? () => 0 /* 動かさない設定の時は、止まった形のまま */ : (d, lag = 0) => -((now + lag + slot * 0.37 * d) % d); // 拍は時計で決める(絵を替えて動かし直しても、続きから)
  const was = img.__bqPose; if (!img.getAnimations().length || img.__bqBase === undefined) img.__bqBase = getComputedStyle(img).transform;
  const base = img.__bqBase, b = base && base !== 'none' ? `${base} ` : '', k = (x, y, r) => `${b}rotate(${r}deg) scale(${x},${y})`, ease = 'cubic-bezier(.42,0,.5,1)';
  const keys = tilt ? [{ transform: k(1, 1, -tilt), easing: ease }, { transform: k(sx, sy, 0), offset: 0.25, easing: ease }, { transform: k(1, 1, tilt), offset: 0.5, easing: ease }, { transform: k(sx, sy, 0), offset: 0.75, easing: ease }, { transform: k(1, 1, -tilt) }] : [{ transform: k(1, 1, 0), easing: ease }, { transform: k(sx, sy, 0), offset: top, easing: ease }, { transform: k(1, 1, 0) }], D = tilt ? dur * 2 : dur, T = { duration: D, iterations: Infinity, delay: from(D) };
  const both = [img, box].filter(Boolean), list = both.map((el) => el.animate(keys, T)), soft = [];
  { const m = new window.DOMMatrix(was === undefined ? base === 'none' ? '' : base : was); for (const el of both) soft.push(beatQuestIdleEase(el, m, 700)); }
  if (cut && box) for (const e of box.querySelectorAll('[data-i]')) { const q = cut.parts[Number(e.dataset.i)]; if (!q) continue; const d = Math.round(q.dur * (q.anim === 'cape' || q.anim === 'twitch' ? 1 : BEAT_QUEST_IDLE_SLOW)); list.push(e.animate(beatQuestIdlePartKeys(q), { duration: d, iterations: Infinity, delay: from(d, q.delay), easing: q.anim === 'twitch' ? 'linear' : 'ease-in-out' })); soft.push(beatQuestIdleEase(e, new window.DOMMatrix(), 1400)); }
  const loops = [...list]; list.push(...soft.filter(Boolean)); for (const a of list) { a.__bqIdle = true; a.pause(); } // 見える所に居ると分かってから動かす
  const o = { img, list, on: false, seen }, end = beatQuestIdleAdd(o); let left = soft.filter(Boolean).length;
  // つなぎの動きが全部済んだら、くり返す動きを作り直す。足し合わせた事のある要素は、済んだ後も毎コマ画面の計算が走り続けるため(作り直すと、画面に重ねる側だけで回り、計算は0回になる)
  for (const a of soft) if (a) a.onfinish = () => { a.cancel(); o.list = o.list.filter((v) => v !== a); if (--left) return; o.list = o.list.map((v) => { if (!loops.includes(v)) return v; const n = v.effect.target.animate(v.effect.getKeyframes().map(({ transform, easing, offset }) => ({ transform, easing, offset })), v.effect.getTiming()); n.__bqIdle = true; n.currentTime = v.currentTime; if (!o.on) n.pause(); v.cancel(); return n; }); };
  return () => { const t = getComputedStyle(img).transform; img.__bqPose = t === 'none' ? '' : t; end(); };
};
// いつもの1枚の後ろに置く部品。切り分けができるまでは、息だけ
// wait … 装備を着せている途中。その間は動かさず、切り分けも頼まない(着いた姿が出るのを遅らせないため)
const BeatQuestIdleArt = ({ imgRef, sp, src, cuttable, wait, mirrored }) => {
  const mode = wait ? '' : beatQuestIdleMode(), boxRef = React.useRef(null), [cut, setCut] = React.useState(null), [on, setOn] = React.useState(null), now = cut && cut.src === src ? cut : null, ready = now && on === now, ask = React.useRef(null), seen = React.useRef(false);
  React.useEffect(() => { // 見えたら、切り分けを頼む
    if (mode !== 'B' || !cuttable) return undefined; const rec = beatQuestIdleBox.get(src); if (!rec) return undefined; let alive = true, asked = false; rec.refs++;
    ask.current = () => { if (asked) return; asked = true; void beatQuestIdleAsk(src).then(async (c) => { const img = imgRef.current; if (!c || !alive || !img) return; const shade = await beatQuestIdleShade(c, getComputedStyle(img).filter, Math.min(img.clientWidth, img.clientHeight)).catch(() => null); if (!alive) return; await beatQuestIdleOpen(c, shade); if (alive) setCut({ src, ...c, shade }); }); };
    if (seen.current) ask.current(); // もう見えている(見えた知らせの方が、先に来る事がある)
    return () => { alive = false; ask.current = null; setCut(null); if (--rec.refs <= 0 && rec.gone) beatQuestIdleFree(rec); };
  }, [src, mode, cuttable]);
  React.useEffect(() => { if (!now) return undefined; let n = 0, id = 0; const go = () => { if (++n > 3) setOn(now); else id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => cancelAnimationFrame(id); }, [now]); // ごく薄く重ねて3コマ待ち、絵がひらいてから入れ替える(空白を見せない)
  React.useLayoutEffect(() => { // 場所を合わせ、できていれば入れ替える
    const img = imgRef.current, box = boxRef.current; if (!img || !now || !box) return undefined; if (ready) box.dataset.on = '1'; img.__bqIdle = box; beatQuestIdlePlace(img, box); if (ready) img.style.setProperty('visibility', 'hidden', 'important');
    return () => { img.__bqIdle = null; img.style.removeProperty('visibility'); };
  }, [now, ready]);
  React.useLayoutEffect(() => { const img = imgRef.current; if (img && img.__bqIdle) beatQuestIdleTint(img, img.__bqIdle); });
  React.useLayoutEffect(() => { if (!mode || !imgRef.current) return undefined; const stop = beatQuestIdleStart(imgRef.current, now ? boxRef.current : null, ready ? now : null, sp, () => { seen.current = true; if (ask.current) ask.current(); }), id = requestAnimationFrame(beatQuestIdleLook); return () => { cancelAnimationFrame(id); if (stop) stop(); }; }, [mode, now, ready, sp, src, mirrored]);
  // 中身は、絵の画素のままの大きさで並べ、全体を1度だけ縮める(部位ごとに画面の画素へ丸められて、継ぎ目がずれるのを防ぐ)
  if (!now) return null; const pic = (url, x, y, w, h) => ({ position: 'absolute', display: 'block', left: x, top: y, width: w, height: h, background: `url(${url}) 0 0/100% 100% no-repeat` }), layer = (l) => now.parts.map((q, i) => (q.layer === l ? <bq-idle key={i} data-i={i} style={{ ...pic(q.url, q.x, q.y, q.w, q.h), transformOrigin: `${q.o[0]}px ${q.o[1]}px` }} /> : null));
  return <bq-idle ref={boxRef} data-bq-idle="" data-w={now.W} aria-hidden="true" style={{ position: 'absolute', display: 'block', left: 0, top: 0, margin: 0, padding: 0, pointerEvents: 'none' }}><bq-idle style={{ position: 'absolute', display: 'block', left: 0, top: 0, width: now.W, height: now.W, transformOrigin: '0 0' }}>{now.shade ? <bq-idle data-shade={now.shade.css} style={{ position: 'absolute', display: 'block', left: 0, top: 0 }}>{now.shade.all.map((q) => <bq-idle key={q.i} data-i={q.i < 0 ? undefined : q.i} style={{ ...pic(q.url, q.x, q.y, q.w, q.h), transformOrigin: `${q.o[0]}px ${q.o[1]}px` }} />)}</bq-idle> : null}{layer('back')}<bq-idle style={pic(now.body, 0, 0, now.W, now.W)} />{layer('front')}</bq-idle></bq-idle>;
};
