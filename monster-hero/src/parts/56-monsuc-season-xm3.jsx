// ==================== モンサク: 作り込んだ季節の行事 その6「そりすべりの丘」(12月・3年目) ====================
// 流れ: 雪の丘 → 題字 → そりが3台落ちてくる → 選ぶ(どの能力を伸ばすか)→ うしろへ引いて放すと、モンスターを乗せたそりがすべる。旗の所で止める(3回。1回ごとに丘を下っていく)
//       → 贈り物を積んだそりがゆれて、はじける → 大成功と成功では、木に灯りがともり、空に光のカーテンと流れ星 → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/xmas(丘・そり・旗は番号17の絵・PR #11362 から tools/success/season-props/xm3_make.py で作る。題字は xm_props.py)/ 音: 1年目と同じ se-xm-* に、そりの音 se-x-festival-sled(社長 r1226-729)
const MSX_XM3_ART = Object.freeze({
  'xm3-tate-0': 'images/success/season/xmas/xm3-tate-0.webp',
  'xm3-tate-1': 'images/success/season/xmas/xm3-tate-1.webp',
  'xm3-yoko-0': 'images/success/season/xmas/xm3-yoko-0.webp',
  'xm3-yoko-1': 'images/success/season/xmas/xm3-yoko-1.webp',
  'title': 'images/success/season/xmas/title-xm3.webp',
  'sled-a': 'images/success/season/xmas/sled-a.webp',
  'sled-b': 'images/success/season/xmas/sled-b.webp',
  'sled-c': 'images/success/season/xmas/sled-c.webp',
  'sled-a-full': 'images/success/season/xmas/sled-a-full.webp',
  'sled-b-full': 'images/success/season/xmas/sled-b-full.webp',
  'sled-c-full': 'images/success/season/xmas/sled-c-full.webp',
  'mittens': 'images/success/season/xmas/mittens.webp',
  'flag-0': 'images/success/season/xmas/flag-yellow.webp',
  'flag-1': 'images/success/season/xmas/flag-red.webp',
  'flag-2': 'images/success/season/xmas/flag-blue.webp',
});
const msxXm3Src = (n) => MSX_XM3_ART[n] || msxXmSrc(n);
// すべる遊びの決まり。far … いっぱいまで引いた時に進む幅(画面の幅に対して)/ at … 旗までの幅(3つ。順番は育成ごと)/ perfect・good … 旗からのずれ(画面の幅に対して)/ tap … これより短く引いただけなら、すべらない / pull … いっぱいまで引くのに要る指の動き(画面の幅に対して・最大px)
const MSX_XM3_PLAY = Object.freeze({ tate: Object.freeze({ far: 0.66, at: Object.freeze([0.32, 0.42, 0.52]), perfect: 0.04, good: 0.115 }), yoko: Object.freeze({ far: 0.58, at: Object.freeze([0.28, 0.37, 0.46]), perfect: 0.026, good: 0.075 }), tap: 0.1, pull: Object.freeze([0.5, 230]), roll: 760 });
const msxXm3Judge = (d, A) => (d <= A.perfect ? 2 : d <= A.good ? 1 : 0);
// 旗までの遠さの順番。育成ごとに決まる(開き直しても同じ)
const msxXm3Order = (id) => { let h = 11; for (const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return [[0, 1, 2], [1, 0, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1]][(h >>> 4) % 5]; };
const msxXm3Layout = (W, H) => {
  const L = msxSeaLayout(W, H, 0.52); const land = L.land; const sw = land ? Math.min(W * 0.15, H * 0.34) : Math.min(W * 0.33, H * 0.2);
  const run = { ...(land ? MSX_XM3_PLAY.yoko : MSX_XM3_PLAY.tate), sw, back: land ? 0.42 : 0.24, x: W * (land ? 0.37 : 0.215), y: H * (land ? 0.71 : 0.795), k: land ? 0.2 : 0.36, mh: sw * 1.12, flag: sw * (land ? 0.95 : 0.8) }; // k … 丘のかたむき(横に1進むと下へ k)/ back … 引いた時に下がる幅。縦は、いちばん遠い旗の先まで画面に入る所が最長
  return { ...L, box: L.box.map((b) => ({ ...b, s: b.s * 1.04 })), big: land ? { x: L.big.x, y: H + 6, s: Math.min(W * 0.33, H * 0.74) } : { x: W / 2, y: H - (L.low ? 2 : 10), s: Math.min(W * 0.78, H * 0.4) }, toy: land ? [{ x: L.big.x - W * 0.19, y: H * 0.42 }, { x: L.big.x + W * 0.19, y: H * 0.42 }] : L.toy, run };
};
function MsxXm3Stage({ P }) {
  const lit = P.opened && P.grade !== 'miss'; const R = P.L.run; const go = P.phase === 'zoom' || P.phase === 'play'; const s = R.mh / P.L.mon.h; const c = P.L.mon; const px = (v) => `${v.toFixed(1)}px`;
  return <><img className="sea-bg" src={msxXm3Src(`xm3-${P.L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-xm3-lit={lit ? 1 : 0}/>
    {go && !P.L.land ? <style>{`.msx-xm.xm3 .xm-aid{translate:${px(P.L.W * 0.4)} ${px(-P.L.H * 0.075)};scale:.86}`}</style> : null /* 縦は、助手が丘の右の上に立つ(出発の所のモンスターと旗が、足を隠さない) */}
    {go ? <style>{`.msx-xm.xm3 .xm-mon{scale:${s.toFixed(3)};translate:${px(R.x - c.x - c.h * 0.5 * (1 - s))} ${px(R.y - R.sw * 0.17 - c.y)}}`}</style> : null}
    {P.phase === 'play' ? <MsxXm3Slope P={P}/> : null}</>;
}
// 丘・そり・旗。動きは、描き直さずに置き場所(transform)だけを1コマごとに書きかえる。モンスターは台の絵(P.mon)を、そりの上へ動かす
function MsxXm3Slope({ P }) {
  const { L, c, calm, fx, mon } = P; const R = L.run; const W = L.W; const order = React.useMemo(() => msxXm3Order(P.run.s.id), []); const now = useRef(P); now.current = P; const el = useRef({}); const deg = (Math.atan(R.k) * 180) / Math.PI; const tilt = L.land ? -(21.4 - deg) : 0;
  const st = useRef(null); if (!st.current) st.current = { mode: 'idle', t: 0, p: 0, d: 0, from: 0, to: 0, cam: 0, i: P.hits.length, puff: 0, wob: 0 };
  useEffect(() => {
    const q = st.current; let raf = 0; let last = performance.now(); const m0 = R.mh / L.mon.h; const at = (i) => R.at[order[Math.min(2, i)]] * W; const put = (e, x, extra = '') => { if (e) e.style.transform = `translate3d(${(R.x + x).toFixed(1)}px,${(R.y + x * R.k).toFixed(1)}px,0)${extra}`; };
    const f = (n) => {
      raf = requestAnimationFrame(f); const dt = Math.min(50, Math.max(0, n - last)); last = n; const p = now.current; q.t += dt; let x = 0; let lean = 0; const E = el.current;
      if (q.mode === 'idle' || q.mode === 'pull') { const s = q.mode === 'pull' ? q.p : 0; q.d += (-s * R.sw * R.back - q.d) * (1 - Math.pow(0.62, dt / 16.7)); x = q.d; lean = -s * 5 + (s > 0.75 && !calm ? Math.sin(n / 28) * 1.1 : 0); }
      if (q.mode === 'slide') { const k = Math.min(1, q.t / q.ms); const e = 1 - Math.pow(1 - k, 2.3); x = q.from + (q.to - q.from) * e; lean = (1 - k) * 4 + (calm ? 0 : Math.sin(n / 46) * 1.6 * (1 - k)); q.puff += dt; if (q.puff > 85 && k < 0.8) { q.puff = 0; if (fx.current && !p.lite) fx.current.puff(R.x + x - R.sw * 0.34, R.y + x * R.k + 2, R.sw * 0.42 * (1.2 - k)); } if (k >= 1) { q.mode = 'stop'; q.t = 0; q.x = q.to; const j = q.j; if (fx.current) { fx.current.puff(R.x + x + R.sw * 0.3, R.y + x * R.k + 4, R.sw * 0.8); if (j === 2) fx.current.spark(R.x + x, R.y + x * R.k - R.flag * 0.6, 26, '#ffd84a', 320); } p.judge(j); } }
      if (q.mode === 'stop') { x = q.x; if (q.t > (calm ? 200 : 620) && q.i < 2) { q.mode = 'roll'; q.t = 0; } }
      if (q.mode === 'roll') { const k = Math.min(1, q.t / (calm ? 60 : MSX_XM3_PLAY.roll)); const e = k * k * (3 - 2 * k); q.cam = q.x * e; x = q.x; if (k >= 1) { q.i += 1; q.mode = 'idle'; q.t = 0; q.cam = 0; q.d = 0; x = 0; p.setExt({ i: q.i }); } }
      const sx = x - q.cam; put(E.sled, sx, ` rotate(${(tilt + lean).toFixed(2)}deg)`); put(E.trk, sx); const jump = q.mode === 'slide' && !calm ? Math.abs(Math.sin(n / 90)) * 4 : 0;
      if (mon.current) mon.current.style.translate = `${(R.x + sx - L.mon.x - L.mon.h * 0.5 * (1 - m0)).toFixed(1)}px ${(R.y + sx * R.k - R.sw * 0.17 - L.mon.y - jump).toFixed(1)}px`;
      [0, 1, 2].forEach((i) => { const e = E[`f${i}`]; if (!e) return; const on = i === q.i ? at(i) - q.cam : i === q.i + 1 && q.mode === 'roll' ? q.x + at(i) - q.cam : null; e.style.opacity = on === null ? 0 : 1; if (on !== null) put(e, on); });
      const L1 = q.mode === 'pull' ? q.p * R.far * W * 0.62 : 0; for (let i = 0; i < 6; i++) { const e = E[`g${i}`]; if (e) { const gx = R.sw * 0.62 + i * R.sw * 0.27; e.style.opacity = L1 > gx - R.sw * 0.3 ? 1 : 0; } }
    };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); if (mon.current) mon.current.style.translate = ''; };
  }, [L.W, L.H]);
  void c; const px = (v) => `${v.toFixed(1)}px`; const set = (k) => (e) => { el.current[k] = e; }; const start = { transform: `translate3d(${px(R.x)},${px(R.y)},0)` };
  P.fx.xm3 = st; // 押す所(MsxXm3Main)と同じ持ち物を見る
  return <>
    <div ref={set('trk')} className="x3-at bk" style={start}><i className="x3-trk" style={{ width: px(W * 1.3), height: px(R.sw * 0.2), transform: `rotate(${deg.toFixed(2)}deg) translate(-100%,-62%)` }}/></div>
    {[0, 1, 2].map((i) => <div key={i} ref={set(`f${i}`)} className="x3-at" style={{ ...start, opacity: 0 }} data-msx-xm3-flag={i}><i className="x3-ring" style={{ width: px(R.good * W * 2), height: px(R.good * W * 0.66), transform: `translate(-50%,-50%) rotate(${(deg * 0.5).toFixed(1)}deg)` }}/><i className="x3-ring in" style={{ width: px(R.perfect * W * 2 + 8), height: px((R.perfect * W * 2 + 8) * 0.36), transform: `translate(-50%,-50%) rotate(${(deg * 0.5).toFixed(1)}deg)` }}/><img src={msxXm3Src(`flag-${i}`)} alt="" draggable={false} style={{ width: px(R.flag), height: px(R.flag), left: px(-R.flag * 0.205), top: px(-R.flag * 0.94 - R.sw * 0.1) }}/></div>)}
    <div className="x3-at" style={start}>{[0, 1, 2, 3, 4, 5].map((i) => { const gx = R.sw * 0.62 + i * R.sw * 0.27; return <i key={i} ref={set(`g${i}`)} className="x3-go" style={{ left: px(gx), top: px(gx * R.k), width: px(R.sw * 0.17), height: px(R.sw * 0.17), transform: `translate(-50%,-50%) rotate(${deg.toFixed(1)}deg)`, opacity: 0 }}/>; })}</div>
    <div ref={set('sled')} className="x3-at" style={start}><i className="sd" style={{ left: px(-R.sw * 0.42), right: 'auto', width: px(R.sw * 0.86), bottom: px(-R.sw * 0.1), height: px(R.sw * 0.2) }}/><img src={msxXm3Src(`sled-${c || 'a'}`)} alt="" draggable={false} style={{ width: px(R.sw), height: px(R.sw), left: px(-R.sw * 0.47), top: px(-R.sw * 0.7) }}/></div>
  </>;
}
// 押す所と、上の字。引く向きは「うしろ」(左上)。キーは押している間だけ力がたまる
function MsxXm3Hit({ P }) {
  const { L, hits, hold } = P; const R = L.run; const A = MSX_XM3_PLAY; const at = useRef(null); const key = useRef(0); const [gone, setGone] = useState(-1); const order = React.useMemo(() => msxXm3Order(P.run.s.id), []); const st = P.fx.xm3; const i = P.ext && Number.isInteger(P.ext.i) ? P.ext.i : P.saved ? P.saved.hits.length : 0;
  const can = hold === null && !P.wait && hits.length < 3 && i === hits.length && gone !== i; const norm = Math.hypot(1, R.k); const full = Math.min(L.W * A.pull[0], A.pull[1]);
  const begin = (e) => { if (e.cancelable) e.preventDefault(); const q = st && st.current; if (!can || !q || q.mode !== 'idle') return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } at.current = [e.clientX, e.clientY]; q.mode = 'pull'; q.p = 0; P.se('grab'); };
  const move = (e) => { const q = st && st.current; if (!at.current || !q || q.mode !== 'pull') return; const w = e.currentTarget.getBoundingClientRect().width || L.W; const z = L.W / w; const d = (-(e.clientX - at.current[0]) - (e.clientY - at.current[1]) * R.k) / norm * z; q.p = Math.max(0, Math.min(1, d / full)); };
  const let_ = () => { const q = st && st.current; at.current = null; if (!q || q.mode !== 'pull') return; if (q.p < A.tap) { q.mode = 'idle'; q.p = 0; return; } const to = q.p * R.far * L.W; q.from = q.d; q.to = to; q.ms = P.calm ? 300 : 620 + 820 * q.p; q.j = msxXm3Judge(Math.abs(to - R.at[order[hits.length]] * L.W) / L.W, R); q.mode = 'slide'; q.t = 0; q.puff = 90; P.se('sled'); P.keep({ hits: [...hits, q.j] }); setGone(hits.length); }; // 放した瞬間に残す(すべる間に閉じても、やり直しにならない)
  const stop = () => { const q = st && st.current; at.current = null; if (q && q.mode === 'pull') { q.mode = 'idle'; q.p = 0; } };
  const kd = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const q = st && st.current; if (e.repeat || !can || !q || q.mode !== 'idle') return; q.mode = 'pull'; q.p = 0; const t0 = performance.now(); const go = () => { if (q.mode !== 'pull') return; q.p = Math.min(1, (performance.now() - t0) / 1500); key.current = requestAnimationFrame(go); }; go(); };
  const ku = (e) => { if (e.key === 'Enter' || e.key === ' ') { cancelAnimationFrame(key.current); let_(); } };
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  return <><button type="button" className="sea-hit" aria-label="うしろへ引いて放すと、そりがすべる" onPointerDown={begin} onPointerMove={move} onPointerUp={let_} onPointerCancel={stop} onLostPointerCapture={() => { if (at.current) let_(); }} onContextMenu={(e) => e.preventDefault()} onKeyDown={kd} onKeyUp={ku} onClick={(e) => e.stopPropagation()} data-msx-season-sled={can ? (R.at[order[hits.length]] / R.far).toFixed(4) : ''} data-pull={Math.round(full)} data-k={R.k} data-n={hits.length}/>
    {can && !hits.length ? <div className="x3-tip" style={{ left: px(R.x + R.sw * 0.1), top: px(R.y + R.sw * (L.land ? 0.34 : 0.42)) }} aria-hidden="true"><img src={msxXm3Src('mittens')} alt="" draggable={false}/></div> : null}
    <div className="xm-cnt x3-cnt" style={L.land ? { left: '34%', right: 0, top: '6px' } : { left: 0, right: 0, top: px(L.talk.top - 6) }}><span>うしろへ引いて放す。旗の所で止める</span><em>{[0, 1, 2].map((k) => <img key={k} className={hits[k] === 2 ? 'g' : hits[k] === 1 ? 'n' : 'x'} src={msxXm3Src(hits[k] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em></div></>;
}
function MsxXm3Main({ P }) {
  const { L, phase, c, opened, panel } = P; const [, tick] = useState(0); useEffect(() => { if (phase === 'play') tick((n) => n + 1); }, [phase]); const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const R = L.run;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (phase === 'play' || (panel && k !== c)) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase !== 'pick' && phase !== 'drop'; if (!go && ['shake', 'open', 'grow', 'keep'].includes(phase)) return null; const T = !go ? B : phase === 'zoom' ? { x: R.x + R.sw * 0.03, y: R.y + R.sw * 0.3, s: R.sw } : L.big; const full = go && phase !== 'zoom';
      return <div key={k} className={`xm-box x3-sled${go ? ' go' : ''}${c && !mine ? ' away' : ''}${opened && mine ? ' op' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/>{opened && mine ? <i className="li"/> : null}<img src={msxXm3Src(`sled-${k}${full ? '-full' : ''}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' && P.fx.xm3 ? <MsxXm3Hit P={P}/> : null}
  </>;
}
MSX_SEASON_DEFS.xm3 = {
  title: 'そりすべりの丘', bgm: 'playXmas', season: 'winter', cls: 'xm3', src: msxXm3Src, se: (n) => (n === 'sled' ? 'audio/se-x-festival-sled.mp3' : `audio/se-xm-${n}.mp3`), ses: [...MSX_XM_SE, 'grab', 'sled'], layout: msxXm3Layout, amb: 'snow', endMs: 1000, shakeMs: 1100,
  art: (land) => [...Object.entries(MSX_XM3_ART).filter(([k]) => !k.startsWith(land ? 'xm3-tate' : 'xm3-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray|goal)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.xmas3.art],
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.72; const f = fx.current; f.paper(L.big.x, y, big ? 130 : grade === 'good' ? 70 : 26); f.spark(L.big.x, y, big ? 46 : 22, big ? '#ffd84a' : '#9fd0ff', big ? 520 : 340); if (big) after(420, () => fx.current && fx.current.paper(L.big.x, y, 60)); },
  Stage: MsxXm3Stage, Main: MsxXm3Main,
  css: `
.msx-xm.xm3:is(.p-zoom,.p-play) .xm-dim{opacity:0}.msx-xm.xm3:is(.p-zoom,.p-play) .xm-cam{transform:none}.msx-xm.xm3 .xm-word{z-index:9}
.msx-xm.xm3 .xm-aid{transform-origin:50% 100%;transition:translate .6s cubic-bezier(.3,1.2,.4,1),scale .6s ease-out}.msx-xm.xm3 .xm-mon{transform-origin:50% 100%}.msx-xm.xm3.p-zoom .xm-mon{transition:translate .56s cubic-bezier(.3,1.2,.4,1),scale .56s ease-out}.msx-xm.xm3.p-play .xm-mon{transition:none}.msx-xm.xm3:is(.p-zoom,.p-play) .xm-mon .sd{opacity:0}.msx-xm.xm3:is(.p-shake,.p-open) .xm-mon{transition:translate .5s ease-out,scale .5s ease-out}
.msx-xm.xm3.p-play .x3-at:not(.bk){z-index:1}.msx-xm.xm3.p-play .xm-mon{z-index:2}.msx-xm.xm3 .x3-at{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}.msx-xm.xm3 .x3-at img{position:absolute;max-width:none}
.msx-xm.xm3 .x3-trk{position:absolute;left:0;top:0;transform-origin:0 0;background:linear-gradient(#8f93d8 0 12%,#c3c5f2 12% 26%,#0000 26% 74%,#8f93d8 74% 86%,#c3c5f2 86%);opacity:.75;-webkit-mask:linear-gradient(90deg,#0000,#000 40%);mask:linear-gradient(90deg,#0000,#000 40%)}
.msx-xm.xm3 .x3-ring{position:absolute;left:0;top:0;border-radius:50%;border:4px solid #ffb52a;background:#ffe08a55;box-shadow:0 0 0 2px #fff8}.msx-xm.xm3 .x3-ring.in{border:0;background:#ff9a1f;box-shadow:0 0 0 3px #fff6d0;animation:x3Ring .7s ease-in-out infinite alternate}@keyframes x3Ring{to{scale:1.22}}
.msx-xm.xm3 .x3-go{position:absolute;background:#ff8a1e;clip-path:polygon(0 0,42% 0,100% 50%,42% 100%,0 100%,56% 50%);filter:drop-shadow(0 0 1px #7a3300)}
.msx-xm.xm3 .x3-sled .in>img{object-fit:contain}.msx-xm.xm3 .x3-sled .sd{bottom:12%;height:14%}.msx-xm.xm3 .x3-sled .li{bottom:44%;height:100%}.msx-xm.xm3 .x3-sled .hit{inset:0 -4% -26%}
.msx-xm.xm3 .x3-tip{position:absolute;z-index:7;width:0;height:0;pointer-events:none}.msx-xm.xm3 .x3-tip img{position:absolute;width:64px;height:64px;max-width:none;margin:-32px;animation:x3Tip 1.8s ease-in-out infinite}@keyframes x3Tip{0%{transform:translate(40px,14px) scale(1.15);opacity:0}18%{opacity:.95;transform:translate(40px,14px)}70%{transform:translate(-58px,-20px);opacity:.95}85%,100%{transform:translate(-58px,-20px) scale(1.25);opacity:0}}
.msx-xm.xm3 .x3-cnt span{text-shadow:0 0 3px #101c5a,0 1px 2px #101c5a,0 0 8px #101c5a}
`,
};
