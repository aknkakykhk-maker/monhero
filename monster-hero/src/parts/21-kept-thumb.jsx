// 一覧に並ぶ小さい絵(2027-01-01 社長「ジャケットとかも出てるのに切り替えたら消えたりする / じかんたったら出てくるけど」)。
// 前は、選ぶ・外すのたびに <img> を作り直していて、もう出ていた絵が消え、電波が遅いと出直すまで1秒近くかかっていた。
// ・いちど出た絵は、控え(KEPT_THUMBS)に持って手放さない。次に作られた <img> は、後回しにせず、その場で(decoding="sync")出す
// ・defer(画面の外なので後から読む)が途中で変わっても <img> を作り直さず、出ている絵の src も外さない。まだの絵は、見張りか、defer が外れた時に入れる
// 使う側は key={src} を付ける(絵の名前が替わった時だけ作り直す)。mark は、見張りが探す印の名前
const KEPT_THUMBS = new Map();
const keptThumbHas = (src) => !!src && KEPT_THUMBS.has(src);
const keepThumb = (src) => { if (!src || KEPT_THUMBS.has(src) || typeof Image === 'undefined') return; const im = new Image(); im.decoding = 'async'; im.src = src; KEPT_THUMBS.set(src, im); };
const KeptThumb = ({ src, defer = false, mark = 'data-kept-thumb', lazy = true, onLoad = null, ...rest }) => {
  const ref = React.useRef(null);
  const [first] = React.useState(() => ({ kept: keptThumbHas(src), now: !defer || keptThumbHas(src) }));
  React.useLayoutEffect(() => { const el = ref.current; if (el && !defer && !el.hasAttribute('src')) el.setAttribute('src', src); }, [defer, src]);
  return <img ref={ref} alt="" {...rest} {...{ [mark]: src }} {...(lazy && !first.kept ? { loading: 'lazy' } : {})} decoding={first.kept ? 'sync' : 'async'} src={first.now ? src : undefined}
    onLoad={(e) => { if (e.currentTarget.getAttribute('src') === src) keepThumb(src); if (onLoad) onLoad(e); }}/>;
};
