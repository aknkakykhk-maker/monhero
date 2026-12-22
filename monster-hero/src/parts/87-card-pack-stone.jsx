// 画面: MFバトルカードの売り場(パック)と、パックを開ける画面の新しい見た目(全画面の一新と同じ印 homeRefreshOn()・いまは切。2026-12-22 社長「バトルカードのパック買うやつとかも改良してね」)
// ・ここは見せるだけ。抽選・値段・保存は 60-app の buyCardPacks と 89-card-pack.jsx のまま(開ける画面に来た時点で、カードはもう保存が済んでいる)
// ・中身をめくる前の光は、本当の中身の色だけ(ふつうの束を金や虹に見せない)。「格上げ」に見せる札は、今までと同じ cardPackSurprise で決める
// ・3D(WebGL)は使わない。粉は1枚の 2D canvas に描き、消えたら外す。画面いっぱいを白く光らせない
// ・動きを減らす設定では、飛ぶ・ふるえる・粉を出さず、置きかわるだけにする
// スターターキットを開けるときは今までの画面(87-card-deck-edit.jsx の CardPackOpenClassic)
const cardPackStoneOn = () => typeof homeRefreshOn === 'function' && homeRefreshOn();
const CPS_TONE = Object.freeze({ normal: '#ffe9b8', kira: '#ffc83d', alt: '#ff8fd8' });
const CPS_PRISM = Object.freeze(['#ff8a8a', '#ffd75e', '#7dec9b', '#74bdff', '#cf96ff']);
const cpsReduce = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
const cpsSe = (name, ...args) => { try { const f = Audio_.fgSe[name]; if (f) f(...args); } catch (e) { /* 鳴らなくても続ける */ } };
const cpsCardInfo = (db, no) => { const card = cardOf(db, no); const m = card ? null : cardMonsterOf(db, no); return { name: card ? card.name : m ? m.name : no, img: card ? card.img : m ? m.img : no }; };

// ---- 円盤石の紋: 輪・刻み・八つの山。溝はいつも見え、光は charge(0〜)の順に外から内へ灯る ----
// 刻み32本は、4分の1ずつの4本の線にまとめる(1本ずつ動かすと、開ける間の重さが今の画面を超えた)
const CPS_TICK_ARCS = Object.freeze([0, 1, 2, 3].map((q) => Array.from({ length: 8 }, (_, k) => { const i = q * 8 + k, a = (i * 11.25 - 90) * Math.PI / 180, r0 = i % 4 ? 87 : 89, r1 = i % 4 ? 81 : 76; return `M${(100 + Math.cos(a) * r0).toFixed(1)} ${(100 + Math.sin(a) * r0).toFixed(1)}L${(100 + Math.cos(a) * r1).toFixed(1)} ${(100 + Math.sin(a) * r1).toFixed(1)}`; }).join('')));
const CardPackSeal = ({ tone = 'normal', lit = false, ms = 0, className = '' }) => {
  const uid = useRef(`cps${Math.random().toString(36).slice(2, 8)}`).current;
  const color = tone === 'alt' ? `url(#${uid})` : CPS_TONE[tone];
  const lines = (glow) => (
    <g fill="none" stroke={glow ? color : undefined}>
      <circle cx="100" cy="100" r="93" pathLength="100" style={glow ? { '--d': '0ms' } : undefined}/>
      {(glow ? CPS_TICK_ARCS : [CPS_TICK_ARCS.join('')]).map((d, i) => <path key={i} d={d} pathLength="100" style={glow ? { '--d': `${Math.round(ms * 0.14 * i)}ms` } : undefined}/>)}
      <circle cx="100" cy="100" r="73" pathLength="100" style={glow ? { '--d': `${Math.round(ms * 0.3)}ms` } : undefined}/>
      <path d="M100 30 149.500 149.500 30 100 149.500 50.500 100 170 50.500 50.500 170 100 50.500 149.500Z" pathLength="100" style={glow ? { '--d': `${Math.round(ms * 0.5)}ms` } : undefined}/>
      <circle cx="100" cy="100" r="35" pathLength="100" style={glow ? { '--d': `${Math.round(ms * 0.7)}ms` } : undefined}/>
    </g>
  );
  return (
    <div aria-hidden="true" className={`cps-seal ${className}`} data-tone={tone} data-lit={lit ? '1' : '0'} style={{ '--ms': `${Math.max(1, Math.round(ms * 0.35))}ms` }}>
      <svg viewBox="0 0 200 200">
        {tone === 'alt' && <defs><linearGradient id={uid} gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="190" y2="180">{CPS_PRISM.map((c, i) => <stop key={c} offset={i / 4} stopColor={c}/>)}</linearGradient></defs>}
        <g className="hi" transform="translate(1 1.2)">{lines(false)}</g>
        <g className="lo">{lines(false)}</g>
        {lit && <g className="glow">{lines(true)}</g>}
      </svg>
    </div>
  );
};

// ---- 粉(金・虹)。1枚の canvas。出し終わったら自分で止まる ----
const CardPackDust = ({ tone, fall = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || cpsReduce()) return undefined;
    const w = cv.width = Math.min(480, cv.clientWidth), h = cv.height = Math.min(1000, cv.clientHeight), g = cv.getContext('2d'); if (!g) return undefined;
    const colors = tone === 'alt' ? [...CPS_PRISM, '#ffffff'] : ['#ffd75e', '#fff0b8', '#e9a82e'];
    const n = tone === 'alt' ? 84 : 40;
    const bits = Array.from({ length: n + (fall ? 40 : 0) }, (_, i) => {
      const a = Math.random() * 6.283, v = 130 + Math.random() * (tone === 'alt' ? 420 : 300), late = i >= n;
      return { x: late ? Math.random() * w : w / 2 + Math.cos(a) * 70, y: late ? -20 - Math.random() * h * 0.35 : h * 0.45 + Math.sin(a) * 100, vx: late ? 0 : Math.cos(a) * v, vy: late ? 60 + Math.random() * 70 : Math.sin(a) * v - 60, r: 1.6 + Math.random() * 3.4, s: Math.random() * 6.283, w: 3 + Math.random() * 6, life: late ? 2.6 : 0.9 + Math.random() * 1.1, c: colors[i % colors.length] };
    });
    let raf = 0, t0 = 0, last = 0;
    const draw = (now) => {
      if (!t0) { t0 = now; last = now; }
      const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
      g.clearRect(0, 0, w, h); let alive = 0;
      for (const b of bits) {
        if (t > b.life) continue; alive += 1;
        b.vx *= 1 - 2.2 * dt; b.vy += (b.vy < 70 ? 150 : 0) * dt; if (b.vy < 0) b.vy *= 1 - 1.6 * dt;
        b.x += (b.vx + Math.sin(t * 3 + b.s) * 14) * dt; b.y += b.vy * dt;
        const k = Math.abs(Math.cos(t * b.w + b.s)); // 薄い箔がひるがえる
        g.globalAlpha = Math.min(1, (b.life - t) * 2.2) * (0.35 + 0.65 * k); g.fillStyle = b.c;
        g.save(); g.translate(b.x, b.y); g.rotate(b.s + t); g.fillRect(-b.r, -b.r * k, b.r * 2, Math.max(0.8, b.r * 2 * k)); g.restore();
      }
      if (alive) raf = requestAnimationFrame(draw); else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); cv.width = cv.height = 1; };
  }, []);
  return <canvas ref={ref} aria-hidden="true" data-card-pack-dust={tone} className="cps-dust"/>;
};

