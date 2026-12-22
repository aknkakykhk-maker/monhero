// 画面: MFバトルカードの売り場(パック・スターター・戦術カード)と、パックを開ける画面の新しい見た目(全画面の一新と同じ印 homeRefreshOn()・いまは切。
//   2026-12-22 社長「バトルカードのパック買うやつとかも改良してね」→ 見本を見て「演出を強化したい」「藍色にする」)
// ・ここは見せるだけ。抽選・値段・保存は 60-app の buyCardPacks と 89-card-pack.jsx のまま(開ける画面に来た時点で、カードはもう保存が済んでいる)
// ・めくる前の光は、本当の中身の色だけ(ふつうの束を金や虹に見せない)。「格上げ」に見せる札は、今までと同じ cardPackSurprise で決める
// ・動かすのは位置・大きさ・濃さだけ(絵の塗り直しを毎コマ起こさない)。ずっと動き続ける物は、待っている袋のゆれと、光る裏の照りだけ
// ・画面いっぱいの白い光と、くり返す点滅は使わない。広がる光は1回だけ
// ・割れる石・かけら・光の輪は、もらう演出(44-reward-fx.jsx)と同じ形と動きを使う
const cardPackStoneOn = () => typeof homeRefreshOn === 'function' && homeRefreshOn();
const CPS_TONE = Object.freeze({ normal: '#ffe9b8', kira: '#ffc83d', alt: '#ff8fd8' });
const CPS_PRISM = Object.freeze(['#ff8a8a', '#ffd75e', '#7dec9b', '#74bdff', '#cf96ff']);
const cpsReduce = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
const cpsSe = (name, ...args) => { try { const f = Audio_.fgSe[name]; if (f) f(...args); } catch (e) { /* 鳴らなくても続ける */ } };
const cpsCardInfo = (db, no) => { const card = cardOf(db, no); const m = card ? null : cardMonsterOf(db, no); return { name: card ? card.name : m ? m.name : no, img: card ? card.img : m ? m.img : no }; };
const cpsNameOf = (db, c) => (c.tactic ? (cardTacticOf(c.no) || {}).name || '' : cpsCardInfo(db, c.no).name);
const cpsRareLabel = (c) => (c.tactic ? 'SR' : CARD_RARITY_LABEL[c.rarity]);

// ---- 円盤石の紋: 輪・刻み・八つの山。溝はいつも見え、光は外の輪 → 内の山の順に灯る(線の絵は止めたまま、濃さだけを変える) ----
const CPS_TICKS = Array.from({ length: 32 }, (_, i) => { const a = (i * 11.25 - 90) * Math.PI / 180, r0 = i % 4 ? 87 : 89, r1 = i % 4 ? 81 : 76; return `M${(100 + Math.cos(a) * r0).toFixed(1)} ${(100 + Math.sin(a) * r0).toFixed(1)}L${(100 + Math.cos(a) * r1).toFixed(1)} ${(100 + Math.sin(a) * r1).toFixed(1)}`; }).join('');
const CPS_FACE = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g fill="none" stroke="#ffd34d" stroke-width="2.6" stroke-linejoin="round"><circle cx="100" cy="100" r="92"/><path d="${CPS_TICKS}"/><circle cx="100" cy="100" r="73"/><path d="M100 30 149.5 149.5 30 100 149.5 50.5 100 170 50.5 50.5 170 100 50.5 149.5Z"/></g></svg>`)}") 50% 50%/100% no-repeat`;
const CPS_RING = <><circle cx="100" cy="100" r="93"/><path d={CPS_TICKS}/></>;
const CPS_STAR = <><circle cx="100" cy="100" r="73"/><path d="M100 30 149.5 149.5 30 100 149.5 50.5 100 170 50.5 50.5 170 100 50.5 149.5Z"/><circle cx="100" cy="100" r="35"/></>;
const CardPackSeal = ({ tone = 'normal', lit = false, ms = 0, quick = false, className = '' }) => {
  const uid = useRef(`cps${Math.random().toString(36).slice(2, 8)}`).current;
  const glow = (what, k) => <svg key={k} className="glow" viewBox="0 0 200 200" style={{ animationDelay: `${Math.round(ms * (k ? 0.45 : 0.05))}ms`, animationDuration: `${Math.max(1, Math.round(ms * 0.45))}ms` }}>
    {tone === 'alt' && <defs><linearGradient id={`${uid}${k}`} gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="190" y2="180">{CPS_PRISM.map((c, i) => <stop key={c} offset={i / 4} stopColor={c}/>)}</linearGradient></defs>}
    <g stroke={tone === 'alt' ? `url(#${uid}${k})` : CPS_TONE[tone]}>{what}</g></svg>;
  return (
    <div aria-hidden="true" className={`cps-seal ${className}`} data-tone={tone} data-lit={lit ? '1' : '0'}>
      <svg viewBox="0 0 200 200"><g className="hi" transform="translate(1 1.2)">{CPS_RING}{CPS_STAR}</g><g className="lo">{CPS_RING}{CPS_STAR}</g></svg>
      {lit && (quick ? glow(<>{CPS_RING}{CPS_STAR}</>, 0) : <>{glow(CPS_RING, 0)}{glow(CPS_STAR, 1)}</>)}
    </div>
  );
};

// ---- 飛ぶかけら(金箔・虹の紙吹雪)と、割れた石。形は決め打ちで、1回飛んだら消える ----
const cpsBits = (n, tone, far) => Array.from({ length: n }, (_, i) => {
  const a = (i * 137.5) % 360, r = 0.55 + ((i * 53) % 90) / 100, rad = a * Math.PI / 180;
  return <i key={i} className={i % 3 ? 'b' : 'b r'} style={{ '--c': tone === 'alt' ? [...CPS_PRISM, '#fff'][i % 6] : ['#ffd75e', '#fff0b8', '#e9a82e'][i % 3], '--x': `${(Math.cos(rad) * r * far).toFixed(0)}px`, '--y': `${(Math.sin(rad) * r * far * 1.15).toFixed(0)}px`, '--w': `${(i % 2 ? 1 : -1) * (260 + (i * 71) % 420)}deg`, '--z': `${6 + (i * 7) % 9}px`, '--t': `${(1.1 + ((i * 29) % 60) / 100).toFixed(2)}s`, '--d': `${((i * 13) % 9) / 100}s` }}/>;
});
const cpsRain = (n) => Array.from({ length: n }, (_, i) => <i key={i} className={i % 2 ? 'p' : 'p r'} style={{ '--c': [...CPS_PRISM, '#fff'][i % 6], left: `${(i * 61.8) % 100}%`, '--w': `${(i % 2 ? 1 : -1) * (400 + (i * 83) % 500)}deg`, '--sx': `${((i * 37) % 80) - 40}px`, '--z': `${7 + (i * 5) % 7}px`, '--t': `${(1.9 + ((i * 31) % 90) / 100).toFixed(2)}s`, '--d': `${(0.12 + ((i * 47) % 110) / 100).toFixed(2)}s` }}/>);
const cpsChips = (g) => Array.from({ length: 5 }, (_, i) => { const a = (g * 47 + i * 72) * Math.PI / 180; return <i key={i} style={{ '--p': REWARD_FX_ROCKS[(i + g) % REWARD_FX_ROCKS.length], '--z': `${[34, 22, 46, 28, 38][i]}px`, left: `${50 + Math.cos(a) * 22}%`, top: `${44 + Math.sin(a) * 13}%`, transform: `rotate(${i * 61}deg)` }}/>; });
const CardPackShatter = () => (
  <span aria-hidden="true" className="cps-shatter">
    {REWARD_FX_WEDGES.map((w, i) => <i key={i} className="wedge" style={{ '--p': w.p, '--x': w.x, '--y': w.y, '--w': w.w, '--t': w.t }}/>)}
    {Array.from({ length: 12 }, (_, i) => <i key={`r${i}`} className="rock" style={{ '--p': REWARD_FX_ROCKS[i % REWARD_FX_ROCKS.length], '--z': `${[14, 26, 18, 32, 12, 22][i % 6]}px`, '--a': `${i * 30 + (i % 3) * 7}deg`, '--f': 'calc(var(--seal)*-.2)', '--r': `calc(var(--seal)*-${(0.62 + ((i * 37) % 50) / 100).toFixed(2)})`, '--w': `${(i % 2 ? 1 : -1) * (160 + i * 11)}deg`, '--t': `${(0.9 + (i % 4) * 0.1).toFixed(1)}s` }}/>)}
  </span>
);

