// マーケットは1行に3商品ずつ並べる。4つだと幅360pxの端末で1枚76pxしか取れず、
// そのせいで商品名が9px・購入ボタンが30pxまで縮んでいた(2026-09-18)。3つなら1枚約103px。
const MARKET_GRID_CLASS = 'grid grid-cols-3 gap-2.5 pb-4 mh-market-grid';
// 商品アイコンの大きさ。円盤石は絵を見せたいのでいちばん大きく、
// ブリーダーアイコンやカード・アイテムは名前のほうが大事なので小さくする
const MARKET_ICON_SIZE = { disc: 'w-12 h-12', assist: 'w-10 h-10', icon: 'w-10 h-10', item: 'w-9 h-9', frame: 'w-10 h-10' };
// フレームの商品の絵(2026-10-20)。枠の外側まで MARKET_FRAME_BOX_PX 四方に収める。アイコンは最大 MARKET_FRAME_AVATAR_PX(前の w-10 と同じ)。
// 色の輪の枠(CSS)は外側に少しだけ出るので、その分を見込む
const MARKET_FRAME_BOX_PX = 56;
const MARKET_FRAME_AVATAR_PX = 40;
const MARKET_FRAME_RING_BOX = 1.2;
// 全身画像を使う一部のアイコンは、画像自体には手を加えず表示時だけ顔まわりへ寄せる。
// 帽子を残したまま顔が円の中央で大きく見えるよう、対象IDごとに拡大率と位置を固定する。
const MARKET_PROFILE_ICON_STYLES = {
  // ライガー(Tiger)はここで寄せない。顔アイコンを社長が選んだ A(頭まるごと)で作ったので、どの画面でも同じ絵のまま出す(2026-10-26)
  // アーク(ark_icon)はここで寄せない。顔アイコン(make-face-icons.js の ARK)を顔が真ん中に来るよう作り直したので、どの画面でも同じ絵のまま出す(2026-10-26)
  // きき・みゅあ などの助手の絵はここで寄せない。頭の大きさと位置は 15-face-fit.jsx の表で全員そろえる(2026-12-26 r1226-005)
  // スネグーラチカ・プラント・ユグドラシル・メルホイップはここで寄せない。この寄り方(社長が選んだ A)で顔アイコンを作り直し、
  // どの画面でも同じ絵のまま出す(2026-10-26。基準は data/images/images-ally.js の ART_ANCHORS)
  snegurochka_awakened_icon: { scale: 4.28, x: 9, y: 100 },
  // イブリース・パンドラはここで寄せない。社長が選んだ寄り方(イブリース=輪まで入れる案1・パンドラ=A)で顔アイコンを作り、
  // どの画面でも同じ絵のまま出す(2026-10-27)
  // ウンディーネ・ヤオビクニの本人アイコンは、エイキ・剣士モッチーと同じく専用の顔クロップ
  // (UNDINE_FACE_ICON / YAOBIKUNI_FACE_ICON)を使うので、ここでの拡大・位置調整は要らない
  // (元から丸枠向けに切り出してある)。
  //
  // ⚠️ 2026-09-19、ここの倍率を 3.67→4.76 まで上げて顔を大きくしようとしたが実機で悪化した。
  // 立ち絵は尾ひれまで入っていて頭が小さく写っているので、倍率をいくら上げても
  // 「顔が小さい」か「耳が切れて何のキャラか分からない」のどちらかにしかならない。
  // 同じ人魚のスネグーラチカが良く見えていたのは、最初から顔クロップを持っていたから。
  // 倍率で解こうとせず、顔クロップを作るのが正解だった(tools/image/make-face-icons.js)。
  // なお見た目を変えるときは **実機と同じ40pxで描いて確かめる**こと。
  // 190pxの大きな丸で見ると、40pxでは潰れて消える耳や髪が「入っている」ように見える。
  // ミーア(mia_icon)はここで寄せない。社長が選んだ寄り方(A を左へ寄せた案2)で顔アイコンを作ったので、どの画面でも同じ絵のまま出す(2026-10-27)
  // --- 円盤石 ---
  // 円盤石は「円盤そのものを、どれも同じ大きさで真ん中に」出す。
  // 画像ごとに余白がまったく違い(正方形の絵は中身が97%、1536x1024の絵は幅の64%しかない)、
  // そのままだと同じ画面に大小の円盤が並ぶ。さらに「◯◯の円盤石」と
  // 「◯◯の円盤石アイコン」は同じ画像なのに調整が片方にしか無く、別物に見えていた。
  // ミーア・パンドラの円盤石には顔用の拡大値(s3.2 / s2.4)が付いており、
  // 円盤が枠からはみ出して顔だけが写っていた(2026-09-05・ユーザー指摘)。
  //
  // 下の値は tools/image/disc-icon-values.js が元画像から計算したもの。
  // 円盤の直径が枠の95%になり、円盤の中心が枠の中心へ来る。
  // 画像を差し替えたら、その道具を流し直してここへ貼り直す。
  Zan: { scale: 0.981, x: -0.4, y: -0.4 },
  Mitarashi: { scale: 1.022, x: 0, y: 0 },
  Ark: { scale: 0.957, x: 0, y: 0 },
  Iblis: { scale: 0.957, x: 0, y: 0 },
  Snegurochka: { scale: 1.487, x: 0.1, y: 1.4 },
  undine_disc_icon: { scale: 1.489, x: 0, y: 2.1 },
  Undine: { scale: 1.489, x: 0, y: 2.1 },
  yaobikuni_disc_icon: { scale: 1.518, x: 0, y: 2.3 },
  Yaobikuni: { scale: 1.518, x: 0, y: 2.3 },
  plant_disc_icon: { scale: 0.966, x: 0, y: 0.8 },
  Plant: { scale: 0.966, x: 0, y: 0.8 },
  mia_disc_icon: { scale: 0.993, x: 0.2, y: 1.6 },
  Mia: { scale: 0.993, x: 0.2, y: 1.6 },
  pandora_disc_icon: { scale: 0.955, x: 0.2, y: 0.8 },
  Pandora: { scale: 0.955, x: 0.2, y: 0.8 },
  eiki_disc_icon: { scale: 0.95, x: 0, y: 0.9 },
  Eiki: { scale: 0.95, x: 0, y: 0.9 },
  kenshi_mocchi_disc_icon: { scale: 0.95, x: 0, y: 0 },
  KenshiMocchi: { scale: 0.95, x: 0, y: 0 },
  yggdrasil_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Yggdrasil: { scale: 0.95, x: 0, y: 0 },
  mel_whip_disc_icon: { scale: 0.95, x: 0, y: 0 },
  MelWhip: { scale: 0.95, x: 0, y: 0 },
  // ゴースト・スプーキー(2026-10-05・近日追加)。円盤石はほかの子と同じ作り方なので同じ収まり
  ghost_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Ghost: { scale: 0.95, x: 0, y: 0 },
  spooky_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Spooky: { scale: 0.95, x: 0, y: 0 },
  // メロディー・クロミー(2026-10-07・近日追加)。円盤石はほかの子と同じ作り方なので同じ収まり
  melody_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Melody: { scale: 0.95, x: 0, y: 0 },
  kuromy_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Kuromy: { scale: 0.95, x: 0, y: 0 },
  // イルミネ・ドリーミィ(2026-10-22・近日追加)。円盤石はほかの子と同じ作り方なので同じ収まり
  illumine_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Illumine: { scale: 0.95, x: 0, y: 0 },
  dreamy_disc_icon: { scale: 0.95, x: 0, y: 0 },
  Dreamy: { scale: 0.95, x: 0, y: 0 },
  // フロリエル(公開の印 FLORIEL_OPEN の内側。値は tools/image/disc-icon-values.js)
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    floriel_disc_icon: { scale: 0.95, x: 0.1, y: 0.1 },
    floriel_base_disc_icon: { scale: 0.95, x: 0.1, y: 0.1 },
    Floriel: { scale: 0.95, x: 0.1, y: 0.1 },
  } : {}),
};
const DEFAULT_PROFILE_ICON_STYLE = Object.freeze({ scale:1, x:0, y:0 });
// 実際のプロフィール選択と調整Debugが共有するアイコン一覧。Debugだけの一覧は持たない。
// 同じid、またはキャッシュキーだけが異なる同じ画像は先に現れた1件へまとめる。
const breederIconOptions = ({ includeUnowned=false, ownedMarketIconIds=[] }={}) => {
  const owned = new Set(ownedMarketIconIds);
  const candidates = [
    ...STARTER_MONSTER_IDS.map(id=>{const monster=ALL_PLAYER_MONSTERS[id];return monster&&{id:monster.id,name:monster.name,src:monster.faceIconUrl||monster.iconUrl,source:'starter'};}),
    ...BREEDER_MARKET_ITEMS.filter(item=>item.type==='icon'&&(includeUnowned||owned.has(item.id))).map(item=>({id:item.id,name:item.name,src:item.icon,source:'market'})),
  ].filter(Boolean);
  const ids = new Set(), images = new Set();
  return candidates.filter(item=>{const image=String(item.src||'').split('?')[0];if(ids.has(item.id)||images.has(image))return false;ids.add(item.id);images.add(image);return true;});
};
const profileIconTransformStyle = iconAdjustmentTransformStyle;
const marketProfileIconStyle = (id) => profileIconTransformStyle(MARKET_PROFILE_ICON_STYLES[id]);
// 枠と画像を全画面で共有し、元画像全体を基準に同じ構図を再現する。
// object-cover で先に中央切り抜きせず、移動量が拡大率に影響されない順序で変形する。
// faceGround … 縮めた写し(blob)で出す助手の顔の地。元の絵の道なら CSS が付けるので渡さない
const BreederIcon = ({ src, id, alt='', className='', roundedClass='rounded-full', adjustment, faceGround }) => (
  <span className={`relative block overflow-hidden ${roundedClass} ${className}`}>
    <img src={src} alt={alt} data-face-bg={faceGround} className="absolute inset-0 w-full h-full object-contain" style={adjustment?profileIconTransformStyle(adjustment):marketProfileIconStyle(id)}/>
  </span>
);
// ==================== プロフィールフレーム(2026-09-15) ====================
//
// 既存の BreederIcon は一切変えない。その**外側**へ別レイヤーとして枠だけを重ねる。
//   下層 … BreederIcon(これまでどおり円形に切り抜く。顔の位置調整もそのまま)
//   上層 … ProfileFrameLayer(円の外側まではみ出して描く。当たり判定は持たない)
// 画面ごとに枠の描き方を書かず、ここに1つだけ置く(HOME・プロフィール・ランキングで同じ構図)。
//
// ★大きさの指定(w-8 h-8 など)は**外側の span** へ付ける。内側は w-full h-full なので、
//   32pxでも80pxでも枠の太さが比例して変わり、小さいアイコンでもズレない。
// ★出してよいフレームかどうかは normalizeProfileFrameId だけが決める
//   (未公開の豪華フレームはここで 'none' に倒れるので、通常プレイヤーには出ない)。
const ProfileFrameLayer = ({ frameId, small = false }) => {
  const frame = profileFrameById(normalizeProfileFrameId(frameId));
  if (!frame || frame.kind === 'none') return null;
  // 画像フレームは透過PNGをそのまま重ねる。object-contain なので縦横比は変わらない。
  // 重ねる大きさと位置は絵ごとに違う(穴の大きさが違う)ので、profileFrameImageStyle が出す
  // small … 28〜32px で出す所。大きい絵をその場で縮めると細かい飾りが点のように潰れるので、前もって縮めた srcSmall を使う(2026-10-19)
  if (frame.kind === 'image') return (
    <img src={(small && frame.srcSmall) || frame.src} alt="" aria-hidden="true" draggable={false}
      style={profileFrameImageStyle(frame)} className="mh-profile-frame mh-profile-frame-image"/>
  );
  return <span aria-hidden="true" className={`mh-profile-frame mh-profile-frame-ring ${frame.className||''}`}/>;
};
// ブリーダーアイコン＋プロフィールフレームの共通部品。
// frameId を渡さない(または 'none')ときは、これまでの BreederIcon と見た目が変わらない。
// badge は「アイコンと同じ円の中へ収めたい飾り」(プロフィールの鉛筆マークなど)。
// 内側の円でクリップされ、フレームだけがその外へ出る。
// 枠の外形が、アイコンの何倍に広がるか(1 以上)。画像の枠は profileFrameImageStyle の幅(穴の小さい絵ほど大きい)、色の輪は MARKET_FRAME_RING_BOX
const profileFrameBoxRatio = (frameId) => {
  const frame = profileFrameById(normalizeProfileFrameId(frameId));
  if (!frame || frame.kind === 'none') return 1;
  return frame.kind === 'image' ? Math.max(1, (parseFloat(profileFrameImageStyle(frame).width) || 100) / 100) : MARKET_FRAME_RING_BOX;
};
// fit … 一覧に並べる所(フレンド・ランキング・マルチなど)で使う。外側の大きさ(className の w-8 h-8 など)を**枠ごとの四角**とみなし、
//   枠のある人はそのぶん中のアイコンを縮めて真ん中に置く(2026-10-21 社長「フレームのサイズ感微妙？」→ 枠ごと同じ四角に収める)。
//   枠の無い人と同じ大きさの四角に並び、右の名前や時刻に枠がかぶらない。マーケットの MARKET_FRAME_BOX_PX と同じ考え方
const ProfileAvatar = ({ src, id, frameId=null, alt='', className='', roundedClass='rounded-full', adjustment, fallback=null, badge=null, small=false, fit=false, style=null, faceGround }) => {
  const ratio = fit ? profileFrameBoxRatio(frameId) : 1;
  if (fit && ratio > 1) return (
    <span data-profile-avatar-box className={`relative flex items-center justify-center ${className}`}>
      <ProfileAvatar src={src} id={id} frameId={frameId} alt={alt} roundedClass={roundedClass} adjustment={adjustment} fallback={fallback} badge={badge} small={small} faceGround={faceGround}
        style={{width:`${100/ratio}%`,height:`${100/ratio}%`,flexShrink:0}}/>
    </span>
  );
  return (
  <span className={`mh-profile-avatar ${className}`} style={style||undefined}>
    <span className={`relative flex h-full w-full items-center justify-center overflow-hidden ${roundedClass}`}>
      {src
        ? <BreederIcon src={src} id={id} adjustment={adjustment} faceGround={faceGround} alt={alt} roundedClass={roundedClass} className="w-full h-full"/>
        : fallback}
      {badge}
    </span>
    <ProfileFrameLayer frameId={frameId} small={small}/>
  </span>
  );
};
// フレームを選んでいるか(もとから付いている縁を消すかどうかの判定に使う)
const hasProfileFrame = (frameId) => normalizeProfileFrameId(frameId) !== PROFILE_FRAME_NONE_ID;

// HOME本番と調整Debugで、丸枠・余白・画像の有無による代替表示まで同じ部品を使う。
// フレームを選んでいるときだけ、もともとの金色の縁を消す(枠が二重に見えないようにする)。
// 選んでいないとき(=フレームなし)は、これまでとまったく同じ見た目になる。
const HomeProfileIcon = ({ src, id, adjustment, frameId=null }) => {
  const framed = normalizeProfileFrameId(frameId) !== PROFILE_FRAME_NONE_ID;
  return (
    <div className={`mh-home-avatar${framed?' is-framed':''}`}>
      <ProfileAvatar src={src} id={id} frameId={frameId} adjustment={adjustment} alt="プロフィール画像" className="w-full h-full" fallback={<User size={24}/>}/>
    </div>
  );
};

