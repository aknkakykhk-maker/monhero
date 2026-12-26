// ===== 助手ライフ「📋 みんなの居場所」の地図(案A・2026-11-08 社長「推奨でいいけどもっと矛盾のない作りとわかりやすく」) =====
// 村の絵の上を地図にする。絵と場面の大きさは HOME と同じものを使う。
//   ・2026-11-17 のホーム一新で HOME の施設は下のドックに集約されたため、地図のボタンの並びは地図専用の配置として残した
//     (70-bootstrap.jsx の [data-assistant-life-map] 付きの規則。HOME のドックとは位置を写し合わない)
//   ・施設と結びつく場所(モンヒロビート・MFバトルカード・M/B管理・神殿・マーケット・助手ライフ=みんなの家)は HOME の札そのもの
//   ・HOME に札の無い町の場所(図書室・おやつ屋さん・ひなたの丘・中庭・広場)は、同じ形の小さめの札を絵の中の「その建物・その場所」に
//   ・助手は札の上(入らなければ下・横)に小さな全身で立ち、名前としていることの短い札を付ける。5人からは重ねて「◯◯ほか◯人」
//   ・いない場所は薄く。場所を押すと、そこにいる助手とできることのシート(閉じるボタン付き)
//   ・居場所の言い方(HOME の顔・家の出かけ札・地図・今日あったこと)は assistantLifeSpotOf / assistantLifePlaceShow の1か所から
// 案と止め絵: docs/progress/assistant-peer/LIFE-MAP-PLAN.md。検査 tools/assistant/assistant-life-map-check.js
// 何も保存しない

// 場所ごとの HOME の施設(fac)。町だけの場所は HOME では「ライフ」のボタンの顔バッジに集まる(assistantLifeFacilityOf と同じ表)
// 町の場所の窓の板のボタン。描画の中で作らない(2026-12-06 r1206-024: 描画のたびに別の部品になり、iPhone で押している間に作り直されると押した扱いが消える)。
//   窓の主は「行く」の板1つ(main で桃のふち)。行のボタンは薄い板
const AssistantLifeMapPlate = ({ main = false, gain = '', children, style, ...rest }) => <PlateButton thin gain={gain} style={main ? { '--pl-edge': '#f9a8d4', '--pl-face': '#4a2340', '--pl-face2': '#3b1a33', ...(style || {}) } : style} {...rest}>{children}</PlateButton>;
const ASSISTANT_LIFE_MAP_ORDER = Object.freeze(['ranch', 'temple', 'market', 'battle', 'home', 'studio', 'cardroom', 'hill', 'library', 'cafe', 'garden', 'plaza']);
const ASSISTANT_LIFE_MAP_TOWN_ONLY = Object.freeze(['hill', 'library', 'cafe', 'garden', 'plaza']);
// 🏥 病院(56-assistant-life-body.jsx)は印 assistantLifeBody が真のときだけ地図に足す(偽のあいだは札も人もシートも出さない・ミハリ5)
const assistantLifeMapClinicOn = () => { try { return typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn(); } catch (_) { return false; } };
const assistantLifeMapOrderNow = () => (assistantLifeMapClinicOn() ? [...ASSISTANT_LIFE_MAP_ORDER, 'clinic'] : ASSISTANT_LIFE_MAP_ORDER);
const assistantLifeMapTownOnlyNow = () => (assistantLifeMapClinicOn() ? [...ASSISTANT_LIFE_MAP_TOWN_ONLY, 'clinic'] : ASSISTANT_LIFE_MAP_TOWN_ONLY);
// 町だけの場所の札を置く所(絵の幅・高さに対する割合。札の真ん中)。絵ごとに建物の位置がちがうので、絵ごとに持つ
//   classic … 村の広場(941×1672)/ halloween … ハロウィン(縦)/ halloweenWide … ハロウィン(横長)
//   図書室=金の塔/おやつ屋さん=右上の青い屋根の石の家/ひなたの丘=湖と滝/中庭=泉と屋台のあいだの芝生/広場=方位の印
const ASSISTANT_LIFE_MAP_TOWN = Object.freeze({
  classic:       { hill: [0.47, 0.115], library: [0.72, 0.205], cafe: [0.9, 0.29], garden: [0.8, 0.44], plaza: [0.5, 0.465], clinic: [0.62, 0.56] },
  halloween:     { hill: [0.5, 0.085], library: [0.7, 0.2], cafe: [0.9, 0.27], garden: [0.82, 0.45], plaza: [0.5, 0.465], clinic: [0.62, 0.56] },
  halloweenWide: { hill: [0.5, 0.17], library: [0.62, 0.27], cafe: [0.84, 0.22], garden: [0.76, 0.4], plaza: [0.47, 0.54], clinic: [0.84, 0.62] },
});
const assistantLifeMapArtOf = (src) => /halloween-wide/.test(String(src || '')) ? 'halloweenWide' : /halloween/.test(String(src || '')) ? 'halloween' : 'classic';
// していることの短い印(地図の名札の頭に付ける)
const ASSISTANT_LIFE_DOING_ICON = Object.freeze({ snack: '🍰', practice: '🎵', training: '🥚', cards: '🃏', walk: '🚶', idle: '💭', sleep: '💤', read: '📖', battle: '⚔️', visit: '🙏', shop: '🛍️', checkup: '🏥' });
// 場所を押したときの一言(できること)。数字・ネタバレは書かない
const ASSISTANT_LIFE_MAP_ABOUT = Object.freeze({
  home: '家で過ごしている助手。部屋をのぞいて、声をかけられます',
  studio: 'モンヒロビートで練習している助手。いる助手とは、券なしで一緒に遊べます',
  cardroom: 'MFバトルカードの研究をしている助手。いる助手と対戦すると、ごほうびが上がります',
  ranch: 'M/B管理でモンスターを育てている助手',
  temple: '神殿にお参りしている助手。いるあいだに合体や転生をすると、仲良し度が上がります',
  battle: 'モンヒロバトルで戦っている助手。いる助手は、マスモンを連れて修行をしています',
  market: 'マーケットで買い物をしている助手。いるあいだは、おすすめ品が1割引き',
  library: '図書室で本を読んだり、カードを研究したりしている助手',
  cafe: 'おやつ屋さんでおやつを食べている助手',
  hill: 'ひなたの丘でのんびりしている助手',
  garden: '中庭で過ごしている助手',
  plaza: '広場を散歩している助手',
  clinic: '病院で診てもらっている助手。けがや病気が早く治ります',
});
// 場所の窓の頭の絵(HOME の看板の絵があるところだけ。町だけの場所は絵を作らず字だけ・r1205-045)
const ASSISTANT_LIFE_MAP_PLACE_ART = Object.freeze({ home: 'images/home/facility-life.webp', studio: 'images/home/facility-beat.webp', cardroom: 'images/home/facility-card.webp', ranch: 'images/home/facility-management.webp', temple: 'images/home/facility-temple.webp', battle: 'images/home/facility-battle.webp', market: 'images/home/facility-market.webp' });
// 窓の頭の1行: 説明の2文目(できること)だけ。「◯◯している助手。」は下の行で分かるので出さない
const assistantLifeMapAboutShort = (place) => { const t = String(ASSISTANT_LIFE_MAP_ABOUT[place] || ''); const k = t.indexOf('。'); return k >= 0 ? t.slice(k + 1).replace(/。$/, '') : ''; };
// 場所の窓の見た目(r1205-045 手本の部屋にならう): 頭の絵・人の行は札でなく区切り線・ボタンは板
const ASSISTANT_LIFE_MAP_SHEET_CSS = `.alu-place-head{display:flex;align-items:center;gap:12px;min-height:72px;padding-right:48px}
.alu-place-art{width:72px;height:72px;flex:none;border-radius:14px;object-fit:cover;border:2px solid #ffffff2e;box-shadow:0 3px 0 #0c1020}
.alu-place-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;column-gap:10px;row-gap:6px;padding:10px 2px;border-top:1px solid #ffffff14}
.alu-place-row.is-sel{background:#0ea5e91a;border-radius:12px;box-shadow:inset 0 0 0 2px #7dd3fc}
.alu-place-row .acts{display:flex;gap:6px;align-items:center}
.alu-place-row .acts .mhg-plate,.alu-place-row .wide-acts .mhg-plate{font-size:12.5px;padding:0 10px;letter-spacing:0}
.alu-place-row .wide-acts{grid-column:1 / -1;display:grid;gap:6px}
.alu-place-perk{display:flex;align-items:center;gap:10px;margin-top:10px;padding:8px 10px;border-radius:12px;background:#451a03cc;border:2px solid #fcd34d}
.alu-place-perk .mhg-plate{font-size:13px;padding:0 14px}`;
// HOME の札の名前(地図のシートに「HOME の◯◯の札」と出す)
const ASSISTANT_LIFE_MAP_FAC_NAME = Object.freeze({ management: 'M/B管理', temple: '神殿', market: 'マーケット', battle: 'モンヒロバトル', life: '助手ライフ', rhythm: 'モンヒロビート', card: 'MFバトルカード' });
const assistantLifeMapSpotWord = (place) => `${ASSISTANT_LIFE_PLACE_ICON[place] || '📍'} ${place === 'home' ? 'みんなの家' : assistantLifePlaceShow(place)}`;

// HOME の画面の大きさ・絵を読む(HOME が無いとき・🔄横で回しているときは、この画面の大きさと既定の絵)。
//   カードのボタンの置き方は地図側の決め打ち(2026-11-17 ホーム一新までは HOME のボタンの class を写していた)
const assistantLifeMapReadHome = () => {
  const out = { w: window.innerWidth, h: window.innerHeight, vars: {}, src: 'data/images/home-background.jpg', wide: false, card: 'mh-home-card-battle raised', fromHome: false };
  try {
    const rot = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active();
    const scene = document.querySelector('main.mh-home-scene');
    if (!scene) return out;
    const img = scene.querySelector('.mh-home-background img.mh-home-main');
    if (img && img.getAttribute('src')) { out.src = img.getAttribute('src'); out.wide = !!scene.querySelector('.mh-home-background.is-wide'); }
    if (rot || !scene.offsetWidth || !scene.offsetHeight) return out;
    out.w = scene.offsetWidth; out.h = scene.offsetHeight; out.fromHome = true;
  } catch (_) {}
  return out;
};

