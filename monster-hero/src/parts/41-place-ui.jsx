// ── 場所の絵を主役にする入口の部品(2026-12-05 台帳 r1205-045・社長「AIらしい表示の改善もっとガッツリやってほしい」) ──
// 決まりは .claude/skills/ui-rules/SKILL.md §0b(1 同じ形の札の羅列・2 場所の色・9 メリハリ)、書き方は PARTS.md §11。
// 見た目は index.html の .mhp-*。「線のアイコン + 題 + 説明 + ›」の行を縦に並べる入口を置き換えるための部品。
// 手本は神殿(60-app.jsx の gameState==='TEMPLE')。使っていない画面には何も影響しない。

// その場所の絵。画面の主役として見出しのすぐ下に置く(縦は高さの約 1/3・横の低い画面は左の列の残りを埋める)。
// pos は絵のどこを見せるか(object-position)。children は絵の上に重ねる物(名札など。字をじかに置かない)
const PlaceHero = ({ src, pos = '50% 40%', className = '', children = null, ...rest }) => (
  <div {...rest} className={`mhp-hero${className ? ` ${className}` : ''}`}>
    <img src={mhSmallArt(src)} alt="" draggable={false} style={{ objectPosition: pos }} />
    {children}
  </div>
);

// 入口の板。tone = その場所の素材('stone' 石・'wood' 木・'navy' 紺)。形は shape で3つ:
//   'big'   … いちばん使う1〜2つ。左に絵(pic)・右に名前 16px と1行
//   'step'  … 強さの順の段(PlaceSteps の中に並べる。同じ段の板は同じ高さ・上端そろえ)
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

// 強さの順の段。中の shape="step" の板を同じ高さで横に並べる(2〜4個)。順番に意味がある物(強くなる順など)だけに使う。
// 2026-12-06 社長「サイズなんでばらばらなの？」で、左から高くする階段の形はやめた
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
// 祭壇だけの神殿の絵(神官・マスコットなし)。モンスターを絵の上に立たせる画面(選んだ後・儀式)はこちら。
// 前は入口と同じ神官入りの絵で、モンスターの足元が祈る神官と重なっていた(2026-12-06 社長「背景これはあってる？」→「祭壇だけの背景に」・台帳 r1206-030 追記2)
const TEMPLE_ALTAR_SRC = 'images/home/temple-altar.webp';
// mon を渡すと、帯の左に選んだモンスターを立たせ、札は右へ寄せる(選んだ後の画面。低い画面では絵ごと外れて札だけになる)
const TempleBand = ({ plate = null, mon = null }) => (
  <PlaceHero src={mon ? TEMPLE_ALTAR_SRC : TEMPLE_SCENE_SRC} pos="50% 45%" className={`band${mon ? ' has-mon' : ''} w-full max-w-md mx-auto`} data-temple-hero>
    {mon ? <span className="mhp-band-mon" aria-hidden="true">{mon}</span> : null}
    {plate ? <div className="mhp-hero-plate">{plate}</div> : null}
  </PlaceHero>
);
// 選んだ後の画面の主役(2026-12-06 r1206-003 残り4画面): 神殿の絵の上に、選んだマスモン(mon = 染めた絵)を全身で立たせ、下の端に石の札(plate)。
// 再生詳細の .stage と同じ大きさ。mon は img でも canvas でもよい(.mhp-stage-mon が下合わせで収める)
// tall / xl = 高い縦の画面だけ舞台を伸ばす(下の中身が短い画面で、空きを主役の大きさに変える)
// pair = 2体を並べる(合体の確認)。<span className="main">…</span><span className="sub">…</span> を渡す
const TempleStage = ({ mon = null, pair = null, plate = null, tall = false, xl = false, ...rest }) => (
  <PlaceHero src={TEMPLE_ALTAR_SRC} pos="50% 70%" className={`stage${xl ? ' xl' : tall ? ' tall' : ''} w-full max-w-md mx-auto`} data-temple-hero {...rest}>
    {mon ? <span className="mhp-stage-mon" aria-hidden="true">{mon}</span> : null}
    {pair ? <span className="mhp-stage-mon pair" aria-hidden="true">{pair}</span> : null}
    {plate ? <div className="mhp-hero-plate">{plate}</div> : null}
  </PlaceHero>
);
// 新しい見た目では、いまできるマスモンを一覧の上へ集める(rank が小さいほど上)。同じ rank の中は、選んだ並べ替えの順のまま
const templeReadyFirst = (entries, rank) => (homeRefreshOn() ? entries.map((e, i) => [rank(e.masu), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]) : entries);
// 神殿の中の一覧の札のふち(石の色)。中身は共通のモンスターの札(renderMonsterCardBody)のまま。見た目は index.html の .mh-temple-card
const TEMPLE_CARD_CLASS = 'mh-temple-card';
// 神殿の一覧で、マスモン1体を出す札。新しい見た目(印 homeRefreshOn)では、マスモン一覧と同じ「自分の円盤石の前に立つ」札にする
const templeMonCard = () => (homeRefreshOn() ? 'mh-temple-card mh-mb-card is-temple' : TEMPLE_CARD_CLASS);

