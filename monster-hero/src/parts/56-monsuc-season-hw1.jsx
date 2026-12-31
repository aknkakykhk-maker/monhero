// ==================== モンサク: 作り込んだ季節の行事 その2「かぼちゃのランタン」(10月・1年目) ====================
// 流れ: 夕方のかぼちゃ畑 → 題字 → かぼちゃが3つ転がってくる → 選ぶ(どの能力を伸ばすか)→ 目・目・口を、指で線をなぞってくりぬく(3つ)
//       → 中に火がともる → 顔が光り、大成功と成功では畑じゅうのランタンもともる → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/hw(自作の立体・tools/success/season-props/hw1_place.py・hw_props.py)/ 音: audio/se-hw-*・bgm-monsuc-halloween(自作の合成・同じフォルダの sound_hw.py)
const MSX_HW_ART = Object.freeze({
  'hw1-tate-0': 'images/success/season/hw/hw1-tate-0.webp',
  'hw1-tate-1': 'images/success/season/hw/hw1-tate-1.webp',
  'hw1-yoko-0': 'images/success/season/hw/hw1-yoko-0.webp',
  'hw1-yoko-1': 'images/success/season/hw/hw1-yoko-1.webp',
  'title': 'images/success/season/hw/title-hw1.webp',
  'w-great': 'images/success/season/hw/w-great.webp',
  'w-good': 'images/success/season/hw/w-good.webp',
  'w-close': 'images/success/season/hw/w-close.webp',
  'w-perfect': 'images/success/season/hw/w-perfect.webp',
  'w-nice': 'images/success/season/hw/w-nice.webp',
  'charm1': 'images/success/season/hw/charm1.webp',
  'charm2': 'images/success/season/hw/charm2.webp',
  'charm3': 'images/success/season/hw/charm3.webp',
  'knife': 'images/success/season/hw/knife.webp',
  'pump-a-whole': 'images/success/season/hw/pump-a-whole.webp',
  'pump-a-dark': 'images/success/season/hw/pump-a-dark.webp',
  'pump-a-lit': 'images/success/season/hw/pump-a-lit.webp',
  'pump-b-whole': 'images/success/season/hw/pump-b-whole.webp',
  'pump-b-dark': 'images/success/season/hw/pump-b-dark.webp',
  'pump-b-lit': 'images/success/season/hw/pump-b-lit.webp',
  'pump-c-whole': 'images/success/season/hw/pump-c-whole.webp',
  'pump-c-dark': 'images/success/season/hw/pump-c-dark.webp',
  'pump-c-lit': 'images/success/season/hw/pump-c-lit.webp',
  'cookie-life': 'images/success/season/hw/cookie-life.webp',
  'cookie-pow': 'images/success/season/hw/cookie-pow.webp',
  'cookie-wise': 'images/success/season/hw/cookie-wise.webp',
  'cookie-hit': 'images/success/season/hw/cookie-hit.webp',
  'cookie-eva': 'images/success/season/hw/cookie-eva.webp',
  'cookie-tough': 'images/success/season/hw/cookie-tough.webp',
  'sweet-candy': 'images/success/season/hw/sweet-candy.webp',
  'sweet-lolly': 'images/success/season/hw/sweet-lolly.webp',
  'sweet-corn': 'images/success/season/hw/sweet-corn.webp',
  'sweet-ghost': 'images/success/season/hw/sweet-ghost.webp',
});
const msxHwSrc = (n) => MSX_HW_ART[n] || (n.startsWith('toy-') ? MSX_HW_ART[`cookie-${n.slice(4)}`] : '');
const MSX_HW1_KIND = Object.freeze({ a: { c: '#ff8a14' }, b: { c: '#fff1cf' }, c: { c: '#2f9d63' } });
// くりぬく形(目・目・口)。絵の幅・高さに対する割合を x,y,x,y… と並べた物。tools/success/season-props/hw1-cuts.json(絵と同じ形から書き出す)の写し
const MSX_HW1_CUT = Object.freeze({
  a: [[.272,.517,.269,.524,.267,.53,.266,.538,.268,.544,.272,.549,.279,.551,.285,.551,.292,.551,.299,.551,.306,.55,.312,.549,.319,.549,.326,.548,.333,.547,.339,.546,.346,.546,.353,.545,.359,.544,.366,.544,.373,.543,.38,.542,.386,.54,.393,.538,.398,.534,.403,.529,.405,.523,.406,.515,.405,.508,.403,.501,.401,.495,.399,.488,.396,.481,.394,.474,.391,.468,.388,.461,.386,.454,.383,.448,.381,.441,.378,.434,.376,.428,.373,.421,.371,.414,.368,.407,.366,.401,.363,.395,.359,.388,.354,.383,.348,.382,.342,.386,.337,.391,.334,.397,.33,.403,.327,.409,.324,.416,.32,.422,.317,.428,.314,.435,.311,.441,.307,.448,.304,.454,.301,.46,.298,.467,.294,.473,.291,.479,.288,.485,.285,.492,.282,.498,.278,.504,.275,.511], [.598,.497,.596,.504,.594,.511,.594,.518,.595,.525,.599,.531,.604,.536,.61,.539,.617,.541,.623,.542,.63,.543,.637,.544,.643,.545,.65,.545,.657,.546,.663,.547,.67,.547,.677,.548,.684,.549,.69,.55,.697,.55,.704,.551,.711,.551,.717,.551,.724,.55,.73,.548,.734,.542,.734,.535,.732,.528,.73,.521,.727,.515,.724,.508,.72,.502,.717,.496,.714,.489,.711,.483,.707,.477,.704,.47,.701,.464,.698,.458,.695,.451,.691,.445,.688,.439,.685,.432,.681,.426,.678,.42,.675,.413,.672,.407,.669,.401,.665,.395,.661,.389,.656,.384,.65,.383,.644,.386,.639,.391,.636,.397,.633,.404,.631,.41,.628,.417,.626,.424,.623,.43,.621,.437,.618,.444,.616,.45,.613,.457,.611,.464,.608,.47,.606,.477,.603,.484,.601,.491], [.244,.572,.248,.595,.254,.617,.263,.638,.272,.659,.284,.679,.296,.699,.309,.717,.324,.735,.339,.751,.355,.767,.372,.781,.391,.794,.41,.805,.43,.814,.451,.82,.462,.802,.468,.78,.488,.772,.51,.772,.53,.779,.538,.8,.547,.82,.568,.815,.589,.806,.608,.795,.626,.782,.643,.768,.66,.753,.675,.736,.69,.719,.703,.7,.715,.681,.727,.661,.737,.64,.745,.619,.752,.596,.755,.574,.744,.574,.727,.588,.708,.601,.69,.612,.67,.624,.65,.634,.63,.643,.617,.659,.614,.683,.61,.705,.592,.717,.57,.716,.553,.703,.549,.681,.534,.668,.512,.67,.49,.67,.468,.668,.452,.679,.447,.702,.432,.716,.41,.717,.391,.707,.386,.684,.383,.661,.371,.644,.351,.634,.331,.624,.312,.613,.293,.602,.275,.589,.257,.575]],
  b: [[.435,.446,.435,.438,.434,.43,.433,.422,.431,.415,.429,.407,.427,.4,.424,.393,.421,.386,.417,.379,.413,.373,.408,.367,.403,.362,.397,.357,.391,.353,.384,.35,.377,.348,.37,.347,.362,.347,.355,.348,.348,.35,.342,.353,.335,.357,.33,.362,.324,.367,.32,.373,.315,.379,.311,.386,.308,.393,.305,.4,.303,.407,.301,.415,.299,.422,.298,.43,.298,.438,.297,.446,.298,.453,.298,.461,.299,.469,.301,.476,.303,.484,.305,.491,.308,.498,.311,.505,.315,.512,.32,.518,.324,.524,.33,.529,.335,.534,.342,.538,.348,.541,.355,.543,.362,.544,.37,.544,.377,.543,.384,.541,.391,.538,.397,.534,.403,.529,.408,.524,.413,.518,.417,.512,.421,.505,.424,.498,.427,.491,.429,.484,.431,.476,.433,.469,.434,.461,.435,.453], [.569,.488,.567,.482,.566,.477,.566,.471,.568,.465,.571,.461,.575,.457,.579,.453,.583,.449,.588,.446,.592,.442,.596,.438,.6,.434,.605,.431,.609,.427,.613,.424,.618,.42,.623,.417,.628,.416,.633,.415,.639,.415,.644,.416,.649,.419,.654,.421,.658,.425,.663,.428,.667,.432,.671,.435,.676,.439,.68,.442,.685,.446,.689,.449,.694,.452,.698,.456,.702,.46,.706,.464,.709,.469,.71,.475,.709,.48,.707,.486,.705,.491,.702,.496,.699,.501,.694,.504,.689,.506,.683,.505,.679,.502,.674,.499,.669,.496,.665,.492,.66,.489,.656,.486,.651,.483,.646,.48,.641,.479,.636,.478,.63,.478,.625,.48,.62,.482,.615,.485,.611,.489,.607,.492,.602,.496,.598,.5,.593,.503,.588,.505,.583,.505,.578,.502,.575,.498,.572,.493], [.337,.579,.338,.594,.34,.608,.344,.623,.348,.636,.353,.65,.358,.664,.365,.677,.372,.689,.38,.701,.388,.713,.397,.724,.407,.735,.417,.744,.428,.753,.44,.761,.452,.767,.465,.772,.478,.776,.492,.778,.505,.778,.519,.777,.533,.773,.545,.768,.558,.762,.57,.755,.581,.746,.591,.737,.601,.726,.61,.715,.619,.704,.627,.692,.634,.679,.64,.666,.646,.653,.651,.639,.656,.625,.659,.611,.662,.597,.663,.582,.659,.575,.646,.582,.634,.588,.621,.594,.609,.599,.596,.604,.582,.608,.569,.612,.555,.615,.542,.617,.534,.628,.532,.643,.53,.657,.521,.668,.508,.672,.494,.672,.481,.67,.471,.66,.468,.645,.466,.631,.461,.618,.447,.615,.434,.612,.42,.609,.407,.605,.394,.6,.381,.595,.368,.589,.356,.583,.344,.577]],
  c: [[.312,.453,.308,.444,.303,.436,.297,.428,.289,.422,.281,.418,.272,.415,.263,.414,.254,.415,.245,.418,.236,.422,.229,.428,.222,.435,.217,.443,.213,.452,.211,.462,.211,.472,.212,.482,.215,.491,.22,.5,.226,.508,.232,.515,.239,.522,.246,.528,.254,.534,.261,.54,.269,.546,.277,.551,.284,.557,.292,.563,.3,.569,.307,.575,.314,.582,.321,.589,.326,.597,.329,.603,.331,.593,.335,.584,.34,.576,.345,.568,.351,.56,.357,.552,.364,.545,.37,.537,.376,.53,.383,.522,.389,.515,.395,.507,.4,.499,.405,.491,.409,.482,.413,.472,.415,.463,.415,.453,.414,.443,.411,.433,.406,.425,.4,.417,.393,.411,.385,.406,.376,.403,.367,.401,.357,.402,.348,.403,.34,.407,.332,.413,.325,.42,.32,.428,.316,.437,.313,.446], [.688,.453,.686,.443,.683,.434,.679,.425,.673,.417,.666,.411,.658,.406,.649,.403,.64,.401,.63,.402,.621,.404,.613,.407,.605,.413,.598,.419,.592,.427,.588,.436,.586,.446,.585,.456,.586,.466,.588,.475,.592,.484,.596,.493,.602,.502,.607,.51,.613,.517,.619,.525,.625,.532,.632,.54,.638,.547,.644,.554,.65,.562,.656,.57,.661,.578,.666,.587,.669,.596,.671,.603,.676,.594,.681,.587,.688,.579,.695,.573,.703,.567,.71,.561,.718,.555,.726,.55,.733,.544,.741,.538,.749,.533,.756,.527,.763,.52,.77,.513,.776,.505,.781,.497,.786,.488,.788,.479,.789,.469,.788,.459,.786,.449,.781,.441,.776,.433,.769,.426,.761,.42,.753,.417,.744,.414,.734,.414,.725,.415,.716,.419,.708,.424,.701,.43,.695,.438,.69,.447], [.255,.597,.259,.614,.265,.631,.273,.647,.282,.663,.292,.677,.303,.692,.315,.705,.327,.718,.34,.73,.353,.741,.367,.751,.382,.761,.397,.77,.412,.777,.428,.784,.445,.789,.461,.793,.478,.795,.495,.797,.512,.796,.529,.794,.546,.791,.562,.787,.579,.781,.594,.774,.61,.766,.625,.757,.639,.747,.652,.736,.666,.725,.678,.712,.69,.699,.701,.686,.712,.671,.722,.656,.73,.641,.738,.624,.743,.607,.742,.594,.728,.604,.714,.614,.699,.623,.684,.632,.669,.64,.654,.648,.638,.655,.622,.662,.606,.667,.589,.672,.573,.677,.556,.68,.539,.682,.522,.684,.505,.685,.488,.685,.471,.683,.454,.681,.437,.679,.42,.675,.404,.67,.387,.665,.371,.659,.355,.652,.34,.645,.325,.637,.309,.628,.295,.619,.28,.61,.266,.6]],
});
const MSX_HW1_AR = 0.9375; // かぼちゃの絵の 高さ / 幅
// なぞる遊びの決まり。近さは、かぼちゃの幅に対する割合: reach … これより近ければ切れる / perfect・good … 線からのずれの平均 / cover … 1周のうち切れた割合 / limit … 1つにかけられる時間
const MSX_HW1_PLAY = Object.freeze({ reach: 0.115, perfect: 0.036, good: 0.07, cover: 0.93, limit: 9000 });
const msxHw1Judge = (err, cover) => (cover < 0.6 ? 0 : err <= MSX_HW1_PLAY.perfect && cover >= MSX_HW1_PLAY.cover ? 2 : err <= MSX_HW1_PLAY.good ? 1 : 0);
const msxHw1Pts = (c, i, R) => { const q = MSX_HW1_CUT[c][i]; const P = []; for (let k = 0; k < q.length; k += 2) P.push([R.x + q[k] * R.w, R.y + q[k + 1] * R.h]); return P; };
const msxHw1Poly = (c, i) => { const q = MSX_HW1_CUT[c][i]; let mx = 0; let my = 0; const n = q.length / 2; for (let k = 0; k < q.length; k += 2) { mx += q[k] / n; my += q[k + 1] / n; } const P = []; for (let k = 0; k < q.length; k += 2) { const dx = q[k] - mx; const dy = q[k + 1] - my; const l = Math.hypot(dx, dy) || 1; P.push(`${((q[k] + dx / l * 0.004) * 100).toFixed(1)}% ${((q[k + 1] + dy / l * 0.004) * 100).toFixed(1)}%`); } return { poly: `polygon(${P.join(',')})`, at: `${(mx * 100).toFixed(1)}% ${(my * 100).toFixed(1)}%`, x: mx, y: my }; };
const msxHw1Clip = Object.fromEntries(Object.keys(MSX_HW1_CUT).map((c) => [c, [0, 1, 2].map((i) => msxHw1Poly(c, i))]));
const msxHw1Layout = (W, H) => {
  const L = msxSeaLayout(W, H, 0.53); if (L.land) { const s = Math.min(W * 0.41, H * 0.84); return { ...L, big: { x: L.big.x, y: H - 4, s }, word: { ...L.word, y: H * 0.13 }, toy: [{ x: L.big.x - W * 0.215, y: H * 0.42 }, { x: L.big.x + W * 0.215, y: H * 0.42 }] }; }
  const s = Math.min(W * 0.93, H * 0.46); return { ...L, big: { x: W / 2, y: H - (L.low ? 4 : 12), s }, toy: [{ x: W * 0.19, y: H * 0.44 }, { x: W * 0.81, y: H * 0.44 }] };
};
// こうもりと火の粉(1枚の canvas に描く。こうもりは羽の上げ下げ2枚を先に焼く)
const msxHwBat = (up) => msxXmDot(`bat${up}`, (x, s) => { x.fillStyle = '#23103f'; const c = s / 2; const w = up ? -s * 0.2 : s * 0.12; x.beginPath(); x.moveTo(c, c - s * 0.08); x.lineTo(c + s * 0.05, c - s * 0.15); x.lineTo(c + s * 0.08, c - s * 0.06); [1, -1].forEach((d, k) => { const X = (v) => c + d * v * s; if (k) x.lineTo(X(0.08), c - s * 0.06); x.quadraticCurveTo(X(0.22), c + w - s * 0.1, X(0.48), c + w); x.quadraticCurveTo(X(0.38), c + w * 0.5 + s * 0.04, X(0.33), c + w * 0.4 + s * 0.12); x.quadraticCurveTo(X(0.24), c + s * 0.02, X(0.18), c + s * 0.12); x.quadraticCurveTo(X(0.1), c + s * 0.04, c, c + s * 0.13); if (!k) { x.moveTo(c, c + s * 0.13); x.moveTo(c, c - s * 0.08); x.lineTo(c - s * 0.05, c - s * 0.15); } }); x.fill(); }, 64);
const msxHwAmb = (cx, W, H, t, dt, lite) => {
  for (let i = 0; i < (lite ? 2 : 5); i++) { const T = 11 + i * 2.3; const k = ((t + i * 4.7) % T) / T; const d = i % 2 ? 1 : -1; const x = d > 0 ? -40 + k * (W + 80) : W + 40 - k * (W + 80); const y = H * (0.06 + 0.055 * i) + Math.sin(t * 1.9 + i * 2) * 16; const s = 22 + (i % 3) * 9; cx.globalAlpha = 0.9; cx.drawImage(msxHwBat(Math.sin(t * 15 + i) > 0 ? 1 : 0), x - s / 2, y - s / 2, s, s); }
  const g = msxXmGlow('#ffae3a'); for (let i = 0; i < (lite ? 8 : 20); i++) { const k = (t * (0.035 + (i % 5) * 0.008) + i * 0.137) % 1; const x = ((i * 0.618) % 1) * W + Math.sin(t * 0.7 + i) * 14; const s = 5 + (i % 4) * 3; cx.globalAlpha = Math.sin(k * Math.PI) * (0.45 + 0.4 * Math.sin(t * 3 + i * 1.7)); if (cx.globalAlpha > 0.02) cx.drawImage(g, x, H * (1 - k * 0.72), s, s); }
};
function MsxHw1Stage({ P }) { const lit = P.opened && P.grade !== 'miss'; return <img className="sea-bg" src={msxHwSrc(`hw1-${P.L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-hw-lit={lit ? 1 : 0}/>; }
// 線を指でなぞる所。指の動きは、描き直さずに線の形(d)と道具の場所だけを書きかえる
function MsxHw1Cut({ P, R }) {
  const { c, hits, hold, judge, calm, fx, L } = P; const i = Math.min(2, hold !== null ? hits.length - 1 : hits.length); const on = P.phase === 'play' && hold === null && !P.wait;
  const pts = React.useMemo(() => msxHw1Pts(c, i, R), [c, i, R.x, R.y, R.w]); const N = pts.length; const cut = useRef(null); const tool = useRef(null); const st = useRef(null); const spark = useRef(0);
  const d = `${pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}Z`; const reach = Math.max(26, Math.min(40, R.w * MSX_HW1_PLAY.reach));
  const put = (x, y, a) => { if (tool.current) tool.current.style.transform = `translate3d(${x}px,${y}px,0) rotate(${a}deg)`; };
  const end = (kb) => { const q = st.current; if (!q || q.done) return; q.done = true; const cover = q.cov.reduce((a, b) => a + b, 0) / N; const j = kb ? 1 : msxHw1Judge(q.en ? q.err / q.en / R.w : 1, cover); if (cut.current) cut.current.setAttribute('d', d); const m = msxHw1Clip[c][i]; if (fx.current) { const x = R.x + m.x * R.w; const y = R.y + m.y * R.h; fx.current.spark(x, y, j === 2 ? 34 : 16, j === 2 ? '#ffd84a' : '#ffb27a', j === 2 ? 380 : 240); } judge(j); };
  useEffect(() => { // 手本: さわるまで、道具が線の上を1周して見せる。時間が来たら、そこまでの出来で決める
    if (!on) return undefined; st.current = { cov: new Uint8Array(N), err: 0, en: 0, last: -1, down: false, x: 0, y: 0, done: false }; if (cut.current) cut.current.setAttribute('d', ''); let raf = 0; let last = performance.now(); let t = 0;
    const f = (n) => { raf = requestAnimationFrame(f); t += Math.min(250, Math.max(0, n - last)); last = n; const q = st.current; if (q.done) return; if (t > MSX_HW1_PLAY.limit) { end(); return; } if (!q.down && !calm) { const k = ((t / 2400) % 1) * N; const [x, y] = pts[Math.floor(k) % N]; put(x, y, 24); } };
    if (calm) put(pts[0][0], pts[0][1], 24); raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [on, i, R.x, R.y, R.w]);
  const near = (x, y) => { let b = 0; let bd = 1e9; for (let k = 0; k < N; k++) { const q = (pts[k][0] - x) ** 2 + (pts[k][1] - y) ** 2; if (q < bd) { bd = q; b = k; } } return [b, Math.sqrt(bd)]; };
  const draw = () => { const q = st.current; let s = ''; for (let k = 0; k < N; k++) if (q.cov[k]) { const a = pts[k]; const b = pts[(k + 1) % N]; s += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; } if (cut.current) cut.current.setAttribute('d', s); };
  const at = (e) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; return [(e.clientX - r.left) * z, (e.clientY - r.top) * z]; };
  const step = (x, y) => { const q = st.current; const [k, dist] = near(x, y); if (dist > reach) { q.last = -1; return; } q.err += dist; q.en += 1; q.cov[k] = 1; q.cov[(k + 1) % N] = 1; if (q.last >= 0) { let g = (k - q.last + N) % N; const s = g <= N / 2 ? 1 : -1; if (s < 0) g = N - g; if (g <= 9) for (let v = 0; v <= g; v++) q.cov[(q.last + s * v + N) % N] = 1; } q.last = k; };
  const down = (e) => { if (!on || !st.current) return; if (e.cancelable) e.preventDefault(); const q = st.current; q.down = true; q.last = -1; [q.x, q.y] = at(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } P.se('cut'); step(q.x, q.y); put(q.x, q.y, 24); draw(); };
  const move = (e) => { const q = st.current; if (!on || !q || !q.down || q.done) return; const [x, y] = at(e); const l = Math.hypot(x - q.x, y - q.y); if (l < 1.5) return; const n = Math.max(1, Math.ceil(l / 5)); for (let k = 1; k <= n; k++) step(q.x + (x - q.x) * k / n, q.y + (y - q.y) * k / n); q.x = x; q.y = y; put(x, y, 24 + Math.sin(performance.now() / 45) * 7); draw(); spark.current += l; if (spark.current > 42 && fx.current && q.last >= 0) { spark.current = 0; fx.current.spark(x, y, 4, '#ffb52e', 130); } if (q.cov.reduce((a, b) => a + b, 0) >= N * MSX_HW1_PLAY.cover) end(); };
  const up = () => { if (st.current) { st.current.down = false; st.current.last = -1; } };
  return <>
    <svg className="hw-line" width={L.W} height={L.H} aria-hidden="true"><path className="g" d={d}/><path className="n" d={d} data-msx-hw-line={i}/><path className="c0" d={hold !== null ? d : undefined} ref={cut}/></svg>
    {on ? <img ref={tool} className="hw-knife" src={msxHwSrc('knife')} alt="" draggable={false} style={{ height: `${Math.round(R.w * 0.36)}px` }}/> : null}
    {on ? <button type="button" className="sea-hit" aria-label="線をなぞってくりぬく" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); end(true); } }} onClick={(e) => e.stopPropagation()} data-msx-season-trace={i}/> : null}
  </>;
}
function MsxHw1Main({ P }) {
  const { L, phase, c, hits, hold, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; const R = { w: L.big.s, h: L.big.s * MSX_HW1_AR, x: L.big.x - L.big.s / 2, y: L.big.y - L.big.s * MSX_HW1_AR };
  if (phase === 'in') return null;
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (panel && k !== c) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase !== 'pick' && phase !== 'drop'; const T = go ? L.big : B;
      return <div key={k} className={`xm-box hw-pk${go ? ' go' : ''}${c && !mine ? ' away' : ''}${opened && mine ? ' lit' : ''}`} style={{ width: px(B.s), height: px(B.s * MSX_HW1_AR), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s * MSX_HW1_AR)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms`, '--r': i === 2 ? 1 : -1 }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/>{opened && mine ? <i className="gl"/> : null}<img src={msxHwSrc(`pump-${k}-whole`)} alt="" draggable={false}/>
          {go ? msxHw1Clip[k].map((m, j) => (j < hits.length ? <img key={j} src={msxHwSrc(`pump-${k}-dark`)} alt="" draggable={false} style={{ clipPath: m.poly }}/> : null)) : null}
          {go && (phase === 'shake' || opened) ? <img className={phase === 'shake' ? 'fk' : ''} src={msxHwSrc(`pump-${k}-lit`)} alt="" draggable={false}/> : null}
          {go && hold !== null ? <img key={`p${hits.length}`} className="pc" src={msxHwSrc(`pump-${k}-whole`)} alt="" draggable={false} style={{ clipPath: msxHw1Clip[k][hits.length - 1].poly, transformOrigin: msxHw1Clip[k][hits.length - 1].at, '--s': hits.length % 2 ? -1 : 1 }}/> : null}</div></div>; })}
    {phase === 'play' ? <><MsxHw1Cut P={P} R={R}/><div className="xm-cnt" style={L.land ? { left: px(L.big.x - 200), width: '400px', top: '8px' } : { left: 0, right: 0, top: px(L.talk.top) }}><span>線を指でなぞろう</span><em>{[0, 1, 2].map((i) => <img key={i} className={hits[i] === 2 ? 'g' : hits[i] === 1 ? 'n' : 'x'} src={msxHwSrc(hits[i] ? `pump-${c}-lit` : `pump-${c}-whole`)} alt="" draggable={false}/>)}</em></div></> : null}
  </>;
}
const MSX_HW_SE = Object.freeze(['in', 'drop', 'pick', 'cut', 'hit1', 'hit2', 'hit3', 'good', 'off', 'shake', 'open', 'open-s', 'stat1', 'stat2', 'keep']);
const msxHwPics = () => (msxHwPics.v = msxHwPics.v || ['candy', 'lolly', 'corn', 'ghost'].map((k) => { const i = new Image(); i.src = msxHwSrc(`sweet-${k}`); return i; }));
MSX_SEASON_DEFS.hw1 = {
  title: 'かぼちゃのランタン', bgm: 'playHalloween', season: 'autumn', cls: 'hw hw1', src: msxHwSrc, se: (n) => `audio/se-hw-${n}.mp3`, ses: MSX_HW_SE, layout: msxHw1Layout, amb: msxHwAmb, shakeMs: 1300, dropAt: 520,
  art: (land) => { msxHwPics(); return Object.entries(MSX_HW_ART).filter(([k]) => !k.startsWith(land ? 'hw1-tate' : 'hw1-yoko') && !/^charm[23]$/.test(k)).map(([, u]) => u); },
  onDrop: (f, b) => f.spark(b.x, b.y - 4, 7, '#b0704a', 150),
  onOpen: ({ L, fx, grade, big, after }) => { const y = L.big.y - L.big.s * 0.62; const f = fx.current; f.toss(L.big.x, y, big ? 34 : grade === 'good' ? 18 : 7, msxHwPics(), big ? 900 : 720, L.land ? 34 : 42); f.spark(L.big.x, y + L.big.s * 0.2, big ? 46 : 22, '#ffb52e', big ? 520 : 340); if (big) after(420, () => fx.current && fx.current.toss(L.big.x, y, 20, msxHwPics(), 980, 40)); },
  Stage: MsxHw1Stage, Main: MsxHw1Main,
  css: `
.msx .msx-xm.hw{background:#1b1147}
.msx-xm.hw .xm-dim{background:radial-gradient(130% 62% at 50% 80%,#16082ad9,#16082a99 55%,#16082a22 100%)}.msx-xm.hw.land .xm-dim{background:radial-gradient(60% 110% at 72% 60%,#16082ad9,#16082a88 60%,#16082a00 100%)}.msx-xm.hw.p-play .xm-dim{opacity:.5}
.msx-xm.hw .sd{background:radial-gradient(#1a0620c0,#1a062000 70%)}.msx-xm.hw .xm-cur{background:#ffb27a}
.msx-xm.hw .xm-mem{background:#4a1f86f2;box-shadow:0 3px 0 #1f0a44}.msx-xm.hw .xm-chips>span{background:#2a1050cc}
.msx-xm.hw .hw-pk .in>img{height:100%;object-fit:contain}.msx-xm.hw .hw-pk .sd{left:8%;right:8%;bottom:7%;height:14%}.msx-xm.hw .hw-pk .hit{inset:-4% -2% -36%}
.msx-xm.hw.p-drop .hw-pk .in{animation:hwRoll .95s var(--d,0ms) both}
@keyframes hwRoll{0%{transform:translateX(calc(var(--r)*420%)) rotate(calc(var(--r)*560deg));animation-timing-function:cubic-bezier(.25,.6,.5,1)}62%{transform:translateX(calc(var(--r)*-9%)) rotate(calc(var(--r)*-16deg))}78%{transform:translateX(0) rotate(calc(var(--r)*7deg)) scale(1.04,.95)}100%{transform:none}}
.msx-xm.hw .hw-pk .pc{animation:hwPop .72s cubic-bezier(.3,.1,.7,1) both}@keyframes hwPop{0%{transform:none}22%{transform:scale(1.22) rotate(calc(var(--s)*8deg))}100%{transform:translate(calc(var(--s)*34%),92%) rotate(calc(var(--s)*150deg)) scale(.7);opacity:.2}}
.msx-xm.hw.p-shake .xm-box.go .in{animation:xmSwell 1.3s ease-in both}.msx-xm.hw .hw-pk .fk{animation:hwFire 1.3s linear both}@keyframes hwFire{0%,8%{opacity:0}14%{opacity:.7}24%{opacity:.12}36%{opacity:.8}46%{opacity:.25}60%{opacity:.9}70%{opacity:.5}84%,100%{opacity:1}}
.msx-xm.hw .hw-pk.lit .in{animation:xmPop .5s cubic-bezier(.2,1.5,.4,1)}.msx-xm.hw .hw-pk .gl{position:absolute;inset:-34% -30% -22%;border-radius:50%;background:radial-gradient(circle,#ffd25ae6 0,#ff9a1e99 34%,#ff7a1400 68%);animation:xmPul .7s ease-in-out infinite alternate}
.msx-xm.hw .hw-line{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:visible}.msx-xm.hw .hw-line path{fill:none;stroke-linejoin:round;stroke-linecap:round}
.msx-xm.hw .hw-line .g{stroke:#3a1204;stroke-width:9;opacity:.55}.msx-xm.hw .hw-line .n{stroke:#fff6dc;stroke-width:4;stroke-dasharray:9 8;animation:hwDash .7s linear infinite}@keyframes hwDash{to{stroke-dashoffset:-17}}.msx-xm.hw .hw-line .c0{stroke:#ffc21e;stroke-width:7}
.msx-xm.hw .hw-knife{position:absolute;left:0;top:0;z-index:6;width:auto;max-width:none;margin:0 0 0 -.1px;transform-origin:50% 0;translate:-50% 0;pointer-events:none;filter:none}
.msx-xm.hw .xm-cnt{z-index:7}.msx-xm.hw .xm-cnt span{text-shadow:0 1px 2px #1b0838,0 0 8px #1b0838,0 0 14px #1b0838}.msx-xm.hw .xm-cnt em img{width:36px;height:34px}.msx-xm.hw .xm-cnt .n{filter:none}
`,
};