// 町の地図の頭の高さの表(2026-11-15 r1115-031)。キーは絵の置き場所(助手の絵のフォルダの下)から表情の名前を取ったもの。値は [頭のてっぺん, 顎, (任意)大きさの倍率](絵の見えている範囲の上を0・下を1。倍率は、見た目で他の人より大きい絵だけ)
const ASSISTANT_LIFE_MAP_HEAD = Object.freeze({
  myua_sleep: [0.15, 0.51], kiki_sleep: [0.22, 0.60], momosuke_sleep: [0.07, 0.58, 1.08], atsu_sleep: [0.08, 0.60, 1.25], kyuko_sleep: [0.05, 0.52],
  'halloween/myua_sleep': [0.20, 0.51], 'halloween/kiki_sleep': [0.22, 0.585], 'halloween/momosuke_sleep': [0.12, 0.58], 'card-master/myua_sleep': [0.07, 0.39],
  momosuke: [0.065, 0.51, 0.85], 'halloween/momosuke': [0.065, 0.51, 0.8], erubin: [0.01, 0.45],
});
// 町の地図の大きさの倍率(上の表に行が無い絵だけ。2026-11-15 全身画3人の公開 #6357 で、地図の絵が stand-normal/ の新しい絵に替わり、
//   みゅあ・ソラシド・えるびんの顔(目から顎)がほかの人の 1.2〜1.5倍に出ていた。ほかの人の 7〜8px にそろえる。assistant-art-scenes-check の map のばらつき)
//   2026-11-28 r1124-006 追記(社長「それもこっちでなおして」): みゅあの 0.74 を外した。11/24 に全身絵から切り出し直した絵(#7449)では顔が大きく出なくなり、0.74 のままだと
//   みゅあだけ顔がほかの人の 0.7倍ほど(縦 5.7px・ほか 7.3〜9.2px)に縮んでいた。外すと 7.7px でそろう。地図だけの倍率なので、助手ライフの場面の大きさ・重なりは変わらない
const ASSISTANT_LIFE_MAP_FIT = Object.freeze({ 'stand-normal/sorashido': 0.83, 'stand-normal/erubin': 0.7, sorashido_sleep: 0.82 });
// 混んだ場所の人の並びを縮める順。0.85 は、横 844×390 で顔(目から顎)が 5px を割らない大きさ(0.8 だと、みゅあが 4.96px だった・2026-12-26)。入らなければ前と同じ 0.8・0.66
const ASSISTANT_LIFE_MAP_CROWD_SCALES = Object.freeze([1, 0.85, 0.8, 0.66]);
// 小さな全身(絵の描かれている範囲を測って、見た目の高さを h にそろえる。胸から上の絵は下をぼかす)
function AssistantLifeMapFig({ who, h, sleep, spent = false }) {
  // 寝ている助手は、社長の寝顔の絵があればそれ(assistantLifeSleepSrc・2026-11-11 社長「絵をそのまま使う」)
  const src0 = assistantFullImage(who, sleep ? 'normal' : 'happy'), src = sleep && typeof assistantLifeSleepSrc === 'function' ? assistantLifeSleepSrc(who && who.id, src0) : src0;
  const [box, setBox] = React.useState(() => ASSISTANT_LIFE_STAND_BOX.get(src) || null);
  // 測り終えるまでは見せない(仮の形は顔でそろえる決まりを通らず、一瞬だけ顔が小さく出ていた・2026-11-11 ミヤスサ点検 ③)。測れなかった絵(読み込みの失敗)は仮の形のまま見せる
  const [ready, setReady] = React.useState(() => ASSISTANT_LIFE_STAND_BOX.has(src));
  React.useEffect(() => { let alive = true; setReady(ASSISTANT_LIFE_STAND_BOX.has(src)); assistantLifeStandBox(src).then(b => { if (alive) { setBox(b); setReady(true); } }); return () => { alive = false; }; }, [src]);
  // 測り終えるまでの仮の形。絵は object-fit:contain なので、仮の比が違っても縦横に伸びない(2026-11-09 社長「画面バグってる」)
  const b = box || { t: 0, b: 1, l: 0, r: 1, ar: 0.6 };
  // 大きさは「見えている体の高さ」ではなく顔でそろえる(2026-11-11 社長「助手の立ち絵も見直して」: 高さでそろえると、体の長い絵=みゅあ・きき・あつ の顔が 4px、
  //   顔だけの絵=ドラ が 11px と 2.8倍ちがい、羽や耳のある絵は左右も切れていた)。場面の立ち絵と同じ表(assistantLifeStandFace)と決まり(assistantLifeStandRule)を使う:
  //   頭(てっぺんから顎)が箱の高さの半分・頭のてっぺんは上から 25%(うさ耳が入る。魔女の帽子・大きな耳の着替え=above のある絵は 38% まで下げる)・胸から下は箱の下でぼかして消す。測れないうちは今までの出し方
  // 町の地図は、頭の高さ(髪のてっぺん〜顎。うさ耳・リボン・帽子・王冠は含めない)を全員そろえる(2026-11-15 社長 r1115-031「助手ごとに絵の大きさがばらばら」)。
  //   場面の立ち絵の表は目〜顎と頬の幅でそろえていて、髪やうさ耳で頭が大きく見える人が出ていた。さらに、寝ている絵・ハロウィンのももすけなど表の点が合わない絵が大きく出ていた。
  //   表(assistantLifeStandFace)に顎の点がある絵はそれを使い、無い絵は下の ASSISTANT_LIFE_MAP_HEAD(絵を目盛りつきで切り出して手で読んだ 上・顎。見えている体の高さに対する割合)を使う
  const face0 = typeof assistantLifeStandFace === 'function' ? assistantLifeStandFace(who && who.id, src) : null;
  const headKey = String(src || '').replace(/[?#].*$/, '').replace(/^.*assistant\//, '').replace(/\.(?:png|webp)$/i, '').replace(/_(?!sleep$)[a-z]+$/i, '');
  const head = ASSISTANT_LIFE_MAP_HEAD[headKey] || null;
  const topChin = head ? { top: head[0], chin: head[1] } : (face0 && Number.isFinite(face0.top) && (Number.isFinite(face0.chin) || face0.head) ? { top: face0.top, chin: face0.head ? 1 : face0.chin } : null);
  const face = face0 && topChin && typeof ASSISTANT_LIFE_STAND_EC === 'number'
    ? { ...face0, top: topChin.top, m: (topChin.chin - topChin.top) / (ASSISTANT_LIFE_STAND_EC * ASSISTANT_LIFE_STAND_FACE_LEN), fit: (head && head[2]) || ASSISTANT_LIFE_MAP_FIT[headKey] || 1 } : face0;
  const rule = box && face && typeof assistantLifeStandRule === 'function' ? assistantLifeStandRule({ face, box, F: (h * 0.5) / ASSISTANT_LIFE_STAND_FACE_LEN, topY: h * Math.max(0.25, Math.min(0.38, (face.above || 0) * 0.4)), cx: 0 }) : null;
  const ih = rule ? rule.height : h / Math.max(0.2, b.b - b.t), iw = rule ? rule.width : ih * (b.ar || 0.6);
  const w = Math.round(Math.min((b.r - b.l) * iw, h * 0.78));
  const cx = ((b.l + b.r) / 2) * iw;
  const top = rule ? rule.top : -b.t * ih;
  const mask = 'linear-gradient(#000 74%,transparent)';
  // 印(💤・ごほうび済み)は、下をぼかした絵の外側に重ねる(ぼかしに消されない)
  return (
    <span className="relative block shrink-0" style={{ width: w, height: h, visibility: ready ? undefined : 'hidden' }}>
      <span className="absolute inset-0 overflow-hidden" style={{ WebkitMaskImage: mask, maskImage: mask }} data-assistant-life-map-fig>
        <img src={src} alt="" draggable={false} style={{ position: 'absolute', height: ih, width: iw, maxWidth: 'none', objectFit: 'contain', top, left: w / 2 - cx, filter: sleep ? 'brightness(.62) saturate(.7)' : 'drop-shadow(0 2px 3px #0009)' }}/>
        {/* 寝ているときは目を閉じた形を重ねる(2026-11-11 社長「目を開けっぱなしの人がいる」) */}
        {sleep && typeof AssistantLifeSleepEyes === 'function' && <AssistantLifeSleepEyes pid={who && who.id} src={src} w={iw} h={ih} style={{ left: w / 2 - cx, top, filter: 'brightness(.62) saturate(.7)' }}/>}
      </span>
      {/* 眼鏡の人は、外した眼鏡を足もとに置く(ぼかしの外側) */}
      {sleep && typeof AssistantLifeSleepGlassesPut === 'function' && <AssistantLifeSleepGlassesPut pid={who && who.id} src={src} gw={w * 0.42} style={{ left: w * 0.72, top: h * 0.56, filter: 'brightness(.7) saturate(.8)' }}/>}
      {sleep && <span className="absolute right-0 top-0 text-[10px]" aria-hidden="true">💤</span>}
      {spent && typeof AssistantLifeSpentMark === 'function' && <AssistantLifeSpentMark size={Math.round(h * 0.5)}/>}
    </span>);
}

// 場所の窓の1行(顔・名前・だれと何をしているか・できること)。町の地図の窓と、モンヒロバトルの選択画面(AssistantLifeBattleHall)の両方で使う
//   close … ボタンを押したあとに窓を閉じる/onRoom … 「部屋へ」/cheerMsg・setCheerMsg … 応援の知らせ(親が持つ)
// フレンドの家から見る専用で開いた地図の1行(顔・名前・何をしているか。押して動く物は無い・2026-11-14 社長 r1115-019)
function AssistantLifeMapViewRow({ id, place, town = false, w = null }) {
  const a = assistantById(id); if (!a) return null;
  const d = w && ASSISTANT_LIFE_DOINGS[w.doing];
  return (
    <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/85 p-2" data-assistant-life-map-sheet-who={id} data-assistant-life-map-view-row>
      <span className="shrink-0"><AssistantFace who={a} size={36}/></span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-black text-white" style={JA_WRAP_STYLE}>{a.name}</p>
        <p className="text-[10.5px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{town ? jaWrap(`${assistantLifeMapSpotWord(place)}で `) : ''}{w && ASSISTANT_LIFE_DOING_ICON[w.doing]} {jaWrap(d ? d.label : '過ごしている')}</p>
      </div>
    </div>);
}
function AssistantLifeMapRow({ id, place, town = false, life, selected = false, cheerMsg = null, setCheerMsg = () => {}, close = () => {}, onRoom = null, onBeat = null, onCard = null, noSuccess = false, plate = false, hereIds = null }) {
    const a = assistantById(id); if (!a) return null;
    const w = assistantLifeWhereOf(life, id); const d = w && ASSISTANT_LIFE_DOINGS[w.doing];
    const withNames = w && w.with && w.with.length ? `${w.with.map(assistantLifeName).join('・')}と` : 'ひとりで';
    const spent = place === 'cardroom' && typeof assistantLifeCardSpent === 'function' ? assistantLifeCardSpent(id) : null; // { next } か null
    // モンヒロバトルの助手: きょうの修行の1行と「👀 修行を見る・📣 応援する・⚔ 対戦(β)」(シュギョウ2の口。印 assistantMasmonCheer が偽なら null で何も出さない)
    let ti = null; if (place === 'battle') { try { ti = typeof assistantMasmonTrainRowInfo === 'function' ? assistantMasmonTrainRowInfo(id) : null; } catch (_) { ti = null; } }
    let bi = null; if (place === 'battle') { try { bi = typeof assistantMasmonBattleRowInfo === 'function' && typeof assistantMasmonBattleOpen === 'function' ? assistantMasmonBattleRowInfo(id) : null; } catch (_) { bi = null; } }
    const battleBtn = bi && <button type="button" disabled={!!bi.disabled} title={bi.disabled ? (bi.why || '') : (bi.sub || '')} data-assistant-life-map-act="masmon-battle" onClick={() => { close(); try { assistantMasmonBattleOpen({ assistantId: id, from: 'place' }); } catch (_) {} }} className="rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 min-h-[44px] px-2 py-1 text-[12px] font-black text-white active:scale-95 disabled:opacity-50" style={JA_LABEL_STYLE}>{jaWrap(String(bi.label || '⚔ マスモンで対戦(β)').replace('で対戦', 'で\u200B対戦'))}</button>;
    // モンヒロサクセス(β)の入口(2026-11-14 社長・印 monheroSuccess が偽なら null)。モンヒロバトルにいる助手の札にだけ
    // noSuccess … バトルを選ぶ画面の「いまモンヒロバトルにいる助手」では出さない(2026-11-27 台帳 r1126-073 追記2・入口の整理②。
    //   サクセスの入口は HOME の大きな札と助手ライフの部屋・地図に残す。開発部が窓口の判断で出し方だけ変えた)
    let si = null; if (place === 'battle' && !noSuccess) { try { si = typeof assistantLifeSuccessRowInfo === 'function' ? assistantLifeSuccessRowInfo(id) : null; } catch (_) { si = null; } }
    const successBtn = si && <button type="button" title={si.sub} data-assistant-life-map-act="monhero-success" onClick={() => { close(); try { assistantLifeSuccessOpen({ assistantId: id, from: 'place' }); } catch (_) {} }} className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-lime-600 min-h-[44px] px-2 py-1 text-[12px] font-black text-white active:scale-95"><span style={JA_LABEL_STYLE}>{jaWrap(si.label)}</span><span className="block text-[10px] font-bold text-emerald-50" style={JA_LABEL_STYLE}>{jaWrap(si.sub)}</span></button>;
    const tiLine = ti && (ti.today ? `🥋 今日の修行: ${ti.today.nick} ― ${ti.today.kindText || ti.today.kind}${ti.today.learned ? ` NEW 新しい技「${ti.today.learned}」を覚えた` : ''}${ti.today.main ? ` 技の熟練度 ${ti.today.main} +${ti.today.gain}` : ''}` : '🥋 今日はまだ修行していません');
    // 町の場所の窓(plate・r1205-045): 札の羅列をやめ、顔 44px + 名前 + 板のボタンの行を区切り線で並べる。押した先・目印は下の旧の形と同じ
    if (plate) {
      const locked = typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id);
      let rinfo = null; if (place === 'ranch') { try { rinfo = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null; } catch (_) { rinfo = null; } }
      const together = !!(w && w.with && w.with.length && hereIds && w.with.every(x => hereIds.includes(x))); // 一緒の相手が同じ窓に並んでいれば名前は省く(320 で3行に折れていた)
      const doingLine = `${town ? `${assistantLifePlaceShow(place)}で ` : ''}${together ? '' : withNames}${d ? d.label : '過ごしている'}${w && w.reason === 'lonely' ? '(さみしそう)' : ''}`;
      const trainLine = ti && (ti.today ? `今日の修行: ${ti.today.nick} ${ti.today.kindText || ti.today.kind}${ti.today.learned ? `・新しい技「${ti.today.learned}」` : ''}${ti.today.main ? `・${ti.today.main} 熟練 +${ti.today.gain}` : ''}` : '今日はまだ修行していません');
      return (
        <div key={id} className={`alu-place-row${selected ? ' is-sel' : ''}`} data-assistant-life-map-sheet-selected={selected ? '1' : undefined} data-assistant-life-map-sheet-who={id} data-assistant-life-map-sheet-at={place}>
          <span style={locked ? { filter: 'grayscale(.55) brightness(.85)' } : undefined}><AssistantFace who={a} size={44} accent={a.accent}/></span>
          <div className="min-w-0">
            <p className="text-[13px] font-black leading-tight text-white" style={JA_WRAP_STYLE}>{a.name}{spent && <span className="ml-1.5 rounded bg-slate-200 px-1 text-[10px] font-black text-slate-900" data-assistant-life-map-sheet-spent>ごほうび済み</span>}</p>
            <p className="mt-0.5 text-[11px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(doingLine)}</p>
            {rinfo && <p className="text-[11px] font-bold leading-snug text-lime-200" style={JA_WRAP_STYLE} data-assistant-life-map-ranch-ask>{jaWrap(rinfo.used && rinfo.last && rinfo.last.rows[0] ? `${rinfo.last.nick} ${amgrStatName(rinfo.last.rows[0].k)} ${rinfo.last.rows[0].from} → ${rinfo.last.rows[0].to}` : `「${typeof assistantMasmonRanchAskText === 'function' ? assistantMasmonRanchAskText(id, rinfo.ask, rinfo.abs) : `${rinfo.ask.nick}の${rinfo.ask.stat}を鍛えたいな`}」`)}</p>}
            {trainLine && <p className="text-[11px] font-bold leading-snug text-emerald-200" style={JA_WRAP_STYLE} data-assistant-life-map-train-line={id}>{jaWrap(trainLine)}</p>}
            {spent && <p className="text-[11px] font-bold leading-snug text-amber-200" style={JA_WRAP_STYLE} data-assistant-life-map-sheet-next>{jaWrap(typeof cardLifeSpentText === 'function' ? cardLifeSpentText(spent) : 'ごほうびアップは次の時間帯から')}</p>}
          </div>
          <div className="acts">
            {locked ? <AssistantLifeMapPlate data-assistant-life-map-act="town" onClick={() => { close(); if (typeof assistantLifeShowTownPerson === 'function') assistantLifeShowTownPerson(id); }}>町の人</AssistantLifeMapPlate> : (<>
              {place === 'studio' && typeof onBeat === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function' && <AssistantLifeMapPlate main data-assistant-life-map-act="beat" onClick={() => { close(); onBeat(id); }}>遊ぶ</AssistantLifeMapPlate>}
              {place === 'cardroom' && !spent && typeof onCard === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && <AssistantLifeMapPlate main data-assistant-life-map-act="card" onClick={() => { close(); onCard(id); }}>対戦</AssistantLifeMapPlate>}
              {rinfo && typeof assistantMasmonRanchOpen === 'function' && <AssistantLifeMapPlate main={!rinfo.used} disabled={rinfo.used} title={`${rinfo.ask.nick}の${rinfo.ask.stat}を鍛えたい`} data-assistant-life-map-act="ranch-ticket" onClick={() => { close(); try { assistantMasmonRanchOpen(id); } catch (_) {} }}>{rinfo.used ? 'チケット済み' : 'チケット'}</AssistantLifeMapPlate>}
              <AssistantLifeMapPlate data-assistant-life-map-act="room" onClick={() => { if (typeof onRoom === 'function') onRoom(id); }}>部屋へ</AssistantLifeMapPlate>
            </>)}
          </div>
          {(ti || (bi && !locked)) && (
            <div className="wide-acts" style={{ gridTemplateColumns: ti ? (bi ? '1fr 1fr 1fr' : '1fr 1fr') : '1fr' }} data-assistant-life-map-train-acts={ti ? id : undefined}>
              {ti && <AssistantLifeMapPlate data-assistant-life-map-act="train-watch" onClick={() => { try { assistantMasmonTrainWatchOpen(id); } catch (_) {} }}>修行を見る</AssistantLifeMapPlate>}
              {ti && <AssistantLifeMapPlate data-assistant-life-map-act="cheer" disabled={!ti.canCheer} title={ti.why || ''} gain={`${ti.perDay - ti.left}/${ti.perDay}`} onClick={() => { let r = null; try { r = assistantMasmonCheer(id); } catch (_) { r = null; } setCheerMsg(r && r.ok ? { id, text: `${r.nick} ${r.tech} 熟練 +1・仲良し度 +${r.bond}` } : { id, text: (r && r.why) || ti.why || '' }); }}>応援</AssistantLifeMapPlate>}
              {bi && <AssistantLifeMapPlate disabled={!!bi.disabled} title={bi.disabled ? (bi.why || '') : (bi.sub || '')} data-assistant-life-map-act="masmon-battle" onClick={() => { close(); try { assistantMasmonBattleOpen({ assistantId: id, from: 'place' }); } catch (_) {} }}>{String(bi.label || 'マスモンで対戦(β)').replace(/^[^\p{L}\p{N}]+\s*/u, '').replace(/^マスモンで対戦.*$/, '対戦(β)')}</AssistantLifeMapPlate>}
            </div>)}
          {si && <div className="wide-acts"><AssistantLifeMapPlate title={si.sub} data-assistant-life-map-act="monhero-success" onClick={() => { close(); try { assistantLifeSuccessOpen({ assistantId: id, from: 'place' }); } catch (_) {} }}>{String(si.label).replace(/^[^\p{L}\p{N}]+\s*/u, '')}</AssistantLifeMapPlate></div>}
          {ti && !ti.canCheer && ti.why && <p className="col-span-3 text-[11px] font-bold text-slate-400" data-assistant-life-map-cheer-why={id} style={JA_WRAP_STYLE}>{jaWrap(ti.why)}</p>}
          {cheerMsg && cheerMsg.id === id && cheerMsg.text && <p className="col-span-3 rounded-lg bg-emerald-900/70 px-2 py-1 text-[11px] font-black text-emerald-100" data-assistant-life-map-cheer-msg={id} style={JA_WRAP_STYLE}>{jaWrap(cheerMsg.text)}</p>}
        </div>);
    }
    return (
      <div key={id} className={`mt-2 flex flex-wrap items-center gap-2 rounded-2xl border bg-slate-900/85 p-2 ${selected ? "border-sky-300 ring-2 ring-sky-300/70" : "border-white/10"}`} data-assistant-life-map-sheet-selected={selected ? "1" : undefined} data-assistant-life-map-sheet-who={id} data-assistant-life-map-sheet-at={place}>
        <span className="shrink-0" style={typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id) ? { filter: 'grayscale(.55) brightness(.85)' } : undefined}><AssistantFace who={a} size={36} accent={a.accent}/></span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-black text-white" style={JA_WRAP_STYLE}>{a.name}{spent && <span className="ml-1 rounded-full bg-slate-200 px-1.5 text-[9.5px] font-black text-slate-900" data-assistant-life-map-sheet-spent>済 ごほうび済み</span>}</p>
          <p className="text-[10.5px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{town ? jaWrap(`${assistantLifeMapSpotWord(place)}で `) : ''}{w && ASSISTANT_LIFE_DOING_ICON[w.doing]} {jaWrap(`${withNames}${d ? d.label : '過ごしている'}${w && w.reason === 'lonely' ? '(さみしそう)' : ''}`)}</p>
          {place === 'ranch' && (() => { let x = null; try { x = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null; } catch (_) { x = null; } return x ? <p className="text-[10.5px] font-bold text-lime-200" style={JA_WRAP_STYLE} data-assistant-life-map-ranch-ask>{jaWrap(x.used && x.last && x.last.rows[0] ? `✓ ${x.last.nick} ${amgrStatName(x.last.rows[0].k)} ${x.last.rows[0].from} → ${x.last.rows[0].to}` : `「${typeof assistantMasmonRanchAskText === 'function' ? assistantMasmonRanchAskText(id, x.ask, x.abs) : `${x.ask.nick}の${x.ask.stat}を鍛えたいな`}」`)}</p> : null; })()}
          {tiLine && <p className="text-[10.5px] font-bold text-emerald-200" style={JA_WRAP_STYLE} data-assistant-life-map-train-line={id}>{jaWrap(tiLine)}</p>}
          {spent && <p className="text-[10.5px] font-bold text-amber-200" style={JA_WRAP_STYLE} data-assistant-life-map-sheet-next>{jaWrap(typeof cardLifeSpentText === 'function' ? cardLifeSpentText(spent) : '🃏 ごほうびアップは次の時間帯から')}</p>}
        </div>
        {typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id) ? (
        <div className="flex shrink-0 flex-col gap-1">
          <button type="button" data-assistant-life-map-act="town" onClick={() => { close(); if (typeof assistantLifeShowTownPerson === 'function') assistantLifeShowTownPerson(id); }} className="rounded-xl border border-slate-400/60 min-h-[44px] px-3 py-1 text-[12px] font-black text-slate-100 active:scale-95">🔒 町の人 ›</button>
        </div>) : (
        <div className="flex shrink-0 flex-col gap-1">
          {place === 'studio' && typeof onBeat === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function' && <button type="button" data-assistant-life-map-act="beat" onClick={() => { close(); onBeat(id); }} className="rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 min-h-[44px] px-3 py-1 text-[12px] font-black text-white active:scale-95">🎵 一緒に遊ぶ</button>}
          {place === 'cardroom' && !spent && typeof onCard === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && <button type="button" data-assistant-life-map-act="card" onClick={() => { close(); onCard(id); }} className="rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 min-h-[44px] px-3 py-1 text-[12px] font-black text-white active:scale-95">🃏 対戦する</button>}
          {place === 'ranch' && (() => { // M/B管理: 助手のマスモンにチケットを使ってあげる(ボクジョウ・印 assistantMasmonRanchTicket が偽なら null で出さない・2026-11-11)
            let info = null; try { info = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null; } catch (_) { info = null; }
            if (!info || typeof assistantMasmonRanchOpen !== 'function') return null;
            return <button type="button" disabled={info.used} title={`${info.ask.nick}の${info.ask.stat}を鍛えたい`} data-assistant-life-map-act="ranch-ticket" onClick={() => { close(); try { assistantMasmonRanchOpen(id); } catch (_) {} }} className={`rounded-xl min-h-[44px] px-3 py-1 text-[12px] font-black active:scale-95 ${info.used ? 'border border-slate-500/60 text-slate-300' : 'bg-gradient-to-r from-emerald-600 to-lime-600 text-white'}`}>{info.used ? '✓ チケット済み' : '🎫 チケットを使う'}</button>;
          })()}
          {place === 'battle' && !ti && battleBtn}
          <button type="button" data-assistant-life-map-act="room" onClick={() => { if (typeof onRoom === 'function') onRoom(id); }} className="rounded-xl border border-pink-300/60 min-h-[44px] px-3 py-1 text-[12px] font-black text-pink-100 active:scale-95">🏡 部屋へ ›</button>
        </div>)}
        {ti && (
          <div className="grid w-full gap-1" style={{ gridTemplateColumns: battleBtn ? '1fr 1fr 1fr' : '1fr 1fr' }} data-assistant-life-map-train-acts={id}>
            <button type="button" data-assistant-life-map-act="train-watch" onClick={() => { try { assistantMasmonTrainWatchOpen(id); } catch (_) {} }} className="rounded-xl bg-sky-700 min-h-[44px] px-1 py-1 text-[12px] font-black text-white active:scale-95" style={JA_LABEL_STYLE}>{jaWrap('👀 修行を見る')}</button>
            <button type="button" data-assistant-life-map-act="cheer" disabled={!ti.canCheer} title={ti.why || ''} onClick={() => { let r = null; try { r = assistantMasmonCheer(id); } catch (_) { r = null; } setCheerMsg(r && r.ok ? { id, text: `📣 ${r.nick} ${r.tech} 熟練 +1・💗 +${r.bond}` } : { id, text: (r && r.why) || ti.why || '' }); }} className="rounded-xl bg-emerald-700 min-h-[44px] px-1 py-1 text-[12px] font-black leading-tight text-white active:scale-95 disabled:opacity-50" style={JA_LABEL_STYLE}>{jaWrap('📣 応援する')}<span className="block text-[10px] font-bold">今日{ti.perDay - ti.left}/{ti.perDay}</span></button>
            {battleBtn}
          </div>)}
        {successBtn}
        {ti && !ti.canCheer && ti.why && <p className="w-full text-[10.5px] font-bold text-slate-300" data-assistant-life-map-cheer-why={id} style={JA_WRAP_STYLE}>{jaWrap(ti.why)}</p>}
        {cheerMsg && cheerMsg.id === id && cheerMsg.text && <p className="w-full rounded-lg bg-emerald-900/70 px-2 py-1 text-[11px] font-black text-emerald-100" data-assistant-life-map-cheer-msg={id} style={JA_WRAP_STYLE}>{jaWrap(cheerMsg.text)}</p>}
      </div>);
  }

// モンヒロバトルの選択画面に出す「いまここにいる助手」(2026-11-14 社長・台帳 #6150)。HOME の「モンヒロバトル」の札の下に顔が出ている助手を、
//   選択画面の中にも出し、町の窓と同じ部品(AssistantLifeMapRow)で 👀 修行を見る・📣 応援する・⚔ マスモンで対戦(β)・🏡 部屋へ ができる。
//   いないとき・助手ライフが開いているときは何も出さない(今のまま)
function AssistantLifeBattleHall({ metIds }) {
  const st = useAssistantLifeNow(metIds);
  const [cheerMsg, setCheerMsg] = React.useState(null);
  const [, redraw] = React.useState(0);
  // 助手のマスモンと応援の保存は、助手ライフを開いたときに読まれる。選択画面だけ開いた人でも修行・応援・対戦が出せるよう、ここでも読む(読み終わるたびに描き直す)
  React.useEffect(() => {
    const stores = [typeof ASSISTANT_MASMON_STORE !== 'undefined' ? ASSISTANT_MASMON_STORE : null, typeof AMGC_STORE !== 'undefined' ? AMGC_STORE : null].filter(Boolean);
    const f = () => redraw(n => n + 1);
    for (const x of stores) { try { x.subs.add(f); if (!x.loaded && typeof x.load === 'function') void x.load().then(f).catch(() => {}); } catch (_) {} }
    return () => { for (const x of stores) { try { x.subs.delete(f); } catch (_) {} } };
  }, []);
  if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled() || !st.loaded || st.open) return null;
  const life = st.life;
  if (!life || life.abs !== assistantLifeSlotAt().abs) return null;
  const met = new Set((metIds || []).filter(id => ASSISTANT_LIFE_PREFS[id]));
  const ids = ASSISTANT_LIFE_HOUSE_ORDER.filter(id => { if (!met.has(id)) return false; const w = assistantLifeWhereOf(life, id); return !!w && w.place === 'battle'; });
  if (!ids.length) return null;
  return (
    <section data-assistant-life-battle-hall={ids.length} className="mhms-glass rounded-2xl border border-amber-300/50 bg-slate-950/70 p-2 text-white">
      {typeof AssistantMasmonTrainWatchHost === 'function' && <AssistantMasmonTrainWatchHost/>}
      <p className="text-[12px] font-black text-amber-200" style={JA_WRAP_STYLE}>{jaWrap('🏡 いまモンヒロバトルにいる助手')}</p>
      {ids.map(id => (
        <AssistantLifeMapRow key={id} id={id} place="battle" life={life} cheerMsg={cheerMsg} setCheerMsg={setCheerMsg} noSuccess={typeof homeV2At !== 'function' || homeV2At()}
          onRoom={(rid) => { try { ASSISTANT_LIFE_STORE.set({ open: true, focus: rid }); } catch (_) {} }}/>))}
    </section>);
}