// ---- 袋。指で傾き、上のふちを左から右へなぞると切れていく(押すだけでも切れる) ----
const CPS_CUT_Y = 7.4;
const cpsZig = (x) => CPS_CUT_Y + (Math.round(x / 2.5) % 2 ? 0.42 : -0.42);
const cpsEdge = (from, to) => { const pts = [from]; for (let x = Math.ceil((from + 0.01) / 2.5) * 2.5; x < to; x += 2.5) pts.push(x); pts.push(to); return pts.map((x) => `${x.toFixed(2)}% ${cpsZig(x)}%`); };
const cpsBodyClip = `polygon(${cpsEdge(0, 100).join(',')},100% 100%,0 100%)`;
const cpsStripClip = (a, b) => (b - a < 0.2 ? 'polygon(0 0,0 0,0 0)' : `polygon(${a}% 0,${b}% 0,${cpsEdge(a, b).reverse().join(',')})`);
const CardPackBag = ({ pack, width, best, onCutStart, onCut, cutting }) => {
  const root = useRef(null), loose = useRef(null), held = useRef(null), body = useRef(null), tip = useRef(null);
  const st = useRef({ p: 0, drag: null, raf: 0, busy: false, started: false });
  const art = CARD_PACK_ART_IMGS[pack.id].full;
  const paint = (p) => {
    st.current.p = p; const x = p * 100;
    if (body.current) body.current.style.clipPath = p > 0 ? cpsBodyClip : 'none';
    if (held.current) held.current.style.clipPath = p > 0 ? cpsStripClip(x, 100) : 'polygon(0 0,0 0,0 0)';
    if (loose.current) { loose.current.style.clipPath = cpsStripClip(0, x); loose.current.style.transformOrigin = `${x}% ${CPS_CUT_Y}%`; loose.current.style.transform = `rotate(${(p * 13).toFixed(2)}deg)`; }
    if (tip.current) { tip.current.style.left = `${x}%`; tip.current.style.opacity = p > 0.01 && p < 0.99 ? 1 : 0; tip.current.style.setProperty('--w', `${p * width}px`); }
  };
  const run = (to, ms, done) => {
    const s = st.current, from = s.p, t0 = performance.now(); cancelAnimationFrame(s.raf);
    if (cpsReduce()) { paint(to); if (done) done(); return; }
    const step = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k * k * (3 - 2 * k); paint(from + (to - from) * e); if (k < 1) s.raf = requestAnimationFrame(step); else if (done) done(); };
    s.raf = requestAnimationFrame(step);
  };
  const finish = () => { const s = st.current; if (s.busy) return; s.busy = true; if (!s.started) { s.started = true; onCutStart(); } run(1, 120 + 300 * (1 - s.p), onCut); };
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  const tilt = (rx, ry, mx) => { const r = root.current; if (!r) return; r.style.setProperty('--rx', `${rx}deg`); r.style.setProperty('--ry', `${ry}deg`); r.style.setProperty('--sx', `${Math.round(mx)}`); };
  const down = (e) => { const s = st.current; if (s.busy || cutting) return; const b = root.current.getBoundingClientRect(); try { root.current.setPointerCapture(e.pointerId); } catch (_) { /* 掴めなくても続ける */ }
    s.drag = { x: e.clientX, y: e.clientY, b, cut: (e.clientY - b.top) / b.height < 0.32, moved: 0 }; root.current.setAttribute('data-held', '1'); cpsSe('packRustle'); };
  const move = (e) => { const s = st.current, d = s.drag; if (!d || s.busy) return;
    const dx = e.clientX - d.x; d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(e.clientY - d.y));
    const fx = (e.clientX - d.b.left) / d.b.width, fy = (e.clientY - d.b.top) / d.b.height;
    if (!cpsReduce()) tilt(Math.max(-1, Math.min(1, 0.5 - fy)) * 10, Math.max(-1, Math.min(1, fx - 0.5)) * 22, 100 - fx * 100);
    if (d.cut && dx > 10) { if (!s.started) { s.started = true; onCutStart(); } const p = Math.max(s.p, Math.min(1, fx)); if (p >= 0.9) { s.drag = null; finish(); } else paint(p); } };
  const up = () => { const s = st.current, d = s.drag; s.drag = null; if (root.current) root.current.removeAttribute('data-held'); tilt(0, 0, 50); if (!d || s.busy) return;
    if (d.moved < 9 || s.p > 0.5) finish(); else if (s.p > 0) { s.started = false; run(0, 200); } };
  return (
    <button type="button" ref={root} data-card-pack-tear data-card-pack-art={pack.id} aria-label="パックを開ける" className="cps-bag" data-cut={cutting ? '1' : '0'} data-best={best}
      style={{ width, height: Math.round(width * 1.631) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={(e) => { if (e.detail === 0) finish(); }}>
      <span className="cps-bag-3d">
        {cutting && <span className="cps-mouth"/>}
        {cutting && <span className="cps-stack">{[2, 1, 0].map((i) => <img key={i} src={CARD_BACK_IMG()} alt="" draggable={false} style={{ transform: `translate(${i * 2}px,${-i * 2}px)` }}/>)}</span>}
        <span ref={body} className="cps-bag-body">
          <img src={art} alt={pack.name} draggable={false}/>
          <i className="cps-foil" style={{ WebkitMaskImage: `url("${art}")`, maskImage: `url("${art}")` }}/>
        </span>
        <img ref={held} className="cps-strip" src={art} alt="" draggable={false} style={{ clipPath: 'polygon(0 0,0 0,0 0)' }}/>
        <span className={cutting ? 'cps-strip-fly' : 'cps-strip-hold'}><img ref={loose} className="cps-strip" src={art} alt="" draggable={false} style={{ clipPath: 'polygon(0 0,0 0,0 0)' }}/></span>
        <i ref={tip} className="cps-tip"/>
        {!cutting && <i className="cps-guide"/>}
      </span>
    </button>
  );
};

// ---- 1枚(裏と表)。on で返る ----
const CardPackFace = ({ db, c, on, back }) => {
  const f = cpsCardInfo(db, c.no);
  return (
    <span className="cps-flip" data-on={on ? '1' : '0'}>
      <span className="cps-side" data-back={back || 'normal'}>
        <img src={CARD_BACK_IMG()} alt="" draggable={false}/>
        {c.slot === 'mon' && <i className="cps-mon">★</i>}
        {back && back !== 'normal' && !on && <i className="cps-gl"/>}
      </span>
      <span className="cps-side front" data-rar={c.rarity}>
        <CardShine kind={cardShineOf(db, c.no)} className="h-full w-full rounded-[5px]"><img src={CARD_IMG(f.img)} alt={on ? f.name : ''} draggable={false}/></CardShine>
        {on && <i className="cps-gl"/>}
      </span>
    </span>
  );
};
const CardPackTag = ({ c }) => (c.point > 0 ? <i className="cps-tag point">+{c.point}</i> : c.fresh === undefined || c.fresh ? <i className="cps-tag new">NEW</i> : null);

const CPS_FLY = 380, CPS_LEAVE = 340;
const CardPackOpenStone = ({ db, result, onDone }) => {
  const pack = cardPackOf(result.packId) || CARD_PACKS[0];
  const total = result.packs.length;
  const [pi, setPi] = useState(0);
  const [phase, setPhase] = useState('bag'); // bag → cut → table → result
  const [flipped, setFlipped] = useState([]);
  const [spot, setSpot] = useState(null);    // { i, stage:'charge'|'open'|'leave' }
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const [fx] = useState(cardPackFxOn);
  const reduce = cpsReduce();
  const timers = useRef([]), rootRef = useRef(null), gridRef = useRef(null), spotRef = useRef(null), listRef = useRef(null);
  const flippedRef = useRef([]), autoRef = useRef(false), spotOn = useRef(false);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  const stopTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stopTimers, []);
  const press = useCardLongPress((no) => setDetail(no));
  const cards = result.packs[pi] || [];
  const last = pi >= total - 1;
  const allOpen = flipped.length >= cards.length;
  const best = cards.some((c) => c.rarity === 'alt') ? 'alt' : cards.some((c) => c.rarity === 'kira') ? 'kira' : 'normal';
  // 並べる所の大きさから、段と名前が必ず収まるカードの幅を決める
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => { const el = listRef.current; if (!el) return undefined; const on = () => setBox({ w: el.clientWidth, h: el.clientHeight }); on();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null; if (ro) ro.observe(el); return () => { if (ro) ro.disconnect(); }; }, []);
  const wide = box.w > box.h, cols = wide ? 4 : 3, rows = Math.ceil(cards.length / cols);
  const cardW = box.h ? Math.floor(Math.max(44, Math.min(wide ? 150 : 124, (box.w - 8 - 10 * (cols - 1)) / cols, ((box.h - 8) / rows - 24) * 5 / 7))) : 100;
  const bagW = box.h ? Math.floor(Math.min(box.w * 0.66, 268, (box.h - 56) / 1.631)) : 220;

  const toTable = () => { setPhase('table'); cpsSe('card'); };
  const onCut = () => { setPhase('cut'); cpsSe('packSlide'); if (fx) cardPackBuzz(best === 'normal' ? 20 : [30, 40, 30]); later(toTable, reduce ? 120 : fx ? 980 : 620); };
  // 山から1枚ずつ配る
  React.useLayoutEffect(() => {
    if (phase !== 'table' || reduce || !gridRef.current) return;
    const g = gridRef.current; const cx = g.offsetWidth / 2, cy = g.offsetHeight / 2;
    [...g.children].forEach((el, i) => { if (!el.animate) return;
      const dx = cx - (el.offsetLeft + el.offsetWidth / 2), dy = cy - (el.offsetTop + el.offsetHeight / 2);
      el.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${(i % 3 - 1) * 4}deg) scale(1.12)` }, { transform: `translate(${dx * 0.12}px,${dy * 0.12 - 10}px) rotate(${(i % 3 - 1) * -2}deg) scale(1.05)`, offset: 0.7 }, { transform: 'none' }], { duration: 400, delay: i * 52, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'backwards' }); });
  }, [phase, pi]);
  const markFlipped = (i) => { if (!flippedRef.current.includes(i)) flippedRef.current = [...flippedRef.current, i]; setFlipped(flippedRef.current); };
  const chargeMs = (c) => (!fx || reduce ? 160 : c.rarity === 'alt' ? 1250 : 700);
  const holdMs = (c) => (c.rarity === 'alt' ? (fx ? 2100 : 1300) : (fx ? 1450 : 1000));
  const closeSpot = (i) => {
    setSpot((s) => (s && s.i === i && s.stage !== 'leave' ? { ...s, stage: 'leave' } : s));
    later(() => { markFlipped(i); setSpot(null); spotOn.current = false; if (autoRef.current) later(autoStep, 90); }, reduce ? 60 : CPS_LEAVE);
  };
  const openRare = (i) => {
    const c = cards[i]; spotOn.current = true; setSpot({ i, stage: 'charge' }); cpsSe('card');
    const at = (reduce ? 60 : CPS_FLY) + chargeMs(c);
    if (fx) { [0, 1, 2].slice(0, c.rarity === 'alt' ? 3 : 2).forEach((k) => later(() => { cpsSe('packCharge', k); cardPackBuzz(12 + k * 12); }, CPS_FLY * 0.6 + k * 390)); }
    later(() => { setSpot({ i, stage: 'open' }); cpsSe('crit'); cpsSe(c.rarity === 'alt' ? 'fusion' : 'levelUp'); if (fx) cardPackBuzz(c.rarity === 'alt' ? [60, 40, 120] : [50, 30, 50]); }, at);
    later(() => closeSpot(i), at + 520 + holdMs(c));
  };
  const flip = (i) => {
    if (phase !== 'table' || spotOn.current || flippedRef.current.includes(i)) return false;
    if (cards[i].rarity === 'normal') { cpsSe('card'); markFlipped(i); } else openRare(i);
    return true;
  };
  const autoStep = () => {
    const i = cards.findIndex((_, k) => !flippedRef.current.includes(k));
    if (i < 0) { autoRef.current = false; setAuto(false); return; }
    if (flip(i) && cards[i].rarity === 'normal') later(autoStep, 170);
  };
  const flipAll = () => { if (autoRef.current) return; autoRef.current = true; setAuto(true); if (!spotOn.current) autoStep(); };
  const showResult = () => { stopTimers(); autoRef.current = false; spotOn.current = false; setAuto(false); setSpot(null); setPhase('result'); cpsSe('levelUp'); };
  const next = () => { stopTimers(); cpsSe('tap'); flippedRef.current = []; autoRef.current = false; spotOn.current = false; setAuto(false); setSpot(null); setFlipped([]); setPi((x) => x + 1); setPhase('bag'); };
  useEffect(() => { if (phase === 'table' && last && allOpen && !spot) { const t = setTimeout(showResult, reduce ? 300 : 750); return () => clearTimeout(t); } return undefined; }, [phase, last, allOpen, spot]);

  // 真ん中へ飛ぶ・並びへ戻る(縦横ボタンで画面を回している間は、その場で出す)
  React.useLayoutEffect(() => {
    const el = spotRef.current; if (!spot || !el || !el.animate || reduce || document.querySelector('[data-mh-view-rotation="true"]')) return;
    const from = gridRef.current && gridRef.current.children[spot.i] && gridRef.current.children[spot.i].querySelector('.cps-card'); if (!from) return;
    const a = from.getBoundingClientRect(), p = el.parentElement.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    const home = `translate(${a.left + a.width / 2 - (p.left + p.width / 2)}px,${a.top + a.height / 2 - (p.top + p.height / 2)}px) scale(${a.width / w},${a.height / h})`;
    if (spot.stage === 'charge') el.animate([{ transform: home }, { transform: 'translateY(-14px) scale(1.04)', offset: 0.75 }, { transform: 'none' }], { duration: CPS_FLY, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    if (spot.stage === 'leave') el.animate([{ transform: 'none' }, { transform: home }], { duration: CPS_LEAVE, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
  }, [spot && spot.i, spot && spot.stage]);

  const spotC = spot ? cards[spot.i] : null;
  return (
    <div ref={rootRef} data-mh-screen data-card-pack-open data-card-pack-look="stone" data-card-pack-phase={phase} data-card-pack-fx={fx ? 'on' : 'off'} className={`${SCREEN_SHELL_CLASS} cps`}>
      <style>{CARD_PACK_STONE_CSS}</style>
      <ScreenHead title={pack.name} note={phase === 'result' ? '' : total > 1 ? `${pi + 1} / ${total}パック` : ''}/>
      <div ref={listRef} className="cps-main">
        {(phase === 'bag' || phase === 'cut') && (
          <div key={pi} className="cps-altar" style={{ '--bh': `${Math.round(bagW * 1.631)}px` }} data-best={phase === 'cut' ? best : 'normal'}>
            <CardPackSeal tone={phase === 'cut' ? best : 'normal'} lit={phase === 'cut'} ms={600}/>
            <CardPackBag pack={pack} width={bagW} best={best} cutting={phase === 'cut'} onCutStart={() => cpsSe('packCut')} onCut={onCut}/>
          </div>
        )}
        {phase === 'table' && (
          <div ref={gridRef} data-card-pack-grid className="cps-grid" style={{ '--cw': `${cardW}px`, width: cardW * cols + 10 * (cols - 1) }}>
            {cards.map((c, i) => {
              const on = flipped.includes(i), away = !!spot && spot.i === i;
              const back = c.rarity !== 'normal' && !(fx && cardPackSurprise(c, i, pi)) ? c.rarity : 'normal';
              return (
                <div key={i} className="cps-cell">
                  <button type="button" data-card-pack-card={i} data-card-pack-rarity={c.rarity} data-card-pack-flipped={on ? 1 : 0} className="cps-card" data-away={away ? '1' : undefined} {...(on ? press(c.no, () => setDetail(c.no)) : { onClick: () => flip(i) })}>
                    <CardPackFace db={db} c={c} on={on} back={back}/>
                    {on && <CardPackTag c={c}/>}
                  </button>
                  <CardNameFit name={on ? cpsCardInfo(db, c.no).name : '\u00a0'} className="cps-name"/>
                </div>
              );
            })}
          </div>
        )}
        {phase === 'result' && <CardPackResult db={db} result={result} pack={pack} press={press} onDetail={setDetail} box={box}/>}
      </div>
      {spot && spotC && (
        <button type="button" data-card-pack-spot={spotC.rarity} data-stage={spot.stage} aria-label="並びへ戻す" className="cps-spot" onClick={() => { if (spot.stage === 'open') { stopTimers(); closeSpot(spot.i); } }}>
          <span className="cps-spot-in">
            {spotC.rarity === 'alt' && <i className="cps-rays"/>}
            <CardPackSeal tone={spotC.rarity} lit ms={chargeMs(spotC)} className={spot.stage === 'open' ? 'burst' : ''}/>
            {spot.stage === 'open' && <i className="cps-ring" data-tone={spotC.rarity}/>}
            <span ref={spotRef} className="cps-spot-card" data-tone={spotC.rarity}><CardPackFace db={db} c={spotC} on={spot.stage !== 'charge'} back={spotC.rarity}/></span>
          </span>
          {spot.stage === 'open' && <span className="cps-label" data-card-pack-label={spotC.rarity} data-tone={spotC.rarity}><b>{CARD_RARITY_LABEL[spotC.rarity]}</b><small>{cpsCardInfo(db, spotC.no).name}</small></span>}
          {spot.stage === 'open' && fx && <CardPackDust tone={spotC.rarity} fall={spotC.rarity === 'alt'}/>}
        </button>
      )}
      <div className={SCREEN_FOOTER_CLASS}>
        {phase === 'result' ? <PlateButton wide data-card-pack-done onClick={() => { cpsSe('tap'); onDone(); }}>{result.doneLabel || (result.demo ? 'トップへ戻る' : 'マーケットへ戻る')}</PlateButton>
          : <div className="cps-foot">
            <PlateButton thin data-card-pack-skip onClick={showResult}>{total > 1 && !last ? '結果までとばす' : 'とばす'}</PlateButton>
            {phase === 'table' && (allOpen && !last ? <PlateButton data-card-pack-next onClick={next}>次のパック ▶</PlateButton> : <PlateButton data-card-pack-flip-all disabled={auto || allOpen} onClick={flipAll}>全部めくる</PlateButton>)}
          </div>}
      </div>
      {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>}
    </div>
  );
};

// ---- 結果。買ったパック全部のカードを1枚に: いちばん良い物を大きく、NEW、ほかの順 ----
const cardPackResultRows = (packs) => {
  const at = {}; const rows = [];
  packs.flat().forEach((c, i) => { const r = at[c.no]; if (r) { r.count += 1; r.point += c.point || 0; r.fresh = r.fresh || c.fresh === true; } else { at[c.no] = { ...c, count: 1, point: c.point || 0, fresh: c.fresh === undefined || c.fresh, i }; rows.push(at[c.no]); } });
  const rank = (r) => (CARD_RARITY_ORDER[r.rarity] || 0) * 100 + (r.slot === 'mon' ? 20 : 0) + (r.fresh ? 10 : 0);
  return rows.sort((a, b) => rank(b) - rank(a) || a.i - b.i);
};
const CardPackResult = ({ db, result, pack, press, onDetail, box }) => {
  const rows = React.useMemo(() => cardPackResultRows(result.packs), [result]);
  const rare = rows.filter((r) => r.rarity !== 'normal');
  const heroes = rare.length ? rare.slice(0, 3) : rows.slice(0, 1);
  const rest = rows.filter((r) => !heroes.includes(r));
  const wide = box.w > box.h, cols = wide ? 5 : rest.length > 12 ? 5 : 4;
  const fresh = rows.filter((r) => r.fresh).length;
  // 1段目から順に、真ん中(いちばん良い物)・左・右
  const order = heroes.length === 3 ? [heroes[1], heroes[0], heroes[2]] : heroes;
  const tile = (r, k, hero) => (
    <button key={r.no} type="button" data-card-pack-result={r.no} className={hero ? 'cps-hero' : 'cps-mini'} data-main={hero && r === heroes[0] ? '1' : undefined} data-tone={r.rarity} style={{ '--i': k }} {...press(r.no, () => onDetail(r.no))}>
      <span className="cps-art"><CardShine kind={cardShineOf(db, r.no)} className="h-full w-full rounded-[5px]"><img src={CARD_IMG(cpsCardInfo(db, r.no).img)} alt={cpsCardInfo(db, r.no).name} draggable={false}/></CardShine>
        {r.fresh && <i className="cps-tag new">NEW</i>}{r.count > 1 && <i className="cps-count">×{r.count}</i>}</span>
      <CardNameFit name={cpsCardInfo(db, r.no).name} className="cps-name"/>
    </button>
  );
  return (
    <div data-card-pack-result-view className="cps-result" data-wide={wide ? '1' : undefined}>
      <div className="cps-heroes" data-n={heroes.length}><CardPackSeal tone={heroes[0] ? heroes[0].rarity : 'normal'} lit ms={700}/>{order.map((r) => tile(r, heroes.indexOf(r), true))}</div>
      <div className="cps-sum" data-card-pack-summary>
        <span><small>NEW</small><b>{fresh}</b></span>
        <span><small>ビートP</small><b>+{result.dupPoint}</b></span>
        {result.gacha && <span data-card-pack-gacha><small>ガチャP</small><b>+{result.gacha.add}</b></span>}
      </div>
      <div className="cps-rest" style={{ '--c': cols }}>{rest.map((r, k) => tile(r, k + heroes.length, false))}</div>
      <div className="cps-note">
        {result.gacha && <p style={JA_WRAP_STYLE}>{jaWrap(`ガチャP いま${result.gacha.now}・カタログの次の1冊まで あと${CARD_CATALOG_COST - cardGachaProgress(result.gacha.now)}`)}</p>}
        {result.dupPoint > 0 && <p style={JA_WRAP_STYLE}>{jaWrap('持てる数をこえたカードは、ビートPになりました')}</p>}
      </div>
    </div>
  );
};

// ==================== 売り場: 石の棚から袋を1つ選ぶ → 手前の台に大きく出る ====================
let cardPackShopPick = null; // 開けて戻ったときも、選んでいた弾のまま(この会話の間だけ。保存はしない)
const CardShopPacksStone = ({ db, point, busy, collection = null, onBuyPack }) => {
  const [id, setId] = useState(() => (cardPackOf(cardPackShopPick) ? cardPackShopPick : CARD_PACKS[0].id));
  const [sheet, setSheet] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [tickets, setTickets] = useState(0);
  const buying = useRef(false);
  useEffect(() => { if (typeof cardTacticsLoad === 'function') void cardTacticsLoad().then((d) => setTickets(d.tactics.tickets)).catch(() => {}); }, []);
  const progress = React.useMemo(() => collection && Object.fromEntries(CARD_PACKS.map((p) => [p.id, cardPackProgress(db, p, collection)])), [db, collection]);
  const species = React.useMemo(() => Object.fromEntries(CARD_PACKS.map((p) => [p.id, cardPackSpeciesLabel(db, p)])), [db]);
  const pack = cardPackOf(id), pg = progress && progress[id], done = (g) => !!g && g.tech === 0 && g.mon === 0;
  const pick = (next) => { if (next === id) return; cpsSe('tap'); cardPackShopPick = next; setId(next); };
  const buy = async () => { if (buying.current || !confirm) return; buying.current = true; const c = confirm; setConfirm(null); try { await onBuyPack(c.pack.id, c.count, c.ticket ? 'ticket' : 'point'); } finally { buying.current = false; } };
  const cost = confirm && !confirm.ticket ? cardPackPrice(confirm.pack, confirm.count) : 0;
  return (
    <div data-card-shop-packs data-card-shop-look="stone" className="cps-shop">
      <style>{CARD_PACK_STONE_CSS}</style>
      <section data-card-shop-pack={id} className="cps-stand">
        <div className="cps-stand-bag"><CardPackSeal/><img key={id} src={CARD_PACK_ART_IMGS[id].full} alt={pack.name} draggable={false}/><i/></div>
        <div className="cps-stand-info">
          <b>{pack.name}</b>
          <span data-card-shop-pack-species className="sp" style={JA_WRAP_STYLE}>{species[id]}</span>
          <span className="in" style={JA_WRAP_STYLE}>{jaWrap(`${pack.tech + pack.mon}枚入り(技など${pack.tech}枚・モンスター${pack.mon}枚)`)}</span>
          <div className="left" data-card-shop-pack-left={pg ? `${pg.tech}-${pg.mon}` : undefined} data-done={done(pg) ? '1' : undefined}>
            {done(pg) ? <strong>コンプ済み</strong> : <><span><small>技カード あと</small><strong>{pg ? pg.tech : '—'}</strong></span><span><small>モンスター あと</small><strong>{pg ? pg.mon : '—'}</strong></span></>}
          </div>
          <div className="chips"><ChipButton data-card-shop-contents={id} onClick={() => setSheet('contents')}>中身を見る</ChipButton><ChipButton data-card-shop-rates={id} onClick={() => setSheet('rates')}>提供割合</ChipButton></div>
        </div>
      </section>
      <div className="cps-buy">
        <PlateButton thin data-card-shop-buy={`${id}-1`} disabled={busy || point < pack.price} onClick={() => setConfirm({ pack, count: 1 })}><span className="cps-price"><small>1パック</small>{pack.price.toLocaleString()}</span></PlateButton>
        <PlateButton data-card-shop-buy={`${id}-${pack.bundle.n}`} disabled={busy || point < pack.bundle.price} onClick={() => setConfirm({ pack, count: pack.bundle.n })}><span className="cps-price"><small>{pack.bundle.n}パック</small>{pack.bundle.price.toLocaleString()}</span><em>{(pack.price * pack.bundle.n - pack.bundle.price).toLocaleString()}おトク</em></PlateButton>
        {tickets > 0 && <PlateButton thin wide className="ticket" data-card-shop-ticket={id} disabled={busy} onClick={() => setConfirm({ pack, count: 1, ticket: true })}>{`カードパック券で1パック(残り${tickets}枚)`}</PlateButton>}
      </div>
      <div className="cps-shelf" role="tablist" aria-label="パックの棚">
        {CARD_PACKS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === id} aria-label={p.name} data-card-shop-pick={p.id} onClick={() => pick(p.id)}>
            <img src={CARD_PACK_ART_IMGS[p.id].thumb} alt="" draggable={false}/><span>第{p.no}弾{progress && done(progress[p.id]) ? <i>済</i> : null}</span>
          </button>
        ))}
      </div>
      {sheet === 'contents' && <CardPackContents db={db} pack={pack} collection={collection} onClose={() => setSheet(null)}/>}
      {sheet === 'rates' && <CardPackRateSheet db={db} pack={pack} collection={collection} onClose={() => setSheet(null)}/>}
      {confirm && cardShopPortal(
        <div data-card-pack-confirm role="dialog" aria-modal="true" aria-label={`${confirm.pack.name}を買う`} className="cps-confirm" onClick={() => setConfirm(null)} style={{ zIndex: MODAL_Z.dialog }}>
          <div onClick={(e) => e.stopPropagation()}>
            <h3>{confirm.pack.name}を{confirm.count}つ{confirm.ticket ? '開けますか？' : '買いますか？'}</h3>
            <div className="bags" data-n={confirm.count}>{Array.from({ length: confirm.count }, (_, i) => <img key={i} src={CARD_PACK_ART_IMGS[confirm.pack.id].full} alt="" draggable={false} style={{ '--k': i - (confirm.count - 1) / 2, '--i': i }}/>)}</div>
            <dl>{confirm.ticket ? <><div><dt>カードパック券</dt><dd>{tickets}枚</dd></div><div><dt>使ったあと</dt><dd>{tickets - 1}枚</dd></div></>
              : <><div><dt>いまのビートP</dt><dd>{point.toLocaleString()}</dd></div><div className="use"><dt>使う</dt><dd>−{cost.toLocaleString()}</dd></div><div className="after"><dt>残り</dt><dd>{(point - cost).toLocaleString()}</dd></div></>}</dl>
            <div className="acts"><PlateButton thin onClick={() => { cpsSe('tap'); setConfirm(null); }}>キャンセル</PlateButton><PlateButton data-card-pack-confirm-ok disabled={busy} onClick={buy}>{confirm.ticket ? '券で開ける' : '買って開ける'}</PlateButton></div>
          </div>
        </div>)}
    </div>
  );
};

// 色: カードの場所だけ、石を藍にする(カードの裏の空の青と、袋の赤や金がいちばん映える)。金の縁・厚み・彫りは 42-refresh-stone.jsx と同じ
const CPS_GOLD = 'linear-gradient(160deg,#fff3c0,#e0ad45 22%,#8a5a18 48%,#f4d27c 62%,#a36f22 82%,#ffe9a8) border-box';
const cpsStone = (color, x = 0, y = 0, rim = CPS_GOLD) => `linear-gradient(180deg,#ffffff30,#fff0 24%,#0000 58%,#00000061) padding-box,var(--rf-st,none) ${x}px ${y}px/300px padding-box,linear-gradient(${color},${color}) padding-box,${rim}`;
const CARD_PACK_STONE_CSS = `
.mh-screen-shell.cps.cps{background:radial-gradient(90% 44% at 50% 40%,#4b77a266,#0000 72%),linear-gradient(#0b1522a6,#070d17d9),var(--rf-st,none) 0 0/300px,#1a2c42!important}
html[data-mh-refresh] .mh-screen-shell.cps.cps>.mh-screen-head.mh-screen-head{background:${cpsStone('#28425f', 40, 10, '#0000')}}
.cps-main{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.cps button{-webkit-tap-highlight-color:transparent}
.cps-foot{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;align-items:center}.cps-foot>.mhg-plate:only-child{justify-self:center;width:60%}
/* 紋 */
.cps-seal{position:absolute;left:50%;top:50%;width:var(--seal,340px);height:var(--seal,340px);margin:calc(var(--seal,340px)/-2) 0 0 calc(var(--seal,340px)/-2);border-radius:50%;pointer-events:none;background:radial-gradient(circle,#0000 58%,#0006 70%),linear-gradient(150deg,#ffffff26,#0000 45%,#0007),var(--rf-st,none) 60px 40px/300px,#3b5672;box-shadow:0 0 0 3px #d9a840,0 0 0 4.5px #0a0f16,0 0 0 9px #57708a,0 0 0 10.5px #0a0f16,0 14px 22px 6px #0009}
.cps-seal svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke-width:2.2;stroke-linejoin:round}
.cps-seal .lo g{stroke:#050a12;stroke-opacity:.72}.cps-seal .hi g{stroke:#fff;stroke-opacity:.24}
.cps-seal .glow g>*{stroke-dasharray:100;stroke-dashoffset:100;animation:cpsDraw var(--ms) cubic-bezier(.4,0,.3,1) var(--d,0ms) forwards}
.cps-seal .glow{stroke-width:2.6}.cps-seal[data-tone="normal"] .glow{opacity:.75}
.cps-seal::after{content:"";position:absolute;inset:0;border-radius:50%;opacity:0;background:radial-gradient(circle,#fff6d8b8,#ffc83d66 38%,#0000 68%)}
.cps-seal[data-tone="alt"]::after{background:radial-gradient(circle,#ffffffcc,#ff9fdf80 34%,#7cc4ff59 54%,#0000 70%)}
.cps-seal[data-lit="1"]:not([data-tone="normal"])::after{animation:cpsWarm .7s ease-out .3s forwards}.cps-seal.burst::after{animation:none;opacity:1}
@keyframes cpsDraw{to{stroke-dashoffset:0}}@keyframes cpsWarm{to{opacity:.62}}
/* 袋 */
.cps-altar{position:relative;display:grid;place-items:center;width:100%;height:100%;perspective:900px}
.cps-bag{--rx:0deg;--ry:0deg;--sx:50;position:relative;z-index:1;display:block;padding:0;border:0;background:none;touch-action:none;user-select:none;-webkit-user-select:none}
.cps-bag-3d,.cps-bag-body,.cps-strip,.cps-strip-fly,.cps-strip-hold,.cps-foil{position:absolute;inset:0;display:block;width:100%;height:100%}
.cps-bag-3d{transform-style:flat;transform:rotateX(var(--rx)) rotateY(var(--ry));transition:transform .16s ease-out;will-change:transform}
.cps-altar::after{content:"";position:absolute;left:50%;top:calc(50% + var(--bh)/2 + 4px);width:62%;height:20px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,#000c,#0000)}
.cps-bag[data-cut="0"]:not([data-held]) .cps-bag-3d{animation:cpsSway 4.2s ease-in-out infinite}
.cps-bag[data-held] .cps-bag-3d{transform:rotateX(var(--rx)) rotateY(var(--ry)) scale(.985,1.006)}
@keyframes cpsSway{0%,100%{transform:rotateY(-7deg) rotateZ(-.7deg)}50%{transform:rotateY(7deg) rotateZ(.7deg) translateY(-5px)}}
.cps-bag img{pointer-events:none}.cps-bag-body>img{width:100%;height:100%;object-fit:fill}
/* 銀紙のしわと照り: 袋の形に切り抜いて重ねる。傾きに合わせて流れる */
.cps-foil{pointer-events:none;-webkit-mask-size:100% 100%;mask-size:100% 100%;background:var(--rf-st,none) 0 0/170px;opacity:.5;overflow:hidden}
.cps-foil::before{content:"";position:absolute;top:0;bottom:0;left:-30%;width:62%;background:linear-gradient(102deg,#fff0 20%,#ffffff73 44%,#ffffffcc 50%,#ffffff59 56%,#fff0 80%);transform:translateX(calc((100 - var(--sx))*1.6%));transition:transform .16s ease-out;will-change:transform}
.cps-bag[data-cut="0"]:not([data-held]) .cps-foil::before{animation:cpsSheen 4.2s ease-in-out infinite}
@keyframes cpsSheen{0%,100%{transform:translateX(-70%)}50%{transform:translateX(200%)}}
.cps-strip{pointer-events:none}
.cps-strip-fly{pointer-events:none;animation:cpsStrip .62s cubic-bezier(.25,.6,.5,1) forwards;transform-origin:70% 5%}
@keyframes cpsStrip{35%{transform:translate(26%,-16%) rotate(38deg)}100%{transform:translate(74%,34%) rotate(170deg);opacity:0}}
.cps-tip{position:absolute;top:${CPS_CUT_Y}%;width:10px;height:10px;margin:-5px;border-radius:50%;opacity:0;background:#fff;box-shadow:0 0 10px 4px #ffe08a}
.cps-tip::before{content:"";position:absolute;right:5px;top:4px;height:2px;width:var(--w,0);background:linear-gradient(90deg,#fff0,#fff)}
.cps-guide{position:absolute;left:5%;right:5%;top:${CPS_CUT_Y}%;height:2px;margin-top:-1px;background:repeating-linear-gradient(90deg,#fff 0 6px,#fff0 6px 12px);opacity:.85}
.cps-guide::after{content:"";position:absolute;top:-5px;left:0;width:12px;height:12px;border-radius:50%;background:radial-gradient(#fff 25%,#ffdf80 50%,#fff0 72%);}
.cps-guide{container-type:inline-size}.cps-guide::after{animation:cpsGuide 2.1s ease-in-out infinite}
@keyframes cpsGuide{0%{transform:translateX(-6px);opacity:0}15%{opacity:1}70%{transform:translateX(calc(100cqw - 6px));opacity:1}85%,100%{transform:translateX(calc(100cqw - 6px));opacity:0}}
.cps-mouth{position:absolute;left:3%;right:3%;bottom:${100 - CPS_CUT_Y - 1}%;height:62%;transform-origin:50% 100%;background:radial-gradient(50% 100% at 50% 100%,#fff7e0,#ffe9b880 38%,#0000 78%);animation:cpsMouth .95s ease-out both}
.cps-bag[data-best="kira"] .cps-mouth{background:radial-gradient(56% 100% at 50% 100%,#fff6d2,#ffc83dcc 36%,#0000 82%)}
.cps-bag[data-best="alt"] .cps-mouth{background:radial-gradient(30% 60% at 50% 100%,#fff,#fff0),linear-gradient(90deg,${CPS_PRISM.join(',')});-webkit-mask:radial-gradient(60% 100% at 50% 100%,#000 26%,#0000 84%);mask:radial-gradient(60% 100% at 50% 100%,#000 26%,#0000 84%)}
@keyframes cpsMouth{0%{transform:scaleY(.1);opacity:0}22%{transform:scaleY(1);opacity:1}62%{opacity:.9}100%{transform:scaleY(1.06);opacity:0}}
.cps-stack{position:absolute;left:9%;top:10%;width:82%;aspect-ratio:5/7;animation:cpsRise .9s cubic-bezier(.3,.7,.25,1) .1s both}
.cps-stack img{position:absolute;inset:0;width:100%;height:100%;border-radius:6px;box-shadow:0 1px 2px #0009}
@keyframes cpsRise{0%{transform:none}45%{transform:translateY(-34%)}60%{transform:translateY(-34%)}100%{transform:translateY(10%) scale(.72)}}
.cps-bag[data-cut="1"] .cps-bag-body{animation:cpsDrop .5s cubic-bezier(.55,0,.8,.5) .46s forwards}
@keyframes cpsDrop{0%{transform:none}18%{transform:translateY(-2%)}100%{transform:translateY(115%) rotate(7deg);opacity:0}}
/* 並び */
.cps-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 10px;align-content:center}
.cps-cell{width:var(--cw)}
.cps-card{position:relative;display:block;width:100%;aspect-ratio:5/7;padding:0;border:0;background:none;perspective:700px;transition:transform .12s}
.cps-card[data-card-pack-flipped="0"]:active{transform:translateY(-5px) scale(1.05)}.cps-card[data-away]{visibility:hidden}
.cps-name.cps-name{margin-top:3px;color:#fff6dc;font-weight:900;line-height:1.25;text-align:center;text-shadow:0 1px 2px #000,0 0 3px #000}
.cps-flip{position:absolute;inset:0;display:block;transform-style:preserve-3d;transition:transform .46s cubic-bezier(.45,-.25,.35,1.08)}
.cps-flip[data-on="1"]{transform:rotateY(180deg)}
.cps-side{position:absolute;inset:0;border-radius:6px;box-shadow:0 3px 4px #0009;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.cps-side>img{position:absolute;inset:0;width:100%;height:100%;border-radius:6px;object-fit:cover}.cps-side img{width:100%;height:100%;border-radius:6px}
.cps-side.front{transform:rotateY(180deg)}
.cps-gl{position:absolute;inset:0;overflow:hidden;border-radius:6px;pointer-events:none}
.cps-gl::after{content:"";position:absolute;top:0;bottom:0;left:-20%;width:140%;opacity:0;pointer-events:none;background:linear-gradient(110deg,#fff0 40%,#ffffffa6 50%,#fff0 60%);transform:translateX(-90%)}
.cps-flip[data-on="1"] .front>.cps-gl::after{animation:cpsGlint .7s ease-out .26s both}
@keyframes cpsGlint{0%{opacity:1;transform:translateX(-90%)}100%{opacity:1;transform:translateX(90%)}}
.cps-side[data-back="kira"]{box-shadow:0 0 0 2.5px #ffd34d,0 0 11px 3px #ffb72ecc}
.cps-side[data-back="alt"]::before{content:"";position:absolute;inset:-3.5px;border-radius:9px;background:linear-gradient(130deg,${CPS_PRISM.join(',')},#ff8a8a);box-shadow:0 0 12px 3px #ff9fdfb3}
.cps-side:is([data-back="kira"],[data-back="alt"])>.cps-gl::after{opacity:1;animation:cpsBack 2.2s ease-in-out infinite}
@keyframes cpsBack{0%,20%{transform:translateX(-90%)}75%,100%{transform:translateX(90%)}}
.cps-side.front[data-rar="kira"]{box-shadow:0 0 0 2.5px #ffd34d,0 0 9px 2px #ffb72ea6}
.cps-side.front[data-rar="alt"]::before{content:"";position:absolute;inset:-3.5px;border-radius:9px;background:linear-gradient(130deg,${CPS_PRISM.join(',')},#ff8a8a)}
.cps-mon{position:absolute;left:50%;bottom:7%;display:grid;place-items:center;width:28%;aspect-ratio:1;margin-left:-14%;border-radius:50%;font-style:normal;font-weight:900;font-size:calc(var(--cw,90px)*.14);line-height:1;color:#ffe9a0;background:#0b1220d9;box-shadow:0 0 0 1.5px #e0ad45}
.cps-tag{position:absolute;right:3px;top:3px;z-index:2;padding:2px 5px;border-radius:5px;font-size:10px;line-height:1.1;font-style:normal;font-weight:900;box-shadow:0 1px 2px #0009;animation:cpsStamp .24s ease-out .4s both}
.cps-tag.new{color:#fff;background:#d23b2f;box-shadow:0 0 0 1px #fff,0 1px 3px #000}.cps-tag.point{color:#ffe08a;background:#0b1220eb;box-shadow:0 0 0 1px #e0ad45}
@keyframes cpsStamp{0%{transform:scale(1.9);opacity:0}100%{transform:none;opacity:1}}
/* 真ん中の見せ場 */
.cps-spot{position:fixed;inset:0;z-index:72;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:0;border:0;overflow:hidden;background:#050a12e0;animation:cpsIn .24s ease-out;--w:min(56vw,236px,calc((var(--mh-vh) - 230px)*5/7));--seal:calc(var(--w)*1.62)}
.cps-spot[data-card-pack-spot="alt"]{--w:min(62vw,262px,calc((var(--mh-vh) - 230px)*5/7))}
.cps-spot[data-stage="leave"]{background:#050a1200;transition:background .3s}.cps-spot[data-stage="leave"]>:not(.cps-spot-in),.cps-spot[data-stage="leave"] .cps-seal{opacity:0;transition:opacity .2s}
@keyframes cpsIn{from{background:#050a1200}}
.cps-spot-in{position:relative;display:block;width:var(--w);aspect-ratio:5/7;animation:none}
.cps-spot .cps-seal{animation:cpsSealIn .4s ease-out both}.cps-spot[data-stage="open"] .cps-seal{animation:cpsTurn 2.8s cubic-bezier(.1,.7,.3,1) forwards}
@keyframes cpsSealIn{from{opacity:0;transform:scale(.8) rotate(-24deg)}}@keyframes cpsTurn{to{transform:rotate(34deg)}}
.cps-spot-card{position:absolute;inset:0;display:block;perspective:1000px;--cw:200px}
.cps-spot-card .cps-side{box-shadow:0 10px 16px #000c}
.cps-spot-card .cps-flip{transition-duration:.52s}
.cps-spot[data-stage="charge"] .cps-spot-card>.cps-flip{animation:cpsHover 1.1s ease-in-out .38s infinite alternate}
@keyframes cpsHover{to{transform:translateY(-7px) rotateY(9deg)}}
.cps-spot[data-stage="open"] .front>.cps-gl::after{animation-duration:1s}
.cps-spot-card[data-tone="alt"] .front>.cps-gl::after{background:linear-gradient(112deg,#fff0 24%,#ff8a8a73 34%,#ffd75e73 42%,#7dec9b73 50%,#74bdff73 58%,#cf96ff73 66%,#fff0 76%)}
.cps-spot[data-stage="open"] .cps-spot-card[data-tone="alt"] .front>.cps-gl::after{animation:cpsGlint 1.5s ease-in-out .25s 2 both}
.cps-rays{position:absolute;left:50%;top:50%;width:150vmax;height:150vmax;margin:-75vmax;border-radius:50%;opacity:0;transform:scale(.4);background:repeating-conic-gradient(#ff8a8a 0 5deg,#0000 5deg 14.4deg,#ffd75e 14.4deg 19.4deg,#0000 19.4deg 28.8deg,#7dec9b 28.8deg 33.8deg,#0000 33.8deg 43.2deg,#74bdff 43.2deg 48.2deg,#0000 48.2deg 57.6deg,#cf96ff 57.6deg 62.6deg,#0000 62.6deg 72deg);-webkit-mask:radial-gradient(circle,#000 12%,#0000 52%);mask:radial-gradient(circle,#000 12%,#0000 52%);transition:opacity .5s ease-out,transform .7s cubic-bezier(.2,.7,.3,1)}
.cps-spot[data-stage="open"] .cps-rays{opacity:.5;transform:scale(1) rotate(12deg);transition-duration:.5s,2.6s}
.cps-ring{position:absolute;left:50%;top:50%;width:var(--seal);height:var(--seal);margin:calc(var(--seal)/-2);border-radius:50%;box-shadow:inset 0 0 0 5px #ffd34d;animation:cpsRing .75s cubic-bezier(.15,.7,.3,1) both}
.cps-ring[data-tone="alt"]{box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 9px #ff9fdf,inset 0 0 0 13px #74bdff}
@keyframes cpsRing{from{transform:scale(.55);opacity:1}to{transform:scale(1.75);opacity:0}}
.cps-label{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;min-width:178px;padding:7px 22px 9px;border:3px solid transparent;border-radius:12px;background:${cpsStone('#e2b048', 20, 70)};color:#2f1b02;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f;animation:cpsLabel .34s cubic-bezier(.2,.9,.3,1.25) .3s both}
.cps-label b{font-size:26px;line-height:1.15;letter-spacing:.06em;text-shadow:0 1px 0 #fff7}.cps-label small{font-size:13px;font-weight:900}
.cps-label[data-tone="alt"]{min-width:216px;color:#2a0b33;background:linear-gradient(180deg,#ffffff80,#fff0 40%,#0002) padding-box,linear-gradient(100deg,${CPS_PRISM.join(',')}) padding-box,${CPS_GOLD}}
.cps-label[data-tone="alt"] b{font-size:34px}
@keyframes cpsLabel{from{transform:translateY(16px) scale(.7);opacity:0}}
.cps-dust{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
/* 結果 */
.cps-result{align-self:stretch;display:flex;flex-direction:column;gap:10px;width:100%;overflow-y:auto;overflow-x:hidden;padding:0 2px 8px}
.cps-heroes{position:relative;flex:none;display:flex;align-items:flex-end;justify-content:center;gap:10px;padding:16px 0 8px;isolation:isolate}
.cps-heroes>.cps-seal{--seal:252px;z-index:-1;top:50%}
.cps-hero,.cps-mini{position:relative;min-width:0;padding:0;border:0;background:none;animation:cpsPop .42s cubic-bezier(.2,.8,.3,1.2) calc(var(--i)*42ms) both}
.cps-hero{width:27%;max-width:112px}.cps-hero[data-main]{width:41%;max-width:166px}
@keyframes cpsPop{from{transform:translateY(26px) scale(.7);opacity:0}}
.cps-art{position:relative;display:block;width:100%;aspect-ratio:5/7;border-radius:6px;overflow:hidden;box-shadow:0 3px 4px #0009}.cps-art img{width:100%;height:100%;border-radius:5px;object-fit:cover}
.cps-art::after{content:"";position:absolute;top:0;bottom:0;left:-20%;width:140%;opacity:1;pointer-events:none;background:linear-gradient(110deg,#fff0 40%,#ffffffa6 50%,#fff0 60%);transform:translateX(-90%);animation:cpsWave .8s ease-out calc(620ms + var(--i)*48ms) both}
@keyframes cpsWave{to{transform:translateX(90%)}}
:is(.cps-hero,.cps-mini)[data-tone="kira"] .cps-art{box-shadow:0 0 0 3px #ffd34d}:is(.cps-hero,.cps-mini)[data-tone="alt"] .cps-art{background:linear-gradient(130deg,${CPS_PRISM.join(',')},#ff8a8a);padding:3.5px;margin:0}
.cps-result .cps-tag{animation:none}.cps-count{position:absolute;right:3px;bottom:3px;padding:1px 5px;border-radius:5px;font-size:11px;font-style:normal;font-weight:900;color:#fff;background:#0b1220eb}
.cps-sum{position:relative;z-index:1;flex:none;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border:2px solid transparent;border-radius:11px;background:linear-gradient(#0b1420,#142235) padding-box,${CPS_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0008}
.cps-sum>span{display:flex;flex-direction:column;align-items:center;padding:5px 2px;min-width:0}.cps-sum>span+span{border-left:1px solid #3a516b}
.cps-sum small{font-size:11px;font-weight:700;color:#c8d6e6;white-space:nowrap}.cps-sum b{font-size:20px;line-height:1.15;color:#ffd96a;font-variant-numeric:tabular-nums}
.cps-rest{display:grid;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:8px}
.cps-note{text-align:center;font-size:11px;font-weight:700;color:#c8d6e6}
.cps-result[data-wide]{display:grid;grid-template-columns:42% 1fr;grid-template-rows:auto auto 1fr;gap:8px 14px}.cps-result[data-wide]>.cps-rest{grid-column:2;grid-row:1/4;align-content:start}.cps-result[data-wide]>.cps-heroes>.cps-seal{--seal:210px}.cps-result[data-wide] .cps-hero[data-main]{max-width:124px}
/* 売り場 */
html[data-mh-refresh] [data-card-gacha]{border:2px solid transparent;border-radius:12px;background:linear-gradient(#0b1420,#142235) padding-box,${CPS_GOLD}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0008}
html[data-mh-refresh] [data-card-gacha-beatp]{color:#d5e0ec;border-color:#3a516b}html[data-mh-refresh] [data-card-gacha-beatp]>.font-mono{font-family:inherit;color:#ffd96a}
.cps-shop{display:flex;flex-direction:column;gap:12px;padding-bottom:12px}
.cps-stand{position:relative;display:flex;gap:12px;padding:12px;border:3px solid transparent;border-radius:16px;background:radial-gradient(150px 160px at 24% 48%,#ffe2a34d,#0000) padding-box,${cpsStone('#2c4663', 70, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 10px 12px #0008}
.cps-stand-bag{--seal:150px;position:relative;flex:none;width:128px;height:209px;margin:0 2px 4px;isolation:isolate}
.cps-stand-bag .cps-seal{z-index:-1}.cps-stand-bag>img{width:100%;height:100%;filter:drop-shadow(0 8px 6px #000a);animation:cpsPick .34s cubic-bezier(.2,.8,.3,1.2) both}
@keyframes cpsPick{from{transform:translateY(34px) scale(.62);opacity:.3}}
.cps-stand-bag>i{position:absolute;z-index:-1;left:4%;right:4%;bottom:-9px;height:16px;border-radius:50%;background:#000a}
.cps-stand-info{position:relative;z-index:1;display:flex;min-width:0;flex:1;flex-direction:column;gap:5px}
.cps-stand-info>b{font-size:20px;font-weight:900;line-height:1.25;color:#fff3cf;text-shadow:0 -1px 1px #000c,0 1px 0 #ffffff3d}
.cps-stand-info .sp{font-size:13px;font-weight:900;line-height:1.4;color:#ffe08a}.cps-stand-info .in{font-size:11px;font-weight:700;line-height:1.4;color:#d5e0ec}
.cps-stand-info .left{display:grid;grid-template-columns:1fr 1fr;margin-top:auto;padding:5px 2px;border-radius:9px;background:linear-gradient(#0b1420,#142235);box-shadow:inset 0 1px 3px #000,0 0 0 1px #4d6784;text-align:center}
.cps-stand-info .left>span{display:flex;flex-direction:column}.cps-stand-info .left small{font-size:10px;font-weight:700;color:#c8d6e6;white-space:nowrap}.cps-stand-info .left strong{font-size:20px;line-height:1.15;color:#ffd96a;font-variant-numeric:tabular-nums}
.cps-stand-info .left[data-done]{grid-template-columns:1fr}.cps-stand-info .left[data-done] strong{font-size:16px;color:#8ff0b4}
.cps-stand-info .chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cps-stand-info .chips>button{width:100%;justify-content:center;white-space:nowrap}
.cps-buy{display:grid;grid-template-columns:1fr 1.35fr;gap:10px;align-items:stretch}.cps-buy>.mhg-plate{width:100%;margin-inline:0}.cps-buy>.ticket{grid-column:1/3}
.cps-price{display:inline-flex;align-items:baseline;gap:6px;font-size:18px;font-weight:900;font-variant-numeric:tabular-nums}.cps-price small{font-size:12px}
.cps-buy em{margin-left:6px;padding:2px 6px;border-radius:6px;font-size:11px;font-style:normal;font-weight:900;color:#fff;background:#b5382b;text-shadow:none}
.cps-shelf{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 0;padding-top:2px}
.cps-shelf>button{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 0 0;border:0;background:radial-gradient(60% 64px at 50% 58px,#ffe2a338,#0000),linear-gradient(#060b12 0,#15243a 100%) 0 0/100% 108px no-repeat}
.cps-shelf>button::before{content:"";position:absolute;left:0;right:0;top:104px;height:13px;background:linear-gradient(#ffffff66,#fff0 3px,#0000 60%,#0007),var(--rf-st,none) 0 0/300px,#8294a8;box-shadow:0 5px 6px #000b}
.cps-shelf>button:nth-child(3n)::before{background-position:0 0,110px 60px,0 0}
.cps-shelf>button>img{position:relative;width:60px;height:98px;object-fit:contain;filter:drop-shadow(0 3px 2px #000c);transition:transform .16s}
.cps-shelf>button>span{position:relative;margin-top:16px;padding:2px 8px;border-radius:7px;font-size:12px;font-weight:900;color:#dbe5f0;display:flex;gap:4px;align-items:center}
.cps-shelf>button>span i{padding:0 4px;border-radius:4px;font-size:10px;font-style:normal;color:#06240f;background:#8ff0b4}
.cps-shelf>button[aria-selected="true"]>img{transform:translateY(-5px) scale(1.06)}
.cps-shelf>button[aria-selected="true"]>span{color:#1c1405;background:#ffd34d;box-shadow:0 0 0 1.5px #0a0d0c}
.cps-confirm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:#050a12e0}
.cps-confirm>div{width:100%;max-width:380px;border:3px solid transparent;border-radius:16px;overflow:hidden;background:linear-gradient(#142235f2,#0d1826f2) padding-box,var(--rf-st,none) 0 0/300px padding-box,linear-gradient(#22384f,#22384f) padding-box,${CPS_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 16px 30px #000c;animation:cpsLabel .24s ease-out both}
.cps-confirm h3{padding:12px 10px;text-align:center;font-size:16px;font-weight:900;color:#fff3cf;background:${cpsStone('#28425f', 40, 10, '#0000')};border-bottom:2px solid #e0ad45}
.cps-confirm .bags{position:relative;height:178px;margin-top:14px}
.cps-confirm .bags img{position:absolute;left:50%;top:4px;width:100px;height:163px;margin-left:-50px;filter:drop-shadow(0 5px 4px #000a);transform:translateX(calc(var(--k)*52px)) translateY(calc(var(--k)*var(--k)*4px)) rotate(calc(var(--k)*6deg));animation:cpsFan .36s cubic-bezier(.2,.8,.3,1.15) calc(var(--i)*36ms) both}
@keyframes cpsFan{from{transform:translateY(40px) scale(.7);opacity:0}}
.cps-confirm dl{margin:8px 16px 0;padding:8px 14px;border-radius:10px;background:linear-gradient(#0b1420,#142235);box-shadow:inset 0 1px 3px #000,0 0 0 1px #4d6784}
.cps-confirm dl>div{display:flex;justify-content:space-between;align-items:baseline;padding:2px 0;font-weight:900;font-size:13px;color:#d5e0ec;font-variant-numeric:tabular-nums}.cps-confirm dd{font-size:16px;color:#fff}.cps-confirm .use dd{color:#ff9d8f}.cps-confirm .after{margin-top:3px;padding-top:5px;border-top:1px solid #3a516b}.cps-confirm .after dd{font-size:20px;color:#ffd96a}
.cps-confirm .acts{display:grid;grid-template-columns:1fr 1.35fr;gap:10px;padding:14px 16px 12px}.cps-confirm .acts>.mhg-plate{width:100%;margin-inline:0}
@media(max-width:359px){.cps-stand-bag{--seal:112px;width:98px;height:160px}.cps-stand{padding:9px;gap:9px}.cps-stand-info>b{font-size:16px}.cps-stand-info .left small{font-size:10px;letter-spacing:-.06em}.cps-shelf>button>img{width:52px;height:85px;margin-top:13px}.cps-buy{grid-template-columns:1fr 1.5fr;gap:8px}.cps-price{font-size:15px;gap:4px}.cps-buy em{margin-left:2px;padding:2px 4px;font-size:10px}}
@media(max-height:600px) and (orientation:portrait){.cps-altar .cps-seal{--seal:250px}.cps-result .cps-hero[data-main]{max-width:118px}.cps-heroes>.cps-seal{--seal:210px}}
@media(max-height:600px) and (orientation:landscape){.cps-altar .cps-seal{--seal:min(250px,62vh)}.cps-bag{margin-top:6px}.cps-result[data-wide] .cps-hero[data-main]{max-width:92px}.cps-result[data-wide]>.cps-heroes{padding:6px 0 0}.cps-result[data-wide]>.cps-heroes>.cps-seal{--seal:150px}.cps-result[data-wide]>.cps-note{align-self:start}.cps-confirm>div{display:grid;max-width:640px;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto}.cps-confirm h3{grid-column:1/3}.cps-confirm .bags{grid-row:2/4;margin-top:12px;height:200px}.cps-confirm .bags img{left:46%}.cps-confirm dl{align-self:center;margin:8px 14px 0 0}.cps-confirm .acts{padding:10px 14px 10px 0}}
@media(prefers-reduced-motion:reduce){.cps *,.cps *::before,.cps *::after,.cps-shop *,.cps-confirm *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01s!important}.cps-guide::after{display:none}}
`;
