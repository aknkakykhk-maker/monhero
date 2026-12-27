// ── ビートクエストの切り替え(出会い): 物語・地図・前の戦い → 戦い、戦い → 結果・物語・地図(社長 r1226-219「いきなり変わる。暗転やエンカウントのようなアクセントがほしい」) ──
// 画面の部品とは別の1枚を .mh-app の直下に重ねる。流れは 閉じる → 真っ暗 →(裏で画面を替える)→ 敵の影と名前 → 色が戻る → 開く。
//   重い用意(戦いの画面・絵・音・曲の先読み)は、真っ暗の裏で済ませる。閉じる間だけ1コマずつ描き、画面を替えた後は端末まかせの動き(animate)だけにするので、重くても止まって見えない
//   画面を替える仕事(swap)は必ず1回呼ぶ。演出が作れない時・途中で失敗した時も、替えることは止めない
// 案は2つ(見本): a … 音の波 / b … 音符の形で閉じる。window.__mhBqCut で選ぶ。社長が決めたら片方を消す
const BEAT_QUEST_CUT = { on: null, hold: null };
const beatQuestCutStyle = () => (typeof window !== 'undefined' && window.__mhBqCut === 'b' ? 'b' : 'a');
// 時刻(ms)。shut … 閉じ終わり・hit … 影と名前が出る・lit … 色が戻る・open … 開き始め・end … 終わり
const BEAT_QUEST_CUT_T = Object.freeze({
  foe: { shut: 270, hit: 320, lit: 510, open: 610, end: 820 },
  first: { shut: 360, hit: 460, lit: 840, open: 1060, end: 1320 },
  boss: { shut: 340, rise: 460, hit: 780, lit: 960, open: 1270, end: 1500 },
  quick: { shut: 170, open: 200, end: 400 },
  back: { shut: 230, open: 270, end: 520 },
  fade: { shut: 170, open: 200, end: 400 }, // 演出「短く」「なし」・動きを減らす設定。暗転だけ
});
// 音 [時刻の名前, ずれ ms, 音, 大きさ dB]。今ある音で仮に組んだ物(物語の音の作り直しと合わせる)
const BEAT_QUEST_CUT_SE = Object.freeze({
  a: { foe: [['', 0, 'k-sound-1', -9], ['', 30, 'foe-wave', -9], ['hit', 0, 'low-1', -1], ['hit', 0, 'k-body-1', -7], ['lit', 0, 'rise', -13]],
    first: [['', 0, 'k-sound-1', -9], ['', 40, 'foe-wave', -8], ['hit', 0, 'low-2', -1], ['hit', 0, 'k-body-1', -6], ['lit', 0, 'rise', -11]],
    boss: [['', 0, 'k-sound-2', -8], ['', 40, 'foe-wave', -6], ['rise', 0, 'k-quake-2', -8], ['hit', 0, 'boss-slam', 0], ['hit', 20, 'low-3', -3]],
    quick: [['', 0, 'k-sound-1', -13]], back: [['', 0, 'bit-note', -8], ['', 0, 'k-gust-1', -17]], fade: [] },
  b: { foe: [['', 0, 'crit-ring', -14], ['', 60, 'k-gust-2', -8], ['hit', 0, 'low-1', -3], ['open', 0, 'rise', -10]],
    first: [['', 0, 'crit-ring', -13], ['', 80, 'k-gust-2', -7], ['hit', 0, 'low-2', -2], ['open', 0, 'rise', -9]],
    boss: [['', 0, 'crit-ring', -12], ['', 70, 'k-gust-2', -6], ['hit', 0, 'boss-slam', -1], ['hit', 20, 'low-3', -4], ['open', 0, 'rise', -9]],
    quick: [['', 0, 'k-gust-2', -13]], back: [['', 0, 'bit-note', -8], ['', 0, 'k-gust-2', -17]], fade: [] },
});
const beatQuestCutSeLoad = () => { if (typeof Audio_ !== 'object' || !Audio_ || typeof Audio_.preloadSE !== 'function') return; const T = BEAT_QUEST_CUT_SE[beatQuestCutStyle()]; new Set(Object.values(T).flat().map((x) => x[2])).forEach((n) => Audio_.preloadSE(beatQuestSeFile(n))); };