// 地図の本体(家の「📋 居場所」のタブ。画面いっぱい・下に今までの一覧)
function AssistantLifeTownMap({ life, ids, onPick, onView = null, onBeat = null, onCard = null, onGo = null, onBack, list = null, nav = null, land = false, initialPlace = null, initialAssistantId = null, initialKey = 0, friendView = null, typedBox = null }) {
  // typedBox … 型の枠(段9・AssistantLifeTownTyped)の中に描くとき { w, h, scrollH?, focus? }。地図は w×h で描き、scrollH があればその高さの窓で縦に送る(focus の場所を真ん中へ)。上の帯は型の帯に任せて出さない
  const [homeRaw, setHome] = React.useState(() => assistantLifeMapReadHome());
  const home = typedBox ? { ...homeRaw, w: typedBox.w, h: typedBox.h, fromHome: false } : homeRaw;
  const typedScrollRef = React.useRef(null);
  // 型の町(縦): 地図の窓を、主なボタンの行き先の場所(focus)が真ん中に来るまで送る(札の上の顔のぶん少し下げる)
  React.useEffect(() => {
    if (!typedBox || !typedBox.scrollH || !typedBox.focus) return undefined;
    const t = setTimeout(() => {
      const box = typedScrollRef.current; const el = box && box.querySelector(`[data-assistant-life-map-place="${typedBox.focus}"]`); if (!el) return;
      const br = box.getBoundingClientRect(), er = el.getBoundingClientRect();
      box.scrollTop = Math.max(0, box.scrollTop + (er.top - br.top) - (box.clientHeight / 2 - er.height / 2 - 24));
      if (typedBox.scrollX) box.scrollLeft = Math.max(0, box.scrollLeft + (er.left - br.left) - (box.clientWidth / 2 - er.width / 2));
    }, 450);
    return () => clearTimeout(t);
  }, [typedBox && typedBox.focus, typedBox && typedBox.scrollH]);
  const [sheet, setSheet] = React.useState(() => initialPlace && assistantLifeMapOrderNow().includes(initialPlace) ? initialPlace : null);
  // 開いたままの地図へ、外から「この場所の窓を」と来たとき(部屋の「いま行くと得」の 行く › など)も窓を出す
  React.useEffect(() => { if (initialKey && initialPlace && assistantLifeMapOrderNow().includes(initialPlace)) setSheet(initialPlace); }, [initialKey]);
  const [cheerMsg, setCheerMsg] = React.useState(null); // 📣 応援したときの短い知らせ { id, text }(シュギョウ2の口 assistantMasmonCheer)
  const sceneRef = React.useRef(null);
  const listRef = React.useRef(null);
  // HOME の値は、HOME の吹き出しが変わると動く。ときどき読み直す(変わったときだけ描き直す)
  React.useEffect(() => {
    const re = () => setHome(prev => { const n = assistantLifeMapReadHome(); return JSON.stringify(prev) === JSON.stringify(n) ? prev : n; });
    const t = setInterval(re, 1000);
    window.addEventListener('resize', re);
    return () => { clearInterval(t); window.removeEventListener('resize', re); };
  }, []);
  // フレンドの家から見る専用で開くとき(friendView = { whereOf(id)→{place,doing}|null, name })は、相手の写しで置く(自分の暮らし・操作は使わない・2026-11-14 社長)
  const whereOf = (id) => (friendView ? friendView.whereOf(id) : assistantLifeWhereOf(life, id));
  const ro = !!friendView;
  // いまどこに誰がいるか(場所 → 助手)。並びは家の部屋の順
  const at = {};
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!ids.includes(id)) continue;
    const w = whereOf(id);
    if (ro && !(w && ASSISTANT_LIFE_PLACE_ICON[w.place])) continue; // 相手の写しに行き先が無い助手は、どこにも置かない
    const p = w && ASSISTANT_LIFE_PLACE_ICON[w.place] ? w.place : 'home';
    (at[p] = at[p] || []).push(id);
  }
  const art = assistantLifeMapArtOf(home.src);
  const small = home.h < 500;
  const figH = home.h < 360 ? 30 : small ? 34 : 42; // 背の低い横(568×320)はもう一回り小さく
  const keepPeople = home.h < 360; // 背の低い横は、人の並びを縮めない(札の方を小さくする・2026-11-28 社長 r1126-079 追記)
  // 背の低い横で、3〜4人の並びが横一列では入らなかった場所(重ねて並べる「5人以上の形」で描き直す・人の大きさは変えない)。
  //   2026-12-14 窓口(横 568×320 でカード部屋に4人いると、どこに置いても札や人と重なっていた)。顔ぶれ・画面の大きさが変わったら空に戻す
  const packSig = `${home.w}x${home.h}:${Object.entries(at).map(([p, list]) => `${p}=${list.join('.')}`).join(';')}`;
  const [packed, setPacked] = React.useState({ sig: '', places: [] });
  const packedNow = packed.sig === packSig ? packed.places : [];
  // 札と人の置き場所を決める(描いたあとに測る。DOM に直接書くので、描き直しは起きない)
  React.useLayoutEffect(() => {
    const S = sceneRef.current; if (!S) return undefined;
    const place = () => {
      const sr = S.getBoundingClientRect();
      const rel = (r) => ({ left: r.left - sr.left, top: r.top - sr.top, right: r.right - sr.left, bottom: r.bottom - sr.top, width: r.width, height: r.height });
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const bar = S.querySelector('[data-assistant-life-map-bar]');
      const topMin = bar ? rel(bar.getBoundingClientRect()).bottom + 2 : 2;
      const hint = S.querySelector('[data-assistant-life-map-hint]');
      const obs = [];
      if (hint) obs.push(rel(hint.getBoundingClientRect()));
      // HOME の札(押す所の見えている箱)
      const tagOf = (el) => (el.classList.contains('mh-home-facility') ? (el.querySelector(':scope > span') || el) : el);
      for (const el of S.querySelectorAll('[data-assistant-life-map-place]')) { if (el.hasAttribute('data-assistant-life-map-town')) continue; obs.push(rel(tagOf(el).getBoundingClientRect())); }
      // 得の印も人の並びで隠さない(型の町で、行き先の札の「🎟 ごほうび×1.375」が顔の下に隠れていた・段9)
      for (const el of S.querySelectorAll('[data-assistant-life-map-perk]')) obs.push(rel(el.getBoundingClientRect()));
      const W = S.clientWidth, H = S.clientHeight;
      const inside = (q) => q.left >= 3 && q.right <= W - 3 && q.top >= topMin && q.bottom <= H - 3;
      const best = (cands) => cands.find(q => inside(q) && obs.every(o => !hit(q, o))) || cands.filter(inside).sort((a, b) => obs.reduce((s, o) => s + area(a, o), 0) - obs.reduce((s, o) => s + area(b, o), 0))[0] || cands[0];
      const free = (q) => inside(q) && obs.every(o => !hit(q, o));
      const setScale = (c, sc) => { c.style.transformOrigin = '0 0'; c.style.transform = sc === 1 ? '' : `scale(${sc})`; };
      const put = (el, l, t) => { el.style.left = `${Math.round(l)}px`; el.style.top = `${Math.round(t)}px`; el.style.visibility = ''; };
      const img = S.querySelector('.mh-home-background img.mh-home-main');
      let ib = null;
      if (img && img.naturalWidth) {
        const r = rel(img.getBoundingClientRect()), nw = img.naturalWidth, nh = img.naturalHeight;
        const k = getComputedStyle(img).objectFit === 'cover' ? Math.max(r.width / nw, r.height / nh) : Math.min(r.width / nw, r.height / nh);
        ib = { x: r.left + (r.width - nw * k) / 2, y: r.top + (r.height - nh * k) / 2, w: nw * k, h: nh * k };
      }
      // 町だけの場所の建物の上(札を置きたい所)。施設の人の並びは、ここをなるべく避ける(神殿の人がおやつ屋さんの建物をふさいでいた)
      const soft = [];
      if (ib) for (const el of S.querySelectorAll('[data-assistant-life-map-town]')) { const pos = (ASSISTANT_LIFE_MAP_TOWN[art] || ASSISTANT_LIFE_MAP_TOWN.classic)[el.getAttribute('data-assistant-life-map-place')]; if (!pos) continue;
        const x = ib.x + ib.w * pos[0], y = ib.y + ib.h * pos[1], w = el.offsetWidth / 2 + 4, h = el.offsetHeight / 2 + 4; soft.push({ left: x - w, right: x + w, top: y - h, bottom: y + h }); }
      // ① HOME の札(動かない)の人の並び: 札の上 → 下 → 横。どこにも入らないときは、並びを小さくして(0.8 → 0.66 倍)置き直す
      //   置く順は2通り試し、重なりの少ない方を使う(a 地図の並びの順 / b 人数の多い並びから先に。同じなら a・2026-12-14 横 568×320 の大勢)
      const crowdEls = [...S.querySelectorAll('[data-assistant-life-map-crowd]')];
      const byMany = crowdEls.map((el, i) => ({ el, i })).sort((x, y) => (y.el.children.length - x.el.children.length) || (x.i - y.i)).map((x) => x.el);
      const obsBase = obs.slice();
      let packNow = [];
      const layCrowds = (list) => { obs.length = 0; obs.push(...obsBase); packNow = []; let bad = 0;
      for (const c of list) {
        const k = c.getAttribute('data-assistant-life-map-crowd');
        const anchor = S.querySelector(`[data-assistant-life-map-place="${k}"]`); if (!anchor || anchor.hasAttribute('data-assistant-life-map-town')) continue;
        const a = rel(tagOf(anchor).getBoundingClientRect());
        let q = null;
        // 横小(背の低い横・figH 30)は人を縮めない(2026-11-28 社長「人は縮めず札を小さく」r1126-079 追記。0.66倍だと顔が 3.5px ほどで見分けられなかった)
        for (const sc of (keepPeople ? [1] : ASSISTANT_LIFE_MAP_CROWD_SCALES)) {
          const w = c.offsetWidth * sc, h = c.offsetHeight * sc, cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
          const box = (l, t) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h });
          const clampX = (l) => Math.max(3, Math.min(W - 3 - w, l));
          const cands = [];
          // 左右のずらしは近い順に 24px 刻みで ±96px、その先は 8px 刻みで ±144px まで(横 568×320 の大勢の並びが、得の印や札をよけて入る所まで届くように・2026-12-14)
          const shifts = [0, -24, 24, -48, 48, -72, 72, -96, 96]; for (let d = 104; d <= 144; d += 8) shifts.push(-d, d);
          for (const s of shifts) { cands.push(box(clampX(cx - w / 2 + s), a.top - h - 1)); cands.push(box(clampX(cx - w / 2 + s), a.bottom + 1)); }
          for (const s of [0, -16, 16, -32, 32, -48, 48]) { cands.push(box(a.right + 2, cy - h / 2 + s)); cands.push(box(a.left - w - 2, cy - h / 2 + s)); }
          q = cands.find(x => free(x) && soft.every(o => !hit(x, o))) || best(cands); setScale(c, sc);
          if (free(q)) break;
        }
        // 背の低い横で、横一列の3〜4人が入らなかった → 重ねて並べる形で描き直す(この場所は次の描き直しで細い並びになる)
        if (keepPeople && !free(q) && c.children.length >= 3 && c.children.length <= 4) packNow.push(k);
        if (!free(q)) bad++;
        put(c, q.left, q.top); obs.push(q);
      }
      return bad; };
      const badA = layCrowds(crowdEls);
      if (badA > 0) { const badB = layCrowds(byMany); if (badB >= badA) layCrowds(crowdEls); } // b が良くなければ a で置き直す
      if (packNow.length) setPacked((prev) => { const base = prev.sig === packSig ? prev.places : []; const add = packNow.filter((x) => !base.includes(x)); return add.length ? { sig: packSig, places: [...base, ...add] } : prev; });
      // ② 町だけの場所: 絵の中の建物の上に、札と人の並び(札の上)をひとまとめにして、いちばん近い空いている所へ。人のいる場所から先に。入りきらない札が出たら、だれもいない場所の札から先に置く順も試し、入りきらない札の少ないほうを使う(2026-12-08)
      const towns = [...S.querySelectorAll('[data-assistant-life-map-town]')].map(el => ({ el, k: el.getAttribute('data-assistant-life-map-place') }))
        .map(t => ({ ...t, c: S.querySelector(`[data-assistant-life-map-crowd="${t.k}"]`) })).sort((x, y) => (y.c ? 1 : 0) - (x.c ? 1 : 0));
      const layTowns = (list, ob) => { const outs = [], missK = []; let miss = 0; const free = (q) => inside(q) && ob.every(o => !hit(q, o)); const best = (cands) => cands.find(free) || cands.filter(inside).sort((a, b) => ob.reduce((s2, o) => s2 + area(a, o), 0) - ob.reduce((s2, o) => s2 + area(b, o), 0))[0] || cands[0];
      for (const { el, k, c } of list) {
        const pos = (ASSISTANT_LIFE_MAP_TOWN[art] || ASSISTANT_LIFE_MAP_TOWN.classic)[k];
        if (!ib || !pos) { outs.push({ el, c, hide: true }); continue; }
        // 2026-12-08 窓口(夜の全検査 assistant-life-map ⑤・ui-rules): 町の札の字は縮めない(前は入らないと札を 0.85〜0.6 倍にしていた)。
        //   建物の位置(pos)は動かさず、①札と人の並びのひとまとめを建物の上下左右・まわりの空いている所へ → ②入らなければ札だけを建物の上下左右へ置き、
        //   人の並びは札の上・下・横の空いている所へ(人は 0.8・0.66 倍まで縮めてよい。横小は 1 倍のまま) → ③それでも無ければ、①のいちばん重なりの少ない所
        const tw = el.offsetWidth, th = el.offsetHeight;
        const px = ib.x + ib.w * pos[0], py = ib.y + ib.h * pos[1];
        // 建物のまわりを 6px ごとに全部、近い順に(前は上下左右と斜めの8本の線の上だけで、線のあいだの空きを見落としていた)。上下左右の順は同じ距離のときに先
        const ring = (x0, y0, w, h, far) => { const cands = []; for (let dy = -far; dy <= far; dy += 6) for (let dx = -far; dx <= far; dx += 6) { const d = Math.hypot(dx, dy); if (d > far) continue; cands.push({ left: x0 + dx, top: y0 + dy, right: x0 + dx + w, bottom: y0 + dy + h, width: w, height: h, d: d + (dx && dy ? 0.5 : 0) }); } return cands.sort((a, b) => a.d - b.d); };
        const scales = c ? (keepPeople ? [1] : ASSISTANT_LIFE_MAP_CROWD_SCALES) : [1];
        let got = null, first = null;
        // ① ひとまとめ(札の真ん中を建物に合わせ、人はその上)
        for (const far of [120, 168]) { for (const cs of scales) {
          const cw = c ? c.offsetWidth * cs : 0, ch = c ? c.offsetHeight * cs + 1 : 0, w = Math.max(tw, cw);
          const q = best(ring(px - w / 2, py - th / 2 - ch, w, th + ch, far));
          if (!first) first = { q, cs, cw, ch, w };
          if (free(q)) { got = { tl: q.left + (w - tw) / 2, tt: q.top + ch, cl: q.left + (w - cw) / 2, ct: q.top, cs, cw, ch }; break; }
        } if (got) break; }
        // ② 札だけを建物の上・下・左・右(近い順)へ。人の並びは札のまわりへ
        if (!got) {
          const tq = ring(px - tw / 2, py - th / 2, tw, th, 168).find(free);
          if (tq) {
            const tagBox = { left: tq.left, top: tq.top, right: tq.right, bottom: tq.bottom };
            let cq = null, ccs = 1, ccw = 0, cch = 0;
            if (c) for (const cs of scales) {
              const cw = c.offsetWidth * cs, ch = c.offsetHeight * cs + 1, cx = (tq.left + tq.right) / 2 - cw / 2;
              const around = [[cx, tq.top - ch], [cx, tq.bottom + 1], [tq.right + 2, tq.top + th / 2 - ch / 2], [tq.left - cw - 2, tq.top + th / 2 - ch / 2]];
              const cands = [48, 96].flatMap(far => around.flatMap(([l, t]) => ring(l, t, cw, ch, far))).filter(q => !hit(q, tagBox));
              const f = cands.find(free);
              if (f) { cq = f; ccs = cs; ccw = cw; cch = ch; break; }
            }
            if (!c || cq) got = { tl: tq.left, tt: tq.top, cl: cq ? cq.left : 0, ct: cq ? cq.top : 0, cs: ccs, cw: ccw, ch: cch };
          }
        }
        if (!got) { miss++; missK.push(k); const { q, cs, cw, ch, w } = first; got = { tl: q.left + (w - tw) / 2, tt: q.top + ch, cl: q.left + (w - cw) / 2, ct: q.top, cs, cw, ch }; }
        const { tl, tt, cl, ct, cs, cw, ch } = got;
        if (c) ob.push({ left: cl, top: ct, right: cl + cw, bottom: ct + ch - 1 });
        ob.push({ left: tl, top: tt, right: tl + tw, bottom: tt + th });
        outs.push({ el, c, tl, tt, cl, ct, cs });
      }
      return { outs, miss, missK }; };
      let lay = layTowns(towns, obs.slice());
      // 入りきらない札が出たら、ほかの順も試す: だれもいない場所の札から先に / 入りきらなかった札をいちばん先に(建物から遠くへは動かさない・2026-12-08 窓口)
      if (lay.miss) {
        const emptyFirst = [...towns].sort((x, y) => (x.c ? 1 : 0) - (y.c ? 1 : 0));
        const front = (list, keys) => [...list.filter(t => keys.includes(t.k)), ...list.filter(t => !keys.includes(t.k))];
        for (const order of [emptyFirst, front(towns, lay.missK), front(emptyFirst, lay.missK)]) { if (!lay.miss) break; const other = layTowns(order, obs.slice()); if (other.miss < lay.miss) lay = other; }
        if (lay.miss) { const other = layTowns(front(emptyFirst, lay.missK), obs.slice()); if (other.miss < lay.miss) lay = other; }
      }
      for (const o of lay.outs) {
        if (o.hide) { o.el.style.visibility = 'hidden'; if (o.c) o.c.style.visibility = 'hidden'; continue; }
        if (o.c) { setScale(o.c, o.cs); put(o.c, o.cl, o.ct); }
        setScale(o.el, 1); put(o.el, o.tl, o.tt);
      }
    };
    place();
    const img = S.querySelector('.mh-home-background img.mh-home-main');
    if (img && !img.complete) img.addEventListener('load', place, { once: true });
    // 全身の絵は測り終わると幅が変わる。少しあとにもう一度
    const t = setTimeout(place, 350);
    // 2026-12-11 ナカヨシ(地図の検査 ⑤ が CI だけで落ちる): 全身の絵は子の部品が測り終えてから幅が変わるが、親の置き直しは 350ms 後の1回だけで、
    //   重い端末では測り終わりがそれより遅く、古い幅のまま並べて札や人が重なっていた。人の並び・札・上の帯・下の案内の大きさが変わったら置き直す
    //   (置き直しは left・top・transform しか変えないので、大きさの見張りがまた鳴ることはない)
    let raf = 0;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); }) : null;
    if (ro) for (const el of S.querySelectorAll('[data-assistant-life-map-crowd],[data-assistant-life-map-town],[data-assistant-life-map-bar],[data-assistant-life-map-hint],[data-assistant-life-map-perk]')) ro.observe(el);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (img) img.removeEventListener('load', place); };
  });
  const sceneStyle = { position: 'relative', flex: 'none', width: home.w, height: home.h, margin: '0 auto', ...home.vars };
  // 得の印(2026-11-11 ナカヨシ12の改善案5。判定は「いま行くと得なこと」と同じ assistantLifePerkAt。ナカヨシ10が main に入れるまでは出さない)
  const PERK_WORD = { studio: '券なし', cardroom: `×${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? String(CARD_LIFE_UP_LABEL).replace(/倍$/, '') : '1.375'}` }; // カードの倍率は部屋・帯・カード画面と同じ字(2026-11-11 ミヤスサ点検 ③ 地図だけ ×1.5 だった)
  const perkOf = (place) => { if (ro) return false; try { return typeof assistantLifePerkAt === 'function' && assistantLifePerkAt(place, life, ids) === true; } catch (_) { return false; } };
  // 型の町は得の印を2種類にそろえる(🎟 券・割引 / 💗 多め・ASSISTANT_LIFE.md §3 の38)。字は注の段 11px
  const perkMarkTyped = (place) => (perkOf(place) ? <i aria-hidden="true" data-assistant-life-map-perk={place} data-assistant-life-map-perk-kind={assistantLifeTownPerkKind(place)} className="pointer-events-none absolute -right-1 -top-3 z-[2] whitespace-nowrap rounded-full px-2 text-[11px] font-black not-italic leading-[16px] shadow" style={assistantLifeTownPerkKind(place) === 'h' ? { background: '#fbcfe8', color: '#831843' } : { background: '#fde68a', color: '#78350f' }}>{assistantLifeTownPerkText(place)}</i> : null);
  const perkMark = (place) => typedBox ? perkMarkTyped(place) : (perkOf(place) ? <i aria-hidden="true" data-assistant-life-map-perk={place} className="pointer-events-none absolute -right-1 -top-2.5 z-[2] rounded-full bg-amber-300 px-1.5 text-[10px] font-black not-italic leading-[14px] text-slate-900 shadow">{PERK_WORD[place] || '得'}</i> : null);
  const facBtn = (place, cls, aria, inner) => {
    const n = (at[place] || []).length;
    return <button key={place} type="button" className={`mh-home-facility ${cls}`} aria-label={`${aria}(${n ? `${n}人` : 'だれもいない'})`} data-assistant-life-map-place={place} data-assistant-life-map-empty={n ? '0' : '1'} style={n ? undefined : { opacity: 0.8, filter: 'saturate(.5)' }} onClick={() => setSheet(place)}>{inner}{perkMark(place)}</button>;
  };
  const cardN = (at.cardroom || []).length;
  const spentOf = (id, place) => !ro && place === 'cardroom' && typeof assistantLifeCardSpent === 'function' && !!assistantLifeCardSpent(id);
  const crowd = (place) => {
    const who = at[place] || []; if (!who.length) return null;
    const many = who.length > 4 || (keepPeople && who.length >= 3 && packedNow.includes(place));
    return (
      <div key={`c-${place}`} className="absolute z-[6] flex items-end" style={{ visibility: 'hidden', left: 0, top: 0 }} data-assistant-life-map-crowd={place}>
        {many ? (
          <div className="flex flex-col items-center">
            <div className="flex items-end">{who.map((id, i) => { const a = assistantById(id); if (!a) return null; const w = whereOf(id);
              return <button key={id} type="button" aria-label={`${a.name}の部屋`} data-assistant-life-map-who={id} onClick={() => setSheet(place)} style={{ marginLeft: i ? -Math.round(figH * 0.42) : 0 }}><AssistantLifeMapFig who={a} h={figH} sleep={!!(w && w.doing === 'sleep')} spent={spentOf(id, place)}/></button>; })}</div>
            <span className="mhl-map-name" data-assistant-life-map-name>{`${assistantLifeName(who[0])}ほか${who.length - 1}人`}</span>
          </div>
        ) : who.map(id => { const a = assistantById(id); if (!a) return null; const w = whereOf(id); const d = w && ASSISTANT_LIFE_DOINGS[w.doing];
          return (
            <button key={id} type="button" aria-label={`${a.name}・${d ? d.label : ''}${spentOf(id, place) ? '(対戦のごほうび済み)' : ''}`} data-assistant-life-map-who={id} data-assistant-life-map-spent={spentOf(id, place) ? '1' : undefined} onClick={() => setSheet(place)} className="flex flex-col items-center px-[1px]">
              {(() => { const town = !ro && typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id); return (<>
              <span className="block" style={town ? { filter: 'grayscale(.55) brightness(.85)' } : undefined} data-assistant-life-map-town={town ? id : undefined}><AssistantLifeMapFig who={a} h={figH} sleep={!!(w && w.doing === 'sleep')} spent={spentOf(id, place)}/></span>
              <span className="mhl-map-name" data-assistant-life-map-name>{!ro && typeof assistantLifeBodyCondShort === 'function' && assistantLifeBodyCondShort(id) ? assistantLifeBodyBadge(id) : w && ASSISTANT_LIFE_DOING_ICON[w.doing]}{a.name}{town ? '・町の人' : ''}</span></>); })()}
            </button>); })}
      </div>);
  };
  const sheetPlace = sheet;
  const sheetWho = sheetPlace ? (at[sheetPlace] || []) : [];
  const fac = sheetPlace ? assistantLifeFacilityOf({ place: sheetPlace }) : null;
  const sheetTown = sheetPlace === 'home' ? assistantLifeMapTownOnlyNow().flatMap(p => (at[p] || []).map(id => [id, p])) : [];
  // シートの1行(顔・名前・だれと何をしているか・できること)。town … 町の場所の人を家の札のシートに並べるとき(場所の名前も出す)
  const row = (id, place, town) => ro ? (
    <AssistantLifeMapViewRow key={id} id={id} place={place} town={town} w={whereOf(id)}/>
  ) : (
    <AssistantLifeMapRow key={id} id={id} place={place} town={town} life={life} selected={initialAssistantId === id} cheerMsg={cheerMsg} setCheerMsg={setCheerMsg} close={() => setSheet(null)}
      onRoom={(rid) => { if (typeof onView === 'function') onView(rid); else { setSheet(null); onPick(rid); } }} onBeat={onBeat} onCard={onCard} plate hereIds={town ? null : sheetWho}/>);
  return (
    <div ref={typedScrollRef} className={typedBox ? 'relative bg-[#0b1020]' : 'absolute inset-0 z-[4] overflow-y-auto overflow-x-hidden bg-[#0b1020]'} style={typedBox ? { height: typedBox.scrollH || typedBox.h, overflowY: typedBox.scrollH ? 'auto' : 'hidden', overflowX: typedBox.scrollX ? 'auto' : 'hidden', overscrollBehavior: 'contain' } : undefined} data-assistant-life-where data-assistant-life-map-art={art} data-assistant-life-map-typed={typedBox ? '1' : undefined}>
      {!ro && typeof AssistantMasmonRanchHost === 'function' && <AssistantMasmonRanchHost/>}
      {!ro && typeof AssistantMasmonTrainWatchHost === 'function' && <AssistantMasmonTrainWatchHost/>}
      <style>{`.mhl-map-town{position:absolute;z-index:4;padding:0;border:0;background:transparent;color:#fff}
.mhl-map-town>span{display:flex;align-items:center;gap:4px;white-space:nowrap;min-height:${home.h >= 700 ? 44 : home.h >= 600 ? 34 : 0}px;padding:4px ${home.h >= 600 ? 11 : 9}px;border:2px solid #ffe6a7a8;border-radius:12px;background:#10211df2;box-shadow:0 3px 10px #0009;font-size:12px;font-weight:900;line-height:1.15;text-shadow:0 2px 4px #000}
.mhl-map-town::before{content:'';position:absolute;left:-2px;right:-2px;top:50%;height:44px;transform:translateY(-50%)}
.mhl-map-town[data-assistant-life-map-empty="1"]>span{opacity:.8;border-color:#94a3b8aa;background:#0f172ad9}
.mhl-map-name{display:block;margin-top:-1px;white-space:nowrap;border-radius:7px;background:#0b1020e6;padding:0 4px;font-size:${typedBox || home.h >= 700 ? 11 : 10}px;font-weight:900;line-height:${small ? 13 : home.h >= 700 ? 15 : 14}px;color:#fff;box-shadow:0 1px 3px #0008}
[data-assistant-life-map] .mh-home-facility:active>span,.mhl-map-town:active>span{transform:scale(.94)}
${ASSISTANT_LIFE_MAP_SHEET_CSS}`}</style>
      {/* 地図の枠は少なくとも画面の高さ。HOME の場面が画面より低い端末(上下に帯がある iPhone など)で、
          下の一覧の見出しが地図の下にのぞいて切れて見えていた(2026-11-09 社長「画面バグってる」) */}
      <div className="relative" style={typedBox ? undefined : { minHeight: '100%' }} data-assistant-life-map-fill>
      <div ref={sceneRef} className={`mh-home-scene${home.wide ? ' is-wide' : ''}`} style={sceneStyle} data-assistant-life-map data-assistant-life-map-from-home={home.fromHome ? '1' : '0'}>
        <picture className={`mh-home-background is-ready${home.wide ? ' is-wide' : ''}`} aria-hidden="true"><img className="mh-home-backdrop" src={home.src} alt=""/><img className="mh-home-main" src={home.src} alt=""/></picture>
        {/* 地図の施設ボタン(HOME と同じ class・同じ中身だが、並びは地図専用の配置)。押すと、そこにいる助手とできること。下の案内は、下のボタンと重ならないよう上に置く(2026-11-11) */}
        <nav className="mh-home-facilities" aria-label="町の場所">
          {facBtn('ranch', 'management', 'M/B管理', <span><Layers size={18}/><b className="mh-home-facility-label">M/B管理<small>モンスター・編成</small></b></span>)}
          {facBtn('temple', 'temple', '神殿', <span><Sparkles size={18}/>神殿</span>)}
          {facBtn('market', 'market', 'マーケット', <span><ShoppingBag size={17}/>マーケット</span>)}
          {facBtn('battle', 'battle', 'モンヒロバトル', <span><Sword size={25}/>モンヒロバトル</span>)}
          {facBtn('home', 'life', '助手ライフ みんなの家', <span><span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>🏡</span><b className="mh-home-facility-label">助手ライフ<small>みんなの家</small></b></span>)}
          {facBtn('studio', 'rhythm', 'モンヒロビート', <span>🎵 モンヒロビート</span>)}
        </nav>
        <button type="button" className={home.card} aria-label={`MFバトルカード(${cardN ? `${cardN}人` : 'だれもいない'})`} data-assistant-life-map-place="cardroom" data-assistant-life-map-empty={cardN ? '0' : '1'} style={cardN ? undefined : { opacity: 0.8, filter: 'saturate(.5)' }} onClick={() => setSheet('cardroom')}><span>🃏 MFバトルカード</span>{perkMark('cardroom')}</button>
        {/* HOME に札の無い町の場所 */}
        {assistantLifeMapTownOnlyNow().map(p => { const n = (at[p] || []).length; return (
          <button key={p} type="button" className="mhl-map-town" style={{ visibility: 'hidden', left: 0, top: 0 }} aria-label={`${assistantLifePlaceShow(p)}(${n ? `${n}人` : 'だれもいない'})`} data-assistant-life-map-place={p} data-assistant-life-map-town data-assistant-life-map-empty={n ? '0' : '1'} onClick={() => setSheet(p)}>
            <span>{ASSISTANT_LIFE_PLACE_ICON[p]} {assistantLifePlaceShow(p)}</span></button>); })}
        {assistantLifeMapOrderNow().map(crowd)}
        {/* 上の帯: 家へ戻る・題・時間帯・一覧へ */}
        {!typedBox && <div className={`absolute inset-x-0 top-0 z-[8] flex items-center gap-2${ro && !land ? ' flex-wrap' : ''} bg-gradient-to-b from-[#0b1020f2] via-[#0b1020d9] to-transparent px-2 pb-3`} style={{ paddingTop: land ? 6 : 'calc(6px + env(safe-area-inset-top))', paddingLeft: 'calc(8px + env(safe-area-inset-left))', paddingRight: 'calc(8px + env(safe-area-inset-right))' }} data-assistant-life-map-bar>
          {/* 新UI(nav あり): 「家へ」と「一覧」の代わりに、ほかの画面と同じ4つのタブ(家・町・きずな・フレンド) */}
          {nav ? <div className="shrink-0" style={{ width: land ? 250 : 216 }} data-assistant-life-map-nav>{nav}</div>
            : <button type="button" data-assistant-life-map-back onClick={onBack} className="shrink-0 rounded-xl border border-pink-300/60 bg-slate-950/85 px-2.5 py-1.5 text-[12px] font-black text-pink-100 active:scale-95">🏡 家へ</button>}
          <div className={ro && !land ? 'min-w-0 basis-full' : 'min-w-0 flex-1'}>
            <p className={ro ? 'text-[13px] font-black leading-tight text-white' : 'truncate text-[15px] font-black leading-tight text-white'} style={{ textShadow: '0 2px 4px #000', ...(ro ? { overflowWrap: 'anywhere' } : null) }}>{ro ? <><span style={{ display: 'inline-block' }}>{`🗺 ${friendView.name}さんの`}</span><span style={{ display: 'inline-block' }}>町</span></> : nav ? '🗺 町' : '📋 みんなの居場所'}</p>
            <p className={ro ? 'text-[10px] font-bold leading-tight text-slate-200' : 'truncate text-[10px] font-bold text-slate-200'} data-assistant-life-map-time>{assistantLifeTodLabel()} ・ {assistantLifeNextSlotText().replace(/みんなが動きます$/, 'みんなが動く')}</p>
          </div>
          {list && <button type="button" data-assistant-life-map-list onClick={() => { try { const l = listRef.current, box = l && l.parentElement; if (box) box.scrollTo({ top: l.offsetTop, behavior: 'smooth' }); } catch (_) {} }} className="shrink-0 rounded-xl border border-slate-500/70 bg-slate-950/85 px-2.5 py-1.5 text-[11px] font-black text-slate-100 active:scale-95">📃 一覧 ↓</button>}
        </div>}
        <p className={`pointer-events-none absolute left-1/2 z-[7] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/85 px-3 py-1 ${typedBox ? 'text-[11px]' : 'text-[10.5px]'} font-bold text-slate-100`} style={{ top: typedBox ? 8 : land ? 54 : ro ? 'calc(98px + env(safe-area-inset-top))' : 'calc(60px + env(safe-area-inset-top))' }} data-assistant-life-map-hint>{ro ? '場所を押すと、いる助手が見られます' : typedBox ? '場所を押すと、いる助手と得が出ます' : '場所を押すと、いる助手と「いま行くと得」が見られます'}</p>{/* 下にあるとモンヒロバトルの札にかぶっていた(2026-11-11 ミヤスサ点検 ⑥)。上のタブのすぐ下へ */}
      </div>
      </div>
      {list && <div ref={listRef} className="relative bg-[#0b1020]" data-assistant-life-map-below>{list}</div>}
      {sheetPlace && (
        <div className="fixed inset-0" style={{ zIndex: 30 }} data-assistant-life-map-sheet={sheetPlace}>
          <button type="button" aria-label="閉じる" className="absolute inset-0 bg-black/60" onClick={() => setSheet(null)}/>
          <div className="mhl-sheet" style={land ? { left: 'auto', width: '42%', top: 0, maxHeight: '100%', borderRadius: '22px 0 0 22px', borderTop: 0, borderLeft: '2px solid #f9a8d4', paddingTop: 10 } : undefined}>
            <button type="button" aria-label="閉じる" data-assistant-life-map-sheet-close data-mhl-sheet-close onClick={() => setSheet(null)} className="absolute right-2 top-2 z-[5] min-h-[44px] min-w-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-800 text-[18px] font-black leading-none text-white active:scale-95">✕</button>{/* 窓は右上の ✕(総点検 V-2。前は下の大きい「閉じる」) */}
            {/* 窓の頭(r1205-045): 英字の飾り・「HOME の◯◯のボタン」の行をやめ、場所の絵(HOME の看板の絵がある場所だけ)+ 名前 + できることを1行 */}
            <div className="alu-place-head" data-assistant-life-map-sheet-head>
              {ASSISTANT_LIFE_MAP_PLACE_ART[sheetPlace] && <img className="alu-place-art" src={ASSISTANT_LIFE_MAP_PLACE_ART[sheetPlace]} alt="" data-assistant-life-map-sheet-art/>}
              <div className="min-w-0 flex-1">
                <p className="text-[18px] font-black leading-tight text-white" style={JA_WRAP_STYLE} data-assistant-life-map-sheet-title>{jaWrap(sheetPlace === 'home' ? 'みんなの家' : assistantLifePlaceShow(sheetPlace))}</p>
                {(() => { const t = sheetPlace === 'cardroom' && typeof CARD_LIFE_UP_LABEL !== 'undefined' ? `いる助手と対戦で、ごほうび ${CARD_LIFE_UP_LABEL}` : assistantLifeMapAboutShort(sheetPlace); return t ? <p className="mt-0.5 text-[11px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE} data-assistant-life-map-sheet-about>{jaWrap(t)}</p> : null; })()}
                {sheetWho.length > 0 && <p className="mt-0.5 text-[11px] font-black text-pink-200" data-assistant-life-map-sheet-count>{sheetWho.length}人いる</p>}
              </div>
            </div>
            {!ro && typeof AssistantLifePlacePerk === 'function' && sheetWho.length > 0 && <AssistantLifePlacePerk plate life={life} ids={sheetWho} place={sheetPlace} land={land} onGo={onGo ? (fn) => { setSheet(null); onGo(fn); } : null}/>}
            {sheetWho.length ? sheetWho.map(id => row(id, sheetPlace, false)) : <p className="mt-3 border-t border-white/10 pt-3 text-[13px] font-bold text-slate-400" data-assistant-life-map-sheet-none style={JA_WRAP_STYLE}>いまはだれもいません</p>}
            {/* 行き先の予定(入口①。印 assistantLifePlan が偽・予定に入れられない場所・今日の移動が残っていないときは出さない) */}
            {!ro && typeof assistantLifePlanOn === 'function' && assistantLifePlanOn() && ASSISTANT_LIFE_PLAN_PLACES.includes(sheetPlace) && assistantLifePlanSlotsLeft().length > 0 && (
              <div className="mt-3"><PlateButton thin wide data-assistant-life-map-plan={sheetPlace} gain="助手を選ぶ" onClick={() => assistantLifePlanOpen({ place: sheetPlace })}>{`${assistantLifeSlotOfAbs(assistantLifePlanSlotsLeft()[0]).from}時に、ここへ呼ぶ`}</PlateButton></div>)}
            {/* 家の札には、町の場所にいる助手も並べる(HOME の「助手ライフ」の札の下の顔と同じ顔ぶれになる) */}
            {sheetTown.length > 0 && (<>
              <p className="mt-3 text-[11px] font-black text-amber-200" data-assistant-life-map-sheet-town style={JA_WRAP_STYLE}>町にいる助手</p>
              {sheetTown.map(([id, p]) => row(id, p, true))}
            </>)}
          </div>
        </div>)}
    </div>);
}

// ===== 助手ライフの作り直し 段9: 町を型に載せる(2026-11-22 社長 r1119-097「案A 地図を大きく」・docs/progress/assistant-life/step9-town/) =====
// 新UI(mh_assistant_life_ui_v2)の町のタブだけ。旧UI・フレンドの町は今のまま。何も保存しない。
// 並び: 地図(縦は高さ 400px の窓で送れる・PC と横は左いっぱい。「場面の3割」は町だけ外す)→ 主なボタン「◯◯へ行く」(得のいちばん大きい場所)→ 行き先にいる助手の行(部屋へ)→ ほかの場所の行(見る)
// 得は2種類(🎟 券・割引 / 💗 多め・ASSISTANT_LIFE.md §3 の38)。判定は今のまま assistantLifePerkRows(並びがそのまま得の大きい順)
const ASSISTANT_LIFE_TOWN_PERK_KIND = Object.freeze({ studio: 't', cardroom: 't', market: 't', temple: 'h', battle: 'h', ranch: 'h' });
const assistantLifeTownPerkKind = (place) => ASSISTANT_LIFE_TOWN_PERK_KIND[place] || 'h';
const assistantLifeTownPerkText = (place) => {
  if (assistantLifeTownPerkKind(place) === 'h') return '💗 多め';
  const card = typeof CARD_LIFE_UP_LABEL !== 'undefined' ? String(CARD_LIFE_UP_LABEL).replace(/倍$/, '') : '1.375';
  return `🎟 ${({ studio: '券なし', cardroom: `ごほうび×${card}`, market: '1割引き' })[place] || '券・割引'}`;
};
// 地図の下の一覧・主ボタンに添える字(束7・r1206-010: 絵文字を外し、何が多いかを言葉で)。地図の上の小さな印は前のまま
const assistantLifeTownPerkWord = (place) => String(assistantLifeTownPerkText(place)).replace(/^💗\s*多め$/u, '仲良し度多め').replace(/^[^\p{L}\p{N}]+\s*/u, '');
const ASSISTANT_LIFE_TOWN_SCROLL_H = 400; // 縦の地図の窓の高さの上限(案A: 中身の半分ほど。小さい画面は画面の高さの47%)

function AssistantLifeTownTyped({ life, ids, tabs, tab = 'where', onTab, onBack, onRoom, onGo = null, onBeat = null, onCard = null, land = false, initialPlace = null, initialAssistantId = null, initialKey = 0 }) {
  const [req, setReq] = React.useState({ place: initialPlace, key: initialKey });
  React.useEffect(() => { if (initialKey) setReq({ place: initialPlace, key: initialKey }); }, [initialKey]);
  const openSheet = (place) => setReq(r => ({ place, key: (r.key || 0) + 1000 }));
  const nameOf = (id) => assistantLifeName(id);
  const whereOf = (id) => assistantLifeWhereOf(life, id);
  // 場所 → いる助手(家の部屋の順)
  const at = {};
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!ids.includes(id)) continue;
    const w = whereOf(id); const p = w && ASSISTANT_LIFE_PLACE_ICON[w.place] ? w.place : 'home';
    (at[p] = at[p] || []).push(id);
  }
  let perks = [];
  try { perks = typeof assistantLifePerkRows === 'function' ? assistantLifePerkRows(life, ids, nameOf) : []; } catch (_) { perks = []; }
  const top = perks[0] || null;
  // 得が無いときの行き先: 家の外でいちばん人の多い場所(見るだけ)
  const crowdTop = Object.keys(at).filter(p => p !== 'home').sort((a, b) => at[b].length - at[a].length)[0] || null;
  const focus = top ? top.place : crowdTop;
  const placeWord = (p) => (p === 'home' ? '助手の家' : assistantLifePlaceShow(p));
  const chip = (p) => perks.some(r => r.place === p) ? <span className="alu-chip" data-assistant-life-town-perk-kind={assistantLifeTownPerkKind(p)} style={assistantLifeTownPerkKind(p) === 'h' ? { background: '#fbcfe8', borderColor: '#f472b6', color: '#831843' } : { background: '#fde68a', borderColor: '#f59e0b', color: '#78350f' }}>{assistantLifeTownPerkWord(p)}</span> : null;
  const face = (id) => (typeof AssistantFace === 'function' && assistantById(id) ? <AssistantFace who={assistantById(id)} size={44} /> : null);
  const doingOf = (id) => { const w = whereOf(id); const d = w && typeof ASSISTANT_LIFE_DOINGS !== 'undefined' ? ASSISTANT_LIFE_DOINGS[w.doing] : null; return d ? d.label : ''; };
  const goTop = () => { if (top && top.go && onGo) onGo(top.go); else if (focus) openSheet(focus); };
  // 主なボタン(束7): 桃→橙の丸い帯 + 絵文字をやめ、厚い桃の板1つ。得は字の後ろに注の大きさで
  const mainLabel = top ? `${placeWord(top.place)}へ行く` : focus ? `${placeWord(focus)}を見る` : 'いま町にいる助手はいません';
  const mainGain = top ? assistantLifeTownPerkWord(top.place) : '';
  // ほかの場所の絵: HOME の看板の絵(町の場所の窓と同じ ASSISTANT_LIFE_MAP_PLACE_ART)。絵が無い場所は何も置かない
  const art = (p) => (typeof ASSISTANT_LIFE_MAP_PLACE_ART !== 'undefined' && ASSISTANT_LIFE_MAP_PLACE_ART[p]
    ? <img src={ASSISTANT_LIFE_MAP_PLACE_ART[p]} alt="" draggable={false} style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 10, display: 'block' }} /> : <span aria-hidden="true" />);
  const others = Object.keys(at).filter(p => p !== focus).sort((a, b) => (perks.findIndex(r => r.place === a) + 1 || 99) - (perks.findIndex(r => r.place === b) + 1 || 99) || at[b].length - at[a].length);
  const rf = homeRefreshOn();
  const scene = (box0) => {
    const box = rf && !box0.wide ? { ...box0, w: box0.w + 24 } : box0; // 新しい見た目: 地図を画面の端から端まで
    const homeNow = assistantLifeMapReadHome(); // HOME の大きさを読むだけ(保存値ではない)
    // 横(背の低い 2段組)は箱が低すぎて札が重なる。HOME の札の置き方は画面の向きで決まるので、地図は HOME と同じ大きさ(画面の大きさ)で描き、箱の中で縦横に送る
    const tb = box.wide && box.h < 480 ? { w: homeNow.w, h: homeNow.h, scrollH: box.h, scrollX: true, focus } : box.wide ? { w: box.w, h: box.h, focus } : { w: box.w, h: Math.round(homeNow.h * box.w / Math.max(1, homeNow.w)), scrollH: Math.min(ASSISTANT_LIFE_TOWN_SCROLL_H, Math.round(box.h / 0.42 * 0.47)), focus }; // 縦は画面の半分ほどまで(幅320でも主なボタンが最初から見える)
    return (
      <AssistantLifeTownMap life={life} ids={ids} land={land} typedBox={tb} onGo={onGo} initialPlace={req.place} initialAssistantId={initialAssistantId} initialKey={req.key}
        onBack={onBack} onPick={onRoom} onView={onRoom} onBeat={onBeat} onCard={onCard} />);
  };
  return (
    <AluFrame title="町" onBack={onBack} tab={tab} onTab={onTab} tabs={tabs} scene={scene} data-assistant-life-typed-town="1" data-rfl-full={rf ? '1' : undefined}>
      <style>{`.alu-town-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;column-gap:10px;padding:8px 0;border-top:1px solid #ffffff14}
.alu-town-row .mhg-plate{min-width:76px;padding:0 10px;letter-spacing:0}`}</style>
      {rf ? <>
        <div className="rfl-base"><PlateButton tone="pink" wide className="alu-go-plate" style={{ flex: 'none' }} data-alu-go onClick={goTop} disabled={!focus} gain={mainGain} data-assistant-life-town-go={focus || ''}>{mainLabel}</PlateButton>{focus ? <RfLifePeople title={`${placeWord(focus)}にいる助手`} ids={at[focus] || []} nameOf={nameOf} doingOf={doingOf} onRoom={onRoom}/> : null}</div>
        {others.length ? <RfLifePlaces list={others} at={at} word={placeWord} chip={chip} look={typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : 'noon'} onSee={openSheet}/> : null}
      </> : <>
      <PlateButton tone="pink" wide className="alu-go-plate" style={{ flex: 'none' }} data-alu-go onClick={goTop} disabled={!focus} gain={mainGain} data-assistant-life-town-go={focus || ''}>{mainLabel}</PlateButton>
      {/* 行(束7): 札の中の白い丸ボタンの羅列をやめ、顔 44px + 名前 + 薄い板の行を区切り線で(町の場所の窓と同じ形) */}
      {focus ? (
        <div className="alu-card" data-assistant-life-town-here={focus}>
          <div className="alu-h" style={{ marginBottom: 2 }}>{placeWord(focus)}にいる助手</div>
          {(at[focus] || []).map(id => (
            <div key={id} className="alu-town-row">
              {face(id) || <span aria-hidden="true" />}
              <div style={{ minWidth: 0 }}><div className="alu-t">{nameOf(id)}</div>{doingOf(id) ? <div className="alu-n">{doingOf(id)}</div> : null}</div>
              <PlateButton thin onClick={() => onRoom(id)} data-assistant-life-town-room={id}>部屋へ</PlateButton>
            </div>))}
        </div>) : null}
      {others.length ? (
        <div className="alu-card" data-assistant-life-town-others>
          <div className="alu-h" style={{ marginBottom: 2 }}>ほかの場所</div>
          {others.map(p => (
            <div key={p} className="alu-town-row">
              {art(p)}
              <div style={{ minWidth: 0 }}>
                <div className="alu-t" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><span className="alu-nw">{placeWord(p)}</span>{chip(p)}</div>
                <div className="alu-n" style={JA_WRAP_STYLE}>{(at[p] || []).map(nameOf).join('・')}</div>
              </div>
              <PlateButton thin onClick={() => openSheet(p)} data-assistant-life-town-see={p}>見る</PlateButton>
            </div>))}
        </div>) : null}
      </>}
    </AluFrame>);
}
