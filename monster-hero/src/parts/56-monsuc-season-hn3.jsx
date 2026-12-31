// ==================== モンサク: 作り込んだ季節の行事 その9「夜桜ちょうちん」(4月・3年目の花見) ====================
// 流れ: 月夜の丘の大きな桜 → 題字 → 手に持つ提灯が3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ 台につるした4つの提灯がともる順番を覚えて、同じ順に押す(3回。3つ → 4つ → 5つ)
//       → 大きな提灯がゆれて、ともる → 大成功と成功では、桜に提灯の列がともり、空へ小さな提灯が上がる → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx、花見の共通の絵・音は 56-monsuc-season-hn1.jsx
// 4つの提灯は、色だけでなく、形・絵がら・置き場所・音(高さと音色)も違う(色や音だけに頼らず見分けられる)
// 絵: images/success/season/hana(場所は番号17の絵から hn_make.py。提灯・台・題字は、自作の立体 hn3_props.py)/ 音: sound_hn.py の se-hn-lan*・se-hn-turn
const MSX_HN3_ART = Object.freeze({
  'hn3-tate-0': 'images/success/season/hana/hn3-tate-0.webp',
  'hn3-tate-1': 'images/success/season/hana/hn3-tate-1.webp',
  'hn3-yoko-0': 'images/success/season/hana/hn3-yoko-0.webp',
  'hn3-yoko-1': 'images/success/season/hana/hn3-yoko-1.webp',
  'title': 'images/success/season/hana/title-hn3.webp',
  'hold-a': 'images/success/season/hana/hold-a.webp',
  'hold-b': 'images/success/season/hana/hold-b.webp',
  'hold-c': 'images/success/season/hana/hold-c.webp',
  'rack-tate': 'images/success/season/hana/rack-tate.webp',
  'rack-yoko': 'images/success/season/hana/rack-yoko.webp',
  'big-off': 'images/success/season/hana/big-off.webp',
  'big-on': 'images/success/season/hana/big-on.webp',
  'lan-1-off': 'images/success/season/hana/lan-1-off.webp',
  'lan-1-on': 'images/success/season/hana/lan-1-on.webp',
  'lan-2-off': 'images/success/season/hana/lan-2-off.webp',
  'lan-2-on': 'images/success/season/hana/lan-2-on.webp',
  'lan-3-off': 'images/success/season/hana/lan-3-off.webp',
  'lan-3-on': 'images/success/season/hana/lan-3-on.webp',
  'lan-4-off': 'images/success/season/hana/lan-4-off.webp',
  'lan-4-on': 'images/success/season/hana/lan-4-on.webp',
});
const msxHn3Src = (n) => MSX_HN3_ART[n] || msxHnSrc(n);
const MSX_HN3_LAN = Object.freeze(['桜の丸い提灯', '三日月の長い提灯', '星の四角い提灯', 'だんごのひょうたん提灯']); const MSX_HN3_GLOW = Object.freeze(['#ff8fb4', '#ffd24a', '#5fe0c0', '#b79aff']);
// len … 回ごとの、ともる数 / on・off … ともっている時間・次までの間(ms)/ miss … まちがえてよい数。1回目で合えば「ぴったり」、まちがえて見直した後に合えば「いいね」、2回まちがえると「おしい」
const MSX_HN3_PLAY = Object.freeze({ len: Object.freeze([3, 4, 5]), on: Object.freeze([600, 540, 480]), off: 170, miss: 2 });
// 順番(同じ提灯を続けて2回は出さない)
const msxHn3Seq = (n) => { let s = ''; while (s.length < n) { const k = String(1 + Math.floor(Math.random() * 4)); if (k !== s[s.length - 1]) s += k; } return s; };
// 開き直した時の控え(壊れていれば null)。{ q:[回ごとの順番], m:その回でまちがえた数 }
const msxHn3Saved = (o) => (o && Array.isArray(o.q) && o.q.length === 3 && o.q.every((s, i) => typeof s === 'string' && s.length === MSX_HN3_PLAY.len[i] && /^[1-4]+$/.test(s)) ? { q: o.q.slice(), m: Number.isInteger(o.m) && o.m > 0 ? Math.min(MSX_HN3_PLAY.miss - 1, o.m) : 0 } : null);
const msxHn3Layout = (W, H) => {
  const ratio = 0.516; const L = msxSeaLayout(W, H, ratio); const land = L.land; const tw = land ? L.title.w : Math.min(W * 0.86, H * 0.44); const title = land ? L.title : { ...L.title, w: tw, y: (tw * ratio) / 2 + 12 };
  // 提灯の台(R)と、4つの提灯(lan: つるす所と大きさ)。横木の高さは絵(rack-*)の割合
  const R = land ? { x: W * 0.472, y: 44, w: W * 0.528 - 8, h: H - 50 } : { x: 10, y: H * 0.532, w: W - 20, h: H * 0.468 - 8 } /* 草の上に立つ高さにそろえる */; const art = R.h > R.w * 0.93 ? 'rack-tate' : 'rack-yoko'; const top = art === 'rack-tate' ? 0.078 : 0.095;
  const h = Math.min((0.5 - top) * R.h * 1.02, R.w * 0.36 / 0.722); const lan = [0, 1, 2, 3].map((i) => ({ x: R.x + R.w * (i % 2 ? 0.71 : 0.29), y: R.y + R.h * (i < 2 ? top : 0.504), h, w: h * 0.722 }));
  const big = land ? { x: L.big.x + W * 0.03, y: H * 0.985, s: Math.min(W * 0.32, H * 0.68) } : { x: W * 0.5, y: H - 10, s: Math.min(W * 0.72, H * 0.325) };
  return { ...L, title, ...(land ? {} : { dn: Math.max(0, Math.round(title.y + (tw * ratio) / 2 + 10 - H * 0.18)) }), big, rack: { ...R, art }, lan, word: { ...L.word, x: R.x + R.w / 2, y: R.y + R.h * 0.47 },
    toy: land ? [{ x: W * 0.53, y: H * 0.17 }, { x: W * 0.935, y: H * 0.17 }] : [{ x: W * 0.86, y: H * 0.21 }, { x: W * 0.86, y: H * 0.318 }], toyS: land ? L.toyS * 0.9 : Math.min(W * 0.23, H * 0.1) };
};
function MsxHn3Stage({ P }) {
  const { L, phase } = P; const lit = P.opened && P.grade !== 'miss'; const play = phase === 'zoom' || phase === 'play'; const R = L.rack; const px = (v) => `${Math.round(v)}px`;
  return <><MsxHnBack P={P} on={play} foot={0.527} a={0.67} m={0.82} x={0.01}/><MsxHnBack P={P} on={phase === 'shake' || phase === 'open'} foot={0.645} a={0.79} m={0.88} x={-0.01}/>
    <img className="sea-bg" src={msxHn3Src(`hn3-${L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-hn-lit={lit ? 1 : 0}/>
    {play ? <img className="h3-rack" src={msxHn3Src(R.art)} alt="" draggable={false} style={{ left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h) }}/> : null}</>;
}
// 1回ぶん: 見せる(show)→ 押す番(turn)→ まちがえたら、もう一度見せる
function MsxHn3Round({ P, round, kit, m0 }) {
  const { L, calm, fx } = P; const A = MSX_HN3_PLAY; const seq = kit[round]; const st = useRef(null); if (!st.current) st.current = { seq, n: 0, miss: m0, mode: 'wait' }; const T = useRef([]);
  const [lit, setLit] = useState(-1); const [mode, setMode] = useState('wait'); const [n, setN] = useState(0); const [bad, setBad] = useState(-1);
  const after = (ms, f) => T.current.push(setTimeout(f, ms)); const clear = () => { T.current.forEach(clearTimeout); T.current = []; }; const go = (k) => { st.current.mode = k; setMode(k); };
  const keep = () => P.keep({ hits: P.hits, q: kit, m: st.current.miss });
  const light = (i, ms) => { setLit(i); P.se(`lan${i + 1}`); const p = L.lan[i]; if (fx.current) fx.current.spark(p.x, p.y + p.h * 0.52, 7, MSX_HN3_GLOW[i], 190); after(ms, () => setLit((x) => (x === i ? -1 : x))); };
  const show = (wait) => { clear(); st.current.n = 0; setN(0); setLit(-1); setBad(-1); go('show'); const step = A.on[round] + A.off; [...seq].forEach((c, k) => after(wait + k * step, () => light(Number(c) - 1, A.on[round]))); after(wait + seq.length * step + 120, () => { P.se('turn'); go('turn'); }); };
  useEffect(() => { if (P.wait) return undefined; keep(); show(calm ? 500 : 850); return clear; }, [P.wait]);
  const push = (i) => {
    const q = st.current; if (q.mode !== 'turn' || P.paused.current) return; clear(); setLit(-1); setBad(-1);
    if (Number(seq[q.n]) - 1 !== i) { q.miss += 1; setBad(i); P.se('off'); if (q.miss >= A.miss) { go('done'); P.judge(0); return; } go('miss'); keep(); after(calm ? 300 : 700, () => show(450)); return; }
    light(i, 420); q.n += 1; setN(q.n); msxHnHop(P); if (q.n >= seq.length) { go('done'); P.judge(q.miss ? 1 : 2); }
  };
  const px = (v) => `${Math.round(v * 10) / 10}px`; const say = mode === 'turn' || mode === 'done' ? '同じ順に、提灯を押そう' : mode === 'miss' ? 'もう一度、よく見て' : 'ともる順番を、よく見て';
  return <><div className={`h3-lans m-${mode}`} data-msx-season-lamp={round} data-mode={mode} ref={(el) => { if (el) el.__msx = st; }}>{L.lan.map((p, i) => <button key={i} type="button" className={`h3-lan${lit === i ? ' on' : ''}${bad === i ? ' bad' : ''}`} style={{ left: px(p.x - p.w / 2), top: px(p.y), width: px(p.w), height: px(p.h), '--g': MSX_HN3_GLOW[i], '--sd': `${-i * 0.7}s` }} aria-label={MSX_HN3_LAN[i]} data-lan={i + 1}
      onPointerDown={(e) => { if (e.cancelable) e.preventDefault(); push(i); }} onClick={(e) => { e.stopPropagation(); if (e.detail === 0) push(i); }}><span><u/><img src={msxHn3Src(`lan-${i + 1}-off`)} alt="" draggable={false}/><img className="lt" src={msxHn3Src(`lan-${i + 1}-on`)} alt="" draggable={false}/></span></button>)}</div>
    <div className="xm-cnt h3-cnt" style={L.land ? { left: px(L.rack.x), right: '6px', top: '4px' } : { left: 0, right: 0, top: '12px' }}><span className={mode === 'turn' ? 'go' : ''}>{say}</span><div><em>{[0, 1, 2].map((k) => <img key={k} className={P.hits[k] === 2 ? 'g' : P.hits[k] === 1 ? 'n' : 'x'} src={msxHnSrc(P.hits[k] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em><i className="h3-dots" aria-label={`${seq.length}つのうち ${n}つ`}>{[...seq].map((_, k) => <b key={k} className={k < n ? 'on' : ''}/>)}</i></div></div></>;
}
function MsxHn3Play({ P }) {
  const was = useRef(undefined); if (was.current === undefined) was.current = msxHn3Saved(P.saved); const kit = React.useMemo(() => (was.current ? was.current.q : MSX_HN3_PLAY.len.map(msxHn3Seq)), []);
  const from = useRef(P.hits.length); const round = Math.min(2, P.hold !== null ? P.hits.length - 1 : P.hits.length); return <MsxHn3Round key={round} P={P} round={round} kit={kit} m0={round === from.current && was.current ? was.current.m : 0}/>;
}
function MsxHn3Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const B0 = L.big; const R = L.rack;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: R.x + R.w / 2, y: R.y + R.h * 0.78, s: Math.min(R.w, R.h) * 0.56 } : B;
      return <div key={k} className={`xm-box hn-pl${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxHn3Src(`hold-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxHn3Play P={P}/> : null}
    {(phase === 'shake' || opened) && !panel ? <div className={`hn-big h3-big${opened ? ' op' : ''}`} style={{ left: px(B0.x - B0.s / 2), top: px(B0.y - B0.s), width: px(B0.s), height: px(B0.s) }}>{opened ? <i className="gl"/> : <i className="sd"/>}<img src={msxHn3Src(opened ? 'big-on' : 'big-off')} alt="" draggable={false}/></div> : null}
  </>;
}
MSX_SEASON_DEFS.hn3 = {
  title: '夜桜ちょうちん', bgm: 'playHanami', season: 'spring', cls: 'hn hn3', src: msxHn3Src, se: (n) => `audio/se-hn-${n}.mp3`, ses: [...MSX_HN_SE, 'lan1', 'lan2', 'lan3', 'lan4', 'turn'], layout: msxHn3Layout, amb: msxHnAmb, shakeMs: 1200, endMs: 1100, gold: '#ffd84a',
  art: (land) => { msxHnPics(); return [...Object.entries(MSX_HN3_ART).filter(([k]) => !k.startsWith(land ? 'hn3-tate' : 'hn3-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray|goal)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.hana3.art]; },
  onDrop: (f, b) => f.spark(b.x, b.y - b.s * 0.5, 9, '#ffd84a', 200),
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.55; const f = fx.current; f.toss(L.big.x, y, big ? 40 : grade === 'good' ? 24 : 10, msxHnPics(), big ? 880 : 680, L.land ? 26 : 30); f.spark(L.big.x, y, big ? 56 : 24, big ? '#ffb35c' : '#ffd9a0', big ? 560 : 340); if (big) after(420, () => fx.current && fx.current.spark(L.big.x, y, 36, '#ffd84a', 480)); },
  Stage: MsxHn3Stage, Main: MsxHn3Main,
  css: `${MSX_SEASON_DEFS.hn1.css}
.msx-xm.hn3{background:#1a2a6a}.msx-xm.hn3 .xm-word{z-index:9}.msx-xm.hn3 .sd{background:radial-gradient(#06180cb0,#06180c00 70%)}
.msx-xm.hn3 .h3-rack{position:absolute;max-width:none;object-fit:fill;filter:drop-shadow(0 5px 6px #04100899);animation:h3Rack .5s cubic-bezier(.3,1.2,.45,1) both}@keyframes h3Rack{from{transform:translateY(105%)}}
.msx-xm.hn3 .h3-lans{position:absolute;inset:0;z-index:4;pointer-events:none;animation:h3In .4s ease-out both}@keyframes h3In{from{opacity:0;transform:translateY(-16px)}}
.msx .msx-xm.hn3 .h3-lan{position:absolute;margin:0;padding:0;min-height:0;min-width:0;background:none;border:0;box-shadow:none;pointer-events:auto;touch-action:none;cursor:pointer;overflow:visible}
.msx-xm.hn3 .h3-lan>span{position:absolute;inset:0;transform-origin:50% 0;animation:h3Sway 2.8s var(--sd) ease-in-out infinite alternate}@keyframes h3Sway{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}
.msx-xm.hn3 .h3-lan img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:contain}.msx-xm.hn3 .h3-lan .lt{opacity:0;transition:opacity .16s}.msx-xm.hn3 .h3-lan u{position:absolute;left:-55%;right:-55%;top:4%;bottom:-4%;border-radius:50%;opacity:0;transition:opacity .16s;background:radial-gradient(circle,#fffbe0 0,var(--g) 30%,#0000 66%)}
.msx-xm.hn3 .h3-lan.on{z-index:2}.msx-xm.hn3 .h3-lan.on .lt{opacity:1;transition:none}.msx-xm.hn3 .h3-lan.on u{opacity:.85;transition:none}.msx-xm.hn3 .h3-lan.on>span{animation:h3On .34s cubic-bezier(.2,1.6,.4,1) both}@keyframes h3On{0%{transform:scale(1)}45%{transform:scale(1.13)}100%{transform:scale(1.07)}}
.msx-xm.hn3 .h3-lan.bad>span{animation:h3Bad .5s ease-out}@keyframes h3Bad{20%,60%{transform:rotate(-9deg)}40%,80%{transform:rotate(9deg)}}
.msx-xm.hn3 .h3-lans:not(.m-turn) .h3-lan{cursor:default}
.msx-xm.hn3 .h3-cnt span{text-shadow:2px 0 0 #1a1450,-2px 0 0 #1a1450,0 2px 0 #1a1450,0 -2px 0 #1a1450,1.4px 1.4px 0 #1a1450,-1.4px 1.4px 0 #1a1450,1.4px -1.4px 0 #1a1450,-1.4px -1.4px 0 #1a1450,0 0 8px #1a1450}.msx-xm.hn3 .h3-cnt span.go{color:#ffe27a;animation:h3Go .5s cubic-bezier(.2,1.6,.4,1)}@keyframes h3Go{0%{transform:scale(1.35)}}
.msx-xm.hn3 .h3-cnt>div{display:flex;align-items:center;gap:12px;padding:2px 12px 2px 8px;border-radius:9px;background:#140f3cd9;box-shadow:0 0 0 2px #ffcf6a,0 2px 4px #0006}.msx-xm.hn3 .h3-cnt em{flex:none}.msx-xm.hn3 .h3-cnt em img{width:26px;height:26px}.msx-xm.hn3 .h3-cnt em .x{opacity:1;filter:brightness(1.5) saturate(.6)}
.msx-xm.hn3 .h3-dots{display:flex;gap:7px}.msx-xm.hn3 .h3-dots b{width:13px;height:13px;border-radius:50%;box-sizing:border-box;border:2px solid #ffe2a0;background:#0000}.msx-xm.hn3 .h3-dots b.on{background:#ffc93a;box-shadow:0 0 8px #ffc93a}
.msx-xm.hn3 .h3-big{animation-name:hnGrow,h3Shake}@keyframes h3Shake{0%,100%{rotate:-4deg}50%{rotate:4deg}}.msx-xm.hn3 .h3-big{transform-origin:50% 4%}.msx-xm.hn3 .h3-big.op{animation:h3Open .8s cubic-bezier(.2,1.5,.4,1) both}@keyframes h3Open{0%{transform:scale(.7)}50%{transform:scale(1.12) rotate(3deg)}100%{transform:none}}.msx-xm.hn3 .h3-big .gl{inset:-20%;background:radial-gradient(circle,#fff6c8 0,#ffb35caa 40%,#ff8a3a00 68%)}
`,
};
