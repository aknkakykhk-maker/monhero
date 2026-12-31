// ==================== モンサク: 作り込んだ季節の行事 その7「花びらあつめ」(4月・1年目の花見) ====================
// 流れ: 川ぞいの桜 → 題字 → 花見のおともが3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ 舞う花びらを、指でさっとなでて集める(15秒)。集めた花びらは、下の玉になってふくらむ
//       → 玉がふるえて、大きな桜の花が開く → 大成功と成功では、川に虹がかかる → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/hana(番号13の絵・PR #11349 から tools/success/season-props/hn_make.py で作る。花と題字は xm_props.py)/ 音: 自作の合成(sound_hn.py)
const MSX_HN_ART = Object.freeze({
  'hn1-tate-0': 'images/success/season/hana/hn1-tate-0.webp',
  'hn1-tate-1': 'images/success/season/hana/hn1-tate-1.webp',
  'hn1-yoko-0': 'images/success/season/hana/hn1-yoko-0.webp',
  'hn1-yoko-1': 'images/success/season/hana/hn1-yoko-1.webp',
  'title': 'images/success/season/hana/title-hn1.webp',
  'food-a': 'images/success/season/hana/food-a.webp',
  'food-b': 'images/success/season/hana/food-b.webp',
  'food-c': 'images/success/season/hana/food-c.webp',
  'petal-1': 'images/success/season/hana/petal-1.webp',
  'petal-2': 'images/success/season/hana/petal-2.webp',
  'petal-3': 'images/success/season/hana/petal-3.webp',
  'ball': 'images/success/season/hana/hanaball.webp',
  'hana': 'images/success/season/hana/hana.webp',
});
const msxHnSrc = (n) => MSX_HN_ART[n] || msxXmSrc(n);
const MSX_HN_SE = Object.freeze(['in', 'drop', 'pick', 'hit1', 'hit2', 'hit3', 'good', 'off', 'catch1', 'catch2', 'catch3', 'catch4', 'swish', 'shake', 'open', 'open-s', 'stat1', 'stat2', 'keep']);
let msxHnPicsNow = null; const msxHnPics = () => { if (!msxHnPicsNow) msxHnPicsNow = [1, 2, 3].map((k) => { const i = new Image(); i.src = msxHnSrc(`petal-${k}`); return i; }); return msxHnPicsNow; };
// 花びら1枚。ひらひら裏返るように、横だけを縮めて描く
const msxHnPetal = (cx, im, x, y, s, a, flip) => { if (!im.naturalWidth) return; cx.save(); cx.translate(x, y); cx.rotate(a); cx.scale(0.28 + 0.72 * Math.abs(Math.cos(flip)), 1); cx.drawImage(im, -s / 2, -s / 2, s, s); cx.restore(); };
// いつも漂っている小さな花びら(遊びで集める花びらより、ずっと小さく薄い)
const msxHnAmb = (cx, W, H, t, dt, lite) => { void dt; const P = msxHnPics(); cx.globalAlpha = 0.6; for (let i = 0; i < (lite ? 6 : 12); i++) { const v = 0.05 + (i % 5) * 0.012; const k = (t * v + i * 0.381) % 1; msxHnPetal(cx, P[i % 2], ((i * 0.271 + k * 0.45 + 0.03 * Math.sin(t * 1.3 + i)) % 1.05) * W, k * H * 1.05 - 10, 9 + (i % 4) * 3, t * 0.7 + i, t * 1.6 + i * 2); } cx.globalAlpha = 1; };
// 集める遊びの決まり。seq … 出る順(1 うすい・2 桃 = 1点 / 3 濃い = 3点)/ first・gap・fall … 出る間と舞う時間(ms)/ bonus … ひとなでで3枚以上集めた時のおまけ / great・good … 点
const MSX_HN1_PLAY = Object.freeze({ seq: '12121312112123121121312112312112132112131211231121321121', first: 400, gap: Object.freeze([285, 215]), fall: Object.freeze([3600, 2700]), pt: Object.freeze([0, 1, 1, 3]), bonus: 2, great: 40, good: 20 });
const msxHn1Grade = (n) => (n >= MSX_HN1_PLAY.great ? 'great' : n >= MSX_HN1_PLAY.good ? 'good' : 'miss');
// 開き直した時の控え(壊れていれば、はじめから)。{ t:進んだms, n:点, x:[舞い始める所], e:'0未・1集めた・2落ちた' }
const msxHn1Saved = (q) => { const N = MSX_HN1_PLAY.seq.length; return q && Number.isFinite(q.t) && q.t >= 0 && Number.isFinite(q.n) && typeof q.e === 'string' && q.e.length === N && /^[012]+$/.test(q.e) && Array.isArray(q.x) && q.x.length === N && q.x.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) ? { t: q.t, n: Math.max(0, Math.min(199, Math.floor(q.n))), e: q.e, x: q.x } : null; };
const msxHn1Layout = (W, H) => {
  const L = msxSeaLayout(W, H, 0.736); const land = L.land; const title = land ? L.title : { ...L.title, w: Math.min(W * 0.66, H * 0.31), y: Math.min(W * 0.66, H * 0.31) * 0.368 + 12 };
  return { ...L, title, ...(land ? {} : { dn: Math.max(0, Math.round(title.y + title.w * 0.368 + 10 - H * 0.18)) }), big: land ? { x: L.big.x, y: H * 0.99, s: Math.min(W * 0.3, H * 0.66) } : { x: W / 2, y: H - 14, s: Math.min(W * 0.74, H * 0.38) }, toy: land ? [{ x: L.big.x - W * 0.2, y: H * 0.42 }, { x: L.big.x + W * 0.2, y: H * 0.42 }] : [{ x: L.toyS * 0.54 + 4, y: H - L.toyS * 0.6 }, { x: W - L.toyS * 0.54 - 4, y: H - L.toyS * 0.6 }],
    ball: land ? { x: W * 0.74, y: H * 0.97, s: H * 0.34 } : { x: W * 0.62, y: H * 0.975, s: Math.min(W * 0.42, H * 0.215) }, food: land ? { x: W * 0.52, y: H * 0.98, s: H * 0.27 } : { x: W * 0.22, y: H * 0.98, s: Math.min(W * 0.3, H * 0.15) }, area: land ? [W * 0.36, W * 0.98, H * 0.12, H * 0.92] : [W * 0.03, W * 0.97, H * 0.13, H * 0.93], pet: land ? H * 0.135 : Math.min(W * 0.135, H * 0.085) };
};
// 縦の画面で、手前に大きな物がある間だけ、助手とモンスターを少し奥(上)に立たせる(足や顔に重ねない)。foot … 足の高さ(画面の高さに対して)/ a・m … 助手・モンスターの大きさ
function MsxHnBack({ P, on, foot, a, m, x = 0 }) { const { L } = P; if (!on || L.land) return null; const y = (q, k) => Math.round(L.H * (foot + k) - q.y); return <style>{`.msx-xm.hn .xm-aid{translate:${Math.round(L.W * x)}px ${y(L.aid, 0)}px;scale:${a}}.msx-xm.hn .xm-mon{translate:0 ${y(L.mon, 0.012)}px;scale:${m}}`}</style>; }
// 遊びの途中で1つうまくいくたびに、モンスターが小さくはねる(判定の字は出さない)
const msxHnHop = (P) => { const e = !P.calm && P.mon.current && P.mon.current.querySelector('.mv'); if (e && e.animate) e.animate([{ transform: 'none' }, { transform: 'translateY(-9%) scale(.97,1.04)' }, { transform: 'scale(1.04,.95)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); };
function MsxHn1Stage({ P }) { const lit = P.opened && P.grade !== 'miss'; return <><MsxHnBack P={P} on={P.phase === 'shake' || P.phase === 'open'} foot={0.628} a={0.78} m={0.86}/><img className="sea-bg" src={msxHnSrc(`hn1-${P.L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-hn-lit={lit ? 1 : 0}/></>; }
// 舞う花びらと指の跡は1枚の canvas に描く。集めた花びらは玉へ飛び、玉の大きさだけを書きかえる
function MsxHn1Play({ P }) {
  const { L, calm, lite, fx } = P; const cv = useRef(null); const ball = useRef(null); const num = useRef(null); const bar = useRef(null); const A = MSX_HN1_PLAY; const S = L.pet;
  const st = useRef(null); if (!st.current) { const was = msxHn1Saved(P.saved); st.current = { was, n: was ? was.n : 0, items: null, trail: [], down: false, run: 0, row: 0, done: false, bump: 0, fly: [], size: 0 }; } const n0 = st.current.was ? st.current.was.n : 0;
  const at = (o, k) => { const [x0, x1, y0, y1] = L.area; const w = x1 - x0; const u = o.x + (o.v % 2 ? 1 : -1) * 0.16 * k + 0.075 * Math.sin(k * 7 + o.v * 1.7); return [x0 + w * Math.max(0.03, Math.min(0.97, u)), y0 - S * 1.6 + (y1 - y0 + S * 2.4) * (k + 0.03 * Math.sin(k * 14 + o.v))]; };
  useEffect(() => {
    const q = st.current; const N = A.seq.length; let t = q.was ? q.was.t : 0; let sec = Math.floor(t / 3000); const pics = msxHnPics();
    if (!q.items) { let s = A.first; let x = 0.5; q.items = [...A.seq].map((k, i) => { x = (x + 0.27 + Math.random() * 0.46) % 1; const r = { k: Number(k), at: s, x: 0.08 + 0.84 * x, d: A.fall[0] + (A.fall[1] - A.fall[0]) * (i / N), v: i, end: 0 }; s += A.gap[0] + (A.gap[1] - A.gap[0]) * (i / N); return r; }); if (q.was) q.items.forEach((o, i) => { o.x = q.was.x[i]; o.end = Number(q.was.e[i]); }); }
    const keep = () => P.keep({ t: Math.round(t), n: q.n, x: q.items.map((o) => Math.round(o.x * 1000) / 1000), e: q.items.map((o) => o.end).join('') }); // 3秒ごと
    const el = cv.current; const cx = el.getContext('2d'); const dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1); el.width = Math.round(L.W * dpr); el.height = Math.round(L.H * dpr); let raf = 0; let last = performance.now(); const show = () => { if (num.current) num.current.textContent = String(q.n); if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, q.n / A.great)})`; };
    const hit = (o, x, y) => { o.end = 1; q.row += 1; q.n += A.pt[o.k]; q.fly.push({ x, y, k: o.k, t: 0, v: o.v }); P.se(`catch${Math.min(4, q.row)}`); if (fx.current) fx.current.spark(x, y, o.k === 3 ? 16 : 6, o.k === 3 ? '#ff6f9f' : '#ffd6e6', o.k === 3 ? 260 : 170); if (q.row === 3) { q.n += A.bonus; P.nod(2, 420); if (fx.current) fx.current.spark(x, y, 24, '#ffd84a', 320); } else if (o.k === 3 && q.row < 3) P.nod(1, 360); show(); };
    q.scan = () => { if (q.done || P.paused.current || q.trail.length < 2) return; const [a, b] = q.trail.slice(-2); const dx = b.x - a.x; const dy = b.y - a.y; const l2 = dx * dx + dy * dy || 1; q.items.forEach((o) => { if (o.end) return; const k = (t - o.at) / o.d; if (k <= 0 || k >= 1) return; const [x, y] = at(o, k); const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2)); if (Math.hypot(x - a.x - dx * u, y - a.y - dy * u) < S * 0.62) hit(o, x, y); }); };
    const f = (now) => {
      raf = requestAnimationFrame(f); const dt = P.paused.current ? 0 : Math.min(50, Math.max(0, now - last)); last = now; t += dt; if (!q.done && t >= (sec + 1) * 3000) { sec = Math.floor(t / 3000); keep(); }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H); let left = 0;
      q.trail = q.trail.filter((p) => now - p.t < 240); if (q.trail.length > 1) { cx.lineCap = 'round'; cx.lineJoin = 'round'; for (let i = 1; i < q.trail.length; i++) { const a = q.trail[i - 1]; const b = q.trail[i]; if (b.cut) continue; const g = 1 - (now - b.t) / 240; cx.strokeStyle = `rgba(255,255,255,${(0.85 * g).toFixed(2)})`; cx.lineWidth = S * 0.42 * g + 2; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); cx.strokeStyle = `rgba(255,120,170,${(0.75 * g).toFixed(2)})`; cx.lineWidth = S * 0.14 * g + 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); } }
      q.items.forEach((o) => { if (o.end) return; left += 1; const k = (t - o.at) / o.d; if (k < 0) return; if (k >= 1) { o.end = 2; return; } const [x, y] = at(o, k); const s = S * (o.k === 3 ? 1.12 : 0.92); if (o.k === 3) { cx.globalAlpha = 0.75; cx.drawImage(msxXmGlow('#ff8fb8'), x - s, y - s, s * 2, s * 2); cx.globalAlpha = 1; } msxHnPetal(cx, pics[o.k - 1], x, y, s, Math.sin(t / 520 + o.v) * 0.9 + o.v, calm ? 0 : t / 420 + o.v * 1.3); });
      const B = L.ball; q.fly = q.fly.filter((p) => { p.t += dt / 460; const k = Math.min(1, p.t); const e = k * k; msxHnPetal(cx, pics[p.k - 1], p.x + (B.x - p.x) * e, p.y + (B.y - B.s * 0.5 - p.y) * e - Math.sin(k * Math.PI) * 40, S * (0.95 - 0.45 * k), k * 5 + p.v, k * 6); if (k >= 1) q.bump = 1; return k < 1; });
      q.bump *= Math.pow(0.86, dt / 16.7); const want = 0.2 + 0.8 * Math.min(1, q.n / A.great); q.size += (want - q.size) * (1 - Math.pow(0.88, dt / 16.7)); if (ball.current) ball.current.style.transform = `translate3d(${(B.x - B.s / 2).toFixed(1)}px,${(B.y - B.s).toFixed(1)}px,0) scale(${(q.size * (1 + q.bump * 0.1)).toFixed(3)},${(q.size * (1 - q.bump * 0.08)).toFixed(3)})`;
      if (!left && !q.fly.length && !q.done) { q.done = true; P.finish(msxHn1Grade(q.n)); }
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  const pt = (e, cut) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; st.current.trail.push({ x: (e.clientX - r.left) * z, y: (e.clientY - r.top) * z, t: performance.now(), cut }); };
  const down = (e) => { if (e.cancelable) e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } const q = st.current; q.down = true; q.row = 0; q.run = 0; pt(e, true); };
  const move = (e) => { const q = st.current; if (!q.down) return; const all = e.nativeEvent && e.nativeEvent.getCoalescedEvents ? e.nativeEvent.getCoalescedEvents() : []; void all; pt(e); const [a, b] = q.trail.slice(-2); if (b) { q.run += Math.hypot(b.x - a.x, b.y - a.y); if (q.run > L.W * 0.3) { q.run = -1e9; P.se('swish'); } } if (q.scan) q.scan(); };
  const up = () => { const q = st.current; q.down = false; q.row = 0; };
  const key = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const q = st.current; q.row = 0; const [x0, x1, y0, y1] = L.area; const y = y0 + (y1 - y0) * 0.55; const now = performance.now(); q.trail.push({ x: x0, y, t: now, cut: true }, { x: x1, y, t: now }); if (q.scan) q.scan(); }; // キーは、真ん中を横にひとなで
  const px = (v) => `${Math.round(v * 10) / 10}px`; const F = L.food;
  return <><div className="hn-food" style={{ left: px(F.x - F.s / 2), top: px(F.y - F.s), width: px(F.s), height: px(F.s) }}><i className="sd"/><img src={msxHnSrc(`food-${P.c}`)} alt="" draggable={false}/></div>
    <div ref={ball} className="hn-ball" style={{ width: px(L.ball.s), height: px(L.ball.s) }}><i className="sd"/><img src={msxHnSrc('ball')} alt="" draggable={false}/></div><canvas ref={cv} className="hn-cv" aria-hidden="true"/>
    <button type="button" className="sea-hit" aria-label="舞う花びらを、指でなでて集める" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onClick={(e) => e.stopPropagation()} data-msx-season-swipe ref={(el) => { if (el) el.__msx = { st, at }; }}/>
    <div className="xm-cnt hn-cnt" style={L.land ? { left: '30%', right: '8px', top: '4px' } : { left: 0, right: 0, top: px(L.talk.top - 14) }}><span>花びらを、指でさっとなでて集めよう</span><b ref={num}>{n0}</b><i className="sea-bar"><u ref={bar} style={{ transform: `scaleX(${Math.min(1, n0 / A.great)})` }}/><s style={{ left: `${(A.good / A.great) * 100}%` }}/></i></div></>;
}
function MsxHn1Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const B0 = L.big;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? L.food : B;
      return <div key={k} className={`xm-box hn-pl${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxHnSrc(`food-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxHn1Play P={P}/> : null}
    {(phase === 'shake' || opened) && !panel ? <div className={`hn-big${opened ? ' op' : ''}`} style={{ left: px(B0.x - B0.s / 2), top: px(B0.y - B0.s), width: px(B0.s), height: px(B0.s) }}>{opened ? <i className="gl"/> : <i className="sd"/>}<img src={msxHnSrc(opened ? 'hana' : 'ball')} alt="" draggable={false}/></div> : null}
  </>;
}
MSX_SEASON_DEFS.hn1 = {
  title: '花びらあつめ', bgm: 'playHanami', season: 'spring', cls: 'hn hn1', src: msxHnSrc, se: (n) => `audio/se-hn-${n}.mp3`, ses: MSX_HN_SE, layout: msxHn1Layout, amb: msxHnAmb, shakeMs: 1200, endMs: 700, noWord: true, over: (q) => { const w = msxHn1Saved(q); return !!w && !w.e.includes('0'); }, gold: '#ffb7d0',
  art: (land) => { msxHnPics(); return [...Object.entries(MSX_HN_ART).filter(([k]) => !k.startsWith(land ? 'hn1-tate' : 'hn1-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.hana1.art]; },
  onDrop: (f, b) => f.toss(b.x, b.y - 6, 7, msxHnPics(), 240, 20),
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.5; const f = fx.current; f.toss(L.big.x, y, big ? 60 : grade === 'good' ? 34 : 14, msxHnPics(), big ? 900 : 700, L.land ? 30 : 36); f.spark(L.big.x, y, big ? 46 : 22, big ? '#ffd84a' : '#ffc0d8', big ? 540 : 340); if (big) { after(380, () => fx.current && fx.current.toss(L.big.x, y, 34, msxHnPics(), 980, 34)); after(820, () => fx.current && fx.current.toss(L.big.x, y, 26, msxHnPics(), 860, 30)); } },
  Stage: MsxHn1Stage, Main: MsxHn1Main,
  css: `
.msx-xm.hn{background:#8fcdf0}.msx-xm.hn:is(.p-zoom,.p-play) .xm-dim{opacity:0}.msx-xm.hn.p-shake .xm-dim{opacity:.62}.msx-xm.hn:is(.p-zoom,.p-play) .xm-cam{transform:none}
.msx-xm.hn .xm-who{transform-origin:0 100%;transition:translate .6s cubic-bezier(.3,1.2,.4,1),scale .6s cubic-bezier(.3,1.2,.4,1)}
.msx-xm.hn .sd{background:radial-gradient(#6b3a1ea0,#6b3a1e00 70%)}
.msx-xm.hn .xm-ray{-webkit-mask-image:radial-gradient(closest-side,#000 20%,#0000 39%);mask-image:radial-gradient(closest-side,#000 20%,#0000 39%)}.msx-xm.hn.low:not(.land) .xm-ray{-webkit-mask-image:radial-gradient(closest-side,#000 13%,#0000 27%);mask-image:radial-gradient(closest-side,#000 13%,#0000 27%)}
.msx-xm.hn .hn-pl .in>img{object-fit:contain}.msx-xm.hn .hn-food,.msx-xm.hn .hn-ball,.msx-xm.hn .hn-big{position:absolute;pointer-events:none}.msx-xm.hn :is(.hn-food,.hn-ball,.hn-big)>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.msx-xm.hn .hn-food{z-index:3}.msx-xm.hn .hn-ball{left:0;top:0;z-index:4;transform-origin:50% 100%}.msx-xm.hn .hn-ball .sd{bottom:-3%;height:13%}.msx-xm.hn .hn-cv{position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none}
.msx-xm.hn .hn-big{transform-origin:50% 60%;animation:hnGrow .45s cubic-bezier(.3,1.4,.5,1) both,hnShake .15s .45s linear infinite}@keyframes hnGrow{from{transform:scale(.5)}}@keyframes hnShake{0%,100%{rotate:-3deg}50%{rotate:3deg;translate:0 -1.5%}}
.msx-xm.hn .hn-big.op{animation:hnBloom .8s cubic-bezier(.2,1.6,.4,1) both}@keyframes hnBloom{0%{transform:scale(.3) rotate(-70deg)}60%{transform:scale(1.08) rotate(6deg)}100%{transform:none}}.msx-xm.hn .hn-big .gl{position:absolute;inset:-26%;border-radius:50%;background:radial-gradient(circle,#fff6c8e6 0,#ffc0d899 38%,#ffb0d000 68%);animation:xmPul .8s ease-in-out infinite alternate}
.msx-xm.hn .xm-cnt span,.msx-xm.hn .xm-cnt{white-space:nowrap}.msx-xm.hn .hn-cnt span{text-shadow:2px 0 0 #8a2356,-2px 0 0 #8a2356,0 2px 0 #8a2356,0 -2px 0 #8a2356,1.4px 1.4px 0 #8a2356,-1.4px 1.4px 0 #8a2356,1.4px -1.4px 0 #8a2356,-1.4px -1.4px 0 #8a2356,0 0 8px #8a2356}.msx-xm.hn.land .sea-bar{flex:0 1 150px}.msx-xm.hn .hn-cnt b{font-size:34px;line-height:1;font-weight:900;color:#fff06a;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 #a02a5e,2px 0 0 #a02a5e,-2px 0 0 #a02a5e,0 -2px 0 #a02a5e}.msx-xm.hn .sea-bar{position:relative;height:10px;background:#7a1f4a99}.msx-xm.hn .sea-bar s{position:absolute;top:0;bottom:0;width:3px;margin-left:-1px;background:#fff}
`,
};
