// 全画面の一新 D組: 強化の画面(通常強化)の新しい形(2026-12-22 社長「強化の画面とか」)。印 homeRefreshOn() が入の端末だけ。
// 計算・下書き・保存は 65-screen-masu-enhance.jsx のまま。ここは受け取って並べるのと、決まった時の光だけ。
//   主役 = 祭壇に立つ本人と総合力。8項目を1画面に並べ、決めたらその場で光って数字が伸びる(画面を切り替えない)
const RefreshCount = ({ value, ms = 700 }) => {
  const [shown, setShown] = useState(value), from = useRef(value);
  useEffect(() => {
    const a = from.current; from.current = value; if (a === value) return undefined; if (prefersReducedMotion() || value < a) { setShown(value); return undefined; }
    let raf = 0, start = 0; const step = (now) => { if (!start) start = now; const t = riteClamp((now - start) / ms); setShown(Math.round(a + (value - a) * riteOut(t))); if (t < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); setShown(value); };
  }, [value]);
  return <>{shown.toLocaleString()}</>;
};
// 祭壇に立つ本人。burst(番号)が変わるたびに、光の柱・足元の輪・欠片を1回だけ出す
const RefreshEnhanceStage = ({ masu, base, stage, burst = 0, tone = 1, children }) => {
  const box = useRef(null), art = base.imgUrl || base.iconUrl, colors = getMasuColors(masu);
  useEffect(() => {
    const el = box.current; if (!burst || !el || prefersReducedMotion()) return undefined;
    const W = el.offsetWidth, H = el.offsetHeight, DP = Math.min(1.5, window.devicePixelRatio || 1), [c0, cA] = RITE_TONE[tone], m = el.querySelector('.mh-enh-mon'), lit = el.querySelector('.mh-enh-lit');
    const cs = ['back', 'front'].map((n) => { const c = el.querySelector(`.mh-enh-${n}`); c.width = Math.round(W * DP); c.height = Math.round(H * DP); return c; }), X = m.offsetLeft + m.offsetWidth / 2, feet = m.offsetTop + m.offsetHeight, R = m.offsetHeight * .5;
    const o = { X, Y: feet - R, R, feet, c0, col: (i) => (i % 3 ? cA : c0) }; let raf = 0, start = 0;
    const clear = () => { lit.style.opacity = 0; for (const c of cs) { c.width = 0; c.height = 0; } };
    const step = (now) => { if (!start) start = now; const t = now - start, [b, f] = cs.map((c) => { const x = c.getContext('2d'); x.setTransform(DP, 0, 0, DP, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; return x; });
      riteBurstLight(b, o, t); riteBurstShards(f, o, t); lit.style.opacity = .85 * (1 - riteSeg(t, 60, 420)); if (t < 1150) raf = requestAnimationFrame(step); else clear(); };
    raf = requestAnimationFrame(step); return () => { cancelAnimationFrame(raf); clear(); };
  }, [burst]);
  return <div ref={box} data-mh-enh-stage className="mh-enh-stage w-full max-w-md mx-auto">
    <ShrunkArt src={TEMPLE_ALTAR_SRC} maxHeight={420} className="mh-enh-bg"/>
    <canvas className="mh-enh-back" aria-hidden="true"/>
    <div className={`mh-enh-mon${stage > 0 ? ' mh-reincarnate-stack' : ''}`}>
      <DyedMonsterImage baseId={masu.baseId} src={art} alt={masu.name} masuColors={colors} className="w-full h-full object-contain"/>
      <div className="mh-enh-lit" aria-hidden="true"><DyedMonsterImage baseId={masu.baseId} src={art} alt="" masuColors={[]} className="w-full h-full object-contain"/></div>
      <SoulRankAura soulRankStage={stage} className="is-enhance"/>
    </div>
    <canvas className="mh-enh-front" aria-hidden="true"/>
    {children}
  </div>;
};
// 1項目。1段目 = 名前と「いま → 強化後」、右 = − 数 ＋。上がる行は石が明るくなる
const RefreshEnhanceRow = ({ row, pulse }) => <div className={`mh-enh-row${row.added > 0 ? ' is-up' : ''}${pulse ? ' is-pulse' : ''}`} style={row.accent ? { '--e': row.accent } : undefined}>
  <span className="mh-enh-label">{row.label}</span>
  <span className="mh-enh-value"><b>{row.before}</b>{row.added > 0 && <><i aria-hidden="true">▶</i><strong>{row.after}</strong></>}{row.pips && <em aria-hidden="true">{row.pips.map((p, i) => <s key={i} className={p}/>)}</em>}</span>
  <PressRepeatButton aria-label={`${row.name}を減らす`} disabled={row.added <= 0} onPress={row.onDown} className="mh-enh-btn">−</PressRepeatButton>
  <input data-direct-point-input={row.inputId} aria-label={`${row.name}の振り分けポイントを直接入力`} type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="off" disabled={row.locked} value={row.added} onFocus={(e) => e.currentTarget.select()} onChange={(e) => row.onExact(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}/>
  <PressRepeatButton aria-label={`${row.name}を増やす`} disabled={!row.canAdd} onPress={row.onUp} className="mh-enh-btn is-add">＋</PressRepeatButton>
</div>;
// 画面の中身(見出しの下から足のボタンまで)。通常強化と超越強化で同じ形を使う。
//   tone = 光の色(0 青 / 1 金)。tools = 下に並べるボタン。onApply は、保存できたら true(待つものでもよい)
const RefreshEnhanceBody = ({ masu, base, points, planLeft, planUsed, apt, stats, unit, onUnit, power, nextPower, pointLabel = '強化P', tone = 1, lead, tools = [], notes = [], intro = null, scene = 'masuEnhance', commitText, commitProps = {}, onApply, onClear, emptyNote, pointProps = {}, unitProps = () => ({}) }) => {
  const progress = normalizeMasuProgression(masu), lvl = masuBondLevelInfo(masu), [burst, setBurst] = useState({ n: 0, keys: [] }), quiet = useRef(() => {}), busy = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; quiet.current(); }; }, []);
  const apply = async () => {
    if (busy.current) return; busy.current = true; // 保存を待つ間の二重押しを止める
    try { const keys = [...apt, ...stats].filter((r) => r.added > 0).map((r) => r.id); if (!(await onApply()) || !alive.current) return; quiet.current(); quiet.current = riteSounds([[0, 'audio/se-bt-holy-hit.mp3'], [40, 'audio/se-ms-magic-s.mp3']]); setBurst((b) => ({ n: b.n + 1, keys })); } finally { busy.current = false; }
  };
  const rows = (list) => list.map((r) => { const hit = burst.keys.includes(r.id); return <RefreshEnhanceRow key={`${r.id}:${hit ? burst.n : 0}`} row={r} pulse={hit}/>; });
  return <>
    <RefreshEnhanceStage masu={masu} base={base} stage={progress.soulRankStage} burst={burst.n} tone={tone}>
      <div className="mh-enh-info">
        <h3>{masu.name}</h3>
        <p>{lead || <>絆Lv <b>{lvl.level}</b> / {progress.levelCap}</>}</p>
        <div className="mh-enh-power"><small>総合力</small><b><RefreshCount value={power}/></b>{nextPower > power && <span><i aria-hidden="true">▶</i>{nextPower.toLocaleString()}<u>+{(nextPower - power).toLocaleString()}</u></span>}</div>
        <div {...pointProps} className="mh-enh-points"><small>{pointLabel}</small><b>{planLeft.toLocaleString()}</b>{planUsed > 0 && <small>/ {points.toLocaleString()}</small>}</div>
      </div>
    </RefreshEnhanceStage>
    <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto mh-enh-list${tone ? '' : ' is-sky'}`}>
      {points > 0 && <div className="mh-enh-units" role="group" aria-label="振り分け単位">{[1, 5, 10, 100, 'MAX'].map((u) => <button type="button" key={u} {...unitProps(u)} aria-pressed={unit === u} onClick={() => onUnit(u)}>{u === 'MAX' ? 'MAX' : `${u}P`}</button>)}</div>}
      <div className="mh-enh-rows">{rows(stats)}</div><div className="mh-enh-rows">{rows(apt)}</div>
      {points <= 0 && emptyNote && <p className="mh-enh-note">{emptyNote}</p>}
      {intro}
      {tools.length > 0 && <div className={`mh-enh-tools is-${Math.min(3, tools.length)}`}>{tools.map(({ key, text, sub, ...rest }) => <PlateButton key={key} thin {...rest}>{text}{sub && <small>{sub}</small>}</PlateButton>)}</div>}
      {notes.filter(Boolean).map((n, i) => <div key={i} className="mh-enh-join">{n}</div>)}
      <AssistantBubble scene={scene} compact/>
    </div>
    {points > 0 && <div className={`${SCREEN_FOOTER_CLASS} w-full max-w-md mx-auto mh-enh-foot`} aria-label="強化の確定操作">
      <PlateButton thin disabled={planUsed <= 0} onClick={onClear}>取り消す</PlateButton>
      <PlateButton wide disabled={planUsed <= 0} onClick={apply} {...commitProps}>{planUsed > 0 ? commitText : '振り分けてください'}</PlateButton>
    </div>}
  </>;
};
// 初めて開いた人への、オート強化の案内
const RefreshEnhanceIntro = ({ onAuto, onDismiss }) => <div className="mh-enh-intro"><b>毎回手で振るのが大変なら</b><p>どこまで上げるかと順番を決めておくと、ポイントが入るたびに自動で振られます。</p><div><PlateButton thin onClick={onDismiss}>あとで</PlateButton><PlateButton thin onClick={onAuto}>オート強化を決める</PlateButton></div></div>;

// 祭壇に立つ本人を頭に置く形(オート強化・魂格特性・お布施で共用)。watch の数字が増えたら、その場で光らせる
const RefreshTempleHead = ({ masu, base, sub, bigLabel, big, chips = [], watch = 0, tone = 1 }) => {
  const last = useRef(watch), [burst, setBurst] = useState(0);
  useEffect(() => { if (watch > last.current) setBurst((n) => n + 1); last.current = watch; }, [watch]);
  return <RefreshEnhanceStage masu={masu} base={base} stage={normalizeMasuProgression(masu).soulRankStage} burst={burst} tone={tone}>
    <div className="mh-enh-info"><h3>{masu.name}</h3><p>{sub}</p>
      <div className="mh-enh-power"><small>{bigLabel}</small><b>{typeof big === 'number' ? <RefreshCount value={big}/> : big}</b></div>
      <div className="mh-enh-chips">{chips.map(([k, v]) => <div key={k} className="mh-enh-points"><small>{k}</small><b>{v}</b></div>)}</div>
    </div>
  </RefreshEnhanceStage>;
};
// 札の中に置く。value が増えた時に、札の上を光が1回走る
const RefreshGainLight = ({ value }) => { const last = useRef(value), [n, setN] = useState(0); useEffect(() => { if (value > last.current) setN((x) => x + 1); last.current = value; }, [value]); return n > 0 ? <span key={n} className="mh-gain-light" aria-hidden="true"/> : null; };