// ---- 袋(箱も同じ)。指で傾き、上のふちを左から右へなぞると、切れ目から光が漏れて切れていく(押すだけでも切れる) ----
const CPS_CUT_Y = 7.4;
const cpsZig = (x) => CPS_CUT_Y + (Math.round(x / 2.5) % 2 ? 0.42 : -0.42);
const cpsEdge = (from, to) => { const pts = [from]; for (let x = Math.ceil((from + 0.01) / 2.5) * 2.5; x < to; x += 2.5) pts.push(x); pts.push(to); return pts.map((x) => `${x.toFixed(2)}% ${cpsZig(x)}%`); };
const cpsBodyClip = `polygon(${cpsEdge(0, 100).join(',')},100% 100%,0 100%)`;
const CPS_NONE = 'polygon(0 0,0 0,0 0)';
// 切れて動くのは上のふちの帯だけ(高さ 9%)。袋の絵全体を毎コマ塗り直さないよう、帯の大きさの箱に入れて切り抜く
const CPS_STRIP_H = 9;
const cpsStripEdge = (a, b) => cpsEdge(a, b).map((q) => { const [x, y] = q.split(' '); return `${x} ${(parseFloat(y) / CPS_STRIP_H * 100).toFixed(1)}%`; });
const cpsStripClip = (a, b) => (b - a < 0.2 ? CPS_NONE : `polygon(${a}% 0,${b}% 0,${cpsStripEdge(a, b).reverse().join(',')})`);
const CPS_SCRAPS = Object.freeze([26, 68]);
const CPS_FAN = Object.freeze([-2, 2, -1, 1, 0]);
const CardPackBag = ({ pack, art, ratio = 1.631, width, best, onCutStart, onCut, cutting }) => {
  const root = useRef(null), veil = useRef(null), loose = useRef(null), held = useRef(null), body = useRef(null), tip = useRef(null), leak = useRef(null), scraps = useRef(null);
  const st = useRef({ p: 0, drag: null, raf: 0, busy: false, started: false });
  const img = pack && CARD_PACK_ART_IMGS[pack.id] ? CARD_PACK_ART_IMGS[pack.id].full : null;
  const picture = (alt) => (img ? <img src={img} alt={alt} draggable={false}/> : art);
  const paint = (p) => {
    st.current.p = p; const x = p * 100;
    if (body.current) body.current.style.clipPath = p > 0 ? cpsBodyClip : 'none';
    if (held.current) held.current.style.clipPath = p > 0 ? cpsStripClip(x, 100) : CPS_NONE;
    if (loose.current) { loose.current.style.clipPath = cpsStripClip(0, x); loose.current.style.transformOrigin = `${x}% ${(CPS_CUT_Y / CPS_STRIP_H * 100).toFixed(0)}%`; loose.current.style.transform = `rotate(${(p * 13).toFixed(2)}deg)`; }
    if (tip.current) { tip.current.style.transform = `translateX(${(p * width).toFixed(1)}px) scale(${(0.8 + p * 0.9).toFixed(2)})`; tip.current.style.opacity = p > 0.01 && p < 0.99 ? 1 : 0; }
    // 切った幅だけ光が漏れ、切るほど高く明るくなる
    if (leak.current) { leak.current.style.transform = `scale(${p.toFixed(3)},${(0.12 + p * p * 0.88).toFixed(3)})`; leak.current.style.opacity = Math.min(1, p * 1.5); }
    if (veil.current) veil.current.style.opacity = (p * 0.9).toFixed(2);
    if (scraps.current) CPS_SCRAPS.forEach((at, i) => { const el = scraps.current.children[i]; if (x >= at) el.setAttribute('data-on', '1'); else if (p === 0) el.removeAttribute('data-on'); });
  };
  const run = (to, ms, done) => {
    const s = st.current, from = s.p, t0 = performance.now(); cancelAnimationFrame(s.raf);
    if (cpsReduce()) { paint(to); if (done) done(); return; }
    const step = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k * k * (3 - 2 * k); paint(from + (to - from) * e); if (k < 1) s.raf = requestAnimationFrame(step); else if (done) done(); };
    s.raf = requestAnimationFrame(step);
  };
  const finish = () => { const s = st.current; if (s.busy) return; s.busy = true; if (!s.started) { s.started = true; onCutStart(); } run(1, 120 + 340 * (1 - s.p), onCut); };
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
  const scrapBg = img ? { backgroundImage: `url("${img}")` } : { background: 'linear-gradient(135deg,#fff,#b9c4d2)' };
  return (
    <button type="button" ref={root} data-card-pack-tear data-card-pack-art={pack ? pack.id : 'box'} aria-label="パックを開ける" className={`cps-bag${img ? '' : ' box'}`} data-cut={cutting ? '1' : '0'} data-best={best}
      style={{ width, height: Math.round(width * ratio) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={(e) => { if (e.detail === 0) finish(); }}>
      <i ref={veil} className="cps-veil"/>
      <span className="cps-bag-3d">
        <i className="cps-omen"/>
        {cutting && <span className="cps-column"/>}
        <span ref={leak} className="cps-leak"/>
        {cutting && <span className="cps-fan">{CPS_FAN.map((k) => <img key={k} src={CARD_BACK_IMG()} alt="" draggable={false} style={{ '--k': k }}/>)}</span>}
        <span ref={body} className="cps-bag-body">{picture(pack ? pack.name : '')}{img && <i className="cps-foil" style={{ WebkitMaskImage: `url("${img}")`, maskImage: `url("${img}")` }}/>}</span>
        <span ref={held} className="cps-strip" style={{ clipPath: CPS_NONE }}><span>{picture('')}</span></span>
        <span className={cutting ? 'cps-strip-fly' : 'cps-strip-hold'}><span ref={loose} className="cps-strip" style={{ clipPath: CPS_NONE }}><span>{picture('')}</span></span></span>
        <i ref={tip} className="cps-tip"/>
        <span ref={scraps} className="cps-scraps" aria-hidden="true">{CPS_SCRAPS.map((at) => <span key={at} style={{ left: `${at}%` }}>{[0, 1, 2, 3].map((i) => <i key={i} style={{ ...scrapBg, backgroundPosition: `${at + i * 7}% 2%`, left: [-26, 8, 30, -6][i], top: [-6, -30, 4, -52][i], transform: `rotate(${i * 67}deg) scale(${[1, 1.35, 0.85, 1.1][i]})` }}/>)}</span>)}</span>
        {!cutting && <i className="cps-guide"/>}
      </span>
      {cutting && <i className="cps-ring small" data-tone={best}/>}
      {cutting && <i className="cps-burst" data-tone={best}/>}
    </button>
  );
};

// ---- 1枚(裏と表)。on で返る。戦術カードは表が字のカード ----
const CardPackFront = ({ db, c, big = false }) => {
  if (c.tactic) return <CardTacticFront card={cardTacticOf(c.no) || { id: c.no, name: '', desc: '', r: 'N', cat: 'cond' }} big={big}/>;
  const f = cpsCardInfo(db, c.no);
  if (big) return <img src={CARD_IMG(f.img, 'l')} alt={f.name} draggable={false}/>;
  return <CardShine kind={cardShineOf(db, c.no)} className="h-full w-full rounded-[5px]"><img src={CARD_IMG(f.img)} alt={f.name} draggable={false}/></CardShine>;
};
const CardPackFace = ({ db, c, on, back, big = false }) => (
  <span className="cps-flip" data-on={on ? '1' : '0'}>
    <span className="cps-side" data-back={back || 'normal'}>
      <img src={CARD_BACK_IMG()} alt="" draggable={false}/>
      {c.slot === 'mon' && <i className="cps-mon">★</i>}
      {back && back !== 'normal' && !on && <i className="cps-gl"/>}
    </span>
    <span className="cps-side front" data-rar={c.rarity} aria-hidden={on ? undefined : 'true'}>
      <CardPackFront db={db} c={c} big={big}/>
      {on && <i className="cps-gl"/>}
    </span>
  </span>
);
const CardPackTag = ({ c }) => (c.tactic ? <i className={`cps-tag ${c.dup ? 'point' : 'new'}`}>{c.dup ? 'かけら+1' : 'NEW'}</i> : c.point > 0 ? <i className="cps-tag point">+{c.point}</i> : c.fresh === undefined || c.fresh ? <i className="cps-tag new">NEW</i> : null);

const CPS_FLY = 340, CPS_LEAVE = 340;
// ---- 見せ場の案(見本の間だけの切り替え。決まったら1つにする) 1 = 石が砕ける / 2 = カードから本人が飛び出す ----
const CPS_PLAN_KEY = 'mh_card_pack_plan_proto';
const cpsPlan = () => { try { return localStorage.getItem(CPS_PLAN_KEY) === '2' ? 2 : 1; } catch (e) { return 1; } };
// 見せ場の長さ(ミリ秒)。charge … めくる前 / show … めくれてから、カードがぴたりと止まるまで / hold … 止めて見せる
const CPS_TIME = Object.freeze({
  1: Object.freeze({ kira: Object.freeze({ charge: 1250, show: 900, hold: 1000 }), alt: Object.freeze({ charge: 2300, show: 1250, hold: 1700 }) }),
  2: Object.freeze({ kira: Object.freeze({ charge: 800, show: 1500, hold: 900 }), alt: Object.freeze({ charge: 1500, show: 2500, hold: 1500 }) }),
});
// 鳴らす時刻の表 [ミリ秒, 音の名前(Audio_.fgSe), 段]。charge は飛び始めから、open はめくれた瞬間から。音を替えるときはここだけ直す
const CPS_SOUND = Object.freeze({
  cutStart: [[0, 'packCut']],
  cutDone: [[0, 'packSlide'], [0, 'guard'], [330, 'card']],
  cutDoneRare: [[180, 'packCharge', 2]],
  1: { kira: { charge: [[0, 'card'], [340, 'packCharge', 0], [700, 'packCharge', 1], [1010, 'guard']], open: [[0, 'crit'], [120, 'levelUp'], [620, 'guard']] },
    alt: { charge: [[0, 'card'], [560, 'special'], [760, 'guard'], [1000, 'packCharge', 0], [1330, 'guard'], [1560, 'packCharge', 1], [1900, 'guard'], [2050, 'packCharge', 2]], open: [[0, 'crit'], [60, 'fusion'], [820, 'guard'], [900, 'rankFanfareGrand']] } },
  2: { kira: { charge: [[0, 'card'], [340, 'packCharge', 0], [620, 'packCharge', 1]], open: [[0, 'crit'], [320, 'levelUp'], [1200, 'card']] },
    alt: { charge: [[0, 'card'], [480, 'packCharge', 0], [840, 'packCharge', 1], [1200, 'packCharge', 2]], open: [[0, 'crit'], [420, 'special'], [700, 'fusion'], [2150, 'guard'], [2250, 'rankFanfareGrand']] } },
});
// 画面がゆれる時刻 [ミリ秒, 強さ]
const CPS_SHAKE = Object.freeze({
  1: { kira: { charge: [[1010, 1]], open: [[0, 2], [620, 2]] }, alt: { charge: [[760, 1], [1330, 2], [1900, 3]], open: [[0, 3], [820, 3]] } },
  2: { kira: { charge: [], open: [[320, 2]] }, alt: { charge: [[480, 1], [840, 1], [1200, 2]], open: [[420, 3], [2150, 3]] } },
});
// 金属の厚い題字。同じ字を3枚重ねる: 厚み(濃い色の縁と影) → 金属の縁 → 面。最後に照りが1回走る
const CardPackTitle = ({ word, tone, name }) => (
  <span className="cps-title" data-tone={tone} data-card-pack-label={tone} style={{ '--n': [...word].length }}>
    <b data-w={word}>{word}<span aria-hidden="true">{word}</span></b>
    <small>{name}</small>
  </span>
);
// 案2: 飛び出す本人(対戦で使っている切り抜きの立ち絵)。絵が無いカードは null
const cpsMonOf = (db, c) => { if (!c || c.tactic) return null; const m = cardMonsterOf(db, c.no); const src = m ? cardMonArt(m) : null; return src ? { src, type: m.type || 'ground', name: m.name } : null; };
const CardPackOpenStone = ({ db, result, onDone }) => {
  const kit = result.kitId ? (db.starters || {})[result.kitId] || null : null;
  const tactic = !!result.tactic;
  const pack = kit || tactic ? null : cardPackOf(result.packId) || CARD_PACKS[0];
  const title = tactic ? '戦術カードパック' : kit ? kit.name : pack.name;
  const total = result.packs.length;
  const [pi, setPi] = useState(0);
  const [phase, setPhase] = useState('bag'); // bag → cut → table → result
  const [flipped, setFlipped] = useState([]);
  const [spot, setSpot] = useState(null);    // { i, stage:'charge'|'open'|'leave' }
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const [fx] = useState(cardPackFxOn);
  const [plan] = useState(cpsPlan);
  const reduce = cpsReduce();
  const timers = useRef([]), rootRef = useRef(null), gridRef = useRef(null), spotRef = useRef(null), spotBox = useRef(null), listRef = useRef(null);
  const flippedRef = useRef([]), autoRef = useRef(false), spotOn = useRef(false);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  const stopTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stopTimers, []);
  const press = useCardLongPress((no) => setDetail(no));
  const cards = result.packs[pi] || [];
  const last = pi >= total - 1;
  const allOpen = flipped.length >= cards.length;
  const best = cards.some((c) => c.rarity === 'alt') ? 'alt' : cards.some((c) => c.rarity === 'kira') ? 'kira' : 'normal';
  const showBest = fx ? best : 'normal'; // 袋を切った時の光の色(今までと同じく、強めのときだけ)
  // 並べる所の大きさから、段と名前が必ず収まるカードの幅を決める
  const [box, setBox] = useState({ w: 0, h: 0 });
  React.useLayoutEffect(() => { const el = listRef.current; if (!el) return undefined; const on = () => setBox((q) => (q.w === el.clientWidth && q.h === el.clientHeight ? q : { w: el.clientWidth, h: el.clientHeight })); on();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null; if (ro) ro.observe(el); return () => { if (ro) ro.disconnect(); }; }, []);
  const wide = box.w > box.h, cols = wide ? Math.max(4, Math.ceil(cards.length / 2)) : 3, rows = Math.ceil(cards.length / cols);
  const cardW = box.h ? Math.floor(Math.max(44, Math.min(wide ? 150 : 124, (box.w - 8 - 10 * (cols - 1)) / cols, ((box.h - 8) / rows - 24) * 5 / 7))) : 100;
  const ratio = pack ? 1.631 : 1.48;
  const bagW = box.h ? Math.floor(Math.min(box.w * 0.64, 262, (box.h - 84) / ratio)) : 220;

  const toTable = () => { setPhase('table'); cpsSe('card'); };
  const onCut = () => { setPhase('cut'); playAt(CPS_SOUND.cutDone); if (full) { cardPackQuake(listRef.current, best === 'alt' ? 3 : best === 'kira' ? 2 : 1); cardPackBuzz(best === 'normal' ? 20 : [30, 40, 30]); if (best !== 'normal') playAt(CPS_SOUND.cutDoneRare); } later(toTable, reduce ? 120 : fx ? 1120 : 620); };
  // 扇から1枚ずつ配る
  React.useLayoutEffect(() => {
    if (phase !== 'table' || reduce || !gridRef.current) return;
    const g = gridRef.current; const cx = g.offsetWidth / 2, cy = g.offsetHeight / 2 - 40, n = g.children.length;
    [...g.children].forEach((el, i) => { if (!el.animate) return;
      const dx = cx - (el.offsetLeft + el.offsetWidth / 2), dy = cy - (el.offsetTop + el.offsetHeight / 2), r = (i / Math.max(1, n - 1) - 0.5) * 44;
      el.animate([{ transform: `translate(${dx + r * 2.2}px,${dy}px) rotate(${r}deg) scale(1.2)` }, { transform: `translate(${dx * 0.08}px,${dy * 0.08 - 12}px) rotate(${r * -0.12}deg) scale(1.08)`, offset: 0.72 }, { transform: 'none' }], { duration: 400, delay: i * 46, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'backwards' }); });
  }, [phase, pi]);
  const markFlipped = (i) => { if (!flippedRef.current.includes(i)) flippedRef.current = [...flippedRef.current, i]; setFlipped(flippedRef.current); };
  const full = fx && !reduce;
  const chargeMs = (c) => (full ? CPS_TIME[plan][c.rarity].charge : 160);
  const openMs = (c) => (full ? CPS_TIME[plan][c.rarity].show + CPS_TIME[plan][c.rarity].hold : c.rarity === 'alt' ? 1820 : 1520);
  const playAt = (list) => (list || []).forEach(([ms, name, k]) => { if (ms) later(() => cpsSe(name, k), ms); else cpsSe(name, k); });
  const shakeAt = (list) => { if (full) (list || []).forEach(([ms, lv]) => later(() => { cardPackQuake(spotBox.current, lv); cardPackBuzz(18 * lv); }, ms)); };
  const closeSpot = (i) => {
    setSpot((s) => (s && s.i === i && s.stage !== 'leave' ? { ...s, stage: 'leave' } : s));
    later(() => { markFlipped(i); setSpot(null); spotOn.current = false; if (autoRef.current) later(autoStep, 90); }, reduce ? 60 : CPS_LEAVE);
  };
  // めくれる瞬間。溜めの途中で押したときも、ここへ飛ぶ(途中の予約は先に全部止める)
  const burstRare = (i) => {
    const c = cards[i]; setSpot({ i, stage: 'open' });
    playAt(full ? CPS_SOUND[plan][c.rarity].open : [[0, 'crit'], [0, 'levelUp']]); shakeAt(CPS_SHAKE[plan][c.rarity].open);
    later(() => closeSpot(i), openMs(c));
  };
  const openRare = (i) => {
    const c = cards[i]; spotOn.current = true; setSpot({ i, stage: 'charge' });
    playAt(full ? CPS_SOUND[plan][c.rarity].charge : [[0, 'card']]); shakeAt(CPS_SHAKE[plan][c.rarity].charge);
    later(() => burstRare(i), full ? chargeMs(c) : (reduce ? 60 : CPS_FLY) + 160);
  };
  const tapSpot = () => { if (!spot) return; if (spot.stage === 'open') { stopTimers(); closeSpot(spot.i); } else if (spot.stage === 'charge') { stopTimers(); burstRare(spot.i); } };
  const flip = (i) => {
    if (phase !== 'table' || spotOn.current || flippedRef.current.includes(i)) return false;
    if (cards[i].rarity === 'normal') { cpsSe('card'); if (!autoRef.current) cpsSe('packCharge', i % 3); markFlipped(i); } else openRare(i);
    return true;
  };
  const autoStep = () => {
    const i = cards.findIndex((_, k) => !flippedRef.current.includes(k));
    if (i < 0) { autoRef.current = false; setAuto(false); return; }
    if (flip(i) && cards[i].rarity === 'normal') later(autoStep, 150);
  };
  const flipAll = () => { if (autoRef.current) return; autoRef.current = true; setAuto(true); if (!spotOn.current) autoStep(); };
  // 戦術カードの2パック目からは、SR のほかを自動でめくる(2026-11-11 社長。今までの画面と同じ)
  useEffect(() => { if (phase !== 'table' || !tactic || !fx || pi === 0) return; cards.forEach((c, i) => { if (c.rarity === 'normal') later(() => markFlipped(i), 420 + i * 70); }); later(() => cpsSe('card'), 420); }, [phase, pi]);
  const showResult = () => { stopTimers(); autoRef.current = false; spotOn.current = false; setAuto(false); setSpot(null); setPhase('result'); cpsSe('levelUp'); };
  const next = () => { stopTimers(); cpsSe('tap'); flippedRef.current = []; autoRef.current = false; spotOn.current = false; setAuto(false); setSpot(null); setFlipped([]); setPi((x) => x + 1); setPhase(kit ? 'table' : 'bag'); };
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

  const spotC = spot ? cards[spot.i] : null, isAlt = !!spotC && spotC.rarity === 'alt', open = !!spot && spot.stage !== 'charge';
  const box3 = kit ? <CardPackArt db={db} pack={CARD_PACKS[0]} kit={kit} width={bagW}/> : tactic ? <CardTacticPackArt width={bagW}/> : null;
  return (
    <div ref={rootRef} data-mh-screen data-card-pack-open data-card-tactic-open={tactic ? '' : undefined} data-card-pack-look="stone" data-card-pack-phase={phase} data-card-pack-fx={fx ? 'on' : 'off'} className={`${SCREEN_SHELL_CLASS} cps`}>
      <ScreenHead title={title} note={phase === 'result' || total < 2 ? '' : kit ? `${pi + 1} / ${total}(${pi === 0 ? 'モンスター' : '技カード'})` : `${pi + 1} / ${total}パック`}/>
      <div ref={listRef} className="cps-main">
        {box.h > 0 && (phase === 'bag' || phase === 'cut') && (
          <div key={pi} className="cps-altar" style={{ '--bh': `${Math.round(bagW * ratio)}px` }} data-best={phase === 'cut' ? showBest : 'normal'}>
            <CardPackSeal tone={phase === 'cut' ? showBest : 'normal'} lit={phase === 'cut'} ms={500} quick/>
            <CardPackBag pack={pack} art={box3} ratio={ratio} width={bagW} best={showBest} cutting={phase === 'cut'} onCutStart={() => playAt(CPS_SOUND.cutStart)} onCut={onCut}/>
          </div>
        )}
        {phase === 'table' && (
          <div ref={gridRef} data-card-pack-grid data-dim={spot ? '1' : undefined} className="cps-grid" style={{ '--cw': `${cardW}px`, width: cardW * cols + 10 * (cols - 1) }}>
            {cards.map((c, i) => {
              const on = flipped.includes(i), away = !!spot && spot.i === i;
              const back = c.rarity !== 'normal' && !(fx && !tactic && !kit && cardPackSurprise(c, i, pi)) ? c.rarity : 'normal';
              return (
                <div key={`${pi}-${i}`} className="cps-cell">
                  <button type="button" data-card-pack-card={i} data-card-pack-rarity={c.rarity} data-card-pack-flipped={on ? 1 : 0} className="cps-card" data-away={away ? '1' : undefined} {...(on ? press(c.no, () => setDetail(c.no)) : { onClick: () => flip(i) })}>
                    {on && c.rarity === 'normal' && <i className="cps-pop"/>}
                    <CardPackFace db={db} c={c} on={on} back={back}/>
                    {on && <CardPackTag c={c}/>}
                    {on && c.count > 1 && <i className="cps-count" data-card-pack-count={c.count}>×{c.count}</i>}
                  </button>
                  <CardNameFit name={on ? cpsNameOf(db, c) : '\u00a0'} className="cps-name"/>
                </div>
              );
            })}
          </div>
        )}
        {phase === 'result' && <CardPackResult db={db} result={result} kit={kit} press={press} onDetail={setDetail} box={box}/>}
      </div>
      {spot && spotC && (() => {
        const tone = spotC.rarity, mon = plan === 2 ? cpsMonOf(db, spotC) : null, label = cpsRareLabel(spotC);
        return (
          <button type="button" ref={spotBox} data-card-pack-spot={tone} data-stage={spot.stage} data-plan={full ? plan : 0} data-mon={mon ? '1' : undefined} aria-label={open ? '並びへ戻す' : 'すぐめくる'} className="cps-spot" onClick={tapSpot} style={{ '--ch': `${full ? chargeMs(spotC) : CPS_FLY + 160}ms`, '--show': `${full ? CPS_TIME[plan][tone].show : 0}ms` }}>
            {open && <i className="cps-rays" data-tone={tone}/>}
            {open && full && mon && <span aria-hidden="true" className="cps-scene" data-type={mon.type} data-tone={tone}><i/><i/></span>}
            {full && open && <i className="cps-wash" data-tone={tone}/>}
            {full && plan === 1 && !open && <span aria-hidden="true" className="cps-loom"><span className="cps-spin"><CardPackSeal tone={tone} lit ms={chargeMs(spotC)}/></span>
              <svg className="cps-crack" viewBox="0 0 100 100">{(isAlt ? [0, 1, 2] : [0]).map((g) => <g key={g} data-g={g}>{[0, 1].map((k) => <path key={k} d={REWARD_FX_CRACKS[g] + REWARD_FX_CRACKS[g + 3] + (isAlt ? '' : REWARD_FX_CRACKS[1] + REWARD_FX_CRACKS[5])}/>)}</g>)}</svg></span>}
            {full && plan === 1 && !open && (isAlt ? [0, 1, 2] : [0]).map((g) => <span key={g} aria-hidden="true" className="cps-chips" data-g={g}>{cpsChips(g)}</span>)}
            {full && plan === 1 && open && <CardPackShatter/>}
            <span className="cps-spot-in">
              {(!full || plan === 2) && <span className="cps-spin"><CardPackSeal tone={tone} lit ms={chargeMs(spotC)}/></span>}
              {open && full && <><i className="cps-floor" data-tone={tone}/><i className="cps-floor two" data-tone={tone}/></>}
              <span ref={spotRef} className="cps-spot-card" data-tone={tone}><span className="cps-leap"><CardPackFace db={db} c={spotC} on={open} back={tone} big/></span></span>
            </span>
            {open && full && mon && <span aria-hidden="true" className="cps-hero-mon"><ShrunkArt src={mon.src} maxHeight={760} alt=""/></span>}
            {open && full && mon && isAlt && <span className="cps-monname">{mon.name}</span>}
            {open && full && <span aria-hidden="true" data-card-pack-bits={tone} className="cps-bits">{cpsBits(isAlt ? 22 : 16, tone, isAlt ? 400 : 280)}</span>}
            {open && full && isAlt && <span aria-hidden="true" className="cps-rain">{cpsRain(24)}</span>}
            {open && <CardPackTitle word={label} tone={tone} name={cpsNameOf(db, spotC)}/>}
          </button>
        );
      })()}
      <div className={SCREEN_FOOTER_CLASS}>
        {phase === 'result' ? <PlateButton wide data-card-pack-done data-card-tactic-open-done={tactic ? '' : undefined} onClick={() => { cpsSe('tap'); onDone(); }}>{result.doneLabel || (result.demo ? 'トップへ戻る' : 'マーケットへ戻る')}</PlateButton>
          : <div className="cps-foot">
            <PlateButton thin data-card-pack-skip onClick={showResult}>{total > 1 && !last ? '結果までとばす' : 'とばす'}</PlateButton>
            {phase === 'table' && (allOpen && !last ? <PlateButton data-card-pack-next onClick={next}>{kit ? '次へ ▶' : '次のパック ▶'}</PlateButton> : <PlateButton data-card-pack-flip-all disabled={auto || allOpen} onClick={flipAll}>全部めくる</PlateButton>)}
          </div>}
      </div>
      {detail && (tactic ? <CardTacticDetail card={cardTacticOf(detail)} onClose={() => setDetail(null)}/> : <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>)}
    </div>
  );
};
// 戦術カードの中身(id・レア度・かぶり)を、同じ開ける画面の形にする
const cardTacticStoneResult = (packs, doneLabel) => ({ tactic: true, doneLabel, dupPoint: 0, packs: packs.map((p) => p.map((c) => ({ no: c.id, tactic: true, slot: 'tech', tier: c.r, rarity: c.r === 'SR' ? 'kira' : 'normal', dup: !!c.dup, fresh: !c.dup, point: 0 }))) });