// 図鑑一覧・血統チップ・立ち絵は本番とDEBUGで同じ収め方を使う。
// 一覧の丸い絵も、同じ血統の立ち絵の大きさをそろえる倍率を掛ける(2026-10-30 社長「MB管理の図鑑で全部血統ごとに…サイズを同じぐらいに」)。
// 血統の札の小さい顔(lineage)には掛けない
const dexIconArtScale = (src, lineage, idsByPath) => {
  const def = !lineage && typeof monsterArtScaleBySrc === 'function' ? monsterArtScaleBySrc(src, idsByPath) : null;
  // 体の真ん中が絵の真ん中に無い子は、体の真ん中を丸の真ん中へ(monsterArtPlacementOf)
  const place = !lineage && typeof monsterArtPlacementOf === 'function' ? monsterArtPlacementOf(src, true, def, 1.2) : null; // 1.2 … 絵は丸の8割の箱に出すので、丸の中に収まる幅
  if (place) return monsterArtPlacementStyle(place, null, 'object-contain', 0.8); // 0.8 … 絵のまわりに 10% ずつの余白(padding)
  return def ? { transform: monsterArtScaleTransform(def) } : null;
};
const DexMonsterIcon = ({ src, alt='', hidden=false, lineage=false, faceMon=null, idsByPath=null }) => (
  <span className={`${lineage?'w-7 h-7':'w-14 h-14'} rounded-full overflow-hidden border ${lineage?'border-amber-300/40':'border-amber-400/30'} shrink-0 bg-black/40 flex items-center justify-center`}>
    {faceMon && !hidden && typeof MonsterFaceImage === 'function' && typeof MONSTER_FACE_CROP !== 'undefined' && MONSTER_FACE_CROP[faceMon.id]
      ? <MonsterFaceImage baseId={faceMon.id} src={faceMon.imgUrl} faceSrc={src} alt={alt} draggable={false} className="w-full h-full object-cover"/>
      : src?<img src={src} alt={alt} draggable={false} data-dex-entry-icon={!lineage||undefined} data-dex-lineage-icon={lineage||undefined} className="w-full h-full object-contain" style={{padding:'10%',...(dexIconArtScale(src, lineage, idsByPath)||{}),...(hidden?{filter:'brightness(0)',opacity:0.6}:{})}}/>:<span className="text-2xl">？</span>}
  </span>
);
// 血統名は「…」で切らず、2行まで折り返す(2026-10-26。幅320pxでは28体中13種が「モッ…」「ライ…」と切れ、
// 360pxでもウンディーネ・ユグドラシルが切れていた)。札の高さは顔アイコン(28px)で決まり、2行の字はその中に収まるので
// 札の大きさは変わらない。5文字以上は少し小さい字にして、なるべく1行で読めるようにする
const DexLineageChip = ({ lineage, iconUrl, faceMon = null }) => (
  <span data-dex-lineage className="flex w-full items-center justify-center gap-1 min-w-0 rounded-full border border-amber-400/40 bg-black/40 pl-1 pr-2 py-1">
    {iconUrl?<DexMonsterIcon src={iconUrl} lineage faceMon={faceMon}/>:<span className="w-7 h-7 rounded-full bg-amber-900/60 border border-amber-300/30 flex items-center justify-center text-[9px] font-black text-amber-200 shrink-0">血</span>}
    <span data-dex-lineage-name className={`${String(lineage.name||'').length>=5?'text-[10px]':'text-[11px]'} min-w-0 font-black text-amber-100 leading-[1.2] line-clamp-2 [overflow-wrap:anywhere]`}>{lineage.name}</span>
  </span>
);
// 立ち絵の <img> そのもの。待機アニメ(withMonsterIdleArt)は絵の要素を複製して重ねるので、
// 部品(DexMonsterArt)ではなくこの要素を渡す
// colors: 見本にするマスモンの染色(DexMasuColorPicker で選ぶ)。無ければ元の色
// src … 変身前の姿など、立ち絵とは別の絵で出すとき(2026-12-20 フロリエル)。formFlash … 姿が切り替わった瞬間に光らせる(バトルと同じ)
const dexMonsterArtImage = (mon, alt, hidden=false, colors=null, src=null, formFlash=false) => (
  <DyedMonsterImage key={src||mon.imgUrl} formFlash={formFlash} baseId={mon.id} src={src||mon.imgUrl} alt={alt} masuColors={!hidden&&Array.isArray(colors)?colors:[]} draggable={false} className="w-full h-full object-contain" style={hidden?{filter:'brightness(0)',opacity:0.65}:undefined}/>
);
const DexMonsterArt = ({ mon, alt, hidden=false, colors=null, src=null }) => mon.imgUrl
  ? dexMonsterArtImage(mon, alt, hidden, colors, src)
  : <div className="text-6xl">{hidden?'？':mon.emoji}</div>;
// 図鑑の立ち絵に待機アニメを重ねたもの(バトルと同じ MonsterIdleArt)。持たない子・まだ出会っていない子は今までの絵。
// 待機アニメは正方形の箱の中で軸を合わせるので、正方形の箱(fill)に入れて渡す。
// 動かすかどうかは図鑑のページのボタン(motion。useDexIdleMotion)だけで決める。止めたら1枚の絵
const DexMonsterIdleArt = ({ mon, alt, motion = true, colors = null, src = null }) => (motion && mon.imgUrl && monsterIdleRigOf(mon.id))
  ? <span data-dex-idle-art className="relative block h-full aspect-square max-w-full">{withMonsterIdleArt(mon.id, dexMonsterArtImage(mon, alt, false, colors, src), {fill:true, own:true})}</span>
  : <DexMonsterArt mon={mon} alt={alt} colors={colors} src={src}/>;
const MarketProductIcon = ({ item, onZoom, disabled=false, previewIcon=null }) => {
  // プロフィールフレームの商品(2026-10-03)。枠は円の外へはみ出すので、overflow-hidden の円には入れず、
  // 中が空の円(薄い下地)に枠を重ねて見せる。枠の描き方は ProfileFrameLayer(全画面で同じ)
  if(item.type==='frame'){
    // 枠の絵はアイコンの外へはみ出す(穴の小さい絵ほど大きい。ハロウィン・恐はアイコンの約1.9倍)。そのままだと下の商品名に重なるので、
    // 置き場所を MARKET_FRAME_BOX_PX 四方に取り、枠の外側までその中へ収まる大きさでアイコンを描く(2026-10-20 窓口「名前に重なる」)
    const frame=typeof profileFrameById==='function'?profileFrameById(item.id):null;
    const box=frame&&frame.kind==='image'?(parseFloat(profileFrameImageStyle(frame).width)||100)/100:MARKET_FRAME_RING_BOX;
    const avatarPx=Math.min(MARKET_FRAME_AVATAR_PX,Math.floor(MARKET_FRAME_BOX_PX/Math.max(1,box)));
    const frameCls=`flex shrink-0 items-center justify-center ${disabled?'':'active:scale-90'}`;
    const frameStyle={width:MARKET_FRAME_BOX_PX,height:MARKET_FRAME_BOX_PX};
    // 商品の小さな絵は、自分のアイコンに付けた姿(買う前に自分に付けるとどう見えるか分かる)。
    // previewIcon={src,id} は商品カード(MarketProductCard)の呼び出し側から渡す。無いときは下地の円
    const inner=<span data-market-frame-avatar className="block shrink-0" style={{width:avatarPx,height:avatarPx}}><ProfileAvatar src={previewIcon&&previewIcon.src} id={previewIcon&&previewIcon.id} frameId={item.id} className="w-full h-full" fallback={<span className="h-full w-full rounded-full bg-slate-800/80"/>}/></span>;
    return onZoom?<button type="button" onClick={onZoom} aria-label={`${item.name}を大きく見る`} className={frameCls} style={frameStyle} data-market-frame-icon>{inner}</button>:<div className={frameCls} style={frameStyle} data-market-frame-icon>{inner}</div>;
  }
  const content=item.icon?(item.type==='icon'?<BreederIcon src={homeRefreshOn()?mhSmallArt(item.icon):item.icon} id={item.id} alt={item.name} className="w-full h-full"/>:<img src={item.icon} alt={item.name} className={`w-full h-full object-cover ${item.type==='assist'?'rounded-full':''}`}/>):homeRefreshOn()&&itemMarkOf(item.id)?<ItemSeal id={item.id}/>:<span className="text-xl">{item.emoji}</span>;
  const cls=`${MARKET_ICON_SIZE[item.type]||'w-10 h-10'} rounded-full overflow-hidden border-2 border-white/10 shrink-0 flex items-center justify-center bg-black/30 ${disabled?'':'active:scale-90'}`;
  return onZoom?<button type="button" onClick={onZoom} aria-label={`${item.name}を大きく見る`} className={cls}>{content}</button>:<div className={cls}>{content}</div>;
};
// 「詳細」チップ。商品カードとマーケット画面の計4か所へ同じ形が写されていて、
// 8pxの字・実高さ15pxで、いちばん押す回数が多いのにいちばん小さいボタンになっていた。
// 中身の行は高さ22pxに固定してあるので、そこへ収まる範囲でいっぱいまで大きくする。
const MarketDetailChip = ({ label, onClick }) => (
  <button type="button" onClick={onClick} aria-label={label}
    className="mh-hit-expand relative flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full border border-indigo-500/40 bg-indigo-950/50 px-2 py-1 text-[10px] font-black leading-none text-indigo-300 active:scale-95"><BookOpen size={10}/>詳細</button>
);
// 商品名の折り返し(2026-09-18・ユーザー指摘「商品名の行ズレがださい」)。
// カードの幅では2行になる名前があるが、ブラウザは日本語の語の切れ目を知らないので
// 「トレーニン／グチケット」「スキップチ／ケット・序」のように語の途中で切っていた。
// カタカナの複合語でよく使う後ろ半分の前に「ここで折り返してよい」印(U+200B)を入れて教える。
//   トレーニング|チケット   スキップ|チケット   絆ポイント|リセットの書   アシスト|カード「きき」
//   イブリースの|円盤石   おりょうの|アイコン
//   (「イブリースの円盤／石」「おりょうのアイコ／ン」と最後の1文字が落ちていた)
// ★入れるのは画面へ出す文字だけ。item.name そのものは変えないので、読み上げラベル・詳細・
//   検索・保存はこれまでどおり(U+200B は幅0で、コピーしても見た目に出ない)。
// ★語の頭に印が来ても害はない(行の先頭では折り返しの機会にならない)。
// 2026-10-20 窓口「モッチーのフ／レーム」「ウンディーネ／3姉妹のフレ／ーム」: 'フレーム'・'ビート'(スエゾー|ビート)を足し、「・」の後ろ(ハロウィン・|恐)と、
// カタカナのあとに数字が続く所(ウンディーネ|3姉妹)でも折ってよいことにした
// 2026-10-24: 'フード'(うさ耳|フード)。着替え「ハロウィンのうさ耳フ／ード」(390)と落ちていた
// マスター: 2026-12-09 r1209-007(点検)「デュエルマスタ／ー」と「ー」だけが落ちていた(幅360)
// スタンプの名前も「ももすけの|表情」「スプーキー|たちの顔」と区切り、最後の1字だけ残さない。
const MARKET_NAME_WRAP_WORDS = Object.freeze(['チケット', 'カード', 'リセット', 'ショップ', 'ボーナス', 'プシュケー', '円盤石', 'アイコン', 'フレーム', 'ビート', 'フード', 'マスター', '表情', 'たちの顔']);
// 全角のかっこ「（…）」は、かっこの中を途中で割らない(2026-10-04・ユーザー指摘「文字列が悪い」。
// 「みゅあ（ハロウィン／）のアイコン」と、閉じかっこだけが次の行へ落ちていた)。
// 「（」の前と「）」の後ろにも印を入れ、「みゅあ／（ハロウィン）」のようにかっこのかたまりで折る。
const marketNameForWrap = (name) => MARKET_NAME_WRAP_WORDS.reduce(
  (text, word) => text.split(word).join(`​${word}`), String(name || ''))
  .split('（').join('​（').split('）').join('）​')
  .split('・').join('・​').replace(/([ァ-ヶー])([0-9０-９])/g, '$1​$2')
  // 長い呼び名とモンスター名の境で折る（ごきげん｜モッチーの｜アイコン、変身前｜フロリエルの｜アイコン）。
  .replace(/([ぁ-ゖ一-龯]{3,})([ァ-ヶー]{3,}の)(?=​アイコン)/g, '$1​$2')
  // 2026-10-20 改善部 M3「スネグーラチ／カの円盤石」(320): 7字以上続く長いカタカナの名前だけ、あとの「の」の前でも折ってよい
  // (短い名前「モッチーの|フレーム」の折り方は今のまま)
  .replace(/([ァ-ヶー]{7,})の/g, '$1​の')
  // 2026-10-21: カタカナのあとの「の＋漢字2字以上」は「の」の前でも折る(「ハロウィンの小悪／魔」→「ハロウィン／の小悪魔」)。
  // 「の書」のように漢字1字なら折らない(「リセット／の書」と2字だけ落ちるため)
  .replace(/([ァ-ヶー])の([一-龯]{2,})/g, '$1​の$2')
  // 2026-10-24: 「の」のあとがひらがなで始まり、3字以上続くときも「の」の前で折る(「ハロウィンのう／さ耳フード」(320)→「ハロウィン／のうさ耳フード」)
  .replace(/([ァ-ヶー])の(?=[ぁ-ゖ][^​]{2,})/g, '$1​の')
  // 名前の終わりの「・序」のような1〜2字は、手前の「・」で切り離さない(「スキップチケット・／序」→「スキップ／チケット・序」)
  .replace(/・​([^​]{1,2})$/, '・$1');
// ★印は文字(U+200B)のままDOMへ置かず、<wbr> に変えてから描く。
//   U+200B は幅0でも**文字として残る**ので、画面の文字を拾う検査やブラウザの検索で
//   「ウンディーネのアイコン」が見つからなくなる(2026-09-18に monster/mermaid-browser-check.js が
//   実際に落ちた。商品はちゃんと並んでいるのに「無い」と言われた)。
//   <wbr> は「ここで折り返してよい」だけを表し、innerText には現れない。
// 名前の終わりの「・序」のような短い尾は、「・序」だけをひとかたまり(nowrap)で描く。「・」のあとはブラウザがもともと折ってよい所なので、
// 印を外すだけでは「スキップチケット・／序」と落ちる。「チケット・序」まで包むと前の「スキップ」が「スキッ／プ」と割れた。
// 「・」の前は行頭に来られない字なので、「ト・序」の間でも折れない(2026-10-21)
// ★全体を1つの <span> で包む。名前の枠は flex なので、包まないと字と「・序」の札が別々の並びになり、
//   「スキップ　・序／チケット」と順番が崩れる(2026-10-21)
// 横の棚の nowrap をここで戻し、種類を1行目、かぎ括弧ごとの名前を2行目にする。
const marketNameNodes = (name) => /^アシストカード「.+」$/.test(name)
  ? <span data-market-name-text style={{whiteSpace:'normal'}}><span className="inline-block w-full">アシストカード</span>{name.slice('アシストカード'.length)}</span>
  : <span data-market-name-text>{marketNameForWrap(name).split('\u200b')
  .map((seg, index, all) => {
    // 最後の「・1〜2字」と、受け取る数「チケット ×3」は、前の言葉と離さない(2026-10-24 ja-wrap-check「トレーニングチケット／×3」)
    const tail = index === all.length - 1 ? (seg.match(/^(.*)(・[^・]{1,2})$/) || seg.match(/^(.*?)([^\s]*\s+×[\d,]+)$/)) : null;
    return <React.Fragment key={index}>{index>0&&<wbr/>}{tail ? <>{tail[1]}<span style={{whiteSpace:'nowrap'}}>{tail[2]}</span></> : seg}</React.Fragment>;
  })}</span>;
// 予告の札の折り位置(2026-10-20 窓口「条件を達成 / すると買え / ます」)。語の切れ目(「すると」の後ろ)だけで折る
const MARKET_LABEL_WRAP_AFTER = Object.freeze(['すると']);
// 札の字の大きさ: いちばん長い語(「条件を達成すると」8文字)が、カードの幅(札を包む枠の幅・cqi)から左右の余白12pxを引いた幅に1行で入る大きさ。最大10px・最小7px
// 札は文字(「すると」の後ろで区切る)か、区切りの配列(フレームの条件の短い文・profileFrameConditionShort)
const marketLabelSegments = (label) => (Array.isArray(label) ? label.map(String).filter(Boolean)
  : MARKET_LABEL_WRAP_AFTER.reduce((text, word) => text.split(word).join(`${word}​`), String(label || '')).split('​'));
const marketLabelFitSize = (label) => {
  const longest = Math.max(1, ...marketLabelSegments(label).map(seg => seg.length));
  return `clamp(7px, calc((100cqi - 10px) / ${longest}), 10px)`;
};
const marketLabelNodes = (label) => marketLabelSegments(label)
  .map((seg, index) => <React.Fragment key={index}>{index>0&&<wbr/>}{seg}</React.Fragment>);
