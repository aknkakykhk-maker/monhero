// ===== 助手の部屋を大きく見る(2026-11-08 社長「助手ごとの部屋の拡大と言うか詳細画面も見れるようにしたい」) =====
// 社長の答え: 形は案A(部屋を押すと大きな部屋・今のシートの代わり)/立ち絵の馴染ませ方は ①〜③を全部/マスモンは全部出して歩く/フレンドの家も同じ大きな部屋。
//   案と止め絵: docs/progress/assistant-peer/ROOM-VIEW-PLAN.md・roomview/
//   ① 立ち絵に床の影と部屋の色味(絵の形で切り抜いた色の層。夜は暗く、灯りの側を暖かく)・輪郭の白っぽさを細い暗い線で消す
//   ② 上半身の絵なので、腰から下を家具(机・ソファ・ベッド)の後ろに置き、絵の切れ目を見せない
//   ③ 大きさは見えている体の高さで決め(社長の決めごと)、奥の床に立たせて手前のマスモンと釣り合わせる
// 部品 AssistantLifeRoomScene は見せるだけ(何も保存しない)。押したときの動きは呼ぶ側が渡す。フレンドの家(オトズレ3)も同じ部品を使える形にしてある
// 部屋のシート(56-assistant-life-house.jsx の AssistantLifeRoomSheet)が、上にこの大きな部屋・下(横は右)に今までの中身を並べる

// 助手ごとの「前に置く家具」(②)。寝ているときはベッド
const ASSISTANT_LIFE_ROOM_FRONT = Object.freeze({ mua: 'sofa', kiki: 'desk', momosuke: 'desk', dra: 'sofa', atsu: 'desk', kyuko: 'desk', sorashido: 'desk', erubin: 'sofa' });
// 机の上の小物(助手の好み。絵文字のまま)
const ASSISTANT_LIFE_ROOM_DESK_ITEMS = Object.freeze({ mua: ['🍰', '🎀'], kiki: ['🫖', '📚'], momosuke: ['🎧', '🎼'], dra: ['🍪', '🧸'], atsu: ['🃏', '☕'], kyuko: ['📚', '🎼'], sorashido: ['🃏', '🧮'], erubin: ['🛡️', '☕'] });

// マスモンが今どこか: 助手が家にいれば全員部屋。出かけていれば、1体ずつ「一緒に出かけた/留守番」(時間の区切りで決まる・半分くらい)
//   当番の1体は家の小さな部屋と同じ決まり(assistantMasmonWhere)にそろえる
const assistantLifeRoomMasmons = (id, life) => {
  let team = [];
  try { team = typeof assistantLifeMasmonTeamOf === 'function' ? assistantLifeMasmonTeamOf(id) : []; } catch (_) { team = []; }
  if (!Array.isArray(team)) return [];
  const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
  if (!w || w.place === 'home') return team;
  const abs = life && Number.isFinite(life.abs) ? life.abs : 0;
  let duty = null; try { duty = typeof assistantMasmonDuty === 'function' ? assistantMasmonDuty(id) : null; } catch (_) { duty = null; }
  let dutyKind = null; try { dutyKind = typeof assistantMasmonWhere === 'function' ? assistantMasmonWhere(id, life).kind : null; } catch (_) { dutyKind = null; }
  return team.filter((t, i) => {
    if (duty && t.monster === duty.monster && t.nick === duty.nick && dutyKind) return dutyKind === 'stay';
    const hsh = typeof assistantMasmonHash === 'function' ? assistantMasmonHash(`${abs}|${id}|${i}|go`) : i;
    return hsh % 2 === 1;
  });
};

// 動きを減らす設定(マスモンの部品と同じ口)
const assistantLifeRoomCalm = () => { try { return typeof assistantMasmonReducedMotion === 'function' ? !!assistantMasmonReducedMotion() : false; } catch (_) { return false; } };

// 立ち絵の置き方(2026-11-08 社長「きき・みゅあが重なる・ドラが大きすぎる」→ オクリモノ3と社長が決めた測り方を使う):
//   顔の大きさ m(手で置いた目・顎・頬の点から)で縮尺を決め、全員を同じ所で上下に切る(頭のてっぺんの上 顔0.55個・てっぺんから顔1.8個・下の 顔0.45個で消す)。
//   表と関数はオクリモノ3の共通のもの(assistantLifeStandFace・assistantLifeStandVisH・assistantLifeStandRule。docs/progress/assistant-peer/gifts/stagec/STAND-MEASURE.md)を読む。
//   まだ無い版では、同じ決まりの既定(ふつうの形)で置く
const assistantLifeRoomFaceOf = (pid, src) => {
  try { if (typeof assistantLifeStandFace === 'function') return assistantLifeStandFace(pid, src); } catch (_) { /* 既定へ */ }
  return { top: 0.05, eye: 0.33, chin: 0.47, m: 1 };
};
// オクリモノ3の共通の関数(56-assistant-life-house.jsx「立ち絵の大きさと切る位置」)を使う。まだ無い版では同じ値の既定で計算する
//   ・assistantLifeStandVisH(face, F) … 見えている体の高さ(fit を含む)
//   ・assistantLifeStandRule({ face, box, F, topY, cx }) … 1人ぶんの { top, height, width, left, clip, fade, frameTop, frameBottom, visTop, visBottom, U }
const ASSISTANT_LIFE_ROOM_STAND_DEF = Object.freeze({ ec: 0.1639, len: 2.63, cut: Object.freeze({ above: 0.55, below: 1.8, fade: 0.45 }) });
// 見せる範囲を下へ広げる分(顔の長さ U の何個ぶんか)。前の家具の天板はこの分だけ下がる
const ASSISTANT_LIFE_ROOM_STAND_EXT = 0.6;
const assistantLifeRoomVisH = (face, F) => {
  try { if (typeof assistantLifeStandVisH === 'function') { const v = assistantLifeStandVisH(face, F); if (Number.isFinite(v) && v > 0) return v; } } catch (_) { /* 既定へ */ }
  return F / (ASSISTANT_LIFE_ROOM_STAND_DEF.ec * (face.m || 1)) * (face.fit || 1);
};
const assistantLifeRoomPlace = (x, F, topY, cx) => {
  try { if (typeof assistantLifeStandRule === 'function') { const r = assistantLifeStandRule({ face: x.face, box: x.box, F, topY, cx }); if (r && Number.isFinite(r.top) && Number.isFinite(r.height)) return r; } } catch (_) { /* 既定へ */ }
  const D = ASSISTANT_LIFE_ROOM_STAND_DEF, U = F * D.len;
  const vh = assistantLifeRoomVisH(x.face, F), ih = vh / (x.box.b - x.box.t), iw = ih * x.box.ar;
  const visTop = topY - (x.face.top || 0) * vh, imgTop = visTop - x.box.t * ih;
  const frameTop = topY - D.cut.above * U, frameBottom = topY + D.cut.below * U;
  return { top: imgTop, height: ih, width: iw, left: cx - ((x.box.l + x.box.r) / 2) * iw, clip: [Math.max(0, frameTop - imgTop), Math.max(0, imgTop + ih - frameBottom)],
    fade: x.face.head ? null : [Math.max(0, (frameBottom - D.cut.fade * U - imgTop) / ih), Math.min(1, (frameBottom - imgTop) / ih)], frameTop, frameBottom, visTop, visBottom: visTop + vh, U };
};
// 部屋の大きさから、並ぶ人の置き場所を決める(px)。顔の長さ F を全員同じに(人数で決める高さと、受け持ちの幅を超えない長さの小さいほう)。
//   頭のてっぺんの線は、切る下端(てっぺんから顔1.8個)が前の家具の天板より少し下に来る高さ。寝ているとき(ベッド)は顎がベッドの上。左右は受け持ちの幅の真ん中(重ならない)
//   hero … 助手を主役として大きく置く(型に載せた部屋・見た目の決まり §0b-9: 主役は画面の高さの 1/3 以上・2026-12-05 r1205-028)
const assistantLifeRoomStandLayout = (items, W, usable, deskTop, land, bed = false, hero = false, big = 0) => /* big … 新しい見た目の部屋だけ、主役の顔の上限(幅に対する割合) */ {
  const n = items.length;
  if (!n || items.some(x => !x.box)) return null;
  const D = ASSISTANT_LIFE_ROOM_STAND_DEF;
  const span = W * (land ? 0.8 : 0.86), sw = span / n, x0 = (W - span) / 2;
  let F = hero ? Math.min(usable * ({ 1: 0.105, 2: 0.105, 3: 0.092, 4: 0.082 }[Math.min(4, n)]) * (big ? 1.12 : 1), W * (big || 0.115))
    : Math.min(usable * ({ 1: 0.07, 2: 0.07, 3: 0.062, 4: 0.055 }[Math.min(4, n)]), W * 0.085); // 1人でも2人でも顔の大きさがなるべく同じ(縦は幅で上限)
  const visW = (x, f) => assistantLifeRoomVisH(x.face, f) * (x.box.r - x.box.l) * x.box.ar / (x.box.b - x.box.t);
  for (const x of items) { const w1 = visW(x, 1); if (w1 > 0) F = Math.min(F, (sw * 0.98) / w1); }
  const U = F * D.len;
  const topY = bed ? deskTop + 0.15 * U - U : deskTop + 0.2 * U - 1.8 * U; // 頭の高さは今までどおり(見せる範囲だけ下へ広げ、前の家具をその下へ下げる)
  return items.map((x, i) => {
    const cx = x0 + sw * (i + 0.5);
    const r = assistantLifeRoomPlace(x, F, topY, cx);
    // 助手のアップは前の家具に隠されない(2026-11-14 社長「机みたいのが前に出ちゃってる」): 見せる範囲を腰まで下へ広げ、前の家具は見せる範囲の下から始める
    const ext = bed ? 0 : ASSISTANT_LIFE_ROOM_STAND_EXT * U, ih = Math.max(1, r.height);
    return { left: r.left, top: r.top, width: r.width, height: r.height, clip: [r.clip[0], Math.max(0, r.clip[1] - ext)], fade: r.fade ? [r.fade[0] + ext / ih, Math.min(1, r.fade[1] + ext / ih)] : r.fade, cx, face: F, visTop: r.visTop, headTop: topY, frameBottom: r.frameBottom + ext, w: visW(x, F), U };
  });
};

