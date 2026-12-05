// ── 場所の絵を主役にする入口の部品(2026-12-05 台帳 r1205-045・社長「AIらしい表示の改善もっとガッツリやってほしい」) ──
// 決まりは .claude/skills/ui-rules/SKILL.md §0b(1 同じ形の札の羅列・2 場所の色・9 メリハリ)、書き方は PARTS.md §11。
// 見た目は index.html の .mhp-*。「線のアイコン + 題 + 説明 + ›」の行を縦に並べる入口を置き換えるための部品。
// 手本は神殿(60-app.jsx の gameState==='TEMPLE')。使っていない画面には何も影響しない。

// その場所の絵。画面の主役として見出しのすぐ下に置く(縦は高さの約 1/3・横の低い画面は左の列の残りを埋める)。
// pos は絵のどこを見せるか(object-position)。children は絵の上に重ねる物(名札など。字をじかに置かない)
const PlaceHero = ({ src, pos = '50% 40%', className = '', children = null, ...rest }) => (
  <div {...rest} className={`mhp-hero${className ? ` ${className}` : ''}`}>
    <img src={src} alt="" draggable={false} style={{ objectPosition: pos }} />
    {children}
  </div>
);

// 入口の板。tone = その場所の素材('stone' 石・'wood' 木・'navy' 紺)。形は shape で3つ:
//   'big'   … いちばん使う1〜2つ。左に絵(pic)・右に名前 16px と1行
//   'step'  … 階段の1段(PlaceSteps の中に並べる。順に高くなる)
//   'small' … 残り。名前 13px と1行(真ん中そろえ)
// 「›」は付けない(板の厚みと、押すと沈むことで押せると分かる)。sub は1行・題の言い直しを書かない
const PlaceTile = ({ tone = 'stone', shape = 'small', pic = null, label, sub = '', className = '', ...rest }) => (
  <button type="button" {...rest} className={`mhp-tile ${tone} ${shape}${className ? ` ${className}` : ''}`}>
    {pic ? <span className="mhp-tile-pic" aria-hidden="true">{pic}</span> : null}
    <span className="mhp-tile-text"><b>{label}</b>{sub ? <small>{sub}</small> : null}</span>
  </button>
);

// 板を横に並べる行。cols = 並べる数(2〜4)
const PlaceRow = ({ cols = 2, className = '', children, ...rest }) => (
  <div {...rest} className={`mhp-row${className ? ` ${className}` : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{children}</div>
);

// 階段。中の shape="step" の板が左から順に高くなる(2〜4段)。順番に意味がある物(強くなる順など)だけに使う
const PlaceSteps = ({ className = '', children, ...rest }) => {
  const n = React.Children.count(children);
  return <div {...rest} className={`mhp-steps${className ? ` ${className}` : ''}`} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{children}</div>;
};

// 板の絵: 2つの顔を重ねる(合体・交換のように「2体」を表すとき)
const PlacePair = ({ a, b }) => (
  <span className="mhp-pair"><img src={a} alt="" draggable={false} /><img src={b} alt="" draggable={false} /></span>
);

// ── 場所の中の画面の部品(2026-12-06 台帳 r1206-003・社長「中に入った画面はまだしょぼい表示なんだね」) ──
// 入口と同じ素材の色で、中の画面(選ぶ一覧)を作る。紺の札 + 小さな丸い絵の羅列をやめ、絵を札いっぱいに大きく出す。
// 場所の絵の帯: PlaceHero に className="band" を足す(縦の画面で低い帯。横の低い画面は左の列を埋める)。
// 選ぶ札。tone は入口の板と同じ素材。art = 札の上の絵(全身・下合わせ)、label = 名前、sub = 1行(数字など)
const PlaceCard = ({ tone = 'stone', art = null, label, sub = null, className = '', ...rest }) => (
  <button type="button" {...rest} className={`mhp-card ${tone}${className ? ` ${className}` : ''}`}>
    <span className="mhp-card-art" aria-hidden="true">{art}</span>
    <b className="mhp-card-name">{label}</b>
    {sub != null ? <small className="mhp-card-sub">{sub}</small> : null}
  </button>
);

// 神殿の中の画面の頭に置く、神殿の絵の帯。plate を渡すと帯の下の端に石の札(所持・必要な物の1行)を敷く。
// 横の低い画面では PlaceHero と同じく左の列を埋める
const TEMPLE_SCENE_SRC = 'images/home/temple-scene.webp';
const TempleBand = ({ plate = null }) => (
  <PlaceHero src={TEMPLE_SCENE_SRC} pos="50% 45%" className="band w-full max-w-md mx-auto" data-temple-hero>
    {plate ? <div className="mhp-hero-plate">{plate}</div> : null}
  </PlaceHero>
);
// 神殿の中の一覧の札のふち(石の色)。中身は共通のモンスターの札(renderMonsterCardBody)のまま。見た目は index.html の .mh-temple-card
const TEMPLE_CARD_CLASS = 'mh-temple-card';
