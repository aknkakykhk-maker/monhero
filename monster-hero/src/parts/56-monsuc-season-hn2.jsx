// ==================== モンサク: 作り込んだ季節の行事 その8「ごちそう重箱」(4月・2年目の花見) ====================
// 流れ: 夕方の屋台の道 → 題字 → ふろしきで包んだ重箱が3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ い草の敷物の上で、ごちそうを指で運び、形の合う所へつめる(3段)
//       → 三段の重箱がゆれて開く → 大成功と成功では、屋台の灯りがともる → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx、花見の共通の絵・音は 56-monsuc-season-hn1.jsx
// 絵: images/success/season/hana(場所は番号13の絵から hn_make.py。ごちそう・重箱・題字は、自作の立体 hn2_props.py)
const MSX_HN2_ART = Object.freeze({
  'hn2-tate-0': 'images/success/season/hana/hn2-tate-0.webp',
  'hn2-tate-1': 'images/success/season/hana/hn2-tate-1.webp',
  'hn2-yoko-0': 'images/success/season/hana/hn2-yoko-0.webp',
  'hn2-yoko-1': 'images/success/season/hana/hn2-yoko-1.webp',
  'title': 'images/success/season/hana/title-hn2.webp',
  'wrap-a': 'images/success/season/hana/wrap-a.webp',
  'wrap-b': 'images/success/season/hana/wrap-b.webp',
  'wrap-c': 'images/success/season/hana/wrap-c.webp',
  'mat-tate': 'images/success/season/hana/mat-tate.webp',
  'mat-yoko': 'images/success/season/hana/mat-yoko.webp',
  'tray': 'images/success/season/hana/tray.webp',
  'stack': 'images/success/season/hana/stack.webp',
  'feast': 'images/success/season/hana/feast.webp',
  'f-mochi': 'images/success/season/hana/f-mochi.webp',
  'f-onigiri': 'images/success/season/hana/f-onigiri.webp',
  'f-ebi': 'images/success/season/hana/f-ebi.webp',
  'f-tamago': 'images/success/season/hana/f-tamago.webp',
  'f-dango': 'images/success/season/hana/f-dango.webp',
  'f-maki': 'images/success/season/hana/f-maki.webp',
  'f-kara': 'images/success/season/hana/f-kara.webp',
  'f-tako': 'images/success/season/hana/f-tako.webp',
  'f-ichigo': 'images/success/season/hana/f-ichigo.webp',
  'f-yasai': 'images/success/season/hana/f-yasai.webp',
});
const msxHn2Src = (n) => MSX_HN2_ART[n] || msxHnSrc(n);
// ごちそうの形(使うます。x 右・y 下)。hn2_props.py の FOOD と同じ
const MSX_HN2_FOOD = Object.freeze({ mochi: [[0, 0]], onigiri: [[0, 0], [1, 0]], ebi: [[0, 0], [0, 1]], tamago: [[0, 0], [1, 0], [2, 0]], dango: [[0, 0], [0, 1], [0, 2]], maki: [[0, 0], [1, 0], [0, 1], [1, 1]], kara: [[0, 0], [1, 0], [0, 1]], tako: [[1, 0], [0, 1], [1, 1]], ichigo: [[0, 0], [0, 1], [1, 1]], yasai: [[0, 0], [1, 0], [1, 1]] });
// 段ごとの、つめるごちそうの組(4×3ます = 12ますちょうど)。great・good … つめ終わるまでの時間(ms)。good を過ぎると、残りは助手がつめて「おしい」
const MSX_HN2_PLAY = Object.freeze({
  w: 4, h: 3, great: Object.freeze([12000, 15000, 19000]), good: Object.freeze([24000, 28000, 32000]),
  sets: Object.freeze([['dango,ebi,maki,tamago', 'kara,maki,onigiri,tako', 'ichigo,maki,onigiri,yasai'], ['dango,kara,tako,tamago', 'dango,ichigo,tamago,yasai', 'dango,ebi,maki,mochi,onigiri'], ['ebi,kara,mochi,tako,tamago', 'ebi,ichigo,mochi,tamago,yasai', 'dango,kara,mochi,onigiri,tako', 'dango,ichigo,mochi,onigiri,yasai']]),
});
const msxHn2Names = (round, k) => MSX_HN2_PLAY.sets[round][k].split(',');
const msxHn2Size = (n) => { const C = MSX_HN2_FOOD[n]; return [Math.max(...C.map((c) => c[0])) + 1, Math.max(...C.map((c) => c[1])) + 1]; };
// 置けるなら、使うますの番号を返す(b … うまっているます)
const msxHn2Fit = (n, x, y, b) => { const A = MSX_HN2_PLAY; const r = []; for (const [cx, cy] of MSX_HN2_FOOD[n]) { const u = x + cx; const v = y + cy; if (u < 0 || v < 0 || u >= A.w || v >= A.h || b[v * A.w + u]) return null; r.push(v * A.w + u); } return r; };
const msxHn2Board = (ns, at, skip = -1) => { const b = Array(MSX_HN2_PLAY.w * MSX_HN2_PLAY.h).fill(0); ns.forEach((n, i) => { if (at[i] && i !== skip) (msxHn2Fit(n, at[i][0], at[i][1], b) || []).forEach((c) => { b[c] = 1; }); }); return b; };
// 今の置き方から、残りをきっちりつめる答え(無ければ null)
const msxHn2Solve = (ns, at) => {
  const b = msxHn2Board(ns, at); const r = at.slice(); const w = MSX_HN2_PLAY.w;
  const go = () => { const i = b.indexOf(0); if (i < 0) return r.every(Boolean); for (let j = 0; j < ns.length; j++) { if (r[j]) continue; for (const [cx, cy] of MSX_HN2_FOOD[ns[j]]) { const x = (i % w) - cx; const y = Math.floor(i / w) - cy; const f = msxHn2Fit(ns[j], x, y, b); if (!f) continue; f.forEach((c) => { b[c] = 1; }); r[j] = [x, y]; if (go()) return true; f.forEach((c) => { b[c] = 0; }); r[j] = null; } } return false; };
  return go() ? r : null;
};
// 開き直した時の控え(壊れていれば、その段のはじめから)。{ hits, k:[段ごとの組], t:その段で進んだms, pl:[置いた所 か null] }
const msxHn2Saved = (q) => {
  if (!q || !Array.isArray(q.k) || q.k.length !== 3 || !q.k.every((k, i) => Number.isInteger(k) && k >= 0 && k < MSX_HN2_PLAY.sets[i].length)) return null; const r = Math.min(2, q.hits.length); const ns = msxHn2Names(r, q.k[r]);
  const t = Number.isFinite(q.t) && q.t >= 0 ? Math.min(q.t, MSX_HN2_PLAY.good[r]) : 0; const pl = ns.map(() => null); const b = msxHn2Board(ns, pl); if (Array.isArray(q.pl)) ns.forEach((n, i) => { const a = q.pl[i]; if (!Array.isArray(a) || !Number.isInteger(a[0]) || !Number.isInteger(a[1])) return; const f = msxHn2Fit(n, a[0], a[1], b); if (f) { f.forEach((c) => { b[c] = 1; }); pl[i] = [a[0], a[1]]; } });
  return { k: q.k.slice(), t, pl: pl.every(Boolean) ? pl.map(() => null) : pl };
};
const msxHn2Layout = (W, H) => {
  const ratio = 0.622; const L = msxSeaLayout(W, H, ratio); const land = L.land; const tw = land ? Math.min(L.title.w, H * 1.16) : Math.min(W * 0.74, H * 0.36); const title = land ? { ...L.title, w: tw } : { ...L.title, w: tw, y: (tw * ratio) / 2 + 12 };
  // 敷物(M)・重箱の段(m = 1ます)・ごちそうを並べておく所(sh)
  const M = land ? { x: W * 0.472, y: 40, w: W * 0.528 - 6, h: H - 46 } : { x: 4, y: H * 0.478, w: W - 8, h: H * 0.522 - 4 };
  const m = land ? Math.min((M.h - 44) / 3.4, (M.w - 54) / 6.7) : Math.min((M.w - 44) / 4.4, (M.h - 46) / 5.3); const bw = m * 4.4; const bh = m * 3.4; const tray = land ? { x: M.x + 24, y: M.y + (M.h - bh) / 2 } : { x: (W - bw) / 2, y: M.y + 22 };
  const sh = land ? { x: tray.x + bw + 8, y: M.y + 22, w: M.x + M.w - 22 - (tray.x + bw + 8), h: M.h - 44 } : { x: M.x + 22, y: tray.y + bh + 8, w: M.w - 44, h: M.y + M.h - 20 - (tray.y + bh + 8) };
  const big = land ? { x: L.big.x + W * 0.03, y: H * 0.985, s: Math.min(W * 0.45, H * 0.92) } : { x: W / 2, y: H - 10, s: Math.min(W * 0.92, H * 0.41) };
  return { ...L, title, ...(land ? {} : { dn: Math.max(0, Math.round(title.y + (tw * ratio) / 2 + 10 - H * 0.18)) }), big, mat: M, m, tray, bw, bh, sh, word: { ...L.word, x: tray.x + bw / 2, y: tray.y + bh / 2 },
    toy: land ? [{ x: W * 0.53, y: H * 0.17 }, { x: W * 0.935, y: H * 0.17 }] : [{ x: W * 0.86, y: H * 0.21 }, { x: W * 0.86, y: H * 0.318 }], toyS: land ? L.toyS * 0.9 : Math.min(W * 0.23, H * 0.1) };
};
// 並べておく所の置き方: 低い物を上下に重ねて、列にまとめる。返すのは [左上 x, 左上 y] と、縮める割合
const msxHn2Shelf = (L, ns) => {
  const S = L.sh; const g = 0.16; const max = L.land ? 9 : 3.35; const col = []; const pos = [];
  ns.map((n, i) => [i, ...msxHn2Size(n)]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).forEach(([i, w, h]) => { let c = col.find((q) => q.h + g + h <= max && q.w >= w); if (!c) { c = { w, h: -g, it: [] }; col.push(c); } c.it.push([i, w, c.h + g]); c.h += g + h; });
  const W = col.reduce((a, c) => a + c.w, 0) + g * (col.length - 1); const H = Math.max(...col.map((c) => c.h)); const k = Math.min(0.7, S.w / (W * L.m), S.h / (H * L.m)); const u = k * L.m; let x = S.x + (S.w - W * u) / 2;
  col.forEach((c) => { const y0 = S.y + (S.h - c.h * u) / 2; c.it.forEach(([i, w, y]) => { pos[i] = [x + ((c.w - w) / 2) * u, y0 + y * u]; }); x += (c.w + g) * u; }); return { pos, k };
};
function MsxHn2Stage({ P }) {
  const { L, phase } = P; const lit = P.opened && P.grade !== 'miss'; const play = phase === 'zoom' || phase === 'play'; const M = L.mat; const px = (v) => `${Math.round(v)}px`;
  return <><MsxHnBack P={P} on={play} foot={0.462} a={0.62} m={0.76} x={0.01}/><MsxHnBack P={P} on={phase === 'shake' || phase === 'open'} foot={0.665} a={0.8} m={0.9} x={-0.01}/>
    <img className="sea-bg" src={msxHn2Src(`hn2-${L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-hn-lit={lit ? 1 : 0}/>
    {play ? <img className="h2-mat" src={msxHn2Src(M.w > M.h * 1.03 ? 'mat-yoko' : 'mat-tate')} alt="" draggable={false} style={{ left: px(M.x), top: px(M.y), width: px(M.w), height: px(M.h) }}/> : null}</>;
}
// 1段ぶん。ごちそうの動きは、描き直さずに置き場所(transform)だけを1コマごとに書きかえる
function MsxHn2Tier({ P, round, kit, was }) {
  const { L, calm, fx } = P; const A = MSX_HN2_PLAY; const m = L.m; const ns = React.useMemo(() => msxHn2Names(round, kit[round]), []); const els = useRef([]); const bar = useRef(null); const ghost = useRef(null); const box = useRef(null);
  const [hint, setHint] = useState(null); const gx = L.tray.x + 0.2 * m; const gy = L.tray.y + 0.2 * m; const sf = React.useMemo(() => msxHn2Shelf(L, ns), [L.W, L.H]);
  const st = useRef(null); if (!st.current) st.current = { t: was ? was.t : 0, at: was ? was.pl.slice() : ns.map(() => null), it: ns.map((n, i) => ({ x: sf.pos[i][0], y: sf.pos[i][1] + L.H * 0.4 + i * 60, s: sf.k, sq: 0 })), drag: -1, dx: 0, dy: 0, px: 0, py: 0, to: null, done: false, born: 0, seen: -1, hint: false };
  const now = useRef(null);
  const cellOf = (i, x, y) => { const b = msxHn2Board(ns, st.current.at, i); let r = null; let d0 = 0.86; const u = (x - gx) / m; const v = (y - gy) / m; for (let a = Math.floor(u) - 0; a <= Math.floor(u) + 1; a++) for (let c = Math.floor(v); c <= Math.floor(v) + 1; c++) { const d = Math.hypot(a - u, c - v); if (d < d0 && msxHn2Fit(ns[i], a, c, b)) { d0 = d; r = [a, c]; } } return r; };
  const keep = () => P.keep({ hits: P.hits, k: kit, t: Math.round(st.current.t), pl: st.current.at });
  const hop = () => { const e = !calm && P.mon.current && P.mon.current.querySelector('.mv'); if (e && e.animate) e.animate([{ transform: 'none' }, { transform: 'translateY(-9%) scale(.97,1.04)' }, { transform: 'scale(1.04,.95)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); };
  const end = (j) => { const q = st.current; if (q.done) return; q.done = true; q.drag = -1; q.to = null; if (j === 0) q.at = msxHn2Solve(ns, q.at) || msxHn2Solve(ns, ns.map(() => null)) || q.at; setHint(null); if (box.current) box.current.classList.add('full'); P.judge(j); };
  const drop = (i, c) => { const q = st.current; if (!c) { if (q.at[i]) q.at[i] = null; P.se('off'); return; } q.at[i] = c; q.it[i].sq = 1; const n = q.at.filter(Boolean).length; P.se(`catch${Math.min(4, n)}`); const [w, h] = msxHn2Size(ns[i]); if (fx.current) fx.current.spark(gx + (c[0] + w / 2) * m, gy + (c[1] + h / 2) * m, 12, '#ffe08a', 220); if (n === ns.length) { end(q.t <= A.great[round] ? 2 : 1); return; } hop(); keep(); if (q.hint) setHint(msxHn2Solve(ns, q.at) || msxHn2Solve(ns, ns.map(() => null))); };
  now.current = { gx, gy, m, sf, L, end, keep };
  useEffect(() => {
    let raf = 0; let last = performance.now(); let sec = Math.floor(st.current.t / 3000); keep(); if (!calm) P.se('drop');
    const f = (n) => {
      raf = requestAnimationFrame(f); const q = st.current; const N = now.current; const dt = Math.min(50, Math.max(0, n - last)); last = n; q.born += dt; if (!q.done && !P.paused.current && q.born > 450) { q.t += dt; if (q.t >= (sec + 1) * 3000) { sec = Math.floor(q.t / 3000); N.keep(); } }
      const e = 1 - Math.pow(0.8, dt / 16.7); ns.forEach((name, i) => {
        const o = q.it[i]; const el = els.current[i]; if (!el) return; const a = q.at[i]; let x; let y; let s = 1; const drag = q.drag === i; if (drag) { x = q.px - q.dx * m; y = q.py - q.dy * m; } else if (a) { x = N.gx + a[0] * N.m; y = N.gy + a[1] * N.m; } else { [x, y] = N.sf.pos[i]; s = N.sf.k; if (q.born < i * 70) y += L.H * 0.4; }
        const g = calm ? 1 : drag ? 1 - Math.pow(0.45, dt / 16.7) : e; o.x += (x - o.x) * g; o.y += (y - o.y) * g; o.s += ((drag ? 1.06 : s) - o.s) * g; o.sq *= Math.pow(0.88, dt / 16.7); const w = el.offsetWidth * o.s; const z = o.sq * 0.12;
        el.style.transform = `translate3d(${(o.x - (w * z) / 2).toFixed(1)}px,${(o.y + (w * z) / 2).toFixed(1)}px,0) scale(${(o.s * (1 + z)).toFixed(3)},${(o.s * (1 - z)).toFixed(3)})`; const zi = drag ? 9 : a ? 3 : 5; if (o.z !== zi) { o.z = zi; el.style.zIndex = zi; el.classList.toggle('up', drag); }
      });
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, 1 - q.t / A.good[round]).toFixed(3)})`;
      if (!q.done && !q.hint && q.t >= A.great[round]) { q.hint = true; setHint(msxHn2Solve(ns, q.at) || msxHn2Solve(ns, ns.map(() => null))); }
      if (!q.done && q.t >= A.good[round]) N.end(0);
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  const mark = (i, c) => { const q = st.current; const k = c ? c.join() : ''; if (q.to === k) return; q.to = k; const g = ghost.current; if (!g) return; [...g.children].forEach((el, j) => { const a = c && MSX_HN2_FOOD[ns[i]][j]; el.style.opacity = a ? 1 : 0; if (a) el.style.transform = `translate(${((c[0] + a[0]) * m).toFixed(1)}px,${((c[1] + a[1]) * m).toFixed(1)}px)`; }); };
  const pt = (e) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; return [(e.clientX - r.left) * z, (e.clientY - r.top) * z]; };
  const down = (e) => { if (e.cancelable) e.preventDefault(); const q = st.current; if (q.done || q.drag >= 0 || P.paused.current) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } const [x, y] = pt(e); let i = -1; let d0 = L.land ? 14 : 18; // 指に一番近い物をつかむ
    ns.forEach((n, j) => { const o = q.it[j]; const u = m * o.s; MSX_HN2_FOOD[n].forEach(([cx, cy]) => { const d = Math.hypot(Math.max(0, Math.abs(x - o.x - (cx + 0.5) * u) - u / 2), Math.max(0, Math.abs(y - o.y - (cy + 0.5) * u) - u / 2)); if (d < d0) { d0 = d; i = j; } }); });
    if (i < 0) return; const o = q.it[i]; const [w, h] = msxHn2Size(ns[i]); const lift = e.pointerType === 'mouse' ? 0 : L.land ? 0.45 : 0.6; q.was = q.at[i]; q.at[i] = null; q.drag = i; q.px = x; q.py = y; q.dx = Math.max(0, Math.min(w, (x - o.x) / (m * o.s))); q.dy = Math.max(0, Math.min(h, (y - o.y) / (m * o.s))) + lift; P.se('swish'); };
  const move = (e) => { const q = st.current; if (q.drag < 0) return; [q.px, q.py] = pt(e); mark(q.drag, cellOf(q.drag, q.px - q.dx * m, q.py - q.dy * m)); };
  const up = (e) => { const q = st.current; if (q.drag < 0) return; const i = q.drag; if (e.type === 'pointerup') [q.px, q.py] = pt(e); const c = cellOf(i, q.px - q.dx * m, q.py - q.dy * m); q.drag = -1; mark(i, null); if (!q.done) drop(i, c); };
  const key = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const q = st.current; if (q.done || P.paused.current || q.drag >= 0) return; let r = msxHn2Solve(ns, q.at); if (!r) { q.at = ns.map(() => null); r = msxHn2Solve(ns, q.at); } const i = q.at.findIndex((a) => !a); if (r && i >= 0) drop(i, r[i]); }; // キーは、1つずつ順につめる
  const px = (v) => `${Math.round(v * 10) / 10}px`; const T = L.tray;
  return <><div ref={box} className="h2-box" style={{ left: px(T.x), top: px(T.y), width: px(L.bw), height: px(L.bh) }}><img src={msxHn2Src('tray')} alt="" draggable={false}/>
      <div ref={ghost} className="h2-gh" style={{ left: px(0.2 * m), top: px(0.2 * m) }}>{[0, 1, 2, 3].map((i) => <i key={i} style={{ width: px(m), height: px(m) }}/>)}</div>
      {hint ? <div className="h2-hint" style={{ left: px(0.2 * m), top: px(0.2 * m) }}>{ns.flatMap((n, i) => (st.current.at[i] ? [] : MSX_HN2_FOOD[n].map(([cx, cy], j) => { const has = (a, b) => MSX_HN2_FOOD[n].some((c) => c[0] === a && c[1] === b); return <i key={`${n}${j}`} style={{ left: px((hint[i][0] + cx) * m), top: px((hint[i][1] + cy) * m), width: px(m), height: px(m), borderWidth: [[cx, cy - 1], [cx + 1, cy], [cx, cy + 1], [cx - 1, cy]].map(([a, b]) => (has(a, b) ? '0' : '3px')).join(' ') }}/>; })))}</div> : null}</div>
    {ns.map((n, i) => { const [w, h] = msxHn2Size(n); return <img key={n} ref={(el) => { els.current[i] = el; }} className="h2-f" src={msxHn2Src(`f-${n}`)} alt="" draggable={false} style={{ width: px(w * m), height: px(h * m), transform: `translate3d(0,${L.H + 40}px,0)` }}/>; })}
    <button type="button" className="sea-hit" aria-label="ごちそうを指で運んで、重箱の空いている所へつめる" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onClick={(e) => e.stopPropagation()} data-msx-season-pack={round} ref={(el) => { if (el) el.__msx = { st, L, cells: ns.map((n) => MSX_HN2_FOOD[n]), solve: () => msxHn2Solve(ns, st.current.at) }; }}/>
    <div className="xm-cnt h2-cnt" style={L.land ? { left: px(L.mat.x), right: '6px', top: '4px' } : { left: 0, right: 0, top: '12px' }}><span>ごちそうを、すき間なくつめよう</span><div><em>{[0, 1, 2].map((k) => <img key={k} className={P.hits[k] === 2 ? 'g' : P.hits[k] === 1 ? 'n' : 'x'} src={msxHnSrc(P.hits[k] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em><i className="sea-bar"><u ref={bar}/><s style={{ left: `${(1 - A.great[round] / A.good[round]) * 100}%` }}/></i></div></div></>;
}
function MsxHn2Play({ P }) {
  const was = useRef(undefined); if (was.current === undefined) was.current = msxHn2Saved(P.saved); const kit = React.useMemo(() => (was.current ? was.current.k : MSX_HN2_PLAY.sets.map((s) => Math.floor(Math.random() * s.length))), []);
  const from = useRef(P.hits.length); const round = Math.min(2, P.hold !== null ? P.hits.length - 1 : P.hits.length); return <MsxHn2Tier key={`${round}-${P.L.land ? 'y' : 't'}`} P={P} round={round} kit={kit} was={round === from.current ? was.current : null}/>;
}
function MsxHn2Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const B0 = L.big;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: L.tray.x + L.bw / 2, y: L.tray.y + L.bh * 1.02, s: L.bh } : B;
      return <div key={k} className={`xm-box hn-pl${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxHn2Src(`wrap-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxHn2Play P={P}/> : null}
    {(phase === 'shake' || opened) && !panel ? <div className={`hn-big h2-big${opened ? ' op' : ''}`} style={{ left: px(B0.x - B0.s / 2), top: px(B0.y - B0.s), width: px(B0.s), height: px(B0.s) }}>{opened ? <i className="gl"/> : <i className="sd"/>}<img src={msxHn2Src(opened ? 'feast' : 'stack')} alt="" draggable={false}/></div> : null}
  </>;
}
MSX_SEASON_DEFS.hn2 = {
  title: 'ごちそう重箱', bgm: 'playHanami', season: 'spring', cls: 'hn hn2', src: msxHn2Src, se: (n) => `audio/se-hn-${n}.mp3`, ses: MSX_HN_SE, layout: msxHn2Layout, amb: msxHnAmb, shakeMs: 1200, endMs: 1100, gold: '#ffd84a',
  art: (land) => { msxHnPics(); return [...Object.entries(MSX_HN2_ART).filter(([k]) => !k.startsWith(land ? 'hn2-tate' : 'hn2-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray|goal)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.hana2.art]; },
  onDrop: (f, b) => f.toss(b.x, b.y - 6, 7, msxHnPics(), 240, 20),
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.4; const f = fx.current; f.toss(L.big.x, y, big ? 44 : grade === 'good' ? 26 : 12, msxHnPics(), big ? 880 : 680, L.land ? 26 : 30); f.spark(L.big.x, y, big ? 52 : 24, big ? '#ffd84a' : '#ffe6a8', big ? 540 : 340); if (big) after(420, () => fx.current && fx.current.spark(L.big.x, y, 34, '#ffb35c', 460)); },
  Stage: MsxHn2Stage, Main: MsxHn2Main,
  css: `${MSX_SEASON_DEFS.hn1.css}
.msx-xm.hn2{background:#c98ab8}.msx-xm.hn2 .xm-word{z-index:9}
.msx-xm.hn2 .h2-mat{position:absolute;max-width:none;object-fit:fill;filter:drop-shadow(0 4px 8px #4a1a10aa);animation:h2Mat .5s cubic-bezier(.3,1.2,.45,1) both}@keyframes h2Mat{from{transform:translateY(105%)}}
.msx-xm.hn2 .h2-box{position:absolute;z-index:2;pointer-events:none;animation:h2Box .42s cubic-bezier(.3,1.35,.45,1) both}@keyframes h2Box{from{transform:translateY(-14%) scale(.7);opacity:0}}.msx-xm.hn2 .h2-box>img{position:absolute;inset:0;width:100%;height:100%;max-width:none;filter:drop-shadow(0 5px 5px #4a1a1088)}
.msx-xm.hn2 .h2-gh,.msx-xm.hn2 .h2-hint{position:absolute}.msx-xm.hn2 .h2-gh i{position:absolute;left:0;top:0;opacity:0;background:#fff3a8b8;box-shadow:inset 0 0 0 2px #fff}
.msx-xm.hn2 .h2-hint{animation:h2Hint 1.1s ease-in-out infinite alternate}@keyframes h2Hint{from{opacity:.35}to{opacity:.95}}.msx-xm.hn2 .h2-hint i{position:absolute;border:0 dashed #ffe27a;box-sizing:border-box}
.msx-xm.hn2 .h2-f{position:absolute;left:0;top:0;max-width:none;transform-origin:0 0;pointer-events:none;z-index:5;filter:drop-shadow(0 2px 2px #5a2a1077)}.msx-xm.hn2 .h2-f.up{filter:drop-shadow(0 10px 8px #5a2a1088)}
.msx-xm.hn2 .h2-box.full::after{content:'';position:absolute;inset:-8%;border-radius:14%;background:radial-gradient(#fff8c8cc,#ffe07a66 50%,#ffe07a00 72%);animation:xmFlash .7s ease-out both}
.msx-xm.hn2 .h2-cnt span{text-shadow:2px 0 0 #7a1f2a,-2px 0 0 #7a1f2a,0 2px 0 #7a1f2a,0 -2px 0 #7a1f2a,1.4px 1.4px 0 #7a1f2a,-1.4px 1.4px 0 #7a1f2a,1.4px -1.4px 0 #7a1f2a,-1.4px -1.4px 0 #7a1f2a,0 0 8px #7a1f2a}.msx-xm.hn2 .h2-cnt>div{display:flex;align-items:center;gap:10px;padding:2px 12px 2px 8px;border-radius:9px;background:#3a0f1cd9;box-shadow:0 0 0 2px #ffcf6a,0 2px 4px #0006}.msx-xm.hn2 .h2-cnt em .x{opacity:1;filter:brightness(1.5) saturate(.6)}.msx-xm.hn2 .h2-cnt em img{width:26px;height:26px}.msx-xm.hn2 .sea-bar{width:150px;flex:none;background:#5a1a24b8}.msx-xm.hn2 .h2-cnt em{flex:none}.msx-xm.hn2.land .h2-cnt{gap:6px}.msx-xm.hn2.land .h2-cnt em img{width:22px;height:22px}.msx-xm.hn2.land .sea-bar{flex:none;width:72px}
.msx-xm.hn2 .h2-big>img{object-position:50% 100%}.msx-xm.hn2 .h2-big:not(.op)>img{inset:auto 13% 0;width:74%;height:74%}.msx-xm.hn2 .h2-big{transform-origin:50% 90%}.msx-xm.hn2 .h2-big.op{animation:h2Open .6s cubic-bezier(.2,1.5,.4,1) both}@keyframes h2Open{0%{transform:scale(.6,.4)}55%{transform:scale(1.06,1.08)}100%{transform:none}}.msx-xm.hn2 .h2-big .gl{inset:4% -14% -20%}
`,
};
