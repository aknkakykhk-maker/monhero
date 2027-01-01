// 一覧に並ぶ小さい絵(2027-01-01 社長「ジャケットとかも出てるのに切り替えたら消えたりする / じかんたったら出てくるけど」)。
// 前は、選ぶ・外すのたびに <img> を作り直していて、もう出ていた絵が消え、電波が遅いと出直すまで1秒近くかかっていた。
// 決まり: いちど絵が出た枠は、二度と空にしない。
// ・いちど出た絵は、控え(KEPT_THUMBS)に持って手放さない。次に作られた <img> は、後回しにせず、その場で(decoding="sync")出す
// ・defer(画面の外なので後から読む)が途中で変わっても <img> を作り直さず、出ている絵の src も外さない。まだの絵は、見張りか、defer が外れた時に入れる
// ・絵の名前が替わった時は、次の絵が描ける所まで届いてから替える。それまでは、いま出ている絵を残す
// 使う側で key={src} を付けると、上の「残す」が効かず作り直しになる。別の物の行になる所だけ付ける。mark は、見張りが探す印の名前
const KEPT_THUMBS = new Map();
const keptThumbHas = (src) => !!src && KEPT_THUMBS.has(src);
const keepThumb = (src, im = null) => { if (!src || KEPT_THUMBS.has(src) || typeof Image === 'undefined') return; let hold = im; if (!hold) { hold = new Image(); hold.decoding = 'async'; hold.src = src; } KEPT_THUMBS.set(src, hold); };
// 画面を離れる時に、控えを新しい方から max 枚まで減らす(曲が増えても、ほかの画面へ持ち出す物が増えないように)
const KEPT_THUMBS_AWAY = 60;
const trimKeptThumbs = (max = KEPT_THUMBS_AWAY) => { for (const src of [...KEPT_THUMBS.keys()].slice(0, Math.max(0, KEPT_THUMBS.size - max))) KEPT_THUMBS.delete(src); };
// 絵を1枚、描ける所まで取る。取れたら <img> を、取れなければ null を返す
const fetchThumb = (src) => new Promise((resolve) => {
  if (!src || typeof Image === 'undefined') { resolve(null); return; }
  // 受け取ったら知らせ(onload・onerror)を外す。控えに持つ絵の数だけ、監視が残り続けるため
  const im = new Image(), off = () => { im.onload = im.onerror = null; }, end = () => resolve(im); im.decoding = 'async'; im.onload = () => { off(); if (im.decode) im.decode().then(end, end); else end(); }; im.onerror = () => { off(); resolve(null); }; im.src = src;
});
const thumbShown = (el) => !!el && el.complete && el.naturalWidth > 0;
const KeptThumbImg = React.forwardRef(({ src, defer, mark, lazy, onLoad, ...rest }, ref) => {
  const own = React.useRef(null);
  const [first] = React.useState(() => ({ kept: keptThumbHas(src), now: !defer || keptThumbHas(src) }));
  React.useLayoutEffect(() => { const el = own.current; if (el && !defer && !el.hasAttribute('src')) el.setAttribute('src', src); }, [defer, src]);
  return <img ref={(el) => { own.current = el; ref.current = el; }} alt="" {...rest} {...{ [mark]: src }} {...(lazy && !first.kept ? { loading: 'lazy' } : {})} decoding={first.kept ? 'sync' : 'async'} src={first.now ? src : undefined}
    onLoad={(e) => { if (e.currentTarget.getAttribute('src') === src) keepThumb(src); if (onLoad) onLoad(e); }}/>;
});
const KeptThumb = ({ src, defer = false, mark = 'data-kept-thumb', lazy = true, ...rest }) => {
  const ref = React.useRef(null);
  const [shown, setShown] = React.useState(src);
  const now = shown === src || keptThumbHas(src) ? src : shown; // 持っている絵には、その場で替える
  React.useLayoutEffect(() => {
    if (shown === src) return undefined;
    if (now === src || !thumbShown(ref.current)) { setShown(src); return undefined; } // まだ何も出ていない枠は、待たずに替える
    let off = false; fetchThumb(src).then((im) => { if (im) keepThumb(src, im); if (!off) setShown(src); });
    return () => { off = true; };
  }, [src, shown]);
  return <KeptThumbImg key={now} ref={ref} src={now} defer={defer} mark={mark} lazy={lazy} {...rest}/>;
};
// 大きい絵。届くまでは、小さい絵(under)をもう持っていればそれを、無ければいま出ている絵を残す。大きい絵は重いので控えには入れず、出している間だけ持つ
const KeptLargeArt = ({ src, under = '', className = '' }) => {
  const ref = React.useRef(null), held = React.useRef(null), low = under && under !== src ? under : '';
  const [shown, setShown] = React.useState(() => (keptThumbHas(low) ? low : src));
  React.useLayoutEffect(() => {
    if (shown === src) return undefined;
    if (shown !== low && (keptThumbHas(low) || !thumbShown(ref.current))) { setShown(keptThumbHas(low) ? low : src); return undefined; }
    let off = false;
    if (low && shown !== low) fetchThumb(low).then((im) => { if (!im) return; keepThumb(low, im); if (!off) setShown(low); });
    fetchThumb(src).then((im) => { if (off || (!im && keptThumbHas(low))) return; held.current = im; setShown(src); }); // 大きい絵が取れなければ、小さい絵のまま
    return () => { off = true; };
  }, [src, low, shown]);
  return <img key={shown} ref={ref} src={shown} alt="" decoding={keptThumbHas(shown) || held.current ? 'sync' : undefined} data-kept-large={shown === src ? 'full' : 'wait'} className={className}/>;
};
// まだ持っていない小さい絵を、手の空いた時に2枚ずつ先に取っておく。通信を節約する設定の端末・遅すぎる回線ではしない。戻り値は止める関数
const keepThumbsIdle = (list, delayMs = 1500) => {
  const c = typeof navigator !== 'undefined' && (navigator.connection || navigator.webkitConnection); if (c && (c.saveData || /2g$/.test(c.effectiveType || ''))) return () => {};
  const rest = [...new Set(list)].filter((s) => s && !keptThumbHas(s)); let off = false;
  const idle = (f) => (window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 60));
  const next = () => { if (off) return; const src = rest.shift(); if (!src) return; if (keptThumbHas(src)) { next(); return; } fetchThumb(src).then((im) => { if (im) keepThumb(src, im); idle(next); }); };
  const timer = setTimeout(() => { idle(next); idle(next); }, delayMs);
  return () => { off = true; clearTimeout(timer); };
};
