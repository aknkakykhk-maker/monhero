// ==================== モンサク: 作り込んだ季節の行事 その1「雪の夜のプレゼント」(12月・1年目) ====================
// 2026-12-31 社長「季節イベント弱すぎるからとれするより効果高くしたい」「演出も弱い」「ひとつひとつの作りが弱い」。
// 流れ: 雪の夜の庭(ツリーの灯りが下からともる)→ 題字 → 箱が3つ落ちてくる → 箱を選ぶ(どの能力を伸ばすか)→ 走る灯りを星で3回止める
//       → 箱がゆれて開く → 能力が1つずつ伸びる → 記念の品 → 次へ。場面を押すと早送り(遊びの所は押すと止める)。
// どの行事を出すか・効き目は芯の表 SHOW(data/monhero-success-events.js)。育成の印 s.sea を持つ育成だけ(途中の育成は今までの MsxEvent のまま)。
// できばえは 芯の events.pick(s, c, { grade }) へ渡し、3回目を止めた瞬間に保存する(開けるところを見ずに閉じても、結果は同じ)。
// 絵: images/success/season/xmas(自作の立体・tools/success/season-props/)/ 音: audio/se-xm-*・bgm-monsuc-xmas(自作の合成・同じフォルダの sound.py)
// 公開の印 RELEASE_FLAGS.monsucSeason(偽)の後ろ。真にすると、そのあと始めた育成から効く。
const msxSeasonOn = () => { try { return (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucSeason === true) || (typeof window !== 'undefined' && window.__MSX_SEASON === true); } catch (_) { return false; } };
const msxShowKind = (view) => (view && view.show && typeof view.show === 'object' ? view.show.kind : '');
const MSX_XM_BOX = Object.freeze({ a: { k: 'red', c: '#ff5a5a' }, b: { k: 'blue', c: '#6db4ff' }, c: { k: 'green', c: '#6fe39a' } });
const MSX_XM_ART = Object.freeze({
  'box-blue': 'images/success/season/xmas/box-blue.webp',
  'box-green': 'images/success/season/xmas/box-green.webp',
  'box-red': 'images/success/season/xmas/box-red.webp',
  'bulb-blue-off': 'images/success/season/xmas/bulb-blue-off.webp',
  'bulb-blue-on': 'images/success/season/xmas/bulb-blue-on.webp',
  'bulb-gold-off': 'images/success/season/xmas/bulb-gold-off.webp',
  'bulb-gold-on': 'images/success/season/xmas/bulb-gold-on.webp',
  'bulb-green-off': 'images/success/season/xmas/bulb-green-off.webp',
  'bulb-green-on': 'images/success/season/xmas/bulb-green-on.webp',
  'bulb-red-off': 'images/success/season/xmas/bulb-red-off.webp',
  'bulb-red-on': 'images/success/season/xmas/bulb-red-on.webp',
  'goal-off': 'images/success/season/xmas/goal-off.webp',
  'goal-on': 'images/success/season/xmas/goal-on.webp',
  'lid-blue': 'images/success/season/xmas/lid-blue.webp',
  'lid-green': 'images/success/season/xmas/lid-green.webp',
  'lid-red': 'images/success/season/xmas/lid-red.webp',
  'ornament': 'images/success/season/xmas/ornament.webp',
  'ray-gold': 'images/success/season/xmas/ray-gold.webp',
  'ray-white': 'images/success/season/xmas/ray-white.webp',
  'title': 'images/success/season/xmas/title.webp',
  'toy-eva': 'images/success/season/xmas/toy-eva.webp',
  'toy-hit': 'images/success/season/xmas/toy-hit.webp',
  'toy-life': 'images/success/season/xmas/toy-life.webp',
  'toy-pow': 'images/success/season/xmas/toy-pow.webp',
  'toy-tough': 'images/success/season/xmas/toy-tough.webp',
  'toy-wise': 'images/success/season/xmas/toy-wise.webp',
  'tree': 'images/success/season/xmas/tree.webp',
  'w-close': 'images/success/season/xmas/w-close.webp',
  'w-good': 'images/success/season/xmas/w-good.webp',
  'w-great': 'images/success/season/xmas/w-great.webp',
  'w-nice': 'images/success/season/xmas/w-nice.webp',
  'w-perfect': 'images/success/season/xmas/w-perfect.webp',
});
const MSX_XM_SE = Object.freeze(['in', 'drop', 'pick', 'hit1', 'hit2', 'hit3', 'good', 'off', 'shake', 'open', 'open-s', 'stat1', 'stat2', 'keep']);
const msxXmSrc = (n) => MSX_XM_ART[n];
const msxXmSe = (n) => { if (typeof SuccessSound !== 'undefined' && SuccessSound.seFile) SuccessSound.seFile(`audio/se-xm-${n}.mp3`, { now: true }); };
// ツリーの灯りの場所(tools/success/season-props/tree-lights.json の写し。絵の幅・高さに対する割合)。最後の1つが星
const MSX_XM_LIGHTS = Object.freeze([[0.848, 0.745], [0.705, 0.767], [0.453, 0.774], [0.226, 0.76], [0.737, 0.644], [0.517, 0.654], [0.284, 0.646], [0.808, 0.622], [0.74, 0.528], [0.572, 0.539], [0.346, 0.536], [0.613, 0.435], [0.405, 0.435], [0.702, 0.424], [0.627, 0.343], [0.46, 0.344], [0.459, 0.263], [0.591, 0.259], [0.515, 0.123]]);
// ---- 灯りを星で止める遊び ----
//   灯りの列は 0〜10・星は 5。片道の時間(ms)は、押すごとに短くなる。星からのずれで ぴったり(2点)・いいね(1点)・おしい(0点)
const MSX_XM_PLAY = Object.freeze({ n: 11, goal: 5, sweep: Object.freeze([1700, 1400, 1150]), perfect: 0.6, good: 1.75, great: 5, ok: 2 });
const msxXmPos = (ms, i) => { const T = MSX_XM_PLAY.sweep[Math.min(2, i)]; const q = (ms / T) % 2; const p = (q < 1 ? q : 2 - q) * (MSX_XM_PLAY.n - 1); return i % 2 ? MSX_XM_PLAY.n - 1 - p : p; };
const msxXmJudge = (p) => { const d = Math.abs(p - MSX_XM_PLAY.goal); return d <= MSX_XM_PLAY.perfect ? 2 : d <= MSX_XM_PLAY.good ? 1 : 0; };
const msxXmGrade = (hits) => { const t = hits.reduce((a, b) => a + b, 0); return t >= MSX_XM_PLAY.great ? 'great' : t >= MSX_XM_PLAY.ok ? 'good' : 'miss'; };

// 助手は足元までの全身の絵(無い助手は、いつもの立ち絵)。服の決まりは msxBody と同じ口を通す
const msxXmBody = (aid, ex) => { const w = msxWho(aid); const u = w && typeof assistantFullBodyImage === 'function' ? msxWearPick(aid, ex, (e) => assistantFullBodyImage(w, e)) : null; return u || msxBody(aid, ex); };

