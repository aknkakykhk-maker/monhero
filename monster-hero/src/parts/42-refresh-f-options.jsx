// モンヒロビートのオプション(全画面の一新 F組・公開の印 homeRefreshOn() が入の時だけ)
// 2026-12-22 社長「モンビーのオプションも使いづらいから改良してね」。見本を見て「この形で作る」・最初の8つは「この8つでよい」。
// 記録: docs/progress/beat-options-2026-12-22/(項目の一覧 ITEMS.md)
//
// ・真ん中に、本物の演奏画面(RhythmTapTest・自動で叩く見本)を縮めて流し続ける。変えたその場で、見本の速さ・大きさ・線・字・音が変わる
// ・最初の画面は、よく使う8つだけ。両わきの「−」「＋」は、押すと小さく・押し続けると速く変わる。数字を押すと、つまみと大きい刻みが出る
// ・残りの項目は8つの棚へ。行の中身(変える部品・説明)は 29-rhythm-screens.jsx の RhythmOptions の物をそのまま使う(保存キー・値・既定は変えない)
// ・見本は、画面を閉じた時・アプリを裏へ回した時に必ず外す(絵も音も止まる)

// 棚と、新しい名前。左が いまの名前(RhythmOptions の field の題。演出を1つずつ選ぶ物は fx:<キー>)・右が新しい名前。
// ここに無い行は、最後の棚「そのほか」に いまの名前のまま出す(項目を足した時に、見えなくなるのを防ぐ)
const RBTO_SHELVES = Object.freeze([
  { id: 'road', name: 'ノーツと道', items: [['ノーツの出る位置', '出てくる場所'], ['レーンカバー', '奥をかくす'], ['道の幅（横向き）', '道の幅(横向き)'], ['laneStyle', '道の形'], ['視点演出', 'カメラの動き'], ['ノーツの色', 'ノーツの色'], ['ノーツの形', 'ノーツの形'], ['ノーツの動き', 'ノーツの動き'], ['にじむ光', 'にじむ光'], ['fx:noteGlow', 'ノーツの光の強さ'], ['fx:flickMotion', 'フリックの矢印の動き'], ['fx:slideWave', 'スライドの光の波'], ['fx:laneLine', 'レーンの線の濃さ'], ['レーン発光', '押したレーンが光る'], ['ホールド・スライドをなぞる光', '押している帯を光でなぞる'], ['fx:beatLine', '拍の線'], ['fx:roadEdge', '道のふちの光'], ['fx:roadFog', '奥のもや'], ['道の演出', '道が曲に合わせて動く'], ['盛り上がりの光', 'サビの光']] },
  { id: 'judge', name: '判定とコンボ', items: [['FAST / SLOW表示', '早い・遅いを出す'], ['コンボ数', 'コンボ数'], ['ずれの表示', 'ずれを数字で出す'], ['叩いた場所に判定', '叩いた場所にも出す'], ['フルコンボ表示', 'フルコンボ中の印'], ['自己ベスト比', '自己ベストとの差'], ['ライフ表示の大きさ', 'ライフの大きさ'], ['判定の演出', '判定の光'], ['押したときの光', '押した時の光'], ['fx:judgeSize', '判定の字の大きさ'], ['fx:judgeFlow', '字の金・虹の流れ'], ['fx:judgeLinePulse', '叩く線の脈打ち'], ['fx:burst', '線で弾ける光'], ['fx:flash', '画面が光る'], ['コンボの節目', '100コンボの光の輪'], ['fx:comboBounce', 'コンボ数の跳ね'], ['fx:combo100', '100コンボのお祝い'], ['fx:fullComboBig', 'フルコンボの大きな表示'], ['fx:resultCount', '結果の画面の演出']] },
  { id: 'back', name: '背景・曲名・歌詞', items: [['背景の絵', '背景の絵'], ['ライブ背景', '背景の派手さ'], ['fx:stageBlur', 'ジャケットのぼかし'], ['fx:stageBright', '背景の明るさ'], ['fx:searchlight', 'サーチライト'], ['fx:sparks', '光の粒'], ['fx:laser', 'レーザー'], ['fx:penlight', '観客のペンライト'], ['fx:timingLight', '叩く時に背景が光る'], ['演奏中は曲名を薄くする', '曲名を薄くする'], ['歌詞', '歌詞']] },
  { id: 'sound', name: '音', items: [['タップ音', '叩く音を鳴らす'], ['判定で音を変える', 'うまさで音を変える'], ['空打ちの音', '空振りの音'], ['フリック音の大きさ', 'フリックの音'], ['ロングの終わりの音の大きさ', '長押しの終わりの音'], ['押さえている間の音の大きさ', '押さえている間の音'], ['ホールド・スライドの刻みの音', '刻みの音'], ['曲選びで試聴する', '曲選びで曲を流す']] },
  { id: 'play', name: '遊び方・みんなで', items: [['アシストモード', '簡単操作'], ['ミラー譜面', '左右を逆に'], ['ラッキーラッシュ', 'ラッキーラッシュ'], ['タップ時の振動', '端末のふるえ'], ['演奏中は通知を出さない', '演奏中は通知を出さない'], ['「みんなで遊ぶ」の演奏中に、みんなのスコアを出す', 'みんなのスコアを出す'], ['部屋のメンバーの吹き出しを出す', '部屋の吹き出し']] },
  { id: 'light', name: '軽さと熱さ', items: [['軽量モード', '1番軽くする'], ['演出量', '光と動きの量'], ['重いときは演出を自動で控えめに', '重い時は自動で減らす'], ['描く回数', '1秒に描く回数'], ['画質', '絵の細かさ'], ['noteDrawMode', '描き方']] },
  { id: 'sky', name: '空のノーツ', items: [['空のノーツの上がり方', '上がり方'], ['空中スライドの色', 'スライドの色'], ['空中の判定の文字の位置', '判定の字の場所'], ['空中の道の見え方', '道の見え方'], ['空中のノーツの見た目', 'ノーツの見た目'], ['空中を叩いた柱の光', '叩いた柱の光']] },
  { id: 'masmon', name: 'マスモン', items: [['両サイドのマスモン｜濃さ', '濃さ'], ['両サイドのマスモン｜動き', '動き'], ['マスモン｜能力中に光らせる', '能力の間に光らせる'], ['マスモン｜能力のカットイン', '能力のカットイン'], ['モンスターノーツの演出', 'モンスターノーツの光']] },
]);
// ビートクエストの入口が開いている時だけ、「判定とコンボ」の「押した時の光」の次に差し込む行(r1226-151)。説明はヘルプのビートクエストの頁に書く(体験版と一緒に出る)
const RBTO_QUEST_ITEM = Object.freeze(['ダメージの玉', 'ダメージの玉']);
const rbtoShelfItems = (shelf) => { if (shelf.id !== 'judge' || typeof beatQuestOpen !== 'function' || !beatQuestOpen()) return shelf.items; const at = shelf.items.findIndex(([id]) => id === '押したときの光') + 1; return [...shelf.items.slice(0, at), RBTO_QUEST_ITEM, ...shelf.items.slice(at)]; };
// 最初の画面の8つ。rows は、数字を押した時に出す いまの行
const RBTO_TOP = Object.freeze([
  { id: 'speed', name: '速さ', title: 'ノーツの速さ', hint: '流れてくる速さ。判定は変わらない', key: 'noteSpeed', rows: ['ノーツの速さ'] },
  { id: 'size', name: '大きさ', title: 'ノーツの大きさ', hint: '見た目の大きさ。判定は変わらない', key: 'noteSize', rows: ['ノーツサイズ'] },
  { id: 'line', name: '線の高さ', title: '叩く線の高さ', hint: '上げるほど指が届きやすい', key: 'judgmentLineHeight', rows: ['判定ラインの位置'] },
  { id: 'timing', name: 'タイミング', title: 'タイミング', hint: '早い・遅いのずれを直す', key: 'judgmentTimingOffsetMs', rows: ['タイミング調整'] },
  { id: 'bgm', name: '曲の音', title: '曲の音', hint: '曲の大きさ', key: 'bgmVolume', rows: ['BGM音量'] },
  { id: 'tap', name: '叩く音', title: '叩く音', hint: '数字を押すと、音の種類も選べる', key: 'noteSeVolume', rows: ['タップ音量', 'タップ音のセット'] },
  { id: 'text', name: '判定の字', title: '判定の字', hint: 'うまさを知らせる字を出すか', key: 'judgmentTextDisplay', rows: ['判定文字表示'], onoff: ['出さない', '出す'] },
  { id: 'look', name: '派手さ', title: '見た目の派手さ', hint: '光と動きを1回で決める', rows: ['見た目のおまかせ'], look: true },
]);
// 縦の「詳しい設定」では、見本を帯にして出す。開いた行が画面の上の方・真ん中の物なら、帯もそこへ動かす(ほかは、叩く線のまわり)
const RBTO_FOCUS = Object.freeze({
  top: ['コンボ数', 'フルコンボ表示', '自己ベスト比', 'ライフ表示の大きさ', '演奏中は曲名を薄くする', 'コンボの節目', 'fx:comboBounce', 'fx:combo100', 'fx:fullComboBig', 'ノーツの出る位置', 'レーンカバー', 'fx:roadFog', 'fx:laser', 'fx:searchlight'],
  mid: ['両サイドのマスモン｜濃さ', '両サイドのマスモン｜動き', 'マスモン｜能力中に光らせる', 'マスモン｜能力のカットイン', '背景の絵', 'ライブ背景', 'fx:stageBlur', 'fx:stageBright', 'fx:sparks', 'fx:penlight', 'ラッキーラッシュ'],
});
const RBTO_LOOKS = Object.freeze({ LIGHT: '軽い', STANDARD: 'ふつう', VIVID: '派手', FULL: '全部のせ' });
const rbtoLookName = (draft) => RBTO_LOOKS[rhythmLookPresetOf(draft)] || '自分で';