// ---- 結果。買ったパック全部のカードを1つの一覧に: いちばん良い物を大きく、NEW、ほかの順 ----
const cardPackResultRows = (packs) => {
  const at = {}; const rows = [];
  packs.flat().forEach((c, i) => { const n = c.count || 1, fresh = c.fresh === undefined || c.fresh, r = at[c.no]; if (r) { r.count += n; r.point += c.point || 0; r.fresh = r.fresh || fresh; } else { at[c.no] = { ...c, count: n, point: c.point || 0, fresh, i }; rows.push(at[c.no]); } });
  const rank = (r) => (CARD_RARITY_ORDER[r.rarity] || 0) * 100 + (r.slot === 'mon' ? 20 : 0) + (r.fresh ? 10 : 0) + (r.tier === 'R' ? 5 : 0);
  return rows.sort((a, b) => rank(b) - rank(a) || a.i - b.i);
};
const CardPackResult = ({ db, result, kit, press, onDetail, box }) => {
  const rows = React.useMemo(() => cardPackResultRows(result.packs), [result]);
  const rare = rows.filter((r) => r.rarity !== 'normal');
  const heroes = kit ? rows.slice(0, 3) : rare.length ? rare.slice(0, 3) : rows.slice(0, 1);
  const rest = rows.filter((r) => !heroes.includes(r));
  const wide = box.w > box.h, cols = wide ? 5 : rest.length > 12 ? 5 : 4;
  const all = result.packs.flat(), shards = all.filter((c) => c.tactic && c.dup).length;
  // 真ん中にいちばん良い物、その左右
  const order = heroes.length === 3 ? [heroes[1], heroes[0], heroes[2]] : heroes;
  const tile = (r, k, hero) => (
    <button key={r.no} type="button" data-card-pack-result={r.no} className={hero ? 'cps-hero' : 'cps-mini'} data-main={hero && r === heroes[0] ? '1' : undefined} data-tone={r.rarity} style={{ '--i': Math.min(k, 24) }} {...press(r.no, () => onDetail(r.no))}>
      <span className="cps-art"><CardPackFront db={db} c={r}/>
        {r.fresh && <i className="cps-tag new">NEW</i>}{r.count > 1 && <i className="cps-count">×{r.count}</i>}</span>
      <CardNameFit name={cpsNameOf(db, r)} className="cps-name"/>
    </button>
  );
  const cell = (label, value, more) => <span {...more}><small>{label}</small><b>{value}</b></span>;
  return (
    <div data-card-pack-result-view className="cps-result" data-wide={wide ? '1' : undefined}>
      <div className="cps-heroes" data-n={heroes.length}><CardPackSeal tone={heroes[0] ? heroes[0].rarity : 'normal'} lit ms={700}/>{order.map((r) => tile(r, heroes.indexOf(r), true))}</div>
      <div className="cps-sum" data-card-pack-summary>
        {cell('NEW', rows.filter((r) => r.fresh).length)}
        {result.tactic ? cell('かけら', `+${shards}`) : cell('ビートP', `+${result.dupPoint || 0}`)}
        {result.gacha && cell('ガチャP', `+${result.gacha.add}`, { 'data-card-pack-gacha': '' })}
      </div>
      <div className="cps-rest" style={{ '--c': cols }}>{rest.map((r, k) => tile(r, k + heroes.length, false))}</div>
      <div className="cps-note">
        {result.gacha && <p style={JA_WRAP_STYLE}>{jaWrap(`ガチャP いま${result.gacha.now}・カタログの次の1冊まで あと${CARD_CATALOG_COST - cardGachaProgress(result.gacha.now)}`)}</p>}
        {result.dupPoint > 0 && <p style={JA_WRAP_STYLE}>{jaWrap('持てる数をこえたカードは、ビートPになりました')}</p>}
        {shards > 0 && <p style={JA_WRAP_STYLE}>{jaWrap('持っていたカードは、かけらになりました')}</p>}
        {kit && result.deckAdded !== false && <p data-card-pack-starter-deck style={JA_WRAP_STYLE}>{jaWrap(`デッキ「${kit.name}」ができました(デッキ編成で見られます)`)}</p>}
      </div>
    </div>
  );
};

