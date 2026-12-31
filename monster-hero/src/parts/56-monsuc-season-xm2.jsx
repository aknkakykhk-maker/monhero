// ==================== モンサク: 作り込んだ季節の行事 その5「プレゼントつかみどり」(12月・2年目) ====================
// 流れ: 雪の町のおもちゃ屋 → 題字 → 袋が3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ 押している間だけ、つかみ棒が右へ動く。放すと降りて包みをつかむ(3回)
//       → 袋がふくらんで、はじける → 大成功と成功では、町じゅうの灯りがともる → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/xmas(自作の立体・tools/success/season-props/xm2_place.py・xm_props.py。字と能力のおもちゃは1年目と同じ物)/ 音: 1年目と同じ se-xm-* に、つかみ棒の2つを足す(sound_xm2.py)
const MSX_XM2_ART = Object.freeze({
  'xm2-tate-0': 'images/success/season/xmas/xm2-tate-0.webp',
  'xm2-tate-1': 'images/success/season/xmas/xm2-tate-1.webp',
  'xm2-yoko-0': 'images/success/season/xmas/xm2-yoko-0.webp',
  'xm2-yoko-1': 'images/success/season/xmas/xm2-yoko-1.webp',
  'title': 'images/success/season/xmas/title-xm2.webp',
  'sack-a-shut': 'images/success/season/xmas/sack-a-shut.webp',
  'sack-a-open': 'images/success/season/xmas/sack-a-open.webp',
  'sack-b-shut': 'images/success/season/xmas/sack-b-shut.webp',
  'sack-b-open': 'images/success/season/xmas/sack-b-open.webp',
  'sack-c-shut': 'images/success/season/xmas/sack-c-shut.webp',
  'sack-c-open': 'images/success/season/xmas/sack-c-open.webp',
  'stall': 'images/success/season/xmas/stall.webp',
  'rail': 'images/success/season/xmas/rail.webp',
  'claw': 'images/success/season/xmas/claw.webp',
  'arm': 'images/success/season/xmas/arm.webp',
  'pack-gold': 'images/success/season/xmas/pack-gold.webp',
  'pack-green': 'images/success/season/xmas/pack-green.webp',
  'pack-blue': 'images/success/season/xmas/pack-blue.webp',
  'pack-violet': 'images/success/season/xmas/pack-violet.webp',
});
const msxXm2Src = (n) => MSX_XM2_ART[n] || msxXmSrc(n);
const MSX_XM2_AR = 1.1875; // 袋の絵の 高さ / 幅
// つかむ遊びの決まり。speed … 1秒に動く幅(画面の幅に対して・1〜3回目)/ perfect・good … 包みの真ん中からのずれ(包みの幅に対して)/ tap … これより短い動きは、押し間違いとして放しても降りない / down・shut・up・carry … 動きの時間(ms)
const MSX_XM2_PLAY = Object.freeze({ speed: Object.freeze([0.36, 0.47, 0.6]), perfect: 0.17, good: 0.46, tap: 0.03, down: 380, shut: 170, up: 360, carry: 460, pack: Object.freeze(['gold', 'blue', 'violet', 'green']) });
const msxXm2Judge = (d) => (d <= MSX_XM2_PLAY.perfect ? 2 : d <= MSX_XM2_PLAY.good ? 1 : 0);
// 狙う包みの順番。育成ごとに決まる(開き直しても同じ)。左から1つ目は、動かす間が無いので1回目には選ばない
const msxXm2Order = (id) => { let h = 7; for (const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } if (a[0] === 0) { a[0] = a[2]; a[2] = 0; } return a.slice(0, 3); };
// 助手とモンスターの顔の前を、つかみ棒が通らない置き方(社長 r1226-733「顔をよけて進める」)。人物は遊んでいる間だけ動く(aid・mon の [横, 縦])
//   縦: 包みを雪の屋台の台にのせ、助手とモンスターはその手前の下に立つ。つかみ棒は台の少し下までしか降りない / 横: つかみ棒は、モンスターの右の端より右だけを動く
const msxXm2Layout = (W, H) => {
  const L = msxSeaLayout(W, H, 0.55); const wide = 0.98; // つかみ棒の、開いた時の幅の半分(包みの幅に対して)
  if (L.land) {
    const s = Math.min(W * 0.082, H * 0.23); const from = W * 0.51; const x0 = W * 0.572; const gap = W * 0.084; const mx = Math.min(0, from - s * wide - W * 0.032 - (L.mon.x + L.mon.h / 2));
    return { ...L, word: { ...L.word, y: H * 0.655 }, big: { x: L.big.x, y: H - 10, s: Math.min(W * 0.3, H * 0.62) }, crane: { s, k: 0.82, floor: H * 0.95, rail: H * 0.2, from, to: x0 + gap * 3.35, x: [0, 1, 2, 3].map((i) => x0 + gap * i), sack: { x: W * 0.933, s: Math.min(W * 0.13, H * 0.33) }, end: from - s * 0.95, aid: [mx * 0.5, 0], mon: [mx, 0] } };
  }
  const s = Math.min(W * 0.185, H * 0.115); const x0 = W * 0.165; const gap = W * 0.172; const floor = H * (L.low ? 0.56 : 0.53); const head = floor + s * 0.3;
  return { ...L, big: { x: W / 2, y: H - (L.low ? 8 : 18), s: Math.min(W * 0.66, H * 0.33) }, crane: { s, k: 1, floor, rail: H * (L.low ? 0.2 : 0.17), from: W * 0.06, to: x0 + gap * 3.35, x: [0, 1, 2, 3].map((i) => x0 + gap * i), sack: { x: W * 0.885, s: W * 0.26 }, end: -W * 0.08, stall: W * 1.02, aid: [0, head - (L.aid.y - L.aid.h)], mon: [0, head + H * 0.075 - (L.mon.y - L.mon.h)] } };
};
function MsxXm2Stage({ P }) {
  const lit = P.opened && P.grade !== 'miss'; const C = P.L.crane; const on = P.phase === 'zoom' || P.phase === 'play'; const v = (q) => `${Math.round(q[0])}px ${Math.round(q[1])}px`; const h = (C.stall || 0) * 0.439;
  return <><img className="sea-bg" src={msxXm2Src(`xm2-${P.L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-xm2-lit={lit ? 1 : 0}/>
    {on ? <style>{`.msx-xm.xm2 .xm-aid{translate:${v(C.aid)}}.msx-xm.xm2 .xm-mon{translate:${v(C.mon)}}`}</style> : null}
    {on && C.stall ? <img className="x2-stall" src={msxXm2Src('stall')} alt="" draggable={false} style={{ left: `${(P.L.W - C.stall) / 2}px`, top: `${C.floor - h * 0.13}px`, width: `${C.stall}px`, height: `${h}px` }}/> : null}</>;
}
// つかみ棒と包み。動きは、描き直さずに置き場所(transform)だけを1コマごとに書きかえる
function MsxXm2Crane({ P }) {
  const { L, c, hits, hold, fx, calm } = P; const C = L.crane; const s = C.s; const A = MSX_XM2_PLAY; const root = useRef(null); const cable = useRef(null); const arms = useRef([]); const packs = useRef([]); const sack = useRef(null);
  const order = React.useMemo(() => msxXm2Order(P.run.s.id), []); const now = useRef(P); now.current = P; const round = Math.min(2, hold !== null ? hits.length - 1 : hits.length); const [busy, setBusy] = useState(false);
  const u = s / 1.25; const rest = C.rail + u * 0.92; const low = C.floor - s * 1.08; // つかみ棒の真ん中の高さ: 待つ所 / 降りた所
  const st = useRef(null); if (!st.current) st.current = { x: C.from, mode: 'idle', t: 0, sway: 0, got: -1, j: 0, went: 0, gone: [0, 1, 2, 3].map((i) => order.slice(0, P.hits.length).includes(i) && P.hits[order.indexOf(i)] > 0), motor: 0 };
  useEffect(() => { // 画面の大きさが変わったら、棒を端へ戻す
    const q = st.current; if (q.mode === 'idle' || q.mode === 'move') { q.x = C.from; q.mode = 'idle'; q.went = 0; } let raf = 0; let last = performance.now();
    const f = (n) => {
      raf = requestAnimationFrame(f); const dt = Math.min(50, Math.max(0, n - last)); last = n; const p = now.current; const i = Math.min(2, p.hits.length); q.t += dt; let y = rest; let open = 24; let vx = 0;
      const go = (m) => { q.mode = m; q.t = 0; };
      if (q.mode === 'move') { const v = A.speed[i] * C.k * L.W * Math.min(1, 0.35 + q.t / 260); vx = v * dt / 1000; q.x += vx; q.went += vx; q.motor += dt; if (q.motor > 190) { q.motor = 0; p.se('crane'); } if (q.x >= C.to) { q.x = C.to; drop(); } }
      else if (q.mode === 'down') { const k = Math.min(1, q.t / A.down); y = rest + (low - rest) * k * k; if (k >= 1) go('shut'); }
      else if (q.mode === 'shut') { y = low; open = 24 - (q.j ? 26 : 12) * Math.min(1, q.t / A.shut); if (q.t >= A.shut) { touch(); go('up'); } }
      else if (q.mode === 'up') { const k = Math.min(1, q.t / A.up); y = low + (rest - low) * (1 - (1 - k) * (1 - k)); open = q.j ? -2 : 12 + 12 * k; if (k >= 1) { q.x0 = q.x; go(q.j ? 'carry' : 'back'); } }
      else if (q.mode === 'carry') { const k = Math.min(1, q.t / A.carry); const e = k * k * (3 - 2 * k); q.x = q.x0 + (C.sack.x - q.x0) * e; open = -2; vx = 6 * Math.sin(k * Math.PI); if (k >= 1) go('let'); }
      else if (q.mode === 'let') { open = Math.min(24, -2 + q.t / 5); if (q.t > 300) { const el = packs.current[q.got]; if (el) el.style.opacity = 0; if (q.got >= 0) q.gone[q.got] = true; q.got = -1; if (sack.current && !calm) sack.current.animate([{ transform: 'none' }, { transform: 'scale(1.12,.86)' }, { transform: 'scale(.95,1.07)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); p.se('drop'); if (p.fx.current) p.fx.current.spark(C.sack.x, C.floor - C.sack.s * 1.02, q.j === 2 ? 26 : 12, q.j === 2 ? '#ffd84a' : '#9fd0ff', q.j === 2 ? 320 : 220); q.x0 = q.x; go('back'); } }
      else if (q.mode === 'back') { const k = Math.min(1, q.t / 340); q.x = q.x0 + (C.from - q.x0) * k * (2 - k); vx = -4 * (1 - k); if (k >= 1) { q.went = 0; go('idle'); setBusy(false); } }
      q.sway += ((-vx * 1.5) - q.sway) * (1 - Math.pow(0.86, dt / 16.7)); const a = q.mode === 'down' || q.mode === 'shut' ? 0 : q.sway + (calm ? 0 : Math.sin(n / 620) * 1.1);
      if (root.current) root.current.style.transform = `translate3d(${q.x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${a.toFixed(2)}deg)`; if (cable.current) cable.current.style.transform = `translate3d(${q.x.toFixed(1)}px,${C.rail}px,0) scaleY(${Math.max(0, y - u * 0.78 - C.rail).toFixed(1)})`;
      arms.current.forEach((el, k) => { if (el) el.style.transform = `${k ? 'scaleX(-1) ' : ''}rotate(${open.toFixed(1)}deg)`; });
      if (q.got >= 0) { const el = packs.current[q.got]; const d = q.mode === 'let' ? (C.floor - C.sack.s * 0.7 - y) * Math.pow(Math.min(1, q.t / 280), 2) : 0; if (el && !q.gone[q.got]) el.style.transform = `translate3d(${(q.x + q.off * (q.mode === 'up' ? 1 - Math.min(1, q.t / A.up) : 0) - s / 2).toFixed(1)}px,${(y - low + C.floor - s + d).toFixed(1)}px,0) rotate(${(a * 0.7).toFixed(2)}deg) scale(${q.mode === 'let' ? (1 - 0.25 * Math.min(1, q.t / 280)).toFixed(2) : 1})`; }
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [L.W, L.H]);
  const drop = () => { const q = st.current; const p = now.current; const i = p.hits.length; if (i > 2) return; const d = q.x - C.x[order[i]]; q.j = msxXm2Judge(Math.abs(d) / s); q.off = -d; q.mode = 'down'; q.t = 0; p.keep({ hits: [...p.hits, q.j] }); setBusy(true); }; // 放した瞬間に残す(降りる間に閉じても、やり直しにならない)
  const touch = () => { const q = st.current; const p = now.current; const i = p.hits.length; const k = order[i]; p.se('grab'); if (q.j) q.got = k; else { const el = packs.current[k]; if (el && !calm) el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `0 ${-s * 0.18}px`, rotate: q.off < 0 ? '-9deg' : '9deg' }, { translate: '0 0', rotate: '0deg' }], { duration: 420, easing: 'ease-out' }); } if (p.fx.current) p.fx.current.puff(q.x, C.floor - 4, s); p.judge(q.j); };
  const can = P.phase === 'play' && hold === null && !busy && !P.wait && hits.length < 3;
  const down = (e) => { if (e.cancelable && e.type !== 'keydown') e.preventDefault(); const q = st.current; if (!can || q.mode !== 'idle') return; try { if (e.pointerId !== undefined) e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } q.mode = 'move'; q.t = 0; q.motor = 190; };
  const up = () => { const q = st.current; if (q.mode !== 'move') return; if (q.went < A.tap * L.W) { q.mode = 'idle'; return; } drop(); };
  const px = (v) => `${Math.round(v * 10) / 10}px`; const aim = order[round]; const rh = Math.max(32, (L.W - C.end) / 17.5);
  return <><img className="x2-rail" src={msxXm2Src('rail')} alt="" draggable={false} style={{ left: px(C.end), top: px(C.rail - rh / 2), height: px(rh) }}/><i ref={cable} className="x2-cable"/>
    <div className="x2-sack" style={{ left: px(C.sack.x - C.sack.s / 2), top: px(C.floor - C.sack.s * MSX_XM2_AR), width: px(C.sack.s), height: px(C.sack.s * MSX_XM2_AR) }}><i className="sd"/><img ref={sack} src={msxXm2Src(`sack-${c}-open`)} alt="" draggable={false}/></div>
    {A.pack.map((k, i) => <div key={k} ref={(el) => { packs.current[i] = el; }} className={`x2-pack${i === aim && hold === null ? ' aim' : ''}`} style={{ width: px(s), height: px(s), ...(st.current.gone[i] ? { opacity: 0 } : null), ...(st.current.got === i ? null : { transform: `translate3d(${px(C.x[i] - s / 2)},${px(C.floor - s)},0)` }) }}>{i === aim && can ? <i className="gl"/> : null}<img src={msxXm2Src(`pack-${k}`)} alt="" draggable={false}/></div>)}
    {can ? <img className="x2-star" src={msxXm2Src('goal-on')} alt="" draggable={false} style={{ left: px(C.x[aim]), top: px(C.floor - s * 1.42), width: px(s * 0.52) }}/> : null}
    <div ref={root} className="x2-claw" style={{ width: px(u * 1.325), height: px(u * 1.62), margin: `${px(-u * 0.81)} 0 0 ${px(-u * 0.6625)}` }}>{[0, 1].map((k) => <span key={k} style={{ left: k ? '70%' : '30%', top: '74%' }}><img ref={(el) => { arms.current[k] = el; }} src={msxXm2Src('arm')} alt="" draggable={false} style={{ width: px(u * 0.982), height: px(u * 1.44), left: px(-u * 0.811), top: px(-u * 0.2) }}/></span>)}<img className="bd" src={msxXm2Src('claw')} alt="" draggable={false}/></div>
    <button type="button" className="sea-hit" aria-label="押している間、つかみ棒が動く。放すとつかむ" onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down(e); } }} onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ') up(); }} onBlur={up} onClick={(e) => e.stopPropagation()} data-msx-season-crane={can ? Math.round(C.x[aim]) : ''} data-n={hits.length} ref={(el) => { if (el) el.__msx = st; }}/>
    <div className="xm-cnt x2-cnt" style={L.land ? { left: '34%', right: 0, top: '6px' } : { left: 0, right: 0, top: px(L.talk.top - 6) }}><span>押している間進む。放すとつかむ</span><em>{[0, 1, 2].map((i) => <img key={i} className={hits[i] === 2 ? 'g' : hits[i] === 1 ? 'n' : 'x'} src={msxXm2Src(hits[i] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em></div></>;
}
function MsxXm2Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (phase === 'play' || (panel && k !== c)) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase !== 'pick' && phase !== 'drop'; if (go === false && ['shake', 'open', 'grow', 'keep'].includes(phase)) return null; const S = L.crane.sack; const T = !go ? B : phase === 'zoom' ? { x: S.x, y: L.crane.floor, s: S.s } : L.big;
      return <div key={k} className={`xm-box x2-bag${go ? ' go' : ''}${c && !mine ? ' away' : ''}${opened && mine ? ' op' : ''}`} style={{ width: px(B.s), height: px(B.s * MSX_XM2_AR), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s * MSX_XM2_AR)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/>{opened && mine ? <i className="li"/> : null}<img src={msxXm2Src(`sack-${k}-${opened && mine ? 'open' : 'shut'}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxXm2Crane P={P}/> : null}
  </>;
}
MSX_SEASON_DEFS.xm2 = {
  title: 'プレゼントつかみどり', bgm: 'playXmas', season: 'winter', cls: 'xm2', src: msxXm2Src, se: (n) => `audio/se-xm-${n}.mp3`, ses: [...MSX_XM_SE, 'crane', 'grab'], layout: msxXm2Layout, amb: 'snow', endMs: 1900, shakeMs: 1100,
  art: (land) => [...Object.entries(MSX_XM2_ART).filter(([k]) => !k.startsWith(land ? 'xm2-tate' : 'xm2-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray|goal)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.xmas2.art],
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.8; const f = fx.current; f.paper(L.big.x, y, big ? 130 : grade === 'good' ? 70 : 26); f.spark(L.big.x, y, big ? 46 : 22, big ? '#ffd84a' : '#9fd0ff', big ? 520 : 340); if (big) after(420, () => fx.current && fx.current.paper(L.big.x, y, 60)); },
  Stage: MsxXm2Stage, Main: MsxXm2Main,
  css: `
.msx-xm.xm2.p-play .xm-dim{opacity:.16}.msx-xm.xm2 .xm-word{z-index:9}.msx-xm.xm2:is(.p-zoom,.p-play) .xm-cam{transform:none}
.msx-xm.xm2 .x2-bag .in>img{object-fit:contain}.msx-xm.xm2 .x2-bag .sd{bottom:0;height:12%}.msx-xm.xm2 .x2-bag .li{bottom:74%;height:90%}.msx-xm.xm2 .x2-bag .hit{inset:-4% -4% -26%}
.msx-xm.xm2 .x2-rail{position:absolute;z-index:4;width:auto;max-width:none;pointer-events:none;animation:x2Rail .4s cubic-bezier(.3,1.3,.5,1)}@keyframes x2Rail{from{transform:translateY(-120px)}}
.msx-xm.xm2 .x2-stall{position:absolute;max-width:none;animation:x2Stall .55s cubic-bezier(.3,1.25,.45,1)}@keyframes x2Stall{from{transform:translateY(70%);opacity:0}}
.msx-xm.xm2 .x2-cable{position:absolute;left:-2px;top:0;z-index:4;width:4px;height:1px;transform-origin:50% 0;background:#ffe6a8;pointer-events:none}
.msx-xm.xm2 .x2-claw{position:absolute;left:0;top:0;z-index:6;transform-origin:50% -20%;pointer-events:none}.msx-xm.xm2 .x2-claw img{position:absolute;max-width:none}.msx-xm.xm2 .x2-claw .bd{inset:0;width:100%;height:100%}.msx-xm.xm2 .x2-claw span{position:absolute;width:0;height:0}.msx-xm.xm2 .x2-claw span img{transform-origin:82.6% 13.9%}.msx-xm.xm2 .x2-claw span:nth-child(2) img{transform-origin:82.6% 13.9%}
.msx-xm.xm2 .x2-pack{position:absolute;left:0;top:0;z-index:5;transform-origin:50% 60%;pointer-events:none}.msx-xm.xm2 .x2-pack img{position:relative;display:block;width:100%;height:100%;object-fit:contain}.msx-xm.xm2 .x2-pack .gl{position:absolute;inset:-34%;border-radius:50%;background:radial-gradient(circle,#fff6c8 0,#ffd84abb 30%,#ffd84a00 68%);animation:xmPul .8s ease-in-out infinite alternate}
.msx-xm.xm2 .x2-star{position:absolute;z-index:5;translate:-50% -50%;pointer-events:none;animation:x2Star .6s ease-in-out infinite alternate}@keyframes x2Star{to{transform:translateY(-22%)}}
.msx-xm.xm2 .x2-sack{position:absolute;z-index:7;pointer-events:none}.msx-xm.xm2 .x2-sack img{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 100%}.msx-xm.xm2 .x2-sack .sd{left:6%;right:6%;bottom:-2%;height:12%}
`,
};
