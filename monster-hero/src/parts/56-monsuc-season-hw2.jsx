// ==================== モンサク: 作り込んだ季節の行事 その3「おばけとかくれんぼ」(10月・2年目) ====================
// 流れ: 灯りの消えた夜の広場 → 題字 → 色のちがう灯りが3つ → 選ぶ(どの能力を伸ばすか)→ 暗い広場を指で照らして、隠れたおばけの子を探す(5人・15秒)
//       → 真っ暗になって静かになる → 町の灯りがいっせいについて、おばけの子たちが飛び出す → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/hw(hw2_place.py・hw_props.py)/ 音: ハロウィン共通(sound_hw.py)
const MSX_HW2_ART = Object.freeze({
  'hw2-tate-0': 'images/success/season/hw/hw2-tate-0.webp',
  'hw2-tate-1': 'images/success/season/hw/hw2-tate-1.webp',
  'hw2-yoko-0': 'images/success/season/hw/hw2-yoko-0.webp',
  'hw2-yoko-1': 'images/success/season/hw/hw2-yoko-1.webp',
  'title': 'images/success/season/hw/title-hw2.webp',
  'lantern-a': 'images/success/season/hw/lantern-a.webp',
  'lantern-b': 'images/success/season/hw/lantern-b.webp',
  'lantern-c': 'images/success/season/hw/lantern-c.webp',
  'gh-a-peek': 'images/success/season/hw/gh-a-peek.webp',
  'gh-a-boo': 'images/success/season/hw/gh-a-boo.webp',
  'gh-b-peek': 'images/success/season/hw/gh-b-peek.webp',
  'gh-b-boo': 'images/success/season/hw/gh-b-boo.webp',
  'gh-c-peek': 'images/success/season/hw/gh-c-peek.webp',
  'gh-c-boo': 'images/success/season/hw/gh-c-boo.webp',
});
const msxHw2Src = (n) => MSX_HW2_ART[n] || msxHwSrc(n);
const MSX_HW2_LIGHT = Object.freeze({ a: '#ffb27a', b: '#9fd0ff', c: '#a8f0c0' });
// 隠れる場所: [横, 縦(物の上の端), 高さ] … どれも場所の絵に対する割合。tools/success/season-props/hw2-spots.json の写し
const MSX_HW2_SPOT = Object.freeze({
  tate: [Object.freeze([0.2058, 0.4643, 0.0463]), Object.freeze([0.2105, 0.217, 0.0551]), Object.freeze([0.8262, 0.2631, 0.0568]), Object.freeze([0.5173, 0.4297, 0.0458]), Object.freeze([0.1075, 0.5939, 0.0956]), Object.freeze([0.726, 0.6454, 0.0908]), Object.freeze([0.8429, 0.5964, 0.0732]), Object.freeze([0.8443, 0.4729, 0.071])],
  yoko: [Object.freeze([0.1775, 0.5101, 0.0548]), Object.freeze([0.1568, 0.2282, 0.0649]), Object.freeze([0.3274, 0.464, 0.05]), Object.freeze([0.6858, 0.4911, 0.0511]), Object.freeze([0.6014, 0.2125, 0.0608]), Object.freeze([0.779, 0.4693, 0.0542]), Object.freeze([0.8487, 0.1815, 0.0642]), Object.freeze([0.5044, 0.4373, 0.0546]), Object.freeze([0.1906, 0.6198, 0.1094]), Object.freeze([0.7321, 0.642, 0.1103]), Object.freeze([0.0803, 0.4253, 0.109]), Object.freeze([0.9218, 0.6121, 0.1121]), Object.freeze([0.9363, 0.426, 0.1074]), Object.freeze([0.5937, 0.6235, 0.0924])],
});
const MSX_HW2_SIZE = Object.freeze({ tate: [936, 1872], yoko: [1500, 760] });
// 探す遊びの決まり。n … おばけの数 / limit … 時間(ms)/ stay … 照らし続ける時間 / great・good … 見つけた数
const MSX_HW2_PLAY = Object.freeze({ n: 5, limit: 15000, stay: 260, great: 5, good: 3 });
const msxHw2Grade = (n) => (n >= MSX_HW2_PLAY.great ? 'great' : n >= MSX_HW2_PLAY.good ? 'good' : 'miss');
const msxHw2Layout = (W, H) => { const L = msxSeaLayout(W, H, 0.53); return L.land ? { ...L, big: { x: W * 0.71, y: H * 0.98, s: H * 0.5 }, sink: H * 0.47 } : { ...L, big: { x: W / 2, y: H * 0.93, s: Math.min(W * 0.5, H * 0.28) }, sink: H * 0.43 }; };
// 開き直した時の控えを読む(壊れていれば、はじめから)。{ k, g:[[場所, 見つけたか]], left }
const msxHw2Saved = (q) => (q && Array.isArray(q.g) && q.g.length === MSX_HW2_PLAY.n && q.g.every((v) => Array.isArray(v) && Number.isInteger(v[0])) && Number.isFinite(q.left) ? { k: q.k, g: q.g.map((v) => [v[0], v[1] === 1]), left: Math.max(0, Math.min(MSX_HW2_PLAY.limit, q.left)) } : null);
// おばけの置き場所を決める: 画面に入る所から5つ、かたよらないように選ぶ。開き直した時は同じ所(画面の向きが変わっていたら選び直し、見つけた数だけを引き継ぐ)
const msxHw2Place = (L, was) => {
  const k = L.land ? 'yoko' : 'tate'; const M = msxSeaBgMap(L, ...MSX_HW2_SIZE[k]); const all = MSX_HW2_SPOT[k].map(([x, y, h], i) => { const [X, Y] = M.at(x, y); const s = Math.max(L.land ? 44 : 50, h * M.h * 1.25); return { i, x: X, y: Y, s }; }).filter((p) => p.x > 24 && p.x < L.W - 24 && p.y - p.s * 0.5 > (L.land ? 46 : 100) && p.y < L.H * (L.land ? 0.72 : 0.68));
  if (was && was.k === k) { const same = was.g.map(([i, on], j) => { const p = all.find((v) => v.i === i); return p && { ...p, k: 'abc'[j % 3], on }; }); if (same.every(Boolean)) return same; }
  const got = was ? was.g.filter((v) => v[1]).length : 0; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, MSX_HW2_PLAY.n).map((p, i) => ({ ...p, k: 'abc'[i % 3], on: i < got }));
};
function MsxHw2Stage({ P }) {
  const { L, ext, phase, opened, grade } = P; const lit = opened && grade !== 'miss'; const px = (v) => `${Math.round(v * 10) / 10}px`;
  return <><img className="sea-bg" src={msxHw2Src(`hw2-${L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-hw-lit={lit ? 1 : 0}/>
    {ext && (phase === 'play' || phase === 'shake') ? ext.g.map((g) => <div key={g.i} className={`hw-gh${g.on ? ' on' : ''}`} style={{ left: px(g.x - g.s * 0.5), top: px(g.y - g.s * 1.25), width: px(g.s), height: px(g.s * 1.25) }}><img src={msxHw2Src(`gh-${g.k}-${g.on ? 'boo' : 'peek'}`)} alt="" draggable={false}/></div>) : null}</>;
}
// 暗い広場。指の所だけ明るい(粗い canvas を1枚引きのばすだけなので軽い)
function MsxHw2Seek({ P }) {
  const { L, c, calm, fx, setExt } = P; const cv = useRef(null); const tool = useRef(null); const bar = useRef(null); const R = L.land ? Math.min(92, L.H * 0.22) : Math.min(96, L.W * 0.235);
  const st = useRef(null); if (!st.current) { const was = msxHw2Saved(P.saved); const g = msxHw2Place(L, was); const t = was ? MSX_HW2_PLAY.limit - was.left : 0; st.current = { g, t, sec: Math.floor(t / 3000), x: L.W / 2, y: L.H * 0.36, tx: L.W / 2, ty: L.H * 0.36, touch: false, n: g.filter((v) => v.on).length, done: false, stay: {} }; }
  const keep = () => { const q = st.current; P.keep({ k: L.land ? 'yoko' : 'tate', g: q.g.map((v) => [v.i, v.on ? 1 : 0]), left: Math.round(Math.max(0, MSX_HW2_PLAY.limit - q.t)) }); }; // 1人見つけるごとと、3秒ごと
  const find = (g) => { const q = st.current; if (g.on || q.done) return; g.on = true; q.n += 1; setExt({ g: q.g.map((v) => ({ ...v })) }); P.se(`hit${Math.min(3, q.n)}`); if (fx.current) fx.current.spark(g.x, g.y - g.s * 0.5, 22, '#ffd84a', 300); try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) { /* ふるえない端末 */ } P.nod(q.n >= q.g.length ? 2 : 1); if (q.n >= q.g.length) stop(); else keep(); };
  const stop = () => { const q = st.current; if (q.done) return; q.done = true; P.finish(msxHw2Grade(q.n)); };
  useEffect(() => {
    const q = st.current; setExt({ g: q.g.map((v) => ({ ...v })) }); const el = cv.current; const cx = el.getContext('2d'); const k = 0.4; el.width = Math.round(L.W * k); el.height = Math.round(L.H * k); let raf = 0; let last = performance.now();
    const f = (now) => {
      raf = requestAnimationFrame(f); const gone = P.paused.current ? 0 : Math.max(0, now - last); const dt = Math.min(50, gone); last = now; if (!q.done) q.t += Math.min(250, gone); const t = q.t; if (!q.done && (t >= MSX_HW2_PLAY.limit || q.n >= q.g.length)) stop(); if (!q.done && t >= (q.sec + 1) * 3000) { q.sec = Math.floor(t / 3000); keep(); } if (bar.current && !q.done) bar.current.style.transform = `scaleX(${Math.max(0, 1 - t / MSX_HW2_PLAY.limit)})`;
      if (!q.touch && !calm) { q.tx = L.W * (0.5 + 0.2 * Math.sin(t / 900)); q.ty = L.H * (0.36 + 0.05 * Math.sin(t / 450)); } // さわるまで、灯りがゆっくりゆれて見せる
      const e = 1 - Math.pow(0.72, dt / 16.7); q.x += (q.tx - q.x) * e; q.y += (q.ty - q.y) * e; if (tool.current) tool.current.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) rotate(${Math.max(-16, Math.min(16, (q.x - q.tx) * 0.35)).toFixed(1)}deg)`;
      if (!q.done) q.g.forEach((g) => { if (g.on || !q.touch) return; const d = Math.hypot(g.x - q.x, g.y - g.s * 0.35 - q.y); if (d < R * 0.72) { q.stay[g.i] = (q.stay[g.i] || 0) + dt; if (q.stay[g.i] > MSX_HW2_PLAY.stay) find(g); } else q.stay[g.i] = 0; });
      cx.setTransform(k, 0, 0, k, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, L.W, L.H); cx.fillStyle = 'rgba(5,6,34,.86)'; cx.fillRect(0, 0, L.W, L.H); cx.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a) => { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.92})`); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); };
      if (!q.done) hole(q.x, q.y, R * (1.42 + 0.03 * Math.sin(now / 130)), 1); q.g.forEach((g) => { if (g.on) hole(g.x, g.y - g.s * 0.5, g.s * 0.95, 0.8); });
      cx.globalCompositeOperation = 'source-over'; q.g.forEach((g, i) => { if (g.on) return; const b = (now / 1000 + i * 0.77) % 2.6; if (b > 0.42 || q.done) return; cx.globalAlpha = Math.sin((b / 0.42) * Math.PI) * 0.95; cx.fillStyle = '#fff3a8'; [-1, 1].forEach((s) => { cx.beginPath(); cx.ellipse(g.x + s * g.s * 0.105, g.y - g.s * 0.21, g.s * 0.045, g.s * 0.062, 0, 0, 7); cx.fill(); }); cx.globalAlpha = 1; }); // 闇の中で、目がときどき光る
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  const go = (e) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; const q = st.current; q.tx = (e.clientX - r.left) * z; q.ty = Math.max(20, (e.clientY - r.top) * z - (e.pointerType === 'mouse' ? 0 : 54)); q.touch = true; };
  const n = P.ext ? P.ext.g.filter((g) => g.on).length : 0;
  return <><canvas ref={cv} className="hw-dark" aria-hidden="true"/>
    <div ref={tool} className="hw-lamp" aria-hidden="true"><i style={{ '--l': MSX_HW2_LIGHT[c], width: `${R * 2.5}px`, height: `${R * 2.5}px`, margin: `${-R * 1.25}px 0 0 ${-R * 1.25}px` }}/><img src={msxHw2Src(`lantern-${c}`)} alt="" draggable={false} style={{ height: `${Math.round(R * 1.05)}px` }}/></div>
    <button type="button" className="sea-hit" aria-label="灯りを動かして、おばけを探す" onPointerDown={(e) => { if (e.cancelable) e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } go(e); }} onPointerMove={(e) => { if (e.pointerType !== 'mouse' && !e.buttons) return; go(e); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const g = st.current.g.find((v) => !v.on); if (g && st.current.n < 4) find(g); else stop(); } }} onClick={(e) => e.stopPropagation()} data-msx-season-seek={JSON.stringify(st.current.g.map((g) => [Math.round(g.x), Math.round(g.y - g.s * 0.35)]))}/>
    <div className="xm-cnt" style={L.land ? { left: 0, right: 0, top: '6px' } : { left: 0, right: 0, top: `${L.talk.top - 14}px` }}><span>灯りを動かして、おばけを探そう</span><em>{Array.from({ length: MSX_HW2_PLAY.n }, (_, i) => <img key={i} className={i < n ? 'g' : 'x'} src={msxHw2Src(`gh-${'abc'[i % 3]}-boo`)} alt="" draggable={false}/>)}</em><i className="sea-bar"><u ref={bar}/></i></div></>;
}
function MsxHw2Main({ P }) {
  const { L, phase, c, opened, panel, ext, big } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null;
  const n = opened ? (ext ? ext.g.filter((g) => g.on).length : big ? 5 : 3) : 0; const G = L.land ? [[0.52, 0.99, 0.36], [0.71, 1.0, 0.42], [0.9, 0.99, 0.36], [0.615, 0.8, 0.28], [0.8, 0.8, 0.28]] : [[0.5, 0.97, 0.2], [0.18, 0.95, 0.17], [0.82, 0.95, 0.17], [0.34, 0.83, 0.13], [0.66, 0.83, 0.13]];
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: L.W / 2, y: L.H * 0.36 + B.s * 0.6 } : B;
      return <div key={k} className={`xm-box hw-ln${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0)`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><i className="gl" style={{ '--l': MSX_HW2_LIGHT[k] }}/><img src={msxHw2Src(`lantern-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxHw2Seek P={P}/> : null}
    {phase === 'shake' ? <div className="hw-hush" aria-hidden="true">{ext ? ext.g.map((g, i) => (g.on ? <i key={g.i} style={{ left: px(g.x), top: px(g.y - g.s * 0.5), animationDelay: `${120 + i * 150}ms` }}/> : null)) : null}</div> : null}
    {opened && !panel ? G.slice(0, Math.max(1, n)).map(([x, y, h], i) => <div key={i} className="hw-boo" style={{ left: px(x * L.W), top: px(y * L.H), height: px(h * L.H), animationDelay: `${i * 90}ms`, zIndex: i > 2 ? 1 : 2 }}><img src={msxHw2Src(`gh-${'abc'[i % 3]}-boo`)} alt="" draggable={false} style={{ animationDelay: `${i * 130}ms` }}/></div>) : null}
  </>;
}
MSX_SEASON_DEFS.hw2 = {
  title: 'おばけとかくれんぼ', bgm: 'playHalloween', season: 'autumn', cls: 'hw hw2', src: msxHw2Src, se: (n) => `audio/se-hw-${n}.mp3`, ses: MSX_HW_SE, layout: msxHw2Layout, amb: msxHwAmb, shakeMs: 1500, noWord: true, dropAt: 260, over: (q) => { const w = msxHw2Saved(q); return !!w && (w.left <= 0 || w.g.every((v) => v[1])); },
  art: (land) => { msxHwPics(); return [...Object.entries(MSX_HW2_ART).filter(([k]) => !k.startsWith(land ? 'hw2-tate' : 'hw2-yoko')).map(([, u]) => u), ...Object.entries(MSX_HW_ART).filter(([k]) => /^(cookie|w-)|^charm2$/.test(k)).map(([, u]) => u)]; },
  onDrop: (f, b) => f.spark(b.x, b.y - b.s * 0.45, 10, '#ffd84a', 160),
  onOpen: ({ L, fx, grade, big, after }) => { const f = fx.current; const y = L.H * (L.land ? 0.6 : 0.72); f.toss(L.big.x, y, big ? 30 : grade === 'good' ? 16 : 6, msxHwPics(), big ? 900 : 720, L.land ? 34 : 42); f.spark(L.big.x, y, big ? 46 : 22, '#ffd84a', big ? 520 : 340); if (big) after(420, () => fx.current && fx.current.toss(L.big.x, y, 18, msxHwPics(), 980, 40)); },
  Stage: MsxHw2Stage, Main: MsxHw2Main, get css() { return `${MSX_SEASON_DEFS.hw1.css}
.msx-xm.hw2{background:#0c1040}.msx-xm.hw2 .xm-dim{opacity:0!important}
.msx-xm.hw2:is(.p-zoom,.p-play,.p-shake) .xm-cam{transform:none}.msx-xm.hw2:is(.p-zoom,.p-play,.p-shake) .xm-who{translate:0 var(--sink)}
.msx-xm.hw2 .hw-ln .in>img{height:100%;object-fit:contain}.msx-xm.hw2 .hw-ln .gl{position:absolute;inset:-6% -6% 2%;border-radius:50%;background:radial-gradient(circle,var(--l) 0,#ffffff00 66%);opacity:.75;animation:xmPul 1.1s ease-in-out infinite alternate}.msx-xm.hw2 .hw-ln .sd{bottom:0;height:12%}
.msx-xm.hw2.p-drop .hw-ln .in{animation:hwHang .95s var(--d,0ms) both;transform-origin:50% -60%}@keyframes hwHang{0%{transform:translateY(-560%) rotate(-10deg);animation-timing-function:cubic-bezier(.3,.6,.4,1)}52%{transform:rotate(14deg)}72%{transform:rotate(-9deg)}88%{transform:rotate(4deg)}100%{transform:none}}
.msx-xm.hw2 .hw-gh{position:absolute;overflow:hidden}.msx-xm.hw2 .hw-gh img{position:absolute;left:0;bottom:0;width:100%;height:94%;object-fit:contain;object-position:50% 100%;transform:translateY(58%);transition:transform .34s cubic-bezier(.2,1.7,.4,1)}.msx-xm.hw2 .hw-gh.on img{transform:translateY(9%)}
.msx-xm.hw2 .hw-dark{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;animation:xmFade .4s ease-out}
.msx-xm.hw2 .hw-lamp{position:absolute;left:0;top:0;width:0;height:0;z-index:6;pointer-events:none}.msx-xm.hw2 .hw-lamp i{position:absolute;left:0;top:0;border-radius:50%;background:radial-gradient(circle,var(--l) 0,#ffffff00 62%);opacity:.34}.msx-xm.hw2 .hw-lamp img{position:absolute;left:0;top:0;width:auto;max-width:none;transform:translate(-50%,46%)}
.msx-xm.hw2 .hw-hush{position:absolute;inset:0;background:#050622;opacity:0;animation:hwHush 1.5s ease-out both}@keyframes hwHush{0%{opacity:.86}22%,100%{opacity:.96}}
.msx-xm.hw2 .hw-hush i{position:absolute;width:34px;height:13px;margin:-6px 0 0 -17px;opacity:0;background:radial-gradient(circle at 20% 50%,#fff3a8 0 5px,#fff3a800 6px),radial-gradient(circle at 80% 50%,#fff3a8 0 5px,#fff3a800 6px);animation:hwEye .5s steps(1) 2 both}@keyframes hwEye{0%{opacity:1}60%,100%{opacity:0}}
.msx-xm.hw2 .hw-boo{position:absolute;transform:translate(-50%,-100%);animation:hwBoo .6s cubic-bezier(.2,1.5,.4,1) both}@keyframes hwBoo{from{transform:translate(-50%,20%) scale(.3)}to{transform:translate(-50%,-100%)}}.msx-xm.hw2 .hw-boo img{display:block;height:100%;width:auto;max-width:none;animation:hwBob .55s ease-in-out infinite alternate}@keyframes hwBob{from{transform:translateY(3%) rotate(-4deg)}to{transform:translateY(-7%) rotate(4deg)}}
`; },
};