const BEAT_QUEST_CUT_CSS = `
.bqcut{position:absolute;inset:0;z-index:41000;overflow:hidden;container:bqcut / size;touch-action:none;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
.bqcut>canvas{position:absolute;inset:0;width:100%;height:100%}
.bqcut .dk{position:absolute;inset:0;background:#07050d;opacity:0}
.bqcut .bg{position:absolute;inset:-3%;background:var(--bg) center 62%/cover no-repeat;opacity:0}
.bqcut .rg{position:absolute;left:50%;top:44%;width:60cqmax;height:60cqmax;margin:-30cqmax 0 0 -30cqmax;border-radius:50%;border:3px solid #ffe2a0;opacity:0}
.bqcut .rg.r2{border-color:#8fd8ff;border-width:2px}
.bqcut .hl{position:absolute;left:50%;top:44%;width:96cqmin;height:96cqmin;margin:-48cqmin 0 0 -48cqmin;border-radius:50%;background:radial-gradient(closest-side,#e4ccffb8,#8d6bff70 46%,transparent);opacity:0}
.bqcut.boss .hl{background:radial-gradient(closest-side,#ffb27ac0,#d2404878 48%,transparent)}
.bqcut .fg{position:absolute;left:0;right:0;top:12%;height:52%;transform-origin:50% 100%;opacity:0}
.bqcut.boss .fg{left:-6%;right:-6%;top:6%;height:64%}
.bqcut .fg img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqcut .fg .sh{filter:brightness(0)}.bqcut .fg .lt{opacity:0}.bqcut .fg .ey{opacity:0}
.bqcut .nm{position:absolute;left:0;right:0;top:67%;margin:0;padding:9px 10px 11px;text-align:center;color:#fff3d6;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 12px / 0 stretch;opacity:0}
.bqcut .nm small{display:block;font:900 13px/1.3 var(--bq-serif);color:#ffd58a;letter-spacing:.2em}
.bqcut .nm b{display:block;font:900 min(8.6cqw,34px)/1.2 var(--bq-serif);word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.bqcut.boss .nm{top:70%;padding:12px 10px 15px}.bqcut.boss .nm b{font-size:min(12cqw,50px)}
@container bqcut (min-aspect-ratio:1/1){.bqcut .fg{top:5%;height:66%}.bqcut.boss .fg{top:0;height:74%}.bqcut .nm{top:72%;padding:6px 10px 8px}.bqcut.boss .nm{top:70%;padding:6px 10px 9px}.bqcut .nm b{font-size:min(5cqw,34px)}.bqcut.boss .nm b{font-size:min(6cqw,46px)}}
`;
// 今見えている、いちばん大きい絵(img か CSS の背景)を探して、見えているとおりの置き方で写す。波の「ゆがみ」を作るのに使う。読み終わるまでは null(ゆがみ無しで進む)
const beatQuestCutPic = (root, host) => {
  const R = host.getBoundingClientRect(), W = host.clientWidth, H = host.clientHeight, turned = host.getAttribute('data-mh-view-rotation') === 'true', box = { pic: null }; let best = null;
  for (const n of root.querySelectorAll('img,[style*="background"],[class*="bg"],[class*="field"],[class*="scene"]')) {
    const r = n.getBoundingClientRect(), b = turned ? { x: r.top - R.top, y: R.right - r.right, w: r.height, h: r.width } : { x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height };
    const part = Math.max(0, Math.min(W, b.x + b.w) - Math.max(0, b.x)) * Math.max(0, Math.min(H, b.y + b.h) - Math.max(0, b.y)); if (part < W * H * 0.3 || (best && part <= best.part)) continue;
    const s = getComputedStyle(n), img = n.tagName === 'IMG', m = img ? null : /url\("?([^")]+)"?\)/.exec(s.backgroundImage || ''), src = img ? n.currentSrc || n.src : m && m[1]; if (!src || s.visibility === 'hidden') continue;
    best = { part, b, src, fit: img ? s.objectFit : /contain/.test(s.backgroundSize) ? 'contain' : 'cover', pos: (img ? s.objectPosition : (s.backgroundPosition || '').split(',').pop().trim()) || '50% 50%' };
  }
  if (!best) return box;
  const im = new Image(); im.onload = () => {
    try {
      const { b, fit, pos } = best, c = document.createElement('canvas'), iw = im.naturalWidth, ih = im.naturalHeight, k = (fit === 'contain' ? Math.min : Math.max)(b.w / iw, b.h / ih), [px, py] = pos.split(' ').map((v) => (/%$/.test(v) ? parseFloat(v) / 100 : 0.5));
      c.width = W; c.height = H; const x = c.getContext('2d'); x.rect(b.x, b.y, b.w, b.h); x.clip(); x.drawImage(im, b.x + (b.w - iw * k) * px, b.y + (b.h - ih * k) * (Number.isFinite(py) ? py : 0.5), iw * k, ih * k); box.pic = c;
    } catch (_) { /* 写せない絵は、ゆがみ無し */ }
  }; im.src = best.src; return box;
};
// 音の波の輪: 円に、音の形の細かいふくらみを付ける
const BEAT_QUEST_CUT_WAVE = Object.freeze(Array.from({ length: 288 }, (_, i) => { const a = i / 288 * Math.PI * 2; return (Math.sin(a * 24) * 0.6 + Math.sin(a * 11 + 1) * 0.4) * (0.45 + 0.55 * Math.abs(Math.sin(a * 3 + 0.4))); }));
const beatQuestCutRing = (g, cx, cy, r, amp) => { g.beginPath(); BEAT_QUEST_CUT_WAVE.forEach((w, i) => { const a = i / 288 * Math.PI * 2, q = Math.max(0, r + w * amp); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }); g.closePath(); };
// ♪ の形(1辺 2 の枠の中)。玉と旗は重なるので、別々に塗る
const BEAT_QUEST_CUT_NOTE = Object.freeze([(g) => g.ellipse(-0.36, 0.62, 0.38, 0.29, -0.35, 0, Math.PI * 2), (g) => { g.moveTo(-0.17, 0.62); g.lineTo(-0.17, -1); g.lineTo(0.03, -1); g.bezierCurveTo(0.12, -0.56, 0.78, -0.5, 0.56, 0.16); g.bezierCurveTo(0.54, -0.2, 0.2, -0.28, 0.03, -0.34); g.lineTo(0.03, 0.62); g.closePath(); }]);
const beatQuestCutDraw = {
  // 案A 閉じる: 真ん中から波が3つ広がる。波の所は絵がゆがみ、最後の波の内側から暗くなる
  a: (g, W, H, p, pic, soft) => {
    const cx = W / 2, cy = H * 0.44, far = Math.hypot(W, H) * 0.62, ease = (v) => 1 - (1 - v) ** 2.1; g.clearRect(0, 0, W, H);
    g.fillStyle = `rgba(7,5,13,${0.42 * p})`; g.fillRect(0, 0, W, H);
    const wide = Math.max(26, Math.min(W, H) * 0.15), n = soft ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1, Math.max(0, (p - i * 0.15) / 0.7)); if (v <= 0 || v >= 1) continue; const r = far * ease(v), amp = 5 + 13 * (1 - v);
      if (pic) { g.save(); g.beginPath(); g.arc(cx, cy, r + wide / 2, 0, Math.PI * 2); g.arc(cx, cy, Math.max(0, r - wide / 2), 0, Math.PI * 2, true); g.clip(); const k = 1 + 0.13 * (1 - v * 0.5); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); g.drawImage(pic, 0, 0, W, H); g.restore(); }
      g.save(); g.globalCompositeOperation = 'lighter'; const c = i === 1 ? '120,205,255' : i ? '214,150,255' : '255,224,150', a = 1 - v * 0.55;
      beatQuestCutRing(g, cx, cy, r, amp); g.strokeStyle = `rgba(${c},${0.2 * a})`; g.lineWidth = 15; g.stroke(); g.strokeStyle = `rgba(${c},${0.95 * a})`; g.lineWidth = 3; g.stroke(); g.restore();
    }
    const d = Math.min(1, Math.max(0, (p - (soft ? 0.12 : 0.34)) / 0.66)), r = far * 1.12 * d ** 1.25; if (d > 0) { const q = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r + 1); q.addColorStop(0, '#07050d'); q.addColorStop(1, 'rgba(7,5,13,0)'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r + 1, 0, Math.PI * 2); g.fill(); }
    if (p > 0.86) { g.fillStyle = `rgba(7,5,13,${(p - 0.86) / 0.14})`; g.fillRect(0, 0, W, H); }
  },
  // 案B 閉じる: 1回だけやわらかく光り、音符の形のまどが、回りながら小さくなる
  b: (g, W, H, p, pic, soft) => {
    const cx = W / 2, cy = H * 0.46; g.clearRect(0, 0, W, H);
    const f = soft ? 0 : Math.max(0, 1 - Math.abs(p - 0.12) / 0.14);
    const v = Math.min(1, Math.max(0, (p - (soft ? 0 : 0.16)) / 0.8)), s = Math.hypot(W, H) * 2.3 * (1 - v) ** 2.2;
    // はじめは玉の中(画面いっぱい)から見ていて、小さくなるほど音符の全体が真ん中に来る
    const at = Math.min(1, v / 0.5), q = at * at * (3 - 2 * at), hole = (part) => { g.beginPath(); g.save(); g.translate(cx, cy); g.rotate(-0.45 * v); g.scale(s, s); g.translate(0.36 + (0.1 - 0.36) * q, -0.62 + 0.62 * q + 0.1 * q); part(g); g.restore(); };
    g.fillStyle = '#07050d'; g.fillRect(0, 0, W, H); if (s > 1) { g.strokeStyle = '#ffd77a'; g.lineWidth = 9; BEAT_QUEST_CUT_NOTE.forEach((n) => { hole(n); g.stroke(); }); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; BEAT_QUEST_CUT_NOTE.forEach((n) => { hole(n); g.fill(); }); g.restore(); }
    if (f > 0) { g.fillStyle = `rgba(255,240,205,${0.42 * f})`; g.fillRect(0, 0, W, H); }
    if (p >= 1) { g.fillStyle = '#07050d'; g.fillRect(0, 0, W, H); }
  },
  fade: (g, W, H, p) => { g.clearRect(0, 0, W, H); g.fillStyle = `rgba(7,5,13,${p})`; g.fillRect(0, 0, W, H); },
};
const beatQuestCutHost = () => (typeof document === 'undefined' ? null : document.querySelector('.mh-app[data-mh-view-rotation]') || document.body);
// お話が閉じる瞬間に呼ぶ: お話の画面をそのまま写して上に置き、次の切り替えが閉じ終わるまで持つ(後ろの地図が一瞬見えないように)。続きが来なければ自分で消える
const beatQuestCutHold = () => {
  try {
    const host = beatQuestCutHost(), root = typeof document === 'undefined' ? null : document.querySelector('[data-event-story]'); if (!host || !root || BEAT_QUEST_CUT.on || BEAT_QUEST_CUT.hold) return;
    const box = beatQuestCutPic(root, host), pic = document.createElement('div'); pic.className = 'bqcut-hold'; pic.setAttribute('data-beat-quest-cut-hold', ''); pic.setAttribute('aria-hidden', 'true'); pic.inert = true;
    const css = document.createElement('style'); css.textContent = '.bqcut-hold{position:absolute;inset:0;z-index:40990;overflow:hidden;pointer-events:none}.bqcut-hold *{animation-delay:-60s!important;animation-play-state:paused!important;transition:none!important}'; const copy = root.cloneNode(true); pic.append(css, copy); host.appendChild(pic);
    BEAT_QUEST_CUT.hold = { pic, box, off: () => { clearTimeout(t); pic.remove(); BEAT_QUEST_CUT.hold = null; } }; const t = setTimeout(() => BEAT_QUEST_CUT.hold && BEAT_QUEST_CUT.hold.off(), 1200);
  } catch (_) { /* 写せない端末は、そのまま */ }
};
// opt … { foe(次の敵。無ければ影と名前なし)・first(初めての戦い)・quick(周回・修行・オート)・back(戦い → 結果・物語・地図) } / swap … 画面を替える仕事(1回だけ呼ぶ)
const beatQuestCut = async (opt, swap) => {
  let swapped = null; const once = () => (swapped = swapped || Promise.resolve().then(swap)), was = BEAT_QUEST_CUT.hold; let el = null;
  try {
    const host = beatQuestCutHost(); if (!host || BEAT_QUEST_CUT.on) { if (was) was.off(); return once(); }
    const plain = beatQuestFxLen() !== 'full' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches), foe = opt.foe || null, boss = !!foe && foe.kind === 'boss';
    const kind = plain ? 'fade' : opt.quick ? 'quick' : opt.back ? 'back' : !foe ? 'quick' : boss ? 'boss' : opt.first ? 'first' : 'foe', T = BEAT_QUEST_CUT_T[kind], look = beatQuestCutStyle(), show = kind === 'boss' || kind === 'foe' || kind === 'first';
    const W = host.clientWidth, H = host.clientHeight, box = was ? was.box : plain ? { pic: null } : beatQuestCutPic(host, host);
    el = document.createElement('div'); el.className = `bqcut ${kind} ${look}`; el.setAttribute('data-beat-quest-cut', kind); el.setAttribute('aria-hidden', 'true');
    const css = document.createElement('style'); css.textContent = BEAT_QUEST_CUT_CSS; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; el.append(css, cv);
    const put = (cls, tag = 'i', at = el) => { const n = document.createElement(tag); n.className = cls; at.appendChild(n); return n; }, dk = put('dk');
    const me = { fast: false, boss }; el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); me.fast = true; }); // 押すと飛ばす
    host.appendChild(el); BEAT_QUEST_CUT.on = me; beatQuestCutSeLoad();
    const t0 = performance.now(), now = () => performance.now() - t0, frame = () => new Promise((ok) => requestAnimationFrame(ok)), until = async (t) => { while (!me.fast && now() < t) await frame(); };
    const se = BEAT_QUEST_CUT_SE[look][kind].map((x) => ({ at: (x[0] ? T[x[0]] : 0) + x[1], name: x[2], db: x[3] })), ring = (upto) => { for (const x of se) if (!x.done && x.at <= upto) { x.done = true; if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile(beatQuestSeFile(x.name), { db: x.db + BEAT_QUEST_SE.master, now: true }); } };
    // 敵の絵は、閉じる間に読んでおく
    const bgSrc = show ? beatQuestCutBg(foe) : '', stage = show ? beatQuestFoeStageOf(foe) : null, src = show ? beatQuestFoeImg(foe) : '', im = new Image(); let art = !src; if (src) { im.src = src; (im.decode ? im.decode() : Promise.resolve()).then(() => { art = true; }, () => { art = true; }); }
    // 1. 閉じる(ここだけ1コマずつ描く)
    const g = cv.getContext('2d'), draw = plain ? beatQuestCutDraw.fade : beatQuestCutDraw[look]; for (;;) { const p = me.fast ? 1 : Math.min(1, now() / T.shut); draw(g, W, H, p, box.pic, kind === 'quick' || kind === 'back'); ring(now()); if (p >= 1) break; await frame(); }
    dk.style.opacity = 1; cv.remove(); if (was) was.off();
    // 2. 裏で画面を替える。敵の影と名前は、替え終わるのを待たずに出す
    let ok; const job = once().then((v) => { ok = v; return v; }, () => { ok = false; }); await frame();
    const play = (n, k, ms, o = {}) => n.animate(k, { duration: me.fast ? 1 : ms, fill: 'both', easing: 'linear', ...o });
    let fg = null, nm = null, lt = null;
    if (show) {
      while (!me.fast && !art && now() < T.hit + 500) await frame(); const late = Math.max(0, now() - T.hit); se.forEach((x) => { if (!x.done && x.at >= T.hit) x.at += late; });
      if (bgSrc) put('bg').style.setProperty('--bg', bgSrc); const bg = el.querySelector('.bg'), hl = put('hl'), r1 = put('rg'), r2 = put('rg r2'); fg = put('fg', 'div'); const mk = (cls, u) => { const n = put(cls, 'img', fg); n.src = u; n.alt = ''; n.draggable = false; return n; }; mk('sh', src); lt = mk('lt', src); const ey = stage && stage.art.glow ? mk('ey', stage.art.glow) : null;
      nm = put('nm', 'p'); if (boss) put('', 'small', nm).textContent = 'ボス'; put('', 'b', nm).textContent = foe.name || beatQuestMonName(foe.look || foe.sp);
      const a = look === 'a';
      if (T.rise) { await until(T.rise); ring(now()); play(fg, [{ opacity: 0, transform: 'scale(.62) translateY(-6%)' }, { opacity: 1, transform: 'scale(.7) translateY(-4%)' }], 170, { easing: 'ease-out' }); if (ey) play(ey, [{ opacity: 0 }, { opacity: 1 }], 240); play(hl, [{ opacity: 0 }, { opacity: 0.45 }], 260); }
      await until(T.hit + late); ring(now()); const from = T.rise ? 'scale(.7) translateY(-4%)' : 'scale(1.5) translateY(6%)';
      play(fg, [{ opacity: 1, transform: from }, { opacity: 1, transform: 'scale(1.07,.95)', offset: 0.55 }, { opacity: 1, transform: 'none' }], boss ? 190 : 140, { easing: 'cubic-bezier(.2,.8,.3,1)' }); play(hl, [{ opacity: 0.45 }, { opacity: 1 }], 120); if (bg) play(bg, [{ opacity: 0 }, { opacity: 0.34 }], 240);
      play(nm, [{ opacity: 0, transform: a ? 'scale(1.5)' : 'translateX(-105%)' }, { opacity: 1, transform: 'none' }], 130, { easing: 'cubic-bezier(.15,.9,.3,1)', delay: 30 });
      play(el, [{ transform: 'none' }, { transform: `translateY(${boss ? 10 : 5}px)` }, { transform: `translateY(${boss ? -5 : -2}px)` }, { transform: 'none' }], boss ? 260 : 170, { fill: 'none' });
      if (a) [r1, r2].forEach((r, i) => play(r, [{ opacity: 0.95, transform: 'scale(.12)' }, { opacity: 0, transform: `scale(${1.5 + i * 0.5})` }], (boss ? 520 : 380) + i * 90, { easing: 'cubic-bezier(.1,.7,.3,1)', delay: i * 50 }));
      await until(T.lit + late); ring(now()); play(lt, [{ opacity: 0 }, { opacity: 1 }], boss ? 150 : 100); if (bg) play(bg, [{ opacity: 0.34 }, { opacity: 0.6 }], 200);
      await until(T.open + late);
    } else await until(T.open);
    // 3. 替え終わって、新しい画面が1回描かれてから開く(重い端末では、その分だけ影と名前が長く残る)
    await Promise.race([job, new Promise((r) => setTimeout(r, 4000))]); const wait = performance.now() + 1500, there = () => opt.back || !opt.foe || !ok || !!document.querySelector('[data-beat-quest-battle]'); while (!there() && performance.now() < wait) await frame(); await frame(); await frame();
    ring(Math.max(now(), T.open + 1)); const ms = Math.max(120, T.end - T.open);
    if (fg && look === 'a' && ok) { // 影だった敵が、そのまま戦いの場所へ立つ
      const q = document.querySelector('[data-beat-quest-battle] .bqp-foe-art img'), box = (n) => { const w = n.offsetWidth, h = n.offsetHeight, k = Math.min(w / (n.naturalWidth || 1), h / (n.naturalHeight || 1)); return { w, h, k }; };
      if (q && q.offsetWidth) { const R = (n) => { let x = 0, y = 0, e = n; const S = host; while (e && e !== S) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x + n.offsetWidth / 2, y: y + n.offsetHeight }; }, A = R(lt), B = R(q), k = box(q).k / (box(lt).k || 1); if (k > 0 && k < 4) play(fg, [{ transform: 'none', opacity: 1 }, { transform: `translate(${B.x - A.x}px,${B.y - A.y}px) scale(${k})`, opacity: 1, offset: 0.82 }, { transform: `translate(${B.x - A.x}px,${B.y - A.y}px) scale(${k})`, opacity: 0 }], ms, { easing: 'cubic-bezier(.3,.1,.2,1)' }); }
      else play(fg, [{ opacity: 1 }, { opacity: 0 }], ms);
    } else if (fg) play(fg, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.12)' }], ms * 0.6);
    if (nm) play(nm, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(12%)' }], ms * 0.6); el.querySelectorAll('.hl,.bg').forEach((n) => play(n, [{ opacity: n.className === 'bg' ? 0.6 : 1 }, { opacity: 0 }], ms * 0.7));
    if (look === 'b' && !plain) { const s = document.querySelector('[data-mh-screen]'); if (s && s.animate) s.animate([{ transform: 'scale(.86)' }, { transform: 'none' }], { duration: me.fast ? 1 : ms + 60, easing: 'cubic-bezier(.15,.8,.3,1)' }); } // 画面が奥から寄ってくる
    await play(dk, [{ opacity: 1 }, { opacity: 0 }], ms, { easing: 'ease-in' }).finished;
    return ok;
  } catch (_) { return once(); } finally { if (el) el.remove(); if (el) BEAT_QUEST_CUT.on = null; }
};
// 戦いの場所の絵(次の戦いの記録と同じ引き方)。無ければ今までの戦いの背景
const beatQuestCutBg = (foe) => { const no = foe && foe.cutStory, v = no ? (beatQuestStoryBattleBgStyle({ foe, run: { story: no } }) || {})['--bq-ch2-battle-bg'] : ''; return v || `url("images/ui/beat-quest-battle/battle-bg.png")`; };
// 次に出る敵(同じ戦いの次の姿なら、その敵のまま)
const beatQuestCutNextFoe = (b) => { const run = b && b.run; if (!run || b.over !== 'win' || run.ended) return null; const foe = run.nextPhase ? { ...run.foes[run.step], phase: run.nextPhase } : run.foes[run.step + 1]; return foe ? { ...foe, cutStory: run.train ? 0 : run.story } : null; };