// 着替え(ダイヤショップ)の予告の札(2026-10-26 開発部クラフト「近日追加を開始日にする。ハロウィン中はビートP交換所で買えることも一言」)。
// ダイヤで売り始める日は服の saleWindows(diamond の from)から出す(日本時間の月/日。手で書かない)。
// いまビートP交換所で買える窓が開いていれば、その一言も添える。窓が読めないときは undefined(ふつうの「近日追加」)
const marketCostumeSoonLabel = (item, nowMs = Date.now()) => {
  const costume = typeof ASSISTANT_COSTUMES !== 'undefined' ? ASSISTANT_COSTUMES.find(c => c && c.id === item?.id) : null;
  // 解放が要る服(みゅあの「デュエルマスター」など)は、解放するまで入手条件を札に出す(2026-10-27 社長)
  if (costume && costume.unlock && typeof assistantCostumeUnlockedNow === 'function' && !assistantCostumeUnlockedNow(costume) && Array.isArray(costume.lockLabel)) return [...costume.lockLabel];
  const windows = costume && Array.isArray(costume.saleWindows) ? costume.saleWindows : [];
  const diamond = windows.find(w => w && w.shop === 'diamond' && w.from);
  const fromMs = diamond ? Date.parse(diamond.from) : NaN;
  if (!Number.isFinite(fromMs)) return undefined;
  const jst = new Date(fromMs + 9 * 3600 * 1000);
  const lines = [`${jst.getUTCMonth() + 1}/${jst.getUTCDate()}から`];
  if (typeof assistantCostumeSaleIn === 'function' && assistantCostumeSaleIn(costume, 'beatPoint')) lines.push('いまはビートP', '交換所で買えます');
  return lines;
};
// 着替えの全身絵プレビュー(2026-11-20 社長「着替えを買うとき、全身絵でプレビューを見たい。一覧のカードからも、購入確認の窓にも」)。
// 服の imageDir の末尾が服の名前で、ASSISTANT_FULLBODY_ART のキー「助手id:服の名前」の後ろ半分とそろう
// (いま着ている服から引く assistantWornOutfitName と同じ引き方を、商品の服で引く)。
// 全身絵の無い服(表に無い)は null=プレビューを出さず、従来表示のままにする。表情は通常(normal)で、
// 表情ぶんの絵が無いときは表情なしの絵(<名前>.png)へ落とす(assistantFullBodyImage と同じ作り)
const marketCostumeFullbodySrc = (item) => {
  if (!item || item.type !== 'costume') return null;
  const costume = typeof assistantCostumeById === 'function' ? assistantCostumeById(item.id) : null;
  if (!costume || !costume.imageDir || typeof ASSISTANT_FULLBODY_ART === 'undefined') return null;
  const assistantId = item.assistantId || costume.assistantId;
  if (!assistantId) return null;
  const name = ASSISTANT_FULLBODY_ART[`${assistantId}:${String(costume.imageDir).split('/').pop()}`];
  if (!name) return null;
  // 画像のパスは data/assistants.js に集める(assistant-check「画像のパスをJSXへ直接書いていない」)。表情は通常(normal)
  return typeof assistantFullBodyImageOf === 'function' ? assistantFullBodyImageOf(name, 'normal') : null;
};
// 詳細と購入確認の、頭(アイコンと名前)の下に出す全身絵。着替え以外・絵の無い服では何も出さない。
// 全身絵は縦長なので、高さを決めて object-contain で全体を収める(引き伸ばし・切り抜きをしない)
const MarketCostumePreview = ({ item }) => {
  const src = marketCostumeFullbodySrc(item);
  if (!src) return null;
  return <div data-market-costume-preview className="mt-3 flex justify-center rounded-2xl border border-white/10 bg-black/30 px-2 py-3">
    <img src={src} alt={`${item.name}の全身の絵`} className="max-h-[320px] w-auto max-w-full object-contain"/>
  </div>;
};
// comingSoonLabel: 買えない予告の札。ふつうは「近日追加」。ビートP交換所の円盤石だけ、
// ダイヤショップより先に出す予定なので「先行公開予定」と書く(札の形は同じ)。
// dataAttrs: 検査や画面の文字拾いが商品を見分けるための data-* をそのままカードへ付ける。
// ribbon … 札の上のふちに横1行で出す帯(2026-11-06 レジェンドブリーダー優待パス「優待パス還元」)。
// noteSlot … 品名の下に3行ぶん(帯・いつもの交換・優待の交換)の段(高さ固定)を取る。同じ一覧の札にはそろえて渡す(段の無い札だけ低くならないように)。note はその中身
const MarketProductCard = ({ item, owned=false, comingSoon=false, comingSoonLabel='近日追加', detail=null, middle=null, onDetail, onZoom, onBuy, canBuy=false, disabled=false, dataAttrs=null, previewIcon=null, ribbon=null, noteSlot=false, note=null, row=false, onCard=null, rowNote=null }) => {
  // 値札の絵と読み上げ名は、確認の窓と同じ決め方にする(2026-12-26。着替えだけ値札がブリーダーPの絵になっていた)
  const usesGold=marketCurrencyOf(item)==='diamond';
  const usesPsyche=item.currency==='psyche';
  const usesHeroProof=item.currency==='heroProof';
  const usesHeroProofShard=item.currency==='heroProofShard';
  const usesBeatPoint=item.currency==='beatPoint';
  const usesCardPoint=item.currency==='cardPoint'; // MFバトルカードのビートP
  const priceLabel=usesCardPoint?`${item.cost}ビートP`:usesBeatPoint?`${item.cost}ビートP`:usesHeroProofShard?`勇者の証片${item.cost}個`:usesHeroProof?`勇者の証${item.cost}個`:usesPsyche?`${item.cost}プシュケー`:usesGold?`${item.cost}ダイヤ`:`${item.cost}pt`;
  // 横長の札(ダイヤショップ・r1119-155 案B)。絵が左、名前と値段が右。札そのものを押すと詳しく見られ(小さな「詳細」は出さない)、
  // 値段のボタンで買う。足りないときは値段を赤で出す
  if(row){
    const lacking=!comingSoon&&!owned&&!canBuy&&!disabled;
    const stop=(e)=>e.stopPropagation();
    return <div {...(dataAttrs||{})} data-market-row-card role={onCard?'button':undefined} tabIndex={onCard?0:undefined} aria-label={onCard?`${item.name}を詳しく見る`:undefined}
      onClick={onCard||undefined} onKeyDown={onCard?(e)=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); onCard(); } }:undefined}
      className={`relative flex min-w-0 items-center gap-2.5 rounded-2xl border p-2 text-left ${onCard?'cursor-pointer active:scale-[.98]':''} ${owned?'bg-emerald-900/30 border-emerald-500/60':comingSoon?'bg-slate-900/60 border-white/10':'mh-market-card-face'}`}>
      {ribbon&&<span data-market-ribbon className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-amber-400 px-1.5 py-[1px] text-[9px] font-black leading-tight text-slate-900 shadow">{ribbon}</span>}
      <span className="shrink-0" onClick={stop}><MarketProductIcon item={item} onZoom={onZoom} disabled={disabled} previewIcon={previewIcon}/></span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <div data-market-name-text className="w-full text-[12px] font-black leading-tight text-white" style={{wordBreak:'keep-all',overflowWrap:'anywhere'}}>{marketNameNodes(item.name)}</div>
        {rowNote&&<div className="text-[10px] font-black text-slate-400">{rowNote}</div>}
        {comingSoon?<div data-market-coming-soon-label className="max-w-full rounded-lg bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-black leading-tight text-slate-400" style={{wordBreak:'keep-all',overflowWrap:'anywhere'}}>{marketLabelNodes(comingSoonLabel)}</div>
          :owned?<div className="whitespace-nowrap rounded-full bg-emerald-950/50 px-2 py-0.5 text-[10px] font-black text-emerald-400">所持済み</div>
          :<button onClick={(e)=>{ stop(e); onBuy&&onBuy(); }} disabled={disabled||!canBuy} aria-label={`${item.name}${disabled?'（デバッグのため購入不可）':`を${priceLabel}で${MARKET_CURRENCY_META[marketCurrencyOf(item)].verb}`}`}
            style={lacking?{color:'#f87171',opacity:1}:undefined}
            className={`mh-button flex min-h-[44px] max-w-full items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-[12px] font-black max-[359px]:px-1.5 max-[359px]:text-[11px] ${lacking?'bg-slate-800':disabled||!canBuy?'bg-slate-800 text-slate-500':'bg-amber-500 text-black mh-market-buybtn'}`}>{homeRefreshOn()&&marketPriceHasMark(item)?<MarketPrice item={item}/>:usesCardPoint?<><span aria-hidden="true">🃏</span><span>{item.cost.toLocaleString()}</span></>:usesBeatPoint?<><span aria-hidden="true">🎟️</span><span>{item.cost.toLocaleString()}</span></>:usesHeroProofShard?<><span aria-hidden="true">🎖️</span><span className="text-[10px]">証片 ×{item.cost.toLocaleString()}</span></>:usesHeroProof?<><span aria-hidden="true">🏅</span><span className="text-[10px]">勇者の証 ×{item.cost.toLocaleString()}</span></>:usesPsyche?<><span aria-hidden="true">🌈</span><span>{item.cost.toLocaleString()}</span></>:<>{usesGold?<Gem size={11} className="shrink-0"/>:<Coins size={11} className="shrink-0"/>}<span>{item.cost.toLocaleString()}</span></>}</button>}
      </div>
    </div>;
  }
  return <div data-market-card {...(dataAttrs||{})} className={`relative rounded-2xl border p-2 flex flex-col items-center gap-1 ${owned?'bg-emerald-900/30 border-emerald-500/60':comingSoon?'bg-slate-900/60 border-white/10':'mh-market-card-face'}`}>
    {ribbon&&<span data-market-ribbon className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-amber-400 px-1.5 py-[1px] text-[9px] font-black leading-tight text-slate-900 shadow">{ribbon}</span>}
    <MarketProductIcon item={item} onZoom={onZoom} disabled={disabled} previewIcon={previewIcon}/>
    {/* 商品名(2026-09-18・ユーザー指摘「商品名の行ズレがださい」)。
        ★縦は**上寄せ**にする。中央寄せだと、1行で収まる品(魂格再編の書・染色もどき)だけが
          枠の真ん中へ降りてきて、2行の品の1行目と高さがそろわなかった。
        ★word-break:keep-all で「どの文字の間でも折ってよい」をやめ、marketNameForWrap が
          入れた印(U+200B)の位置だけで折るようにする。既定のままだと日本語は文字単位で
          折れるので、幅ぴったりのときに最後の1文字だけが2行目へ落ちていた
          (「トレーニングチケッ/ト」「アシストカード「き/き」」)。
          text-wrap:balance も試したが、行の長さをならす方を優先して「トレーニン/グチケット」に
          なるため使わない。印が無く1行に入りきらない名前だけ overflow-wrap:anywhere で折る。 */}
    <div data-market-card-name className={`w-full flex items-start justify-center text-center ${/[ァ-ヶー]{7,}/.test(item.name||'')?'text-[10px] max-[359px]:text-[9px] max-[359px]:tracking-[-0.05em]':/（/.test(item.name||'')?'text-[10px]':'text-[11px]'} font-black leading-tight ${comingSoon?'text-slate-400':'text-white'}`} style={{minHeight:'36px',textWrap:'wrap',wordBreak:'keep-all',overflowWrap:'anywhere'}}>{marketNameNodes(item.name)}</div>
    {noteSlot&&<div data-market-note className="w-full flex flex-col items-center justify-center text-center leading-tight" style={{height:'44px'}}>{note}</div>}
    {/* 詳細は「近日追加」の品でも出す(2026-09-28。近日公開予定の新モンスターの中身を先に見られるように) */}
    <div data-market-card-mid className="w-full flex items-center justify-center gap-1" style={{height:'22px'}}>{middle||detail?<>{middle}{!middle&&<MarketDetailChip label={`${item.name}の詳細を見る`} onClick={onDetail}/>}</>:null}</div>
    {/* 予告の品は買うボタンの代わりに札が出るので、値段は札の上に出す(どの売り場でも同じ) */}
    <div data-market-card-buy className="w-full flex items-center justify-center mt-auto pt-2">{comingSoon?<div className="flex w-full min-w-0 flex-col items-center gap-1 [container-type:inline-size]"><span data-market-coming-soon-price className="text-[10px] font-black text-slate-400 whitespace-nowrap">{item.giftOnly?'プレゼント':marketPriceText(item)}</span>{/* 札はカードの幅で折り返す(2026-10-20 窓口「条件を達成すると買えます」がカードの外へはみ出していた・幅の狭い3列のカード) */}<div data-market-coming-soon-label className="max-w-full text-center font-black leading-tight text-slate-400 bg-slate-800/60 px-1 py-1 rounded-xl" style={{wordBreak:'keep-all',overflowWrap:'anywhere',fontSize:marketLabelFitSize(comingSoonLabel)}}>{marketLabelNodes(comingSoonLabel)}</div></div>:owned?<div className="text-[10px] font-black text-emerald-400 bg-emerald-950/50 px-2 py-1 rounded-full whitespace-nowrap">所持済み</div>:<button onClick={onBuy} disabled={disabled||!canBuy} aria-label={`${item.name}${disabled?'（デバッグのため購入不可）':`を${priceLabel}で${usesHeroProof||usesHeroProofShard||usesBeatPoint||usesCardPoint?'交換':'購入'}`}`} className={`mh-button mh-button-primary text-[11px] font-black px-2 min-h-[44px] w-full max-w-full rounded-xl flex items-center justify-center gap-1 whitespace-nowrap ${disabled||!canBuy?'bg-slate-800 text-slate-500':usesCardPoint?'bg-orange-500 text-white active:scale-95':usesBeatPoint?'bg-violet-500 text-white active:scale-95':usesPsyche?'bg-fuchsia-600 text-white mh-market-buybtn psyche':'bg-amber-500 text-black mh-market-buybtn'}`}>{homeRefreshOn()&&marketPriceHasMark(item)?<MarketPrice item={item}/>:usesCardPoint?<><span aria-hidden="true">🃏</span><span>{item.cost.toLocaleString()}</span></>:usesBeatPoint?<><span aria-hidden="true">🎟️</span><span>{item.cost.toLocaleString()}</span></>:usesHeroProofShard?<><span aria-hidden="true">🎖️</span><span className="text-[10px]">証片 ×{item.cost.toLocaleString()}</span></>:usesHeroProof?<><span aria-hidden="true">🏅</span><span className="text-[10px]">勇者の証 ×{item.cost.toLocaleString()}</span></>:usesPsyche?<><span aria-hidden="true">🌈</span><span>{item.cost.toLocaleString()}</span></>:<>{usesGold?<Gem size={11} className="shrink-0"/>:<Coins size={11} className="shrink-0"/>}<span>{item.cost.toLocaleString()}</span></>}</button>}</div>
  </div>;
};

