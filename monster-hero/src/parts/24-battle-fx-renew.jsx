// ==================== モンヒロバトルの技の演出の一新(ステップ1・台帳 r1205-056) ====================
// 社長 2026-12-05「モンバトとかモンサクのバトルとかも一新したいね」→ 素材後に案 → 動画。
// よく見る技5つ(ハムのワンツー・ミタラシの炎・ザンの斬撃・ピクシーのなげキッス・ライガーの必殺技「雷撃」)に、
// 集めた素材(CC0)のコマ送りの絵と録音の効果音で「溜め → 放つ → 当たる」を付ける。作り方: node tools/battle/battle-fx-renew-assets.js
//   ★見せるだけ。数字・効き目・待ち時間(battleWait・THEMED_ATTACK_MS)は変えない。時刻はいまの動きの「当たる瞬間」に合わせた ms(戦闘の速さで縮める)
//   ★黒いサンタで気になった点を避ける: 画面全体の白い光は出さない(必殺技の白い閃光も敵のまわりだけの色の光に弱める)/
//     技ごとに違う絵を使う(使い回しの光の輪・放射線・斬撃の線はこの技のあいだ隠す)/ 技の性質に合う絵だけ(打撃=星・炎=炎・魔法=光の粒・斬撃=刃・雷=雷)
//   ★重くしない: 絵は1コマ 104〜120px の帯で、動きは transform(steps)と opacity だけ。同時に出すのは1技あたり最大3枚
//   ★画面の軽さ「軽め」「最軽量」・prefers-reduced-motion では絵を出さない(今までの演出のまま)。音は効果音の音量設定に従う(Audio_.playSeFile)
const BATTLE_FX_RENEW_SHEETS = Object.freeze({
  'toon-star':    { src: 'images/fx/battle/toon-star.webp', n: 11, w: 120, h: 120 },
  'flame-swirl':  { src: 'images/fx/battle/flame-swirl.webp', n: 14, w: 120, h: 120 },
  'sparkle-pink': { src: 'images/fx/battle/sparkle-pink.webp', n: 16, w: 112, h: 112 },
  'slash-cyan':   { src: 'images/fx/battle/slash-cyan.webp', n: 6, w: 120, h: 144 },
  'spark-rise':   { src: 'images/fx/battle/spark-rise.webp', n: 12, w: 112, h: 112 },
  'thunder-ball': { src: 'images/fx/battle/thunder-ball.webp', n: 20, w: 104, h: 120 },
  'water-splash': { src: 'images/fx/battle/water-splash.webp', n: 16, w: 112, h: 112 },
  'smoke-dark':   { src: 'images/fx/battle/smoke-dark.webp', n: 19, w: 112, h: 112 },
  // 全部の技へ広げる(ステップ3・属性ごと)
  'ice-glow':     { src: 'images/fx/battle/ice-glow.webp', n: 10, w: 112, h: 112 },
  'holy-glow':    { src: 'images/fx/battle/holy-glow.webp', n: 10, w: 112, h: 112 },
  'leaf-green':   { src: 'images/fx/battle/leaf-green.webp', n: 10, w: 112, h: 112 },
  // フロリエル固有 Lv.5 の4コマ(蕾・光の種・雪花三輪・花びらの余韻・2026-12-19 社長承認)。1コマずつ決まった時刻に出す(f)。
  //   lazy … バトルを開いたときの先読みに入れない(フロリエルが居るときだけ battleFxRenewPreloadFor が読む)
  'floriel-u6':   { src: 'images/fx/battle/floriel-u6.webp', n: 4, w: 192, h: 192, lazy: true },
  // フロリエルのほかの技の4コマ(2026-12-19・下の BATTLE_FX_RENEW_FLORIEL の表。作り方 tools/battle/floriel-skill-assets.js。枠 u6 は固有 Lv.6 で、上の floriel-u6 = 固有 Lv.5 とは別)
  'floriel-skill-n0': { src: 'images/fx/battle/floriel-skill-n0.webp', n: 4, w: 192, h: 192, lazy: true },
  'floriel-skill-n1': { src: 'images/fx/battle/floriel-skill-n1.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-n2': { src: 'images/fx/battle/floriel-skill-n2.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-n3': { src: 'images/fx/battle/floriel-skill-n3.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-n4': { src: 'images/fx/battle/floriel-skill-n4.webp', n: 4, w: 192, h: 192, lazy: true },
  'floriel-skill-n5': { src: 'images/fx/battle/floriel-skill-n5.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-n6': { src: 'images/fx/battle/floriel-skill-n6.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-n7': { src: 'images/fx/battle/floriel-skill-n7.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-n8': { src: 'images/fx/battle/floriel-skill-n8.webp', n: 4, w: 192, h: 192, lazy: true },
  'floriel-skill-u0': { src: 'images/fx/battle/floriel-skill-u0.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-u1': { src: 'images/fx/battle/floriel-skill-u1.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-u2': { src: 'images/fx/battle/floriel-skill-u2.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-u3': { src: 'images/fx/battle/floriel-skill-u3.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-u4': { src: 'images/fx/battle/floriel-skill-u4.webp', n: 4, w: 192, h: 192, lazy: true },
  'floriel-skill-u6': { src: 'images/fx/battle/floriel-skill-u6.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-u7': { src: 'images/fx/battle/floriel-skill-u7.webp', n: 4, w: 224, h: 224, lazy: true },
  'floriel-skill-u8': { src: 'images/fx/battle/floriel-skill-u8.webp', n: 4, w: 224, h: 224, lazy: true },
});
const BATTLE_FX_RENEW_SE = Object.freeze({
  jab: 'audio/se-bt-jab.mp3', punch: 'audio/se-bt-punch.mp3', swing: 'audio/se-bt-swing.mp3',
  fireCast: 'audio/se-bt-fire-cast.mp3', fireHit: 'audio/se-bt-fire-hit.mp3',
  magicCast: 'audio/se-bt-magic-cast.mp3', magicHit: 'audio/se-bt-magic-hit.mp3',
  blade1: 'audio/se-bt-blade-1.mp3', blade2: 'audio/se-bt-blade-2.mp3', blade3: 'audio/se-bt-blade-3.mp3',
  elecCharge: 'audio/se-bt-elec-charge.mp3', thunder: 'audio/se-bt-thunder.mp3',
  // 勝ち負け・操作音(battleFxRenewUiSe)
  ko: 'audio/se-bt-ko.mp3', lose: 'audio/se-bt-lose.mp3',
  cardPick: 'audio/se-bt-card-pick.mp3', cardPlay: 'audio/se-bt-card-play.mp3', guard: 'audio/se-bt-guard.mp3',
  // 全部の技へ広げる(ステップ3・属性ごとの当たり)
  fireBig: 'audio/se-bt-fire-big.mp3', darkHit: 'audio/se-bt-dark-hit.mp3', iceHit: 'audio/se-bt-ice-hit.mp3',
  waterHit: 'audio/se-bt-water-hit.mp3', plantHit: 'audio/se-bt-plant-hit.mp3', holyHit: 'audio/se-bt-holy-hit.mp3',
});
// 技に1本だけの専用の音。バトルを開いたときの先読み(battleFxRenewPreload)には入れない。使う子が居るときだけ読む(battleFxRenewPreloadFor)
//   florielU6 … フロリエル固有 Lv.5「雪原の花よ奇跡を灯せ」(素材 tools/art-sources/floriel-skills/se18/mp3/U6.mp3・-18 LUFS にそろえた)。
//     承認の比較動画では溜めの始まりの 90ms 前から鳴っていたので、頭の 90ms(無音と -76dB)を削り、溜めの頭で鳴らすと同じ位置になるようにした(強い音は溜めから 0.97 秒)
//   floriel:<枠> … フロリエルのほかの技(2026-12-19)。素材は放つ瞬間(通常技は技の始まり)に鳴らすと着弾にそろう作り(下の表の se で少しずらす技がある)
const BATTLE_FX_RENEW_SE_LAZY = Object.freeze({ florielU6: 'audio/se-bt-floriel-u6.mp3',
  'floriel:n0': 'audio/se-bt-floriel-skill-n0.mp3',
  'floriel:n1': 'audio/se-bt-floriel-skill-n1.mp3',
  'floriel:n2': 'audio/se-bt-floriel-skill-n2.mp3',
  'floriel:n3': 'audio/se-bt-floriel-skill-n3.mp3',
  'floriel:n4': 'audio/se-bt-floriel-skill-n4.mp3',
  'floriel:n5': 'audio/se-bt-floriel-skill-n5.mp3',
  'floriel:n6': 'audio/se-bt-floriel-skill-n6.mp3',
  'floriel:n7': 'audio/se-bt-floriel-skill-n7.mp3',
  'floriel:n8': 'audio/se-bt-floriel-skill-n8.mp3',
  'floriel:u0': 'audio/se-bt-floriel-skill-u0.mp3',
  'floriel:u1': 'audio/se-bt-floriel-skill-u1.mp3',
  'floriel:u2': 'audio/se-bt-floriel-skill-u2.mp3',
  'floriel:u3': 'audio/se-bt-floriel-skill-u3.mp3',
  'floriel:u4': 'audio/se-bt-floriel-skill-u4.mp3',
  'floriel:u6': 'audio/se-bt-floriel-skill-u6.mp3',
  'floriel:u7': 'audio/se-bt-floriel-skill-u7.mp3',
  'floriel:u8': 'audio/se-bt-floriel-skill-u8.mp3',
});
const battleFxRenewSeSrc = (k) => BATTLE_FX_RENEW_SE[k] || BATTLE_FX_RENEW_SE_LAZY[k] || null;
// 技ごとの組み立て。fx: s = 絵・on = 'enemy'(敵の丸枠の中心)/ 'slot'(使う子の枠)・at = 出す時刻・dur = 見せる長さ(ms)・
//   size = 敵の丸枠(slot なら枠)の幅に対する倍率・x/y = ずれ(倍率と同じ単位)・rot = 回す角度・loop = コマを回し続ける(溜め)
//   at の書き方: 数字(攻撃の始まりからの ms)/ ['hit', ずらす ms] / ['hit2', ずらす ms](技ごとの動き SkillFxMotion の当たる時刻。skillFxSpecOf が決める)
//   se: [音, 時刻]。hide: この技のあいだ隠す、今までの使い回しの飾り(CSS の選び方)
const BATTLE_FX_RENEW = Object.freeze({
  // ハムのワンツー(種族の動き punch・580ms・1発目 186ms / 2発目 314ms): 軽い星 → 大きな星。音は風切り → 軽い拳 → 重い拳
  punch: { fx: [{ s: 'toon-star', on: 'enemy', at: 180, dur: 220, size: 0.6, x: -0.12, y: -0.08, rot: -20 }, { s: 'toon-star', on: 'enemy', at: 306, dur: 320, size: 1.15, rot: 12 }],
    se: [['swing', 110], ['jab', 186], ['punch', 314]], hide: '.thm-atk--punch .thm-atk__core,.thm-atk--punch .thm-atk__ring' },
  // ミタラシの炎(種族の動き fire・560ms・200ms から炎のビームが当たる): 敵の上で炎が渦を巻く。音は吹く → 燃え上がる
  fire: { fx: [{ s: 'flame-swirl', on: 'enemy', at: 190, dur: 360, size: 1.2 }],
    se: [['fireCast', 30], ['fireHit', 200]], hide: '.thm-atk--fire .thm-atk__core,.thm-atk--fire .thm-atk__ring' },
  // ザンの連撃(320ms・80 / 124 / 168ms に斬り抜ける): 斜めの刃の跡を3本。音は刃3種(今までの合成音1回の代わり)
  zan: { fx: [{ s: 'slash-cyan', on: 'enemy', at: 76, dur: 150, size: 1.25, rot: 13 }, { s: 'slash-cyan', on: 'enemy', at: 120, dur: 150, size: 1.15, rot: 69 },
    { s: 'slash-cyan', on: 'enemy', at: 164, dur: 160, size: 1.3, rot: 39 }],
    se: [['blade1', 80], ['blade2', 124], ['blade3', 168]], hide: '.atk-target-fx--zan .atk-target-fx__slash,.atk-target-fx--zan .atk-target-fx__bloom' },
  // ピクシーの「なげキッス」(技ごとの動き Pixie-n7・ハートを3つ投げる): 着いた所で桃色の光の粒がはじける。音は魔法陣が光る → はじける
  pixieKiss: { fx: [{ s: 'sparkle-pink', on: 'enemy', at: ['hit', -10], dur: 300, size: 1.1 }],
    se: [['magicCast', 0], ['magicHit', ['hit', 0]]], hide: '.skfx--Pixie-n7 .thm-atk__core,.skfx--Pixie-n7 .thm-atk__ring' },
  // ライガーの必殺技「雷撃」の溜め(650ms): 使う子の足元から金の電気が立ちのぼる
  tigerCharge: { fx: [{ s: 'spark-rise', on: 'slot', at: 0, dur: 650, size: 1.5, y: -0.1, loop: true }], se: [['elecCharge', 20]] },
  // ライガーの必殺技「雷撃」「超雷撃」「落雷共鳴」(技ごとの動き Tiger-u0 / u2 / u5・その場で溜めて雷を落とす): 金の雷が2度はじける
  //   今までの使い回しの雷の絵(skfx-over--thunder)・締めの線(SpecialFinish)・必殺技の衝撃の輪は隠す
  tigerThunder: { fx: [{ s: 'thunder-ball', on: 'enemy', at: ['hit', -20], dur: 320, size: 1.5 }, { s: 'thunder-ball', on: 'enemy', at: ['hit2', -10], dur: 300, size: 1.1, x: 0.18, y: -0.12, rot: 20 }],
    se: [['thunder', ['hit', -20]]],
    hide: '[data-skill-fx^="Tiger-u"] .skfx-over--thunder,[data-skill-fx^="Tiger-u"] .uex-impact,[data-skill-fx^="Tiger-u"] .thm-atk__core,[data-skill-fx^="Tiger-u"] .thm-atk__ring,.spm__finish,.spm__shock' },
  // フロリエル固有 Lv.5「雪原の花よ奇跡を灯せ」(出自フロリエル・固有6枠目・2026-12-19 社長承認。資料 docs/progress/beat-quest-handoff の requests/floriel-bouquet-u6-approved-20261219-0940.md)
  //   溜め: 光の立ちのぼりはほかの技と同じ。音は専用の1本を溜めの頭で鳴らす(放つ・着弾・余韻まで1本で続く。放つときは音を足さない)
  //   放つ: 敵の上に 蕾 → 光の種 → 雪花三輪 → 花びらの余韻 を、放つ時間(光の雨と同じ 900ms)の 0・14・30・62% で1コマずつ。
//     光の雨の空・光の筋・着弾の光・きらめきと、必殺技の締めの線・衝撃の輪は隠す(本人の動きは残す)
  florielU6Charge: { fx: [{ s: 'spark-rise', on: 'slot', at: 0, dur: 650, size: 1.5, y: -0.1, loop: true, tone: 'brightness(1.15)' }], se: [['florielU6', 0]] },
  florielU6: { fx: [{ s: 'floriel-u6', f: 0, on: 'enemy', at: 0, dur: 150, size: 1.7, y: -0.12 }, { s: 'floriel-u6', f: 1, on: 'enemy', at: 126, dur: 170, size: 1.7, y: -0.12 },
    { s: 'floriel-u6', f: 2, on: 'enemy', at: 270, dur: 320, size: 1.7, y: -0.12 }, { s: 'floriel-u6', f: 3, on: 'enemy', at: 558, dur: 400, size: 1.7, y: -0.12 }],
    se: [],
    hide: '.ark-holy-rain__sky,.ark-holy-rain__rays,.ark-holy-rain__impact,.ark-holy-rain__sparkles,.spm__finish,.spm__shock' },
});
// ライガーの固有技のうち、雷を落とす技(段階 0・2・5)だけをステップ1で替える
const BATTLE_FX_RENEW_TIGER_THUNDER = Object.freeze(['Tiger-u0', 'Tiger-u2', 'Tiger-u5']);
// フロリエル固有 Lv.5 は、技の出自と枠(フロリエル・固有・6枠目)で見分ける。技の名前の文字列では決め打ちしない(名前が変わっても・受け継いだ子が使っても同じ)。
//   この技は型の表では見せ場の動き(sig = アークと同じ光の雨 arkHolyRain)なので、型(theme)では引けない
const BATTLE_FX_RENEW_FLORIEL_U6 = Object.freeze({ monId: 'Floriel', kind: 'unique', index: 5 });
const battleFxRenewIsFlorielU6 = (attackerId, skillName) => {
  if (!skillName || typeof skillMotionSlotOf !== 'function') return false;
  const slot = skillMotionSlotOf(attackerId, skillName, true);
  const want = BATTLE_FX_RENEW_FLORIEL_U6;
  return !!slot && slot.monId === want.monId && slot.kind === want.kind && slot.index === want.index;
};
// ==== フロリエルのほかの17技の専用の絵と音(2026-12-19・社長承認と 09:58 の演出一任。素材 ♪ぽっけ♪ docs/progress/beat-quest-handoff の requests/floriel-all-18-assets-20261219-1014.md) ====
// 見分け方は Lv.5 と同じ(技の出自と枠。名前の文字列では決め打ちしない)。表の枠: n0〜n8 = 通常 Lv.0〜8 / u0〜u8 = 固有 Lv.0〜8
//   size/x/y … 敵の丸枠の幅に対する大きさとずれ(足元の絵は下へ・頭の上の絵は上へ)/ se … 専用の音を鳴らす時刻(放つ瞬間からの ms・既定 0)/
//   hit・ms … 当たる時刻と放つ長さ(技ごとの動きの型が引けない技だけ。通常 Lv.7 は見せ場の動き = 光の雨 900ms・見た目の当たり 522ms)/ rain … 光の雨の絵を隠す
//   ★溜め(固有技の 650ms・帯・暗転・属性の光・今までの溜めの音)は今までのまま。放つときだけ、敵の上に4コマを1つずつ出し、専用の音を1本鳴らす(今までの当たる音は鳴らさない)
//   ★4コマは 立ち上がり → ため → 着弾 → 余韻。着弾のコマ(3つ目)を技の当たる時刻に合わせる(技の数字・当たる時刻・待ち時間は変えない)
const BATTLE_FX_RENEW_FLORIEL = Object.freeze({
  n0: { size: 1.1, y: 0.3 },               // 雪芽よ闇に灯れ: 足元の雪芽が金に灯る
  n1: { size: 1.6 },                       // 風花よ宵を斬り裂け: 白紫の一筋の風
  n2: { size: 1.5 },                       // 霜華よ我が刃となれ: 霜の投射が一点で砕ける
  n3: { size: 1.6, y: -0.08 },             // 六花よ星を連れて降れ: 星芯の六花が3つ降る
  n4: { size: 1.4 },                       // 雪蕾よ静寂を砕け: 紫の氷の蕾が割れて雪粉に
  n5: { size: 1.8, y: 0.3 },               // 花明かりよ地平を渡れ: 足元を渡る光が敵の足元で開く
  n6: { size: 1.7, y: -0.05 },             // 白華よ天を衝け: 霜から白銀の柱
  n7: { size: 1.7, y: -0.1, hit: 522, ms: 900, rain: true }, // 冬虹よ夜空に架かれ: 三色の弧が架かって霜に
  n8: { size: 1.6 },                       // 花弁よ蒼穹を舞え: 青い風で花びらが舞い、敵の位置で弾ける
  u0: { size: 1.6, y: -0.35, se: 28 },     // 戴け凍て星の花冠: 小花が集まって冠になり散る
  u1: { size: 1.8, y: -0.1 },              // 銀百合よ夜天を貫け: 銀のつぼみから銀の柱
  u2: { size: 1.6, y: 0.12 },              // 目醒めよ氷棺の花: 氷棺の蓋が開いて一輪が咲く
  u3: { size: 1.6, y: -0.15 },             // 聖夜の花鐘よ雪天に鳴れ: 花鐘が鳴って雪の音波
  u4: { size: 1.8 },                       // 蒼き翼よ吹雪を纏え: 蒼い羽根の二筋から吹雪
  u6: { size: 1.8, y: 0.25 },              // 終わらぬ冬よ万花に還れ: 氷の割れ目が花びらにほどける
  u7: { size: 1.7 },                       // 花束よ誓いの剣と成れ: 薔薇色の一閃と花びら
  u8: { size: 1.9, y: -0.05, se: 10 },     // 幽幻なる氷華の大輪: 光輪に咲く氷華
});
// フロリエルの技なら表の枠('n0' など)を返す。isUnique: 固有技か(固有技の放つときは anim.charge === false)
const battleFxRenewFlorielKeyOf = (attackerId, skillName, isUnique) => {
  if (!skillName || typeof skillMotionSlotOf !== 'function') return null;
  const slot = skillMotionSlotOf(attackerId, skillName, !!isUnique);
  if (!slot || slot.monId !== 'Floriel') return null;
  const key = `${slot.kind === 'unique' ? 'u' : 'n'}${slot.index}`;
  return BATTLE_FX_RENEW_FLORIEL[key] ? key : null;
};
// 今までの飾り(フロリエルの技の動きの光の玉・輪・粒・飛ぶ物・線・敵に重ねる絵)を隠す。本人の動き・固有技のオーラは残す
const BATTLE_FX_RENEW_FLORIEL_HIDE = ['.thm-atk__core', '.thm-atk__ring', '.thm-atk__bit', '.skfx-over', '.skfx-layer', '.skfx-line'].map((c) => `[data-skill-fx^="Floriel-"] ${c}`).join(',') + ',.atk-target-fx';
// 組み立てを作る(形は BATTLE_FX_RENEW の1件と同じ)。hit/ms … 当たる時刻と放つ長さ
const battleFxRenewFlorielSpec = (key, hit, ms, unique) => {
  const t = BATTLE_FX_RENEW_FLORIEL[key];
  const H = Math.max(120, Number(hit) || 400), L = Math.max(H + 200, Number(ms) || H + 400);
  // 当たりの早い技(300ms 未満・通常 Lv.1 と固有 Lv.7)は1・2コマ目を早めて、2コマ目も見える長さを取る
  const early = H < 300;
  const at = [Math.round(H * (early ? 0.15 : 0.3)), Math.round(H * (early ? 0.5 : 0.65))];
  at.push(Math.max(at[1] + 40, H - 30));
  at.push(H + Math.round(Math.min(280, Math.max(120, (L - H) * 0.45))));
  // 次のコマへは少し重ねて渡す(重ねる長さはコマの間隔の2割まで・最大 30〜40ms。当たりの早い技で前のコマが残りすぎない)
  const lap = (i, max) => Math.min(max, Math.round((at[i + 1] - at[i]) * 0.2));
  const dur = [at[1] - at[0] + lap(0, 30), at[2] - at[1] + lap(1, 30), at[3] - at[2] + lap(2, 40), Math.max(300, L - at[3] + 200)];
  const fx = at.map((a, f) => ({ s: `floriel-skill-${key}`, f, on: 'enemy', at: a, dur: dur[f], size: t.size || 1.6, x: t.x || 0, y: t.y || 0 }));
  const hide = BATTLE_FX_RENEW_FLORIEL_HIDE + (unique ? ',.spm__finish,.spm__shock,.uex-impact,.uex-pillar,.uex-crack' : '')
    + (t.rain ? ',.ark-holy-rain__sky,.ark-holy-rain__rays,.ark-holy-rain__impact,.ark-holy-rain__sparkles' : '');
  return { fx, se: [[`floriel:${key}`, t.se || 0]], hide };
};
// いまの攻撃(attackAnim)が一新した技かを返す。どれでもなければ null(今までの演出・音のまま)
//   返す値: { kind, hit, hit2 }(hit/hit2 は技ごとの動きの当たる時刻 ms。種族の動き・ザンは null)
//   attackerId: 攻撃する子の種族 / skillName: 技の名前(固有技の溜めは attackAnim に名前が無いので、呼ぶ側が渡す)
// 公開の印(17 の BATTLE_FX_RENEW_PUBLIC_RELEASE)が切のあいだは出さない。動画を撮る道具だけ window.__mhBattleFxRenewPreview で見られる
// ==== 全部の技へ広げる(ステップ3・台帳 r1205-056 追記7・社長「公開してから全技へ」) ====
// 上の5つのほかの技は、技の属性ごとに1つずつ決めた絵と音にする(打撃・炎・雷・魔法・斬撃・闇・氷・水・草・光)。
//   属性は技ごとの動き(SkillFxMotion)の着弾の型(form ← 技の色 c。24-battle-fx の SKM_FORM_OF_COLOR)、型の無い種族の動きは下の表で決める。
//   通常の技: 当たりの絵1つ(2回当たる技は2つ)。必殺技: 大きな当たり+少し遅れてもう1つ、溜めは足下に属性の色の光が立ちのぼる。
//   今までの使い回しの光の玉・輪・敵に重ねる絵(雷・爆発など)・必殺技の締めの線は、この技のあいだ隠す。飛んでいく物(弾・ハートなど)は残す
//   公開の印は BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE(17)。切のあいだは撮る道具だけ window.__mhBattleFxRenewAllPreview で見られる
const BATTLE_FX_RENEW_ELEM_OF_FORM = Object.freeze({ burst:'strike', rubble:'strike', none:'strike', fire:'fire', bolt:'bolt', psy:'magic', bloom:'magic',
  slash:'slash', rend:'slash', void:'dark', ice:'ice', water:'water', thorn:'plant', light:'holy' });
// 型(form)を持たない種族の動き・ユグドラシル種の通常の技
const BATTLE_FX_RENEW_ELEM_OF_THEME = Object.freeze({ stomp:'strike', rocks:'strike', crush:'strike', claw:'slash', beam:'holy', magic:'magic', petals:'magic', vine:'plant',
  ygHeadbutt:'strike', ygAirDive:'strike', ygGreenLight:'plant', ygTongue:'strike', ygRoll:'strike', ygMoonDrop:'magic', ygCandy:'magic', ygStrawberry:'fire',
  ygCakeCut:'slash', ygShadow:'dark' });
// 必殺技の溜めで、技の型が引けない子(見せ場の動き atkMotion で撃つ子)の属性
const BATTLE_FX_RENEW_ELEM_OF_MOTION = Object.freeze({ pandoraDualThunder:'bolt', arkHolyRain:'holy', miaSongNotes:'magic', floatStab:'dark', waterBurst:'water',
  zanCombo:'slash', eikiSakuraCombo:'magic', kenshiTwinBlade:'slash' });
// 属性ごとの絵と音。s: 当たりの絵 / cast: 撃つときの音 / hit: 当たる音(ずらす ms)/ big: 必殺技の当たる音 / hit2: 2回目の当たりの音 / charge: 溜めの音 /
//   tone: 溜めの光(金の電気 spark-rise)の色を回す CSS の filter
const BATTLE_FX_RENEW_ELEM = Object.freeze({
  strike: { s:'toon-star', hit:['punch', 0], charge:'swing', tone:'hue-rotate(-25deg) saturate(1.3)' },
  fire:   { s:'flame-swirl', cast:'fireCast', hit:['fireHit', 0], big:'fireBig', charge:'fireCast', tone:'hue-rotate(-35deg) saturate(1.6)' },
  bolt:   { s:'thunder-ball', hit:['thunder', -20], charge:'elecCharge', tone:'' },
  magic:  { s:'sparkle-pink', cast:'magicCast', hit:['magicHit', 0], charge:'magicCast', tone:'hue-rotate(265deg) saturate(1.3)' },
  slash:  { s:'slash-cyan', rot:39, hit:['blade1', 0], hit2:'blade2', charge:'swing', tone:'hue-rotate(140deg)' },
  dark:   { s:'smoke-dark', hit:['darkHit', 0], charge:'magicCast', tone:'hue-rotate(225deg) brightness(.75) saturate(1.4)' },
  ice:    { s:'ice-glow', hit:['iceHit', 0], charge:'magicCast', tone:'hue-rotate(150deg) saturate(.8) brightness(1.15)' },
  water:  { s:'water-splash', y:-0.22, hit:['waterHit', 0], charge:'magicCast', tone:'hue-rotate(170deg) saturate(1.3)' },
  plant:  { s:'leaf-green', hit:['plantHit', 0], charge:'magicCast', tone:'hue-rotate(65deg) saturate(1.2)' },
  holy:   { s:'holy-glow', hit:['holyHit', 0], charge:'magicCast', tone:'brightness(1.15)' },
});
const BATTLE_FX_RENEW_ELEM_HIDE = '.thm-atk__core,.thm-atk__ring,.skfx-over';
const battleFxRenewAllOn = () => (typeof BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE !== 'undefined' && BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE === true)
  || (typeof window !== 'undefined' && window.__mhBattleFxRenewAllPreview === true);
// 技の型(theme)から属性を返す
//   殴る・蹴る・回る・投げる体の動き(body)で、色が属性を持たない技(桃・モッチー・桜・白・金・岩・宇宙・念)と青い技は打撃、斬る動きは斬撃にする
//   (例: モッチーの体当たりは c:'mocchi' で型が bloom = 魔法の光の粒に、ライガーの体当たりは青で水しぶきになってしまう。青はその子の色のことが多い)
const BATTLE_FX_RENEW_PHYS_BODY = Object.freeze(['bash', 'jump', 'roll', 'jab', 'kick', 'flip', 'dash', 'gallop', 'lick', 'spin', 'toss']);
const BATTLE_FX_RENEW_PLAIN_FORM = Object.freeze(['bloom', 'psy', 'light', 'rubble', 'burst', 'none']);
const battleFxRenewElemOf = (theme) => {
  const sp = theme && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(theme) : null;
  if (sp && sp.form && BATTLE_FX_RENEW_PHYS_BODY.includes(sp.body) && (BATTLE_FX_RENEW_PLAIN_FORM.includes(sp.form) || sp.form === 'water')) return 'strike';
  if (sp && sp.form && sp.body === 'slash' && BATTLE_FX_RENEW_PLAIN_FORM.includes(sp.form)) return 'slash';
  return (sp && sp.form && BATTLE_FX_RENEW_ELEM_OF_FORM[sp.form]) || BATTLE_FX_RENEW_ELEM_OF_THEME[theme] || 'strike';
};
// 属性の組み立てを作る(mode: 'normal' 通常の技 / 'unique' 必殺技の当たり / 'charge' 必殺技の溜め)。形は BATTLE_FX_RENEW の1件と同じ
const battleFxRenewElemSpec = (elem, mode) => {
  const e = BATTLE_FX_RENEW_ELEM[elem] || BATTLE_FX_RENEW_ELEM.strike;
  if (mode === 'charge') return { fx: [{ s: 'spark-rise', on: 'slot', at: 0, dur: 650, size: 1.5, y: -0.1, loop: true, tone: e.tone }], se: [[e.charge || 'magicCast', 20]] };
  const big = mode === 'unique';
  const rot = e.rot || 0;
  const y = e.y || 0;
  const fx = [{ s: e.s, on: 'enemy', at: ['hit', -10], dur: big ? 400 : 300, size: big ? 1.55 : 1.15, y, rot }];
  // 2回当たる技(hit2 がある技)は2つ目を少しずらして小さく。必殺技はさらに少し遅れてもう1つ(1技3枚まで)
  fx.push({ s: e.s, on: 'enemy', at: ['hit2', -10], dur: 280, size: 1.0, x: 0.16, y: y - 0.1, rot: rot + 30 });
  if (big) fx.push({ s: e.s, on: 'enemy', at: ['hit', 130], dur: 320, size: 1.05, x: -0.18, y: y + 0.08, rot: rot - 25 });
  const se = [];
  if (e.cast) se.push([e.cast, 0]);
  se.push([big && e.big ? e.big : e.hit[0], ['hit', e.hit[1]]]);
  if (e.hit2) se.push([e.hit2, ['hit2', 0]]);
  // 必殺技は、共通の衝撃の輪・締めの光の線(どの技も同じ)と光の柱・地割れ(光の技の使い回し)だけ隠す。
  //   型ごとの締めの絵(氷の柱・炎の柱・雷など。uex-impact の中の SpecialFinish)は属性に合っているので残す
  return { fx, se, hide: BATTLE_FX_RENEW_ELEM_HIDE + (big ? ',.spm__finish:not(.uex-impact .spm__finish),.spm__shock,.uex-pillar,.uex-crack' : '') };
};
// 型の無い種族の動き(stomp など)は当たる時刻を持たないので、動きの長さの半ばを当たる時刻にする
const battleFxRenewHitOfTheme = (theme) => {
  const ms = typeof THEMED_ATTACK_MS !== 'undefined' && THEMED_ATTACK_MS[theme] ? THEMED_ATTACK_MS[theme] : 450;
  return Math.round(ms * 0.45);
};
const battleFxRenewOn = () => (typeof BATTLE_FX_RENEW_PUBLIC_RELEASE !== 'undefined' && BATTLE_FX_RENEW_PUBLIC_RELEASE === true)
  || (typeof window !== 'undefined' && window.__mhBattleFxRenewPreview === true);
const battleFxRenewKindOf = (anim, attackerId, skillName = null) => {
  if (!anim || !battleFxRenewOn()) return null;
  const name = String(skillName || anim.skillName || '');
  const out = (kind, theme = null) => {
    const sp = theme && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(theme) : null;
    return { kind, hit: sp && Number.isFinite(sp.hit) ? sp.hit : null, hit2: sp && Number.isFinite(sp.hit2) ? sp.hit2 : null };
  };
  // 属性の組み立て(全部の技へ広げた分)。spec を持たせて返す
  const all = battleFxRenewAllOn();
  const elemOut = (elem, mode, theme = null) => {
    const o = out(`${mode}:${elem}`, theme);
    if (mode !== 'charge' && o.hit == null) o.hit = battleFxRenewHitOfTheme(theme);
    return { ...o, elem, spec: battleFxRenewElemSpec(elem, mode) };
  };
  if (anim.charge === true) {
    const t = typeof skillAttackThemeOf === 'function' ? skillAttackThemeOf(attackerId, name, true) : null;
    if (attackerId === 'Tiger' && BATTLE_FX_RENEW_TIGER_THUNDER.includes(t)) return out('tigerCharge');
    if (battleFxRenewIsFlorielU6(attackerId, name)) return out('florielU6Charge');
    if (!all) return null;
    const mon = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[attackerId] : null;
    const elem = t ? battleFxRenewElemOf(t) : (BATTLE_FX_RENEW_ELEM_OF_MOTION[mon && mon.atkMotion] || 'strike');
    return elemOut(elem, 'charge');
  }
  if (anim.charge === false && battleFxRenewIsFlorielU6(attackerId, name)) return out('florielU6');
  // フロリエルのほかの技(溜めは今までのまま・放つときだけ)
  if (anim.charge !== true && !anim.zanCombo) {
    const fk = battleFxRenewFlorielKeyOf(attackerId, name, anim.charge === false);
    if (fk) {
      const unique = fk[0] === 'u', row = BATTLE_FX_RENEW_FLORIEL[fk];
      const th = typeof skillAttackThemeOf === 'function' ? skillAttackThemeOf(attackerId, name, unique) : null;
      const sp = th && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(th) : null;
      const hit = Number.isFinite(row.hit) ? row.hit : (sp && Number.isFinite(sp.hit) ? sp.hit : null);
      const ms = Number.isFinite(row.ms) ? row.ms : (sp && Number.isFinite(sp.ms) ? sp.ms : null);
      return { kind: `floriel:${fk}`, hit, hit2: null, spec: battleFxRenewFlorielSpec(fk, hit, ms, unique) };
    }
  }
  if (anim.zanCombo) return !anim.sakura && anim.charge !== false ? out('zan') : null;
  const theme = typeof themedAttackKindOf === 'function' ? themedAttackKindOf(anim, attackerId) : null;
  if (!theme) return null;
  if (anim.charge === false) {
    if (BATTLE_FX_RENEW_TIGER_THUNDER.includes(theme)) return out('tigerThunder', theme);
    return all ? elemOut(battleFxRenewElemOf(theme), 'unique', theme) : null;
  }
  if (theme === 'Pixie-n7') return out('pixieKiss', theme);
  if (theme === 'punch' || theme === 'fire') return out(theme);
  return all ? elemOut(battleFxRenewElemOf(theme), 'normal', theme) : null;
};
// info(battleFxRenewKindOf の返す値)の組み立て
const battleFxRenewSpecOf = (info) => (info ? (info.spec || BATTLE_FX_RENEW[info.kind] || null) : null);
// at の書き方(数字 / ['hit', ずらす] / ['hit2', ずらす])を ms へ直す。当たる時刻が分からなければ null(出さない)
const battleFxRenewAt = (at, info) => {
  if (Number.isFinite(at)) return at;
  if (!Array.isArray(at)) return null;
  const base = at[0] === 'hit2' ? (info && info.hit2) : (info && info.hit);
  return Number.isFinite(base) ? Math.max(0, base + (Number(at[1]) || 0)) : null;
};
// 一新した技の音を鳴らす(info は battleFxRenewKindOf の返す値)。鳴らしたら true(呼ぶ側は今までの合成音を鳴らさない)。msOf は戦闘の速さで縮める関数(60-app の battleMs)
const battleFxRenewPlaySe = (info, msOf) => {
  const spec = battleFxRenewSpecOf(info);
  if (!spec || !spec.se || typeof Audio_ === 'undefined' || !Audio_.playSeFile) return false;
  const ms = typeof msOf === 'function' ? msOf : (v) => v;
  spec.se.forEach(([k, at]) => {
    const src = battleFxRenewSeSrc(k);
    if (!src) return;
    const play = () => { try { Audio_.playSeFile(src); } catch (e) {} };
    const t = battleFxRenewAt(at, info);
    if (t == null) return;
    const wait = Math.max(0, Math.round(ms(t)));
    if (wait <= 0) play(); else setTimeout(play, wait);
  });
  return true;
};
// バトル画面を開いたら、絵と音を先に読んでおく(最初の1回だけ絵が遅れて出るのを防ぐ)。起動時の読み込みには入れない
let battleFxRenewPreloaded = false;
const battleFxRenewPreload = () => {
  if (battleFxRenewPreloaded) return;
  battleFxRenewPreloaded = true;
  Object.values(BATTLE_FX_RENEW_SHEETS).forEach((sh) => { if (!sh.lazy && typeof Image === 'function') { const im = new Image(); im.decoding = 'async'; im.src = sh.src; } });
  Object.values(BATTLE_FX_RENEW_SE).forEach((src) => { if (typeof Audio_ !== 'undefined' && Audio_.preloadSE) Audio_.preloadSE(src); });
};
// 技に1つだけの絵と音(lazy)は、その技を持つ子が居るときだけ読む。ids … 並んでいる子の種族(受け継いだ技は持ち主の種族では分からないので、出自の子が居るときだけ)
const BATTLE_FX_RENEW_LAZY_OF = Object.freeze({ Floriel: { sheets: ['floriel-u6', ...Object.keys(BATTLE_FX_RENEW_FLORIEL).map((k) => `floriel-skill-${k}`)],
  se: ['florielU6', ...Object.keys(BATTLE_FX_RENEW_FLORIEL).map((k) => `floriel:${k}`)] } });
const battleFxRenewLazyDone = new Set();
const battleFxRenewPreloadFor = (ids) => {
  (Array.isArray(ids) ? ids : []).forEach((id) => {
    const set = BATTLE_FX_RENEW_LAZY_OF[id];
    if (!set || battleFxRenewLazyDone.has(id)) return;
    battleFxRenewLazyDone.add(id);
    set.sheets.forEach((k) => { const sh = BATTLE_FX_RENEW_SHEETS[k]; if (sh && typeof Image === 'function') { const im = new Image(); im.decoding = 'async'; im.src = sh.src; } });
    set.se.forEach((k) => { const src = BATTLE_FX_RENEW_SE_LAZY[k]; if (src && typeof Audio_ !== 'undefined' && Audio_.preloadSE) Audio_.preloadSE(src); });
  });
};
// 図鑑の試し見(攻撃アクション)で鳴らす音。今までの試し見は音を出さないので、技に1本だけの専用の音(lazy)の技だけ鳴らす。
//   wanted … 鳴らす直前にまだその再生か(閉じた・別の技へ切り替えた後は鳴らさない)。返すのは止める手立て({stop})か null
//   フロリエルのほかの技(floriel:<枠>)は放つときに鳴らす(図鑑ではずらす ms は使わずすぐ鳴らす)
const BATTLE_FX_RENEW_PREVIEW_SE_KINDS = Object.freeze(['florielU6Charge', ...Object.keys(BATTLE_FX_RENEW_FLORIEL).map((k) => `floriel:${k}`)]);
// 図鑑の試し見で専用の絵を出す技(57 の BattleFxRenewLayer only)
const BATTLE_FX_RENEW_DEX_KINDS = Object.freeze(['florielU6Charge', 'florielU6', ...Object.keys(BATTLE_FX_RENEW_FLORIEL).map((k) => `floriel:${k}`)]);
const battleFxRenewPreviewSe = async (info, wanted) => {
  if (!info || !BATTLE_FX_RENEW_PREVIEW_SE_KINDS.includes(info.kind) || typeof Audio_ === 'undefined' || !Audio_.fgPlaySeFile) return null;
  const spec = battleFxRenewSpecOf(info);
  const first = spec && Array.isArray(spec.se) ? spec.se.find(([k, at]) => BATTLE_FX_RENEW_SE_LAZY[k] && Number.isFinite(at)) : null;
  if (!first) return null;
  try { return await Audio_.fgPlaySeFile(BATTLE_FX_RENEW_SE_LAZY[first[0]], { wanted: typeof wanted === 'function' ? wanted : () => true }); } catch (e) { return null; }
};
// バトルの画面に置く(何も描かない)。並んでいる子が変わったら、その子の技の専用の絵と音を先に読む
const BattleFxRenewPreloader = ({ ids }) => {
  const key = Array.isArray(ids) ? ids.filter(Boolean).join(',') : '';
  React.useEffect(() => { if (key) battleFxRenewPreloadFor(key.split(',')); }, [key]);
  return null;
};
// 1つの絵(コマ送り)。外の枠が見える時間と位置、中の帯が横へコマを送る
//   ★帯は「枠の大きさの背景」にして背景の位置でコマを送る(r1207-028 レイドで落ちる)。前は帯の絵を枠の n 倍の幅に広げて transform で送っていたので、
//     1枚出すたびに帯全体(雷で 幅5000px×高300px・端末の点で 3倍)の描画の層ができ、iPhone の Safari は動く層を丸ごと描いて持つため1枚で数十MBになっていた。
//     見た目(コマの絵・速さ・大きさ)は同じ。層は枠の大きさだけになる
const btfxStripEnd = (n) => `${Math.round((n / Math.max(1, n - 1)) * 10000) / 100}%`;
const BattleFxRenewSprite = ({ k, x, y, size, delay, dur, loop, rot, tone, f = null }) => {
  const fixed = Number.isInteger(f) && f >= 0;
  const sh = BATTLE_FX_RENEW_SHEETS[k];
  if (!sh) return null;
  const w = Math.round(size), h = Math.round(size * sh.h / sh.w);
  const frameMs = loop ? Math.max(320, sh.n * 55) : dur;
  return (
    <i data-btfx={k} data-btfx-loop={loop ? 'true' : undefined} data-btfx-frame={fixed ? f : undefined} style={{ left: Math.round(x), top: Math.round(y), width: w, height: h, marginLeft: -Math.round(w / 2), marginTop: -Math.round(h / 2),
      '--btfx-n': sh.n, '--btfx-rot': `${rot || 0}deg`, ...(tone ? { filter: tone } : {}), animationDelay: `${Math.round(delay)}ms`, animationDuration: `${Math.round(dur)}ms` }}>
      <b style={{ backgroundImage: `url("${sh.src}")`, '--btfx-end': btfxStripEnd(sh.n), animationDelay: `${Math.round(delay)}ms`, animationDuration: `${Math.round(frameMs)}ms`,
        ...(fixed ? { backgroundPosition: `${sh.n > 1 ? Math.round((Math.min(f, sh.n - 1) / (sh.n - 1)) * 10000) / 100 : 0}% 0` } : {}) }}/>
    </i>
  );
};
// 見た目(この部品だけが使う)。必殺技の閃光は全部の必殺技で弱めた(70-bootstrap の .spm__flash)
const BATTLE_FX_RENEW_CSS = `
[data-btfx]{position:absolute;display:block;overflow:hidden;opacity:0;pointer-events:none;contain:layout paint;transform:rotate(var(--btfx-rot,0deg));animation-name:btfxShow;animation-timing-function:linear;animation-fill-mode:forwards}
[data-btfx-loop]{animation-name:btfxShowLoop}
[data-btfx]>b{display:block;width:100%;height:100%;background-repeat:no-repeat;background-size:calc(100% * var(--btfx-n)) 100%;background-position:0 0;animation-name:btfxStep;animation-timing-function:steps(var(--btfx-n));animation-fill-mode:both}
[data-btfx-loop]>b{animation-iteration-count:infinite}
[data-btfx-frame]>b{animation:none}
@keyframes btfxStep{from{background-position:0 0}to{background-position:var(--btfx-end) 0}}
@keyframes btfxShow{0%,88%{opacity:1}100%{opacity:0}}
@keyframes btfxShowLoop{0%{opacity:0}12%,85%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){[data-btfx]{display:none}}`;
// 技の絵をまとめて置く。敵の丸枠(data-attack-target)と使う子の枠(data-slot-index)の位置を測って、画面に重ねる
//   off: 画面の軽さが「軽め」「最軽量」など(絵を出さない)/ speed: 戦闘の速さ(時刻を縮める)
//   only: 出す技(kind)をしぼる(図鑑の試し見は専用の演出の技だけ・2026-12-19)/ target: 敵の丸枠の代わりに使う所(図鑑は敵が居ないので立ち絵)/
//   targetLift: target の高さの何割ぶん上へずらすか(図鑑は立ち絵の頭の上へ)
const BattleFxRenewLayer = ({ anim, attackerId, skillName = null, speed = 1, off = false, only = null, target = null, targetLift = 0 }) => {
  const info0 = off ? null : battleFxRenewKindOf(anim, attackerId, skillName);
  const info = info0 && (!Array.isArray(only) || only.includes(info0.kind)) ? info0 : null;
  const kind = info ? info.kind : null;
  const [geo, setGeo] = React.useState(null);
  React.useEffect(() => { if (!Array.isArray(only)) battleFxRenewPreload(); }, []);
  React.useLayoutEffect(() => {
    if (!kind || typeof document === 'undefined') { setGeo(null); return; }
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
    const enemy0 = box(document.querySelector(target || '[data-attack-target]'));
    const lift = Number(targetLift) || 0;
    const enemy = enemy0 && lift ? { ...enemy0, y: enemy0.y - enemy0.h * lift } : enemy0;
    const slotEl = anim && anim.slotIndex != null ? document.querySelector(`[data-slot-index="${anim.slotIndex}"]`) : null;
    setGeo({ enemy, slot: box(slotEl) });
  }, [kind, anim, target, targetLift]);
  if (!kind || !geo) return null;
  const spec = battleFxRenewSpecOf(info);
  if (!spec) return null;
  const sp = Number(speed);
  const scale = 1 / (Number.isFinite(sp) && sp > 0 ? sp : 1);
  const out = [];
  spec.fx.forEach((p, i) => {
    const base = p.on === 'slot' ? geo.slot : geo.enemy;
    const at = battleFxRenewAt(p.at, info);
    if (!base || at == null) return;
    const unit = p.on === 'slot' ? Math.max(48, Math.min(base.w, 120)) : Math.max(90, Math.min(base.w, 170));
    out.push(<BattleFxRenewSprite key={`${kind}-${i}`} k={p.s} x={base.x + (p.x || 0) * unit} y={base.y + (p.y || 0) * unit} size={unit * (p.size || 1)}
      delay={at * scale} dur={Math.max(120, p.dur * scale)} loop={!!p.loop} rot={p.rot} tone={p.tone} f={p.f}/>);
  });
  return ReactDOM.createPortal(
    <div data-battle-fx-renew={kind} aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 9600 }}>
      <style>{BATTLE_FX_RENEW_CSS + (spec.hide ? `${spec.hide}{display:none !important}` : '')}</style>
      {out}
    </div>,
    document.body
  );
};

// ==== 勝ち負け・操作音(ステップ2・社長「勝ち負けの演出・操作音も新しく」) ====
// 鳴らしたら true(呼ぶ側は今までの合成音を鳴らさない)。公開の印が切なら何もせず false
//   ko 敵を倒した / lose 負け・リタイアの画面 / cardPick カードを選ぶ / cardPlay カードを出す / guard ガード
const battleFxRenewUiSe = (name) => {
  if (!battleFxRenewOn() || typeof Audio_ === 'undefined' || !Audio_.playSeFile) return false;
  const src = BATTLE_FX_RENEW_SE[name];
  if (!src) return false;
  try { Audio_.playSeFile(src); } catch (e) {}
  return true;
};
// 敵を倒した瞬間: 画面全体の白い光のかわりに、敵の上で大きな星形のはじけと衝撃の輪(公開の印が入っているときだけ。41 の EnemyDefeatFx が呼ぶ)
const BattleFxRenewKoBurst = () => {
  const [pos, setPos] = React.useState(null);
  React.useLayoutEffect(() => {
    const el = typeof document !== 'undefined' ? document.querySelector('[data-attack-target]') : null;
    if (!el) { setPos(null); return; }
    const r = el.getBoundingClientRect();
    setPos({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.max(90, Math.min(r.width, 170)) });
  }, []);
  if (!pos) return null;
  return (
    <div data-battle-fx-renew="ko" aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 68000 }}>
      <style>{BATTLE_FX_RENEW_CSS + `[data-btfx-ko-ring]{position:absolute;border-radius:50%;border:4px solid rgba(254,240,138,.95);box-shadow:0 0 14px rgba(251,191,36,.9);opacity:0;animation:btfxKoRing 520ms ease-out 40ms forwards}
@keyframes btfxKoRing{0%{opacity:0;transform:scale(.3)}20%{opacity:1}100%{opacity:0;transform:scale(2.4)}}
@media (prefers-reduced-motion: reduce){[data-btfx-ko-ring]{display:none}}`}</style>
      <i data-btfx-ko-ring style={{ left: pos.x - pos.w / 2, top: pos.y - pos.w / 2, width: pos.w, height: pos.w }}/>
      <BattleFxRenewSprite k="toon-star" x={pos.x} y={pos.y} size={pos.w * 1.9} delay={0} dur={560} rot={8}/>
    </div>
  );
};

// ==== 敵の技の絵文字 → エフェクトの絵(ステップ2・社長「敵の技の絵文字をエフェクトに」・窓口「絵文字を演出の絵に使わない」) ====
// 公開の印が入っているときだけ、71 の敵の技(TACTICS_ENEMY_MOTION_SETS の絵文字・飛ばす物・当たりの印・覚醒ムーとカワズモーの飾り)を
// 絵文字のかわりにこの表の絵で出す。表に無い絵文字は星形のはじけ(打撃)にする
const BATTLE_FX_RENEW_EMOJI_SHEET = Object.freeze({
  '💥':'toon-star', '🐾':'toon-star', '🎲':'toon-star', '✋':'toon-star', '👊':'toon-star',
  '🔥':'flame-swirl', '🎃':'flame-swirl', '☄️':'flame-swirl',
  '⚡':'thunder-ball',
  '🌊':'water-splash', '💧':'water-splash', '💦':'water-splash',
  '💨':'slash-cyan', '🌪️':'slash-cyan',
  '💀':'smoke-dark', '👻':'smoke-dark', '🌀':'smoke-dark', '🩸':'smoke-dark', '💜':'smoke-dark', '👁️':'smoke-dark', '☯️':'smoke-dark',
  '🌺':'sparkle-pink', '🎤':'sparkle-pink', '💗':'sparkle-pink', '💤':'sparkle-pink', '💋':'sparkle-pink', '🍬':'sparkle-pink',
  '🌙':'sparkle-pink', '✨':'sparkle-pink', '🪶':'sparkle-pink', '🔧':'sparkle-pink',
});
const battleFxRenewEmojiSheet = (emoji) => {
  if (!emoji) return null;
  const e = String(emoji).trim();
  return BATTLE_FX_RENEW_EMOJI_SHEET[e] || BATTLE_FX_RENEW_EMOJI_SHEET[e.replace(/\uFE0F/g, '')] || BATTLE_FX_RENEW_EMOJI_SHEET[`${e.replace(/\uFE0F/g, '')}\uFE0F`] || 'toon-star';
};
// 動く飾り(<i> の中の絵文字)の代わりに、同じ大きさでコマを回し続ける絵。外の <i> の動き(落ちる・回る)はそのまま
const BattleFxRenewGlyph = ({ emoji, scale = 1.8 }) => {
  const sh = BATTLE_FX_RENEW_SHEETS[battleFxRenewEmojiSheet(emoji)];
  if (!sh) return null;
  return (
    <span data-btfx-glyph="" aria-hidden="true" style={{ display: 'inline-block', position: 'relative', overflow: 'hidden', verticalAlign: 'middle', width: `${scale}em`, height: `${scale * sh.h / sh.w}em`, '--btfx-n': sh.n,
      backgroundImage: `url("${sh.src}")`, '--btfx-end': btfxStripEnd(sh.n) }}>
      <style>{'[data-btfx-glyph]{background-repeat:no-repeat;background-size:calc(100% * var(--btfx-n)) 100%;background-position:0 0;animation:btfxGlyph 640ms steps(var(--btfx-n)) infinite}@keyframes btfxGlyph{from{background-position:0 0}to{background-position:var(--btfx-end) 0}}@media (prefers-reduced-motion: reduce){[data-btfx-glyph]{animation:none}}'}</style>
    </span>
  );
};
// 敵の丸枠の上に重ねていた絵文字(--em-e)の代わり。技が出るたびに1回はじける(親の data-em-fx-el の中に置く)
const BattleFxRenewEmojiBurst = ({ emoji }) => {
  const sh = BATTLE_FX_RENEW_SHEETS[battleFxRenewEmojiSheet(emoji)];
  if (!sh) return null;
  return (
    <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
      <style>{BATTLE_FX_RENEW_CSS}</style>
      <BattleFxRenewSprite k={battleFxRenewEmojiSheet(emoji)} x={0} y={0} size={130} delay={160} dur={620}/>
    </span>
  );
};
// 味方の枠に当たったときの絵(飛ばしていた絵文字・当たりの印の代わり)。geo は TacticsEnemyStageFx が測った枠の位置
const BattleFxRenewEnemyHit = ({ emoji, slots, ms, hit }) => {
  const k = battleFxRenewEmojiSheet(emoji);
  if (!k || !Array.isArray(slots) || !slots.length) return null;
  return (
    <>
      <style>{BATTLE_FX_RENEW_CSS}</style>
      {slots.map((t, i) => (
        <BattleFxRenewSprite key={`eh-${i}`} k={k} x={t.x} y={t.y} size={Math.min(t.w, t.h * 1.6) * 1.35} delay={Math.round(ms * hit)} dur={Math.max(300, Math.round(ms * 0.4))}/>
      ))}
    </>
  );
};

// ==== 敵の共通の演出に残っていた絵文字 → エフェクト(r1205-056 追記5・社長「絵文字も替えてから」) ====
// 71 の敵の丸枠の共通の演出(必殺技の溜めの ⚡ の輪・移動の 💨・通常攻撃と予告の ❗・必殺技の予告の回る ⚡・ためるの ✨・ムーの共通の ⚡)を、
// 公開の印が入っているときだけ絵文字のかわりにこれで出す。外側の要素(置き場所・明滅・回転の動き)はそのままで、中身だけ替える。
//   大きさは外側の字の大きさ(text-2xl など)に合わせて em で決める。絵を使わない CSS の光なので軽い(同時にいくつ出しても描き直しは少ない)
const BATTLE_FX_RENEW_MARK_CSS = `[data-btfx-spark]{display:inline-block;width:.2em;height:.95em;border-radius:.1em;vertical-align:middle;transform:rotate(var(--btfx-tilt,16deg));
background:linear-gradient(180deg,#fff 0%,var(--btfx-c,#fde68a) 45%,rgba(255,255,255,0) 100%);box-shadow:0 0 .25em var(--btfx-c,#fde68a),0 0 .6em var(--btfx-c,#fde68a)}
[data-btfx-spark="dot"]{width:.42em;height:.42em;border-radius:50%;background:radial-gradient(circle,#fff 0%,var(--btfx-c,#fde68a) 55%,rgba(255,255,255,0) 100%)}
[data-btfx-mark]{display:inline-block;font-family:system-ui,sans-serif;font-weight:900;font-style:italic;line-height:1;color:#fde047;-webkit-text-stroke:.06em #7c2d12;
text-shadow:0 0 .18em rgba(251,191,36,.95),0 .06em 0 #7c2d12;vertical-align:middle}`;
// 光の筋(雷・火花のかわり)。kind="dot" で丸い光の粒(✨のかわり)。color は光の色
const BattleFxRenewSpark = ({ color = '#fde68a', kind = null, tilt = 16 }) => (
  <>
    <style>{BATTLE_FX_RENEW_MARK_CSS}</style>
    <span data-btfx-spark={kind || ''} aria-hidden="true" style={{ '--btfx-c': color, '--btfx-tilt': `${tilt}deg` }}/>
  </>
);
// 「!」の印(❗のかわり)。絵文字ではなく、太い斜めの字に縁と光を付ける
const BattleFxRenewMark = () => (
  <>
    <style>{BATTLE_FX_RENEW_MARK_CSS}</style>
    <span data-btfx-mark="" aria-hidden="true">!</span>
  </>
);