// M/B管理の中の画面(2026-12-06 r1206-006 束3): 頭に牧場の絵の帯(plate = 木の札の1行)・一覧の札は木のふち(.mh-mb-card)。
// 神殿の TempleBand・TEMPLE_CARD_CLASS と同じ形で、素材だけ木(M/B管理の入口の板と同じ色)
const MB_SCENE_SRC = 'images/home/management-scene.webp';
const MbBand = ({ plate = null }) => (
  <PlaceHero src={homeRefreshOn() ? 'images/home-refresh/scenes/management.webp' : MB_SCENE_SRC} pos="50% 14%" className="band w-full max-w-md mx-auto" data-mb-hero>
    {plate ? <div className="mhp-hero-plate wood">{plate}</div> : null}
  </PlaceHero>
);
// 一覧の札(縮まず沈む・ふちは1px・選んだ札だけ黄の2px)。詳しく見られる札は is-tap(右下の角の印)
const MB_CARD_CLASS = 'mh-mb-card w-full rounded-2xl border p-2 flex flex-col items-center gap-1 select-none';

// 場所の中の画面の見た目(.mhp-hero.band・.mhp-hero-plate・.mhp-card・.mh-temple-card)。入口の部品の見た目(.mhp-*)は index.html にあるが、
// index.html を変えると演奏の重さの比べ(1時間)が回るので、中の画面のぶんはここから1回だけ入れる(ModalSheet の ensureModalSheetCss と同じ手)
const PLACE_ROOM_CSS = `
  /* 場所の中の画面(2026-12-06 r1206-003): 絵の帯と、素材の色の選ぶ札(PlaceCard)。色は .mhp-tile の --pt-* と同じ */
  .mhp-hero.band { height: clamp(84px, 14vh, 120px); }
  /* 絵の帯の下の端に敷く石の札(所持・必要な物を1行で。字を絵にじかに置かない) */
  .mhp-hero-plate { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; align-items: center; justify-content: center; gap: 4px 12px; flex-wrap: wrap;
    box-sizing: border-box; min-height: 32px; padding: 4px 10px; border: 2px solid #fbf6e3; border-radius: 12px; background: #e9dfc3; color: #2c2413; box-shadow: 0 3px 0 #75663f;
    font-size: 11px; font-weight: 700; line-height: 1.3; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .mhp-hero-plate b { font-size: 13px; font-weight: 900; }
  .mhp-hero-plate .is-short { color: #b91c1c; }
  .mhp-hero-plate > span { display: inline-flex; align-items: center; gap: 4px; }
  /* 低い縦の画面(320×568 など)では一覧を広く取るため、帯の絵を外して石の札だけを1行で置く(札の無い帯は出さない) */
  @media (orientation: portrait) and (max-height: 640px) {
    .mhp-hero.band { height: auto; overflow: visible; border: 0; background: none; box-shadow: none; margin-bottom: 8px; }
    .mhp-hero.band > img { display: none; }
    .mhp-hero.band .mhp-hero-plate { position: static; }
    .mhp-hero.band:not(:has(.mhp-hero-plate)) { display: none; }
  }
  /* 横の低い画面: 札のある帯は札だけを並びの順に置く(絵は左の列の下に押し出されるので外す)。札の無い帯(再生)は左の列を絵で埋めたまま */
  @media (orientation: landscape) and (max-height: 600px) {
    [data-mh-screen] > .mhp-hero.band:has(.mhp-hero-plate) { grid-row-end: auto !important; align-self: auto !important; height: auto; overflow: visible; border: 0; background: none; box-shadow: none; margin-bottom: 8px; }
    .mhp-hero.band:has(.mhp-hero-plate) > img { display: none; }
    .mhp-hero.band .mhp-hero-plate { position: static; }
  }
  /* 神殿の中の一覧の札(2026-12-06 r1206-003): ふちを石の色に・地を少し温かい暗さに。選んだ札は黄(決まり §6) */
  /* マーケットの中の札(2026-12-06 r1206-003): 所持の札は屋台の木の色・札のふちを木の色に・地を少し温かい暗さに。買うボタンは板(下のべた影・押すと沈む) */
  .mhp-hero-plate.wood { border-color: #f3d3a4; background: #d9a566; color: #2b1605; box-shadow: 0 3px 0 #5d3713; }
  .mh-market-card-face { border-color: rgba(243, 211, 164, .32); background: #1c1714; }
  .mh-market-buybtn { box-shadow: inset 0 -2px 0 #0000001f, 0 3px 0 #92400e; transition: transform 60ms ease-out, box-shadow 60ms ease-out; }
  .mh-market-buybtn.psyche { box-shadow: inset 0 -2px 0 #0000001f, 0 3px 0 #701a75; }
  .mh-market-buybtn:enabled:active { transform: translateY(2px); box-shadow: inset 0 -2px 0 #0000001f, 0 1px 0 #92400e; }
  /* 選んだ後の画面の主役: 場所の絵の上にモンスターを全身で立たせる(.stage・帯の左 .mhp-band-mon)・費用の石の札(.mhp-plate-row) */
  .mhp-hero.stage { height: clamp(180px, 34vh, 300px); }
  .mhp-hero > img.mhp-hero-mon { position: absolute; left: 50%; bottom: 44px; width: auto; max-width: 80%; height: calc(100% - 56px); transform: translateX(-50%); object-fit: contain; object-position: 50% 100%; --mh-art-py: 100%; }
  .mhp-stage-mon { position: absolute; left: 50%; bottom: 60px; width: 80%; height: calc(100% - 68px); transform: translateX(-50%); display: flex; align-items: flex-end; justify-content: center; pointer-events: none; }
  /* 札が2〜3行に折れる狭い画面は、モンスターを札の上へ上げる。下の一覧が短い画面(tall)は、高い縦の画面だけ舞台を伸ばして空きを吸う */
  @media (max-width: 360px) { .mhp-stage-mon { bottom: 78px; height: calc(100% - 86px); } }
  @media (orientation: portrait) and (min-height: 700px) { .mhp-hero.stage.tall { height: clamp(180px, 46vh, 400px); } }
  @media (orientation: portrait) and (min-height: 700px) { .mhp-hero.stage.xl { height: clamp(180px, 58vh, 500px); } }
  @media (orientation: portrait) and (max-height: 699px) { .mhp-hero.stage.xl { height: clamp(180px, 44vh, 300px); } }
  .mhp-stage-mon > * { width: 100% !important; height: 100% !important; object-fit: contain; object-position: 50% 100%; --mh-art-py: 100%; }
  /* 2体を並べる舞台(合体の確認): 左に主を大きく・右に副を少し小さく。どちらも下合わせ */
  .mhp-stage-mon.pair { gap: 4px; }
  .mhp-stage-mon.pair > * { flex: 1 1 0; min-width: 0; display: flex; align-items: flex-end; justify-content: center; object-fit: initial; }
  .mhp-stage-mon.pair > .sub { height: 74% !important; }
  .mhp-stage-mon.pair > * > * { width: 100% !important; height: 100% !important; object-fit: contain; object-position: 50% 100%; --mh-art-py: 100%; }
  .mhp-band-mon { position: absolute; left: 8px; bottom: 0; width: 30%; height: 100%; display: flex; align-items: flex-end; justify-content: center; pointer-events: none; }
  .mhp-band-mon > img, .mhp-band-mon > canvas { width: 100% !important; height: 100% !important; object-fit: contain; object-position: 50% 100%; --mh-art-py: 100%; }
  .mhp-hero.band.has-mon .mhp-hero-plate { left: 34%; flex-direction: column; align-items: flex-start; gap: 0; bottom: 50%; transform: translateY(50%); }
  @media (orientation: portrait) and (max-height: 640px) { .mhp-hero.band .mhp-band-mon { display: none; } .mhp-hero.band.has-mon .mhp-hero-plate { flex-direction: row; gap: 4px 12px; transform: none; } }
  @media (orientation: landscape) and (max-height: 600px) { .mhp-hero.band:has(.mhp-hero-plate) .mhp-band-mon { display: none; } .mhp-hero.band.has-mon .mhp-hero-plate { flex-direction: row; gap: 4px 12px; transform: none; } }
  .mhp-plate-row { display: flex; align-items: center; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap; box-sizing: border-box; min-height: 36px; padding: 4px 12px;
    border: 2px solid #fbf6e3; border-radius: 12px; background: #e9dfc3; color: #2c2413; box-shadow: 0 3px 0 #75663f;
    font-size: 11px; font-weight: 700; line-height: 1.3; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .mhp-plate-row b { font-size: 13px; font-weight: 900; }
  .mhp-plate-row .is-short { color: #b91c1c; }
  .mhp-plate-row > span { display: inline-flex; align-items: center; gap: 4px; }
  /* M/B管理の中の一覧の札(2026-12-06 r1206-006): ふちを木の色に・地を温かい暗さに。押すと沈む(縮まない)。選んだ札は黄(決まり §6) */
  .mh-mb-card { position: relative; border-color: rgba(243, 211, 164, .30); background: #1c1714; box-shadow: 0 3px 0 #0b0806; margin-bottom: 3px;
    transition: transform 60ms ease-out, box-shadow 60ms ease-out; -webkit-tap-highlight-color: transparent; touch-action: manipulation; overflow: hidden; }
  .mh-mb-card:enabled:active { transform: translateY(2px); box-shadow: 0 1px 0 #0b0806; }
  .mh-mb-card.is-tap::after { content: ''; position: absolute; right: 0; bottom: 0; width: 16px; height: 16px; background: linear-gradient(135deg, transparent 0 50%, #f3d3a4 50% 100%); pointer-events: none; }
  .mh-mb-card[aria-pressed="true"], .mh-mb-card.is-on { border-width: 2px; padding: 7px; border-color: #fde047; background: #2a2618; }
  .mh-mb-card.is-masu:not([aria-pressed="true"]) { border-color: rgba(244, 114, 182, .38); }
  .mh-mb-check { position: absolute; left: 4px; top: 4px; z-index: 10; display: flex; width: 20px; height: 20px; align-items: center; justify-content: center; border-radius: 999px; background: #fde047; color: #1c1714; }
  .mh-mb-box { border-color: rgba(243, 211, 164, .30); background: #1c1714; }
  .mh-mb-info { background: #2a2118; border: 1px solid rgba(243, 211, 164, .45); color: #f3d3a4; box-shadow: 0 2px 0 #0b0806; }
  .mh-mb-info:active { transform: translateY(2px); box-shadow: none; }
  .mh-mb-plate-ink, .mh-mb-plate-ink b, .mh-mb-plate-ink span { color: #2b1605 !important; }
  /* 低い縦の画面(320×568 など)は札を背低くして、一覧が2段見えるように(絵は 48px に戻す) */
  @media (orientation: portrait) and (max-height: 640px) { .mh-mb-art { width: 48px !important; height: 48px !important; } .mh-mb-art-l { width: 64px !important; height: 64px !important; } .mh-mb-art-l > img, .mh-mb-art-l > span { width: 100% !important; height: 100% !important; } }
  .mh-mb-slot { box-sizing: border-box; border: 1px solid rgba(243, 211, 164, .30); background: #1c1714; box-shadow: inset 0 2px 0 #00000059; color: rgba(243, 211, 164, .55); }
  .mh-temple-card { border-color: rgba(233, 223, 195, .38); background: #19171f; }
  .mh-temple-card.is-on,
  .mh-temple-card[aria-pressed="true"] { border-color: #fde047; background: #2a2618; }
  .mhp-card {
    --pt-face: #e9dfc3; --pt-edge: #fbf6e3; --pt-under: #75663f; --pt-ink: #2c2413; --pt-sub: #6b5b36; --pt-pic: #d2c49d;
    position: relative; display: flex; flex-direction: column; align-items: stretch; box-sizing: border-box; min-width: 0; margin: 0 0 4px; padding: 6px 6px 8px;
    border: 2px solid var(--pt-edge); border-radius: 12px; background: var(--pt-face); color: var(--pt-ink); text-align: center;
    box-shadow: inset 0 -3px 0 #0000001a, 0 4px 0 var(--pt-under); transition: transform 60ms ease-out, box-shadow 60ms ease-out;
    -webkit-tap-highlight-color: transparent; touch-action: manipulation; cursor: pointer;
  }
  .mhp-card.wood { --pt-face: #d9a566; --pt-edge: #f3d3a4; --pt-under: #5d3713; --pt-ink: #2b1605; --pt-sub: #6a4318; --pt-pic: #c28a4a; }
  .mhp-card:enabled:active { transform: translateY(3px); box-shadow: inset 0 -3px 0 #0000001a, 0 1px 0 var(--pt-under); }
  .mhp-card:focus-visible { outline: 2px solid var(--mh-gold-light, #f3d494); outline-offset: 2px; }
  .mhp-card-art { position: relative; display: block; width: 100%; aspect-ratio: 1 / 1; border-radius: 8px; background: var(--pt-pic); box-shadow: inset 0 2px 0 #00000026; overflow: hidden; }
  .mhp-card-art > img { position: absolute; inset: 6% 6% 0; width: 88%; height: 94%; object-fit: contain; object-position: 50% 100%; --mh-art-py: 100%; pointer-events: none; -webkit-user-drag: none; }
  .mhp-card-name { display: block; margin-top: 4px; font-size: 13px; font-weight: 900; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 0 #ffffff80; }
  .mhp-card-sub { display: block; font-size: 11px; font-weight: 700; line-height: 1.3; white-space: nowrap; color: var(--pt-sub); font-variant-numeric: tabular-nums; }
  .mhp-card-sub > b { font-weight: 900; color: var(--pt-ink); }
  @media (max-width: 340px) { .mhp-card-name { font-size: 11px; } }
`;
const ensurePlaceRoomCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-place-room-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-place-room-css';
    el.textContent = PLACE_ROOM_CSS;
    document.head.appendChild(el);
  } catch (_) { /* 入れられなくても中身は読める */ }
};
ensurePlaceRoomCss();
