// 神殿の儀式の演出と魂格オーラの部品(2026-12-22)。描く所は 43-rite-engine.jsx、見た目は 42-refresh-d.jsx。印 homeRefreshOn() が入の端末だけが使う。
// 見た目だけ。保存・確率・費用・もらえる物には触らない(保存が済んだあとの結果を受け取って見せるだけ)。

// 魂格オーラ。呼ぶ側は今までの SoulRankAura のまま(16-ranking-detail-and-widgets.jsx が印を見て振り分ける)
const RefreshSoulAura = ({ stage, className = '' }) => {
  const ref = useRef(null), big = /is-ceremony/.test(className), still = /is-still/.test(className) || prefersReducedMotion();
  useEffect(() => {
    if (!ref.current) return undefined;
    const seed = Math.random();
    return soulAuraMount(ref.current, { stage, seed, still, size: big ? 320 : 232, px: big ? 480 : 240, sparks: big || /is-battle/.test(className) });
  }, [stage, big, still]);
  return <span className={`mh-soul-aura is-stage-${stage} ${className}`} aria-hidden="true"><canvas ref={ref}/></span>;
};

// 演出の音。飛ばしたら、鳴っている溜めの音も止める
const riteSounds = (list) => {
  const timers = [], live = []; let off = false;
  if (typeof Audio_ !== 'undefined' && Audio_.playSeFile) for (const [ms, src, stopAt] of list) timers.push(setTimeout(() => {
    Promise.resolve(Audio_.playSeFile(src)).then((s) => { if (!s) return; if (off) { s.stop(0.05); return; } live.push(s); if (stopAt) timers.push(setTimeout(() => s.stop(0.08), Math.max(0, stopAt - ms))); }).catch(() => {});
  }, ms));
  return () => { off = true; timers.forEach(clearTimeout); live.forEach((s) => { try { s.stop(0.12); } catch (_) { /* もう終わっている */ } }); };
};

// 円盤石の再生。円盤がCDのように回り、光の柱からモンスターが現れて、結果の札が出る。どこを押しても最後の形へ飛ぶ
const RITE_DISC_ROWS = [['ライフ', 'hp', 'baseHp'], ['ちから', 'atk', 'baseAtk'], ['丈夫さ', 'def', 'baseDef'], ['ガッツ', 'guts', 'baseGuts']];
const RefreshDiscRite = ({ masu, base, onClose }) => {
  const host = useRef(null), skip = useRef(() => {}), [done, setDone] = useState(false), tier = riteDiscTier(masu, base), art = base.imgUrl || base.iconUrl;
  useEffect(() => {
    const el = host.current; let fx = null, raf = 0, start = 0, gone = false, quiet = () => {}, jump = prefersReducedMotion();
    const finish = () => setDone(true);
    skip.current = () => { jump = true; quiet(); if (!fx) return; cancelAnimationFrame(raf); fx.render(fx.T.end); finish(); };
    Promise.all([riteDiscMount(el, { W: el.offsetWidth, H: el.offsetHeight, tier, top: parseFloat(getComputedStyle(el).paddingTop) || 0 }), ...[...el.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))]).then(([made]) => {
      if (gone) { made.free(); return; }
      fx = made; el.setAttribute('data-ready', '1'); if (jump) { fx.render(fx.T.end); finish(); return; }
      const { up, burst } = fx.T;
      quiet = riteSounds([[Math.max(0, up - 940), 'audio/se-ms-big-rise.mp3', up + 40], [burst, 'audio/se-raid-boom.mp3'], [burst, 'audio/se-ms-magic-l.mp3']]);
      const step = (now) => { if (!start) start = now; const t = now - start; fx.render(t); if (t >= fx.T.end) finish(); if (t < fx.rest) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }).catch(() => { if (gone) return; el.setAttribute('data-ready', 'plain'); finish(); }); // 描けない端末は、結果の札だけを出す
    return () => { gone = true; cancelAnimationFrame(raf); quiet(); if (fx) fx.free(); };
  }, []);
  const layer = (n) => <canvas data-rite={n} aria-hidden="true"/>;
  return (
    <div ref={host} data-mh-rite="disc" data-tier={tier} className="mh-rite" role="dialog" aria-modal="true" aria-label={`${masu.name}が誕生しました`} onClick={() => { if (!done) skip.current(); }}>
      <div data-rite="cam">{layer('art')}{layer('face')}{layer('blur')}</div>
      <div data-rite="dim"/><div data-rite="foot"/>
      <div data-rite="cam2">{layer('sheen')}{layer('glow')}</div>
      {layer('back')}<div data-rite="shade"/>
      <img data-rite="mon" src={art} alt="" draggable={false}/><img data-rite="mon" className="is-lit" src={art} alt="" draggable={false}/>
      {layer('front')}<div data-rite="flash"/>
      <div data-rite="result" className="mh-rite-result">
        <div className="mh-rite-name"><b>{masu.name}</b><span>誕生！</span></div>
        <div className="mh-rite-plate">
          <p>基礎値との差</p>
          <div className="mh-rite-stats">{RITE_DISC_ROWS.map(([label, key, baseKey]) => { const value = masu.individualStats[key], gap = value - base[baseKey]; return <div key={key} data-rite-row className={gap > 0 ? 'is-up' : gap < 0 ? 'is-down' : ''}><i>{label}</i><b>{value}</b><u>{gap > 0 ? '+' : gap < 0 ? '−' : '±'}{Math.abs(gap)}</u></div>; })}</div>
        </div>
        <PlateButton wide disabled={!done} onClick={onClose} className="w-full">一覧へ戻る</PlateButton>
      </div>
    </div>
  );
};