// ==== マーケットの共通部品(2026-09-28 ユーザー指示「ショップの作りを全部統一して / レイアウトやUI / 詳細とかそのへんのつくり」) ====
// 以前は売り場ごとに作りが違っていた。
//   ・ビートP交換所だけ2列・横長の独自カードで、絵も所持数も詳細も無かった
//   ・数を選ぶ窓が2つ(消耗品用とビートP用)あり、枠・ボタン・文言がそれぞれ違った
//   ・円盤石・アシスト・アイコン・勇者の証の交換は、押した瞬間に確認なしで買えていた
//   ・所持している通貨の帯が売り場ごとに手書きで、形が1行型と3列型の2種類あった
//   ・「とじる」「閉じる」が混ざっていた
// いまはどの売り場も、商品カード(MarketProductCard)・残高帯(MarketBalanceBar)・
// 窓の枠(MarketModal)・詳細(MarketItemDetail)・購入/交換の確認(MarketPurchaseSheet)の同じ部品で描く。
// 通貨ごとの呼び名・色は MARKET_CURRENCY_META の1か所で決める(have は残高の帯と確認の窓に出す持ち高の呼び名)。
// ★Tailwind は静的に書き出しているので、クラス名は必ず文字列のまま書く(組み立てない)。
const MARKET_CURRENCY_META = Object.freeze({
  diamond:        Object.freeze({ have:'所持ダイヤ', label:'ダイヤ',       emoji:'💎', verb:'購入', format:n=>`${n}ダイヤ`,         text:'text-cyan-200',    bar:'text-cyan-100 border-cyan-500/30 bg-cyan-950/30',          border:'border-amber-400/70',   button:'bg-amber-500 text-black',   max:'bg-amber-700', mark:'gem' }),
  breederPoint:   Object.freeze({ have:'所持ブリーダーP', label:'ブリーダーP', emoji:'🪙', verb:'購入', format:n=>`${n}ブリーダーP`,     text:'text-amber-200',   bar:'text-amber-100 border-amber-500/30 bg-amber-950/30',       border:'border-amber-400/70',   button:'bg-amber-500 text-black',   max:'bg-amber-700' }),
  psyche:         Object.freeze({ have:'虹のプシュケー', label:'虹のプシュケー', emoji:'🌈', verb:'交換', format:n=>`${n}プシュケー`,   text:'text-fuchsia-200', bar:'text-fuchsia-200 border-fuchsia-500/30 bg-fuchsia-950/30', border:'border-fuchsia-400/70', button:'bg-fuchsia-600 text-white', max:'bg-fuchsia-800', mark:'psyche' }),
  heroProofShard: Object.freeze({ have:'勇者の証片', label:'勇者の証片',   emoji:'🎖️', verb:'交換', format:n=>`勇者の証片${n}個`,   text:'text-amber-100',   bar:'text-amber-100 border-amber-400/30 bg-amber-950/30',       border:'border-amber-400/70',   button:'bg-amber-500 text-black',   max:'bg-amber-700', mark:'shard' }),
  heroProof:      Object.freeze({ have:'勇者の証', label:'勇者の証',     emoji:'🏅', verb:'交換', format:n=>`勇者の証${n}個`,     text:'text-amber-200',   bar:'text-amber-200 border-amber-400/30 bg-amber-950/30',       border:'border-amber-400/70',   button:'bg-amber-500 text-black',   max:'bg-amber-700', mark:'medal' }),
  beatPoint:      Object.freeze({ have:'所持ビートP', label:'ビートP',      emoji:'🎟️', verb:'交換', format:n=>`${n}ビートP`,        text:'text-violet-200',  bar:'text-violet-100 border-violet-500/30 bg-violet-950/30',    border:'border-violet-400/70',  button:'bg-violet-500 text-white',  max:'bg-violet-800', mark:'beat' }),
  // MFバトルカードのビートP(マーケットの「MFバトルカード」の売り場。いまはMFバトルカードのトップから入ったときだけ出す)
  // ★2026-10-26 にカードポイントをやめてビートPにした(社長)。中身はビートPと同じ財布なので、名前・印・色もビートPにそろえる
  cardPoint:      Object.freeze({ have:'所持ビートP', label:'ビートP',      emoji:'🎟️', verb:'交換', format:n=>`${n}ビートP`,        text:'text-violet-200',  bar:'text-violet-100 border-violet-500/30 bg-violet-950/30',    border:'border-violet-400/70',  button:'bg-violet-500 text-white',  max:'bg-violet-800', mark:'beat' }),
});
// 商品が何で買うものか。currency を書いた商品はそれ、無ければ種類で決める(アイコンはブリーダーP、ほかはダイヤ)
const marketCurrencyOf = (item) => MARKET_CURRENCY_META[item?.currency] ? item.currency
  : (item?.type==='disc'||item?.type==='assist'||item?.type==='item'||item?.type==='costume') ? 'diamond' : 'breederPoint';
const marketPriceText = (item) => MARKET_CURRENCY_META[marketCurrencyOf(item)].format(Math.max(0, Math.floor(Number(item?.cost)||0)).toLocaleString());

// ==== 助手がマーケットにいるときの得(2026-11-08 社長・2026-11-11 ナカヨシ10と分担) ====
// 助手が居場所「マーケット」にいるあいだ、その日のおすすめ品1つが1割引き(1日1回・1個まで・ランキングに効かない)。
// ・おすすめ品: ダイヤで買う「道具」のうち、買える物(100〜5,000ダイヤ・魂格再編の書は外す)から、その日(朝4時区切り)の日付で1つ。同じ日は同じ品
// ・割引き: 値段の9割(切り捨て・1ダイヤ未満にならない)。割引き中の品は1個だけ買える(まとめ買いの窓を出さない)
// ・1日1回の印: 新しい保存キー mh_assistant_market_perk_v1 に { day, used } を足すだけ(既存のキーは触らない)。買えたときだけ使用済みにする
// ・助手がマーケットにいるかは ASSISTANT_LIFE_LINKS 側(assistantLifeMarketWho)が決める。いなければ何も出さず、値段も変えない
const ASSISTANT_MARKET_PERK_KEY = 'mh_assistant_market_perk_v1';
const assistantMarketPerkCandidates = (items) => (Array.isArray(items) ? items : [])
  .filter(it => it && it.type === 'item' && it.shop !== false && it.available !== false && !it.giftOnly && !it.currency
    && it.usage !== 'soulRankRespec' && Number(it.cost) >= 100 && Number(it.cost) <= 5000)
  .sort((a, b) => (String(a.id) < String(b.id) ? -1 : 1));
const assistantMarketPerkHash = (text) => { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const assistantMarketPerkPick = (items, dayKey) => {
  const list = assistantMarketPerkCandidates(items);
  return list.length ? list[assistantMarketPerkHash(dayKey) % list.length] : null;
};
const assistantMarketPerkCost = (cost) => Math.max(1, Math.floor((Number(cost) || 0) * 0.9));
const normalizeAssistantMarketPerk = (v) => ({
  day: v && typeof v.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : '',
  used: !!v && v.used === true,
});
let assistantMarketPerkState = { loaded: false, day: '', used: false };
const assistantMarketPerkLoad = async () => {
  let saved = null;
  try { saved = await storeGet(ASSISTANT_MARKET_PERK_KEY, null, false); } catch { saved = null; }
  assistantMarketPerkState = { loaded: true, ...normalizeAssistantMarketPerk(saved) };
  return assistantMarketPerkState;
};
const assistantMarketPerkUsedToday = () => assistantMarketPerkState.day === jstDayKey4() && assistantMarketPerkState.used;
const assistantMarketPerkMarkUsed = async () => {
  const day = jstDayKey4();
  assistantMarketPerkState = { loaded: true, day, used: true };
  try { await storeSet(ASSISTANT_MARKET_PERK_KEY, { day, used: true }, false); } catch { /* 保存できなくてもこの会話の間は使用済み */ }
};
// 助手がいまマーケットにいて、今日のおすすめ品があるときだけ { itemId, itemName, discountedCost, used } を返す(無ければ null)。
// 保存の読み込みが済むまでは null(まだ「使ったか」が分からないので出さない)。助手ライフの帯が ASSISTANT_LIFE_LINKS.marketPerkToday 経由で呼ぶ
const assistantMarketPerkToday = () => {
  if (!(typeof assistantLifeMarketWho === 'function') || !assistantLifeMarketWho()) return null;
  const item = assistantMarketPerkPick(typeof BREEDER_MARKET_ITEMS !== 'undefined' ? BREEDER_MARKET_ITEMS : [], jstDayKey4());
  if (!item) return null;
  if (!assistantMarketPerkState.loaded) { void assistantMarketPerkLoad(); return null; }
  return { itemId: item.id, itemName: item.name, discountedCost: assistantMarketPerkCost(item.cost), used: assistantMarketPerkUsedToday() };
};

// 売り場の上に出す「いま持っている量」。1つでも3つでも同じ形のマスを並べる
// 1つだけのとき(アイテム交換所のほかの売り場)は、数とラベルを1行に並べて低くする(2026-10-26 ダメダシくん「ビートP交換所で品物が1段も見えない」)
// 2026-12-06 r1206-003 社長「中に入った画面はまだしょぼい表示なんだね」(写真: ダイヤショップ): 色つきの帯に所持を並べていたのを、
// 入口と同じ市場の絵の帯(縦 84〜120px)の下の端に木の札を1枚敷き、所持を1行で出す形にした。低い画面では絵を外して札だけ(index.html の .mhp-hero.band)。
// 検査・撮る道具の目印(data-market-balances・data-market-balance)はそのまま
const MarketBalanceBar = ({ balances }) => (
  <PlaceHero src={homeRefreshOn()?'images/home-refresh/scenes/market.webp':'images/home/market-scene.webp'} pos="50% 64%" className="band w-full max-w-md mx-auto" data-market-band>
    <div data-market-balances className="mhp-hero-plate wood">
      {balances.map(({ currency, value })=>{const meta=MARKET_CURRENCY_META[currency];return(
        <span key={currency} data-market-balance={currency}>
          <span>{balances.length===1?meta.have:meta.label.replace(/^虹の/,'')}</span>
          {homeRefreshOn()&&meta.mark?<GameMark id={meta.mark} size={18}/>:<span aria-hidden="true">{meta.emoji}</span>}
          <b>{Math.max(0, Math.floor(Number(value)||0)).toLocaleString()}</b>
        </span>
      );})}
    </div>
  </PlaceHero>
);
// 売り場の中に出す知らせ(失敗したとき・キャンペーン中など)。どの売り場も同じ場所・同じ形
// 文を言葉の切れ目で折る指定(JA_WRAP_STYLE)を付ける。jaWrap を通した文が「演奏のク/イック」と途中で折れていた(2026-10-27 横画面)
const MarketNotice = ({ tone='error', children, ...rest }) => (
  <div style={typeof JA_WRAP_STYLE!=='undefined'?JA_WRAP_STYLE:undefined} {...rest} className={`mb-2 shrink-0 rounded-xl border px-3 py-2 text-center text-[11px] font-black ${tone==='error'?'border-red-500/40 bg-red-950/30 text-red-300':'border-amber-300/30 bg-amber-500/10 text-amber-100'}`}>{children}</div>
);

// マーケットで開く窓の枠と閉じるボタン。中身は画面共通の ModalFrame / ModalCloseButton(41-screen-ui.jsx)。
// (2026-10-01 にマーケット以外の窓でも使えるよう共通部品へ移した。ここは呼び名を残すだけ)
// ★41 はこのファイルより後に読み込まれるので、定数の代入ではなく関数で包む(描くときに見つかればよい)
const MarketModal = (props) => <ModalFrame {...props}/>;
const MarketModalClose = (props) => <ModalCloseButton {...props}/>;
// 窓の頭。商品の絵と名前を真ん中にそろえて出す
const MarketModalHead = ({ item, accent='text-white' }) => (
  <div className="flex flex-col items-center gap-2">
    <MarketProductIcon item={item}/>
    <h3 className={`text-center text-lg font-black leading-tight ${accent}`}>{item.name}</h3>
  </div>
);

// アイテムの詳細。効果の説明・所持数・ねだん(何で買うかに合わせる)を出す。
// ビートP交換所の品は1回で受け取る数(grantText)も出す
const MarketItemDetail = ({ item, owned=0, grantText='', onClose }) => {
  const meta=MARKET_CURRENCY_META[marketCurrencyOf(item)];
  return <MarketModal label={`${item.name}の効果`} border={meta.border} onClose={onClose}>
    <MarketModalHead item={item} accent={meta.text}/>
    <MarketCostumePreview item={item}/>
    {item.desc&&<p className="mt-3 text-[12px] text-slate-200 leading-relaxed">{helpWrap(item.desc)}</p>}
    {item.groupMembers&&<div data-market-icon-group={item.groupId} className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3">
      <p className="text-[12px] font-black text-slate-200 leading-snug">{item.groupMembers.length}種類まとめて手に入ります。どれか1つでも持っていれば、全部持っていることになります。</p>
      <p className="mt-1 text-[10px] text-slate-400 leading-snug">プロフィールで、1つずつ選んで設定できます。</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {item.groupMembers.map(m=><div key={m.id} data-market-icon-group-member={m.id} className="flex flex-col items-center gap-1">
          <BreederIcon src={m.icon} id={m.id} alt={m.name} className="w-full aspect-square"/>
          <span className="w-full text-center text-[8px] font-black leading-tight text-slate-300" style={{overflowWrap:'anywhere'}}>{String(m.name||'').replace(/のアイコン$/,'')}</span>
        </div>)}
      </div>
    </div>}
      {item.giftHow&&<div data-market-frame-gift className="mt-3 rounded-2xl border border-amber-500/50 bg-amber-950/30 p-3 text-[12px] font-black">
        <div className="text-amber-300 leading-snug" style={JA_WRAP_STYLE}>{jaWrap(`手に入れ方：${item.giftHow}`)}</div>
        <div className="mt-1 text-[11px] text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('マーケットでは買えません。プレゼントで届きます')}</div>
      </div>}
      {item.frameCondition&&<div data-market-frame-condition className="mt-3 rounded-2xl border border-amber-500/50 bg-amber-950/30 p-3 text-[12px] font-black">
        <div className="text-amber-300 leading-snug">買える条件：{item.frameCondition.text}</div>
        <div className="mt-1 text-[11px] text-slate-300">{item.frameCondition.met?'条件を達成しています！':item.frameCondition.progress}</div>
      </div>}
    <div className="mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3 text-[12px] font-black">
      {!item.groupMembers&&<div className="flex justify-between"><span className="text-slate-400">所持数</span><span className="font-mono text-cyan-300">{Math.max(0, Math.floor(Number(owned)||0)).toLocaleString()}</span></div>}
      {grantText&&<div className="flex justify-between"><span className="text-slate-400">1回で受け取る数</span><span>{grantText}</span></div>}
      <div className="flex justify-between"><span className="text-slate-400">値段</span><span className={`font-mono ${meta.text}`}>{item.giftOnly?'プレゼント':marketPriceText(item)}</span></div>
    </div>
    <div className="mt-3"><MarketModalClose onClick={onClose}/></div>
  </MarketModal>;
};

// 購入・交換の確認。どの通貨で買う品も、この1枚を通してから買う。
// stackable(消耗品・ビートPの品)だけ数を選べる。円盤石・アシスト・アイコン・証の交換は1つずつ。
// grantAmount/grantUnit は「1回で何を受け取るか」(ビートP交換所)。無い品は出さない
// 円盤石を買って新しいモンスターを手に入れたときの「円盤石から再生」の演出(2026-10-01 ユーザー指示
// 「円盤石（モンスター）を買ったときに初回だけ円盤石から再生する演出がほしい」)。
// 円盤石は1体につき1回しか買えないので、そのモンスターを初めて手に入れたときにだけ出る。
//   買った円盤石の絵(キャラクター入り)が光りながら回る → 割れて光があふれる → 立ち絵が浮かぶ → 名前
// 見た目と動きは 70-bootstrap.jsx の .mh-disc-rebirth-*。動きはすべて CSS で、動き続けるものは後ろの光だけ。
// 途中で押すと最後の画面へ飛ぶ(done)。動きを減らす設定の端末は最初から最後の画面を出す(CSS 側)。
const DISC_REBIRTH_MS = 2600;
const DISC_REBIRTH_SPARKS = 12;
const DiscRebirthFx = ({ mon, discIcon, onClose }) => {
  // 新しい見た目(印は読み込みの時に1回だけ決まるので、途中でここの分かれ道は変わらない)では、神殿の再生と同じ祭壇の演出(43-rite-fx.jsx・ギシキくん)。
  //   その部品がまだ入っていない間は、円盤石が割れる「特別」(44-reward-fx.jsx)を出す
  if (mon && typeof rewardFxOn === 'function' && rewardFxOn()) {
    const note = '新しいモンスターが仲間になりました。M/B管理の編成に入れると、バトルで使えます。';
    return typeof RefreshDiscRite === 'function'
      ? rewardFxPortal(<div data-disc-rebirth={mon.id}><RefreshDiscRite masu={{ id: mon.id, name: mon.name }} base={mon} born={{ note, label: '閉じる' }} onClose={onClose}/></div>)
      : <RewardFxSpecial data-disc-rebirth={mon.id} small="円盤石から再生" big={mon.name} face={discIcon} label={`${mon.name}が円盤石から生まれました`} art={<DyedMonsterImage baseId={mon.id} src={mon.imgUrl} alt={mon.name} masuColors={[]} className="object-contain"/>} note={note} button="閉じる" onClose={onClose}/>;
  }
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { const timer = setTimeout(() => setDone(true), DISC_REBIRTH_MS); return () => clearTimeout(timer); }, []);
  if (!mon) return null;
  return (
    <div data-disc-rebirth={mon.id} className={`mh-disc-rebirth${done ? ' is-done' : ''}`} role="dialog" aria-modal="true" aria-label={`${mon.name}が円盤石から生まれました`}
      onClick={() => { if (!done) setDone(true); }}>
      <span aria-hidden="true" className="mh-disc-rebirth-rays"/>
      <span aria-hidden="true" className="mh-disc-rebirth-flash"/>
      {discIcon && <img aria-hidden="true" src={discIcon} alt="" className="mh-disc-rebirth-disc"/>}
      <span aria-hidden="true" className="mh-disc-rebirth-sparks">
        {Array.from({ length: DISC_REBIRTH_SPARKS }).map((_, i) => <i key={i} style={{'--a': `${(360 / DISC_REBIRTH_SPARKS) * i}deg`, '--d': `${(i % 3) * 60}ms`}}/>)}
      </span>
      <div className="mh-disc-rebirth-body">
        <span className="mh-disc-rebirth-plate">円盤石から再生</span>
        <div className="mh-disc-rebirth-art">{mon.imgUrl ? <img src={mon.imgUrl} style={monsterArtStyle(mon.imgUrl)} alt={mon.name}/> : <span className="text-7xl">{mon.emoji}</span>}</div>
        <h3 className="mh-disc-rebirth-name">{mon.name}<span>が生まれた！</span></h3>
        <p className="mh-disc-rebirth-note">新しいモンスターが仲間になりました。M/B管理の編成に入れると、バトルで使えます。</p>
        <div className="mh-disc-rebirth-close" onClick={e => e.stopPropagation()}><ModalCloseButton onClick={onClose}/></div>
      </div>
    </div>
  );
};

