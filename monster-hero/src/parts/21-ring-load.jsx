// ロード画面「円盤石の輪」(2026-12-23 社長「この形で進める」)。円盤石のまわりの輪が、進み具合の分だけ光る。形は index.html の .rl-*。
// 使うのは新しいホームの印(homeRefreshOn)が入の時だけ。出すのは本当に待つ所だけで、読み終わったらすぐ消す(ここで待ちを足さない)
//   progress … いまの進み具合(0〜1)を返す関数。戻ることは無いように、いちばん進んだ値を出す
//   delay    … この時間(ms)を超えて待つ時だけ中身を出す。それまでは地の色だけで、場面の絵も読みに行かない
// 台詞は data/assistants.js にある物から、場面に合う物をそのまま使う
const RING_LOAD_SCENES = Object.freeze({
  beat: { name: 'モンヒロビート', bg: 'images/home-refresh/scenes/beat.webp', who: 'mua', face: 'happy', line: '1曲なら、まぢでがんばれる！', tip: 'フリーマッチは最大5人で協力ライブ' },
  card: { name: 'MFバトルカード', bg: 'images/home-refresh/scenes/card.webp', who: 'sorashido', face: 'happy', line: 'MFバトルカードですねー！ 自分、これ大好きなんですよ笑', tip: 'ガッツの安い技を混ぜるとデッキが回りやすい' },
});
function RingLoad({ scene, layout, progress, delay = 0, children }) {
  const s = RING_LOAD_SCENES[scene], root = useRef(null), pct = useRef(null), read = useRef(progress); read.current = progress;
  const [shown, setShown] = useState(delay <= 0);
  useEffect(() => { if (shown) return undefined; const t = setTimeout(() => setShown(true), delay); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!shown) return undefined;
    let best = 0;
    const tick = () => {
      const v = Number(read.current && read.current()); if (Number.isFinite(v)) best = Math.max(best, Math.min(1, v));
      if (root.current) root.current.style.setProperty('--p', best.toFixed(3));
      const text = `${Math.round(best * 100)}%`; if (pct.current && pct.current.textContent !== text) pct.current.textContent = text;
    };
    tick(); const timer = setInterval(tick, 80);
    return () => clearInterval(timer);
  }, [shown]);
  const who = assistantById(s.who);
  return (
    <div ref={root} className={`rl rl-${scene}`} data-ring-load={scene} data-ring-shown={shown ? '1' : undefined} data-layout={layout}>
      {shown && <div className="rl-in">
        <i className="rl-bg" style={{ backgroundImage: `url(${s.bg})` }} aria-hidden="true"></i>
        <b className="rl-mode">{s.name}</b>
        <div className="rl-hero">{children}</div>
        <div className="rl-talk">
          <p className="rl-say"><b>{who ? who.name : ''}</b><span style={JA_WRAP_STYLE}>{jaWrap(s.line)}</span></p>
          {who && <img className="rl-who" src={assistantFullImage(who, s.face)} alt="" draggable={false} decoding="async"/>}
        </div>
        <div className="rl-slab">
          <span className="rl-ring" aria-hidden="true"><i></i></span>
          <p className="rl-tip"><b>豆知識</b><span style={JA_WRAP_STYLE}>{jaWrap(s.tip)}</span></p>
          <strong ref={pct} className="rl-pct">0%</strong>
        </div>
      </div>}
    </div>
  );
}