// ==================== 売り場: 石の棚から袋を1つ選ぶ → 手前の台に大きく出る ====================
// 買う確かめ(パック・戦術カード・スターターで同じ形)。rows … [題, 値]。3行のときは いま・使う・残り
const cpsPayRows = (point, cost) => [['いまのビートP', point.toLocaleString()], ['使う', `−${cost.toLocaleString()}`], ['残り', (point - cost).toLocaleString()]];
const CardPackConfirm = ({ title, count = 1, art, rows, okLabel, note = '', busy = false, onOk, onCancel }) => cardShopPortal(
  <div data-card-pack-confirm role="dialog" aria-modal="true" aria-label={title} className="cps-confirm" onClick={onCancel} style={{ zIndex: MODAL_Z.dialog }}>
    <div onClick={(e) => e.stopPropagation()}>
      <h3 style={JA_WRAP_STYLE}>{jaWrap(title)}</h3>
      <div className="bags" data-n={count}>{Array.from({ length: count }, (_, i) => <span key={i} style={{ '--k': i - (count - 1) / 2, '--i': i }}>{art()}</span>)}</div>
      <dl>{rows.map(([k, v], i) => <div key={k} className={i === 2 ? 'after' : i === 1 && rows.length === 3 ? 'use' : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}{note && <p style={JA_WRAP_STYLE}>{jaWrap(note)}</p>}</dl>
      <div className="acts"><PlateButton thin onClick={() => { cpsSe('tap'); onCancel(); }}>キャンセル</PlateButton><PlateButton data-card-pack-confirm-ok disabled={busy} onClick={onOk}>{okLabel}</PlateButton></div>
    </div>
  </div>);
// 所持の帯: 数字が主役の升を2つと、その下に操作。cells … [{ label, value, note, on }]
const CardPackPurse = ({ cells, children = null, msg = '', ...rest }) => (
  <div {...rest} className="cps-purse"><div className="cells">{cells.map((c) => <span key={c.label} data-on={c.on ? '1' : undefined} {...(c.more || {})}><small>{c.label}</small><b>{c.value}</b>{c.note && <em>{c.note}</em>}</span>)}</div>
    {children && <div className="acts">{children}</div>}{msg && <p>{msg}</p>}</div>
);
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
      {confirm && <CardPackConfirm title={`${confirm.pack.name}を${confirm.count}つ${confirm.ticket ? '開けますか？' : '買いますか？'}`} count={confirm.count} art={() => <img src={CARD_PACK_ART_IMGS[confirm.pack.id].full} alt="" draggable={false}/>}
        rows={confirm.ticket ? [['カードパック券', `${tickets}枚`], ['使ったあと', `${tickets - 1}枚`]] : cpsPayRows(point, cost)} okLabel={confirm.ticket ? '券で開ける' : '買って開ける'} busy={busy} onOk={buy} onCancel={() => setConfirm(null)}/>}
    </div>
  );
};

// 戦術カードの売り場(中身・保存は 97 の CardTacticsShop のまま。ここは見た目だけ)
const CardTacticsShopStone = ({ owned, point, busy, msg, onSheet, onConfirm, children }) => {
  const P = CARD_TACTICS_PULL;
  return (
    <div data-card-tactics-shop data-card-shop-look="stone" className="cps-shop">
      <section data-card-shop-pack="tactics" className="cps-stand">
        <div className="cps-stand-bag"><CardPackSeal/><span className="art"><CardTacticPackArt width={126}/></span><i/></div>
        <div className="cps-stand-info">
          <b>戦術カードパック</b>
          <span className="sp" style={JA_WRAP_STYLE}>{jaWrap('登録したデッキの戦い方に使う')}</span>
          <span className="in">{`${P.n}枚入り(N・R・SR)`}</span>
          <div className="left one"><span><small>持っている</small><strong>{owned}<small>/{CARD_TACTIC_CARDS.length}</small></strong></span></div>
          <div className="chips"><ChipButton data-card-tactics-contents onClick={() => onSheet('contents')}>中身を見る</ChipButton><ChipButton data-card-tactics-rates onClick={() => onSheet('rates')}>提供割合</ChipButton></div>
        </div>
      </section>
      <div className="cps-buy">
        <PlateButton thin data-card-tactics-buy="1" disabled={busy || point < cardTacticsPrice(1)} onClick={() => onConfirm(1)}><span className="cps-price"><small>1パック</small>{P.price.toLocaleString()}</span></PlateButton>
        <PlateButton data-card-tactics-buy={P.bundle.n} disabled={busy || point < cardTacticsPrice(P.bundle.n)} onClick={() => onConfirm(P.bundle.n)}><span className="cps-price"><small>{P.bundle.n}パック</small>{P.bundle.price.toLocaleString()}</span><em>{(P.price * P.bundle.n - P.bundle.price).toLocaleString()}おトク</em></PlateButton>
      </div>
      {msg && <p data-card-tactics-shop-msg className="cps-msg">{msg}</p>}
      {children}
    </div>
  );
};
// スターターキットの売り場(買う・保存は 60-app の buyCardStarter のまま)
const CardShopStartersStone = ({ db, point, busy, starter, shop, collection = null, onBuyStarter }) => {
  const [confirm, setConfirm] = useState(null);
  const [view, setView] = useState(null);
  const buying = useRef(false);
  const price = CARD_STARTER_SHOP_PRICE;
  const buy = async () => { if (buying.current || !confirm) return; buying.current = true; const k = confirm; setConfirm(null); try { await onBuyStarter(k.id); } finally { buying.current = false; } };
  return (
    <div data-card-shop-starters data-card-shop-look="stone" className="cps-shop">
      {Object.values(db.starters).map((k) => {
        const owned = !!((starter && starter.kit === k.id) || (shop && shop.starters && shop.starters[k.id]));
        return (
          <section key={k.id} data-card-shop-starter={k.id} data-card-shop-starter-owned={owned ? '1' : undefined} className="cps-stand kit">
            <div className="cps-stand-bag"><span className="art"><CardPackArt db={db} pack={CARD_PACKS[0]} kit={k} width={98}/></span><i/></div>
            <div className="cps-stand-info">
              <b>{k.name}</b>
              <span className="sp" style={JA_WRAP_STYLE}>{jaWrap(k.monsters.map((no) => cpsCardInfo(db, no).name).join('・'))}</span>
              <span className="in">モンスター3枚・カード{k.cards.length}枚</span>
              <div className="chips one"><ChipButton data-card-shop-starter-contents={k.id} onClick={() => setView(k)}>中身を見る</ChipButton></div>
              <PlateButton wide thin={owned} data-card-shop-starter-buy={k.id} disabled={owned || busy || point < price} onClick={() => setConfirm(k)}>{owned ? '持っています' : <span className="cps-price">{price.toLocaleString()}<small>ビートP</small></span>}</PlateButton>
            </div>
          </section>
        );
      })}
      <p className="cps-note" style={JA_WRAP_STYLE}>{jaWrap('1つにつき1回・買うとデッキが1つ増えます')}</p>
      {view && <CardStarterContents db={db} kit={view} collection={collection} onClose={() => setView(null)}/>}
      {confirm && <CardPackConfirm title={`「${confirm.name}」を買いますか？`} art={() => <CardPackArt db={db} pack={CARD_PACKS[0]} kit={confirm} width={108}/>} rows={cpsPayRows(point, price)} note="だぶったカードはビートPになります" okLabel="買って開ける" busy={busy} onOk={buy} onCancel={() => setConfirm(null)}/>}
    </div>
  );
};