const MarketPurchaseSheet = ({ item, balance, stackable=false, countUnit='個', grantAmount=0, grantUnit='', maxCount=Infinity, quantity=1, onQuantity, pending=false, error='', onConfirm, onCancel }) => {
  const meta=MARKET_CURRENCY_META[marketCurrencyOf(item)];
  const unitCost=Math.max(0, Math.floor(Number(item.cost)||0));
  const safeBalance=Math.max(0, Math.floor(Number(balance)||0));
  const affordable=unitCost>0?Math.floor(safeBalance/unitCost):0;
  // maxCount … 持てる数の上限までの残り(渡さなければ上限なし)。上限を超えて選べると、選んだ数と買えた数が食い違う
  const maxQuantity=stackable?Math.min(affordable, Math.max(0, maxCount)):Math.min(1, affordable);
  const count=stackable?Math.min(Math.max(1, Math.floor(Number(quantity)||1)), Math.max(1, maxQuantity)):1;
  const canConfirm=maxQuantity>0&&!pending;
  const countGuard=useCountGuard();
  // 見積もりに出す数。欄が空・0 のあいだは0個として出す(1個ぶんの合計を見せない。社長 r1226-028)
  const quoted=stackable&&countGuard.short?0:count;
  const total=unitCost*quoted;
  return <MarketModal label={`${item.name}の${meta.verb}`} border={meta.border} onClose={pending?null:onCancel}>
    <MarketModalHead item={item} accent={meta.text}/>
    <MarketCostumePreview item={item}/>
    <div className="mt-3 rounded-2xl bg-slate-900 p-3 text-center"><span className="block text-[10px] font-bold text-slate-400">{meta.have}</span><strong className={`mt-1 block text-xl font-black font-mono ${meta.text}`}>{homeRefreshOn()&&meta.mark?<GameMark id={meta.mark} size={20} className="inline align-[-3px]"/>:meta.emoji} {safeBalance.toLocaleString()}</strong></div>
    {stackable&&<>
      <div data-market-count-label className={`mt-3 text-center text-[11px] font-black ${countGuard.note?'text-red-300':'text-slate-300'}`} role={countGuard.note?'alert':undefined}>{countGuard.note?`1${countUnit}以上を入れてください`:`${meta.verb}する数`}</div>
      <QuantityStepper value={count} max={maxQuantity} unit={countUnit} maxClass={meta.max} onShort={countGuard.onShort} onChange={(next)=>onQuantity&&onQuantity(next)}/>
    </>}
    <div className="mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3 text-[12px] font-black">
      {stackable&&<div data-market-order className="flex justify-between gap-2"><span className="shrink-0 text-slate-400">数と単価</span><span className="text-right">{quoted.toLocaleString()}{countUnit} × {meta.format(unitCost.toLocaleString())}</span></div>}
      {grantAmount>0&&<div className="flex justify-between"><span className="text-slate-400">受け取り</span><span>{(grantAmount*quoted).toLocaleString()}{grantUnit}</span></div>}
      <div className="flex justify-between text-base"><span className="text-slate-300">合計</span><span className={meta.text}>{meta.format(total.toLocaleString())}</span></div>
      <div className="flex justify-between"><span className="text-slate-400">{meta.verb}後</span><span className={meta.text}>残り{meta.format(Math.max(0, safeBalance-total).toLocaleString())}</span></div>
    </div>
    {maxQuantity<=0&&<p className="mt-2 text-center text-[12px] font-black text-red-300">{meta.label}が足りません</p>}
    {error&&<p className="mt-2 text-center text-[11px] font-black text-red-300">{error}</p>}
    <div className="mt-3 grid grid-cols-1 gap-2">
      <button type="button" disabled={!canConfirm} {...countGuard.press} onClick={countGuard.guard(()=>onConfirm&&onConfirm(count))} className={`mh-button mh-button-primary min-h-[52px] rounded-2xl font-black active:scale-[.98] disabled:bg-slate-800 disabled:text-slate-500 ${meta.button}`}>{meta.verb}する</button>
      <MarketModalClose onClick={onCancel} label="キャンセル" disabled={pending}/>
    </div>
  </MarketModal>;
};

// 表示を待たせず、ブラウザキャッシュ(と急ぎの絵のデコード)だけを少しずつ先へ進める画像キュー。
// URLそのものをキーにして、Reactの再描画や複数の優先グループに同じ画像が含まれても1回だけ取得する。
// 2026-12-05 r1205-010(社長「画面切り替わり後の画像系の表示が遅い」): 裏の先読みが回線を取り合い、
//   開いた画面の絵が順番待ちになっていた(docs/progress/image-load-delay-2026-12-05)。
//   急ぎ(urgent・タイトル中の HOME の絵)は今までどおり2枚ずつ。それ以外は1枚ずつにし、
//   画面に見えている絵がまだ読み込み中のあいだは待つ(その画面の絵を先に出す)。待つのは続けて最大8秒まで。
//   先読みの1枚を取っている途中で画面の絵が読み込みを始めたら、その1枚は取り消して後回しにする
// 通常服のあつの顔と同一のアイコン。取得に成功したものだけ、画像を保持せずURLで覚える。
const preloadedAtsuFaces = new Map();
const imagePreloadQueue = (() => {
  const queued = new Set();
  const urgentPending = [];
  const pending = [];
  let active = 0;
  let scheduled = false;
  let yieldingSince = 0;
  let gaveUp = false; // 8秒待っても画面の絵が読み終わらないとき。読み終わるまで取り消しをしない(取り消しの繰り返しを防ぐ)
  const MAX_CONCURRENT = 2;
  const LOW_CONCURRENT = 1;
  const YIELD_RETRY_MS = 300;
  const YIELD_MAX_MS = 8000;
  const scheduleIdle = (callback) => {
    if (typeof window.requestIdleCallback === 'function') return window.requestIdleCallback(callback, { timeout: 500 });
    return window.setTimeout(() => callback({ didTimeout:true, timeRemaining:()=>0 }), 32);
  };
  // 画面に見えている <img> で、まだ読み終わっていない物があるか
  const screenImagesLoading = () => {
    try {
      const h = window.innerHeight || 0, w = window.innerWidth || 0;
      for (const im of document.images) {
        if (im.complete) continue;
        const r = im.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < h && r.left < w) return true;
      }
    } catch (e) {}
    return false;
  };
  const start = (url, low = false) => {
    active += 1;
    const image = new Image();
    let settled = false;
    let watch = 0;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (watch) window.clearInterval(watch);
      image.onload = null;
      image.onerror = null;
      active -= 1;
      requestRun();
    };
    // 裏の先読み(1枚ずつの側)を取っている途中で、画面に見えている絵が読み込みを始めたら、取るのをやめて列の先頭へ戻す
    //   (画面を切り替えた直後に、先読みの1枚が回線を使い切らないように)
    if (low) watch = window.setInterval(() => {
      if (settled || gaveUp || !screenImagesLoading()) return;
      try { image.src = ''; } catch (e) {}
      pending.unshift(url);
      finish();
    }, 150);
    // ★解く(decode)のは急ぎ(次に開く HOME の絵)だけ。裏の先読みは取るだけにして、画面に出すときに解く(2026-12-06 r1206-023 追記1)。
    //   以前は全部を解いて画像のキャッシュに置いていたので、画面に出ないモンスターの絵まで持ち、HOME の時点で 160MB を超えていた
    //   (docs/progress/memory-breakdown-2026-12-06)。取った絵は通信のキャッシュにあるので、出すときは回線を待たない
    image.onload = () => {
      if (image.naturalWidth > 0 && url.includes('/atsu_') && typeof ATSU_EXPRESSION_ICONS !== 'undefined') {
        for (const key of Object.keys(ATSU_EXPRESSION_ICONS)) {
          if (url === ATSU_EXPRESSION_ICONS[key]) preloadedAtsuFaces.set(key, url);
        }
      }
      if (!low && typeof image.decode === 'function') image.decode().catch(()=>{}).then(finish);
      else finish();
    };
    image.onerror = finish;
    image.src = url;
    if (image.complete) image.onload();
  };
  const run = () => {
    scheduled = false;
    while (active < MAX_CONCURRENT && urgentPending.length) start(urgentPending.shift());
    if (urgentPending.length || !pending.length || active >= LOW_CONCURRENT) return;
    const loading = screenImagesLoading();
    if (!loading) gaveUp = false;
    if (loading && !gaveUp) {
      const now = Date.now();
      if (!yieldingSince) yieldingSince = now;
      if (now - yieldingSince < YIELD_MAX_MS) {
        scheduled = true;
        window.setTimeout(() => { scheduled = false; requestRun(); }, YIELD_RETRY_MS);
        return;
      }
      gaveUp = true;
    }
    yieldingSince = 0;
    start(pending.shift(), true);
  };
  const requestRun = () => {
    if (scheduled) return;
    if (!urgentPending.length && (!pending.length || active >= LOW_CONCURRENT)) return;
    if (urgentPending.length && active >= MAX_CONCURRENT) return;
    scheduled = true;
    scheduleIdle(run);
  };
  return {
    add(urls, { urgent=false }={}) {
      const additions = [];
      (Array.isArray(urls) ? urls : [urls]).forEach(url => {
        if (typeof url !== 'string' || !url || queued.has(url)) return;
        queued.add(url);
        additions.push(url);
      });
      if (urgent) urgentPending.push(...additions);
      else pending.push(...additions);
      requestRun();
    },
  };
})();

// ★画面に出た絵を JS で握っておく(2026-12-10 r1210-002 テスターさんの Android で、グランドスラム・レイド・ビートの途中に落ちる)。
//   画面を閉じると、その絵の読み込み(ブラウザの中の資源)が捨てられ、次に同じ絵を出すときは別の絵として読み直され、
//   新しい番号で解き直される(ほどいた絵の置き場に、前の番号の分が残ったまま増える)。グランドスラムを続けると
//   1戦ごとに約50MB ずつ増え、HOME へ戻っても減らなかった(docs/progress/android-crash-2026-12-10)。
//   同じ URL の Image を握っておけば資源が捨てられず、次に出すときも同じ絵として前の解いた物を使う(見た目は変わらない)。
//   握るのは URL ごとに1つ・新しく出た順に IMAGE_KEEP_MAX まで(古い物から手放す)。data: と blob: は握らない
const IMAGE_KEEP_MAX = 300;
const imageKeepAlive = (() => {
  const held = new Map(); // URL → Image(古い順)
  const keep = (url, crossOrigin) => {
    if (!url || typeof url !== 'string' || url.startsWith('data:') || url.startsWith('blob:')) return;
    const had = held.get(url);
    if (had) { held.delete(url); held.set(url, had); return; }
    try {
      const im = new Image();
      if (crossOrigin != null) im.crossOrigin = crossOrigin; // 画面の絵と同じ取り方にしないと、別の資源になる
      im.src = url;
      held.set(url, im);
    } catch (e) { return; }
    while (held.size > IMAGE_KEEP_MAX) held.delete(held.keys().next().value);
  };
  // 手放せる持ち物の数え(10-core.jsx の MEM_HELD・数えるだけ)。握っている絵の元の大きさ×4(解いた絵の目安)
  const heldBytes = () => { let n = 0; for (const im of held.values()) n += (im.naturalWidth || 0) * (im.naturalHeight || 0) * 4; return n; };
  try { MEM_HELD.add('握る絵', heldBytes); } catch (e) {}
  // loading="lazy" でまだ読んでいない絵は握らない(握ると画面の外の絵まで先に読んでしまう)。読み終わりの load で握る(2026-12-12)
  const fromImg = (im) => { if (im.loading === 'lazy' && !im.complete) return; keep(im.currentSrc || im.src, im.getAttribute('crossorigin')); };
  const URL_IN_STYLE = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
  const fromStyle = (el) => {
    const st = el.getAttribute('style');
    if (!st || st.indexOf('url(') < 0) return;
    for (const m of st.matchAll(URL_IN_STYLE)) { try { keep(new URL(m[1], document.baseURI).href, null); } catch (e) { /* 読めない URL は握らない */ } }
  };
  const scan = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'IMG') fromImg(node); else fromStyle(node);
    if (!node.firstElementChild) return;
    node.querySelectorAll('img').forEach(fromImg);
    node.querySelectorAll('[style*="url("]').forEach(fromStyle);
  };
  const start = () => {
    try {
      const target = document.body || document.documentElement;
      if (!target) return;
      // 足された部品と <img> の src の付け替えだけを見る(style の書き換えは見ない。演出で何度も変わるので重い)
      new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === 'attributes') { if (m.target.tagName === 'IMG') fromImg(m.target); }
          else m.addedNodes.forEach(scan);
        }
      }).observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });
      scan(target);
      // <img> は読み終わるまで currentSrc が空のことがあるので、読み終わりも拾う(load は泡立たないので capture で)
      target.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'IMG') fromImg(e.target); }, true);
    } catch (e) { /* 見張れなくても遊べる */ }
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof MutationObserver === 'function' && typeof Image !== 'undefined') {
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
  }
  // もう出さない絵を手放す(起動の画面の飾りなど・70-bootstrap.jsx)。また画面に出れば、そのときにまた握る
  const release = (urls) => { (urls || []).forEach((u) => { try { held.delete(new URL(u, document.baseURI).href); } catch (e) { /* 読めない URL は無視 */ } }); };
  // iPhone・iPad だけ: モンヒロビートの画面へ入ったら、いま画面に出ている絵だけを残して手放す(2026-12-24 社長の iPhone でビートがすぐ落ちる)。
  //   ほかの画面を渡り歩くと100MB 以上になることがある。手放した絵は、また画面に出た時に読み直して握る。
  //   ★ほかの端末では手放さない(Chromium では、手放した絵を出し直すと広げた絵の置き場がかえって増える。台帳 r1210-002 追記11)
  const appleMobile = (() => { try { const ua = String(navigator.userAgent || ''); return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1); } catch (e) { return false; } })();
  let inBeat = false; // ビートの中で画面を替えるたびには手放さない(ジャケットの読み直しを増やさないため)。入った時と、演奏の画面へ移った時だけ
  if (appleMobile) { try { MEM_HELD.add('握る絵', heldBytes, { on: '*', release: (screen) => { const beat = /^RHYTHM/.test(screen), first = beat && !inBeat; inBeat = beat; if (first || screen === 'RHYTHM_PLAY') { held.clear(); scan(document.body); } } }); } catch (e) { /* 手放せなくても遊べる */ } }
  return { size: () => held.size, release };
})();

