// ==================== モンサク: 作り込んだ季節の行事 その4「お菓子の宝さがし」(10月・3年目) ====================
// 流れ: 丘の上のお菓子の館 → 題字 → 顔のついたかごが3つ → 選ぶ(どの能力を伸ばすか)→ モンスターを左右に動かして、降ってくるお菓子を受け止める(15秒)
//       → 宝箱が落ちてきて、がたがたゆれる → 開いてお菓子があふれ、館の灯りが全部つく → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/hw(hw3_place.py・hw_props.py)/ 音: ハロウィン共通(sound_hw.py)
const MSX_HW3_ART = Object.freeze({
  'hw3-tate-0': 'images/success/season/hw/hw3-tate-0.webp',
  'hw3-tate-1': 'images/success/season/hw/hw3-tate-1.webp',
  'hw3-yoko-0': 'images/success/season/hw/hw3-yoko-0.webp',
  'hw3-yoko-1': 'images/success/season/hw/hw3-yoko-1.webp',
  'title': 'images/success/season/hw/title-hw3.webp',
  'pail-a': 'images/success/season/hw/pail-a.webp',
  'pail-b': 'images/success/season/hw/pail-b.webp',
  'pail-c': 'images/success/season/hw/pail-c.webp',
  'chest-closed': 'images/success/season/hw/chest-closed.webp',
  'chest-open': 'images/success/season/hw/chest-open.webp',
  'sweet-gold': 'images/success/season/hw/sweet-gold.webp',
});
const msxHw3Src = (n) => MSX_HW3_ART[n] || msxHwSrc(n);
// 受け止める遊びの決まり。seq … 降ってくる順(s お菓子 1点 / g 金の包み 3点 / b いたずらおばけ −3点)/ fall … 落ちるのにかかる時間(始め・終わり)/ great・good … 点
const MSX_HW3_PLAY = Object.freeze({ seq: 'sssgssbsgsssbgssbsgssbgssgsssg', first: 700, gap: Object.freeze([520, 400]), fall: Object.freeze([1900, 1350]), great: 26, good: 13, pt: Object.freeze({ s: 1, g: 3, b: -3 }) });
const msxHw3Grade = (n) => (n >= MSX_HW3_PLAY.great ? 'great' : n >= MSX_HW3_PLAY.good ? 'good' : 'miss');
// 開き直した時の控えを読む(壊れていれば、はじめから)。{ t, n, x:[落ちる所], e:'0未・1受けた・2落ちた' }
const msxHw3Saved = (q) => { const N = MSX_HW3_PLAY.seq.length; return q && Number.isFinite(q.t) && q.t >= 0 && Number.isFinite(q.n) && typeof q.e === 'string' && q.e.length === N && /^[012]+$/.test(q.e) && Array.isArray(q.x) && q.x.length === N && q.x.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) ? { t: q.t, n: Math.max(0, Math.min(99, Math.floor(q.n))), e: q.e, x: q.x } : null; };
const msxHw3Layout = (W, H) => { const L = msxSeaLayout(W, H, 0.53); return L.land ? { ...L, big: { x: L.big.x, y: H - 6, s: Math.min(W * 0.33, H * 0.7) }, toy: [{ x: L.big.x - W * 0.21, y: H * 0.42 }, { x: L.big.x + W * 0.21, y: H * 0.42 }], sink: H * 0.03, pail: H * 0.27, x0: W * 0.44, x1: W * 0.97 } : { ...L, big: { x: W / 2, y: H - 14, s: Math.min(W * 0.76, H * 0.38) }, toy: [{ x: W * 0.19, y: H * 0.47 }, { x: W * 0.81, y: H * 0.47 }], sink: H * 0.225, pail: Math.min(W * 0.27, H * 0.15), x0: W * 0.04, x1: W * 0.96 }; };
function MsxHw3Stage({ P }) { const lit = P.opened && P.grade !== 'miss'; return <img className="sea-bg" src={msxHw3Src(`hw3-${P.L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-hw-lit={lit ? 1 : 0}/>; }
// 降ってくる物は1枚の canvas に描く。モンスターとかごは、置き場所(translate)だけを1コマごとに動かす
function MsxHw3Catch({ P }) {
  const { L, c, calm, lite, fx, mon } = P; const cv = useRef(null); const pail = useRef(null); const num = useRef(null); const bar = useRef(null); const w = L.pail; const floor = L.H * (L.land ? 0.985 : 0.975); const rim = floor - w * 0.86;
  const st = useRef(null); if (!st.current) st.current = { was: msxHw3Saved(P.saved), x: L.land ? L.W * 0.7 : L.W / 2, tx: L.land ? L.W * 0.7 : L.W / 2, n: 0, got: 0, done: false, items: null, bump: 0 }; const n0 = st.current.was ? st.current.was.n : 0;
  useEffect(() => {
    const q = st.current; const A = MSX_HW3_PLAY; const N = A.seq.length; let t = q.was ? q.was.t : 0; let sec = Math.floor(t / 3000); const pics = {}; ['candy', 'lolly', 'corn', 'gold'].forEach((k) => { pics[k] = new Image(); pics[k].src = msxHw3Src(`sweet-${k}`); }); pics.b = new Image(); pics.b.src = msxHw2Src('gh-a-boo');
    if (!q.items) { let at = A.first; let x = 0.5; q.items = [...A.seq].map((k, i) => { x += (Math.random() - 0.5) * 0.9; if (x < 0.08) x = 0.16 - x; if (x > 0.92) x = 1.84 - x; x = Math.max(0.08, Math.min(0.92, x)); const r = { k, at, x, d: A.fall[0] + (A.fall[1] - A.fall[0]) * (i / N), v: i, end: 0 }; at += A.gap[0] + (A.gap[1] - A.gap[0]) * (i / N); return r; }); if (q.was) { q.n = q.was.n; q.items.forEach((o, i) => { o.x = q.was.x[i]; o.end = Number(q.was.e[i]); }); } }
    const keep = () => P.keep({ t: Math.round(t), n: q.n, x: q.items.map((o) => Math.round(o.x * 1000) / 1000), e: q.items.map((o) => o.end).join('') }); // 3秒ごと
    const el = cv.current; const cx = el.getContext('2d'); const dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1); el.width = Math.round(L.W * dpr); el.height = Math.round(L.H * dpr); let raf = 0; let last = performance.now(); const top = -40;
    const stop = () => { if (q.done) return; q.done = true; P.finish(msxHw3Grade(q.n)); };
    const f = (now) => {
      raf = requestAnimationFrame(f); const dt = P.paused.current ? 0 : Math.min(50, Math.max(0, now - last)); last = now; t += dt; if (!q.done && t >= (sec + 1) * 3000) { sec = Math.floor(t / 3000); keep(); } const e = 1 - Math.pow(0.55, dt / 16.7); const vx = (q.tx - q.x) * e; q.x += vx; q.bump *= Math.pow(0.86, dt / 16.7);
      if (mon.current) mon.current.style.translate = `${(q.x - L.mon.x).toFixed(1)}px ${L.sink}px`; if (pail.current) pail.current.style.transform = `translate3d(${(q.x - w / 2).toFixed(1)}px,${(floor - w * 1.083).toFixed(1)}px,0) rotate(${Math.max(-12, Math.min(12, vx * 0.7)).toFixed(1)}deg) scale(${(1 + q.bump * 0.12).toFixed(3)},${(1 - q.bump * 0.14).toFixed(3)})`;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H); let left = 0;
      q.items.forEach((o) => {
        if (o.end) return; const k = (t - o.at) / o.d; if (k < 0) { left += 1; return; } left += 1; const x = L.x0 + (L.x1 - L.x0) * o.x + (o.k === 'b' ? Math.sin(k * 9 + o.v) * 16 : 0); const y = top + (L.H + 60 - top) * (0.25 * k + 0.75 * k * k); const s = (o.k === 'g' ? 0.62 : o.k === 'b' ? 0.66 : 0.52) * w;
        if (!q.done && y > rim - s * 0.2 && y < rim + w * 0.45 && Math.abs(x - q.x) < w * 0.52) { o.end = 1; q.n = Math.max(0, q.n + A.pt[o.k]); q.bump = 1; if (num.current) num.current.textContent = String(q.n); if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, q.n / A.great)})`;
          if (o.k === 'b') { P.se('off'); P.nod(0, 360); if (fx.current) fx.current.spark(q.x, rim, 12, '#b9a4ff', 220); } else { q.got += 1; P.se(o.k === 'g' ? 'hit2' : 'catch'); if (o.k === 'g') P.nod(2, 420); if (fx.current) fx.current.spark(q.x, rim, o.k === 'g' ? 20 : 7, o.k === 'g' ? '#ffd84a' : '#ffb27a', o.k === 'g' ? 320 : 190); } return; }
        if (k >= 1) { o.end = 2; return; }
        const im = o.k === 's' ? pics[['candy', 'lolly', 'corn'][o.v % 3]] : o.k === 'g' ? pics.gold : pics.b; if (!im.naturalWidth) return; const h = s * im.naturalHeight / im.naturalWidth; cx.save(); cx.translate(x, y); if (o.k === 'g') { cx.globalAlpha = 0.8; cx.drawImage(msxXmGlow('#ffd84a'), -s * 0.95, -s * 0.95, s * 1.9, s * 1.9); cx.globalAlpha = 1; } cx.rotate(o.k === 'b' ? Math.sin(t / 160) * 0.2 : t / 420 * (o.v % 2 ? 1 : -1) + o.v); cx.drawImage(im, -s / 2, -h / 2, s, h); cx.restore();
      });
      if (!left && !q.done) stop();
    };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); if (mon.current) mon.current.style.translate = ''; };
  }, []);
  const go = (e) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; st.current.tx = Math.max(L.x0 + w * 0.4, Math.min(L.x1 - w * 0.4, (e.clientX - r.left) * z)); };
  const key = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const q = st.current; q.tx = Math.max(L.x0 + w * 0.4, Math.min(L.x1 - w * 0.4, q.tx + d * w * 0.8)); };
  void calm;
  return <><img ref={pail} className="hw-pail" src={msxHw3Src(`pail-${c}`)} alt="" draggable={false} style={{ width: `${w}px`, height: `${w * 1.083}px` }}/><canvas ref={cv} className="hw-fall" aria-hidden="true"/>
    <button type="button" className="sea-hit" aria-label="左右に動かして、お菓子を受け止める" onPointerDown={(e) => { if (e.cancelable) e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } go(e); }} onPointerMove={(e) => { if (e.pointerType !== 'mouse' && !e.buttons) return; go(e); }} onKeyDown={key} onClick={(e) => e.stopPropagation()} data-msx-season-catch ref={(el) => { if (el) el.__msx = st; }}/>
    <div className="xm-cnt hw-cnt" style={L.land ? { left: '30%', right: '8px', top: '4px' } : { left: 0, right: 0, top: `${L.talk.top - 14}px` }}><span>左右に動かして、お菓子を受け止めよう</span><b ref={num}>{n0}</b><i className="sea-bar"><u ref={bar} style={{ transform: `scaleX(${Math.min(1, n0 / MSX_HW3_PLAY.great)})` }}/><s style={{ left: `${(MSX_HW3_PLAY.good / MSX_HW3_PLAY.great) * 100}%` }}/></i></div></>;
}
function MsxHw3Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const B0 = L.big;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: L.land ? L.W * 0.7 : L.W / 2, y: L.H * 0.975 } : B;
      return <div key={k} className={`xm-box hw-pl${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0)`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxHw3Src(`pail-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxHw3Catch P={P}/> : null}
    {(phase === 'shake' || opened) && !panel ? <div className={`hw-chest${opened ? ' op' : ''}`} style={{ left: px(B0.x - B0.s / 2), top: px(B0.y - B0.s * 0.9), width: px(B0.s), height: px(B0.s * 0.9) }}><i className="sd"/>{opened ? <i className="gl"/> : null}<img src={msxHw3Src(opened ? 'chest-open' : 'chest-closed')} alt="" draggable={false}/></div> : null}
  </>;
}
MSX_SEASON_DEFS.hw3 = {
  title: 'お菓子の宝さがし', bgm: 'playHalloween', season: 'autumn', cls: 'hw hw3', src: msxHw3Src, se: (n) => `audio/se-hw-${n}.mp3`, ses: [...MSX_HW_SE, 'catch'], layout: msxHw3Layout, amb: msxHwAmb, shakeMs: 1500, endMs: 700, noWord: true, over: (q) => { const w = msxHw3Saved(q); return !!w && !w.e.includes('0'); },
  art: (land) => { msxHwPics(); return [...Object.entries(MSX_HW3_ART).filter(([k]) => !k.startsWith(land ? 'hw3-tate' : 'hw3-yoko')).map(([, u]) => u), msxHw2Src('gh-a-boo'), ...Object.entries(MSX_HW_ART).filter(([k]) => /^(cookie|w-)|^charm3$/.test(k)).map(([, u]) => u)]; },
  onDrop: (f, b) => f.spark(b.x, b.y - 4, 8, '#ffb0c8', 150),
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.55; const f = fx.current; f.toss(L.big.x, y, big ? 40 : grade === 'good' ? 20 : 8, msxHwPics(), big ? 940 : 740, L.land ? 34 : 44); f.spark(L.big.x, y, big ? 50 : 22, '#ffd84a', big ? 560 : 340); if (big) { after(380, () => fx.current && fx.current.toss(L.big.x, y, 24, msxHwPics(), 1000, 42)); after(800, () => fx.current && fx.current.toss(L.big.x, y, 16, msxHwPics(), 900, 40)); } },
  Stage: MsxHw3Stage, Main: MsxHw3Main, get css() { return `${MSX_SEASON_DEFS.hw1.css}
.msx-xm.hw3{background:#1a1048}.msx-xm.hw3.p-play .xm-dim{opacity:0}.msx-xm.hw3.p-shake .xm-dim{opacity:.7}
.msx-xm.hw3:is(.p-zoom,.p-play) .xm-cam{transform:none}.msx-xm.hw3:is(.p-zoom,.p-play) .xm-mon{translate:0 var(--sink);scale:.72;transform-origin:50% 100%}.msx-xm.hw3 .xm-mon{transition:translate .5s cubic-bezier(.3,1.2,.4,1),scale .5s}.msx-xm.hw3.p-play .xm-mon{transition:none}
.msx-xm.hw3 .hw-pl .in>img{height:100%;object-fit:contain;object-position:50% 100%}.msx-xm.hw3.p-drop .hw-pl .in{animation:xmDrop .72s var(--d,0ms) cubic-bezier(.5,0,.8,.6) both}
.msx-xm.hw3 .hw-pail{position:absolute;left:0;top:0;z-index:3;max-width:none;transform-origin:50% 100%;pointer-events:none}.msx-xm.hw3 .hw-fall{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none}
.msx-xm.hw3 .hw-cnt span{white-space:nowrap}.msx-xm.hw3.land .sea-bar{flex:0 1 150px}.msx-xm.hw3 .hw-cnt b{font-size:34px;line-height:1;font-weight:900;color:#ffe04a;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 #5a1a86,2px 0 0 #5a1a86,-2px 0 0 #5a1a86,0 -2px 0 #5a1a86}.msx-xm.hw3 .sea-bar{position:relative;height:10px}.msx-xm.hw3 .sea-bar s{position:absolute;top:0;bottom:0;width:3px;margin-left:-1px;background:#fff}
.msx-xm.hw3 .hw-chest{position:absolute;transform-origin:50% 92%;animation:hwChest 1.5s both}.msx-xm.hw3 .hw-chest>img{position:absolute;inset:0;width:100%;height:100%}.msx-xm.hw3 .hw-chest .sd{bottom:4%;height:16%}
@keyframes hwChest{0%{transform:translateY(-260%) rotate(-10deg);animation-timing-function:cubic-bezier(.5,0,.8,.6)}26%{transform:scale(1.14,.82)}36%{transform:translateY(-9%) scale(.96,1.05)}46%{transform:none}52%{transform:rotate(-4deg)}58%{transform:rotate(4deg)}64%{transform:rotate(-5deg)}70%{transform:rotate(5deg)}76%{transform:rotate(-5deg) scale(1.03)}82%{transform:rotate(5deg) scale(1.05)}88%{transform:rotate(-6deg) scale(1.07)}94%{transform:rotate(6deg) scale(1.09)}100%{transform:scale(1.12,.94)}}
.msx-xm.hw3 .hw-chest.op{animation:xmPop .5s cubic-bezier(.2,1.5,.4,1)}.msx-xm.hw3 .hw-chest .gl{position:absolute;inset:-30% -24% 6%;border-radius:50%;background:radial-gradient(circle,#ffe88ae6 0,#ffb03a88 36%,#ff9a1e00 68%);animation:xmPul .7s ease-in-out infinite alternate}
`; },
};
