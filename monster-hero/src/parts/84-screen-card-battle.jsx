// ==================== 画面: MFバトルカード ====================
// 紙の『モンスターファームバトルカード』を元にしたカードバトル。設計: docs/spec/CARD_BATTLE.md
// ルールの本体とコンピューターの考え方は 82-card-battle-core.jsx、助手のひとことは 83-card-battle-lines.jsx。
// この部品は画面と保存だけを持つ(ルールの計算はしない)。
//
// 画面(gameState。カードバトルの画面は全部 CARD_ で始める。5-3「裏でクイック∞周回」の決まり)
//   CARD_TOP    … トップ。はじめての人はスターター選び、コンピューター戦の相手えらび、結果もここ
//   CARD_BATTLE … 対戦
// ★いまはデバッグ設定からだけ入れる(HOME の入口は公開の区切りで足す。社長)
// ★保存は新しいキー mh_card_*(CARD_SAVE_KEYS)だけ。既存の mh_* には一切さわらない
// カードの絵(道具 tools/card/card-image-build.js が © を消して縮めたもの)。s=240×336(手札・場)/ l=480×672(詳しい画面)。フォルダごと使う
const CARD_IMAGE_SET = Object.freeze({ imageDir: 'images/card-battle' });
const CARD_IMG = (img, size = 's') => `${CARD_IMAGE_SET.imageDir}/${size}/${img}.jpg`;
// カードの裏面(2026-10-26 社長から届いた絵。images/card-battle/{s,l}/back.jpg・作り方は tools/art-sources/card-battle/card-back/README.md)
const CARD_BACK_IMG = (size = 's') => CARD_IMG('back', size);
const CARD_KIND_LABEL = Object.freeze({ pow: 'ちから', int: 'かしこさ', spe: '特殊', dge: '回避', blk: '防御', fld: '全体' });
const CARD_TYPE_LABEL = Object.freeze({ ground: '地上', air: '空中', water: '水中' });
// 地上・空中・水中の札の色(地上は今までの色・空中は水色・水中は青。2026-10-29 社長「色で見分けやすく」)
const CARD_TYPE_TONE = Object.freeze({ ground: 'bg-indigo-900 text-white', air: 'bg-sky-300 text-sky-950', water: 'bg-blue-600 text-white' });
const CARD_LEVEL_LABEL = Object.freeze({ easy: 'EASY', normal: 'NORMAL', hard: 'HARD', expert: 'EXPERT', master: 'MASTER' });
// 難易度の札の色(対戦の上の帯。2026-10-26)
const CARD_LEVEL_TONE = Object.freeze({
  easy: 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100', normal: 'border-sky-300/70 bg-sky-500/20 text-sky-100', hard: 'border-amber-300/70 bg-amber-500/20 text-amber-100',
  expert: 'border-rose-300/70 bg-rose-500/20 text-rose-100', master: 'border-fuchsia-300/80 bg-fuchsia-500/25 text-fuchsia-100', tutorial: 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100',
});
// 結果の画面の大きい見出し(2026-10-24 改善部の点検 V6「勝ち負けが左上の小さな見出しだけ」)。tone … win / lose / plain
// 結果の画面: もらったビートPを 0 から数え上げる(0.9秒。2026-10-26 改良の案 C・カゲあつくん 2)。動きを減らす設定なら、すぐ最後の数
const CardCountUp = ({ to = 0, ms = 900 }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    const goal = Number.isFinite(Number(to)) ? Math.max(0, Math.round(Number(to))) : 0;
    if (!goal || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) { setN(goal); return undefined; }
    const t0 = performance.now(); let raf = 0;
    const tick = (now) => { const k = Math.min(1, (now - t0) / ms); setN(Math.round(goal * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
};
// 勝った結果の画面の紙ふぶき(指の操作は通す)
const CardConfetti = ({ n = 28 }) => (
  <div aria-hidden="true" data-card-confetti className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
    {Array.from({ length: n }, (_, i) => (
      <i key={i} className="mh-card-confetti absolute top-0 block h-[14px] w-[8px] rounded-[2px]"
        style={{ left: `${(i * 37) % 100}%`, background: ['#fbbf24', '#f472b6', '#60a5fa', '#34d399', '#f87171', '#ffffff'][i % 6], animationDelay: `${(i % 7) * 0.09}s`, '--cf-x': `${((i * 53) % 60) - 30}px`, '--cf-r': `${(i * 97) % 360}deg` }}/>
    ))}
  </div>
);
// 全体カードが場にあるあいだの、盤の背景(2026-10-26 社長「全体カードを使ったときは背景ごと変わるようにしたい」。改良の案 D のやり方B)。
//   字とモンスターが読めるように、どれも暗い色に、うすい模様を重ねる。表に無いカードは、カードの絵をぼかして暗くした背景にする(やり方A)
const CARD_FIELD_BG = Object.freeze({
  F115: 'repeating-linear-gradient(0deg, rgba(147,197,253,.07) 0 1px, transparent 1px 14px), linear-gradient(180deg, #0b1a3a, #0a1230 60%, #070b1f)',           // 冷静な判断: 静かな青・細い横線
  F116: 'repeating-linear-gradient(115deg, rgba(251,146,60,.10) 0 3px, transparent 3px 22px), radial-gradient(ellipse at 50% 100%, #7f1d1d, #2a0b0b 60%, #12060a)', // 壮絶な戦い: 赤・斜めの火の粉
  F117: 'repeating-radial-gradient(circle at 50% 50%, rgba(244,114,182,.08) 0 2px, transparent 2px 26px), radial-gradient(circle at 50% 50%, #5b1240, #2a0a24 60%, #12061a)', // 興奮のるつぼ: 赤紫・渦
  F118: 'radial-gradient(circle, rgba(253,224,240,.14) 1px, transparent 1.5px) 0 0 / 22px 22px, linear-gradient(180deg, #4a1638, #2a0d2a 60%, #140a1f)',       // ホリィの声援: 桃・小さな星
  F119: 'repeating-linear-gradient(90deg, rgba(253,186,116,.08) 0 2px, transparent 2px 30px), radial-gradient(ellipse at 50% 50%, #7c2d12, #2d1208 60%, #120a06)', // 必殺技の応酬: 橙・光の筋
  F120: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(250,204,21,.07) 0 10deg, rgba(168,85,247,.07) 10deg 20deg), linear-gradient(180deg, #2b1745, #1a1030 60%, #0d0a1f)', // 大混乱: 黄と紫・ぐるぐる
  F255: 'repeating-linear-gradient(45deg, rgba(253,224,71,.07) 0 1px, transparent 1px 18px), repeating-linear-gradient(-45deg, rgba(253,224,71,.07) 0 1px, transparent 1px 18px), linear-gradient(180deg, #3d2c06, #241a06 60%, #110c05)', // 純血のプライド: 金・ひし形
  F256: 'repeating-linear-gradient(0deg, rgba(165,180,252,.06) 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, rgba(165,180,252,.06) 0 1px, transparent 1px 24px), linear-gradient(180deg, #1e1b4b, #141238 60%, #0b0a24)', // 師匠のまなざし: 藍・うすい格子
  F257: 'repeating-linear-gradient(60deg, rgba(203,213,225,.07) 0 2px, transparent 2px 16px), repeating-linear-gradient(-60deg, rgba(203,213,225,.07) 0 2px, transparent 2px 16px), linear-gradient(180deg, #2e2840, #1d1a2c 60%, #100e1a)', // がんじがらめ: 灰紫・鎖の格子
  F258: 'repeating-linear-gradient(90deg, rgba(254,226,226,.06) 0 6px, transparent 6px 40px), linear-gradient(180deg, #2b2b33, #1c1c22 60%, #101014)',         // 必殺技の封印: 灰・お札の縦線
  F259: 'repeating-linear-gradient(110deg, rgba(186,230,253,.14) 0 2px, transparent 2px 14px), linear-gradient(180deg, #334155, #1e293b 60%, #0f172a)',        // 悪天候: 灰青・雨の筋
  F260: 'repeating-linear-gradient(100deg, rgba(251,146,60,.10) 0 6px, transparent 6px 26px), radial-gradient(ellipse at 50% 110%, rgba(249,115,22,.75), rgba(127,29,29,.6) 45%, #12060a 82%)', // 灼熱の地: 下から熱・立ちのぼる筋
  F261: 'radial-gradient(circle, rgba(253,224,71,.18) 1px, transparent 1.6px) 0 0 / 18px 18px, linear-gradient(180deg, #3a2f07, #221b06 60%, #110d05)',       // 飛び散る火花: 黄・点の火花
  F262: 'repeating-radial-gradient(circle at 50% 50%, rgba(196,181,253,.09) 0 2px, transparent 2px 22px), radial-gradient(circle at 50% 50%, #3b0764, #1e0838 60%, #0d0420)', // 空間のひずみ: 紫・輪
  F263: 'repeating-linear-gradient(0deg, rgba(253,230,138,.06) 0 10px, transparent 10px 44px), linear-gradient(180deg, #3b3020, #261f15 60%, #14100b)',       // 長期戦の予感: 砂色・ゆっくりした横の帯
});
const CardResultBanner = ({ title, sub, tone = 'win' }) => (
  <div data-card-result-banner={tone} className="mhms-in py-1 text-center">
    {/* 背の低い縦の画面(320×568 など)では小さくする。大きいままだと、もらったビートPが画面の下に隠れた(2026-10-27 通しの点検) */}
    <div className={`text-[44px] font-black italic leading-none tracking-wider [@media(orientation:portrait)_and_(max-height:600px)]:text-[34px] ${tone === 'win' ? 'text-amber-200' : tone === 'lose' ? 'text-slate-300' : 'text-sky-200'}`}
      style={{ textShadow: tone === 'win' ? '0 0 18px rgba(251,191,36,.65), 0 3px 0 #7c2d12' : '0 3px 0 #0f172a' }}>{title}</div>
    {sub && <div className="mt-1 text-[10px] font-black tracking-[0.3em] text-white/70 [@media(orientation:portrait)_and_(max-height:600px)]:hidden">{sub}</div>}
  </div>
);
// カードやモンスターの名前を1行に収める(2026-10-24 改善部の点検 V4「ぐるぐるアタッ/ク」「ストライクリパ/ー」)。
//   名前は1つの言葉なので折らない。長い名前だけ、入れ物の幅(cqw)に合わせて字を小さくする(size が上限・min が下限)
//   「ゴーレム(別絵キラ)」のような ( ) の付いた名前は、( ) から下の行へ分ける(名前の途中では折らない)
// 手札の名前を2行に折るとき(狭い画面・7文字以上)の切れ目。**2つの言葉の切れ目だけで折る**(2026-10-25 カゲあつくん
//   「フォー／メーション は1つの言葉の途中で割れている。1語のカタカナは割らない」)。
//   ① 「の」「・」の後ろ ② ひらがな・漢字とカタカナが切り替わる所(空中回転/アタック・きりもみ/アタック)
//   ③ カタカナだけの名前は、言葉の切れ目を機械では見分けられないので、下の表に書いた2語の名前だけ(ドラゴン/パンチ)。
//   表に無いカタカナの名前(フォーメーション・コンビネーション など1語)は割らずに、字を小さく・字の間を詰めて1行に収める
const CARD_NAME_KATAKANA_BREAKS = Object.freeze({
  'カララギマンゴー': 4, 'ファイアリバー': 4, 'フレイムビーム': 4, 'ファイアウェーブ': 4, 'パラボラビーム': 4, 'ロケットパンチ': 4,
  'レーザーブレード': 4, 'ファイナルソード': 5, 'バーストキャノン': 4, 'フェイスドリル': 4, 'ウィングカッター': 4, 'クローアタック': 3,
  'ドラゴンパンチ': 4, 'ドラゴンラッシュ': 4, 'ファイアブレス': 4, 'オイリーオイル': 4, 'タイムディレイ': 3, 'デススラッシュ': 2,
  'デスファイナル': 2, 'ニードルターン': 4, 'ファイナルボム': 5, 'サテラアタック': 3, 'メテオドライブ': 3, 'マインドフレア': 4,
  'ヒップアタック': 3, 'マッハトルネード': 3, 'デルタアタック': 3, 'スピンカッター': 3, 'ダブルチョップ': 3, 'ボディーブロー': 4,
  'ワンツーパンチ': 4, 'マシンガンパンチ': 5,
  'ピコピコハンマー': 4, 'ゴーストラッシュ': 4, // ゴースト(2026-10-27)
  'アイスブレード': 3, 'ドルフィンブロー': 5, 'クリスタルレイン': 5, 'ホワイトエレジー': 4, 'アクアウェイブ': 3, 'アクアブラスト': 3, 'アイスコフィン': 3, 'クリスタルアロー': 4, // 水・氷のカード(切れ目が表に無く1語扱いで2行にならなかった)
});
const cardNameScript = (c) => (/[ァ-ヴー]/.test(c) ? 'k' : /[ぁ-ゖ]/.test(c) ? 'h' : /[一-龯々]/.test(c) ? 'j' : 'o');
const cardNameSplit = (text) => {
  const ch = [...text];
  const cut = (i) => [ch.slice(0, i).join(''), ch.slice(i).join('')];
  if (CARD_NAME_KATAKANA_BREAKS[text]) return cut(CARD_NAME_KATAKANA_BREAKS[text]);
  // 「の」「・」の後ろをいちばん先に(ヒノトリの/復活。「ヒノトリ/の復活」にしない)。無ければ、ひらがな・漢字とカタカナの切り替わり。まんなかに近い所から
  const mid = ch.length / 2;
  const near = (list) => list.sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid))[0];
  const afterNo = [];
  const scriptTurn = [];
  for (let i = 1; i < ch.length; i++) {
    if (/[の・]/.test(ch[i - 1])) afterNo.push(i);
    else if (cardNameScript(ch[i - 1]) !== cardNameScript(ch[i]) && (cardNameScript(ch[i - 1]) === 'k' || cardNameScript(ch[i]) === 'k') && ch[i] !== 'の') scriptTurn.push(i);
  }
  if (afterNo.length) return cut(near(afterNo));
  if (scriptTurn.length) return cut(near(scriptTurn));
  return null; // 1語(割らない)
};
// twoLine … 手札の名前。箱が狭い(56px 以下・320幅や横画面の手札)ときだけ、長い名前(7文字以上)を言葉の切れ目で2行に折る。
//   1行のまま縮めると、いちばん小さい字(7px)でも入らず端が切れていた(2026-10-25 カゲあつくん「カララギマンゴ/ー」)。
//   切れ目の無い1語(フォーメーション など)は、字を小さく(5pxまで)・字の間を詰めて1行に収める(CSS の mh-nf-squeeze)。
//   倍率は 94(字の幅が広い等幅フォントでも入るように。104 だと IPAゴシックで 58・76px の箱から2〜4px はみ出した。2026-10-25)
//   狭いときは短い名前も2行ぶんの高さを取り、手札の絵の高さをそろえる(CSS の mh-nf-*。70-bootstrap.jsx)
// 画面いっぱいに重ねる窓(fixed inset-0)の上下の余白。iPhone の時計・電池の帯(上)とホームバー(下)に中身がかからないよう、
//   元の余白とセーフエリアの大きいほうを取る(2026-11-04 テスターさん: 戦術カードをえらぶ窓の「←戻る」が時計の帯に重なって押せなかった。
//   fixed の窓は body のセーフエリアの余白の外まで広がるので、窓ごとに取る)。base … 元の上下の余白(クラスの p-3 なら '.75rem')
const cardSafePad = (base = '0px') => ({ paddingTop: `max(${base}, env(safe-area-inset-top))`, paddingBottom: `max(${base}, env(safe-area-inset-bottom))` });
// 2行に折る幅は名前の長さで決める(2026-11-01 見た目の点検 C「長い名前は2行まで折る・縮めるのは2行でも入らないときだけ」)。
//   1行のまま 11px で入る幅(字数 × 11px ÷ 0.96)より箱が狭いときに2行へ。7字 80px・8字 92px・9字 103px・10字以上 115px(CSS の mh-nf-n*)。
//   それまでは 56px 以下だけ折っていて、57〜115px の箱(390幅の手札・デッキを組む画面)では字が 7〜8px まで縮んでいた
// tall … 2行になりうる幅(115px 以下)では、短い名前も2行ぶんの高さを取る(手札・カードの並びの高さをそろえる)。
//   手札は、長い名前が1枚でもあるときだけ(無いときは今までと同じ高さ)
const CardNameFit = ({ name, size = 10, min = 7, className = '', style = null, twoLine = false, tall = false }) => {
  const text = String(name == null ? '' : name);
  const m = /^(.+?)([(（].+)$/.exec(text);
  const lines = m ? [m[1], m[2]] : [text];
  const long = twoLine && !m && [...text].length >= 7;
  const two = long ? cardNameSplit(text) : null;
  const squeeze = long && !two;
  const fit = (t) => `clamp(${squeeze ? 5 : min}px, ${((squeeze ? 94 : 96) / Math.max(1, [...t].length)).toFixed(1)}cqw, ${size}px)`;
  const row = (t, i) => <span key={i} className={`block overflow-hidden whitespace-nowrap text-center ${squeeze ? 'mh-nf-squeeze' : ''}`} style={{ fontSize: fit(t), textOverflow: 'clip' }}>{t}</span>;
  return (
    <span className={`block w-full ${two ? `mh-nf-n${Math.min(10, [...text].length)}` : ''} ${twoLine && tall ? 'mh-nf-tall' : ''} ${className}`} style={{ containerType: 'inline-size', '--nf-2l': `${Math.round(size * 2.1)}px`, ...(style || {}) }}>
      <span className={twoLine ? `mh-nf-a block ${two ? 'mh-nf-hide' : ''}` : 'block'}>{lines.map(row)}</span>
      {two && <span data-card-name-two className="mh-nf-b">{two.map(row)}</span>}
    </span>
  );
};
// 相手の助手ごとの対戦の既定の曲(社長 台帳 #3438)。対人戦は ichika_battle(対人戦の区切りで使う)
// ききは綺季一閃のフル版(eiki_boss)。きゅうこの Toward the Stars はゲームに short 版しかないので、それを使う
//   曲の値は 82 の CARD_CPU_PLAYLIST_DEFAULT(助手と対戦の曲の並びの既定)に1か所で書いてある
const CARD_AI_BGM = Object.freeze(Object.fromEntries(Object.entries(CARD_CPU_PLAYLIST_DEFAULT).map(([who, list]) => [who, list[0]])));
const CARD_PVP_BGM = 'ichika_battle';
// 助手と対戦の曲の並び(2026-10-26): オプションで助手ごとに決めた1〜5曲。前の1曲えらび(mh_card_bgm_v1 の cpu)は使わない
const cardCpuPlaylistOf = (playlist, who) => {
  const list = playlist && playlist.assistants && Array.isArray(playlist.assistants[who]) ? playlist.assistants[who] : [];
  return list.length ? list : (CARD_AI_BGM[who] ? [CARD_AI_BGM[who]] : []);
};
const cardIsBgmTrack = (id) => typeof BGM_TRACKS !== 'undefined' && BGM_TRACKS.some((t) => t.id === id);
// 鳴らす曲(onBgm に渡す形)。ランダム(CARD_BGM_RANDOM)は選べる曲ぜんぶの並び → 60-app が開くたび・対戦を始めるたびにシャッフルして流す
// 「おまかせ」で選ぶ曲は、一覧に出している曲だけ(公開を止めている曲・時刻前の曲は入れない。13-bgm の bgmListedTracks)
const cardBgmAllTracks = () => (typeof bgmListedTracks === 'function' ? bgmListedTracks().map((t) => t.id) : typeof BGM_TRACKS !== 'undefined' ? BGM_TRACKS.map((t) => t.id) : []);
const cardBgmOf = (v) => {
  if (v === CARD_BGM_RANDOM) return cardBgmAllTracks();
  if (Array.isArray(v) && v.includes(CARD_BGM_RANDOM)) return cardBgmAllTracks();
  return v;
};
// 試聴でランダムのときに流す1曲
const cardBgmRandomOne = () => { const all = cardBgmAllTracks(); return all.length ? all[Math.floor(Math.random() * all.length)] : null; };
// モンスターの絵(5-3)。モンヒロにいる種族はいまのゲームの絵、いない16種族は社長から届いた立ち絵(#3437 でクラフトくんが取り込んだ)。
// 混血の15体は、立ち絵が届いた子から立ち絵にする(HYBRID_MONSTER_IMGS)。まだの子はカードの絵で代える(社長)
// キュービ(2026-11-04 新血統)・ウンディーネ(2026-11-11)はモンヒロにいるモンスターなので、本編の立ち絵(ALL_PLAYER_MONSTERS.Kyubi・Undine)
const CARD_SPECIES_ART = Object.freeze({ tiger: 'Tiger', golem: 'Golem', suezo: 'Suezo', pixie: 'Pixie', hare: 'Ham', mocchi: 'Mocchi', monol: 'Monol', plant: 'Plant', ghost: 'Ghost', kyubi: 'Kyubi', undine: 'Undine' });
const cardNewSpeciesArt = () => ({
  dino: typeof MF_DINO_IMG !== 'undefined' ? MF_DINO_IMG : null,
  gali: typeof MF_GALI_IMG !== 'undefined' ? MF_GALI_IMG : null,
  naga: typeof MF_NAGA_IMG !== 'undefined' ? MF_NAGA_IMG : null,
  dragon: typeof MF_DRAGON_IMG !== 'undefined' ? MF_DRAGON_IMG : null,
  henger: typeof MF_HENGER_IMG !== 'undefined' ? MF_HENGER_IMG : null,
  durahan: typeof MF_DURAHAN_IMG !== 'undefined' ? MF_DURAHAN_IMG : null,
  arrowhead: typeof MF_ARROWHEAD_IMG !== 'undefined' ? MF_ARROWHEAD_IMG : null,
  zilla: typeof MF_ZILLA_IMG !== 'undefined' ? MF_ZILLA_IMG : null,       // グジラは地上も水中も同じ立ち絵(社長)
  phoenix: typeof MF_PHOENIX_IMG !== 'undefined' ? MF_PHOENIX_IMG : null,
  joker: typeof MF_JOKER_IMG !== 'undefined' ? MF_JOKER_IMG : null,
  jell: typeof MF_JELL_IMG !== 'undefined' ? MF_JELL_IMG : null,
  mew: typeof MF_MEW_IMG !== 'undefined' ? MF_MEW_IMG : null,
  metalner: typeof MF_METALNER_IMG !== 'undefined' ? MF_METALNER_IMG : null,
  worm: typeof MF_WORM_IMG !== 'undefined' ? MF_WORM_IMG : null,
  centaur: typeof MF_CENTAUR_IMG !== 'undefined' ? MF_CENTAUR_IMG : null,
  colorpandora: typeof MF_COLORPANDORA_IMG !== 'undefined' ? MF_COLORPANDORA_IMG : null,
});
const cardMonArt = (mon) => {
  // 混血は、立ち絵が届いた子だけ立ち絵(クラフトくんの HYBRID_MONSTER_IMGS。番号から引く)。まだの子はカードの絵
  if (mon.main) return (typeof HYBRID_MONSTER_IMGS !== 'undefined' && HYBRID_MONSTER_IMGS && HYBRID_MONSTER_IMGS[mon.no]) || null;
  const id = CARD_SPECIES_ART[mon.species];
  const m = id && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[id] : null;
  if (m && m.imgUrl) return m.imgUrl;
  return cardNewSpeciesArt()[mon.species] || null;
};
// ---- 立ち絵を前もって読む(2026-10-31 社長「対戦時に出る立ち絵モンスターが表示されないときがある。事前ダウンロードとかでなんとか」) ----
//   立ち絵は事前ダウンロードの「バトル」に入っていて、カードだけの人・初めて見る子は対戦のその場で通信していた(遅い回線だと対戦開始の画面に間に合わない)。
//   ・対戦開始の画面(83 の CardVsIntro)の前に、両方の3体の立ち絵とカードの絵を読む(上限つき)
//   ・読めなければ1回読み直す。それでもだめなら、その子はカードの絵で出す(真っ白にしない)
//   ・一度読めた絵は、事前ダウンロード(sw.js)が端末にためるので、次からは通信なしで出る。自動の事前ダウンロードにも立ち絵を入れた(25 の assetCardArtPaths)
const CARD_ART_STATE = new Map(); // URL → 'ok' | 'ng' | 読んでいる途中の Promise(この起動のあいだだけ)
const cardArtRetryUrl = (url) => `${url}${url.includes('?') ? '&' : '?'}r=${Date.now()}`;
const cardArtLoadOne = (url) => {
  if (!url || typeof Image === 'undefined') return Promise.resolve(false);
  const s = CARD_ART_STATE.get(url);
  if (s === 'ok') return Promise.resolve(true);
  if (s === 'ng') return Promise.resolve(false);
  if (s && typeof s.then === 'function') return s;
  const p = new Promise((res) => {
    const go = (u, left) => {
      const im = new Image();
      im.onload = () => { CARD_ART_STATE.set(url, 'ok'); res(true); };
      im.onerror = () => { if (left > 0) setTimeout(() => go(cardArtRetryUrl(url), left - 1), 600); else { CARD_ART_STATE.set(url, 'ng'); res(false); } };
      im.src = u;
    };
    go(url, 1);
  });
  CARD_ART_STATE.set(url, p);
  return p;
};
const cardArtUrlsOf = (db, nos) => [...new Set((nos || []).flatMap((no) => { const m = cardMonsterOf(db, no); return m ? [cardMonArt(m), CARD_IMG(m.img)].filter(Boolean) : []; }))];
// 前もって読む。読み終わるか capMs たったら終わる(長く待たせない)
const cardArtPreload = (db, nos, capMs = 2500) => Promise.race([Promise.all(cardArtUrlsOf(db, nos).map(cardArtLoadOne)), new Promise((r) => setTimeout(r, capMs))]);
const cardArtReady = (db, nos) => cardArtUrlsOf(db, nos).every((u) => CARD_ART_STATE.get(u) === 'ok' || CARD_ART_STATE.get(u) === 'ng');
// 読めなかった立ち絵は出さない(カードの絵で代える)
const cardMonArtOk = (mon) => { const a = cardMonArt(mon); return a && CARD_ART_STATE.get(a) !== 'ng' ? a : null; };
// <img> で読めなかったとき: 1回読み直し、だめならカードの絵へ(fallback)
const cardArtOnError = (url, fallback) => (e) => {
  const el = e.currentTarget;
  const n = Number(el.dataset.artTry || 0);
  if (n < 1 && url) { el.dataset.artTry = '1'; setTimeout(() => { el.src = cardArtRetryUrl(url); }, 500); return; }
  if (url) CARD_ART_STATE.set(url, 'ng');
  if (fallback && n < 2) { el.dataset.artTry = '2'; el.style.objectFit = 'contain'; el.src = fallback; }
};
// 自動の事前ダウンロード・「バトルカード」のまとまりに入れる立ち絵のパス(25 の assetCardArtPaths が読む。?v= は外す)
const cardArtPrefetchPaths = () => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  if (!db) return [];
  return [...new Set(Object.values(db.monsters).map((m) => cardMonArt(m)).filter(Boolean).map((u) => String(u).split('?')[0].replace(/^\.\//, '')))];
};
// キラ・レアキラ(別絵キラ)の立ち絵の光(2026-10-30 社長「キラとレアキラはエフェクトつきになるようにしたい」・見本のページのとおり)
//   kira … ふちが虹色に移り変わり、十字のきらめきが時々走る(3つ) / rare … 金のふち・後ろに光の輪がゆっくり回って脈打つ・光の粒が舞う(6つ)
//   CSS だけで動かす(軽く)。動きを減らす設定(prefers-reduced-motion)と、オプションの「揺らさない」(calm)では、ふちの光だけ
const cardKiraOf = (db, no) => { const v = String(((db && cardMonsterOf(db, no)) || {}).variant || ''); return v.includes('別絵キラ') ? 'rare' : v.includes('キラ') ? 'kira' : null; };
// 2026-10-31 社長「バトル中の立ち絵も強化して」→ 動画を見て「もっとわかりやすく。モンスターのセンター位置をちゃんと合わせて。ライガーみたいに尻尾があるやつは注意」。
//   決まった案B(オーロラと粒)に合わせ、ふつうの子・キラ・レアキラの違いが場でひと目で分かる強さにする。
//   kira … 色が移り変わる太いふち・体の後ろで色の光が脈打つ・ふちのまわりで星が5つまたたく /
//   rare … 金と桃色の太いふち・体の後ろで虹まじりの光の線が回る・その外を虹の輪が逆に回る・強い金の光・後ろで光の粒が10舞い上がる
//   2026-10-31 社長「レアキラの光り方がモンスター自身の色を変えてる」→ 光は絵の「後ろ」と「ふち(輪郭の外)」だけ。絵の上に重ねる光(オーロラ・光の帯)はやめた
//   光の中心と大きさは、絵の四角ではなく「体」に合わせる(ART_BODY_CENTERS。tools/image/make-art-body-centers.js が測る。尻尾・羽は数えない)
const CARD_KIRA_SPARKS = Object.freeze([[-0.08, 0.3, 0], [1.06, 0.16, 1.3], [1.04, 0.72, 2.5], [-0.06, 0.78, 0.7], [0.5, -0.1, 1.9]]); // 体の範囲の外寄り(絵の上に乗らない)
const CARD_RARE_MOTES = Object.freeze([[-0.12, 0], [0.02, 1.1], [0.5, 0.5], [0.98, 1.7], [1.12, 2.3], [0.62, 2.9], [0.38, 1.5], [1.05, 0.8], [-0.05, 2.6], [0.85, 2]]); // 体の後ろ・左右から舞い上がる
// 体の範囲 [中心の横, 中心の縦, 左, 上, 右, 下](絵に対する割合)。表に無い絵は、下寄りの真ん中
// 中心の横は、立ち絵をそろえるのと同じ「体の真ん中」(monsterArtAxisOf)。表に無い絵は測った重心のまま
const cardKiraBodyOf = (src) => { const v = _cardKiraRangeOf(src); const ax = typeof monsterArtAxisOf === 'function' ? monsterArtAxisOf(src) : null; return ax === null ? v : [ax, ...v.slice(1)]; };
const _cardKiraRangeOf = (src) => (typeof ART_BODY_CENTERS !== 'undefined' && src ? ART_BODY_CENTERS[String(src).split('?')[0].replace(/^images\//, '')] : null) || [0.5, 0.56, 0.18, 0.12, 0.82, 1];
// 体を囲む円の大きさ(絵の幅に対する割合)。絵の横÷縦は ART_CONTENT_BOXES の5番目(無ければ正方形)
const cardKiraBodySize = (src) => {
  const [, , x0, y0, x1, y1] = cardKiraBodyOf(src);
  const box = typeof cardVsBoxOf === 'function' ? cardVsBoxOf(src) : null;
  const a = box && Number.isFinite(box[4]) && box[4] > 0 ? box[4] : 1;
  return Math.max(x1 - x0, (y1 - y0) / a);
};
// 体の後ろ(back)と前(front)に重ねる光。style … 絵と同じ置き場所・大きさ・transform(絵の箱に重ねる)。
//   back は z-index -1 で絵の後ろへ回る(親に isolation: isolate)。calm(揺らさない)・動きを減らす設定(CSS)では出さない
const CardKiraAura = ({ kind, src, layer, calm = false, style = null }) => {
  if (!kind || calm) return null;
  const [cx, cy, x0, y0, x1, y1] = cardKiraBodyOf(src);
  const d = cardKiraBodySize(src);
  const at = (k) => ({ left: `${cx * 100}%`, top: `${cy * 100}%`, width: `${d * k * 100}%` });
  return (
    <span data-card-kira-fx={kind} data-card-kira-layer={layer} aria-hidden="true" className={`mh-kira-fx mh-kira-fx-${layer}`} style={style || undefined}>
      {layer === 'back' && kind === 'rare' && <><span className="mh-rare-aurora" style={at(1.95)}/><span className="mh-rare-halo" style={at(1.55)}/><span className="mh-rare-glow" style={at(1.15)}/></>}
      {layer === 'back' && kind === 'kira' && ['g1', 'g2', 'g3'].map((g) => <span key={g} className={`mh-kira-glow ${g}`} style={at(1.15)}/>)}
      {layer === 'front' && kind === 'kira' && CARD_KIRA_SPARKS.map(([x, y, t], i) => <span key={i} className="mh-kira-spark" style={{ left: `${(x0 + x * (x1 - x0)) * 100}%`, top: `${(y0 + y * (y1 - y0)) * 100}%`, animationDelay: `${t}s` }}/>)}
      {layer === 'back' && kind === 'rare' && CARD_RARE_MOTES.map(([x, t], i) => <span key={i} className="mh-rare-mote" style={{ left: `${(x0 + x * (x1 - x0)) * 100}%`, top: `${y1 * 100 - 4}%`, animationDelay: `${t}s` }}/>)}
    </span>
  );
};
const cardKiraRimClass = (kind) => (kind === 'rare' ? 'mh-rare-rim' : 'mh-kira-rim');
// カードの絵(枠つき)のキラ・レアキラ・銀の光(2026-10-31 社長「光り方は案B オーロラと粒」「ブリーダー・場のカード33枚に銀の光の帯」・
//   見本は docs/progress/card-pack-fx)。手持ちの一覧・デッキを組む画面・売り場・パック・カードを大きく見る画面で使う(対戦中の手札には付けない)
//   rare … オーロラが流れ、光の帯が走り、光の粒が舞い上がる・金のふち / kira … ふちの色が移り変わり、星がまたたく /
//   silver … 銀の光の帯(ブリーダーのカード。レアの段は無く、見た目だけ)。CSS は 70-bootstrap の .mh-shine-*(動かすのは transform と opacity だけ)
const cardShineOf = (db, no) => { const c = db ? cardOf(db, no) : null; if (c) return c.user === 'breeder' ? 'silver' : null; return cardKiraOf(db, no); };
const CARD_SHINE_STARS = Object.freeze([[24, 26, 0], [74, 40, 0.9], [44, 74, 1.6]]);
const CARD_SHINE_MOTES = Object.freeze([[15, 0], [30, 0.5], [45, 1.1], [60, 0.3], [75, 0.8], [88, 1.4]]);
// children(カードの絵)を光の層で包む。kind が無ければそのまま返す。className … 包む枠の形(角の丸みなど)
const CardShine = ({ kind, className = '', children }) => {
  if (!kind) return children;
  return (
    <span data-card-shine={kind} className={`mh-shine ${className}`}>
      {children}
      {kind === 'rare' && <><span aria-hidden="true" className="mh-shine-l mh-shine-aurora"/><span aria-hidden="true" className="mh-shine-l mh-shine-sheen"/><span aria-hidden="true" className="mh-shine-l mh-shine-rare-rim"/>
        {CARD_SHINE_MOTES.map(([x, d], i) => <span key={i} aria-hidden="true" className="mh-shine-l mh-shine-mote" style={{ left: `${x}%`, animationDelay: `${d}s` }}/>)}</>}
      {kind === 'kira' && <>{['r1', 'r2', 'r3'].map((r) => <span key={r} aria-hidden="true" className={`mh-shine-l mh-shine-rim ${r}`}/>)}
        {CARD_SHINE_STARS.map(([x, y, d], i) => <span key={i} aria-hidden="true" className="mh-shine-l mh-shine-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}/>)}</>}
      {kind === 'silver' && <><span aria-hidden="true" className="mh-shine-l mh-shine-silver"/><span aria-hidden="true" className="mh-shine-l mh-shine-silver-rim"/></>}
    </span>
  );
};
// 立ち絵(img。中身の大きさそのままの箱)を、キラの光で包む。kind が無ければそのまま返す。
//   ふちの光(filter)は絵だけにかけ、後ろ・絵の形・前の光はその外に置く(中で動かすと、ふちの光を毎こま描き直して重くなる)。
//   fx … { src, transform, calm }。transform … 絵と同じ transform(広げる・左右の向き)。光も同じ形で重ねる
const cardKiraWrap = (kind, el, fx = null) => {
  if (!kind) return el;
  const rim = <span data-card-kira={kind} className={`${cardKiraRimClass(kind)} inline-flex items-end justify-center`}>{el}</span>;
  if (!fx || fx.calm) return rim;
  const pos = { inset: 0, ...(fx.transform ? { transform: fx.transform } : null) };
  return (
    <span className="relative inline-flex items-end justify-center" style={{ isolation: 'isolate' }}>
      <CardKiraAura kind={kind} src={fx.src} layer="back" style={pos}/>
      {rim}
      <CardKiraAura kind={kind} src={fx.src} layer="front" style={pos}/>
    </span>
  );
};
// 場の立ち絵を、絵の「中身の範囲」(ART_CONTENT_BOXES。対戦開始の画面の cardVsBoxOf と同じ表)で要素いっぱいへ広げる
// (2026-10-30 社長「同じ血統同士のサイズがあってない」)。カード用に届いた絵(ジェントルなど)は中身が端までなので広げず、
// 余白のある古い立ち絵(モッチー・スエゾー・ライガーなど)だけが広がる。1体ずつの数字は持たない(表から計算する)。
// 中身は要素の高さを越えない(幅は CARD_FIELD_ART_SPREAD 倍まで)・足もとは下にそろえる。相手(flip)は左右を返す。広げないなら null
// 横に広い中身(プラントの花など)は、要素の幅のこの倍まで左右に出てよい。場の絵の枠(artSize)は、どの画面でも
// 横が高さの 1.23 倍以上あるので、正方形の絵を高さいっぱいにしても 1.15 倍なら枠の中に収まる
const CARD_FIELD_ART_SPREAD = 1.15;
const cardFieldArtTransform = (src, flip) => {
  const box = typeof cardVsBoxOf === 'function' ? cardVsBoxOf(src) : null;
  if (!box) return null;
  const [x0, y0, x1, y1] = box;
  // 体の真ん中が絵の真ん中に無い子は、体の真ん中を要素の真ん中へ(15 の monsterArtAxisOf)。幅は体の真ん中から長いほうの2倍で見る(尻尾が枠から出ない)
  const axis = typeof monsterArtAxisOf === 'function' ? monsterArtAxisOf(src) : null;
  const mid = axis === null ? (x0 + x1) / 2 : axis;
  const fw = Math.max(0.01, axis === null ? x1 - x0 : 2 * Math.max(axis - x0, x1 - axis)), fh = Math.max(0.01, y1 - y0);
  // 縦長の絵は要素も縦長なので、枠の幅に対する上限は 縦÷横 のぶん広い
  const k = Math.min(CARD_FIELD_ART_SPREAD / (axis === null ? fw : fw * Math.min(1, box[4] || 1)), 1 / fh);
  if (axis === null && !(k > 1.02)) return null;
  const tx = (flip ? 1 : -1) * k * (mid - 0.5) * 100;
  const ty = (1 - (0.5 + k * (y1 - 0.5))) * 100;
  return `translate(${tx.toFixed(1)}%, ${ty.toFixed(1)}%) scale(${(flip ? -k : k).toFixed(3)}, ${k.toFixed(3)})`;
};
// バトルカードの「今日」は朝4時区切り(jstDayKey4 と同じ。2026-11-07 社長「バトルカードの日付変更線を4時にして」。前は0時)
const cardTodayJst = () => new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
const cardCaption = (c) => (!c ? '' : c.kind === 'dge' ? '回避' : c.kind === 'blk' ? '防御' : c.kind === 'spe' ? '特殊' : c.kind === 'fld' ? '全体' : Number.isFinite(c.damage) ? `ダメージ${c.damage}` : '');   // 全体カードはダメージが無い(「ダメージnull」と出ていた)
// 場の子に今かかっている効果(2026-10-28 社長「こういう効果がかかってるやつがわからない バフとかデバフとか」・案A)。
//   ルールの項目を読むだけ。返す [{ key, short(札の言葉), left(「次」「あと2」など), text(窓の説明), tone, pill(札に出すか) }]
//   left … 上の帯の「ターン◯」は片方の番ごとに1つ進む。「あと2」はこの番を入れて2つの番のあいだ
const cardMonStatuses = (st, p, m) => {
  const mon = st && st.players[p] && st.players[p].mons[m];
  if (!mon || mon.ko) return [];
  const T = st.turn;
  const left = (until) => (until > T ? `あと${until - T + 1}` : '今'); // 札は短く(「次」「あと2」とそろえる)。窓の説明は「このターン」
  const out = [];
  const kindsJa = (ks) => (ks || []).map((k) => (k === 'pow' ? 'ちから' : k === 'int' ? 'かしこさ' : k)).join('・');
  [['multNow', mon.multNow], ['mult', mon.mult]].forEach(([key, m]) => { if (m && Number.isFinite(m.turn) && m.turn >= T) out.push({ key, short: `技×${m.n}`, left: m.turn > T ? '次' : '今', text: `${m.turn > T ? '次のターン' : 'このターン'}の${kindsJa(m.kinds)}技のダメージが${m.n}倍`, tone: 'up', pill: true }); });
  if (mon.charge) out.push({ key: 'charge', short: `ため×${mon.charge.n}`, left: '', text: `次の${kindsJa(mon.charge.kinds)}技のダメージが${mon.charge.n}倍(ダメージを受けると消える)`, tone: 'up', pill: true });
  if (Number.isFinite(mon.safeUntil) && mon.safeUntil >= T) out.push({ key: 'safe', short: '無敵', left: left(mon.safeUntil), text: 'ダメージを受けない', tone: 'guard', pill: true });
  if (Number.isFinite(mon.noGuardUntil) && mon.noGuardUntil >= T) out.push({ key: 'noGuard', short: '守れない', left: left(mon.noGuardUntil), text: '回避・防御のカードを出せない', tone: 'down', pill: true });
  if (Number.isFinite(mon.airUntil) && mon.airUntil >= T) out.push({ key: 'air', short: '空中', left: left(mon.airUntil), text: '持ちょうが空中(地上のモンスターしか狙えない技は当たらない)', tone: 'type', pill: true });
  else if (Number.isFinite(mon.waterUntil) && mon.waterUntil >= T) out.push({ key: 'water', short: '水中', left: left(mon.waterUntil), text: '持ちょうが水中', tone: 'type', pill: true });
  (Array.isArray(st.taunts) ? st.taunts : []).filter((t) => t && t.by === p && t.m === m && t.turn >= T).forEach((t, i) => out.push({ key: `taunt${i}`, short: t.mode === 'not' ? 'ねらえない' : '狙い固定', left: left(t.turn), text: t.mode === 'not' ? '相手はこのモンスターを狙えない' : '相手の攻撃は、このモンスターしか狙えない', tone: 'aim', pill: true }));
  if (mon.cocoon) out.push({ key: 'cocoon', short: 'まゆ', left: '', text: '羽化のほかのカードは出せない', tone: 'down', pill: true });
  // 水牢(ウンディーネ 2026-11-11): この子の番(今か次)に、ちから技・かしこさ技のガッツが増える
  const cuT = T + (st.active === p ? 0 : 1);
  const cu = typeof cardCostUpOf === 'function' ? cardCostUpOf(st, p, m, cuT) : 0;
  if (cu > 0) out.push({ key: 'costUp', short: `水牢+${cu}`, left: st.active === p ? '今' : '次', text: `${st.active === p ? 'このターン' : '次のターン'}は、ちから技・かしこさ技の消費ガッツが+${cu}`, tone: 'down', pill: true });
  if (mon.stunTurn === T + (st.active === p ? 0 : 1)) out.push({ key: 'stun', short: '攻撃できない', left: st.active === p ? '今' : '次', text: `${st.active === p ? 'このターン' : '次のターン'}は攻撃できない`, tone: 'down', pill: false });
  return out;
};
const CARD_STATUS_TONE = { up: 'bg-rose-400 text-slate-950', down: 'bg-slate-300 text-slate-950', guard: 'bg-emerald-300 text-slate-950', type: 'bg-sky-300 text-slate-950', aim: 'bg-amber-300 text-slate-950' };
// 効果の一覧(「+2」を押したときの窓と、長押しの詳しい画面の下。対戦・観戦で同じ部品)
const CardStatusList = ({ list }) => (!list || !list.length ? null : (
  <div data-card-status-list className="space-y-1.5">
    {list.map((x) => (
      <div key={x.key} className="flex items-start gap-2">
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black ${CARD_STATUS_TONE[x.tone] || CARD_STATUS_TONE.down}`}>{x.short}{x.left ? ` ${x.left}` : ''}</span>
        <span className="min-w-0 text-[12px] font-bold leading-snug text-slate-200" style={JA_WRAP_STYLE}>{cardJaWrap(x.text)}</span>
      </div>
    ))}
  </div>
));
const CardStatusSheet = ({ name, list, onClose }) => (
  <div data-card-status-sheet onClick={onClose} className="fixed inset-0 flex items-center justify-center bg-black/60 px-4" style={{ ...cardSafePad('.5rem'), zIndex: MODAL_Z.dialog }}>
    <div className="w-full max-w-sm rounded-2xl border-2 border-amber-300/80 bg-slate-950/95 p-3 text-slate-100">
      <div className="mb-2 flex items-start gap-2">
        <span className="min-w-0 flex-1 text-[16px] font-black" style={JA_WRAP_STYLE}>{name}にかかっている効果</span>
        <span aria-hidden="true" className="shrink-0 text-[16px] font-black leading-none text-slate-400">✕</span>
      </div>
      <CardStatusList list={list}/>
    </div>
  </div>
);
// 出すカードの大写し1枚の高さ。何枚も同時に出すときは、横に並べて画面の幅に収まる高さまで小さくする
//   (前は高さだけで決めていて、3枚以上だと 390×844 で横にはみ出して切れた。2026-10-29 社長「カードを3枚以上使うと画面が切れる」)。
//   幅 = 画面の幅 − 左右の余白(32px) − すき間(6px×(n−1)) を n で割る。高さはその 7/5 倍
const cardBigHeight = (n) => {
  const k = Math.max(1, n || 1);
  return `min(${k > 1 ? 30 : 38}vh, 300px, calc((100vw - ${32 + 6 * (k - 1)}px) / ${k} * 1.4))`;
};
// 手札の番号の並びを、カードの名前(番号)の並びにする(同じ名前の組み合わせを1つにまとめる)
const cardHandNameKey = (hand, idx) => idx.map((i) => hand[i]).sort().join(',');
// 記録の1行の文。守り・回避で減った当たりは「(5 → 2)」を添える(82 が from・to を持たせる。古い記録には無いので、そのままの文)
const cardLogText = (l) => (!l ? '' : Number.isFinite(l.from) && Number.isFinite(l.to) ? `${l.text}(${l.from} → ${l.to})` : l.text);
// 守りの札を短く(守った子の上の印・「◯◯を使った」に出す。2026-10-27 社長・案A)
const cardGuardShort = (c) => {
  if (!c) return '';
  if (c.kind === 'dge') return '回避';
  const e = c.effects || [];
  const r = e.find((x) => x.t === 'reduce');
  if (r) return `防御 −${r.n}`;
  if (e.some((x) => x.t === 'reduceHalf')) return '防御 半分';
  if (e.some((x) => x.t === 'reduceAll')) return '防御 0';
  if (e.some((x) => x.t === 'reflect')) return 'はね返す';
  if (e.some((x) => x.t === 'endure')) return '根性';
  return c.name;
};
const CARD_GUTS_TAP_GUARD_MS = 400; // 「攻撃終わり」をさわってから、この間は「ターン終了」を受け付けない
// 守りの番の「受けるダメージ 前 → 後」と「◯◯(防御 −3)を使った」(対戦・観戦・マルチで同じ部品。pv は 82 の cardGuardPreview)
//   tight … まんなかが狭いとき(320×568 の守りの番・stageFit が上がったとき)は1行にまとめる(2行だと記録の下が切れた)
const CardGuardPreview = ({ db, pv, compact = false, tight = false }) => {
  if (!pv || !pv.cards.length) return null;
  const names = pv.cards.map((no) => { const c = cardOf(db, no); return c ? `${c.name}(${cardGuardShort(c)})` : ''; }).filter(Boolean).join('・');
  if (tight) {
    return (
      <div data-card-guard-preview={pv.after === null ? 'moved' : `${pv.before}-${pv.after}`} className="whitespace-nowrap text-[12px] font-black leading-tight text-white">
        {pv.after !== null ? <>受ける <span className="text-rose-300 line-through decoration-2">{pv.before}</span> → <span className="text-[14px] text-emerald-300">{pv.after}</span></> : 'これで受ける'}
        <span className="ml-1 text-[10px] font-bold text-amber-200">{pv.cards.map((no) => cardGuardShort(cardOf(db, no))).join('・')}</span>
      </div>
    );
  }
  return (
    <div data-card-guard-preview={pv.after === null ? 'moved' : `${pv.before}-${pv.after}`} className="leading-tight">
      {pv.after !== null && <div className={`${compact ? 'text-[15px]' : 'text-[17px]'} font-black text-white`}>受けるダメージ <span className="text-rose-300 line-through decoration-2">{pv.before}</span> → <span className="text-[1.3em] text-emerald-300">{pv.after}</span></div>}
      <div className="text-[11px] font-bold text-amber-200" style={JA_WRAP_STYLE}>{names}を使った</div>
    </div>
  );
};
// 当たった瞬間の「🛡 防御！ 5 → 2」「💨 回避！ 5 → 0」(f は当たりの出来事。82 が base を付ける。base の無い古い出来事は出さない)
const cardHitResultOf = (f) => {
  if (!f || f.heal || f.self || f.reflect || !Number.isFinite(f.base)) return null;
  if ((f.evaded || f.guarded) && f.base !== f.dmg) return { kind: f.evaded ? 'evade' : 'guard', before: f.base, after: f.dmg };
  if (!f.evaded && !f.guarded && f.dmg > 0) return { kind: 'none' };
  return null;
};
const CardHitResult = ({ f, tiny = false }) => {
  const r = cardHitResultOf(f);
  if (!r) return null;
  if (r.kind === 'none') return <span data-card-hit-result="none" className={`mh-card-guard-result pointer-events-none absolute left-1/2 ${tiny ? 'top-[62%] text-[9px]' : 'top-[82%] text-[10px]'} z-[51] -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-1.5 font-bold text-slate-200`}>守らなかった</span>;
  return (
    <span data-card-hit-result={r.kind} className={`mh-card-guard-result pointer-events-none absolute left-1/2 top-[-6px] z-[51] -translate-x-1/2 whitespace-nowrap rounded-xl border-2 bg-slate-950/85 px-1.5 text-center font-black leading-tight ${r.kind === 'evade' ? 'border-sky-300 text-sky-100' : 'border-amber-300 text-amber-100'} ${tiny ? 'text-[11px]' : 'text-[13px]'}`}>
      {r.kind === 'evade' ? '💨 回避！' : '🛡 防御！'}<br/><span className="text-rose-300 line-through decoration-2">{r.before}</span> → <span className={`${tiny ? 'text-[15px]' : 'text-[18px]'} text-white`}>{r.after}</span>
    </span>
  );
};
const cardUserLabel = (db, c) => {
  if (!c) return '';
  if (c.user === 'any') return '全モンスター';
  if (c.user === 'breeder') return 'ブリーダー';
  const m = Object.values(db.monsters).find((x) => x.species === c.user && !x.variant);
  return m ? `${m.name}専用` : c.user;
};
// 守りのカード1枚が、いま使えない理由を短い言葉で(手札の札に重ねる札と、守れないときの一言で同じ言葉。使えるときは null)
//   「この子は〜」のような文はやめ、「ナーガ専用」「ガッツ不足」「この技は防げない」のように短く(2026-10-29 社長)
const cardGuardWhyShort = (db, st, c) => {
  const pd = st && st.pending;
  if (!pd || !c || !cardIsGuardKind(c.kind)) return null;
  const q = pd.defender;
  const me = st.players[q];
  const t = pd.targets[pd.ti];
  const target = t ? st.players[t.p].mons[t.m] : null;
  const atk = cardOf(db, pd.main);
  const kindName = { pow: 'ちから技', int: 'かしこさ技' };
  const ev = cardEff(c, 'evade');
  const re = cardEff(c, 'reduce') || cardEff(c, 'reduceHalf') || cardEff(c, 'reduceAll') || cardEff(c, 'reflect');
  if (!c.ready) return '準備中';
  if ((st.forbid[q] || []).includes(c.kind)) return c.kind === 'dge' ? '今は回避できない' : '今は防御できない';
  if (c.guts > me.guts.length) return `ガッツ不足(あと${c.guts - me.guts.length})`;
  if (cardHasEff(c, 'cover')) return '味方をかばうカード';
  if (target && t.p === q && !cardUsableBy(c, target)) return cardUserLabel(db, c);
  if (ev && cardHasEff(atk, 'noEvade')) return 'この技は回避できない';
  if (ev && !ev.kinds.includes(atk.kind)) return `${ev.kinds.map((k) => kindName[k] || k).join('・')}だけ`;
  if (ev && ev.minGuts && pd.cost < ev.minGuts) return `ガッツ${ev.minGuts}以上の技だけ`;
  if (re && !re.kinds.includes(atk.kind)) return `${re.kinds.map((k) => kindName[k] || k).join('・')}だけ`;
  // 防御でマイナスされない技(技そのもの・渾身つき)には −N・半分・0 の防御は出せない(案A)。はね返す防御は別
  if (!cardEff(c, 'reflect') && (cardEff(c, 'reduce') || cardEff(c, 'reduceHalf') || cardEff(c, 'reduceAll')) && (cardHasEff(atk, 'noBlockReduce') || (pd.flags || {}).attachNoBlockReduce)) return 'この技は防げない';
  return null;
};
// 守りの番に使える回避・防御が無いとき、なぜ使えないかを短く出す(手札の守りのカードごとに「名前 理由」。2つまで)
const cardGuardBlockReasons = (db, st) => {
  const pd = st.pending;
  if (!pd) return [];
  const me = st.players[pd.defender];
  const guards = me.hand.map((no) => cardOf(db, no)).filter((c) => c && cardIsGuardKind(c.kind));
  if (!guards.length) return ['回避・防御のカードなし'];
  const out = [];
  guards.forEach((c) => {
    const why = cardGuardWhyShort(db, st, c);
    const line = why ? `「${c.name}」${why}` : null;
    if (line && !out.includes(line)) out.push(line);
  });
  return out.slice(0, 2);
};
const CARD_CPU = 1;
const CARD_DRAG_THRESHOLD = 10; // 指がこれだけ動いたら「運ぶ」(モンヒロバトルの DRAG_THRESHOLD と同じ)
const CARD_ME = 0;
const cardDeciderOf = (st) => (st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? 1 - st.first : cardDecider(st));

// 長押しで詳しい画面(どのカードでも。5-3)。指を離すまでに 450ms たったら長押し。
// 2回続けてタップ(CARD_DOUBLE_TAP_MS の内。モンヒロバトルの手札と同じ間・10-core)でも詳しい画面(2026-10-26 社長「ダブルタップでも見られるように」)。
//   press(no, onTap, opt) の opt:
//     double … false ならダブルタップを使わない(デッキ編成。1タップで入れる・続けて入れられるを残す。社長の決め)
//     undo   … 2回目が来たときに1回目を取り消す関数(取り消せる所だけ)
//   1回目のタップは待たずにすぐ動かす。同じ札の2回目が CARD_DOUBLE_TAP_MS の内に来たら詳しい画面。別の札なら、ふつうの次のタップ
//   (2026-10-27 部長ソランドくん: 1回目を 350ms 待つ作りだと、守りの番で反応が遅く、待つあいだに別の札を押すと1回目が消えていた)
//   iPhone の Safari がダブルタップで画面を拡大しないよう、押せるカードには data-card-press を付け、その印にだけ touch-action: manipulation を当てる
if (typeof document !== 'undefined' && document.head && !document.getElementById('mh-card-press-css')) {
  const el = document.createElement('style');
  el.id = 'mh-card-press-css';
  el.textContent = '[data-card-press]{touch-action:manipulation}';
  document.head.appendChild(el);
}
// 長押し・タップを取り消す、指の動きの大きさ(px)。これより動いたらスワイプ(スクロール)とみなす
const CARD_PRESS_MOVE_PX = 10;
const useCardLongPress = (onLong, ms = 450) => {
  const timer = useRef(null);
  const fired = useRef(false);
  const last = useRef(null);    // 前のタップ { no, at }
  // 指を下ろした位置。そこから動いたら(スクロールしようとしたスワイプ)、長押しもタップも取り消す。
  //   動いても数え続けていたので、図鑑・デッキ作成でゆっくりスクロールすると詳しい画面が開いた(2026-10-29 社長)
  const start = useRef(null);
  const moved = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (no, onTap, opt = {}) => ({
    'data-card-press': true,
    onPointerDown: (e) => { fired.current = false; moved.current = false; start.current = { x: e.clientX, y: e.clientY }; clearTimeout(timer.current); timer.current = setTimeout(() => { fired.current = true; last.current = null; onLong(no); }, ms); },
    onPointerMove: (e) => {
      const s0 = start.current;
      if (!s0 || moved.current || Math.hypot(e.clientX - s0.x, e.clientY - s0.y) <= CARD_PRESS_MOVE_PX) return;
      moved.current = true;
      clearTimeout(timer.current);
    },
    onPointerUp: () => clearTimeout(timer.current),
    onPointerLeave: () => clearTimeout(timer.current),
    onPointerCancel: () => clearTimeout(timer.current),
    onContextMenu: (e) => e.preventDefault(),
    onClick: (e) => {
      if (fired.current) { fired.current = false; return; }
      if (moved.current) { moved.current = false; return; }   // スワイプのあとのタップは数えない
      const now = Date.now();
      if (opt.double !== false && last.current && last.current.no === no && now - last.current.at < CARD_DOUBLE_TAP_MS) {
        last.current = null;
        if (opt.undo) opt.undo();
        onLong(no);
        return;
      }
      last.current = { no, at: now };
      if (onTap) onTap(e);
    },
  });
};

// ---- 公開前の予告の小窓(社長 2026-10-25「近日公開みたいな感じでホームに出して」) ----
// HOME の「近日公開」の札を押すと出る。絵と文は、更新履歴の予告の項目(assistantNotice の id で引く)と同じもの(書く場所を1つにする)。
// 中の画面へは入れない。何も保存しない
const CARD_TEASER_NOTICE_ID = 'update_notice_card_battle_soon_v1';
const CardBattleTeaser = ({ onClose }) => {
  const entry = (typeof CHANGELOG !== 'undefined' && Array.isArray(CHANGELOG) ? CHANGELOG : []).find((e) => e && e.assistantNotice && e.assistantNotice.id === CARD_TEASER_NOTICE_ID) || null;
  return (
    <div data-card-teaser role="dialog" aria-modal="true" aria-label="MFバトルカード 近日公開" onClick={onClose} className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4" style={{ ...cardSafePad('1rem'), zIndex: MODAL_Z.dialog, backgroundColor: 'rgba(2,6,23,0.88)' }}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[420px] rounded-3xl border-2 border-amber-300/80 bg-slate-950 p-3 text-white shadow-2xl landscape:max-w-[760px]">
        <div className="landscape:flex landscape:items-start landscape:gap-3">
          {entry && entry.image && <img src={entry.image} alt="MFバトルカード 近日公開" className="w-full rounded-2xl landscape:w-[46%] landscape:shrink-0"/>}
          <div className="min-w-0 landscape:flex-1">
            <div className="mt-2 flex items-center gap-2 landscape:mt-0">
              <b className="text-[18px] font-black">MFバトルカード</b>
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950">近日公開</span>
            </div>
            <div className="mt-1.5 space-y-1">
              {(entry ? entry.items.filter((t) => !/HOMEに入口/.test(t)) : ['近日公開します。']).map((t, i) => <p key={i} className="text-[12px] font-bold leading-relaxed text-slate-200" style={JA_WRAP_STYLE}>{t.split(/(「[^」]+」)/).map((part, k) => (/^「[^」]+」$/.test(part) ? <span key={k} className="inline-block whitespace-nowrap">{part}</span> : <React.Fragment key={k}>{jaWrap(part)}</React.Fragment>))}</p>)}
            </div>
            <button type="button" data-card-teaser-close onClick={onClose} className="mh-button mh-button-primary mt-3 min-h-[48px] w-full rounded-2xl text-[14px] font-black active:scale-[.98]">閉じる</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---- 結果の画面の、相手の助手のひとこと。決まった台詞をすぐ出し、対戦後のひとこと(AI)が届いたら差しかえる(83-card-battle-talk-ai.jsx) ----
// 結果の画面の「自分 vs 相手」の1行(2026-10-26 社長: 結果の画面にも自分のアイコンを)。
// 自分はプロフィールのアイコン+フレーム(60-app の renderMeIcon)、相手は助手の顔か、マルチの相手のアイコン。名前は「…」で切らず字を縮める
// 名前の欄は、字数に合わせて幅を分ける(同じ幅だと、長い名前だけ小さく縮んだ)
const CardResultVsName = ({ name }) => (
  <span className="block min-w-0" style={{ containerType: 'inline-size', flex: `${Math.max(2, [...String(name || '')].length)} 1 0` }}>
    <span className="block overflow-hidden whitespace-nowrap font-black leading-tight text-white" style={{ fontSize: `clamp(8px, ${(96 / Math.max(1, [...String(name || '')].length)).toFixed(1)}cqw, 13px)` }}>{name}</span>
  </span>
);
const CardResultVsRow = ({ meIcon = null, meName = 'あなた', foeNode = null, foeName = '', outcome = '' }) => (
  <div data-card-result-vs className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-slate-900/70 px-2 py-1.5">
    <span data-card-result-me-icon aria-hidden="true" className="block h-8 w-8 shrink-0">{meIcon || <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-800 text-[18px]">🧑</span>}</span>
    <CardResultVsName name={meName}/>
    <span className="shrink-0 text-[12px] font-black italic text-amber-300">vs</span>
    <span aria-hidden="true" className="block h-8 w-8 shrink-0">{foeNode}</span>
    <CardResultVsName name={foeName}/>
    {outcome && <span data-card-result-vs-outcome className={`shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-black ${outcome === '勝ち' ? 'bg-amber-300 text-slate-950' : 'bg-slate-700 text-slate-100'}`}>{outcome}</span>}
  </div>
);
// 遊んでいる人が1体も倒さずに終わった負け・投了は、助手が「いい勝負だった」と言わない(2026-11-07 ミハリの指摘)
const cardResultLineQuick = (result) => !!(result && result.outcome !== 'win' && result.facts && Number.isFinite(result.facts.kos) && result.facts.kos === 0);
const CardResultTalk = ({ a, lineScene, talkFacts }) => {
  const [line] = useState(() => cardPickLine(a.id, lineScene, null)); // 助手から見た勝ち負け
  const [ai, setAi] = useState(null);
  useEffect(() => {
    let alive = true;
    if (talkFacts && cardAiTalkOn()) void cardTalkFetch('after', { who: a.id, facts: talkFacts, samples: cardTalkSamples(a.id, lineScene) }).then((r) => { if (alive && r) setAi(r); });
    return () => { alive = false; };
  }, []);
  const text = ai ? ai.text : line ? line.text : '';
  const face = ai ? ai.face : line ? line.face : 'normal';
  return (
    <div data-card-result-talk={ai ? 'ai' : 'line'} className="flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2">
      <CardAssistantArt src={assistantFullImage(a, face)} alt={a.name} className="w-[46%]" style={{ height: 'min(220px, 28vh, max(110px, calc(var(--mh-vh) - 460px)))' }}/>
      <div className="mb-2 min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]" style={{ borderColor: a.accent, ...JA_WRAP_STYLE }}>{cardJaWrap(text)}</div>
    </div>
  );
};

// ---- 「助手と対戦」で、選んだ助手の戦い方の型と使うモンスター(2026-10-25 社長「攻撃型とかピクシーとかなになにを編成しやすいとか出して」) ----
// どれもデータ(CARD_AI_HABITS・CARD_AI_DECKS)から作る。癖の重みや勝率などの数字は出さない(見えない強さを明かさない)
const CARD_FOE_STYLES = Object.freeze({
  attack: { label: '攻撃型', note: 'ちから・かしこさの技で、どんどん攻める' },
  disrupt: { label: '邪魔型', note: 'ガッツを減らしたり、こちらのじゃまをする' },
  big: { label: '大技型', note: 'ガッツをためて、大きな技を打つ' },
  saveGuts: { label: 'ため型', note: 'ガッツをためてから動く' },
  keepGuard: { label: '守り型', note: '守りのカードを残して、固く戦う' },
  area: { label: '全体攻撃型', note: '全体攻撃で、まとめてダメージを与える' },
  finish: { label: 'とどめ型', note: '弱ったモンスターを、確実に倒しにくる' },
  balance: { label: 'バランス型', note: '場面に合わせて、まんべんなく戦う' },
  flex: { label: '臨機応変型', note: '場を見て、とどめ・全体攻撃・守りを切り替える' },
  mill: { label: '山札切れ型', note: '山札とガッツを削って、山札切れを狙う' },
});
// いちばん強い癖で型を決める。どの癖もほとんど同じ(いちばん強くても 1.2 まで)なら、バランス型
const cardFoeStyle = (who) => {
  const h = CARD_AI_HABITS[who];
  if (!h) return null;
  // 型が場で変わる子(あつ)・山札切れを狙う子(ソラシド)は、くせの重みでなく、その型を出す(2026-10-29 社長)
  if (h.flex) return CARD_FOE_STYLES.flex;
  if (h.mill) return CARD_FOE_STYLES.mill;
  const [k, v] = Object.entries(h).filter((e) => typeof e[1] === 'number').sort((a, b) => b[1] - a[1])[0];
  return v <= 1.2 ? CARD_FOE_STYLES.balance : (CARD_FOE_STYLES[k] || CARD_FOE_STYLES.balance);
};
// 強さごとの組み方の説明(82 の CARD_AI_BUILD と同じ決め。数字は出さない)
// 吹き出しを出しておく時間(字の数で決める。顔文字・記号も1字に数える)
// 大事な場面の台詞は、顔の大きいカットインで出す(2026-10-26 社長 OK の改良の案 B・カゲあつくん 5)。順番待ちと出しておく時間は、ふつうの吹き出しと同じ。
//   カットインは背が高いので、まんなかに重ねずに並びの中へ入れて、記録を下へ送る(重ねると最新の記録の行の上を隠した。2026-10-27 フキダシくん)。台詞の折り方は cardJaWrap(ほかのカードの吹き出しとそろえる)
const CARD_CUTIN_SCENES = Object.freeze(['myKo', 'theirKo', 'lastMine', 'lastTheirs', 'deckMine', 'deckTheirs']);
const cardBubbleMs = (text) => Math.min(7000, Math.max(3000, 1800 + 150 * [...String(text || '')].length));
// 結果の画面: 負け・投了で満額より減ったか(r は cardCpuReward の返り値。古い形・マルチの形には full が無いので出さない)
// 助手ライフ: いまカード部屋にいる助手(2026-11-07 社長・カード部ルールくん)。読むのは助手ライフ段階2の口だけ(assistantLifeAtCard・assistantLifeCardIds)。
//   口がまだ無い・こわれているときは「だれもいない」(ごほうびアップなし)。この画面から assistantLifeNow は呼ばない(様子を決め直して保存してしまうため)
//   上がるかどうかは対戦を始めた時点で決め、game.lifeUp に持つ(試合中に出ていっても、その試合は上げる)。回数は下の mh_card_life_reward_v1(2026-11-08)
const cardLifeCardIds = () => {
  try {
    const v = typeof assistantLifeCardIds === 'function' ? assistantLifeCardIds() : [];
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x) : [];
  } catch (_) { return []; }
};
const cardLifeAtCard = (id) => {
  if (typeof id !== 'string' || !id) return false;
  try { return typeof assistantLifeAtCard === 'function' ? assistantLifeAtCard(id) === true : false; } catch (_) { return false; }
};
// カード部屋の 1.5倍の回数(2026-11-08 社長 Q1 A: 1つの時間帯で、助手1人につき1回。助手たちが動く時間=朝5時・昼10時・午後14時・夕方18時・夜21時・深夜0時に数え直し)
//   新しいキー mh_card_life_reward_v1 = { slot: 時間帯の通し番号(56 の assistantLifeSlotAt().abs), used: { 助手id: 回数 } }。
//   読むときに slot が今と違えば used は空(書き換えは対戦のあとだけ)。数えるのは 1.5倍で本当に増えた試合だけで、結果と同じ取引で書く
//   ランキング・杯・マルチ・みんなのデッキ・助手の3つのデッキには関係しない(上がるかどうかは今までどおり startBattle の lifeUp が決める)
const CARD_LIFE_REWARD_KEY = 'mh_card_life_reward_v1';
const CARD_LIFE_REWARD_MAX = 1;
const cardLifeSlotNow = (now = Date.now()) => {
  try { const v = typeof assistantLifeSlotAt === 'function' ? assistantLifeSlotAt(now) : null; return v && Number.isFinite(v.abs) && Number.isFinite(v.i) ? v : null; } catch (_) { return null; }
};
// 保存の値を今の時間帯で読む(壊れている・形が違う・時間帯が違う → 空)
const cardLifeRewardNorm = (raw, slot) => {
  const used = {};
  if (Number.isFinite(slot) && raw && typeof raw === 'object' && !Array.isArray(raw) && raw.slot === slot && raw.used && typeof raw.used === 'object' && !Array.isArray(raw.used)) {
    for (const [k, v] of Object.entries(raw.used)) {
      const n = Math.trunc(Number(v));
      if (k && Number.isFinite(n) && n > 0) used[k] = Math.min(n, 99);
    }
  }
  return { slot: Number.isFinite(slot) ? slot : null, used };
};
// 1回足した次の値。保存がもっと新しい時間帯なら null(試合中に時間帯が変わったとき、新しい時間帯の数を上書きしない)
const cardLifeRewardAfter = (raw, slot, who) => {
  if (!Number.isFinite(slot) || typeof who !== 'string' || !who) return null;
  if (raw && typeof raw === 'object' && Number.isFinite(raw.slot) && raw.slot > slot) return null;
  const cur = cardLifeRewardNorm(raw, slot);
  return { slot, used: { ...cur.used, [who]: (cur.used[who] || 0) + 1 } };
};
// 画面(HOME の顔・部屋のボタン・相手えらび)はすぐ読みたいので、保存の写しを持つ。起動時(cardLifeSetApp)に読み、書けたら差しかえる
const CARD_LIFE_REWARD_MEM = { raw: null };
const cardLifeRewardLoad = async () => { try { CARD_LIFE_REWARD_MEM.raw = await storeGet(CARD_LIFE_REWARD_KEY, null); } catch (_) { /* 読めなければ、まだ使っていない扱い */ } return CARD_LIFE_REWARD_MEM.raw; };
const cardLifeRewardLeft = (id, now = Date.now()) => {
  const s = cardLifeSlotNow(now);
  return !!s && typeof id === 'string' && !!id && (cardLifeRewardNorm(CARD_LIFE_REWARD_MEM.raw, s.abs).used[id] || 0) < CARD_LIFE_REWARD_MAX;
};
// 使い切ったときは { next: 次の時間帯の始まりの時(0〜23) }、まだなら null。56(HOME の顔・部屋のボタン)も typeof で確かめて読む
const cardLifeRewardSpent = (id, now = Date.now()) => {
  const s = cardLifeSlotNow(now);
  if (!s || typeof id !== 'string' || !id || cardLifeRewardLeft(id, now)) return null;
  // 移動は2時間ごと(12区切り)。次の区切りの始まり = いまの区切りの終わり
  return { next: Number.isFinite(s.to) ? s.to % 24 : null };
};
// 使い切ったときの言い方(部屋のボタン・相手えらびの帯で同じ。社長 Q2 A)
const cardLifeSpentText = (sp, name = '') => `🃏 ${name ? `${name}の` : ''}ごほうびアップは使い切りました…次は${sp && Number.isFinite(sp.next) ? `${sp.next}時` : '次の時間'}から`;
// 結果を書く取引に足す1件(数えないときは null)
const cardLifeRewardEntry = async (who, slot) => {
  let before = null;
  try { before = await storeGet(CARD_LIFE_REWARD_KEY, null); } catch (_) { return null; }
  const next = cardLifeRewardAfter(before, slot, who);
  return next ? { key: CARD_LIFE_REWARD_KEY, next, before } : null;
};
// 育つ助手の型を使うか(公開の印 RELEASE_FLAGS.cardGrowStyle)。助手部の部屋のデッキの画面も、偽のあいだは normal を見せるのに使う
const cardGrowStyleOn = () => { try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardGrowStyle === true; } catch (_) { return false; } };
// 育つ助手の型と3つのデッキは 83-card-ai-deck.jsx(cardAssistantDeckPick)。印が偽なら読まない(=今とまったく同じ)
// 対戦のあと、助手ライフへ「この助手と対戦した」と知らせる(今日あったこと・生活のリズム)。口が無ければ何もしない
const cardLifeOnMatch = (x) => { try { if (typeof assistantLifeOnCardMatch === 'function') assistantLifeOnCardMatch(x); } catch (_) { /* 知らせられなくても対戦の結果はそのまま */ } };
// 家の部屋の「🃏 カード部屋で対戦する」から来たとき、相手えらびをその助手で開く(60-app が cardLifeSetApp で開く道を渡す)
const CARD_LIFE_INVITE = { pending: null, app: null };
const CARD_LIFE_INVITE_TTL_MS = 60 * 1000;
const cardLifeSetApp = (app) => {
  CARD_LIFE_INVITE.app = app && typeof app === 'object' ? app : null;
  void cardLifeRewardLoad(); // 1.5倍の回数の写しを読んでおく(HOME の顔・部屋のボタンが使う)
  if (typeof ASSISTANT_LIFE_LINKS === 'undefined' || !ASSISTANT_LIFE_LINKS) return;
  ASSISTANT_LIFE_LINKS.cardInvite = CARD_LIFE_INVITE.app && typeof CARD_LIFE_INVITE.app.open === 'function' && (!CARD_LIFE_INVITE.app.visible || CARD_LIFE_INVITE.app.visible())
    ? (id) => { CARD_LIFE_INVITE.pending = { who: id, at: Date.now() }; CARD_LIFE_INVITE.app.open(); }
    : null;
};
const cardLifeTakeInvite = () => {
  const p = CARD_LIFE_INVITE.pending; CARD_LIFE_INVITE.pending = null;
  return p && typeof p.who === 'string' && Date.now() - p.at < CARD_LIFE_INVITE_TTL_MS ? p.who : null;
};
// 倍にする前の数(カード部屋にいた助手と対戦で 1.5倍にしたときは base。ふだんは got と同じ)
const cardResultPlain = (r) => (r && r.lifeUp === true && Number.isFinite(r.base) ? r.base : r ? r.got : 0);
// カード部屋の帯を出すか: 1.5倍で本当に増えたときだけ(もらえた数が 0 の試合は出さない。2026-11-07 社長)
const cardResultLifeUp = (r) => !!r && r.lifeUp === true && Number.isFinite(r.base) && Number.isFinite(r.got) && r.got > r.base;
const cardResultCut = (r) => !!r && !r.short && Number.isFinite(r.full) && Number.isFinite(cardResultPlain(r)) && cardResultPlain(r) < r.full;
//   投了は「番の数で減った分」と「倒した数×10」の小さいほう(82 の cardCpuBasePoint)なので、効いたほうの理由を出す
const cardResultCutWhy = (outcome, r) => {
  const turns = `自分のターンが${Number(r.ownTurns) || 0}回。${CARD_LOSE_FULL_TURNS}回で満額`;
  if (outcome !== 'surrender') return turns;
  const byKo = (Number(r.kos) || 0) * CARD_SURRENDER_POINT_PER_KO;
  return byKo < cardLoseScaled(r.full, r.ownTurns) ? `投了は、倒した相手のモンスター1体につき${CARD_SURRENDER_POINT_PER_KO}(倒したのは${Number(r.kos) || 0}体)` : turns;
};
const CARD_FOE_BUILD_NOTE = Object.freeze({
  //   遊ぶ人の目で書く(「組み方は雑」「型どおり」は作り手の言葉だった。2026-10-26 カゲあつくんの通しの点検)
  easy: '好きなモンスターを中心に、のんびり組んでくる。気まぐれなモンスターが混ざることも(カードは第1弾から)',
  normal: '好きなモンスターと、戦い方に合うモンスターで組んでくる。カードはざっくり選ぶ',
  hard: '戦い方に合うモンスターとカードで、しっかり組んでくる(カードは第1弾から)',
  expert: '戦い方に合うモンスターと、全部の弾の強いカードで、しっかり組んでくる',
  master: '全部の弾から本気で組んでくる。あなたのデッキを見て、モンスターを選び直すことも',
});
// 相手えらびの「デッキ」の選び口(2026-11-08 社長「昔のデッキとも戦える」)。既定は おまかせ(その日の気分)。
//   押すと今の3つ(推し・好き・素顔)と「これまでのデッキ」(名前・使っていた時期)から選べる。ルールの口(83 の cardAiDeckChoices・cardAiDeckChoose)が無ければ出さない
const CardFoeDeckPicker = ({ who, onChange }) => {
  const [open, setOpen] = React.useState(false);
  if (typeof cardAiDeckChoices !== 'function' || typeof cardAiDeckChoose !== 'function') return null;
  const list = cardAiDeckChoices(who);
  if (!list.length) return null;
  const chosen = typeof cardAiDeckChosen === 'function' ? cardAiDeckChosen(who) : null;
  const icon = (f) => (typeof CARD_DECK_STYLE_ICON !== 'undefined' && CARD_DECK_STYLE_ICON[f]) || '';
  const pick = (id) => { if (typeof Audio_ !== 'undefined') Audio_.fgSe.tap(); cardAiDeckChoose(who, id); setOpen(false); if (onChange) onChange(); };
  const cur = chosen ? list.find((c) => c.id === chosen) : null;
  const row = (c) => (
    <button key={c.id} type="button" data-card-foe-deck-choice={c.id} aria-pressed={chosen === c.id} onClick={() => pick(c.id)}
      className={`flex w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11.5px] font-black ${chosen === c.id ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-white/15 bg-slate-800 text-slate-100'}`}>
      <span aria-hidden="true">{icon(c.face)}</span><span className="min-w-0 flex-1" style={JA_LABEL_STYLE}>{c.name}</span>
      {c.past && <small data-card-foe-deck-period className="shrink-0 text-[10px] font-bold opacity-80">{typeof cardAiDeckPeriodText === 'function' ? cardAiDeckPeriodText(c.from, c.to) : ''}</small>}
    </button>);
  const now = list.filter((c) => !c.past), past = list.filter((c) => c.past);
  return (
    <div data-card-foe-deck-picker={who}>
      <button type="button" data-card-foe-deck-picker-open aria-expanded={open} onClick={() => { if (typeof Audio_ !== 'undefined') Audio_.fgSe.tap(); setOpen(!open); }}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/15 bg-slate-800/80 px-2 py-1 text-[11.5px] font-black text-slate-100">
        <span className="min-w-0" style={JA_LABEL_STYLE}><small className="mr-1 text-[10px] text-slate-400">デッキ</small>{cur ? `${icon(cur.face)} ${cur.name}` : 'おまかせ(その日の気分)'}</span>
        <span aria-hidden="true" className="shrink-0 text-slate-400">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div data-card-foe-deck-picker-list className="mt-1 space-y-1">
          <button type="button" data-card-foe-deck-choice="auto" aria-pressed={!chosen} onClick={() => pick(null)}
            className={`w-full rounded-lg border px-2 py-1 text-left text-[11.5px] font-black ${!chosen ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-white/15 bg-slate-800 text-slate-100'}`}>おまかせ(その日の気分)</button>
          {now.map(row)}
          {past.length > 0 && <p className="pt-0.5 text-[10px] font-black text-slate-400">これまでのデッキ</p>}
          {past.map(row)}
        </div>)}
    </div>);
};
const CardFoeStyle = ({ db, who, level }) => {
  const style = cardFoeStyle(who);
  const recipe = CARD_AI_DECKS[who];
  const [, setTick] = React.useState(0);
  if (!style || !recipe) return null;
  // 好きなモンスター(主血統で決める。82 の CARD_AI_FAVORITE)。名前と顔だけ出す(社長 2026-10-25「余計な文消しといて」)
  const favSpecies = CARD_AI_FAVORITE[who];
  const fav = Object.values(db.monsters).find((m) => m.species === favSpecies && !m.variant && String(m.wave) !== 'hybrid') || null;
  const lv = CARD_LEVEL_LABEL[level] || '';
  const upper = level === 'hard' || level === 'expert' || level === 'master';
  // 今日のデッキ(ルールの cardAiDeckNextStyle で先に決めた型。対戦ではこの型で出る)。印が偽なら札は出ない(87 の CardFoeDeckChip)
  const nextStyle = typeof cardAiDeckNextStyle === 'function' ? cardAiDeckNextStyle(who) : null;
  const nextName = nextStyle && typeof cardAssistantDeckDisplayName === 'function' ? cardAssistantDeckDisplayName(who, nextStyle, typeof cardAiDeckNextName === 'function' ? cardAiDeckNextName(who) : null) : null;
  return (
    <div data-card-foe-style={who} className="space-y-1.5 rounded-2xl border border-white/10 bg-slate-900/70 p-2">
      {nextStyle && typeof CardFoeDeckChip === 'function' && <CardFoeDeckChip name={nextName} styleId={nextStyle} kind="foe" compact/>}
      {nextStyle && <CardFoeDeckPicker who={who} onChange={() => setTick((n) => n + 1)}/>}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span data-card-foe-style-label className="shrink-0 rounded-full bg-amber-300 px-2.5 py-0.5 text-[12px] font-black text-slate-950">{style.label}</span>
        <span className="min-w-0 text-[11px] font-bold text-slate-200" style={JA_WRAP_STYLE}>{jaWrap(style.note)}</span>
      </div>
      {fav && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <small className="shrink-0 text-[10px] font-black text-slate-400">好きなモンスター</small>
          <span data-card-foe-mon={fav.no} className="flex shrink-0 items-center gap-1">
            <img src={cardMonArt(fav) || CARD_IMG(fav.img)} alt="" aria-hidden="true" style={homeRefreshOn() && cardMonArt(fav) ? monsterArtStyle(cardMonArt(fav), undefined, 'object-contain', 1) : undefined} className="h-8 w-8 rounded-md bg-white/10 object-contain"/>
            <b className="whitespace-nowrap text-[13px] font-black text-amber-100">{fav.name}</b>
          </span>
        </div>
      )}
      {upper && Array.isArray(recipe.prefer) && recipe.prefer.length > 0 && (
        <div data-card-foe-prefer className="text-[11px] font-bold text-slate-200" style={JA_WRAP_STYLE}>
          <small className="mr-1 text-[10px] font-black text-slate-400">よく使うカード</small>
          {recipe.prefer.map((n, i) => <span key={n} className="inline-block whitespace-nowrap">{n}{i < recipe.prefer.length - 1 ? '・' : ''}</span>)}
        </div>
      )}
      <div data-card-foe-deck-note className="text-[10px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(`${lv}: ${CARD_FOE_BUILD_NOTE[level] || ''}`)}</div>
    </div>
  );
};

// ---- 詳しい画面(大きな絵・名前・種類・ガッツ・使える子・番号・文)。どこをタップしても閉じる ----
// dexInfo … 図鑑から開いたときだけ { pack: '第2弾パック', have: 3 }。入っている弾と持っている枚数を出す(2026-10-29 社長・図鑑 案B)
// nav … 図鑑から開いたときだけ { pos: '3 / 59', onPrev, onNext }。絵の左右の ◀ ▶ で となりのカードへ送る(端では押せない)
// 効果の文が空のカード(ダメージを与えるだけのちから技・かしこさ技。パンチ・かま首突き・バーストキャノンなど77枚)の一文。
//   カードの絵には効果の欄が空で、観戦・見返しで「何をするカードか」が分からなかった(2026-10-31 社長「観戦でカードの効果がわからないものがある」)
const cardPlainEffectText = (c) => {
  if (!c || c.text || (c.effects || []).length) return '';
  if ((c.kind === 'pow' || c.kind === 'int') && Number.isFinite(Number(c.damage))) return `相手のモンスター1体に、${c.damage}ダメージを与える${c.kind === 'pow' ? 'ちから技' : 'かしこさ技'}です。`;
  return '';
};
// 横の画面では、絵の高さを図鑑から開いたとき(nav)と同じ 32vh にそろえる(対戦中に開くと絵が 300px 幅のまま縦にはみ出し、
//   上が切れて「閉じる」も画面の外だった・場のモンスターは説明の欄に下半分が隠れた。2026-11-01 見た目の点検)
const CardDetailModal = ({ db, no, onClose, status = null, statusName = '', dexInfo = null, nav = null }) => {
  const dexLine = dexInfo ? (
    <div data-card-detail-dex className="mt-1.5 flex flex-wrap gap-1.5 text-[12px] font-bold">
      <span className="rounded-md bg-violet-900 px-2 py-0.5">{dexInfo.pack}</span>
      <span className={`rounded-md px-2 py-0.5 ${dexInfo.have > 0 ? 'bg-emerald-900' : 'bg-slate-700'}`}>{dexInfo.have > 0 ? `持っている${dexInfo.have}枚` : 'まだ持っていない'}</span>
    </div>
  ) : null;
  const c = cardOf(db, no);
  const m = c ? null : cardMonsterOf(db, no);
  const navBtn = (dir, fn) => <button type="button" data-card-detail-nav={dir} aria-label={dir === 'prev' ? '前のカード' : '次のカード'} disabled={!fn} onClick={(e) => { e.stopPropagation(); if (fn) { Audio_.fgSe.tap(); fn(); } }} className="mh-button flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-slate-800 text-[18px] font-black text-white active:scale-95 disabled:opacity-25">{dir === 'prev' ? '◀' : '▶'}</button>;
  return (
    // 詳しい画面は、ほかの窓(捨て札・記録・チャットなど。どれも MODAL_Z.dialog)より手前に出す。同じ高さだと、
    //   画面の部品の並び順しだいで捨て札の窓の後ろに回っていた(2026-10-31 社長「すてふだからだと詳細カード画面が裏に回ってる」)。確かめの窓(confirm)よりは下
    <div data-card-detail onClick={onClose} className="fixed inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto px-4 py-6" style={{ ...cardSafePad('1.5rem'), zIndex: MODAL_Z.dialog + 100, backgroundColor: 'rgba(2,6,23,0.94)' }} role="dialog" aria-label="カードの詳しい画面">
      {nav ? (
        <div data-card-detail-navrow className="flex w-full max-w-sm flex-col items-center gap-1">
          <div className="flex w-full items-center justify-center gap-2">
            {navBtn('prev', nav.onPrev)}
            <CardShine kind={cardShineOf(db, no)} className="w-fit min-w-0 rounded-xl"><img src={CARD_IMG(c ? c.img : m ? m.img : no, 'l')} alt={c ? c.name : m ? m.name : ''} className="w-[min(62vw,280px)] min-w-0 rounded-xl shadow-2xl landscape:h-[32vh] landscape:w-auto"/></CardShine>
            {navBtn('next', nav.onNext)}
          </div>
          <span data-card-detail-pos className="text-[12px] font-bold text-slate-400">{nav.pos}</span>
        </div>
      ) : <CardShine kind={cardShineOf(db, no)} className="w-fit rounded-xl"><img src={CARD_IMG(c ? c.img : m ? m.img : no, 'l')} alt={c ? c.name : m ? m.name : ''} className="w-[min(78vw,300px)] rounded-xl shadow-2xl landscape:h-[32vh] landscape:w-auto"/></CardShine>}
      {c && (
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/90 p-3 text-slate-100">
          <div className="text-lg font-black">{c.name}</div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[12px] font-bold">
            <span className="rounded-md bg-indigo-900 px-2 py-0.5">{CARD_KIND_LABEL[c.kind]}</span>
            <span className="rounded-md bg-amber-900 px-2 py-0.5">ガッツ{c.guts}</span>
            {c.damage !== null && c.damage !== undefined && <span className="rounded-md bg-rose-900 px-2 py-0.5">ダメージ{c.damage}</span>}
            <span className="rounded-md bg-slate-700 px-2 py-0.5">{cardUserLabel(db, c)}</span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-400">No.{c.dispNo || c.no}</span>
          </div>
          {dexLine}
          {c.text && <p className="mt-2 text-[14px] font-bold leading-relaxed" style={JA_WRAP_STYLE}>{cardJaWrap(c.text)}</p>}
          {!c.text && cardPlainEffectText(c) && <p data-card-detail-plain className="mt-2 text-[14px] font-bold leading-relaxed" style={JA_LABEL_STYLE}>{jaWrap(cardPlainEffectText(c))}</p>}
          {c.note && <p data-card-detail-note className="mt-1.5 text-[12px] font-bold leading-relaxed text-sky-200" style={JA_LABEL_STYLE}>{jaWrap(c.note)}</p>}
          {!c.ready && <p className="mt-2 text-[12px] font-bold text-amber-300" style={JA_LABEL_STYLE}>{jaWrap('このカードは準備中です(まだデッキに入れられません)')}</p>}
        </div>
      )}
      {m && (
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/90 p-3 text-slate-100">
          <div className="text-lg font-black">{m.name}</div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[12px] font-bold">
            <span className="rounded-md bg-emerald-900 px-2 py-0.5">ライフ{m.life}</span>
            <span className="rounded-md bg-sky-900 px-2 py-0.5">{CARD_TYPE_LABEL[m.type]}</span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-400">No.{m.dispNo || m.no}</span>
          </div>
          {dexLine}
          {m.dexOnly && <p data-card-dex-only className="mt-2 text-[12px] font-bold text-amber-300" style={JA_LABEL_STYLE}>{jaWrap('まだ手に入らないカードです(パックには入っていません)')}</p>}
        </div>
      )}
      {/* 対戦中の場の子を長押ししたときは、いまかかっている効果も並べる(案A) */}
      {m && status && status.length > 0 && (
        <div data-card-detail-status className="w-full max-w-sm rounded-2xl border border-amber-300/50 bg-slate-900/90 p-3 text-slate-100">
          <div className="mb-1.5 text-[13px] font-black text-amber-200" style={JA_WRAP_STYLE}>{statusName || m.name}にかかっている効果</div>
          <CardStatusList list={status}/>
        </div>
      )}
      <button type="button" onClick={onClose} className="mh-button mh-button-secondary min-h-[48px] w-full max-w-sm rounded-2xl border border-white/20 bg-slate-900 font-black">閉じる</button>
    </div>
  );
};

// ---- 捨て札の一覧(自分/相手のタブ・新しい順・1枚をタップで詳しい画面。長押しでも開く) ----
//   2026-10-31 社長「すてふだはワンタップで詳細見せて」。前は長押しだけだった
const CardDiscardModal = ({ db, st, initial = CARD_ME, onDetail, onClose }) => {
  const [tab, setTab] = useState(initial);
  const press = useCardLongPress(onDetail);
  const list = st.players[tab].discard.slice().reverse();
  return (
    <ModalFrame label="捨て札" border="border-indigo-400/70" onClose={onClose}>
      <div data-card-discard className="mb-2 grid grid-cols-2 gap-2">
        {[CARD_ME, CARD_CPU].map((p) => (
          <button key={p} type="button" onClick={() => setTab(p)} className={`min-h-[44px] rounded-xl border text-[13px] font-black ${tab === p ? 'border-amber-300 bg-amber-500/20 text-amber-100' : 'border-white/15 bg-slate-900 text-slate-300'}`}>
            {p === CARD_ME ? '自分の捨て札' : '相手の捨て札'}({st.players[p].discard.length})
          </button>
        ))}
      </div>
      <div className="grid max-h-[60vh] grid-cols-4 gap-1.5 overflow-y-auto">
        {list.length === 0 && <p className="col-span-4 py-6 text-center text-[13px] font-bold text-slate-400">まだありません</p>}
        {list.map((no, i) => { const c = cardOf(db, no); return (
          <div key={`${no}-${i}`} {...press(no, () => onDetail(no), { double: false })} role="button" data-card-discard-item={no} className="flex cursor-pointer flex-col items-center active:scale-95" style={{ containerType: 'inline-size' }}>
            <img src={CARD_IMG(c ? c.img : no)} alt={c ? c.name : no} loading="lazy" className="w-full rounded-md"/>
            <CardDiscardName name={c ? c.name : no}/>
          </div>
        ); })}
      </div>
      <p className="mt-2 text-center text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('カードをタップすると詳しく見られます')}</p>
      <div className="mt-2"><ModalCloseButton onClick={onClose}/></div>
    </ModalFrame>
  );
};

// ---- 場のモンスター1体(カードの小さい絵・名前・ライフ・特徴・モンヒロの絵) ----
// ターンごとの記録(案C「記録を見る」)。新しいターンが上。ターンの名前は記録の kind:'turn' の行から
// tac … 相手が戦術カードで動いた記録 [{ turn, text }](2026-10-31 社長「効いているかわからない」)。そのターンの行の下に 📜 で出す
const CardTurnLogSheet = ({ st, meName, foeName, onClose, tac = [] }) => {
  const turns = [];
  for (const l of st.log) {
    if (!turns.length || turns[turns.length - 1].turn !== l.turn) turns.push({ turn: l.turn, head: '', lines: [], tac: [] });
    const t = turns[turns.length - 1];
    if (l.kind === 'turn') t.head = l.text; else t.lines.push(cardLogText(l));
  }
  tac.forEach((x) => { const t = turns.find((y) => y.turn === x.turn); if (t) t.tac.push(x.text); });
  const list = turns.filter((t) => t.lines.length || t.head).reverse();
  return (
    <div data-card-log-sheet className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" style={cardSafePad('.75rem')} onClick={onClose}>
      <div className="flex max-h-[80%] w-full max-w-md flex-col rounded-2xl border border-white/15 bg-slate-950 p-3" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 text-[15px] font-black text-amber-200">ターンの記録</div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto mh-scroll">
          {list.map((t) => (
            <div key={t.turn} data-card-log-turn={t.turn} className="rounded-xl border border-white/10 bg-white/5 p-2">
              <div data-card-fit className="text-[12px] font-black text-violet-200" style={JA_WRAP_STYLE}>{jaWrap(t.head || `ターン${t.turn}`)}</div>
              {t.lines.map((x, i) => <div key={i} data-card-fit className="text-[13px] font-bold leading-snug text-white" style={JA_WRAP_STYLE}>{jaWrap(x)}</div>)}
              {t.tac.map((x, i) => <div key={`t${i}`} data-card-log-tactic className="mt-0.5 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[12px] font-bold leading-snug text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(`📜 ${x}`)}</div>)}
            </div>
          ))}
          {!list.length && <div className="text-[13px] font-bold text-slate-400">まだ記録がありません</div>}
        </div>
        <button type="button" onClick={onClose} className="mh-button mh-button-secondary mt-2 min-h-[44px] rounded-xl font-black">閉じる</button>
      </div>
    </div>
  );
};
// カードの画面の文の折り方。jaWrap(41)に任せたうえで、短いかぎかっこの言葉(「守らない」)と、道具が割ってしまう言葉(ひととおり)と、終わりの記号は折らない
// (320で「「守ら/ない」」「ひと/とおり」と折れた。QA 10・12)
// 「！w」「？♡」のような記号のかたまりは、手前の2字といっしょに包む(負けの結果で「！w」だけが次の行に落ちた。最後の見回り)。
//   あとに続く「。」「、」も入れる(「なんくるないさ〜。」で「。」だけが次の行の頭に来た。2026-10-30)
const CARD_KEEP_WORDS = /(「[^「」\s]{1,8}」|ひととおり[だ。]*|[^\s、。「」『』（）()]{2,3}[！？!?…‥〜～♡♪]+[wｗ笑]*[。、]*|[^\s、。「」『』（）()]{2}[wｗ]+(?![A-Za-zＡ-Ｚａ-ｚ]))/;
// 折れ目の無いかたまりが吹き出し(320で112px・8字ぶん)より長いと、「。」だけが次の行の頭に来る。折ってよい場所を言葉ごとに足す
//   (ドラの「いい／勝負だったよ。」「取り柄／ないからな。」。見た目は変わらず、折れる位置だけが決まる)
const CARD_BREAK_HINTS = /いい(?=勝負だった)|取り柄(?=ないから)/g;
const cardJaWrap = (text) => String(text ?? '').replace(CARD_BREAK_HINTS, '$&\u200B').split(CARD_KEEP_WORDS).map((t, i) => (i % 2 === 1
  ? <span key={i} data-ja-keep style={{ whiteSpace: 'nowrap' }}>{t}</span>
  : <React.Fragment key={i}>{jaWrap(t)}</React.Fragment>));
// 場のモンスターの名前。「…」で切らずに収める(320で「メタル…」と切れていた。QA 8)。
// 字を少し小さく(10pxまで) → それでも入らなければ横をつめて1行に収める(2行にすると「ストライ/クリパー」と言葉の途中で割れる)
// two … 長い名前を、字を縮めすぎずに2行で出す(2026-10-29 社長「長い名前の字が小さくなりすぎない工夫」。地上・空中の札をライフの行へ移して空いた1行を使う)
// 場の札の名前。いつも1行にして、長い名前は字を小さく・横に詰めて札の幅に収める(2026-10-31 社長「7文字以上のモンスター名が下にずれてる。サイズで調整して」。
//   前は長い名前を2行に折っていて(two)、「ダークヘンガ/ー」のように折れ、ライフ・地上の札が1行ぶん下にずれていた)。two は呼ぶ側との互換のために受け取るだけ
const CardMonName = ({ name, w, two = false }) => { // eslint-disable-line no-unused-vars
  const len = Math.max(1, String(name || '').length);
  const fs = Math.max(10, Math.min(12, Math.floor(w / len)));
  const k = Math.min(1, w / (len * fs));
  return <div data-card-mon-name className="whitespace-nowrap font-black leading-tight" style={{ fontSize: fs, transform: k < 1 ? `scaleX(${k})` : undefined, transformOrigin: 'left', width: k < 1 ? `${w / k}px` : undefined }}>{name}</div>;
};
// 捨て札の一覧の名前。「…」で切らない(「ライトニ…」と切れていた。QA 9)。言葉の切れ目がある名前(最後の/きらめき)はそこで折り、
// 切れ目の無いカタカナ1語(フレイムビーム)は、折ると「フレイムビ/ーム」になるので、カードの幅に合わせて字を小さくして1行に収める
const CardDiscardName = ({ name }) => {
  const one = !String(jaWrapPoints(name)).includes('\u200B');
  const len = Math.max(1, String(name).length);
  return (
    <span data-card-discard-name className="mt-0.5 w-full text-center font-bold leading-tight text-slate-200"
      style={one ? { fontSize: `min(10px, calc(100cqw / ${len + 0.5}))`, whiteSpace: 'nowrap' } : { fontSize: 10, ...JA_WRAP_STYLE }}>{one ? name : jaWrap(name)}</span>
  );
};
const CardMonSlot = ({ db, st, p, m, mark = null, fx = [], onTap, press, compact = false, tiny = false, wide = false, grow = false, motion = null, calm = false, guardTag = '', onStatus = null, statusLock = false, onPressMon = null }) => {
  const mon = st.players[p].mons[m];
  const art = cardMonArtOk(mon);
  const ty = cardMonType(mon, st.turn);
  const opp = p === CARD_CPU;
  const pct = Math.max(0, Math.round((mon.life / mon.max) * 100));
  const stunned = mon.stunTurn === st.turn + (st.active === p ? 0 : 1) && !mon.ko;
  const pills = cardMonStatuses(st, p, m).filter((x) => x.pill);
  const pillMax = tiny ? 1 : 2; // 1行に収める(320×568 は1枚と「+◯」)
  const info = (
    <div className="flex items-center gap-1">
      {/* 倒れたら、倒れる動きのあとカードを裏返して暗くする(設計書 5-3)。小さい画面(tiny)はカードを小さく */}
      <span data-card-flip={mon.ko ? 'ko' : undefined} className={`relative block ${tiny ? 'h-[40px] w-[28px]' : 'h-[52px] w-[37px]'} shrink-0 ${mon.ko ? 'mh-card-flip' : ''}`}>
        {React.createElement(homeRefreshOn() ? ShrunkArt : 'img', { src: CARD_IMG(cardMonsterOf(db, mon.no).img), ...(homeRefreshOn() ? { maxHeight: 168 } : { alt: mon.name }), className: `mh-card-flip-face ${tiny ? 'h-[40px] w-[28px]' : 'h-[52px] w-[37px]'} rounded-[3px] object-cover shadow ${mon.ko ? 'grayscale opacity-40' : ''}` })}
        {mon.ko && <span className="mh-card-flip-back" aria-hidden="true" style={{ backgroundImage: `url(${CARD_BACK_IMG()})`, backgroundSize: '100% 100%', border: 0 }}/>}
      </span>
      <div className={`${tiny ? 'w-[56px]' : 'w-[62px]'} min-w-0`}>
        <CardMonName name={mon.name} w={tiny ? 56 : 62} two={!tiny}/>
        {/* 地上・空中・水中の札は、ライフと同じ行へ(空いた1行を長い名前の2行目に使う)。空中は水色・水中は青で見分ける(2026-10-29 社長) */}
        <div className={`flex items-center gap-1 whitespace-nowrap ${tiny ? 'text-[13px]' : 'text-[14px]'} font-black leading-tight`}>{mon.life}<span className={`${tiny ? 'text-[10px]' : 'text-[11px]'} text-slate-300`}> / {mon.max}</span>
          <span data-card-mon-type={ty} className={`ml-auto rounded ${tiny ? 'px-0.5 text-[9px]' : 'px-1 text-[10px]'} font-bold ${CARD_TYPE_TONE[ty] || CARD_TYPE_TONE.ground}`}>{CARD_TYPE_LABEL[ty]}</span></div>
        <div className="h-[6px] overflow-hidden rounded bg-slate-700"><div className={`h-full ${pct > 50 ? 'bg-emerald-400' : pct > 25 ? 'bg-amber-400' : 'bg-rose-500'}`} style={{ width: `${pct}%` }}/></div>
        {/* 「攻撃できない」は1行に収める(320で「攻撃でき/ない」と折れて場の背が伸び、下のボタンが画面の下で切れた。最後の見回り) */}
        {stunned && <span data-card-stunned className={`inline-block whitespace-nowrap rounded bg-rose-900 font-bold ${tiny ? 'px-0.5 text-[9px] leading-tight' : 'ml-0.5 px-1 text-[10px]'}`}>攻撃できない</span>}
      </div>
    </div>
  );
  // 動き(85-card-battle-motion.jsx): attack … SkillFxMotion で技の動き / hit 揺れ / dodge よける(残像) / jump 跳んでよける / guard 防ぐ(光の盾と数字) / KO は倒れたまま
  // 横画面(wide)は高さ390で上下2段を収めるので、絵をいちばん小さくする
  // 横画面は、まんなかが空いていたので、絵を大きくする(2026-10-27 ソランドくん「場のモンスターの絵と場のカードが小さい」)。
  //   高さは画面の高さから決める(40〜64px。844×390 で 64px・667×375 で 56px ほど。上下の帯とまんなかの 64px を引いた残りを2段で分ける)
  //   新しい見た目は、上下の帯を44pxにした分(投了・捨て札を押しやすく)だけ絵を下げる
  const wideArtH = `clamp(40px, calc((var(--mh-vh, 100svh) - ${homeRefreshOn() ? 292 : 262}px) / 2), 64px)`;
  // 自分の場は、まんなか(1行の実況)で空いた分だけ立ち姿を大きくする(2026-10-29 社長・⑤ 案A。立ち絵の攻撃の動きが映えるように)
  // 背の低い画面(tiny・compact)は、まんなかの空きを 90px 残して、余りの半分ずつを上下の場の絵へ回す(2026-11-01 見た目の点検 B。
  //   320×640 で絵が 44px なのに、まんなかが 150px 空いていた)。まんなかの高さは「画面の高さ − 決まった量」(tiny 486px・compact 550px)。
  //   練習試合・見返しは、まんなかの外に説明や帯が出るので広げない(grow を渡さない)
  const growH = grow && !wide && (tiny || compact)
    ? (tiny ? 'clamp(44px, calc((var(--mh-vh, 100svh) - 576px) / 2 + 44px), 76px)' : `clamp(56px, calc((var(--mh-vh, 100svh) - 640px) / 2 + 56px), ${opp ? 84 : 96}px)`)
    : null;
  const artSize = wide ? 'max-w-[88px]' : tiny ? 'max-h-[44px] max-w-[60px]' : compact ? 'max-h-[56px] max-w-[72px]' : opp ? 'max-h-[78px] max-w-[96px]' : 'max-h-[106px] max-w-[126px]';
  // 同じ血統の子が同じ大きさに見えるよう、絵の余白を詰めて広げる(cardFieldArtTransform。相手の左右の向きもここで返す)
  const artFit = art ? cardFieldArtTransform(art, opp) : null;
  const kira = art && !mon.ko ? cardKiraOf(db, mon.no) : null;
  const imgEl = art
    ? cardKiraWrap(kira, <img src={art} alt="" onError={cardArtOnError(art, CARD_IMG(cardMonsterOf(db, mon.no).img))} style={{ ...(wide ? { maxHeight: wideArtH } : null), ...(growH ? { maxHeight: growH, maxWidth: `calc(${growH} * 1.36)` } : null), ...(artFit ? { transform: artFit } : null) }} className={`${artSize} object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,.6)] ${opp && !artFit ? '-scale-x-100' : ''}`}/>,
      { src: art, transform: artFit || (opp ? 'scaleX(-1)' : null), calm })
    : <img src={CARD_IMG(cardMonsterOf(db, mon.no).img)} alt="" className={`${tiny ? 'h-[42px]' : compact ? 'h-[54px]' : 'h-[74px]'} rounded-md object-cover`}/>;
  // 攻撃の動きだけは、その手で倒れた子(はね返されて倒れたなど)でも最後まで見せる。動きが終わると倒れた形になる
  //   (攻撃の動きを守りが決まった手で流すようにしたので、はね返しで倒れる手と同じになった。2026-10-31)
  const mv = motion && (!mon.ko || motion.type === 'attack') ? motion : null;
  // 止まっているあいだの待機の動き(85-card-battle-motion.jsx の cardIdleBodyOf。2026-10-31 社長・案A 種族ごとの動き)。
  //   動いている・倒れた・オプションの「揺らさない」では付けない。端末の「動きを減らす」は CSS(.mon-idle)で止まる
  const idleBody = art && !mv && !mon.ko && !calm ? cardIdleBodyOf(mon, ty) : null;
  // calm … オプションの「画面の揺れ: 揺らさない」。受けたときは揺らさずに光るだけ
  // 当たった子は白く一瞬光る。立ち絵の子は、絵の形どおりに(絵を型に切り抜く。2026-11-01 点検 G「絵の四角全体が白く覆われる」)。
  //   形の層は絵と同じ大きさ・同じ向き(広げる・左右)で絵に重ねる。カードの絵で出ている子は今までどおり四角く光る
  const hitSil = mv && mv.type === 'hit' && art ? (() => {
    const mk = `url("${art}")`;
    const tf = artFit || (opp ? 'scaleX(-1)' : null);
    return <span key={`${mv.key}-f`} data-card-hit-flash="sil" className="mh-card-hit-flash mh-card-hit-flash-sil" aria-hidden="true"
      style={{ WebkitMaskImage: mk, maskImage: mk, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', ...(tf ? { transform: tf } : null) }}/>;
  })() : null;
  const poseClass = mon.ko ? 'mh-card-ko' : mv && mv.type === 'hit' ? (calm ? 'mh-card-hit-calm' : 'mh-card-hit') : mv && mv.type === 'dodge' ? 'mh-card-dodge' : mv && mv.type === 'jump' ? 'mh-card-jump' : mv && mv.type === 'guard' ? 'mh-card-guard' : '';
  const artEl = (
    <div data-card-art={`${p}-${m}`} className={`relative flex ${wide ? '' : tiny ? 'h-[44px]' : compact ? 'h-[56px]' : opp ? 'h-[78px]' : 'h-[106px]'} w-full items-end justify-center`}
      style={{ isolation: 'isolate', ...(wide ? { height: wideArtH } : null), ...(growH ? { height: growH } : null), ...(mv && mv.type === 'attack' ? { '--atk-dx': `${mv.dx}px`, '--atk-dy': `${mv.dy}px`, zIndex: 40 } : null) }}>
      {mv && mv.type === 'attack' && mv.kind
        ? <SkillFxMotion key={mv.key} kind={mv.kind} image={imgEl}/>
        : <div key={mv ? mv.key : 'still'} data-card-pose={mon.ko ? 'ko' : mv ? mv.type : 'still'} className={`flex items-end justify-center ${poseClass}`}>{idleBody ? <span data-card-idle={idleBody} className={`mon-idle mon-idle--${idleBody}`} style={cardIdleStyleOf(idleBody, p, m, mon.no)}>{imgEl}</span> : hitSil ? <span className="relative inline-flex items-end justify-center">{imgEl}{hitSil}</span> : imgEl}</div>}
      {/* よけた: 元の場所に残像が残って消える / ジャンプでよけた: 上で止まって「空中」の印 */}
      {mv && mv.type === 'dodge' && <div key={`${mv.key}-a`} className="mh-card-afterimage" aria-hidden="true">{imgEl}</div>}
      {mv && mv.type === 'jump' && <span key={`${mv.key}-j`} data-card-air-mark className="mh-card-air-mark">空中</span>}
      {/* 当たった子は白く一瞬光る(2026-10-26 改良の案 B・カゲあつくん 7) */}
      {mv && mv.type === 'hit' && !art && <span key={`${mv.key}-f`} data-card-hit-flash className="mh-card-hit-flash" aria-hidden="true"/>}
      {mv && mv.type === 'guard' && <span key={`${mv.key}-s`} className="mh-card-shield" aria-hidden="true"/>}
      {mv && mv.type === 'guard' && mv.label && <span key={`${mv.key}-n`} data-card-guard-num className="mh-card-guard-num">{mv.label}</span>}
      {/* 守りの番のあいだ、守った子の上に使った守りを出しておく(すぐ消えて使ったか分からなかった。2026-10-27 社長・案A) */}
      {guardTag && <span data-card-guard-tag className={`pointer-events-none absolute left-1/2 top-0 z-[45] -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black shadow ${/回避/.test(guardTag) ? 'bg-sky-300 text-slate-950 shadow-[0_0_12px_rgba(125,211,252,.8)]' : 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,.8)]'}`}>{/回避/.test(guardTag) ? '💨' : '🛡'} {guardTag}</span>}
      {mon.ko && <span className="absolute bottom-2 rounded bg-black/70 px-1.5 text-[12px] font-black text-slate-300">KO</span>}
      {fx.map((f) => (
        <span key={f.key} data-card-dmg-num={f.dmg > 0 ? f.dmg : undefined} className={`pointer-events-none absolute ${tiny ? 'top-0' : 'top-[26%]'} z-[50] font-black ${f.dmg > 0 ? `mh-card-dmg-pop ${tiny ? 'text-[28px]' : 'text-[42px]'} leading-none text-rose-500` : 'text-[30px] text-sky-200'}`} style={{ WebkitTextStroke: f.dmg > 0 ? '2px #fff' : '1px #0369a1', textShadow: f.dmg > 0 ? '0 4px 0 #7f1d1d, 0 0 18px rgba(239,68,68,.8)' : '0 0 10px rgba(248,113,113,.8)' }}>
          {f.dmg > 0 ? `−${f.dmg}` : f.heal ? `＋${f.heal}` : 'ミス'}
        </span>
      ))}
      {fx.map((f) => <CardHitResult key={`${f.key}-r`} f={f} tiny={tiny}/>)}
      {/* かかっている効果の札(案A)。絵の、名前側のふちに重ねる(枠の背を変えない。相手=上・自分=下)。入り切らない分は「+2」 */}
      {pills.length > 0 && (
        <div data-card-status={`${p}-${m}`} className={`absolute inset-x-0 ${opp ? 'top-0' : 'bottom-0'} z-[30] flex items-center justify-center gap-0.5 ${statusLock ? 'pointer-events-none' : ''}`}>
          {pills.slice(0, pillMax).map((x) => <span key={x.key} data-card-status-pill={x.key} className={`pointer-events-none whitespace-nowrap rounded-full px-1 text-[9px] font-black leading-[14px] shadow ${CARD_STATUS_TONE[x.tone] || CARD_STATUS_TONE.down}`}>{x.short}{x.left ? ` ${x.left}` : ''}</span>)}
          {pills.length > pillMax && (onStatus && !statusLock
            ? <button type="button" data-card-status-more onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onStatus(p, m); }} className="whitespace-nowrap rounded-full bg-slate-950/90 px-1.5 text-[9px] font-black leading-[14px] text-white ring-1 ring-white/50">+{pills.length - pillMax}</button>
            : <span data-card-status-more className="pointer-events-none whitespace-nowrap rounded-full bg-slate-950/90 px-1.5 text-[9px] font-black leading-[14px] text-white ring-1 ring-white/50">+{pills.length - pillMax}</span>)}
        </div>
      )}
    </div>
  );
  const ring = mark === 'drop' ? 'ring-4 ring-emerald-300 bg-emerald-400/15' : mark === 'target' ? 'ring-4 ring-rose-400' : mark === 'user' ? 'ring-4 ring-amber-300' : mark === 'acting' ? 'ring-2 ring-amber-300/80' : '';
  return (
    <div data-card-mon={`${p}-${m}`} {...(press ? (() => { const h = press(mon.no, onTap); return onPressMon ? { ...h, onPointerDown: (e) => { onPressMon(p, m); h.onPointerDown(e); } } : h; })() : { onClick: onTap })} className={`relative flex w-[31%] flex-col items-center rounded-xl p-0.5 ${ring}`} style={motion && motion.type === 'attack' ? { zIndex: 40 } : undefined}>
      {opp ? <>{info}{artEl}</> : <>{artEl}{info}</>}
    </div>
  );
};

// ---- ガッツの山へ飛ぶカード(1回ぶん)。g … { p, to(ガッツの札の位置), n(枚数), items[{ from, img(表の絵 か null=裏), delay }] } ----
//   still … 技の動き「出さない」のときは、飛ばさずに「+n」だけ出す
const CardGutsFlight = ({ g, still = false }) => {
  const [go, setGo] = useState(false);
  useEffect(() => { const r = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true))); return () => cancelAnimationFrame(r); }, []);
  const w = 30, h = 42;
  const tx = g.to.x + g.to.w / 2 - w / 2, ty = g.to.y + g.to.h / 2 - h / 2;
  return (
    <>
      {!still && g.items.map((it, k) => {
        const fx = it.from.x + it.from.w / 2 - w / 2, fy = it.from.y + it.from.h / 2 - h / 2;
        return (
          <span key={k} data-card-guts-fly={g.p} className="absolute left-0 top-0 block overflow-hidden rounded-[4px] border border-amber-200/80 shadow-[0_4px_10px_rgba(0,0,0,.6)]"
            style={{ width: w, height: h, transform: `translate(${go ? tx : fx}px, ${go ? ty : fy}px) scale(${go ? 0.55 : 1})`, opacity: go ? 0.2 : 1,
              transition: `transform 480ms cubic-bezier(.5,0,.75,.4) ${it.delay}ms, opacity 480ms ease-in ${it.delay}ms`,
            }}>
            {/* 自分の手札は表の絵、相手の手札と山札の上は裏面の絵 */}
            <img src={it.img || CARD_BACK_IMG()} alt="" className="h-full w-full object-cover"/>
          </span>
        );
      })}
      <span data-card-guts-plus={g.p} className="absolute rounded-full bg-amber-400 px-1.5 py-0.5 text-[12px] font-black text-slate-950 shadow-lg"
        style={{ left: g.to.x + g.to.w - 6, top: g.to.y - 14, opacity: go ? 1 : 0, transition: `opacity 200ms ease-out ${still ? 0 : 420 + 90 * (g.n - 1)}ms` }}>+{g.n}</span>
    </>
  );
};

// ---- 対戦の盤面 ----
// onProgress … 場が進むたびに呼ぶ(途中で閉じた対戦の印を書き直す。84 の CardBattleScreen の cpuOpenProgress)
// onActLog … 当てた手を (決めた人, 手) で知らせる(助手と対戦のリプレイの記録。93-card-replay.jsx)
// 下のボタンの文を1行に収める(幅に合わせて字を小さくする。言葉は変えない)。
//   「12枚をガッツにしてターン終了」が「…ターン終/了」と言葉の途中で折れた(2026-10-29 社長「文字サイズで調整して」)。
//   ボタンの幅が変わったら(横の画面・「← 攻撃に戻る」が並ぶ時など)測り直す
const CardFitLabel = ({ children, max = 14, min = 9 }) => {
  const ref = useRef(null);
  const [size, setSize] = useState(max);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // 入る中でいちばん大きい字(0.5px 刻み・入らなければ min)。前は 0.5px ずつ縮めて毎回幅を測っていた(最大10回)のを、
    //   半分ずつ絞る探し方にした(最大 1+4 回。2026-11-11 カード部カルク 軽量化)。決まる大きさは前と同じ
    const over = (v) => { el.style.fontSize = `${v}px`; return el.scrollWidth > el.clientWidth + 0.5; };
    const fit = () => {
      let s = max;
      if (over(max)) {
        const steps = Math.ceil((max - min) * 2); // 候補 max-0.5, max-1, … (前の作りと同じく min を下回る1つ手前まで)
        let lo = 1, hi = steps, best = steps;     // k … max - k*0.5。入る中で最小の k を探す(入らなければ steps)
        while (lo <= hi) { const k = (lo + hi) >> 1; if (!over(max - k * 0.5) || k === steps) { best = Math.min(best, k); hi = k - 1; } else lo = k + 1; }
        s = max - best * 0.5;
        el.style.fontSize = `${s}px`;
      }
      setSize(s);
    };
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    if (ro && el.parentElement) ro.observe(el.parentElement);
    return () => { if (ro) ro.disconnect(); };
  }, [children, max, min]);
  return <span ref={ref} data-card-fit-label className="block w-full overflow-hidden whitespace-nowrap px-1 leading-tight" style={{ fontSize: `${size}px` }}>{children}</span>;
};
// オートの「結果だけ見る」(2026-11-02 社長): 2人とも戦術カードの打ち方で最後まで一瞬で打ち(95 の cardShareAutoFinish)、そのまま結果へ。
//   打ち方は盤面のオートと同じ(自分 … 選んだデッキの戦術カード / 相手 … 登録デッキの戦い方)。打った手は見返し用の記録に残す
const CardAutoQuick = ({ db, game, onActLog = null, onFinish }) => {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return undefined;
    done.current = true;
    const t = setTimeout(() => {
      const pols = [cardSharePolicy(game.auto.tactics, game.auto.level, { sameBlood: !!game.auto.sameBlood }), cardSharePolicy(game.share.tactics, game.level, { sameBlood: !!game.cpuSameBlood })];
      const r = cardShareAutoFinish(db, game.st, pols);
      if (onActLog) r.acts.forEach(([by, act]) => onActLog(by, act));
      void onFinish({ outcome: r.st.winner === CARD_ME ? 'win' : 'lose', st: r.st });
    }, 50);
    return () => { clearTimeout(t); };
  }, []);
  return (
    <div data-mh-screen data-card-auto-quick className={`${SCREEN_SHELL_CLASS} items-center justify-center`}>
      <p className="text-[16px] font-black text-amber-100">⏩ 結果を出しています…</p>
    </div>
  );
};
const CardBattleBoard = ({ db, game, onFinish, onProgress = null, quickRun = null, meProfile = null, meIcon = null, onActLog = null }) => {
  // 演出の設定(オプション)。はやい … 相手が考える時間と、決着から結果までを短くする
  const settings = normalizeCardSettings(game.settings);
  // 対戦中の設定(オプション・社長 2026-10-25)。既定はどれも足す前の動きと同じ。練習試合は game.settings を持たないので既定のまま
  // オートで挑む(案B・2026-11-02): game.auto … { tactics(自分のデッキの戦術カード), level, sameBlood }。自分の側も相手役と同じ仕組み(cardSharePolicy)で動く。
  //   ×1/×2/×4 は、相手が考える時間・カードを大きく見せる時間を縮める。「🖐 自分で」で手に切り替えられる(戻すこともできる)。ごほうびの扱いはオートのまま(84 の結果)
  const autoGame = game.auto && game.auto.tactics && !game.replay && !game.pvp && !game.watch ? game.auto : null;
  const [autoOn, setAutoOn] = useState(!!autoGame);
  const [autoSpeed, setAutoSpeed] = useState(1);
  // 「⏩ 結果へ」(2026-11-02 社長「オート対戦は結果だけを見るも追加して」): 確かめの窓と、飛ばしたあとに残っていた手を当てないための印
  const [skipAsk, setSkipAsk] = useState(false);
  const skippedRef = useRef(false);
  const pace = (CARD_THINK_PACE[settings.think] || 1) / (autoGame ? autoSpeed : 1);
  const pressMs = CARD_PRESS_MS[settings.press] || 450;
  // 確かめの窓は、人が遊んでいるときだけ。練習試合・動きの見本・マルチの検査の自動操作(window.__mhCardPvpAuto)では出さない(ブレイブくんとの決め)
  const confirmOn = (key) => settings[key] === 'ON' && !game.tutorial && !game.demo && !(typeof window !== 'undefined' && window.__mhCardPvpAuto);
  // マルチ対戦(91-card-battle-multi.jsx)では、相手は助手ではなくブリーダー。名前とアイコンだけを出す
  // 過去の対戦を見る(93-card-replay.jsx): game.replay … { states:[1手ごとの場], stop, turns, foe, kind }。手は受け付けず、場を差し替えて見せるだけ
  //   マルチの試合は、相手の名前とアイコンの出し方だけマルチと同じにする(通信・持ち時間・自動の手は pvpLive で止める)
  const replay = game.replay || null;
  // マルチ対戦の観戦(94-card-spectate.jsx): game.watch … { top:{ name, icon, frame }(上の人), bottom:{ name }(下の人), attach(受け口) → はずす関数 }。
  //   手は受け付けず、届いた「当てたあとの場」を、マルチの相手の手と同じ道(step)で見せる。2人とも手札は裏。決着しても結果の画面へは進まない
  const watch = game.watch || null;
  // 大会の試合の見返し(93 の cardReplayFromTour): 2人ともブリーダーなので、上の人はマルチと同じ見せ方。下の人は名前で呼ぶ
  const tourReplay = replay && replay.tour ? replay.tour : null;
  // 見返しの相手が助手でないとき(マルチ・大会・みんなのデッキ)は、その人の名前とアイコン(前は助手を探して、いなければみゅあになっていた)
  const pvp = game.pvp || (replay && (replay.kind === 'pvp' || tourReplay || !ASSISTANTS.some((a) => a.id === game.who)) ? replay.foe : null) || (watch ? watch.top : null);
  const pvpLive = pvp && !replay && !watch;
  // 下の人の呼び名(ふだんは「あなた」。観戦では下の人の名前)
  const meName = watch ? watch.bottom.name : tourReplay ? tourReplay.me.name : 'あなた';
  const [watchEnd, setWatchEnd] = useState(null); // 観戦: 届いた決着の言葉 { winner(0=下・1=上・null), head, sub }
  const [watchEyes, setWatchEyes] = useState(0);   // 観戦: いま見ている人の数
  const [watchEndHide, setWatchEndHide] = useState(false); // 観戦: 決着の帯を閉じて盤面を見る
  const [replayAt, setReplayAt] = useState(0);
  // みんなのデッキ(95)の登録デッキが相手: 名前・アイコンは登録した人、打ち方は登録した戦い方(cardSharePolicy)。助手のひとことは出さない
  const share = game.share || null;
  // レイドのボス(82-card-raid-core.jsx。クリスマスイベント 2026): 助手ではない相手。名前・考え方はボスのもの、ひとことは出さない
  const raid = game.raid || null;
  const who = pvp ? { id: 'pvp', name: pvp.name, accent: '#38bdf8' } : raid ? { id: 'raid', name: raid.bossName, accent: '#ef4444' } : share ? { id: 'share', name: share.name, accent: '#34d399' } : (ASSISTANTS.find((a) => a.id === game.who) || ASSISTANTS[0]);
  const policy = useMemo(() => (raid && typeof cardRaidBossPolicy === 'function' ? cardRaidBossPolicy(raid.tier) : share && typeof cardSharePolicy === 'function' ? cardSharePolicy(share.tactics, game.level, { sameBlood: !!game.cpuSameBlood }) : cardAiPolicy(game.who, game.level, { sameBlood: !!game.cpuSameBlood })), [game.who, game.level, game.cpuSameBlood]);
  // オートの操作(×1/×2/×4・自分で/オート)。横の画面の見出しの列に出す。label … 「オートで戦っています」の文も出すか
  const autoControls = (label) => (<>
    {label && <span className="min-w-0 flex-1 truncate text-[12px] font-black text-sky-100">{autoOn ? '🤖 オートで戦っています' : '🖐 自分で操作しています'}</span>}
    {[1, 2, 4].map((x) => (
      <button key={x} type="button" data-card-auto-speed={x} aria-pressed={autoSpeed === x} onClick={() => { Audio_.fgSe.tap(); setAutoSpeed(x); }}
        className={`min-h-[30px] rounded-lg px-2 text-[12px] font-black ${autoSpeed === x ? 'bg-sky-300 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>{`×${x}`}</button>
    ))}
    <button type="button" data-card-auto-toggle onClick={() => { Audio_.fgSe.tap(); setAutoOn((v) => !v); }}
      className="min-h-[30px] shrink-0 rounded-lg border border-white/30 px-2 text-[12px] font-black text-white">{autoOn ? '🖐 自分で' : '🤖 オート'}</button>
    <button type="button" data-card-auto-skip onClick={() => { Audio_.fgSe.tap(); setSkipAsk(true); }}
      className="min-h-[30px] shrink-0 rounded-lg bg-amber-400 px-2 text-[12px] font-black text-slate-950">⏩ 結果へ</button>
  </>);
  // 縦の画面のオートの操作は、見出しの列(記録・番の帯・投了)に小さく入れる(2026-11-02 社長の実機: 別の帯にすると、その高さのぶん
  //   下の「攻撃おわり → ガッツへ」や手札の名前が画面の下で切れた)。速さは押すたびに ×1→×2→×4。オート中は番の帯の頭に 🤖
  const autoCompact = (<>
    <button type="button" data-card-auto-speed={autoSpeed} data-card-auto-speed-cycle aria-label={`速さ ×${autoSpeed}(押すと変わる)`} onClick={() => { Audio_.fgSe.tap(); setAutoSpeed((v) => (v === 1 ? 2 : v === 2 ? 4 : 1)); }}
      className="min-h-[30px] shrink-0 rounded-lg bg-sky-300 px-1.5 text-[12px] font-black tabular-nums text-slate-950">{`×${autoSpeed}`}</button>
    <button type="button" data-card-auto-toggle onClick={() => { Audio_.fgSe.tap(); setAutoOn((v) => !v); }}
      className="min-h-[30px] shrink-0 whitespace-nowrap rounded-lg border border-white/30 px-1.5 text-[11px] font-black text-white">{autoOn ? '🖐自分で' : '🤖オート'}</button>
    <button type="button" data-card-auto-skip aria-label="結果へ(ここから最後まで一瞬で戦う)" onClick={() => { Audio_.fgSe.tap(); setSkipAsk(true); }}
      className="min-h-[30px] min-w-[30px] shrink-0 rounded-lg bg-amber-400 px-1 text-[13px] font-black text-slate-950">⏩</button>
  </>);
  const autoPolicy = useMemo(() => (autoGame && typeof cardSharePolicy === 'function' ? cardSharePolicy(autoGame.tactics, autoGame.level, { sameBlood: !!autoGame.sameBlood }) : null), [autoGame]);
  const [st, setSt] = useState(game.st);
  useEffect(() => { if (onProgress) onProgress(st); }, [st]);
  const [sel, setSel] = useState(null);      // 攻撃: { hand, mon, add } / 守り: { hand }。add … 自分で足した札(勝手には足さない)
  const [picks, setPicks] = useState([]);    // ガッツへ・捨てる・始める前のガッツで選んだ手札
  const [fx, setFx] = useState([]);          // ダメージの数字
  const [bubble, setBubble] = useState(null);
  // 吹き出しは相手の帯のすぐ下に1行の札。押すと全文、もう1回押すと次の台詞(2026-10-29 まんなか案A)。台詞が替わったら1行に戻す
  const [bubbleOpen, setBubbleOpen] = useState(false);
  useEffect(() => { setBubbleOpen(false); }, [bubble && bubble.key]);
  const [face, setFace] = useState('normal');
  const [detail, setDetail] = useState(null);
  const [statusSheet, setStatusSheet] = useState(null); // 「+2」を押して開いた効果の窓 { p, m }
  const monPressed = useRef(null); // いちばん最後に押した場の子(長押しの詳しい画面に、その子の効果を並べる)
  const [discard, setDiscard] = useState(null);
  const [hint, setHint] = useState('');
  const [quit, setQuit] = useState(false);
  const [action, setAction] = useState(null);   // まんなかに出す、いま使った技
  // 相手のターンを分かりやすく(2026-10-25 社長「ターン毎に何をしたかわかりにくい。特に相手」→ 案A・B・C を全部)
  //   A … 番が替わるときの帯 turnBanner { key, me } / 技の帯の「相手/自分」の札(action.side)
  //   B … 相手が出すカードを、効果の前にまんなかに大きく見せる bigCard { key, cards, who }
  //   C … 自分の番の始めに「相手のターンにしたこと」 turnSummary { key, turn, lines } と、ターンごとの記録 logSheet
  const [turnBanner, setTurnBanner] = useState(null);
  const [bigCard, setBigCard] = useState(null);
  const [turnSummary, setTurnSummary] = useState(null);
  // まとめは、まず小さな1行(まんなかの下)で知らせ、押したら開く(毎回まんなかに大きく開くと、相手のライフに重なってテンポも落ちた。2026-10-26 カゲあつくんの通しの点検)
  const [sumOpen, setSumOpen] = useState(false);
  useEffect(() => { setSumOpen(false); }, [turnSummary && turnSummary.key]);
  const [logSheet, setLogSheet] = useState(false);
  // 相手が戦術カードで動いたとき: 使った1行を2秒ほど光らせ(tacGlow)、記録に残す(tacLog)。2026-10-31 社長「効いているかわからない」・案A
  const [tacGlow, setTacGlow] = useState(null);
  const [tacLog, setTacLog] = useState([]);
  useEffect(() => { if (!tacGlow) return undefined; const t = setTimeout(() => setTacGlow(null), 2400); return () => clearTimeout(t); }, [tacGlow]);
  const [, setArtTick] = useState(0);
  // 盤を開いたら、両方の3体の立ち絵を前もって読む(観戦・見返し・大会の見返しは対戦開始の画面を通らないため。読めなかった子はカードの絵で出る)
  useEffect(() => { if (typeof cardArtPreload === 'function') void cardArtPreload(db, st.players.flatMap((pl) => pl.mons.map((m) => m.no))).then(() => setArtTick((n) => n + 1)); }, []); // 読み終えたら描き直す(読めなかった子をカードの絵へ)
  const [holdMons, setHoldMons] = useState(null); // 当たる時刻まで、受けた子を前の姿(ライフ・立ち姿)で見せる { key, mons:{ 'p-m': 前の子 } }。見せ方だけで、場(st)は進んでいる
  const [cutIn, setCutIn] = useState(null); // 大技のカットイン { key, no, mon }(85 の CardCutIn。技の動きといっしょに出す)
  const [downBand, setDownBand] = useState(null); // 倒れたときの「◯◯ ダウン！ / 残り◯体」の帯 { key, p, names, left }(改良の案 B)
  const [breederFx, setBreederFx] = useState(null); // ブリーダーのカードを使ったとき、まんなかの端に出す顔 { p, key }
  const [beams, setBeams] = useState([]);
  const lastGuard = useRef({}); // 'p-m' → 守りのカードを出したときの控え { jump, label, at }           // はね返したときの光線 [{ key, x, y, len, deg }](画面の位置)
  const [drag, setDrag] = useState(null);       // 運んでいる手札 { i, no, x, y, active }
  const [dropOver, setDropOver] = useState(null); // 指の下の置ける所('p-m' か 'guts')
  const dragRef = useRef(null);
  useEffect(() => () => { if (dragRef.current) clearTimeout(dragRef.current.timer); }, []);   // 指を置いたまま画面を離れたら、長押しも止める
  const ghostRef = useRef(null);
  // 練習試合(チュートリアル・86-card-tutorial.jsx)。tutI … いまの段 / tutQ … これから出す台詞 / tutSay … ドラの説明の窓に出している台詞
  const tutorial = game.tutorial === true;
  const [tutI, setTutI] = useState(0);
  const [tutQ, setTutQ] = useState(() => (tutorial ? CARD_TUTORIAL_STAGES[0].lines.slice() : []));
  const [tutSay, setTutSay] = useState(null);
  const tutWrong = useRef(0);
  const tutStage = tutorial ? CARD_TUTORIAL_STAGES[Math.min(tutI, CARD_TUTORIAL_STAGES.length - 1)] : null;
  const [motions, setMotions] = useState({});   // 場の子の動き { 'p-m': { type, kind, dx, dy, key } }
  const motionTimers = useRef([]);
  // 守りの番を待っている攻撃の動き(2026-10-31 社長「相手が攻撃してきて効果をわかるようにして、防御とか選べるようにしてそのあとにモーションが正しい」)。
  //   技を出した手では動かさずにここへ控え、守りが決まった手(回避・防御・何もしない)で1回だけ流してから、よける・防ぐ・当たるを続けて見せる
  const pendingAtk = useRef(null);
  const actionMissed = useRef(null); // 吹き出しで隠れたまま消えた技の札(下の bubbleOverAction のところで出し直す)
  useEffect(() => () => motionTimers.current.forEach(clearTimeout), []);
  // 対戦の音(新しい見た目の時だけ): 先に読む・配る音・画面を離れたら、鳴っている音と予約を止める
  useEffect(() => { refreshCardSeLoad(db, st); if (st.phase === 'setup' && !replay && !watch) refreshCardSe('deal'); return () => refreshCardSeStop(); }, []);
  const playMotion = (id, mv, ms) => {
    setMotions((cur) => ({ ...cur, [id]: mv }));
    if (mv.cut) {
      setCutIn({ ...mv.cut, key: mv.key });
      motionTimers.current.push(setTimeout(() => setCutIn((cur) => (cur && cur.key === mv.key ? null : cur)), CARD_CUTIN_MS));
    }
    motionTimers.current.push(setTimeout(() => setMotions((cur) => (cur[id] && cur[id].key === mv.key ? (({ [id]: _, ...rest }) => rest)(cur) : cur)), ms));
  };
  // 背の低い画面(iPhone SE など)では、絵と手札を少し小さくして、まんなかの場所を残す
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.innerHeight < 760);
  // もっと小さい画面(幅 360 未満の 320 幅・高さ 620 未満)。名前と札を1行に縮め、絵と手札の字も小さくする(2026-10-24 改善部の点検 V1)
  //   練習試合は、ドラの説明の窓が手札の上に場所を取るので、背の低い画面(compact)のときも小さい段にする(SE で「守らない」が下に押し出された)
  const [tinyScreen, setTiny] = useState(() => typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 620));
  useRefreshCardTint();
  const tiny = tinyScreen || (compact && !!tutorial);
  useEffect(() => { const on = () => { setCompact(window.innerHeight < 760); setTiny(window.innerWidth < 360 || window.innerHeight < 620); }; window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  // 横画面か(④)。盤の箱の縦横で見る(端末が縦のまま絵を回して横に見せているときも、箱は横長になる)
  const boardRef = useRef(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return undefined;
    const on = () => setWide(el.clientWidth > el.clientHeight * 1.3);
    on();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null;
    if (ro) ro.observe(el); else window.addEventListener('resize', on);
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', on); };
  }, []);
  const lastLine = useRef({});
  const spoke = useRef({ turn: -1, n: 0 });
  // 助手の吹き出し(2026-10-27 社長「助手のコメント見たいのにすぐ流れる。とくに開始のとき」):
  //   ・出しておく時間は字の数で決める(1字 0.15秒+1.8秒。最低 3秒・最大 7秒。日本語を読む速さの目安 1秒に7字ほどに、目を移す間を足した)
  //   ・出ているあいだに次の台詞が来たら、押しのけずに順番待ち(3つまで。あふれたら古い待ちから捨てる)
  //   ・技や守りが出ても消さない。カードの大写しのあいだは見えないので、時間を止める
  //   ・押すと次の台詞へ(無ければ消える)。遊ぶ人の操作は止めない
  const bubbleRef = useRef(null);
  // 自分が守りを選んでいるあいだは、吹き出しを出さない(時間も止める。上の札・まんなかの攻撃カードと重なった。2026-10-27 カゲあつくん)
  const guarding = !!(st.pending && st.pending.defender === CARD_ME && !tutorial);
  const bubbleQ = useRef([]);
  const bubbleLeft = useRef({});   // 大写しで止めたときの残り時間 { key: ms }
  const showBubble = (b) => {
    if (bubbleRef.current) { bubbleQ.current = [...bubbleQ.current, b].slice(-3); return; }
    bubbleRef.current = b; if (b.face) setFace(b.face); setBubble(b);
  };
  const nextBubble = () => {
    const b = bubbleQ.current.shift() || null;
    bubbleRef.current = b; if (b && b.face) setFace(b.face); setBubble(b);
  };
  const finished = useRef(false);
  // 助手のおしゃべり(AI・83-card-battle-talk-ai.jsx): この試合で山場を聞いた回数と、それぞれの側がリードされたことがあるか(逆転の判定)
  const talk = useRef({ n: 0, behind: [false, false] });
  const press = useCardLongPress((no) => setDetail(no), pressMs);
  const paused = !!detail || !!discard || quit || skipAsk;

  // ai … 山場なら { scene(AIに伝える場面), next(操作のあとの状態) }。決まった台詞を出したまま、間に合ったときだけAIのひとことに差しかえる
  const say = (scene, ai = null) => {
    if (!scene || pvp || share || raid || settings.bubble === 'OFF') return;
    const turn = st.turn;
    if (spoke.current.turn !== turn) spoke.current = { turn, n: 0 };
    if (spoke.current.n >= (CARD_BUBBLE_PER_TURN[settings.bubble] ?? CARD_LINE_PER_TURN) && scene !== 'win' && scene !== 'lose') return;
    const line = cardPickLine(game.who, scene, lastLine.current);
    if (!line) return;
    spoke.current.n += 1;
    lastLine.current = { ...lastLine.current, [scene]: line.index };
    setFace(line.face);
    const key = `${Date.now()}-${scene}`;
    const cut = !game.demo && (CARD_CUTIN_SCENES.includes(scene) || !!(ai && /^comeback/.test(ai.scene || '')));
    showBubble({ text: line.text, key, face: line.face, cut });
    if (ai && !game.demo && !tutorial && CARD_TALK_MOMENTS.includes(ai.scene) && talk.current.n < CARD_TALK_MOMENT_PER_GAME && cardAiTalkOn()) {
      talk.current.n += 1;
      void cardTalkFetch('moment', { who: game.who, facts: cardTalkMomentFacts(db, ai.next, CARD_CPU, ai.scene), samples: cardTalkSamples(game.who, scene) }).then((r) => {
        if (!r) return;
        // 出ている台詞ならその場で、待っている台詞なら待ちの中で差しかえる
        bubbleQ.current = bubbleQ.current.map((b) => (b.key === key ? { ...b, text: r.text, face: r.face } : b));
        if (bubbleRef.current && bubbleRef.current.key === key) { bubbleRef.current = { ...bubbleRef.current, text: r.text, face: r.face }; setBubble(bubbleRef.current); setFace(r.face); }
      });
    }
  };
  useEffect(() => { if (!tutorial) say('start'); }, []);
  // 出しておく時間。大写しのカード・番の札が出ているあいだは止め、消えたら残りから数え直す。練習試合はみゅあの台詞の流れ(下)が決める
  useEffect(() => {
    // ダウンの帯のあいだも隠れて読めないので止める(倒れた瞬間の台詞が帯の下で約1秒減っていた。2026-10-27 フキダシくん)
    if (!bubble || tutorial || bigCard || turnBanner || downBand || guarding || (cutIn && homeRefreshOn())) return undefined;   // 番の札のあいだも見えないので止める(ブレイブくんの #番の札)
    const key = bubble.key;
    const ms = bubbleLeft.current[key] ?? cardBubbleMs(bubble.text);
    const at = Date.now();
    const t = setTimeout(nextBubble, ms);
    return () => { clearTimeout(t); bubbleLeft.current = { [key]: Math.max(800, ms - (Date.now() - at)) }; };
  }, [bubble && bubble.key, !!bigCard, !!turnBanner, !!downBand, guarding, !!cutIn]);
  // 練習試合: 段が変わったら、その段の台詞を出す。みゅあの台詞は吹き出しに出して、少ししたら次へ。ドラの台詞は説明の窓に出す
  useEffect(() => { if (tutorial && tutStage) setTutQ(tutStage.lines.slice()); }, [tutI]);
  useEffect(() => {
    if (!tutorial || !tutQ.length) return undefined;
    const head = tutQ[0];
    if (head[0] === 'M') {
      const tf = CARD_TUTORIAL_FACE[head] || 'happy';
      setFace(tf);
      setBubble({ text: CARD_TUTORIAL_LINES[head], key: `t-${head}-${Date.now()}`, face: tf });
      const t = setTimeout(() => { setBubble(null); setTutQ((q) => q.slice(1)); }, 2100);
      return () => clearTimeout(t);
    }
    setTutSay(head);
    return undefined;
  }, [tutQ]);

  // 操作を1つ進める(だめな操作は何もしない)
  const tutAllow = (act) => !tutorial || (!tutStage.next && tutQ.length <= 1 && (!tutQ.length || tutQ[0][0] === 'D') && cardTutorialAllow(db, tutStage.id, st, act));
  const tutWrongSay = () => { const id = CARD_TUTORIAL_WRONG[tutWrong.current % CARD_TUTORIAL_WRONG.length]; tutWrong.current += 1; setHint(CARD_TUTORIAL_LINES[id]); };
  // forced … マルチ対戦で、届いた相手の手をこちらで当てた次の場(91 の cardPvpApplyRemote)。動きと音は同じように出す
  // 行動の前のカード大写し(2026-10-26 社長「敵も味方も、まずそのカードを真ん中に大きく出して、それから行動の演出」)。
  //   1枚 0.7秒ほど(「短め」0.5秒・考える時間の速さで少し伸び縮み)・タップで先へ。技の動き「出さない」なら出さない
  //   then … 大写しが消えたら行う手(助手と対戦の自分の手・相手の手)。マルチは試合を待たせないので then を持たず、効き目と同時に出す
  const bigTimer = useRef(null);
  const bigThen = useRef(null);
  useEffect(() => () => { clearTimeout(bigTimer.current); bigThen.current = null; }, []);   // 画面を離れたら、消えたあとの1手(bigThen)も打たない
  const bigMs = settings.motion === 'OFF' ? 0 : Math.round((settings.motion === 'SHORT' ? 500 : 700) * Math.min(1.2, Math.max(0.6, pace)));
  const finishBig = () => {
    clearTimeout(bigTimer.current);
    setBigCard(null);
    const f = bigThen.current; bigThen.current = null;
    if (f) f();
  };
  const showBigCard = (cards, by, ms = bigMs, side = 'foe', then = null) => {
    const key = `big-${Date.now()}`;
    clearTimeout(bigTimer.current);
    bigThen.current = then;
    setBigCard({ key, cards: cards.slice(0, 3), who: by, side });
    bigTimer.current = setTimeout(() => { setBigCard((cur) => (cur && cur.key === key ? null : cur)); const f = bigThen.current; bigThen.current = null; if (f) f(); }, ms);
  };
  // その手で出すカード(技・ブリーダー・全体カードは hand の並び、守りは1枚、おいのりは hand の並び)
  const cardsOfAct = (s0, p, act) => {
    const hand = s0.players[p].hand;
    if (!act) return [];
    if (act.type === 'guard') return Number.isInteger(act.hand) && hand[act.hand] ? [hand[act.hand]] : [];
    if (['attack', 'breeder', 'pray'].includes(act.type) && Array.isArray(act.hand)) return act.hand.map((i) => hand[i]).filter((no) => no && no !== CARD_PVP_HIDDEN);
    return [];
  };
  // ガッツになったカードが、手札(か山札の上)からガッツの山へ飛ぶ動き(2026-10-26 社長「何枚ガッツへ行ったか見えるように」)。表示だけで、試合は待たせない
  const [gutsFly, setGutsFly] = useState([]);
  const flyGuts = (s0, s1, act) => {
    const rectOf = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
    const out = [];
    [CARD_ME, CARD_CPU].forEach((p) => {
      const d = s1.players[p].guts.length - s0.players[p].guts.length;
      if (d <= 0) return;
      const to = rectOf(`[data-card-guts-of="${p}"]`);
      if (!to) return;
      const fromHand = s0.players[p].hand.length - s1.players[p].hand.length >= d && act && ['guts', 'setupGuts'].includes(act.type);
      const items = [];
      for (let k = 0; k < d; k++) {
        const idx = fromHand && Array.isArray(act.hand) ? act.hand[k] : -1;
        const from = (p === CARD_ME && fromHand && rectOf(`[data-card-hand-card="${idx}"]`)) || rectOf(fromHand ? `[data-card-hand-of="${p}"]` : `[data-card-deck-of="${p}"]`) || to;
        // 自分の手札は表のまま(絵)、相手の手札と山札の上は裏のまま
        const no = p === CARD_ME && fromHand && idx >= 0 ? s0.players[p].hand[idx] : null;
        items.push({ from, img: no && cardOf(db, no) ? CARD_IMG(cardOf(db, no).img) : null, delay: k * 90 });
      }
      out.push({ key: `gf-${p}-${s1.log.length}-${Date.now()}`, p, to, n: d, items });
    });
    if (!out.length) return;
    refreshCardSe('guts', { at: 300, db: out.some((o) => o.p === CARD_ME) ? -3 : -6 });
    setGutsFly((cur) => [...cur, ...out]);
    const life = 650 + 90 * Math.max(...out.map((o) => o.n)) + 500;
    motionTimers.current.push(setTimeout(() => setGutsFly((cur) => cur.filter((g) => !out.some((o) => o.key === g.key))), life));
  };
  const step = (act, forced = null, shown = false) => {
    if (skippedRef.current) return false; // 「⏩ 結果へ」で最後まで打ったあと(大きく見せていた手などを、古い場に当てない)
    if (!forced && tutorial && cardDeciderOf(st) === CARD_ME && !tutAllow(act)) { tutWrongSay(); return false; }
    // 助手と対戦の自分の手: 先にカードを大きく出して、消えたら当てる(当てられる手かは先に確かめる。練習試合・見本は出さない)
    if (!forced && !shown && !pvp && !tutorial && !game.demo && bigMs > 0 && cardDeciderOf(st) === CARD_ME) {
      const cards = cardsOfAct(st, CARD_ME, act);
      if (cards.length && cardApplyAction(db, st, act)) { refreshCardSe('play'); showBigCard(cards, 'あなた', bigMs, 'me', () => step(act, null, true)); return true; }
    }
    // マルチ: もう進んだ場から、同じ手をもう1度打たない(2026-12-22)。端末が止まって戻ると、たまっていた時計が画面の描き直しより先に続けて動き、
    //   「守らない」を2回送って相手にはねられ、2台とも無効試合になっていた
    if (!forced && pvpLive && !cardPvpSameSpot(st, stRef.current)) return false;
    const next = forced || cardApplyAction(db, st, act);
    if (!next) return false;
    if (onActLog && !forced && !replay) onActLog(cardDeciderOf(st), act);
    if (pvpLive && !forced) CARD_PVP.local(st, act, next);
    flyGuts(st, next, act);
    // マルチ: 自分の手も相手の手も、効き目と同時に大きく出す(待たせない)
    if (pvp && bigMs > 0) {
      // 観戦は、2人の手がどちらも届く(forced)。出した人はその手の前の場で決める
      const p0 = watch ? cardDeciderOf(st) : forced ? CARD_CPU : CARD_ME;
      const shownCards = forced ? (next.events || []).filter((e) => (e.t === 'use' || e.t === 'guard') && e.p === p0).flatMap((e) => (e.t === 'use' ? e.cards : [e.card])) : cardsOfAct(st, CARD_ME, act);
      if (shownCards.length) showBigCard(shownCards, p0 === CARD_ME ? meName : who.name, bigMs, p0 === CARD_ME ? 'me' : 'foe');
    }
    stRef.current = next;
    const evs = next.events || [];
    // 控えていた攻撃の動きを、守りが決まった手で流す。当たり・守りの動きと数字は、攻撃の動きが届くころまで遅らせる(lead)
    const held = pendingAtk.current;
    // ★流すのは当たりが決まった手(hit)だけ。守りのカードを出した手(guard)では流さない。守りは何枚でも重ねられ、
    //   出すたびに流すと「攻撃 → よける → もう一度よける」と二重に見えていた(2026-10-31 社長「まだ攻撃→防御(回避)の流れで二重描写がある」)
    const deferred = held && held.turn === next.turn && evs.some((e) => e.t === 'hit') ? held : null;
    if (deferred) { pendingAtk.current = null; playMotion(deferred.id, { ...deferred.mv, key: `${deferred.mv.key}-go` }, cardMotionMs(deferred.mv.kind) + 80); }
    if (held && held.turn !== next.turn) pendingAtk.current = null;
    const lead = deferred ? refreshCardLead(deferred.mv.kind) : 0;
    const later = (fn, atLeast = 0) => { const ms = Math.max(lead, atLeast); if (ms > 0) motionTimers.current.push(setTimeout(fn, ms)); else fn(); };
    // 新しい見た目: 技が当たるまで、受けた子のライフと姿を前のまま見せる(当たる前に、もう灰色の0になっていた。2026-12-22 総点検)
    const heldMons = {};
    if (lead > 0 && homeRefreshOn()) evs.forEach((e) => { if (e.t === 'hit' || e.t === 'ko' || e.t === 'heal') heldMons[`${e.p}-${e.m}`] = st.players[e.p].mons[e.m]; });
    const holdKey = Object.keys(heldMons).length ? `hold-${next.log.length}-${Date.now()}` : null;
    const dropHold = () => { if (holdKey) setHoldMons((cur) => (cur && cur.key === holdKey ? null : cur)); }; // 数字を出すのと同じ1回の描き直しで戻す
    setHoldMons(holdKey ? { key: holdKey, mons: heldMons } : null);
    // 技や守りが出ても、吹き出しは消さない(読む前に流れた。2026-10-27 社長)。時間と順番は showBubble が決める
    const hits = evs.filter((e) => e.t === 'hit' || e.t === 'heal').map((e, i) => ({ ...e, key: `${next.log.length}-${i}-${Date.now()}`, heal: e.t === 'heal' ? e.n : 0, dmg: e.t === 'hit' ? e.dmg : 0 }));
    // 音(新しい見た目の時だけ): 出した札(大きく見せた時は、見せ始めにもう鳴らした)・引く・当たり
    if (homeRefreshOn()) {
      const put = evs.find((e) => e.t === 'use' || e.t === 'guard');
      if (put && !(shown && put.p === CARD_ME)) refreshCardSe(put.p === CARD_ME ? 'play' : 'foe');
      if (next.turn !== st.turn && next.winner === null) refreshCardSe('draw', { at: 420, db: next.active === CARD_ME ? -3 : -6 });
      if (hits.length) refreshCardHitSe(db, hits, { at: lead, last: next.winner !== null && evs.some((e) => e.t === 'ko' && e.p !== next.winner), ...(deferred ? { no: deferred.no, kind: deferred.mv.kind, cut: !!deferred.mv.cut } : {}) });
    }
    if (holdKey && !hits.length) later(dropHold);
    if (hits.length) later(() => {
      dropHold();
      if (settings.damageNum !== 'OFF') setFx(hits); // ダメージの数字(オプション)。出さなくても音とライフは今までどおり
      motionTimers.current.push(setTimeout(() => setFx((cur) => cur.filter((f) => !hits.some((h) => h.key === f.key))), hits.some((h) => cardHitResultOf(h) && cardHitResultOf(h).kind !== 'none') ? 1600 : 1000)); // 「防御！ 5 → 2」は読めるように長く
      if (homeRefreshOn()) { /* 当たりの音は、上で時刻をそろえて鳴らした */ } else if (hits.some((h) => h.dmg >= 3)) Audio_.fgSe.crit(); else if (hits.some((h) => h.dmg > 0)) Audio_.fgSe.attack(); else if (hits.some((h) => h.heal)) Audio_.fgSe.heal(); else Audio_.fgSe.guard();
    }); else if (!homeRefreshOn() && evs.some((e) => e.t === 'use')) Audio_.fgSe.card();
    // 倒れた子がいたら、まんなかに赤い帯「◯◯ ダウン！ / 残り◯体」(1秒ほど・タップで消える)。決着した時は勝ち負けの演出に任せる。練習試合はドラの窓と重ねない
    const kos = evs.filter((e) => e.t === 'ko');
    if (kos.length && next.winner === null && !tutorial) later(() => {
      refreshCardSe('down', { at: 90, db: -7, max: 6 });
      const p0 = kos[0].p;
      const key = `down-${next.log.length}-${Date.now()}`;
      setDownBand({ key, p: p0, names: kos.filter((e) => e.p === p0).map((e) => next.players[p0].mons[e.m].name), left: next.players[p0].mons.filter((x) => !x.ko).length });
      motionTimers.current.push(setTimeout(() => setDownBand((cur) => (cur && cur.key === key ? null : cur)), Math.max(700, Math.round(1100 * pace))));
    }, homeRefreshOn() && deferred && deferred.mv.cut ? CARD_CUTIN_MS : 0); // 大技の帯と重ねない(帯が消えてから)
    // 技の動き: 攻撃した子が狙った子へ向かって動く(位置は画面で測る。全員に当たる技は相手の真ん中へ)
    const centerOf = (id) => { const el = document.querySelector(`[data-card-art="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    // 技の動き(オプション): ふつう … 全部 / 短め … 攻める側の動きを省く / 出さない … 動きを出さない。
    // ★動きの完了は待たない(マルチで相手の手が続けて届いても、届いた順にそのまま当てる。ブレイブくんとの決め)
    const motionOn = settings.motion !== 'OFF';
    evs.filter((e) => e.t === 'use' && e.mon >= 0 && settings.motion === 'FULL').forEach((e, n) => {
      const mon = next.players[e.p].mons[e.mon];
      const kind = cardMotionKindOf(db, e.cards[0], mon);
      if (!kind) return;
      const from = centerOf(`${e.p}-${e.mon}`);
      // 相手を狙わない特殊技(自分や味方にかけるもの)は、その場で光る
      const c0 = cardOf(db, e.cards[0]);
      const inPlace = !!c0 && c0.kind === 'spe' && (!e.target || e.target.p === e.p);
      const to = inPlace ? from : e.target ? centerOf(`${e.target.p}-${e.target.m}`) : centerOf(`${1 - e.p}-1`);
      if (!from || !to) return;
      const key = `${next.log.length}-${n}-${Date.now()}`;
      const mv = { type: 'attack', kind, dx: Math.round(to.x - from.x), dy: Math.round(to.y - from.y), key,
        ...(settings.cutin !== 'OFF' && cardMotionIsBig(c0) ? { cut: { no: e.cards[0], mon: mon.name } } : null) };
      // 相手の守りの番に入る技は、ここでは動かさずに控える(守りが決まった手で流す)
      if (!inPlace && next.pending && next.pending.attacker === e.p && next.pending.mon === e.mon) { pendingAtk.current = { id: `${e.p}-${e.mon}`, mv, turn: next.turn, no: e.cards[0] }; return; }
      if (homeRefreshOn()) refreshCardHitSe(db, [], { kind, at: refreshCardLead(kind) }); // 相手を狙わない技の、溜めの音
      playMotion(`${e.p}-${e.mon}`, mv, cardMotionMs(kind) + 80);
    });
    // ブリーダーのカード: モンスターは動かさず、まんなかの端に使った側の助手・ブリーダーの顔を出す(設計書 5-4)
    const breederUse = motionOn && evs.find((e) => e.t === 'use' && cardIsBreederCard(db, e.cards[0]));
    if (breederUse) {
      const key = `b${next.log.length}-${Date.now()}`;
      setBreederFx({ p: breederUse.p, key });
      motionTimers.current.push(setTimeout(() => setBreederFx((cur) => (cur && cur.key === key ? null : cur)), 1700));
    }
    // はね返した: 防いだ子から攻撃した子へ光線(少し遅らせて、盾のあとに出す)
    const back = motionOn && evs.find((e) => e.t === 'hit' && e.reflect);
    const shield = back && evs.find((e) => e.t === 'hit' && !e.reflect && e.guarded);
    if (back && shield) later(() => {
      const a = centerOf(`${shield.p}-${shield.m}`); const b = centerOf(`${back.p}-${back.m}`);
      if (a && b) {
        const key = `r${next.log.length}-${Date.now()}`;
        const beam = { key, x: a.x, y: a.y, len: Math.round(Math.hypot(b.x - a.x, b.y - a.y)), deg: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
        motionTimers.current.push(setTimeout(() => setBeams((cur) => [...cur, beam]), 260));
        motionTimers.current.push(setTimeout(() => setBeams((cur) => cur.filter((x) => x.key !== key)), 1100));
      }
    });
    // 受ける・よける・防ぐ
    // ★守りのカードを出した手と、当たりが決まる手は別のことがある。よけ方(ジャンプ)・盾の数字は、守りのカードを出したときの控えから引く
    evs.filter((e) => e.t === 'guard').forEach((e) => { const c = cardOf(db, e.card); lastGuard.current[`${e.p}-${e.mon}`] = { jump: cardDodgeIsJump(c), label: c && c.kind !== 'dge' ? cardGuardLabel(c) : '', at: Date.now() }; });
    evs.filter((e) => e.t === 'hit').forEach((e, n) => {
      // 防御のカードで受けた当たりは、ダメージが残っても盾の動きにする(守りのカードを出した手では動かさなくなったので、ここで1回だけ見せる)
      let type = e.evaded && !e.dmg ? 'dodge' : e.guarded ? 'guard' : e.dmg > 0 ? 'hit' : (e.evaded ? 'dodge' : null);
      const g = lastGuard.current[`${e.p}-${e.m}`];
      const recent = g && Date.now() - g.at < 20000;
      if (type === 'dodge' && recent && g.jump) type = 'jump';
      const hk = `h${next.log.length}-${n}-${Date.now()}`;
      if (type && motionOn) later(() => playMotion(`${e.p}-${e.m}`, { type, label: type === 'guard' && recent ? g.label : '', key: hk }, type === 'jump' ? 920 : 720));
    });
    // 守りのカードを出した手(guard)では動かさない。よける・防ぐの動きは、当たりが決まった手(上の hit)で1回だけ出す
    //   (跳んでよける・盾の数字は、上の lastGuard の控えから引く)。前はここでも流していて、同じ子が2回よけて見えていた
    const use = evs.find((e) => e.t === 'use');
    if (use) {
      const key = `${next.log.length}-${Date.now()}`;
      const ul = cardUseWho(db, next, use.p, use.mon, use.cards[0]); // 書き方は記録と同じ(82 の cardUseText)
      setAction({ key, cards: use.cards, who: ul.by ? `${ul.who}(${ul.by}で)` : ul.who, side: use.p === CARD_ME ? 'me' : 'foe' });
      // 相手の技の札は、次の技か番の替わり目まで残す(すぐ消えて効果が分からなかった。2026-10-27 社長・案A)。自分の技は2.2秒
      if (use.p === CARD_ME) motionTimers.current.push(setTimeout(() => setAction((cur) => (cur && cur.key === key ? null : cur)), 2200));
    }
    else if (!homeRefreshOn() && evs.some((e) => e.t === 'guard')) Audio_.fgSe.guard();
    if (tutorial && cardTutorialDone(tutStage.id, st, next)) setTutI((i) => i + 1);
    const scene = tutorial ? null : cardLineSceneOf(db, st, next, CARD_CPU);
    // 逆転(リードの向きが変わった)は、AIに伝える場面だけを替える(決まった台詞はいまの場面のまま)
    const flip = tutorial ? null : cardTalkComebackScene(st, next, CARD_CPU);
    [0, 1].forEach((p) => { if (cardTalkLead(next, p) < 0) talk.current.behind[p] = true; });
    setSt(next); setSel(null); setPicks([]); setHint('');
    // 決着した手では、場面の台詞(「あと1体」など)を出さない。勝ち負けの演出と結果の台詞に任せる(勝ったのに「あと1体」と出た。2026-10-27 ソランドくん)
    if (scene && next.winner === null) say(scene, { scene: flip || scene, next });
    return true;
  };

  // 「⏩ 結果へ」: いまの場から、2人とも戦術カードの打ち方で最後まで一瞬で打つ(95 の cardShareAutoFinish)。打った手は見返し用の記録にも残す
  const skipToEnd = () => {
    const cur = stRef.current || st;
    if (!autoPolicy || typeof cardShareAutoFinish !== 'function' || cur.winner !== null || skippedRef.current) return;
    const r = cardShareAutoFinish(db, cur, [autoPolicy, policy]);
    if (onActLog) r.acts.forEach(([by, act]) => onActLog(by, act));
    skippedRef.current = true; refreshCardSeStop();
    setSel(null); setPicks([]); setBigCard(null);
    stRef.current = r.st;
    setSt(r.st);
  };
  // オートの番(自分の側)。相手役と同じく、選んだデッキの戦術カードで決める。詳しい画面・捨て札・投了の確かめを見ているあいだは待つ
  useEffect(() => {
    if (!autoGame || !autoOn || !autoPolicy || st.winner !== null || paused) return undefined;
    if (cardDeciderOf(st) !== CARD_ME) return undefined;
    const wait = Math.round((st.pending ? 700 : st.phase === 'guts' ? 500 : 750) * pace);
    const t = setTimeout(() => {
      setSel(null); setPicks([]);
      const act = cardAiChooseAction(db, st, autoPolicy);
      if (!act || !step(act)) step(st.pending ? { type: 'pass' } : st.phase === 'main' ? { type: 'endAttacks' } : { type: 'guts', hand: [] });
    }, wait);
    return () => { clearTimeout(t); };
  }, [st, autoOn, paused, autoSpeed]);

  // コンピューターの番(守りの番・始める前・捨てる番も)。詳しい画面や捨て札を見ているあいだは待つ
  useEffect(() => {
    if (st.winner !== null || paused || game.demo || pvp || replay) return undefined;
    if (tutorial && !cardTutorialCpu(db, tutStage.id, st)) return undefined;
    if (cardDeciderOf(st) !== CARD_CPU) return undefined;
    const wait = Math.round((st.pending ? 950 : st.phase === 'guts' ? 600 : 900) * pace); // 守りの番は、技の動きを見せ切ってから
    const t = setTimeout(() => {
      if (typeof cardTacticTakeWhy === 'function') cardTacticTakeWhy(); // 前の残りを空にする
      const act = tutorial ? cardTutorialCpu(db, tutStage.id, st) : cardAiChooseAction(db, st, policy);
      if (!act) return; // 練習試合のみゅあは、段が来るまで待つ
      // どの戦術カードの行で決めたか(相手のデッキに戦術カードがあるときだけ。打ち方は変わらない)
      const why = !tutorial && typeof cardTacticTakeWhy === 'function' ? cardTacticTakeWhy() : null;
      if (why) {
        const c = cardTacticOf(why.c), a = cardTacticOf(why.a);
        const m = why.mi !== null && why.mi !== undefined ? st.players[CARD_CPU].mons[why.mi] : null;
        const by = m ? m.name : 'ブリーダー';
        const line = `${!c || why.c === 'any' ? '' : `${c.line || c.name} → `}${a ? a.line || a.name : ''}`; // 一文(2026-10-31 案A)
        if (line) { setTacGlow({ key: `${st.turn}-${st.log.length}`, by, line }); setTacLog((cur) => [...cur, { turn: st.turn, text: `${who.name}の${by}: 「${line}」で動いた` }].slice(-80)); }
      }
      const go = () => { if (!step(act)) step(st.pending ? { type: 'pass' } : st.phase === 'main' ? { type: 'endAttacks' } : { type: 'guts', hand: [] }); };
      // 案B: 技・守り・ブリーダー・全体カード・おいのりは、効果の前にまんなかに大きく見せる(練習試合では出さない)。消えたら(タップでも)当てる
      const shown = !tutorial && bigMs > 0 ? cardsOfAct(st, CARD_CPU, act) : [];
      if (!shown.length) { go(); return; }
      showBigCard(shown, who.name, bigMs, 'foe', go);
    }, wait);
    return () => { clearTimeout(t); };
  }, [st, paused, tutI]);

  // 案A: 番が替わったら、まんなかに「◯◯のターン」の帯を少し出す(「はやい」ほど短い)
  // 案C: 自分の番になったら、ひとつ前のターン(相手の番)に起きたことをまとめて出す(練習試合・見本では出さない)
  const turnSeen = useRef(null);
  // 帯を消す・まとめを出すタイマー。番の始めから0.8秒のうちに場面が変わる(すぐ「攻撃終わり → ガッツへ」を押すなど)と、
  //   下の effect の後片付けでタイマーが消え、同じ番なので作り直されず、見えない帯が残って最初のタップを吸っていた(横の画面では手札の上。2026-12-09 ソランドくんの点検)。
  //   タイマーは次の番が来たとき・画面を閉じたときだけ止める
  const turnTimers = useRef([]);
  useEffect(() => () => { turnTimers.current.forEach(clearTimeout); }, []);
  useEffect(() => {
    // 見返しでは出さない。上の帯と下の帯が「いま見せている手を打ったときの番」を出しているので、
    // 「この手のあとに始まる番」の帯がまんなかに出ると食い違って見えた(2026-10-27 ナガメくんの見回り)
    if (replay) return undefined;
    if (st.phase === 'setup' || st.winner !== null || st.turn < 1) return undefined;
    const id = `${st.turn}-${st.active}`;
    if (turnSeen.current === id) return undefined;
    turnSeen.current = id;
    const key = `turn-${id}-${Date.now()}`;
    const meNow = st.active === CARD_ME;
    setTurnBanner({ key, me: meNow, name: meNow ? meName : who.name });
    if (!replay && !watch && !game.demo) refreshCardSe(meNow ? 'turn' : 'foeturn', { old: () => { if (meNow && Audio_.fgSe.card) Audio_.fgSe.card(); } }); // 自分の番が来た音(今ある「カード」の短い音。改良の案 A)
    // 前の番の技の帯が、番の帯のうしろに残って重なっていた。自分の番が始まるときの相手の技の札は、番の帯が消えたあとも
    //   自分が何か操作するまで残す(2026-10-27 社長・案A「相手がカードを使ったときにカードがすぐ消えて効果がわからない」)
    setAction((cur) => (meNow && cur && cur.side === 'foe' ? cur : null));
    actionMissed.current = null; // 吹き出しで隠れた技の札も、次の番へは持ち越さない
    // 番の知らせは0.8秒ほど(「はやい」ほど短い。タップでも消える)。2026-10-26 ソラシドさん「どっちのターンか分かりにくい」
    const bannerMs = Math.max(500, Math.round(800 * pace));
    const t = setTimeout(() => setTurnBanner((cur) => (cur && cur.key === key ? null : cur)), bannerMs);
    // ひとつ前の番のまとめは、番の知らせが消えてから出す(重ねない)
    let t2 = null;
    if (meNow && !tutorial && !game.demo && !replay && !watch) {
      const lines = st.log.filter((l) => l.turn === st.turn - 1 && l.kind !== 'turn').map((l) => cardLogText(l)).slice(-8);
      setTurnSummary(null);
      if (lines.length) t2 = setTimeout(() => setTurnSummary({ key: `sum-${id}`, turn: st.turn - 1, lines }), bannerMs);
    } else setTurnSummary(null);
    turnTimers.current.forEach(clearTimeout);
    turnTimers.current = t2 ? [t, t2] : [t];
    return undefined;
  }, [st.turn, st.active, st.phase]);
  // まとめは、自分が何かしたら(手札を選ぶ・カードを出す)閉じる
  //   手札を運び始めたとき(運んだ先にまとめが重なる)と、しばらくたったときも閉じる
  useEffect(() => { if (turnSummary && (sel || picks.length || drag)) setTurnSummary(null); }, [sel, picks.length, drag]);
  // 相手の技の札も、自分が何か操作したら閉じる(案A)
  useEffect(() => { if (sel || picks.length || drag) setAction((cur) => (cur && cur.side === 'foe' ? null : cur)); }, [sel, picks.length, drag]);
  useEffect(() => {
    if (!turnSummary || sumOpen) return undefined;
    const t = setTimeout(() => setTurnSummary((cur) => (cur && cur.key === turnSummary.key ? null : cur)), Math.max(3500, turnSummary.lines.length * 1200));
    return () => clearTimeout(t);
  }, [turnSummary && turnSummary.key, sumOpen]);

  // マルチ対戦: 届いた相手の手を当てる・相手の捨て札の並びを本物にする・相手の投了や抜けたで終える(91 の CARD_PVP)
  const stRef = useRef(st);
  stRef.current = st;
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!pvpLive) return undefined;
    return CARD_PVP.attach({
      onAct: (msg) => { const next = cardPvpApplyRemote(db, stRef.current, msg); if (next) stepRef.current(null, next); return next; },
      onDiscard: (list) => setSt((cur) => { const n = cardPvpPatchDiscard(db, cur, list); stRef.current = n; return n; }),
      onForceEnd: (outcome) => { if (finished.current) return; finished.current = true; onFinish({ outcome, st: stRef.current }); },
      onChat: (text) => { showBubble({ text, key: `chat-${Date.now()}`, face: 'normal' }); },
    });
  }, []);
  // 観戦: 届いた場を見せる。quiet … 途中から見始めた・まとめて届いたとき(動きを出さずに、その場へ飛ぶ)
  useEffect(() => {
    if (!watch || typeof watch.attach !== 'function') return undefined;
    return watch.attach({
      onState: (next, quiet) => {
        if (!next) return;
        if (quiet) { stRef.current = next; setSt(next); setAction(null); setBigCard(null); setFx([]); setHoldMons(null); return; }
        stepRef.current(null, next);
      },
      onPatch: (next) => { if (next) { stRef.current = next; setSt(next); } }, // 捨て札の並びが本物になっただけ(動きは出さない)
      onEnd: (end) => setWatchEnd(end || null),
      onEyes: (n) => setWatchEyes(Number.isInteger(n) ? n : 0),
    });
  }, []);
  // 無効試合(91 の goVoid): 2台の場が食い違ったら、窓を出して止める
  const [pvpVoid, setPvpVoid] = useState(false);
  useEffect(() => { if (!pvpLive) return undefined; const look = (r) => setPvpVoid(!!r && r.phase === 'void'); look(CARD_PVP.get()); return CARD_PVP.subscribe(look); }, []);
  useCardPvpAuto(db, pvpLive, st, step, paused); // 検査のときだけ自分の番を自動で打つ(91。ふだんは何もしない)
  const pvpClock = useCardPvpClock(pvpLive, st, step); // マルチ対戦の持ち時間(91)。マルチでないときは何もしない
  // 動きの見本(デバッグ): 決まった順に1手ずつ進める
  const demoAt = useRef(0);
  useEffect(() => {
    if (!game.demo || paused) return undefined;
    const t = setTimeout(() => {
      const demoStep = game.demo.steps[demoAt.current];
      if (!demoStep) return;
      demoAt.current += 1;
      const act = cardMotionDemoAction(db, st, demoStep);
      if (act) step(act);
    }, demoAt.current === 0 ? 1400 : 1700);
    return () => clearTimeout(t);
  }, [st, paused]);
  // 自分が守る番になった知らせの音(新しい見た目の時だけ。観戦・見返しでは鳴らさない)
  const defendNow = !!st.pending && st.winner === null && cardDeciderOf(st) === CARD_ME && !replay && !watch && !game.demo;
  useEffect(() => { if (defendNow) refreshCardSe('defturn'); }, [defendNow]);
  // 勝ち負けが決まったら、少し見せてから結果へ。そのあいだ盤の上に「WIN!」「LOSE」を大きく出す(2026-10-26 社長 OK の改良の案 C)。画面をタップすると、すぐ結果へ
  const endNow = useRef(null);
  // 勝ち負けの演出が出ているか。出ているあいだは、吹き出し・カットイン・ダメージの数字・まんなかの記録を消して、演出だけにする(重なって見えた。2026-10-27 ソランドくん)
  const endFx = st.winner !== null && !tutorial && !replay && !watch;
  useEffect(() => {
    if (st.winner === null || finished.current || tutorial || replay || watch) return undefined; // 練習試合は、ドラの締めの台詞のあと「次へ」で終わる
    finished.current = true;
    const go = () => { clearTimeout(t); endNow.current = null; onFinish({ outcome: st.winner === CARD_ME ? 'win' : 'lose', st, comeback: !!talk.current.behind[st.winner] }); };
    const t = setTimeout(go, CARD_RESULT_WAIT_MS[settings.resultWait] || 2200);
    // 出てすぐ(0.6秒)のタップは受けない(とどめのあとに続けて押した指で、勝ちの画面を見ないまま結果へ飛んでいた)
    const at = Date.now();
    endNow.current = () => { if (Date.now() - at >= 600) go(); };
    if (!game.demo) refreshCardSe(st.winner === CARD_ME ? 'win' : 'lose', { scope: 'card-end', db: st.winner === CARD_ME ? -2 : 0, old: () => { if (st.winner === CARD_ME && Audio_.fgSe.victory) Audio_.fgSe.victory(); } });
    return () => { clearTimeout(t); endNow.current = null; };
  }, [st.winner]);

  const me = st.players[CARD_ME];
  // 手札に出す消費ガッツ(2026-11-04 社長 案A「天河天翔の −2 が働いていないように見える」)。
  //   場の全体カード(師匠のまなざし +1・ホリィの声援 −1)と、使う子の割引(天河天翔)を入れた数。使える子が何体かいるときは、いちばん軽くなる子の数。
  //   印刷された数と違うときは色を変える(軽い … 緑 / 重い … 赤)。計算は払うときと同じ 82 の cardActionCost / cardGuardCost
  const handCostOf = (c, i) => {
    if (!c || !Number.isFinite(c.guts)) return null;
    try {
      if (cardIsGuardKind(c.kind)) return cardGuardCost(st, c);
      if (!cardIsAttackKind(c.kind) || cardHasEff(c, 'attach')) return cardFieldCostOf(st, c.guts);
      const users = me.mons.map((m, mi) => (cardUsableBy(c, m) ? mi : -1)).filter((mi) => mi >= 0);
      if (!users.length || c.user === 'breeder') return cardActionCost(db, st, CARD_ME, me.hand, [i]);
      return Math.min(...users.map((mi) => cardActionCost(db, st, CARD_ME, me.hand, [i], mi)));
    } catch (_) { return null; }
  };
  const opp = st.players[CARD_CPU];
  const decider = cardDeciderOf(st);
  const myTurn = !replay && !watch && st.winner === null && decider === CARD_ME;
  // どちらの番か(守りの場面でも、番の持ち主は st.active)。場のふち・上の帯の色に使う
  const turnMe = st.active === CARD_ME;
  // 上の帯の番。見返しでは「いま見せている手を打ったときの場」で数える(下の帯と同じ。1手目は「はじまり」のまま。2026-10-27 カゲあつくんの見直し)
  const headSt = replay && replayAt > 0 ? replay.states[replayAt - 1] : st;
  const headMe = headSt.active === CARD_ME;
  // 見返しでは助手の吹き出しを出さない(まんなかの記録の箱に重なって読めなかった。2026-10-27 カゲあつくんの見直し)
  useEffect(() => { if (replay && bubble) setBubble(null); }, [bubble && bubble.key]);
  const turnLive = st.winner === null && st.phase !== 'setup' && st.turn >= 1;
  const mode = !myTurn ? 'wait'
    : st.pendingPray ? 'pray'
    : st.pendingReveal ? 'reveal'
    : st.pendingChoice ? 'choose'
    : st.pendingDiscard ? 'discard'
    : st.phase === 'setup' ? 'setup'
    : st.pending ? 'guard'
    : st.phase === 'main' ? 'attack'
    : st.phase === 'guts' ? 'guts' : 'wait';
  // 付けても何も変わらない札を付けた手(ガッツ0の札にジョイのサポートなど)は、組み合わせのボタンにも運ぶ先にも出さない
  //   (社長の答え 案A＋B・2026-10-27。決め方は助手と同じ cardAttachUseless。ルールでは出せる手のまま)
  const attackOpts = mode === 'attack' ? cardAttackOptions(db, st).filter((o) => tutAllow(o) && !cardAttachUseless(db, st, o)) : [];
  // おいのりの窓(相手が全体カードを出した瞬間): おいのりを持っていなければ、少しおいて自動で「使わない」
  const prayUse = mode === 'pray' ? cardPrayOptions(db, st).find((o) => o.hand) || null : null;
  const prayKey = mode === 'pray' && !prayUse ? `${st.turn}-${st.log.length}` : '';
  useEffect(() => {
    if (!prayKey) return undefined;
    const t = setTimeout(() => step({ type: 'pray' }), Math.round(500 * pace));
    return () => clearTimeout(t);
  }, [prayKey]);
  // 長期戦の予感(全体カード): ガッツの段でガッツにできる枚数
  const gutsMax = (cardFieldEff(st, 'fieldGutsMax') || {}).n || 99;
  // 見せる段(相手の死神の力): こちらは選ぶことが無いので、少し見せてから自動で進める
  const revealKey = mode === 'reveal' ? `${st.turn}-${st.log.length}` : '';
  useEffect(() => {
    if (!revealKey) return undefined;
    const t = setTimeout(() => step({ type: 'reveal' }), Math.round(900 * pace));
    return () => clearTimeout(t);
  }, [revealKey]);
  // 選ぶ段の候補(捨て札・手札・相手の手札の、何枚目か)
  const choice = mode === 'choose' ? (() => {
    const ch = st.pendingChoice;
    const list = ch.src === 'oppHand' ? st.players[CARD_CPU].hand : ch.src === 'hand' ? me.hand : me.discard;
    const title = { toHand: '手札に加えるカードを選ぶ', toDeckBottom: '山札の1番下へ戻すカードを選ぶ', toDeckShuffleDraw: '山札に戻すカードを選ぶ', discardDraw2: '捨てるカードを選ぶ', oppDiscard: '相手に捨てさせるカードを選ぶ' }[ch.then] || 'カードを選ぶ';
    return { title, from: (cardOf(db, ch.card) || {}).name || '', items: ch.cands.map((i) => ({ i, no: list[i], c: cardOf(db, list[i]) })) };
  })() : null;
  const guardOpts = mode === 'guard' ? cardGuardOptions(db, st).filter(tutAllow) : [];
  // 守れるカードが1枚も無いときは、自動で「守らない」にする(オプションの「自動パス」。練習試合と見本では使わない)
  //   守れない理由の一言(data-card-guard-why)を少し見せてから進む
  const autoPassKey = mode === 'guard' && settings.autoPass && !tutorial && !game.demo && !guardOpts.length && st.pending && !st.pending.evaded ? `${st.turn}-${JSON.stringify(st.pending.attack || st.pending)}` : '';
  useEffect(() => {
    if (!autoPassKey) return undefined;
    const t = setTimeout(() => step({ type: 'pass' }), Math.round(1100 * pace));
    return () => clearTimeout(t);
  }, [autoPassKey]);

  // 選んだカードから、残りの選び方(使う子・組み合わせ・狙う相手)を絞る
  // 組み合わせは自分で選ぶ(2026-10-29 社長「自動で選択されるのなんとかして。自分で選ぶから、何かを選んだら候補として見えるように」・見本4枚「この形で」):
  //   押した1枚(sel.hand)と、自分で足した札(sel.add)だけが組に入る。いっしょに出せる札は「候補」で光るだけで、勝手には上がらない。
  //   候補を押すと足す・もう1回押すと外す。押した札と足した札でちょうど出せる形になったら「使う」が押せる。組が1つしかなくても自動では選ばない
  const pickSet = sel && mode === 'attack' ? [sel.hand, ...(sel.add || [])] : [];
  const pickKey = JSON.stringify(pickSet.slice().sort((a, b) => a - b));
  const sameSet = (o) => JSON.stringify(o.hand.slice().sort((a, b) => a - b)) === pickKey;
  const selOpts = sel && mode === 'attack' ? attackOpts.filter((o) => pickSet.every((i) => o.hand.includes(i))) : [];
  const selMons = [...new Set(selOpts.map((o) => (o.mon === undefined ? -1 : o.mon)))];
  const monChosen = sel && (sel.mon !== undefined && selMons.includes(sel.mon) ? sel.mon : selMons.length === 1 ? selMons[0] : undefined);
  const byMon = monChosen === undefined ? [] : selOpts.filter((o) => (o.mon === undefined ? -1 : o.mon) === monChosen);
  const pickCands = sel && mode === 'attack' ? [...new Set((monChosen === undefined ? selOpts : byMon).flatMap((o) => o.hand))].filter((i) => !pickSet.includes(i)) : [];
  const setChosen = sel && monChosen !== undefined && byMon.some(sameSet) ? pickKey : null;
  const setPending = !!(sel && monChosen !== undefined && !setChosen); // まだ出せる形になっていない(候補を足す)
  const finalOpts = setChosen ? byMon.filter(sameSet) : [];
  const needTarget = finalOpts.some((o) => o.target);

  // ---- 技を使う前・ターン終了の確かめ(オプション。既定は確かめない) ----
  // ★マルチ対戦では、窓を出しているあいだも持ち時間は止まらない。場が変わったら(時間切れの自動の手・相手の手が届いた・自分の手)窓は閉じる。
  //   閉じずに古い「はい」が残ると、時間切れのあとに古い手を送って2台の場がずれる(ブレイブくんとの決め)。押したときにも、その手がまだ出せるかを確かめ直す
  const [confirm, setConfirm] = useState(null); // { kind: 'use' | 'end', act, label }
  // 影縛り(名指しの要る札)を付けた手は、名指しする守りの札を先に選ぶ。場が変わったら閉じる(確かめの窓と同じ)
  const [bindAsk, setBindAsk] = useState(null); // 名指しを待っている手
  const [splitAsk, setSplitAsk] = useState(null); // ショットガン: 割り振りの候補(手の並び)
  const [tossAsk, setTossAsk] = useState(null); // カード投げ: { base: 狙いまで決めた手, picks: 捨てる手札の番号 }
  // 守りの札を押したら、使う前に「受けるダメージ 5→2」を真ん中に出して、もう1回押して決める(2026-10-29 社長・案C)。
  //   マルチは持ち時間が止まらないので、場が変わったら閉じる(古い「これで守る」を送らない。確かめの窓と同じ)
  const [guardAsk, setGuardAsk] = useState(null); // { act, name, before, after, guts, who }
  useEffect(() => { setConfirm(null); setBindAsk(null); setSplitAsk(null); setTossAsk(null); setGuardAsk(null); }, [st]);
  // 選んでいた札と候補も、場が変わったら外す(マルチで相手の手・時間切れの手が届いたとき。捨て札の並びが本物になっただけのときは外さない)
  const selFieldKey = `${st.turn}|${st.phase}|${st.log.length}|${!!st.pending}|${me.hand.join(',')}`;
  const selFieldRef = useRef(selFieldKey);
  useEffect(() => { if (selFieldRef.current !== selFieldKey) { selFieldRef.current = selFieldKey; setSel(null); setHint(''); } }, [selFieldKey]);
  // 名指しをやめたら、選んでいた手札も外す(残っていると、次に押したとき選び外しになって分かりにくい)
  const bindCancel = () => { setBindAsk(null); setSel(null); setHint(''); };
  const askUse = (o, tossDone) => {
    if (o && Array.isArray(o.toss) && !tossDone) { setTossAsk({ base: o, picks: [] }); return; } // カード投げ: 先に捨てる手札を選ぶ
    if (o && Array.isArray(o.hand) && !o.bind && o.hand.some((i) => cardHasEff(cardOf(db, me.hand[i]), 'attachBind'))) { setBindAsk(o); return; }
    if (!confirmOn('confirmUse')) { step(o); return; }
    const c = cardOf(db, me.hand[o.hand[0]]);
    const tm = o.target ? st.players[o.target.p].mons[o.target.m] : null;
    setConfirm({ kind: 'use', act: o, label: `「${c ? c.name : ''}」を${tm ? `${tm.name}に` : ''}使いますか？` });
  };
  // 「攻撃終わり」を2回続けてさわったとき、2回目が同じ場所の「ガッツにしないでターン終了」に当たって、ガッツを置けずに終わっていた(2026-12-22 総点検167番)
  const gutsAtRef = useRef(0);
  const askEnd = (act) => {
    if (!(act.hand && act.hand.length) && Date.now() - gutsAtRef.current < CARD_GUTS_TAP_GUARD_MS) return; // 札を選んでいれば押し間違いではない
    if (!confirmOn('confirmEnd')) { step(act); return; }
    setConfirm({ kind: 'end', act, label: act.hand && act.hand.length ? `${act.hand.length}枚をガッツにして、ターンを終わりますか？` : 'ガッツにしないで、ターンを終わりますか？' });
  };
  // 予告の数は、その守りを当てた後の場をルールで作って、82 の cardGuardPreview で数える(AI の見積もりと同じ計算)
  const askGuard = (o) => {
    if (tutorial) { step(o); return; } // 練習試合は手順どおり、押したらすぐ守る
    const nx = cardApplyAction(db, st, o);
    if (!nx) return;
    const c = cardOf(db, me.hand[o.hand]);
    const pv = nx.pending ? cardGuardPreview(db, nx) : null;
    const who = o.to !== undefined ? `狙いが${me.mons[o.to].name}に移る` : pv && pv.after === null && o.mon !== undefined ? `${me.mons[o.mon].name}が受ける` : '';
    Audio_.fgSe.tap();
    setGuardAsk({ act: o, name: c ? c.name : '', before: pv ? pv.before : null, after: pv ? pv.after : null, guts: nx.players[CARD_ME].guts.length, who });
  };
  const guardYes = () => {
    const ga = guardAsk;
    setGuardAsk(null);
    if (!ga || cardDeciderOf(st) !== CARD_ME || !st.pending) return;
    if (!cardGuardOptions(db, st).some((o) => JSON.stringify(o) === JSON.stringify(ga.act))) return;
    step(ga.act);
  };
  const confirmYes = () => {
    const cf = confirm;
    setConfirm(null);
    if (!cf) return;
    if (cf.kind === 'use') { const { bind: _bind, ...bare } = cf.act; if (!cardAttackOptions(db, st).some((o) => JSON.stringify(o) === JSON.stringify(bare))) return; }
    if (cf.kind === 'end' && (st.phase !== 'guts' || cardDeciderOf(st) !== CARD_ME || st.pending)) return;
    step(cf.act);
  };
  // ガッツにするカードのおすすめ(オプション): 自分のガッツの番になったら、思考(いちばん強い段・迷いなし)が選ぶカードを先に選んでおく。選び直せる
  const gutsAdvisor = useMemo(() => cardAiPolicy('kyuko', 'master', { noTactics: true }), []);
  const gutsPickKey = settings.gutsPick === 'ON' && mode === 'guts' && myTurn && !tutorial && !game.demo ? `${st.turn}` : '';
  useEffect(() => {
    if (!gutsPickKey) return;
    try { const a = cardAiChooseGuts(db, st, gutsAdvisor); if (a && Array.isArray(a.hand) && a.hand.length) setPicks(a.hand.filter((i) => i >= 0 && i < me.hand.length)); } catch (_) { /* おすすめが出せなくても、自分で選べばよい */ }
  }, [gutsPickKey]);
  // 手札の並べ方(オプション): 見た目の順だけを変える。選ぶ・運ぶ・送る手は、いつも st の手札の番号(i)のまま(マルチで相手に別のカードが出ないように)
  const handOrder = (() => {
    const idx = me.hand.map((_, i) => i);
    if (settings.handSort !== 'KIND') return idx;
    const rank = (i) => { const c = cardOf(db, me.hand[i]); return c ? (c.user === 'breeder' ? 9 : (CARD_KIND_ORDER[c.kind] ?? 8)) : 10; };
    return idx.sort((a, b) => rank(a) - rank(b) || a - b);
  })();
  const handLarge = settings.handText === 'LARGE' && !tiny;
  // 手札の小さい段は縦の画面だけ(横画面は右の列の幅に余裕がある。2026-10-27 ソランドくん「手札のカードも小さい」)
  const handTiny = tiny && !wide; // 手札の字を大きく(狭い画面では、ふつうのまま)
  // 手札に7字以上の名前が1枚でもあれば、名前の欄を2行ぶんの高さでそろえる(CardNameFit の tall)
  const handLongName = me.hand.some((no) => { const c = cardOf(db, no); return [...String(c ? c.name : no)].length >= 7; });
  const tapHand = (i) => {
    const noUse = (mode === 'guard' && !guardOpts.some((o) => o.hand === i)) || (mode === 'attack' && !attackOpts.some((o) => o.hand.includes(i)));
    refreshCardSe(noUse ? 'cant' : 'pick', { old: Audio_.fgSe.tap });
    if (tutorial && myTurn && (!cardTutorialHandOk(tutStage.id, st, i) || tutStage.next || tutQ.length > 1)) { tutWrongSay(); return; }
    if (mode === 'guts' || mode === 'setup' || mode === 'discard') {
      const max = mode === 'setup' ? CARD_BATTLE_SETUP_GUTS_MAX : mode === 'discard' ? st.pendingDiscard.n : gutsMax;
      setPicks((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : cur.length >= max ? cur : [...cur, i]));
      return;
    }
    if (mode === 'guard') {
      const os = guardOpts.filter((o) => o.hand === i);
      if (!os.length) { setHint('このカードでは守れません'); return; }
      // 隠れる(移す先 to がある守り)は、移す先の味方を選ぶ
      const picks2 = [...new Set(os.map((o) => (o.to !== undefined ? `t${o.to}` : `m${o.mon}`)))];
      if (picks2.length === 1) { askGuard(os[0]); return; }
      setSel({ hand: i }); setHint(os.some((o) => o.to !== undefined) ? '目標を移す味方をタップ' : 'かばうモンスターをタップ');
      return;
    }
    if (mode !== 'attack') return;
    if (sel && sel.hand === i) { setSel(null); setHint(''); return; } // 押した札をもう1回 → 全部外す
    if (sel && (sel.add || []).includes(i)) { setSel({ ...sel, add: sel.add.filter((x) => x !== i) }); setHint(''); return; } // 足した札をもう1回 → 外す
    if (sel && pickCands.includes(i)) { setSel({ ...sel, add: [...(sel.add || []), i] }); setHint(''); return; } // 候補を押す → 足す
    const os = attackOpts.filter((o) => o.hand.includes(i));
    const c = cardOf(db, me.hand[i]);
    if (!os.length) {
      setHint(attackWhyShort(i) || '');
      setSel(null);
      return;
    }
    setSel({ hand: i });
    setHint('');
  };
  // 攻撃の番に使えない札の理由を短い言葉で(守りの番の cardGuardWhyShort とそろえる。2026-10-29 社長「『この子は〜』みたいな書き方はおかしい」)。
  //   #4234 で入れ、あとの変更で消えていたのを戻す(2026-10-30 ソランドくん)
  const attackWhyShort = (i) => {
    const c = cardOf(db, me.hand[i]);
    if (!c || attackOpts.some((o) => o.hand.includes(i))) return null;
    if (!c.ready) return '準備中';
    if (cardIsGuardKind(c.kind)) return '守りに使う';
    if (c.user !== 'any' && c.user !== 'breeder' && !me.mons.some((m) => !m.ko && cardUsableBy(c, m))) return cardUserLabel(db, c);
    // 払う数は、水牢・天河天翔・全体カードなどを入れた「いま払う数」(使える子のうちいちばん少ない数)で見る(2026-11-11 ウンディーネ)
    const users = c.user === 'breeder' ? [] : me.mons.map((m, mi) => (!m.ko && cardUsableBy(c, m) ? mi : -1)).filter((mi) => mi >= 0);
    const need = users.length ? Math.min(...users.map((mi) => cardActionCost(db, st, CARD_ME, me.hand, [i], mi))) : cardActionCost(db, st, CARD_ME, me.hand, [i]);
    if (need > me.guts.length) return `ガッツ不足(あと${need - me.guts.length})`;
    if (cardHasEff(c, 'attach')) return '付ける技がない';
    if (cardHasEff(c, 'requires')) return '組むカードなし';
    return '今は使えない';
  };
  const tapMon = (p, m) => {
    if (mode === 'guard' && sel) {
      const o = guardOpts.find((x) => x.hand === sel.hand && p === CARD_ME && (x.to !== undefined ? x.to === m : x.mon === m));
      if (o) askGuard(o);
      return;
    }
    if (mode !== 'attack' || !sel) return;
    if (monChosen === undefined) {
      if (p === CARD_ME && selMons.includes(m)) { Audio_.fgSe.tap(); setSel({ ...sel, mon: m }); }
      return;
    }
    const o = finalOpts.find((x) => x.target && x.target.p === p && x.target.m === m);
    if (o) askUse(o);
  };
  const markOf = (p, m) => {
    if (drag && drag.active) return dropOver === `${p}-${m}` ? 'drop' : null; // 運んでいるあいだは、置ける所の上だけ光らせる
    if (mode === 'attack' && sel) {
      if (monChosen === undefined) return p === CARD_ME && selMons.includes(m) ? 'user' : null;
      if (p === CARD_ME && m === monChosen) return 'acting';
      if (finalOpts.some((o) => o.target && o.target.p === p && o.target.m === m)) return 'target';
    }
    if (mode === 'guard' && sel && p === CARD_ME && guardOpts.some((o) => o.hand === sel.hand && (o.to !== undefined ? o.to === m : o.mon === m))) return 'user';
    if (st.pending) {
      const t = st.pending.targets[st.pending.ti];
      if (t && t.p === p && t.m === m) return 'target';
      if (st.pending.attacker === p && st.pending.mon === m) return 'acting';
    }
    return null;
  };
  const handUsable = (i) => {
    if (mode === 'attack') return attackOpts.some((o) => o.hand.includes(i));
    if (mode === 'guard') return guardOpts.some((o) => o.hand === i);
    return mode === 'guts' || mode === 'setup' || mode === 'discard';
  };

  // ---- 手札を指で運ぶ(社長 台帳 #3473「モンバトみたいに長押しで持ってく」)。手本はモンヒロバトル(60-app.jsx の dragState)----
  // 指が CARD_DRAG_THRESHOLD 動いたら運ぶ。動かさずに長押ししたときだけ詳しい画面。動かさずに離したらタップ(いままでどおり)
  //   技 … 狙う相手のモンスターへ / ガッツにする(と始める前のガッツ)… ガッツの置き場へ / 守り … 狙われた自分のモンスターへ
  // 運んでいるカードは body 直下の箱に1枚だけ出し、位置は直接動かす(手札の欄の中で動かすと iPhone でずれて2枚に見えた・60-app.jsx の注意)
  const dropTargetsOf = (i) => {
    const out = {};
    if (mode === 'attack') {
      // 選んでいる組(押した札＋自分で足した札)が出せる形で、この札が入っていれば、運んだときもその組だけで出す。
      //   選んでいないときは、運んだ札1枚だけで出せる出し方だけ(付ける札・組の札は勝手に付けない。タップとそろえる。2026-10-29 社長「この形で」)。
      //   1枚では出せない札は置き先を作らない(運ぶと、その札を選んだ形になって候補が光る。onUp)
      const chosen = sel && setChosen && pickSet.includes(i) ? finalOpts : null;
      const os = chosen || attackOpts.filter((o) => o.hand.length === 1 && o.hand[0] === i);
      os.forEach((o) => {
        const keys = o.target ? [`${o.target.p}-${o.target.m}`] : [...opp.mons.map((x, m) => (x.ko ? null : `${CARD_CPU}-${m}`)).filter(Boolean), ...(o.mon >= 0 ? [`${CARD_ME}-${o.mon}`] : [])];
        keys.forEach((k) => { if (!out[k]) out[k] = o; });
      });
    }
    // 隠れる(移す先 to がある守り)は、移す先の味方が置き先(タップで移す先を選ぶのとそろえる。前は狙われた子へ置くと、移す先を選べなかった。2026-10-27 総点検)
    if (mode === 'guard') guardOpts.filter((o) => o.hand === i).forEach((o) => { out[`${CARD_ME}-${o.to !== undefined ? o.to : o.mon}`] = o; });
    if ((mode === 'guts' || mode === 'setup') && !picks.includes(i)) {
      const max = mode === 'setup' ? CARD_BATTLE_SETUP_GUTS_MAX : gutsMax;
      if (picks.length < max && (!tutorial || cardTutorialHandOk(tutStage.id, st, i))) out.guts = 'pick';
    }
    return out;
  };
  const dropKeyAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    if (el.closest('[data-card-guts-drop]')) return 'guts';
    const mon = el.closest('[data-card-mon]');
    return mon ? mon.getAttribute('data-card-mon') : null;
  };
  // 手札を2回続けてタップ(CARD_DOUBLE_TAP_MS の内)したら、詳しい画面(社長 2026-10-26)。
  //   1回目は待たずにすぐ動かし(守りの番も)、同じ札の2回目が来たら1回目の前の選び方へ戻して詳しい画面。別の札ならふつうの次のタップ
  const handTap = useRef({ last: null });
  const tapHandOrDouble = (i, no) => {
    const h = handTap.current;
    const now = Date.now();
    if (h.last && h.last.i === i && h.last.no === no && now - h.last.at < CARD_DOUBLE_TAP_MS) {
      const before = h.last.before;
      h.last = null;
      if (before) { setSel(before.sel); setPicks(before.picks); setHint(before.hint); }
      setDetail(no);
      return;
    }
    h.last = { i, no, at: now, before: { sel, picks, hint } };
    tapHand(i);
  };
  // 運んで出した手でも、タップと同じく「選ぶ」段を飛ばさない(2026-10-27 総点検。前は最初の候補のまま出ていた)
  //   使う子が2体以上 … 使う子を選ぶ案内 / ショットガンの割り振り・合体の2体 … 選ぶ画面 / 変形 … 空中・地上のボタン(その札を選んだ形にする)
  const dropUse = (t) => {
    const monKey = (o) => (o.mon === undefined ? -1 : o.mon);
    // 使える子が2体以上いる札を、使う子を選ばずに運んだら、出さずにその札を選んだ形で止める(社長の答え・ソランド判断 案B。思った子と違う子で出ないように)
    const users = [...new Set(attackOpts.filter((o) => o.hand[0] === t.hand[0]).map(monKey))];
    if (users.length > 1 && !(sel && t.hand.includes(sel.hand) && monChosen !== undefined)) { setSel({ hand: t.hand[0] }); setHint('使うモンスターをタップしてください'); return; }
    const same = attackOpts.filter((o) => JSON.stringify(o.hand) === JSON.stringify(t.hand) && monKey(o) === monKey(t));
    if (t.split || t.fuse) { setSplitAsk(same.filter((o) => o.split || o.fuse)); return; }
    // 羽化: 取りかえる先が2つ以上なら選ぶ画面へ(1つならそのまま)
    if (t.emerge && same.filter((o) => o.emerge).length > 1) { setSplitAsk(same.filter((o) => o.emerge)); return; }
    if (t.form) { setSel({ hand: t.hand[0], mon: monKey(t), add: t.hand.slice(1) }); setHint('空中か地上かを選んでください'); return; }
    askUse(t);
  };
  const handDown = (e, i, no) => {
    if (e.button !== undefined && e.button !== 0) return;
    // 手札を運ぶ操作を使わない(オプション)ときは、置ける所を作らない(タップと長押しだけ)
    const d = { i, no, sx: e.clientX, sy: e.clientY, active: false, long: false, targets: myTurn && settings.drag !== 'OFF' ? dropTargetsOf(i) : {} };
    dragRef.current = d;
    clearTimeout(d.timer);
    d.timer = setTimeout(() => { if (!d.active) { d.long = true; setDetail(no); } }, pressMs);
    const onMove = (ev) => {
      const moved = Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy);
      if (!d.active && moved >= CARD_DRAG_THRESHOLD && !d.long && Object.keys(d.targets).length) {
        d.active = true;
        clearTimeout(d.timer);
        setDrag({ i, no, x: ev.clientX, y: ev.clientY, active: true });
      }
      if (!d.active) { if (moved >= CARD_DRAG_THRESHOLD) clearTimeout(d.timer); return; }
      if (ghostRef.current) { ghostRef.current.style.left = `${ev.clientX}px`; ghostRef.current.style.top = `${ev.clientY}px`; }
      const k = dropKeyAt(ev.clientX, ev.clientY);
      const over = k && d.targets[k] ? k : null;
      if (over !== d.over) { d.over = over; setDropOver(over); }
      if (ev.cancelable) ev.preventDefault();
    };
    const onUp = (ev) => {
      clearTimeout(d.timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragRef.current = null;
      if (d.active) {
        const k = ev.type === 'pointercancel' ? null : dropKeyAt(ev.clientX, ev.clientY);
        const t = k ? d.targets[k] : null;
        setDrag(null); setDropOver(null);
        if (t === 'pick') { Audio_.fgSe.tap(); setPicks((cur) => (cur.includes(i) ? cur : [...cur, i])); }
        else if (t && mode === 'attack') dropUse(t);
        else if (t) step(t);
        return;
      }
      if (d.long || ev.type === 'pointercancel') return;
      if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < CARD_DRAG_THRESHOLD) tapHandOrDouble(i, no);
      // 1枚では出せない札(組の札・付ける札)を運ぼうとしたときは、その札だけを選んだ形にする(候補が光る。勝手には出さない)
      else if (mode === 'attack' && myTurn && !Object.keys(d.targets).length && attackOpts.some((o) => o.hand.includes(i)) && !(sel && pickSet.includes(i))) tapHand(i);
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // まんなかの「いま起きたこと」(新しい2行)。守りの番は、何が来ているかを出す
  const pd = st.pending;
  const pendingText = pd ? (() => {
    const t = pd.targets[pd.ti];
    const tm = t ? st.players[t.p].mons[t.m] : null;
    return `${cardUseText(db, st, pd.attacker, pd.mon, [pd.main])}が${tm ? tm.name : ''}に！(ダメージ${pd.base * pd.mult})`;
  })() : null;
  // 守りの番の「受けるダメージ 前 → 後」(自分が守るときも相手が守るときも。82 の cardGuardPreview。2026-10-27 社長・案A)
  const guardPv = pd ? cardGuardPreview(db, st) : null;
  const guardUsed = !!(guardPv && guardPv.cards.length);
  const guardTagOf = (p, m) => {
    if (!guardUsed) return '';
    const t = pd.targets[pd.ti];
    return t && t.p === p && t.m === m ? guardPv.cards.map((no) => cardGuardShort(cardOf(db, no))).join('・') : '';
  };
  // 守りの番に受けている攻撃カード(練習試合は出さない)。守りを決めるまで、まんなかに大きめに残す(2026-10-31 社長
  //   「カードを相手が使ったときにカードがすぐ流れて効果がわからない」「そのまま場に残るとかして効果見て防御回避とか決めたい」)。
  //   前は自分が守る番だけだった。観戦・マルチの相手が守る番も、同じ形で出す。効果の文が空のカードは、ダメージから作った一文(cardPlainEffectText)
  const guardAtk = pd && !tutorial ? cardOf(db, pd.main) : null;
  const guardAtkText = guardAtk ? (guardAtk.text || cardPlainEffectText(guardAtk)) : '';
  // 組み合わせ(キックの2枚・同時に使う札・技に付ける札など)で1手に使ったカードを全部(主のカードが先頭)。
  //   2026-10-31 社長「組み合わせ系も見れるようになってる?」: 前は主の1枚だけだった。それぞれ押すと詳しい画面
  const guardAtkAll = guardAtk ? [pd.main, ...((Array.isArray(pd.used) ? pd.used : []).filter((no, i, a) => no !== pd.main || a.indexOf(no) !== i))].map((no) => cardOf(db, no)).filter(Boolean) : [];
  // 文に出すほかのカードは、主と同じカード・同じカードどうしを1つにまとめる(キック2枚なら文は1回・「×2」で数を出す)
  const guardAtkSame = guardAtk ? guardAtkAll.filter((c) => c.no === guardAtk.no).length : 0;
  const guardAtkMore = guardAtkAll.slice(1).filter((c, i, a) => c.no !== (guardAtk && guardAtk.no) && a.findIndex((x) => x.no === c.no) === i);
  // 守りの判断が要らない相手の手(特殊・全体など)は、使ったカードの効果の一文を、次の手まで実況の下に残す
  const liveFoeCard = !pd && action && action.side === 'foe' && Array.isArray(action.cards) ? cardOf(db, action.cards[0]) : null;
  const liveFoeText = liveFoeCard ? (liveFoeCard.text || cardPlainEffectText(liveFoeCard)) : '';
  const logLines = st.log.filter((l) => l.kind !== 'turn').slice(-3);
  // まんなかの1行の実況: いちばん新しい1つ(番の替わり目・始めの「先攻・後攻」は除く。2026-10-29 まんなか案A)
  //   技の行(use)のすぐあとに当たりの行(hit)が続くときは「ゴーレムの「でこぴん」→ ナーガに5ダメージ」と1行にまとめる(だれの何の技かが抜けないように)
  const liveLine = (() => {
    const L = st.log.filter((l) => l.kind !== 'turn' && !/が先攻、.*が後攻$/.test(String(l.text || '')));
    const last = L[L.length - 1];
    if (!last || last.kind !== 'hit') return last || null;
    let k = L.length - 1;
    while (k > 0 && L[k - 1].kind === 'hit') k -= 1;
    const use = L[k - 1];
    if (!use || use.kind !== 'use') return last;
    const hits = L.slice(k).slice(-3).map(cardLogText);
    return { kind: 'hit', text: `${cardLogText(use)} → ${hits.join('・')}`, cards: use.cards };
  })();
  const liveCards = liveLine && Array.isArray(liveLine.cards) ? liveLine.cards.slice(0, 3) : [];
  // まんなかに入り切らないときの詰め方(2026-10-25 社長の実機「コメントが切れてる」。iPhone の字は行が高く、上下が切れた)。
  //   0 … ふつう / 1 … 記録は新しい1行だけ / 2 … 技の帯の絵を省く / 3 … 技の帯を隠す。吹き出しと記録の最後の1行は必ず残す。
  //   中身が変わるたびに 0 から測り直す(描く前に測るので、ちらつかない)
  const stageRef = useRef(null);
  const [stageFit, setStageFit] = useState(0);
  // 盤全体に入り切らないときの詰め方(2026-10-26 統括部長「下のボタンが、たまに下が少し切れる」。320×568 でホームバーの余白があると、
  //   下の帯が盤の外へ 8〜24px 出ていた)。いちばん下の帯の下のはしが盤の外なら、1段ずつ詰める。
  //   0 … ふつう / 1 … まんなかの最小の高さを 64→40px / 2 … 手札のカードを少し小さく・上の持ち上げ分を詰める。段や画面の大きさが変わったら 0 から測り直す
  //   リプレイは相手の手札の列と再生の帯のぶん高いので、さらに 3 … 手札の字を省く / 4 … 手札をもう少し小さく まで詰める(2026-10-27 社長の実機で下の操作が切れた)
  const [boardFit, setBoardFit] = useState(0);
  const [boardFitKey, setBoardFitKey] = useState(0);
  useEffect(() => { const on = () => setBoardFitKey((k) => k + 1); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  // 吹き出しをまんなかの流れの中に置くとき(上に重ねない)= 顔の大きいカットイン。入り切らなければ stageFit が詰める。
  //   隠れているあいだ(守りを選ぶ・番の帯・ダウンの帯・大写し・決着)は場所を取らない(844×390 の守りで、見えないカットインが記録を押し出した)
  const cutHides = !!(cutIn && homeRefreshOn()); // 大技の帯の後ろに、説明や台詞の字を透けさせない(新しい見た目)
  const bubbleHidden = !!(bigCard || turnBanner || downBand || guarding || endFx || cutHides);
  const bubbleInFlow = !!(bubble && !replay && bubble.cut && !bubbleHidden);
  // 練習試合の小さい縦の画面: みゅあが話しているあいだは、ドラの説明の窓(前の段の文のまま)をしまい、台詞を最後まで折り返して出す(重なって読めなかった。2026-12-26 点検)
  const tutBubbleFull = !!(tutorial && tiny && !wide && bubble && !bubble.cut);
  const bubbleWide = bubbleOpen || tutBubbleFull;
  // 小さい縦の画面と横の画面では、上に重ねたふつうの吹き出しが技の札を隠す(320×568 は上半分・844×390 は丸ごと。2026-10-27 フキダシくん)。
  //   吹き出しが出ているあいだは技の札を出さない(何の技かは記録の1行に出ている。台詞が消えれば札が出る)
  // 1行の吹き出しの札がまんなかの上にあるあいだは、実況を下へ寄せて重ならないようにする(320 で実況の上の行が隠れた)
  const bubbleChip = !!(bubble && !bubble.cut && !replay && !bubbleHidden);
  const bubbleOverAction = false; // 吹き出しは1行の札になり、実況と重ならない(2026-10-29 まんなか案A)
  // 吹き出しで隠れたまま消えた技の札は、吹き出しが消えたあと1.2秒だけ出し直す(横の画面では台詞の間がほとんど無く、
  //   相手の技の1行が一度も見えなかった。2026-10-27 フキダシくんの測り直し・ソランドくん「相手が何をしたか分かるのは大事」)。
  //   番の帯・ダウンの帯・守りを選ぶ間・決着のときは出し直さない。次の技が来たら、そちらに替わる
  //   ダウンの帯(手前)の後ろで札が読めなかったときも同じ(倒した技が分からなかった。フキダシくん)
  const actionHidden = bubbleOverAction || !!downBand || cutHides;
  useEffect(() => { if (action && actionHidden) actionMissed.current = action; else if (action) actionMissed.current = null; }, [action && action.key, actionHidden]);
  useEffect(() => {
    if (actionHidden || action || !actionMissed.current) return;
    const miss = actionMissed.current; actionMissed.current = null;
    if (turnBanner || guarding || endFx || bigCard) return;
    const key = `${miss.key}-again`;
    setAction({ ...miss, key });
    const again = setTimeout(() => setAction((cur) => (cur && cur.key === key ? null : cur)), 1200);
    motionTimers.current.push(again);
  }, [actionHidden]);
  // 場の子を描く時だけの場。当たるまで前の姿の子を差し替える(操作・計算は st のまま)
  const fieldSt = holdMons ? { ...st, players: st.players.map((pl, p) => ({ ...pl, mons: pl.mons.map((x, m) => holdMons.mons[`${p}-${m}`] || x) })) } : st;
  const stageKey = `${bubble ? bubble.key : ''}|${action ? action.key : ''}|${st.log.length}|${pendingText || ''}|${tutorial ? 1 : 0}`;
  React.useLayoutEffect(() => { setStageFit(0); }, [stageKey]);
  React.useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || stageFit >= 3) return;
    if (el.scrollHeight > el.clientHeight + 1) setStageFit((f) => Math.min(3, f + 1));
  });
  // 横と縦が切りかわったときも測り直す(はじめは縦の並びで測って詰めたまま、横の並びで手札が小さく残っていた)
  React.useLayoutEffect(() => { setBoardFit(0); }, [mode, boardFitKey, wide]);
  // リプレイは場が止まっていて描き直しが起きないので、カードの絵が読み込まれて高さが増えたら測り直す(読み込みの前に測ると「入り切る」と出ていた)
  const [, setBoardFitTick] = useState(0);
  useEffect(() => {
    const b = boardRef.current;
    if (!(replay || watch) || !b) return undefined;   // 観戦も、縦の短い端末で下が切れやすいので同じに測り直す(2026-10-27 部長)
    const on = (e) => { if (e.target && e.target.tagName === 'IMG') setBoardFitTick((t) => t + 1); };
    b.addEventListener('load', on, true);
    return () => b.removeEventListener('load', on, true);
  }, [!!replay, !!watch]);
  // 画面の高さや下の余白が変わると、盤の高さは「大きさが変わった」の知らせより1コマ遅れて縮む。先に測って「入り切る」と出たままになり、
  //   次の描き直しまで(番の帯が消えるまでの約0.6秒)「攻撃終わり」のボタンが切れていた。盤の大きさが変わって、はみ出した時だけ測り直す(2026-12-23)
  useEffect(() => {
    const b = boardRef.current;
    if (!homeRefreshOn() || !b || typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(() => {
      const f = b.querySelector('[data-card-footer]'); if (f && f.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 0.5) setBoardFitTick((n) => n + 1);
    });
    ro.observe(b); return () => ro.disconnect();
  }, []);
  React.useLayoutEffect(() => {
    const b = boardRef.current;
    const f = b && b.querySelector('[data-card-footer]');
    const fitMax = replay || watch ? 4 : 2;
    if (!f || boardFit >= fitMax) return;
    if (f.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 0.5) setBoardFit((x) => Math.min(fitMax, x + 1));
  });

  // リプレイの相手の手札(表)。縦の画面で入り切らないときは小さくする(boardFit 2 から)
  const replayFoeHand = replay ? (
    <div data-card-replay-foe-hand className={`flex shrink-0 items-center justify-center gap-1 px-2 ${wide ? 'mb-auto pt-2' : 'pb-0.5'}`}>
      {wide && <span className="shrink-0 text-[11px] font-bold text-slate-300">相手の手札</span>}
      {st.players[CARD_CPU].hand.map((no, i) => { const c = cardOf(db, no); return (
        <button key={`${no}-${i}`} type="button" data-card-replay-foe-card={i} onClick={() => c && setDetail(no)} className={`${wide ? 'w-[34px]' : tiny || boardFit >= 2 ? 'w-[26px]' : 'w-[38px]'} shrink-0`}>
          <img src={c ? CARD_IMG(c.img) : CARD_BACK_IMG()} alt={c ? c.name : ''} draggable={false} className="w-full rounded-[3px] shadow-[0_0_0_1px_rgba(255,255,255,.35)]"/>
        </button>
      ); })}
    </div>
  ) : null;
  const strip = (p) => {
    const pl = st.players[p];
    return (
      <div className={`flex items-center whitespace-nowrap font-bold ${tiny ? 'gap-1 text-[10px]' : 'gap-1.5 text-[11px]'}`}>
        {p === CARD_CPU && !replay && <span data-card-hand-of={p} className="flex">{pl.hand.map((_, i) => <img key={i} src={CARD_BACK_IMG()} alt="" className="-ml-1 h-[18px] w-[13px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,.35)] first:ml-0"/>)}</span>}
        <span data-card-deck-of={p} className={`rounded-md border border-white/20 bg-white/10 ${tiny ? 'px-1' : 'px-1.5'} py-0.5`}>山札 {pl.deck.length}</span>
        <span data-card-guts-of={p} {...(p === CARD_ME ? { 'data-card-guts-drop': true } : {})} className={`flex items-center gap-0.5 rounded-md border ${tiny ? 'px-1' : 'px-1.5'} py-0.5 text-amber-100 ${p === CARD_ME && dropOver === 'guts' ? 'border-emerald-300 bg-emerald-400/30 ring-4 ring-emerald-300' : 'border-amber-300/40 bg-amber-500/10'}`}>ガッツ {pl.guts.length}</span>
        <button type="button" onClick={() => setDiscard({ tab: p })} className={`rounded-md border border-white/20 bg-white/10 ${tiny ? 'px-1' : 'px-1.5'} py-0.5`}>捨て札 {pl.discard.length}</button>
      </div>
    );
  };

  // 練習試合で、いま教えている所(光らせる手札・押せるボタン)。ほかのボタンは押せない(暗くする)
  const tutFocus = (() => {
    if (!tutorial) return { hand: [], button: null };
    if (tutStage.next || tutQ.length > 1 || (tutQ[0] && tutQ[0][0] === 'M') || !myTurn) return { hand: [], button: null };
    const okAct = (act) => cardTutorialAllow(db, tutStage.id, st, act);
    const hand = me.hand.map((_, i) => i).filter((i) => cardTutorialHandOk(tutStage.id, st, i) && !picks.includes(i));
    if (mode === 'attack') {
      if (okAct({ type: 'endAttacks' })) return { hand: [], button: 'end' };
      return { hand: sel ? [] : hand.filter((i) => attackOpts.some((o) => o.hand.includes(i))), button: null };
    }
    if (mode === 'guts') {
      if (tutStage.id === 'guts') return { hand: picks.length >= CARD_TUTORIAL_GUTS_MIN ? [] : hand, button: picks.length >= CARD_TUTORIAL_GUTS_MIN ? 'turn' : null };
      return { hand: [], button: 'turn' };
    }
    if (mode === 'guard') return st.pending && st.pending.evaded ? { hand: [], button: 'pass' } : { hand: hand.filter((i) => guardOpts.some((o) => o.hand === i)), button: null };
    return { hand: [], button: null };
  })();
  const tutBtn = (key) => (tutorial ? (tutFocus.button === key ? ' animate-pulse ring-4 ring-emerald-300' : '') : '');
  const tutOff = (key) => tutorial && tutFocus.button !== key;
  // リプレイ: 1手ごとの場へ差し替える(選びかけ・大写し・技の帯は消す)
  const replaySeek = (n) => {
    if (!replay) return;
    const k = Math.max(0, Math.min(replay.states.length - 1, n));
    setReplayAt(k); setSel(null); setPicks([]); setBigCard(null); setAction(null); setTurnSummary(null);
    setSt(replay.states[k]);
  };
  const footer = (() => {
    // min-w-0: 字が長くてもボタンが広がらず、CardFitLabel が字を小さくして1行に収める
    const btn = 'mh-button min-h-[44px] min-w-0 flex-1 rounded-xl text-[14px] font-black active:scale-[.98] disabled:opacity-40';
    // 観戦: 押す所は「観戦をやめる」だけ。いまだれが何を考えているかを名前で出す
    if (watch) {
      const over = st.winner !== null || !!watchEnd;
      const nm = (p) => (p === CARD_ME ? meName : who.name);
      const say = over ? '' : decider === st.active ? `${nm(decider)}のターン…` : `${nm(decider)}が守りを考えています…`;
      return (<>
        {say && <div data-card-watch-say className="flex min-w-0 flex-1 items-center justify-center truncate text-[13px] font-bold text-slate-300">{say}</div>}
        <button type="button" data-card-watch-leave className={`${btn} ${over ? 'mh-button-primary' : 'border border-white/20 bg-slate-800'}`} onClick={() => onFinish({ outcome: 'watchExit', st })}><CardFitLabel>{over ? '観戦の一覧へ戻る' : '観戦をやめる'}</CardFitLabel></button>
      </>);
    }
    // 勝ち負けの演出が出ているあいだは、下の字を出さない(演出の「タップで次へ」と重なった。2026-10-27 ソランドくん)。高さは残す
    if (st.winner !== null && !tutorial) return <div className="flex-1 text-center text-[15px] font-black text-amber-200">{endFx ? '\u00a0' : st.winner === CARD_ME ? '勝ち！' : '負け…'}</div>;
    if (tutorial && (st.winner !== null || tutStage.next)) return <div className="flex-1 text-center text-[13px] font-bold text-slate-300">ドラの説明を読んで「次へ」</div>;
    // 自分の番に相手が守りを選んでいるあいだは「◯◯の番」と言わない(上のヘッダーと食い違っていた。案A)
    if (mode === 'wait') return <div className="flex-1 text-center text-[13px] font-bold text-slate-300">{st.active === CARD_ME ? `${who.name}が守りを考えています…` : `${who.name}のターン…`}</div>;
    if (mode === 'setup') return <button type="button" className={`${btn} mh-button-primary`} onClick={() => step({ type: 'setupGuts', hand: picks })}><CardFitLabel>{picks.length ? `${picks.length}枚をガッツにして始める` : 'ガッツにしないで始める'}</CardFitLabel></button>;
    if (mode === 'reveal') return <div className="flex-1 text-center text-[13px] font-bold text-slate-300">相手に手札を見せています…</div>;
    if (mode === 'pray') return <div className="flex-1 text-center text-[13px] font-bold text-amber-200">{prayUse ? 'おいのりを使うか選んでください' : '相手が全体カードを出しました'}</div>;
    if (mode === 'choose') return <div className="flex-1 text-center text-[13px] font-bold text-amber-200">カードを1枚選んでください</div>;
    if (mode === 'discard') return <button type="button" disabled={picks.length !== st.pendingDiscard.n} className={`${btn} mh-button-danger`} onClick={() => step({ type: 'discard', hand: picks })}><CardFitLabel>{`${st.pendingDiscard.n}枚選んで捨てる`}</CardFitLabel></button>;
    if (mode === 'guard') return <button type="button" disabled={tutOff('pass')} className={`${btn} border border-white/20 bg-slate-800${tutBtn('pass')}`} onClick={() => step({ type: 'pass' })}><CardFitLabel>{tutorial && st.pending && st.pending.evaded ? 'これで守る' : guardUsed ? (guardPv.after !== null ? `これで受ける(${guardPv.after}ダメージ)` : 'これで受ける') : guardPv && guardPv.before !== null && !tutorial ? <span data-card-pass-dmg className="block leading-tight">守らない<span className="block text-[11px] font-bold text-rose-200">{guardPv.by !== null && guardPv.by !== undefined && pd && pd.targets[pd.ti] ? `${st.players[pd.targets[pd.ti].p].mons[guardPv.by].name}が${guardPv.before}ダメージを受ける` : `${guardPv.before}ダメージを受ける`}</span></span> : '守らない'}</CardFitLabel></button>;
    // ガッツの段から攻撃に戻る(出せるときだけ。灼熱の地でダメージが出た番などは cardCanBackToAttack が false。社長の答え 2026-10-27)
    //   練習試合(手順どおりに進める)と見返しでは出さない
    if (mode === 'guts') return (<>
      {myTurn && !tutorial && !replay && cardCanBackToAttack(st) && <button type="button" data-card-back-attack className={`${btn.replace('flex-1', 'flex-none px-2.5')} border border-violet-300/60 bg-violet-900`} onClick={() => step({ type: 'backToAttack' })}>← 攻撃に戻る</button>}
      <button type="button" disabled={tutOff('turn')} className={`${btn} bg-gradient-to-b from-orange-400 to-orange-600${tutBtn('turn')}`} onClick={() => askEnd({ type: 'guts', hand: picks })}><CardFitLabel>{picks.length ? `${picks.length}枚をガッツにしてターン終了` : 'ガッツにしないでターン終了'}</CardFitLabel></button>
    </>);
    const useBtn = sel && monChosen !== undefined && finalOpts.length && !needTarget;
    // 「使う」に、払うガッツとダメージを添える(使った後の場をルールで作って数える。守りの予告と同じ cardApplyAction。数は変えない)
    const usePv = useBtn ? (() => {
      try {
        const nx = cardApplyAction(db, st, finalOpts[0]);
        if (!nx) return null;
        const pdn = nx.pending && nx.pending.attacker === CARD_ME ? nx.pending : null;
        return { guts: Math.max(0, me.guts.length - nx.players[CARD_ME].guts.length), dmg: pdn ? pdn.base * pdn.mult : null, all: !!(pdn && pdn.targets.length > 1) };
      } catch (_) { return null; }
    })() : null;
    const useLabel = usePv ? `使う(${usePv.dmg !== null ? `${usePv.all ? '全体に' : ''}ダメージ${usePv.dmg}・` : ''}ガッツ${usePv.guts})` : '使う';
    return (<>
      {/* ショットガン: 割り振りを選ぶ窓 / 変形・トランスフォーム: 空中か地上かを選んで使う */}
      {useBtn && (finalOpts.some((o) => o.split || o.fuse) || finalOpts.filter((o) => o.emerge).length > 1) ? <button type="button" data-card-split-open className={`${btn} mh-button-primary`} onClick={() => setSplitAsk(finalOpts)}><CardFitLabel>{finalOpts.some((o) => o.fuse) ? '合体の組を選ぶ' : finalOpts.some((o) => o.emerge) ? '羽化する先を選ぶ' : '割り振りを選ぶ'}</CardFitLabel></button>
        : useBtn && finalOpts.some((o) => o.form) ? ['air', 'ground'].map((f) => { const o = finalOpts.find((x) => x.form === f); return o ? <button key={f} type="button" data-card-form={f} className={`${btn} mh-button-primary`} onClick={() => askUse(o)}><CardFitLabel>{f === 'air' ? '空中にして使う' : '地上にして使う'}</CardFitLabel></button> : null; })
        : useBtn ? <button type="button" className={`${btn} mh-button-primary`} onClick={() => askUse(finalOpts[0])}><CardFitLabel>{useLabel}</CardFitLabel></button>
        // まだ出せる形になっていない(候補を足す前)は、押せない「使う」を見せる(見本1。そろったら押せるようになる)
        : setPending ? <button type="button" data-card-use-wait disabled className={`${btn} mh-button-primary`}><CardFitLabel>使う</CardFitLabel></button> : null}
      <button type="button" disabled={tutOff('end')} className={`${btn} border border-violet-300/60 bg-violet-900${tutBtn('end')}`} onClick={() => { gutsAtRef.current = Date.now(); step({ type: 'endAttacks' }); }}><CardFitLabel>攻撃終わり → ガッツへ</CardFitLabel></button>
    </>);
  })();
  // 黄色の案内は1行に収まる短い文に(長くて2行になり、手札を押し下げていた。2026-10-26 改良の案 E・カゲあつくん 8)。運ぶ操作の話はヘルプへ
  const guide = tutorial && (tutStage.next || tutQ.length > 1) ? '' : mode === 'attack' ? (sel ? (monChosen === undefined ? '使うモンスターをタップ' : setPending ? '光っているカードを押して足してね' : needTarget ? '狙う相手をタップ' : pickCands.length ? '「使う」か、光っているカードを足す' : '「使う」をタップ') : attackOpts.length ? '技をタップ → 相手をタップ' : '使える技がありません →「攻撃終わり」でガッツへ')
    : mode === 'guard' ? (guardOpts.length ? '明るいカードで守れます' : '使える回避・防御はありません')
    : mode === 'guts' ? (gutsMax < 99 ? `ガッツにするカードをタップ(長期戦の予感: ${gutsMax}枚まで)` : 'ガッツにするカードをタップ(何枚でも)')
    : mode === 'setup' ? '後攻: 始める前に2枚までガッツにできます'
    : mode === 'discard' ? `捨てるカードを${st.pendingDiscard ? st.pendingDiscard.n : 0}枚タップ` : '';

  // 練習試合: ドラの説明の窓(縦の画面は自分のモンスターの列の上・横の画面は右の列。下の return で置く)
  const tutorBox = tutorial && tutSay ? (() => {
          const dra = ASSISTANTS.find((a) => a.id === 'dra');
          const head = tutQ[0];
          const showNext = tutStage.next ? (!head || head[0] === 'D') : (head && head[0] === 'D' && tutQ.length > 1);
          const onNext = () => {
            Audio_.fgSe.tap();
            setHint('');
            if (tutQ.length > 1) { setTutQ((q) => q.slice(1)); return; }
            if (tutStage.onNext === 'finish') { finished.current = true; onFinish({ outcome: 'tutorialDone', st }); return; }
            if (tutStage.onNext) setSt((cur) => cardTutorialMutate(db, cur, tutStage.onNext));
            setTutI((i) => i + 1);
          };
          // 縦の画面: 自分のモンスターの列の上に重ねて出す(場所を取らない。下のボタンが画面の外へ押し出されていた・2026-10-26 社長の実機)。
          //   窓の文字の上は指の操作を下(自分のモンスター)へ通し、「次へ」だけ押せる。横の画面は右の列に今までどおり並べる
          //   重なりは 45(技を出す子の動き 40 より上・ダメージの数字 50 と大きいカード 55 より下)
          return (
            <div className={wide ? 'contents' : 'pointer-events-none relative z-[45] h-0 shrink-0'}>
            <div data-card-tutor={tutStage.id} className={`${wide ? 'relative mb-1 shrink-0' : 'absolute inset-x-0 bottom-1'} z-[45] mx-2 flex items-start gap-2 rounded-2xl border-2 border-emerald-300/80 bg-slate-950/95 px-2 py-1.5 shadow-lg`}>
              {dra && <img src={assistantFaceImage(dra, 'happy')} alt="ドラ" className="h-[36px] w-[36px] shrink-0 rounded-lg object-cover object-top"/>}
              <div className="min-w-0 flex-1 text-[12px] font-bold leading-snug text-emerald-50" style={JA_WRAP_STYLE}><b className="mr-1 text-[11px] text-emerald-300">ドラ</b>{jaWrap(CARD_TUTORIAL_LINES[tutSay === 'D10' && st.pending && st.pending.evaded ? 'D10b' : tutSay])}{hint && <span data-card-tutor-hint className="mt-0.5 block text-[11px] text-amber-200">{jaWrap(hint)}</span>}</div>
              {showNext && <button type="button" data-card-tutor-next onClick={onNext} className="pointer-events-auto shrink-0 self-center animate-pulse rounded-xl bg-emerald-400 px-3 py-2 text-[13px] font-black text-slate-950 ring-4 ring-emerald-300/70 active:scale-95">次へ</button>}
            </div>
            </div>
          );
  })() : null;
  return (
    <div ref={boardRef} data-mh-screen data-card-battle data-rg-phase={homeRefreshOn() ? (myTurn && mode === 'guard' ? 'guard' : !turnLive ? 'setup' : turnMe ? 'me' : 'foe') : undefined} data-card-mode={mode} data-card-wide={wide ? 'true' : undefined} className="relative isolate flex h-full min-h-0 flex-1 flex-col overflow-hidden text-white" style={{ background: 'radial-gradient(ellipse at 50% 45%,#3b2a6b 0%,#1b1438 55%,#0d0a1f 100%)' }}>
      {homeRefreshOn() && <RefreshCardBoardScene wide={wide}/>}
      {/* 全体カードが場にあるあいだの背景(盤のいちばん後ろ。別の全体カードが出たら変わり、無くなったら元の紫に戻る) */}
      {st.field && cardOf(db, st.field.no) && (
        <span key={st.field.no} aria-hidden="true" data-card-field-bg={st.field.no} className="mh-card-field-bg pointer-events-none absolute inset-0 -z-10"
          style={CARD_FIELD_BG[st.field.no] ? { background: CARD_FIELD_BG[st.field.no] } : { inset: '-30px', backgroundImage: `url(${CARD_IMG(cardOf(db, st.field.no).img)})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(10px) saturate(1.2) brightness(.4)' }}/>
      )}
      {homeRefreshOn() && <div className="rg-scene-tint" aria-hidden="true"/>}
      {/* 上の帯(2026-10-29 社長・案B): 左「記録」「💬」/ まんなかに番の札ひとつ(ターン・だれの番・マルチの持ち時間・電波)/ 右に観戦の数と、右端に「投了」。
          1段・高さ固定で、どの番でも盤が動かない。電波が途切れたときも段を増やさず、番の札が橙になる。難易度は助手の名前の下にあるので帯には出さない */}
      {/* オートの帯: 縦は見出しの下に1列、横は見出しの列の中(盤面の高さを削らない) */}
      <div data-card-head className={`relative flex ${compact ? 'h-[36px]' : 'h-[44px]'} shrink-0 items-center gap-1.5 bg-black/35 px-2`}>
        {!tutorial && <button type="button" data-card-log-open onClick={() => setLogSheet(true)} className="shrink-0 rounded-lg border border-white/20 px-2 py-1 text-[12px] font-black text-slate-200" aria-label="ターンの記録を見る">記録</button>}
        {/* 💬 コメント(定型と自由文・ログ。2026-10-30 社長「マルチと観戦で自由文のコメントも」。91 の CardChatButton) */}
        {(pvpLive || watch) && <span className="shrink-0"><CardChatButton mode={watch ? 'watch' : 'pvp'}/></span>}
        {(pvpLive || watch) && <CardChatFlow mode={watch ? 'watch' : 'pvp'}/>}
        {watch ? <span data-card-watch-badge className={`shrink-0 whitespace-nowrap rounded-md border border-violet-300/60 bg-violet-500/20 px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black text-violet-100`}>観戦{watchEyes ? ` 👀${watchEyes}` : ''}</span>
          : tourReplay ? <span data-card-replay-badge={tourReplay.deck ? 'deck' : 'tour'} className={`shrink-0 whitespace-nowrap rounded-md border border-amber-300/70 bg-amber-500/25 px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black text-amber-100`}>{tourReplay.badge || '大会'}</span>
          : replay ? <span data-card-replay-badge className={`shrink-0 whitespace-nowrap rounded-md border border-sky-300/60 bg-sky-500/20 px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black text-sky-100`}>リプレイ</span>
          : tutorial ? <span data-card-level-badge="tutorial" className={`shrink-0 whitespace-nowrap rounded-md border px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black tracking-wide ${CARD_LEVEL_TONE.tutorial || CARD_LEVEL_TONE.easy}`}>練習</span> : null}
        {(() => {
          const sig = pvpLive && (pvpClock.offline || pvpClock.foeQuietSec > 0);
          // 上の帯は「ターン3 あなたの攻撃」(「ターン3 あなたのターン」と重ならないように。2026-10-30 社長)
          const nameOf = (nm, fallback) => (String(nm || '').length <= 6 ? `${nm}の攻撃` : fallback);
          const turnTxt = headSt.phase === 'setup' && replay ? 'はじまり' : headMe ? nameOf(meName, 'あなたの攻撃') : nameOf(who.name, '相手の攻撃');
          const low = pvpLive && pvpClock.mine && pvpClock.left <= 10;
          const tone = sig ? 'bg-amber-700/90 text-amber-100' : low ? 'bg-rose-500 text-white' : headMe ? 'bg-amber-300 text-slate-950' : 'bg-slate-500/25 text-slate-200';
          return (
            <span data-card-head-turn data-card-head-turn-me={headMe ? '1' : undefined} data-card-pvp-clock={pvpLive && !sig ? (pvpClock.mine ? 'mine' : 'foe') : undefined} data-card-pvp-signal={sig ? '' : undefined}
              className={`mx-auto min-w-0 max-w-[440px] flex-1 truncate whitespace-nowrap rounded-full px-2 py-1 text-center ${sig ? 'text-[11px]' : tiny ? 'text-[12px]' : 'text-[13px]'} font-black leading-tight tabular-nums ${tone}`}>
              {sig ? (pvpClock.offline ? '電波切れ・つなぎ直し中' : `相手が電波切れ(あと${pvpClock.foeQuietSec}秒)`) : <>
                {!(headSt.phase === 'setup' && replay) && !(pvpLive && (tiny || headSt.active !== cardDeciderOf(headSt))) && <span className="mr-1 text-[11px] font-bold opacity-75">ターン{Math.max(1, headSt.turn)}</span>}
                {autoGame && autoOn && !wide && <span aria-label="オートで戦っています" className="mr-0.5">🤖</span>}
                {turnTxt}
                {/* 守りを考えている間(番の人と考える人が違う)は、だれの守りの時間かを添える */}
                {pvpLive && ` · ${headSt.active !== cardDeciderOf(headSt) ? (pvpClock.mine ? '守り 残り' : '相手の守り') : pvpClock.mine ? '残り' : ''}${pvpClock.left}秒`}
                {pvpLive && pvpClock.mine && pvpClock.timeouts > 0 && ` ⚠${pvpClock.timeouts}/${CARD_PVP_TIMEOUT_LOSE}`}
              </>}
            </span>
          );
        })()}
        {quickRun && <span data-card-battle-quick-run={quickRun.stopped ? 'stopped' : 'live'} aria-label={quickRun.stopped ? '裏のクイック周回は止まっています' : `裏のクイック周回 ${quickRun.loops}周目`} className={`shrink-0 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-black ${quickRun.stopped ? 'border-rose-400/70 bg-rose-950/60 text-rose-200' : 'border-fuchsia-300/50 bg-slate-950/60 text-fuchsia-100'}`}>⚔ {quickRun.loops}周目</span>}
        {/* 観戦している人の数(94-card-spectate.jsx)。いないときは出さない */}
        {pvpLive && pvpClock.eyes > 0 && <span data-card-pvp-eyes={pvpClock.eyes} aria-label={`${pvpClock.eyes}人が観戦しています`} className="shrink-0 whitespace-nowrap rounded-full bg-violet-500/25 px-1.5 py-0.5 text-[11px] font-black text-violet-100 tabular-nums">{tiny ? `👀${pvpClock.eyes}` : `👀観戦${pvpClock.eyes}`}</span>}
        {/* 投了は右端へ離し、赤い縁(押しまちがえやすい所から離す)。観戦では出さない(下の「観戦をやめる」と2つ並んでいた。2026-10-27 部長) */}
        {autoGame && <span data-card-auto-bar={autoOn ? 'auto' : 'hand'} className="flex shrink-0 items-center gap-1">{wide ? autoControls(false) : autoCompact}</span>}
        {!watch && <button type="button" data-card-quit data-card-replay-exit={replay ? '' : undefined} onClick={() => (replay ? onFinish({ outcome: 'replayExit', st }) : setQuit(true))} className={`shrink-0 rounded-lg border px-2 py-1 text-[12px] font-black ${replay || tutorial ? 'border-white/20 text-slate-200' : 'border-rose-400/80 text-rose-200'}`}>{replay ? '閉じる' : tutorial ? '飛ばす' : '投了'}</button>}
        {/* マルチの持ち時間の線(帯のいちばん下。減っていく) */}
        {pvpLive && <span aria-hidden="true" data-card-pvp-bar className={`pointer-events-none absolute bottom-0 left-0 h-[3px] transition-[width] duration-1000 ease-linear ${(pvpClock.offline || pvpClock.foeQuietSec > 0) ? 'bg-amber-500' : pvpClock.mine ? 'bg-amber-300' : 'bg-slate-400/60'}`} style={{ width: `${Math.max(0, Math.min(100, (pvpClock.left * 1000 / Math.max(1, cardPvpLimitMs(st))) * 100))}%` }}/>}
      </div>
      {/* 横画面(④): 左に「相手の帯〜自分の帯」、右に「案内〜手札〜下のボタン」。縦のときは2つの箱を display:contents にして、今までと同じ縦の並び */}
      <div data-card-wide-row className={wide ? 'flex min-h-0 flex-1 flex-row' : 'contents'}>
      <div data-card-field className={wide ? 'flex min-h-0 min-w-0 flex-1 flex-col' : 'contents'}>
      {/* マルチの電波の知らせは、上の帯の番の札に出す(段を増やさない。2026-10-29 案B) */}
      {/* 相手の帯(隠さない) */}
      <div data-card-foe-head className={`flex ${tiny ? 'h-[36px]' : compact ? 'h-[42px]' : 'h-[50px]'} shrink-0 items-center gap-2 px-2`}>
        {raid ? <span data-card-raid-foe aria-hidden="true" className={`block ${tiny ? 'h-[34px] w-[34px]' : 'h-[42px] w-[42px]'} shrink-0 overflow-hidden rounded-xl border-2 border-red-500 bg-slate-950`}><CardRaidBossFace className="h-full w-full"/></span>
          : (pvp || share) ? <span data-card-pvp-foe className={`block ${tiny ? 'h-[34px] w-[34px]' : 'h-[42px] w-[42px]'} shrink-0`}><CardPvpAvatar icon={(pvp || share).icon} frame={(pvp || share).frame} className="h-full w-full"/></span>
          : <img src={assistantFaceImage(who, face)} alt={who.name} className={`${tiny ? 'h-[34px] w-[34px]' : 'h-[42px] w-[42px]'} rounded-xl border-2 bg-black object-cover object-top`} style={{ borderColor: who.accent }}/>}
        <div className={`min-w-0 text-[13px] font-black leading-tight ${pvp ? 'max-w-[34%] truncate whitespace-nowrap' : 'shrink-0 whitespace-nowrap'}`}>{who.name}<small className="block text-[10px] font-bold text-rose-200">{replay && replay.kind !== 'pvp' && !tourReplay && pvp ? '登録デッキ' : pvp ? 'マルチ対戦' : raid ? 'レイドバトル' : cardBattleLevelLabel(game.level, game.share) || 'フリー対戦'}</small></div>
        <div className="ml-auto">{strip(CARD_CPU)}</div>
      </div>
      {/* リプレイでは相手の手札も表で見せる(終わったあとなので。2026-10-27 社長)。押すと詳しい画面 */}
      {/* 横の画面は右の列の上に出す(左の列に入れると、自分の名前と山札の帯が下へはみ出した。2026-10-27 社長「色々切れてて見れなかった」) */}
      {replay && !wide && replayFoeHand}
      {/* 吹き出し(帯の下・相手のモンスターの上。指の操作は下へ通す) */}
      {/* 相手の番のあいだは、相手の場のふちを赤く光らせる(大きさは変えない。2026-10-26 ソラシドさん) */}
      {/* 場の床: 相手の場は冷たい色・自分の場はあったかい色(境目が分かるように。2026-10-26 社長 OK の改良の案 A・カゲあつくん 10) */}
      <div data-card-side-active={turnLive && !turnMe ? 'foe' : undefined} data-card-floor="foe" className={`flex shrink-0 items-start justify-around rounded-2xl px-1 transition-shadow ${turnLive && !turnMe ? 'shadow-[inset_0_0_0_2px_rgba(251,113,133,.75),0_0_16px_rgba(251,113,133,.35)]' : ''}`} style={{ background: 'linear-gradient(180deg, rgba(30,64,175,0) 0%, rgba(30,64,175,.28) 100%)' }}>
        {opp.mons.map((_, m) => <CardMonSlot key={m} db={db} st={fieldSt} p={CARD_CPU} m={m} mark={markOf(CARD_CPU, m)} guardTag={guardTagOf(CARD_CPU, m)} statusLock={(mode === 'attack' || mode === 'guard') && !!sel} onStatus={(sp, sm) => { Audio_.fgSe.tap(); setStatusSheet({ p: sp, m: sm }); }} onPressMon={(sp, sm) => { monPressed.current = { p: sp, m: sm }; }} fx={endFx ? [] : fx.filter((f) => f.p === CARD_CPU && f.m === m)} onTap={() => tapMon(CARD_CPU, m)} press={press} compact={compact} tiny={tiny} wide={wide} grow={!tutorial && !replay} calm={settings.shake === 'OFF'} motion={motions[`1-${m}`] || null}/>)}
      </div>
      {/* まんなか: 技の動き(アクション)と、起きたことの記録(ログ)の場所。相手の場と自分の場をここで上下に分ける(社長 2026-10-24)
          ★次の区切りの技ごとの動きも、この data-card-stage の中で見せる */}
      {/* 入り切らないときも上から並べる(safe center)。吹き出しの上が切れないように */}
      <div ref={stageRef} data-card-stage data-card-stage-fit={stageFit} className={`relative flex ${boardFit >= 1 ? 'min-h-[40px]' : 'min-h-[64px]'} flex-1 flex-col items-center ${bubbleChip ? `justify-end ${tutBubbleFull ? 'pt-[42px]' : 'pt-[28px]'}` : 'justify-center'} ${wide ? 'gap-1 pb-0.5' : 'gap-1.5 pb-1'} ${bubbleChip ? '' : wide ? 'pt-0.5' : 'pt-1'} overflow-hidden px-3`} style={{ justifyContent: 'safe center' }}>
        {/* 案A: 番が替わったときの帯は、盤全体の真ん中へ移した(下の data-card-turn-banner。2026-10-26 ソラシドさん) */}
        {/* 相手の助手の吹き出し。出ているあいだは、まんなかの上に重ねて出す(場を押し下げない。2026-10-26 社長)。押すと次の台詞へ進む(練習試合は指の操作を下へ通す)。
            カードの大写しのあいだは隠す(大写しの両はしから字がはみ出して見えた。見回り2回目の新4。閉じればまた見える)
            番の知らせ(「あなたの番」の大きな札)のあいだも隠す(横画面で札が台詞に重なって読めなかった。2026-10-26 カゲあつくんの見回り。札が消えたら出る)
            顔は台詞の表情(data/assistants.js の8つの表情の顔の絵) */}
        {bubble && !replay && (
          <div key={bubble.key} data-card-bubble data-card-bubble-face={bubble.face || face} data-card-bubble-ms={tutorial ? undefined : cardBubbleMs(bubble.text)} onClick={tutorial ? undefined : bubble.cut || bubbleOpen ? nextBubble : () => setBubbleOpen(true)} data-card-bubble-cut={bubble.cut ? '1' : undefined} data-card-bubble-open={!bubble.cut && bubbleWide ? '1' : undefined} className={`${bubbleHidden ? 'invisible ' : ''}${tutorial ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'} ${bubbleInFlow ? 'relative shrink-0 mx-auto' : bubble.cut ? 'absolute inset-x-2 top-0.5 mx-auto' : 'absolute left-2 top-0.5'} z-[8] flex items-center gap-1.5 ${bubble.cut
              ? `mh-card-cutin w-full max-w-[calc(100%-16px)] flex-row-reverse rounded-2xl border-[3px] bg-slate-950/95 ${tiny ? 'px-1.5 py-0.5 text-[12px] leading-tight' : 'px-2 py-1 text-[15px] leading-snug'} font-black text-white shadow-[0_6px_18px_rgba(0,0,0,.6)]`
              : `w-fit max-w-[calc(100%-16px)] ${bubbleWide ? 'rounded-2xl' : 'rounded-full'} border-2 bg-white px-1.5 py-0.5 text-[12px] font-extrabold leading-snug text-[#1f1333] shadow-lg`}`} style={{ borderColor: who.accent, ...JA_WRAP_STYLE }}>
            {/* マルチの相手は人なので、助手の顔ではなく相手のアイコン(助手の顔の絵を引いて、空の白い枠が出ていた) */}
            {pvp ? <span data-card-bubble-pvp-icon className={`block ${bubble.cut ? (tiny ? 'h-[26px] w-[26px]' : 'h-[32px] w-[32px]') : 'h-[22px] w-[22px]'} shrink-0`}><CardPvpAvatar icon={pvp.icon} frame={pvp.frame} className="h-full w-full"/></span>
              : <img src={assistantFaceImage(who, bubble.face || face)} alt="" className={`${bubble.cut ? (tiny || stageFit >= 2 ? 'h-[38px] w-[38px] border-2' : compact ? 'h-[54px] w-[54px] border-[3px]' : 'h-[68px] w-[68px] border-[3px]') + ' border-white bg-black' : 'h-[22px] w-[22px]'} shrink-0 rounded-lg object-cover object-top`}/>}
            <span className={`min-w-0 flex-1 ${!bubble.cut && !bubbleWide ? 'truncate whitespace-nowrap' : ''}`}><span className={bubble.cut ? 'block text-[11px] tracking-wider' : 'mr-1 text-[11px]'} style={{ color: who.accent }}>{who.name}{bubble.cut ? ' ★' : ''}</span><span style={!bubble.cut && !bubbleWide ? undefined : JA_WRAP_STYLE}>{!bubble.cut && !bubbleWide ? bubble.text : cardJaWrap(bubble.text)}</span></span>
            {!bubble.cut && !bubbleWide && <span aria-hidden="true" className="shrink-0 text-[11px] text-slate-400">▸</span>}
          </div>
        )}
        {/* まんなかの線とうすい「VS」は、まんなかと同じ大きさの枠に入れる。はみ出した分がまんなかの高さに数えられて、
            低い画面(横 72px)では stageFit がいつも最後まで詰め、技の帯の札が毎回消えていた(2026-10-27 ⑲) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-x-6 top-1/2 h-px bg-gradient-to-r from-transparent via-violet-300/40 to-transparent"/>
          <span data-card-vs-mark className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none text-[56px] font-black italic leading-none text-white/[.06]">VS</span>
        </div>
        {/* ブリーダーのカード: 使った側の助手・ブリーダーの顔を、まんなかの端に光らせて出す(相手は右上・自分は左下。設計書 5-4) */}
        {/* 守りの番に受けている攻撃のカードを出しているあいだは出さない(横の画面で、カードの箱の右から顔がはみ出した。⑤ 見回り 6) */}
        {breederFx && !guardAtk && (
          <div key={breederFx.key} data-card-breeder-fx={breederFx.p === CARD_ME ? 'me' : 'foe'} aria-hidden="true"
            className={`mh-card-breeder pointer-events-none absolute z-[3] grid h-[46px] w-[46px] place-items-center overflow-hidden rounded-2xl border-2 bg-black ${breederFx.p === CARD_ME ? 'bottom-1 left-2 border-amber-300' : 'right-2 top-1'}`}
            style={breederFx.p === CARD_ME ? undefined : { borderColor: who.accent }}>
            {breederFx.p === CARD_ME
              ? (meProfile && meProfile.icon ? cardIconNode(meProfile.icon, 34) : <span className="text-[26px]">🧑</span>)
              : pvp ? <CardPvpAvatar icon={pvp.icon} frame={pvp.frame} className="h-full w-full"/> : <img src={assistantFaceImage(who, 'happy')} alt="" className="h-full w-full object-cover object-top"/>}
          </div>
        )}
        {/* 技の帯は、下の1行の実況(data-card-log)にまとめた(2026-10-29 社長・まんなか案A: 技の帯と記録の文が同じ中身を2回言っていた) */}
        {/* 場の全体カード(両方に効く)。タップで詳しい画面。名前は切らずに折り返す */}
        {st.field && cardOf(db, st.field.no) && (
          <button type="button" data-card-env={st.field.no} data-card-env-side={st.field.p === CARD_ME ? 'me' : 'foe'} onClick={() => setDetail(st.field.no)}
            className="relative z-[1] flex max-w-full items-center gap-1.5 rounded-xl border-2 border-emerald-300/80 bg-emerald-950/80 px-2 py-0.5 text-left active:scale-[.98]">
            <span className="shrink-0 whitespace-nowrap rounded-md bg-emerald-400 px-1 py-0.5 text-[10px] font-black text-emerald-950">全体</span>
            <span className="min-w-0 text-[12px] font-black leading-tight text-emerald-50" style={JA_WRAP_STYLE}>{cardOf(db, st.field.no).name}<small className="ml-1 text-[10px] font-bold text-emerald-200">({(watch || tourReplay) ? (st.field.p === CARD_ME ? meName : who.name) : st.field.p === CARD_ME ? '自分' : '相手'}が出した)</small></span>
          </button>
        )}
        {/* 案C: 相手の番のまとめの1行。押すと開く(開いた窓は下の data-card-turn-summary) */}
        {/* 新しい見た目で、まんなかが66pxも無い画面(320×568・568×320)は、顔つきの台詞だけでいっぱいなので、台詞が消えてから出す */}
        {turnSummary && !sumOpen && !bigCard && !(homeRefreshOn() && bubbleInFlow && stageFit >= 3 && stageRef.current && stageRef.current.clientHeight < 66) && (
          <button type="button" key={turnSummary.key} data-card-turn-summary-chip onClick={() => { Audio_.fgSe.tap(); setSumOpen(true); }}
            className="absolute bottom-1 left-1/2 z-[7] flex max-w-[92%] -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-rose-300/70 bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-black text-rose-100 shadow active:scale-95">
            <span className="min-w-0 truncate">{`${who.name}のターンにしたこと(${turnSummary.lines.length})`}</span><span className="shrink-0 text-rose-300">▸ 見る</span>
          </button>
        )}
        {/* 番の帯・カードの大写しが出ているあいだは、記録の字を消す(後ろに透けて読みにくかった・大写しのカードの両はしからはみ出して見えた。QA 7・見回り2回目の新4) */}
        {/* 顔の大きいカットインは、まんなか(横 72px・小さい縦 89px ほど)に記録といっしょには入り切らない(2026-10-27 デッキくん ⑲ 記録の下が 11〜22px 切れる)。
            詰めの段が最後(3)まで行っても入らないときは、カットインのあいだだけ記録を出さない(倒れたことはダウンの帯が知らせる。台詞が消えれば戻る) */}
        {/* 新しい見た目では「したこと」の札も並びの中に置く。狭い画面で3つは入らないので、詰めきったら、台詞が出ているあいだだけ記録を休ませる(台詞が消えれば戻る。2026-12-22 社長) */}
        {!(stageFit >= 3 && (bubbleInFlow || (homeRefreshOn() && bubbleChip && turnSummary && !sumOpen && !bigCard))) && (
        <div data-card-log data-card-log-empty={!pendingText && !liveLine ? '1' : undefined} className={`${!pendingText && !liveLine ? 'invisible ' : ''}relative ${guardAtk ? 'z-[41] bg-slate-950/95' : 'z-[1] bg-black/45'} max-w-full rounded-xl border border-white/15 px-3 py-1 text-center ${compact ? 'text-[13px]' : 'text-[14px]'} font-bold leading-snug ${turnBanner || bigCard || downBand || endFx || cutHides ? 'invisible' : ''}`} style={JA_WRAP_STYLE}>
          {/* 守りを選ぶあいだは、いま受けている相手の攻撃カード(絵・名前・ダメージ・効果)を出す。押すと詳しい画面(2026-10-26 ソラシドさん) */}
          {pendingText && (guardAtk
            ? <div data-card-guard-attack={guardAtk.no} data-card-guard-attack-count={guardAtkAll.length} className="flex w-full max-w-[360px] items-center gap-2 text-left">
              {/* まんなかに入り切らないときは、効果の文を1行に → 効果の文を省く → 絵を省く(stageFit。320×568 で下が切れた) */}
              {/* 使ったカードを全部、少しずらして重ねる。1回のタップで、そのカードの詳しい画面 */}
              {stageFit < 3 && <span className="flex shrink-0">{guardAtkAll.map((c, i) => (
                <button key={`${c.no}-${i}`} type="button" data-card-guard-attack-card={c.no} {...press(c.no, () => setDetail(c.no), { double: false })} aria-label={`${c.name}を詳しく見る`}
                  className={`relative shrink-0 active:scale-95 ${i ? (guardAtkAll.length > 2 ? '-ml-5' : '-ml-3') : ''}`} style={{ zIndex: guardAtkAll.length - i }}>
                  <img src={CARD_IMG(c.img)} alt={c.name} className={`${tiny || stageFit >= 2 ? 'h-[36px]' : stageFit >= 1 || compact ? 'h-[52px]' : 'h-[76px]'} aspect-[5/7] rounded-[4px] object-cover shadow ring-1 ring-black/40`}/>
                </button>))}</span>}
              <button type="button" {...press(guardAtk.no, () => setDetail(guardAtk.no), { double: false })} className="min-w-0 flex-1 text-left active:scale-[.98]">
                <span className="block text-rose-200">{pendingText}</span>
                {guardAtkSame > 1 && <span data-card-guard-attack-same={guardAtkSame} className="block text-[11px] font-black text-amber-200">{`「${guardAtk.name}」×${guardAtkSame}`}</span>}
                {guardAtkText && stageFit < 2 && <span data-card-guard-attack-text className={`${tiny || stageFit >= 1 ? 'line-clamp-1' : compact ? 'line-clamp-2' : 'line-clamp-3'} block text-[11px] leading-snug text-slate-200`}>{guardAtkText}</span>}
                {/* 組み合わせのほかのカード: 名前と効果を1行ずつ */}
                {guardAtkMore.length > 0 && stageFit < 2 && guardAtkMore.map((c, i) => (
                  <span key={`${c.no}-m${i}`} data-card-guard-attack-more={c.no} className="line-clamp-1 block text-[11px] leading-snug text-amber-100">{`＋「${c.name}」${(c.text || cardPlainEffectText(c)) ? ` ${c.text || cardPlainEffectText(c)}` : ''}`}</span>
                ))}
              </button>
            </div>
            : <div className="text-rose-200">{pendingText}</div>)}
          {pendingText && <CardGuardPreview db={db} pv={guardPv} compact={compact || stageFit >= 1} tight={tiny || stageFit >= 2}/>}
          {/* 1行の実況(2026-10-29 まんなか案A): いちばん新しい1つだけを、まんなかの同じ所に出す。技なら頭に「自分」「相手」の札。
              2行まで折り返して、どの幅でも切らない(320 で前の行が切れていた)。小さい画面と横の画面は、まんなかが低いので1行にして、字を幅に合わせて縮める。始めの「先攻・後攻」は番の帯が知らせるので残さない */}
          {!pendingText && liveLine && (
            <div className="flex items-center justify-center gap-1.5">
            {/* 使ったカードの小さい絵(カードゲームらしさを残す。2026-10-29 社長)。押すと詳しい画面 */}
            {liveCards.map((no, i) => { const c = cardOf(db, no); return c ? <img key={i} data-card-live-card={no} src={CARD_IMG(c.img)} alt={c.name} {...press(no, () => setDetail(no))} className={`${tiny || wide ? 'h-[24px]' : 'h-[34px]'} aspect-[5/7] shrink-0 rounded-[3px] object-cover shadow`}/> : null; })}
            <div data-card-log-kind={liveLine.kind || undefined} style={(tiny || wide) && [...cardLogText(liveLine)].length <= 30 ? { whiteSpace: 'nowrap', fontSize: `clamp(9px, ${(84 / ([...cardLogText(liveLine)].length + (action ? 3 : 0) + liveCards.length * 2)).toFixed(1)}vw, 12px)` } : undefined} className={`min-w-0 ${liveCards.length ? 'text-left' : ''} ${(tiny || wide) && [...cardLogText(liveLine)].length <= 30 ? '' : 'line-clamp-2'} ${liveLine.kind === 'ko' ? 'text-rose-300 font-black' : liveLine.kind === 'hit' && /ダメージ/.test(liveLine.text) ? 'text-rose-100' : ''}`}>
              {action && !endFx && !turnBanner && (
                <span data-card-action data-card-action-side={action.side} className="mr-1.5 inline-block align-[1px]">
                  <span data-card-fit className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-black ${action.side === 'foe' ? 'bg-rose-500 text-white' : 'bg-amber-300 text-slate-950'}`}>{action.side === 'foe' ? (watch ? who.name : '相手') : (watch ? meName : '自分')}</span>
                </span>
              )}
              {cardLogText(liveLine)}
            </div>
            </div>
          )}
          {/* 相手が使ったカード(守りの判断が要らない特殊・全体など)の効果の一文。次の手まで残す。押すと詳しい画面 */}
          {!pendingText && liveLine && liveFoeText && stageFit < 2 && (
            <button type="button" data-card-live-foe-text={liveFoeCard.no} {...press(liveFoeCard.no, () => setDetail(liveFoeCard.no))}
              className={`mt-0.5 block w-full ${tiny || stageFit >= 1 ? 'line-clamp-1' : 'line-clamp-2'} text-center text-[11px] font-bold leading-snug text-slate-200`}>{liveFoeText}</button>
          )}
        </div>
        )}
      </div>
      {/* 自分の番のあいだは、自分の場のふちを金色に光らせる */}
      {/* 練習試合のドラの窓(縦の画面)。自分のモンスターの列の上に、まんなかへ重ねて出す。
          手札のすぐ上だと、自分のモンスターの名前とライフ・自分の帯にかぶった(2026-10-26 カゲあつくんの通しの点検) */}
      {!wide && !tutBubbleFull && tutorBox}
      <div data-card-side-active={turnLive && turnMe ? 'me' : undefined} data-card-floor="me" className={`flex shrink-0 items-end justify-around rounded-2xl px-1 transition-shadow ${turnLive && turnMe ? 'shadow-[inset_0_0_0_2px_rgba(252,211,77,.8),0_0_16px_rgba(252,211,77,.35)]' : ''}`} style={{ background: 'linear-gradient(0deg, rgba(180,83,9,0) 0%, rgba(180,83,9,.28) 100%)' }}>
        {me.mons.map((_, m) => <CardMonSlot key={m} db={db} st={fieldSt} p={CARD_ME} m={m} mark={markOf(CARD_ME, m)} guardTag={guardTagOf(CARD_ME, m)} statusLock={(mode === 'attack' || mode === 'guard') && !!sel} onStatus={(sp, sm) => { Audio_.fgSe.tap(); setStatusSheet({ p: sp, m: sm }); }} onPressMon={(sp, sm) => { monPressed.current = { p: sp, m: sm }; }} fx={endFx ? [] : fx.filter((f) => f.p === CARD_ME && f.m === m)} onTap={() => tapMon(CARD_ME, m)} press={press} compact={compact} tiny={tiny} wide={wide} grow={!tutorial && !replay} calm={settings.shake === 'OFF'} motion={motions[`0-${m}`] || null}/>)}
      </div>
      {/* 自分の帯: 自分のアイコン(プロフィールのアイコン+フレーム。ランキングと同じ部品)と名前を、山札・ガッツ・捨て札の左に
          (2026-10-26 社長「バトル中とかに自分のアイコンとかも出るようにしたいね」)。行の高さは変えない(アイコンは行の高さに縮める)。名前は「…」で切らず字を縮める */}
      <div data-card-me-head className="flex shrink-0 items-center gap-1.5 px-2 py-1">
        <span data-card-me-icon aria-hidden="true" className="relative block h-[22px] w-[22px] shrink-0">
          <span className="absolute left-0 top-0 block h-8 w-8 origin-top-left" style={{ transform: `scale(${22 / 32})` }}>
            {meIcon || <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-800 text-[18px]">{meProfile && meProfile.icon ? cardIconNode(meProfile.icon, 22) : '🧑'}</span>}
          </span>
        </span>
        <span className="block min-w-0 flex-1" style={{ containerType: 'inline-size' }}>
          <span data-card-me-name className="block overflow-hidden whitespace-nowrap font-black leading-tight text-white" style={{ fontSize: `clamp(8px, ${(96 / Math.max(1, [...String((meProfile && meProfile.name) || 'あなた')].length)).toFixed(1)}cqw, 12px)` }}>{(meProfile && meProfile.name) || 'あなた'}</span>
        </span>
        {strip(CARD_ME)}
      </div>
      </div>
      <div data-card-side className={wide ? 'flex min-h-0 w-[42%] max-w-[420px] shrink-0 flex-col justify-center overflow-y-auto border-l border-white/10 bg-black/20' : 'contents'}>
        {/* 練習試合: ドラの説明の窓(横の画面)。右の列の手札のすぐ上に、中身の高さぶん場所を取って出す。縦の画面は自分のモンスターの列の上(tutorBox) */}
      {wide && tutorBox}
      {wide && replayFoeHand}
      {/* 練習試合で、いまタップ(か運ぶ)カードの上に出す案内 */}
      {tutorial && tutFocus.hand.length > 0 && <div data-card-tutor-arrow className="mx-auto mb-1 shrink-0 animate-bounce rounded-lg bg-emerald-300 px-2 py-0.5 text-[12px] font-black text-slate-900" style={JA_LABEL_STYLE}>👇 {jaWrap(mode === 'guts' ? 'タップでガッツに(ガッツへ運んでもOK)' : mode === 'guard' ? 'タップで守る(狙われたモンスターへ運んでもOK)' : 'タップ → 相手をタップ(相手へ運んでもOK)')}</div>}
      {/* 守れるカードが無いときは、下の理由の1行だけにする(「使える回避・防御はありません」と2回言っていた。2026-10-27 カゲあつくん) */}
      {guide && !tutorial && !(mode === 'guard' && !guardOpts.length && !hint) && <div className="mx-auto mb-1 shrink-0 rounded-lg bg-amber-300 px-2 py-0.5 text-[11px] font-black text-slate-900" style={JA_LABEL_STYLE}>{jaWrap(hint || guide)}</div>}
      {/* 練習試合で回避を選んだあと(あとは「これで守る」で決めるだけ)。前は「手札に回避・防御のカードがありません」と出て、次に押す所が分かりにくかった(2026-10-26 巡回 → 社長が文をOK) */}
      {mode === 'guard' && tutorial && st.pending && st.pending.evaded && <div data-card-tutor-guard-done className="mx-auto mb-1 shrink-0 rounded-lg bg-emerald-300 px-2 py-0.5 text-[12px] font-black text-slate-900" style={JA_LABEL_STYLE}>{jaWrap('「これで守る」を押してください')}</div>}
      {mode === 'guard' && !guardOpts.length && !(tutorial && st.pending && st.pending.evaded) && (
        <div data-card-guard-why className={`mx-auto mb-1 max-w-[94%] shrink-0 rounded-lg border border-white/15 bg-slate-800/90 px-2 py-0.5 text-center ${tiny ? 'truncate whitespace-nowrap text-[10px]' : 'text-[11px]'} font-bold leading-snug text-slate-200`} style={tiny ? undefined : JA_WRAP_STYLE}>{cardGuardBlockReasons(db, st).join(' / ')}</div>
      )}
      {!guide && !tutorial && hint && <div className="mx-auto mb-1 shrink-0 rounded-lg bg-amber-300 px-2 py-0.5 text-[11px] font-black text-slate-900" style={JA_LABEL_STYLE}>{jaWrap(hint)}</div>}
      {/* 選んだ手札は上へ少し持ち上がる。その分の高さ(pt-2)を手札の箱の中に取っておき、上の案内の帯に重ならないようにする(2026-10-24 改善部の点検 V3) */}
      {/* 相手の番で、自分が守る場面でないあいだは、手札を少し暗くする(2026-10-26 ソラシドさん) */}
      {/* 観戦: 下の人の手札も裏の札で、枚数だけ(中身は観戦の知らせに流れない) */}
      {watch ? (
        <div data-card-hand data-card-watch-hand={CARD_ME} className="flex shrink-0 items-center justify-center gap-2 px-1 pb-1 pt-1" aria-label={`手札${me.hand.length}枚`}>
          <div className="flex -space-x-4">{me.hand.slice(0, 8).map((_, i) => <img key={i} src={CARD_BACK_IMG()} alt="" className={`${tiny || boardFit >= 2 ? (boardFit >= 3 ? 'h-[28px] w-[20px]' : 'h-[40px] w-[28px]') : 'h-[56px] w-[40px]'} rounded-[3px] shadow-[0_0_0_1px_rgba(255,255,255,.35)]`}/>)}</div>
          <span className="text-[11px] font-bold text-slate-300">手札 {me.hand.length}枚</span>
        </div>
      ) : (<>
      <div data-card-hand data-card-hand-dim={mode === 'wait' ? '1' : undefined} data-card-board-fit={boardFit || undefined} className={`flex shrink-0 items-end justify-center gap-1 px-1 pb-1 ${boardFit >= 2 ? 'pt-1' : 'pt-2'} transition-[opacity,filter] ${mode === 'wait' ? 'opacity-60 saturate-[.6]' : ''}`}>
        {handOrder.map((i) => {
          const no = me.hand[i];
          const c = cardOf(db, no);
          const cost = handCostOf(c, i);
          const costTxt = c ? `ガッツ${cost === null ? c.guts : cost}` : 'ガッツ-';
          const costCls = cost === null || !c || cost === c.guts ? 'text-amber-200' : cost < c.guts ? 'text-emerald-300' : 'text-rose-300';
          const on = handUsable(i);
          const up = (sel && sel.hand === i) || picks.includes(i) || pickSet.includes(i);
          // 組み合わせ: 押した札は「選んだ」、自分で足した札は「足した」、いっしょに出せる札は緑に光って「候補」(押すまで上がらない)
          const cand = mode === 'attack' && pickCands.includes(i);
          const pickTag = mode !== 'attack' || !sel ? null : sel.hand === i ? '選んだ' : pickSet.includes(i) ? '足した' : cand ? '候補' : null;
          // 守りの番: 使えない回避・防御の札に、理由を短く重ねる(「ガッツ不足」「ナーガ専用」など。案C)
          // 理由の札は字の幅で出し(w-max。left-1/2 だと札の半分の幅しか使えず「守り/に使/う」「(あと1/)」と細かく折れていた)、
          //   折るのは言葉の切れ目(jaWrap)。2026-11-01 見た目の点検
          const why = tutorial || on ? null : mode === 'guard' ? cardGuardWhyShort(db, st, c) : mode === 'attack' && myTurn && !sel ? ((w) => (w === '今は使えない' ? null : w))(attackWhyShort(i)) : null;
          return (
            <div key={`${no}-${i}`} data-card-hand-card={i} data-rg-on={homeRefreshOn() && !tutorial && !replay && ['attack', 'guard', 'wait'].includes(mode) ? (on ? '1' : '0') : undefined} data-card-press onPointerDown={(e) => handDown(e, i, no)} onContextMenu={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()} style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none' }} className={`flex w-[19%] ${wide ? 'max-w-[72px]' : handTiny ? (boardFit >= 2 ? 'max-w-[42px]' : 'max-w-[50px]') : compact ? 'max-w-[58px]' : 'max-w-[76px]'} flex-col items-center transition-transform ${replay && boardFit >= 4 ? '!max-w-[38px]' : ''} ${up ? '-translate-y-2' : ''} ${myTurn && !on && !tutorial ? (why ? 'relative [&>*:not([data-card-why])]:opacity-45' : 'opacity-45') : ''} ${tutorial && myTurn && !tutFocus.hand.includes(i) && !picks.includes(i) && !(sel && sel.hand === i) ? 'opacity-40' : ''} ${tutorial && tutFocus.hand.includes(i) ? 'animate-pulse rounded-[7px] ring-4 ring-emerald-300' : ''} ${drag && drag.i === i ? 'opacity-30' : ''}`} data-card-tutor-focus={tutorial && tutFocus.hand.includes(i) ? true : undefined}>
              <img src={CARD_IMG(c ? c.img : no)} alt={c ? c.name : no} draggable={false} style={{ WebkitUserDrag: 'none' }} className={`w-full rounded-[5px] shadow-[0_3px_6px_#000] ${up ? 'outline outline-[3px] outline-amber-300' : cand ? 'outline outline-[3px] outline-emerald-400 shadow-[0_0_12px_#34d399]' : ''}`}/>
              {pickTag && <span data-card-hand-pick={pickTag} className={`pointer-events-none absolute left-1/2 top-0 z-[2] -translate-x-1/2 -translate-y-1/3 whitespace-nowrap rounded-md px-1 ${handTiny ? 'text-[9px]' : 'text-[10px]'} font-black leading-tight shadow-[0_2px_4px_#000] ${pickTag === '候補' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`}>{pickTag}</span>}
              {why && <span data-card-why className={`pointer-events-none absolute left-1/2 top-[22%] z-[2] w-max max-w-[110%] -translate-x-1/2 rounded-md border border-rose-300/80 bg-rose-950/95 px-1 py-px text-center ${handTiny ? 'text-[9px]' : 'text-[10px]'} font-black leading-tight text-rose-100 shadow-[0_2px_4px_#000]`} style={JA_WRAP_STYLE}>{homeRefreshOn() ? refreshGWhy(why, tiny) : jaWrap(why)}</span>}
              {/* 小さい段(tiny)は名前が2行になることがあるので、字の行間と上下の余白を詰めて、下のボタンを画面に残す(320×568 の守りの番) */}
              {!(replay && boardFit >= 3) && <div className={`mt-0.5 w-full rounded-md bg-black/60 ${handTiny ? 'py-px' : 'py-0.5'} text-center leading-tight`}>
                <CardNameFit name={c ? c.name : no} size={handLarge ? (compact ? 12 : 13) : compact ? 10 : 11} className="font-bold leading-tight" twoLine tall={handLongName}/>
                {handTiny ? <>
                  <CardNameFit name={costTxt} size={10} className={`font-extrabold leading-[1.1] ${costCls}`}/>
                  <CardNameFit name={cardCaption(c)} size={10} className="font-extrabold leading-[1.1] text-amber-200"/>
                </> : compact ? <>
                  <span data-card-hand-cost={i} className={`block ${handLarge ? 'text-[12px]' : 'text-[10px]'} font-extrabold leading-tight ${costCls}`}>{costTxt}</span>
                  <span data-card-hand-cap className={`block whitespace-nowrap ${handLarge ? 'text-[12px]' : 'text-[10px]'} font-extrabold leading-tight text-amber-200`}>{cardCaption(c)}</span>
                </> : <>
                  <span data-card-hand-cost={i} className={`block ${handLarge ? 'text-[13px]' : 'text-[11px]'} font-extrabold ${costCls}`}>{costTxt}</span>
                  <span className={`block ${handLarge ? 'text-[13px]' : 'text-[11px]'} font-extrabold text-amber-200`}>{cardCaption(c)}</span>
                </>}
              </div>}
            </div>
          );
        })}
      </div>
      </>)}
      {/* 画面の下の安全域(ホームバーの所)は、体(body)がもう余白に取っている。ここでも取ると二重になり、
          下の帯が高くなっていた(2026-10-26 統括部長「下のボタンが少し切れる」)。ここは 8px だけ。入り切らないときの詰め方は boardFit */}
      <div data-card-footer className="flex shrink-0 gap-2 px-2.5 pb-2 pt-1">
        {replay ? <>
          {tourReplay && typeof CardTourLive === 'function' && <CardTourLive tour={tourReplay} at={replayAt} last={replay.states.length - 1} tight={boardFit >= 1}/>}
          <CardReplayBar replay={replay} at={replayAt} onSeek={replaySeek} tight={boardFit >= 1}/>
        </> : footer}
      </div>
      </div>
      </div>
      {drag && drag.active && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(
        <div data-drag-card-layer className="pointer-events-none fixed inset-0" style={{ zIndex: MODAL_Z.dialog - 1 }}>
          <img ref={ghostRef} data-dragging-card src={CARD_IMG((cardOf(db, drag.no) || {}).img || drag.no)} alt="" className="fixed w-[76px] -translate-x-1/2 -translate-y-[70%] rotate-[-4deg] rounded-[5px] shadow-[0_8px_18px_rgba(0,0,0,.7)]" style={{ left: drag.x, top: drag.y }}/>
        </div>, document.body)}
      {/* はね返した光線(画面の位置で引く。運ぶカードと同じく body の上に出す) */}
      {beams.length > 0 && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(
        <div data-card-beam-layer className="pointer-events-none fixed inset-0" style={{ zIndex: MODAL_Z.dialog - 2 }}>
          {beams.map((b) => <span key={b.key} data-card-beam className="mh-card-beam" style={{ left: b.x, top: b.y, width: b.len, transform: `rotate(${b.deg}deg)` }}/>)}
        </div>, document.body)}
      {/* ガッツになったカードが飛ぶ動き(body の上に出す。指の操作は通す) */}
      {gutsFly.length > 0 && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(
        <div data-card-guts-fly-layer className="pointer-events-none fixed inset-0" style={{ zIndex: MODAL_Z.dialog - 3 }}>
          {gutsFly.map((g) => <CardGutsFlight key={g.key} g={g} still={settings.motion === 'OFF'}/>)}
        </div>, document.body)}
      {detail && (() => { const pm = monPressed.current; const mn = pm && st.players[pm.p] && st.players[pm.p].mons[pm.m]; const ok = !!(mn && mn.no === detail); return <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)} status={ok ? cardMonStatuses(st, pm.p, pm.m) : null} statusName={ok ? mn.name : ''}/>; })()}
      {statusSheet && st.players[statusSheet.p] && st.players[statusSheet.p].mons[statusSheet.m] && <CardStatusSheet name={st.players[statusSheet.p].mons[statusSheet.m].name} list={cardMonStatuses(st, statusSheet.p, statusSheet.m)} onClose={() => setStatusSheet(null)}/>}
      {/* 案B: 出すカードを、効果の前にまんなかに大きく見せる(敵も味方も)。出ているあいだは画面のどこをタップしても先へ進む */}
      {bigCard && (
        <div key={`${bigCard.key}-tap`} data-card-big-skip role="button" aria-label="先へ進む" onClick={finishBig} className="absolute inset-0 z-[54]"/>
      )}
      {bigCard && (
        <div key={bigCard.key} data-card-big={bigCard.side} onClick={finishBig} className="mh-card-big absolute inset-x-0 top-1/2 z-[55] flex -translate-y-1/2 flex-col items-center gap-1.5 px-4">
          <div className="flex items-end justify-center gap-1.5">
            {bigCard.cards.map((no, i) => { const c = cardOf(db, no); return c ? <img key={i} src={CARD_IMG(c.img, 'l')} alt={c.name} className={`rounded-[8px] border-[3px] ${bigCard.side === 'me' ? 'border-amber-300' : 'border-rose-400'} object-cover shadow-[0_8px_24px_rgba(0,0,0,.7)]`} style={{ height: cardBigHeight(bigCard.cards.length), aspectRatio: '5 / 7' }}/> : null; })}
          </div>
          <div data-card-fit className="max-w-full rounded-xl border border-rose-300/60 bg-black/80 px-3 py-1 text-center text-[14px] font-black leading-snug text-white" style={JA_WRAP_STYLE}>
            {!watch && <span className={`mr-1 rounded px-1 text-[11px] ${bigCard.side === 'me' ? 'bg-amber-300 text-slate-950' : 'bg-rose-500'}`}>{bigCard.side === 'me' ? '自分' : '相手'}</span>}{bigCard.who}「{bigCard.cards.map((n) => (cardOf(db, n) || {}).name).join('＋')}」
          </div>
          {/* 全体カードは、場に残って両方に効くので、効き目も出す(改良の案 D) */}
          {bigCard.cards.length === 1 && (cardOf(db, bigCard.cards[0]) || {}).kind === 'fld' && (
            <div data-card-big-field className="max-w-[92%] rounded-xl border border-emerald-300/60 bg-emerald-950/90 px-3 py-1 text-center text-[12px] font-bold leading-snug text-emerald-50" style={JA_WRAP_STYLE}>
              <span className="mr-1 rounded bg-emerald-400 px-1 text-[10px] font-black text-emerald-950">全体カード</span>{jaWrap(cardOf(db, bigCard.cards[0]).text || '')}
            </div>
          )}
        </div>
      )}
      {/* 案C: 自分の番の始めに、相手のターンにしたこと(タップで閉じる・カードを選ぶと閉じる) */}
      {/* 番が替わったとき、盤全体の真ん中に大きく「あなたの番」「◯◯の番」(0.8秒ほど・字の札をタップでも消える。大写しが出ているあいだは出さない)。
          2026-10-26 ソラシドさん「どっちのターンか分かりにくい」。指の操作は札の外では下へ通す(すぐ手札を選べる) */}
      {/* 勝った・負けた瞬間(改良の案 C・カゲあつくん 1)。勝ちは光の筋と紙ふぶき、負けはやさしく。タップで結果へ */}
      {/* 観戦の決着(2026-10-27 社長「観戦だと投了したら終わったのがわからない」)。だれがどう負けて、だれが勝ったかを名前で。押すと消える */}
      {watch && (watchEnd || st.winner !== null) && !watchEndHide && (() => {
        const w0 = watchEnd ? watchEnd.winner : st.winner;
        const head = watchEnd && watchEnd.head ? watchEnd.head : w0 === null || w0 === undefined ? '対戦が終わりました' : `${w0 === CARD_ME ? meName : who.name}さんの勝ち！`;
        const sub = watchEnd && watchEnd.sub ? watchEnd.sub : '決着がつきました';
        return (
          <div data-card-watch-over={w0 === null || w0 === undefined ? 'none' : w0} data-card-watch-over-how={(watchEnd && watchEnd.how) || ''} role="button" aria-label="決着の帯を閉じる" onClick={() => setWatchEndHide(true)}
            className="mh-card-end absolute inset-0 z-[58] flex cursor-pointer flex-col items-center justify-center bg-slate-950/70 px-4">
            <span className="text-[11px] font-black tracking-widest text-amber-200/80">決着</span>
            <span data-card-watch-over-sub className="mt-1 text-center text-[15px] font-black text-white" style={JA_WRAP_STYLE}>{jaWrap(sub)}</span>
            <b data-card-watch-over-head className="mt-1 block text-center text-[28px] font-black leading-tight text-amber-200 [text-shadow:0_3px_0_#7c2d12]" style={JA_WRAP_STYLE}>{jaWrap(head)}</b>
            <span aria-hidden="true" className="absolute bottom-5 right-5 animate-bounce text-[20px] leading-none text-white/80">▼</span>
          </div>
        );
      })()}
      {endFx && (
        <div data-card-end-fx={st.winner === CARD_ME ? 'win' : 'lose'} role="button" aria-label="結果へ進む" onClick={() => { if (endNow.current) endNow.current(); }}
          className={`mh-card-end absolute inset-0 z-[58] flex cursor-pointer flex-col items-center justify-center overflow-hidden ${st.winner === CARD_ME ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(120,53,15,.35),rgba(2,6,23,.78))]' : 'bg-slate-900/70'}`}>
          {st.winner === CARD_ME && <span aria-hidden="true" className="mh-card-end-rays pointer-events-none absolute left-1/2 top-[44%] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full"/>}
          {st.winner === CARD_ME && <CardConfetti/>}
          <b data-card-end-title className={`mh-card-end-title relative block font-black italic leading-none ${st.winner === CARD_ME ? 'text-amber-200 [-webkit-text-stroke:2px_#7c2d12] [text-shadow:0_6px_0_#7c2d12,0_0_40px_rgba(251,191,36,.9)]' : 'text-slate-300 [text-shadow:0_4px_0_#0f172a]'}`}
            style={{ fontSize: st.winner === CARD_ME ? 'clamp(64px, 22vw, 96px)' : 'clamp(44px, 15vw, 64px)' }}>{st.winner === CARD_ME ? 'WIN!' : 'LOSE'}</b>
          <span className={`relative mt-2 rounded-xl bg-slate-950/70 px-4 py-1 text-center text-[15px] font-black [text-shadow:0_2px_4px_rgba(0,0,0,.8)] ${st.winner === CARD_ME ? 'text-white' : 'text-slate-300'}`} style={JA_LABEL_STYLE}>{st.winner === CARD_ME ? `${who.name}に勝った！` : 'おしかった！ もう1回いってみよう'}</span>
          <span aria-hidden="true" className="absolute bottom-5 right-5 animate-bounce text-[20px] leading-none text-white/80">▼</span>
        </div>
      )}
      {/* 倒れたときの帯(改良の案 B・カゲあつくん 4・9)。番の帯より下・指の操作は帯の外では下へ通す。
          出ているあいだは、まんなかの記録の字を消す(倒れたときの説明の文の上に帯の字が重なって読めなかった。2026-10-27 ソランドくん)。帯が消えると記録が見える */}
      {cutIn && <CardCutIn key={cutIn.key} db={db} cut={cutIn}/>}
      {downBand && !bigCard && !turnBanner && (
        <div key={downBand.key} data-card-down-band={downBand.p === CARD_ME ? 'me' : 'foe'} className="pointer-events-none absolute inset-0 z-[52] flex items-center justify-center"
          style={wide ? { right: 'calc(min(42%, 420px) + 8px)' } : undefined}>
          <button type="button" data-card-fit onClick={() => setDownBand(null)}
            className="mh-card-down-band pointer-events-auto flex w-full flex-col items-center bg-[linear-gradient(90deg,transparent,rgba(185,28,28,.95)_15%,rgba(185,28,28,.95)_85%,transparent)] py-1.5 text-white">
            <span data-card-down-name className="max-w-full px-4 font-black leading-tight tracking-wide" style={{ fontSize: 'clamp(20px, 6.5vw, 28px)', ...JA_LABEL_STYLE }}>{downBand.names.join('・')} ダウン！</span>
            <span className="text-[12px] font-bold tracking-wider text-rose-100">{watch ? `${downBand.p === CARD_ME ? meName : who.name}さん` : downBand.p === CARD_ME ? 'あなた' : '相手'}のモンスター 残り{downBand.left}体</span>
          </button>
        </div>
      )}
      {/* 練習試合でドラの窓が出ているあいだは、番の札を出さない(縦の画面は窓が真ん中寄りにあり、札が窓と「次へ」に重なった) */}
      {turnBanner && !bigCard && !(tutorial && tutSay) && (
        <div key={turnBanner.key} data-card-turn-banner={turnBanner.me ? 'me' : 'foe'} aria-live="polite" className="pointer-events-none absolute inset-0 z-[53] flex items-center justify-center overflow-hidden"
          // 帯が右へ抜ける動きのあいだ、盤の外枠の中身が画面の右へはみ出し、外枠が横へ送られると盤が左へずれたまま戻らなかった(横 844×390・2026-12-09 ソランドくんの点検)。帯は外枠の中だけで動かす
          // 横の画面も画面全体(ふちの光りが盤と手札の境で切れて見えた。2026-10-27 ソランドくん)。練習試合はドラの窓が出ているあいだ札を出さないので、「次へ」にはかからない
          >
          {/* 画面のふちを光らせる(自分=金・相手=青)。相手の番は全体を少し暗く */}
          <span aria-hidden="true" data-card-turn-edge className={`mh-card-turn-edge absolute inset-0 ${turnBanner.me ? 'shadow-[inset_0_0_0_3px_rgba(252,211,77,.9),inset_0_0_40px_rgba(251,191,36,.55)]' : 'bg-slate-950/30 shadow-[inset_0_0_0_3px_rgba(96,165,250,.8),inset_0_0_40px_rgba(59,130,246,.45)]'}`}/>
          {/* 横いっぱいの帯が左からさっと入って、右へ抜ける(2026-10-26 社長 OK の改良の案 A・カゲあつくん 3)。帯をタップで消える */}
          <button type="button" data-card-fit onClick={() => setTurnBanner(null)}
            className={`mh-card-turn-sweep pointer-events-auto relative flex w-full flex-col items-center py-2 text-white ${turnBanner.me ? 'bg-[linear-gradient(90deg,rgba(251,191,36,0),rgba(251,191,36,.96)_12%,rgba(234,88,12,.96)_88%,rgba(234,88,12,0))] shadow-[0_0_30px_rgba(251,191,36,.6)]' : 'bg-[linear-gradient(90deg,rgba(30,64,175,0),rgba(30,64,175,.96)_12%,rgba(190,18,60,.96)_88%,rgba(190,18,60,0))] shadow-[0_0_30px_rgba(96,165,250,.5)]'}`}>
            <span aria-hidden="true" className="text-[11px] font-black tracking-[.4em] text-white/85">{watch ? 'TURN' : turnBanner.me ? 'YOUR TURN' : 'ENEMY TURN'}</span>
            <span data-card-turn-name className="max-w-full px-4 font-black leading-tight tracking-wider [text-shadow:0_3px_0_rgba(0,0,0,.35)]" style={{ fontSize: 'clamp(24px, 8vw, 36px)', ...JA_LABEL_STYLE }}>{turnBanner.me && !watch ? 'あなたのターン' : `${turnBanner.name}のターン`}</span>
          </button>
        </div>
      )}
      {turnSummary && sumOpen && !bigCard && (
        <button type="button" key={turnSummary.key} data-card-turn-summary onClick={() => setTurnSummary(null)}
          // 横の画面は、左の盤のまんなかへ小さく出す(右の手札にかからない。もとは盤の上の段と案内に大きく重なった。QA 2)
          className={`mh-card-big absolute z-[54] overflow-y-auto rounded-2xl border-2 border-rose-300/80 bg-slate-950/95 text-left shadow-2xl ${wide ? 'left-2 top-[34%] max-h-[42%] p-2' : 'inset-x-3 top-[18%] mx-auto max-h-[56%] max-w-md p-3'}`}
          style={wide ? { right: 'calc(min(42%, 420px) + 8px)' } : undefined}>
          <div className="flex items-start gap-2">
            <span data-card-fit className="min-w-0 flex-1 text-[16px] font-black text-rose-200" style={JA_WRAP_STYLE}>{jaWrap(`${who.name}のターンにしたこと`)}</span>
            <span aria-hidden="true" className="shrink-0 text-[16px] font-black leading-none text-slate-400">✕</span>
          </div>
          <ol className="mt-1 space-y-0.5">{turnSummary.lines.map((t, i) => <li key={i} data-card-fit className="text-[13px] font-bold leading-snug text-white" style={JA_WRAP_STYLE}>{i + 1}. {jaWrap(t)}</li>)}</ol>
          <div className="mt-2 flex items-center justify-end gap-2">
            <span role="button" data-card-log-open onClick={(e) => { e.stopPropagation(); setTurnSummary(null); setLogSheet(true); }} className="whitespace-nowrap rounded-lg bg-violet-700 px-2.5 py-1 text-[12px] font-black text-white">記録を見る</span>
          </div>
        </button>
      )}
      {logSheet && <CardTurnLogSheet st={st} meName="あなた" foeName={who.name} tac={tacLog} onClose={() => setLogSheet(false)}/>}
      {tacGlow && (
        <div key={tacGlow.key} data-card-tactic-glow className="pointer-events-none fixed left-1/2 top-[22%] z-[36] w-max max-w-[92vw] -translate-x-1/2 rounded-xl bg-amber-300 px-3 py-1.5 text-center text-[12px] font-black text-slate-950 shadow-[0_0_0_3px_#fff,0_0_18px_6px_rgba(251,191,36,.8)] animate-pulse" style={JA_WRAP_STYLE}>
          <small className="block text-[10px] text-amber-900">{`📜 ${who.name}の戦術カード(${tacGlow.by})`}</small>{jaWrap(tacGlow.line)}
        </div>
      )}
      {discard && <CardDiscardModal db={db} st={st} initial={discard.tab} onDetail={(no) => setDetail(no)} onClose={() => setDiscard(null)}/>}
      {bindAsk && (
        <div data-card-bind-pick className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3" style={cardSafePad('.75rem')} onClick={bindCancel}>
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100" onClick={(e) => e.stopPropagation()}>
            <div className="text-[15px] font-black" style={JA_LABEL_STYLE}>{jaWrap('影縛り: 使えなくする守りのカードを選ぶ')}</div>
            <div className="mt-1 text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('同じ名前のカードは全部、この技に使えなくなります。赤いのは、狙った相手が使える守りです')}</div>
            <div className="mt-2 grid max-h-[50vh] grid-cols-2 gap-1.5 overflow-y-auto">
              {(() => {
                // 狙った子が使える守りを先に(光らせる)。ほかの名前もそのあとに並べる(名指しはどの守りの名前でもよい)
                const tm = bindAsk.target ? st.players[bindAsk.target.p].mons[bindAsk.target.m] : null;
                const can = new Set(Object.values(db.cards).filter((c) => c.ready && cardIsGuardKind(c.kind) && tm && cardUsableBy(c, tm)).map((c) => c.name));
                const all = cardBindNames(db);
                return [...all.filter((x) => can.has(x)), ...all.filter((x) => !can.has(x))].map((name) => ({ name, can: can.has(name) }));
              })().map(({ name, can }) => (
                <button key={name} type="button" data-card-bind-name={name} data-card-bind-usable={can ? '1' : '0'} className={`min-h-[40px] rounded-xl px-2 text-[13px] font-black text-white active:scale-95 ${can ? 'bg-rose-700 ring-1 ring-rose-300' : 'bg-slate-700'}`}
                  onClick={() => { const o = { ...bindAsk, bind: name }; setBindAsk(null); askUse(o); }}>{name}</button>
              ))}
            </div>
            <button type="button" className="mt-2 min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200" onClick={bindCancel}>キャンセル</button>
          </div>
        </div>
      )}
      {tossAsk && (() => {
        const base = tossAsk.base;
        const main = cardOf(db, me.hand[base.hand[0]]);
        const n = tossAsk.picks.length;
        const want = JSON.stringify(tossAsk.picks.slice().sort((a, b) => a - b));
        const pick = cardAttackOptions(db, st).find((x) => x.mon === base.mon && JSON.stringify(x.hand) === JSON.stringify(base.hand) && JSON.stringify(x.target) === JSON.stringify(base.target) && JSON.stringify(x.toss) === want);
        const toggle = (i) => setTossAsk((cur) => (cur ? { ...cur, picks: cur.picks.includes(i) ? cur.picks.filter((x) => x !== i) : [...cur.picks, i] } : cur));
        return (
          <div data-card-toss-pick className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3" style={cardSafePad('.75rem')} onClick={() => setTossAsk(null)}>
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100" onClick={(e) => e.stopPropagation()}>
              <div className="text-[15px] font-black" style={JA_LABEL_STYLE}>{jaWrap(`「${main ? main.name : ''}」で捨てる手札を選ぶ`)}</div>
              <p className="mt-1 text-[12px] font-bold leading-snug text-amber-200" style={JA_WRAP_STYLE}>{jaWrap('捨てた枚数だけ、ダメージが増えます(0枚でも使えます)')}</p>
              <div className="mt-2 grid max-h-[50vh] gap-1.5 overflow-y-auto">
                {handOrder.filter((i) => !base.hand.includes(i)).map((i) => {
                  const c = cardOf(db, me.hand[i]);
                  const on = tossAsk.picks.includes(i);
                  return (
                    <button key={i} type="button" data-card-toss={i} aria-pressed={on} onClick={() => toggle(i)}
                      className={`min-h-[44px] rounded-xl px-2 text-left text-[14px] font-black active:scale-[.98] ${on ? 'bg-rose-600 text-white ring-2 ring-rose-300' : 'bg-slate-700 text-white'}`} style={JA_WRAP_STYLE}>
                      {on ? '✓ ' : ''}{c ? c.name : '?'}
                    </button>
                  );
                })}
              </div>
              <button type="button" data-card-toss-go disabled={!pick} className="mt-2 min-h-[44px] w-full rounded-xl text-[14px] font-black mh-button-primary disabled:opacity-40"
                onClick={() => { setTossAsk(null); if (pick) askUse(pick, true); }}>{n ? `${n}枚捨てて使う(ダメージ+${n})` : '捨てずに使う'}</button>
              <button type="button" className="mt-2 min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200" onClick={() => setTossAsk(null)}>キャンセル</button>
            </div>
          </div>
        );
      })()}
      {splitAsk && (
        <div data-card-split-pick className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3" style={cardSafePad('.75rem')} onClick={() => setSplitAsk(null)}>
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100" onClick={(e) => e.stopPropagation()}>
            <div className="text-[15px] font-black" style={JA_LABEL_STYLE}>{jaWrap(splitAsk.some((o) => o.fuse) ? '合体する2体を選ぶ(左がメイン・右がサブ)' : splitAsk.some((o) => o.emerge) ? '羽化して取りかえる先を選ぶ' : 'ダメージの割り振りを選ぶ')}</div>
            <div className="mt-2 grid max-h-[55vh] gap-1.5 overflow-y-auto">
              {splitAsk.map((o) => (
                <button key={JSON.stringify(o.split || o.fuse || o.emerge)} type="button" data-card-split={o.split ? o.split.join('-') : o.emerge ? o.emerge : `${o.fuse.a}-${o.fuse.b}`} onClick={() => { setSplitAsk(null); askUse(o); }}
                  className="min-h-[44px] rounded-xl bg-slate-700 px-2 text-left text-[14px] font-black text-white active:scale-[.98]">
                  {o.fuse ? `${me.mons[o.fuse.a].name}＋${me.mons[o.fuse.b].name} → ${(cardMonsterOf(db, o.fuse.no) || {}).name || ''}` : o.emerge ? (() => { const m = cardMonsterOf(db, o.emerge) || {}; return `${m.name || ''}(ライフ${m.life || 0}・${m.type === 'air' ? '空中' : '地上'})`; })() : o.split.map((x, j) => (x > 0 ? `${st.players[CARD_CPU].mons[j].name} ${x}` : null)).filter(Boolean).join('・')}
                </button>
              ))}
            </div>
            <button type="button" className="mt-2 min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200" onClick={() => setSplitAsk(null)}>キャンセル</button>
          </div>
        </div>
      )}
      {mode === 'pray' && prayUse && !bigCard && (() => {
        const fc = cardOf(db, st.pendingPray.no);
        return (
          <div data-card-pray className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3" style={cardSafePad('.75rem')}>
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100">
              <div className="text-[15px] font-black" style={JA_LABEL_STYLE}>{jaWrap(`相手が全体カード「${fc ? fc.name : ''}」を出しました`)}</div>
              {fc && <button type="button" onClick={() => setDetail(fc.no)} className="mt-1 block w-full rounded-xl bg-slate-800 px-2 py-1.5 text-left text-[12px] font-bold leading-snug text-slate-200" style={JA_WRAP_STYLE}>{cardJaWrap(fc.text)}</button>}
              <p className="mt-2 text-[12px] font-bold leading-snug text-amber-200" style={JA_WRAP_STYLE}>{jaWrap('「おいのり」を使うと、この全体カードは効かずに捨て札へ行きます')}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" data-card-pray-use onClick={() => step(prayUse)} className="mh-button mh-button-primary min-h-[48px] rounded-xl text-[14px] font-black">おいのりを使う</button>
                <button type="button" data-card-pray-pass onClick={() => step({ type: 'pray' })} className="mh-button min-h-[48px] rounded-xl border border-white/20 bg-slate-800 text-[14px] font-black">使わない</button>
              </div>
            </div>
          </div>
        );
      })()}
      {choice && (
        <div data-card-choose className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3" style={cardSafePad('.75rem')}>
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100">
            <div className="text-[15px] font-black" style={JA_LABEL_STYLE}>{jaWrap(`${choice.from ? `${choice.from}: ` : ''}${choice.title}`)}</div>
            {/* 背の低い縦の画面では2列にして窓の背を低くし、自分の場を見ながら選べるようにする(2026-11-01 点検 F。390×600 で場をほぼ覆っていた) */}
            <div className="mt-2 grid max-h-[55vh] gap-1.5 overflow-y-auto [@media(orientation:portrait)_and_(max-height:700px)]:grid-cols-2">
              {choice.items.map(({ i, no, c }) => (
                <button key={`${i}-${no}`} type="button" data-card-choose-item={i} onClick={() => step({ type: 'choose', pick: i })}
                  className="flex min-h-[48px] items-center gap-2 rounded-xl bg-slate-700 px-2 py-1.5 text-left active:scale-[.98]">
                  <span className="shrink-0 rounded-md bg-indigo-900 px-1.5 py-0.5 text-[11px] font-black">{c ? CARD_KIND_LABEL[c.kind] : '？'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-black text-white">{c ? c.name : 'カード'}</span>
                    {c && <span className="block text-[11px] font-bold text-slate-300">{`ガッツ${c.guts}${c.damage !== null && c.damage !== undefined ? `・ダメージ${c.damage}` : ''}`}</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {guardAsk && (
        <div data-card-guard-ask className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 px-4" style={cardSafePad('.5rem')} onClick={() => setGuardAsk(null)}>
          <div className="w-full max-w-[320px] rounded-2xl border-2 border-sky-300 bg-slate-900 p-3 text-center shadow-[0_8px_24px_#000]" onClick={(e) => e.stopPropagation()}>
            <div className="text-[14px] font-black text-white" style={JA_WRAP_STYLE}>{`「${guardAsk.name}」を使うと`}</div>
            {guardAsk.after !== null && guardAsk.before !== null ? (
              <div data-card-guard-ask-dmg className="mt-1 text-[13px] font-bold text-slate-200">受けるダメージ <span className="text-[18px] font-black text-rose-300 line-through decoration-2">{guardAsk.before}</span> → <span className="text-[24px] font-black text-amber-200">{guardAsk.after}</span></div>
            ) : guardAsk.who ? <div data-card-guard-ask-dmg className="mt-1 text-[15px] font-black text-amber-200" style={JA_WRAP_STYLE}>{guardAsk.who}</div> : null}
            <div className="mt-0.5 text-[12px] font-bold text-amber-100">{`(ガッツ 残り${guardAsk.guts})`}</div>
            <div className="mt-3 flex gap-2">
              <button type="button" data-card-guard-ask-yes className="mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[14px] font-black" onClick={guardYes}>これで守る</button>
              <button type="button" data-card-guard-ask-no className="mh-button min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-800 text-[14px] font-black" onClick={() => setGuardAsk(null)}>キャンセル</button>
            </div>
          </div>
        </div>
      )}
      {confirm && <ConfirmSheet title={confirm.label} message={confirm.kind === 'use' ? 'オプションで確かめないようにもできます' : ''} confirmLabel={confirm.kind === 'use' ? '使う' : '終わる'} onCancel={() => setConfirm(null)} onConfirm={confirmYes}/>}
      {pvpVoid && <CardPvpVoidDialog onExit={() => { finished.current = true; onFinish({ outcome: 'void', st: stRef.current }); }}/>}
      {quit && !tutorial && <ConfirmSheet title="投了しますか？" message={pvp ? '投了すると負けになります' : raid ? 'ここまでに与えたダメージは、レイドに入ります' : `投了すると負けになります(ビートPと${loopRewardWord()}は、倒した相手のモンスターの数に応じて少しだけ)`} confirmLabel="投了する" danger onCancel={() => setQuit(false)} onConfirm={() => { setQuit(false); finished.current = true; if (pvp) CARD_PVP.surrender(); onFinish({ outcome: 'surrender', st }); }}/>}
      {skipAsk && <ConfirmSheet title="結果へ進みますか？" message="ここから最後まで、2人とも戦術カードで一瞬で戦って、結果を出します(この対戦はあとから見返せます)" confirmLabel="結果へ" onCancel={() => setSkipAsk(false)} onConfirm={() => { setSkipAsk(false); skipToEnd(); }}/>}
      {quit && tutorial && <ConfirmSheet title="チュートリアルを飛ばしますか？" message={'ルールの画面からいつでもできます'} confirmLabel="飛ばす" onCancel={() => setQuit(false)} onConfirm={() => { setQuit(false); finished.current = true; onFinish({ outcome: 'tutorialSkip', st }); }}/>}
    </div>
  );
};

// ---- トップ・スターター選び・相手えらび・結果 ----
// 助手の全身絵を、描かれている所(透明でない所)の範囲で枠に合わせて出す。足元を枠の下・まんなかにそろえる
//   ★絵によって周りの透明な余白がちがい(着替えの絵など)、object-contain のままだと小さく左下に出る子がいた(2026-10-24 カゲあつくん)
const CARD_ART_BOX_CACHE = {};
const cardArtBox = (src) => new Promise((resolve) => {
  if (CARD_ART_BOX_CACHE[src]) { resolve(CARD_ART_BOX_CACHE[src]); return; }
  const img = new Image();
  img.onload = () => {
    try {
      const nw = img.naturalWidth, nh = img.naturalHeight;
      const k = Math.min(1, 256 / Math.max(nw, nh));
      const w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
      const d = cx.getImageData(0, 0, w, h).data;
      // 列・行ごとに透明でない点を数え、3点以上ある所だけを範囲にする(絵の端にぽつんと残った点で範囲が広がらないように)
      const col = new Array(w).fill(0), row = new Array(h).fill(0);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { col[x] += 1; row[y] += 1; }
      const MIN = 3;
      let x0 = col.findIndex((n) => n >= MIN), y0 = row.findIndex((n) => n >= MIN);
      let x1 = w - 1 - [...col].reverse().findIndex((n) => n >= MIN), y1 = h - 1 - [...row].reverse().findIndex((n) => n >= MIN);
      if (x0 < 0 || y0 < 0) { x1 = -1; }
      const box = x1 < 0 ? { nw, nh, x: 0, y: 0, w: nw, h: nh } : { nw, nh, x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
      CARD_ART_BOX_CACHE[src] = box; resolve(box);
    } catch (_) { resolve(null); }
  };
  img.onerror = () => resolve(null);
  img.src = src;
});
// 測ってある立ち絵の輪郭(透明な余白を除いた範囲)。canvas で調べられない端末でも枠に合わせるため(2026-10-26 社長「みゅあだけ小さい」)。
//   キーは `${imagePrefix}_${表情}`、値は [絵の幅, 絵の高さ, x, y, 幅, 高さ]。標準の服の絵だけ(着替えの絵には当てない)。
//   絵の大きさ(はじめの2つ)が実際の絵と合うときだけ使う。表は tools/card/card-art-box-build.js が測って書く(cardArtBox と同じ決まり)
const CARD_ART_KNOWN_BOX = Object.freeze({
  // <card-art-known-box> ここから下は tools/card/card-art-box-build.js が書く(手で直さない)
  atsu_angry: [768, 1024, 0, 2, 768, 1022],
  atsu_crying: [768, 1024, 0, 4, 768, 1020],
  atsu_excited: [768, 1024, 0, 4, 768, 1020],
  atsu_happy: [768, 1024, 0, 0, 768, 1024],
  atsu_normal: [768, 1024, 0, 5, 768, 1019],
  atsu_sleep: [576, 768, 21, 0, 527, 599],
  atsu_surprise: [768, 1024, 0, 0, 768, 1024],
  atsu_troubled: [768, 1024, 0, 3, 768, 1021],
  atsu_wink: [768, 1024, 0, 14, 768, 1010],
  dra_angry: [384, 384, 44, 39, 299, 278],
  dra_crying: [384, 384, 47, 45, 291, 269],
  dra_excited: [384, 384, 46, 46, 292, 269],
  dra_happy: [384, 384, 28, 40, 312, 276],
  dra_normal: [384, 384, 45, 42, 293, 273],
  dra_surprise: [384, 384, 25, 39, 313, 278],
  dra_troubled: [384, 384, 45, 43, 294, 272],
  dra_wink: [384, 384, 49, 43, 286, 270],
  erubin_angry: [384, 512, 1, 9, 382, 503],
  erubin_crying: [384, 512, 1, 14, 382, 498],
  erubin_excited: [384, 512, 1, 13, 382, 499],
  erubin_happy: [384, 512, 1, 18, 382, 494],
  erubin_normal: [384, 512, 0, 13, 384, 499],
  erubin_surprise: [384, 512, 1, 16, 382, 496],
  erubin_troubled: [384, 512, 1, 20, 382, 492],
  erubin_wink: [384, 512, 1, 14, 382, 498],
  kiki_angry: [1200, 800, 375, 8, 448, 792],
  kiki_crying: [1200, 800, 375, 11, 447, 789],
  kiki_excited: [1200, 800, 387, 9, 434, 791],
  kiki_happy: [1200, 800, 379, 11, 448, 789],
  kiki_normal: [1200, 800, 372, 13, 471, 787],
  kiki_sleep: [768, 512, 228, 6, 291, 486],
  kiki_surprise: [1200, 800, 373, 8, 456, 792],
  kiki_troubled: [1200, 800, 375, 7, 451, 793],
  kiki_wink: [1200, 800, 382, 5, 446, 795],
  kyuko_angry: [644, 859, 0, 71, 644, 788],
  kyuko_crying: [687, 916, 6, 85, 679, 831],
  kyuko_excited: [690, 921, 0, 0, 690, 921],
  kyuko_happy: [645, 860, 0, 78, 608, 782],
  kyuko_normal: [768, 1025, 0, 95, 726, 930],
  kyuko_sleep: [384, 512, 0, 7, 384, 505],
  kyuko_surprise: [765, 1020, 31, 94, 693, 926],
  kyuko_troubled: [768, 1024, 47, 95, 680, 929],
  kyuko_wink: [694, 926, 0, 86, 687, 840],
  momosuke_angry: [512, 512, 12, 3, 497, 509],
  momosuke_crying: [512, 512, 25, 2, 468, 510],
  momosuke_excited: [512, 512, 10, 6, 502, 506],
  momosuke_happy: [512, 512, 28, 14, 475, 498],
  momosuke_normal: [512, 512, 25, 9, 478, 503],
  momosuke_sleep: [512, 512, 21, 4, 473, 500],
  momosuke_surprise: [512, 512, 18, 7, 486, 505],
  momosuke_troubled: [512, 512, 32, 9, 459, 503],
  momosuke_wink: [512, 512, 0, 7, 512, 505],
  myua_angry: [1200, 800, 312, 37, 596, 763],
  myua_crying: [1200, 800, 313, 37, 595, 763],
  myua_excited: [1200, 800, 312, 39, 596, 761],
  myua_happy: [1200, 800, 287, 33, 607, 767],
  myua_normal: [1200, 800, 312, 36, 596, 764],
  myua_sleep: [768, 512, 162, 15, 389, 420],
  myua_surprise: [1200, 800, 313, 37, 594, 763],
  myua_troubled: [1200, 800, 312, 37, 596, 763],
  myua_wink: [1200, 800, 296, 37, 614, 763],
  sorashido_angry: [384, 512, 51, 37, 309, 475],
  sorashido_crying: [384, 512, 8, 37, 367, 475],
  sorashido_excited: [384, 512, 7, 39, 377, 473],
  sorashido_happy: [384, 512, 29, 38, 314, 474],
  sorashido_normal: [384, 512, 19, 36, 365, 476],
  sorashido_sleep: [384, 512, 6, 27, 374, 485],
  sorashido_surprise: [384, 512, 2, 38, 382, 474],
  sorashido_troubled: [384, 512, 0, 37, 384, 475],
  sorashido_wink: [384, 512, 28, 37, 356, 475],
  'stand-normal/atsu_angry': [286, 280, 38, 4, 200, 276],
  'stand-normal/atsu_crying': [286, 280, 33, 9, 184, 271],
  'stand-normal/atsu_excited': [286, 280, 29, 7, 242, 273],
  'stand-normal/atsu_happy': [286, 280, 25, 6, 208, 274],
  'stand-normal/atsu_normal': [286, 280, 4, 6, 219, 274],
  'stand-normal/atsu_surprise': [286, 280, 17, 4, 214, 276],
  'stand-normal/atsu_troubled': [286, 280, 20, 5, 228, 275],
  'stand-normal/atsu_wink': [286, 280, 20, 6, 263, 274],
  'stand-normal/erubin_angry': [943, 852, 171, 123, 573, 729],
  'stand-normal/erubin_crying': [943, 852, 92, 134, 767, 718],
  'stand-normal/erubin_excited': [943, 852, 10, 10, 823, 842],
  'stand-normal/erubin_happy': [943, 852, 123, 123, 783, 729],
  'stand-normal/erubin_normal': [943, 852, 114, 124, 692, 728],
  'stand-normal/erubin_surprise': [943, 852, 15, 124, 918, 728],
  'stand-normal/erubin_troubled': [943, 852, 41, 135, 781, 717],
  'stand-normal/erubin_wink': [943, 852, 65, 121, 743, 731],
  'stand-normal/kiki_angry': [877, 1000, 102, 11, 615, 989],
  'stand-normal/kiki_crying': [877, 1000, 199, 7, 418, 993],
  'stand-normal/kiki_excited': [877, 1000, 8, 49, 862, 951],
  'stand-normal/kiki_happy': [877, 1000, 177, 14, 425, 986],
  'stand-normal/kiki_normal': [877, 1000, 165, 17, 457, 983],
  'stand-normal/kiki_surprise': [877, 1000, 199, 22, 418, 978],
  'stand-normal/kiki_troubled': [877, 1000, 172, 29, 494, 971],
  'stand-normal/kiki_wink': [877, 1000, 100, 9, 625, 991],
  'stand-normal/kyuko_angry': [747, 1000, 27, 75, 712, 925],
  'stand-normal/kyuko_crying': [747, 1000, 85, 86, 565, 914],
  'stand-normal/kyuko_excited': [747, 1000, 7, 8, 572, 992],
  'stand-normal/kyuko_happy': [747, 1000, 95, 89, 534, 911],
  'stand-normal/kyuko_normal': [747, 1000, 43, 90, 563, 910],
  'stand-normal/kyuko_surprise': [747, 1000, 80, 88, 520, 912],
  'stand-normal/kyuko_troubled': [747, 1000, 102, 93, 508, 907],
  'stand-normal/kyuko_wink': [747, 1000, 63, 89, 593, 911],
  'stand-normal/momosuke_angry': [463, 504, 61, 13, 335, 491],
  'stand-normal/momosuke_crying': [463, 504, 38, 4, 408, 500],
  'stand-normal/momosuke_excited': [463, 504, 19, 13, 429, 491],
  'stand-normal/momosuke_happy': [463, 504, 9, 10, 444, 494],
  'stand-normal/momosuke_normal': [463, 504, 9, 11, 396, 493],
  'stand-normal/momosuke_surprise': [463, 504, 4, 12, 417, 492],
  'stand-normal/momosuke_troubled': [463, 504, 62, 15, 334, 489],
  'stand-normal/momosuke_wink': [463, 504, 36, 12, 422, 492],
  'stand-normal/myua_angry': [842, 1000, 21, 46, 780, 954],
  'stand-normal/myua_crying': [842, 1000, 19, 50, 783, 950],
  'stand-normal/myua_excited': [842, 1000, 19, 50, 783, 950],
  'stand-normal/myua_happy': [842, 1000, 5, 5, 832, 995],
  'stand-normal/myua_normal': [842, 1000, 19, 50, 782, 950],
  'stand-normal/myua_surprise': [842, 1000, 14, 44, 791, 956],
  'stand-normal/myua_troubled': [842, 1000, 13, 44, 791, 956],
  'stand-normal/myua_wink': [842, 1000, 17, 54, 787, 946],
  'stand-normal/sorashido_angry': [945, 998, 13, 13, 920, 985],
  'stand-normal/sorashido_crying': [945, 998, 16, 16, 911, 982],
  'stand-normal/sorashido_excited': [945, 998, 12, 13, 914, 985],
  'stand-normal/sorashido_happy': [945, 998, 13, 13, 914, 985],
  'stand-normal/sorashido_normal': [945, 998, 13, 14, 917, 984],
  'stand-normal/sorashido_surprise': [945, 998, 13, 17, 913, 981],
  'stand-normal/sorashido_troubled': [945, 998, 15, 12, 911, 986],
  'stand-normal/sorashido_wink': [945, 998, 16, 12, 917, 986],
  // </card-art-known-box>
});
const cardArtBoxOf = (v) => (Array.isArray(v) && v.length === 6 ? { nw: v[0], nh: v[1], x: v[2], y: v[3], w: v[4], h: v[5] } : null);
// その助手の標準の服の絵のときだけ、測ってある輪郭を返す(着替え・まだ大きい絵の無い助手は null)
const cardArtKnownBox = (who, expression, src) => {
  if (!who || !who.imagePrefix || !who.imageDir || typeof assistantExpressionName !== 'function') return null;
  const ex = assistantExpressionName(who, expression);
  const file = `${who.imageDir}/${who.imagePrefix}_${ex}.PNG`; // 胸像は WebP(r1126-119 追記1)。どちらの名前でも同じ絵
  return (src === file || (typeof assistantArtFile === 'function' && src === assistantArtFile(file))) ? cardArtBoxOf(CARD_ART_KNOWN_BOX[`${who.imagePrefix}_${ex}`]) : null;
};
// 絵の場所から、どの助手のどの表情の標準の絵かを見つけて、測ってある輪郭を返す(呼ぶ側で指定しなくてよい)
const cardArtKnownBoxBySrc = (src) => {
  if (typeof src !== 'string' || typeof ASSISTANTS === 'undefined' || !Array.isArray(ASSISTANTS)) return null;
  for (const who of ASSISTANTS) {
    const head = who && who.imageDir && who.imagePrefix ? `${who.imageDir}/${who.imagePrefix}_` : '';
    if (head && src.startsWith(head) && /\.(?:PNG|webp)$/.test(src)) return cardArtKnownBox(who, src.slice(head.length).replace(/\.(?:PNG|webp)$/, ''), src);
  }
  // 全身画から切り出した立ち絵(ふだんの服・助手の絵の stand-normal/<接頭辞>_<表情>.png)。表のキーは 'stand-normal/<接頭辞>_<表情>'
  const sm = /(?:^|\/)(stand-normal\/[a-z]+_[a-z]+)\.(?:png|webp)(?:\?.*)?$/.exec(src);
  return sm ? cardArtBoxOf(CARD_ART_KNOWN_BOX[sm[1]]) : null;
};
// 測ってある輪郭が、読み込んだ絵の大きさと合うか(絵が差し替わっていたら使わない)
const cardArtKnownBoxFor = (src, known) => new Promise((resolve) => {
  if (!known) { resolve(null); return; }
  const img = new Image();
  img.onload = () => resolve(img.naturalWidth === known.nw && img.naturalHeight === known.nh ? known : null);
  img.onerror = () => resolve(null);
  img.src = src;
});
// 絵の場所から、その助手の顔の点(頭のてっぺん・目・顎・顔の大きさ)を引く。助手の絵でなければ null。着替えの絵は着替えの行(56-assistant-life-house.jsx の表)
const cardArtFaceBySrc = (src) => {
  if (typeof src !== 'string' || typeof ASSISTANTS === 'undefined' || !Array.isArray(ASSISTANTS) || typeof assistantLifeStandFace !== 'function') return null;
  const m = /\/([a-z]+)_[a-z]+\.(?:png|webp)$/i.exec(src.split('?')[0]);
  const who = m ? ASSISTANTS.find((x) => x && x.imagePrefix === m[1]) : null;
  if (!who || /\/(face|temp)\//.test(src)) return null;
  try { return assistantLifeStandFace(who.id, src); } catch (_) { return null; }
};
// knownBox … 測ってある輪郭(cardArtKnownBox)。渡さなくても、標準の服の絵なら絵の場所から引く(cardArtKnownBoxBySrc)。あれば canvas で調べずに使う
// 枠の大きさが決まったとき・変わったとき(画面の向き・大きさ)も ResizeObserver で合わせ直す(最初に 0 だと合わせないままだった)
const CardAssistantArt = ({ src, alt, className = '', style = null, knownBox = null }) => {
  const ref = useRef(null);
  const [box, setBox] = useState(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    let alive = true;
    setBox(null);
    void cardArtKnownBoxFor(src, knownBox || cardArtKnownBoxBySrc(src)).then((known) => (known ? { ...known, known: true } : cardArtBox(src))).then((b) => { if (alive) setBox(b || null); });
    return () => { alive = false; };
  }, [src]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setSize((cur) => (cur.w === el.clientWidth && cur.h === el.clientHeight ? cur : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = (() => {
    const W = size.w, H = size.h;
    if (!box || !W || !H) return null;
    // 幅は枠の 1.2 倍まではみ出してよい(2026-11-15 立ち絵を左右を切らない形にしたので、腕を広げた絵が広くなる。幅で縮めると高さが枠より1割ほど小さくなった)
    const sc = Math.min(H / box.h, (W * 1.2) / box.w);
    // 顔の大きさをそろえる(2026-11-11 社長「助手の立ち絵も見直して、使う場面全部でうまく表示させるようにして」)。
    //   描かれている範囲いっぱいに収めるだけだと、羽や大きな耳のある絵(みゅあ・ももすけ)は顔が小さく、助手ごとに顔の大きさが 1.7〜2.8倍ちがった。
    //   助手ライフの場面と同じ顔の点の表(assistantLifeStandFace)と決まり(assistantLifeStandRule)で、頭(てっぺんから顎)を枠の高さの 44%・頭のてっぺんを上から 12〜30% に置く(2026-11-15 18%→12%: きゅうこの絵が欄より1割以上小さくなっていた)。
    //   羽・肩は枠の外へ出てよい(顔は切らない)。今までの収め方より小さくなる絵(ソラシド・えるびん・きゅうこ)と、顔だけの絵(ドラ)は今までどおり
    const face = cardArtFaceBySrc(src);
    if (face && !face.head && typeof assistantLifeStandRule === 'function') {
      const lb = { t: box.y / box.nh, b: (box.y + box.h) / box.nh, l: box.x / box.nw, r: (box.x + box.w) / box.nw, ar: box.nw / box.nh };
      const U = Math.min(H * 0.44, W * 0.95);
      const r = assistantLifeStandRule({ face, box: lb, F: U / ASSISTANT_LIFE_STAND_FACE_LEN, topY: H * Math.max(0.12, Math.min(0.3, (face.above || 0) * 0.32)), cx: W / 2 }); // 魔女の帽子・大きな耳の着替え(above のある絵)は、頭を少し下げて飾りを入れる
      if (r && r.width > box.nw * sc * 1.02) {
        const dy = Math.max(0, H - r.visBottom); // 体が枠の下まで届かない絵は、下の端にそろえる
        const visW = (lb.r - lb.l) * r.width;
        const byFace = { width: r.width, left: r.left, top: r.top + dy, artH: Math.round(Math.min(H, r.visBottom + dy) - Math.max(0, r.visTop + dy)), artW: Math.round(Math.min(W, visW)), byFace: true };
        // 顔で置いた絵が、高さも幅も枠の 92% に届かない(上が空いて小さく見える)ときは、枠いっぱいに収める今までの置き方にする
        //   (2026-11-15 左右を切らない立ち絵で、腕を広げたきゅうこがこうなった)
        if (byFace.artH >= H * 0.92 || byFace.artW >= W * 0.92) return byFace;
      }
    }
    return { width: box.nw * sc, left: W / 2 - (box.x + box.w / 2) * sc, top: H - (box.y + box.h) * sc, artH: Math.round(box.h * sc), artW: Math.round(box.w * sc) };
  })();
  return (
    <div ref={ref} data-card-assistant-art data-card-art-known={box && box.known ? '1' : undefined} data-card-art-h={fit ? fit.artH : undefined} data-card-art-w={fit ? fit.artW : undefined} data-card-art-by-face={fit && fit.byFace ? '1' : undefined} className={`relative shrink-0 overflow-hidden ${className}`} style={style || undefined}>
      {fit
        ? <img src={src} alt={alt} draggable={false} className="absolute max-w-none" style={{ width: `${fit.width}px`, left: `${fit.left}px`, top: `${fit.top}px` }}/>
        : <img src={src} alt={alt} draggable={false} className="h-full w-full object-contain object-bottom"/>}
    </div>
  );
};

// 助手と対戦の曲の並びを直す行(オプション。2026-10-26)。list … 曲idの並び(1〜5)。onChange(新しい並び) … 直すたびに呼ぶ(保存するかは呼ぶ側)
// 同じ曲は選べない(ほかの行で使っている曲は一覧に出さない)。1曲だけのときは外せない(0曲にしない)
const CardPlaylistRows = ({ list, onChange, bgmPreview, tag }) => {
  const tracks = typeof BGM_TRACKS !== 'undefined' ? BGM_TRACKS : [];
  // 一覧に出すのは bgmListedTracks の曲だけ(公開を止めている曲・時刻前の曲は出さない)。いま選んでいる曲(keep)は消さずに残す
  const listed = (t) => typeof bgmTrackListed !== 'function' || bgmTrackListed(t);
  const choices = (keep) => tracks.filter((t) => t.id === keep || (listed(t) && !list.includes(t.id)));
  const selectClass = 'min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-2 py-2 text-xs text-white';
  // ランダム(選べる曲ぜんぶから、毎回ちがう順で)。並びは [CARD_BGM_RANDOM] の1つだけ
  if (list.length === 1 && list[0] === CARD_BGM_RANDOM) {
    return (
      <div data-card-playlist-rows={tag} data-card-playlist-count={1} data-card-playlist-random>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="min-w-0 flex-1 rounded-xl border border-amber-300/50 bg-amber-500/15 px-2 py-2 text-[12px] font-black text-amber-100" style={JA_LABEL_STYLE}>{jaWrap('🔀 ランダム(選べる曲全部から、毎回ちがう順で)')}</span>
          {bgmPreview && <button type="button" data-card-playlist-preview={CARD_BGM_RANDOM} onClick={() => { if (bgmPreview.playing) bgmPreview.stop(); else { const one = cardBgmRandomOne(); if (one) bgmPreview.toggle(one); } }} className="min-h-[44px] min-w-[52px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black">{bgmPreview.playing ? '停止' : '試聴'}</button>}
        </div>
        <button type="button" data-card-playlist-random-off onClick={() => onChange([tracks[0] ? tracks[0].id : ''].filter(Boolean))} className="mt-1.5 min-h-[44px] w-full rounded-xl bg-slate-700 px-2 text-[11px] font-black text-white">{jaWrap('ランダムをやめて、曲を選ぶ')}</button>
      </div>
    );
  }
  return (
    <div data-card-playlist-rows={tag} data-card-playlist-count={list.length}>
      <ol className="mt-1 space-y-1.5">
        {list.map((id, i) => (
          <li key={`${i}-${id}`} data-card-playlist-row={id} className="flex items-center gap-1.5">
            <span className="w-4 shrink-0 text-center text-[11px] font-black text-slate-400">{i + 1}</span>
            <select data-card-playlist-change={i} aria-label={`${i + 1}曲目を変える`} value={id} className={selectClass}
              onChange={(e) => { const next = [...list]; next[i] = e.target.value; onChange(next); }}>
              {choices(id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {bgmPreview && <button type="button" data-card-playlist-preview={id} onClick={() => bgmPreview.toggle(id)} className="min-h-[44px] min-w-[52px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black">{bgmPreview.playing === id ? '停止' : '試聴'}</button>}
            <button type="button" data-card-playlist-remove={i} aria-label={`${i + 1}曲目を外す`} disabled={list.length <= 1} onClick={() => onChange(list.filter((_, k) => k !== i))}
              className={`min-h-[44px] min-w-[44px] shrink-0 rounded-xl px-1 text-xs font-black ${list.length <= 1 ? 'bg-slate-800 text-slate-600' : 'bg-rose-800/80 text-white'}`}>外す</button>
          </li>
        ))}
      </ol>
      {list.length < CARD_PLAYLIST_MAX
        ? <select data-card-playlist-add aria-label="曲を足す" value="" className={`mt-1.5 w-full ${selectClass}`} onChange={(e) => { if (e.target.value) onChange([...list, e.target.value]); }}>
            <option value="">{`＋ 曲を足す(あと${CARD_PLAYLIST_MAX - list.length}曲)`}</option>
            {choices(null).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        : <p data-card-playlist-full className="mt-1.5 text-[10px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(`入れられるのは${CARD_PLAYLIST_MAX}曲までです`)}</p>}
      <button type="button" data-card-playlist-random-on onClick={() => onChange([CARD_BGM_RANDOM])} className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300/50 bg-slate-900 px-2 text-[11px] font-black text-amber-100">{jaWrap('🔀 ランダムにする(選べる曲全部から)')}</button>
    </div>
  );
};

// onQuickLoops(loops) … 1戦ぶんをクイック周回の周回クリアとして配る(60-app の awardCardQuickLoops。裏で回していればその周回へ、いなければ AUTO設定のクイックへ)。配れたら配った中身、配れなければ null
// quickRun … 裏のクイック∞周回のようす({ live, loops, stopped, xp, gold, info }。60-app の cardQuickRunView)。周回をしていなければ null。対戦中は盤のヘッダーに「⚔ ◯周目」だけ出す
// onOpenMarket … マーケットの「MFバトルカード」の売り場へ(60-app)
// topAssistant … トップに出す助手の立ち絵とひとこと({ id, name, accent, image, text }。60-app が場面 cardTop から選ぶ)
// rank … ランキング({ send: 送ってよいか, profile: { name, icon, frame }, renderBreederIcon })。送るのは公開後のふつうの対戦だけ
// bgmPreview … オプションの BGM の試聴({ toggle(曲id), stop(), playing: 鳴らしている曲id }。60-app の BGM アレンジと同じもの)。オプションを閉じたら止める
// onBgm(曲id か 曲idの並び) … 鳴らす曲。助手と対戦だけ並び(2曲以上なら 60-app が全部を1回ずつシャッフルで流す)
// バトルカードのトップの上の帯(60-app の renderCardQuickRunStrip)の「詳細」を押したときの窓(2026-10-26 社長「横の経験値とかを詳細ボタンの中に入れればいいよ」)。
// 数は帯・対戦の盤と同じ所(60-app の cardQuickRunView)から読む。描くのは 60-app(帯と同じ所)
// quickRun … { live, loops, stopped, xp, gold, difficulty, info:{ wave, reason } } か null(一度も回していない)
// 助手ライフの裏クイック(2026-11-08)でも同じ窓を使う。todayLoops に null を渡すと「今日バトルカードで足した周回」の行を出さず、note を渡すと下の説明を差し替える(カードからは今までどおり)
const CardQuickRunDetail = ({ quickRun, autoReady, autoDifficulty, todayLoops = 0, onClose, note = null }) => {
  const live = !!quickRun && !quickRun.stopped;
  const row = (label, value, tone = 'text-white') => (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/10 py-1.5 last:border-b-0">
      <span className="shrink-0 text-[11px] font-black text-slate-400">{label}</span>
      <span className={`min-w-0 text-right text-[13px] font-black ${tone}`} style={JA_LABEL_STYLE}>{typeof value === 'string' ? jaWrap(value) : value}</span>
    </div>
  );
  const wave = quickRun && quickRun.info && quickRun.info.wave;
  return (
    <div data-card-quick-detail className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 p-4 landscape:py-2" style={cardSafePad('.5rem')} role="dialog" aria-modal="true" aria-label="クイック周回" onClick={onClose}>
      <div className="w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-fuchsia-400/60 bg-slate-900 p-4 text-white shadow-2xl landscape:p-3" style={{ maxHeight: 'calc(100% - 8px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-xl">⚔</span>
          <b className="flex-1 text-[16px] font-black">クイック周回</b>
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-black ${!quickRun ? 'border-white/20 text-slate-300' : live ? 'border-fuchsia-300/50 text-fuchsia-100' : 'border-rose-400/70 text-rose-200'}`}>{!quickRun ? '回していません' : live ? `${quickRun.loops}周目` : '止まっています'}</span>
        </div>
        <div className="mt-2 rounded-2xl bg-black/30 px-3 py-1">
          {row('いまのようす', !quickRun ? 'いまは回していません' : live ? `回しています(WAVE ${wave || 1}/10)` : '止まっています', live ? 'text-fuchsia-100' : !quickRun ? 'text-slate-300' : 'text-rose-200')}
          {quickRun && !live && quickRun.info && quickRun.info.reason && row('止まった理由', quickRun.info.reason, 'text-rose-200')}
          {row('難易度', (quickRun && quickRun.difficulty) || autoDifficulty || 'AUTO設定でまだ決まっていません', (quickRun && quickRun.difficulty) || autoDifficulty ? 'text-white' : 'text-amber-200')}
          {quickRun && row('何周目', `${quickRun.loops}周目`)}
          {quickRun && row('この周回でふえたダイヤ', `+${(quickRun.gold || 0).toLocaleString()}`, 'text-emerald-200')}
          {quickRun && row('この周回でふえた経験値', `+${(quickRun.xp || 0).toLocaleString()}`, 'text-emerald-200')}
          {todayLoops !== null && row('今日バトルカードで足した周回', `${(todayLoops || 0).toLocaleString()}周ぶん`, 'text-sky-100')}
        </div>
        <p className="mt-2 text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(note || (autoReady || quickRun
          ? 'フリー対戦・マルチで戦うと、その分がクイック周回として足されます。裏で回しているときは、いまの周回が進みます。'
          : 'AUTO設定で、勇者モン・配置距離・難易度の3つを決めると、戦った分がクイック周回として足されます。'))}</p>
        <button type="button" data-card-quick-detail-close onClick={onClose} className="mh-button mt-3 min-h-[44px] w-full rounded-2xl border border-white/15 bg-slate-800 text-[14px] font-black text-white active:scale-[.98]">閉じる</button>
      </div>
    </div>
  );
};
// ---- 途中で閉じた助手との対戦(2026-10-26 社長「負け扱いにする」) ----
// 助手と対戦を始めたときに印(新しいキー mh_card_cpu_open_v1)を書き、ふつうに終わったら結果と同じ取引で消す。
// 次に開いたとき、印が残っていて beat(対戦の画面が生きていた時刻)が古ければ、投了と同じ計算で数え、同じ取引で印を消す(二重に数えない)。
// beat が新しいあいだは、ほかのタブで対戦中とみて数えない
const CARD_CPU_OPEN_KEY = 'mh_card_cpu_open_v1';
// 助手と対戦で前に選んだ難易度(2026-10-29 社長「最初の位置をイージーではなく前に選んだものに」)。'easy'〜'master' の文字だけ。
// 無い・壊れている・まだ開いていない難易度なら、今までどおりイージー
const CARD_LAST_LEVEL_KEY = 'mh_card_last_level_v1';
// 設定「助手と対戦の最初の強さ」(2026-10-29 社長「設定でいじれるように」)。'last'(前に選んだもの・既定)か 'easy'〜'master'。無い・壊れているときは 'last'
const CARD_START_LEVEL_KEY = 'mh_card_start_level_v1';
const cardNormalizeStartLevel = (v) => (typeof v === 'string' && (v === 'last' || CARD_LEVEL_ORDER.includes(v)) ? v : 'last');
// 最初の強さを決める。pref … 設定 / last … 前に選んだもの / isOpen(lv) … 開いているか。開いていなければ開いている中でいちばん近い強さ(同じ近さなら弱いほう)、無ければ EASY
const cardStartLevelOf = (pref, last, isOpen) => {
  const want = pref === 'last' ? (typeof last === 'string' && CARD_LEVEL_ORDER.includes(last) ? last : 'easy') : pref;
  if (isOpen(want)) return want;
  const i = CARD_LEVEL_ORDER.indexOf(want);
  const open = CARD_LEVEL_ORDER.filter(isOpen).sort((a, b) => (Math.abs(CARD_LEVEL_ORDER.indexOf(a) - i) - Math.abs(CARD_LEVEL_ORDER.indexOf(b) - i)) || (CARD_LEVEL_ORDER.indexOf(a) - CARD_LEVEL_ORDER.indexOf(b)));
  return open[0] || 'easy';
};
const CARD_START_LEVEL_OPTIONS = Object.freeze([{ id: 'last', label: '前に選んだもの' }, ...CARD_LEVEL_ORDER.map((lv) => ({ id: lv, label: null }))]);
const CARD_CPU_OPEN_BEAT_MS = 5000;
const CARD_CPU_OPEN_STALE_MS = 15000;
const cardNormalizeCpuOpen = (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  if (typeof v.id !== 'string' || !v.id || typeof v.who !== 'string' || !CARD_LEVEL_ORDER.includes(v.level)) return null;
  const n = (x) => (Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
  const f = v.facts && typeof v.facts === 'object' ? v.facts : {};
  return { id: v.id, who: v.who, level: v.level, rankable: v.rankable === true, at: n(v.at), beat: n(v.beat), facts: { ownTurns: n(f.ownTurns), kos: n(f.kos) } };
};
// 対戦の見出し・結果に出す強さの名前。登録デッキが相手なら、そのデッキの賢さの段(GRAND MASTER・HELL・LEGEND まで。2026-10-30 社長)
const cardBattleLevelLabel = (level, share) => (share && typeof cardShareSmartLevel === 'function' ? CARD_SHARE_SMART_LABEL[cardShareSmartLevel(share.tactics)] : CARD_LEVEL_LABEL[level]) || '';
// オートのごほうびの残りの札と「🎫 セッション券で+」のボタン(わけは 96 の cardAutoTicketBlock。96 は検査がブラウザなしで動かすので、画面の部品はここに置く)(結果の画面・デッキえらびで使い回す。2026-11-07 社長「ここに残りのごほうび回数とこの場でセッション券で増やすボタンもほしい」)。
//   info … cardAutoRewardLoad の { left, extra, extraLeft }(読み込み中は null)。残りが0のときだけ目立たせ、残りがあるときは控えめにする。
//   押すと onAdd(84 で下の CardAutoTicketSheet を開く)。押せないときは、わけをひとこと出す
const CardAutoRewardBar = ({ info, tickets, onAdd, note = '' }) => {
  if (!info || !Number.isInteger(info.left)) return null;
  const total = CARD_AUTO_REWARD_DAY_MAX + (Number.isInteger(info.extra) ? info.extra : 0);
  const empty = info.left <= 0;
  const why = cardAutoTicketBlock({ left: info.left, tickets, extraLeft: info.extraLeft });
  return (
    <div data-card-auto-reward-bar={empty ? 'empty' : 'left'} className="mt-2">
      <div className="flex items-stretch gap-1.5">
        {/* 2026-12-06 束5: 🤖🎫 と光るふちをやめた。残りが0のときは数字を赤に、券のボタンを主の板に(残りがあるときは薄い板) */}
        <div data-card-auto-reward-left={info.left} className="flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-white/15 bg-black/30 px-2 py-1">
          <small className="block text-[11px] font-bold leading-tight text-slate-400">オートのごほうび</small>
          <b className={`block whitespace-nowrap text-[16px] font-black leading-tight tabular-nums ${empty ? 'text-red-400' : 'text-white'}`}>残り {info.left}<span className="text-[11px] text-slate-400"> / {total}回</span></b>
        </div>
        <PlateButton thin={!empty} data-card-auto-ticket disabled={!!why} className="shrink-0 fit" onClick={() => { Audio_.fgSe.tap(); if (typeof onAdd === 'function') onAdd(); }}>券でふやす</PlateButton>
      </div>
      {why && <span data-card-auto-ticket-why className="mt-1 block text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(why)}</span>}
      {note && <span data-card-auto-ticket-note className="mt-1 block text-[11px] font-black text-emerald-200" style={JA_WRAP_STYLE}>{jaWrap(note)}</span>}
    </div>
  );
};
// セッション券を何枚使うかを選ぶ窓(2026-11-07 社長「複数枚できるようにして」)。数はゲーム共通の QuantityStepper(−10/−1/打ち込み/+1/+10/MAX)。
//   打ち込み欄は全角数字・小数・空欄を安全に読む(41 の CountInput。#4656 の cardCupReadCount と同じ読み方)。
//   選べる最大は「持っている券」と「今日あとふやせる回数」の小さいほう。確定の前に、使ったあとの数を見せる
const CardAutoTicketSheet = ({ info, tickets, busy = false, onUse, onClose }) => {
  const have = Number.isInteger(tickets) && tickets > 0 ? tickets : 0;
  const extraLeft = info && Number.isInteger(info.extraLeft) ? Math.max(0, info.extraLeft) : 0;
  const left = info && Number.isInteger(info.left) ? info.left : 0;
  const max = Math.min(have, extraLeft);
  const [count, setCount] = React.useState(1);
  const k = Math.min(Math.max(1, count), Math.max(1, max));
  // 枚数の欄が空・0 のあいだは、見積もりを0枚で出し、使わせない(41-screen-ui.jsx の useCountGuard)
  const countGuard = useCountGuard(), q = countGuard.short ? 0 : k;
  const why = cardAutoTicketBlock({ left, tickets: have, extraLeft });
  // 横向き(端末の横・縦横ボタンで回した横の両方。28 の orientationIsLandscape)は高さが390pxほどしかないので、説明を省いて詰める。
  //   窓の器(41 の ModalFrame)は真ん中寄せなので、はみ出すと題と「やめる」が切れる(2026-11-07 止め絵で見つけた)
  const wide = typeof orientationIsLandscape === 'function' && orientationIsLandscape();
  return (
    <ModalFrame label="セッション券でごほうびをふやす" onClose={busy ? undefined : onClose} zIndex={MODAL_Z.confirm}>
      <div data-card-auto-ticket-ask={wide ? 'wide' : 'tall'}>
        <h3 className="text-center text-base font-black leading-snug text-amber-200" style={JA_LABEL_STYLE}>{jaWrap('セッション券でごほうびをふやす')}</h3>
        {!wide && <p className="mt-2 text-[12px] font-bold leading-relaxed text-slate-200" style={JA_WRAP_STYLE}>{jaWrap('1枚で、オートで挑むの今日のごほうびが1回ふえます。ふやしたぶんは今日(朝4時まで)だけ使えます。')}</p>}
        <div className={`${wide ? 'mt-1.5' : 'mt-3'} grid grid-cols-2 gap-2 text-center`}>
          <div className={`rounded-xl bg-slate-900 ${wide ? 'px-2 py-1' : 'p-2'}`}><small className="block text-[10px] font-bold text-slate-400">持っているセッション券</small>
            <b data-card-auto-ticket-count={have} className={`${wide ? 'text-[14px]' : 'text-[16px]'} font-black tabular-nums`}>{have}枚</b></div>
          <div className={`rounded-xl bg-slate-900 ${wide ? 'px-2 py-1' : 'p-2'}`}><small className="block text-[10px] font-bold text-slate-400">今日あとふやせる</small>
            <b data-card-auto-ticket-extra-left={extraLeft} className={`${wide ? 'text-[14px]' : 'text-[16px]'} font-black tabular-nums`}>{extraLeft}回</b></div>
        </div>
        {why ? <p data-card-auto-ticket-why className="mt-3 text-center text-[12px] font-black text-rose-200" style={JA_WRAP_STYLE}>{jaWrap(why)}</p> : (<>
          <div data-card-auto-ticket-pick={k}><QuantityStepper value={k} max={max} onChange={setCount} onShort={countGuard.onShort} unit="枚"/></div>
          <p data-card-auto-ticket-preview role={countGuard.note ? 'alert' : undefined} className={`mt-2 flex items-center justify-center rounded-xl border px-2 py-1.5 text-center text-[13px] font-black ${wide ? '' : 'min-h-[52px]'} ${countGuard.note ? 'border-red-300/40 bg-red-950/60 text-red-200' : 'border-emerald-300/40 bg-emerald-950/60 text-emerald-100'}`} style={JA_WRAP_STYLE}>
            <span>{jaWrap(countGuard.note ? '1枚以上を入れてください' : `券 ${q}枚 → オートのごほうび +${q}回(残り ${left + q}回になります)`)}</span></p>
        </>)}
        <div className={`${wide ? 'mt-2' : 'mt-3'} grid ${wide && !why ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
          {!why && <button type="button" data-card-auto-ticket-use={k} disabled={busy} {...countGuard.press} onClick={countGuard.guard(() => { if (typeof onUse === 'function') onUse(k); })} className="mh-button mh-button-primary min-h-[48px] rounded-2xl font-black active:scale-[.98] disabled:opacity-50">{`${q}枚使って+${q}回`}</button>}
          <ModalCloseButton onClick={onClose} disabled={busy} label="キャンセル"/>
        </div>
      </div>
    </ModalFrame>
  );
};
const CardBattleScreen = ({ screen, onNavigate, onExit, onHomeRefreshNavigate = null, exitLabel = '戻る', seenStoryIds = [], debug = false, cupItems = null, onBgm, onQuickLoops, onOpenMarket, topAssistant = null, rank = null, bgmPreview = null, quickRun = null, quickAutoReady = false, onSettings = null, sessionTickets = null, onUseSessionTicket = null, raidChallenge = null }) => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  const [save, setSave] = useState(null);
  const [view, setView] = useState('top');
  // オプション「パックを開ける演出」(87 の cardPackFxOn。保存は mh_card_pack_fx_v1。カードの設定 mh_card_settings_v1 とは別)
  const [packFx, setPackFx] = useState(cardPackFxOn);
  useRefreshCardTint(); // 新しい見た目のときだけ、カードの画面の石を藍色にする印(42-refresh-g.jsx)
  const [tacticsBack, setTacticsBack] = useState('mode'); // 戦術カードの画面から戻る先(97。みんなのデッキから来たら share)
  const [cupOpenId, setCupOpenId] = useState(null); // 個人杯(99-card-cup)で見ていた杯。デッキ登録から戻ったときに開き直す
  const [tourHome, setTourHome] = useState(null); // HOME の公式杯の札・プロフィールの記録から来た大会。戻ると来た所へ帰る
  const [tourTab, setTourTab] = useState(null); // そのとき最初に開くタブ(プロフィールの「結果を見る」は 'result')
  // オプションの「助手と対戦」の曲の並び: 直している助手と、全員へ写すときの下書き({ list, confirm })
  const [plWho, setPlWho] = useState(null);
  const [plCopy, setPlCopy] = useState(null);
  // 試聴は、オプションを閉じたら・この画面を出たら止める(試聴の曲がほかの画面に残らない)
  const bgmPreviewRef = useRef(bgmPreview);
  bgmPreviewRef.current = bgmPreview;
  const stopBgmPreview = () => { const p = bgmPreviewRef.current; if (p && p.playing && p.stop) p.stop(); };
  useEffect(() => { if (view !== 'options') { stopBgmPreview(); setPlCopy(null); } }, [view]);
  useEffect(() => () => stopBgmPreview(), []);
  // カードランクの行を全国ランキングへ(96 の cardRankPut)。開いたときに1回だけ。公開後・デバッグでない人だけ。送れなくても何もしない
  useEffect(() => { if (rank && rank.send && !debug && typeof cardRankPut === 'function') void cardRankPut(rank.profile); }, []);
  // トップの右上に出すカードランクの札(押すと詳しい所)。トップに戻るたびに読み直す(対戦で上がったぶん)
  const [rankXp, setRankXp] = useState(null);
  const [rankOpen, setRankOpen] = useState(false);
  useEffect(() => { if (view === 'top' && typeof cardTacticsLoad === 'function') void cardTacticsLoad().then((d) => setRankXp(d.level.xp)).catch(() => {}); }, [view]);
  // 助手の3つのデッキ(83-card-ai-deck.jsx): トップを開いたとき、時期が来た助手を裏で組み直す(対戦の前・待たせない所)。印が偽なら何もしない
  useEffect(() => { if (view === 'top' && cardGrowStyleOn() && typeof cardAiDeckRunDue === 'function') void cardAiDeckRunDue().catch(() => {}); }, [view]);
  // 相手えらびを開いたら、保存した3つのデッキを読んでおく(家の部屋から直に来たときも、対戦の前に読み終える)
  useEffect(() => { if (view === 'foe' && cardGrowStyleOn() && typeof cardLoadAiRecipe === 'function') void cardLoadAiRecipe().catch(() => {}); }, [view]);
  // ほかの画面の招待の知らせで「参加する」を押してきたら、マルチの入口を開く(入口が合言葉の部屋へ入る。91 の CARD_PVP_JOIN)
  //   入る前にデッキを選ぶ画面を挟む(2026-10-29 社長 案C)。知らせの番号は CARD_PVP_JOIN に残っていて、入口を開いたときに入口が拾う
  useEffect(() => { const go = (c) => { if (c) { setDeckPick({ next: 'pvp' }); setView('deckPick'); } }; go(CARD_PVP_JOIN.peek()); return CARD_PVP_JOIN.on(go); }, []);
  // 招待の部屋を開いたままほかの画面にいて、上の帯の「戻る」「対戦へ」を押してきたら、部屋(マルチの入口)を開く(91 の CARD_PVP_BACK・2026-10-30)
  useEffect(() => { const go = () => { if (CARD_PVP_BACK.take()) setView('pvp'); }; go(); return CARD_PVP_BACK.on(go); }, []);
  // 対戦の前のデッキ選び(87-card-deck-pick.jsx)。next … 'cpu'(助手と対戦。pick は相手と難易度) / 'pvp'(マルチの入口へ)
  const [deckPick, setDeckPick] = useState(null);
  // レイドのボスと戦う(クリスマスイベント 2026・82-card-raid-core.jsx)。raid … いま挑んでいる挑戦(レイド画面から来た raidChallenge か、デバッグの試し)
  //   挑戦の口: { tierIndex, tierName, onStart() → 真なら始める(回数を使う)・onResult(結果) → 送った結果・onClose() → レイド画面へ戻る }
  //   raidDone … 終わった1戦の結果(与ダメージ・換算・送れたか)。結果の画面(view 'raidResult')が読む
  const [raid, setRaid] = useState(null);
  const [raidDone, setRaidDone] = useState(null);
  const raidStartingRef = useRef(false);   // 始める途中(回数を使っている間)に二度押しさせない
  useEffect(() => {
    if (!raidChallenge || !save) return;
    setRaidDone(null);
    setRaid(raidChallenge);
    // スターターをまだ受け取っていない人は、デッキが無いので挑めない(レイド画面へ戻す)
    // スターターをまだ受け取っていない人は、スターター選びへ。受け取ったら、そのままボス戦のデッキえらびへ進む(戻るとレイド画面へ。2026-11-27 開幕前の点検 r1126-061)
    if (!save.starter) { setNotice('スターターを受け取ると、そのままボスに挑めます'); setView('starter'); return; }
    setDeckPick({ next: 'raid', pick: { who: 'raid', level: cardRaidTierOf(raidChallenge.tierIndex).level, raid: raidChallenge } });
    setView('deckPick');
  }, [raidChallenge, !!save]);
  // オートで挑む(案B・2026-11-02): ほかのブリーダーと戦う前のデッキ選びの切り替えと、今日のごほうびの残り回数(96 の cardAutoRewardLoad)
  const [shareAuto, setShareAuto] = useState(false);
  const [shareQuick, setShareQuick] = useState(false); // オートの「結果だけ見る」(2026-11-02)
  const [autoLeft, setAutoLeft] = useState(null);
  // セッション券でふやせる今日の残り(2026-11-07 社長・1日20回まで。96 の cardAutoRewardAddExtra)と、確認の窓・結果のひとこと
  const [autoExtraLeft, setAutoExtraLeft] = useState(null);
  const [autoExtra, setAutoExtra] = useState(0); // 今日セッション券でふやした回数(残りの札の「/ ◯回」に使う)
  const [autoTicketAsk, setAutoTicketAsk] = useState(false);
  const [autoTicketBusy, setAutoTicketBusy] = useState(false);
  const [autoTicketNote, setAutoTicketNote] = useState('');
  const applyAutoLoaded = (r) => { if (!r) return; setAutoLeft(r.left); setAutoExtraLeft(Number.isInteger(r.extraLeft) ? r.extraLeft : null); setAutoExtra(Number.isInteger(r.extra) ? r.extra : 0); };
  // 残りの札(上の CardAutoRewardBar)に渡す値。読み込む前は null
  const autoInfo = Number.isInteger(autoLeft) ? { left: autoLeft, extra: autoExtra, extraLeft: autoExtraLeft } : null;
  useEffect(() => {
    if (view !== 'deckPick' || !(deckPick && deckPick.pick && deckPick.pick.share) || typeof cardAutoRewardLoad !== 'function') return undefined;
    let alive = true;
    setAutoLeft(null); setAutoExtraLeft(null); setAutoTicketNote('');
    void cardAutoRewardLoad().then((r) => { if (alive) applyAutoLoaded(r); }).catch(() => {});
    return () => { alive = false; };
  }, [view, deckPick]);
  // 確認の窓の「1枚使って1回ふやす」。券は 60 の consumeBuddyTicket を通し、ごほうびの回数とひとまとまりで書く(96 の中で)
  //   count … 使う枚数(何枚使うかの窓 CardAutoTicketSheet で選ぶ。2026-11-07 社長「複数枚できるようにして」)
  const autoTicketSheet = autoTicketAsk && typeof CardAutoTicketSheet === 'function'
    ? <CardAutoTicketSheet info={autoInfo} tickets={Number.isInteger(sessionTickets) ? sessionTickets : 0} busy={autoTicketBusy} onUse={(k) => { void useAutoTicket(k); }} onClose={() => setAutoTicketAsk(false)}/> : null;
  const autoTicketBusyRef = useRef(false); // 続けて2回押しても1回分
  const useAutoTicket = async (count = 1) => {
    if (autoTicketBusyRef.current || typeof cardAutoRewardAddExtra !== 'function') return;
    autoTicketBusyRef.current = true;
    setAutoTicketBusy(true);
    try {
      const res = await cardAutoRewardAddExtra({ consume: onUseSessionTicket, count });
      const l = res && res.loaded;
      if (l) applyAutoLoaded(l);
      // 残りがあるうちからも足せるので、使い切ったあとに戻す前の言い方はやめて「ふえました」にした(2026-11-07 部長)
      setAutoTicketNote(res && res.ok ? `オートのごほうびが${res.count}回ふえました`
        : res && res.why === 'limit' ? '今日はこれ以上ふやせません'
          : res && res.why === 'noTicket' ? 'セッション券が足りません'
              : '保存できませんでした。セッション券は減っていません');
    } finally { autoTicketBusyRef.current = false; setAutoTicketBusy(false); setAutoTicketAsk(false); }
  };
  // マルチは、入口で相手を決めたあとにデッキ選びを挟む(2026-10-30 社長「相手を選んだあとにして」。91 の CARD_PVP_NEXT)。
  //   試合のあとに部屋を出て入口へ戻るとき(over → idle)は挟まない(次に相手を決めたときに選ぶ)。「もう1戦」は同じ部屋・同じデッキのまま
  const [kitPick, setKitPick] = useState(null);
  const [kitView, setKitView] = useState(null); // スターター選びで「中身を見る」を開いているキット
  const [starterOpen, setStarterOpen] = useState(null); // はじめのスターターを開ける画面に渡す並び(cardStarterOpenResult)
  const [foe, setFoe] = useState({ who: 'mua', level: 'easy' });
  // 2026-10-29 社長の作り直し: 「助手と対戦」→「フリー対戦」(中に「助手/ほかのブリーダー」のタブ)・「みんなのデッキ」と「戦術カード」→「デッキ登録」。
  //   公開の印(cardShareOpen)までは、デバッグ設定から入った人だけ新しい形。ふつうの人は今のまま
  const shareForm = debug || (typeof cardShareOpen === 'function' && cardShareOpen());
  const [foeTab, setFoeTab] = useState('assistant'); // フリー対戦のタブ: assistant / breeder
  // 家の部屋の「🃏 カード部屋で対戦する」から来たら、その助手を選んだ相手えらびを開く(読み込みが終わってから。スターター前は開かず捨てる)
  useEffect(() => {
    if (!save || !CARD_LIFE_INVITE.pending) return;
    const who = cardLifeTakeInvite();
    if (!who || !save.starter || !CARD_AI_HABITS[who]) return;
    setFoe((f) => ({ ...f, who })); setFoeTab('assistant'); setView('foe');
  }, [save]);
  // 公開のときの一度きりの案内(対戦の入口で助手が「フリー対戦」と「デッキ登録」を知らせる)。新しいキー mh_card_share_guide_seen_v1。読めなければ出さない
  const CARD_SHARE_GUIDE_KEY = 'mh_card_share_guide_seen_v1';
  const [shareGuide, setShareGuide] = useState(false);
  useEffect(() => {
    if (!shareForm) return undefined;
    let alive = true;
    storeGet(CARD_SHARE_GUIDE_KEY, null, false).then((v) => { if (alive && v !== true) setShareGuide(true); }).catch(() => {});
    return () => { alive = false; };
  }, [shareForm]);
  const closeShareGuide = () => { Audio_.fgSe.tap(); setShareGuide(false); void storeSet(CARD_SHARE_GUIDE_KEY, true).catch(() => {}); };
  // はじめて開いたとき「対戦」だけを光らせる(2026-11-11 社長「A 対戦」)。一度きりの印は新しいキー mh_card_first_glow_v1。
  //   出す条件: 印が無い・スターターを受け取り練習試合も済んだ(飛ばした)・コンピューター戦もマルチも1戦もしていない(前から遊んでいる人には出さない)。読めなければ出さない
  const CARD_FIRST_GLOW_KEY = 'mh_card_first_glow_v1';
  const [firstGlow, setFirstGlow] = useState(false);
  useEffect(() => {
    if (screen !== 'CARD_TOP' || view !== 'top' || !save || !save.starter || !save.tutorial || (!save.tutorial.done && !save.tutorial.skipped)) { setFirstGlow(false); return undefined; }
    const rec = save.record || {};
    const played = ['win', 'lose', 'surrender'].reduce((n, k) => n + (Number(rec.cpu && rec.cpu[k]) || 0), 0) + ['win', 'lose'].reduce((n, k) => n + (Number(rec.pvp && rec.pvp[k]) || 0), 0);
    if (played > 0) { setFirstGlow(false); return undefined; }
    let alive = true;
    storeGet(CARD_FIRST_GLOW_KEY, null, false).then((v) => { if (alive) setFirstGlow(v !== true); }).catch(() => {});
    return () => { alive = false; };
  }, [screen, view, !!save, !!(save && save.starter), !!(save && save.tutorial && (save.tutorial.done || save.tutorial.skipped)), save && save.record]);
  const closeFirstGlow = () => { if (!firstGlow) return; setFirstGlow(false); void storeSet(CARD_FIRST_GLOW_KEY, true).catch(() => {}); };
  const [startLevel, setStartLevel] = useState('last'); // 設定「助手と対戦の最初の強さ」
  const lastLevelRead = useRef(false);
  useEffect(() => {
    if (!save || lastLevelRead.current) return;
    lastLevelRead.current = true;
    Promise.all([storeGet(CARD_START_LEVEL_KEY, null), storeGet(CARD_LAST_LEVEL_KEY, null)]).then(([pref, last]) => {
      const p = cardNormalizeStartLevel(pref);
      setStartLevel(p);
      setFoe((f) => ({ ...f, level: cardStartLevelOf(p, last, (lv) => cardLevelOpen(save.unlocked, lv) || debug) }));
    }).catch(() => {});
  }, [save]);
  const [game, setGame] = useState(null);
  const [result, setResult] = useState(null);
  // オートで挑んだ結果の画面を開いたら、ごほうびの残り(96 の cardAutoRewardLoad)を読み直す(残りの札とセッション券でふやすボタンに使う)
  useEffect(() => {
    if (view !== 'result' || !(result && result.auto) || typeof cardAutoRewardLoad !== 'function') return undefined;
    let alive = true;
    setAutoTicketNote('');
    void cardAutoRewardLoad().then((r) => { if (alive) applyAutoLoaded(r); }).catch(() => {});
    return () => { alive = false; };
  }, [view, result]);
  const [notice, setNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [detail, setDetail] = useState(null);
  const [demoWho, setDemoWho] = useState('mua');
  const [editDeck, setEditDeck] = useState(null);
  const [packDemo, setPackDemo] = useState(null); // デバッグの「パックを開ける見本」 // デッキ編成で組んでいるデッキ // デバッグの「結果の見本」の相手
  const press = useCardLongPress((no) => setDetail(no));
  // トップの助手の「立ち絵/コメント」の出し入れ(モンヒロビート・モンヒロバトルの入口と同じ札。保存は mh_card_top_assist_v1。無い・壊れていたら両方ON)
  const [assist, setAssist] = useState({ modeSelectArt: true, modeSelectComment: true });
  useEffect(() => {
    let alive = true;
    storeGet(CARD_SAVE_KEYS.topAssist, null).then((v) => { if (alive && v && typeof v === 'object' && !Array.isArray(v)) setAssist({ modeSelectArt: v.modeSelectArt !== false, modeSelectComment: v.modeSelectComment !== false }); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  // 助手のおしゃべり(AI)の入/切(保存は mh_card_ai_talk_v1。無い・壊れていたら入)。出すのは呼べる端末だけ(公開の印か、デバッグ端末)
  const [aiTalk, setAiTalk] = useState(cardAiTalkState.on);
  useEffect(() => { let alive = true; void cardLoadAiTalk().then((v) => { if (alive) setAiTalk(v.on); }); return () => { alive = false; }; }, []);
  const toggleAiTalk = () => { const next = !aiTalk; setAiTalk(next); void cardSaveAiTalk(next); };
  // 助手のデッキを AI で組むかの入/切(mh_card_ai_deck_v1。無い・壊れていたら入)。出すのは印が真で、AI を呼べる端末だけ
  const [aiDeckOn, setAiDeckOn] = useState(true);
  useEffect(() => { let alive = true; if (cardGrowStyleOn()) void cardLoadAiRecipe().then(() => { if (alive) setAiDeckOn(cardAiDeckSetting.on !== false); }).catch(() => {}); return () => { alive = false; }; }, []);
  const toggleAssist = (key) => {
    if (key !== 'modeSelectArt' && key !== 'modeSelectComment') return;
    const next = { ...assist, [key]: assist[key] === false };
    setAssist(next);
    void storeSet(CARD_SAVE_KEYS.topAssist, next).catch(() => {});
  };

  const load = async () => {
    const K = CARD_SAVE_KEYS;
    // 前のカードポイントの残りを、ビートPへ1回だけ移す(印つき。82 の cardMigratePointsOnce)。失敗しても遊びは止めない
    try { await cardMigratePointsOnce(storeGet, storeSet, saveStoredValuesOrRollback); } catch (_) { /* 次に開いたときにやり直す */ }
    // 2026-11-08 マルチが止まった不具合の投了の負けを1回だけ戻す(92 の cardPvpFix20261108Once・印 mh_card_pvp_fix_20261108_v1)。記録を読む前に当てる
    try { if (typeof cardPvpFix20261108Once === 'function') await cardPvpFix20261108Once(storeGet, storeSet, saveStoredValuesOrRollback); } catch (_) { /* 次に開いたときにやり直す */ }
    const [collection, decks, point, starter, daily, record, unlocked, tutorial, bgm, settings, cpuPlaylist] = await Promise.all([
      storeGet(K.collection, null), storeGet(K.decks, null), storeGet(CARD_POINT_STORE_KEY, 0, false), storeGet(K.starter, null),
      storeGet(K.daily, null), storeGet(K.record, null), storeGet(K.cpuUnlocked, null), storeGet(K.tutorial, null),
      storeGet(K.bgm, null), storeGet(K.settings, null), storeGet(K.cpuPlaylist, null),
    ]);
    const next = {
      collection: cardNormalizeCollection(collection), decks: cardNormalizeDecks(decks), point: cardNormalizePoint(point),
      starter: cardNormalizeStarter(starter), daily: cardNormalizeDaily(daily, cardTodayJst()), record: cardNormalizeRecord(record),
      // 解放は、記録(勝ち数・最近の対戦)から開いているはずの強さも足す(82 の cardUnlockedWithRecord。保存は書き換えない)
      unlocked: cardUnlockedWithRecord(unlocked, record), tutorial: cardNormalizeTutorial(tutorial),
      bgm: normalizeCardBgm(bgm, cardIsBgmTrack), settings: normalizeCardSettings(settings),
      cpuPlaylist: cardNormalizeCpuPlaylist(cpuPlaylist, cardIsBgmTrack),
    };
    setSave(next);
    if (onSettings) onSettings(next.settings);
    if (!next.starter) setView('starter');
    return next;
  };
  useEffect(() => { void load(); }, []);
  // トップ画面(結果・デッキ編成なども)の曲。対戦の画面へ入るときは、それぞれの曲に替える
  const topBgm = save && save.bgm ? save.bgm.top : null;
  useEffect(() => { if (screen === 'CARD_TOP' && topBgm && onBgm) onBgm(cardBgmOf(topBgm)); }, [screen, topBgm]);
  // 観戦(94 の CARD_WATCH)を始めたら観戦の曲、やめたらトップ画面の曲へ(2026-10-30 社長「観戦中の音楽も変えられるようにして」)
  const watchBgm = save && save.bgm ? save.bgm.watch : null;
  const watchingRef = useRef(false);
  useEffect(() => {
    if (typeof CARD_WATCH === 'undefined' || !onBgm) return undefined;
    const on = (w) => {
      const now = !!w && w.phase !== 'idle';
      if (now === watchingRef.current) return;
      watchingRef.current = now;
      if (now) { if (watchBgm) onBgm(cardBgmOf(watchBgm)); } else if (topBgm) onBgm(cardBgmOf(topBgm));
    };
    on(CARD_WATCH.get());
    return CARD_WATCH.subscribe(on);
  }, [watchBgm, topBgm]);
  // 対戦の画面から外へ出たら(戻るなど)、トップに戻す
  // アプリの中の戻るなどで助手との対戦を抜けたら、その場で投了として数える(途中で閉じた対戦と同じ。印があるときだけ)
  useEffect(() => {
    if (screen === 'CARD_TOP' && game && !result) {
      if (openIdRef.current === game.key) void settleOpenCpu({ force: true });
      setGame(null);
    }
  }, [screen]);

  // 対戦の結果を書く直前に、その日の数・記録・解放を保存から読み直す(2026-10-26 社長「ハード解放したのに、いつのまにか消えてた」)。
  //   この画面は開いたときに1回だけ読んだ中身(save)を持ち続けるので、同じ端末でゲームを2つ開いていたり、
  //   解放の前から開きっぱなしの画面で勝ったりすると、古い中身で解放・記録を上書きしていた。読み直した値の上に足す
  //   解放は、読み直した値・手元の値・記録から開いているはずの強さを合わせる(閉じる向きには変えない)
  //   raw … 読んだそのままの値(失敗したときに戻す値)
  const freshCardSave = async () => {
    const K = CARD_SAVE_KEYS;
    let raw = { daily: save.daily, record: save.record, unlocked: save.unlocked };
    try {
      const [d, r, u] = await Promise.all([storeGet(K.daily, null), storeGet(K.record, null), storeGet(K.cpuUnlocked, null)]);
      raw = { daily: d, record: r, unlocked: u };
    } catch (_) { /* 読めなければ手元の値で続ける */ }
    const record = cardNormalizeRecord(cardIsPlainObject(raw.record) ? raw.record : save.record);
    const u0 = cardNormalizeCpuUnlocked(raw.unlocked);
    const merged = Object.fromEntries(Object.keys(u0).map((lv) => [lv, u0[lv] || save.unlocked[lv] === true]));
    return { daily: cardNormalizeDaily(raw.daily === null ? save.daily : raw.daily, cardTodayJst()), record, unlocked: cardUnlockedWithRecord(merged, record), raw };
  };

  // 保存はまとめて1つの取引で(失敗したら全部戻す)
  // ポイントはビートP(CARD_POINT_STORE_KEY)。モンヒロビートでも増えるので、書く直前に読み直し、この画面で足した分(差)だけを足す
  // befores … 失敗したときに戻す値(読み直した値)。無い項目は手元の save の値に戻す
  // extra … 同じ取引で書くほかのキー([{ key, next, before }]。途中で閉じた対戦の印 mh_card_cpu_open_v1 を消すときなど)
  const persist = async (patch, befores = {}, extra = []) => {
    const K = CARD_SAVE_KEYS;
    let fixed = patch;
    let pointBefore = null;
    if ('point' in patch) {
      pointBefore = await storeGet(CARD_POINT_STORE_KEY, 0, false);
      fixed = { ...patch, point: Math.max(0, cardNormalizePoint(pointBefore) + (cardNormalizePoint(patch.point) - save.point)) };
    }
    const entries = Object.entries(fixed).map(([k, next]) => (k === 'point'
      ? { key: CARD_POINT_STORE_KEY, next, before: pointBefore }
      : { key: K[k], next, before: k in befores ? befores[k] : save[k] === undefined ? null : save[k] })).concat(extra);
    const ok = await saveStoredValuesOrRollback(entries, storeGet, storeSet);
    if (ok) setSave((cur) => ({ ...cur, ...fixed }));
    if (ok && patch.settings && onSettings) onSettings(patch.settings); // 周回の自動(quickAutoStart)は 60-app が見る
    return ok;
  };

  // 個人杯のごほうび・参加費(99-card-cup-prize)のカードの持ち物(かけら・パック券は mh_card_tactics_v1、カタログは mh_card_catalogs_v1)を足し引きする。
  // 印(extra)も同じ取引で書く。足りない・保存できないときは false
  //   どちらも開くたびに保存から読み直す作り(96 の cardTacticsLoad・60-app の loadCardShop)なので、ここも保存を読み直して1つの取引で書く
  const cupCardItems = async (delta, extra = []) => {
    if (!Array.isArray(delta) || typeof cardCupItemOf !== 'function') return false;
    let rawT = null, rawC = null;
    try { [rawT, rawC] = await Promise.all([storeGet(CARD_TACTICS_KEY, null), storeGet(CARD_SAVE_KEYS.catalogs, 0, false)]); } catch (_) { return false; }
    const t = cardNormalizeTactics(rawT);
    const c0 = cardNormalizeCatalogs(rawC);
    let shards = t.shards, tickets = t.tickets, catalogs = c0;
    for (const d of delta) {
      const it = cardCupItemOf(d && d.item);
      const n = Math.trunc(Number(d && d.amount));
      if (!it || !it.card || !Number.isFinite(n) || n === 0) return false;
      if (it.card === 'shards') shards += n; else if (it.card === 'tickets') tickets += n; else catalogs += n;
    }
    if (shards < 0 || tickets < 0 || catalogs < 0) return false;
    const entries = [
      ...(shards !== t.shards || tickets !== t.tickets ? [{ key: CARD_TACTICS_KEY, before: rawT, next: { ...t, shards, tickets } }] : []),
      ...(catalogs !== c0 ? [{ key: CARD_SAVE_KEYS.catalogs, before: rawC, next: catalogs }] : []),
      ...(Array.isArray(extra) ? extra : []),
    ];
    return saveStoredValuesOrRollback(entries, storeGet, storeSet);
  };
  // 個人杯の画面へ渡す口(99-card-cup-prize の adapters の main・card・gift)。have … いまの持ち物の数
  const cupAdapters = async () => {
    const owner = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
    const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false) : null;
    const t = typeof cardTacticsLoad === 'function' ? (await cardTacticsLoad()).tactics : { shards: 0, tickets: 0 };
    const p = (rank && rank.profile) || {};
    return { owner, key, name: p.name || '', icon: p.icon || null, main: cupItems && cupItems.main, gift: cupItems && cupItems.gift, card: cupCardItems,
      have: { main: cupItems && typeof cupItems.have === 'function' ? cupItems.have() : null, card: { shards: t.shards, tickets: t.tickets, catalogs: cardNormalizeCatalogs(await storeGet(CARD_SAVE_KEYS.catalogs, 0, false).catch(() => 0)) } } };
  };
  // 途中で閉じた助手との対戦を、投了として数える(印 mh_card_cpu_open_v1。上の CARD_CPU_OPEN_KEY の説明)。
  // force … この画面で対戦を抜けたとき(beat を待たずに数える)。数えたら { reward, loops } を返す
  const cupLiveMatchRef = useRef(null); // リアルタイム杯の「試合へ」を押した試合(相手が来ないとき、相手の登録デッキとの試合へ進むため)
  const openIdRef = useRef(null); // この画面で書いた印の試合の鍵(書けなかったら null。そのときは終わりに印を見ない)
  const settleOpenCpu = async ({ force = false, skipId = null } = {}) => {
    let raw = null;
    try { raw = await storeGet(CARD_CPU_OPEN_KEY, null); } catch (_) { return null; }
    const open = cardNormalizeCpuOpen(raw);
    if (!open) { if (raw !== null) await storeSet(CARD_CPU_OPEN_KEY, null).catch(() => {}); return null; } // 壊れた印は消すだけ
    if (open.id === skipId) return null;
    if (!force && Date.now() - open.beat < CARD_CPU_OPEN_STALE_MS) return null; // ほかのタブで対戦中
    const fresh = await freshCardSave();
    const reward = cardCpuReward(fresh.daily, open.level, 'surrender', open.facts);
    const loops = cardCpuLoops(open.level, 'surrender', open.facts);
    const nextRecord = cardRecordAfter(fresh.record, { who: open.who, level: open.level, outcome: 'surrender', at: Date.now(), rankable: open.rankable });
    // 記録をくわしく(90 の mh_card_record_detail_v1): 助手ごとの投了だけ足す(デッキ・技は分からない)
    const detailEntry = await cardRecordDetailEntry(fresh.record, (d) => cardRecordDetailAfter(d, { who: open.who, level: open.level, outcome: 'surrender', turns: open.facts && open.facts.ownTurns, today: cardTodayJst() }));
    const ok = await persist({ point: save.point + reward.total, daily: reward.daily, record: nextRecord }, fresh.raw, [{ key: CARD_CPU_OPEN_KEY, next: null, before: raw }, detailEntry]);
    if (!ok) return null;
    if (openIdRef.current === open.id) openIdRef.current = null;
    if (open.rankable && rank && rank.send) void cardRankSync(db, { record: nextRecord, collection: save.collection, profile: rank.profile });
    let quick = null;
    if (loops > 0 && onQuickLoops) { try { quick = await onQuickLoops(loops); } catch (_) { quick = null; } }
    if (quick) await persist({ daily: { ...reward.daily, quickLoops: (reward.daily.quickLoops || 0) + loops } }, { daily: reward.daily }, [await cardRecordDetailEntry(nextRecord, (d) => ({ ...d, quick: d.quick + loops }))]);
    setNotice(`前回の対戦は途中で終わったので、投了として数えました${reward.total > 0 ? `(ビートP +${reward.total.toLocaleString()})` : ''}`);
    return { reward, loops };
  };
  // 印を書く(first … 始めたとき)。対戦中は、番が進んだら facts を、CARD_CPU_OPEN_BEAT_MS ごとに beat を書き直す
  const openRef = useRef(null);
  const cpuLogRef = useRef(null);
  // 助手と対戦の手の一覧(リプレイの記録・93)。始めたときに作り、盤面から手が届くたびに足す。検査の差しかえた始まり(__mhCardScene)は取らない
  const cpuLogAct = (by, act) => { const log = cpuLogRef.current; if (log && log.acts.length < CARD_REPLAY_ACTS_MAX) log.acts.push({ by, act: JSON.parse(JSON.stringify(act)) }); };
  const writeCpuOpen = async (open, first = false) => {
    if (!first && (!openRef.current || openRef.current.id !== open.id || openIdRef.current !== open.id)) return;
    openRef.current = open;
    try {
      await storeSet(CARD_CPU_OPEN_KEY, open);
      if (first) openIdRef.current = open.id;
    } catch (_) { if (first) openIdRef.current = null; }
  };
  const cpuOpenProgress = (st) => {
    const cur = openRef.current;
    if (!cur || !game || cur.id !== game.key) return;
    const facts = cardResultFacts(st, CARD_ME);
    if (facts.ownTurns === cur.facts.ownTurns && facts.kos === cur.facts.kos) return;
    void writeCpuOpen({ ...cur, facts, beat: Date.now() });
  };
  useEffect(() => {
    if (screen !== 'CARD_BATTLE' || !game || game.tutorial || game.pvp || game.demo) return undefined;
    const t = setInterval(() => { const cur = openRef.current; if (cur && cur.id === game.key) void writeCpuOpen({ ...cur, beat: Date.now() }); }, CARD_CPU_OPEN_BEAT_MS);
    return () => clearInterval(t);
  }, [screen, game ? game.key : '']);
  // 開いたときに1回。トップにいるあいだも、ほかのタブの対戦が止まったかを見る
  const settledOnce = useRef(false);
  useEffect(() => {
    if (!save || !db || settledOnce.current) return;
    settledOnce.current = true;
    void settleOpenCpu();
  }, [save]);
  useEffect(() => {
    if (!save || !db || screen !== 'CARD_TOP') return undefined;
    const t = setInterval(() => { void settleOpenCpu({ skipId: openIdRef.current }); }, CARD_CPU_OPEN_STALE_MS);
    return () => clearInterval(t);
  }, [save ? 1 : 0, screen]);

  // ---- 週間報酬(2026-10-29 社長。90 の cardWeeksAwaitingReward)。トップを開いたとき、終わった週の分を調べて帯を出す ----
  //   ランキングに数える人(rank.send)だけ。受け取りは、受け取った週の一覧を読み直して確かめてから、ビートP・ガチャポイントと同じ取引で保存する
  const [weekly, setWeekly] = useState([]); // [{ id, key, point, place, wins }]
  const [weeklyBusy, setWeeklyBusy] = useState(false);
  const weeklyChecked = useRef(false);
  useEffect(() => {
    if (!save || !db || debug || !(rank && rank.send) || screen !== 'CARD_TOP' || weeklyChecked.current) return;
    weeklyChecked.current = true;
    void (async () => {
      try {
        const claims = cardNormalizeWeeklyClaims(await storeGet(CARD_SAVE_KEYS.weeklyReward, null));
        const weeks = cardWeeksAwaitingReward(Date.now(), claims);
        if (!weeks.length) return;
        const breederId = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
        if (!breederId) return;
        const list = [];
        for (const w of weeks) {
          const st = await cardWeekStanding(w.key, breederId); // 読めなかったら例外(今回は出さない。次に開いたときにもう一度)
          list.push({ id: w.id, key: w.key, ...cardWeeklyRewardOf({ place: st.place, wins: st.wins }) });
        }
        // もらえる物が無い週は、受け取ったものとして覚える(次から問い合わせない)
        const empty = list.filter((x) => !x.point).map((x) => x.id);
        if (empty.length) {
          const raw = await storeGet(CARD_SAVE_KEYS.weeklyReward, null);
          const now = cardNormalizeWeeklyClaims(raw);
          if (now) await saveStoredValuesOrRollback([{ key: CARD_SAVE_KEYS.weeklyReward, before: raw, next: [...now, ...empty.filter((id) => !now.includes(id))].slice(-30) }], storeGet, storeSet);
        }
        setWeekly(list.filter((x) => x.point));
      } catch (_) { /* 通信できないときは出さない */ }
    })();
  }, [save ? 1 : 0, screen, rank && rank.send ? 1 : 0]);
  const claimWeekly = async (w) => {
    if (weeklyBusy) return;
    setWeeklyBusy(true);
    try {
      const raw = await storeGet(CARD_SAVE_KEYS.weeklyReward, null);
      const claims = cardNormalizeWeeklyClaims(raw);
      if (!claims || claims.includes(w.id)) { setWeekly((l) => l.filter((x) => x.id !== w.id)); return; } // もう受け取った(ほかのタブなど)・保存が壊れている
      const ok = await persist({ point: save.point + w.point }, {}, [
        { key: CARD_SAVE_KEYS.weeklyReward, before: raw, next: [...claims, w.id].slice(-30) },
      ]);
      if (!ok) { setNotice('保存できませんでした。もう1度お試しください'); return; }
      setWeekly((l) => l.filter((x) => x.id !== w.id));
      if (!(typeof rewardFxCard === 'function' && rewardFxCard({ title: '週間報酬を受け取りました', rows: [{ name: 'ビートP', amount: `×${w.point.toLocaleString()}`, type: 'beatPoint' }] }))) setNotice(`週間報酬を受け取りました(ビートP +${w.point.toLocaleString()})`);
    } finally { setWeeklyBusy(false); }
  };

  // ---- みんなのデッキの報酬(95・2026-10-29 社長)。登録した端末(持ち主の鍵がある)だけ、トップを開いたときに前の日までの分を調べて帯を出す ----
  //   サーバで受け取った日のうち、まだ端末に足していない日だけを足す。足した日の一覧(mh_card_deck_reward_v1)を読み直して確かめてから、ビートPと同じ取引で保存する
  const [deckRewards, setDeckRewards] = useState([]); // [{ day, amount, uses }]
  const [deckRewardBusy, setDeckRewardBusy] = useState(false);
  const deckRewardChecked = useRef(false);
  useEffect(() => {
    if (!save || !db || screen !== 'CARD_TOP' || deckRewardChecked.current || typeof cardSharePendingRewards !== 'function') return;
    deckRewardChecked.current = true;
    void (async () => {
      try {
        if (!(await cardShareOwnerKey(false))) return; // 登録したことのない端末は問い合わせない
        const id = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
        const credited = cardShareNormalizeClaims(await storeGet(CARD_SHARE_REWARD_KEY, null));
        if (!id || !credited) return;
        setDeckRewards(await cardSharePendingRewards(id, credited));
      } catch (_) { /* 通信できないときは出さない(次に開いたときにもう1度) */ }
    })();
  }, [save ? 1 : 0, screen]);
  const claimDeckRewards = async () => {
    if (deckRewardBusy || !deckRewards.length) return;
    setDeckRewardBusy(true);
    try {
      const raw = await storeGet(CARD_SHARE_REWARD_KEY, null);
      const credited = cardShareNormalizeClaims(raw);
      if (!credited) return;
      const todo = deckRewards.filter((r) => !credited.includes(r.day));
      if (!todo.length) { setDeckRewards([]); return; } // もう足した(ほかのタブなど)
      const total = todo.reduce((a, r) => a + r.amount, 0);
      const ok = await persist({ point: save.point + total }, {}, [
        { key: CARD_SHARE_REWARD_KEY, before: raw, next: [...credited, ...todo.map((r) => r.day)].slice(-60) },
      ]);
      if (!ok) { setNotice('保存できませんでした。もう1度お試しください'); return; }
      setDeckRewards([]);
      if (!(typeof rewardFxCard === 'function' && rewardFxCard({ title: 'デッキ登録の報酬を受け取りました', rows: [{ name: 'ビートP', amount: `×${total.toLocaleString()}`, type: 'beatPoint' }] }))) setNotice(`デッキ登録の報酬を受け取りました(ビートP +${total.toLocaleString()})`);
    } finally { setDeckRewardBusy(false); }
  };

  // 過去の対戦を見る(93-card-replay.jsx)。id … 試合の番号。back … とじたあとに戻る画面(view)
  // 端末に保存していない試合(オートの結果。93 の記録の形)を見る
  const openReplayRec = (rec, back = 'top') => {
    const g = rec && db ? cardReplayGameOf(db, rec) : null;
    if (!g) { setNotice('この対戦は見られません'); return; }
    setGame({ ...g, settings: save ? save.settings : undefined, replay: { ...g.replay, back } });
    onNavigate('CARD_BATTLE');
  };
  const openReplay = async (id, back = 'top') => {
    const rec = await cardReplayGet(id);
    const g = rec && db ? cardReplayGameOf(db, rec) : null;
    if (!g) { setNotice('この対戦は見られません(記録が見つかりませんでした)'); return; }
    setGame({ ...g, settings: save ? save.settings : undefined, replay: { ...g.replay, back } });
    onNavigate('CARD_BATTLE');
  };
  // 大会の試合を見る(99 の「見返す」→ サーバの card_tournament_match の1行 → 93 の cardReplayFromTour)。端末には保存しない
  //   返り値 … 開けたら true(開けないときは 99 の試合の札に一言を出す)
  const openTourReplay = async (id, meta = {}) => {
    if (!db || typeof cardTourRpc !== 'function' || typeof cardReplayFromTour !== 'function') return false;
    const row = await cardTourRpc('card_tournament_match', { p_id: id });
    const known = new Set(assistantsUnlockedFrom(seenStoryIds).map((x) => x.id));
    const rec = row && typeof row === 'object' ? cardReplayFromTour(db, row, { known, title: meta && meta.title }) : null;
    const g = rec ? cardReplayGameOf(db, rec) : null;
    if (!g) return false;
    setGame({ ...g, settings: save ? save.settings : undefined, replay: { ...g.replay, back: (meta && meta.back) || 'tour' } });
    onNavigate('CARD_BATTLE');
    return true;
  };
  // 登録デッキが戦われた試合を見る(95 の一覧 → card_deck_replay_get の1行 → 93 の cardReplayFromTour)。とじたら一覧へ戻る
  const openDeckReplay = async (ownerId, slot, meta = {}) => {
    if (!db || typeof cardShareReplayGet !== 'function' || typeof cardReplayFromTour !== 'function') return false;
    const row = await cardShareReplayGet(ownerId, slot);
    const rec = row ? cardReplayFromTour(db, { ...row, kind: 'deck' }, { title: meta && meta.title }) : null;
    const g = rec ? cardReplayGameOf(db, rec) : null;
    if (!g) return false;
    setGame({ ...g, settings: save ? save.settings : undefined, replay: { ...g.replay, back: 'deckReplays' } });
    onNavigate('CARD_BATTLE');
    return true;
  };
  // デバッグのときだけ: サーバと同じ部品(cardTourPlay)でその場で1試合回し、表の1行と同じ形にして開く(何も保存しない・送らない)
  const openTourSample = () => {
    if (!db || typeof cardTourPlay !== 'function') return;
    const seed = (Date.now() % 2147483646) + 1;
    const res = cardTourPlay(db, { assist: 'mua' }, { assist: 'kiki' }, { seed, first: seed % 2, key: `sample|${seed}` });
    const row = { id: 0, stage: 'group', day: 0, seed, first: seed % 2, winner: res.winner, kos: res.kos, rules: res.rules, acts: res.acts,
      live: { who: 'kiki', play: '(見本)両者ともに一歩も引かない攻め合い!最後まで目が離せない試合になりました!', review: '(見本)守りのカードを残せたかどうかが、勝負を分けました' },
      a: { name: '見本のブリーダーA', icon: null, is_assist: false, deck: res.decks[0] }, b: { name: '見本のブリーダーB', icon: null, is_assist: false, deck: res.decks[1] } };
    const known = new Set(assistantsUnlockedFrom(seenStoryIds).map((x) => x.id));
    const rec = cardReplayFromTour(db, JSON.parse(JSON.stringify(row)), { known, title: '見本の大会 第1試合' });
    const g = rec ? cardReplayGameOf(db, rec) : null;
    if (!g) return;
    setGame({ ...g, settings: save ? save.settings : undefined, replay: { ...g.replay, back: 'tour' } });
    onNavigate('CARD_BATTLE');
  };
  if (!db) return <div data-mh-screen className={SCREEN_SHELL_CLASS}><ScreenHead title="MFバトルカード" onBack={onExit}/><ScreenEmpty emoji="🃏" lines={['カードのデータを読み込めませんでした']}/></div>;
  // プロフィールの登録デッキ(95 の CardShareDeckTile・CardShareDeckActions)からの頼み: そのデッキと戦う / デッキ登録を開く。読み込みが済んでから1回だけ
  const startBattleRef = useRef(null);
  useEffect(() => {
    if (!save || !save.starter || screen !== 'CARD_TOP' || typeof cardShareIntentTake !== 'function') return; // スターターを受け取る前は、頼みを残しておく
    const it = cardShareIntentTake();
    if (!it) return;
    // プロフィールの「バトルカードのデッキ」から: デッキ登録を開き、戻るとそのままプロフィールへ(MFバトルカードを閉じる)
    if (it.kind === 'register' && typeof CardTacticsScreen === 'function') { setTacticsBack('exit'); setView('tactics'); return; }
    // HOME の公式杯の札・プロフィールの「公式杯の記録」から: その大会を開き、戻ると来た所(HOME・プロフィール)へ(MFバトルカードを閉じる)
    if (it.kind === 'tour' && typeof CardTournament === 'function') { setTourHome(typeof it.tourId === 'string' ? it.tourId : null); setTourTab(it.tab === 'result' ? 'result' : null); setView('tour'); return; }
    if (it.kind === 'fight' && it.entry && startBattleRef.current && typeof cardShareFightLevel === 'function') startBattleRef.current({ who: it.entry.tactics.habit, level: cardShareFightLevel(it.entry.tactics), share: it.entry });
  }, [!!save, !!(save && save.starter), screen]);
  if (!save) return <div data-mh-screen className={SCREEN_SHELL_CLASS}><ScreenHead title="MFバトルカード" onBack={onExit}/><ScreenEmpty emoji="⏳" lines={['読み込み中…']}/></div>;

  if (screen === 'CARD_BATTLE' && game) {
    // 対戦が終わったとき(盤面の onFinish)。オートの「結果だけ見る」(CardAutoQuick)も同じ処理を通す(2026-11-02)
    const boardFinish = async ({ outcome, st, comeback = false }) => {
      // 過去の対戦を見る(93): 何も保存しない。開いた画面へ戻すだけ(1手ごとの場を持ったままにしない)
      if (game.replay) {
        const back = game.replay.back || 'top';
        setGame(null);
        onNavigate('CARD_TOP');
        setView(back);
        return;
      }
      // レイドのボスとの1戦(82-card-raid-core.jsx): 与えたダメージを換算して、挑戦の口(onResult)へ渡す。助手の記録・ごほうび・ミッションは通らない
      //   投了(surrender)は、それまでに与えたぶんを足す(勝ちの上乗せは付かない)
      if (game.raid) {
        const rc = game.raid.run;
        const res = cardRaidResultOf(st, game.raid.tier, outcome === 'win' ? 'win' : outcome === 'surrender' ? 'resign' : 'lose', CARD_CPU);
        const done = { ...res, tierName: game.raid.tierName, bossName: game.raid.bossName, turns: cardOwnTurns(st, CARD_ME), sent: null, debug: !!(rc && rc.debug),
          bossMons: ((st && st.players && st.players[CARD_CPU] && st.players[CARD_CPU].mons) || []).map((m) => m.no) }; // bossMons … 結果の画面の絵だけに使う(保存しない・束5)
        setGame(null);
        setRaidDone(done);
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('raidResult');
        let sent = null;
        try { sent = rc && typeof rc.onResult === 'function' ? await rc.onResult(done) : null; } catch (_) { sent = { ok: false }; }
        setRaidDone({ ...done, sent: sent || { ok: false } });
        return;
      }
      // マルチの無効試合(91 の goVoid): 何も付けない・数えない・送らない。部屋を出て、入口へ(杯の試合なら杯の画面へ)
      //   窓のあいだに場の上で決着が付いても(相手の手はもう当てない)、無効のまま。ミッション・助手どうしも数えない
      if (game.pvp && (outcome === 'void' || CARD_PVP.get().phase === 'void')) {
        const wasCup = !!CARD_PVP.get().cup;
        CARD_PVP.leave();
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView(wasCup ? 'cup' : 'pvp');
        return;
      }
      // 助手どうし(2026-11-07・56-assistant-peer.jsx): 遊びに連れていくペアがいれば、対戦を1回終えるごとに2人が仲良くなる(見返しは除く)
      if (typeof assistantPeerOnPlay === 'function') void assistantPeerOnPlay('card');
      // ミッション(2026-11-08): MFバトルカードの1戦と勝ち。見本・練習試合・杯の不在試合・デバッグは数えない
      if (!game.demo && !game.tutorial && !game.cup && !debug && typeof missionNotify === 'function') { missionNotify('cardPlay'); if (outcome === 'win') missionNotify('cardWin'); }
      // マルチ対戦: 封を開けて確かめるのは 91 の CARD_PVP。結果は部屋の画面に出す(報酬は区切り2)
      if (game.pvp) {
        CARD_PVP.finish(outcome, st);
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('pvp');
        return;
      }
      // 個人杯のリアルタイム杯(99-card-cup-live・④): 来ない相手の登録デッキと戦った試合。ごほうび・記録・ランキングには入れず、杯へ結果(absent)と手の並びを送って杯の画面へ戻る
      //   手の並びは自分が0番の向き。自分が試合の b 側なら { order: 'ba', acts } で送る(93 の cardReplayFromTour が並びを戻す)
      if (game.cup) {
        const cup = game.cup;
        const log = cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogRef.current : null;
        if (log) cpuLogRef.current = null;
        const acts = log ? log.acts.map((x) => [x.by, x.act]) : null;
        const kosMe = [cardKoCount(st, CARD_ME), cardKoCount(st, CARD_CPU)];
        const winnerSide = outcome === 'win' ? cup.side : 1 - cup.side;
        const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false) : null;
        const r = key && typeof cardTourRpc === 'function' ? await cardTourRpc('card_cup_live_report', { p_match: cup.matchId, p_owner: cup.selfId, p_key: key, p_winner: winnerSide,
          p_how: 'absent', p_verified: false, p_kos: cup.side === 0 ? kosMe : [kosMe[1], kosMe[0]], p_acts: acts && acts.length ? (cup.side === 0 ? acts : { order: 'ba', acts }) : null,
          p_rules: typeof CARD_REPLAY_RULES !== 'undefined' ? CARD_REPLAY_RULES : null }) : null;
        setGame(null);
        setNotice(r === 'ok' || r === 'done' ? (outcome === 'win' ? '勝ちました。結果を杯に送りました' : '負けました。結果を杯に送りました') : '結果を送れませんでした。杯の画面を開き直してください');
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('cup');
        return;
      }
      // デバッグの「技の動きの見本」(game.demo)は、終わっても・投了しても何も保存しない(ボタンに「保存しない」と書いてある)。トップへ戻すだけ
      if (game.demo) {
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('top');
        return;
      }
      if (game.tutorial) {
        // 練習試合: 終えた・飛ばしたの印と、はじめて最後までやったときだけビートP 100(1日の上限とは別)
        const fin = cardTutorialFinish(save.tutorial, outcome === 'tutorialDone' ? 'done' : 'skip', Date.now());
        const ok = await persist({ tutorial: fin.tutorial, point: save.point + fin.reward });
        setResult({ tutorial: true, done: outcome === 'tutorialDone', reward: ok ? fin.reward : 0, saved: ok });
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('result');
        return;
      }
      // みんなのデッキ(95)の登録デッキとの対戦: ビートPとクイック周回と、表への「戦った」の知らせだけ。
      //   記録(助手ごとの勝ち数)・ランキング・強さの解放・着替えの解放・助手のひとことは通らない(助手と戦ったのではないため)
      //   もらえる物(ビートP・クイック周回・カードランクの経験値)は、相手の賢さにかかわらず助手と対戦 MASTER と同じ
      //   (2026-10-30 社長「ブリーダーのデッキとの対戦は難易度低いとやる意味なくなるから、経験値等はマスターと同等にして」)。相手の打ち方の強さは賢さ(game.level)のまま
      // オートで挑んだ試合(案B・2026-11-02 社長・案3): 1日はじめの3回だけ手の半分(ビートP・クイック周回・経験値)。4回目からは無し。
      //   その日はじめての勝ちの +50 は付けない。途中で手に切り替えた試合もオートの扱い。
      //   ランキング・カードランクの送信・その日の数(daily)・相手の戦績(「戦った」の知らせ・見返し)には入れない。サーバへは何も送らない
      if (game.share && game.auto && typeof cardAutoRewardLoad === 'function') {
        const facts = cardResultFacts(st, CARD_ME);
        const fresh = await freshCardSave();
        const ar = await cardAutoRewardLoad();
        const paid = ar.left > 0;
        const half = cardCpuReward(fresh.daily, CARD_SHARE_REWARD_LEVEL, outcome, facts);
        // イベント期間の倍(82-card-event-bonus.jsx)。オートの半分のあとに掛ける。倍は始めた時点のもの(game.eventMult)
        const evMult = Number.isFinite(game.eventMult) && game.eventMult > 1 ? game.eventMult : 1;
        const point = paid ? cardEventBonusApply(Math.floor(half.base / 2), evMult) : 0;
        const loops = paid ? cardEventBonusApply(Math.floor(cardCpuLoops(CARD_SHARE_REWARD_LEVEL, outcome, facts) / 2), evMult) : 0;
        const levelGain = paid && typeof cardLevelEntries === 'function' ? await cardLevelEntries({ kind: 'cpu', level: CARD_SHARE_REWARD_LEVEL, outcome, debug, auto: true, event: evMult }) : { entries: [] };
        const rankPoint = (levelGain.gain && levelGain.gain.points) || 0;
        // ごほうびが出た試合だけ、その日の回数に数える(自分の番が少なく0になった試合では回数を使わない)
        const counted = paid && (point > 0 || loops > 0 || (levelGain.gain && levelGain.gain.add > 0));
        const ok = await persist({ point: save.point + point + rankPoint }, fresh.raw, [...(levelGain.entries || []), ...(counted ? [cardAutoRewardEntry(ar)] : [])]);
        let quick = null;
        if (ok && loops > 0 && onQuickLoops) { try { quick = await onQuickLoops(loops); } catch (_) { quick = null; } }
        // 見返し(この対戦を見る): 打った手の並びから、端末の中だけで作る(サーバへは送らない・過去の対戦の一覧にも足さない)
        const autoLog = cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogRef.current : null;
        if (autoLog) cpuLogRef.current = null;
        const replayRec = autoLog && typeof cardReplayFromCpu === 'function' ? cardReplayFromCpu(db, { id: `a${autoLog.id}`, at: Date.now(), myDeck: autoLog.decks[0], cpuDeck: autoLog.decks[1],
          seed: autoLog.seed, first: autoLog.first, history: autoLog.acts, foe: { name: game.share.name }, outcome, reason: '' }) : null;
        const reward = { ...half, base: point, got: point, bonus: 0, total: point, eventMult: paid && point > 0 ? evMult : 1, full: paid ? Math.floor(half.full / 2) : 0, daily: fresh.daily }; // ごほうびなしの日は「満額 → 0」と減った理由を出さない
        setResult({ outcome, reward, opened: null, saved: ok, who: null, level: game.level, loops, quick, facts, talk: null, replay: null, share: game.share, rankGain: ok ? levelGain.gain : null,
          replayRec: replayRec || null, auto: { tactics: game.auto.tactics, quick: !!game.auto.quick, paid, left: Math.max(0, ar.left - (ok && counted ? 1 : 0)) } });
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('result');
        return;
      }
      if (game.share) {
        const facts = cardResultFacts(st, CARD_ME);
        const fresh = await freshCardSave();
        // イベント期間の倍(82-card-event-bonus.jsx・始めた時点のもの)。その日はじめての勝ちの +50 は倍にしない
        const evMult = Number.isFinite(game.eventMult) && game.eventMult > 1 ? game.eventMult : 1;
        const reward = { ...cardCpuReward(fresh.daily, CARD_SHARE_REWARD_LEVEL, outcome, facts, evMult), eventMult: evMult };
        const loops = cardCpuLoops(CARD_SHARE_REWARD_LEVEL, outcome, facts, evMult);
        const levelGain = typeof cardLevelEntries === 'function' ? await cardLevelEntries({ kind: 'cpu', level: CARD_SHARE_REWARD_LEVEL, outcome, debug, event: evMult }) : { entries: [] };
        const rankPoint = (levelGain.gain && levelGain.gain.points) || 0;
        const ok = await persist({ point: save.point + reward.total + rankPoint, daily: reward.daily }, fresh.raw, levelGain.entries);
        if (ok && levelGain.gain && levelGain.gain.to > levelGain.gain.from && !debug) void cardRankPut(rank && rank.profile);
        let quick = null;
        if (ok && loops > 0 && onQuickLoops) { try { quick = await onQuickLoops(loops); } catch (_) { quick = null; } }
        if (ok && quick) await persist({ daily: { ...reward.daily, quickLoops: (reward.daily.quickLoops || 0) + loops } }, { daily: reward.daily });
        const shareLog = cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogRef.current : null;
        if (shareLog) cpuLogRef.current = null;
        // 表へ「戦った」(試合の番号ごとに1回だけ数えられる。登録した人の次の日の報酬になる)。届かなくても結果はそのまま出す
        //   続けて、登録した人が見返せるように手の並びを送る(95 の cardShareReplayPut。「戦った」が数えられた試合だけ・なぞり直しが最後まで通った物だけ)
        const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
        if (typeof selfId === 'string' && typeof cardShareReportUse === 'function') {
          const match = `share-${game.key}-${Date.now().toString(36)}`;
          const deckWon = outcome !== 'win';
          const replayRec = shareLog && typeof cardReplayFromCpu === 'function' ? cardReplayFromCpu(db, { id: `s${shareLog.id}`, at: Date.now(), myDeck: shareLog.decks[0], cpuDeck: shareLog.decks[1],
            seed: shareLog.seed, first: shareLog.first, history: shareLog.acts, foe: { name: game.share.name }, outcome, reason: '' }) : null;
          void (async () => {
            const used = await cardShareReportUse({ match, ownerId: game.share.ownerId, userId: selfId, kind: 'battle', deckWon, version: game.share.version });
            if (used !== 'ok' || !replayRec || typeof cardShareReplayPut !== 'function') return;
            const me = rank && rank.profile ? rank.profile : {};
            await cardShareReplayPut({ match, ownerId: game.share.ownerId, userId: selfId, name: me.name || '', icon: me.icon || null, frame: me.frame || null, rec: replayRec, deckWon });
          })().catch(() => {});
        }
        setResult({ outcome, reward, opened: null, saved: ok, who: null, level: game.level, loops, quick, facts, talk: null, replay: null, share: game.share, rankGain: ok ? levelGain.gain : null });
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('result');
        return;
      }
      // 途中で閉じた対戦の印(CARD_CPU_OPEN_KEY)。この画面で書いた印なら、結果と同じ取引で消す。
      // もう無い(ほかのタブで投了として数えた)ときは、二重に数えない
      const openExtra = [];
      if (openIdRef.current === game.key) {
        let raw = null;
        try { raw = await storeGet(CARD_CPU_OPEN_KEY, null); } catch (_) { raw = null; }
        const open = cardNormalizeCpuOpen(raw);
        if (!open || open.id !== game.key) {
          openIdRef.current = null; openRef.current = null;
          setNotice('この対戦は、ほかの画面で投了として数えました');
          onBgm && onBgm(cardBgmOf(save.bgm.top));
          onNavigate('CARD_TOP');
          setView('top');
          return;
        }
        openExtra.push({ key: CARD_CPU_OPEN_KEY, next: null, before: raw });
      }
      // 自分の番の数・倒した数で決める(かかった時間は見ない)。案A・台帳 #3484
      const facts = cardResultFacts(st, CARD_ME);
      const fresh = await freshCardSave();
      const lifeMult = game.lifeUp && !game.demo ? CARD_LIFE_UP_MULT : 1; // カード部屋にいた助手と対戦: ビートP・経験値・周回を 1.5倍
      // イベント期間の倍(82-card-event-bonus.jsx・始めた時点のもの)。カード部屋の倍とは掛け算で重ねる(2026-11-25 社長 A)
      const evMult = !game.demo && Number.isFinite(game.eventMult) && game.eventMult > 1 ? game.eventMult : 1;
      const reward = { ...cardCpuReward(fresh.daily, game.level, outcome, facts, lifeMult * evMult), eventMult: evMult };
      // カード部屋の 1.5倍を1回使った(本当に増えた試合だけ。始めた時点の時間帯で数える)。結果と同じ取引で書く
      const lifeEntry = lifeMult > 1 && reward.lifeUp === true && Number.isFinite(game.lifeSlot) ? await cardLifeRewardEntry(game.who, game.lifeSlot) : null;
      const loops = cardCpuLoops(game.level, outcome, facts, lifeMult * evMult);
      // ランキングに数えるのは、公開後に、デバッグでない人がふつうの入口から戦ったぶんだけ(rank.send。60-app が決める)
      //   借りたデッキ(みんなのデッキ・95)で戦った試合も数える(2026-10-29 社長「数える」)
      const rankable = !!(rank && rank.send) && !debug;
      const nextRecord = cardRecordAfter(fresh.record, { who: game.who, level: game.level, outcome, at: Date.now(), rankable });
      const nextUnlocked = outcome === 'win' ? cardUnlockAfterWin(fresh.unlocked, game.level) : fresh.unlocked;
      const opened = CARD_LEVEL_ORDER.find((lv) => nextUnlocked[lv] && !fresh.unlocked[lv]) || null;
      // 過去の対戦を見る(93): この試合の手の一覧。先に作っておき、保存は結果を書いたあと(使った技を数えるのにも使う)
      const log = cpuLogRef.current;
      const replayRec = log && log.id === game.key ? cardReplayFromCpu(db, { id: `c${log.id}`, at: Date.now(), myDeck: log.decks[0], cpuDeck: log.decks[1], seed: log.seed, first: log.first, history: log.acts,
        foe: { name: log.foeName, who: game.who, deckName: log.deckName, style: log.style, styleName: log.styleName, ...(game.aiDeck ? { deckId: game.aiDeck.deckId, deckFrom: game.aiDeck.deckFrom } : {}) }, outcome, reason: '', level: game.level }) : null;
      if (log && log.id === game.key) cpuLogRef.current = null;
      // 記録をくわしく(90 の mh_card_record_detail_v1。見本の対戦は数えない)。デッキ・場の3体・使った技も足す
      const usedDeck = save.decks.decks.find((d) => d.id === save.decks.active) || null;
      const usedMons = log && log.decks[0] ? log.decks[0].monsters : ((st && st.players && st.players[CARD_ME] && st.players[CARD_ME].mons) || []).map((m) => m.no);
      const detailEntry = game.demo ? null : await cardRecordDetailEntry(fresh.record, (d) => cardRecordDetailAfter(d, { who: game.who, level: game.level, outcome, turns: facts.ownTurns,
        deck: usedDeck ? { id: usedDeck.id, name: usedDeck.name } : null, mons: usedMons, moves: cardRecordMovesOf(db, replayRec), today: cardTodayJst() }));
      // MFバトルカードのレベル(96。公開前はデバッグの人だけ)。同じ取引で書く。みんなのデッキ・借りたデッキも、選んだ強さで数える
      const levelGain = !game.demo && typeof cardLevelEntries === 'function' ? await cardLevelEntries({ kind: 'cpu', level: game.level, outcome, debug, mult: lifeMult, event: evMult }) : { entries: [] };
      // カードランクのごほうびのビートP(ランクが上がったときだけ)も、同じ取引で足す
      const rankPoint = (levelGain.gain && levelGain.gain.points) || 0;
      const ok = await persist({ point: save.point + reward.total + rankPoint, daily: reward.daily, record: nextRecord, unlocked: nextUnlocked }, fresh.raw, [...openExtra, ...(detailEntry ? [detailEntry] : []), ...levelGain.entries, ...(lifeEntry ? [lifeEntry] : [])]);
      if (ok && lifeEntry) CARD_LIFE_REWARD_MEM.raw = lifeEntry.next;
      if (ok && openExtra.length) { openIdRef.current = null; openRef.current = null; }
      // 借りたデッキで戦った: 表へ「借りて使った」(試合の番号ごとに1回だけ数えられる。貸した人の次の日の報酬になる)
      if (ok && game.rented && typeof cardShareReportUse === 'function') {
        const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
        if (typeof selfId === 'string') void cardShareReportUse({ match: `rent-${game.key}-${Date.now().toString(36)}`, ownerId: game.rented.ownerId, userId: selfId, kind: 'rent', version: game.rented.version });
      }
      if (ok && rankable) void cardRankSync(db, { record: nextRecord, collection: save.collection, profile: rank.profile });
      if (ok && !debug && levelGain.gain && levelGain.gain.to > levelGain.gain.from) void cardRankPut(rank && rank.profile);
      // 助手の服の解放(data/breeder.js。2026-10-27 社長「バトルカードでみゅあのマスターに勝つと解放」)。どの相手・難易度で解放するかは breeder.js が決める。
      // 勝ちの記録を保存できたあとに、別に保存する(こちらが書けなくても勝ちの記録は落とさない。次に開いたとき、
      // 記録の MASTER の勝ちから解放し直せる)。デバッグの対戦は呼ばない(見本・練習試合は上で抜けている)
      if (ok && outcome === 'win' && !debug) {
        try {
          const unlockEntry = assistantCostumeUnlockEntry(await storeGet(ASSISTANT_COSTUME_UNLOCKED_KEY, null), { who: game.who, level: game.level, outcome });
          if (unlockEntry && await storeSet(unlockEntry.key, unlockEntry.next)) addAssistantCostumeUnlockedNow(unlockEntry.next);
        } catch (_) { /* 解放の保存に失敗しても、対戦の結果はそのまま出す */ }
      }
      // クイック周回ぶん: 周回クリア扱いにするのは、ビートと同じく、AUTO設定のクイックの難易度を通したことがある人だけ(配る側が決める)
      let quick = null;
      if (loops > 0 && onQuickLoops) { try { quick = await onQuickLoops(loops); } catch (_) { quick = null; } }
      // 足せた周の数を、その日の数へ足す(トップの周回の札の詳細「今日バトルカードで足した周回」)
      if (ok && quick) await persist({ daily: { ...reward.daily, quickLoops: (reward.daily.quickLoops || 0) + loops } }, { daily: reward.daily }, [await cardRecordDetailEntry(nextRecord, (d) => ({ ...d, quick: d.quick + loops }))]);
      // 対戦後のひとこと(AI)の材料。見本の対戦・マルチは聞かない
      const talkFacts = !game.demo && !game.pvp ? cardTalkAfterFacts(db, st, { cpu: CARD_CPU, outcome, level: game.level, comeback }) : null;
      // 過去の対戦を見る(93): この試合の手の一覧を端末に取っておく。保存できたら結果の画面に「この対戦を見る」
      let replayId = null;
      if (replayRec && await cardReplaySave(replayRec)) replayId = replayRec.id;
      if (ok && !game.demo) cardLifeOnMatch({ assistantId: game.who, won: outcome === 'win', at: Date.now() });
      if (ok && !game.demo && game.aiDeck && typeof cardAiDeckAfterMatch === 'function') void cardAiDeckAfterMatch(game.who);
      setResult({ outcome, reward, opened, saved: ok, who: game.who, level: game.level, loops, quick, facts, talk: talkFacts, replay: replayId, rankGain: ok ? levelGain.gain : null, lifeUp: lifeMult > 1, aiDeck: game.aiDeck || null });
      onBgm && onBgm(cardBgmOf(save.bgm.top));
      onNavigate('CARD_TOP');
      setView('result');
    };
    // 対戦開始の画面(83-card-battle-vs.jsx)。出し終わるかタップしたら、対戦の画面へ(場はもう作ってあり、見せるだけ)
    if (game.intro) return <CardVsIntro key={`vs-${game.key}`} db={db} intro={game.intro} meIcon={rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null} onDone={() => setGame((g) => (g && g.key === game.key ? { ...g, intro: null } : g))}/>;
    // オートの「結果だけ見る」: 対戦の画面を出さずに、一瞬で最後まで打って結果へ(対戦開始の画面も出さない)
    if (game.auto && game.auto.quick && game.share && !game.replay) return <CardAutoQuick key={`quick-${game.key}`} db={db} game={game} onActLog={cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogAct : null} onFinish={boardFinish}/>;
    // 大会の見返しは、下の人もその試合のブリーダー(見ている人のアイコンと名前は出さない)
    const tourMe = game.replay && game.replay.tour ? { name: game.replay.tour.me.name, icon: game.replay.tour.me.icon || null } : null;
    return <CardBattleBoard key={game.key} db={db} game={game} onProgress={cpuOpenProgress} onActLog={cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogAct : null} meProfile={tourMe || (rank && rank.profile)} meIcon={tourMe ? null : rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null} quickRun={quickRun ? { loops: quickRun.loops, stopped: quickRun.stopped } : null} onFinish={boardFinish}/>;
  }

  const allAssistants = typeof ASSISTANTS !== 'undefined' ? ASSISTANTS : [];
  const foes = (debug ? allAssistants.filter((a) => cardFoeReleased(a.id)) : assistantsUnlockedFrom(seenStoryIds)).filter((a) => CARD_AI_HABITS[a.id]);
  const activeDeck = save.decks.decks.find((d) => d.id === save.decks.active) || save.decks.decks[0] || null;
  const deckIssues = activeDeck ? [...cardDeckProblems(db, activeDeck), ...cardDeckOwnProblems(db, activeDeck, save.collection)] : ['デッキがありません'];
  // 使えるデッキが1つでもあれば「対戦する」を押せる(どれで戦うかは次のデッキ選びで決める)
  const deckUsable = cardDeckPickChoices(db, save.decks, save.collection).some((c) => c.why.length === 0);
  const btn = 'mh-button min-h-[52px] w-full rounded-2xl font-black active:scale-[.98] disabled:opacity-40';
  // 対戦開始の画面に出す、こちらの名前と、場の3体(0=こちら・1=相手)
  const myName = (rank && rank.profile && rank.profile.name) || 'あなた';
  const vsMons = (st, side) => ((st && st.players && st.players[side] && st.players[side].mons) || []).map((m) => m.no);

  // 練習試合(チュートリアル)を始める。相手はみゅあ・デッキはドラが貸す(選んだスターターとは別)
  const startTutorial = () => {
    setResult(null);
    const tst = cardTutorialGame(db);
    const mua = allAssistants.find((a) => a.id === 'mua');
    // 練習試合はみゅあで短く(ひとことは1つ・デッキ名は出さない。2026-10-26 社長 案A)
    const intro = { mode: 'tutorial', foe: { who: 'mua', name: mua ? mua.name : 'みゅあ', line: CARD_VS_TUTORIAL_LINE, monsters: vsMons(tst, CARD_CPU) }, me: { name: '練習試合', monsters: vsMons(tst, CARD_ME) } };
    setGame({ key: `tutorial-${Date.now()}`, st: tst, who: 'mua', level: 'easy', tutorial: true, intro });
    onBgm && onBgm(CARD_AI_BGM.mua); // 練習試合は、みゅあの曲(#3634 の前と同じ)
    onNavigate('CARD_BATTLE');
  };
  // opts.rented … みんなのデッキ(95)で借りたデッキで戦う(デッキ選びの kind:'rent' の行)。借り物なので、持っているかは見ない
  // ほかのブリーダーの登録デッキと戦う前に、助手と対戦と同じく自分のデッキを選ぶ(2026-10-31 テスターさんの要望。前に選んだデッキから始まる)。
  //   back … デッキ選びで「戻る」を押したときに戻る画面(フリー対戦の「ほかのブリーダー」タブ / デッキ登録の画面)
  const askShareDeck = (entry, level, back) => { Audio_.fgSe.tap(); setDeckPick({ next: 'cpu', pick: { who: entry.tactics.habit, level, share: entry }, back }); setView('deckPick'); };
  const startBattle = (pick = foe, deck = activeDeck, opts = {}) => {
    const rented = opts && opts.rented ? opts.rented : null;
    // 個人杯のリアルタイム杯(④): 自分も相手も、始まる時刻に取った登録デッキの写し。種と先攻は杯の試合のもの(見返しで同じ試合になる)
    const cup = opts && opts.cup ? opts.cup : null;
    // オートで挑む(案B): ほかのブリーダーの登録デッキと戦うときだけ。自分の側の打ち方は、選んだデッキの戦術カード(相手役と同じ cardSharePolicy)
    const autoIn = opts && opts.auto && opts.auto.tactics && pick.share ? opts.auto : null;
    const issues = deck ? (rented || cup ? cardDeckProblems(db, deck) : [...cardDeckProblems(db, deck), ...cardDeckOwnProblems(db, deck, save.collection)]) : ['デッキがありません'];
    if (!deck || issues.length) { setNotice(issues.join('・')); return; }
    const activeDeck = deck; // 下は選んだデッキで組む(デッキ選びで書き換えた active は、この描画ではまだ古いので受け取った物を使う)
    // みんなのデッキ(95): 登録デッキがそのまま相手。打ち方は登録した戦い方(盤面の policy)・名前とアイコンは登録した人
    const share = pick.share || null;
    // 育つ助手の型(助手部の口 assistantLifeCardStyle。2026-11-08)。助手と対戦だけ(杯・みんなのデッキは今のまま)。口が無い・知らない値は型なし(今どおり)
    // 印が真なら、3つのデッキから今日のデッキを選ぶ(83-card-ai-deck.jsx の cardAssistantDeckPick: 今の型6割・ほか2割ずつ。保存した方針で組む)
    const aiPick = !share && !(opts && opts.cup) && cardGrowStyleOn() && typeof cardAssistantDeckPick === 'function' ? cardAssistantDeckPick(pick.who, Math.random, pick.level, { playerDeck: activeDeck }, typeof cardAiDeckNextId === 'function' ? cardAiDeckNextId(pick.who) : typeof cardAiDeckNextStyle === 'function' ? cardAiDeckNextStyle(pick.who) : null) : null;
    if (aiPick && typeof cardAiDeckNextDone === 'function') cardAiDeckNextDone(pick.who); // 次の対戦の型は決め直す
    // 提案のデッキと初めて戦う印(VS の台詞はこの1回だけ。83 の cardAiDeckWishFought)
    if (aiPick && aiPick.wishFirst && typeof cardAiDeckWishFought === 'function') void Promise.resolve(cardAiDeckWishFought(pick.who, aiPick.name)).catch(() => {});
    const foeStyle = aiPick ? aiPick.styleId : null;
    // 毎試合、好きなモンスター ベスト4から3体を選んで組み直す(MASTER はこちらのデッキも見る)
    const cpuDeck = share ? { monsters: share.deck.monsters.slice(), cards: share.deck.cards.slice(), sameBlood: cardShareSameBlood(db, share.deck) }
      : aiPick ? aiPick.deck : cardAiBuildDeck(db, pick.who, pick.level, Math.random, { playerDeck: activeDeck });
    const seed = cup ? cup.seed : (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    const gameKey = cup ? `cup-${cup.matchId}-${Date.now().toString(36)}` : `${seed}`; // 試合の番号(手の記録と同じにする)
    // 杯の first は 0 = a が先攻。自分が b 側(side 1)なら向きを入れかえる
    const first = cup ? ((cup.first === cup.side) ? CARD_ME : CARD_CPU) : Math.random() < 0.5 ? CARD_ME : CARD_CPU;
    const assistant = share ? null : allAssistants.find((a) => a.id === pick.who);
    let st = cardCreateGame(db, { decks: [{ monsters: activeDeck.monsters, cards: activeDeck.cards }, cpuDeck], names: ['あなた', share ? share.name : assistant ? assistant.name : 'あいて'], seed, first });
    // 検査のときだけ: 始まりの場を決めた形に差しかえる(window.__mhCardScene が関数のときだけ。ふだんの遊びでは無い)
    if (typeof window !== 'undefined' && typeof window.__mhCardScene === 'function') { try { st = window.__mhCardScene(cardClone(st)) || st; } catch (_) { /* 差しかえに失敗したら、ふつうの始まりのまま */ } }
    setResult(null);
    // 対戦開始の画面: 相手の助手のひとこと(助手ごと・難易度ごと)と、組んだ中身から付けたデッキ名
    const intro = share ? { mode: 'assistant', foe: { who: null, name: share.name, icon: share.icon, frame: share.frame, line: null, deckName: share.tactics.name || null, monsters: vsMons(st, CARD_CPU) },
      me: { name: myName, deckName: activeDeck.name || null, monsters: vsMons(st, CARD_ME) } } : { mode: 'assistant',
      foe: { who: pick.who, name: assistant ? assistant.name : 'あいて', line: (aiPick && cardAiDeckVsLine(pick.who, aiPick)) || (CARD_VS_LINES[pick.who] || {})[pick.level] || null, deckName: cardAssistantDeckName(db, cpuDeck, pick.who, pick.level), monsters: vsMons(st, CARD_CPU),
        ...(aiPick && aiPick.name ? { styleName: aiPick.name, styleId: aiPick.styleId, deckId: aiPick.deckId || aiPick.styleId, deckFrom: aiPick.deckFrom === 'past' ? 'past' : 'now' } : {}) },
      me: { name: myName, deckName: activeDeck.name || null, monsters: vsMons(st, CARD_ME) } };
    const auto = autoIn ? { tactics: autoIn.tactics, level: typeof cardShareFightLevel === 'function' ? cardShareFightLevel(autoIn.tactics) : 'master', sameBlood: !!cardShareSameBlood(db, activeDeck), quick: !!autoIn.quick } : null;
    // カード部屋にいる助手と対戦: 始めた時点でいたかで決める(手で遊ぶ助手と対戦だけ。みんなのデッキ・杯・オートは上げない)
    //   1つの時間帯で助手1人につき1回まで(cardLifeRewardLeft。2026-11-08 社長)。数える時間帯も始めた時点のもの(lifeSlot)
    const lifeUp = !share && !cup && !auto && cardLifeAtCard(pick.who) && cardLifeRewardLeft(pick.who);
    const lifeSlot = lifeUp ? (cardLifeSlotNow() || {}).abs : null;
    setGame({ key: gameKey, st, who: pick.who, level: pick.level, settings: save.settings, intro: auto && auto.quick ? null : intro, cpuSameBlood: !!cpuDeck.sameBlood, eventMult: cup ? 1 : cardEventBonusMult(), ...(lifeUp ? { lifeUp: true, lifeSlot } : {}), ...(aiPick ? { aiDeck: { style: aiPick.styleId, name: aiPick.name, team: intro.foe.deckName || null, deckId: aiPick.deckId || aiPick.styleId, deckFrom: aiPick.deckFrom === 'past' ? 'past' : 'now' } } : {}), ...(share ? { share } : {}), ...(cup ? { cup } : {}), ...(auto ? { auto } : {}),
      ...(rented ? { rented: { ownerId: rented.ownerId, version: rented.version, name: rented.owner } } : {}) });
    const scene = typeof window !== 'undefined' && typeof window.__mhCardScene === 'function';
    cpuLogRef.current = scene ? null : { id: gameKey, style: foeStyle || 'normal', styleName: (aiPick && aiPick.name) || null, seed, first, decks: [{ monsters: activeDeck.monsters, cards: activeDeck.cards }, cpuDeck], foeName: intro.foe.name, deckName: intro.foe.deckName || null, acts: [] };
    // 途中で閉じたときに投了として数えるための印(CARD_CPU_OPEN_KEY)。書けなかったら、終わりにも印を見ない
    //   みんなのデッキの対戦は数えない(途中で閉じても投了の記録は付かない・ビートPも入らない)
    if (!share) void writeCpuOpen({ id: `${seed}`, who: pick.who, level: pick.level, rankable: !!(rank && rank.send) && !debug, at: Date.now(), beat: Date.now(), facts: cardResultFacts(st, CARD_ME) }, true);
    // 対戦の BGM: オプションで曲を決めていればその曲、「おまかせ」なら相手の助手に合わせる
    onBgm && onBgm(cardBgmOf(cardCpuPlaylistOf(save.cpuPlaylist, pick.who))); // 並びは対戦を始めるたびにシャッフルし直す(60-app)
    onNavigate('CARD_BATTLE');
  };
  startBattleRef.current = startBattle;
  // レイドのボスと戦う(82-card-raid-core.jsx)。回数を使う(rc.onStart)のは、デッキを選んで始める時だけ。使えなければ始めない
  //   ボスは助手ではないので、助手の記録・ランキング・ごほうび・投了の印(CARD_CPU_OPEN_KEY)・ひとことは通らない
  const startRaidBattle = async (rc, deck) => {
    if (!rc || raidStartingRef.current) return;
    const issues = deck ? [...cardDeckProblems(db, deck), ...cardDeckOwnProblems(db, deck, save.collection)] : ['デッキがありません'];
    if (issues.length) { setNotice(issues.join('・')); setDeckPick({ next: 'raid', pick: { who: 'raid', level: cardRaidTierOf(rc.tierIndex).level, raid: rc } }); setView('deckPick'); return; }
    raidStartingRef.current = true;
    try {
      let ok = false;
      try { ok = typeof rc.onStart === 'function' ? (await rc.onStart()) !== false : true; } catch (_) { ok = false; }
      if (!ok) { setNotice('きょうの挑戦の回数がありません'); setRaid(null); setView('top'); if (typeof rc.onClose === 'function') rc.onClose('noCount'); return; }
      const tier = cardRaidTierOf(rc.tierIndex);
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      // 挑むたびに、ボスの3体(ハム種2体+ほか1体)と山札が少し変わる(台帳 r1126-101 追記1)
      const cpuDeck = cardRaidBossDeck(db, rc.tierIndex, seed);
      const first = Math.random() < 0.5 ? CARD_ME : CARD_CPU;
      const bossName = rc.bossName || CARD_RAID_BOSS.name;
      const st = cardRaidPrepareGame(cardCreateGame(db, { decks: [{ monsters: deck.monsters, cards: deck.cards }, cpuDeck], names: ['あなた', bossName], seed, first }), rc.tierIndex, CARD_CPU);
      setResult(null);
      setRaidDone(null);
      const intro = { mode: 'assistant', foe: { who: null, name: bossName, icon: null, frame: null, raidBoss: true, line: null, deckName: CARD_RAID_BOSS.deckName, monsters: vsMons(st, CARD_CPU) },
        me: { name: myName, deckName: deck.name || null, monsters: vsMons(st, CARD_ME) } };
      setGame({ key: `raid-${seed}`, st, who: 'raid', level: tier.level, settings: save.settings, intro, raid: { tier: Math.max(0, Math.floor(Number(rc.tierIndex) || 0)), tierName: rc.tierName || '', bossName, run: rc } });
      // レイドのボスとの対戦はクリスマスのレイドバトル曲「winter fall」(台帳 r1126-023)。曲が無いときは今までどおり
      onBgm && onBgm(typeof XMAS_RAID_BATTLE_BGM_TRACK === 'string' && BGM_TRACK_BY_ID[XMAS_RAID_BATTLE_BGM_TRACK] ? XMAS_RAID_BATTLE_BGM_TRACK : cardBgmOf(cardCpuPlaylistOf(save.cpuPlaylist, 'kyuko')));
      onNavigate('CARD_BATTLE');
    } finally { raidStartingRef.current = false; }
  };


  // ---- はじめのスターターを開ける(パックと同じ画面。閉じたら、練習試合がまだなら練習試合へ) ----
  if (view === 'starter-open' && starterOpen) {
    const needTutorial = !save.tutorial.done && !save.tutorial.skipped;
    return <CardPackOpen db={db} result={{ ...starterOpen, doneLabel: raid ? 'ボスに挑む' : needTutorial ? '練習試合へ' : 'トップへ戻る' }} onDone={() => {
      setStarterOpen(null);
      // レイドから来た人: 練習試合は後に回して(次に MFバトルカードを開いたときの案内のまま)、ボス戦のデッキえらびへ
      if (raid) { setDeckPick({ next: 'raid', pick: { who: 'raid', level: cardRaidTierOf(raid.tierIndex).level, raid } }); setView('deckPick'); return; }
      setView('top'); if (needTutorial) startTutorial();
    }}/>;
  }

  // ---- スターター選び(一度きり) ----
  if (view === 'starter') {
    const kits = Object.values(db.starters);
    const pick = kitPick ? db.starters[kitPick] : null;
    return (
      <div data-mh-screen data-card-top="starter" className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="スターターを選ぶ" accent="text-amber-200" onBack={save.starter ? () => setView('top') : raid ? () => { const rc = raid; setRaid(null); setView('top'); if (typeof rc.onClose === 'function') rc.onClose('back'); } : onExit} note="最初の1つは無料。選ばなかった2つは、あとでビートPで買えます"/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
          {kits.map((k) => (
            // 「中身を見る」で、選ぶ前に入っているカードを確かめられる(2026-10-27 社長「最初にやるときにスターターパックの中身が分からない」案A)
            <div key={k.id} className="relative">
              <button type="button" data-card-kit={k.id} onClick={() => { Audio_.fgSe.tap(); setKitPick(k.id); }} className={`w-full rounded-2xl border-2 p-2 text-left ${kitPick === k.id ? 'border-amber-300 bg-amber-500/15' : 'border-white/10 bg-slate-900/70'}`}>
                <div className="pr-[84px] text-[15px] font-black text-white">{k.name}</div>
                <div className="mt-1 flex gap-1.5">{k.monsters.map((no) => <img key={no} src={CARD_IMG(cardMonsterOf(db, no).img)} alt={cardMonsterOf(db, no).name} className="w-[27%] rounded-md"/>)}</div>
                <div className="mt-1 text-[12px] font-bold text-slate-300">{k.monsters.map((no) => cardMonsterOf(db, no).name).join('・')} と技カード50枚</div>
              </button>
              <button type="button" data-card-kit-contents={k.id} onClick={() => { Audio_.fgSe.tap(); setKitView(k); }} className="absolute right-2 top-2 min-h-[30px] rounded-lg border border-sky-300/60 bg-sky-900/70 px-2 text-[11px] font-black text-sky-100 active:scale-95">中身を見る</button>
            </div>
          ))}
        </div>
        <div className={SCREEN_FOOTER_CLASS}>
          <button type="button" disabled={!pick} className={`${btn} mh-button-primary`} onClick={async () => {
            const g = cardGrantStarter(db, save, kitPick, Date.now());
            if (!g) { setNotice('スターターはもう受け取っています'); setView('top'); return; }
            const before = save.collection;
            const ok = await persist(g);
            setNotice(ok ? `「${pick.name}」を受け取りました。ビートP${CARD_STARTER_POINT}もいっしょに！` : '保存できませんでした。もう1度お試しください');
            // 受け取ったら、ブースターパックと同じ画面で開けて中身を見せてから練習試合へ(2026-10-27 社長「最初に手に入れたときも」)。
            //   ここを通るのは、まだスターターを持っていない人だけ(cardGrantStarter が2回目を断る)なので、もう持っている人には出ない
            if (ok) { setStarterOpen(cardStarterOpenResult(db, kitPick, before, false)); setView('starter-open'); }
          }}>{pick ? `「${pick.name}」にする` : 'キットを選んでください'}</button>
        </div>
        {kitView && <CardStarterContents db={db} kit={kitView} collection={false} onClose={() => setKitView(null)}/>}
      </div>
    );
  }

  // ---- 相手えらび(助手・難易度) ----
  // 対戦の選び方(社長 台帳 #3495「コンピューター戦って表示がやだ」): 助手と対戦/マルチ対戦(できるまで準備中・押せない)
  if (view === 'mode' && homeRefreshOn()) {
    const door = (fn) => () => { Audio_.fgSe.tap(); fn(); };
    const wip = '作っている途中(デバッグ)';
    return <RefreshCardMode db={db} deck={activeDeck} onBack={() => setView('top')}
      faces={assistantsUnlockedFrom(seenStoryIds).filter((x) => CARD_AI_HABITS[x.id])}
      guide={shareGuide && topAssistant ? (
        <div data-card-share-guide className="mb-2 flex shrink-0 items-start gap-2 rounded-xl border-2 bg-slate-950 p-2.5" style={{ borderColor: topAssistant.accent }}>
          {topAssistant.image && <img src={topAssistant.image} alt="" aria-hidden="true" className="h-14 w-14 shrink-0 rounded-xl object-cover object-top"/>}
          <span className="min-w-0 flex-1 text-[12px] font-bold leading-snug text-white" style={JA_WRAP_STYLE}><b className="mr-1" style={{ color: topAssistant.accent }}>{topAssistant.name}</b>{jaWrap('「フリー対戦」では、助手のほかに、ほかのブリーダーが登録したデッキとも戦えるようになったよ。「デッキ登録」で自分のデッキを登録して、戦術カードで戦い方を組んでみてね!')}
            <span className="mt-1.5 flex justify-end"><PlateButton thin data-card-share-guide-close onClick={closeShareGuide}>分かった</PlateButton></span></span>
        </div>) : null}
      doors={[
        { key: 'assistant', attr: { 'data-card-mode-assistant': '' }, label: shareForm ? 'フリー対戦' : '助手と対戦', sub: shareForm ? '助手や、ほかのブリーダーのデッキと戦う' : '助手のみんなと戦う・強さは5段', onClick: door(() => setView('foe')) },
        { key: 'multi', attr: { 'data-card-mode-multi': '' }, label: 'マルチ対戦', sub: 'ブリーダーどうしで戦う', disabled: !(debug || cardPvpOpen()), tag: cardPvpOpen() ? '' : debug ? wip : '準備中', onClick: door(() => setView('pvp')) },
        typeof CardTacticsScreen === 'function' && shareForm && { key: 'tactics', attr: { 'data-card-mode-tactics': '' }, label: 'デッキ登録', sub: 'デッキを登録・戦術カードを組む', tag: cardShareOpen() ? '' : wip, onClick: door(() => { setTacticsBack('mode'); setView('tactics'); }) },
        typeof CardTournament === 'function' && shareForm && debug && { key: 'tour', attr: { 'data-card-mode-tour': '' }, label: '大会', sub: '登録したデッキで出る', tag: 'デバッグ', onClick: door(() => setView('tour')) },
        typeof CardCup === 'function' && shareForm && (debug || cardCupOpen()) && { key: 'cup', attr: { 'data-card-mode-cup': '' }, label: '個人杯', sub: '大会を開く・仲間の大会に出る', tag: cardCupOpen() ? '' : wip, onClick: door(() => setView('cup')) },
      ].filter(Boolean)}/>;
  }
  if (view === 'mode') {
    // トップと同じ作り(舞台の背景・色つきの大きい札)にそろえる。札の中に、戦える助手の顔を並べる(2026-10-24 改善部の点検 V8「下半分が空く」)
    return (
      <div data-mh-screen data-card-top="mode" className="mhms-stage relative flex h-full min-h-0 flex-1 flex-col overflow-hidden p-4 text-white">
        <RhythmModeSelectStage notes={false}/>
        <div className="relative z-10"><ScreenHead title="対戦" accent="text-amber-200" onBack={() => setView('top')} note="だれと戦うかを選びます"/></div>
        {shareGuide && topAssistant && (
          <div data-card-share-guide className="relative z-10 mb-2 flex items-start gap-2 rounded-2xl border border-amber-300/60 bg-slate-950/85 p-2.5">
            {topAssistant.image && <img src={topAssistant.image} alt="" aria-hidden="true" className="h-14 w-14 shrink-0 rounded-xl object-cover object-top"/>}
            <span className="min-w-0 flex-1">
              <b className="block text-[12px] font-black text-amber-200">{topAssistant.name}</b>
              <span className="block text-[12px] font-bold leading-snug text-white" style={JA_WRAP_STYLE}>{jaWrap('「フリー対戦」では、助手のほかに、ほかのブリーダーが登録したデッキとも戦えるようになったよ。「デッキ登録」で自分のデッキを登録して、戦術カードで戦い方を組んでみてね!')}</span>
              <button type="button" data-card-share-guide-close onClick={closeShareGuide} className="mt-1.5 rounded-lg bg-amber-400 px-3 py-1 text-[12px] font-black text-slate-950">分かった</button>
            </span>
          </div>
        )}
        {/* 札は上下の真ん中に置く。札が多くて収まらないときは上から並べて巻き取れる(justify-center だと上の札が画面の外へ出て押せなくなる。2026-10-30 大会の札を足したとき) */}
        {/* 横の画面は札を2列にして、5つとも1画面に入れる(縦1列だと3つ目から切れていた。2026-11-01 見た目の点検 E)。上下の空きの部品は横では使わない。上へそろえる(まんなかにそろえると、568×320 ではみ出した札の上が切れて巻き取れなかった) */}
        <div className={`${SCREEN_LIST_CLASS} relative z-[1] flex flex-col space-y-3 pb-4 landscape:grid landscape:grid-cols-2 landscape:auto-rows-max landscape:content-start landscape:gap-2 landscape:space-y-0 landscape:pb-1`}>
          {/* 札の高さは5つともそろえる(2026-10-31 社長「高さがばらばら」)。フリー対戦の顔の並びが入る高さ(112px)に合わせ、顔は小さめ(h-8) */}
          <div aria-hidden="true" className="flex-1 landscape:hidden"/>
          <button type="button" data-card-mode-assistant className="mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-orange-200 via-orange-400 to-rose-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]" onClick={() => { Audio_.fgSe.tap(); setView('foe'); }}>
            {/* 札の透かしの英字は、トップ・モンヒロビートと同じ置き方(端で切れて見えるのも同じ作り) */}
            <span aria-hidden="true" className="mhms-mark">ASSISTANT</span>
            <span className="relative flex items-center gap-2"><span aria-hidden="true" className="text-3xl leading-none landscape:text-2xl">⚔️</span><span><b className="block text-[22px] font-black italic leading-tight landscape:text-[17px]">{shareForm ? 'フリー対戦' : '助手と対戦'}</b><small className="block text-[11px] font-black text-slate-900/80">{shareForm ? '助手や、ほかのブリーダーのデッキと戦う' : '助手のみんなと戦う・強さは5段'}</small></span></span>
            {/* 顔は、もう会っている助手だけ(まだ会っていない助手が見えるとネタバレ。デバッグでも同じ) */}
            <span aria-hidden="true" className="relative flex -space-x-2">{assistantsUnlockedFrom(seenStoryIds).filter((x) => CARD_AI_HABITS[x.id]).map((x) => <img key={x.id} src={assistantFaceImage(x, 'normal')} alt="" className="h-8 w-8 rounded-full border-2 landscape:h-6 landscape:w-6 border-white/80 bg-slate-900 object-cover object-top shadow"/>)}</span>
          </button>
          {/* マルチ対戦(91-card-battle-multi.jsx)。MFバトルカードの公開の印と同じ日に開く(cardPvpOpen・社長 案A)。それまではデバッグ設定から入ったときだけ押せる */}
          <button type="button" data-card-mode-multi disabled={!(debug || cardPvpOpen())} onClick={() => { Audio_.fgSe.tap(); setView('pvp'); }} className="mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-sky-200 via-sky-400 to-indigo-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98] disabled:opacity-50" style={{ animationDelay: '60ms' }}>
            <span aria-hidden="true" className="mhms-mark">MULTI</span>
            <span className="relative flex items-center gap-2"><span aria-hidden="true" className="text-3xl leading-none landscape:text-2xl">🎮</span><span><b className="block text-[22px] font-black italic leading-tight landscape:text-[17px]">マルチ対戦</b><small className="block text-[11px] font-black text-slate-900/80">ブリーダーどうしで戦う</small></span></span>
            {!cardPvpOpen() && <span className="relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white">{debug ? '作っている途中(デバッグ)' : '準備中'}</span>}
          </button>
          {/* デッキ登録(95 の登録+96・97 の戦術カード。2026-10-29 社長)。公開の印(cardShareOpen)までは、デバッグ設定から入ったときだけ出す */}
          {typeof CardTacticsScreen === 'function' && shareForm && (
            <button type="button" data-card-mode-tactics onClick={() => { Audio_.fgSe.tap(); setTacticsBack('mode'); setView('tactics'); }} className="mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-600 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]">
              <span aria-hidden="true" className="mhms-mark">DECKS</span>
              <span className="relative flex items-center gap-2"><span aria-hidden="true" className="text-3xl leading-none landscape:text-2xl">🗂️</span><span><b className="block text-[22px] font-black italic leading-tight landscape:text-[17px]">デッキ登録</b><small className="block text-[11px] font-black text-slate-900/80">デッキを登録する・戦術カードを組む・引く</small></span></span>
              {!cardShareOpen() && <span className="relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white">作っている途中(デバッグ)</span>}
            </button>
          )}
          {/* MFバトルカード大会(99)。プレイヤーの入口は HOME の札とプロフィールの「公式杯の記録」(2026-10-31 社長「対戦えらびの大会の札は消す」)。
              ここはデバッグ設定から入ったときだけ(見返しの見本を開く道) */}
          {typeof CardTournament === 'function' && shareForm && debug && (
            <button type="button" data-card-mode-tour onClick={() => { Audio_.fgSe.tap(); setView('tour'); }} className="mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-yellow-100 via-yellow-300 to-amber-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]">
              <span aria-hidden="true" className="mhms-mark">CUP</span>
              <span className="relative flex items-center gap-2"><span aria-hidden="true" className="text-3xl leading-none landscape:text-2xl">🏆</span><span><b className="block text-[22px] font-black italic leading-tight landscape:text-[17px]">大会</b><small className="block text-[11px] font-black text-slate-900/80">登録したデッキで出る・毎日自動で対戦</small></span></span>
              <span className="relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white">デバッグ</span>
            </button>
          )}
          {/* 個人杯(99-card-cup)。公開の印(cardCupOpen)までは、デバッグ設定から入ったときだけ出す */}
          {typeof CardCup === 'function' && shareForm && (debug || cardCupOpen()) && (
            <button type="button" data-card-mode-cup onClick={() => { Audio_.fgSe.tap(); setView('cup'); }} className="mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-lime-100 via-emerald-300 to-teal-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]">
              <span aria-hidden="true" className="mhms-mark">MY CUP</span>
              <span className="relative flex items-center gap-2"><span aria-hidden="true" className="text-3xl leading-none landscape:text-2xl">🎌</span><span><b className="block text-[22px] font-black italic leading-tight landscape:text-[17px]">個人杯</b><small className="block text-[11px] font-black text-slate-900/80">自分で大会を開く・仲間の大会に出る</small></span></span>
              {!cardCupOpen() && <span className="relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white">作っている途中(デバッグ)</span>}
            </button>
          )}
          <div aria-hidden="true" className="flex-1 landscape:hidden"/>
        </div>
      </div>
    );
  }
  // デッキ登録(98。2026-10-29 社長「やりづらい」→ 1 デッキ → 2 戦い方 → 3 登録 の1本道)。戻り先: プロフィールから来たら MFバトルカードを閉じる
  const tacticsBackTo = () => { if (tacticsBack === 'exit') { setTacticsBack('mode'); setView('top'); onExit(); return; } setView(tacticsBack); setTacticsBack('mode'); };
  if (view === 'tactics' && typeof CardDeckRegister === 'function') {
    return <CardDeckRegister db={db} decks={save.decks} collection={save.collection} frame={(rank && rank.profile && rank.profile.frame) || null} onBack={tacticsBackTo}
      onOpenList={typeof CardTacticsScreen === 'function' ? () => setView('tacticsList') : null} onOpenMarket={onOpenMarket ? () => { setNotice(''); onOpenMarket(); } : null}
      onOpenReplays={typeof CardDeckReplays === 'function' ? () => setView('deckReplays') : null}/>;
  }
  // 登録デッキが戦われた試合の一覧(95。2026-10-31 社長「案A」)。ぜんぶ/フリー対戦/大会。戻るとデッキ登録へ
  if (view === 'deckReplays' && typeof CardDeckReplays === 'function') {
    return <CardDeckReplays onBack={() => setView('tactics')} onOpenDeck={openDeckReplay}
      onOpenTour={(id, title) => openTourReplay(id, { title, back: 'deckReplays' })} known={new Set(assistantsUnlockedFrom(seenStoryIds).map((x) => x.id))}/>;
  }
  // 持っている戦術カードの一覧(97)。引くのはマーケットの「戦術カード」
  if (view === 'tacticsList' && typeof CardTacticsScreen === 'function') {
    return <CardTacticsScreen db={db} decks={save.decks} point={save.point} onBack={() => setView('tactics')} listOnly
      onPay={async (cost, entries) => (save.point >= cost ? persist({ point: save.point - cost }, {}, entries) : false)}/>;
  }
  if (view === 'share' && typeof CardDeckShare === 'function') {
    return <CardDeckShare db={db} decks={save.decks} collection={save.collection} frame={(rank && rank.profile && rank.profile.frame) || null} onBack={() => setView('mode')}
      unlocked={save.unlocked} debug={debug} onFight={(e, lv) => askShareDeck(e, lv, 'share')}
      onOpenTactics={typeof CardTacticsScreen === 'function' && (debug || cardTacticsOpen()) ? () => { setTacticsBack('share'); setView('tactics'); } : null}/>;
  }
  // MFバトルカード大会(99。2026-10-30 大会 PR3)。ごほうびのビートPは、受け取りの記録(mh_card_tour_claimed_v1)と同じ取引で保存する
  if (view === 'tour' && typeof CardTournament === 'function') {
    const creditTour = async (tour, reward) => {
      const raw = await storeGet(CARD_TOUR_CLAIMED_KEY, null);
      const claimed = cardTourNormalizeClaimed(raw);
      if (!claimed) return false;
      if (claimed.some((c) => c.id === tour.id)) return true; // もう足した(ほかのタブなど)
      return persist({ point: save.point + reward.point }, {}, [
        { key: CARD_TOUR_CLAIMED_KEY, before: raw, next: [...claimed, { id: tour.id, ...reward, at: Date.now() }].slice(-100) },
      ]);
    };
    return <CardTournament initialTour={tourHome} initialTab={tourTab} onBack={() => { if (tourHome) { setTourHome(null); setTourTab(null); onExit(); } else setView('mode'); }} onOpenRegister={typeof CardDeckRegister === 'function' ? () => { setTacticsBack('tour'); setView('tactics'); } : null}
      onCredit={creditTour} onOpenReplay={openTourReplay} onSample={debug ? openTourSample : null} knownAssistants={new Set(assistantsUnlockedFrom(seenStoryIds).map((x) => x.id))}/>;
  }
  // 個人杯(99-card-cup。2026-10-31)。デッキ登録へ行って戻ったら、見ていた杯に戻る(cupOpenId)
  if (view === 'cup' && typeof CardCup === 'function') {
    // 試合の見返し: 公式杯と同じ見返し(93 の cardReplayFromTour)。材料は card_cup_match。とじたら見ていた杯へ戻る
    //   合言葉だけの杯は参加者だけ見られる(card_cup_match_for が自分の番号で確かめる。関数がまだ無いときは前の card_cup_match)
    const openCupReplay = async (id, title, owner = null) => {
      if (!db || typeof cardTourRpc !== 'function' || typeof cardReplayFromTour !== 'function') return false;
      const row = (typeof cardCupRpcSoft === 'function' ? await cardCupRpcSoft('card_cup_match_for', { p_id: id, p_owner: owner || '' }) : null) || (await cardTourRpc('card_cup_match', { p_id: id }));
      const rec = row && typeof row === 'object' ? cardReplayFromTour(db, row, { known: new Set(assistantsUnlockedFrom(seenStoryIds).map((x) => x.id)), title }) : null;
      const g = rec ? cardReplayGameOf(db, rec) : null;
      if (!g) { setNotice('この試合は見返せません'); return false; }
      setGame({ ...g, settings: save ? save.settings : undefined, replay: { ...g.replay, back: 'cup' } });
      onNavigate('CARD_BATTLE');
      return true;
    };
    // リアルタイム杯の自分の試合(④): 材料(種・先攻・両方の写し)を読み、相手が来ていなければ相手の登録デッキの写しと戦う(2人で戦う部屋は 91・区切り3b)
    const playCupLive = async (m) => {
      if (!db || typeof cardTourRpc !== 'function' || typeof cardShareOwnerKey !== 'function') return;
      cupLiveMatchRef.current = { m, play: playCupLive };
      const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const key = await cardShareOwnerKey(false);
      const r = selfId && key ? await cardTourRpc('card_cup_live_match', { p_match: m.id, p_owner: selfId, p_key: key }) : null;
      if (!r || (r.side !== 0 && r.side !== 1) || r.winner === 0 || r.winner === 1) { setNotice('この試合には入れません'); return; }
      const mine = r.side === 0 ? r.a_side : r.b_side, foe = r.side === 0 ? r.b_side : r.a_side;
      // 相手が集合している: サーバが作った合言葉(8文字)の部屋で、2台で戦う(91 の CARD_PVP.cup・自分のデッキは杯の写し)。
      //   ただし、戦えるようになって2分たっても相手が部屋に来ていない(card_cup_live_match を呼んでいない)なら、来ない人と同じく登録デッキと戦う(SQL の absent と同じ決まり)
      const foeHere = r.side === 0 ? r.checkin_b : r.checkin_a;
      const foeJoined = !!(r.side === 0 ? r.join_b : r.join_a);
      const readyAt = Date.parse(r.ready_at) || 0;
      const foeLate = !foeJoined && readyAt > 0 && Date.now() >= readyAt + 2 * 60000;
      if (foeHere && !foeLate) {
        if (typeof CARD_PVP === 'undefined' || !r.room || !mine || !mine.deck) { setNotice('部屋に入れませんでした'); return; }
        const me = rank && rank.profile ? rank.profile : {};
        const ok = CARD_PVP.cup(r.room, { name: me.name || myName, icon: me.icon || '🙂', frame: me.frame || null }, { ...mine.deck, name: (mine.tactics && mine.tactics.name) || '' },
          { matchId: r.id, cupId: r.cup_id, side: r.side, selfId, readyAt });
        if (!ok) { setNotice('部屋に入れませんでした'); return; }
        setView('pvp');
        return;
      }
      if (!mine || !mine.deck || !foe || !foe.deck) { setNotice('デッキの写しが読めませんでした'); return; }
      const tactics = foe.tactics && typeof foe.tactics === 'object' ? foe.tactics : {};
      const share = { name: (typeof cardCupText === 'function' ? cardCupText(foe.name, 40) : String(foe.name || '').slice(0, 40)) || 'ブリーダー', icon: foe.icon || null, frame: null,
        deck: foe.deck, tactics: { ...tactics, name: tactics.name || null } };
      startBattle({ who: tactics.habit || 'mua', level: 'normal', share }, mine.deck,
        { cup: { matchId: r.id, cupId: r.cup_id, side: r.side, seed: r.seed, first: r.first, selfId } });
    };
    // 杯の試合のあと・入れなかったときの知らせ(下に小さく出す)
    return <><CardCup onBack={() => { setCupOpenId(null); setView('mode'); }} initialCup={cupOpenId} onCupChange={setCupOpenId} onOpenReplay={openCupReplay} onPlayLive={playCupLive} getAdapters={debug || (typeof cardCupPrizeOpen === 'function' && cardCupPrizeOpen()) ? cupAdapters : null}
      onOpenRegister={typeof CardDeckRegister === 'function' ? () => { setTacticsBack('cup'); setView('tactics'); } : null}/>
      {notice && <div data-card-cup-toast className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[92vw] rounded-full bg-slate-950/95 px-4 py-2 text-[13px] font-black text-amber-100 shadow-lg" style={JA_WRAP_STYLE}>{jaWrap(notice)}</div>}
    </>;
  }
  // ---- レイドのボスとの1戦の結果(与ダメージ・倒した数・レイドへ足すダメージ)。閉じるとレイド画面へ ----
  if (view === 'raidResult' && raidDone) {
    const r = raidDone;
    const close = () => { const rc = raid; setRaid(null); setRaidDone(null); setView('top'); if (rc && typeof rc.onClose === 'function') rc.onClose('done'); };
    const sending = r.sent === null;
    return (
      <div data-mh-screen data-card-raid-result className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="レイドバトルの結果" accent="text-red-200" onBack={sending ? null : close}/>
        {/* 2026-12-06 束5(ui-rules §11): 勝ち負けは結果の帯・主役はレイドへ与えたダメージ(金のふちの見せ場の札)。
            中は同じ大きさの升を3つ。下が大きく空いていたので、帯と札を大きくし、戻るは下の列の金の板に。数字・送る処理は変えていない */}
        <div className={`${SCREEN_LIST_CLASS} space-y-3 pb-4`}>
          <CardResultBanner title={r.outcome === 'win' ? '勝ちました！' : r.outcome === 'resign' ? '投了しました' : '負けました'} sub={r.outcome === 'win' ? 'YOU WIN' : r.outcome === 'resign' ? 'SURRENDER' : 'YOU LOSE'} tone={r.outcome === 'win' ? 'win' : 'lose'}/>
          <div className="rounded-2xl border-2 border-[#fde047] bg-[#fde047]/10 p-4 text-center">
            <div className="text-[13px] font-black text-white">{r.bossName}{r.tierName ? `(${r.tierName})` : ''}</div>
            {/* 戦ったボスの3体のカード(下が大きく空いていたので、絵を主役に) */}
            {Array.isArray(r.bossMons) && r.bossMons.length > 0 && (
              <div data-card-raid-boss-cards className="mx-auto mt-2 grid max-w-[300px] grid-cols-3 gap-2">
                {r.bossMons.slice(0, 3).map((no, i) => { const m = cardMonsterOf(db, no); return <img key={`${no}-${i}`} src={CARD_IMG(m ? m.img : no)} alt={m ? m.name : ''} className="aspect-[5/7] w-full rounded-lg object-cover"/>; })}
              </div>
            )}
            <div className="mt-3 text-[11px] font-bold text-slate-300">レイドへ与えたダメージ</div>
            <div data-card-raid-damage className="text-[40px] font-black leading-tight text-amber-200 tabular-nums">{r.damage.toLocaleString()}</div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[['ダメージ', <b key="d" data-card-raid-dealt>{r.dealt} / {r.lifeMax}</b>], ['倒した数', `${r.kos}体`], ['自分の番', `${r.turns}回`]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-white/15 bg-black/30 px-1 py-2">
                  <div className="text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{k}</div>
                  <div className="mt-1 whitespace-nowrap text-[16px] font-black text-white tabular-nums">{v}</div>
                </div>
              ))}
            </div>
          </div>
          <div data-card-raid-sent className="text-center text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(sending ? 'レイドへ送っています…' : r.debug ? 'デバッグの試しなので、レイドへは送っていません' : r.sent && r.sent.ok ? 'レイドへ送りました' : '送れませんでした。通信のよい所でレイド画面を開き直してください')}</div>
        </div>
        <div className={SCREEN_FOOTER_CLASS}>
          <PlateButton wide data-card-raid-close disabled={sending} onClick={() => { Audio_.fgSe.tap(); close(); }}>レイドへ戻る</PlateButton>
        </div>
      </div>
    );
  }

  // ---- 対戦の前のデッキ選び(助手と対戦・マルチ。練習試合には出さない) ----
  if (view === 'deckPick' && deckPick) {
    const toPvp = deckPick.next === 'pvp';
    // ほかのブリーダーの登録デッキと戦うとき(2026-10-31 テスターさんの要望)。借りたデッキでは戦わない(ごほうびの扱いを変えないため)
    const sharePick = !!(deckPick.pick && deckPick.pick.share);
    return <><CardDeckPick db={db} decks={save.decks} collection={save.collection}
      note={deckPick.next === 'raid' ? 'レイドのボスと戦うと、挑戦の回数を1回使います' : '選んだデッキは次の対戦でも使います'}
      onBack={() => { const back = deckPick.back; const rc = deckPick.next === 'raid' ? deckPick.pick.raid : null; setDeckPick(null); if (rc) { setRaid(null); setView('top'); if (typeof rc.onClose === 'function') rc.onClose('back'); return; } if (toPvp && CARD_PVP_NEXT.take()) { setView('pvp'); return; } setView(toPvp ? 'mode' : back || 'foe'); }}
      allowRented={!toPvp && !sharePick && deckPick.next !== 'raid'} rentTab={shareForm && !toPvp && !sharePick && deckPick.next !== 'raid'}
      auto={sharePick && typeof cardTacticsAutoOf === 'function' ? { on: shareAuto, onChange: setShareAuto, left: autoLeft, info: autoInfo, quick: shareQuick, extraLeft: autoExtraLeft, tickets: Number.isInteger(sessionTickets) ? sessionTickets : null, ticketNote: autoTicketNote, onExtra: typeof onUseSessionTicket === 'function' && typeof cardAutoRewardAddExtra === 'function' ? () => { setAutoTicketNote(''); setAutoTicketAsk(true); } : null, onQuick: typeof cardShareAutoFinish === 'function' ? setShareQuick : null } : null}
      onPick={async (c) => {
        // 借りたデッキ(みんなのデッキ・95): 自分のデッキの active は書き換えない
        if (c.kind === 'rent') { const next = deckPick; setDeckPick(null); if (next.next !== 'pvp') startBattle(next.pick, c.deck, { rented: c }); return; }
        const deck = save.decks.decks.find((d) => d.id === c.id);
        if (!deck) return;
        if (save.decks.active !== deck.id) {
          const ok = await persist({ decks: { ...save.decks, active: deck.id } });
          if (!ok) { setNotice('保存できませんでした'); return; }
        }
        // オート: 選んだデッキの戦術カード(96 の cardTacticsAutoOf)で、自分の側も動かす
        const autoT = sharePick && shareAuto && typeof cardTacticsAutoOf === 'function' ? await cardTacticsAutoOf(db, deck).catch(() => null) : null;
        if (sharePick && shareAuto && !autoT) { setNotice('戦術カードを読めませんでした'); return; }
        const next = deckPick;
        setDeckPick(null);
        if (next.next === 'pvp') { setView('pvp'); return; }
        if (next.next === 'raid') { void startRaidBattle(next.pick.raid, deck); return; }
        startBattle(next.pick, deck, autoT ? { auto: { tactics: autoT, quick: shareQuick && typeof cardShareAutoFinish === 'function' } } : {});
      }}/>
      {/* セッション券でオートのごほうびをふやす窓(上の CardAutoTicketSheet。結果の画面と同じ部品・何枚使うかを選ぶ) */}
      {autoTicketSheet}
    </>;
  }

  if (view === 'pvp') {
    // 報酬(区切り2・台帳 #119 の対人戦。1日の上限なし): ビートP・その日の数・記録(pvp の勝ち負け)・クイック周回
    // その日はじめての勝ちの +50 は、助手と対戦と同じ印(daily.firstWin)を使う。どちらで勝っても合わせて1日1回(2026-10-26 社長)
    // 91 の結果の画面は point をそのまま「もらったビートP」に出すので、+50 を足した合計を返す(bonus は内訳)
    // ★クイック周回のあとの書き直しにも firstWin を入れる(抜けていて、印が消えて1日に何度も +50 になっていた。2026-10-27 総点検)
    const pvpReward = async (r) => {
      // イベント期間の倍(82-card-event-bonus.jsx)。マルチの2倍のあとに掛ける(2026-11-25 社長 A・3倍)。杯の試合には掛けない。倍は終わった時点のもの
      const pvpEv = typeof CARD_PVP !== 'undefined' && CARD_PVP.get().cup ? 1 : cardEventBonusMult();
      const base0 = cardPvpReward(r.reward, r.facts);
      const base = { ...base0, point: cardEventBonusApply(base0.point, pvpEv), loops: cardEventBonusApply(base0.loops, pvpEv), eventMult: base0.point > 0 || base0.loops > 0 ? pvpEv : 1 };
      // 書く直前に読み直す(助手と対戦と同じ。古い中身で記録・その日の数を上書きしない)
      const fresh = await freshCardSave();
      const daily = fresh.daily;
      const record = fresh.record;
      const win = r.outcome === 'win';
      const bonus = r.reward === 'win' && base.point > 0 && !daily.firstWin ? CARD_FIRST_WIN_BONUS : 0;
      const got = { ...base, point: base.point + bonus, bonus };
      // MFバトルカードのレベル(96)。途中で部屋を出た試合(left)は数えない
      const levelGain = typeof cardLevelEntries === 'function' && (r.reward === 'win' || r.reward === 'lose') ? await cardLevelEntries({ kind: 'pvp', outcome: r.reward, debug, event: pvpEv }) : { entries: [] };
      const rankPoint = (levelGain.gain && levelGain.gain.points) || 0;
      const ok = await persist({ point: save.point + got.point + rankPoint, daily: { ...daily, pvpPoint: daily.pvpPoint + got.point, firstWin: daily.firstWin || bonus > 0 },
        record: { ...record, pvp: { win: record.pvp.win + (win ? 1 : 0), lose: record.pvp.lose + (win ? 0 : 1) } } }, fresh.raw, levelGain.entries);
      let quick = null;
      if (ok && got.loops > 0 && onQuickLoops) { try { quick = await onQuickLoops(got.loops); } catch (_) { quick = null; } }
      if (ok && quick) await persist({ daily: { ...daily, pvpPoint: daily.pvpPoint + got.point, firstWin: daily.firstWin || bonus > 0, quickLoops: (daily.quickLoops || 0) + got.loops } }, { daily: { ...daily, pvpPoint: daily.pvpPoint + got.point, firstWin: daily.firstWin || bonus > 0 } },
        [await cardRecordDetailEntry(record, (d) => ({ ...d, quick: d.quick + got.loops }))]);
      if (ok && !debug && levelGain.gain && levelGain.gain.to > levelGain.gain.from) void cardRankPut(rank && rank.profile);
      return { ...got, saved: ok, quick, rankGain: ok ? levelGain.gain : null };
    };
    // 個人杯の試合(④・CARD_PVP.cup)から来たときは、戻る先は杯の画面
    const pvpBackTo = () => (typeof CARD_PVP !== 'undefined' && CARD_PVP.get().cup ? 'cup' : 'mode');
    return <CardPvpLobby onCupFallback={() => { const x = cupLiveMatchRef.current; if (!x) return; CARD_PVP.leave(); setView('cup'); void x.play(x.m); }} onOpenReplay={(id) => { void openReplay(id, 'pvp'); }} replayHas={cardReplayHas} meIcon={rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null} meFrame={(rank && rank.profile && rank.profile.frame) || null} deck={activeDeck} deckIssues={deckIssues} onBack={(wasCup) => setView(wasCup === true ? 'cup' : pvpBackTo())} onStepAway={() => setView(pvpBackTo())} onPickDeck={() => { setDeckPick({ next: 'pvp' }); setView('deckPick'); }} onReward={pvpReward} assistant={topAssistant} point={save.point} onAssistant={() => setView('foe')} rankSend={!!(rank && rank.send) && !debug} onStart={(g) => {
      setResult(null);
      // 対戦開始の画面: 相手の名前・アイコン・相手がデッキ編成で付けたデッキ名(古い版の相手は送ってこないので出さない)
      const pv = g.pvp || {};
      const intro = { mode: 'pvp', foe: { name: pv.name || 'あいて', icon: pv.icon || '🙂', frame: pv.frame || null, deckName: pv.deckName || null, monsters: vsMons(g.st, CARD_CPU) },
        me: { name: myName, deckName: (activeDeck && activeDeck.name) || null, monsters: vsMons(g.st, CARD_ME) } };
      setGame({ ...g, settings: save.settings, intro });
      onBgm && onBgm(cardBgmOf(save.bgm.pvp) || null);
      onNavigate('CARD_BATTLE');
    }}/>;
  }
  // フリー対戦の「助手/ほかのブリーダー」のタブ(公開まではデバッグの人だけ)
  const foeTabs = shareForm ? (
    <div data-card-foe-tabs className="mb-2 flex shrink-0 gap-1.5" role="tablist">
      {[['assistant', '助手'], ['breeder', 'ほかのブリーダー']].map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={foeTab === id} data-card-foe-tab={id} onClick={() => { Audio_.fgSe.tap(); setFoeTab(id); }}
          className={`flex-1 rounded-xl py-2 text-[13px] font-black ${foeTab === id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>{label}</button>
      ))}
    </div>
  ) : null;
  if (view === 'foe' && shareForm && foeTab === 'breeder' && typeof CardDeckShare === 'function') {
    return <CardDeckShare db={db} decks={save.decks} collection={save.collection} frame={(rank && rank.profile && rank.profile.frame) || null} onBack={() => setView('mode')}
      unlocked={save.unlocked} debug={debug} part="fight" title="フリー対戦" headExtra={foeTabs} onFight={(e, lv) => askShareDeck(e, lv, 'foe')}/>;
  }
  if (view === 'foe') {
    const a = allAssistants.find((x) => x.id === foe.who) || foes[0];
    // いまカード部屋にいる助手(読むだけ・口が無ければだれもいない)。並びは相手えらびの順
    const lifeIds = cardLifeCardIds();
    const lifeFoes = foes.filter((x) => lifeIds.includes(x.id));
    // 1.5倍を使い切った助手(この時間帯ではもう上がらない)。助手は消さず、印を灰色の「済」にする(2026-11-08 社長 Q2 A)
    const lifeSpent = Object.fromEntries(lifeFoes.map((x) => [x.id, cardLifeRewardSpent(x.id)]).filter((e) => e[1]));
    const lifeUpFoes = lifeFoes.filter((x) => !lifeSpent[x.id]);
    const line = a ? cardPickLine(a.id, 'challenge', null, () => 0.0) : null;
    return (
      <div data-mh-screen data-card-top="foe" className={SCREEN_SHELL_CLASS}>
        <ScreenHead title={shareForm ? 'フリー対戦' : '助手と対戦'} accent="text-amber-200" onBack={() => setView('mode')} note="相手の助手と強さを選びます"/>
        {foeTabs}
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
          {/* 7人(ソラシドの印が立ったとき)は縦4列(4人＋3人)・横7列。6人まではいまの縦3列・横6列のまま(2026-10-27 社長の答え・ソランド部長)。
              7列は横の小さい画面(568×320)で名前の字が小さくなりすぎた(5.9px)ので、すき間と札の内側を詰めて、いまの6列と同じくらいにする */}
          <div data-card-foe-grid={foes.length >= 7 ? 7 : 6} className={`grid ${foes.length >= 7 ? 'grid-cols-4 gap-1.5 landscape:grid-cols-7 landscape:gap-1' : 'grid-cols-3 gap-1.5 landscape:grid-cols-6'}`}>
            {foes.map((x) => (
              <button key={x.id} type="button" data-card-foe={x.id} onClick={() => { Audio_.fgSe.tap(); setFoe((f) => ({ ...f, who: x.id })); if (cardGrowStyleOn() && typeof cardAiDeckMarkMet === 'function') void cardAiDeckMarkMet(x.id); }} className={`relative flex flex-col items-center rounded-xl border-2 ${foes.length >= 7 ? 'p-1 landscape:p-0.5' : 'p-1'} ${foe.who === x.id ? 'bg-white/10' : 'border-white/10 bg-slate-900/70'}`} style={{ ...(foe.who === x.id ? { borderColor: x.accent } : {}), ...(lifeIds.includes(x.id) ? { boxShadow: 'inset 0 0 0 2px #fcd34d' } : {}) }} data-card-foe-life={lifeIds.includes(x.id) ? '' : undefined}>
                <img src={assistantFaceImage(x, 'normal')} alt={x.name} className="h-[52px] w-[52px] rounded-lg object-cover object-top landscape:h-[34px] landscape:w-[34px]"/>
                {/* 名前は折らない。横の小さい画面(568×320)では札が細く「みゅ/あ」「もも/すけ」と折れたので、入らなければ字を小さくする(2026-10-26 ソランドくん) */}
                <span className="block w-full" style={{ containerType: 'inline-size' }}><span data-card-foe-name className="block whitespace-nowrap text-center font-black" style={{ fontSize: `min(13px, calc(100cqw / ${[...x.name].length + 0.3}))` }}>{x.name}</span></span>
                {save.record.beaten[x.id] && <span className="absolute right-1 top-1 rounded bg-amber-400 px-1 text-[10px] font-black text-slate-900">勝</span>}
                {/* カード部屋にいる助手の印は左上の角(右上は「勝」の印の場所。名前には重ねない) */}
                {lifeIds.includes(x.id) && (lifeSpent[x.id]
                  // 2026-12-06 束5: 🃏 とグラデーションをやめ、単色の小さな印に(字は 10px が下限)
                  ? <span data-card-foe-life-chip="spent" className="absolute left-0.5 top-0.5 rounded-full bg-slate-600 px-1.5 text-[10px] font-black leading-[16px] text-slate-100">済</span>
                  : <span data-card-foe-life-chip className="absolute left-0.5 top-0.5 rounded-full bg-amber-300 px-1.5 text-[10px] font-black leading-[16px] text-slate-950">UP</span>)}
              </button>
            ))}
          </div>
          {/* 強さのボタンは助手の顔のすぐ下(紹介の欄が長いと、下の「対戦する」の帯に潜っていた。2026-10-25 社長の実機) */}
          {/* 見出しの部品(ScreenSectionLabel)の注記は9pxで小さすぎた(見回り #16)。ほかの画面は変えず、ここだけ11pxで書く */}
          <div className="flex items-baseline gap-2 px-0.5 pt-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">強さ</span>
            <span className="text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>勝つと次の強さが開きます</span>
          </div>
          {/* 鍵が付いているときは、どの強さで勝てば開くかを1行で出す(EASY で勝っても HARD は開かない。2026-10-26 社長が迷った) */}
          {(() => {
            const lock = debug ? null : CARD_LEVEL_ORDER.find((lv) => !cardLevelOpen(save.unlocked, lv));
            const prev = lock ? CARD_LEVEL_ORDER[CARD_LEVEL_ORDER.indexOf(lock) - 1] : null;
            return lock && prev ? <p data-card-level-hint={lock} className="px-0.5 text-[11px] font-bold text-amber-200/90" style={JA_LABEL_STYLE}>{jaWrap(`🔒 ${CARD_LEVEL_LABEL[lock]} は ${CARD_LEVEL_LABEL[prev]} で勝つと開きます`)}</p> : null;
          })()}
          <div className="grid grid-cols-5 gap-1">
            {CARD_LEVEL_ORDER.map((lv) => {
              const open = cardLevelOpen(save.unlocked, lv) || debug;
              return (
                <button key={lv} type="button" data-card-level={lv} disabled={!open} onClick={() => { Audio_.fgSe.tap(); setFoe((f) => ({ ...f, level: lv })); void storeSet(CARD_LAST_LEVEL_KEY, lv); }} className={`min-h-[52px] rounded-xl border-2 text-[11px] font-black ${foe.level === lv ? 'border-amber-300 bg-amber-500/20 text-amber-100' : 'border-white/10 bg-slate-900 text-slate-200'} disabled:opacity-35`}>
                  {CARD_LEVEL_LABEL[lv]}<span className="block text-[10px] text-amber-200">{open ? `勝ち${CARD_AI_LEVELS[lv].point}` : '🔒'}</span>
                </button>
              );
            })}
          </div>
          {debug && <p className="text-[11px] font-bold text-slate-400">(デバッグ: まだ開いていない強さも選べます。開いた印は勝ったときだけ付きます)</p>}
          {/* カード部屋の帯は強さのボタンの下(上に置くと、帯が3行になる 320×568 で強さのボタンが「対戦する」の帯に潜った。2026-11-08 ツナグ) */}
          {/* 2026-12-06 束5: 🃏 と黄の太いふちの箱をやめ、ふつうの札に。顔の「UP」の印と同じ色で名前を出す */}
          {lifeFoes.length > 0 && <div data-card-foe-life-band={lifeUpFoes.length ? 'up' : 'spent'} className="rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-[13px] font-black leading-snug text-slate-100" style={JA_LABEL_STYLE}>
            {lifeUpFoes.length > 0 && <>
              <p><span className="mr-1 rounded-full bg-amber-300 px-1.5 text-[10px] text-slate-950">UP</span>{jaWrap(`いまカード部屋にいる助手: ${lifeUpFoes.map((x) => x.name).join('・')}`)}</p>
              <p className="text-[11px] font-bold text-slate-300">{jaWrap(`対戦すると、ビートP・カードランクの経験値・${loopRewardWord()}が ${CARD_LIFE_UP_LABEL}`)}</p>
            </>}
            {lifeFoes.filter((x) => lifeSpent[x.id]).map((x) => <p key={x.id} data-card-foe-life-spent={x.id} className={`text-[11px] font-bold text-slate-400 ${lifeUpFoes.length ? 'mt-0.5' : ''}`}>{jaWrap(cardLifeSpentText(lifeSpent[x.id], x.name))}</p>)}
          </div>}
          {/* 横の画面は、紹介と型の欄を左右に並べる(縦に積むと強さのボタンが下へ出た。landscape-screens-check) */}
          <div className="space-y-2 landscape:grid landscape:grid-cols-2 landscape:items-stretch landscape:gap-2 landscape:space-y-0">
          {a && (
            <div data-card-foe-intro={a.id} className="flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2 landscape:items-start">
              {/* 横の画面は中身を上に寄せる(真ん中寄せだと、右の欄の「デッキ」の選び口を開いて欄が伸びたとき、絵と吹き出しが画面の下へ押し出された。2026-11-08 部長の止め絵) */}
              {/* 背の低い画面(SE)では絵を低くして、下の「あなたのデッキ」の欄まで1画面に入れる(2026-10-24 改善部の点検 V2) */}
              {/* 横画面: 前は絵を外していた(2026-10-25 カゲあつくん「EASY〜が下で切れている」)が、この欄は右の欄と同じ高さに伸びるので、
                  上が空白になっていた(2026-10-26 巡回)。強さのボタンはこの欄より上にあるので、欄の高さに収まる大きさで出す。
                  高さは縦の画面では今までどおり 17vh(縦長では 17vh が 28vmin より大きい)。横の画面だけ 28vmin まで大きくなる */}
              <CardAssistantArt src={assistantFullImage(a, 'wink')} alt={a.name} className="w-[42%]" style={{ height: 'var(--mh-foe-art-h, min(150px, max(17vh, 28vmin)))' }}/>
              <div className="min-w-0 flex-1 pb-2">
                <div className="text-[11px] font-bold text-slate-400">{a.tagline}</div>
                <div data-card-foe-intro-line className="mt-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]" style={{ borderColor: a.accent, ...JA_WRAP_STYLE }}>{line ? cardJaWrap(line.text) : ''}</div>
              </div>
            </div>
          )}
          {a && <CardFoeStyle db={db} who={a.id} level={foe.level}/>}
          </div>
          {notice && <p className="text-[12px] font-bold text-amber-200" style={JA_LABEL_STYLE}>{jaWrap(notice)}</p>}
        </div>
        <div className={SCREEN_FOOTER_CLASS}>
          {/* プレイヤーが対戦に使うデッキ。「使うデッキ」だと相手の助手のデッキと読まれた(2026-10-26 社長)ので「あなたの」と書く。助手のデッキは上の欄(好きな子・よく使うカード)
              「対戦する」のすぐ上に固定する。上の一覧の終わりに置いていたら、375×667 で「対戦する」の帯の下に隠れ、だれのデッキで戦うか見ないまま押せた(2026-10-26 ソランドくん) */}
          <div data-card-foe-mydeck className="mb-1.5 px-0.5">
            <div className="flex flex-wrap items-baseline gap-x-2 text-[12px] font-bold text-slate-300">
              <span style={JA_LABEL_STYLE}>あなたのデッキ: <b className="text-white">{activeDeck ? activeDeck.name : 'なし'}</b></span>
              {!save.daily.firstWin && <span className="text-[11px] text-slate-400" style={JA_LABEL_STYLE}>{cardRuleLine('《今日初めての勝ちで +50》')}</span>}
            </div>
            {deckIssues.length > 0 && <div className="mt-0.5 text-[12px] font-bold text-rose-300" style={JA_WRAP_STYLE}>{jaWrap(deckIssues.join('・'))}</div>}
          </div>
          <button type="button" data-card-start className={`${btn} mh-button-primary`} disabled={!a || !deckUsable} onClick={() => { Audio_.fgSe.tap(); setDeckPick({ next: 'cpu', pick: foe }); setView('deckPick'); }}>対戦する</button>
        </div>
      </div>
    );
  }

  // ---- 結果 ----
  // デッキ編成(87-card-deck-edit.jsx)。保存はここで mh_card_decks_v1 へまとめて入れる
  if (view === 'deckEdit' && editDeck) {
    return <CardDeckEditor key={editDeck.id} db={db} collection={save.collection} deck={editDeck} advisor={topAssistant} onCancel={() => { setEditDeck(null); setView('decks'); }} onSave={async (d) => {
      const ok = await persist({ decks: cardDecksPut(save.decks, d) });
      setNotice(ok ? `「${d.name}」を保存しました` : '保存できませんでした');
      setEditDeck(null); setView('decks');
    }}/>;
  }
  if (view === 'packArt') {
    return (
      <div data-mh-screen data-card-pack-art-list className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="パックの絵(見本)" accent="text-amber-200" onBack={() => setView('top')} note="弾ごとに色を変えて、その弾で出るモンスターを並べた"/>
        <div className={`${SCREEN_LIST_CLASS} pb-4`}>
          <div className="flex flex-wrap justify-center gap-x-2 gap-y-3">{CARD_PACKS.map((pk) => <div key={pk.id} className="flex flex-col items-center"><CardPackArt db={db} pack={pk} width={114}/><span className="mt-1 text-[12px] font-black text-white">{pk.name}</span></div>)}</div>
        </div>
      </div>
    );
  }
  if (view === 'packOpen' && packDemo) return <CardPackOpen key={`demo-${packDemo.packs.length}`} db={db} result={packDemo} onDone={() => { setPackDemo(null); setView('top'); }}/>;
  if (view === 'dex') return <CardDex db={db} collection={save.collection} onBack={() => setView('top')}/>;
  if (view === 'rules') return <CardRules onBack={() => setView('top')} onTutorial={() => startTutorial()}/>;
  if (view === 'decks') {
    const CardDeckShelf = homeRefreshOn() ? RefreshCardDeckList : CardDeckList;
    return (
      <>
        <CardDeckShelf db={db} collection={save.collection} decks={save.decks} onBack={() => { setNotice(''); setView('top'); }}
          onEdit={(d) => { setNotice(''); setEditDeck(d); setView('deckEdit'); }}
          onPut={async (d) => { const ok = await persist({ decks: cardDecksPut(save.decks, d) }); setNotice(ok ? `「${d.name}」を作りました` : '保存できませんでした'); }}
          onRemove={async (id) => { const ok = await persist({ decks: cardDecksRemove(save.decks, id) }); setNotice(ok ? 'デッキを消しました' : '保存できませんでした'); }}
          onActive={async (id) => { const ok = await persist({ decks: { ...save.decks, active: id } }); setNotice(ok ? '対戦に使うデッキを変えました' : '保存できませんでした'); }}/>
        {notice && <div data-card-deck-toast className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit rounded-full bg-slate-950/95 px-4 py-2 text-[13px] font-black text-amber-200 shadow-lg" style={JA_LABEL_STYLE}>{jaWrap(notice)}</div>}
      </>
    );
  }

  if (view === 'result' && result && result.tutorial) {
    return (
      <div data-mh-screen data-card-top="result" data-card-outcome={result.done ? 'tutorialDone' : 'tutorialSkip'} className={SCREEN_SHELL_CLASS}>
        <ScreenHead title={result.done ? '練習試合クリア！' : '練習試合を飛ばしました'} accent="text-amber-200" onBack={() => setView('top')}/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
          {/* 練習試合のクリアにも、見出しと先生(ドラ)の絵を出す(文字だけだった・V6) */}
          {result.done && <CardResultBanner title="クリア！" sub="TUTORIAL CLEAR" tone="win"/>}
          {(() => { const dra = allAssistants.find((x) => x.id === 'dra'); return dra ? (
            <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2">
              <CardAssistantArt src={assistantFullImage(dra, result.done ? 'happy' : 'normal')} alt={dra.name} className="w-[42%]" style={{ height: 'min(180px, 24vh)' }}/>
              <div className="mb-2 min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]" style={{ borderColor: dra.accent, ...JA_WRAP_STYLE }}>{cardJaWrap(result.done ? 'よくやったな。これで決まりはひととおりだ。あとは対戦で慣れていこう' : 'またいつでも練習しような。トップの「ルール」から、また練習試合できるぞ')}</div>
            </div>
          ) : null; })()}
          <div className={SCREEN_PANEL_CLASS}>
            {result.done && result.reward > 0 && <div className="text-[15px] font-black text-amber-200">ビートP {result.reward}</div>}
            <div className="mt-1 text-[12px] font-bold text-slate-300" style={JA_LABEL_STYLE}>{jaWrap(result.done ? '引く・ガッツ・守り・攻撃・山札切れの5つを覚えました。いろんな相手と戦ってみましょう' : 'トップの「練習試合」から、いつでもできます')}</div>
            <div className="mt-1 text-[12px] font-bold text-slate-300">いまのビートP: {save.point}</div>
            {!result.saved && <div className="mt-1 text-[12px] font-bold text-rose-300">保存できませんでした</div>}
          </div>
        </div>
        <div className={SCREEN_FOOTER_CLASS}>
          <button type="button" className={`${btn} mh-button-primary`} onClick={() => setView('top')}>トップへ</button>
        </div>
      </div>
    );
  }
  if (view === 'result' && result) {
    const a = allAssistants.find((x) => x.id === result.who);
    const win = result.outcome === 'win';
    const r = result.reward;
    return (
      <div data-mh-screen data-card-top="result" data-card-outcome={result.outcome} data-card-gain={result.demo ? undefined : r.total} className={SCREEN_SHELL_CLASS}>
        {win && <CardConfetti/>}
        <ScreenHead title={win ? '勝ち！' : result.outcome === 'surrender' ? '投了' : '負け…'} accent={win ? 'text-amber-200' : 'text-slate-300'} onBack={() => setView('top')}/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
          <CardResultBanner title={win ? '勝ち！' : result.outcome === 'surrender' ? '投了' : '負け…'} sub={win ? 'YOU WIN' : result.outcome === 'surrender' ? 'SURRENDER' : 'YOU LOSE'} tone={win ? 'win' : 'lose'}/>
          {/* カードランクの経験値の棒は、結果を開いてすぐ目に入るよう、いちばん上(勝ち負けのすぐ下)に置く(2026-10-30 社長「終わったあとに経験値ゲージのバーの動きが見れない」) */}
          {result.rankGain && <CardRankResult gain={result.rankGain}/>}
          {a && <CardResultTalk a={a} lineScene={win ? 'lose' : cardResultLineQuick(result) ? 'winQuick' : 'win'} talkFacts={result.talk}/>}
          {result.share && <p data-card-result-share className="text-center text-[13px] font-black text-emerald-200">{result.share.name}さんのデッキと対戦しました</p>}
          {a && <CardResultVsRow meIcon={rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null} meName={(rank && rank.profile && rank.profile.name) || 'あなた'}
            foeNode={<img src={assistantFaceImage(a, 'normal')} alt="" className="h-8 w-8 rounded-lg border-2 bg-black object-cover object-top" style={{ borderColor: a.accent }}/>} foeName={a.name} outcome={win ? '勝ち' : result.outcome === 'surrender' ? '投了' : '負け'}/>}
          {/* 対戦で出したデッキ(公開の印 cardGrowStyle が真のときだけ)。社長 2026-11-08 Q1 B: 自動の名前に「チーム」、3つのデッキの名前に「今日のデッキ」の見出しを付けて両方(87 の部品) */}
          {result.aiDeck && result.aiDeck.name && typeof CardFoeDeckChip === 'function' && (
            <div data-card-result-ai-deck className="flex flex-col items-center gap-1">
              <CardFoeTeamName text={result.aiDeck.team} compact/>
              <CardFoeDeckChip name={result.aiDeck.name} styleId={result.aiDeck.style} kind="result"/>
            </div>
          )}
          <div className={SCREEN_PANEL_CLASS}>
            {/* もらったビートPは大きく数え上げる(下の行が本当の数。数え上げは飾り) */}
            {!result.demo && r.total > 0 && <div data-card-gain-count className="mb-1 text-center text-[32px] font-black leading-none text-amber-200 [text-shadow:0_0_16px_rgba(251,191,36,.55)]">+<CardCountUp to={r.total}/><span className="ml-1 text-[14px]">ビートP</span></div>}
            <div className="text-[13px] font-black text-amber-200">もらったビートP: {r.total}{cardResultLifeUp(r) && <span data-card-result-life-plain className="ml-1 text-[11px] font-bold text-slate-300">(ふだん {cardResultPlain(r) + (r.bonus || 0)})</span>}</div>
            {/* カード部屋にいた助手と対戦した(助手ライフ・2026-11-07 社長)。1.5倍で増えたときだけ出す */}
            {/* イベント期間の倍(82-card-event-bonus.jsx)。倍が付いた試合だけ */}
            {/* 2026-12-06 束5: 🎄 と光る緑の箱をやめ、注の1行に(倍が付いたことは数字の下で分かる) */}
            {r.eventMult > 1 && <div data-card-result-event-bonus className="mt-1 text-[11px] font-bold leading-snug text-emerald-200" style={JA_LABEL_STYLE}>
              <p>{jaWrap(`${CARD_EVENT_BONUS.name}のあいだは、ビートP・カードランクの経験値・${loopRewardWord()}が ${CARD_EVENT_BONUS.label}`)}</p>
            </div>}
            {cardResultLifeUp(r) && result.lifeUp && <div data-card-result-life-up className="mt-1 rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-[13px] font-black leading-snug text-amber-200" style={JA_LABEL_STYLE}>
              <p>{jaWrap(`カード部屋の${a ? a.name : '助手'}と対戦しました`)}</p>
              <p className="text-[12px] text-white">{jaWrap(`ビートP・カードランクの経験値・${loopRewardWord()} ${CARD_LIFE_UP_LABEL}${r.eventMult > 1 ? '' : `(${cardResultPlain(r)} → ${r.got})`}`)}</p>
            </div>}
            <div className="mt-1 text-[12px] font-bold text-slate-300">{cardBattleLevelLabel(result.level, result.share)}の{win ? '勝ち' : result.outcome === 'lose' ? '負け' : '投了'}: {cardResultCut(r) ? `${r.full} → ${cardResultPlain(r)}` : cardResultPlain(r)}</div>
            {cardResultCut(r) && <div data-card-result-cut className="text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(cardResultCutWhy(result.outcome, r))}</div>}
            {r.bonus > 0 && <div className="text-[12px] font-bold text-slate-300">今日初めての勝ち: +{r.bonus}</div>}
            {r.short && <div className="mt-1 text-[11px] font-bold text-slate-500" style={JA_LABEL_STYLE}>{jaWrap(expeditionOn() ? '自分のターンを3回やる前に終わったので、ビートPは入らず、遠征にもたまりません' : '自分のターンを3回やる前に終わったので、ビートPとクイック周回は入りません')}</div>}
            {!r.short && result.loops > 0 && result.quick && (
              <div data-card-quick-loops={result.quick ? result.loops : 0} className="mt-2 rounded-xl border border-sky-300/40 bg-sky-500/10 px-2 py-1.5">
                {result.quick && <>
                    <div className="text-[13px] font-black text-sky-200">{result.quick.expedition ? '遠征' : 'クイック周回'} {result.loops}周ぶん</div>
                    {!result.quick.expedition && <div className="mt-0.5 text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>裏のクイック周回({(result.quick.quickDifficulty && String(quickDifficultySetting(result.quick.quickDifficulty)?.label || '').toUpperCase()) || 'AUTO設定'})が{result.loops}周ぶん進みました</div>}
                    {result.quick.live && Number(result.quick.toLoop) > Number(result.quick.fromLoop) && <div data-card-quick-loops-range className="mt-0.5 text-[11px] font-bold text-sky-100">{result.quick.fromLoop}周目 → {result.quick.toLoop}周目</div>}
                  </>}
              </div>
            )}
            {result.auto && <div data-card-result-auto={result.auto.paid ? 'paid' : 'free'} className="mt-1 text-[12px] font-black text-sky-200" style={JA_LABEL_STYLE}>
              {jaWrap(result.auto.paid ? 'オートで挑みました(ごほうびは自分で戦うときの半分)' : 'オートで挑みました(今日のごほうびは終わっていたので、ごほうびなし)')}</div>}
            {/* オートのごほうびの残りの札と、その場でセッション券でふやすボタン(2026-11-07 社長「ここに残りのごほうび回数とこの場でセッション券で増やすボタンもほしい」)。
                ふやしたら、下の「もう1度」でごほうびありの対戦ができる(ごほうびは対戦の終わりに残りを読み直して決める) */}
            {result.auto && !result.demo && typeof CardAutoRewardBar === 'function' && <CardAutoRewardBar info={autoInfo} tickets={Number.isInteger(sessionTickets) ? sessionTickets : 0}
              onAdd={typeof onUseSessionTicket === 'function' && typeof cardAutoRewardAddExtra === 'function' ? () => { setAutoTicketNote(''); setAutoTicketAsk(true); } : null} note={autoTicketNote}/>}
            <div className="mt-1 text-[12px] font-bold text-slate-300">いまのビートP: {save.point}</div>
            {result.opened && <div className="mt-1 text-[13px] font-black text-emerald-300">{CARD_LEVEL_LABEL[result.opened]}が選べるようになりました！</div>}
            {!result.saved && <div className="mt-1 text-[12px] font-bold text-rose-300" style={JA_LABEL_STYLE}>{jaWrap('保存できませんでした(ビートPは増えていません)')}</div>}
            {result.demo && <div className="mt-1 text-[11px] font-bold text-slate-400">(デバッグの見本です。何も保存していません)</div>}
          </div>
        </div>
        {/* 2026-12-06 束5: 主は「もう1度」の金の板1つ。「この対戦を見る」「相手を選ぶ」は薄い板を上の段に並べる(前は主ボタンが2つに見えた) */}
        <div className={`${SCREEN_FOOTER_CLASS} grid grid-cols-1 gap-2`}>
          {/* 小さい横の細い列では2つ並ばないので、縦に積む(「この対戦を見る」がはみ出さない幅を守る) */}
          <PlateRow cols="repeat(auto-fit,minmax(126px,1fr))" style={{ gridAutoFlow: 'row' }}>
          {!result.replay && result.replayRec && <PlateButton thin data-card-result-replay="auto" onClick={() => { Audio_.fgSe.tap(); openReplayRec(result.replayRec, 'result'); }}>この対戦を見る</PlateButton>}
          {result.replay && <PlateButton thin data-card-result-replay onClick={() => { Audio_.fgSe.tap(); void openReplay(result.replay, 'result'); }}>この対戦を見る</PlateButton>}
          <PlateButton thin onClick={() => setView(result.share ? 'share' : 'foe')}>相手を選ぶ</PlateButton>
          </PlateRow>
          <PlateButton wide data-card-result-again onClick={() => { if (result.share) { startBattle({ who: result.share.tactics.habit, level: result.level, share: result.share }, activeDeck, result.auto ? { auto: { tactics: result.auto.tactics, quick: !!result.auto.quick } } : {}); return; } const again = { who: result.who, level: result.level }; setFoe(again); setDeckPick({ next: 'cpu', pick: again }); setView('deckPick'); }}>もう1度</PlateButton>
        </div>
        {autoTicketSheet}
      </div>
    );
  }

  // ---- 記録 ----
  // 過去の対戦の一覧(93-card-replay.jsx。2026-10-27 社長「記録にも残してそこからみれるように」)
  if (view === 'replays') return <CardReplayList onOpen={(id) => { void openReplay(id, 'replays'); }} onBack={() => setView('record')}/>;
  // マルチの履歴(92-card-pvp-history.jsx)。記録の「マルチ」から開く
  if (view === 'pvpHistory' && typeof CardPvpHistory === 'function') return <CardPvpHistory onBack={() => setView('record')} onOpenReplay={(id) => { void openReplay(id, 'pvpHistory'); }} replayHas={cardReplayHas} meIcon={rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null} meName={myName}/>;
  // 記録(90-card-rank.jsx の CardRecordScreen。2026-10-27 社長「全体」「助手ごと」「マルチ」)
  if (view === 'record') return <CardRecordScreen db={db} save={save} foes={foes} levelLabel={CARD_LEVEL_LABEL} onBack={() => setView('top')} onOpenReplays={() => setView('replays')} onOpenPvpHistory={typeof CardPvpHistory === 'function' ? () => setView('pvpHistory') : null}/>;
  // ---- オプション(BGM・演出) ----
  if (view === 'options') {
    // 裏のクイック周回の自動(社長 2026-10-25「モンヒロビートと同じように」)。編成は AUTO設定の「モンヒロビート中に回すクイック周回」と同じものを使う
    // 助手と対戦の曲の並び(2026-10-26 社長の依頼)。助手ごとに1〜5曲。直すたびにその場で保存する(開いただけでは保存しない)
    const plWhoList = foes.length ? foes : allAssistants.filter((a) => CARD_CPU_PLAYLIST_DEFAULT[a.id] && cardFoeReleased(a.id));
    const plCur = plWhoList.some((a) => a.id === plWho) ? plWho : (plWhoList[0] && plWhoList[0].id);
    const plSave = (assistants) => { void persist({ cpuPlaylist: cardNormalizeCpuPlaylist({ v: 1, assistants }, cardIsBgmTrack) }); };
    const plList = cardCpuPlaylistOf(save.cpuPlaylist, plCur);
    const plIsDefault = plList.length === 1 && plList[0] === CARD_AI_BGM[plCur];
    const plCurName = ((plWhoList.find((a) => a.id === plCur) || {}).name) || '';
    const cpuPlaylistPanel = (
          <div data-card-playlist className="mt-3 border-t border-white/10 pt-2.5">
            <b className="block text-[12px] font-black text-slate-200">フリー対戦</b>
            <p className="mt-0.5 text-[10px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('助手1人につき5曲まで選べます。対戦中は、選んだ曲を毎回ちがう順番で、続けて流します。「ランダム」にすると、選べる曲全部から流します')}</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {plWhoList.map((a) => (
                <button key={a.id} type="button" data-card-playlist-who={a.id} aria-pressed={a.id === plCur} onClick={() => { Audio_.fgSe.tap(); setPlWho(a.id); }}
                  className={`min-h-[40px] min-w-0 rounded-xl border px-1 text-[11px] font-black ${a.id === plCur ? 'border-amber-300 bg-amber-600/85 text-white' : 'border-white/15 bg-slate-900/75 text-slate-200'}`}>
                  {jaWrap(a.name)}<small className="ml-0.5 text-[10px] opacity-80">{cardCpuPlaylistOf(save.cpuPlaylist, a.id)[0] === CARD_BGM_RANDOM ? 'ランダム' : `${cardCpuPlaylistOf(save.cpuPlaylist, a.id).length}曲`}</small>
                </button>
              ))}
            </div>
            {plCur && (
              <div data-card-playlist-edit={plCur} className="mt-2">
                <CardPlaylistRows tag="who" list={plList} bgmPreview={bgmPreview} onChange={(next) => plSave({ ...save.cpuPlaylist.assistants, [plCur]: next })}/>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button type="button" data-card-playlist-reset disabled={plIsDefault} onClick={() => plSave({ ...save.cpuPlaylist.assistants, [plCur]: [...CARD_CPU_PLAYLIST_DEFAULT[plCur]] })}
                    className={`min-h-[44px] rounded-xl px-1 text-[11px] font-black ${plIsDefault ? 'bg-slate-800 text-slate-500' : 'bg-slate-700 text-white'}`}>{jaWrap('初めの曲に戻す')}</button>
                  <button type="button" data-card-playlist-copy-open onClick={() => { Audio_.fgSe.tap(); setPlCopy({ list: [...plList], confirm: false, from: plCurName }); }}
                    className="min-h-[44px] rounded-xl bg-indigo-800 px-1 text-[11px] font-black text-white">{jaWrap(`${plCurName}の曲を全員に写す`)}</button>
                </div>
              </div>
            )}
            {plCopy && (
              <div data-card-playlist-copy className="mt-2.5 rounded-xl border border-indigo-300/40 bg-indigo-950/60 p-2.5">
                <b className="block text-[12px] font-black text-white">{jaWrap(`${plCopy.from}の曲を全員に写す`)}</b>
                <p className="mt-0.5 text-[10px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(`はじめは${plCopy.from}の曲が入っています。ここで1〜5曲に直してから、助手みんなの曲にできます。あとから助手を選んで直せます`)}</p>
                <CardPlaylistRows tag="copy" list={plCopy.list} bgmPreview={bgmPreview} onChange={(next) => setPlCopy({ ...plCopy, list: next, confirm: false })}/>
                {plCopy.confirm
                  ? <div data-card-playlist-copy-confirm className="mt-2">
                      <p className="text-[11px] font-black leading-snug text-amber-200" style={JA_WRAP_STYLE}>{jaWrap('助手みんなの曲が、この曲に置き換わります。よろしいですか?')}</p>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        <button type="button" data-card-playlist-copy-cancel onClick={() => setPlCopy(null)} className="min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black text-white">キャンセル</button>
                        <button type="button" data-card-playlist-copy-ok onClick={() => { const list = [...plCopy.list]; plSave(Object.fromEntries(Object.keys(CARD_CPU_PLAYLIST_DEFAULT).filter((who) => cardFoeReleased(who)).map((who) => [who, list]))); setPlCopy(null); }}
                          className="min-h-[44px] rounded-xl bg-amber-500 text-[12px] font-black text-slate-900">置き換える</button>
                      </div>
                    </div>
                  : <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button type="button" data-card-playlist-copy-cancel onClick={() => setPlCopy(null)} className="min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black text-white">キャンセル</button>
                      <button type="button" data-card-playlist-copy-go onClick={() => setPlCopy({ ...plCopy, confirm: true })} className="min-h-[44px] rounded-xl bg-indigo-600 text-[12px] font-black text-white">{jaWrap('全員に写す')}</button>
                    </div>}
              </div>
            )}
          </div>
    );
    const bgmPanel = (
          <div data-card-options-bgm className={SCREEN_PANEL_CLASS}>
            <div className="text-[13px] font-black text-white">音</div>
            <b className="mt-2 block text-[12px] font-black text-slate-200">対戦のBGM</b>
            {[['top', 'トップ画面'], ['pvp', 'マルチ対戦'], ['watch', '観戦']].map(([k, label]) => (
              <label key={k} className="mt-2 block text-left">
                <span className="text-[11px] font-black text-slate-300">{label}{k !== 'top' && !(typeof cardPvpOpen === 'function' && cardPvpOpen()) ? '(準備中)' : ''}</span>
                <div className="mt-1 flex gap-2">
                  <select data-card-bgm-select={k} aria-label={`${label}のBGM`} value={save.bgm[k]} onChange={(e) => { void persist({ bgm: normalizeCardBgm({ ...save.bgm, [k]: e.target.value }, cardIsBgmTrack) }); }}
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-2 py-2 text-xs text-white">
                    <option value={CARD_BGM_RANDOM}>ランダム(毎回ちがう曲)</option>
                    {(typeof bgmListedTracks === 'function' ? bgmListedTracks() : typeof BGM_TRACKS !== 'undefined' ? BGM_TRACKS : []).map((t) => <option key={t.id} value={t.id}>{t.name}{t.id === (CARD_BGM_DEFAULT[k] || CARD_BGM_DEFAULT.pvp) ? '(初めの曲)' : ''}</option>)}
                  </select>
                  {/* ランダムの試聴は1曲を選んで流す(鳴っていれば止める) */}
                  {bgmPreview && (save.bgm[k] === CARD_BGM_RANDOM
                    ? <button type="button" data-card-bgm-preview={k} onClick={() => { if (bgmPreview.playing) bgmPreview.stop(); else { const one = cardBgmRandomOne(); if (one) bgmPreview.toggle(one); } }} className="min-h-[44px] min-w-[58px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black">{bgmPreview.playing ? '停止' : '試聴'}</button>
                    : <button type="button" data-card-bgm-preview={k} onClick={() => bgmPreview.toggle(save.bgm[k])} className="min-h-[44px] min-w-[58px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black">{bgmPreview.playing === save.bgm[k] ? '停止' : '試聴'}</button>)}
                </div>
              </label>
            ))}
            {cpuPlaylistPanel}
            <p data-card-options-se className="mt-1 text-[10px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('音の大きさは、ゲーム全体の設定の「音量」で変えられます')}</p>
          </div>
    );
    // 対戦の BGM(社長「バトルと同じように自分で決められる」)。いまの BGM アレンジと同じ、曲の一覧から選んで試聴できる形(上の bgmPanel)
    // パックを開ける演出(設定の「演出」の区切りの最後。並べ方はほかの項目と同じ)
    const packFxPanel = (
          <div data-card-setting="packFx" className="mt-2.5 border-t border-white/10 pt-2.5">
            <b className="block text-[12px] font-black text-slate-200">パックを開ける演出</b>
            <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{cardJaWrap('パックを開けたときの演出です。「強め」は、キラ以上のカードがめくれる前に光が段を上がり、画面がふるえて光がはじけます。出るカードは変わりません。')}</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {[{ id: 'ON', label: '強め', note: '光ってふるえる' }, { id: 'OFF', label: '短め', note: 'すぐめくれる' }].map((o) => {
                const cur = (packFx ? 'ON' : 'OFF') === o.id;
                return (
                  <button key={o.id} type="button" data-card-setting-option={o.id} aria-pressed={cur} onClick={() => { Audio_.fgSe.tap(); cardPackFxSet(o.id === 'ON'); setPackFx(o.id === 'ON'); }}
                    className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-0.5 py-1 text-[11px] font-black leading-tight active:scale-95 ${cur ? 'border border-amber-300 bg-amber-500/30 text-amber-50' : 'border border-white/10 bg-slate-950 text-slate-300'}`}>
                    <span className="block whitespace-pre-line text-center">{o.label}</span>
                    <small className="mt-0.5 block text-center text-[11px] font-bold leading-tight opacity-80">{o.note}</small>
                  </button>
                );
              })}
            </div>
          </div>
    );
    // 遠征が入の時は裏で回さないので出さない(選んだ値は消さない)
    const quickAutoPanel = expeditionOn() ? null : (
          <div data-card-options-quick data-card-setting="quickAutoStart" className="mt-2.5 border-t border-white/10 pt-2.5">
            <LampToggle data-card-quick-auto on={!!save.settings.quickAutoStart} onChange={(v) => { Audio_.fgSe.tap(); void persist({ settings: { ...save.settings, quickAutoStart: v } }); }}
              label="裏のクイック周回" sub="開いたら自動で始める" style={{ display: 'flex', width: '100%' }}/>
            <p className="mt-1.5 text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('編成はAUTO設定の「モンヒロビート中に回すクイック周回」と同じです')}</p>
            {!quickAutoReady && <p data-card-quick-auto-needs className="mt-1 text-[10px] font-bold leading-snug text-amber-200" style={JA_WRAP_STYLE}>{jaWrap('AUTO設定で、勇者モン・配置距離・難易度の3つを決めると使えます')}</p>}
          </div>
    );
    // 助手と対戦の最初の強さ(設定の「助手」の区切りに置く)。選んだらすぐ、いまの相手えらびの強さにも当てる
    const startLevelPanel = (
          <div data-card-setting="startLevel" className="mt-2.5 border-t border-white/10 pt-2.5">
            <b className="block text-[12px] font-black text-slate-200">フリー対戦の最初の強さ</b>
            <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{cardJaWrap('相手選びを開いたときに、はじめに選ばれている強さです。まだ開いていない強さのときは、開いている中で1番近い強さになります。')}</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {CARD_START_LEVEL_OPTIONS.map((o) => (
                <button key={o.id} type="button" data-card-start-level={o.id} aria-pressed={startLevel === o.id}
                  onClick={() => {
                    Audio_.fgSe.tap();
                    setStartLevel(o.id);
                    void storeSet(CARD_START_LEVEL_KEY, o.id);
                    void storeGet(CARD_LAST_LEVEL_KEY, null).then((last) => setFoe((f) => ({ ...f, level: cardStartLevelOf(o.id, last, (lv) => cardLevelOpen(save.unlocked, lv) || debug) }))).catch(() => {});
                  }}
                  className={`flex min-h-[44px] items-center justify-center rounded-xl px-0.5 text-[11px] font-black leading-tight active:scale-95 ${startLevel === o.id ? 'border border-amber-300 bg-amber-500/30 text-amber-50' : 'border border-white/15 bg-slate-900/75 text-slate-200'}`}>
                  <span style={JA_LABEL_STYLE}>{o.label ? jaWrap(o.label) : CARD_LEVEL_LABEL[o.id]}</span>
                </button>
              ))}
            </div>
          </div>
    );
    return (
      <div data-mh-screen data-card-options className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="オプション" accent="text-amber-200" onBack={() => setView('top')} note="MFバトルカード"/>
        {/* 一覧の外は、横画面では左の列に積まれる(左が見出しだけで空いていた。2026-10-27 ツナグくんの見回り)。縦では今までどおり一覧の上 */}
        <div data-card-options-side className="mb-2 shrink-0 space-y-2">
          <div className={SCREEN_PANEL_CLASS}>
            <div className="text-[13px] font-black text-white">トップの助手</div>
            <div className="mt-1.5 flex justify-end"><ModeSelectAssistToggles assistant={topAssistant} showArt={assist.modeSelectArt} showComment={assist.modeSelectComment} onToggle={toggleAssist} cls="" withLabel/></div>
          </div>
          {/* 項目の目次(横画面だけ)。押すと右の一覧の箱だけをその項目へ動かす(scrollIntoView は画面ごと動かすことがあるので使わない。viewport-height-check) */}
          <div data-card-options-toc className={`${SCREEN_PANEL_CLASS} hidden landscape:block`}>
            <div className="text-[11px] font-bold text-slate-400">項目</div>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {[...(cardTalkOpen() ? [['おしゃべり', '[data-card-ai-talk-panel]']] : []), ...CARD_SETTING_GROUPS.map((g) => [g.title, `[data-card-setting-group="${g.title}"]`]), ['音', '[data-card-options-bgm]']].map(([label, sel]) => (
                <button key={label} type="button" data-card-options-jump={label} onClick={() => { Audio_.fgSe.tap(); const box = document.querySelector('[data-card-options] .mh-scroll'); const el = box && box.querySelector(sel); if (el) box.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 4), behavior: 'smooth' }); }}
                  className="min-h-[34px] min-w-0 rounded-lg border border-white/15 bg-slate-800/80 px-1 text-[11px] font-black text-slate-100">{jaWrap(label)}</button>
              ))}
            </div>
          </div>
        </div>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
          {cardTalkOpen() && (
            <div data-card-ai-talk-panel className={SCREEN_PANEL_CLASS}>
              <LampToggle data-card-ai-talk on={!!aiTalk} onChange={() => { Audio_.fgSe.tap(); toggleAiTalk(); }}
                label="助手のおしゃべり(AI)" sub="その場に合わせたひとこと" style={{ display: 'flex', width: '100%' }}/>
            </div>
          )}
          {cardGrowStyleOn() && cardTalkOpen() && (
            <div data-card-ai-deck-panel className={SCREEN_PANEL_CLASS}>
              <LampToggle data-card-ai-deck on={!!aiDeckOn} onChange={() => { Audio_.fgSe.tap(); const next = !aiDeckOn; setAiDeckOn(next); void cardSaveAiDeck(next); }}
                label="助手のデッキ(AI)" style={{ display: 'flex', width: '100%' }}/>
              {/* ★見出し・説明は社長の「この文で」待ちの案 */}
              <p className="mt-1.5 text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('ONにすると、助手がときどき自分でデッキを組み直します。OFFでも助手のデッキは少しずつ変わります')}</p>
            </div>
          )}
          {/* 対戦中の設定(社長 2026-10-25「オプションでバトル中の設定関係を各種作って」)。並べ方・名前はモンヒロバトルの「バトルの見た目」と同じ形(題・説明・選択肢の名前と一言)。
              設定の中身は 82 の CARD_SETTING_GROUPS。保存は mh_card_settings_v1 に足した項目(前からの人は既定値で補う) */}
          {CARD_SETTING_GROUPS.map((g) => (
            <React.Fragment key={g.title}>
            {/* 音(対戦のBGM)は「自動」と「表示」のあいだ(窓口の案の並び) */}
            {g.title === '表示' && bgmPanel}
            <div data-card-setting-group={g.title} className={SCREEN_PANEL_CLASS}>
              <div className="text-[13px] font-black text-white">{g.title}</div>
              {g.items.map((item) => {
                const cur = item.bool ? (save.settings[item.key] ? 'ON' : 'OFF') : save.settings[item.key];
                return (
                  <div key={item.key} data-card-setting={item.key} className="mt-2.5 border-t border-white/10 pt-2.5">
                    <b className="block text-[12px] font-black text-slate-200">{item.title}{item.only === 'cpu' && <small className="ml-1 text-[10px] font-bold text-slate-400">(フリー対戦)</small>}</b>
                    <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{cardJaWrap(item.desc)}</p>
                    <div className={`mt-2 grid gap-1.5 ${item.options.length >= 5 ? 'grid-cols-5' : item.options.length === 4 ? 'grid-cols-4' : item.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      {item.options.map((o) => (
                        <button key={o.id} type="button" data-card-setting-option={o.id} aria-pressed={cur === o.id}
                          onClick={() => { Audio_.fgSe.tap(); void persist({ settings: normalizeCardSettings({ ...save.settings, [item.key]: item.bool ? o.id === 'ON' : o.id }) }); }}
                          className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-0.5 py-1 text-[11px] font-black leading-tight active:scale-95 ${cur === o.id ? 'border border-amber-300 bg-amber-500/30 text-amber-50' : 'border border-white/10 bg-slate-950 text-slate-300'}`}>
                          <span className="block whitespace-pre-line text-center">{o.label}</span>
                          <small className="mt-0.5 block text-center text-[11px] font-bold leading-tight opacity-80">{o.note}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {g.title === '演出' && packFxPanel}
              {g.title === '自動' && quickAutoPanel}
              {g.title === '助手' && startLevelPanel}
            </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }
  // ---- ランキング ----
  if (view === 'ranking') {
    return <CardRankingBoard onBack={() => setView('top')} renderBreederIcon={rank && rank.renderBreederIcon} selfName={(rank && rank.profile && rank.profile.name) || ''} record={save.record} dex={cardDexCounts(db, save.collection)} sendOn={!!(rank && rank.send) && !debug}
      syncArgs={rank && rank.profile ? { db, record: save.record, collection: save.collection, profile: rank.profile } : null}/>;
  }

  // ---- トップ(モンヒロビートのモードえらび・モンヒロバトルの入口と同じ作り。社長 台帳 #3513) ----
  //   上: 英字の小見出しと題 / まんなか: 助手の大きい立ち絵と吹き出し / その下: 色つきの大きい札 2×2 / いちばん下: 小さいボタンの列
  // 吹き出しの文は言葉の切れ目で折る(「どこまでいく/かな」のように折れないように)
  // 台詞は文字のまま渡す(入口の吹き出し ModeSelectAssistantPanel が jaWrap で折る。前は折った部品を渡し、「[object Object]」と出た。2026-10-27)
  const refreshCardTop = !debug && screen === 'CARD_TOP' && typeof onHomeRefreshNavigate === 'function';
  const topAssistantShown = topAssistant;
  const assistShown = !!topAssistant && (assist.modeSelectArt || assist.modeSelectComment);
  const go = (v) => () => { Audio_.fgSe.tap(); setNotice(''); setView(v); };
  const bigCards = [
    { key: 'cpu', attr: { 'data-card-cpu': '' }, label: '対戦', sub: 'フリー対戦・マルチ対戦', mark: 'BATTLE', ico: '⚔️', grad: 'from-orange-200 via-orange-400 to-rose-500', disabled: !activeDeck, onClick: () => { closeFirstGlow(); go('mode')(); } },
    { key: 'decks', attr: { 'data-card-decks': '' }, label: 'デッキ編成', sub: 'デッキを組む・選ぶ', mark: 'DECK', ico: '🃏', grad: 'from-yellow-200 via-amber-300 to-orange-400', onClick: go('decks') },
    { key: 'market', attr: { 'data-card-market-open': '' }, label: 'マーケット', sub: 'パック・スターターキット', mark: 'MARKET', ico: '🛒', grad: 'from-sky-200 via-sky-400 to-blue-500', onClick: () => { Audio_.fgSe.tap(); setNotice(''); onOpenMarket && onOpenMarket(); } },
    { key: 'ranking', attr: { 'data-card-ranking-open': '' }, label: 'ランキング', sub: '勝ち数・連勝・図鑑', mark: 'RANKING', ico: '🏆', grad: 'from-lime-200 via-emerald-300 to-teal-500', onClick: go('ranking') },
  ];
  const smallButtons = [
    { key: 'dex', attr: { 'data-card-dex-open': '' }, label: 'カード図鑑', ico: '📖', tone: 'text-sky-100', onClick: go('dex') },
    // 練習試合のやり直しは、ルールの画面の中(ドラの D20「ルールの画面から、いつでもこの練習試合をやり直せる」)
    { key: 'rules', attr: { 'data-card-rules-open': '' }, label: 'ルール', sub: '練習試合', ico: '📘', tone: 'text-emerald-100', onClick: go('rules') },
    { key: 'record', attr: { 'data-card-record-open': '' }, label: '記録', ico: '📊', tone: 'text-amber-100', onClick: go('record') },
    { key: 'options', attr: { 'data-card-options-open': '' }, label: 'オプション', sub: 'BGM・演出', ico: '⚙️', tone: 'text-fuchsia-100', onClick: go('options') },
  ];
  return (
    <div data-mh-screen data-card-top="top" data-card-refresh={refreshCardTop ? '' : undefined} className="mhms-stage relative flex h-full min-h-0 flex-1 flex-col overflow-hidden text-white">
      {!refreshCardTop && <RhythmModeSelectStage notes={false}/>}
      {rankOpen && rankXp !== null && <CardRankDetail xp={rankXp} onClose={() => setRankOpen(false)}/>}
      <header className="relative z-10 flex shrink-0 items-center gap-1.5 border-b border-fuchsia-300/20 bg-slate-950/55 px-2 py-1 backdrop-blur-sm">
        <button type="button" aria-label={exitLabel} onClick={onExit} className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300 active:scale-90">←</button>
        <div className="min-w-0 flex-1 leading-none">
          {!refreshCardTop && <small className="block truncate text-[8px] font-black tracking-[0.2em] text-fuchsia-300">MF BATTLE CARD ・ TOP</small>}
          <b className="mhms-title block truncate text-lg font-black leading-tight tracking-wider">MFバトルカード</b>
          {!refreshCardTop && <small className="block truncate text-[9px] font-black text-slate-300/90">{debug ? 'デバッグ専用(まだ公開していません)' : 'カードで助手やブリーダーと対戦しよう'}</small>}
        </div>
        {rankXp !== null && <CardRankChip xp={rankXp} onOpen={() => setRankOpen(true)} showName={false} cls={!refreshCardTop && assistShown && assist.modeSelectArt ? 'hidden landscape:inline-flex' : ''}/>}
        <span data-card-point-pill className="shrink-0 rounded-full border border-amber-300/50 bg-slate-950/70 px-2.5 py-1 text-[11px] font-black text-amber-100"><span aria-hidden="true">{refreshCardBeat('🎟️', 18)}</span> <span data-card-point>{save.point}</span></span>
      </header>
      <div className={`relative z-[1] flex min-h-0 flex-1 flex-col overflow-y-auto landscape:flex-row landscape:overflow-hidden ${assistShown && assist.modeSelectArt ? '' : 'portrait:justify-center'}`}>
        {refreshCardTop
          ? <RefreshCardTable db={db} deck={activeDeck} assistant={topAssistant} showArt={assist.modeSelectArt} showComment={assist.modeSelectComment} onOpen={go('decks')}/>
          : <ModeSelectAssistantPanel assistant={topAssistantShown} showArt={assist.modeSelectArt} showComment={assist.modeSelectComment} onToggle={toggleAssist}/>}
        {/* カードランクの札(2026-10-29 社長「立ち絵を小さくしない」→ 立ち絵の箱の右上の空いている所に重ねるだけ)。
            縦の画面で立ち絵が出ているときだけここ。横の画面・立ち絵なしのときは上の帯(題の横)に出す */}
        {!refreshCardTop && rankXp !== null && assistShown && assist.modeSelectArt && <CardRankChip xp={rankXp} onOpen={() => setRankOpen(true)} cls="absolute z-10 landscape:hidden right-4 top-3"/>}
        <div data-card-top-menu className="shrink-0 space-y-2 p-3 landscape:flex landscape:min-h-0 landscape:flex-1 landscape:shrink landscape:flex-col landscape:overflow-y-auto landscape:py-2 landscape:[&>*:first-child]:mt-auto landscape:[&>*:last-child]:mb-auto [@media(orientation:landscape)_and_(max-height:360px)]:space-y-1.5">
          {!refreshCardTop && !assistShown && topAssistant && <ModeSelectAssistToggles assistant={topAssistant} showArt={assist.modeSelectArt} showComment={assist.modeSelectComment} onToggle={toggleAssist} cls="justify-end" withLabel/>}
          {/* 横の画面は、はみ出すときは上から並べる(justify-center だと上の段が送っても見えない所へ出た。2026-10-25 ダメダシくん)。背の低い横画面ではボタンを詰める */}
          {/* いまのデッキ(小さく。押すとデッキ編成へ) */}
          {!refreshCardTop && activeDeck && (
            <button type="button" data-card-active-deck onClick={go('decks')} className="mhms-glass mhms-in flex w-full min-w-0 items-center gap-2 rounded-xl px-2.5 py-1.5 text-left active:scale-[.98] [@media(orientation:landscape)_and_(max-height:360px)]:py-1">
              <small className="shrink-0 text-[10px] font-black text-slate-400">いまのデッキ</small>
              <b className="min-w-0 flex-1 truncate text-[12px] font-black text-white">{activeDeck.name}</b>
              <span aria-hidden="true" className="flex shrink-0 -space-x-2">{activeDeck.monsters.map((no) => { const m = cardMonsterOf(db, no); return m ? <img key={no} src={CARD_IMG(m.img)} alt="" className="h-8 w-6 [@media(orientation:landscape)_and_(max-height:360px)]:h-6 [@media(orientation:landscape)_and_(max-height:360px)]:w-[18px] rounded-[3px] border border-white/40 object-cover"/> : null; })}</span>
            </button>
          )}
          {/* 横の背の低い画面(高さ420まで)では1行に縮める(2行だと下のボタンが画面の外へ押し出される。667×375 の点検) */}
          {weekly.map((w) => (
            <CardRewardBand key={w.id} tag="weekly" busy={weeklyBusy} onClaim={() => { void claimWeekly(w); }}
              title={`${w.key.slice(5).replace('-', '/')}からの週の週間報酬`}
              lines={[`MASTER の勝ち数 ${w.wins}勝・${w.place}位`, `ビートP +${w.point.toLocaleString()}`]}/>
          ))}
          {deckRewards.length > 0 && (
            <CardRewardBand tag="deck" busy={deckRewardBusy} onClaim={() => { void claimDeckRewards(); }} title="デッキ登録の報酬"
              lines={[`あなたのデッキが戦われた・借りられた ${deckRewards.reduce((a, r) => a + r.uses, 0)}回ぶん`, `ビートP +${deckRewards.reduce((a, r) => a + r.amount, 0).toLocaleString()}`]}/>
          )}
          {notice && <p data-card-top-notice className={`text-[12px] font-bold text-amber-200 [@media(orientation:landscape)_and_(max-height:420px)]:truncate [@media(orientation:landscape)_and_(max-height:420px)]:text-[11px] [@media(orientation:landscape)_and_(max-height:420px)]:leading-snug`} style={JA_LABEL_STYLE} title={notice}>{jaWrap(notice)}</p>}
          {firstGlow && <p data-card-first-glow-note className="text-center text-[12px] font-black text-yellow-200" style={JA_LABEL_STYLE}>まずはここ！コンピューターと対戦してみよう ▼</p>}
          {refreshCardTop && <RefreshCardMenu big={bigCards} small={smallButtons} glowKey={firstGlow ? 'cpu' : ''}/>}
          {!refreshCardTop && <>
          <div data-card-top-cards className="grid grid-cols-2 gap-2">
            {bigCards.map((c, idx) => { const glow = firstGlow && c.key === 'cpu'; const btn = (
              <button type="button" {...c.attr} {...(glow ? { 'data-card-first-glow': '' } : {})} disabled={!!c.disabled} onClick={c.onClick}
                className={`${glow ? 'w-full ' : ''}mhms-card mhms-in flex min-h-[84px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br ${c.grad} px-3 text-left text-slate-950 active:scale-[.97] disabled:opacity-50 landscape:min-h-[76px] [@media(orientation:landscape)_and_(max-height:360px)]:min-h-[58px] [@media(orientation:landscape)_and_(max-height:330px)]:min-h-[46px] [@media(orientation:landscape)_and_(max-height:360px)]:gap-0`} style={{ animationDelay: `${0.05 + idx * 0.06}s` }}>
                  <span aria-hidden="true" className="mhms-mark">{c.mark}</span>
                  <span aria-hidden="true" className="mhms-ico relative text-3xl leading-none [@media(orientation:landscape)_and_(max-height:330px)]:hidden">{c.ico}</span>
                  <span className="relative min-w-0"><b className="block text-[18px] font-black italic leading-tight">{c.label}</b><small className="block text-[10px] font-black leading-tight text-slate-900/80">{c.sub}</small></span>
              </button>
            ); return glow ? <div key={c.key} className="mhcard-first-glow flex">{btn}</div> : <React.Fragment key={c.key}>{btn}</React.Fragment>; })}
          </div>
          <div data-card-top-shortcuts className="mhms-in grid grid-cols-4 gap-1.5" style={{ animationDelay: '.28s' }}>
            {smallButtons.map((b) => (
              <button key={b.key} type="button" {...b.attr} onClick={b.onClick} className={`mhms-glass flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 leading-none active:scale-95 [@media(orientation:landscape)_and_(max-height:360px)]:min-h-[40px] [@media(orientation:landscape)_and_(max-height:360px)]:flex-row [@media(orientation:landscape)_and_(max-height:360px)]:gap-1 ${b.tone}`}>
                <span aria-hidden="true" className="text-lg">{b.ico}</span><b className="text-[11px] font-black">{b.label}</b>{b.sub && <small className="text-[9px] font-black text-slate-300/90 [@media(orientation:landscape)_and_(max-height:360px)]:hidden">{b.sub}</small>}
              </button>
            ))}
          </div>
          </>}
          {refreshCardTop && topAssistant && <ModeSelectAssistToggles assistant={topAssistant} showArt={assist.modeSelectArt} showComment={assist.modeSelectComment} onToggle={toggleAssist} cls="justify-end" withLabel/>}
        {debug && (
          <div className={`${SCREEN_PANEL_FLAT_CLASS} space-y-1`}>
            {/* 結果の画面の見本(NORMAL の勝ち・自分の番8回・2体倒した)。クイック周回が入るとき/入らないとき。保存は何もしない */}
            {/* パックの絵と開ける演出の見本(社長 台帳 #3503。保存はしない) */}
            <div className="grid grid-cols-2 gap-1">
              <button type="button" data-card-pack-art-demo className="mh-button mh-button-secondary min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[11px] font-black" onClick={() => { Audio_.fgSe.tap(); setView('packArt'); }}>パックの絵の見本</button>
              <button type="button" data-card-pack-open-demo className="mh-button mh-button-secondary min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[11px] font-black" onClick={() => {
                // 第1弾(p1)を2パック。1パック目の最後のモンスターの枠は別絵キラ、2パック目はキラ(演出を見るため)
                const a = cardOpenPack(db, 'p1', { collection: {}, pity: {} }, Math.random);
                const b = cardOpenPack(db, 'p1', { collection: a.collection, pity: {} }, Math.random);
                const alt = Object.values(db.monsters).find((m) => cardPackIdOf(db, m.no) === 'p1' && /別絵/.test(m.variant || ''));
                const kira = Object.values(db.monsters).find((m) => cardPackIdOf(db, m.no) === 'p1' && m.variant === 'キラ');
                a.cards[a.cards.length - 1] = { no: alt.no, slot: 'mon', rarity: 'alt', dup: false, point: 0 };
                b.cards[b.cards.length - 1] = { no: kira.no, slot: 'mon', rarity: 'kira', dup: false, point: 0 };
                setPackDemo({ packId: 'p1', packs: [a.cards, b.cards], dupPoint: 0, cost: 0, demo: true });
                setView('packOpen');
              }}>パックを開ける見本</button>
            </div>
            {/* レイドのボスと戦う試し(クリスマスイベント 2026)。回数は使わない・レイドへは送らない */}
            <div className="grid grid-cols-5 gap-1" data-card-raid-debug>
              {CARD_RAID_TIERS.map((t, i) => (
                <button key={i} type="button" data-card-raid-debug-tier={i} className="mh-button mh-button-secondary min-h-[40px] rounded-xl border border-red-400/40 bg-slate-800 text-[10px] font-black" onClick={() => {
                  Audio_.fgSe.tap();
                  setRaid(null);
                  setRaidDone(null);
                  const rc = { debug: true, tierIndex: i, tierName: `段階${i + 1}`, onStart: async () => true, onResult: async () => ({ ok: false, debug: true }), onClose: () => {} };
                  setRaid(rc);
                  setDeckPick({ next: 'raid', pick: { who: 'raid', level: t.level, raid: rc } });
                  setView('deckPick');
                }}>ボス{i + 1}</button>
              ))}
            </div>
            {/* イベント期間の倍(82-card-event-bonus.jsx)を期間の前に試す。保存しない・読み込み直すと切れる */}
            <button type="button" data-card-event-bonus-debug className="mh-button mh-button-secondary min-h-[40px] w-full rounded-xl border border-emerald-400/40 bg-slate-800 text-[11px] font-black" onClick={() => { Audio_.fgSe.tap(); cardEventBonusForce = !cardEventBonusForce; setNotice(cardEventBonusForce ? `${CARD_EVENT_BONUS.name}の倍を入れました(次の対戦から・読み込み直すと切れます)` : `${CARD_EVENT_BONUS.name}の倍を切りました`); }}>イベントの倍(入/切)</button>
            <select data-card-result-demo-who value={demoWho} onChange={(e) => setDemoWho(e.target.value)} className="w-full rounded-lg border border-white/20 bg-slate-800 px-2 py-1 text-[12px] font-bold text-white">
              {allAssistants.filter((x) => CARD_AI_HABITS[x.id] && cardFoeReleased(x.id)).map((x) => <option key={x.id} value={x.id}>見本の相手: {x.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-1">
              {[['in', '結果の見本(周回が入る)'], ['out', '結果の見本(入らない)']].map(([k, label]) => (
                <button key={k} type="button" data-card-result-demo={k} className="mh-button mh-button-secondary min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[11px] font-black" onClick={() => {
                  const facts = { ownTurns: 8, kos: 2 };
                  const reward = cardCpuReward(cardNormalizeDaily(null, cardTodayJst()), 'normal', 'win', facts);
                  setResult({ demo: true, outcome: 'win', reward, opened: null, saved: true, who: demoWho, level: 'normal', loops: cardCpuLoops('normal', 'win', facts), quick: k === 'in' ? { quickDifficulty: 'Normal' } : null, facts,
                    // カードランクが上がる見本(ランク9→10。保存はしない)。「入る」の見本だけ
                    rankGain: k === 'in' && typeof cardLevelAfter === 'function' ? cardLevelAfter({ xp: 310 }, { kind: 'cpu', level: 'normal', outcome: 'win', today: 'demo' }) : null });
                  setView('result');
                }}>{label}</button>
              ))}
            </div>
            <div className="text-[11px] font-bold text-slate-400">デバッグ: MFバトルカードの記録(mh_card_* の新しいキーだけ)</div>
            <button type="button" data-card-motion-demo className="mh-button mh-button-secondary min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-800 text-[12px] font-black" onClick={() => {
              // 技の動きの見本(決まった順に自動で進む。保存は何もしない)
              const demo = cardMotionDemo(db);
              setResult(null);
              setGame({ key: `demo-${Date.now()}`, st: demo.st, who: 'mua', level: 'easy', demo: { steps: demo.steps } });
              onBgm && onBgm(CARD_AI_BGM.mua);
              onNavigate('CARD_BATTLE');
            }}>技の動きの見本を流す(保存しない)</button>
            <button type="button" className="mh-button mh-button-danger min-h-[44px] w-full rounded-xl text-[12px] font-black" onClick={() => setConfirmReset(true)}>MFバトルカードの記録を消して、スターター選びからやり直す</button>
          </div>
        )}
        </div>
      </div>
      {refreshCardTop && !rankOpen && !detail && <HomeRefreshNav onNavigate={onHomeRefreshNavigate}/>}
      {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>}
      {confirmReset && <ConfirmSheet title="MFバトルカードの記録を消しますか？" message={'持っているカード・デッキ・ビートP・戦績・スターターの印を消します。\nほかのモードの保存データには触れません。'} confirmLabel="消す" danger onCancel={() => setConfirmReset(false)} onConfirm={async () => {
        setConfirmReset(false);
        await Promise.all(Object.values(CARD_SAVE_KEYS).map((k) => storeSet(k, null)));
        setNotice('');
        await load();
      }}/>}
    </div>
  );
};
