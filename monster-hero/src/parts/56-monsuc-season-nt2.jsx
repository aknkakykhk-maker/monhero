// ==================== モンサク: 作り込んだ季節の行事 その11「たるの力くらべ」(8月・2年目の夏祭り) ====================
// 流れ: 夕方のやぐらの舞台 → 題字 → 木づちが3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ 車輪を指でぐるぐる回して、綱でたるを引き上げる。となり町の組と、どちらが先に上の鐘へ着くか(3本勝負)
//       2本目からは、途中で回す向きが入れかわる → 大きなたるのふたを木づちで割る → 大成功と成功では、大漁旗がひるがえる → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx、夏祭りの共通の絵・音は 56-monsuc-season-nt1.jsx
// 絵: images/success/season/natsu(背景は番号13の絵。車輪・台・たる・木づち・題字は自作の立体 nt2_props.py、大漁旗と灯りのついた背景は nt_make.py)/ 音: sound_nt.py の se-nt-*
const MSX_NT2_ART = Object.freeze({
  'nt2-tate-0': 'images/success/season/natsu/nt2-tate-0.webp',
  'nt2-tate-1': 'images/success/season/natsu/nt2-tate-1.webp',
  'nt2-yoko-0': 'images/success/season/natsu/nt2-yoko-0.webp',
  'nt2-yoko-1': 'images/success/season/natsu/nt2-yoko-1.webp',
  'title': 'images/success/season/natsu/title-nt2.webp',
  'rokuro-a': 'images/success/season/natsu/rokuro-a.webp',
  'rokuro-b': 'images/success/season/natsu/rokuro-b.webp',
  'rokuro-c': 'images/success/season/natsu/rokuro-c.webp',
  'dai': 'images/success/season/natsu/dai.webp',
  'rig': 'images/success/season/natsu/rig.webp',
  'taru-a': 'images/success/season/natsu/taru-a.webp',
  'taru-b': 'images/success/season/natsu/taru-b.webp',
  'taru-c': 'images/success/season/natsu/taru-c.webp',
  'taru-r': 'images/success/season/natsu/taru-r.webp',
  'kane': 'images/success/season/natsu/kane.webp',
  'tsuchi-a': 'images/success/season/natsu/tsuchi-a.webp',
  'tsuchi-b': 'images/success/season/natsu/tsuchi-b.webp',
  'tsuchi-c': 'images/success/season/natsu/tsuchi-c.webp',
  'big-body': 'images/success/season/natsu/big-body.webp',
  'big-open': 'images/success/season/natsu/big-open.webp',
  'futa-l': 'images/success/season/natsu/futa-l.webp',
  'futa-r': 'images/success/season/natsu/futa-r.webp',
  'hata-1': 'images/success/season/natsu/hata-1.webp',
  'hata-2': 'images/success/season/natsu/hata-2.webp',
  'hata-3': 'images/success/season/natsu/hata-3.webp',
  'w-perfect': 'images/success/season/natsu/w-kachi.webp',
});
const msxNt2Src = (n) => MSX_NT2_ART[n] || msxNtSrc(n);
// 力くらべの決まり。turns … 上まで何回転か / foe … となり町が着くまで(ms)/ late … 着いたあと、待ってもらえる間(ms。この間に着けば「いいね」)/ flip … 回す向きが入れかわる高さ / slip … 手を止めた時にずり落ちる速さ(1秒)
const MSX_NT2_PLAY = Object.freeze({ turns: Object.freeze([4, 5, 6]), foe: Object.freeze([4600, 6200, 7800]), late: 2600, flip: Object.freeze([Object.freeze([]), Object.freeze([0.5]), Object.freeze([0.34, 0.68])]), slip: 0.05, ready: 1500 });
// 開き直した時の控え(壊れていれば、その回のはじめから)。{ h:自分の高さ 0〜1, t:始まってからのms }
const msxNt2Saved = (q) => (q && Number.isFinite(q.h) && q.h >= 0 && q.h < 1 && Number.isFinite(q.t) && q.t >= 0 && q.t < 60000 ? { h: q.h, t: q.t } : null);
// となり町のたるの高さ(少し速くなったり遅くなったりする。最後は必ず 1)
const msxNt2Foe = (t, d) => { const k = Math.max(0, Math.min(1, t / d)); return Math.max(0, Math.min(1, k + 0.030 * Math.sin(k * Math.PI * 4))); };
const msxNt2Turned = (round, h) => MSX_NT2_PLAY.flip[round].filter((x) => h >= x).length; const msxNt2Dir = (n) => (n % 2 ? -1 : 1); // 通りすぎた入れかわりの数 / 1 = 右回し・-1 = 左回し
const msxNt2Layout = (W, H) => {
  const ratio = 0.53; const L = msxSeaLayout(W, H, ratio); const land = L.land; const tw = land ? L.title.w : Math.min(W * 0.84, H * 0.40); const title = land ? L.title : { ...L.title, w: tw, y: (tw * ratio) / 2 + 12 };
  const rh = land ? H - 46 : H * 0.452; const rw = Math.min(land ? W * 0.17 : W * 0.40, rh * 0.52); const rig = { x: land ? W - rw - 10 : W - rw - 6, y: land ? 42 : H * 0.542, w: rw, h: rh };
  const wx0 = land ? W * 0.455 : 4; const wx1 = rig.x - 4; const top = land ? 48 : H * 0.548; const bot = H - 4; const r = Math.min((wx1 - wx0) / 2, (bot - top) / 2.10); const wheel = { x: (wx0 + wx1) / 2, y: Math.min((top + bot) / 2 + r * 0.02, bot - r * 1.04), r };
  const bs = land ? Math.min(W * 0.32, H * 0.56) : Math.min(W * 0.62, H * 0.30); const big = land ? { x: L.big.x + W * 0.02, y: H * 0.985, s: bs } : { x: W * 0.5, y: H - 8, s: bs };
  const bk = L.low ? 0.78 : 0.86; const dy = H * 0.018; const box = land ? L.box : L.box.map((b) => ({ ...b, y: b.y + dy, s: b.s * bk }));
  return { ...L, title, box, tag: land ? L.tag : { ...L.tag, y: L.tag.y + dy }, ...(land ? {} : { dn: Math.max(0, Math.round(title.y + (tw * ratio) / 2 + 10 - H * 0.18)) }), big, rig, wheel, word: { ...L.word, x: wheel.x, y: wheel.y, h: Math.min(L.word.h * 1.2, r * 0.62) },
    toy: land ? [{ x: W * 0.52, y: H * 0.30 }, { x: W * 0.935, y: H * 0.30 }] : [{ x: L.toyS * 0.54 + 4, y: H - L.toyS * 0.62 }, { x: W - L.toyS * 0.54 - 4, y: H - L.toyS * 0.62 }], toyS: land ? L.toyS * 0.9 : Math.min(W * 0.21, H * 0.10) };
};
// 風にひるがえる大漁旗のコマ(ひとゆれ 16コマ)。布は縦の列を1本ずつずらし、かげも付けて先に描いておくので、見せ場では1枚ずつ置くだけ
const MSX_NT2_FR = 16; const msxNt2ClBox = {};
const msxNt2Cloth = (k, only = 0) => { // only … 今回描くコマの数(0 = 残りを全部)
  let o = msxNt2ClBox[k]; if (o && o.f >= MSX_NT2_FR) return o; if (!o) { const im = new Image(); im.src = msxNt2Src(`hata-${k}`); o = msxNt2ClBox[k] = { im, w: 300, h: 200, H: 250, f: 0 }; } if (!o.im.naturalWidth) return null;
  if (!o.cv) { o.cv = document.createElement('canvas'); o.cv.width = o.w * 4; o.cv.height = o.H * 4; o.cx = o.cv.getContext('2d'); o.one = document.createElement('canvas'); o.one.width = o.w; o.one.height = o.h; o.one.getContext('2d').drawImage(o.im, 0, 0, o.w, o.h); }
  const { cx, w, h, H } = o; const dy = (x, p) => { const u = x / w; return Math.sin(u * 7.2 - p) * h * 0.075 * Math.min(1, u * 2.2) + u * h * 0.05; };
  for (let c = 0; o.f < MSX_NT2_FR && (!only || c < only); c++, o.f++) { const p = (o.f / MSX_NT2_FR) * 6.2832; const X = (o.f % 4) * w; const Y = Math.floor(o.f / 4) * H + 18; for (let x = 0; x < w; x++) { const y = dy(x, p); const s = dy(x + 1, p) - y; cx.drawImage(o.one, x, 0, 1, h, X + x, Y + y, 1, h); cx.globalAlpha = Math.min(0.34, Math.abs(s) * 0.42); cx.fillStyle = s > 0 ? '#1a0a30' : '#ffffff'; cx.fillRect(X + x, Y + y + 1, 1, h - 2); cx.globalAlpha = 1; } }
  return o;
};
const msxNt2Warm = () => { let n = 0; const f = () => { n += 1; const k = [1, 2, 3].find((x) => !msxNt2ClBox[x] || msxNt2ClBox[x].f < MSX_NT2_FR); if (!k || n > 900) return; msxNt2Cloth(k, 1); requestAnimationFrame(f); }; [1, 2, 3].forEach((k) => msxNt2Cloth(k, 1)); requestAnimationFrame(f); }; // 題字の間に、1コマずつ描いておく
// 見せ場: 大漁旗の列(助手とモンスターのうしろ)
function MsxNt2Flags({ L, big, lite, calm }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; const cx = cv.getContext('2d'); const dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1); cv.width = Math.round(L.W * dpr); cv.height = Math.round(L.H * dpr); let raf = 0; const t0 = performance.now();
    const U = L.land ? L.H * 0.62 : L.W * 0.56; const F = (L.land ? [[1, 0.02, 0.30, 0.92], [2, 0.40, 0.18, 1], [3, 0.72, 0.42, 0.9], [3, 0.24, 0.10, 0.62], [1, 0.84, 0.14, 0.6]] : [[1, -0.05, 0.155, 1], [2, 0.52, 0.215, 1], [3, -0.03, 0.40, 0.86], [3, 0.60, 0.065, 0.72], [1, 0.62, 0.42, 0.72]]).slice(0, lite ? 2 : big ? 5 : 3); // 絵・左上(画面の割合)・大きさ
    const f = (now) => {
      raf = requestAnimationFrame(f); const t = calm ? 0 : (now - t0) / 1000; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H);
      F.forEach(([k, x, y, z], i) => { const o = msxNt2Cloth(k); if (!o) return; const go = calm ? 1 : Math.max(0, Math.min(1, (t - i * 0.12) / 0.55)); if (!go) return; const e = 1 - Math.pow(1 - go, 3); const w = U * z; const q = w / o.w; const h = o.h * q; const X = x * L.W; const Y = y * L.H + (1 - e) * -L.H * 0.12; const n = Math.floor((t * 0.73 + i * 0.27) * MSX_NT2_FR) % MSX_NT2_FR;
        cx.lineCap = 'round'; cx.strokeStyle = '#7a4a22'; cx.lineWidth = Math.max(4, w * 0.026); cx.beginPath(); cx.moveTo(X - 1, Y - h * 0.10); cx.lineTo(X - 1, Y + h * 1.22); cx.stroke(); cx.drawImage(o.cv, (n % 4) * o.w, Math.floor(n / 4) * o.H, o.w, o.H, X, Y - 18 * q, w * e, o.H * q); });
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [L.W, L.H, big]);
  return <canvas ref={ref} className="nt-sea" aria-hidden="true"/>;
}
function MsxNt2Stage({ P }) {
  const { L, phase, opened, grade } = P; const lit = opened && grade !== 'miss'; const play = phase === 'zoom' || phase === 'play'; const px = (v) => `${Math.round(v)}px`; const R = L.rig; const K = L.wheel; const D = K.r / 0.42;
  return <><MsxHnBack P={P} on={play} foot={0.527} a={0.67} m={0.82} x={0.01}/><MsxHnBack P={P} on={phase === 'shake' || phase === 'open'} foot={0.628} a={0.78} m={0.86}/>
    <img className="sea-bg" src={msxNt2Src(`nt2-${L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-nt-lit={lit ? 1 : 0}/>
    {lit ? <MsxNt2Flags L={L} big={P.big} lite={P.lite} calm={P.calm}/> : null}
    {play ? <><img className="nt-pool n2-dai" src={msxNt2Src('dai')} alt="" draggable={false} style={{ left: px(K.x - D / 2), top: px(K.y - D * 0.32), width: px(D), height: px(D) }}/><img className="nt-pool" src={msxNt2Src('rig')} alt="" draggable={false} style={{ left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h) }}/></> : null}</>;
}
function MsxNt2Round({ P, round, from }) {
  const { L, calm, fx } = P; const A = MSX_NT2_PLAY; const K = L.wheel; const R = L.rig; const st = useRef(null); const el = useRef({}); const top = 1 - 0.209; const low = 0.098; // レーンの上と下(台の絵の高さに対して・下から)
  if (!st.current) st.current = { h: from ? from.h : 0, t: from ? from.t : 0, a: 0, w: 0, mode: 'ready', ready: 0, last: null, idle: 0, tick: 0, f: msxNt2Turned(round, from ? from.h : 0), dir: msxNt2Dir(msxNt2Turned(round, from ? from.h : 0)), foe: 0, note: '', sec: 0, flash: 0, bell: [0, 0] };
  const [say, setSay] = useState('ready'); const [dir, setDir] = useState(st.current.dir); const bs = R.w * 0.345; const lane = [R.x + R.w * 0.291, R.x + R.w * 0.709]; const y0 = R.y + R.h * (1 - low); const y1 = R.y + R.h * (1 - top) + bs * 0.62;
  const keep = () => P.keep({ hits: P.hits, h: Math.round(st.current.h * 1000) / 1000, t: Math.round(st.current.t) });
  const end = (j) => { const q = st.current; if (q.mode === 'done') return; q.mode = 'done'; P.judge(j); };
  useEffect(() => {
    const q = st.current; let raf = 0; let last = performance.now(); keep();
    const f = (now) => {
      raf = requestAnimationFrame(f); const dt = P.paused.current ? 0 : Math.min(50, Math.max(0, now - last)); last = now;
      if (q.mode === 'ready' && dt) { const b = q.ready; q.ready += dt; [200, 700].forEach((x) => { if (b < x && q.ready >= x) P.se('don'); }); if (q.ready >= (calm ? 500 : A.ready)) { q.mode = 'pull'; setSay('go'); P.se('go'); } }
      if (q.mode === 'pull' && dt) {
        q.t += dt; q.idle += dt; const was = q.foe; q.foe = msxNt2Foe(q.t, A.foe[round]); if (was < 1 && q.foe >= 1) { q.bell[1] = 1; P.se('off'); setSay('late'); }
        if (q.idle > 320 && q.h > 0) { const d = A.slip * dt / 1000; q.h = Math.max(0, q.h - d); q.w -= q.dir * d * A.turns[round] * 360; } // 手を止めると、ずり落ちる
        if (q.t >= A.foe[round] + A.late) end(0); if (q.t > (q.sec + 1) * 1000) { q.sec = Math.floor(q.t / 1000); if (q.mode === 'pull') keep(); }
      }
      q.bell = q.bell.map((b) => Math.max(0, b - dt / 900)); const e = el.current; const y = (h) => y0 - (y0 - y1) * h;
      if (e.wheel) e.wheel.style.transform = `rotate(${q.w.toFixed(1)}deg)`; [q.h, q.foe].forEach((h, i) => { const Y = y(h); const s = i ? 0 : Math.sin(q.w / 57.3) * Math.min(1, 160 / (q.idle + 60)) * 1.6; if (e[`b${i}`]) e[`b${i}`].style.transform = `translate3d(${(lane[i] - bs / 2 + s).toFixed(1)}px,${(Y - bs * 1.10).toFixed(1)}px,0) rotate(${(s * 1.2).toFixed(1)}deg)`; if (e[`r${i}`]) { const h0 = R.y + R.h * 0.141; e[`r${i}`].style.height = `${Math.max(0, Y - bs * 1.06 - h0).toFixed(1)}px`; } if (e[`k${i}`]) e[`k${i}`].style.transform = `rotate(${(Math.sin(now / 45) * 24 * q.bell[i]).toFixed(1)}deg)`; });
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  const spin = (d) => { // d … 回した角度(度・右回しが +)
    const q = st.current; if (q.mode !== 'pull' || P.paused.current) return; const g = d * q.dir; q.w += d; q.h = Math.max(0, Math.min(1, q.h + (g > 0 ? g : g * 0.6) / 360 / A.turns[round])); if (g > 0) q.idle = 0;
    const n = Math.floor(q.w / 45); if (n !== q.tick) { q.tick = n; P.se(g > 0 ? `gara${1 + (Math.abs(n) % 2)}` : 'gara0'); if (g > 0 && n % 4 === 0) { msxHnHop(P); if (fx.current) fx.current.puff(K.x + (Math.random() - 0.5) * K.r, Math.min(L.H - 8, K.y + K.r), K.r * 0.7); } try { if (navigator.vibrate && !calm) navigator.vibrate(6); } catch (_) { /* ふるえない端末 */ } }
    const nf = Math.max(q.f, msxNt2Turned(round, q.h)); if (nf !== q.f) { /* 1度入れかわったら、ずり落ちても元の向きには戻さない */ q.f = nf; q.dir = msxNt2Dir(nf); setDir(q.dir); setSay('flip'); P.se('turn'); setTimeout(() => { if (st.current.mode === 'pull') setSay((x) => (x === 'flip' ? 'go' : x)); }, 1100); }
    if (q.h >= 1) { q.bell[0] = 1; if (fx.current) { fx.current.spark(lane[0], y1 - bs * 0.7, 34, '#ffd84a', 330); } end(q.foe < 1 ? 2 : 1); }
  };
  const ang = (e) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; const x = (e.clientX - r.left) * z - K.x; const y = (e.clientY - r.top) * z - K.y; return Math.hypot(x, y) < K.r * 0.16 ? null : (Math.atan2(y, x) * 180) / Math.PI; };
  const down = (e) => { if (e.cancelable) e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } st.current.last = ang(e); };
  const move = (e) => { const q = st.current; if (q.last === null && !e.buttons) return; const a = ang(e); if (a === null) return; if (q.last !== null) { let d = a - q.last; if (d > 180) d -= 360; if (d < -180) d += 360; if (Math.abs(d) < 150) spin(d); } q.last = a; };
  const up = () => { st.current.last = null; }; const key = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); spin(st.current.dir * 120); }; // キーは、1回で 1/3 回転
  const px = (v) => `${Math.round(v * 10) / 10}px`; const D = K.r / 0.42; const T = { ready: '車輪を回して、たるを引き上げよう', go: '矢印の向きに、ぐるぐる回そう', flip: '反対に回そう！', late: 'まだ間に合う！ 回し切ろう' }[say]; const nick = (P.run && P.run.nick) || 'モンスター'; const kane = R.w * 0.22;
  return <>{[0, 1].map((i) => <React.Fragment key={i}><img ref={(x) => { el.current[`k${i}`] = x; }} className="n2-kane" src={msxNt2Src('kane')} alt="" draggable={false} style={{ left: px(lane[i] - kane * 1.25), top: px(R.y + R.h * 0.165), width: px(kane), height: px(kane * 1.0625) }}/><i ref={(x) => { el.current[`r${i}`] = x; }} className="n2-rope" style={{ left: px(lane[i] - 2.5), top: px(R.y + R.h * 0.141) }}/><img ref={(x) => { el.current[`b${i}`] = x; }} className="n2-taru" src={msxNt2Src(`taru-${i ? 'r' : P.c}`)} alt="" draggable={false} style={{ width: px(bs), height: px(bs * 1.107) }}/><b className={`n2-name${i ? ' f' : ''}`} style={{ left: px(lane[i]), top: px(R.y + R.h * 0.941), width: px(R.w * 0.395) }}>{i ? 'となり町' : nick}</b></React.Fragment>)}
    <img ref={(x) => { el.current.wheel = x; }} className="n2-wheel" src={msxNt2Src(`rokuro-${P.c}`)} alt="" draggable={false} style={{ left: px(K.x - D / 2), top: px(K.y - D / 2), width: px(D), height: px(D) }}/>
    <svg className={`n2-arrow${dir < 0 ? ' rev' : ''}${say === 'flip' ? ' pop' : ''}`} viewBox="-100 -100 200 200" style={{ left: px(K.x - K.r * 0.86), top: px(K.y - K.r * 0.86), width: px(K.r * 1.72), height: px(K.r * 1.72) }} aria-hidden="true"><g>{[0, 120, 240].map((a) => <g key={a} transform={`rotate(${a})`}><path className="o" d="M-52 -46 A70 70 0 0 1 26 -65"/><path className="h o" d="M20 -88 L54 -52 L10 -42 Z"/><path d="M-52 -46 A70 70 0 0 1 26 -65"/><path className="h" d="M20 -88 L54 -52 L10 -42 Z"/></g>)}</g></svg>
    <button type="button" className="sea-hit" aria-label={`車輪を${dir > 0 ? '右' : '左'}に回す`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onClick={(e) => e.stopPropagation()} data-msx-season-crank={round} ref={(x) => { if (x) x.__msx = { st, K }; }}/>
    <div className="xm-cnt h3-cnt n2-cnt" style={L.land ? { left: px(L.W * 0.44), right: '6px', top: '4px' } : { left: 0, right: 0, top: '12px' }}><span className={say === 'flip' || say === 'late' ? 'go' : ''}>{T}</span><div><em>{[0, 1, 2].map((k) => <img key={k} className={P.hits[k] === 2 ? 'g' : P.hits[k] === 1 ? 'n' : 'x'} src={msxNtSrc(P.hits[k] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em><u>{round + 1}本目</u></div></div></>;
}
function MsxNt2Play({ P }) { const from = useRef(P.hits.length); const was = useRef(undefined); if (was.current === undefined) was.current = msxNt2Saved(P.saved); const round = Math.min(2, P.hold !== null ? P.hits.length - 1 : P.hits.length); return <MsxNt2Round key={round} P={P} round={round} from={round === from.current ? was.current : null}/>; }
function MsxNt2Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const B0 = L.big; const bh = B0.s * 0.9375;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: L.wheel.x, y: L.wheel.y + L.wheel.r * 0.7, s: L.wheel.r * 1.3 } : B;
      return <div key={k} className={`xm-box hn-pl${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxNt2Src(`tsuchi-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxNt2Play P={P}/> : null}
    {(phase === 'shake' || opened) && !panel ? <div className={`nt-big n2-big${opened ? ' op' : ''}`} style={{ left: px(B0.x - B0.s / 2), top: px(B0.y - bh), width: px(B0.s), height: px(bh) }}><i className="sd"/><i className="gl"/><img src={msxNt2Src(opened ? 'big-open' : 'big-body')} alt="" draggable={false}/>
      {opened ? <><i className="bm"/><img className="fu l" src={msxNt2Src('futa-l')} alt="" draggable={false}/><img className="fu r" src={msxNt2Src('futa-r')} alt="" draggable={false}/></> : null}<img className="tu" src={msxNt2Src(`tsuchi-${c}`)} alt="" draggable={false}/></div> : null}
  </>;
}
MSX_SEASON_DEFS.nt2 = {
  title: 'たるの力くらべ', bgm: 'playNatsu', season: 'summer', cls: 'hn nt nt2', src: msxNt2Src, se: (n) => `audio/se-nt-${{ shake: 'shake2', open: 'open2', 'open-s': 'open2-s' }[n] || n}.mp3`, ses: ['in', 'drop', 'pick', 'don', 'go', 'gara0', 'gara1', 'gara2', 'turn', 'hit1', 'hit2', 'hit3', 'good', 'off', 'shake2', 'open2', 'open2-s', 'stat1', 'stat2', 'keep'], layout: msxNt2Layout, shakeMs: 1250, endMs: 1100, gold: '#ffd84a',
  art: (land) => { msxNt2Warm(); return [...Object.entries(MSX_NT2_ART).filter(([k]) => !k.startsWith(land ? 'nt2-tate' : 'nt2-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray|goal)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.natsu2.art]; },
  onDrop: (f, b) => f.puff(b.x, b.y - 6, b.s * 0.8),
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.72; const f = fx.current; f.paper(L.big.x, y, big ? 90 : grade === 'good' ? 56 : 20); f.spark(L.big.x, y, big ? 50 : 22, '#ffd84a', big ? 560 : 340); if (big) { after(420, () => fx.current && fx.current.paper(L.big.x, y, 60)); after(900, () => fx.current && fx.current.paper(L.big.x, y, 40)); } },
  Stage: MsxNt2Stage, Main: MsxNt2Main,
  css: `${MSX_SEASON_DEFS.nt1.css}
.msx-xm.nt2{background:#ffc890}.msx-xm.nt2 .xm-word{z-index:9}.msx-xm.nt2 .n2-dai{animation-name:n2Dai}@keyframes n2Dai{from{transform:translateY(110%)}}
.msx-xm.nt2 .n2-wheel{position:absolute;z-index:4;max-width:none;pointer-events:none;will-change:transform;filter:drop-shadow(0 4px 4px #3a140488)}
.msx-xm.nt2 .n2-taru,.msx-xm.nt2 .n2-rope{position:absolute;z-index:4;pointer-events:none}.msx-xm.nt2 .n2-taru{left:0;top:0;max-width:none;object-fit:contain;transform-origin:50% 0;will-change:transform}.msx-xm.nt2 .n2-rope{width:5px;border-radius:2px;background:repeating-linear-gradient(155deg,#f4d08a 0 4px,#b8843c 4px 6px)}
.msx-xm.nt2 .n2-kane{position:absolute;z-index:5;max-width:none;pointer-events:none;transform-origin:50% 8%}
.msx-xm.nt2 .n2-name{position:absolute;z-index:5;transform:translate(-50%,-50%);text-align:center;font-size:11px;letter-spacing:-.3px;font-weight:900;line-height:1;padding:3px 0;border-radius:4px;background:#fff4e0;box-shadow:0 1px 2px #0008;color:#7a1a12;white-space:nowrap;overflow:hidden;pointer-events:none}.msx-xm.nt2 .n2-name.f{color:#4a1f7c}
.msx-xm.nt2 .n2-arrow{position:absolute;z-index:5;pointer-events:none;overflow:visible;transition:transform .3s cubic-bezier(.2,1.5,.4,1)}.msx-xm.nt2 .n2-arrow.rev{transform:scaleX(-1)}.msx-xm.nt2 .n2-arrow path{fill:none;stroke:#ffe04a;stroke-width:15}.msx-xm.nt2 .n2-arrow path.h{fill:#ffe04a;stroke:none}.msx-xm.nt2 .n2-arrow path.o{stroke:#5a1a08;stroke-width:24;stroke-linejoin:round}.msx-xm.nt2 .n2-arrow path.h.o{fill:#5a1a08;stroke:#5a1a08;stroke-width:9}
.msx-xm.nt2 .n2-arrow>g{animation:n2Turn 2.4s linear infinite;transform-origin:0 0}@keyframes n2Turn{to{transform:rotate(360deg)}}.msx-xm.nt2 .n2-arrow.pop path:not(.o){stroke:#ff5a4a}.msx-xm.nt2 .n2-arrow.pop path.h:not(.o){fill:#ff5a4a;stroke:none}.msx-xm.nt2 .n2-arrow.pop{animation:n2Pop .5s ease-out 2}@keyframes n2Pop{40%{scale:1.14}}
.msx-xm.nt2 .n2-cnt span{text-shadow:2px 0 0 #6a1a10,-2px 0 0 #6a1a10,0 2px 0 #6a1a10,0 -2px 0 #6a1a10,1.4px 1.4px 0 #6a1a10,-1.4px 1.4px 0 #6a1a10,1.4px -1.4px 0 #6a1a10,-1.4px -1.4px 0 #6a1a10,0 0 8px #6a1a10}.msx-xm.nt2 .n2-cnt span.go{color:#ffe27a;animation:h3Go .5s cubic-bezier(.2,1.6,.4,1)}@keyframes h3Go{0%{transform:scale(1.35)}}
.msx-xm.nt2 .n2-cnt>div{flex:none;white-space:nowrap;display:flex;align-items:center;gap:10px;padding:2px 12px 2px 8px;border-radius:9px;background:#4a140cd9;box-shadow:0 0 0 2px #ffcf6a,0 2px 4px #0006}.msx-xm.nt2 .n2-cnt em{flex:none}.msx-xm.nt2 .n2-cnt em img{width:26px;height:26px}.msx-xm.nt2 .n2-cnt em .x{opacity:1;filter:brightness(1.3) saturate(.5)}.msx-xm.nt2 .n2-cnt u{text-decoration:none;font-size:14px;font-weight:900;color:#ffe9b8}
.msx-xm.nt2 .n2-big .gl{display:none}.msx-xm.nt2 .n2-big.op .gl{display:block;background:radial-gradient(circle,#fff6c8e6 0,#ffcf5a99 36%,#ffb03a00 68%)}
.msx-xm.nt2 .n2-big>img.tu{inset:auto;left:50%;top:-52%;width:60%;height:auto;aspect-ratio:1;z-index:22;transform-origin:18% 88%;animation:n2Up 1.1s cubic-bezier(.3,.8,.4,1) both}@keyframes n2Up{0%{transform:translate(20%,30%) rotate(30deg);opacity:0}30%{opacity:1}100%{transform:rotate(38deg)}}
.msx-xm.nt2 .n2-big.op>img.tu{animation:n2Hit .8s cubic-bezier(.5,0,.6,1) both}@keyframes n2Hit{0%{transform:rotate(-34deg) translate(-18%,14%);opacity:1}26%{transform:rotate(-26deg) translate(-14%,8%);opacity:1}100%{transform:rotate(30deg) translate(40%,-10%);opacity:0}}
.msx-xm.nt2 .n2-big .fu{position:absolute;inset:auto;width:36%;height:auto;top:2%;z-index:21;animation:n2FuL 1.25s cubic-bezier(.2,.6,.5,1) both}.msx-xm.nt2 .n2-big .fu.l{left:14%}.msx-xm.nt2 .n2-big .fu.r{left:50%;animation-name:n2FuR}@keyframes n2FuL{0%{transform:none;opacity:1}60%{opacity:1}100%{transform:translate(-150%,-120%) rotate(-230deg);opacity:0}}@keyframes n2FuR{0%{transform:none;opacity:1}60%{opacity:1}100%{transform:translate(150%,-130%) rotate(230deg);opacity:0}}
.msx-xm.nt2 .n2-big .bm{position:absolute;left:16%;right:16%;bottom:78%;height:74%;z-index:20;transform-origin:50% 100%;background:linear-gradient(0deg,#fff6c4e6,#ffe07a77 45%,#ffd84a00);-webkit-mask-image:linear-gradient(90deg,#0000,#000 24% 76%,#0000);mask-image:linear-gradient(90deg,#0000,#000 24% 76%,#0000);animation:xmBeam .5s ease-out both}
`,
};