// 行の部品(React の要素)の中から、変える物のキーを順に拾う。値・変えたかどうかを行の右に出すため
const rbtoKeysOf = (node, out = []) => {
  if (Array.isArray(node)) { node.forEach((n) => rbtoKeysOf(n, out)); return out; }
  if (!node || typeof node !== 'object' || !node.props) return out;
  const p = node.props;
  for (const [attr, kind] of [['data-rhythm-option-stepper', 'step'], ['data-rhythm-option-segments', 'seg'], ['data-rhythm-option-onoff', 'onoff'], ['data-rbo-hell', 'hell']]) if (p[attr]) out.push({ kind, key: p[attr] });
  rbtoKeysOf(p.children, out);
  return out;
};
const rbtoNumber = (value, info) => `${info && info.decimals > 0 ? Number(value).toFixed(info.decimals) : value}${info ? info.suffix || '' : ''}`;
// 探す字をそろえる(ひらがな・カタカナ・全角・大文字の違いを無くす)
const rbtoPlain = (text) => String(text || '').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・｜|()（）「」、。]/g, '');

// 説明(「?」・項目の下の一言・選んだ物の一言)は、前の画面と同じ文(29-rhythm-screens.jsx・13-bgm-and-rhythm-settings.jsx)を使う。
// その中に出てくる前の名前を、この画面の名前に替えて出す(前の画面の文は変えない)。上から順に当てるので、長い物を先に書く。
// 説明に前の名前を書き足したら、ここにも足す(tools/ui/rhythm-options-refresh-check.js の④-3 が見張る)
const RBTO_LOW = '「光と動きの量」が「最小」のとき', RBTO_LITE = '「1番軽くする」が入のとき';
const RBTO_WORDS = Object.freeze([
  ['演出量「最小」よりさらに止める', '光と動きを1番少なくする'], ['ゲージ満タンで抽選・おまけのビートP', '満タンで抽選・おまけのビートP'], // 項目の下の一言。名前をそのまま入れると2行に折れる
  ['演出量が「最小」のときと軽量モードでは', `${RBTO_LOW}と、${RBTO_LITE}は`], ['演出量「最小」と軽量モードでは', `${RBTO_LOW}と、${RBTO_LITE}は`],
  ['軽量モードと演出量「最小」では', `${RBTO_LOW}と、${RBTO_LITE}は`], ['「軽量モード」と演出量「最小」では', `${RBTO_LOW}と、${RBTO_LITE}は`],
  ['演出量「最小」や軽量モードでも', `${RBTO_LOW}や、${RBTO_LITE}も`], ['軽量モードや演出の自動調整でも', `${RBTO_LITE}や、演出を自動で減らしたときも`],
  ['演出量「最小」では', `${RBTO_LOW}は`], ['軽量モードのときは', `${RBTO_LITE}は`], ['軽量モードでは', `${RBTO_LITE}は`], ['軽量モードでも', `${RBTO_LITE}も`],
  ['演出量「標準」でも', '「光と動きの量」が「標準」でも'], ['演出量「最小」', '「光と動きの量」の「最小」'],
  ['専用の「両サイドのマスモン｜動き」で決めます', '「マスモン」の「動き」で決めます'],
  ['ライブ背景に敷く', '背景に敷く'], ['ライブ背景の明るさ', '背景の明るさ'], ['ライブ背景も GPU', '背景も GPU'], ['ライブ背景「ライブ」を', '背景の派手さ「ライブ」を'],
  ['道の演出・ノーツの動き', '道が曲に合わせて動く・ノーツの動き'], ['判定の演出・コンボの節目', '判定の光・100コンボの光の輪'],
  ['変えた描画方式は', '変えた描き方は'], ['描画方式が「WebGL」', '「描き方」が「WebGL」'], ['描画方式に合わせる', '道の形に合わせる'],
  ['FAST/SLOW表示をOFFにしているときは', '「早い・遅いを出す」を切っているときは'],
  ['画質を「自動」に', '「絵の細かさ」を「自動」に'], ['先に画質を下げ', '先に絵の細かさを下げ'], ['下げた画質は', '下げた細かさは'],
  ['能力が出たら絵が差し込まれる', '能力が出たら名前が足もとに出る'], ['フルコンボ中はコンボの上に出す', 'フルコンボ中はコンボのそばに出す'],
  ['既定は「OFF」です', '最初は切です'], ['既定は「ON」です', '最初は入です'], ['既定はOFFです', '最初は切です'], ['既定はONです', '最初は入です'],
  ['「OFF」にすると、', '切ると、'], ['ときは OFF にしてください', 'ときは切ってください'], ['ときは OFF のままにしてください', 'ときは切ったままにしてください'],
  ['ONのときは、', '入れると、'], ['ONにすると、', '入れると、'],
  ['「演出量」', '「光と動きの量」'], ['「軽量モード」', '「1番軽くする」'], ['「道の演出」', '「道が曲に合わせて動く」'], ['「押したときの光」', '「押した時の光」'],
  ['演出量', '「光と動きの量」'], ['軽量モード', '「1番軽くする」'], ['ライブ背景', '「背景の派手さ」'], ['タップ音量', '「叩く音」'], ['視点演出', '「カメラの動き」'],
]);
const rbtoWords = (text) => (typeof text === 'string' ? RBTO_WORDS.reduce((t, [from, to]) => t.split(from).join(to), text) : text);