// 立ち絵1人(①): 決まった場所 p に、部屋の色味の層と影を付けて置く
function AssistantLifeRoomFigure({ who, src, p, look, sleep = false, onPress = null, hop = 0 }) { // hop … 押すたびに増える番号(小さく跳ねる)
  // 夜に部屋が暗くなっても、起きている助手は暗くしない(2026-11-12 社長「起きてるのに夜だと暗くなる」)。夜の色味は寝ている助手だけ
  const night = look === 'night' && sleep, evening = look === 'evening';
  const tone = night ? 'linear-gradient(100deg,#ffd08a 0%,#c9c2ee 45%,#8a86c0 100%)'
    : evening ? 'linear-gradient(100deg,#fff6ec 0%,#fbeee4 60%,#f0dcd4 100%)'
    : 'linear-gradient(100deg,#ffffff 0%,#fbf5f3 60%,#efe3df 100%)';
  // 胸から上だけの絵(肩が絵の左右の端で切れている)は、左右のふちも薄く消す(2026-11-14 社長「表示の切るとこがへん」)
  const sideMask = sleep ? null : 'linear-gradient(to right,transparent 0,#000 7%,#000 93%,transparent 100%)';
  const fadeMask = p.fade ? `linear-gradient(to bottom,#000 ${(p.fade[0] * 100).toFixed(1)}%,transparent ${(p.fade[1] * 100).toFixed(1)}%)` : null;
  const box = { position: 'absolute', left: p.left, top: p.top, width: p.width, height: p.height,
    clipPath: `inset(${p.clip[0].toFixed(1)}px 0 ${p.clip[1].toFixed(1)}px 0)`, ...(fadeMask || sideMask ? { WebkitMaskImage: [fadeMask, sideMask].filter(Boolean).join(','), maskImage: [fadeMask, sideMask].filter(Boolean).join(','), WebkitMaskComposite: 'source-in', maskComposite: 'intersect' } : {}) };
  const shape = { WebkitMaskImage: `url(${src})`, WebkitMaskSize: '100% 100%', maskImage: `url(${src})`, maskSize: '100% 100%' };
  return (<>
    {sleep && <span aria-hidden="true" style={{ position: 'absolute', left: p.cx - p.w * 0.45, top: p.frameBottom - 30, width: p.w * 0.9, height: 26, borderRadius: '50%', background: 'radial-gradient(#0007,transparent 70%)', pointerEvents: 'none' }}/>}
    <div style={box} className={hop ? `rfl-hop${hop % 2}` : undefined} data-assistant-life-roomview-person={who.id} data-assistant-life-roomview-face={Math.round(p.face)} data-assistant-life-roomview-head={Math.round(p.headTop)}>
      <img src={src} alt="" draggable={false} data-assistant-life-roomview-fig={who.id} onClick={onPress || undefined}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', maxWidth: 'none', filter: `drop-shadow(0 0 .6px #2a1414cc)${sleep ? ' brightness(.6)' : ''}`, cursor: onPress ? 'pointer' : undefined }}/>
      {/* 寝顔の絵が無い人は、目の位置を測った絵のときだけ閉じた目(AssistantLifeSleepEyes が絵を見て決める) */}
      {sleep && <AssistantLifeSleepEyes pid={who.id} src={src} w={p.width} h={p.height} style={{ left: 0, top: 0, filter: 'brightness(.6)' }}/>}
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, ...shape, background: tone, mixBlendMode: 'multiply', pointerEvents: 'none' }}/>
    </div>
    {sleep && <span aria-hidden="true" style={{ position: 'absolute', left: p.cx + p.w * 0.2, top: p.visTop, fontSize: 18, pointerEvents: 'none' }}>💤</span>}
  </>);
}

// 前に置く家具(②)。CSS で描く(絵が届いたら差しかえる)。top は家具の天板の高さ
function AssistantLifeRoomFront({ kind, cx, top, w, items = [] }) {
  if (kind === 'bed') return (
    <div aria-hidden="true" data-assistant-life-roomview-front="bed" style={{ position: 'absolute', left: cx - w / 2, top, width: w, height: 92, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 46, borderRadius: '14px 14px 6px 6px', background: 'linear-gradient(#e0e7ff,#a5b4fc)', boxShadow: 'inset 0 -6px 0 #818cf8' }}/>
      <div style={{ position: 'absolute', left: -6, right: -6, top: 40, bottom: 0, borderRadius: 8, background: 'linear-gradient(#8a5a33,#5c3a1f)' }}/>
    </div>);
  if (kind === 'sofa') return (
    <div aria-hidden="true" data-assistant-life-roomview-front="sofa" style={{ position: 'absolute', left: cx - w / 2, top, width: w, height: 96, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 8, right: 8, top: 0, height: 52, borderRadius: '18px 18px 8px 8px', background: 'linear-gradient(#f9a8d4,#db2777)', boxShadow: 'inset 0 -8px 0 #be185d' }}/>
      <div style={{ position: 'absolute', left: -4, width: 34, top: 18, bottom: 6, borderRadius: 14, background: 'linear-gradient(#f472b6,#be185d)' }}/>
      <div style={{ position: 'absolute', right: -4, width: 34, top: 18, bottom: 6, borderRadius: 14, background: 'linear-gradient(#f472b6,#be185d)' }}/>
      <div style={{ position: 'absolute', left: 10, right: 10, top: 46, bottom: 0, borderRadius: 10, background: 'linear-gradient(#be185d,#831843)' }}/>
    </div>);
  return (
    <div aria-hidden="true" data-assistant-life-roomview-front="desk" style={{ position: 'absolute', left: cx - w / 2, top, width: w, height: 96, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 18, borderRadius: 6, background: 'linear-gradient(#c89060,#a06a3c)', boxShadow: '0 4px 6px #0005' }}/>
      <div style={{ position: 'absolute', left: 10, right: 10, top: 16, bottom: 0, borderRadius: '0 0 6px 6px', background: 'linear-gradient(#8a5a33,#6b4426)' }}/>
      {items.slice(0, 2).map((e, i) => <span key={i} style={{ position: 'absolute', [i ? 'right' : 'left']: 24, top: -30, fontSize: 28, lineHeight: 1 }}>{e}</span>)}
    </div>);
}