// ---- 画面の大きさから、置き場所を決める(縦・背の低い縦・横)。値は px ----
const msxXmLayout = (W, H) => {
  const land = W > H * 1.1;
  if (land) {
    const tw = Math.min(W * 0.665 - H * 0.28 - 44, H * 1.3); // 題字は、モンスターの右の端より右へ置く
    const bs = Math.min(H * 0.44, W * 0.165); const cx = W * 0.71; const big = H * 0.46; const by = H - 78;
    return { land, W, H, aid: { x: W * 0.13, y: H * 0.97, h: H * 0.86 }, mon: { x: W * 0.335, y: H * 0.95, h: H * 0.56 }, tree: { x: W * 0.5, y: H * 0.88, h: H * 0.8 }, title: { x: W * 0.335 + H * 0.28 + 32 + tw / 2, y: H * 0.42, w: tw },
      box: [0.545, 0.715, 0.885].map((k) => ({ x: W * k, y: H * 0.79, s: bs })), tag: { y: H * 0.8, w: Math.min(W * 0.155, 132) }, big: { x: cx, y: by, s: big }, arc: { x: cx, y: by - big * 0.42, rx: W * 0.215, ry: H * 0.35 }, bulb: Math.min(30, W * 0.034),
      talk: { left: W * 0.44, right: 12, top: 12 }, word: { x: cx, y: H * 0.14, h: H * 0.17 }, stamp: { x: cx, y: H * 0.17, h: H * 0.21 }, toy: [{ x: cx - W * 0.15, y: H * 0.4 }, { x: cx + W * 0.15, y: H * 0.4 }], toyS: H * 0.24, panel: { left: W * 0.45, right: 12, bottom: 8 } };
  }
  const low = H < 640; const bs = Math.min(W * 0.35, H * 0.19); const big = Math.min(W * 0.52, H * 0.245); const by = H - (low ? 72 : 84); const cx = W / 2;
  const tw = W * 0.88; const th = tw * 0.463; const ty = th / 2 + 14; const dn = Math.max(0, Math.round(ty + th / 2 + 12 - H * (0.735 - 0.555))); // 題字の間だけ人物を下げて、頭が必ず題字の下に来るようにする
  return { land, low, W, H, dn, aid: { x: W * 0.27, y: H * 0.735, h: H * 0.555 }, mon: { x: W * 0.71, y: H * 0.755, h: H * 0.31 }, tree: { x: W * 0.7, y: H * 0.665, h: Math.min(H * 0.515, W * 1.2) }, title: { x: cx, y: ty, w: tw },
    box: [0.185, 0.5, 0.815].map((k, i) => ({ x: W * k, y: H * (i === 1 ? 0.885 : 0.865), s: bs })), tag: { y: H * 0.865, w: W * 0.29 }, big: { x: cx, y: by, s: big }, arc: { x: cx, y: by - big * 0.36, rx: W * 0.42, ry: H * 0.205 }, bulb: Math.max(24, W * 0.082),
    talk: { left: 10, right: 10, top: low ? 50 : 62 }, word: { x: cx, y: H * 0.11, h: Math.min(W * 0.16, 62) }, stamp: { x: cx, y: H * (low ? 0.125 : 0.11), h: Math.min(W * 0.24, 92) }, toy: [{ x: W * 0.2, y: H * 0.475 }, { x: W * 0.8, y: H * 0.475 }], toyS: Math.min(W * 0.33, H * 0.17), panel: { left: 8, right: 8, bottom: 8 } };
};
const msxXmArc = (L, i) => { const t = Math.PI * (1.12 - 1.24 * (i / (MSX_XM_PLAY.n - 1))); return { x: L.arc.x + Math.cos(t) * L.arc.rx, y: L.arc.y - Math.sin(t) * L.arc.ry, r: 90 - (t * 180) / Math.PI }; };

// ---- 雪・雪けむり・きらめき・紙ふぶき(1枚の canvas。粒は先に小さい絵へ焼いてから置く) ----
const msxXmDot = (() => { const m = {}; return (k, draw, s = 32) => { if (m[k]) return m[k]; const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); m[k] = c; return c; }; })();
const msxXmGlow = (col) => msxXmDot(`g${col}`, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, col); g.addColorStop(1, `${col}00`); x.fillStyle = g; x.fillRect(0, 0, s, s); }, 64);
const msxXmFlake = () => msxXmDot('snow', (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#f2f7ffdd'); g.addColorStop(1, '#e6f0ff00'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
const msxXmStar = (col) => msxXmDot(`s${col}`, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, `${col}cc`); g.addColorStop(0.3, `${col}44`); g.addColorStop(1, `${col}00`); x.fillStyle = g; x.fillRect(0, 0, s, s); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.055 : s * 0.48, t = (i * Math.PI) / 4; x.lineTo(s / 2 + Math.cos(t) * r, s / 2 + Math.sin(t) * r); } x.fill(); }, 64);
// amb … 'snow'(雪)か、1コマごとに描く関数 (cx, W, H, 秒, dt)(ほかの行事の、こうもり・火の粉など)
function MsxXmFx({ api, lite, calm, amb = 'snow' }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return undefined;
    const cx = cv.getContext('2d'); let W = 0; let H = 0; let raf = 0; let last = 0; const P = []; const dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1);
    const fit = () => { const r = cv.parentElement.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
    fit(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; if (ro) ro.observe(cv.parentElement);
    const snow = Array.from({ length: calm || amb !== 'snow' ? 0 : lite ? 26 : 64 }, (_, i) => ({ x: Math.random(), y: Math.random(), z: 0.35 + 0.65 * ((i % 8) / 7), w: Math.random() * 6.3 }));
    const add = (o) => { if (P.length < (lite ? 90 : 230)) P.push(o); };
    const R = (a, b) => a + Math.random() * (b - a); const n = (k) => (calm ? 0 : Math.round(k * (lite ? 0.45 : 1)));
    api.current = {
      puff: (x, y, w) => { for (let i = 0; i < n(16); i++) { const d = R(-1, 1); add({ t: 0, d: R(0.45, 0.8), x: x + d * w * 0.4, y, vx: d * w * 1.5, vy: R(-90, -20), g: 160, s: R(12, 30), im: msxXmFlake(), gr: 1.4, a: 0.85 }); } },
      spark: (x, y, k, col, v = 260) => { for (let i = 0; i < n(k); i++) { const a = R(0, 6.28), q = R(0.25, 1) * v; add({ t: 0, d: R(0.5, 1.1), x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 60, g: 220, s: R(8, 26), im: i % 3 ? msxXmGlow(col) : msxXmStar(col), gr: 0.2, a: 1, add: 1, rot: R(0, 3), dr: 0.92 }); } },
      paper: (x, y, k) => { const C = ['#ff4d5e', '#ffd23a', '#48c97a', '#5aa9ff', '#ffffff', '#ff8ac0']; for (let i = 0; i < n(k); i++) { const a = R(-2.75, -0.4), q = R(260, 760); add({ t: 0, d: R(1.8, 3.1), x: x + R(-16, 16), y, vx: Math.cos(a) * q * 0.72, vy: Math.sin(a) * q, g: 330, s: R(6, 12), c: C[i % 6], rot: R(0, 6), vr: R(-7, 7), f: R(4, 9), dr: 0.968, a: 1 }); } },
      rise: (x, y, w, k, col) => { for (let i = 0; i < n(k); i++) add({ t: -R(0, 0.5), d: R(0.7, 1.3), x: x + R(-w, w), y: y + R(-8, 20), vx: R(-14, 14), vy: R(-190, -70), g: -20, s: R(6, 17), im: i % 2 ? msxXmGlow(col) : msxXmStar(col), gr: 0, a: 1, add: 1 }); },
      toss: (x, y, k, ims, v = 720, sz = 40) => { for (let i = 0; i < n(k); i++) { const a = R(-2.5, -0.64), q = R(0.45, 1) * v; add({ t: -R(0, 0.22), d: R(1.5, 2.3), x: x + R(-20, 20), y, vx: Math.cos(a) * q * 0.7, vy: Math.sin(a) * q, g: 900, s: sz * R(0.75, 1.2), pic: ims[i % ims.length], rot: R(0, 6), vr: R(-7, 7), a: 1 }); } }, // 絵を投げ上げる(お菓子など)
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (document.hidden) return;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); const fl = msxXmFlake(); if (typeof amb === 'function' && !calm) amb(cx, W, H, now / 1000, dt, lite);
      for (const f of snow) { f.y += dt * (0.035 + 0.075 * f.z); f.w += dt; if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); } const s = 3 + 9 * f.z * f.z; cx.globalAlpha = 0.35 + 0.55 * f.z; cx.drawImage(fl, (f.x + Math.sin(f.w * 0.8) * 0.02) * W - s / 2, f.y * H - s / 2, s, s); }
      for (let i = P.length - 1; i >= 0; i--) {
        const o = P[i]; o.t += dt; if (o.t < 0) continue; const k = o.t / o.d; if (k >= 1) { P.splice(i, 1); continue; }
        if (o.dr) { const q = Math.pow(o.dr, dt * 60); o.vx *= q; o.vy *= q; } o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; cx.globalAlpha = o.a * (k < 0.7 ? 1 : (1 - k) / 0.3);
        if (o.c) { o.rot += o.vr * dt; const c = Math.cos(o.t * o.f); cx.save(); cx.translate(o.x + Math.sin(o.t * 3 + o.rot) * 5, o.y); cx.rotate(o.rot * 0.4); cx.fillStyle = c < 0 ? '#00000055' : '#0000'; cx.scale(1, Math.max(0.12, Math.abs(c))); const fs = cx.fillStyle; cx.fillStyle = o.c; cx.fillRect(-o.s / 2, -o.s * 0.35, o.s, o.s * 0.7); cx.fillStyle = fs; cx.fillRect(-o.s / 2, -o.s * 0.35, o.s, o.s * 0.7); cx.restore(); }
        else if (o.pic) { if (o.pic.naturalWidth) { o.rot += o.vr * dt; cx.save(); cx.translate(o.x, o.y); cx.rotate(o.rot); cx.drawImage(o.pic, -o.s / 2, -o.s / 2, o.s, o.s); cx.restore(); } }
        else { const s = o.s * (1 + (o.gr - 1) * k * (o.gr > 1 ? 1 : 0.75)); if (o.add) cx.globalCompositeOperation = 'lighter'; cx.drawImage(o.im, o.x - s / 2, o.y - s / 2, s, s); if (o.add) cx.globalCompositeOperation = 'source-over'; }
      }
      cx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); if (ro) ro.disconnect(); api.current = null; };
  }, [lite, calm]);
  return <canvas ref={ref} className="xm-fx" aria-hidden="true"/>;
}
// 数が上がる(old → now)
function MsxXmNum({ from, to, on, calm }) {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (!on) return undefined; if (calm) { setV(to); return undefined; }
    let raf = 0; const t0 = performance.now(); const f = (n) => { const k = Math.min(1, (n - t0) / 520); setV(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 2.4)))); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [on]);
  return <b className="nv">{v.toLocaleString()}</b>;
}