// 色: カードの場所だけ、石を藍にする(カードの裏の空の青と、袋の赤や金がいちばん映える)。金の縁・厚み・彫りは 42-refresh-stone.jsx と同じ
const CPS_GOLD = RF_GOLD;
const cpsStone = rfStone;
const cardPackStoneCss = () => `
/* 時間帯の色(44-time-of-day.jsx の夕方の橙・夜の青)は、藍と混ざって灰色に見えるので、この場所では重ねない */
html[data-mh-refresh] :is(.mh-screen-shell.cps.cps,[data-card-shop-page][data-card-shop-page]){box-shadow:none!important}
.mh-screen-shell.cps.cps{background:radial-gradient(90% 44% at 50% 40%,#4b77a266,#0000 72%),linear-gradient(#0b1522a6,#070d17d9),var(--rf-st,none) 0 0/300px,#1a2c42!important}
html[data-mh-refresh] .mh-screen-shell.cps.cps>.mh-screen-head.mh-screen-head{background:${cpsStone('#28425f', 40, 10, '#0000')}}
.cps-main{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.cps button{-webkit-tap-highlight-color:transparent}
.cps-foot{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;align-items:center}.cps-foot>.mhg-plate:only-child{justify-self:center;width:60%}
/* 紋 */
.cps-shatter .wedge{background:${CPS_FACE},linear-gradient(150deg,#ffffff4d,#0000 40%,#000a),var(--rf-st,none) 60px 40px/300px,#48688a}
.cps-seal{background:radial-gradient(circle,#0000 58%,#0006 70%),linear-gradient(150deg,#ffffff26,#0000 45%,#0007),var(--rf-st,none) 60px 40px/300px,#3b5672}
.cps-seal{position:absolute;left:50%;top:50%;width:var(--seal,340px);height:var(--seal,340px);margin:calc(var(--seal,340px)/-2) 0 0 calc(var(--seal,340px)/-2);border-radius:50%;pointer-events:none;box-shadow:0 0 0 3px #d9a840,0 0 0 4.5px #0a0f16,0 0 0 9px #57708a,0 0 0 10.5px #0a0f16,0 14px 22px 6px #0009}
.cps-seal svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none;stroke-width:2.2;stroke-linejoin:round}
.cps-seal .lo{stroke:#050a12;stroke-opacity:.72}.cps-seal .hi{stroke:#fff;stroke-opacity:.24}
.cps-seal .glow{stroke-width:2.8;opacity:0;animation:cpsOn .3s ease-out forwards}
.cps-seal[data-tone="normal"] .glow{stroke-opacity:.8}
.cps-seal::after{content:"";position:absolute;inset:0;border-radius:50%;opacity:0;background:radial-gradient(circle,#fff6d8b8,#ffc83d66 38%,#0000 68%)}
.cps-seal[data-tone="alt"]::after{background:radial-gradient(circle,#ffffffcc,#ff9fdf80 34%,#7cc4ff59 54%,#0000 70%)}
.cps-seal[data-lit="1"]:not([data-tone="normal"])::after{animation:cpsOn .7s ease-out .3s forwards}
@keyframes cpsOn{to{opacity:1}}
.cps-altar .cps-seal::after{display:none}
/* 袋 */
.cps-altar{position:relative;display:grid;place-items:center;width:100%;height:100%;perspective:900px}
.cps-bag{--rx:0deg;--ry:0deg;--sx:50;position:relative;z-index:1;display:block;padding:0;border:0;background:none;touch-action:none;user-select:none;-webkit-user-select:none}
.cps-bag-3d,.cps-bag-body,.cps-strip,.cps-strip-fly,.cps-strip-hold,.cps-foil{position:absolute;inset:0;display:block;width:100%;height:100%}
.cps-bag-3d{transform-style:flat;transform:rotateX(var(--rx)) rotateY(var(--ry));transition:transform .16s ease-out;will-change:transform}
.cps-altar::after{content:"";position:absolute;left:50%;top:calc(50% + var(--bh)/2 + 4px);width:62%;height:20px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,#000c,#0000)}
.cps-bag[data-cut="0"]:not([data-held]) .cps-bag-3d{animation:cpsSway 4.2s ease-in-out infinite}
.cps-bag[data-held] .cps-bag-3d{transform:rotateX(var(--rx)) rotateY(var(--ry)) scale(.985,1.006)}
@keyframes cpsSway{0%,100%{transform:rotateY(-7deg) rotateZ(-.7deg)}50%{transform:rotateY(7deg) rotateZ(.7deg) translateY(-5px)}}
.cps-bag img{pointer-events:none}.cps-bag:not(.box) .cps-bag-body>img{width:100%;height:100%;object-fit:fill}
/* 銀紙のしわと照り: 袋の形に切り抜いて重ねる。傾きに合わせて流れる */
.cps-foil{pointer-events:none;-webkit-mask-size:100% 100%;mask-size:100% 100%;background:var(--rf-st,none) 0 0/170px;opacity:.5;overflow:hidden}
.cps-foil::before{content:"";position:absolute;top:0;bottom:0;left:-30%;width:62%;background:linear-gradient(102deg,#fff0 20%,#ffffff73 44%,#ffffffcc 50%,#ffffff59 56%,#fff0 80%);transform:translateX(calc((100 - var(--sx))*1.6%));transition:transform .16s ease-out;will-change:transform}
.cps-bag[data-cut="0"]:not([data-held]) .cps-foil::before{animation:cpsSheen 1.1s ease-in-out .2s both}
@keyframes cpsSheen{from{transform:translateX(-70%)}to{transform:translateX(200%)}}
.cps-strip.cps-strip{height:9%;overflow:hidden;pointer-events:none}.cps-strip>span{position:absolute;left:0;top:0;width:100%;height:1111.1%}.cps-strip>span>img{width:100%;height:100%}
.cps-strip-fly{pointer-events:none;animation:cpsStrip .62s cubic-bezier(.25,.6,.5,1) forwards;transform-origin:70% 5%}
@keyframes cpsStrip{35%{transform:translate(26%,-16%) rotate(38deg)}100%{transform:translate(74%,34%) rotate(170deg);opacity:0}}
.cps-tip{position:absolute;left:0;top:${CPS_CUT_Y}%;width:14px;height:14px;margin:-7px;border-radius:50%;opacity:0;background:radial-gradient(#fff 22%,#ffe08a 45%,#fff0 72%);z-index:3}
/* 切れ目の光: 切った幅だけ、切るほど高く */
.cps-leak{position:absolute;left:-26%;bottom:${100 - CPS_CUT_Y - 1}%;width:152%;height:96%;transform-origin:17% 100%;transform:scale(0);opacity:0;pointer-events:none;background:repeating-conic-gradient(from -84deg at 50% 100%,#fff 0 4deg,#ffd34da6 4deg 7deg,#ffb52e40 7deg 14deg),#ffc83d8c;-webkit-mask:radial-gradient(50% 100% at 50% 100%,#000 22%,#000c 48%,#0000 98%);mask:radial-gradient(50% 100% at 50% 100%,#000 22%,#000c 48%,#0000 98%);clip-path:polygon(18% 100%,82% 100%,100% 46%,100% 0,0 0,0 46%)}
.cps-veil{position:absolute;left:-60vw;right:-60vw;top:-70vh;bottom:-70vh;opacity:0;background:radial-gradient(60vmin 60vmin at 50% 40%,#02040a66,#02040ae6);pointer-events:none}
.cps-bag[data-cut="1"] .cps-veil{transition:opacity .5s .25s;opacity:0!important}
/* 良いカードがある袋は、持っている間だけ、ふちが金に光ってふるえる(キラとレアキラは同じ色。どちらかは切るまで分からない) */
.cps-omen{position:absolute;inset:2%;border-radius:12px;opacity:0;pointer-events:none;box-shadow:0 0 14px 7px #ffe08a,0 0 44px 20px #ffb52ecc}
.cps-bag[data-held]:not([data-best="normal"]) .cps-omen{animation:cpsOn .35s ease-out forwards}
.cps-bag[data-held]:not([data-best="normal"]) .cps-bag-body{animation:cpsTremble .16s linear infinite}
@keyframes cpsTremble{25%{transform:translate(1.4px,-1px) rotate(.35deg)}75%{transform:translate(-1.4px,1px) rotate(-.35deg)}}
.cps-burst{position:absolute;left:50%;top:${CPS_CUT_Y}%;width:70vmax;height:70vmax;margin:-35vmax;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,#fffbe6,#ffe08acc 26%,#ffb52e80 56%,#ffb52e00);animation:cpsWash .8s ease-out both}
.cps-burst[data-tone="alt"]{background:radial-gradient(closest-side,#fff,#ffb3e6cc 26%,#8fcbff99 52%,#cf96ff4d 74%,#cf96ff00)}
.cps-bag[data-cut="1"] .cps-leak{transition:opacity .3s .1s;opacity:0!important}
.cps-column{position:absolute;left:-14%;right:-14%;bottom:${100 - CPS_CUT_Y - 4}%;height:92vh;transform-origin:50% 100%;pointer-events:none;clip-path:polygon(17% 100%,83% 100%,100% 78%,100% 0,0 0,0 78%);background:linear-gradient(0deg,#fffdf0,#ffe9b8b3 26%,#ffd76a00 88%);-webkit-mask:linear-gradient(90deg,#0000,#000 34%,#000 66%,#0000);mask:linear-gradient(90deg,#0000,#000 34%,#000 66%,#0000);animation:cpsColumn 1.05s cubic-bezier(.15,.7,.3,1) both}
.cps-bag[data-best="kira"] .cps-column{background:linear-gradient(0deg,#fff6d2,#ffc83de6 28%,#ffb72e00 92%)}
.cps-bag[data-best="alt"] .cps-column{background:linear-gradient(0deg,#ffffffeb,#fff0 30%),linear-gradient(90deg,${CPS_PRISM.join(',')});-webkit-mask:radial-gradient(50% 100% at 50% 100%,#000 40%,#0000 98%);mask:radial-gradient(50% 100% at 50% 100%,#000 40%,#0000 98%)}
@keyframes cpsColumn{0%{transform:scale(.3,.05);opacity:0}14%{transform:scale(1.15,1);opacity:1}55%{transform:scale(.9,1);opacity:.85}100%{transform:scale(.25,1);opacity:0}}
.cps-scraps{position:absolute;left:0;right:0;top:${CPS_CUT_Y}%;height:0;z-index:3;pointer-events:none}
.cps-scraps>span{position:absolute;opacity:0}.cps-scraps i{position:absolute;width:9px;height:7px;background-size:900% auto;clip-path:polygon(0 20%,60% 0,100% 55%,35% 100%)}
.cps-scraps>span[data-on]{animation:cpsScrap .85s cubic-bezier(.15,.6,.5,1) both}
@keyframes cpsScrap{0%{opacity:1;transform:scale(.2)}42%{opacity:1;transform:translateY(-44px) rotate(38deg) scale(1.25)}100%{opacity:0;transform:translate(14px,40px) rotate(80deg) scale(1.7)}}
.cps-guide{position:absolute;left:5%;right:5%;top:${CPS_CUT_Y}%;height:2px;margin-top:-1px;background:repeating-linear-gradient(90deg,#fff 0 6px,#fff0 6px 12px);opacity:.85}
.cps-guide::after{content:"";position:absolute;top:-5px;left:0;width:12px;height:12px;border-radius:50%;background:radial-gradient(#fff 25%,#ffdf80 50%,#fff0 72%);}
.cps-guide{container-type:inline-size}.cps-guide::after{animation:cpsGuide 1.7s ease-in-out .5s both}
@keyframes cpsGuide{0%{transform:translateX(-6px);opacity:0}15%{opacity:1}70%{transform:translateX(calc(100cqw - 6px));opacity:1}85%,100%{transform:translateX(calc(100cqw - 6px));opacity:0}}
/* 束: 勢いよく飛び出して、扇に広がって止まる */
.cps-fan{position:absolute;left:12%;top:9%;width:76%;aspect-ratio:5/7}
.cps-fan img{position:absolute;inset:0;width:100%;height:100%;border-radius:6px;box-shadow:0 1px 4px #000b;transform-origin:50% 118%;animation:cpsFan2 1.12s linear both}
@keyframes cpsFan2{0%{transform:translateY(6%) scale(.96);animation-timing-function:cubic-bezier(.1,.75,.3,1)}26%{transform:translateY(-62%) scale(.9);animation-timing-function:cubic-bezier(.3,.6,.3,1)}34%{transform:translateY(-57%) scale(.9);animation-timing-function:cubic-bezier(.15,.8,.25,1.15)}58%{transform:translate(calc(var(--k)*9%),-42%) rotate(calc(var(--k)*15deg)) scale(.92)}86%{transform:translate(calc(var(--k)*9%),-40%) rotate(calc(var(--k)*15deg)) scale(.92);animation-timing-function:ease-in}100%{transform:translate(calc(var(--k)*5%),-14%) rotate(calc(var(--k)*11deg)) scale(.7)}}
.cps-bag[data-cut="1"] .cps-bag-body{animation:cpsDrop .62s linear forwards}
@keyframes cpsDrop{0%{transform:none}9%{transform:translateY(3%) scale(1.05,.95)}24%{transform:translateY(-1%) scale(.98,1.02)}42%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.55,0,.8,.5)}80%{opacity:1}100%{transform:translateY(125%) rotate(8deg);opacity:0}}
.cps-ring.small{--seal:300px;top:${CPS_CUT_Y}%;animation-delay:.05s}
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
/* 真ん中の見せ場の間は、うしろの札の照りを止める */
.cps-grid[data-dim] .cps-gl::after{animation-play-state:paused!important}
/* ふつうの札: ひょいと跳ねて、うしろに小さな光がひとつ */
.cps-card[data-card-pack-rarity="normal"][data-card-pack-flipped="1"]{animation:cpsHop .5s cubic-bezier(.3,.7,.3,1)}
@keyframes cpsHop{0%{transform:none}38%{transform:translateY(-15px) scale(1.09)}76%{transform:translateY(2px) scale(.985)}100%{transform:none}}
.cps-pop{position:absolute;left:50%;top:50%;width:170%;aspect-ratio:1;margin:-85%;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,#fff8e0cc 30%,#ffe9a866 58%,#ffe9a800);animation:cpsPop1 .6s ease-out .12s both}
@keyframes cpsPop1{0%{transform:scale(.3);opacity:0}35%{opacity:1}100%{transform:scale(1.05);opacity:0}}
/* 真ん中の見せ場 */
.cps-spot{position:fixed;inset:0;z-index:72;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0 0 calc(var(--th)*1.02);border:0;overflow:hidden;background:#050a12e6;animation:cpsIn .24s ease-out;--th:min(43vw,230px,30vh);--w:min(62vw,262px,calc((var(--mh-vh) - var(--th) - 60px)*5/7));--seal:calc(var(--w)*1.62)}
.cps-spot[data-card-pack-spot="alt"]{--th:min(33vw,200px,30vh);--w:min(72vw,310px,calc((var(--mh-vh) - var(--th) - 60px)*5/7));background:#02040afa}
.cps-spot[data-stage="leave"]{background:#050a1200;transition:background .3s}.cps-spot[data-stage="leave"]>:not(.cps-spot-in),.cps-spot[data-stage="leave"] .cps-spot-in>:not(.cps-spot-card){opacity:0!important;animation:none;transition:opacity .18s}
@keyframes cpsIn{from{background:#050a1200}}
.cps-spot i,.cps-spot>span,.cps-spot-in>span{pointer-events:none}
.cps-spot-in{position:relative;z-index:2;display:block;flex:none;width:var(--w);aspect-ratio:5/7}
.cps-spin{position:absolute;inset:0;animation:cpsSealIn .34s ease-out both}
.cps-spot[data-stage="charge"] .cps-spin>.cps-seal{animation:cpsSpin calc(var(--ch) - 120ms) cubic-bezier(.55,.02,.8,.6) .12s forwards}
@keyframes cpsSealIn{from{opacity:0;transform:scale(.8)}}@keyframes cpsSpin{to{transform:rotate(900deg)}}
.cps-spot-card{position:absolute;inset:0;display:block;perspective:1100px;--cw:200px}
.cps-spot-card .cps-side{box-shadow:0 10px 16px #000c}.cps-spot-card .cps-flip{transition-duration:.42s}
.cps-leap{position:absolute;inset:0;display:block;transform-style:preserve-3d}
/* 照りはめくれた直後の1回だけ。止まった後は何も重ねない */
.cps-spot[data-stage="open"] .front>.cps-gl::after{animation-duration:.6s}
.cps-spot[data-plan="0"] .cps-leap{animation:none}
/* 光 */
.cps-wash{position:absolute;left:50%;top:42%;width:80vmax;height:80vmax;margin:-40vmax;border-radius:50%;background:radial-gradient(closest-side,#fff3c4,#ffd257e6 34%,#f0a52a99 66%,#e08c1a00);animation:cpsWash 1s ease-out both}
.cps-wash[data-tone="alt"]{background:radial-gradient(closest-side,#ffe9f8 0,#ffb3e6e6 22%,#ff8fd6b3 42%,#7fc1ffa6 62%,#c585ff66 80%,#cf96ff00)}
@keyframes cpsWash{0%{transform:scale(.1);opacity:0}12%{opacity:.95}34%{opacity:.8}100%{transform:scale(2.1);opacity:0}}
.cps-rays{position:absolute;left:50%;top:42%;width:150vmax;height:150vmax;margin:-75vmax;border-radius:50%;background:repeating-conic-gradient(#ffcf4a 0 6deg,#c98715 6deg 18deg);animation:cpsRays 2.4s cubic-bezier(.1,.7,.3,1) both}
.cps-rays::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(closest-side,#fff3c4 6%,#8a5a0a66 30%,#3a2006b3 60%,#1c0e02e6 92%)}
.cps-rays[data-tone="alt"]{background:repeating-conic-gradient(#ff5d72 0 6deg,#c21f5a 6deg 12deg,#ffc53d 12deg 18deg,#e0861a 18deg 24deg,#45d47e 24deg 30deg,#12935a 30deg 36deg,#3fa2ff 36deg 42deg,#1c5fd0 42deg 48deg,#b566ff 48deg 54deg,#7a2fd0 54deg 60deg);animation-duration:3.4s}
.cps-rays[data-tone="alt"]::after{background:radial-gradient(closest-side,#fff 4%,#3a1a7a59 30%,#1a0b3aa6 56%,#070316eb 92%)}
@keyframes cpsRays{0%{transform:scale(.12) rotate(-30deg);opacity:0}10%{opacity:1}100%{transform:scale(1) rotate(8deg)}}
/* 着地の輪(床に寝かせた輪が広がる) */
.cps-floor{position:absolute;left:50%;bottom:-4%;width:150%;height:34%;margin-left:-75%;border-radius:50%;box-shadow:inset 0 0 0 7px #fff3c4,inset 0 0 0 12px #ffc83d;opacity:0;animation:cpsFloor .7s cubic-bezier(.12,.7,.3,1) var(--land,620ms) both}
.cps-floor.two{animation-delay:calc(var(--land,620ms) + 130ms);animation-duration:.95s}
.cps-floor[data-tone="alt"]{box-shadow:inset 0 0 0 7px #fff,inset 0 0 0 13px #ff8fd6,inset 0 0 0 19px #5fb0ff}
@keyframes cpsFloor{0%{transform:scale(.4);opacity:0}10%{opacity:1}100%{transform:scale(2.4);opacity:0}}
.cps-spot[data-card-pack-spot="alt"]{--land:820ms}
/* ==== 案1 石が砕ける: カードが石に吸い込まれ、石が迫り、ひびが入るたびに一段大きくなる ==== */
.cps-loom{position:absolute;left:50%;top:calc(50% - var(--th)*.51);width:var(--w);height:calc(var(--w)*1.4);margin:calc(var(--w)*-.7) 0 0 calc(var(--w)*-.5);animation:cpsLoomK var(--ch) linear both}
.cps-spot[data-card-pack-spot="alt"] .cps-loom{animation-name:cpsLoomA}
@keyframes cpsLoomK{0%{transform:scale(.7)}36%{transform:scale(1);animation-timing-function:ease-in}80%{transform:scale(1.1);animation-timing-function:cubic-bezier(.1,.9,.3,1)}88%{transform:scale(1.42)}100%{transform:scale(1.36)}}
@keyframes cpsLoomA{0%{transform:scale(.6)}18%{transform:scale(.9);animation-timing-function:ease-in}33%{transform:scale(.98);animation-timing-function:cubic-bezier(.1,.9,.3,1)}38%{transform:scale(1.3);animation-timing-function:ease-in}57%{transform:scale(1.36);animation-timing-function:cubic-bezier(.1,.9,.3,1)}63%{transform:scale(1.85);animation-timing-function:ease-in}82%{transform:scale(1.95);animation-timing-function:cubic-bezier(.1,.9,.3,1)}88%{transform:scale(2.75)}100%{transform:scale(2.6)}}
.cps-spot[data-plan="1"][data-stage="charge"] .cps-spin>.cps-seal{animation:cpsSpinDown calc(var(--ch)*.8) cubic-bezier(.5,0,.35,1) forwards}
@keyframes cpsSpinDown{to{transform:rotate(720deg)}}
.cps-spot[data-plan="1"][data-stage="charge"] .cps-leap{animation:cpsSwallow .42s cubic-bezier(.6,0,.9,.5) .32s both}
@keyframes cpsSwallow{to{transform:scale(.04) rotate(200deg);opacity:0}}
.cps-crack{position:absolute;left:50%;top:50%;width:var(--seal);height:var(--seal);margin:calc(var(--seal)/-2);overflow:visible}
.cps-crack path{fill:none;stroke:#ffd34d;stroke-width:3.6;stroke-linecap:round;stroke-linejoin:round}.cps-crack path+path{stroke:#fff;stroke-width:1.3}
.cps-spot[data-card-pack-spot="alt"] .cps-crack g path:first-child{stroke:#ff7ccc}.cps-spot[data-card-pack-spot="alt"] .cps-crack g[data-g="1"] path:first-child{stroke:#5fb8ff}.cps-spot[data-card-pack-spot="alt"] .cps-crack g[data-g="2"] path:first-child{stroke:#ffd34d}
.cps-crack g{opacity:0;animation:cpsOn .06s linear 1010ms forwards}
.cps-spot[data-card-pack-spot="alt"] .cps-crack g{animation-delay:760ms}.cps-spot[data-card-pack-spot="alt"] .cps-crack g[data-g="1"]{animation-delay:1330ms}.cps-spot[data-card-pack-spot="alt"] .cps-crack g[data-g="2"]{animation-delay:1900ms}
.cps-chips{position:absolute;inset:0;z-index:3;opacity:0;transform-origin:50% 42%;animation:cpsToward .62s cubic-bezier(.3,.3,.7,1) 1010ms both}
.cps-spot[data-card-pack-spot="alt"] .cps-chips{animation-delay:760ms}.cps-spot[data-card-pack-spot="alt"] .cps-chips[data-g="1"]{animation-delay:1330ms}.cps-spot[data-card-pack-spot="alt"] .cps-chips[data-g="2"]{animation-delay:1900ms}
.cps-chips>i{position:absolute;width:var(--z);height:calc(var(--z)*.86);clip-path:var(--p);background:linear-gradient(150deg,#a9c6e0,#3b5672 45%,#16263a)}
@keyframes cpsToward{0%{transform:scale(.5);opacity:0}8%{opacity:1}70%{opacity:1}100%{transform:scale(4.6) rotate(24deg);opacity:0}}
.cps-shatter{position:absolute;left:50%;top:calc(50% - var(--th)*.51);width:var(--seal);height:var(--seal);margin:calc(var(--seal)/-2);z-index:3;animation:cpsBreak .8s cubic-bezier(.2,.5,.6,1) both;--from:1.4}
.cps-spot[data-card-pack-spot="alt"] .cps-shatter{--from:2.6}
@keyframes cpsBreak{0%{transform:scale(var(--from));opacity:1}55%{opacity:1}100%{transform:scale(calc(var(--from)*2.3));opacity:0}}
.cps-shatter .wedge{position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 5px #d9a840;clip-path:var(--p);animation:cpsWedge .8s cubic-bezier(.15,.5,.6,1) both}
@keyframes cpsWedge{to{transform:translate(calc(var(--x)*.55),calc(var(--y)*.55)) rotate(var(--w))}}
.cps-shatter .rock{position:absolute;left:calc(50% - var(--z)/2);top:calc(50% - var(--z)/2);width:var(--z);height:calc(var(--z)*.86);clip-path:var(--p);background:linear-gradient(150deg,#a9c6e0,#3b5672 45%,#16263a);animation:rwfRock var(--t) cubic-bezier(.1,.7,.4,1) both}
.cps-spot[data-plan="1"][data-stage="open"] .cps-flip{transition:none}
.cps-spot[data-plan="1"][data-stage="open"] .cps-leap{animation:cpsBornK .76s linear both}
.cps-spot[data-plan="1"][data-card-pack-spot="alt"][data-stage="open"] .cps-leap{animation:cpsBornA 1.05s linear both}
@keyframes cpsBornK{0%{transform:scale(.08) rotateY(-720deg);animation-timing-function:cubic-bezier(.1,.6,.4,1)}58%{transform:translateY(-34px) scale(1.24) rotateY(0);animation-timing-function:cubic-bezier(.7,0,1,.6)}82%{transform:translateY(5px) scale(.97)}100%{transform:none}}
@keyframes cpsBornA{0%{transform:scale(.05) rotateY(-1440deg) rotateZ(-20deg);animation-timing-function:cubic-bezier(.1,.6,.4,1)}56%{transform:translateY(-46px) scale(1.42) rotateY(0) rotateZ(0);animation-timing-function:cubic-bezier(.7,0,1,.5)}78%{transform:translateY(8px) scale(.95)}88%{transform:translateY(-3px) scale(1.01)}100%{transform:none}}
/* ==== 案2 カードから本人が飛び出す ==== */
.cps-spot[data-plan="2"][data-stage="charge"] .cps-leap{animation:cpsKnock .36s ease-in-out .48s 2 both}
.cps-spot[data-plan="2"][data-card-pack-spot="alt"][data-stage="charge"] .cps-leap{animation-iteration-count:3}
@keyframes cpsKnock{0%{transform:none}18%{transform:scale(1.13) rotate(-3deg)}36%{transform:scale(1.06) rotate(3deg)}56%{transform:scale(1.03) rotate(-1.5deg)}100%{transform:none}}
.cps-spot[data-plan="2"] .cps-seal{opacity:.95}.cps-spot[data-plan="2"][data-stage="open"] .cps-spin{opacity:0}
.cps-spot[data-plan="2"]{--land:1200ms}.cps-spot[data-plan="2"][data-card-pack-spot="alt"]{--land:2150ms}
.cps-spot[data-plan="2"][data-stage="open"] .cps-leap{animation:cpsStageCard var(--show) linear both}
@keyframes cpsStageCard{0%{transform:scale(1.1)}18%{transform:scale(1.04)}30%{transform:scale(.8);opacity:1}38%{opacity:0;transform:scale(.7)}76%{opacity:0;transform:scale(.7)}80%{opacity:1;transform:translateY(-26px) scale(1.2);animation-timing-function:cubic-bezier(.7,0,1,.6)}86%{transform:translateY(6px) scale(.96)}100%{transform:none}}
.cps-spot[data-plan="2"]:not([data-mon]) .cps-leap{animation:none}
.cps-hero-mon{position:absolute;z-index:4;left:0;right:0;top:calc(50% - var(--th)*.51 - min(35vh,310px));width:min(98vw,460px);height:min(70vh,620px);margin:0 auto;transform-origin:50% 56%;animation:cpsHeroK var(--show) linear both}
.cps-spot[data-card-pack-spot="alt"] .cps-hero-mon{animation-name:cpsHeroA}
.cps-hero-mon>*{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain}
@keyframes cpsHeroK{0%,20%{transform:scale(.2);opacity:0;animation-timing-function:cubic-bezier(.1,.8,.3,1.1)}24%{opacity:1}36%{transform:translateY(0) scale(1.3)}44%{transform:scale(1.1)}70%{transform:scale(1.18);animation-timing-function:cubic-bezier(.6,0,.9,.5)}79%{transform:scale(.42);opacity:1}81%,100%{transform:scale(.36);opacity:0}}
@keyframes cpsHeroA{0%,15%{transform:scale(.15);opacity:0;animation-timing-function:cubic-bezier(.1,.8,.3,1)}18%{opacity:1}27%{transform:translateY(60px) scale(2.3);animation-timing-function:cubic-bezier(.4,0,.4,1)}37%{transform:translateY(8px) scale(1.42)}72%{transform:translateY(16px) scale(1.62);animation-timing-function:cubic-bezier(.6,0,.9,.5)}79%{transform:scale(.42);opacity:1}81%,100%{transform:scale(.36);opacity:0}}
/* 属性の景色: 地上 = 夕焼けの岩山 / 空 = 雲の上 / 水中 = 光のさす海の底 */
.cps-scene{position:absolute;inset:-4%;overflow:hidden;animation:cpsScene var(--show) linear both}
@keyframes cpsScene{0%,16%{opacity:0;transform:scale(1.25)}24%{opacity:1}30%{transform:scale(1.08)}74%{opacity:1;transform:none}82%,100%{opacity:0}}
.cps-scene>i{position:absolute;inset:0}
.cps-scene[data-type="ground"]{background:radial-gradient(70vmin 60vmin at 50% 42%,#fff0b8,#ffb84d 34%,#0000 70%),repeating-conic-gradient(from 3deg at 50% 42%,#ffe08a59 0 4deg,#0000 4deg 12deg),linear-gradient(#7a1f3d,#e0532c 38%,#ffb347 62%,#8a3a1c)}
.cps-scene[data-type="ground"]>i{background:linear-gradient(#a4482a,#5a1f1c);clip-path:polygon(0 60%,9% 54%,17% 55%,22% 47%,31% 48%,35% 57%,48% 60%,60% 58%,67% 50%,78% 49%,83% 56%,92% 52%,100% 58%,100% 100%,0 100%)}
.cps-scene[data-type="ground"]>i+i{background:linear-gradient(#5c2118,#240a0c);clip-path:polygon(0 80%,12% 75%,20% 70%,29% 78%,42% 84%,58% 85%,70% 78%,80% 71%,88% 76%,100% 72%,100% 100%,0 100%)}
.cps-scene[data-type="air"]{background:radial-gradient(60vmin 60vmin at 50% 36%,#fff,#fff6c2 22%,#8fd6ff00 68%),repeating-conic-gradient(from 4deg at 50% 36%,#ffffff38 0 5deg,#fff0 5deg 15deg),linear-gradient(#1a5fc4,#57b4f5 48%,#d6f1ff)}
.cps-scene[data-type="air"]>i{background:radial-gradient(26% 9% at 12% 74%,#fff 70%,#0000 72%),radial-gradient(30% 11% at 38% 79%,#fff 70%,#0000 72%),radial-gradient(28% 10% at 68% 76%,#fff 70%,#0000 72%),radial-gradient(28% 11% at 94% 73%,#fff 70%,#0000 72%),linear-gradient(#0000 78%,#fff 79%)}
.cps-scene[data-type="air"]>i+i{background:radial-gradient(32% 10% at 4% 90%,#cfeaff 70%,#0000 72%),radial-gradient(34% 11% at 50% 93%,#cfeaff 70%,#0000 72%),radial-gradient(32% 10% at 92% 89%,#cfeaff 70%,#0000 72%)}
.cps-scene[data-type="water"]{background:repeating-conic-gradient(from 150deg at 50% -8%,#b9f6ff66 0 5deg,#0000 5deg 11deg),radial-gradient(70vmin 60vmin at 50% 40%,#b9f6ff,#2fb7e0 40%,#0000 74%),linear-gradient(#19a0d8,#0a5ea8 46%,#062a5e)}
.cps-scene[data-type="water"]>i{background:linear-gradient(#0d5f8f,#06294f);clip-path:polygon(0 70%,8% 62%,14% 72%,24% 78%,40% 83%,60% 82%,74% 77%,84% 66%,90% 71%,100% 60%,100% 100%,0 100%)}
.cps-scene[data-type="water"]>i+i{background:radial-gradient(3px 3px at 22% 40%,#fff,#0000),radial-gradient(5px 5px at 30% 62%,#e6ffff,#0000),radial-gradient(4px 4px at 74% 34%,#fff,#0000),radial-gradient(6px 6px at 82% 56%,#e6ffff,#0000),radial-gradient(4px 4px at 64% 70%,#fff,#0000),radial-gradient(5px 5px at 12% 22%,#e6ffff,#0000)}
.cps-monname{position:absolute;z-index:5;left:0;right:0;bottom:9%;text-align:center;font-size:min(17vw,80px);font-weight:900;line-height:1.1;color:#fff;-webkit-text-stroke:12px #1a0b2e;paint-order:stroke fill;text-shadow:0 5px 0 #1a0b2e;animation:cpsName var(--show) linear both}
@keyframes cpsName{0%,30%{transform:translateX(60vw);opacity:0;animation-timing-function:cubic-bezier(.1,.8,.3,1)}37%{transform:none;opacity:1}72%{transform:translateX(-10px);opacity:1}77%,100%{transform:translateX(-60vw);opacity:0}}
/* ==== かけら・紙吹雪 ==== */
.cps-bits{position:absolute;z-index:3;left:50%;top:42%}
.cps-bits>i,.cps-rain>i{position:absolute;width:var(--z);height:calc(var(--z)*1.35);background:var(--c);clip-path:polygon(30% 0,100% 22%,78% 100%,0 70%)}
:is(.cps-bits,.cps-rain)>i.r{clip-path:none;height:calc(var(--z)*.62)}
.cps-bits>i{margin:calc(var(--z)/-2);animation:cpsBit var(--t) linear var(--d) both}
@keyframes cpsBit{0%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.08,.7,.35,1)}46%{transform:translate(var(--x),var(--y)) rotate(var(--w));opacity:1;animation-timing-function:ease-in}100%{transform:translate(calc(var(--x)*1.12),calc(var(--y) + 190px)) rotate(calc(var(--w)*1.8));opacity:0}}
.cps-rain{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none}
.cps-rain>i{top:-24px;animation:cpsRain var(--t) linear calc(var(--d) + var(--land,820ms) - 300ms) both}
@keyframes cpsRain{0%{transform:none}92%{opacity:1}100%{transform:translate(var(--sx),calc(var(--mh-vh) + 40px)) rotate(var(--w));opacity:0}}
/* ==== 題字: 画面の幅いっぱいの、厚い金属の字 ==== */
.cps-title{position:absolute;z-index:5;left:0;right:0;top:calc(50% + var(--w)*.7 - var(--th)*.62);display:flex;flex-direction:column;align-items:center;--fs:min(calc(94vw/var(--n)),calc(var(--th)*1.02),calc(620px/var(--n)));animation:cpsSlam .46s linear calc(var(--land,620ms) - 40ms) both}
.cps-title b{position:relative;display:block;font-size:var(--fs);line-height:1.12;font-weight:900;letter-spacing:-.03em;white-space:nowrap;color:#3a1c02;-webkit-text-stroke:calc(var(--fs)*.2) #3a1c02;paint-order:stroke fill;text-shadow:0 calc(var(--fs)*.03) 0 #3a1c02,0 calc(var(--fs)*.06) 0 #2c1402,0 calc(var(--fs)*.09) 0 #2c1402,0 calc(var(--fs)*.12) 0 #1a0b00,0 calc(var(--fs)*.17) calc(var(--fs)*.08) #000b}
.cps-title b::before,.cps-title b>span{position:absolute;inset:0;text-shadow:none;-webkit-background-clip:text;background-clip:text;color:transparent}
.cps-title b::before{content:attr(data-w);-webkit-text-stroke:calc(var(--fs)*.1) #fff2b8;color:#fff2b8;paint-order:stroke fill}
.cps-title b>span{-webkit-text-stroke:calc(var(--fs)*.035) #0000;background-image:linear-gradient(180deg,#fffbe0 12%,#ffd24a 38%,#e0930f 49%,#8f4a05 52%,#f0a81e 66%,#ffe98f 84%)}
.cps-title[data-tone="alt"] b{color:#25063f;-webkit-text-stroke-color:#25063f;text-shadow:0 calc(var(--fs)*.03) 0 #25063f,0 calc(var(--fs)*.06) 0 #1b0430,0 calc(var(--fs)*.09) 0 #1b0430,0 calc(var(--fs)*.13) 0 #0f0220,0 calc(var(--fs)*.19) calc(var(--fs)*.08) #000b}
.cps-title[data-tone="alt"] b::before{-webkit-text-stroke-color:#fff;color:#fff}
.cps-title[data-tone="alt"] b>span{background-image:linear-gradient(180deg,#fffffff2 10%,#ffffff73 42%,#2b005a4d 50%,#ffffff00 56%,#ffffff80 90%),linear-gradient(96deg,#ff3d62,#ff9d1f 24%,#22c46a 48%,#1f8dff 72%,#a03dff)}
.cps-title small{margin-top:calc(var(--fs)*.14);padding:4px 18px;border-radius:9px;font-size:16px;font-weight:900;color:#fff;background:#0b1420f2;box-shadow:0 0 0 2px #ffd34d}
@keyframes cpsSlam{0%{transform:scale(3);opacity:0;animation-timing-function:cubic-bezier(.6,0,1,.6)}44%{transform:scale(.94);opacity:1}66%{transform:scale(1.05)}100%{transform:none}}
.cps-spot[data-plan="0"] .cps-title{animation-delay:.1s}
@media(orientation:landscape) and (max-height:600px){.cps-spot.cps-spot{--th:26vh;padding-bottom:calc(var(--th)*.9)}.cps-title small{margin-top:2px;padding:2px 14px;font-size:13px}.cps-monname{bottom:4%;font-size:15vh}}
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
html[data-mh-refresh] [data-card-shop-page]{background:radial-gradient(90% 40% at 50% 0,#4b77a266,#0000 72%),linear-gradient(#0b1522a6,#070d17d9),var(--rf-st,none) 0 0/240px,#1a2c42!important}
.cps-purse{flex:none;margin-bottom:10px;padding:8px;border:2px solid transparent;border-radius:12px;background:linear-gradient(#0b1420,#142235) padding-box,${CPS_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0008}
.cps-purse .cells{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
.cps-purse .cells>span{display:flex;min-width:0;flex-direction:column;align-items:center;padding:0 4px;font-weight:900;text-align:center}.cps-purse .cells>span+span{border-left:1px solid #3a516b}
.cps-purse small{font-size:13px;color:#d5e0ec;white-space:nowrap}.cps-purse b{font-size:22px;line-height:1.2;color:#ffd96a;font-variant-numeric:tabular-nums}.cps-purse em{font-size:12px;font-style:normal;color:#d5e0ec;white-space:nowrap}
.cps-purse [data-on] em{color:#8ff0b4}
.cps-purse .acts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:7px}.cps-purse .acts>.mhg-plate.mhg-plate{width:100%;min-height:44px;margin:0 0 3px;padding:0 4px;font-size:14px;white-space:nowrap}
.cps-purse p{margin-top:5px;text-align:center;font-size:13px;font-weight:900;color:#ffe08a}
html[data-mh-refresh] [data-card-shop-page] .mh-tab.mh-tab{padding:0 1px;font-size:13px;letter-spacing:-.05em}
html[data-mh-refresh] [data-card-shop-page] .mh-tab.mh-tab[aria-selected="false"]{background:linear-gradient(#0006,#0000 45%),#182536;color:#c8d6e6;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #4d6784}
html[data-mh-refresh] [data-card-shop-page] .mh-tab.mh-tab[aria-selected="true"]{background:${cpsStone('#4f7599', 90, 30)}!important}
html[data-mh-refresh] [data-card-shop-page][data-card-shop-page][data-card-shop-page][data-card-shop-page]>.mh-screen-head{background:${cpsStone('#28425f', 40, 10, '#0000')}}
/* 副のボタンも藍の石に(金の主ボタンはそのまま) */
html[data-mh-refresh] :is(.cps,.cps-shop,.cps-purse,.cps-confirm) :is(.mhg-plate.thin,.mhg-chip):not(:disabled){background:${cpsStone('#44627f', 150, 40)}}
/* 中身・提供割合・カタログの窓 */
html[data-mh-refresh] :is([data-card-shop-sheet],[data-card-catalog])>div{border:3px solid transparent;border-radius:16px;overflow:hidden;background:linear-gradient(#142235f2,#0d1826f2) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#22384f,#22384f) padding-box,${CPS_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 16px 30px #000c}
html[data-mh-refresh] :is([data-card-shop-sheet],[data-card-catalog])>div>div:first-child{border-radius:0;color:#fff3cf;font-size:16px;background:${cpsStone('#28425f', 40, 10, '#0000')};border-bottom:2px solid #e0ad45}
html[data-mh-refresh] :is([data-card-shop-sheet],[data-card-catalog]) .bg-sky-400\\/20{border-radius:8px;background:#0b1420;color:#ffe08a;font-size:13px;box-shadow:0 0 0 1px #4d6784}
html[data-mh-refresh] :is([data-card-shop-sheet],[data-card-catalog]) p{font-size:12px;color:#d5e0ec}
html[data-mh-refresh] [data-card-shop-sheet] :is(th,td){border-color:#3a516b;font-size:12px}html[data-mh-refresh] [data-card-shop-sheet] th{background:#28425f;color:#ffe08a}
html[data-mh-refresh] :is([data-card-shop-sheet],[data-card-catalog]) .text-\\[9px\\]{font-size:10px}
html[data-mh-refresh] [data-card-catalog] [role="tab"][aria-selected="false"]{background:#182536!important}
html[data-mh-refresh] [data-card-catalog] [role="tab"]{min-height:40px;padding:0 11px;border-radius:9px;font-size:13px;color:#c8d6e6;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #4d6784}
html[data-mh-refresh] [data-card-catalog] [role="tab"][aria-selected="true"]{background:#ffd34d;color:#1c1405;box-shadow:0 0 0 1.5px #0a0d0c}
.cps-msg{padding:8px;border-radius:9px;text-align:center;font-size:13px;font-weight:900;color:#ffe08a;background:#0b1420}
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
.cps-confirm>div{width:100%;max-width:380px;border:3px solid transparent;border-radius:16px;overflow:hidden;background:linear-gradient(#142235f2,#0d1826f2) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#22384f,#22384f) padding-box,${CPS_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 16px 30px #000c;animation:cpsLabel .24s ease-out both}
.cps-confirm h3{padding:12px 10px;text-align:center;font-size:16px;font-weight:900;color:#fff3cf;background:${cpsStone('#28425f', 40, 10, '#0000')};border-bottom:2px solid #e0ad45}
.cps-confirm .bags{position:relative;height:178px;margin-top:14px}
.cps-confirm .bags img{width:100%}.cps-confirm .bags>span{position:absolute;left:50%;top:4px;width:108px;margin-left:-54px;filter:drop-shadow(0 5px 4px #000a);transform:translateX(calc(var(--k)*52px)) translateY(calc(var(--k)*var(--k)*4px)) rotate(calc(var(--k)*6deg));animation:cpsFan .36s cubic-bezier(.2,.8,.3,1.15) calc(var(--i)*36ms) both}
@keyframes cpsFan{from{transform:translateY(40px) scale(.7);opacity:0}}
.cps-confirm dl{margin:8px 16px 0;padding:8px 14px;border-radius:10px;background:linear-gradient(#0b1420,#142235);box-shadow:inset 0 1px 3px #000,0 0 0 1px #4d6784}
.cps-confirm dl>div{display:flex;justify-content:space-between;align-items:baseline;padding:2px 0;font-weight:900;font-size:13px;color:#d5e0ec;font-variant-numeric:tabular-nums}.cps-confirm dd{font-size:16px;color:#fff}.cps-confirm .use dd{color:#ff9d8f}.cps-confirm .after{margin-top:3px;padding-top:5px;border-top:1px solid #3a516b}.cps-confirm .after dd{font-size:20px;color:#ffd96a}
.cps-confirm dl p{padding-top:4px;font-size:12px;font-weight:700;color:#d5e0ec}
.cps-confirm .acts{display:grid;grid-template-columns:1fr 1.35fr;gap:10px;padding:14px 16px 12px}.cps-confirm .acts>.mhg-plate{width:100%;margin-inline:0}
.cps-stand-bag .art{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
.cps-stand-info .left.one{grid-template-columns:1fr}.cps-stand-info .left strong small{font-size:13px}
.cps-stand-info .chips.one{grid-template-columns:1fr}
.cps-stand.kit .cps-stand-bag{width:100px;height:148px;margin:0}.cps-stand.kit .cps-stand-info>b{font-size:16px}.cps-stand.kit .mhg-plate{margin-top:auto}
@media(max-width:359px){.cps-stand-bag .art{zoom:.78}.cps-purse small{font-size:11px;letter-spacing:-.03em}.cps-purse em{font-size:11px;letter-spacing:-.04em}.cps-purse .acts>.mhg-plate.mhg-plate{font-size:12px}html[data-mh-refresh] [data-card-shop-page] .mh-tab.mh-tab{font-size:11px}.cps-stand-bag{--seal:112px;width:98px;height:160px}.cps-stand{padding:9px;gap:9px}.cps-stand-info>b{font-size:16px}.cps-stand-info .left small{font-size:10px;letter-spacing:-.06em}.cps-shelf>button>img{width:52px;height:85px;margin-top:13px}.cps-buy{grid-template-columns:1fr 1.5fr;gap:8px}.cps-price{font-size:15px;gap:4px}.cps-buy em{margin-left:2px;padding:2px 4px;font-size:10px}}
@media(max-height:600px) and (orientation:portrait){.cps-altar .cps-seal{--seal:250px}.cps-result .cps-hero[data-main]{max-width:118px}.cps-heroes>.cps-seal{--seal:210px}}
@media(max-height:600px) and (orientation:landscape){.cps-altar .cps-seal{--seal:min(250px,62vh)}.cps-bag{margin-top:6px}.cps-result[data-wide] .cps-hero[data-main]{max-width:92px}.cps-result[data-wide]>.cps-heroes{padding:6px 0 0}.cps-result[data-wide]>.cps-heroes>.cps-seal{--seal:150px}.cps-result[data-wide]>.cps-note{align-self:start}.cps-confirm>div{display:grid;max-width:640px;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto}.cps-confirm h3{grid-column:1/3}.cps-confirm .bags{grid-row:2/4;margin-top:12px;height:200px}.cps-confirm .bags>span{left:46%}.cps-confirm dl{align-self:center;margin:8px 14px 0 0}.cps-confirm .acts{padding:10px 14px 10px 0}}
@media(prefers-reduced-motion:reduce){.cps *,.cps *::before,.cps *::after,.cps-shop *,.cps-confirm *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01s!important}.cps-guide::after{display:none}}
`;
// 描く前に1回だけ入れる(もらう演出と同じ。印は読み込みのときに1回だけ読む)
(() => {
  if (typeof document === 'undefined' || !document.head || !cardPackStoneOn()) return;
  try { const el = document.createElement('style'); el.id = 'mh-card-pack-stone-css'; el.textContent = cardPackStoneCss().replace(/\/\*[\s\S]*?\*\//g, ''); document.head.appendChild(el); } catch (_) { /* 入れられなくても、買ったカードは入っている */ }
})();