// 寝ているときのベッド(2026-11-08 社長「寝ている感じがしない」): 横から見たベッド(頭板・枕・掛け布団・脚)に、頭を横にして枕にのせる。
//   頭は立ち絵から「頭のてっぺんの少し上〜顎の少し下」だけを切り出して倒す(目の下で切らない)。首から下は掛け布団の下
const ASSISTANT_LIFE_ROOM_QUILT = Object.freeze({ mua: ['#fbcfe8', '#f472b6'], kiki: ['#ddd6fe', '#a78bfa'], momosuke: ['#fed7aa', '#fb923c'], dra: ['#bbf7d0', '#4ade80'], atsu: ['#fecaca', '#ef4444'], kyuko: ['#bae6fd', '#38bdf8'], sorashido: ['#fef08a', '#facc15'], erubin: ['#e2e8f0', '#94a3b8'] });
// 寝ているときの閉じた目(2026-11-08 社長「寝てるときは目を閉じるようにできないの？ どらちゃんは眼鏡だからそのままでいい」)。
//   寝顔の絵は無いので、ふつうの顔(normal)の絵の上に、まわりの肌の色で目をふさぎ、閉じたまぶたの線(下向きの弧)とまつ毛を描く。
//   描くのは目を開いた絵の みゅあ・きき・ももすけ・あつ・きゅうこ(ソラシドは元から目を閉じた絵、ドラは眼鏡 → 2026-11-11 から眼鏡を外した顔 ASSISTANT_LIFE_SLEEP_GLASSES、えるびんは社長「そのままでいい」)。
//   2026-11-11 社長「寝ているときに目を開けっぱなしの人がいる。えるびんだけそのままでいい」: みゅあ・きゅうこを足し、顔アイコン(face/)の絵の表も持つ。
//   ベッドだけでなく、家の部屋の顔・場面の立ち絵・地図の全身(寝ている姿が出る所すべて)に重ねる
//   eyes … [x, y, 幅, 高さ, 肌の色](絵の幅・高さに対する割合。左右の目)/ang … 顔の傾き(度)/line … まぶたの線の色。測り方: 絵を目盛りつきで切り出して手で読んだ
const ASSISTANT_LIFE_SLEEP_EYES = Object.freeze({
  kiki: { ang: -3, line: '#4a2030', eyes: [[0.4492, 0.4868, 0.0579, 0.0703, '#fccfc3'], [0.5592, 0.4766, 0.0579, 0.0664, '#fddbcf']] },
  momosuke: { ang: -17, line: '#5a3a28', eyes: [[0.4254, 0.4363, 0.0918, 0.0781, '#e8b8b2'], [0.5967, 0.3836, 0.0918, 0.0859, '#fcece4']] },
  atsu: { ang: -27, line: '#3a1f2a', eyes: [[0.4188, 0.3125, 0.0768, 0.0391, '#efa696'], [0.5661, 0.2553, 0.0911, 0.0342, '#f9ccb8']] },
  mua: { ang: 8, line: '#5a3a2a', eyes: [[0.46, 0.334, 0.043, 0.048, '#fef3e7'], [0.524, 0.347, 0.032, 0.046, '#fae2d3']] },
  kyuko: { ang: -10, line: '#4a2418', eyes: [[0.342, 0.415, 0.117, 0.072, '#f9c7b0'], [0.579, 0.383, 0.142, 0.075, '#fbd6bf']] },
});
// 顔アイコン(face の ◯◯_normal の絵)の目。上の全身の表を、顔アイコンの切り方(tools/assistant/face-icons-crops.json)で移した値(2026-12-24)
const ASSISTANT_LIFE_SLEEP_EYES_FACE = Object.freeze({
  mua: { ang: 8, line: '#5a3a2a', eyes: [[0.288, 0.543, 0.134, 0.1, '#fef3e7'], [0.488, 0.57, 0.1, 0.096, '#fae2d3']] },
  kiki: { ang: -3, line: '#4a2030', eyes: [[0.387, 0.599, 0.111, 0.09, '#fccfc3'], [0.598, 0.586, 0.111, 0.085, '#fddbcf']] },
  momosuke: { ang: -17, line: '#5a3a28', eyes: [[0.387, 0.604, 0.117, 0.099, '#e8b8b2'], [0.604, 0.537, 0.117, 0.109, '#fcece4']] },
  atsu: { ang: -27, line: '#3a1f2a', eyes: [[0.374, 0.582, 0.095, 0.065, '#efa696'], [0.557, 0.488, 0.113, 0.057, '#f9ccb8']] },
  kyuko: { ang: -10, line: '#4a2418', eyes: [[0.319, 0.663, 0.141, 0.117, '#f9c7b0'], [0.602, 0.609, 0.180, 0.112, '#fbd6bf']] },
});
// 社長が描いた寝顔(2026-11-11 社長「寝顔こっちでつくる」→ 7枚・「絵をそのまま使う」): 寝ているあいだは、上半身の寝顔の絵をまるごと出す。
//   tools/assistant/life-sleep-faces-make.js が、元の絵と同じ大きさ・同じ顔の位置で、同じフォルダに ◯◯_sleep.PNG として置く(着せ替えの見分け・顔の位置の表がそのまま使える)
//   全身(地図・場面の立ち絵・ベッド)は assistantLifeSleepSrc で絵を差し替える。顔アイコン(家の部屋の顔)は、顔の絵の部品が絵のパスを受け取らないので、上から重ねる
//   絵の無い助手(ドラ・えるびん・ソラシド)と、絵の無い着せ替えは、いままでどおり下の SVG の閉じた目
const ASSISTANT_LIFE_SLEEP_ART = Object.freeze(new Set([
  'atsu_normal.PNG', 'face/atsu_normal.PNG', 'kiki_normal.PNG', 'face/kiki_normal.PNG', 'halloween/kiki_normal.PNG', 'halloween/face/kiki_normal.PNG',
  'kyuko_normal.PNG', 'face/kyuko_normal.PNG', 'myua_normal.PNG', 'face/myua_normal.PNG',
  'card-master/myua_normal.PNG', 'card-master/face/myua_normal.PNG', 'halloween/myua_normal.PNG', 'halloween/face/myua_normal.PNG',
  'sorashido_normal.PNG', 'face/sorashido_normal.PNG', // 2026-11-15 ソラシド『馬骨』の寝顔(社長から)
  'momosuke_normal.PNG', 'face/momosuke_normal.PNG', 'halloween/momosuke_normal.PNG', 'halloween/face/momosuke_normal.PNG',
  'winter/kyuko_normal.PNG', 'winter/face/kyuko_normal.PNG', // きゅうこ『冬の装い』の寝顔(2026-11-19 部屋の画面で、冬服に SVG の目がずれて重なっていた)
  'twintail/kiki_normal.PNG', 'twintail/face/kiki_normal.PNG', // きき『ツインテール』の寝顔(2026-11-20)
  'santa/myua_normal.PNG', 'santa/face/myua_normal.PNG', // みゅあ『サンタ』の寝顔(2026-11-25・寝顔の全身から作った)
  'santa/kiki_normal.PNG', 'santa/face/kiki_normal.PNG', // きき『サンタ』の寝顔(2026-11-25・寝顔の全身から作った)
  'santa/momosuke_normal.PNG', 'santa/face/momosuke_normal.PNG', // ももすけ『サンタ』の寝顔(2026-11-25・座った姿の寝顔の絵から作った)
  'santa/sorashido_normal.PNG', 'santa/face/sorashido_normal.PNG', // ソラシド『探偵』の寝顔(2026-11-25・立ったままうとうとする絵から作った)
  'santa/atsu_normal.PNG', 'santa/face/atsu_normal.PNG', // あつ『探偵』の寝顔(2026-11-25・立ったまま目を閉じた絵から作った)
  'santa/erubin_normal.PNG', 'santa/face/erubin_normal.PNG', // えるびん『クリスマス』の寝顔(2026-11-25・プレゼント箱に座った寝顔の絵から作った)
  'santa/kyuko_normal.PNG', 'santa/face/kyuko_normal.PNG', // きゅうこ『クリスマス』の寝顔(2026-11-25・プレゼント箱に座った寝顔の絵から作った)
  'santa/dra_normal.PNG', 'santa/face/dra_normal.PNG', // ドラ『クリスマス』の寝顔(2026-11-25・顔だけの寝顔の絵から作った。眼鏡を外す SVG は重ねない)
]));
// SVG の閉じた目・眼鏡を外した顔は、その目の位置の表を測った絵(その助手の ふだんの服の全身 / 顔アイコン)にだけ重ねる。
//   着替え・立ち絵(stand-*)・全身画など別の絵では位置がちがい、ずれた目が出る(2026-11-19 社長「寝顔じゃない顔を無理やり寝顔にしようとしてる」)。ずれた目を出すより出さない
function assistantLifeSleepMeasured(pid, src) {
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  if (!who || !who.imagePrefix || !who.imageDir) return null;
  const s0 = String(src || '').replace(/[?#].*$/, ''), base = `${who.imageDir}/`, i = s0.indexOf(base);
  const rel = i >= 0 ? s0.slice(i + base.length).replace(/\.webp$/, '.PNG') : ''; // 胸像は WebP(r1126-119 追記1)。表の名前(.PNG)で比べる
  return rel === `${who.imagePrefix}_normal.PNG` ? 'full' : rel === `face/${who.imagePrefix}_normal.PNG` ? 'face' : null;
}
// その絵(ふつうの顔 normal)に社長の寝顔の絵があれば、その絵のパス。無ければ null
function assistantLifeSleepArt(pid, src) {
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  const s0 = String(src || '').replace(/[?#].*$/, ''), dir = who && who.imageDir ? `${who.imageDir}/` : null;
  // WebP にした服の絵(assistantArtFile)も、表の名前(.PNG)で引く
  const rel = dir && s0.includes(dir) ? s0.slice(s0.indexOf(dir) + dir.length).replace(/\.webp$/, '.PNG') : null;
  const out = rel && ASSISTANT_LIFE_SLEEP_ART.has(rel) ? `${dir}${rel.replace(/_normal\.PNG$/, '_sleep.PNG')}` : null;
  return out && typeof assistantArtFile === 'function' ? assistantArtFile(out) : out;
}
// 寝ているときに出す全身の絵: 社長の寝顔の絵があればそれ、無ければ元の絵のまま。
//   起きているときの全身の絵が別の場所(全身画など)を指す助手もいるので、見つからないときは顔アイコン(ふつうの顔)のパスから、どの服の寝顔かを割り出す(…/face/◯◯_normal.PNG → …/◯◯_sleep.PNG)
const assistantLifeSleepSrc = (pid, src) => {
  const a = assistantLifeSleepArt(pid, src); if (a) return a;
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  const face = who && typeof assistantFaceImage === 'function' ? assistantFaceImage(who, 'normal') : null;
  const f = face ? assistantLifeSleepArt(pid, String(face).replace(/\/face\/([^/]+)$/, '/$1')) : null;
  return f || src;
};
// 眼鏡の人の寝顔(2026-11-11 社長「ドラはメガネ外してメガネをどこかに置いてメガネ3の字になってるみたいにできる？」)。
//   元の絵は描き直さず、眼鏡(レンズ・つる・鼻あて)を肌の色の太い線でふさぎ、「3」の字の目を重ねる。外した眼鏡はそばに置く(AssistantLifeSleepGlassesPut)。
//   cover … 肌でふさぐ線 [x1, y1, x2, y2, 太さ](絵の幅に対する割合。始点=終点は丸)/eyes … 3の字の目 [中心x, 中心y, 幅, 高さ]/lw … 目の線の太さ。測り方は閉じた目と同じ
const ASSISTANT_LIFE_SLEEP_GLASSES = Object.freeze({
  dra: { skin: '#f6be96', line: '#372a24', lens: '#b2bdc6',
    full: { lw: 0.034, cover: [[0.35, 0.44, 0.35, 0.44, 0.2], [0.622, 0.437, 0.622, 0.437, 0.19], [0.42, 0.435, 0.56, 0.43, 0.07], [0.225, 0.435, 0.28, 0.435, 0.06], [0.69, 0.43, 0.757, 0.419, 0.075], [0.685, 0.372, 0.7, 0.362, 0.05]],
      eyes: [[0.355, 0.445, 0.075, 0.105], [0.615, 0.44, 0.075, 0.105]] },
    face: { lw: 0.04, cover: [[0.319, 0.532, 0.319, 0.532, 0.238], [0.649, 0.528, 0.649, 0.528, 0.234], [0.411, 0.523, 0.569, 0.519, 0.08], [0.181, 0.519, 0.234, 0.523, 0.076], [0.728, 0.523, 0.791, 0.505, 0.084], [0.723, 0.453, 0.746, 0.435, 0.062]],
      eyes: [[0.322, 0.536, 0.088, 0.123], [0.639, 0.532, 0.088, 0.123]] } },
});
// その絵に「眼鏡を外した寝顔」を重ねられるか(その助手のふつうの顔の絵のときだけ。着替えなど別の絵では位置がちがう)
function assistantLifeSleepGlassesDef(pid, src) {
  const g = ASSISTANT_LIFE_SLEEP_GLASSES[pid], who = typeof assistantById === 'function' ? assistantById(pid) : null;
  if (!g || !who || !assistantLifeSleepMeasured(pid, src)) return null;
  return g;
}
// 外してそばに置いた眼鏡(つるをたたんだ形)。gw … 眼鏡の幅(px)。置けるのは眼鏡を外した寝顔が出るときだけ
function AssistantLifeSleepGlassesPut({ pid, src, gw, style }) {
  const g = assistantLifeSleepGlassesDef(pid, src); if (!g || !(gw > 0)) return null;
  const W = gw * 1.2, H = gw * 0.72, x = W / 2, y = H * 0.56, r = gw * 0.2, lw = Math.max(1.1, gw * 0.075), c1 = x - gw * 0.27, c2 = x + gw * 0.27;
  return (
    <svg aria-hidden="true" data-assistant-life-sleep-glasses-put={pid} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', overflow: 'visible', pointerEvents: 'none', ...style }}>
      <ellipse cx={x} cy={y + r * 1.25} rx={gw * 0.56} ry={r * 0.3} fill="#000" opacity=".22"/>
      <path d={`M${c1 - r},${y - r * 0.2} L${c1 - r - gw * 0.02},${y - r * 1.05} L${c2 + r * 0.2},${y - r * 1.3}`} fill="none" stroke={g.line} strokeWidth={lw * 0.8} strokeLinecap="round" strokeLinejoin="round" opacity=".85"/>
      <path d={`M${c2 + r},${y - r * 0.2} L${c2 + r + gw * 0.02},${y - r * 1.05}`} fill="none" stroke={g.line} strokeWidth={lw * 0.8} strokeLinecap="round" opacity=".85"/>
      {[c1, c2].map((c, i) => (<g key={i}>
        <ellipse cx={c} cy={y} rx={r} ry={r * 0.95} fill={g.lens} stroke={g.line} strokeWidth={lw}/>
        <path d={`M${c - r * 0.45},${y - r * 0.1} l${r * 0.4},${-r * 0.45}`} fill="none" stroke="#fff" strokeWidth={lw * 0.6} strokeLinecap="round" opacity=".8"/></g>))}
      <path d={`M${c1 + r},${y - r * 0.1} Q${x},${y - r * 0.5} ${c2 - r},${y - r * 0.1}`} fill="none" stroke={g.line} strokeWidth={lw} strokeLinecap="round"/>
    </svg>);
}
function AssistantLifeSleepGlassesOff({ g, pid, isFace, w, h, style }) {
  const d = isFace ? g.face : g.full;
  const three = (cx, cy, s, eh) => { const X = v => (cx + v * s).toFixed(2), Y = v => (cy + v * eh).toFixed(2);
    return `M${X(-0.45)},${Y(-0.5)} C${X(0.6)},${Y(-0.62)} ${X(0.6)},${Y(-0.04)} ${X(-0.12)},${Y(-0.02)} C${X(0.7)},${Y(0)} ${X(0.62)},${Y(0.62)} ${X(-0.5)},${Y(0.5)}`; };
  return (
    <svg data-assistant-life-roomview-sleep-eyes={pid} data-assistant-life-sleep-glasses-off={pid} width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', overflow: 'visible', pointerEvents: 'none', ...style }}>
      {d.cover.map(([x1, y1, x2, y2, t], i) => <path key={i} d={`M${x1 * w},${y1 * h} L${x2 * w + 0.01},${y2 * h}`} fill="none" stroke={g.skin} strokeWidth={t * w} strokeLinecap="round"/>)}
      {d.eyes.map(([cx, cy, ew, eh], i) => <path key={`e${i}`} d={three(cx * w, cy * h, ew * w, eh * h)} fill="none" stroke={g.line} strokeWidth={Math.max(1, d.lw * w)} strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>);
}
function AssistantLifeSleepEyes({ pid, src, w, h, style }) {
  // SVG の目・メガネを外した顔は、顔アイコンの置き方(15-face-fit.jsx)と同じだけ動かす。寝顔の絵(_sleep.PNG)は、その絵の置き方が同じ表にある
  const over = typeof faceFitOverStyle === 'function' ? { ...style, ...faceFitOverStyle(src, w, h) } : style;
  const gl = assistantLifeSleepGlassesDef(pid, src);
  if (gl) return <AssistantLifeSleepGlassesOff g={gl} pid={pid} isFace={/\/face\//.test(String(src || ''))} w={w} h={h} style={over}/>;
  // すでに社長の寝顔の絵を出している(全身を差し替えた)ときは何も重ねない
  if (/_sleep\.(?:PNG|webp)/i.test(String(src || ''))) return null;
  {
    const art = assistantLifeSleepArt(pid, src);
    if (art) {
      // 顔アイコン: 社長の寝顔の絵(上半身まるごと)を上から重ねる。立ち絵の影(drop-shadow)は付けない(まわりに暗い輪が出る)
      const filter = style && style.filter ? String(style.filter).replace(/drop-shadow\((?:[^()]|\([^()]*\))*\)/g, '').trim() || undefined : undefined;
      // 顔アイコンの枠の中(半透明の黒)では、下の起きている顔が寝顔のすき間から透けないよう、後ろを暗く塗る
      //   (2026-11-15 r1115-108 あつの顔を新しい全身画から作り直したら、古い絵の寝顔と王冠の位置がずれて透けた)
      const isFaceIcon = /\/face\//.test(String(src || ''));
      return <img data-assistant-life-roomview-sleep-eyes={pid} src={art} data-face-small={isFaceIcon && typeof faceFitSmall === 'function' && faceFitSmall(w + 4) ? '1' : undefined} alt="" aria-hidden="true" draggable={false}
        style={{ position: 'absolute', width: w, height: h, maxWidth: 'none', pointerEvents: 'none', ...(isFaceIcon ? { background: '#16122a', borderRadius: '18%' } : {}), ...style, filter }}/>;
    }
  }
  const isFace = /\/face\//.test(String(src || ''));
  const def = (isFace ? ASSISTANT_LIFE_SLEEP_EYES_FACE : ASSISTANT_LIFE_SLEEP_EYES)[pid];
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  // 着替えなど別の絵では目の位置がちがうので描かない(その助手のふつうの顔の絵のときだけ)
  if (!def || !who || !assistantLifeSleepMeasured(pid, src)) return null;
  const fid = `mhlse-${pid}${isFace ? '-f' : ''}`;
  return (
    <svg data-assistant-life-roomview-sleep-eyes={pid} width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', overflow: 'visible', pointerEvents: 'none', ...over }}>
      <defs><filter id={fid} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={Math.max(0.6, w * 0.006)}/></filter></defs>
      {def.eyes.map(([fx, fy, fw, fh, skin], i) => {
        const cx = fx * w, cy = fy * h, ew = fw * w, eh = fh * h;
        const outer = i === 0 ? -1 : 1; // 外側(見て左の目は左・右の目は右)
        const lw = Math.max(1.1, eh * 0.11);
        const lid = `M${cx - ew * 0.5},${cy} Q${cx},${cy + eh * 0.42} ${cx + ew * 0.5},${cy}`;
        const ox = cx + outer * ew * 0.42, oy = cy + eh * 0.08;
        return (
          <g key={i} transform={`rotate(${def.ang} ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy + eh * 0.04} rx={ew * 0.6} ry={eh * 0.62} fill={skin} filter={`url(#${fid})`}/>
            <ellipse cx={cx} cy={cy + eh * 0.04} rx={ew * 0.54} ry={eh * 0.54} fill={skin}/>
            <path d={lid} fill="none" stroke={def.line} strokeWidth={lw} strokeLinecap="round"/>
            {[0, 1, 2].map(k => <path key={k} d={`M${ox - outer * k * ew * 0.12},${oy + k * eh * 0.07} l${outer * ew * (0.14 - k * 0.02)},${eh * (0.16 + k * 0.03)}`} fill="none" stroke={def.line} strokeWidth={lw * 0.8} strokeLinecap="round"/>)}
          </g>); })}
    </svg>);
}

// 寝顔の絵が元の絵とちがう姿の組(クリスマスの服の寝顔は、座った姿・うつむいた姿の別の絵)の顔の点。寝顔の絵の見えている体で測った(r1205-009・目盛りつきで切り出して手で読んだ)。
//   キーは絵の置き場所(◯◯ は助手の絵の接頭辞)。top は頭のてっぺん(帽子を除く。ももすけは大きな帽子の下の髪が目から遠く、枠の外へ顔が出たので、目から顔0.6個ぶん上に置いた)。m は、元の絵の m に「目から顎の長さ」の比を掛けたもの(元の絵と顔の大きさがそろう)(ももすけは並べて見て顔が大きかったので 0.6 に)。ドラは顔だけの絵(head)。
//   ここに無い寝顔の絵は、元の絵と同じキャンバス・同じ顔の位置なので、元の絵の顔の表と見えている体を使う
const ASSISTANT_LIFE_SLEEP_FACE = Object.freeze({
  'santa/atsu': { top: 0.011, eye: 0.124, chin: 0.158, m: 0.28 },
  'santa/erubin': { top: 0.071, eye: 0.150, chin: 0.206, m: 0.424 },
  'santa/momosuke': { top: 0.19, eye: 0.279, chin: 0.33, m: 0.6 },
  'santa/kyuko': { top: 0.09, eye: 0.201, chin: 0.247, m: 0.342 },
  'santa/sorashido': { top: 0.011, eye: 0.124, chin: 0.165, m: 0.32 },
  'santa/dra': { head: true, top: 0.25, eye: 0.49, chin: 0.80, m: 1.42 },
});
const assistantLifeSleepFaceOwn = (src) => { const m = /\/assistant\/((?:[a-z0-9-]+\/)?[a-z]+)_sleep\.(?:png|webp)/i.exec(String(src || '')); return m ? ASSISTANT_LIFE_SLEEP_FACE[m[1]] || null : null; };
// 寝顔の絵(…/◯◯_sleep.webp)の元の絵(…/◯◯_normal.webp)。寝顔の絵でなければ null
const assistantLifeSleepBaseSrc = (src) => { const s = String(src || ''); return /_sleep\.(png|webp)(?:[?#].*)?$/i.test(s) ? s.replace(/_sleep\.(png|webp)/i, '_normal.$1') : null; };
function AssistantLifeRoomBed({ id, W, floorY, sleepers = [], look, art = false }) { // art … 立体で焼いたベッドと布団(新しい見た目・寝顔の大きさと布団の位置は同じ計算)
  const bw = Math.min(W * 0.8, 340), left = W / 2 - bw / 2, bottom = floorY + 58, mattTop = bottom - 50;
  const quilt = ASSISTANT_LIFE_ROOM_QUILT[id] || ASSISTANT_LIFE_ROOM_QUILT.mua;
  const pillow = { left: left + 22, top: mattTop - 20, w: Math.min(110, bw * 0.34), h: 36 };
  const [boxes, setBoxes] = React.useState({});
  const items = sleepers.map(pid => { const a = assistantById(pid); if (!a) return null; const src = assistantLifeSleepSrc(pid, assistantFullImage(a, 'normal')); const own = assistantLifeSleepFaceOwn(src); return { pid, who: a, src, own: !!own, face: own || assistantLifeRoomFaceOf(pid, src) }; }).filter(Boolean);
  const key = items.map(x => x.src).join('|');
  // 寝顔の絵(◯◯_sleep)は、元の絵(◯◯_normal)と同じ縦横の比のキャンバスに同じ顔の位置で描いてある(life-sleep-faces-make.js)が、透けていない範囲(見えている体)は元の絵とちがう。
  //   顔の表(目・顎の高さ)は元の絵の見えている体で測ってあるので、比が同じ組は元の絵の範囲を使う(r1205-009: 寝顔の絵の範囲で置いて、顔が 0.6〜1.4倍にばらついていた)
  const boxOf = (src) => (typeof assistantLifeStandBox === 'function' ? assistantLifeStandBox(src) : Promise.resolve(null));
  React.useEffect(() => { let alive = true; Promise.all(items.map(x => { const base = x.own ? null : assistantLifeSleepBaseSrc(x.src); return Promise.all([boxOf(x.src), base ? boxOf(base) : null]).then(([b, nb]) => (b && nb && Math.abs(nb.ar - b.ar) / b.ar < 0.02 ? nb : b)); })).then(bs => { if (!alive) return; const o = {}; items.forEach((x, i) => { o[x.src] = bs[i] || { t: 0, b: 1, l: 0, r: 1, ar: 0.7 }; }); setBoxes(o); }); return () => { alive = false; }; }, [key]);
  const F = Math.min(30, W * 0.078); // 顔の大きさ(m=1 の人の目から顎)。閉じた目が見える大きさ
  const night = look === 'night';
  // 寝ている頭の置き場所(枠・絵・縮め)と、倒したあとの目・顎・頭のてっぺんの横の位置(px)。掛け布団の端と高さを、この顎と頭の長さに合わせる(r1205-009)
  const heads = items.map((x, i) => {
    const box = boxes[x.src]; if (!box) return null;
    const r = assistantLifeRoomPlace({ ...x, box }, F, 0, 0);
    const U = r.U || F * 2.63;
    const cw0 = U * 1.2, ch0 = U * 1.32; // 頭の絵の大きさ(これまでの枠)。頭の位置はここから決める
    // 枠は頭より広く取り、四角い切れ目を見せない(2026-11-14 社長「寝てるときの表示も上が切れてた」: 頭の上の飾り・角・髪が枠の上で四角く切れていた)。
    //   上へ 0.38U・左右へ 0.18U ずつ広げ、枠の縁を広く薄く消す(広げすぎると絵の髪・羽まで出て頭が大きく見える・2026-11-15 社長)。頭の位置は変えない(広げた分だけ枠の中心をずらす)
    const ex = 0.38 * U, ey = 0.18 * U, cw = cw0 + ey * 2, ch = ch0 + ex, y0 = -0.22 * U - ex;
    // 倒すと縦横が入れかわる(見た目の幅 ch・高さ cw)。頭の後ろを枕の左端に、下端を枕の6割の高さに沈める
    const cx = pillow.left + ch0 / 2 + 2 + i * 14 - ex / 2, cy = pillow.top + pillow.h * 0.6 - cw0 / 2 - i * 6;
    const imgLeft = r.left + cw / 2;
    // 寝顔の絵が大きすぎて布団・家具にはみ出す(2026-11-15 社長 r1115-005)ので、見えている部分の高さが 2.0U を超える絵は目の位置で縮めていた。
    //   2026-12-05 社長「寝るときのみゅあのサイズ感がわるい」(r1205-009): 縮めると顔まで 0.3〜0.6倍になり、みゅあ(0.62)・サンタの服(0.3〜0.4)・ハロウィン(0.47)の頭だけ小さく浮いていた。
    //   いまは枠(cw×ch)の外を消しているので、はみ出しは枠が止める。顔の大きさは顔の表(目〜顎)どおりのまま、縮めない
    const k = 1;
    const eyeOrigin = `${(((box.l + box.r) / 2) * 100).toFixed(1)}% ${((box.t + (x.face.eye || 0.33) * (box.b - box.t)) * 100).toFixed(1)}%`;
    const shrink = k < 0.999 ? { transform: `scale(${k.toFixed(3)})`, transformOrigin: eyeOrigin } : {};
    // 倒した頭の目・顎・てっぺんの横の位置: 枠の中の縦の位置 dy(枠の真ん中から)が、-78度まわすと横へ dy×0.978 になる(顔の横の真ん中は枠の真ん中)
    const vis = (box.b - box.t) * r.height, imgTop = r.top - y0, eyeF = x.face.eye || 0.33;
    const chinF = Number.isFinite(x.face.chin) ? x.face.chin : Math.min(1, eyeF + (eyeF - (x.face.top || 0)) * 0.9); // 顔だけの絵(ドラ)は顎の点が無い
    const yAt = (f) => imgTop + (box.t + eyeF * (box.b - box.t)) * r.height + (f - eyeF) * vis * k - ch / 2;
    const S = Math.sin(78 * Math.PI / 180);
    // 顎の側(布団の側)の消え方: 前は枠の下の端まで薄く残し、首・肩が布団の上の空中に半透明で見えていた(2026-12-05 社長「透けてる？」)。
    //   顎の少し先で消し切る(その先の体は布団の下)。消え始めはこれまでの位置か、顎の手前の早いほう
    const chinPct = Math.max(30, Math.min(100, ((yAt(chinF) + ch / 2) / ch) * 100));
    const fadeEnd = Math.min(100, chinPct + 2), fadeStart = Math.min(((0.82 * ch0 + ex) / ch) * 100, fadeEnd - 7);
    const fadeAt = `${fadeStart.toFixed(1)}%`;
    const feather = `linear-gradient(to right,transparent,#000 22%,#000 78%,transparent),linear-gradient(to bottom,transparent,#000 20%,#000 ${fadeAt},transparent ${fadeEnd.toFixed(1)}%)`;
    return { x, i, box, r, cw, ch, y0, cx, cy, fadeAt, feather, imgLeft, shrink, k, eyeX: cx + yAt(eyeF) * S, chinX: cx + yAt(chinF) * S, topX: cx + yAt(x.face.top || 0) * S };
  }).filter(Boolean);
  return (
    <div aria-hidden="true" data-assistant-life-roomview-front="bed" className="pointer-events-none absolute inset-0">
      {art ? <img className="rfl-bed" src={rflRoomSrc(id, 'bed', night ? 'night' : 'day')} alt="" draggable={false} decoding="async" style={{ left: left - bw * 0.032, top: bottom + 8 - 250, width: bw * 1.064, height: 250 }}/> : <>
      {/* 床の影・脚 */}
      <span style={{ position: 'absolute', left: left - 6, top: bottom - 6, width: bw + 12, height: 18, borderRadius: '50%', background: 'radial-gradient(#0007,transparent 70%)' }}/>
      {[left + 8, left + bw - 20].map((x, i) => <span key={i} style={{ position: 'absolute', left: x, top: bottom - 14, width: 12, height: 16, borderRadius: 3, background: '#5c3a1f' }}/>)}
      {/* 頭板(左)と足板(右) */}
      <span style={{ position: 'absolute', left, top: mattTop - 64, width: 18, height: 118, borderRadius: '9px 9px 3px 3px', background: 'linear-gradient(90deg,#a06a3c,#7a4a2a)', boxShadow: '2px 0 4px #0004' }}/>
      <span style={{ position: 'absolute', left: left + bw - 16, top: mattTop - 22, width: 16, height: 76, borderRadius: '8px 8px 3px 3px', background: 'linear-gradient(90deg,#a06a3c,#7a4a2a)' }}/>
      {/* 敷き布団の台 */}
      <span style={{ position: 'absolute', left: left + 14, top: mattTop + 18, width: bw - 26, height: 26, borderRadius: 4, background: 'linear-gradient(#8a5a33,#6b4426)' }}/>
      <span style={{ position: 'absolute', left: left + 14, top: mattTop + 2, width: bw - 26, height: 20, borderRadius: 6, background: '#f8fafc' }}/>
      {/* 枕 */}
      <span data-assistant-life-roomview-pillow style={{ position: 'absolute', left: pillow.left, top: pillow.top, width: pillow.w, height: pillow.h, borderRadius: 16, background: 'linear-gradient(#ffffff,#e2e8f0)', boxShadow: 'inset 0 -4px 0 #cbd5e1, 0 2px 3px #0003' }}/>
      </>}
      {/* 眼鏡の人が寝ているときは、頭板の横の小さな台に外した眼鏡を置く(2026-11-11 社長) */}
      {items.filter(x => assistantLifeSleepGlassesDef(x.pid, x.src)).slice(0, 1).map(x => { const tw = Math.min(34, Math.max(24, left - 6)), tx = left - tw - 1, ty = mattTop - 12; return (
        <span key={`g-${x.pid}`} data-assistant-life-roomview-nightstand={x.pid}>
          <span style={{ position: 'absolute', left: tx + tw * 0.38, top: ty + 4, width: tw * 0.24, height: bottom - ty - 4, borderRadius: 2, background: 'linear-gradient(90deg,#8a5a33,#6b4426)' }}/>
          <span style={{ position: 'absolute', left: tx + tw * 0.14, top: bottom - 3, width: tw * 0.72, height: 5, borderRadius: 3, background: '#5c3a1f' }}/>
          <span style={{ position: 'absolute', left: tx, top: ty, width: tw, height: 7, borderRadius: 4, background: 'linear-gradient(#c89060,#a06a3c)', boxShadow: '0 2px 3px #0005' }}/>
          <AssistantLifeSleepGlassesPut pid={x.pid} src={x.src} gw={tw * 0.74} style={{ left: tx + tw * 0.055, top: ty - tw * 0.74 * 0.6, filter: night ? 'brightness(.78)' : undefined }}/>
        </span>); })}
      {/* 寝ている頭(倒して枕の上) */}
      {heads.map(({ x, r, cw, ch, y0, cx, cy, feather, imgLeft, shrink, k }) => {
        return (
          <div key={x.pid} data-assistant-life-roomview-sleeper={x.pid} data-sleep-k={k.toFixed(2)} style={{ position: 'absolute', left: cx - cw / 2, top: cy - ch / 2, width: cw, height: ch, transform: 'rotate(-78deg)', transformOrigin: '50% 50%',
            WebkitMaskImage: feather, maskImage: feather, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' }}>
            {art ? <RfLifePic src={x.src} px={Math.ceil(r.height * rflDpr() / 64) * 64} style={{ position: 'absolute', left: imgLeft, top: r.top - y0, width: r.width, height: r.height, maxWidth: 'none', ...shrink, filter: `saturate(.9) brightness(${night ? 0.74 : 0.92})` }}/>
              : <img src={x.src} alt="" draggable={false} style={{ position: 'absolute', left: imgLeft, top: r.top - y0, width: r.width, height: r.height, maxWidth: 'none', ...shrink, filter: `saturate(.9) brightness(${night ? 0.72 : 0.9})` }}/>}
            <AssistantLifeSleepEyes pid={x.pid} src={x.src} w={r.width} h={r.height} style={{ left: imgLeft, top: r.top - y0, ...shrink, filter: `saturate(.9) brightness(${night ? 0.72 : 0.9})` }}/>
          </div>); })}
      {/* 掛け布団(2026-11-08 社長「布団を膨らませて顔にちょっとかかる感じに」): 肩・体・足のふくらみのある形で、顔の下半分〜目のあたりまでかぶせる(髪と頭のてっぺんは見せる) */}
      {(() => {
        const U = U0(F);
        const h0 = heads[0];
        // 布団の顔の側の端は、その子の目と顎の間(目は見せ、口もと〜顎に少しかかる)。2026-12-05 社長「寝るときのみゅあのサイズ感がわるい」(r1205-009):
        //   それまでは全員同じ所(頭の左から 1.0U)で切っていて、目の低い絵(きき)は顔がまるごと布団の下・顔の小さい絵は頭だけ浮いて見えた
        const qx = h0 ? h0.eyeX + 0.6 * (h0.chinX - h0.eyeX) : pillow.left + pillow.w * 0.62;
        // 胴体(胸〜腰)がいちばん高く、腰で少し下がり、ひざの山・すねで下がり・足先でまたふくらむ(2026-11-08 社長「足の方とか胴体分を意識して膨らませたい」)
        //   いちばん高い所は、敷き布団から頭の長さ(てっぺん〜顎)の 0.95倍(r1205-009: 頭の上の端まであって、布団だけ大きく頭が小さく見えた)
        const Lh = h0 ? Math.min(U * 0.8, Math.max(U * 0.4, h0.chinX - h0.topX)) : U * 0.6; // 髪の高い子(あつのクリスマス)で山ばかり高くならないよう 0.8U まで
        const qTop = items.length ? mattTop + 2 - 0.95 * Lh : mattTop - 30;
        const qw = Math.max(60, left + bw - 14 - qx), qh = Math.max(50, mattTop + 34 - qTop);
        const pid = `mhlq-${id}`;
        const X = (r) => (qw * r).toFixed(1), Y = (r) => (qh * r).toFixed(1);
        const d = `M0,${qh} L0,${Y(0.42)} Q0,${Y(0.3)} ${X(0.05)},${Y(0.28)}`
          + ` C${X(0.1)},${Y(0.26)} ${X(0.12)},${Y(0.06)} ${X(0.22)},${Y(0.02)}`   // 肩から胸へ
          + ` C${X(0.32)},${Y(-0.01)} ${X(0.4)},${Y(0.04)} ${X(0.46)},${Y(0.16)}`  // 胸〜腰のいちばん高いふくらみ
          + ` C${X(0.5)},${Y(0.24)} ${X(0.54)},${Y(0.26)} ${X(0.58)},${Y(0.22)}`   // 腰のくぼみ
          + ` C${X(0.64)},${Y(0.12)} ${X(0.7)},${Y(0.1)} ${X(0.75)},${Y(0.18)}`    // ひざの山
          + ` C${X(0.79)},${Y(0.26)} ${X(0.83)},${Y(0.34)} ${X(0.87)},${Y(0.3)}`   // すね
          + ` C${X(0.9)},${Y(0.18)} ${X(0.96)},${Y(0.14)} ${X(0.99)},${Y(0.3)}`    // 足先のふくらみ
          + ` L${qw},${Y(0.62)} L${qw},${qh} Z`;
        // しわ(くぼみから下へ流れる影)
        const folds = [[0.5, 0.24, 0.47, 0.75], [0.8, 0.3, 0.82, 0.8], [0.6, 0.2, 0.66, 0.6], [0.2, 0.06, 0.16, 0.5]];
        if (art) return <img className="rfl-bed" data-assistant-life-roomview-quilt src={rflRoomSrc(id, 'quilt', night ? 'night' : 'day')} alt="" draggable={false} decoding="async" style={{ left: qx - qw * 0.02, top: mattTop + 40 - qh * 1.2, width: qw * 1.04, height: qh * 1.2 }}/>;
        return (
          <svg data-assistant-life-roomview-quilt width={qw} height={qh} viewBox={`0 0 ${qw} ${qh}`} style={{ position: 'absolute', left: qx, top: qTop, overflow: 'visible', filter: 'drop-shadow(0 4px 5px #0006)' }}>
            <defs>
              <pattern id={pid} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill={quilt[0]}/><rect width="2" height="14" fill={quilt[1]} opacity=".45"/></pattern>
              <linearGradient id={`${pid}-s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42"/><stop offset=".45" stopColor="#fff" stopOpacity="0"/><stop offset=".8" stopColor="#000" stopOpacity=".12"/><stop offset="1" stopColor="#000" stopOpacity=".3"/></linearGradient>
            </defs>
            <path d={d} fill={`url(#${pid})`}/>
            <path d={d} fill={`url(#${pid}-s)`}/>
            {folds.map(([x1, y1, x2, y2], i) => <path key={i} d={`M${X(x1)},${Y(y1)} Q${X((x1 + x2) / 2 + 0.02)},${Y((y1 + y2) / 2)} ${X(x2)},${Y(y2)}`} fill="none" stroke={quilt[1]} strokeOpacity=".22" strokeWidth="2" strokeLinecap="round"/>)}{/* しわは布団の色で薄く(黒い線は布団の下の体の線に見えた・2026-12-05 社長) */}
            {/* ふくらみの上の光 */}
            <path d={`M${X(0.18)},${Y(0.07)} C${X(0.26)},${Y(0.02)} ${X(0.36)},${Y(0.03)} ${X(0.42)},${Y(0.1)}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round"/>
            <path d={`M${X(0.66)},${Y(0.15)} C${X(0.69)},${Y(0.12)} ${X(0.72)},${Y(0.13)} ${X(0.74)},${Y(0.17)}`} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round"/>
            {/* 顔の側の折り返し */}
            <path d={`M3,${qh} L3,${Y(0.42)} Q3,${Y(0.31)} ${X(0.05)},${Y(0.3)}`} fill="none" stroke="#ffffff" strokeOpacity=".85" strokeWidth="9" strokeLinecap="round"/>
          </svg>); })()}
      {items.length > 0 && art ? <span className="rfl-zz" style={{ left: pillow.left + pillow.w * 0.5, top: pillow.top - U0(F) * 1.25 }}><small>z</small>Z</span> : null}
      {items.length > 0 && !art && <span style={{ position: 'absolute', left: pillow.left + pillow.w * 0.3, top: pillow.top - U0(F) * 1.2, fontSize: 22 }}>💤</span>}
    </div>);
}
const U0 = (F) => F * 2.63;

// ミニキャラの表情: その助手の今の気分から(全身画に表情が無い助手は、表情なしの絵になる)
const assistantLifeMiniExpr = (pid) => {
  try {
    const m = typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state.life && ASSISTANT_LIFE_STORE.state.life.moods ? ASSISTANT_LIFE_STORE.state.life.moods[pid] : null;
    return ({ happy: 'happy', lonely: 'troubled', restless: 'surprise', sulky: 'angry', sleepy: 'normal', eager: 'excited' })[m] || 'happy';
  } catch (_) { return 'happy'; }
};
// ミニキャラ1人: マスモンの箱(g.s)に立つ。高さはマスモンの1.3倍、足もとは箱の底にそろえる。待機のゆれ(上下に小さく)
function AssistantLifeRoomMini({ who, src, g, calm, delay = 0, onPress = null, noTouch = false, walk = 0, dur = 12 }) {
  const h = Math.round(g.s * 1.3), w = Math.round(h * 0.5);
  return (
    <button type="button" data-ui-se={onPress ? rfLifeSeOwn() : undefined} data-assistant-life-roomview-mini={who.id} aria-label={who.name} onClick={onPress || undefined} className="absolute"
      style={{ left: Math.max(2, g.left + (g.s - w) / 2), top: g.y + g.s - h, width: w, height: h, padding: 0, background: 'none', border: 0, cursor: onPress ? 'pointer' : 'default', pointerEvents: noTouch ? 'none' : undefined, '--d': `${walk}px`, animation: calm || !walk ? 'none' : `mhlRvMiniWalk ${dur}s ease-in-out ${delay}s infinite` }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: -4, right: -4, bottom: -3, height: 10, borderRadius: '50%', background: 'radial-gradient(#0006,transparent 70%)' }}/>
      {homeRefreshOn() ? <RfLifePic src={src} px={Math.ceil(h * rflDpr() / 32) * 32} style={{ position: 'absolute', left: '50%', bottom: 0, height: '100%', width: 'auto', maxWidth: 'none', transform: 'translateX(-50%)', transformOrigin: '50% 100%', filter: 'drop-shadow(0 0 .6px #2a1414cc)', animation: calm ? 'none' : `mhlRvBob 2.6s ease-in-out ${delay}s infinite` }}/>
        : <img src={src} alt="" draggable={false} style={{ position: 'absolute', left: '50%', bottom: 0, height: '100%', width: 'auto', maxWidth: 'none', transform: 'translateX(-50%)', transformOrigin: '50% 100%', filter: 'drop-shadow(0 0 .6px #2a1414cc)', animation: calm ? 'none' : `mhlRvBob 2.6s ease-in-out ${delay}s infinite` }}/>}
    </button>);
}

// 大きな部屋の絵。people … 部屋にいる助手(1〜4人)/away … 留守のときの札 { title, sub }/team … マスモン { monster, nick, colors }
//   onPerson(id)・onMasmon(index)・onFurn(f) … 押したとき(無ければ押せない)。dock … 下に重ねる札の段(呼ぶ側の部品)
function AssistantLifeRoomScene({ id, look = 'noon', land = false, people = [], sleepIds = [], away = null, team = [], furn = [], bubble = '', title = '', sub = '', onBack = null, onPerson = null, onMasmon = null, dock = null, backLabel = '← 家へ', padLeft = 0, layoutWho = null, layoutEdit = null, layoutItems = null, hero = false }) {
  const ref = React.useRef(null);
  const [size, setSize] = React.useState({ w: 390, h: 640 });
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const re = () => setSize(prev => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    re();
    if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', re); return () => window.removeEventListener('resize', re); }
    const ro = new ResizeObserver(re); ro.observe(el); return () => ro.disconnect();
  }, []);
  const [tip, setTip] = React.useState(null);
  // 押した時の反応(新しい見た目の部屋だけ・56-assistant-life-poke.jsx)
  const pokeOn = hero && homeRefreshOn() && !layoutEdit;
  const [poked, poke] = useAssistantLifePoke(look);
  React.useEffect(() => { if (!tip) return undefined; const t = setTimeout(() => setTip(null), 2200); return () => clearTimeout(t); }, [tip]);
  const roomLook = ASSISTANT_LIFE_ROOM_LOOK[id] || ASSISTANT_LIFE_ROOM_LOOK.mua;
  const { w: W, h: H } = size;
  const dockH = dock ? (land ? 96 : 104) : 0;
  // hero(型に載せた部屋)は題を上の帯に出すので、絵の上の題の段を取らない
  const topH = hero ? 12 : land ? 46 : 64;
  // 床の線: 部屋の高さ(帯と札の段を除く)の 55% あたり
  const usable = Math.max(200, H - dockH - topH);
  const floorBase = topH + Math.round(usable * (hero ? 0.6 : land ? 0.58 : 0.56)); // hero は主役が大きいぶん、床の線を少し下げて頭の上に空きを取る
  // みんな寝ている部屋で、ベッドの下の床がせまいとき(「もっと見る」を開いて部屋が低くなった時など)は、床の線ごとベッドを上げて、マスモンの立つ床を空ける。
  //   前は空きが無いぶんマスモンを 24px まで縮めていた(2026-12-23 社長「ますもんめちゃちいさいね」r1223-159)。寝ている頭と Z が切れない高さ(上から 100px)までしか上げない
  const bedNeed = team.length ? 58 + 78 + 8 : 0; // ベッドの脚まで + マスモンの立つ所 + 手前の空き
  const floorY = bedNeed && !layoutEdit && people.length > 0 && people.every(x => sleepIds.includes(x)) ? Math.min(floorBase, Math.max(topH + 100, H - dockH - bedNeed)) : floorBase;
  const night = look === 'night', evening = look === 'evening';
  const n = Math.max(1, Math.min(4, people.length));
  const deskTop = floorY - Math.round(usable * 0.05);
  // 立ち絵(①②③): 見えている体の範囲を測り、オクリモノ3の測り方で置く
  const standItems = people.slice(0, 4).map(pid => { const a = assistantById(pid); if (!a) return null; const s0 = assistantFullImage(a, sleepIds.includes(pid) ? 'normal' : 'happy'), src = sleepIds.includes(pid) ? assistantLifeSleepSrc(pid, s0) : s0; /* 寝ている人は社長の寝顔の絵(部屋に起きている人もいるとき・2026-11-19) */ const own = assistantLifeSleepFaceOwn(src); return { pid, who: a, src, own: !!own, face: own || assistantLifeRoomFaceOf(pid, src) }; }).filter(Boolean);
  const [boxes, setBoxes] = React.useState({});
  const srcKey = standItems.map(x => x.src).join('|');
  React.useEffect(() => { let alive = true; Promise.all(standItems.map(x => (typeof assistantLifeStandBox === 'function' ? assistantLifeStandBox(x.src) : Promise.resolve(null)))).then(bs => { if (!alive) return; const o = {}; standItems.forEach((x, i) => { o[x.src] = bs[i] || { t: 0, b: 1, l: 0, r: 1, ar: 0.7 }; }); setBoxes(o); }); return () => { alive = false; }; }, [srcKey]);
  const lay0 = assistantLifeRoomStandLayout(standItems.map(x => ({ ...x, box: boxes[x.src] })), W, usable, deskTop, land, people.length > 0 && people.every(x => sleepIds.includes(x)), hero, hero && homeRefreshOn() ? 0.14 : 0);
  const asleep = people.length > 0 && people.every(x => sleepIds.includes(x));
  // 新しい見た目の部屋: 絵の下の端が短い人(顔だけの絵など)も、前の家具の高さまで下ろす(宙に浮かせない)
  const lay = (() => {
    if (!lay0 || asleep || !hero || !homeRefreshOn()) return lay0;
    const low = (p) => Math.min(p.frameBottom, p.top + p.height), to = Math.max(floorY + 10, ...lay0.map(low));
    return lay0.map(p => { const d = to - low(p); return { ...p, top: p.top + d, visTop: p.visTop + d, headTop: p.headTop + d, frameBottom: p.frameBottom + d }; });
  })();
  const frontKind = asleep ? 'bed' : (ASSISTANT_LIFE_ROOM_FRONT[id] || 'desk');
  const frontW = Math.min(W - 24, lay ? Math.round(Math.max(...lay.map(p => p.cx + p.w / 2)) - Math.min(...lay.map(p => p.cx - p.w / 2)) + 60) : Math.round(W * 0.6));
  // マスモン: 手前の床に2列(4体までは1列)。奥の列は小さく
  // ミニキャラ(2026-11-12 社長「今のアップも残しつつ、ミニキャラでモンスターと一緒に出す」): 起きている助手の全身画を、マスモンと同じ床の列に並べる。全身画が無い助手(ドラなど)は出さない
  const minis = !asleep ? people.slice(0, 4).filter(pid => !sleepIds.includes(pid)).map(pid => { const a = assistantById(pid); const ex = assistantLifeMiniExpr(pid); const src = a && typeof assistantFullBodyImage === 'function' ? assistantFullBodyImage(a, ex) : null; return src ? { pid, who: a, src } : null; }).filter(Boolean) : [];
  const miniN = minis.length, mN = team.length + miniN, rows = mN > 4 ? 2 : 1, perRow = Math.ceil(mN / rows);
  const calm = assistantLifeRoomCalm();
  // 床の列の j 番目の置き場所(ミニキャラもマスモンも同じ計算。足もとの高さは y + s)。3体からは手前と奥に互いちがいに立たせる(横に重ならず、大きく置ける)。
  //   手前の足もとは部屋の下の端(前の家具やベッドの脚の上に乗って見えない)。奥の子は少し小さく、手前の子どうしの間から見える。
  //   寝ている部屋は、頭がベッドの脚に少しかかる所まで(2026-12-05 社長「表示なんか変じゃない？」の重なりを戻さない)
  const footF = H - dockH - 8, zig = mN >= 3, pitch = (W - 24) / Math.max(1, mN), crowd = mN >= 6;
  const backUp = zig ? (crowd ? 0.6 : 0.3) : 0, backK = zig ? 0.84 : 1; // 奥の子を上げる高さ(手前の子の大きさに対する割合)と、奥の子の大きさ
  const mBig = Math.round(Math.max(Math.min(46, W * 0.14, H * 0.2), Math.min(100, W * 0.25, pitch * (zig ? 2 : 1) * (crowd ? 0.88 : 0.95),
    (footF - (asleep ? floorY + 58 - 14 : floorY + (hero ? 20 : 6))) / Math.max(1, backUp + backK))));
  const oldBig = Math.round(Math.min(78, (W - 24) / Math.max(4, perRow) * 0.9, (H - dockH - floorY - 40) / (rows === 2 ? 1.9 : 1.15))); // 留守の窓の前(行き先の板の後ろを歩く)
  const rvSlot = (j) => {
    if (!away) {
      const back = zig && j % 2 === 1, s = back ? Math.round(mBig * backK) : mBig;
      const x = 12 + pitch * (j + 0.5) - s / 2;
      return { s, y: Math.round(footF - s - (back ? mBig * backUp : 0)), d: Math.round((back ? -1 : 1) * Math.min(28, pitch / 3)), left: Math.max(4, Math.min(W - s - 4, x)), back };
    }
    const row = rows === 2 && j < perRow ? 0 : 1, k = rows === 2 && j >= perRow ? j - perRow : j, cnt = rows === 2 ? (row === 0 ? perRow : mN - perRow) : mN;
    const s = row === 0 && rows === 2 ? Math.round(oldBig * 0.8) : oldBig;
    const span = W - 24, x = 12 + (span / cnt) * (k + 0.5) - s / 2 + (row === 1 && rows === 2 ? span / cnt / 4 : 0);
    const yTop = floorY + 18;
    const y = hero ? H - dockH - s - 8 - (row === 0 && rows === 2 ? Math.round(s * 1.05) : 0)
      : Math.min(H - dockH - s - 6, row === 0 && rows === 2 ? yTop : yTop + (rows === 2 ? s * 0.85 : Math.max(6, (H - dockH - yTop - s) * 0.4))); // 部屋の下にはみ出さない
    const d = Math.round(((j % 2) ? -1 : 1) * Math.min(28, span / cnt / 3));
    return { s, y, d, left: Math.max(4, Math.min(W - s - 4, x)), back: rows === 2 && row === 0 };
  };
  // ミニキャラの歩く幅(マスモンより小さく・となりにぶつからない幅まで。助手は立ち止まる間が長い)
  const miniWalk = (j) => { const g = rvSlot(j), room = pitch * (zig ? 2 : 1) - g.s * 0.85; return Math.round(Math.max(6, Math.min(26, room))) * (j % 2 ? -1 : 1); };
  // 灯りになる家具(星のランタン・ペンダントライト): 夜でも部屋にあれば灯る。みんな寝ているときは消灯
  const LIGHT_KEYS = ['lantern', 'pendant'];
  const lightSt = typeof useAssistantLifeLayoutState === 'function' ? useAssistantLifeLayoutState() : null;
  const lightGift = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  // layoutWho … 自分の家の助手(保存してある並びで描く)/ layoutItems … よその家の並び(フレンドの家。assistantLifeLayoutUnpack の結果)/ layoutEdit … 模様替えの間
  const layoutOn = (!!layoutWho || Array.isArray(layoutItems)) && typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled() && typeof AssistantLifeRoomLayoutLayer === 'function';
  const layoutGeom = { W, top: topH, floorY, bottom: H - dockH };
  const furnBox = (slot) => slot === 'ceil' ? { left: W * 0.42, top: topH + 6, fs: 36 } : slot === 'wall' ? { left: W * 0.06, top: topH + usable * 0.18, fs: 44 } : { left: W * 0.06, top: floorY - 58, fs: 52 };
  // 灯りの位置(部屋の中の px)。模様替えの並びがあればその位置、なければ天井の家具の置き場
  const lights = (() => {
    try {
      if (layoutOn) {
        const list = layoutEdit ? layoutEdit.items : (Array.isArray(layoutItems) ? layoutItems : (typeof assistantLifeLayoutOf === 'function' ? assistantLifeLayoutOf(layoutWho, lightSt || undefined, lightGift || undefined) : []));
        return (Array.isArray(list) ? list : []).filter(it => it && LIGHT_KEYS.includes(it.k)).map(it => { const q = assistantLifeLayoutPx(it, layoutGeom); const fs = Math.round(assistantLifeLayoutBase(layoutGeom) * (it.s || 1)); return { x: q.left, y: q.top, r: fs }; });
      }
      return furn.filter(f => LIGHT_KEYS.includes(f.key)).map(f => { const b = furnBox(f.slot); return { x: b.left + b.fs / 2, y: b.top + b.fs / 2, r: b.fs }; });
    } catch (_) { return []; }
  })();
  const lit = night && !asleep && lights.length > 0; // 夜でも、灯りの家具があり誰か起きていれば部屋は明るい
  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden" data-assistant-life-roomview={id} data-assistant-life-roomview-look={look}
      style={{ background: `linear-gradient(${roomLook.wall[0]},${roomLook.wall[1]})` }}>
      <style>{`@keyframes mhlRvBob{0%,100%{transform:translateX(-50%) scaleY(1)}50%{transform:translateX(-50%) scaleY(1.025)}}@keyframes mhlRvMiniWalk{0%,12%{transform:translateX(0) scaleX(1)}38%{transform:translateX(var(--d)) scaleX(1)}38.1%,52%{transform:translateX(var(--d)) scaleX(-1)}52.1%,54%{transform:translateX(var(--d)) scaleX(1)}78%{transform:translateX(0) scaleX(1)}78.1%,92%{transform:translateX(0) scaleX(-1)}92.1%,100%{transform:translateX(0) scaleX(1)}}@keyframes mhlRvWalk{0%,18%{transform:translateX(0)}45%,62%{transform:translateX(var(--d))}90%,100%{transform:translateX(0)}}`}</style>
      {hero && !away && rflRoomArt(id) ? <RfLifeRoomArt id={id} W={W} H={H} floorY={floorY} look={look} asleep={people.length > 0 && people.every(x => sleepIds.includes(x))}/> : hero && homeRefreshOn() ? <RfLifeRoomShell id={id} W={W} H={H} topH={topH} usable={usable} floorY={floorY} look={look} wall={roomLook.wall} away={!!away}/> : <>
      {/* 腰板・床・窓 */}
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: floorY - 64, height: 64, background: 'linear-gradient(#ffffff40,#00000018)', borderTop: '3px solid #00000022' }}/>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: floorY, bottom: 0, background: 'repeating-linear-gradient(90deg,#c4895a 0 64px,#b87c4d 64px 66px),linear-gradient(#cf9562,#9a6a40)', backgroundBlendMode: 'multiply', borderTop: '4px solid #6b4426' }}/>
      <div aria-hidden="true" style={{ position: 'absolute', right: W * 0.06, top: topH + usable * 0.06, width: Math.min(130, W * 0.3), height: Math.min(96, usable * 0.22), borderRadius: 8, border: '6px solid #ffffff99',
        background: night ? 'radial-gradient(circle at 70% 30%,#fff 0 5px,transparent 6px),linear-gradient(#0b1030,#1e2a5a)' : evening ? 'linear-gradient(#f59e0b,#fb7185)' : look === 'morning' ? 'linear-gradient(#93c5fd,#fde68a)' : 'linear-gradient(#7cc4ff,#d6f0ff)' }}>
        {/* 窓だと分かるように、まどわく(十字)・窓台・カーテンを描く */}
        <span style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 4, marginLeft: -2, background: '#ffffffcc' }}/>
        <span style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 4, marginTop: -2, background: '#ffffffcc' }}/>
        <span style={{ position: 'absolute', left: -10, right: -10, bottom: -13, height: 8, borderRadius: 3, background: '#ffffffd9', boxShadow: '0 2px 3px #0003' }}/>
        <span style={{ position: 'absolute', left: -9, top: -6, bottom: -4, width: 14, borderRadius: '4px 8px 8px 4px', background: 'linear-gradient(90deg,#f9a8d4,#f472b6)' }}/>
        <span style={{ position: 'absolute', right: -9, top: -6, bottom: -4, width: 14, borderRadius: '8px 4px 4px 8px', background: 'linear-gradient(90deg,#f472b6,#f9a8d4)' }}/>
      </div>
      </>}
      {/* 時間帯の暗さ・灯りは壁・窓の上、家具・助手の下(2026-11-14 社長「夜だとアイテムとかも暗くなってる?」: 家具は夜でもふだんの明るさ。みんな寝ているときだけ、ベッドもふくめて部屋ぜんたいを暗くする) */}
      {night && !lit && !(hero && !away && rflRoomArt(id)) && <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(circle at 18% 30%,#ffc46b40 0,#ffc46b18 110px,transparent 220px),#050a2480' }}/>}
      {lit && <div aria-hidden="true" data-assistant-life-roomview-lit className="pointer-events-none absolute inset-0" style={{ background: `${lights.map(l => `radial-gradient(circle at ${l.x.toFixed(0)}px ${l.y.toFixed(0)}px,#fff3c8d0 0,#ffd88a88 ${Math.round(l.r * 0.7)}px,#ffc46b38 ${Math.round(W * 0.45)}px,transparent ${Math.round(W * 0.8)}px)`).join(',')},#0a1030${'26'}`, mixBlendMode: 'normal' }}/>}
      {night && !lit && !(hero && !away && rflRoomArt(id)) && <span aria-hidden="true" className="pointer-events-none absolute" style={{ left: W * 0.08, top: topH + 2, fontSize: 26 }}>🏮</span>}
      {evening && !(hero && !away && rflRoomArt(id)) && <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: '#ff8a3018' }}/>}
      {/* 置いた家具(天井・壁・床)。押すと名前 */}
      {/* 模様替え(公開の印 assistantLifeRoomEdit・56-assistant-life-roomedit.jsx): 自分の家の部屋は、保存してある並びで描く。助手の後ろの層 */}
      {layoutOn && <AssistantLifeRoomLayoutLayer who={layoutWho} items={layoutEdit ? layoutEdit.items : layoutItems} geom={layoutGeom} front={false} onTip={layoutEdit ? null : setTip}/>}
      {!layoutOn && furn.map((f) => { const b = furnBox(f.slot); return (
        <button key={f.slot} type="button" data-assistant-life-roomview-furn={f.key} onClick={() => setTip(`${f.emoji} ${f.name}`)} className="absolute" style={{ left: b.left, top: b.top, fontSize: b.fs, lineHeight: 1, filter: 'drop-shadow(0 5px 4px #0005)' }}>{f.emoji}</button>); })}
      {/* 助手(①③)と前の家具(②) */}
      {asleep && <AssistantLifeRoomBed id={id} W={W} floorY={floorY} sleepers={people} look={look} art={hero && rflRoomArt(id)}/>}
      {!asleep && lay && standItems.map((x, i) => (sleepIds.includes(x.pid)
        ? <AssistantLifeRoomFigure key={x.pid} who={x.who} src={x.src} p={lay[i]} look={look} sleep onPress={pokeOn ? () => poke(x.pid, true) : onPerson ? () => onPerson(x.pid) : null}/> : null))}
      {people.length > 0 && !asleep && hero && rflRoomArt(id) && <RfLifeDesk id={id} look={look} cx={W / 2} top={lay ? Math.max(...lay.map(p => Math.min(p.frameBottom, p.top + p.height) - 6)) : deskTop} w={frontW}/>}
      {people.length > 0 && !asleep && !(hero && rflRoomArt(id)) && <AssistantLifeRoomFront kind={frontKind} cx={W / 2} top={lay && !asleep ? Math.max(...lay.map(p => Math.min(p.frameBottom, p.top + p.height) - 6)) /* 絵の下の端が机に隠れる高さ(胸から上だけの絵が宙に浮いて見えない) */ : deskTop} w={frontW} items={ASSISTANT_LIFE_ROOM_DESK_ITEMS[id] || []}/>}
      {/* 助手より前に出した家具(机の前) */}
      {layoutOn && <AssistantLifeRoomLayoutLayer who={layoutWho} items={layoutEdit ? layoutEdit.items : layoutItems} geom={layoutGeom} front={true} onTip={layoutEdit ? null : setTip}/>}
      {away && hero && homeRefreshOn() && <RfLifeAway id={id} W={W} H={H} away={away} look={look} land={land}/>}
      {away && hero && !homeRefreshOn() && (() => {
        // 型に載せた部屋(hero): 留守でも主役はその助手。顔(88px)と行き先を、濃い札に載せて部屋の真ん中へ(絵文字の飾りは外す・見た目の決まり §0b-5・§9・2026-12-05 r1205-028)
        const aw = assistantById(id), plain = (t) => String(t || '').replace(/^[^\p{L}\p{N}]+/u, '');
        return (
          <div className="absolute flex items-center gap-3 rounded-2xl border border-[#3b3566] bg-[#151130] p-3 text-left" style={{ left: '50%', top: Math.round((topH + floorY) / 2 + usable * 0.08), transform: 'translate(-50%,-50%)', width: 'max-content', maxWidth: 'calc(100% - 24px)' }} data-assistant-life-roomview-away data-assistant-life-roomview-away-hero>
            {aw && typeof AssistantFace === 'function' ? <AssistantFace who={aw} size={W < 340 ? 64 : 88} accent={aw.accent || '#f472b6'}/> : null}
            <div className="min-w-0">
              <p className="text-[11px] font-bold leading-tight text-slate-300">お出かけ中</p>
              <p className="whitespace-nowrap text-[16px] font-black leading-snug text-white">{plain(away.title)}</p>
              {away.sub && <p className="text-[11px] font-bold leading-snug text-slate-300" style={{ wordBreak: 'auto-phrase' }}>{away.sub}</p>}
            </div>
          </div>); })()}
      {away && !hero && (
        // 留守の札は窓(右の壁)にかからない左上へ(前は真ん中で窓に重なっていた・2026-11-22 r1119-098)
        <div className="absolute rounded-2xl border-2 border-pink-300 bg-slate-950/90 px-3 py-2 text-left" style={{ top: topH + 10, left: 10, maxWidth: 'calc(100% - 20px)' }} data-assistant-life-roomview-away>
          <p className="whitespace-nowrap text-[16px] font-black text-white">{away.title}</p>
          {away.sub && <p className="whitespace-nowrap text-[11px] font-bold text-slate-300">{away.sub}</p>}
        </div>)}

      {/* みんな寝ているときだけ、家具やベッドもふくめて部屋ぜんたいを暗くする */}
      {asleep && night && !lit && !(hero && rflRoomArt(id)) && <div aria-hidden="true" data-assistant-life-roomview-sleepdark className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(circle at 18% 30%,#ffc46b40 0,#ffc46b18 110px,transparent 220px),#050a2480' }}/>}
      {layoutOn && layoutEdit && <AssistantLifeRoomLayoutHandles items={layoutEdit.items} geom={layoutGeom} sel={layoutEdit.sel} onSelect={layoutEdit.onSelect} onMove={layoutEdit.onMove} onDrop={layoutEdit.onDrop} onScale={layoutEdit.onScale}/>}
      {/* 床の列(マスモンとミニキャラが立つ所)は明るく: 夜の暗さの上に、あたたかい灯りの帯を重ねる(2026-11-12 社長「床の列を明るくしてから」) */}
      {people.length > 0 && !asleep && minis.length > 0 && !(hero && rflRoomArt(id)) && <div aria-hidden="true" data-assistant-life-roomview-floorlight className="pointer-events-none absolute inset-x-0" style={{ top: floorY, height: Math.max(60, H - dockH - floorY), background: night ? 'linear-gradient(#ffd99a88,#ffd99a50 55%,transparent)' : 'linear-gradient(#fff3d052,#fff3d022 55%,transparent)' }}/>}
      {/* マスモン(全部・歩く)。押すとくわしい画面 */}
      {team.map((t, i) => ({ t, i })).sort((a, b) => (rvSlot(b.i + miniN).back ? 1 : 0) - (rvSlot(a.i + miniN).back ? 1 : 0)).map(({ t, i }) => {
        const g = rvSlot(i + miniN), s = g.s, rfAway = hero && away && homeRefreshOn(), y = g.y - (rfAway ? Math.round(Math.max(8, (land ? 42 : 58) - s * 0.15)) : 0), d = g.d; // 留守の窓では、行き先の字の板の後ろを歩く(板から上だけ見える・総点検10位)
        const mt = { monster: t.monster, nick: t.nick, dye: { colors: t.colors || [] } };
        return (
          <button key={`${t.monster}-${i}`} type="button" data-assistant-life-roomview-masmon={i} aria-label={t.nick || 'マスモン'} onClick={() => (onMasmon ? onMasmon(i) : setTip(t.nick))} className="absolute"
            style={{ left: rfAway && mN === 1 ? Math.round(W * 0.2 - s / 2) : g.left, top: y, width: s, height: s, pointerEvents: layoutOn && layoutEdit ? 'none' : undefined, '--d': `${d}px`, animation: calm ? 'none' : `mhlRvWalk ${7 + (i % 3) * 2}s ease-in-out ${i * 0.7}s infinite` }}>
            {/* 暗い部屋でも黒い体(モノリスなど)の形が見えるよう、体の後ろにうすい灯りを敷く */}
            {night && !away && <span aria-hidden="true" data-assistant-life-roomview-masmon-light style={{ position: 'absolute', left: '-14%', right: '-14%', top: '-8%', bottom: '-10%', background: 'radial-gradient(closest-side,#ffdc9c6b,#ffdc9c38 55%,transparent)' }}/>}
            <span aria-hidden="true" style={{ position: 'absolute', left: '8%', right: '8%', bottom: away ? -3 : -Math.round(s * 0.05), height: away ? 10 : Math.round(s * 0.15), borderRadius: '50%', background: `radial-gradient(closest-side,${away ? '#0006' : '#0009'},transparent)` }}/>
            {hero && homeRefreshOn() ? <RfLifeMon t={mt} size={s}/> : typeof AssistantMasmonPic === 'function' ? <AssistantMasmonPic t={mt} size={s}/> : null}
          </button>); })}
      {/* ミニキャラ(夜の暗さの上=暗くしない) */}
      {minis.map((m, j) => { const g = rvSlot(j); return (
        <AssistantLifeRoomMini key={m.pid} who={m.who} src={m.src} g={g} calm={calm} delay={j * 0.6} noTouch={!!(layoutOn && layoutEdit)} onPress={onPerson ? () => { rfLifeSe('lf-poke'); onPerson(m.pid); } : null} walk={miniWalk(j)} dur={10 + (j % 3) * 2.5}/>); })}
      {/* 起きている助手は、夜の暗さ・灯りより前に出す(暗くしない)。寝ている助手は上で、暗さの下に描いている */}
      {!asleep && lay && standItems.map((x, i) => (sleepIds.includes(x.pid)
        ? null : hero && homeRefreshOn() ? <RfLifeFigure key={x.pid} who={x.who} src={x.src} p={lay[i]} look={look} hop={poked && poked.pid === x.pid ? poked : null} onPress={pokeOn ? () => { rfLifeSe('lf-poke'); poke(x.pid, false); if (onPerson) onPerson(x.pid); } : null}/> : <AssistantLifeRoomFigure key={x.pid} who={x.who} src={x.src} p={lay[i]} look={look} onPress={onPerson ? () => { rfLifeSe('lf-poke'); onPerson(x.pid); } : null}/>))}
      {/* 吹き出しは夜の暗さ・灯り・壁の家具より前(横で🏮と壁の家具が字に重なった・2026-11-08 オトズレ3)。左の壁の家具と灯りの列(幅の22%まで)を避ける */}
      {bubble && !poked && people.length > 0 && (
        <p className="absolute z-[6] max-w-[64%] rounded-2xl bg-white px-2.5 py-1.5 text-[12px] font-black leading-snug text-slate-900 shadow" style={{ left: W * 0.24, top: Math.max(topH + 8, (lay ? Math.min(...lay.map(p => p.visTop)) : deskTop - 200) - 40), wordBreak: 'auto-phrase' }} data-assistant-life-roomview-bubble>{bubble}</p>)}
      {/* 寝ている助手を押すところ(ベッドの絵は押せないので、頭と布団の上に重ねる)。2人で寝ている時は左右で分ける */}
      {pokeOn && asleep && people.slice(0, 2).map((pid, i, a) => { const bw = Math.min(W * 0.8, 340), w = bw / a.length; return <button key={pid} type="button" data-ui-se={rfLifeSeOwn()} data-assistant-life-poke-bed={pid} aria-label={`寝ている${assistantLifeName(pid)}`} onClick={() => poke(pid, true)} className="absolute" style={{ left: W / 2 - bw / 2 + w * i, top: floorY - 84, width: w, height: 142, background: 'none', border: 0, padding: 0 }}/>; })}
      {poked && people.includes(poked.pid) && (asleep ? <AssistantLifePokeBubble now={poked} W={W} H={H} x={W / 2 - Math.min(W * 0.8, 340) * 0.22} headTop={floorY - 92} chin={floorY + 60}/>
        : (() => { const p = lay && lay[standItems.findIndex(x => x.pid === poked.pid)]; return p ? <AssistantLifePokeBubble now={poked} W={W} H={H} x={p.cx} headTop={p.visTop} chin={p.headTop + p.face * 2.63}/> : null; })())}
      {/* 上の帯(段8 の型の部屋は題を型の上の帯に出すので、題も戻るも無ければ出さない) */}
      {(title || sub || onBack) && <div className="absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-[#0b1020f0] to-transparent px-3 pb-4" style={{ paddingTop: land ? 6 : 'calc(8px + env(safe-area-inset-top))', paddingLeft: 12 + padLeft }}>
        {onBack && <button type="button" data-assistant-life-roomview-back onClick={onBack} className="shrink-0 rounded-xl border border-pink-300/60 bg-slate-950/85 px-2.5 py-1.5 text-[12px] font-black text-pink-100 active:scale-95">{backLabel}</button>}
        <div className="min-w-0">
          <p className="truncate text-[17px] font-black leading-tight text-white" style={{ textShadow: '0 2px 4px #000' }}>{title}</p>
          {sub && <p className="truncate text-[10.5px] font-bold text-slate-100" style={{ textShadow: '0 1px 3px #000' }} data-assistant-life-roomview-sub>{sub}</p>}
        </div>
      </div>}
      {tip && <p className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/90 px-3 py-1 text-[11px] font-black text-white" style={{ top: topH + 6 }} data-assistant-life-roomview-tip>{tip}</p>}
      {dock && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1020f2] via-[#0b1020d0] to-transparent px-3 pt-4" style={{ paddingBottom: 'calc(10px + env(safe-area-inset-bottom))' }}>{dock}</div>}
    </div>);
}