// 初回チュートリアルを見たかどうか。既存の保存キーには触らず、新しいキーへ分けて持つ
const TUTORIAL_SEEN_KEY = 'mh_tutorial_seen_v1';
// バトルの練習を完了した状態と、初回案内を一度表示した状態は別々に保存する。
// 未定義の既存セーブはどちらも false として扱うため、後方互換性を保てる。
const BATTLE_TUTORIAL_SEEN_KEY = 'mh_battle_tutorial_seen_v1';
const BATTLE_TUTORIAL_GUIDE_SHOWN_KEY = 'mh_battle_tutorial_guide_shown_v1';
// れんしゅうを「はじめの1戦」と「つづき」に分けた(2026-11-11)。新しいキーを足すだけ(上の2つの意味は変えない)
//   mh_battle_tutorial_first_v1 { done(はじめの1戦を最後まで), at, hints:{ system, mode, difficulty }(入口3画面の一言を出した) }
//   mh_battle_tutorial_more_v1  { offered(つづきに誘った), done(つづきを最後まで), declined(誘いを断った) }
const BATTLE_TUTORIAL_FIRST_KEY = 'mh_battle_tutorial_first_v1';
const BATTLE_TUTORIAL_MORE_KEY = 'mh_battle_tutorial_more_v1';
const normalizeBattleTutorialFirst = (v) => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const h = r.hints && typeof r.hints === 'object' && !Array.isArray(r.hints) ? r.hints : {};
  return { done: r.done === true, at: Number.isFinite(Number(r.at)) ? Number(r.at) : 0, hints: { system: h.system === true, mode: h.mode === true, difficulty: h.difficulty === true } };
};
const normalizeBattleTutorialMore = (v) => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return { offered: r.offered === true, done: r.done === true, declined: r.declined === true };
};
// モンビー(モンヒロビート)のチュートリアルを見たかどうか。既存のキーには触らず新しく足す。
// 値が無い既存セーブは「まだ見ていない」として扱うので、後方互換のまま初回案内が出る。
const RHYTHM_TUTORIAL_SEEN_KEY = 'mh_rhythm_tutorial_seen_v1';
// マスモンが少ないプレイヤー向けの日次案内。端末の暦日を値として保存し、
// 既存セーブにキーが無い場合は未表示として安全に扱う。
const DAILY_MASU_ADVICE_KEY = 'mh_daily_masu_advice_date_v1';
const UPDATE_NOTICE_SEEN_KEY = 'mh_seen_update_notices_v1';
// 案内の「行き先」。更新の案内と解放の案内が同じ言葉(market / battle …)を使えるよう、
// 対応表はここ1か所だけに置く
// 「新しく増えたよ」の更新の案内と、「あなたはもう遊べるよ」の解放の案内は、
// 公開した日にどちらも条件を満たすことがある。同じ内容を2回続けて出さないよう、
// 更新の案内を読み終えた時点で解放条件を満たしていれば、解放の案内は読んだことにする。
// (公開したあとに条件を満たした人へは、これまでどおり解放の案内が出る)
const UPDATE_NOTICE_COVERS_UNLOCK = Object.freeze({ update_notice_species_challenge_v1:'unlock_species_challenge_v1' });
const NOTICE_DESTINATIONS = { market:'BREEDER_MARKET', battle:'BATTLE_MODE_SELECT', training:'TRAINING_INFO', FRIENDS_SHOW:'FRIENDS' }; // FRIENDS_SHOW=フレンドの「追加」にある「いまの状態をフレンドに見せる」まで開く(60-app.jsx の finishUpdateGuide)
const noticeDestinationState = (destination) => NOTICE_DESTINATIONS[destination]
  || (typeof destination === 'string' && /^[A-Z][A-Z0-9_]*$/.test(destination) ? destination : null);
const UPDATE_NOTICE_LOGIN_LIMIT = 3;
const normalizeSeenUpdateNoticeIds = value => [...new Set((Array.isArray(value) ? value : [])
  .filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))];
// ★期間で出し入れする告知(notifyFrom / notifyUntil)は、見るたびに数え直す。
//   notice.enabled は読み込んだときの1回きりの答えなので、開きっぱなしの端末では
//   開始時刻をまたいでも false のままになり、イベントの告知が永久に出なかった
//   (2026-09-11・ユーザー指摘「やってる最中の人が見れてないらしい」)。
//   期間を書いていない告知は今までどおり enabled をそのまま見る。
const updateNoticeOpenNow = (notice, nowMs) => {
  if (!notice) return false;
  if (notice.notifyFrom == null && notice.notifyUntil == null) return notice.enabled === true;
  return (typeof assistantNoticeWithinPeriod === 'function')
    ? assistantNoticeWithinPeriod(notice, Number.isFinite(nowMs) ? nowMs : Date.now())
    : notice.enabled === true;
};
// onlyWhen='friendShow' の告知は、起動の束にも、はじめての人の「もう見た」の一覧にも入れない。フレンドがいて「見せる」が入の人に、60-app.jsx が1回だけ出す
const availableUpdateNotices = ({ debug=false, nowMs=null, onlyWhen=null }={}) =>
  (((typeof ASSISTANT_UPDATE_NOTICES !== 'undefined' && ASSISTANT_UPDATE_NOTICES) || [])
    .filter(notice => notice && updateNoticeOpenNow(notice, nowMs) && typeof notice.id === 'string'
      && !HIDDEN_UPDATE_NOTICE_IDS.has(notice.id) && (notice.onlyWhen || null) === onlyWhen
      && (debug ? notice.debugOnly === true : notice.debugOnly !== true)));
// ★実装予告(supersededBy を持つ告知)は、本物の告知が出せる状態(notices に入っている)なら出さない。
//   もう出ているものの「近日実装」を読まされないため(2026-10-10・ユーザー指示)。
//   出さない予告は既読の列へ足すだけ(保存キーの意味は変えない)。更新履歴には残る
const planUpdateNoticesForLogin = (notices, seenIds) => {
  const seen = normalizeSeenUpdateNoticeIds(seenIds);
  const all = Array.isArray(notices) ? notices : [];
  const openIds = new Set(all.map(notice => notice && notice.id));
  const isSuperseded = notice => !!notice && typeof notice.supersededBy === 'string' && openIds.has(notice.supersededBy);
  const unseenAll = all.filter(notice => !seen.includes(notice.id));
  const superseded = unseenAll.filter(isSuperseded);
  const unseen = unseenAll.filter(notice => !isSuperseded(notice));
  return {
    queue: unseen.slice(0, UPDATE_NOTICE_LOGIN_LIMIT),
    seen: normalizeSeenUpdateNoticeIds([...seen, ...superseded.map(notice => notice.id), ...unseen.slice(UPDATE_NOTICE_LOGIN_LIMIT).map(notice => notice.id)]),
  };
};
const localCalendarDate = (now = new Date()) => {
  const d = now instanceof Date ? now : new Date(now);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
};

// 画面へ出す曲名。副題(subtitle)まで入れて1つの名前にする。
// displayName だけを出していたため、曲えらびもプレイ中も副題が落ちていた
// (「Stay With Me」「綺季一閃」だけが出て ～Locked Fate～ ～花雪に舞う詠姫～ が消えていた)。
// ヘルプの曲一覧は前から副題まで出していたので、画面とヘルプで名前が食い違っていた
const rhythmSongFullName = song => (song && song.subtitle)
  ? `${song.displayName} ${song.subtitle}`
  : (song ? song.displayName : '');