// 押すと1回、押し続けると速く変わるボタン。0.35秒で続けて変わり始め、1秒あまりで大きい刻みになる
const RbtoHold = ({ label, disabled, onStep, children, ...rest }) => {
  const timer = useRef(null), step = useRef(onStep); step.current = onStep;
  const stop = useCallback(() => { clearTimeout(timer.current); timer.current = null; }, []);
  useEffect(() => { if (typeof window !== 'undefined') window.addEventListener('blur', stop); return () => { stop(); if (typeof window !== 'undefined') window.removeEventListener('blur', stop); }; }, [stop]);
  useEffect(() => { if (disabled) stop(); }, [disabled, stop]);
  const start = (e) => {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    stop(); step.current(false); let n = 0;
    const again = () => { n += 1; step.current(n > 10); timer.current = setTimeout(again, n > 10 ? 130 : 90); };
    timer.current = setTimeout(again, 350);
  };
  // 読み上げ・キーボードの押し方(指の合図が来ない)でも1回変わる
  return <button type="button" aria-label={label} disabled={disabled} onPointerDown={start} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) step.current(false); }} {...rest}>{children}</button>;
};

// ==== 真ん中の見本 ====
// 本物の演奏画面を、今の画面と同じ大きさで作って縮める。中の部品は、道や判定の線の場所を RHYTHM_VIEW_ROTATION で測るので、
// 出している間だけ「縮める前の大きさ」で答えさせる(縮めた大きさのまま答えると、ノーツと線の場所が合わない)。外す時に必ず元へ戻す
const rbtoScaleRotation = (box, scaleRef) => {
  const V = typeof RHYTHM_VIEW_ROTATION === 'object' ? RHYTHM_VIEW_ROTATION : null;
  if (!V) return () => {};
  const keep = { rectOf: V.rectOf, point: V.point, unpoint: V.unpoint };
  const tiltAt = (x) => { const u = keep.unpoint(x, 0); return V.framePoint(u.clientX, u.clientY).y; }; // 道を傾けている分のずれ
  const mine = {
    rectOf: (el) => { const r = keep.rectOf(el); if (!r || !box.contains(el)) return r; const k = 1 / scaleRef.current; return { left: r.left * k, top: r.top * k, right: r.right * k, bottom: r.bottom * k, width: r.width * k, height: r.height * k, x: r.left * k, y: r.top * k }; },
    point: (cx, cy) => { const f = V.framePoint(cx, cy), k = 1 / scaleRef.current, x = f.x * k; return { x, y: f.y * k - tiltAt(x) }; },
    unpoint: (x, y) => { const s = scaleRef.current; return keep.unpoint(x * s, (y + tiltAt(x)) * s - tiltAt(x * s)); },
  };
  Object.assign(V, mine);
  return () => { for (const name of Object.keys(mine)) if (V[name] === mine[name]) V[name] = keep[name]; };
};
// 変えたその場で効く物。ほかの物は、見本を作り直して見せる(ノーツの色や形は、演奏画面が始まる時にしか当てないため)
const RBTO_REST_MS = 60000;
const RBTO_LIVE_KEYS = Object.freeze(['noteSpeed', 'noteSize', 'judgmentLineHeight', 'judgmentTextDisplay', 'noteSeVolume', 'judgmentTimingOffsetMs']);
const rbtoRemakeKey = (settings) => JSON.stringify(settings, (key, value) => (RBTO_LIVE_KEYS.includes(key) ? undefined : value));
const RbtoLive = React.memo(({ settings, entries, breederName, width, height, scale, poster, onLive }) => {
  const boxRef = useRef(null), scaleRef = useRef(scale); scaleRef.current = scale;
  const [awake, setAwake] = useState(false), [gen, setGen] = useState(0);
  // 裏へ回したら外す(絵も音も止まる)。戻ったら最初から流す。1分さわらなければ休ませ、さわればまた流す(熱くしない)
  useEffect(() => {
    let timer = 0, rest = 0;
    const wake = (wait) => { clearTimeout(timer); clearTimeout(rest); if (document.hidden) return; timer = setTimeout(() => setAwake(true), wait); rest = setTimeout(off, RBTO_REST_MS); };
    const off = () => { clearTimeout(timer); clearTimeout(rest); setAwake(false); };
    const onHide = () => { if (document.hidden) off(); else wake(250); }, onTouch = () => wake(0);
    wake(160);
    document.addEventListener('visibilitychange', onHide); window.addEventListener('pagehide', off); window.addEventListener('pointerdown', onTouch, true); window.addEventListener('keydown', onTouch, true);
    return () => { clearTimeout(timer); clearTimeout(rest); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', off); window.removeEventListener('pointerdown', onTouch, true); window.removeEventListener('keydown', onTouch, true); };
  }, []);
  useEffect(() => { onLive(awake); return () => { if (awake) onLive(false); }; }, [awake]);
  React.useLayoutEffect(() => (boxRef.current ? rbtoScaleRotation(boxRef.current, scaleRef) : undefined), []);
  const remake = rbtoRemakeKey(settings), first = useRef(remake);
  useEffect(() => { if (first.current === remake) return undefined; first.current = remake; const timer = setTimeout(() => setGen((g) => g + 1), 280); return () => clearTimeout(timer); }, [remake]);
  // 大きさが変わったら測り直させる(端末を回した時・棚へ入った時)
  useEffect(() => { if (!awake || typeof window === 'undefined') return undefined; const timer = setTimeout(() => window.dispatchEvent(new Event('resize')), 60); return () => clearTimeout(timer); }, [scale, width, height, awake]);
  const nothing = useCallback(() => {}, []);
  const adjust = useMemo(() => ({ phase: 'try', preview: true, quick: true, key: gen, ground: settings.judgmentLineHeight, onEnd: nothing, onFix: nothing, onLoop: () => setGen((g) => g + 1) }), [gen, settings.judgmentLineHeight, nothing]);
  return <div ref={boxRef} className="rbto-live" aria-hidden="true" style={{ width, height, transform: `scale(${scale})` }}>
    {poster && !awake && <img src={poster} alt="" draggable={false} className="rbto-poster"/>}
    {awake && <RhythmTapTest key={`rbto-${gen}`} song={RHYTHM_OPTION_PREVIEW_SONG} difficulty={RHYTHM_OPTION_PREVIEW_DIFFICULTY} settings={settings} monsterEntries={entries || []} breederName={breederName} bestRecord={null} lineAdjust={adjust} onComplete={nothing} onExit={nothing}/>}
    <i className="rbto-cover"/>
  </div>;
});

// 選んでいた石。「実際の画面で合わせる」「大きく見る」で別の画面へ行って戻った時だけ、同じ石から続ける(「戻る」で閉じたら最初の石へ)
const RBTO_KEEP = { pick: 'speed' };
const RefreshBeatOptions = ({ draft, setDraft, setMessage, collectRows, rowSink, hellDraft, dirty, message, onReset, onSave, onBack, onBig, previewEntries, breederName, leaveDialog, onLive, openPick = '', questVolume = false }) => {
  ensureRefreshBeatCss();
  const rootRef = useRef(null), listRef = useRef(null);
  const [pick, setPickNow] = useState(() => { if (openPick) RBTO_KEEP.pick = openPick; return RBTO_KEEP.pick; }), setPick = (id) => { RBTO_KEEP.pick = id; setPickNow(id); }, [page, setPage] = useState('top'), [sheet, setSheet] = useState(!!openPick); // openPick … タイミング合わせから戻った時に、「○ms にしました」の知らせがある板を開いておく
  const [openRow, setOpenRow] = useState(''), [helpRow, setHelpRow] = useState(''), [query, setQuery] = useState(''), [changedOnly, setChangedOnly] = useState(false);
  // 数の幅・刻みは、いまの行から1回だけ受け取る(数字をここへ書き写さない)
  const [steps] = useState(() => { collectRows(); return { ...rowSink.step }; });
  // 「戻しました」「保存しました」の知らせは、少し出して消す(下の行を隠し続けない)
  useEffect(() => { if (!message) return undefined; const timer = setTimeout(() => setMessage(''), 2400); return () => clearTimeout(timer); }, [message]);
  const change = (key, next) => { setDraft((cur) => normalizeRhythmSettings({ ...cur, [key]: next })); setMessage(''); };
  // 画面の大きさと、真ん中に実際に空いている場所を測る(縦横ボタンで回している時も、回す前の大きさで測れる offset を使う)。
  // 切り欠き・ホームバーの余白で空く場所が変わるので、決め打ちの引き算はしない(重なって押せなくなるのを防ぐ)
  const midRef = useRef(null), [size, setSize] = useState({ w: 390, h: 844, mw: 390, mh: 540 }), [topRoom, setTopRoom] = useState(null);
  React.useLayoutEffect(() => {
    const el = rootRef.current, mid = midRef.current; if (!el || !mid) return undefined;
    const see = () => setSize((s) => { const n = { w: el.offsetWidth, h: el.offsetHeight, mw: mid.offsetWidth, mh: mid.offsetHeight }; return Object.keys(n).every((k) => n[k] === s[k]) ? s : n; });
    see(); if (typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(see); ro.observe(el); ro.observe(mid); return () => ro.disconnect();
  }, []);
  const wide = size.w > size.h, low = !wide && size.h < 660, top = page === 'top';
  // 見本の置き場所。縦: 上の題と下の石のあいだ / 横: 左の欄。縦の棚の中では、最初の画面と同じ大きさのまま、見たい所だけを帯に出す
  const room = { w: size.mw - (top ? 2 * (low ? 54 : 62) + 34 : 24), h: size.mh - 26 };
  React.useLayoutEffect(() => { if (top || wide) setTopRoom((r) => (r && r.w === room.w && r.h === room.h ? r : room)); }, [top, wide, room.w, room.h]);
  const use = !wide && !top && topRoom ? topRoom : room, scale = Math.max(0.16, Math.min(1, use.w / size.w, use.h / size.h));
  const strip = !wide && !top ? Math.round(size.h * (low ? 0.24 : 0.28)) : 0, tall = Math.round(size.h * scale);
  const focus = RBTO_FOCUS.top.includes(openRow) ? 0 : RBTO_FOCUS.mid.includes(openRow) ? strip * 0.5 - tall * 0.42 : strip * 0.8 - tall * (1 - Number(draft.judgmentLineHeight) / 100);
  // 細かい板を開いている間は、見本を板に隠れない所へずらす(縦: 叩く線が見えるように上へ / 横: 左へ)。
  // 線は開いた時の高さで止めておき、板の中で動かした時に見本の線が動いて見えるようにする。見える所から出たら、置き直す
  const sheetRef = useRef(null), [cover, setCover] = useState(null), lineAt = 1 - Number(draft.judgmentLineHeight) / 100;
  React.useLayoutEffect(() => {
    const el = sheetRef.current, mid = midRef.current;
    setCover(sheet && top && el && mid ? { x: el.offsetLeft - mid.offsetLeft, y: el.offsetTop - mid.offsetTop, line: lineAt } : null);
  }, [sheet, top, pick, size.w, size.h, size.mw, size.mh]);
  const frameW = Math.round(size.w * scale), frameTop = (size.mh - tall) / 2;
  const slideY = (c) => Math.round(Math.min(0, Math.max(c.y - 8 - frameTop - tall, pick === 'text' ? c.y * 0.5 - frameTop - tall * 0.42 : c.y * 0.72 - frameTop - tall * c.line)));
  const slide = !cover ? undefined : wide ? { left: Math.round(Math.max((frameW - size.mw) / 2, Math.min(0, (cover.x - size.mw) / 2))) } : { top: slideY(cover) };
  useEffect(() => { if (!cover || wide || lineAt === cover.line) return; const y = frameTop + slideY(cover) + tall * lineAt; if (y < 24 || y > cover.y - 10) setCover((c) => (c ? { ...c, line: lineAt } : c)); }, [lineAt, cover]);

  const item = RBTO_TOP.find((x) => x.id === pick) || RBTO_TOP[0], info = item.key ? steps[item.key] : null;
  const lookNow = RHYTHM_LOOK_PRESETS.findIndex((x) => x.id === rhythmLookPresetOf(draft));
  const textOf = (it) => (it.look ? rbtoLookName(draft) : it.onoff ? it.onoff[draft[it.key] === true ? 1 : 0] : rbtoNumber(draft[it.key], steps[it.key]));
  const edge = item.look ? [lookNow === 0, lookNow === RHYTHM_LOOK_PRESETS.length - 1] : item.onoff ? [draft[item.key] !== true, draft[item.key] === true] : [Number(draft[item.key]) <= info.min, Number(draft[item.key]) >= info.max];
  const nudge = (dir, big) => {
    setMessage('');
    if (item.look) { const at = lookNow < 0 ? (dir < 0 ? 0 : 2) : Math.max(0, Math.min(RHYTHM_LOOK_PRESETS.length - 1, lookNow + dir)); setDraft((cur) => normalizeRhythmSettings({ ...cur, ...RHYTHM_LOOK_PRESETS[at].values })); return; }
    if (item.onoff) { change(item.key, dir > 0); return; }
    setDraft((cur) => normalizeRhythmSettings({ ...cur, [item.key]: rhythmNudgeOptionValue(Number(cur[item.key]), info.min, info.max, info.step, dir * (big ? info.coarse : info.fine)) }));
  };

  // ==== 棚の行 ====
  const needRows = !top || sheet, raw = needRows ? collectRows() : [];
  const idOf = (row) => (row.title === '描画方式' ? (rbtoKeysOf(row.control).some((k) => k.key === 'laneStyle') ? 'laneStyle' : 'noteDrawMode') : row.title);
  const byId = {}; raw.forEach((row) => { byId[idOf(row)] = row; });
  const taken = new Set([...RBTO_TOP.flatMap((x) => x.rows), ...RBTO_SHELVES.flatMap((x) => rbtoShelfItems(x).map(([id]) => id))]);
  const defaults = useMemo(() => normalizeRhythmSettings(rhythmStartSettings()), []);
  const rowInfo = (id, name) => {
    const row = byId[id]; if (!row) return null;
    const fx = id.startsWith('fx:') ? RHYTHM_FX_ITEMS.find((x) => `fx:${x.key}` === id) : null, keys = fx ? [] : rbtoKeysOf(row.control);
    const fxNow = fx ? (draft.fx && draft.fx[fx.key]) || 'AUTO' : '';
    const labelOf = (k) => {
      if (k.kind === 'onoff') return draft[k.key] === true ? '出す' : '出さない';
      if (k.kind === 'step') return Number.isFinite(Number(draft[k.key])) ? rbtoNumber(draft[k.key], rowSink.step[k.key]) : '';
      const at = k.kind === 'hell' ? (hellDraft || {})[k.key] : draft[k.key], list = rowSink.seg[k.kind === 'hell' ? `hell:${k.key}` : k.key] || [], hit = list.find(([v]) => v === at);
      return hit ? hit[1] : '';
    };
    const lamp = !fx && keys.length === 1 && keys[0].kind === 'onoff' ? keys[0].key : '';
    const value = fx ? (fx.options.find(([v]) => v === fxNow) || ['', ''])[1] : keys.length ? labelOf(keys[0]) : '';
    const changed = fx ? fxNow !== 'AUTO' : keys.some((k) => k.kind !== 'hell' && JSON.stringify(draft[k.key]) !== JSON.stringify(defaults[k.key]));
    return { id, name, old: fx ? fx.label : id, row, lamp, value, changed, hint: rbtoWords(RHYTHM_OPTION_HINTS[id] || '') };
  };
  const shelves = needRows ? [...RBTO_SHELVES.map((x) => ({ ...x, rows: rbtoShelfItems(x).map(([id, name]) => rowInfo(id, name)).filter(Boolean) })),
    { id: 'other', name: 'そのほか', rows: raw.filter((row) => !taken.has(idOf(row))).map((row) => rowInfo(idOf(row), idOf(row))) }].filter((x) => x.rows.length) : [];
  const all = shelves.flatMap((x) => x.rows.map((r) => ({ ...r, shelf: x.name })));
  const tops = needRows ? RBTO_TOP.flatMap((t) => t.rows.map((id) => ({ ...rowInfo(id, t.rows.length > 1 && id === 'タップ音のセット' ? '叩く音の種類' : t.title), shelf: '最初の画面' }))).filter((r) => r.row) : [];
  const changedCount = [...tops, ...all].filter((r) => r.changed).length;
  const word = rbtoPlain(query);
  // 前の名前(レーンカバーなど)でも見つかる。最初の画面の8つも、探した時は出す
  const found = word || changedOnly ? [...tops, ...all].filter((r) => !changedOnly || r.changed)
    .filter((r) => !word || [r.name, r.old, r.hint, r.shelf, typeof r.row.description === 'string' ? r.row.description : ''].some((t) => rbtoPlain(t).includes(word))) : null;
  // 開いた行が下のボタンに隠れたら、見える所まで送る(回した画面でもずれないよう、送る量は欄の中の位置から出す)
  React.useLayoutEffect(() => {
    const list = listRef.current, li = list && openRow ? list.querySelector('li[data-open]') : null; if (!li) return;
    const topAt = li.offsetTop - list.offsetTop, end = topAt + li.offsetHeight + 8;
    if (end > list.scrollTop + list.clientHeight) list.scrollTop = Math.min(topAt - 8, end - list.clientHeight);
  }, [openRow, helpRow, page]);
  const go = (next) => { setPage(next); setOpenRow(''); setHelpRow(''); setSheet(false); if (next === 'top') { setQuery(''); setChangedOnly(false); } try { listRef.current?.scrollTo({ top: 0 }); } catch (_) {} try { if (typeof MH_PAGE_OFFSET_GUARD !== 'undefined') MH_PAGE_OFFSET_GUARD.check(); } catch (_) {} };
  const back = () => { if (sheet) { setSheet(false); return; } if (top) { RBTO_KEEP.pick = 'speed'; onBack(); return; } go(page === 'shelves' ? 'top' : 'shelves'); };
  const shelf = shelves.find((x) => x.id === page), pageTitle = top ? 'オプション' : shelf ? shelf.name : '詳しい設定';

  const drawRow = (r) => {
    const open = openRow === r.id, help = helpRow === r.id, long = r.row.description, where = r.shelf ? <i className="rbto-where">{r.shelf}</i> : null; // 探した時だけ、どの棚の物かを添える
    const helpText = help && long ? <div className="rbto-help" style={JA_WRAP_STYLE}>{typeof long === 'string' ? jaWrap(rbtoWords(long)) : long}</div> : null;
    const helpChip = long ? <button type="button" className="rbto-q" aria-expanded={help} aria-label={`${r.name}の説明`} onClick={() => setHelpRow(help ? '' : r.id)}>{help ? '閉じる' : '?'}</button> : null;
    if (r.lamp) return <li key={r.id} data-rbto-row={r.id} data-kind="lamp" data-changed={r.changed ? '1' : undefined}>
      <div className="rbto-line"><button type="button" role="switch" aria-checked={draft[r.lamp] === true} data-rhythm-option-onoff={r.lamp} className="rbto-name" onClick={() => change(r.lamp, draft[r.lamp] !== true)}><span>{where}<b>{jaWrap(r.name)}</b>{r.hint && <small>{jaWrap(r.hint)}</small>}</span><i className="rbto-lamp" aria-hidden="true"/></button>{helpChip}</div>{r.row.extra}{helpText}</li>;
    return <li key={r.id} data-rbto-row={r.id} data-open={open ? '1' : undefined} data-changed={r.changed ? '1' : undefined}>
      <div className="rbto-line"><button type="button" aria-expanded={open} className="rbto-name" onClick={() => { setOpenRow(open ? '' : r.id); setHelpRow(''); }}><span>{where}<b>{jaWrap(r.name)}</b>{open && r.hint && <small>{jaWrap(r.hint)}</small>}</span><em>{r.value}</em></button>{open && helpChip}</div>
      {open && <div className="rbto-body">{r.row.control}{r.row.extra}{helpText}</div>}</li>;
  };
  const settings = useMemo(() => ({ ...draft, vibrationEnabled: false, renderQuality: draft.renderQuality === 'HIGH' || draft.renderQuality === 'AUTO' ? 'STANDARD' : draft.renderQuality }), [draft]);
  const poster = wide ? '' : (RHYTHM_LOOK_PRESETS[Math.max(0, lookNow)] || {}).image;
  const save = <button type="button" onClick={onSave} data-rhythm-options-save data-dirty={dirty ? 'true' : 'false'} disabled={!dirty} className="rbto-save">{dirty ? <><span>保存</span><small data-rhythm-options-unsaved>まだ保存していません</small></> : '保存済み'}</button>;
  const live = <div className="rbto-frame" style={{ width: strip ? size.w : frameW, height: strip || tall, ...slide }}>
    <div className="rbto-hold" style={{ left: strip ? Math.round((size.w - size.w * scale) / 2) : 0, top: strip ? Math.round(Math.max(strip - tall, Math.min(0, focus))) : 0 }}>
      <RbtoLive settings={settings} entries={previewEntries} breederName={breederName} width={size.w} height={size.h} scale={scale} poster={poster} onLive={onLive}/></div></div>;
  return <main ref={rootRef} data-rhythm-options data-rbto={page} data-wide={wide ? '1' : undefined} data-low={low ? '1' : undefined} data-sheet={sheet && top ? '1' : undefined}>
    <header><button type="button" aria-label="戻る" onClick={back} className="rbto-back">戻る</button><h2>{pageTitle}</h2>
      {questVolume && top && <BeatQuestVolumeButton className="rbto-chip"/>}{/* ビートクエストの入口から開いた時だけ(r1226-337) */}
      {onBig && top && <button type="button" data-rhythm-option-preview-open onClick={onBig} aria-label="いまの設定で演奏画面を大きく見る" className="rbto-chip">大きく見る</button>}</header>
    {top && <div className="rbto-title"><p><b>{item.title}</b><small style={JA_WRAP_STYLE}>{jaWrap(item.hint)}</small></p><button type="button" className="rbto-value" aria-expanded={sheet} aria-label={`${item.title} ${textOf(item)}。押すと細かく変えられる`} onClick={() => setSheet((v) => !v)}>{textOf(item)}</button></div>}
    <div ref={midRef} className="rbto-mid">
      {top && <RbtoHold label={`${item.title}を下げる`} disabled={edge[0]} onStep={(big) => nudge(-1, big)} className="rbto-pm" data-rbto-minus="">−</RbtoHold>}
      {live}
      {top && <RbtoHold label={`${item.title}を上げる`} disabled={edge[1]} onStep={(big) => nudge(1, big)} className="rbto-pm" data-rbto-plus="">＋</RbtoHold>}
    </div>
    {top ? <div className="rbto-stones" role="group" aria-label="変える物">{RBTO_TOP.map((it) => <button key={it.id} type="button" data-rbto-stone={it.id} aria-pressed={pick === it.id} onClick={() => { setPick(it.id); setSheet(false); }}><small>{it.name}</small><b>{textOf(it)}</b></button>)}</div>
      : <div ref={listRef} className="rbto-list mh-scroll" data-rhythm-options-scroll>
        {!shelf && <div className="rbto-find"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="言葉で探す" aria-label="言葉で探す" enterKeyHint="search"/><button type="button" aria-pressed={changedOnly} onClick={() => setChangedOnly((v) => !v)}>変えた物だけ {changedCount}</button></div>}
        {found && !shelf ? (found.length ? <ul>{found.map(drawRow)}</ul> : <p className="rbto-none">{word ? jaWrap('見つかりませんでした。別の言葉で探してください') : jaWrap('最初の設定から変えた物はありません')}</p>)
          : shelf ? <ul>{shelf.rows.map(drawRow)}</ul>
            : <ul className="rbto-shelves">{shelves.map((x) => { const n = x.rows.filter((r) => r.changed).length; return <li key={x.id}><button type="button" data-rbto-shelf={x.id} onClick={() => go(x.id)}><b>{x.name}</b><em data-changed={n ? '1' : undefined}>{n ? `${n}つ変えた` : `${x.rows.length}個`}</em></button></li>; })}</ul>}
      </div>}
    <footer data-rhythm-options-actions>
      {message && <p role="status">{message}</p>}
      <div>{top ? <button type="button" className="rbto-more" data-rbto-more="" onClick={() => go('shelves')}>詳しい設定</button> : <button type="button" className="rbto-more" onClick={onReset}>最初の設定に戻す</button>}{save}</div>
    </footer>
    {sheet && top && <div ref={sheetRef} className="rbto-sheet" role="dialog" aria-label={`${item.title}を細かく変える`}>
      <div className="rbto-sheethead"><b>{item.title}</b><button type="button" onClick={() => setSheet(false)}>閉じる</button></div>
      <div className="rbto-sheetbody mh-scroll">{item.rows.map((id) => byId[id]).filter(Boolean).map((row) => <section key={idOf(row)}>{item.rows.length > 1 && <h3>{jaWrap(idOf(row) === 'タップ音のセット' ? '音の種類' : '大きさ')}</h3>}{row.control}{row.extra}</section>)}</div>
    </div>}
    {leaveDialog}
  </main>;
};

// 見た目(42-refresh-f.jsx の ensureRefreshBeatCss が、ビートの画面を初めて開いた時に1回だけ入れる)
const refreshBeatOptionsCss = () => { const O = `${RFB_H} main[data-rbto]`, W = `${RFB_H} main[data-rbto][data-wide]`, BAND = rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006'); return `
${O}{position:relative;display:flex;flex:1 1 auto;flex-direction:column;min-height:0;box-sizing:border-box;overflow:hidden;padding:0 var(--mh-sa-right,0px) 0 var(--mh-sa-left,0px);color:#f6f0ff;background:${RFB_ST} 0 0/240px,#2a2152}
${O} button{font-family:inherit;font-weight:900;-webkit-tap-highlight-color:transparent}
/* 頭 */
${O}>header{z-index:3;flex:none;display:flex;align-items:center;gap:10px;min-height:calc(52px + var(--mh-sa-top,0px));margin:0 calc(var(--mh-sa-right,0px)*-1) 0 calc(var(--mh-sa-left,0px)*-1);padding:calc(4px + var(--mh-sa-top,0px)) calc(12px + var(--mh-sa-right,0px)) 4px calc(12px + var(--mh-sa-left,0px));box-sizing:border-box;background:${BAND};border-bottom:3px solid #e0ad45;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
${O}>header>h2{flex:1;min-width:0;margin:0;font-size:20px;font-weight:900;letter-spacing:.04em;${RFB_CARVE}}
${rfbOf(`${O} `, ['.rbto-back', '.rbto-chip', '.rbto-sheethead>button', '.rbto-q'])}{min-height:44px;min-width:44px;padding:0 13px 3px;font-size:13px;${RFB_IRON}}${O} .rbto-back{display:flex;align-items:center;gap:6px}${O} .rbto-back::before{${rfbMark('back', 15)}}
/* いま変える物の名前と値 */
${O}>.rbto-title{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 18px 2px}${O}>.rbto-title>p{min-width:0;margin:0}${O}>.rbto-title b{display:block;font-size:18px;line-height:1.25;${RFB_CARVE}}${O}>.rbto-title small{display:block;font-size:12px;font-weight:700;line-height:1.35;color:#c9bdf0}
${O} .rbto-value{flex:none;min-width:86px;min-height:46px;padding:0 12px 4px;border:0;color:#ffe09a;font-size:27px;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap;background:${RFB_INSET};box-shadow:inset 0 0 0 1px #8b6a2b,inset 0 -3px 0 #8b6a2b;clip-path:${rfbCut(7)}}
/* 真ん中: 見本と、両わきの大きいボタン */
${O}>.rbto-mid{flex:1 1 0;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:9px;min-height:0;padding:6px 6px}
${O} .rbto-frame{position:relative;flex:none;overflow:hidden;background:#05030c;box-shadow:0 0 0 2px #05030c,0 0 0 5px #c08d33,0 0 0 6px #f4d27c,0 8px 16px #000a}${O} .rbto-hold{position:absolute}${O}[data-sheet] .rbto-pm{visibility:hidden}
${O} .rbto-live{position:absolute;left:0;top:0;display:flex;flex-direction:column;overflow:hidden;transform-origin:0 0;contain:layout paint size;--mh-sa-top:0px;--mh-sa-bottom:0px;--mh-sa-left:0px;--mh-sa-right:0px}${O} .rbto-poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.75}${O} .rbto-live>main{position:relative;z-index:1}
${O} .rbto-cover{position:absolute;inset:0;z-index:99999}${O} .rbto-live [data-rhythm-option-preview-panel]{display:none!important}${O} .rbto-live [data-judgment=""]{visibility:hidden}
${O} .rbto-pm{flex:none;display:grid;place-items:center;width:62px;height:118px;padding:0 0 4px;color:#fff2c9;font-size:38px;line-height:1;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;text-shadow:0 2px 2px #000a;${rfbPlate('#6d5cba', 150, 40, 'gold')}}
${rfbOf(`${O} `, ['.rbto-pm:active', '.rbto-stones>button:active', '.rbto-more:active', '.rbto-save:active', '.rbto-back:active', '.rbto-chip:active'])}{filter:brightness(.86);transform:translateY(2px)!important}${O} .rbto-pm:disabled{filter:grayscale(.8) brightness(.55)}
/* 8つの石 */
${O}>.rbto-stones{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:8px 12px 10px}
${O}>.rbto-stones>button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:58px;padding:0 2px 4px;border:0;color:#d9d0f6;background:${RFB_INSET};box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(7)}}${O}>.rbto-stones small{font-size:12px;font-weight:900;white-space:nowrap}${O}>.rbto-stones b{font-size:16px;line-height:1.15;color:#ffe09a;font-variant-numeric:tabular-nums;white-space:nowrap}
${O}>.rbto-stones>button[aria-pressed=true]{color:#fff;${rfbPlate('#7a69c4', 30, 20, 'gold')}}
/* 下のボタン */
${O}>footer{z-index:2;flex:none;padding:8px 12px calc(9px + var(--mh-sa-bottom,0px));background:${BAND};border-top:3px solid #e0ad45;box-shadow:0 -1px 0 #6b430f}${O}>footer{position:relative}${O}>footer>p{position:absolute;left:50%;bottom:calc(100% + 8px);z-index:3;width:max-content;max-width:calc(100% - 24px);margin:0;padding:7px 14px;transform:translateX(-50%);text-align:center;font-size:13px;font-weight:900;color:#ffe09a;background:#140c22f2;box-shadow:0 0 0 1px #c08d33;pointer-events:none}${O}>footer>div{display:grid;grid-template-columns:1.1fr .9fr;gap:9px}
${O}>footer button{min-height:52px;padding:0 6px 5px;font-size:16px;white-space:nowrap}${O} .rbto-more{${RFB_IRON}}${O} .rbto-save{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.15;${RFB_MAIN}}${O} .rbto-save>small{font-size:11px;font-weight:900}${O} .rbto-where{display:block;font-size:11px;font-style:normal;font-weight:900;color:#c9a55c}${O} .rbto-save:disabled{border:0!important;color:#a99bd8!important;text-shadow:none;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386!important}
/* 詳しい設定: 棚と行 */
${O}[data-rbto]:not([data-rbto=top]):not([data-wide])>.rbto-mid{flex:none;padding:0;border-bottom:3px solid #e0ad45}${O}[data-rbto]:not([data-rbto=top]):not([data-wide]) .rbto-frame{box-shadow:none;background:none}${O} .rbto-hold{transition:top .28s ease}@media(prefers-reduced-motion:reduce){${O} .rbto-hold{transition:none}}
${O}>.rbto-list{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 12px 14px;background:linear-gradient(#1a1436b8,#0d0a1fe6)}${O} .rbto-list ul{margin:0;padding:0;list-style:none}
${O} .rbto-find{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;margin-bottom:6px}${O} .rbto-find>input{min-height:44px;min-width:0;padding:0 12px;border:0;border-radius:0;color:#fff;font-size:16px;font-weight:700;background:#070411;box-shadow:inset 0 3px 8px #000,inset 0 0 0 1px #8d80c4}${O} .rbto-find>input::placeholder{color:#a99bd8}
${O} .rbto-find>button{min-height:44px;padding:0 11px 3px;font-size:13px;white-space:nowrap;${RFB_IRON}}${O} .rbto-find>button[aria-pressed=true]{color:#fff!important;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
${O} .rbto-shelves>li>button,${O} .rbto-name{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:52px;padding:4px 4px;border:0;text-align:left;color:#f6f0ff;background:none}
${O} .rbto-list li{border-bottom:1px solid #4b3f7c}${rfbOf(`${O} `, ['.rbto-shelves b', '.rbto-name b'])}{font-size:16px;line-height:1.3;text-shadow:0 1px 2px #0009}${O} .rbto-name>span{min-width:0;flex:1}${O} .rbto-name small{display:block;margin-top:1px;font-size:12px;font-weight:700;line-height:1.35;color:#c9bdf0}
${rfbOf(`${O} `, ['.rbto-shelves em', '.rbto-name>em'])}{flex:none;display:flex;align-items:center;gap:7px;font-style:normal;font-size:14px;color:#c9bdf0;white-space:nowrap}${rfbOf(`${O} `, ['.rbto-shelves em', '.rbto-name>em'], '::after')}{content:"";width:8px;height:8px;border:solid #c9bdf0;border-width:2px 2px 0 0;transform:rotate(45deg)}${rfbOf(`${O} `, ['li[data-open] .rbto-name>em'], '::after')}{transform:rotate(135deg)}
${rfbOf(`${O} `, ['.rbto-shelves em[data-changed]', 'li[data-changed] .rbto-name>em'])}{color:#ffd98a}${O} .rbto-line{display:flex;align-items:center;gap:8px}${O} .rbto-q{flex:none;min-width:40px;padding:0 10px 3px;white-space:nowrap}
${O} .rbto-lamp{flex:none;width:24px;height:24px;margin-right:4px;border-radius:50%;background:#160f2e;box-shadow:inset 0 2px 4px #000,0 0 0 2px #05030c,0 0 0 4px #8d80c4}${O} .rbto-name[aria-checked=true]>.rbto-lamp{background:radial-gradient(circle at 35% 30%,#fff,#ffd257 45%,#c97d12);box-shadow:0 0 0 2px #05030c,0 0 0 4px #e0ad45,0 0 10px #ffb52e99}
${O} li[data-open]{margin:5px 0;padding:3px 12px 12px;border-bottom:0;${rfbPlate('#5b4fa0', 150, 40, 'gold')}}${O} .rbto-body{display:grid;gap:9px;padding-top:2px}${O} .rbto-help{padding:9px 11px;font-size:13px;font-weight:700;line-height:1.6;white-space:pre-line;color:#e6defc;background:${RFB_INSET};box-shadow:inset 0 0 0 1px #4f4386}${O} .rbto-none{padding:34px 12px;text-align:center;font-size:14px;font-weight:900;color:#c9bdf0}
/* いまの行の部品(数・選ぶ札・ランプ)を、同じ石の見た目に */
${O} [data-rhythm-option-nudge]{min-height:46px!important;border:0!important;font-size:14px!important;${RFB_IRON}}${O} [data-rhythm-option-nudge]:disabled{filter:grayscale(.7) brightness(.6)}${O} [data-rhythm-option-stepper] output{display:grid;place-items:center;min-height:46px;border:0!important;border-radius:0!important;font-size:21px!important;color:#ffe09a!important;background:#070411!important;box-shadow:inset 0 0 0 1px #8b6a2b}
${O} [data-rhythm-option-stepper-label] small{color:#e6defc!important;font-size:12px}${O} [data-rhythm-option-slider]{height:14px}
${rfbOf(`${O} `, ['[data-rhythm-option-segments]>div', '.rbto-body>.grid', '[data-rbo-hell]'])}{gap:5px;border:0!important;border-radius:0!important;overflow:visible!important}
${rfbOf(`${O} `, ['[data-rhythm-option-choice]', '[data-rbo-hell]>button'])}{min-height:46px!important;padding:0 3px 2px!important;border:0!important;font-size:13px!important;color:#d9d0f6!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(6)}}${rfbOf(`${O} `, ['[data-rhythm-option-choice]', '[data-rbo-hell]>button'], '[aria-pressed=true]')}{color:#fff!important;text-shadow:0 1px 2px #000c;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
/* 叩く音が8つに増えても、4つずつ2段で「スタンダード」が折れない(狭い画面は 11px) */
${O} [data-rhythm-option-segments=noteSeType]>.grid-cols-4>button{padding-inline:1px!important;font-size:12px!important;white-space:nowrap}${rfbOf('', [`${O}[data-low]`, W], ' [data-rhythm-option-segments=noteSeType]>.grid-cols-4>button')}{font-size:11px!important;letter-spacing:-.02em}${O}[data-low] .rbto-body .grid-cols-5>button{padding-inline:0!important;font-size:11px!important;letter-spacing:-.04em;white-space:nowrap}@container(max-width:300px){${O} [data-rhythm-option-segments=noteSeType]>.grid-cols-4{grid-template-columns:repeat(3,minmax(0,1fr))!important}}
${O} [data-rhythm-option-choice-hint]{color:#ffe0b0!important;font-size:12px}${O} .mhg-tag{border:0!important;color:#efe8ff!important;text-align:left;${rfbPlate('#463a80', 60, 20, 'iron')}}${O} .mhg-tag small{color:#c9bdf0!important}${O} .mhg-plate{min-height:46px;font-size:14px!important;${RFB_IRON}}
${O} [data-rhythm-look-preset]{border:0!important;border-radius:0!important;color:#efe8ff!important;background:#1b1338!important;box-shadow:inset 0 0 0 1px #4f4386}${O} [data-rhythm-look-preset][aria-pressed=true]{color:#ffe09a!important;box-shadow:0 0 0 2px #f4d27c}
/* 数字を押した時に出る、細かく変える板 */
${O}>.rbto-sheet{container-type:inline-size;position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;flex-direction:column;max-height:66%;background:linear-gradient(#1a143699,#0d0a1fcc),${RFB_ST} 0 0/240px,#2a2152;border-top:3px solid #e0ad45;box-shadow:0 -1px 0 #6b430f,0 -12px 24px #000a}
${O} .rbto-sheethead{flex:none;display:flex;align-items:center;justify-content:space-between;padding:8px 14px}${O} .rbto-sheethead>b{font-size:18px;${RFB_CARVE}}${O} .rbto-sheetbody{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 14px calc(16px + var(--mh-sa-bottom,0px))}${O} .rbto-sheetbody section{margin-bottom:12px}${O} .rbto-sheetbody h3{margin:0 0 6px;font-size:14px;font-weight:900;color:#ffe09a}
${O} [data-rhythm-line-position]{display:flex;flex-direction:column;gap:10px}${O} [data-rhythm-line-position-side]{order:2}
/* 背の低い縦(320×568) */
${O}[data-low]>header{min-height:calc(48px + var(--mh-sa-top,0px))}${O}[data-low]>.rbto-title{padding:5px 14px 0}${O}[data-low]>.rbto-title b{font-size:16px}${O}[data-low]>.rbto-title small{font-size:11px}${O}[data-low] .rbto-value{min-height:42px;font-size:23px}${O}[data-low] .rbto-pm{width:54px;height:92px}${O}[data-low]>.rbto-stones{gap:5px;padding:5px 8px 7px}${O}[data-low]>.rbto-stones>button{min-height:47px}${O}[data-low]>.rbto-stones small{font-size:11px}${O}[data-low]>.rbto-stones b{font-size:14px}${O}[data-low]>footer{padding-top:6px}${O}[data-low]>footer button{min-height:46px;font-size:15px}
/* 横(縦横ボタンで回した時も) */
${W}{display:grid;grid-template-columns:minmax(0,1fr) 244px;grid-template-rows:auto auto minmax(0,1fr) auto}${W}>header{grid-area:1/1/2/3;min-height:calc(46px + var(--mh-sa-top,0px));padding-top:calc(1px + var(--mh-sa-top,0px));padding-bottom:1px}${W}>.rbto-title{grid-area:2/1/3/2;justify-content:center;gap:34px;padding:5px 18px 0}${W} .rbto-value{min-height:42px}
${W}>.rbto-mid{grid-area:3/1/5/2;padding:4px 8px 8px}${W}>.rbto-stones{grid-area:2/2/4/3;grid-template-columns:repeat(2,minmax(0,1fr));align-content:stretch;padding:8px 12px 6px 4px}${W}>.rbto-stones>button{min-height:44px}${W}>footer{grid-area:4/2/5/3;padding:4px 12px calc(7px + var(--mh-sa-bottom,0px)) 4px;border-top:0;box-shadow:none;background:none}${W}>footer button{min-height:46px;font-size:14px}
${W}:not([data-rbto=top]){grid-template-columns:44% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}${W}:not([data-rbto=top])>.rbto-mid{grid-area:2/1/4/2}${W}>.rbto-list{grid-area:2/2/3/3}${W}:not([data-rbto=top])>footer{grid-area:3/2/4/3;padding-left:10px}
${W}>.rbto-sheet{left:auto;top:0;width:min(340px,46%);max-height:none;border-top:0;border-left:3px solid #e0ad45}
/* まだ保存していない時の確認 */
${RFB_H} main[data-rbto] [data-rhythm-options-leave]>div{padding:18px 16px 22px!important;border:0!important;${rfbPlate('#3a2f72', 60, 20, 'gold')}}${O} [data-rhythm-options-leave-save]{min-height:52px;${RFB_MAIN}}${O} [data-rhythm-options-leave-discard]{${RFB_IRON}}${O} [data-rhythm-options-leave-cancel]{color:#d9d0f6!important}
`; };