// ---- 本体。phase: in(入り)→ drop(箱が落ちる)→ pick(選ぶ)→ zoom → play(止める)→ shake → open → grow(伸びる)→ keep(記念の品) ----
function MsxXmasShow({ run, setRun, view, ctx, bondLv, playPre, onDone }) {
  const { SUC } = msxSuc; const s = run.s; const o = run.out || {}; const picked = o.picked || null; const se = msxSuc.script;
  const opt = typeof msxTfxOpt === 'function' ? msxTfxOpt() : { lite: false, shake: true, calm: false }; const calm = opt.calm;
  const play = useMsxSeaPlay(run, setRun, view, (q) => q.hits.length >= 3); const saved = picked ? null : play.saved; // 遊びの途中の控え(56-monsuc-season-kit.jsx)
  const [phase, setPhase] = useState(picked ? 'keep' : saved ? 'play' : 'in');
  const [c, setC] = useState(picked ? picked.c || 'a' : saved ? saved.c : null);
  const [hits, setHits] = useState(saved ? saved.hits : []);
  const [hold, setHold] = useState(null); // 止めた直後の判定(0・1・2)
  const [row, setRow] = useState(picked ? 9 : 0); // 能力がいくつ目まで伸びたか
  const root = useRef(null); const fx = useRef(null); const timers = useRef([]); const at = useRef(0); const pos = useRef(0); const glow = useRef(null); const lamps = useRef([]); const busy = useRef(false);
  const [size, setSize] = useState(null);
  const after = (ms, f) => { const t = setTimeout(f, ms); timers.current.push(t); return t; };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  React.useLayoutEffect(() => { const el = root.current; if (!el) return undefined; const fit = () => setSize({ W: el.clientWidth, H: el.clientHeight }); fit(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; if (ro) ro.observe(el); return () => { if (ro) ro.disconnect(); }; }, []);
  useEffect(() => { [...Object.values(MSX_XM_ART), MSX_SEA_CARE.hp, MSX_SEA_CARE.stress, ...['happy', 'excited', 'surprise', 'wink'].map((e) => msxXmBody(s.aid, e))].forEach((u) => { const i = new Image(); i.src = u; if (i.decode) i.decode().catch(() => {}); }); if (typeof SuccessSound !== 'undefined' && SuccessSound.preloadFiles) SuccessSound.preloadFiles([...MSX_XM_SE.map((n) => `audio/se-xm-${n}.mp3`), MSX_SEA_CARE.se]); return clear; }, []);
  useEffect(() => { if (view && view.id && typeof msxSeenMark === 'function') msxSeenMark(view.id); }, [view && view.id]);
  msxUseScene('playXmas', { season: 'winter' });
  const L = size ? msxXmLayout(size.W, size.H) : null;
  const c2 = { ...ctx, bond: bondLv }; const evOf = (sc) => { try { return (se && typeof se.event === 'function' && se.event(sc, c2)) || null; } catch (e) { return null; } };
  const lineOf = (sc) => { const e = evOf(sc); return (e ? [...(e.lines || []), ...(e.after || [])].find((x) => x.who === s.aid) : null) || null; };
  const grade = (picked && picked.grade) || 'good'; const big = grade === 'great';
  const box = MSX_XM_BOX[c || 'a']; const show = SUC.events.SHOW && SUC.events.SHOW[view.id]; const stats = (k) => (show && show.st[k]) || [];

  // 場面ごとの進み
  useEffect(() => {
    clear(); busy.current = false; if (!L) return undefined;
    if (phase === 'in') { msxXmSe('in'); after(calm ? 900 : 3300, () => setPhase('drop')); }
    if (phase === 'drop') { [0, 1, 2].forEach((i) => after(calm ? 0 : 330 + i * 210, () => { msxXmSe('drop'); const b = L.box[i]; if (fx.current) fx.current.puff(b.x, b.y - 6, b.s); })); after(calm ? 200 : 1150, () => setPhase('pick')); }
    if (phase === 'zoom') { msxXmSe('pick'); after(calm ? 100 : 620, () => setPhase('play')); }
    if (phase === 'shake') { msxXmSe('shake'); after(calm ? 200 : 1000, () => setPhase('open')); }
    if (phase === 'open') { msxXmSe(big ? 'open' : 'open-s'); if (fx.current) { const y = L.big.y - L.big.s * 0.62; fx.current.paper(L.big.x, y, big ? 130 : grade === 'good' ? 70 : 26); fx.current.spark(L.big.x, y, big ? 46 : 22, big ? '#ffd84a' : '#9fd0ff', big ? 520 : 340); } if (big) after(420, () => fx.current && fx.current.paper(L.big.x, L.big.y - L.big.s, 60)); after(calm ? 900 : big ? 2700 : 2100, () => setPhase('grow')); }
    if (phase === 'grow') msxSeaGrow({ after, calm, root, fx, L, setRow, se: msxXmSe, gold: '#ffd84a', done: () => setPhase('keep') });
    if (phase === 'keep') { setRow(9); if (!busy.current) msxXmSe('keep'); }
    return clear;
  }, [phase, !!L]);

  // 走る灯り(1コマごとに直接動かす)
  useEffect(() => {
    if (phase !== 'play' || hold !== null || play.wait || !L) return undefined;
    const i = hits.length; let raf = 0; at.current = performance.now(); let was = -1;
    const f = (n) => { raf = requestAnimationFrame(f); const p = msxXmPos(n - at.current, i); pos.current = p; const a = msxXmArc(L, p); if (glow.current) glow.current.style.transform = `translate3d(${a.x}px,${a.y}px,0)`; const k = Math.round(p); if (k !== was) { was = k; lamps.current.forEach((el, j) => { if (el) el.style.opacity = j === k ? 1 : 0; }); } };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [phase, hold, hits.length, play.wait, size && size.W, size && size.H]);
  const stop = (e) => {
    if (e && e.preventDefault && e.cancelable) e.preventDefault(); if (phase !== 'play' || hold !== null || play.wait || !L) return;
    const p = msxXmPos(performance.now() - at.current, hits.length); const j = msxXmJudge(p); const a = msxXmArc(L, p); const g = msxXmArc(L, MSX_XM_PLAY.goal); const next = [...hits, j]; const n = next.filter((x) => x === 2).length;
    if (glow.current) glow.current.style.transform = `translate3d(${a.x}px,${a.y}px,0)`;
    msxXmSe(j === 2 ? `hit${n}` : j ? 'good' : 'off'); if (fx.current) { if (j === 2) { fx.current.spark(g.x, g.y, 34, '#ffd84a', 380); fx.current.rise(L.big.x, L.big.y - 10, L.big.s * 0.5, 16, '#ffd84a'); } else if (j) fx.current.spark(a.x, a.y, 16, '#9fd0ff', 240); }
    try { if (j === 2 && navigator.vibrate) navigator.vibrate(18); } catch (_) { /* ふるえない端末 */ }
    setHits(next); setHold(j);
    if (next.length >= 3) commit(msxXmGrade(next)); else play.keep({ c, hits: next });
    after(calm ? 420 : next.length >= 3 ? 900 : 760, () => { setHold(null); if (next.length >= 3) setPhase('shake'); });
  };
  const commit = (g) => msxSeaCommit({ run: play.at.current, setRun, view, c, grade: g, playPre, title: '雪の夜のプレゼント', label: ((view.choices || []).length && ((evOf(view.lines) || { choices: [] }).choices.find((x) => x.c === c) || {}).t) || '' });
  useEffect(() => { if (saved && saved.hits.length >= 3) { commit(msxXmGrade(saved.hits)); setPhase('shake'); } }, []);
  const choose = (k) => { if (phase !== 'pick') return; setC(k); play.keep({ c: k, hits: [] }); setPhase('zoom'); };
  // 場面を押したら先へ(選ぶ・止める所では何もしない)
  const skip = () => { const n = { in: 'drop', drop: 'pick', shake: 'open', open: 'grow', grow: 'keep' }[phase]; if (n) setPhase(n); };
  const opened = ['open', 'grow', 'keep'].includes(phase); const panel = phase === 'grow' || phase === 'keep'; const playing = phase === 'zoom' || phase === 'play' || phase === 'shake';
  const say = phase === 'drop' || phase === 'pick' ? lineOf(view.lines) : phase === 'keep' ? lineOf(`${view.lines}.keep`) : phase === 'grow' ? lineOf(`${view.lines}.${grade}`) : null;
  const face = hold === 2 ? 'excited' : hold === 1 ? 'happy' : hold === 0 ? 'surprise' : phase === 'shake' ? 'surprise' : phase === 'open' ? (big ? 'excited' : 'happy') : say ? say.e || 'happy' : 'happy';
  const power = hits.reduce((a, b) => a + b, 0);
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  return (
    <div ref={root} className={`msx-xm p-${phase}${L && L.land ? ' land' : ''}${L && L.low ? ' low' : ''}${calm ? ' calm' : ''}${opt.lite ? ' lite' : ''}${hold !== null ? ` h${hold}` : ''}${opened && big ? ' big' : ''}${phase === 'grow' && row > 2 ? ' heal' : ''}`} style={L ? { '--h': L.H, ...(L.dn ? { '--dn': `${L.dn}px` } : {}) } : undefined} data-msx-season-show="xmas" data-msx-season-phase={phase} data-msx-season-grade={picked ? grade : ''} onClick={skip}>
      <style>{MSX_XM_CSS}</style>
      {L ? <>
        <div className="xm-cam">
          <img className="xm-bg" src="images/success/scenes-3d/home-winter-night.webp" alt="" draggable={false}/>
          <div className="xm-tree" style={{ left: px(L.tree.x), top: px(L.tree.y - L.tree.h), height: px(L.tree.h), width: px(L.tree.h * 0.692) }}><img src={msxXmSrc('tree')} alt="" draggable={false}/>{phase === 'in' ? <img className="dk" src={msxXmSrc('tree')} alt="" draggable={false}/> : null}
            {MSX_XM_LIGHTS.map(([x, y], i) => <i key={i} className={i === MSX_XM_LIGHTS.length - 1 ? 'st' : `l${i % 3}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, animationDelay: `${Math.round(500 + (0.78 - y) * 1700)}ms,${1500 + (i * 137) % 900}ms` }}/>)}</div>
          <div className="xm-floor"/>
          <div className="xm-who xm-aid" style={{ left: px(L.aid.x), top: px(L.aid.y - L.aid.h), height: px(L.aid.h) }}><i className="sd"/><img key={face} src={msxXmBody(s.aid, face)} alt="" draggable={false} data-msx-ev-wear={typeof msxWearFor === 'function' ? msxWearFor(s.aid) || 'normal' : 'normal'}/></div>
          <div className="xm-who xm-mon" style={{ left: px(L.mon.x), top: px(L.mon.y - L.mon.h), height: px(L.mon.h), width: px(L.mon.h) }}><i className="sd"/><i className="hl"/><div className="mv"><MsxMonArt run={run} live noPeak style={{ width: '100%', height: '100%', display: 'block', position: 'relative' }}/></div></div>
        </div>
        <div className="xm-dim"/>
        {opened ? <img className="xm-ray" src={msxXmSrc(big ? 'ray-gold' : 'ray-white')} alt="" draggable={false} style={{ left: px(L.big.x), top: px(L.big.y - L.big.s * 0.6) }}/> : null}
        {/* 灯りの列 */}
        {playing ? <div className="xm-arc"><svg width={L.W} height={L.H} aria-hidden="true"><path d={Array.from({ length: 41 }, (_, i) => { const a = msxXmArc(L, i / 4); return `${i ? 'L' : 'M'}${a.x.toFixed(1)} ${a.y.toFixed(1)}`; }).join('')}/></svg>
          {Array.from({ length: MSX_XM_PLAY.n }, (_, i) => { const a = msxXmArc(L, i); const gl = i === MSX_XM_PLAY.goal; const col = ['red', 'gold', 'blue', 'green'][i % 4]; const w = gl ? L.bulb * 2.1 : L.bulb; return <span key={i} className={`bl${gl ? ' gl' : ''}`} style={{ left: px(a.x), top: px(a.y), width: px(w), height: px(w), transform: `translate(-50%,-50%) rotate(${gl ? 0 : a.r.toFixed(1)}deg)` }}><img src={msxXmSrc(gl ? 'goal-off' : `bulb-${col}-off`)} alt="" draggable={false}/><img ref={(el) => { lamps.current[i] = el; }} className="on" src={msxXmSrc(gl ? 'goal-on' : `bulb-${col}-on`)} alt="" draggable={false}/></span>; })}
          <div ref={glow} className="xm-glow"/></div> : null}
        {/* 箱 */}
        {['a', 'b', 'c'].map((k, i) => {
          if (phase === 'in' || (panel && k !== c)) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase !== 'pick' && phase !== 'drop'; const T = go ? L.big : B; const K = MSX_XM_BOX[k].k;
          return <div key={k} className={`xm-box${go ? ' go' : ''}${c && !mine ? ' away' : ''}${opened && mine ? ' op' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
            {phase === 'pick' ? <button type="button" className="hit" aria-label={((evOf(view.lines) || { choices: [] }).choices.find((x) => x.c === k) || {}).t || k} onClick={(e) => { e.stopPropagation(); choose(k); }} data-msx-season-box={k}/> : null}
            <div className={`in w${Math.min(6, power)}`}><i className="sd"/>{mine && power ? <i className="au" style={{ opacity: Math.min(1, 0.25 + power * 0.14) }}/> : null}
              <img src={msxXmSrc(`box-${K}`)} alt="" draggable={false}/>{opened && mine ? <i className="li"/> : null}<img className="ld" src={msxXmSrc(`lid-${K}`)} alt="" draggable={false}/></div></div>; })}
        {phase === 'drop' || phase === 'pick' ? ['a', 'b', 'c'].map((k, i) => <div key={k} className="xm-tag" style={{ left: px(L.box[i].x), top: px(L.tag.y + (L.land ? 0 : L.box[i].y - L.box[0].y)), width: px(L.tag.w), animationDelay: `${700 + i * 90}ms` }} aria-hidden="true">{stats(k).map((x) => <span key={x} data-ki={x}>{msxIk(x, MSX_STAT_ICON[x], 'stat')}{MSX_STAT_NAME[x]}</span>)}</div>) : null}
        {/* 飛び出したおもちゃ */}
        {phase === 'open' ? stats(c).map((x, i) => <div key={x} className={`xm-toy t${i}`} style={{ width: px(L.toyS), height: px(L.toyS), left: px(L.toy[i].x), top: px(L.toy[i].y), '--fx': px(L.big.x - L.toy[i].x), '--fy': px(L.big.y - L.big.s * 0.5 - L.toy[i].y) }}><i/><img src={msxXmSrc(`toy-${x}`)} alt="" draggable={false}/></div>) : null}
        <MsxXmFx api={fx} lite={opt.lite} calm={calm}/>
        {phase === 'in' ? <div className="xm-title" style={{ left: px(L.title.x), top: px(L.title.y), width: px(L.title.w) }}><img src={msxXmSrc('title')} alt="雪の夜のプレゼント" draggable={false}/></div> : null}
        {hold !== null ? <img key={hits.length} className="xm-word" style={{ left: px(L.word.x), top: px(L.word.y), height: px(L.word.h) }} src={msxXmSrc(['w-close', 'w-nice', 'w-perfect'][hold])} alt={['おしい！', 'いいね！', 'ぴったり！'][hold]} draggable={false}/> : null}
        {phase === 'open' ? <><div className="xm-flash"/><img className="xm-stamp" style={{ left: px(L.stamp.x), top: px(L.stamp.y), height: px(L.stamp.h) }} src={msxXmSrc(big ? 'w-great' : grade === 'good' ? 'w-good' : 'w-close')} alt={big ? '大成功！' : grade === 'good' ? '成功！' : 'おしい！'} draggable={false}/></> : null}
        {say && !(phase === 'drop') ? <div key={`${phase}`} className="v-talk xm-talk" style={{ left: L.talk.left, right: L.talk.right, top: L.talk.top }}><span className="who">{msxAidName(s.aid)}</span><div>「{say.t.replace(/ w$/, '\u00a0w')}」</div></div> : null}
        {phase === 'play' ? <><div className="xm-cnt" style={L.land ? { left: px(L.big.x - 200), width: 400, top: 8 } : { left: 0, right: 0, top: px(L.talk.top) }}><span>灯りを星で止めよう</span><em>{[0, 1, 2].map((i) => <img key={i} className={hits[i] === 2 ? 'g' : hits[i] === 1 ? 'n' : hits[i] === 0 ? 'x' : ''} src={msxXmSrc(hits[i] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em></div>
          <button type="button" className="xm-hit" aria-label="止める" onPointerDown={stop} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') stop(e); }} onClick={(e) => e.stopPropagation()} data-msx-season-stop/>
          <div className="v-ft xm-ft" style={L.land ? { left: px(L.big.x - 120), width: 240 } : null} aria-hidden="true"><button type="button" className="go" tabIndex={-1}>止める!</button></div></> : null}
        {panel ? <MsxSeaPanel L={L} s={s} picked={picked} stats={stats(c)} row={row} calm={calm} keep={phase === 'keep'} toy={(x) => msxXmSrc(`toy-${x}`)} mem={view.show && view.show.mem} onNext={() => { if (phase === 'keep') onDone(run); else setPhase('keep'); }}/> : null}
        {phase === 'play' && play.wait ? <MsxSeaAgain onGo={() => { msxXmSe('pick'); play.go(); }}/> : null}
        {['in', 'drop', 'open'].includes(phase) ? <span className="xm-skip" aria-hidden="true">▶▶</span> : null}
        <div className="xm-cur"/>
      </> : null}
    </div>
  );
}
const MSX_XM_CSS = `
.msx .msx-xm{position:absolute;inset:0;z-index:30;overflow:hidden;background:#101c4a;color:#fff;cursor:pointer;touch-action:manipulation;contain:strict}
.msx-xm img{-webkit-user-drag:none;user-select:none;-webkit-user-select:none}
.msx-xm .xm-cam,.msx-xm .xm-dim,.msx-xm .xm-arc,.msx-xm .xm-fx,.msx-xm .xm-flash,.msx-xm .xm-cur{position:absolute;inset:0;pointer-events:none}
.msx-xm .xm-fx{width:100%;height:100%}
.msx-xm .xm-cam{transform-origin:66% 30%;transition:transform .7s cubic-bezier(.3,.9,.3,1)}
.msx-xm.p-in .xm-cam{animation:xmCam 1.7s cubic-bezier(.35,.1,.2,1) both}.msx-xm .xm-who{transition:translate .6s cubic-bezier(.3,1.2,.4,1)}.msx-xm.p-in .xm-who{translate:0 var(--dn,0px)}
/* 題字が落ちてから、助手とモンスターが下から跳ねて入る(題字と顔を重ねない) */.msx-xm.p-in .xm-aid{animation:xmCome .75s 1.25s cubic-bezier(.25,1.25,.4,1) both}.msx-xm.p-in .xm-mon{animation:xmCome .75s 1.5s cubic-bezier(.25,1.25,.4,1) both}@keyframes xmCome{from{transform:translateX(-50%) translateY(190%)}to{transform:translateX(-50%)}}
.msx-xm.p-zoom .xm-cam,.msx-xm.p-play .xm-cam,.msx-xm.p-shake .xm-cam{transform:scale(1.03) translateY(1%)}
.msx-xm.p-grow .xm-cam,.msx-xm.p-keep .xm-cam{transform:translateY(-3%)}.msx-xm.low.p-grow .xm-cam,.msx-xm.low.p-keep .xm-cam{transform:none}.msx-xm.land .xm-cam{transform:none!important}
@keyframes xmCam{from{transform:scale(1.4) translateY(5%)}to{transform:none}}
.msx-xm .xm-bg{position:absolute;left:0;top:0;width:100%;height:112%;object-fit:cover;object-position:8% 50%}.msx-xm.land .xm-bg{height:100%;object-position:50% 78%}
.msx-xm .xm-floor{position:absolute;left:0;right:0;bottom:-12%;height:52%;background:linear-gradient(#0000,#0a1644a6 78%)}
.msx-xm .xm-tree{position:absolute;transform:translateX(-50%)}.msx-xm .xm-tree img{width:100%;height:100%;object-fit:contain}.msx-xm .xm-tree .dk{position:absolute;inset:0;filter:brightness(.34) saturate(.8);animation:xmTree 1.7s .5s ease-out both}
@keyframes xmTree{to{opacity:0}}
.msx-xm .xm-tree i{position:absolute;width:15%;height:10.4%;margin:-5.2% 0 0 -7.5%;transform:translate(0,-25%);border-radius:50%;opacity:0;background:radial-gradient(circle,#fff 0 8%,var(--l,#ffd98a) 18%,#ffd98a00 68%);animation:xmOn .5s ease-out both,xmTw 2.2s ease-in-out infinite}
.msx-xm .xm-tree .l1{--l:#ffb3a6}.msx-xm .xm-tree .l2{--l:#a8dcff}.msx-xm .xm-tree i.st{width:78%;height:54%;margin:-27% 0 0 -39%;background:radial-gradient(circle,#fff8d0cc 0 4%,#ffd24a88 16%,#ffb02a2e 40%,#ffb02a00 68%)}
@keyframes xmOn{from{opacity:0;transform:translate(0,-25%) scale(.2)}to{opacity:.95;transform:translate(0,-25%) scale(1)}}@keyframes xmTw{0%,100%{opacity:.95}50%{opacity:.4}}
.msx-xm .xm-who{position:absolute;transform:translateX(-50%)}.msx-xm .sd{position:absolute;left:8%;right:8%;bottom:-3%;height:9%;border-radius:50%;background:radial-gradient(#0a174fb8,#0a174f00 70%)}
.msx-xm .xm-aid{aspect-ratio:.52}.msx-xm .xm-aid img{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;transform:translateX(-50%);animation:xmFace .28s ease-out}
@keyframes xmFace{0%{transform:translateX(-50%) translateY(0) scale(1.015,.985)}45%{transform:translateX(-50%) translateY(-2.4%) scale(.992,1.012)}100%{transform:translateX(-50%)}}
.msx-xm .xm-mon .mv{position:absolute;inset:0;transform-origin:50% 100%;animation:xmHop 2.6s ease-in-out infinite}
@keyframes xmHop{0%,70%,100%{transform:none}76%{transform:scale(1.05,.94)}84%{transform:translateY(-6%) scale(.97,1.04)}92%{transform:scale(1.04,.96)}}
.msx-xm.h2 .xm-mon .mv,.msx-xm.p-open .xm-mon .mv,.msx-xm.p-grow .xm-mon .mv{animation:xmJump .62s cubic-bezier(.3,.7,.4,1) 3}
.msx-xm.big.p-open .xm-mon .mv,.msx-xm.big.p-grow .xm-mon .mv{animation-iteration-count:infinite}
@keyframes xmJump{0%,100%{transform:scale(1.08,.9)}45%{transform:translateY(-24%) scale(.95,1.07) rotate(-4deg)}85%{transform:scale(1.02,.97)}}
/* 見せ場のあいだは、ふだんのしぐさ(横を向く・ひとこと)を止めて、跳ねるだけにする */.msx-xm:is(.p-play,.p-shake,.p-open) .xm-mon :is(.msxfx-act,.msxfx-hop){animation:none!important}.msx-xm:is(.p-play,.p-shake,.p-open) .xm-mon .msxfx-bub{display:none}
.msx-xm.h0 .xm-mon .mv{animation:xmNo .5s ease-out}@keyframes xmNo{20%,60%{transform:rotate(-4deg)}40%,80%{transform:rotate(4deg)}}
.msx-xm .xm-dim{opacity:0;transition:opacity .5s;background:radial-gradient(130% 62% at 50% 82%,#050b2ed9,#050b2e99 55%,#050b2e22 100%)}
.msx-xm.land .xm-dim{background:radial-gradient(60% 110% at 72% 60%,#050b2ed9,#050b2e88 60%,#050b2e00 100%)}
.msx-xm.p-zoom .xm-dim,.msx-xm.p-play .xm-dim{opacity:.72}.msx-xm.p-shake .xm-dim{opacity:1}.msx-xm.p-open .xm-dim{opacity:.18}
.msx-xm .xm-title{position:absolute;pointer-events:none;transform:translate(-50%,-50%)}.msx-xm .xm-title img{display:block;width:100%;animation:xmTi 2.9s .45s cubic-bezier(.2,1.3,.35,1) both}
@keyframes xmTi{0%{transform:translateY(-190%) rotate(-9deg);opacity:0}14%{transform:none;opacity:1}18%{transform:scale(1.05,.93)}24%{transform:none}86%{transform:none;opacity:1}100%{transform:translateY(-60%) scale(.9);opacity:0}}
.msx-xm .xm-box{position:absolute;left:0;top:0;transform-origin:50% 100%;transition:transform .58s cubic-bezier(.3,1.25,.4,1),opacity .3s;pointer-events:none}
.msx-xm .xm-box .hit{position:absolute;inset:-6% -4% -34%;z-index:4;background:none;border:0;pointer-events:auto;cursor:pointer;padding:0;box-shadow:none;min-height:0}
.msx-xm .xm-box .in{position:absolute;inset:0;transform-origin:50% 96%}.msx-xm .xm-box .in>img{position:absolute;inset:0;width:100%;height:100%}.msx-xm .xm-box .sd{left:10%;right:10%;bottom:-1%;height:14%}
.msx-xm.p-drop .xm-box .in{animation:xmDrop .72s var(--d,0ms) cubic-bezier(.5,0,.8,.6) both}
@keyframes xmDrop{0%{transform:translateY(-640%) rotate(-16deg)}46%{transform:translateY(0) scale(1.16,.8);animation-timing-function:ease-out}64%{transform:translateY(-13%) scale(.96,1.05) rotate(3deg);animation-timing-function:ease-in}82%{transform:scale(1.05,.95)}100%{transform:none}}
.msx-xm.p-pick .xm-box .in{animation:xmIdle 2.1s calc(var(--d,0ms)*2) ease-in-out infinite}
@keyframes xmIdle{0%,62%,100%{transform:none}70%{transform:rotate(-3.5deg)}78%{transform:rotate(3.5deg)}86%{transform:rotate(-2deg) scale(1.02)}}
.msx-xm .xm-box:active .in{transform:scale(1.06,.93)!important;animation:none!important}
.msx-xm .xm-box.away{opacity:0;transition:opacity .28s}.msx-xm .xm-box.away .in{transform:translateY(60%) scale(.6);transition:transform .3s ease-in}
.msx-xm .xm-box .au{position:absolute;inset:-34% -34% -22%;border-radius:50%;background:radial-gradient(circle,#fff6c8 0,#ffd84aaa 26%,#ff9f2a44 50%,#ff9f2a00 70%);animation:xmPul .8s ease-in-out infinite alternate}@keyframes xmPul{to{transform:scale(1.09)}}
.msx-xm.h2 .xm-box.go .in{animation:xmHit .5s cubic-bezier(.3,1.4,.4,1)}.msx-xm.h1 .xm-box.go .in{animation:xmHit .4s ease-out}@keyframes xmHit{25%{transform:scale(1.16,.84)}55%{transform:translateY(-10%) scale(.95,1.07)}}
.msx-xm.p-shake .xm-box.go .in{animation:xmShake .13s linear infinite,xmSwell 1s ease-in both}@keyframes xmShake{0%{rotate:-4deg}50%{rotate:4deg;translate:0 -2%}100%{rotate:-4deg}}@keyframes xmSwell{to{scale:1.13 1.06}}
.msx-xm .xm-box.op .in{animation:xmPop .5s cubic-bezier(.2,1.5,.4,1)}@keyframes xmPop{0%{transform:scale(1.24,.74)}50%{transform:scale(.93,1.1)}}
.msx-xm .xm-box.op .ld{animation:xmLid 1.15s cubic-bezier(.15,.7,.5,1) both}@keyframes xmLid{0%{transform:none;opacity:1}55%{opacity:1}100%{transform:translate(58%,-190%) rotate(142deg);opacity:0}}
.msx-xm .xm-box .li{position:absolute;left:12%;right:12%;bottom:56%;height:135%;transform-origin:50% 100%;background:linear-gradient(0deg,#fff6c4e6,#ffe07a88 34%,#ffd84a00);clip-path:polygon(18% 100%,82% 100%,112% 0,-12% 0);animation:xmBeam .5s ease-out both}@keyframes xmBeam{from{transform:scale(.5,0)}}
.msx-xm.p-grow .xm-box .li,.msx-xm.p-keep .xm-box .li{opacity:.45;transition:opacity .4s}
.msx-xm.p-grow:not(.land) .xm-box.go,.msx-xm.p-keep:not(.land) .xm-box.go{opacity:0}
.msx-xm.land.p-grow .xm-box.go,.msx-xm.land.p-keep .xm-box.go{opacity:0}
.msx-xm .xm-tag{position:absolute;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 4px 5px;border-radius:9px;border:2px solid #6b3a18;background:linear-gradient(#fff3d2 0 48%,#f7dca4 48%);box-shadow:0 3px 0 #3f200c,0 5px 9px #0006;color:#4a2408;font-size:13px;font-weight:900;line-height:1.25;white-space:nowrap;pointer-events:none;animation:xmTag .4s cubic-bezier(.2,1.5,.4,1) both}
.msx-xm .xm-tag>span{display:inline-flex;align-items:center;gap:3px}.msx-xm .xm-tag img,.msx-xm .xm-tag i{width:16px;height:16px;flex:none}
.msx-xm.low .xm-tag{font-size:11px;padding:2px 2px 3px}.msx-xm.land .xm-tag{font-size:12px;padding:3px 3px 4px}
@keyframes xmTag{from{opacity:0;scale:.4;translate:0 -14px}}
.msx-xm .xm-arc{animation:xmFade .4s ease-out}.msx-xm.p-shake .xm-arc{opacity:0;transition:opacity .3s}@keyframes xmFade{from{opacity:0}}
.msx-xm .xm-arc svg{position:absolute;left:0;top:0;overflow:visible}.msx-xm .xm-arc path{fill:none;stroke:#1d5a3c;stroke-width:4;stroke-linecap:round;filter:drop-shadow(0 2px 1px #0007)}
.msx-xm .bl{position:absolute}.msx-xm .bl img{position:absolute;inset:0;width:100%;height:100%}.msx-xm .bl .on{opacity:0}.msx-xm .bl.gl{z-index:2}.msx-xm .bl.gl::before{content:'';position:absolute;inset:-26%;border-radius:50%;border:2px solid #ffe07a;opacity:.8;animation:xmGoal 1.1s ease-out infinite}@keyframes xmGoal{from{transform:scale(.62);opacity:.9}to{transform:scale(1.15);opacity:0}}
.msx-xm.h2 .bl .on{opacity:1!important}.msx-xm.h2 .bl.gl{animation:xmStarPop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes xmStarPop{40%{scale:1.5}}
.msx-xm .xm-glow{position:absolute;left:0;top:0;width:0;height:0;z-index:3;will-change:transform}.msx-xm .xm-glow::after{content:'';position:absolute;left:-46px;top:-46px;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle,#fff 0 9%,#fff2b4e6 17%,#ffd24a88 34%,#ffb02a00 68%)}
.msx-xm .xm-word,.msx-xm .xm-stamp{position:absolute;width:auto;max-width:none;pointer-events:none;transform:translate(-50%,-50%)}
.msx-xm .xm-word{animation:xmWord .72s cubic-bezier(.2,1.5,.4,1) both}@keyframes xmWord{0%{transform:translate(-50%,-50%) scale(.2) rotate(-14deg);opacity:0}30%{transform:translate(-50%,-50%) scale(1.14) rotate(-3deg);opacity:1}45%,82%{transform:translate(-50%,-50%) scale(1) rotate(-3deg);opacity:1}100%{transform:translate(-50%,-85%) scale(.96) rotate(-3deg);opacity:0}}
.msx-xm .xm-stamp{animation:xmStamp .6s .28s cubic-bezier(.2,1.4,.4,1) both}@keyframes xmStamp{0%{transform:translate(-50%,-50%) scale(2.7) rotate(7deg);opacity:0}55%{transform:translate(-50%,-50%) scale(.93) rotate(-4deg);opacity:1}100%{transform:translate(-50%,-50%) rotate(-3deg);opacity:1}}
.msx-xm.big .xm-stamp{animation:xmStamp .6s .28s cubic-bezier(.2,1.4,.4,1) both,xmBeat .7s .95s ease-in-out infinite alternate}@keyframes xmBeat{to{scale:1.06}}
.msx-xm .xm-flash{background:radial-gradient(circle at 50% 72%,#fff,#fff3b8 40%,#ffe07a00 100%);animation:xmFlash .6s ease-out both}@keyframes xmFlash{from{opacity:1}to{opacity:0}}
.msx-xm .xm-ray{position:absolute;width:640px;height:640px;margin:-320px 0 0 -320px;max-width:none;pointer-events:none;animation:xmSpin 26s linear infinite}@keyframes xmSpin{from{transform:scale(2)}to{transform:scale(2) rotate(360deg)}}
.msx-xm.p-grow .xm-ray,.msx-xm.p-keep .xm-ray{opacity:.35;animation-play-state:paused;transition:opacity .5s}
.msx-xm .xm-toy{position:absolute;pointer-events:none;translate:-50% -50%;animation:xmToy .95s cubic-bezier(.2,.9,.3,1) both}.msx-xm .xm-toy.t1{animation-delay:.13s}
.msx-xm .xm-toy i{position:absolute;inset:-40%;border-radius:50%;background:radial-gradient(circle,#fff8d2 0,#ffe07a99 28%,#ffd84a00 66%)}.msx-xm .xm-toy img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;animation:xmFloat 1.5s ease-in-out infinite alternate}
@keyframes xmToy{0%{transform:translate(var(--fx),var(--fy)) scale(.15) rotate(-120deg)}62%{transform:translate(0,-26%) scale(1.14) rotate(10deg)}100%{transform:none}}@keyframes xmFloat{from{transform:translateY(-4%) rotate(-5deg)}to{transform:translateY(5%) rotate(5deg)}}
.msx .msx-xm .xm-talk{bottom:auto;text-wrap:balance;z-index:6;font-size:13px;pointer-events:none;animation:xmTalk .3s cubic-bezier(.2,1.4,.4,1)}@keyframes xmTalk{from{opacity:0;transform:scale(.9)}}
.msx-xm .xm-cnt{position:absolute;z-index:6;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}.msx-xm .xm-cnt span{font-size:16px;font-weight:900;text-shadow:0 1px 2px #06103c,0 0 8px #06103c,0 0 14px #06103c}
.msx-xm .xm-cnt em{display:flex;gap:4px;font-style:normal}.msx-xm .xm-cnt em img{width:30px;height:30px}.msx-xm .xm-cnt .n{filter:saturate(.35) brightness(1.1)}.msx-xm .xm-cnt .x{opacity:.45}.msx-xm .xm-cnt .g{animation:xmStarPop .5s cubic-bezier(.2,1.6,.4,1)}
.msx-xm.land .xm-cnt{flex-direction:row;justify-content:center;gap:10px}.msx-xm.h0 .xm-cnt,.msx-xm.h1 .xm-cnt,.msx-xm.h2 .xm-cnt{opacity:.001}
.msx-xm .xm-hit{position:absolute;inset:0;z-index:8;background:none;border:0;box-shadow:none;cursor:pointer;touch-action:none}
.msx .msx-xm .xm-ft{position:absolute!important;left:22px;right:22px;top:auto!important;bottom:12px;z-index:5;margin:0;padding:0;pointer-events:none;background:none!important;border:0!important;box-shadow:none!important}.msx-xm.low .xm-ft{bottom:8px}
.msx-xm .xm-hit:active+.xm-ft{transform:translateY(4px)}
.msx-xm .sea-again{position:absolute;inset:0;z-index:12;display:flex;align-items:center;justify-content:center;background:#0a0a2899}.msx .msx-xm .sea-again .v-ft{position:static!important;width:min(280px,76%);margin:0;padding:0;background:none!important;border:0!important;box-shadow:none!important}
.msx-xm .xm-panel{position:absolute;z-index:6;display:flex;flex-direction:column;gap:6px;animation:xmUp .42s cubic-bezier(.2,1.15,.4,1);cursor:default}@keyframes xmUp{from{transform:translateY(60%);opacity:0}}
.msx-xm .xm-row{position:relative;display:grid;grid-template-columns:54px 1fr auto 74px;align-items:center;gap:8px;height:54px;padding:0 12px 6px 6px;border-radius:14px;border:2px solid #7a4a22;background:linear-gradient(#4a2a14f2 0 50%,#38200ff2 50%);box-shadow:0 3px 0 #1c0e05;transition:border-color .2s}
.msx-xm .xm-rows{display:flex;flex-direction:column;gap:5px}.msx-xm .xm-row.hp .tr u{background:linear-gradient(#a8ffb8 0 50%,#35c95a 50%)}.msx-xm .xm-row.st .tr u{background:linear-gradient(#ffb8dc 0 50%,#f0569c 50%)}.msx-xm .xm-row.hp em{color:#8dffa6;text-shadow:0 2px 0 #0b4a20,1px 0 0 #0b4a20,-1px 0 0 #0b4a20,0 -1px 0 #0b4a20}.msx-xm .xm-row.st em{color:#ffa8d6;text-shadow:0 2px 0 #6a1040,1px 0 0 #6a1040,-1px 0 0 #6a1040,0 -1px 0 #6a1040}.msx-xm .xm-row em.w,.msx-xm.low .xm-row em.w,.msx-xm.land .xm-row em.w{font-size:16px;white-space:nowrap}
.msx-xm:is(.p-grow,.p-keep):not(.land) .xm-mon{translate:0 calc(var(--h)*-.15px);transition:translate .4s cubic-bezier(.3,1.2,.4,1)}.msx-xm.low:is(.p-grow,.p-keep):not(.land) .xm-mon{translate:0 calc(var(--h)*-.18px);--jp:-6%}
.msx-xm .xm-mon .hl{position:absolute;inset:-14% -22% -6%;border-radius:50%;opacity:0;pointer-events:none;background:radial-gradient(circle,#f2ffd8 0,#9dffb4cc 34%,#5cf08a55 56%,#5cf08a00 70%)}.msx-xm.heal .xm-mon .hl{animation:xmHeal 1.1s ease-out both}@keyframes xmHeal{0%{opacity:0;transform:scale(.5)}28%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.2)}}
.msx-xm.heal .xm-mon .mv{animation:xmGenki 1.1s cubic-bezier(.3,.7,.4,1) both!important}@keyframes xmGenki{0%{transform:scale(1.06,.9)}22%{transform:translateY(var(--jp,-15%)) scale(.95,1.08)}42%{transform:scale(1.08,.9)}62%{transform:translateY(calc(var(--jp,-15%)/2)) scale(.98,1.04)}82%{transform:scale(1.03,.97)}100%{transform:none}}
.msx-xm .xm-row>img{width:54px;height:54px;margin-top:-7px;object-fit:contain;filter:drop-shadow(0 3px 3px #0007)}.msx-xm .xm-row .nm{font-size:16px;font-weight:900}.msx-xm .xm-row .nv{font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}
.msx-xm .xm-row em{font-style:normal;font-size:24px;font-weight:900;color:#ffe04a;text-align:right;text-shadow:0 2px 0 #7a2c06,1px 0 0 #7a2c06,-1px 0 0 #7a2c06,0 -1px 0 #7a2c06;opacity:0;font-variant-numeric:tabular-nums}
.msx-xm .xm-row.on{border-color:#ffd84a;animation:xmRow .45s cubic-bezier(.2,1.5,.4,1)}.msx-xm .xm-row.on em{opacity:1;animation:xmPlus .5s cubic-bezier(.2,1.7,.4,1)}.msx-xm .xm-row.on>img{animation:xmTi2 .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes xmRow{35%{transform:scale(1.035)}}@keyframes xmPlus{0%{transform:scale(2.2);opacity:0}}@keyframes xmTi2{40%{transform:scale(1.35) rotate(-10deg)}}
.msx-xm .xm-row .tr{position:absolute;left:68px;right:12px;bottom:5px;height:6px;border-radius:3px;background:#160a03;overflow:hidden}.msx-xm .xm-row .tr u{display:block;height:100%;border-radius:3px;background:linear-gradient(#ffe98a 0 50%,#ffb52a 50%);transform-origin:0 50%;transition:transform .55s cubic-bezier(.2,.8,.3,1)}
.msx-xm .xm-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 6px;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s}.msx-xm .xm-chips.on{opacity:1;transform:none}
.msx-xm .xm-chips>span{display:inline-flex;align-items:center;gap:3px;height:24px;padding:0 8px;border-radius:8px;background:#0a1644cc;font-size:11px;font-weight:800;white-space:nowrap}.msx-xm .xm-chips b{font-size:13px;color:#ffe04a}.msx-xm .xm-chips b.d{color:#ff9a9a}.msx-xm .xm-chips .e{display:inline-flex;width:15px;height:15px;align-items:center;justify-content:center}
.msx-xm .xm-mem{display:flex;align-items:center;gap:10px;height:76px;padding:0 12px 0 6px;border-radius:14px;border:2px solid #ffd84a;background:#7a1524f2;box-shadow:0 3px 0 #3c0810;visibility:hidden}.msx-xm .xm-mem.on{visibility:visible;animation:xmMem .5s cubic-bezier(.2,1.4,.4,1)}@keyframes xmMem{from{transform:translateY(-30px) scale(.8);opacity:0}}
.msx-xm .xm-mem img{height:88px;width:70px;object-fit:contain;margin:-14px 0 -4px;transform-origin:50% 0;animation:xmSwing 1.9s ease-in-out infinite alternate}@keyframes xmSwing{from{rotate:-7deg}to{rotate:7deg}}
.msx-xm .xm-mem span{display:flex;flex-direction:column;min-width:0}.msx-xm .xm-mem small{font-size:11px;color:#ffd9a0}.msx-xm .xm-mem b{font-size:16px;font-weight:900}.msx-xm .xm-mem u{text-decoration:none;font-size:11px;font-weight:700}
.msx .msx-xm .xm-panel .v-ft{position:static!important;margin:2px 0 0;padding:0;background:none!important;border:0!important;box-shadow:none!important}
.msx-xm.low .xm-rows{gap:3px}.msx-xm.low .xm-row{height:42px;grid-template-columns:40px 1fr auto 60px}.msx-xm.low .xm-row>img{width:40px;height:40px;margin-top:-4px}.msx-xm.low .xm-row .tr{left:52px;bottom:4px;height:5px}.msx-xm.low .xm-row .nv,.msx-xm.low .xm-row em{font-size:20px}.msx-xm.low .xm-panel{gap:4px}.msx-xm.low .xm-mem{height:60px;line-height:1.3}.msx-xm.land .xm-mem{line-height:1.3}.msx-xm.low .xm-mem img{height:66px;width:52px;margin:-8px 0 0}
.msx-xm.land .xm-rows{display:grid;grid-template-columns:1fr 1fr;gap:6px}.msx-xm.land .xm-row{height:50px;grid-template-columns:42px 1fr auto 52px;gap:4px;padding:0 8px 6px 4px}.msx-xm.land .xm-row>img{width:42px;height:42px;margin-top:-4px}.msx-xm.land .xm-row .nm{font-size:14px;white-space:nowrap}.msx-xm.land .xm-row .nv,.msx-xm.land .xm-row em{font-size:20px}.msx-xm.land .xm-row .tr{left:50px;right:8px}.msx-xm.land .xm-mem{height:60px}.msx-xm.land .xm-mem img{height:68px;width:54px;margin:-8px 0 0}
.msx-xm .xm-skip{position:absolute;right:12px;top:calc(12px + var(--mh-sa-top,0px));font-size:13px;letter-spacing:-.2em;opacity:.7;text-shadow:0 1px 3px #000;pointer-events:none}
.msx-xm .xm-cur{background:#eef4ff;opacity:0}.msx-xm.p-in .xm-cur{animation:xmCur .8s ease-out both}@keyframes xmCur{from{opacity:1}to{opacity:0}}
.msx-xm.lite .xm-tree i:not(.st){animation:xmOn .5s ease-out both}.msx-xm.lite .xm-ray{animation:none}
.msx-xm.calm *,.msx-xm.calm{animation-duration:.01ms!important;animation-iteration-count:1!important;animation-delay:0ms!important;transition-duration:.01ms!important}.msx-xm.calm .xm-title img{animation:none!important}.msx-xm.calm .xm-word{animation:none!important}
`;