// マスモンの能力は主血統で決まる(§4.5)。画面とヘルプで使う「効果の一文」を実データから作る。
// ここへ効果を手で書き写すと、値を変えたときに文章だけ古いまま残る。
// ヘルプの表(helpDataRows の rhythmMonsterAbilities)より前に置く。
// あとに置くと、ヘルプを開いた瞬間に「初期化前の変数を参照した」で真っ白になる
// (2026-09-05・rhythmSongFullName で同じことをやってしまった)。
const rhythmAbilityEffectText=ability=>{
  if(!ability)return '';
  if(ability.id==='GENKI')return `取るとライフが +${ability.lifeGain}`;
  if(ability.id==='MUTEKI')return `${Math.round(ability.durationMs/1000)}秒のあいだライフが減らない`;
  if(ability.id==='GAMAN')return `${Math.round(ability.durationMs/1000)}秒のあいだライフの減りが${Math.round((1-ability.reduceRate)*100)}%小さくなる`;
  if(ability.id==='HISSHI')return `${Math.round(ability.durationMs/1000)}秒のあいだ、GREAT・EXCELLENTの判定がMARVELOUSになる`;
  if(ability.id==='ITAZURA')return `${Math.round(ability.durationMs/1000)}秒のあいだ、BAD・MISSでもライフが減らず、コンボも切れない`;
  if(ability.id==='KONJO')return `倒れたときに1度だけライフ${ability.reviveLife}で復活（持っているときにもう1度取るとライフ +${ability.stockLifeGain}）`;
  return '';
};
const helpDataRows = (id) => {
  // 曲一覧と難易度の幅には譜面の有無だけが必要。旧データでは元の判定を使う。
  const hasNotes = chart => typeof rhythmChartHasNotes === 'function'
    ? rhythmChartHasNotes(chart) : !!(chart && chart.notes && chart.notes.length > 0);
  const marketItems = (typeof BREEDER_MARKET_ITEMS !== 'undefined' && BREEDER_MARKET_ITEMS) || [];
  const skipIds = new Set(Object.values(SKIP_TICKETS));
  // ダイヤでは売らない物のうち、いまビートP交換所に並んでいる物の値段(売り場と同じ品の表・同じ公開の印で決める)
  const beatShopCost = itemId => {
    const offer = ((typeof RHYTHM_EVENT_POINT_SHOP_OFFERS !== 'undefined' && RHYTHM_EVENT_POINT_SHOP_OFFERS) || [])
      .find(o => o.itemId === itemId && o.available !== false && (!o.releaseFlag || (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS[o.releaseFlag] === true)));
    return offer ? `ビートP交換所 ${offer.cost.toLocaleString()}P${offer.grantAmount > 1 ? `(${offer.grantAmount}${offer.unit})` : ''}` : '';
  };
  switch (id) {
    case 'difficulties':
      return Object.values(DIFFICULTY_SETTINGS).map(s => [s.label, `敵×${s.power} ／ スコア×${s.score} ／ ダイヤ×${s.gold}`]);
    // タクティクスバトルの敵の技(2026-09-21)。種別と倍率と受け方を実データから作る。
    // ★技の名前は敵ごとに違う(10体×8技)ので、ここに出すのは**種別**。
    //   倍率を調整したときにヘルプが古いままにならないよう、行を書き写さない
    // ★2列目は短くする。長い説明(condition)をそのまま入れると画面で省略され、
    //   「表のとおりに描けているか」を見る help-render-check が落ちる
    case 'tacticsEnemyActions':
      return (typeof TACTICS_ACTION_DEFINITIONS !== 'undefined' ? TACTICS_ACTION_DEFINITIONS : [])
        .filter(action => action.type !== 'WAIT' && action.type !== 'MOVE')
        .map(action => [action.category,
          action.multiplier > 0
            ? `威力 ×${action.multiplier}${action.hits > 1 ? `（${action.hits}ヒット）` : ''}`
            : 'ダメージなし']);
    // タクティクスのEXスキル(2026-09-23)。持っている子・名前・回数・カードとの併用・効果時間を定義から作る。
    // ★EXを足したときにヘルプが古いままにならないよう、行を書き写さない。2列目は短く(help-render-check)
    case 'tacticsExSkills':
      // ★公開前の子(下書き)のEXは出さない。遊べる子(ALL_PLAYER_MONSTERS)のEXだけを並べる。
      //   勇者でないときに別のEXになる子(supportKey。2026-10-27 オリヒメの焦がれ待つ天ノ河)は、その行も「共モンのとき」として続けて並べる
      return Object.keys((typeof TACTICS_EX_SKILLS !== 'undefined' && TACTICS_EX_SKILLS) || {})
        .filter(monId => typeof ALL_PLAYER_MONSTERS === 'undefined' || !!ALL_PLAYER_MONSTERS[monId]).flatMap(monId => {
        const def = tacticsExDefOf(monId);
        const monName = ((typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[monId]) || {}).name || monId;
        const rowOf = (d, role) => {
          const duration = d.duration === 'turns' ? `${d.turns}ターン` : ({ turn:'そのターン', wave:'そのWAVE', style:'選び直すまで' }[d.duration] || '');
          return [`${monName}「${d.name}」${role}`,
            `${d.unlimited ? '無制限' : `${d.usesPerWave ? '1WAVEに' : '1ラン'}${d.maxUses}回`} ／ ${d.withCards ? 'カードと併用可' : 'そのモンスターはカード不可'} ／ ${duration}`];
        };
        const support = def.supportKey && TACTICS_EX_SKILLS[def.supportKey] ? tacticsExDefOf(def.supportKey) : null;
        return support ? [rowOf(def, '(勇者のとき)'), rowOf(support, '(供モンのとき)')] : [rowOf(def, '')];
      });
    // タクティクスの狙われやすさ(🔥・ヘイト)の仕組みの数字(2026-10-22 社長「こういう質問とかにもおしゃべりで答えられたらいいね」→「ヘルプに目安の表を足す」)。
    // ★数字は TACTICS_HATE・MONSTER_TYPES・TACTICS_TARGET_LOW_HP_BIAS から作り、目安の確率はゲームの狙いの関数(tacticsTargetWeights)で計算する。
    //   書き写さないので、ヘイトを調整してもヘルプが古いままにならない。敵の数字は出さない。2列目は短く(help-render-check)
    case 'newyearBuffs':
      // お正月のおみくじ(17-newyear-omikuji-core.jsx の表)。良い順に
      return [...NEWYEAR_FORTUNES].reverse().map(f => [f.name, `モンヒロビート ${f.beat}倍 / カードとバトル ${f.card}倍 / 仲良し度と友情 ${f.bond}倍 / ミッションの回数 約${f.cut}%減・ごほうび ${f.prize / 100}倍`]);
    // クリスマスイベントの期間中のボーナス(82-card-event-bonus.jsx の xmasEventBonusHelpRows。おしゃべりの知識も同じ行を使う)
    case 'xmasEventBonuses':
      return typeof xmasEventBonusHelpRows === 'function' ? xmasEventBonusHelpRows() : [];
    case 'tacticsHateGains':
    case 'tacticsHateTypes':
    case 'tacticsHateOdds':
      return typeof tacticsHateHelpRows === 'function' ? tacticsHateHelpRows(id) : [];
    // イベント・レイドボス「ジャック」の段階(2026-10-04)。名前・ライフ・技の本数は 35-raid-jack.jsx の定義から作る。
    // ★ライフや倍率を調整したときにヘルプが古いままにならないよう、行を書き写さない。2列目は短く(help-render-check)
    case 'raidJackTiersA':
      return (typeof RAID_JACK_A_TIERS !== 'undefined' ? RAID_JACK_A_TIERS : []).map(t => [t.name, `ライフ ${t.hp.toLocaleString()} ／ 技${t.actionCount}本`]);
    case 'raidJackTiersB':
      return (typeof RAID_JACK_B_TIERS !== 'undefined' ? RAID_JACK_B_TIERS : []).map(t => [t.name, `ライフ ${t.hp.toLocaleString()} ／ 技${t.actionCount}本`]);
    // プロモードのランぶんに入るクイック周回数(2026-09-21)。
    // 難易度ごとの重さ(power)と同じ式から作るので、難易度を調整したときも自動で追随する
    // (ヘルプへ9行書き写すと、必ずどこかが古いままになる)
    // (2026-11-10 社長の表に変えた。19-difficulties-and-rules.jsx の proQuickLoopsFor から作る。極限はタクティクスのプロで遊べるぶん)
    case 'proQuickLoops': {
      const row = (label, id, ex = null) => [label, `10WAVE完走 ${proQuickLoopsFor(10, id, ex).toLocaleString()}周 ／ 5WAVEクリア ${proQuickLoopsFor(5, id, ex).toLocaleString()}周`];
      return [
        ...Object.entries(DIFFICULTY_SETTINGS).map(([id, s]) => row(s.label, id)),
        ...EXTREME_DIFFICULTIES.map(s => row(s.label, 'Normal', s.id)),
      ];
    }
    // MFバトルカードの1戦でもらえるビートP(2026-10-26 にカードポイントをやめてビートPにした)。強さごとの勝ち・負けとマルチ対戦を 82-card-battle-core.jsx の数から作る
    // (数を調整したときにヘルプが古いままにならないよう、行を書き写さない。2列目は短く・help-render-check)
    case 'cardBeatPointRewards': {
      if (typeof CARD_AI_LEVELS === 'undefined' || typeof CARD_LEVEL_ORDER === 'undefined') return [];
      const label = (lv) => (typeof CARD_LEVEL_LABEL !== 'undefined' && CARD_LEVEL_LABEL[lv]) || lv.toUpperCase();
      // 負けは勝ちの 3/4(82 の cardLosePoint。2026-10-26)
      const lose = (lv) => (typeof cardLosePoint === 'function' ? cardLosePoint(CARD_AI_LEVELS[lv]) : 0);
      const rows = CARD_LEVEL_ORDER.map(lv => [`フリー対戦 ${label(lv)}`, `勝ち ${CARD_AI_LEVELS[lv].point} ／ 負け ${lose(lv)}`]);
      if (typeof CARD_PVP_REWARD !== 'undefined') { const x = CARD_PVP_REWARD.x || 1; rows.push(['マルチ対戦', `勝ち ${CARD_PVP_REWARD.win.point * x} ／ 負け ${CARD_PVP_REWARD.lose.point * x}`]); } // x … マルチだけの倍率(2026-10-27 社長 2倍)
      return rows;
    }
    // MFバトルカードのパック。弾ごとの種族とキラの割合を 89-card-pack.jsx の CARD_PACKS から作る(弾を足しても自動で並ぶ)
    case 'cardPacks':
      if (typeof CARD_PACKS === 'undefined') return [];
      return CARD_PACKS.map(pack => {
        const species = typeof cardPackSpeciesLabel === 'function' && typeof CARD_BATTLE_DATA !== 'undefined' && CARD_BATTLE_DATA
          ? cardPackSpeciesLabel(CARD_BATTLE_DATA, pack) : pack.species.join('・');
        const kira = `キラ${pack.rarity.kira}%${pack.rarity.alt ? `・レアキラ${pack.rarity.alt}%` : ''}`;
        return [pack.name, `${species} ／ ${kira}`];
      });
    // モンスターの血統一覧。ヘルプへ手で書き写すと、モンスターを足したときに古いままになる
    case 'monsterLineages':
      return dexMonsterList().map(mon => {
        const { main, sub } = monsterLineageOf(mon.id);
        return [mon.name, `${main.name} × ${sub.name}（${monsterCategoryName(monsterCategoryOf(mon.id))}）`];
      });
    // 週間ランキングの順位報酬。1〜10位を実データ(式)から作る
    // (ヘルプへ10行書き写すと、幅を変えたときに古いままになる)
    case 'rhythmWeeklyRewards':
      return Array.from({ length: RHYTHM_WEEKLY_REWARD_RANKS }, (_, index) => {
        const reward = rhythmWeeklyRewardForRank(index + 1);
        return [`${index + 1}位`,
          `${HERO_PROOF_SHARD_ITEM.emoji} ${HERO_PROOF_SHARD_ITEM.name}×${reward.count}`
          + ` ／ 💗 虹のプシュケー×${reward.psyche.toLocaleString()}`
          + ` ／ 💎 ダイヤ×${reward.gold.toLocaleString()}`
          + ` ／ 🎵 ビートP×${reward.beatPoint.toLocaleString()}`];
      });
    // イベントの回数ボーナス。難易度ごとの割合を実データから出す
    // (ヘルプへ手で書き写すと、割合を変えたときに古いままになる)
    case 'rhythmEventPlayBonus':
      // HELL は公開の印が真のときだけ並ぶ(rhythmScoredDifficultyIds)
      return (typeof rhythmScoredDifficultyIds === 'function' ? rhythmScoredDifficultyIds() : RHYTHM_DEMO_DIFFICULTY_IDS).map(id =>
        [RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id, rhythmEventPlayBonusPercentText(id)]);
    // 極限チャレンジの難易度。閲覧可能な準備中難易度も倍率は実データから出す
    case 'extremeDifficulties':
      return PUBLIC_EXTREME_DIFFICULTIES.map(s => [s.label, s.available
        ? `敵×${s.power} ／ スコア×${s.score} ／ 経験値×${s.xp} ／ ダイヤ×${s.gold} ／ 虹のプシュケー ${s.psyche}個`
        : '？？？（未実装）']);
    // 種族チャレンジで選べる種族と、その種族で連れていけるモンスターの数。
    // モンスターを足すと自動で増えるので、ヘルプへ手で書き写さない
    case 'speciesChallengeLineages':
      return speciesChallengeLineages().map(lineage => {
        const members = dexMonsterList().filter(mon => monsterLineageOf(mon.id).main.id === lineage.id);
        const allyMax = Math.max(0, members.length - 1);
        return [`${lineage.name}種`, `${members.map(mon => mon.name).join('・')}（勇者モン1体＋供モン最大${allyMax}体）`];
      });
    // 種族チャレンジの難易度と、その難易度をはじめてクリアしたときにもらえる超越の実の数
    case 'speciesChallengeRewards':
      return SPECIES_CHALLENGE_DIFFICULTY_IDS.map(id => {
        const setting = DIFFICULTY_SETTINGS[id] || ALL_EXTREME_DIFFICULTIES.find(s => s.id === id);
        return [setting?.label || id, `初回クリアで 超越の実 ×${speciesChallengeFirstClearReward(id)}`];
      });
    // 限界突破の回数で変わる「レベルアップ1回ぶんの強化ポイント」。
    // 段の数や倍率を変えてもヘルプが古くならないよう、実データから作る
    case 'levelUpPointMultipliers': {
      return [
        [`Lv.1 → ${ENHANCE_POINT_DOUBLE_LEVEL}`, 'レベルアップ1回につき 強化ポイント 1'],
        [`Lv.${ENHANCE_POINT_DOUBLE_LEVEL} → ${ENHANCE_POINT_TRIPLE_LEVEL}（虹★4）`, 'レベルアップ1回につき 強化ポイント 2'],
        [`Lv.${ENHANCE_POINT_TRIPLE_LEVEL} → ${MAX_MASU_LEVEL_CAP}（虹★5）`, 'レベルアップ1回につき 強化ポイント 3'],
      ];
    }
    case 'teachings':
      // 公開の印が立つまでのアシカ(ソラシド)は出さない(teachingCardReleased・data/breeder.js)
      return ((typeof TEACHING_CARDS !== 'undefined' && TEACHING_CARDS) || []).filter(card => typeof teachingCardReleased !== 'function' || teachingCardReleased(card)).map(card => [card.baseName, `${card.desc}（消費ガッツ ${card.guts}）`]);
    case 'skipTickets':
      return marketItems.filter(item => skipIds.has(item.id))
        .map(item => [item.name, `${DIFFICULTY_SETTINGS[item.skipDifficulty]?.label || item.skipDifficulty} で使える ／ マーケット ${item.cost.toLocaleString()}ダイヤ`]);
    case 'items':
      // マーケットで売らないアイテム(虹のプシュケー)は値段の代わりに入手方法を出す。値段の単位は売り場と同じく currency で決める
      return marketItems.filter(item => item.type === 'item' && !skipIds.has(item.id))
        .map(item => [item.name, `${item.shop === false ? (beatShopCost(item.id) || 'マーケットでは買えない') : item.currency === 'psyche' ? `虹のプシュケー${item.cost.toLocaleString()}個` : `${item.cost.toLocaleString()}ダイヤ`} ／ ${(typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(item) : item.desc) || ''}`]); // 助手に贈る物は、持ち物・交換所と同じ説明(56-assistant-life.jsx。ほかの品は desc のまま)
    // クリアでもらえる虹のプシュケー。難易度と個数は実データからそのまま作る
    case 'psycheRewards':
      return Object.entries(DIFFICULTY_SETTINGS)
        .map(([key, setting]) => [setting.label, `クリアで ${clearPsycheReward(key)} 個`]);
    case 'loginBonus':
      return ((typeof LOGIN_BONUS_REWARDS !== 'undefined' && LOGIN_BONUS_REWARDS) || [])
        .map((rewards, i) => [`${i + 1}日目`, rewards.map(giftRewardText).join(' ／ ')]);
    // 合体・転生の消費ダイヤ。単価を変えたときにヘルプだけ古くなることがないよう、
    // 実際に使っている定数からそのまま表を作る
    // モンヒロサクセスの評価(2026-11-12)。助手マスモンと同じランクの表(MASMON_CALC.RANKS)をそのまま読む。500ごとの数字は本文で説明する
    case 'monsakuRanks': {
      // ★MASMON_CALC が見えない場面(ヘルプの検査の部品だけの読み込みなど)でも、行が空にならないよう1行だけ返す
      const ranks = typeof MASMON_CALC !== 'undefined' && Array.isArray(MASMON_CALC.RANKS) ? MASMON_CALC.RANKS : [];
      if (ranks.length === 0) return [['評価', '最終の総合力で決まります']];
      return ranks.map(([key, min], i, all) => [key, all[i + 1] ? `${min.toLocaleString()} 〜 ${(all[i + 1][1] - 1).toLocaleString()}` : `${min.toLocaleString()} 〜`]);
    }
    // モンヒロサクセスのアシスト能力。数は30〜40個に増える予定なので、書き写さず計算の芯(MONHERO_SUCCESS.ASSISTS)から作る。
    // 芯が読み込まれていない・まだ一覧を出していないあいだは行が無く、ブロックごと出ない。2列目は短く(help-render-check)
    case 'monsakuAssists': {
      // 第3版の表(目盛り)があれば、名前・1目盛りの効き目と値段・最大を表から出す(2026-11-14)
      const T3 = globalThis.MONHERO_SUCCESS_ASSIST;
      if (T3 && T3.VERSION === 3 && Array.isArray(T3.LIST)) return T3.LIST.filter(a => a.from === 'core').map(a => [`${a.icon} ${a.name}`,
        (a.max > 1 ? `1目盛り ${T3.valueText(a.id, 1)}・${a.pt}ポイント ／ 最大 ${T3.valueText(a.id, a.max)}(${a.cost[a.max - 1]}ポイント)` : `${T3.valueText(a.id, 1)} ／ ${a.pt}ポイント`) + (typeof T3.capNote === 'function' && T3.capNote(a.id) ? ` ／ ${T3.capNote(a.id).replace(/^\(|\)$/g, '')}` : '')]); // 合計の上限(r1115-104)
      const list = (globalThis.MONHERO_SUCCESS && globalThis.MONHERO_SUCCESS.ASSISTS) || null;
      // ★計算の芯がゲームに読み込まれるまでは、実データの表が作れない。空のままだと表が丸ごと消えるので、1行だけ案内を返す
      if (!list || typeof list !== 'object') return [['アシスト能力', '育て終えたとき、画面で選べます']];
      return Object.values(list).filter(a => a && a.name && Array.isArray(a.v) && Array.isArray(a.cost))
        .map(a => [a.name, `段1〜${a.v.length} ／ ポイント ${a.cost.join('・')}`]);
    }
    // モンヒロサクセスのひとときの状態(r1119-029)。名前・続くターン・効き目は芯の出来事の表(MONHERO_SUCCESS_EVENTS.BUFFS)から作る。
    // 効き目の数を変えたときにヘルプだけ古くならないよう、書き写さない。芯が読み込まれる前は1行だけ案内を返す
    case 'monsakuBuffs': {
      const B = globalThis.MONHERO_SUCCESS_EVENTS && globalThis.MONHERO_SUCCESS_EVENTS.BUFFS;
      if (!B || typeof B !== 'object') return [['ひとときの状態', '育成中の出来事で付きます']];
      return Object.values(B).filter(b => b && b.name).map(b => [`${b.icon} ${b.name}(${b.left > 0 ? `${b.left}ターン` : '次の修行まで'})`, `${b.good === false ? '悪い: ' : '良い: '}${b.text}`]);
    }
    case 'masuCosts':
      return [
        ['再生', `初回無料・2回目以降 ${REGENERATION_COST} ダイヤ`],
        ['合体（技継承なし）', '0 ダイヤ'],
        ['合体（技継承あり）', `${FUSION_INHERIT_COST} ダイヤ`],
        ['限界突破', `絆Lv × ${REBIRTH_COST_PER_LEVEL} ダイヤ`],
        ['転生', `絆Lv × ${REBIRTH_COST_PER_LEVEL} ダイヤ`],
        ['寄付', 'かからない（逆に累計絆経験値と同じ数のダイヤを受け取れる）'],
      ];
    // みゅあとの仲良し度。段階も増える行動も data/assistants.js の実データから作るので、
    // 値を変えたときにヘルプだけ古くなることがない
    // 助手ごとに段階の名前も呼び方も違うので、両方を同じ表へ並べる。
    // 必要な仲良し度(need)はどの助手も同じなので、Lvを1行にまとめられる
    case 'assistantBond': {
      const callUnlockLv = (typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL) || 6;
      // 公開の印が立つまでの助手(ソラシドなど)は並べない(assistantReleased・data/assistants.js)
      const list = ((typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST) || []).filter(who => typeof assistantReleased !== 'function' || assistantReleased(who.id));
      const base = (typeof ASSISTANT_BOND_LEVELS !== 'undefined' && ASSISTANT_BOND_LEVELS) || [];
      return base.map(s => {
        const per = list.map(who => {
          const stage = (typeof assistantBondStageByLevel === 'function') ? assistantBondStageByLevel(s.level, who.id) : s;
          const call = s.level >= callUnlockLv ? '自由に設定' : String(stage.call).replace('{name}', 'あなたの名前');
          return `${who.name}「${stage.title}」呼び方 ${call}`;
        }).join(' ／ ');
        return [`Lv.${s.level}`, `${s.need} から ／ ${per}`];
      });
    }
    // プロフィールフレームの一覧。フレームを足したらヘルプへも自動で載る
    // (手で書き写すと、増やしたときに古いままになる)。未公開のものはここに出さない
    case 'profileFrames':
      // もらう条件も実データから出す(ヘルプへ手で書き写すと、Lvを変えたときに古くなる)
      return ((typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : []) || [])
        .map(frame => {
          const unlock = (typeof profileFrameUnlock === 'function') ? profileFrameUnlock(frame) : null;
          const who = unlock && typeof assistantById === 'function' ? assistantById(unlock.assistantId) : null;
          const sales = (typeof profileFrameSales === 'function') ? profileFrameSales(frame) : [];
          const cond = (typeof profileFrameCondition === 'function') ? profileFrameCondition(frame) : null;
          // 条件がかかる交換所と、条件なしで買える交換所(条件の shops で決まる)を分けて書く
          const label = sale => `${PROFILE_FRAME_SHOPS[sale.shop].label} ${sale.cost.toLocaleString()}P`;
          const gated = sales.filter(sale => cond && typeof profileFrameConditionFor === 'function' && profileFrameConditionFor(frame, sale.shop));
          const free = sales.filter(sale => !gated.includes(sale));
          // 贈り物で届く枠(2026-10-20)。決まった出来事のあとにギフトボックスへ届く
          const gift = (typeof profileFrameGift === 'function') ? profileFrameGift(frame) : null;
          const giftHow = gift === 'raidJackEnding' ? 'レイド「カボチャの大王ジャック」に参加した人へ、イベントの終わりのお話のあとにプレゼントで届くことがあります。' : '';
          const how = giftHow ? giftHow : unlock ? `${(who && who.name) || ''}との仲良し度 Lv${unlock.bondLevel}でもらえます。`
            // 大王が倒されたら買える枠(ハロウィン・恐)は、条件の文がそのまま文になっている
            : sales.length && cond && cond.kind === 'raidJackBossDown' ? `${cond.text}（マーケットの${sales.map(label).join(' か ')}）。`
            : sales.length ? `${gated.length ? `「${cond.text}」を達成すると、マーケットの${gated.map(label).join(' か ')}で買えます。${free.length ? `${free.map(label).join(' か ')}なら条件なしで買えます。` : ''}` : `マーケットの${free.map(label).join(' か ')}で買えます。`}`
            : '初めから選べます。';
          return [frame.name, `${how}${frame.desc ? ` ${frame.desc}` : ''}`];
        });
    // 助手の一覧。名前と性格の違いを実データから出す
    case 'assistants':
      // 公開の印が立つまでの助手(あつ)は並べない(assistantReleased・data/assistants.js)
      return ((typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST) || [])
        .filter(who => typeof assistantReleased !== 'function' || assistantReleased(who.id))
        .map(who => [who.name, `${who.tagline || ''}${who.intro ? ` ／ ${who.intro}` : ''}`]);
    case 'monsterPower':
      // 総合力の内訳は、実際の計算に使っている定数から作る(ヘルプへ数字を手で書き写さない)
      return [
        ['ライフ 1', `+${MONSTER_POWER_STAT_WEIGHT.hp}`],
        ['ちから 1', `+${Math.round(MONSTER_POWER_STAT_WEIGHT.atk * 100) / 100}（強化P1つ=ちから+${STAT_POINT_GAIN.atk} で +10）`],
        ['丈夫さ 1', `+${Math.round(MONSTER_POWER_STAT_WEIGHT.def * 100) / 100}（強化P1つ=丈夫さ+${STAT_POINT_GAIN.def} で +10）`],
        ['ガッツ 1', `+${Math.round(MONSTER_POWER_STAT_WEIGHT.guts * 100) / 100}（強化P1つ=ガッツ+${STAT_POINT_GAIN.guts} で +10）`],
        ['間合い適性', DIST_APTITUDE_GRADES.slice().reverse().map(g => `${g} ${MONSTER_POWER_APTITUDE[g] > 0 ? '+' : ''}${MONSTER_POWER_APTITUDE[g]}`).join(' ／ ') + '（4距離全てを合計）'],
        ['固有技を1つ持つ', `+${MONSTER_POWER_UNIQUE_OWNED}（Lv0でも付く。継承した固有技も同じ）`],
        ['固有技の強化Lv 1段階', `+${Math.round(MONSTER_POWER_UNIQUE_PER_LEVEL * 100) / 100}（3段階でちょうど+200）`],
      ];
    // 仲良し度のLvごとのごほうび(2026-10-21)。表(ASSISTANT_BOND_LEVEL_REWARDS)から作るので、中身を変えてもヘルプが古くならない
    case 'assistantBondRewards':
      return Object.entries((typeof ASSISTANT_BOND_LEVEL_REWARDS !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS) || {})
        .map(([lv, rewards]) => [`Lv.${lv}`, rewards.map(r => (typeof giftRewardText === 'function' ? giftRewardText(r) : '')).join(' ／ ')]);
    case 'assistantBondActions':
      return Object.values((typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS) || {})
        .filter(x => !x.helpHidden && (typeof releasedForPlayers !== 'function' || releasedForPlayers(x)))
        .map(x => [x.label, `1回 +${x.amount} ／ 1日 ${x.dailyMax} まで`]);
    // 音ゲーの難易度ごとの満点と、その満点で届く上限ランク。ランクのしきい値(RHYTHM_RANKS)を
    // 直接ヘルプへ手で書き写すと、しきい値を調整するたびヘルプだけ古くなるため、
    // rhythmRankForScoreへ各難易度のmaxScoreをそのまま渡して実データから表を作る
    case 'rhythmDifficultyRanks':
      // HELL(6段目)は、公開している曲に HELL の譜面があるときだけ並べる(公開前の難易度の満点をヘルプに出さない)
      return (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES : [])
        .filter(d => (typeof RHYTHM_DIFFICULTIES !== 'undefined' && RHYTHM_DIFFICULTIES.some(x => x.id === d.id))
          || (typeof rhythmDemoSongs !== 'undefined' && rhythmDemoSongs(RHYTHM_SONGS).some(song => hasNotes(song.difficulties?.[d.id]))))
        .map(d =>
        [d.id, `満点 ${d.maxScore.toLocaleString()}点 → 上限ランク ${rhythmRankForScore(d.maxScore)}`]);
    // 体験版で遊べる難易度と、そのレベル・ノーツ数。ヘルプへ手で書き写すと、
    // 譜面を作り直すたびに数字だけ古くなるため、実データからそのまま表にする
    // HELL がある曲(2026-10-21)。曲を足すたびに手で書き写すと古くなるので、HELL の譜面の一覧(RHYTHM_HELL_CHARTS)から作る。
    // 曲名は公開曲の一覧の名前。並びは曲えらびと同じ順
    // はじめての HELL の目安(2026-10-21 改善部 N6)。Lv. がいちばん低い HELL を実データから選ぶ(rhythmHellEntrySong)
    case 'rhythmHellEntry': {
      const entry = typeof rhythmHellEntrySong === 'function' ? rhythmHellEntrySong() : null;
      return entry ? [['初めての HELL', `「${entry.name}」Lv.${entry.level} から(HELL の中で1番やさしい曲)`]] : [];
    }
    case 'rhythmHellSongs': {
      // 公開している曲だけ出す(ほかのヘルプの曲一覧と同じく rhythmDemoSongs で絞る)。
      // 公開を止めている曲(台帳 r1119-120 の Battle #5 など)を、名前・Lv. つきで出さないため
      const allSongs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const songs = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(allSongs) : allSongs;
      const hell = typeof RHYTHM_HELL_CHARTS !== 'undefined' ? RHYTHM_HELL_CHARTS : {};
      return songs.map(song => {
        const chart = song && hell[song.songId];
        if (!chart || !Number.isFinite(chart.level)) return null;
        return [song.displayName || song.songId, `Lv.${chart.level} ／ ${chart.totalNotes}ノーツ`];
      }).filter(Boolean);
    }
    // SINGULARITY で遊べる曲(2026-12-22)。Lv. は HELL の Lv. と動きから決まる(曲えらびに出る数と同じ)
    case 'rhythmSingularitySongs': {
      const allSongs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const songs = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(allSongs) : allSongs;
      const hell = typeof RHYTHM_HELL_CHARTS !== 'undefined' ? RHYTHM_HELL_CHARTS : {}, sway = typeof RHYTHM_SINGULARITY_SWAY !== 'undefined' ? RHYTHM_SINGULARITY_SWAY : {};
      return songs.map(song => {
        const base = song && hell[song.songId] ? rhythmChartWithLevel(song.songId, 'HELL', hell[song.songId]).level : NaN;
        return Number.isFinite(base) && Number.isFinite(sway[song.songId]) ? [song.displayName || song.songId, `Lv.${rhythmSingularityLevel(base, sway[song.songId])}（HELL は Lv.${base}）`] : null;
      }).filter(Boolean);
    }
    case 'rhythmDemoSongLevels': {
      const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const song = typeof rhythmDemoSong !== 'undefined' ? rhythmDemoSong(songs) : null;
      if (!song) return [];
      const ids = typeof RHYTHM_DEMO_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_IDS : [];
      const labels = typeof RHYTHM_DEMO_DIFFICULTY_LABELS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_LABELS : {};
      return ids.map(id => {
        const chart = song.difficulties[id];
        if (!chart) return null;
        const note = (labels[id] && labels[id].note) || '';
        return [(labels[id] && labels[id].name) || id,
          `Lv.${chart.level} ／ ${chart.totalNotes}ノーツ${note ? ` ／ ${note}` : ''}`];
      }).filter(Boolean);
    }
    // 先行公開の曲(RHYTHM_DEMO_SONG_IDS)。手で書き写すと曲を足したときに古くなるので、
    // 実データから曲名・難易度の数・レベルの幅・長さを作る。
    case 'rhythmDemoSongList': {
      const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
      // HELL がある曲は「6難易度」と数える(譜面が無い難易度は下で外れる)
      const ids = typeof RHYTHM_SELECTABLE_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_SELECTABLE_DIFFICULTY_IDS : typeof RHYTHM_DEMO_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_IDS : [];
      return list.map(song => {
        const charts = ids.map(id => song.difficulties[id]).filter(hasNotes);
        if (!charts.length) return null;
        const levels = charts.map(chart => Number(chart.level) || 0);
        const length = typeof rhythmSongLengthLabel !== 'undefined' ? rhythmSongLengthLabel(song, charts[0]) : '';
        const name = rhythmSongFullName(song);
        return [name,
          `Lv.${Math.min(...levels)}〜${Math.max(...levels)} ／ ${charts.length}難易度${length ? ` ／ ${length}` : ''}`];
      }).filter(Boolean);
    }
    // 難易度ごとに「いちばんやさしい曲」と「いちばん難しい曲」がどれだけ離れているか。
    // 「同じEASYでもLv.5〜8」のようにヘルプへ手で書くと、曲を足すたびにヘルプだけ古くなる
    // (実際にそうなった)。実データのレベル表から幅を作る
    case 'rhythmDifficultySpread': {
      const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
      // HELL の行も出す(譜面がある曲だけで幅を作る)
      const ids = typeof RHYTHM_SELECTABLE_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_SELECTABLE_DIFFICULTY_IDS : typeof RHYTHM_DEMO_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_IDS : [];
      return ids.map(id => {
        const entries = list.map(song => ({ song, chart: song.difficulties[id] }))
          .filter(entry => hasNotes(entry.chart)
            && Number.isFinite(Number(entry.chart.level)) && Number(entry.chart.level) > 0);
        if (!entries.length) return null;
        const levels = entries.map(entry => Number(entry.chart.level));
        const low = entries[levels.indexOf(Math.min(...levels))];
        const high = entries[levels.indexOf(Math.max(...levels))];
        return [id, `Lv.${Math.min(...levels)}〜${Math.max(...levels)}`
          + `（やさしい順の先頭: ${rhythmSongFullName(low.song)} ／ 1番重い: ${rhythmSongFullName(high.song)}）`];
      }).filter(Boolean);
    }
    // 曲えらびの四角い枠に絵が出るかどうか。ヘルプへ「いまはこの4曲」と手で書くと、
    // 絵を1つ足すたびにヘルプだけ古くなる(実際にそうなった)。実データの artwork から表にする
    // 歌詞が出る曲・歌詞カードのある曲(2027-01-01 r1226-838)。手で書いた一覧は新曲のたびに古くなったので、実データから出す
    case 'rhythmLyricSongs': {
      const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
      return list.map(song => {
        const marks = [typeof rhythmSongLyricsOf === 'function' && rhythmSongLyricsOf(song) ? '歌詞' : '',
          typeof rhythmSongLyricCards === 'function' && rhythmSongLyricCards(song).length ? '歌詞カード' : ''].filter(Boolean);
        return marks.length ? [rhythmSongFullName(song), marks.join('・')] : null;
      }).filter(Boolean);
    }
    case 'rhythmSongArtwork': {
      const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
      const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
      const artOf = song => typeof rhythmSongArtSrc !== 'undefined' ? rhythmSongArtSrc(song)
        : (song && typeof song.artwork === 'string' ? song.artwork : '');
      // 同じ絵を2曲以上で使っているときは、その旨も出す(いまは風がそよぐ場所とClose To Your Heart)
      const uses = new Map();
      list.forEach(song => { const src = artOf(song); if (src) uses.set(src, (uses.get(src) || 0) + 1); });
      return list.map(song => {
        const src = artOf(song);
        return [rhythmSongFullName(song),
          src ? (uses.get(src) > 1 ? '絵あり（ほかの曲と同じ絵）' : '絵あり') : '色タイルに曲名の頭文字'];
      });
    }
    // モンスターノーツの能力。効果の数値(ライフ+500・6秒・15秒…)をヘルプへ書き写すと、
    // 値を変えたときにヘルプだけ古いまま残るため、実データから表にする
    case 'rhythmMonsterAbilities': {
      const abilities = typeof RHYTHM_MONSTER_ABILITIES !== 'undefined' ? RHYTHM_MONSTER_ABILITIES : {};
      // 公開前の子しかいない血統と、公開前の子の上書きは出さない(rhythmAbilityHolderNames)
      return Object.values(abilities).map(ability => {
        const { lineages, monsters } = rhythmAbilityHolderNames(ability.id);
        return [ability.name, `${rhythmAbilityEffectText(ability)}（主血統: ${lineages.join(' / ')}${monsters.length ? `／${monsters.join('・')}だけはこの能力` : ''}）`];
      });
    }
    case 'missionsDaily':
    case 'missionsWeekly':
    case 'missionsMonthly': {
      const type = id === 'missionsDaily' ? 'daily' : id === 'missionsWeekly' ? 'weekly' : 'monthly';
      const defs = ((typeof MISSION_DEFS !== 'undefined' && MISSION_DEFS) || {})[type] || [];
      return defs.map(m => [m.name, `${m.condition} → ${m.rewards.map(giftRewardText).join(' ／ ')}`]);
    }
    default:
      return [];
  }
};
// 表の上に出す見出し(何の表かを分かるようにする)
const HELP_DATA_TITLES = {
  difficulties: '難易度と倍率',
  cardBeatPointRewards: 'MFバトルカードの1戦でもらえるビートP',
  cardPacks: 'パックの弾と入っている種族',
  tacticsEnemyActions: 'タクティクスバトルの敵が使う技',
  raidJackTiersA: 'レイドバトルのジャック(段階別の共有ライフ)',
  raidJackTiersB: 'グランドスラムのジャック(段階別のライフ)',
  tacticsExSkills: 'タクティクスバトルのEXスキル',
  newyearBuffs: 'おみくじの運勢とバフ',
  xmasEventBonuses: 'クリスマスイベントのボーナス(倍率と期間)',
  tacticsHateGains: '🔥(ヘイト)の増え方',
  tacticsHateTypes: 'タイプ別の🔥',
  tacticsHateOdds: '狙われやすさの目安',
  proQuickLoops: 'プロモードで入る周の数',
  extremeDifficulties: '極限チャレンジの難易度',
  rhythmEventPlayBonus: 'イベントの回数ボーナス（1回あたり）',
  rhythmWeeklyRewards: '週間ランキングの順位報酬',
  levelUpPointMultipliers: 'レベルアップでもらえる強化ポイント',
  speciesChallengeLineages: '種族チャレンジで選べる種族',
  speciesChallengeRewards: '種族チャレンジの難易度と初回クリア報酬',
  teachings: 'ブリーダーの教え',
  skipTickets: 'スキップチケットの種類',
  items: 'アイテム一覧',
  loginBonus: '7日間のログインボーナス',
  missionsDaily: 'デイリーミッション',
  missionsWeekly: 'ウィークリーミッション',
  missionsMonthly: 'マンスリーミッション',
  masuCosts: '神殿でかかるダイヤ',
  monsakuRanks: '評価のランク(総合力)',
  monsakuAssists: 'アシスト能力の一覧',
  monsakuBuffs: 'ひとときの状態の一覧',
  assistants: '助手の種類',
  profileFrames: '選べるプロフィールフレーム',
  assistantBond: '仲良し度の段階と呼び方',
  assistantBondActions: '仲良し度が増える行動',
  assistantBondRewards: '仲良し度Lvのごほうび(助手ひとりにつき1回)',
  monsterPower: '総合力の内訳',
  monsterLineages: 'モンスターの血統一覧',
  psycheRewards: '難易度別にもらえる虹のプシュケー',
  rhythmDifficultyRanks: 'モンヒロビートの難易度別の満点と上限ランク',
  rhythmHellEntry: '初めての HELL の目安',
  rhythmHellSongs: 'HELL がある曲', rhythmSingularitySongs: 'SINGULARITY で遊べる曲',
  rhythmDemoSongLevels: '遊べる難易度とレベル',
  rhythmDemoSongList: '先行公開している曲',
  rhythmDifficultySpread: '同じ難易度でも曲でどれだけ違うか',
  rhythmSongArtwork: '曲選びに絵が出る曲',
  rhythmLyricSongs: '歌詞と歌詞カードのある曲',
  rhythmMonsterAbilities: 'モンスターノーツで出る能力',
};

// ヘルプの🆕で、開いたトピックを覚える(2026-10-18・新しいキー。いつ🆕にするかの判定は 19-difficulties-and-rules.jsx の helpTopicIsNew)
const HELP_NEW_SEEN_KEY = 'mh_help_new_seen_v1';
const helpNewSeenIds = () => { try { const v = JSON.parse(localStorage.getItem(HELP_NEW_SEEN_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch (e) { return []; } };
const helpMarkTopicSeen = (topic) => {
  if (helpTopicAddedMs(topic) == null) return;
  try { const seen = helpNewSeenIds(); if (!seen.includes(topic.id)) localStorage.setItem(HELP_NEW_SEEN_KEY, JSON.stringify([...seen, topic.id].slice(-200))); } catch (e) {}
};
