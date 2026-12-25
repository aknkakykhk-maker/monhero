const MOO_IMG = "";


// --- Game Data ---
const RANGE_LABELS = ["零", "近", "中", "遠"];
const rangeAttackDamageMultiplier = (card, attackStartDist) => {
  if (!card || card.type !== 'range_atk') return card?.mult || card?.baseMult || 1.0;
  return attackStartDist === card.rangeIdx ? card.mult : card.mult * 0.4;
};
// モンスターごとの間合い(距離)適性。距離ラベル配列と同じ並び([零,近,中,遠])のグレードを
// distAptitude:['C','C','C','C'] の形でモンスターデータに持たせ、そのモンスターが
// 該当スロットで攻撃した時のダメージに以下の倍率を掛ける。値は今後モンスターごとに調整予定。
// グレード配列: 下から上へ。C(=0%)を基準にG~Sは±5%刻み、S以上(S+~M)は+2.5%刻みで頭打ちはM(+25%)
// マスモンの「染色もどき」: Canvas上でHSVを直接置き換える簡易パレットスワップ。
// 元絵の全色相を一律にずらすだけの処理のため、モンスターによって仕上がりの色味は変わる("もどき")
// 以前はCSSのgrayscale/sepia/hue-rotateを重ねる方式だったが、grayscale()が知覚輝度(赤や青は
// 暗く見える重み)で明度を潰すため、部位の元の色によって同じ「白」「黒」でも明るさがバラバラに
// なったり、色付きの部位が元の色相の名残でくすんで見えたりする不具合があった。
// 現在は各ピクセルをHSVに変換し、色相・彩度は狙った色に固定で置き換え、明度(v)だけは元の陰影を
// 保つように狙った範囲(vMin〜vMax)へ線形に写像する方式にして、元の色に関わらず安定した発色にしている。
const MASU_COLOR_TARGET = {
  red: { h: 355, s: 0.8, vMin: 0.35, vMax: 0.95 },
  orange: { h: 28, s: 0.85, vMin: 0.4, vMax: 0.98 },
  yellow: { h: 48, s: 0.85, vMin: 0.45, vMax: 1.0 },
  lime: { h: 78, s: 0.75, vMin: 0.4, vMax: 0.95 },
  green: { h: 135, s: 0.65, vMin: 0.35, vMax: 0.9 },
  teal: { h: 168, s: 0.6, vMin: 0.3, vMax: 0.85 },
  cyan: { h: 190, s: 0.7, vMin: 0.35, vMax: 0.95 },
  sky: { h: 200, s: 0.75, vMin: 0.4, vMax: 0.98 },
  blue: { h: 220, s: 0.75, vMin: 0.35, vMax: 0.95 },
  purple: { h: 265, s: 0.65, vMin: 0.3, vMax: 0.9 },
  magenta: { h: 300, s: 0.65, vMin: 0.35, vMax: 0.95 },
  pink: { h: 330, s: 0.65, vMin: 0.4, vMax: 0.98 },
  black: { h: 0, s: 0, vMin: 0.06, vMax: 0.32 },
  white: { h: 0, s: 0, vMin: 0.78, vMax: 1.0 },
  gray: { h: 0, s: 0, vMin: 0.5, vMax: 0.82 },
};
// 薄め(パステル)系: 彩度を抑えて明度レンジを底上げし、鮮やかな色よりふんわりした発色にする
['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'sky', 'blue', 'purple', 'magenta', 'pink'].forEach((k) => {
  const t = MASU_COLOR_TARGET[k];
  MASU_COLOR_TARGET[k + '_light'] = { h: t.h, s: t.s * 0.45, vMin: Math.min(0.6, t.vMin + 0.2), vMax: 1.0 };
});
const MASU_COLOR_LABELS = { red: '赤', orange: '橙', yellow: '黄', lime: '黄緑', green: '緑', teal: '青緑', cyan: 'シアン', sky: '空色', blue: '青', purple: '紫', magenta: 'マゼンタ', pink: 'ピンク', black: '黒', white: '白', gray: '薄灰', red_light: '薄赤', orange_light: '薄橙', yellow_light: '薄黄', lime_light: '薄黄緑', green_light: '薄緑', teal_light: '薄青緑', cyan_light: '薄水色', sky_light: '薄空色', blue_light: '薄青', purple_light: '薄紫', magenta_light: '薄マゼンタ', pink_light: '薄ピンク' };
const MASU_COLOR_SWATCH = { red: '#ef4444', orange: '#f97316', yellow: '#eab308', lime: '#84cc16', green: '#22c55e', teal: '#14b8a6', cyan: '#06b6d4', sky: '#38bdf8', blue: '#3b82f6', purple: '#a855f7', magenta: '#d946ef', pink: '#ec4899', black: '#1f2937', white: '#f8fafc', gray: '#cbd5e1', red_light: '#fca5a5', orange_light: '#fdba74', yellow_light: '#fde047', lime_light: '#bef264', green_light: '#86efac', teal_light: '#5eead4', cyan_light: '#67e8f9', sky_light: '#7dd3fc', blue_light: '#93c5fd', purple_light: '#d8b4fe', magenta_light: '#f0abfc', pink_light: '#f9a8d4' };
// 「カスタム」色: プリセット18色に無い任意の色相・彩度・明度を選べるようにするため、
// 色id文字列自体に "custom:色相:彩度:明度"(彩度・明度は0-100の整数)を埋め込んでエンコードする。
// masu.colorsは元々ただの文字列配列なので、この方式ならデータモデルを変えずに保存できる
const _encodeCustomColorId = (h, s, v) => `custom:${Math.round(h)}:${Math.round(s * 100)}:${Math.round(v * 100)}`;
// 【部位ごとの透け具合(濃さ)】
// 色idの末尾に "@60" のように付ける。付いていなければ100%(そのまま塗る)。
//
// なぜ色idへ埋めるか: 染色データ(masu.colors)は文字列の配列で、画面の49か所へ
// そのまま流れている。別の配列を足すと49か所すべてに配り直すことになり、
// 渡し漏れた画面だけ濃さが効かない、という壊れ方をする。
// 色idに含めておけば、色が流れるところへ必ず濃さも一緒に流れる。
// 100%のときは "@100" を付けないので、濃さをいじっていない既存データは1文字も変わらない。
const MASU_COLOR_ALPHA_MIN = 10;   // これ未満は「色を選んだのに見えない」ので下限にする
const MASU_COLOR_ALPHA_MAX = 100;
const _clampColorAlpha = (pct) => Math.max(MASU_COLOR_ALPHA_MIN, Math.min(MASU_COLOR_ALPHA_MAX,
  Math.round(Number.isFinite(Number(pct)) ? Number(pct) : MASU_COLOR_ALPHA_MAX)));
// 色idを「色そのもの」と「濃さ(%)」に分ける。壊れた値・古い値は濃さ100%として読む
const splitColorAlpha = (colorId) => {
  if (typeof colorId !== 'string') return { base: colorId, alpha: MASU_COLOR_ALPHA_MAX };
  const at = colorId.lastIndexOf('@');
  if (at < 0) return { base: colorId, alpha: MASU_COLOR_ALPHA_MAX };
  const pct = Number(colorId.slice(at + 1));
  if (!Number.isFinite(pct)) return { base: colorId, alpha: MASU_COLOR_ALPHA_MAX };
  return { base: colorId.slice(0, at), alpha: _clampColorAlpha(pct) };
};
// 色idへ濃さを付け直す。100%のときは付けない(既存データと同じ文字列に保つ)
const withColorAlpha = (colorId, pct) => {
  if (typeof colorId !== 'string' || !colorId) return colorId;
  const { base } = splitColorAlpha(colorId);
  const alpha = _clampColorAlpha(pct);
  return alpha >= MASU_COLOR_ALPHA_MAX ? base : `${base}@${alpha}`;
};
const colorAlphaOf = (colorId) => splitColorAlpha(colorId).alpha;
const _parseCustomColorId = (rawColorId) => {
  const colorId = splitColorAlpha(rawColorId).base;
  if (typeof colorId !== 'string' || !colorId.startsWith('custom:')) return null;
  const parts = colorId.slice(7).split(':').map(Number);
  if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return null;
  const [h, s, v] = parts;
  return { h: Math.max(0, Math.min(360, h)), s: Math.max(0, Math.min(1, s / 100)), v: Math.max(0, Math.min(1, v / 100)) };
};
// プリセット色id・カスタム色idのどちらでも、染色エンジンが使う{h,s,vMin,vMax}形式に解決する
const _resolveColorTarget = (rawColorId) => {
  // 濃さ(@NN)は塗る色そのものには関係しないので、ここで外してから解決する
  const colorId = splitColorAlpha(rawColorId).base;
  if (MASU_COLOR_TARGET[colorId]) return MASU_COLOR_TARGET[colorId];
  const custom = _parseCustomColorId(colorId);
  if (!custom) return null;
  // プリセットは狙った明度を中心に前後へ幅を持たせて元絵の陰影を残す(だいたい0.5〜0.6幅)ため、
  // カスタムも選んだ明度(v)を中心に同じくらいの幅を取ってレンジ化する
  const vMin = Math.max(0.05, custom.v - 0.32);
  const vMax = Math.min(1.0, Math.max(custom.v + 0.24, vMin + 0.2));
  return { h: custom.h, s: custom.s, vMin, vMax };
};
const getColorSwatchHex = (rawColorId) => {
  // 見本の丸は「どの色か」を示すものなので、濃さ(@NN)は外して色だけを見る
  const colorId = splitColorAlpha(rawColorId).base;
  if (MASU_COLOR_SWATCH[colorId]) return MASU_COLOR_SWATCH[colorId];
  const custom = _parseCustomColorId(colorId);
  if (!custom) return '#64748b';
  const [r, g, b] = _hsvToRgb(custom.h, custom.s, Math.max(0.35, custom.v));
  return `rgb(${r},${g},${b})`;
};
// モンスター種ごとの「染色もどき」部位分割データ。各要素は画像内でその部位が持つ代表色相(度)。
// 事前にモンスター画像を解析して求めた、染色可能な部位ごとの判定条件。
// 各要素は次のいずれか:
//   数値(色相の角度)                    … その色相に最も近い彩度のあるピクセルを対象にする
//   {hue, vMin?, vMax?, sMin?, sMax?}     … 同じ色相でも明度・彩度が違う部位を区別したい場合(例: 体は明るい黄、目は暗い黄)
//   {hue, bbox?:[x0,y0,x1,y1]}           … 画像内の特定範囲(0〜1の相対座標)に絞って同じ色相の部位を区別したい場合
//   {white:true, sMax?, vMin?}           … 彩度が低い明るい部位(白目・白い毛など)を対象にする
//   {band:[y0,y1]}                       … 色を問わず、画像の縦位置(0〜1)だけで区切りたい場合(単色の直方体など)
//   [def, def, ...]                      … 上記のいずれかを複数並べ、いずれかにマッチすれば同じ1部位として扱う
//                                          (例: 色相の判定+離れた場所の白い部位を1つの染色枠にまとめたい場合)
//   {..., notBbox:[x0,y0,x1,y1] または矩形の配列} … その部位から必ず外す範囲(bboxの逆)
// 配列が空/未定義のモンスターは部位分割が綺麗に取れなかった(単色に近い等)ため、従来通り全身一括の染色のみ対応。
//
// 人魚2体の目は髪と同系色で、色だけでは分離できないため実測した範囲で必ず染色対象から外す。
const UNDINE_EYE_BOXES = [[0.370, 0.152, 0.438, 0.196], [0.498, 0.152, 0.567, 0.196]];
// モッチーの目も染色①(体)に入っていて、白で染めると瞳まで白くなり薄く見えていた
// (2026-09-11 にユーザーが指摘)。正式マスク(mocchi-dye-mask.PNG)側で目を透明にして
// 染めないようにしたので、ここは「狙って外した範囲」の宣言。
// image/dye-edge-check はこの範囲を塗り残しに数えない。
// 値は元絵から目(暗い楕円＋中の白いハイライト)を実測し、輪郭のアンチエイリアス分を含めたもの。
const MOCCHI_EYE_BOXES = [[0.333, 0.183, 0.392, 0.245], [0.603, 0.183, 0.663, 0.245]];
// ウンディーネの肌は、顔・首・耳・両腕・尾を別々に実測した範囲で判定する。
// 一枚の胴体矩形にすると衣装を巻き込み、反対に細すぎると髪の下の肩や首が消えるため、
// 輪郭の曲がりに合わせた小矩形を重ねている。色相条件も併用するので、矩形内の髪・衣装は染まらない。
const UNDINE_SKIN_PART_BOXES = [
  // 顔、左耳、右耳
  [0.315, 0.095, 0.685, 0.238], [0.255, 0.135, 0.375, 0.198], [0.625, 0.135, 0.745, 0.198],
  // 首（顎下から襟の合わせまで）
  [0.435, 0.225, 0.565, 0.315],
  // 左腕（肩から指先）
  [0.320, 0.275, 0.440, 0.325], [0.295, 0.315, 0.415, 0.375],
  [0.265, 0.365, 0.385, 0.425], [0.235, 0.415, 0.355, 0.475], [0.220, 0.465, 0.320, 0.540],
  // 右腕（肩から指先）
  [0.560, 0.275, 0.680, 0.325], [0.585, 0.315, 0.705, 0.375],
  [0.615, 0.365, 0.735, 0.425], [0.645, 0.415, 0.765, 0.475], [0.680, 0.465, 0.780, 0.540],
  // 腰から尾の付け根、尾、左右の尾びれ
  [0.330, 0.475, 0.670, 0.620], [0.285, 0.600, 0.715, 0.790],
  [0.000, 0.770, 0.535, 1.000], [0.465, 0.770, 1.000, 1.000],
];
const YAOBIKUNI_EYE_BOXES = [[0.378, 0.146, 0.444, 0.192], [0.500, 0.146, 0.568, 0.192]];
// 頭と顔。ピンクの判定を薄い毛先まで届かせるため彩度の下限を0.16まで下げているので、
// 頭頂の照り返し(彩度が抜けて色相が暖色へ振れる)や顔の陰影がピンク側へ流れないよう、
// 頭から顎までをまとめてピンクの判定から外す。ピンクの毛はここより下にしか無い。
// 髪・衣装(染色①③)はこの範囲でもそのまま染まる
const YAOBIKUNI_FACE_BOX = [[0.345, 0.0, 0.655, 0.208], [0.315, 0.145, 0.375, 0.205], [0.625, 0.145, 0.685, 0.205]];
// オボロゲソウの花の範囲(上・左・右。縦横とも絵の幅を1とした割合)と、白い本体の範囲(2026-10-26 高画質の絵に合わせて実測)
const OBORO_FLOWER_BOXES = [[0.31, 0.06, 0.71, 0.455], [0.04, 0.24, 0.40, 0.575], [0.60, 0.24, 0.96, 0.575]];
const OBORO_BODY_BOX = [0.28, 0.6, 0.72, 0.9];
// 顔アイコンの切り取り範囲(全身絵に対する割合 [左, 上, 右, 下]。2026-11-18 全種展開・社長決定)。
// 顔アイコンは専用イラストではなく、(染めた)全身絵からこの範囲を切り取って出す。染色は全身絵の
// 段階で焼くので、部位の色は全身表示と必ず一致する。無染色の子も切り取りにそろえる(構図を統一)。
// 範囲は既存の専用顔アイコンの構図(顔の大きさ・どこまで含めるか)に合わせて種ごとに決めた実測値で、
// ピクセルで正方形になるよう作ってある(横の割合×絵の幅 ≒ 縦の割合×絵の高さ)。
// 双顔の種は専用顔アイコンと同じ顔を採る(ユグドラシル=少女、メルホイップ=少女、メロディー・クロミー=乗り手)。
// モノリスは顔が無いので上部の帯。オボロゲソウ・プラントは下部の顔。顔の小さい種は顔中心に寄せる
// 2026-11-18 再測定: 実機で「既存の顔アイコンと全然合っていない」と社長指摘があり、全種を既存の
// 専用顔アイコンと機械照合(勾配の相関で切り取り元を逆探し)+目視で並べ直した値。
// モノリスの専用アイコンは全身絵そのもの(全体を縮小した絵)なので、範囲は全体 [0, 0, 1, 1] とした。
// ミタラシ・ウンディーネ・ヤオビクニ・スプーキー・ドリーミィの専用アイコンは全身絵と描き方が
// 少し違う別イラストのため完全には一致しない。顔の大きさと中心位置を優先して寄せてある
// 2026-11-18 ドリーミィ再修正: 実機で「顔アイコンがずれてる」と再報告。実測すると従来範囲は
// 顔中心が専用アイコン比で右に+0.135・上に-0.136ずれ、帽子の右端が範囲外(1.102)にはみ出して
// 切れていた。目・口・頭・帽子の位置を実測して最小二乗で寄せ直し、顔中心と帽子の収まりを優先した。
// 縦位置は全身絵で耳が最上部にあるため専用アイコン(顔が下寄り)とは完全には一致させられない
const MONSTER_FACE_CROP = {
  Mocchi: [0.244, 0.002, 0.739, 0.497],
  Suezo: [0.2, 0.164, 0.802, 0.766],
  Golem: [0.356, 0.02, 0.628, 0.292],
  Tiger: [0.222, 0.034, 0.759, 0.572],
  Ham: [0.358, 0.203, 0.662, 0.508],
  Pixie: [0.347, 0.084, 0.641, 0.378],
  Mia: [0.293, 0.078, 0.7, 0.35],
  Pandora: [0.239, 0.045, 0.726, 0.37],
  Monol: [0, 0, 1, 1],
  Oboro: [0.1, 0.07, 0.9, 0.87],
  Plant: [0.095, 0.12, 0.903, 0.928],
  Zan: [0.292, 0.022, 0.709, 0.439],
  Eiki: [0.351, 0, 0.645, 0.247],
  KenshiMocchi: [0.237, 0.008, 0.764, 0.534],
  Mitarashi: [0.2, 0.04, 0.8, 0.64],
  Ark: [0.266, 0.158, 0.734, 0.627],
  Iblis: [0.228, 0.072, 0.725, 0.568],
  Snegurochka: [0.364, 0.084, 0.641, 0.361],
  Undine: [0.25, 0, 0.75, 0.333],
  Yaobikuni: [0.272, 0, 0.729, 0.304],
  Yggdrasil: [0.279, 0.138, 0.73, 0.511],
  MelWhip: [0.348, 0.194, 0.749, 0.472],
  Melody: [0.343, 0.177, 0.678, 0.447],
  Kuromy: [0.297, 0.209, 0.844, 0.548],
  Ghost: [0.005, 0, 0.995, 0.665],
  Spooky: [0.06, 0, 0.815, 0.635],
  Illumine: [0.221, 0.006, 0.758, 0.47],
  Dreamy: [0.138, 0, 0.809, 0.469],
  Kyubi: [0.334, 0.061, 0.726, 0.398],
  Orihime: [0.364, 0.058, 0.75, 0.392],
  // フロリエルはふだんの絵(imgUrl)が変身前(雪うさぎ FLORIEL_BASE_IMG)。顔アイコン(FLORIEL_BASE_FACE_ICON)と同じ切り取り(2026-12-21 元絵と突き合わせて測った)。
  //   変身後の顔は [0.336, 0.156, 0.664, 0.484](FLORIEL_IMG・顔アイコン FLORIEL_FACE_ICON)
  Floriel: [0.203, 0.092, 0.795, 0.684],
};
const MASU_COLOR_REGION_HUES = {
  // ミーアは正解見本から埋め込んだ部位マップで境界を固定する。以下は3レイヤーを既存経路へ知らせる控え。
  Mia: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
  ],
  // 2026年8月の新規透過イラストへ差し替え。体(染色①)・頭の葉(染色②)・口ばし(染色③)を色相で分ける。
  // 色相はイラストの実測値に合わせてある(体=330〜345のパステルピンク、葉=90前後、口ばし=30〜45の黄橙)。
  // 以前は体を350、口ばしを45+範囲指定にしていたが、実際の色とずれていたため
  // 腕と体の境目に白い点線状の塗り残しが出て、口ばしも半分しか染まっていなかった。
  // noEdgeGuard は「隣と色相が違う画素を無染色で残す」既定の除外を切るための指定。
  // モッチーは見えている部分がすべてどれかの部位に属するので、境目を残すと
  // 部位と部位のあいだに元の色の筋が出てしまう。切ることで境目がぴったり合う。
  Mocchi: [
    { hue: 332, sMin: 0.06, noEdgeGuard: true, notBbox: MOCCHI_EYE_BOXES },
    { hue: 90, sMin: 0.2, noEdgeGuard: true, notBbox: MOCCHI_EYE_BOXES },
    { hue: [35, 12], sMin: 0.22, vMin: 0.3, noEdgeGuard: true, notBbox: MOCCHI_EYE_BOXES },
  ],
  // 2026年に新規イラストへ差し替え。体(明るい黄)と瞳(暗い黄褐色)は同じ色相のため、
  // 明度で明暗を分けて別部位にしている(白目・彩度の低い部分は染色対象外のまま)。
  // 画像はダウンスケールせず元の解像度に近い状態のまま実装している。口(染色③)は
  // 瞳の下に三日月形で見える部位。単純な色相の閾値スキャンだと、瞳の暗部が偶然
  // 同じ色相域に誤判定され口と瞳の間を橋渡しして瞳まで巻き込んでしまっていたため、
  // 口の左右それぞれから色距離ベースのflood-fillで輪郭を実測し、行ごとに(瞳を挟んだ
  // 左右を橋渡ししないよう)セグメント単位で矩形を積み重ねている
  Suezo: [{ hue: 45, sMin: 0.3, vMin: 0.55 }, { hue: 45, sMin: 0.3, vMax: 0.55 }, { posBbox: [[0.2799,0.4901,0.2922,0.4935],[0.2773,0.4935,0.293,0.497],[0.7078,0.4935,0.7236,0.497],[0.2764,0.497,0.293,0.5004],[0.7061,0.497,0.7262,0.5004],[0.2773,0.5004,0.2939,0.5039],[0.7044,0.5004,0.727,0.5039],[0.2816,0.5039,0.2956,0.5073],[0.7035,0.5039,0.7244,0.5073],[0.2825,0.5073,0.2991,0.5108],[0.7009,0.5073,0.7201,0.5108],[0.2833,0.5108,0.3025,0.5142],[0.6983,0.5108,0.7184,0.5142],[0.2833,0.5142,0.306,0.5177],[0.6949,0.5142,0.7167,0.5177],[0.2842,0.5177,0.3094,0.5211],[0.6914,0.5177,0.715,0.5211],[0.2859,0.5211,0.3137,0.5246],[0.688,0.5211,0.7132,0.5246],[0.2885,0.5246,0.3181,0.528],[0.6837,0.5246,0.7106,0.528],[0.2937,0.528,0.3224,0.5315],[0.6802,0.528,0.7063,0.5315],[0.298,0.5315,0.3258,0.5349],[0.6759,0.5315,0.7003,0.5349],[0.3032,0.5349,0.331,0.5384],[0.6716,0.5349,0.6951,0.5384],[0.3049,0.5384,0.3362,0.5418],[0.6673,0.5384,0.6925,0.5418],[0.3066,0.5418,0.3431,0.5453],[0.6621,0.5418,0.6899,0.5453],[0.3092,0.5453,0.3465,0.5487],[0.6569,0.5453,0.6882,0.5487],[0.3109,0.5487,0.3517,0.5522],[0.6509,0.5487,0.6865,0.5522],[0.3135,0.5522,0.3578,0.5557],[0.6448,0.5522,0.6848,0.5557],[0.3161,0.5557,0.3647,0.5591],[0.6388,0.5557,0.6822,0.5591],[0.3187,0.5591,0.3716,0.5626],[0.6319,0.5591,0.6796,0.5626],[0.3213,0.5626,0.3793,0.566],[0.6233,0.5626,0.677,0.566],[0.3239,0.566,0.388,0.5695],[0.6146,0.566,0.6753,0.5695],[0.3265,0.5695,0.3974,0.5729],[0.6034,0.5695,0.6718,0.5729],[0.329,0.5729,0.4112,0.5764],[0.5922,0.5729,0.6692,0.5764],[0.3325,0.5764,0.4225,0.5798],[0.5827,0.5764,0.6666,0.5798],[0.3351,0.5798,0.438,0.5833],[0.5646,0.5798,0.6632,0.5833],[0.3385,0.5833,0.4673,0.5867],[0.5447,0.5833,0.6606,0.5867],[0.342,0.5867,0.5553,0.5902],[0.5102,0.5867,0.6571,0.5902],[0.3454,0.5902,0.6511,0.5936],[0.5232,0.5902,0.6537,0.5936],[0.3498,0.5936,0.6502,0.5971],[0.3506,0.5971,0.6459,0.6005],[0.6362,0.5971,0.6459,0.6005],[0.3541,0.6005,0.6442,0.604],[0.6328,0.6005,0.6425,0.604],[0.3584,0.604,0.639,0.6074],[0.6284,0.604,0.6382,0.6074],[0.3636,0.6074,0.6347,0.6109],[0.3679,0.6109,0.6304,0.6143],[0.3713,0.6143,0.6261,0.6178],[0.3782,0.6178,0.6209,0.6212],[0.3843,0.6212,0.6157,0.6247],[0.3894,0.6247,0.6097,0.6281],[0.3955,0.6281,0.6037,0.6316],[0.5663,0.6281,0.6054,0.6316],[0.4024,0.6316,0.57,0.635],[0.5594,0.6316,0.5968,0.635],[0.4093,0.635,0.5614,0.6385],[0.5508,0.635,0.5898,0.6385],[0.4145,0.6385,0.5519,0.6419],[0.5016,0.6385,0.5829,0.6419],[0.4222,0.6419,0.5105,0.6454],[0.5025,0.6419,0.5778,0.6454],[0.4326,0.6454,0.5597,0.6488],[0.5085,0.6454,0.5691,0.6488],[0.4412,0.6488,0.5571,0.6523],[0.543,0.6488,0.5597,0.6523],[0.4533,0.6523,0.545,0.6557],[0.5292,0.6523,0.5484,0.6557],[0.4636,0.6557,0.5286,0.6592],[0.4964,0.6557,0.5346,0.6592]], noAAGuard: true, noEdgeGuard: true }],
  // ほぼ単色の岩肌のため色相だけでは部位を分けられない。前は位置(posBbox)の縦横の直線で両腕・両脚を分けていたが、
  // 2026-10-27 社長の決定で、石の切れ目で分け直した配信マスク(EXACT_DYE_MASKS・tools/image/refine-dye-mask.js)にした。
  // ①=頭・胴・脚 / ②=両腕(肩の石も腕) / ③=足元の石。ここは「3レイヤーある」ことを知らせる控え
  Golem: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
  ],
  // 2026年に新規イラストへ差し替え。全身の紫がかった青毛(染色①)、白い胸元・腹(染色②)、
  // 頭上の角(染色③、地味な差し色なので未設定時は染色①の色を引き継ぐ。MASU_COLOR_FALLBACK_REGION参照)
  // の3部位。新イラストはICON/IMGとも同じ構図(process-new-art.jsで正方形に統一済み)で作成しているため、
  // 旧イラストで必要だった部位ごとのサイズ別posBbox補正(MASU_COLOR_REGION_SIZE_OVERRIDES)は不要になった
  // 尻尾の先端が体本体と同じ青紫の色相ながら彩度が非常に低い(薄い水色寄りの陰影)ため、
  // bbox無しの白バケツだと尻尾まで白(染色②)に誤判定されてしまう。体の輪郭(尻尾を除く胴体・脚・顔)
  // の実測範囲にbboxを絞り、尻尾側は常に染色①(体の毛)のままになるようにしている
  Tiger: [{ hue: 235, sMin: 0.1, vMin: 0.3 }, { white: true, sMax: 0.16, vMin: 0.55, bbox: [0.05, 0.20, 0.63, 1.0] }, { hue: 38, sMin: 0.15 }],
  Ham: [25, { white: true, sMax: 0.35, vMin: 0.7 }, 355],
  // 2026年に新規イラスト(悪魔っ子)へ差し替え。①=髪 / ②=地肌(顔・腕・お腹・脚・胸のハート) / ③=衣装・翼・しっぽ。
  // 前は色相ルール(髪は上30%の四角・翼は位置)で、髪の下の内側(薄紫)が③や染めない所になり、青に染めると顔の横に
  // 赤・ピンクの筋が残った(2026-11-14 社長「ピクシーの染色めちゃくちゃ荒いね」)。いまは配信マスク
  // (EXACT_DYE_MASKS・tools/image/refine-dye-mask.js の Pixie)が正本。赤い目(瞳・まつ毛)は染めない。ここは「3レイヤーある」ことを知らせる控え
  Pixie: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
  ],
  Monol: [{ band: [0, 1/3] }, { band: [1/3, 2/3] }, { band: [2/3, 1] }],
  // 花の中心(淡い黄色、hue50前後)は彩度が0.18前後あり白バケツ(sMax0.18)に入りきらず、
  // どの部位にも属さないまま常に無染色で残っていた(花びらだけ染まって中心だけ元の黄色が浮く)ため、
  // 花びらと同じ染色①にまとめて含めた
  // 2026-10-26 高画質の絵へ差し替え。新しい絵は色が濃く、花びらのふち(水色)と茎・葉が同じ色相になり、
  // 本体も淡い水色(彩度0.2前後)で白の判定から外れたので、花は位置(待機アニメの花の切り抜きと同じ範囲)で、本体は淡さで分ける。
  // 部位の数は3のまま(花／茎・葉・足／本体)
  Oboro: [
    // 花びら(濃い青)と中(クリーム色)、茎(水色)と本体のあいだは色相が大きく違うので、既定の「境目は塗らない」を切る(内側に元の色の筋が残った)
    [{ hue: [232, 200], sMin: 0.02, bbox: OBORO_FLOWER_BOXES, noEdgeGuard: true }, { hue: [50, 100, 150], sMin: 0.02, vMin: 0.5, bbox: OBORO_FLOWER_BOXES, noEdgeGuard: true }, { white: true, sMax: 0.4, vMin: 0.75, bbox: OBORO_FLOWER_BOXES }],
    { hue: 200, sMin: 0.02, notBbox: OBORO_FLOWER_BOXES, noEdgeGuard: true }, // 葉・足の白い光の点も同じ部位に入れる(新しい絵は光がはっきりしている)
    { white: true, sMax: 0.55, vMin: 0.9, bbox: OBORO_BODY_BOX },
  ],
  // オボロゲソウと同じ「花／葉と茎／白い本体」の3部位。
  // 花の内側(淡いピンク)と体(ほぼ白)はどちらも低彩度で、色相・彩度の閾値だけでは
  // どうしても互いに混ざってごま塩状に汚れる。そのため2026年8月に正式マスク
  // plant-dye-mask.PNG(EXACT_DYE_MASKS)へ移行し、染色①②③はそちらが正本になった
  // (作り直しは node tools/image/make-plant-dye-mask.js、検査は plant-dye-mask-check.js)。
  // 以下の色相定義は部位数(3)を決めるためと、正式マスクを使えなかったときの控えとして残している。
  Plant: [
    [
      { hue: 350, sMin: 0.48, vMin: 0.72, bbox: [[0.12,0.00,0.88,0.43],[0.08,0.17,0.38,0.46],[0.62,0.17,0.92,0.46]], noEdgeGuard: true },
      { white: true, sMax: 0.16, vMin: 0.82, bbox: [[0.12,0.00,0.88,0.43],[0.08,0.17,0.38,0.46],[0.62,0.17,0.92,0.46]], noEdgeGuard: true },
      { hue: 48, sMin: 0.45, vMin: 0.72, bbox: [[0.12,0.00,0.88,0.43],[0.08,0.17,0.38,0.46],[0.62,0.17,0.92,0.46]], noEdgeGuard: true },
    ],
    { hue: [108, 158], sMin: 0.35, vMin: 0.28, bbox: [0.08,0.26,0.92,0.76], noEdgeGuard: true },
    { posBbox: [[0.35,0.49,0.65,0.80],[0.28,0.69,0.44,0.91],[0.56,0.69,0.72,0.91]], noAAGuard: true, noEdgeGuard: true },
  ],
  // 2026年に新規イラストへ差し替え。ほぼ単色の甲殻(染色①)+赤い目(染色②、小さいのでsMinを
  // 上げて実測範囲のみ拾う)+両腕・翼(染色③、色相は本体とほぼ同じなので位置指定で分離)
  // 2026年8月の新規イラストへ差し替え。体(染色①)・目の赤(染色②)・両腕の刃(染色③)。
  // 体は彩度がとても低い(実測S0.22前後)ので sMin を下げないと大半が無染色で残る。
  Zan: [
    { hue: 230, sMin: 0.04, noEdgeGuard: true },
    { hue: 2, sMin: 0.4, noEdgeGuard: true },
    { posBbox: [[0.0, 0.30, 0.30, 0.88], [0.70, 0.30, 1.0, 0.88]], noAAGuard: true, noEdgeGuard: true },
  ],
  // エイキは承認済みマスク(EXACT_DYE_MASKS)が正本なので、ここは
  // 「3レイヤーある」ことを既存経路へ知らせるための控え(ミーアと同じ形)。
  // 染色①=髪+腹部のリボン・桜系装飾 / 染色②=刀身+足元オーラ / 染色③=鎧(足本体も③)
  Eiki: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
  ],
  // 剣士モッチーは承認済みマスク(EXACT_DYE_MASKS)が正本。ここは「5レイヤーある」ことを
  // 既存経路へ知らせるための控え(パンドラと同じ形)。本数が足りないと _exactDyeMaskRegion が
  // 返す③④に対応するマスクが無く、染色が丸ごと効かなくなるので必ず5要素にする。
  // 染色①=肌(顔・のど・お腹・脚・手) / ②=コート・ブーツ / ③=髪 /
  // ④=左手の剣(紫) / ⑤=右手の剣(水色)。目・口ばし・バイザー・輪郭線は染色対象外。
  KenshiMocchi: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // 近日公開予定の2体(2026-09-28)。承認済みの3色マスク(EXACT_DYE_MASKS)が正本で、ここは
  // 「3レイヤーある」ことを既存経路へ知らせるための控え(エイキと同じ形)。
  // まだ ALL_PLAYER_MONSTERS にいないので、正式実装するまで画面には出ない。
  // ユグドラシル: ①=髪・葉っぱ(杖の葉・頭上の葉・カエルの葉) / ②=カエルの体 / ③=角・杖・マント・蹄
  Yggdrasil: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
  ],
  // メルホイップ(5部位。2026-09-28 ユーザーが用意した部位の指示図から作った。剣士モッチーと同じ5色マスク):
  // ①=イチゴ(頭)・腰の赤い実 / ②=服・スカート・首元の花と葉・耳の上側・頭の緑の玉・傘の本体 /
  // ③=傘のフリルと白い線・袖口のフリル・服の装飾の葉 / ④=ケーキのクリーム・座っている台座・ホイップ /
  // ⑤=髪・目。顔・肌・脚・蹄・傘の柄・ケーキの上の果物と葉・スポンジ・ケーキの目と口は対象外
  MelWhip: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // ゴースト(2026-10-05・案の段階)。いただいた3色の見本どおり ①=帽子 / ②=体 / ③=帽子のリボン。
  // 目(白目・瞳)と口は対象外。まだ ALL_PLAYER_MONSTERS にいないので、正式実装するまで画面には出ない
  Ghost: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
  ],
  // スプーキー(2026-10-05・案の段階・5部位)。いただいた4色の見本どおり ①=帽子・服 / ②=手・しっぽ /
  // ③=かぼちゃの顔 / ④=帽子のリボン・胸元の飾り・首元の結び目。⑤=しっぽの先の枝(見本では②だったが、
  // 2026-10-05 ユーザー指示「染色5にする」で分けた)。目・鼻・口は対象外
  Spooky: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // メロディー(2026-10-07・案の段階・5部位)。ユーザー指示の5つどおり ①=ピンク(傘の羊毛・玉飾り・持ち手のリボン・
  // 象の頭と尻尾の毛) / ②=濃いピンクの帽子(頭巾・耳・襟) / ③=白(顔・体・傘の羊の顔・フリル・象の爪) /
  // ④=青(象の体・頭巾のリボン) / ⑤=黄色(象の耳の内側)。目・口・鼻・ほっぺの赤み・傘の柄は対象外。
  // まだ ALL_PLAYER_MONSTERS にいないので、正式実装するまで画面には出ない
  Melody: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // クロミー(2026-10-07・案の段階・5部位)。ユーザー指示の5つどおり ①=傘のピンク(羊の顔・リボン・玉)・頭巾のどくろ・
  // 持ち手のリボン・ケープの玉 / ②=傘のフリル / ③=黒い帽子(頭巾・耳・ケープ・しっぽ) / ④=乗っている子の白い所 /
  // ⑤=下の生き物の濃い紫。目・鼻・ほっぺ・傘の柄とつまみ・生き物のおなかと耳の内側・白目は対象外
  Kuromy: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // イルミネ(2026-10-22・案の段階・5部位。社長「染色マスク イルミネ 5色 ドリーミィ 5色 イメージ見て作ってみて」で開発部が部位を決めた)。
  // ①=黒い体(顔・体・ドレス・脚) / ②=頭の後ろの黒い髪 / ③=光る髪とスカートの裏(桃・青紫・橙・黄のグラデーション) /
  // ④=耳と頭の金の飾り / ⑤=目と体の模様(ピンクの楕円)。マスクの原本は tools/art-sources/dye-masks/illumine-dye-mask-made.png
  Illumine: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // ドリーミィ(2026-10-22・案の段階・5部位。同じく開発部が部位を決めた)。
  // ①=体の毛(顔・耳・腕・脚・左右の大きな毛) / ②=雲(頭のもこもこ・服・スカート・足元) / ③=頭の後ろの縞の帽子 /
  // ④=玉の飾り(左右に垂れた玉・頭の玉・ピン) / ⑤=ピンクと水色の飾り(ボタンの目・胸のハート・服の花・耳のふち)。
  // 目の×・口・縫い目の線は染めない。マスクの原本は tools/art-sources/dye-masks/dreamy-dye-mask-made.png
  Dreamy: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // キュービ・オリヒメ(2026-10-27・案の段階・5部位)。
  // キュービ(社長「案のとおりでOK。提灯の紫の房だけ帯・下駄と同じ部位に。提灯の本体は染めない」):
  //   ①髪 / ②しっぽ・耳の毛 / ③服の白・胸元の毛・首の襟 / ④胸の紫・下駄・提灯の紫の房 / ⑤手袋・脚。顔と腕の肌・目・頭の葉・提灯は対象外
  // オリヒメ(分け方は社長が確かめ中): ①髪・耳 / ②しっぽ・羽衣 / ③上の着物(帯・リボン) / ④外の羽織 / ⑤手袋・紫の靴下。顔・首・太もも・目・風鈴は対象外
  Kyubi: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  Orihime: [
    { hue: 0, noAAGuard: true, noEdgeGuard: true },
    { hue: 120, noAAGuard: true, noEdgeGuard: true },
    { hue: 240, noAAGuard: true, noEdgeGuard: true },
    { hue: 60, noAAGuard: true, noEdgeGuard: true },
    { hue: 300, noAAGuard: true, noEdgeGuard: true },
  ],
  // 2026年に新規イラストへ差し替え。体(赤、染色①)・お腹/頭上クレスト/翼の金色(染色②)・
  // 口元(染色③)の3部位。
  // 以前は口元を位置だけで決めるposBboxで指定していたが、矩形を積み重ねた形が実際の口の輪郭と
  // 合っておらず、赤い頬まで青く塗り分けられて一番汚い見た目になっていた。
  // クレスト・お腹・翼・爪・口元はどれも同じ金色なので色相だけでは分けられないが、
  // 口元だけは頭部の中央(縦0.265〜0.40・横0.29〜0.71)に収まっているため、
  // 「金色」という色の条件に、口元とそれ以外を分けるbboxを組み合わせて切り分けている。
  // こうすると判定が実際の塗りの形に沿うので、赤い部分を巻き込むことがない
  // (元絵の実測値: 赤はS0.82〜0.91、金色はS0.40〜0.65、口元は縦0.265〜0.395の範囲)
  Mitarashi: [
    { hue: 0, sMin: 0.3 },
    { hue: 38, sMin: 0.25, bbox: [[0.15, 0.0, 0.85, 0.265], [0.0, 0.265, 0.29, 1.0], [0.71, 0.265, 1.0, 1.0], [0.29, 0.40, 0.71, 1.0]] },
    { hue: 38, sMin: 0.25, bbox: [0.29, 0.265, 0.71, 0.40], noEdgeGuard: true },
  ],
  // 2026年8月の新規イラストへ差し替え。体と翼の青(染色①)・白い羽と胸の紋章(染色②)・
  // 王冠と輪の金(染色③)を、実測した色に合わせて分ける。
  // noEdgeGuard は「隣と色相が違う画素を無染色で残す」既定の除外を切るための指定
  // (見えている部分がすべてどれかの部位に属するので、境目を残すと元の色の筋が出る)。
  Ark: [
    { hue: 200, sMin: 0.10, noEdgeGuard: true },
    { white: true, sMax: 0.2, vMin: 0.7, noEdgeGuard: true },
    { hue: [45, 30], sMin: 0.15, vMin: 0.4, noEdgeGuard: true },
  ],
  // 2026年に新規イラスト(羊の天使)へ差し替え。もふもふの白い毛(染色①)、紫のパーツ(染色②)、
  // 翼の黒(染色③)の3部位。元絵の実測値(高解像度版570px)に基づいて次のように切り分けている。
  //  ・白い毛: ほぼ白(彩度0.02)〜薄いピンク紫の影(色相295〜326・彩度0.06〜0.19・明度0.85以上)。
  //    彩度の上限を0.20にしてあるのは、体の下側の毛先の影(彩度0.156〜0.19)まで拾いつつ、
  //    お腹の模様の水色(彩度0.21)は拾わないようにするため。以前は0.15だったので毛先の影が
  //    どの部位にも属さず、染色したとき体の下側だけ元の色が残っていた
  //  ・紫のパーツ: 輪(色相281・彩度0.62)、耳と鼻(色相273・彩度0.49)、首元(色相278・彩度0.45)、
  //    顔・前足・後ろ足(色相263〜271・彩度0.26〜0.34・明度0.42〜0.51)、顔の輪郭線(明度0.2前後)。
  //    元絵では顔・前足・後ろ足はどれも同じ濃い紫で塗られているため、まとめて1部位にしている
  //  ・翼: 同じ紫系でも明度が0.17〜0.33と明確に暗い。明度の上限0.34で前足(明度0.44以上)と分かれる
  Iblis: [
    { white: true, sMax: 0.20, vMin: 0.80, bbox: [0.24, 0.14, 0.76, 0.82] },
    { hue: 272, sMin: 0.18, vMin: 0.15, bbox: [0.16, 0.13, 0.84, 0.82] },
    { white: true, sMax: 0.55, vMin: 0.05, vMax: 0.34, bbox: [[0.02, 0.42, 0.34, 0.80], [0.64, 0.42, 0.98, 0.80]] },
  ],
  // フロリエル(公開の印 FLORIEL_OPEN の内側・2026-12-19)。絵が2枚(変身後 floriel.png / 変身前 floriel-base.png)で形がまったく違うので、
  // 色相のルールでは分けず、絵ごとの配信マスク(EXACT_DYE_MASKS・EXACT_DYE_MASKS_BY_ART)で分ける(パンドラと同じ読み方)。
  //   変身後(7部位・2026-12-19 社長の決め「染色はアストラ新案で決まり」): ①髪 ②翼と耳 ③長い裾(袖裏・胸の青い布・短いスカート下のフリルも)
  //   ④ドレスの表地(ケープ・袖の白い布・短いスカート) ⑤花冠と花束のピンクの花びら ⑥包み紙 ⑦腰と靴のリボン。肌・目・頬の星・耳の白い毛・金飾り・白い花・花芯・葉・
  //   手袋・靴下・靴本体は染めない。マスクはアストラの物をそのまま(境目の配分を α に書いてある。MASK_EXACT_WEIGHTED_IDS で読む。作り直さない)
  //   変身前(5部位・MONSTER_BEFORE_REGION_COUNT): ①体の毛 ②耳 ③翼 ④リボン・光の輪・花の輪 ⑤胸と額の金の模様。⑥⑦の色は変身前のマスクに無い
  // 変身前のマスクは tools/image/make-floriel-dye-masks.js で作る(変身後は --after を付けたときだけ書く。アストラのマスクを上書きしない)
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: [
      { hue: 0, noAAGuard: true, noEdgeGuard: true },
      { hue: 120, noAAGuard: true, noEdgeGuard: true },
      { hue: 240, noAAGuard: true, noEdgeGuard: true },
      { hue: 60, noAAGuard: true, noEdgeGuard: true },
      { hue: 300, noAAGuard: true, noEdgeGuard: true },
      { hue: 180, noAAGuard: true, noEdgeGuard: true },
      { hue: 30, noAAGuard: true, noEdgeGuard: true },
    ],
  } : {}),
  // 2026年8月に追加した人魚。髪とヒレの青緑(染色①)・サンタの帽子と衣装の赤(染色②)・
  // 体と尾の淡い水色(染色③)の3部位。元絵の実測値は次のとおり。
  //  ・青緑: 色相175〜190・彩度0.65〜0.90(髪、耳、両脇のヒレ、尾びれの先)
  //  ・赤:   色相350〜358・彩度0.80〜0.90(帽子と衣装。ほかに赤い色相は無いので取り違えない)
  //  ・淡い水色: 色相195〜215・彩度0.08〜0.30(腕、おなか、尾)。青緑とは色相が近いが
  //    彩度がはっきり分かれる(0.30を境に上が青緑、下が淡い水色)ため、sMin/sMaxで確実に切れる
  // 尾はほぼ白の部分が広く、彩度だけでは拾えないので白バケツも③に足す。ただし白は
  // 帽子と衣装のふち・肌・白目にも使われているため、bboxで尾のある範囲だけに絞る。
  // noEdgeGuard は「隣と色相が違う画素を無染色で残す」既定の除外を切るための指定
  // (髪と衣装、体と尾のように部位どうしが直に接するので、境目を残すと元の色の筋が出る)。
  // 2026年8月に追加した人魚2体。髪・肌・衣装の境界を実画像の色と位置で分ける。
  // どちらも瞳が髪と同系色(ウンディーネ=青、ヤオビクニ=緑)で、彩度・明度でも切り分けられないため、
  // 髪の判定から左右の目だけを notBbox で外している(目・白目は染めない)。
  //  ・ウンディーネ: 髪(染色①)/肌(顔・腕・尻尾、染色②)/白い衣装(染色③)
  //    衣装は明るい部分が彩度0.05〜0.20、影とベルトが0.22〜0.60と幅があるので、
  //    白バケツ+色相の2条件を同じ枠にまとめて拾う(片方だけだと裾や影が虫食いになる)
  Undine: [
    // 髪と尾は同じ青(色相210〜218)なので、髪として見る範囲を体より外側へ限る。
    // 胸から下まで全幅を髪にすると、スカートの合わせから覗く尾まで髪の色で染まってしまう
    { hue: 218, sMin: 0.45, bbox: [[0.0, 0.0, 1.0, 0.30], [0.0, 0.30, 0.455, 0.38], [0.545, 0.30, 1.0, 0.38],
      [0.0, 0.38, 0.355, 0.50], [0.645, 0.38, 1.0, 0.50],
      // 腰より下は髪の外側の毛先だけに限定する。右へ曲がる尻尾も髪と同じ色相なので、
      // ここを全幅の矩形にすると尻尾の付け根から中央のヒレまで染色①へ食い込む。
      [0.0, 0.50, 0.36, 0.62], [0.70, 0.50, 1.0, 0.62],
      [0.0, 0.62, 0.30, 0.70], [0.78, 0.62, 1.0, 0.70]], notBbox: UNDINE_EYE_BOXES, noEdgeGuard: true },
    // 肌。顔・腕は低彩度の水色、尻尾は彩度の高い青なので位置と色相を併用する。
    [
      // 白目を拾わないよう白バケツではなく、肌に残っているごく薄い青の色相で判定する。
      { hue: 200, sMin: 0.025, sMax: 0.44, vMin: 0.58, bbox: [[0.315, 0.095, 0.685, 0.285], [0.265, 0.275, 0.435, 0.540], [0.565, 0.275, 0.735, 0.540], [0.285, 0.475, 0.715, 0.790]], noEdgeGuard: true, noAAGuard: true },
      // 耳と両腕（指先を含む）は髪より彩度が高い箇所もあるため、低彩度側の条件だけでは
      // 髪（色相218）へ近い画素が染色①に流れる。肌の実測範囲内では彩度上限を設けず、
      // 肌本来の色相200との距離で髪から分離する。中央の範囲は衣装の隙間から見える尾を拾う。
      { hue: 200, sMin: 0.20, bbox: UNDINE_SKIN_PART_BOXES, notBbox: UNDINE_EYE_BOXES, noEdgeGuard: true, noAAGuard: true },
      // 前腕の水面模様は白に近く色相が不安定になる。服と重ならない腕の外側だけを白バケツで補い、
      // 模様を元色の島として残さず、肩から手先まで一続きの肌マスクにする。
      { white: true, sMax: 0.80, vMin: 0.62, bbox: [[0.220, 0.335, 0.365, 0.540], [0.635, 0.335, 0.780, 0.540]], noEdgeGuard: true, noAAGuard: true },
      // 尾びれは透けていて彩度が0.2台まで落ち、半透明なので既定の「にじみ除外」でも消える。
      // 尾の先だけ彩度の下限を下げ、半透明でも染めるようにする(noAAGuard)
      { hue: 200, sMin: 0.12, bbox: [[0.285, 0.700, 0.715, 0.790], [0.0, 0.770, 1.0, 1.0]], noEdgeGuard: true, noAAGuard: true },
    ],
    [
      { white: true, sMax: 0.30, vMin: 0.80, bbox: [0.375, 0.255, 0.625, 0.520], noEdgeGuard: true },
      { hue: 216, sMin: 0.22, sMax: 0.60, vMin: 0.80, bbox: [0.395, 0.272, 0.605, 0.500], noEdgeGuard: true },
    ],
  ],
  //  ・ヤオビクニ: 保存済み3色マスクを使用（下記の色相定義は染色の質感調整に利用）
  Yaobikuni: [
    [
      { hue: [86, 77], sMin: 0.30, notBbox: YAOBIKUNI_EYE_BOXES, noEdgeGuard: true },
      // 緑の前腕は肌との境界で彩度がほぼ白まで落ちる。腕の輪郭内だけ下限を下げ、
      // 白い移行帯を塗り残さず、近接するピンク髪や肌へ緑マスクを侵食させない。
      { hue: [86, 77], sMin: 0.035, bbox: [[0.20, 0.475, 0.37, 0.66], [0.63, 0.475, 0.80, 0.66]], noEdgeGuard: true },
      { white: true, sMax: 0.35, vMin: 0.72, bbox: [[0.20, 0.475, 0.37, 0.66], [0.63, 0.475, 0.80, 0.66]], noEdgeGuard: true },
    ],
    // 薄いピンク(首の後ろから覗く毛先)は彩度0.16まで下がるので、肌(彩度0.12)を割らない範囲で拾う
    { hue: 341, sMin: 0.16, notBbox: YAOBIKUNI_FACE_BOX, noEdgeGuard: true },
    // 肌は顔と上半身だけでなく、緑の前腕へつながる左右の上腕も同じ染色③。
    // 腕の外側に沿う細い矩形を段階的に置き、隣接するピンク髪と緑の上衣へ肌判定を広げない。
    [
      { hue: 22, sMin: 0.015, sMax: 0.38, vMin: 0.58, bbox: [
        [0.315, 0.095, 0.685, 0.235], [0.39, 0.205, 0.61, 0.47],
        [0.315, 0.285, 0.415, 0.365], [0.585, 0.285, 0.685, 0.365],
        [0.285, 0.345, 0.405, 0.425], [0.595, 0.345, 0.715, 0.425],
        [0.265, 0.405, 0.385, 0.495], [0.615, 0.405, 0.735, 0.495],
        [0.245, 0.475, 0.365, 0.565], [0.635, 0.475, 0.755, 0.565],
        [0.235, 0.545, 0.345, 0.625], [0.655, 0.545, 0.765, 0.625],
      ], noEdgeGuard: true },
    ],
  ],
  Snegurochka: [
    { hue: 181, sMin: 0.60, noEdgeGuard: true },
    { hue: 355, sMin: 0.35, noEdgeGuard: true },
    [
      { hue: 195, sMin: 0.05, sMax: 0.60, vMin: 0.55, noEdgeGuard: true },
      { white: true, sMax: 0.05, vMin: 0.55, bbox: [0.18, 0.55, 0.84, 0.98], noEdgeGuard: true },
    ],
  ],
};
// 染色の対象外にする装飾(モンスター本体ではない背景の飾りなど)。ここに合致した画素はどの部位にも
// 属さないものとして扱い、常に元の絵のまま残す。MASU_COLOR_REGION_HUESは「どの部位か」しか表現できず
// 「そもそも染めない」を指定する手段が無かったため、背景の飾りが各部位のbboxの境目で矩形状に
// 分断されて塗り分けられてしまう不具合があった(イブリースの背景にある淡い紫の円)
const MASU_COLOR_EXCLUDE = {
  // イブリース: 右上にある淡い紫の円は背景の飾りなので染色しない。体の白い毛の影は
  // 色相295〜326のピンク寄りなのに対し、この円は色相245〜263の青寄りとはっきり分かれるため、
  // 色相と彩度・明度の組み合わせで確実に区別できる(bboxで円のある範囲にも絞っている)
  Iblis: [{ bbox: [0.63, 0.27, 0.88, 0.61], hue: [235, 278], sMin: 0.06, sMax: 0.24, vMin: 0.84 }],
};
// 画素(色相hh・彩度ss・明度vv・画像内の相対位置nx,ny)が染色対象外の装飾かどうかを判定する
const _isExcludedDyePixel = (baseId, hh, ss, vv, nx, ny) => {
  const rules = MASU_COLOR_EXCLUDE[baseId];
  if (!rules) return false;
  return rules.some((rule) => {
    if (rule.bbox && !_bboxMatches(rule.bbox, nx, ny)) return false;
    if (rule.hue && !(hh >= rule.hue[0] && hh <= rule.hue[1])) return false;
    if (rule.sMin !== undefined && ss < rule.sMin) return false;
    if (rule.sMax !== undefined && ss > rule.sMax) return false;
    if (rule.vMin !== undefined && vv < rule.vMin) return false;
    if (rule.vMax !== undefined && vv > rule.vMax) return false;
    return true;
  });
};
// 部位判定後の平滑化(ごま塩ノイズ除去)の強さをモンスターごとに調整するテーブル。
// 既定は半径2の多数決を1回。細かい毛並みの陰影で判定が激しく入れ替わるモンスターは
// radius/iterationsを上げて、小さな塊単位に均す(ただし小さな部位(目など)まで塗り潰さないよう
// 既定は控えめにしてあり、必要なモンスターだけ個別に強めている)。
// radiusは160px幅の画像を基準にしたピクセル半径として定義し、実際の画像幅に比例させて
// 換算する(高解像度画像に差し替えても毛並みノイズの見た目の粒の大きさに対して
// 常に同じ強さの平滑化がかかるようにするため)
// (イブリースは以前ここで半径3に強めていたが、羊毛のガビガビの原因は平滑化不足ではなく
//  白バケツ判定への色相境界除外の誤爆だった。そちらを直したことで既定の半径2で十分きれいに
//  なり、逆に半径3だとまつ毛のような小さな部位まで塗り潰されてしまうため個別指定を撤去した)
const MASU_COLOR_SMOOTH = {
  Tiger: { radius: 3, iterations: 1 },
  // 正解見本の輪郭をそのまま使う対象は、色相用の多数決を重ねない。
  Mia: { radius: 1, iterations: 0 },
  Undine: { radius: 1, iterations: 0 },
};
const _getSmoothParams = (baseId, w) => {
  const base = MASU_COLOR_SMOOTH[baseId] || { radius: 2, iterations: 1 };
  const scale = w ? w / 160 : 1;
  return { radius: Math.max(1, Math.round(base.radius * scale)), iterations: base.iterations };
};
// モンスター種ごとに、ICON(128px)とIMG(160px)で構図(トリミング位置)が異なる場合の補正テーブル。
// 2026年の新規イラスト差し替え以降、新イラストはprocess-new-art.jsで両サイズとも同じ正規化座標(0〜1)に
// 統一して書き出しているため、現時点では補正が必要なモンスターは無い(空のまま維持)
const MASU_COLOR_REGION_SIZE_OVERRIDES = {};
// baseIdの部位定義を、実際に読み込んだ画像の幅wに応じて調整する(該当する上書きが無ければそのまま返す)
const _resolveRegionDefsForSize = (baseId, defs, w) => {
  const overrides = MASU_COLOR_REGION_SIZE_OVERRIDES[baseId] && MASU_COLOR_REGION_SIZE_OVERRIDES[baseId][w];
  if (!overrides) return defs;
  return defs.map((def, idx) => (overrides[idx] && def && typeof def === 'object') ? { ...def, ...overrides[idx] } : def);
};
// 染色もどきの色選択UIで見せる部位数(部位分割データが無いモンスターも全身一括の1枠は必ず出す)
const dyeRegionCount = (baseId) => { const hues = MASU_COLOR_REGION_HUES[baseId]; return (hues && hues.length > 0) ? hues.length : 1; };
const _rgbToHsv = (r,g,b) => {
  r/=255; g/=255; b/=255;
  const max=Math.max(r,g,b), min=Math.min(r,g,b), v=max, d=max-min;
  const s = max===0?0:d/max;
  let h=0;
  if (d!==0) {
    if (max===r) h = ((g-b)/d) % 6;
    else if (max===g) h = (b-r)/d + 2;
    else h = (r-g)/d + 4;
    h *= 60; if (h<0) h += 360;
  }
  return [h,s,v];
};
const _hueDist = (a,b) => { const d = Math.abs(a-b) % 360; return d>180 ? 360-d : d; };
// HSV(色相0-360,彩度0-1,明度0-1) -> RGB(各0-255)。染色もどきの色置き換えで使う
const _hsvToRgb = (h,s,v) => {
  const c = v*s, x = c*(1-Math.abs((h/60)%2-1)), m = v-c;
  let r,g,b;
  if (h<60) [r,g,b]=[c,x,0];
  else if (h<120) [r,g,b]=[x,c,0];
  else if (h<180) [r,g,b]=[0,c,x];
  else if (h<240) [r,g,b]=[0,x,c];
  else if (h<300) [r,g,b]=[x,0,c];
  else [r,g,b]=[c,0,x];
  return [Math.round((r+m)*255), Math.round((g+m)*255), Math.round((b+m)*255)];
};
// def.bboxが[x0,y0,x1,y1]なら単一の範囲、[[x0,y0,x1,y1],...]なら複数範囲のどれかに
// 入っていればtrue(離れた複数箇所(例:両耳と両前足)を1つの部位として扱いたい場合に使う)
const _bboxMatches = (bbox, nx, ny) => {
  const boxes = Array.isArray(bbox[0]) ? bbox : [bbox];
  return boxes.some(([x0, y0, x1, y1]) => nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1);
};
// regionDefsの1要素は数値/オブジェクトの他、配列(サブ定義の配列)も指定できる。配列にした場合は
// 「いずれかのサブ定義にマッチすればこの部位」という意味になる(例:色相の判定+別の白バケツ判定を
// 同じ染色枠にまとめたい場合。1要素=1部位という制約はそのままに、判定条件だけを複数持たせられる)
const _defAtoms = (def) => Array.isArray(def) ? def : [def];
// 部位から必ず外したい範囲(矩形、複数可)。bboxは「ここだけ見る」、notBboxは「ここだけ見ない」。
// 目や白目のように、髪と同じ色相なのに絶対に染めてはいけない場所を抜くために使う
// (人魚2体の瞳は髪と同系色のため、色だけでは分けられない)
const _defExcluded = (def, nx, ny) => !!(def && typeof def === 'object' && def.notBbox && _bboxMatches(def.notBbox, nx, ny));
// ピクセル(色相hh・彩度ss・明度vv・画像内の相対位置nx,ny)がregionDefs(MASU_COLOR_REGION_HUESの1モンスター分)の
// どの部位に属するかを判定し、インデックスを返す(どれにも属さなければ-1=無染色のまま)
const _classifyDyePixel = (hh, ss, vv, nx, ny, regionDefs) => {
  // 色を問わず位置だけで区切る部位(band=縦位置のみ、posBbox=矩形範囲(複数可))が
  // 定義されていれば最優先で判定する(耳と尻尾の先のように、色は共通しないが
  // まとめて1つの部位として選びたい離れた箇所を指定する場合などに使う)
  for (let idx = 0; idx < regionDefs.length; idx++) {
    for (const def of _defAtoms(regionDefs[idx])) {
      if (_defExcluded(def, nx, ny)) continue;
      if (def && typeof def === 'object' && def.band) {
        const [y0, y1] = def.band;
        if (ny >= y0 && ny < y1) return idx;
      }
      if (def && typeof def === 'object' && def.posBbox && _bboxMatches(def.posBbox, nx, ny)) return idx;
    }
  }
  // 白系・黒系(彩度が低い)部位が定義されていれば次に判定する(vMaxも指定すれば暗い方の
  // 彩度の低いバケツ、例えば黒に近い羽など明度が低すぎて色相が不安定な部位も拾える)。
  // bboxを指定すれば、離れた場所にある似た彩度・明度の部位(例:顔は白いが背中の影も
  // たまたま彩度が低い、等)へ誤って広がらないよう、判定範囲を画像内の特定領域に絞れる
  for (let idx = 0; idx < regionDefs.length; idx++) {
    for (const def of _defAtoms(regionDefs[idx])) {
      if (def && typeof def === 'object' && def.white) {
        if (_defExcluded(def, nx, ny)) continue;
        if (def.bbox && !_bboxMatches(def.bbox, nx, ny)) continue;
        if (ss <= (def.sMax ?? 0.18) && vv >= (def.vMin ?? 0.55) && vv <= (def.vMax ?? 1)) return idx;
      }
    }
  }
  // 明度が極端に低い(ほぼ黒)ピクセルは色相自体が不安定なので、white系バケツで拾えなかった分は対象外にする
  if (vv < 0.12) return -1;
  let best = -1, bestD = 999;
  regionDefs.forEach((rawDef, idx) => {
    for (const def of _defAtoms(rawDef)) {
      if (def && typeof def === 'object' && (def.white || def.band)) continue; // 上で判定済み
      if (def && typeof def === 'object' && def.posBbox && def.hue === undefined) continue; // 位置のみで判定する部位(色相を持たない)は上で判定済み
      if (_defExcluded(def, nx, ny)) continue;
      if (def && typeof def === 'object' && def.bbox && !_bboxMatches(def.bbox, nx, ny)) continue;
      const hue = (typeof def === 'number') ? def : def.hue;
      const vMin = (def && typeof def === 'object') ? def.vMin : undefined;
      const vMax = (def && typeof def === 'object') ? def.vMax : undefined;
      // sMinは部位ごとに指定できる(既定0.18)。彩度の低いパステル調の部位を拾いたい場合はここを下げる
      const sMin = (def && typeof def === 'object' && def.sMin !== undefined) ? def.sMin : 0.18;
      const sMax = (def && typeof def === 'object') ? def.sMax : undefined;
      if (vMin !== undefined && vv < vMin) continue;
      if (vMax !== undefined && vv > vMax) continue;
      if (ss < sMin) continue;
      if (sMax !== undefined && ss > sMax) continue;
      // hueは単一の角度の他、配列で複数の色相をまとめて1部位として扱うこともできる
      // (例:本来離れた色相の部位(青い毛と黄色い角)を1つの染色枠にまとめたい場合)
      const d = Array.isArray(hue) ? Math.min(...hue.map(h => _hueDist(hh, h))) : _hueDist(hh, hue);
      if (d < bestD) { bestD = d; best = idx; }
    }
  });
  // 色相フォールバックには本来「近さ」の上限が無く、どの部位の色相からも遠いピクセル
  // (例: 花の黄色い中心が、定義済みの青系バケツへ強制的に割り当てられる等)まで
  // 無理やり最も近い部位に押し込まれ、染色時に浮いた色ムラの原因になっていた。
  // 明らかに違う色相(60°=オレンジ→黄のように「同系色」とみなせる範囲を超える)は
  // 無染色のまま(-1)残し、元の絵の色を保つようにする
  const MAX_HUE_MATCH_DIST = 60;
  return bestD <= MAX_HUE_MATCH_DIST ? best : -1;
};
// baseIdの画像をCanvasで解析し、部位ごとのアルファマスク(dataURL)を作って返す(同じbaseIdでも
// 画面によって表示に使う画像(iconUrl/imgUrl)が違うため、両方を含めたキーでキャッシュする)
// 染色マスクを作るときに解析する画像の最大サイズ(px)。表示は大きくても250px程度なので、
// これ以上の解像度で判定しても見た目は変わらず、時間だけがかかる
const MASK_ANALYSIS_MAX_SIZE = 384;
// 正式RGBマスク(EXACT_DYE_MASKS)を持つモンスターだけ、解析サイズをここまで上げる。
//
// 【なぜ分けるか】
// 上の384pxは「色相から部位を推定する」経路のための値で、重いのは推定そのものではなく
// そのあとの多数決の平滑化(半径が画像幅に比例するため、解像度を上げると実測7秒級)。
// 正式マスクを持つモンスターは平滑化も色相の境界除外も走らず(下の !exactMask を参照)、
// 「マスクの色を読んで部位番号にする」だけなので、解像度を上げても重くならない。
// 逆に384pxのままだと、1024px級の元絵に対してマスクの1画素が元絵の約3画素ぶんになり、
// 表示時にCSSで引き伸ばした境目が数px単位でずれる。実測でエイキは
// 「染まるはずが染まらない画素」が2.59%、「対象外なのに染まる画素」が6.82%あった。
// 表示は最大250px程度なので原寸まで上げる必要はなく、書き出しの上限(MASK_HIRES_MAX_SIZE)
// と同じ768pxで頭打ちにする。
const MASK_EXACT_ANALYSIS_MAX_SIZE = 768;
// 境目の配分を透明度(α)に書き込んだ配信マスクを読む子(2026-12-19 フロリエル・アストラ案・公開の印の内側)。
//   原画と同じ細かさ(縮めない)で読み、αを次のとおり読む(マスクの説明 docs/progress/beat-quest-handoff/requests/floriel-dye-astra-20261219_v2/README.md):
//     α=0 … 染めない / α=255 … 色(RGB)の部位だけ
//     α=143〜254 … 部位と部位の境目。t=255−α、副の部位の番号 = floor((t−1)/16)+1、重み w = t−(副−1)×16(1〜16)。副に w/32、色の部位に残り
//     α=65〜95 … 染めない所との境目。色の部位だけを (α−64)/32
//   絵がマスクと同じ大きさでないとき(縮めると α の意味が壊れる)は、今までどおり色だけで読む。ほかの子は今までどおり
const MASK_EXACT_WEIGHTED_IDS = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: true } : {}),
});
const MASK_EXACT_WEIGHTED_MAX_SIZE = 1024;
// 1画素ぶんの部位ごとの割合を、[部位, 割合] の並びで返す(α の読み方は上)。色の部位が読めないときは空
const _weightedExactMaskShares = (mask, o, regionCount) => {
  const a = mask[o + 3];
  if (!a) return [];
  const p = _exactDyeMaskRegion(mask, o);
  if (p < 0 || p >= regionCount) return [];
  if (a === 255) return [[p, 1]];
  if (a >= 143) {
    const t = 255 - a, sub = Math.floor((t - 1) / 16) + 1, wgt = t - (sub - 1) * 16;
    const k = sub - 1;
    return (k >= 0 && k < regionCount && k !== p) ? [[p, 1 - wgt / 32], [k, wgt / 32]] : [[p, 1]];
  }
  if (a >= 65 && a <= 95) return [[p, (a - 64) / 32]];
  return [[p, a / 255]];
};
// 判定は解析サイズ(上のMASK_ANALYSIS_MAX_SIZE)のままで、書き出すマスク画像だけを
// 元絵に近い解像度へ引き上げるモンスター。
// 元絵が解析サイズより大幅に大きいと、マスクの1画素が元絵の数画素ぶんに相当してしまい、
// 部位の境目がマスクの画素単位の階段(ジャギー)として見えてしまう。実測でも
// 「絵の輪郭とマスクの輪郭のズレ」はモッチー(元絵1024px)が1画素前後なのに対し
// イブリース(元絵570px)は0.5画素で、モッチーだけ模様カスタムの丸プレビュー
// (96px表示)で口まわりに階段が残っていた。
// 判定と平滑化は解析サイズのまま(多数決の半径が画像幅に比例するため、解像度を上げると
// 実測で7秒級まで重くなる)、書き出しだけを高解像度で行うことで見た目だけを直す。
// モノリスは 2026-10-26 に元絵を160pxから1024pxへ差し替えたので足した(白で染めると帯の境目に線が出ていた)
const MASK_HIRES_BASE_IDS = { Mocchi: true, Ark: true, Ham: true, Zan: true, Undine: true, Yaobikuni: true, Monol: true };
// 高解像度で書き出すときのマスクの最大サイズ(px)。表示は最大でも250px程度なので、
// 元絵の原寸まで上げる必要はなく、階段が見えなくなる範囲で抑える
const MASK_HIRES_MAX_SIZE = 768;
// 解析サイズで作った部位マップ(smoothed)を、高解像度のマスク画像(dataURL)へ書き出す。
// 通常の書き出しとの違いは次の3点。
//  ① 半透明でにじんでいる最外周へ部位を数画素ぶん広げてから書き出す。
//     通常の書き出しはにじみを染色対象から外し、さらにマスクのアルファへ元絵のアルファを
//     掛けている(重ねる染色画像そのものも同じアルファを持つため二重に薄くなる)ため、
//     輪郭に元の色の縁が残っていた。マスクを広げても、重ねる染色画像が元絵と同じ透明度を
//     持っているので輪郭からはみ出すことはない。
//  ② 部位の境目は拡大時の補間でなだらかにし、マスクの画素単位の階段が出ないようにする。
//  ③ 位置だけで決まる部位(posBbox/band)は、細い帯で定義していると解析サイズでは
//     1画素程度に潰れてしまうため、書き出し解像度で定義どおりに引き直す。
const _buildHiResMaskUrls = (smoothed, regionDefs, src, w, h, natW, natH) => {
  // ① にじみへ部位を広げる
  const map = new Int8Array(smoothed);
  for (let pass = 0; pass < 2; pass++) {
    const next = new Int8Array(map);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y*w + x;
      if (map[i] >= 0) continue;
      if (src[i*4+3] >= 200) continue; // 不透明な内側は塗り足さない(本来無染色の箇所を潰さないため)
      for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nv = map[ny*w+nx];
        if (nv >= 0) { next[i] = nv; break; }
      }
    }
    map.set(next);
  }
  const scale = Math.min(1, MASK_HIRES_MAX_SIZE / Math.max(natW, natH));
  const outW = Math.max(1, Math.round(natW * scale)), outH = Math.max(1, Math.round(natH * scale));
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const smallCtx = small.getContext('2d');
  if (!smallCtx) return null;
  // ② 部位ごとに解析サイズの2値マスクを作り、補間つきで拡大する
  const outCtxs = [], outCanvases = [], outDatas = [];
  for (let idx = 0; idx < regionDefs.length; idx++) {
    const sd = smallCtx.createImageData(w, h);
    for (let i = 0; i < w*h; i++) if (map[i] === idx) sd.data[i*4+3] = 255;
    smallCtx.putImageData(sd, 0, 0);
    const out = document.createElement('canvas');
    out.width = outW; out.height = outH;
    const outCtx = out.getContext('2d');
    if (!outCtx) return null;
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(small, 0, 0, w, h, 0, 0, outW, outH);
    outCanvases.push(out); outCtxs.push(outCtx);
    outDatas.push(outCtx.getImageData(0, 0, outW, outH));
  }
  // ③ 位置だけで決まる部位を書き出し解像度で引き直す(判定順は_classifyDyePixelと同じく最優先)
  const posRegions = [];
  regionDefs.forEach((rawDef, idx) => {
    for (const def of _defAtoms(rawDef)) {
      if (def && typeof def === 'object' && (def.band || def.posBbox)) posRegions.push([idx, def]);
    }
  });
  if (posRegions.length) {
    for (let y = 0; y < outH; y++) {
      const ny = y / outH;
      for (let x = 0; x < outW; x++) {
        const nx = x / outW;
        let hit = -1;
        for (const [idx, def] of posRegions) {
          if (_defExcluded(def, nx, ny)) continue;
          if (def.band) { const [y0, y1] = def.band; if (ny >= y0 && ny < y1) { hit = idx; break; } }
          if (def.posBbox && _bboxMatches(def.posBbox, nx, ny)) { hit = idx; break; }
        }
        if (hit < 0) continue;
        const o = (y*outW + x)*4 + 3;
        for (let idx = 0; idx < outDatas.length; idx++) outDatas[idx].data[o] = (idx === hit) ? 255 : 0;
        // 帯(band)どうしの境目は、となりの帯のマスクも2画素ぶん重ねる。境目でぴったり切ると、表示の大きさへ
        // 引き伸ばしたときに境目の1行が両方とも半分の濃さになり、元の色が細い線として透けた
        // (2026-10-26 モノリスを1024pxの絵にしたら、白で染めたときに帯の境目へ線が出た)
        for (const [idx, def] of posRegions) {
          if (idx === hit || !def.band) continue;
          const [y0, y1] = def.band; const e = 2 / outH;
          if (ny >= y0 - e && ny < y1 + e) outDatas[idx].data[o] = 255;
        }
      }
    }
  }
  return outCanvases.map((canvas, idx) => { outCtxs[idx].putImageData(outDatas[idx], 0, 0); return canvas.toDataURL(); });
};
// ウンディーネは髪・肌・服がすべて青系で、色相や矩形だけでは腕の水面模様、髪との重なり、
// 指先、尾びれの境界を一意に分けられない。undine-dye-mask.PNG を正本として256x384で
// 2bit/px（0=髪、1=肌、2=服、3=対象外）へ事前変換した座標表を使う。PNG自体は実行時に
// 読み込まず、既存のCanvasマスク生成・染色合成経路はそのまま利用する。
// 正解見本を256x384・2bit/pxへ縮小してコード内に保持する。tools配下のPNGは検査時だけ使い、
// 本番ランタイムでは読み込まない。0/1/2=染色①/②/③、3=対象外。
// パンドラの正解マスクを2bit/px（0=髪、1=悪魔側衣装、2=天使側衣装、3=対象外）へ
// 事前変換した座標表。PNGは実行時に読まず、既存のCanvas染色経路を利用する。
const PANDORA_EXACT_REGION_SIZE = [256, 384];
const PANDORA_EXACT_REGION_2BIT = "/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////wAAwP8AAPz//////////////////////////////////////////////////////////////////////////wMAAAAMAAAA/P///////////////////////////////////////////////////////////////////////z8AAAAADAAAAMD///////////////////////////////////////////////////////////////////////8DAAAAAD8AAAAA8P////////////////////////////////////////////////////////////////////8/AAAAAAAPAAAAAMD/////////////////////////////////////////////////////////////////////PwAAAAAAAwAAAAAA/P///////////////////////////////////////////////////////////////////w8AAAAAADMAAAAAAPD///////////////////////////////////////////////////////////////////8PAAAAAAAPAAAAAAAA////////////////////////////////////////////////////////////////////DwAAAAAAAwAAAAAAAPz//////////////////////////////////////////////////////////////////w8AAAAAAAMAAAAAAADw//////////////////////////////////////////////////////////////////8DAAAAAAADAAAAAAAAwP//////////////////////////////////////////////////////////////////AwAAAAAAAwAAAAAAAAD//////////////////////////////////////////////////////////////////wAAAAAAAAMAAAAAAAAA/P////////////////////////////////////////////////////////////////8AAAAAAAADAAAAAAAAAPD///////////////////////////////////////////////////////////////8/AAAAAAAAAwAAAAAAAADA////////////////////////////////////////////////////////////////DwAAAAAAAAMAAAAAAAAAwP///////////////////////////////////////////////////////////////w8AAAAAAAADAAAAAAAAAAD///////////////////////////////////////////////////////////////8AAAAAAAAAAwAAAAAAAAAA/P////////////////////////////////////////////////////////////8/AAAAAAAAwAMAAAAAAAAAAPz/////////////////////////////////////////////////////////////DwAAAAAAAMADAAAAAAAAAADw/////////////////////////////////////////////////////////////wMAAAAAAADAAwAAAAAAAAAAwP////////////////////////////////////////////////////////////8AAAAAAAAAwAMAAAAAAAAAAMD///////////////////////////////////////////////////////////8/AAAAAAAAAMADAAAAAAAAAAAA////////////////////////////////////////////////////////////DwAAAAAAAADAAAAAAAAAAAAAAP///////////////////////////////////////////////////////////wMAAAAAAAAAwAAAAAAAAAAAAAD8//////////////////////////////////////////////////////////8AAAAAAAAAAMAAAAAAAAAAAAAA/P////////////////////////////////////////////////////////8/AAAAAAAAAADAAAAAAAAAAAAAAPD/////////////////////////////////////////////////////////AwAAAAAAAAAAwAAAAAAAAAAAAADw////////////////////////////////////////////////////////PwAAAAAAAAAAAMAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////PwAAAAAAAAAAAADAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////z8AAAAAAAAAAAAAwAAAAAAAAAAAAAAA//////////////////////////////////////////////////////8PAAAAAAAAAAAAAMAAAAAwAAAAAAAAAP//////////////////////////////////////////////////////DwAAAAAAAAADAADAAAAAMAAAAAAAAAD//////////////////////////////////////////////////////wMAAAAAAAAAAwAAwAAAAPAAAAAAAAAA/P////////////////////////////////////////////////////8DAAAAAAAAwAMAAMAAAADwAAAAAAAAAPz/////////////////////////////////////////////////////AwAAAAAAAMADAADAAAAA8AAAAAAAAAD8/////////////////////////////////////////////////////wAAAAAAAADAAwAAwAAAAPADAAAAAAAA8P////////////////////////////////////////////////////8AAAAAAAAA8AMAAMAAAADwAwAAAAAAAPD/////////////////////////////////////////////////////AAAAAAAAAPADAADAAAAA/AMAAAAAAADw////////////////////////////////////////////////////PwAAAAAAAAD8AwAAwAAAAPwPMAAAAAAA8P///////////////////////////////////////////////////z8AAAAAAAAA/AMAAMAAAAD8DzAAAAAAAMD///////////////////////////////////////////////////8/AAAAAAAAAPwDAADAAAAA/A8wAAAAAADA////////////////////////////////////////////////////PwAAAAAAAAD/AwAAwAAAAPw/8AAAAAAAwP///////////////////////////////////////////////////z8AAAAAAMAA/wMAAMAAAAD/P/AAAAAAAMD///////////////////////////////////////////////////8PAAAAAADAAP8PAADAAAAA/z/wAAAAAADA////////////////////////////////////////////////////D8AAAAAAwMD/DwAAwAAAAP8/8AMAAAAAAP///////////////////////////////////////////////////w8AAAAAAPDA/w8AAMAAAAD/P/ADAAAAAAD///////////////////////////////////////////////////8PAAAAAADwwP8/AADAAADA/z/wAwAAAAAA////////////////////////////////////////////////////DzAAAAAA8MD/P8AAwADAwP//8A8AAAAAAP///////////////////////////////////////////////////w8wAAAAAPzw/z/AAMAAAPD///wPAAAAAAD///////////////////////////////////////////////////8PAAAAAAD88///wAPAAADw///8DwwAAAAA/P//////////////////////////////////////////////////DwwAAAAA/PP//8ADwAAw/P///D8MAAAAAPz//////////////////////////////////////////////////w8MAAAAAP/z///DD8ADMPz///w/DAAAAAD8//////////////////////////////////////////////////8DAAAAAAD/8///ww8AAzz/////PwwAAAAA/P//////////////////////////////////////////////////AwAAAAAA/////88/AAMM//////8MAAAAAPz//////////////////////////////////////////////////8MAAAAAAP////8P/wADz///////AAAAAADw//////////////////////////////////////////////////8DAAwAAAD/////P/8Aw////////wMAADAA8P//////////////////////////////////////////////////AwAPAAAA////////A8P///////8DAADwAPD//////////////////////////////////////////////////wPADwAAAP///////z/z////////AAAA8A/A//////////////////////////////////////////////////8D/A8AAAD//////////////////wAAAPD/wP//////////////////////////////////////////////////w/8PAAAA/P///////////////z8AAADw/8D//////////////////////////////////////////////////wD/DwAAAPz///////////////8/AAAA8D8A//////////////////////////////////////////////////8A/A8AAAD8////////////////DwAAAPwDAP//////////////////////////////////////////////////AMAPAAAA8P///////////////w8AAAD8AAD8////////////////////////////////////////////////PwAADwAAAPD///////////////8DAAAADAAA/P///////////////////////////////////////////////z8AAAwAAADw////////////////AAAAAAAAAPD///////////////////////////////////////////////8PAAAAAAAwwP///////////////wADAAAAwADA////////////////////////////////////////////////AwAAAAAAwMD//////////////z/wAAAAAMAPAP///////////////////////////////////////////////wMAAAAAAAAD//////////////8PPAAAAADAPwD8//////////////////////////////////////////////8AMAAAAAAAD///////////////8z8AAAAAwP8P8P////////////////////////////////////////////8/APwAAAAAAPz8//////////////8PAAAAAMD/////////////////////////////////////////////////D8D/AAAAAADw////////////////AwAAAADA/////////////////////////////////////////////////wP//wAAAAAA8P///////////////wAAAAAAwP////////////////////////////////////////////////////8AAAAAAPD//////////////z8MAAAAAPD/////////////////////////////////////////////////////AAAAAADA////////////////DwAAAADw/////////////////////////////////////////////////////wDAAAAAAP///////////////wMAAAAA8P////////////////////////////////////////////////////8DwAAAAAD8//////////////8AAADAAPz/////////////////////////////////////////////////////A8AAAAAA8P//////////////AAAAwAD8/////////////////////////////////////////////////////w/AAwAAAAD/////////////PwAAAMAA//////////////////////////////////////////////////////8PwAMAAAAA/P///////////w8AAADwAP//////////////////////////////////////////////////////P8ADAAAAAMD///////////8DAAAA8MD////////////////////////////////////////////////////////ADwAAAAAA/P//////////AAAADDzA////////////////////////////////////////////////////////wA8AAAAAAAD/////////DwAAAAA88P///////////////////////////////////////////////////////w8PMAAAwAAA8P///////wMAAAADD/z///////////////////////////////////////////////////////8/P/AAAAAAAAD8/////z8AAAAAAw///////////////////////////////////////////////////////////z/wAAAAAwAA/P////8AAAAAwMDz////////////////////////////////////////////////////////////wAMAAA8AAPz/////AAAAAMDw/////////////////////////////////////////////////////////////8MPAAw8MAD8////PwDAAAAA8P/////////////////////////////////////////////////////////////DPwA8/MAA/P///z8M8AAAAPz/////////////////////////////////////////////////////////////D/8A8PPDw/////8/DzwAAAP//////////////////////////////////////////////////////////////z//A/D//////////8M/A8Dz/////////////////////////////////////////////////////////////////w/A/////////////wPw/P//////////////////////////////////////////////////////////////////wP////////////8A/////////////////////////////////////////////////////////////////////wP/////////////wP///////////////////////////////////////////////////////////////////////P//////////P/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////X1/////7++6v///////////////////////////////////////////////////////////////////////1dVVf////+rqqr+//////////////////////////////////////////////////////////////////////9VVVX///+vqqqq6v////////////////////////////////////////////////////////////////////9f1VVVVf//q6qqqur/////////////////////////////////////////////////////////////////1f//f/1fdVf9/6qqqqqq//+r+v///////////////////////////////////////////////////////////1X3/1VXVX1V/7+qqquqqv7/r/7///////////////////////////////////////////////////////////9VVf91VVVVV9Wvqqqqqqr+q6r+////////////////////////////////////////////////////////////VdVVXVVVVfVVq6qqqqqq/qqq/v///////////////////////////////////////////////////////////1VVVVVVVVXVVauqqqqqqquqqv7///////////////////////////////////////////////////////////9VVVVVVVVV/92q/qqqquqqqur6//////////////////////////////////////////////////////////9fVVVVVVVV1dXfu+urqqqqqqquqv//////////////////////////////////////////////////////////V1VVVVVVVdVV/a+qq6qqqqvqqqr//////////////////////////////////////////////////////////1dVVVVVVVXVVf2vqquqqqqrrqqq//////////////////////////////////////////////////////////9fVVXVVVVV1Vf9v+qrqqqq6qqq6v//////////////////////////////////////////////////////////X19VVVVVVVVX96vrqqqqqqqqquv///////////////////////////////////////////////////////////9fVVVVVVVVd12r/qqqqqqqqur7/////////////////////////////////////////////////////////////1VVVVVVVVVfq6qqqqqqqqr6////////////////////////////////////////////////////////////////VVVVVVXVV+uqqqqqqqv6/////////////////////////////////////////////////////////////////1VVVVVVVVevqqqqqqqq/v/////////////////////////////////////////////////////////////////fV1VVVV1Xr6qqqqrqrv///////////////////////////////////////////////////////////////////19VVdVdVa+rqqqq6v////////////////////////////////////////////////////////////////////9fVVVd1dWvq6qqqvr/////////////////////////////////////////////////////////////////////f1V1VdX1r6qqqqr+/////////////////////////////////////////////////////////////////////39VVVVV9a+qqqqq+///////////////////////////////////////////////////////////////////////VVVVVfWvqqqqqv7//////////////////////////////////////////////////////////////////////1VVVVX9r66qqqr+//////////////////////////////////////////////////////////////////////9VV1VX/a+uqqqq/v//////////////////////////////////////////////////////////////////////V1X9df2/vqqqqv7//////////////////////////////////////////////////////////////////////13VVXX9v67q/7/+/////////////////////////////////////////////////////////////////////3/VXVVV/b+uqqqq/v////////////////////////////////////////////////////////////////////9fVVVVVf2/qqqqqvr/////////////////////////////////////////////////////////////////////X1VVdVX9v6qqqqrq/////////////////////////////////////////////////////////////////////39dXdVf/b+qq666+v////////////////////////////////////////////////////////////////////////3/X/2/+v///////////////////////////////////////////////////////////////////////////////1/9v/r///////////////////////////////////////////////////////////////////////////////9//b/6//////////////////////////////////////////////////////////////////////////////////2//v////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9/Vf////////////////////////////////////+v+v//////////////////////////////////////////X1XV////////////////////////////////////q+r//////////////////////////////////////////19VVf///////////////////////////////////6qq//////////////////////////////////////////9XVVX1///////f////////////////+////////6qqqv//////////////////////////////////////////V1VV1f//////X///////////////v+r//////6+qqqrq////////////////////////////////////////f1VVVVX//////1f1/////////////6uq//////+rqqqqqv///////////////////////////////////////19VVVVV/f////9XVf///////////7+qqv//////q6qqqqr///////////////////////////////////////9fVVVVVfX/////VVXV//////////+qqqr+/////6uqqqqq////////////////////////////////////////V1VVVVXV////f1VVVfX///////+rqqqq+v///7+qqqqqqv///////////////////////////////////////1dVVVVVVf///39VVVVV9f////+rqqqqqqr///+vqqqqqqr///////////////////////////////////////9VVVVVVVX///9fdVVVVVVV9auqqqqqqquq/v//q6qqqqrq////////////////////////////////////////V1VVVVVV////VVVXVVVVVdWqqqqqqrqqqvr//6uqqqqq6v///////////////////////////////////////1dVVVVVVf//f1VVf1VVVVXVqqqqqqqqqqqq//+rqqqq+vv////////////////////////////////////////fV1VVVVX//19VVVddVVVV1aqqqqquqqqqqv7/q6qqrv7//////////////////////////////////////////39VVVXV//9XVdVV1VdVVdWqqqq6qqqqqqr6/6uqqv7/////////////////////////////////////////////VVVV9f//VVV1VVXXX1XVqqq6qqqrqqqq6v+vqqr+/////////////////////////////////////////////1dVVf3/X1VVXVXVVVX9/6uuqqqqqqqqqqr//6qq/v////////////////////////////////////////////9/VVX9/1VVVVdVVVVVXdWqqqqqqqqqqqqq/v+rqv///////////////////////////////////////////////1VV//9VVdVVVXVVVV3Vqqqqqqqqqqqqqv7/q6r///////////////////////////////////////////////9X1f//X1V1VVVVVVVVtaqqqqqqqqqqqvr6/6uq////////////////////////////////////////////////VdX//39VVVVVXVVVV7Wqqqqqqqqqqqqqqv+/+v///////////////////////////////////////////////1f1////VV1VVVVVVVf1qqqqqqqqqqqqqqr+////////////////////////////////////////////////////////1VdXVVVXVVVV1a+qqqqqqqqqqqqq+v//////////////////////////////////////////////////////V1Vff1VVVVVVVdW7qqqqqqqqqqqqqur//////////////////////////////////////////////////////1fVdf9V1VVV1VXVqqqqqqqqqqqqqqr6//////////////////////////////////////////////////////9VddV9X3VVVdVV1aqqqqqqqqqqquqq+v////////////////////////////////////////////////////9fVV1VXX11VVVVVdWqqqqqqqqqqqqqqv7/////////////////////////////////////////////////////V1VXVdX19V9VVVXVqqqqq6qqrqqqqqr+/////////////////////////////////////////////////////1XVVVV1Vd//VXVV1aqqqquqqqqqq6qr+v///////////////////////////////////////////////////39VdVVVXVX1XV/1f9Wqrqqqqqq6uqq6qqr///////////////////////////////////////////////////9/VV1VVVVVVV191d/fqq6qquqququqqqqq/v///////////////////////////////////////////////////1dXVVVVVVVXVf9f/aqqqqqrq6qqqqqqrvr////////////////////////////////////////////////////fVVXVVVVVV1VVXbWqqqqqqqqqqqqqqqrq////////////////////////////////////////////////////9V9VdVVV1VVVVV2Vqqqqqqqqqqqqqqqqqv//////////////////////////////////////////////////f9V/VVVVVdVVVVVVlaqqrqqqrqqquqqqqqv+/////////////////////////////////////////////////1/V31VVVVVVVVVVVZWqqq6qqqqqqqqqqqqu/v////////////////////////////////////////////////9XVVVXV1VVdVVVVVeVqqqqqqqqqqqqqqqqqvr/////////////////////////////////////////////////VXVVXX9VVVVVVVVXtaqqqqqquqqqqqqqqqr+/////////////////////////////////////////////////1VdVVX/VVVdVVVVV7Wqqqqqqqqqqqqqqqqq6v////////////////////////////////////////////////9VV1XVfV1VXVVVVVW1qqqqqqqqqqqqrqqqqur/////////////////////////////////////////////////V1VVVV3VVVdVVdVVpaqqqqqq6qqqqqqqqqr6/////////////////////////////////////////////////19VVVVVVV9XVVXVVaWqqqqqqqqqqqqqqqqq/v////////////////////////////////////////////////9/VVXVVVV/VVVV1VWlqqq6qqqqqqqqqqqqqv////////////////////////////////////////////////////dVdVVVV/9XVdVV9a+quqqqqquqqqrqqu7/////////////////////////////////////////////////////X1VVVV1/9VV1VbWqqrqqqqqqqqq6qur//////////////////////////////////////////////////////99VVVXVf1VddVVVqqqqqqqqqqrqqqrq//////////////////////////////////////////////////////9f1XVVVVVV9XVVVauqqqqqqqqqqqqq6v//////////////////////////////////////////////////////X3XXV1VdVfX3/1Wrqqqqqqquqqqqqvr//////////////////////////////////////////////////////39V1V9VVVV19V99q6qqqqqqqqq/qqr/////////////////////////////////////////////////////////V9X/VVVVVf9f/auqqqqqqq76v6r+/////////////////////////////////////////////////////////3/V/1dVVVVVVdWrqqqqqqqq6r+q+v//////////////////////////////////////////////////////////3/9/1V9VVVVV/7+qquqrqvq/qv7/////////////////////////////////////////////////////////////////VVVVVf2/qur/q6r/r+r//////////////////////////////////////////////////////////////////1VVVVX1/6r6/6///6////////////////////////////////////////////////////////////////////9fVfVV1f///////////////////////////////////////////////////////////////////////////////1f9VdX//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9X/////f9X//////////////////////////////////////////////////////////////////////////39VVX3VV1XV////////////////////////////////////////////////////////////////////////////VVVVVVVV1f///////////////////////////////////////////////////////////////////////////1dVVVVVVfX///////////////////////////////////////////////////////////////////////////9XVVVVVVX9////////////////////////////////////////////////////////////////////////////X1VVVVVV/////////////////////////////////////////////////////////////////////////////19VVVVVVf3///////////////////////////////////////////////////////////////////////////9Xf1VVVVX1////////////////////////////////////////////////////////////////////////////13VVVVVV9f///////////////////////////////////////////////////////////////////////////1d/VVVVVff///////////////////////////////////////////////////////////////////////////9f33/1V///////////////////////////////////////////////////////////////////////////////X3X9/////////////////////////////////////////////////////////////////////////////////9dV/f////////////////////////////////////////////////////////////////////////////////9f3f3/////////////////////////////////////////////////////////////////////////////////f13//////////////////////////////////////////////////////////////////////////////////39d//////////////////////////////////////////////////////////////////////////////////9ff/3/////////////////////////////////////////////////////////////////////////////////X3/9/////////////////////////////////////////////////////////////////////////////////19//f////////////////////////////////////////////////////////////////////////////////9ff/3/////////////////////////////////////////////////////////////////////////////////X3/9//////////////////////////////////////////////////////////////////////////////////9//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+r//////////////////////////////////////////////////////////////////////////////////7/q/////////////////////////////////////////////////////////9f///////////////////////+v6v////////////////////////////////////////////////////////9X9f9/Vf3/////////////////q+r/////////////////////////////////////////////////////////V/VVVVX9////////////q6qqqqrq/////////////////////////////////////////////////////////1ddVVVV/f///////////6uqqqqq6v////////////////////////////////////////////////////////9XX1VVVf3///////////+rqqqqqur/////////////////////////////////////////////////////////X11VVVX9////////////q6qqqqrq/////////////////////////////////////////////////////////1ddVVX1/////////////6uqqqqq6v////////////////////////////////////////////////////////9XVf/1//////////////+rqqqqqur/////////////////////////////////////////////////////////V9X//////////////////////6rq/////////////////////////////////////////////////////////1/1//////////////////////+qqv////////////////////////////////////////////////////////9f1f//////////////////////qqr/////////////////////////////////////////////////////////f93//////////////////////6qq/////////////////////////////////////////////////////////1f1//////////////////////+q6v////////////////////////////////////////////////////////9V9///////////////////////qur/////////////////////////////////////////////////////////Vdf//////////////////////6rq////////////////////////////////////////////////////////f1XV//9V9f////////////////+qqv///////////////////////////////////////////////////////39V1f9XVVX///////////+qqv7/qqr+////////////////////////////////////////////////////////VdX/VVVV//////////+vqqrq/6qq/v////////////////////////////////////////////////////////VVV1VVVf3/////////r6qqqv7qqv///////////////////////////////////////////////////////3/VVVVV1V/9/////////6+qqqq66ur///////////////////////////////////////////////////////9/1dVd1f////////////+rqqqqqurq////////////////////////////////////////////////////////f9VVVf3/////////////6/+vqqrq6v/////////////////////////////////////////////////////////XdXX9/////////////////6uq6ur/////////////////////////////////////////////////////////19fV//////////////////+/qurq/////////////////////////////////////////////////////////9dX3////////////////////6rq+v/////////////////////////////////////////////////////////fddX///9//////////////7+q6vr//////////////////////////////////////////////////////////91V////f/3//////+////+vqur+//////////////////////////////////////////////////////////91Vf///1/9//////+v////q6rq/v//////////////////////////////////////////////////////////VVX1//9V9f//////q/7//6qq6v///////////////////////////////////////////////////////////1VVVVVVVdX//////6qq/6uqqur////////////////////////////////////////////////////////////VVVVVVVXV/////7+qqqqqqqrq////////////////////////////////////////////////////////////1VVVVVVVVf////+/qqqqqqq66v///////////////////////////////////////////////////////////9VVVVVVVVX/////r6qqqqqqqur///////////////////////////////////////////////////////////9VV1VVVVVV/f///6+qqqqqqqrq////////////////////////////////////////////////////////////VVVVVVVVVf3///+rqqqqqqqq6v///////////////////////////////////////////////////////////1VVVVVVVVX9////q6qqqqqqqur///////////////////////////////////////////////////////////9VX1VVVVVV/f///6uqqqqqqqrq////////////////////////////////////////////////////////////VXdVVVVVVf3///+rqqqqqqqq6v///////////////////////////////////////////////////////////1VXVVVVVVX/////q6qqqqqqqur///////////////////////////////////////////////////////////9VVVdVVVVV/f///6+qqqqqqqrq////////////////////////////////////////////////////////////VVVdVVVVdf3///+7qqqqqqqu6v///////////////////////////////////////////////////////////1VV1VVVVV/9////q6qqqrqqrur///////////////////////////////////////////////////////////9VVVX1/39V/f///6u6quqqqq7q////////////////////////////////////////////////////////////VVVVVVVVVf3///+rqqqqqqqu6v///////////////////////////////////////////////////////////1VVVVVVVVX9////qqqqqqqqrvr///////////////////////////////////////////////////////////9fV1VVVVVV/f///6qqqqqqqq7+/////////////////////////////////////////////////////////////1dVVVVVVf3///+qqqqqqqr+//////////////////////////////////////////////////////////////9fVVVVVVX9////qqqqqqqq/v//////////////////////////////////////////////////////////////X1VVVVVV/f///6qqqqqqqv7//////////////////////////////////////////////////////////////19VVVVVVf3///+qqqqqqqr+//////////////////////////////////////////////////////////////9fVVVVVVX9////qqqqqqqq/v//////////////////////////////////////////////////////////////X1VVVVVV/f///6qqqqqqqv///////////////////////////////////////////////////////////////39VVVVVVf////+rqqqqqur/////////////////////////////////////////////////////////////////V1VVVdX/////r6qqqqr6/////////////////////////////////////////////////////////////////39VVVX9/////7+qqqqq////////////////////////////////////////////////////////////////////fVX9////////q6qq+v//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
let _pandoraExactRegionBytes = null;
const _getPandoraExactRegion = (nx, ny) => {
  if (!_pandoraExactRegionBytes) {
    const raw = atob(PANDORA_EXACT_REGION_2BIT);
    _pandoraExactRegionBytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  const [w, h] = PANDORA_EXACT_REGION_SIZE;
  const x = Math.min(w - 1, Math.max(0, Math.floor(nx * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor(ny * h)));
  const i = y * w + x;
  const region = (_pandoraExactRegionBytes[i >> 2] >> ((i & 3) * 2)) & 3;
  return region < 3 ? region : -1;
};
const MIA_EXACT_REGION_SIZE = [256, 384];
const MIA_EXACT_REGION_2BIT = "/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////z8AAPD//////////////////////////////////////////////////////////////////////////////w8AAAAAwP///////////////////////////////////////////////////////////////////////////w8AAAAAAADA//////////////////////////////////////////////////////////////////////////8AAAAAAAAAAPD///////////////////////////////////////////////////////////////////////8PAAAAAAAAAAAA////////////////////////////////////////////////////////////////////////AAAAAAAAAAAAAPD/////////////////////////////////////////////////////////////////////DwAAAAAAAAAAAADA/////////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAPz//////////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAADw//////////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAD8////////////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAA8P///////////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAPz///////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAD8//////////////////////////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAA/P//////////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAPz//////////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAAD///////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAAA////////////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAD//////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAA//////////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////////////wMAAAAAAAAAAAAAAAAAAADA//////////////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAwP//8P//////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAAAAMD/P/D/////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAADA/w/A/////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAAwP8DAP////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAAMD/AwD/////////////////////////////////////////////////////////DwAAAAAAAAAAAAAAAAAAAADA/wAA/P///////////////////////////////////////////////////////wMAAAAAAAAAAAAAAAAAAAAAwD8AAPz///////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAAAAMAPAADw////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAADAAwAA8P///////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAwAMAAPD///////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAMAAAADA////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA//////////////////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA//////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz/////////////////////////////////////////////////////DwAAAAAAAAAAAAAAAAAAAAADAAAAAAD8/////////////////////////////////////////////////////w8AAAAAADwAAAAAAAAAAAAAAwAAAAAA/P////////////////////////////////////////////////////8PAAAAAAA8AAAAAwAAAAAAAAMAAAAAAPz/////////////////////////////////////////////////////DwAAAAAAPAAAAAMAAAAAAAAPAAAAAAD8/////////////////////////////////////////////////////w8AAAAAADwAAAADAAAAAAwADwAAAAAA/P////////////////////////////////////////////////////8PAAAAAAA/AAwADwAAAAAMAD8AAAAAAPz/////////////////////////////////////////////////////DwAAAAAA/wAMAA8AAAAAPwA/AAAAAAD8/////////////////////////////////////////////////////w8AAAAAAP8APAAPAAAAwD8APwAAAAAA/P////////////////////////////////////////////////////8PAAAAwAD/Az8APwAAwPD/AP8AAAAAAPz/////////////////////////////////////////////////////DwAAAMDD/wP/wD8AAPD8/wP/AAAAAAD8/////////////////////////////////////////////////////w8AAADAw/8P/8M/AAD8//8//wMAAAAA/P////////////////////////////////////////////////////8PAAAAwM//P//PPwww//////8DAAAAAPz/////////////////////////////////////////////////////DwAAAMD///////8//P//////DwAAAAD8/////////////////////////////////////////////////////w8AAADA////////P////////w8AAAAA/P////////////////////////////////////////////////////8PAAAAwPz///////////////8/AAAAAPz/////////////////////////////////////////////////////DwAAAMD8////////////////PwAAAAD8/////////////////////////////////////////////////////z8AAADA/P///////////////w8AAAAA//////////////////////////////////////////////////////8/AAAAAPz///////////////8PAAAAAP//////////////////////////////////////////////////////PwAAAAD8////////////////DwAAAAD//////////////////////////////////////////////////////z8AAAAA8P///////////////w8AAAAA////////////////////////////////////////////////////////AAAAAPD///////////////8PAAAAAP///////////////////////////////////////////////////////wAAAADw////////////////DwAAAMD///////////////////////////////////////////////////////8AAAAA8P///////////////w8AAADA////////////////////////////////////////////////////////AwAAAMD///////////////8DAAAA8P///////////////////////////////////////////////////////wMAAADA////////////////AwAAAPD///////////////////////////////////////////////////////8DAAAAwP///////////////wMAAAD8////////////////////////////////////////////////////////DwAAAMD///////////////8DAAAA/P///////////////////////////////////////////////////////w8AAAAA////////////////AAAAAPz///////////////////////////////////////////////////////8/AAAAAP///////////////wAAAAD/////////////////////////////////////////////////////////PwAAAAD///////////////8AAAAA//////////////////////////////////////////////////////////8AMAAA/P////////////8/AAAAAP//////////////////////////////////////////////////////////ADAAAPz/////////////PwAAAMD//////////////////////////////////////////////////////////wMwAADw/////////////w8AAADA//////////////////////////////////////////////////////////8D8AAMwP////////////8PPAAA8P//////////////////////////////////////////////////////////D/AAPMD/////////////AzwADPD//////////////////////////////////////////////////////////z/wAD/A/////////////wA/AAz8//////////////////////////////////////////////////////////8/8AP/wP/////////////APwAP/P////////////////////////////////////////////////////////////AD/8P/////////////wD/AD//////////////////////////////////////////////////////////////zA//P//////////////A/8A//////////////////////////////////////////////////////////////8w//P//////////////8P/zP//////////////////////////////////////////////////////////////8//////////////////z///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////f//////////////////////////////////////////////////////////////////////////////////X/X//3/V/////////////////////////////////////////////////////////////////////////////1XV//9fVf///////////////////////////////////////////////////////////////////////////39VVf//VVX9//////////////////////////////////////////////////////////////////////////9fVVX1f1VV9f//////////////////////////////////////////////////////////////////////////V1VVVVdVVdX//////////////////////////////////////////////////////////////////////////1VVVVVXVVVV/////////////////////////////////////////////////////////////////////////39VVVXVV1VVVf3///////////////////////////////////////////////////////////////////////9/VVVV9V9VVVX9////////////////////////////////////////////////////////////////////////X1VVVf1/VVVV9f///////////////////////////////////////////////////////////////////////1dVVVX//1VVVdX///////////////////////////////////////////////////////////////////////9VVVVV//9VVVXV////////////////////////////////////////////////////////////////////////VVVVVf9/VVVVVf//////////////////////////////////////////////////////////////////////f1VVVamqqmpVVVX9/////////////////////////////////////////////////////////////////////39VVVWpqqpqVVVV/f////////////////////////////////////////////////////////////////////9fVVVVqaqqalVVVfX/////////////////////////////////////////////////////////////////////V1VVVamqqmpVVVXV/////////////////////////////////////////////////////////////////////1dVVVWpqqrqVVVV1f////////////////////////////////////////////////////////////////////9VVVVVqaqq6lVVVVX/////////////////////////////////////////////////////////////////////VVVVVamqqupVVVVV////////////////////////////////////////////////////////////////////f1VVVVWpqqrqVVVVVf3//////////////////////////////////////////////////////////////////39VVVVVqaqq6lVVVVX9//////////////////////////////////////////////////////////////////9fVVVVVamqqupVVVVV9f//////////////////////////////////////////////////////////////////V1VVVVWrqqqqVVVVVfX//////////////////////////////////////////////////////////////////1dVVVVVq6qqqlVVVVXV//////////////////////////////////////////////////////////////////9VVVVVVf3///9VVVVVVf//////////////////////////////////////////////////////////////////VVVVVVX/////VVVVVVX/////////////////////////////////////////////////////////////////f1VVVVVV/////1VVVVVV/f///////////////////////////////////////////////////////////////39VVVVVVf////9VVVVVVf3///////////////////////////////////////////////////////////////9fVVVVVVX/////VVVVVVX1////////////////////////////////////////////////////////////////X1VVVVVV/////1VVVVVV9f///////////////////////////////////////////////////////////////1dVVVVVVf////9VVVVVVdX///////////////////////////////////////////////////////////////9XVVVVVVX/////VVVVVVXV////////////////////////////////////////////////////////////////VVVVVVVV/////1VVVVVVVf///////////////////////////////////////////////////////////////1VVVVVVVf////9VVVVVVVX//////////////////////////////////////////////////////////////39VVVVVVVX/////VVVVVVVV/f////////////////////////////////////////////////////////////9/VVVV1f//////////V1VVVfX/////////////////////////////////////////////////////////////X1VVVdX//////////1dVVVX1/////////////////////////////////////////////////////////////19VVVXV//////////9XVVVV1f////////////////////////////////////////////////////////////9XVVVV1f//////////X1VVVdX/////////////////////////////////////////////////////////////V1VVVfX//////////19VVVVV/////////////////////////////////////////////////////////////1VVVVX1//////////9fVVVVVf////////////////////////////////////////////////////////////9VVVVV9f//////////f1VVVVX9//////////////////////////////////////////////////////////9/VVVVVf3//////////39VVVVV/f//////////////////////////////////////////////////////////f1VVVVX9////////////VVVVVfX//////////////////////////////////////////////////////////19VVVVV/////////////1VVVVX1//////////////////////////////////////////////////////////9XVVVVVf////////////9XVVVV1f//////////////////////////////////////////////////////////V1VVVdX/////////////V1VVVdX//////////////////////////////////////////////////////////1VVVVXV/////////////19VVVVV//////////////////////////////////////////////////////////9VVVVV9f////////////9fVVVVVf3///////////////////////////////////////////////////////9/VVVVVfX/////////////f1VVVVX9////////////////////////////////////////////////////////X1VVVVX9/////////////39VVVVV9f///////////////////////////////////////////////////////19VVVVV/f//////////////VVVVVdX///////////////////////////////////////////////////////9XVVVVVf///////////////1VVVVXV////////////////////////////////////////////////////////VVVVVdX///////////////9XVVVVVf///////////////////////////////////////////////////////1VVVVXV////////////////V1VVVVX9/////////////////////////////////////////////////////39VVVVV9f///////////////19VVVVV/f////////////////////////////////////////////////////9/VVVVVfX///////////////9fVVVVVfX/////////////////////////////////////////////////////X1VVVVX9////////////////f1VVVVXV/////////////////////////////////////////////////////1dVVVVV/f///////////////39VVVVV1f////////////////////////////////////////////////////9XVVVVVf//////////////////VVVVVVX/////////////////////////////////////////////////////VVVVVVX//////////////////1dVVVVV/f///////////////////////////////////////////////////1VVVVXV//////////////////9XVVVVVf3//////////////////////////////////////////////////39VVVVV1f//////////////////X1VVVVX1//////////////////////////////////////////////////9/VVVVVfX//////////////////19VVVVV7f//////////////////////////////////////////////////r1VVVVX1/////////////////+9/VVVVVer//////////////////////////////////////////////////6t6VVVV/av6/////////////6/qf1VVVa2u///////////////////////////////////////////////////7q1pVVf+rqvr//////////6uqqv9VVaWqr////////////////////////////////////////////////////vqqqqr/qqqqqvr/////r6qquqr/qqqqrr/+////////////////////////////////////////////////v/7++quq/6quqqqqqqqqqqqqqvqq/6u6rr7+/v///////////////////////////////////////////////9+6/vrr7/+qrqqqqquqqqqqqqr6qv7r+rr+rvf///////////////////////////////////////////////9fqb/+++v/qq+qq6qrqqrqquqq+qv+7/v6/mrV////////////////////////////////////////////////V5Wq//77v6qvqq+qq6qq6qrqqvqr/u/7+6pW1f///////////////////////////////////////////////1VVrar++7/qr+qv6qvqq+qr6qv6r/q//6tqVVX///////////////////////////////////////////////9VVVWtqv6/+q/qr+qv6qvqq/qr+q/6v6p6VVVV/f//////////////////////////////////////////////VVVVVVX9r/qv+q/qr+qr+q/6r/q/+v9VVVVVVf///////////////////////////////////////////////1dVVVVV/a/+r/qv+q/6r/qv+q/6//r/VVVVVdX///////////////////////////////////////////////9/VVVVVf+v/6/+r/qv+q/6r/q/+v/q/1dVVVX1/////////////////////////////////////////////////1VVVVX/r+q//q/+r/qv+r/6v/qr+v9XVVVV//////////////////////////////////////////////////9/VVVV/1eqqv+v/r/+v/6//v+q6tX/V1VV/f///////////////////////////////////////////////////39V9f9XVauqqv6//r/+v66qqlXV/19V/f//////////////////////////////////////////////////////////V1VVraqqqqqqqqqq6lVVVf///////////////////////////////////////////////////////////////1VVVVVVvaqqqqr6VVVVVVX///////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVVV////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVVX9/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVV/f////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVVVVVf3/////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVVVVVX1/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVV9f////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVfX/////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVVX1/////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVVVVVVX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVVX9//////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVVVV9f//////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////1dfVVVVVVVVVVVVVVVVVVVVVdXV//////////////////////////////////////////////////////////9XX1VVVVVVVVVVVVVVVVVVVVXVVf//////////////////////////////////////////////////////////11dfVVVVVVVVVVVVVVVVVVV11Vf//////////////////////////////////////////////////////////99XX31VVVVVVVVVVVVVVVVf9dX3////////////////////////////////////////////////////////////V1999VVVVVVVVVVVVfVVX/XV//////////////////////////////////////////////////////////////9XffVVX31VVVVVV1/1VX/19f//////////////////////////////////////////////////////////////X3/1VV991Vf11Vd/9VV/9f////////////////////////////////////////////////////////////////9/9dVffdVX9dVXf/VX/f/////////////////////////////////////////////////////////////////////VX33VV/3VV3/V9////////////////////////////////////////////////////////////////////////3991Vf91Vf/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v/////+/+v///////////////////////////////////////////////////////////////////////////7+qqqqqqvr/////r/7///+r/v////////////////////////////////////////////////////////////+/qqqqqqr6/////6+qqqqqqvr/////////////////////////////////////////////////////////////r6qqqqqq+v////+vqqqqqqr6/////////////////////////////////////////////////////////////6+qqqqqqvr/////r6qqqqqq+v////////////////////////////////////////////////////////////+vqqqqqqr6/////6+qqqqqqvr/////////////////////////////////////////////////////////////r6qqqqqq+v////+vqqqqqqr6/////////////////////////////////////////////////////////////6+qqqqqqvr/////r6qqqqqq+v////////////////////////////////////////////////////////////+vqqqqqqr6/////6+qqqqqqur/////////////////////////////////////////////////////////////q6qqqqqq+v////+vqqqqqqrq/////////////////////////////////////////////////////////////6uqqqqqqv7/////r6qqqqqq6v////////////////////////////////////////////////////////////+rqqqqqqr+/////6+qqqqqqur/////////////////////////////////////////////////////////////q6qqqqqq/v////+/qqqqqqrq/////////////////////////////////////////////////////////////6uqqqqqqv7/////v6qqqqqq6v////////////////////////////////////////////////////////////+rqqqqqqr+/////7+qqqqqqur/////////////////////////////////////////////////////////////qqqqqqqq/v////+/qqqqqqqq/////////////////////////////////////////////////////////////6qqqqqqqv7/////v6qqqqqq6v3//////////////////////////////////////////////////////////1+qqqqqqqrW/////5eqqqqqqqrV//////////////////////////////////////////////////////////9VqqqqqqqqVv3//3+VqqqqqqqqVf3///////////////////////////////////////////////////////9fVaqqqqqqqlb9//9/laqqqqqqqlX1////////////////////////////////////////////////////////X1WqqqqqqqpW/f//f5WqqqqqqqpV9f///////////////////////////////////////////////////////19VqqqqqqqqVv3//1+VqqqqqqqqVf3///////////////////////////////////////////////////////9/VamqqqqqqlX9//9fVaqqqqqqelX9////////////////////////////////////////////////////////f1WVqqqqqnpV/f//f1WtqqqqqldV/f///////////////////////////////////////////////////////39VVamqqqpWVf3//39VlaqqqmpVVf3/////////////////////////////////////////////////////////VVXVqqrqVVX9//9/VVWrqqpVVVX//////////////////////////////////////////////////////////1VVVVWrWlVV/f//f1VVpepVVVVV//////////////////////////////////////////////////////////9VVVVVVVVVVf3//39VVVVVVVVVVf//////////////////////////////////////////////////////////VVVVVVVVfVX9//9/VX1VVVVVVdX//////////////////////////////////////////////////////////1dVVVV/1X9V/f//f1X/V/1VVVXV//////////////////////////////////////////////////////////9XVVXV1f91Vf3//39VV/3XV1VV1f//////////////////////////////////////////////////////////V1VV1VV/dVX///9/VVf9VVdVVfX//////////////////////////////////////////////////////////19VVdXV/3VV////f1Vd/VdXVVX1//////////////////////////////////////////////////////////9fVVXVff93Vf////9V3d3dVVVV9f//////////////////////////////////////////////////////////X1VVVd93XVX/////VX3d9VVVVfX//////////////////////////////////////////////////////////19VVVXVdVVV/////1VV31dVVVX9//////////////////////////////////////////////////////////9/VVVV1fVVVf////9VVVdXVVVV/f//////////////////////////////////////////////////////////f1VVVfXVVVX/////VdVXX1VVVf3//////////////////////////////////////////////////////////39VVVV11VXV/////1XVV19VVVX9//////////////////////////////////////////////////////////9/VVVVXdVX1f////9VVVVVVVVV/////////////////////////////////////////////////////////////1VVVf31VdX/////V1VdV1VVVf////////////////////////////////////////////////////////////9VVVXVX1XV/////1dV9VVVVVX/////////////////////////////////////////////////////////////VVVV1X9V1f////9XVf9XVVVV/////////////////////////////////////////////////////////////1VVVXXVVfX/////V9VXX1VVVf////////////////////////////////////////////////////////////9VVVX99VX1/////1dVX19VVdX/////////////////////////////////////////////////////////////V1VV1X9V9f////9fVf1XVVXV/////////////////////////////////////////////////////////////1dVVVV/VfX/////X1X9VVVV1f////////////////////////////////////////////////////////////9XVVXV9VX1/////19VV1dVVdX/////////////////////////////////////////////////////////////V1VVdfVV9f////9fVV9fVVXV/////////////////////////////////////////////////////////////1dVVdV/VfX/////X1X9V1VV1f////////////////////////////////////////////////////////////9XVVVVf1X1/////19V/VVVVdX/////////////////////////////////////////////////////////////V1VV1fVV9f////9fVVdXVVXV/////////////////////////////////////////////////////////////1dVVfX/V/X/////X9X/X1VV1f////////////////////////////////////////////////////////////9VVVVVVVX1/////1dVVVVVVdX/////////////////////////////////////////////////////////////VVVVVVVV1f////9XVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVdX/////V1VVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVXV/////1VVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVf////9VVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVVX/////VVVVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVVV/////1VVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVf///39VVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVVX9//9/VVVVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVVV/f//f1VVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVf3//39VVVVVVVXV/////////////////////////////////////////////////////////////1dVVVVVVVX9//9/VVVVVVVV1f////////////////////////////////////////////////////////////9XVVVVVVVV/f//f1VVVVVVVfX/////////////////////////////////////////////////////////////X1VVVVVVVf3//39VVVVVVVX1/////////////////////////////////////////////////////////////19VVVVVVVX9//9/VVVVVVVV/f////////////////////////////////////////////////////////////9/VVVVVVVV/f//f1VVVVVVVf3/////////////////////////////////////////////////////////////f1VVVVVVVf///39VVVVVVVX///////////////////////////////////////////////////////////////9VVVVVVVX/////VVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVV/////1VVVVVV1f///////////////////////////////////////////////////////////////19VVVVVVf////9VVVVVVfX///////////////////////////////////////////////////////////////9/VVVVVdX/////V1VVVVX9/////////////////////////////////////////////////////////////////1VVVVX1/////19VVVXV//////////////////////////////////////////////////////////////////9fVVVV//////9/VVVV9f///////////////////////////////////////////////////////////////////1dV/f///////19V1f//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
let _miaExactRegionBytes = null;
const _getMiaExactRegion = (nx, ny) => {
  if (!_miaExactRegionBytes) {
    const raw = atob(MIA_EXACT_REGION_2BIT);
    _miaExactRegionBytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  const [w, h] = MIA_EXACT_REGION_SIZE;
  const x = Math.min(w - 1, Math.max(0, Math.floor(nx * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor(ny * h)));
  const i = y * w + x;
  const region = (_miaExactRegionBytes[i >> 2] >> ((i & 3) * 2)) & 3;
  return region < 3 ? region : -1;
};
const UNDINE_EXACT_REGION_SIZE = [256, 384];
const UNDINE_EXACT_REGION_2BIT = "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////AwAA////////////////////////////////////////////////////////////////////////////////PwAAAAD/////////////////////////////////////////////////////////////////////////////PwAAAAAAAP///////////////////////////////////////////////////////////////////////////wAAAAAAAADA/////////////////////////////////////////////////////////////////////////wMAAAAAAAAAAPz//////////////////////////////////////////////////////////////////////z8AAAAAAAAAAADA//////////////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAPz/////////////////////////////////////////////////////////////////////AAAAAAAAAAAAAADw////////////////////////////////////////////////////////////////////DwAAAAAAAAAAAAAAAP///////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAD8/////////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAA8P////////////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAMD/////////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAA/////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAPz//////////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAADw//////////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAA/////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAAAPz///////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAAAD8////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAAAA8P///////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAAMD///////////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAADA//////////////////////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAD//////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAAAAAAAA/P////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAAAAAAAAPz/////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAAAAAAD8/////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAAAAA8P////////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAAAAAPD/////////////////////////////////////////////////////////AAAAAAAAAAAAABAAAAAAAAAAAADA////////////////////////////////////////////////////////PwAAAAAAAAAAAFVVFQAAAAAAAAAAwP///////////////////////////////////////////////////////z8AAAAAAAAAAEBVVRUAAAAAAAAAAMD///////////////////////////////////////////////////////8/AAAAAAAAQABAVVUVAAAAAAAAAAAA////////////////////////////////////////////////////////DwAAAAAAAEAAQFVVFQAAAAAAAAAAAP///////////////////////////////////////////////////////w8AAAAAAABQAFBVVRUABAAAAAAAAAD///////////////////////////////////////////////////////8PAAAAAAAAUABQVVUVABQAAAAAAAAA////////////////////////////////////////////////////////AwAAAAAAAFQAUFVVVQAUAAAAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAABUAFBVVVUAVAAAAAAAAAD8//////////////////////////////////////////////////////8DAAAAAAAAVQBUVVVVAFQAAAAAAAAA/P//////////////////////////////////////////////////////AwAAAAAAAFUAVFVVVQBVAQAAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAEBVAFRVVVUAVQEAAAAAAAD8//////////////////////////////////////////////////////8AAAAAAABAVQFUVVVVAFUFAAAAAAAA/P//////////////////////////////////////////////////////AAAAAAAAUFUBVFVVVUBVBQAAAAAAAPD//////////////////////////////////////////////////////wAAAAAAEFBVAVRVVVVAVQUAAAAAAADw//////////////////////////////////////////////////////8AAAAAAABQVQVUVVUVUFUVEAAAAAAA8P//////////////////////////////////////////////////////AAAAAAAEVFUFVFVVFVBVFRAAAAAAAPD//////////////////////////////////////////////////////wAAAAAAFFRVFVRVVRVUVRVQAAAAAADw//////////////////////////////////////////////////////8AAAAAABVUVVVUVVUVVVVVUAAAAAAA8P//////////////////////////////////////////////////////AAAAAAAVVVVVVFVVVVVVVVQBAAAAAPD//////////////////////////////////////////////////////wAAAABAFVVVVVVVVVVVVVVUAQAAAADw//////////////////////////////////////////////////////8AAAAAQBVVVVVVVVVVVVVVVQUAAAAA8P//////////////////////////////////////////////////////AAAAAFBVVVVVVVVVVVVVVVUFAAAAAPD//////////////////////////////////////////////////////wAAAABQVVVVVVVVVVVVVVVVBQAAAAD8//////////////////////////////////////////////////////8AAAAAUFVVVVVVVVVVVVVVVRUAAAAA/P//////////////////////////////////////////////////////AAAAAFBVVVVVVVVVVVVVVVUVAAAAAPz//////////////////////////////////////////////////////1UFAABQVdX/VVVVVVVV/19VFQAAAFVVVf3/////////////////////////////////////////////////VVVVFQAAUFX//19VVVVV9f//VxUAAEBVVVX9/////////////////////////////////////////////////1VVVRUAAFD1//9fVVVVVfX//18VAABAVVVV//////////////////////////////////////////////////9XVVUVAABQ/f//f1VVVVX9////FQAAQFVV1f//////////////////////////////////////////////////X1VVFQAAUP///39VVVVV/f///xUAAEBVVdX//////////////////////////////////////////////////39VVRUAAFD9//9/VVVVVf3///8VAABAVVX1////////////////////////////////////////////////////VVUVAABQ/f//f1VVVVX9////BQAAQFVV/f///////////////////////////////////////////////////1dVFQAAUP3//39VVVVV/f//fwUAAEBVVf////////////////////////////////////////////////////9fVRUAAFD1//9/VVVVVf3//38FAABAVfX/////////////////////////////////////////////////////f1UVAABA9f//f1VVVVX1//9fBQAAQFX9//////////////////////////////////////////////////////9XFQAAQNX//19VVVVV9f//VwEAAEBV////////////////////////////////////////////////////////UxUAAEBV//9fVVVVVdX//1UBAABAFf///////////////////////////////////////////////////////wMVAAAAVf3/V1VVVVXV/39VAAAAQAH///////////////////////////////////////////////////////8DAAAAEFTV/1VVVVVVVf1VVRAAAAAA////////////////////////////////////////////////////////AwAAAFBVVVVVVVVVVVVVVVUVAAAAAP///////////////////////////////////////////////////////wMAAABQVVVVVVVVVVVVVVVVBQAAAAD///////////////////////////////////////////////////////8DAAAAQFVVVVVVVVVVVVVVVQUAAAAA////////////////////////////////////////////////////////AwAAAEBVVVVVVVVVVVVVVVUFAAAAAP///////////////////////////////////////////////////////wMAAAAAVVVVVVVVVVVVVVVVAQAAAAD///////////////////////////////////////////////////////8DAAAAAFVVVVVVVVVVVVVVVQEAAAAA/P//////////////////////////////////////////////////////AwAAAABUVVVVVVVVVVVVVVUAAAAAAPz//////////////////////////////////////////////////////wMAAAAAVFVVVVVVVVVVVVVVAAAAAAD8//////////////////////////////////////////////////////8DAAAAAFBVVVVVVVVVVVVVFQAAAAAA/P//////////////////////////////////////////////////////AwAAAABAVVVVVVVVVVVVVQUAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAFRVVVVVVVVVVVUAAAAAAAD8//////////////////////////////////////////////////////8DAAAAAABQVVVVVVVVVVUVAAAAAAAA/P//////////////////////////////////////////////////////AwAAAAAAAFVVVVVVVVVVAQAAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAABQVVVVVVVVFQAAAAAAAADw//////////////////////////////////////////////////////8DAAAAAAAAAFRVVVVVVQAAAAAAAAAA8P//////////////////////////////////////////////////////AwAAAAAAAAAAUFVVVQAAAAAAAAAAAPD//////////////////////////////////////////////////////wMAAAAAAAAAAFBVVRUAAAAAAAAAAADw//////////////////////////////////////////////////////8DAAAAAAAAAABQVVUVAAAAAAAAAAAA8P//////////////////////////////////////////////////////AwAAAAAAAAAAUFVVFQAAAAAAAAAAAPD//////////////////////////////////////////////////////wMAAAAAAAAAAFBVVRUAAAAAAAAAAADw//////////////////////////////////////////////////////8AAAAAAAAAAABQVVUVAAAAAAAAAAAAwP//////////////////////////////////////////////////////AAAAAAAAAAAAVFVVVQAAAAAAAAAAAMD//////////////////////////////////////////////////////wAAAAAAAAAAgFZVVVUKAAAAAAAAAADA//////////////////////////////////////////////////////8AAAAAAAAAAKBWVVVVKQAAAAAAAAAAwP//////////////////////////////////////////////////////AAAAAAAAAACoVlVVVakAAAAAAAAAAAD//////////////////////////////////////////////////////wAAAAAAAABAqlVVVVWqBQAAAAAAAAAA//////////////////////////////////////////////////////8AAAAAAAAAVapWVVVVqlYBAAAAAAAAAP//////////////////////////////////////////////////////AAAAAAAAVJWqVlVVVapaVQAAAAAAAAD//////////////////////////////////////////////////////wAAAAAAQFWlqlZVVZWqWlUFAAAAAAAA//////////////////////////////////////////////////////8AAAAAAFBVpapWVVWVqmpVFQAAAAAAAPz///////////////////////////////////////////////////8/AAAAAABUVamqVlVVpaqqVVUAAAAAAAD8////////////////////////////////////////////////////PwAAAAAAUFWpqlZVVaWqqlVVAAAAAAAA/P///////////////////////////////////////////////////z8AAAAAAFBVqqpaVVWpqqpWVQAAAAAAAPD///////////////////////////////////////////////////8/AAAAAABQVaqqWlVVqaqqVhUAAAAAAADw////////////////////////////////////////////////////PwAAAAAAUJWqqlpVVaqqqloVAAAAAAAA8P///////////////////////////////////////////////////z8AAAAAAECVqqpqVZWqqqpaFQQAAAAAAMD///////////////////////////////////////////////////8/AAAAAEBBpaqqalWVqqqqagUFAAAAAADA////////////////////////////////////////////////////DwAAAAAARaWqqqpVpaqqqmpFBQAAAAAAwP///////////////////////////////////////////////////w8AAAAAAFWlqqqqVamqqqpqVQUAAAAAAAD///////////////////////////////////////////////////8PAAAAAABVqaqqqlWpqqqqqlUBAAAAAAAA////////////////////////////////////////////////////DwAAAAAAVamqqqpWqqqqqqpVAQAAAAAAAPz//////////////////////////////////////////////////wMAAAAAAFWpqqqqlqqqqqqqVQEAAAAAAAD8//////////////////////////////////////////////////8DAAAAAABVqaqqqqqqqqqqqlUBAAAAAAAA8P//////////////////////////////////////////////////AwAAAAAAVKmqqqqqqqqqqqpVAQAAAAAAAPD//////////////////////////////////////////////////wMAAAAQAFSpqqqqqqqqqqqqVQAQAAAAAADA//////////////////////////////////////////////////8AAAAAUABUqaqqqqqqqqqqqlUAFAAAAAAAwP//////////////////////////////////////////////////AAAAAFABUKmqqqqqqqqqqqoVABUAAAAAAAD//////////////////////////////////////////////////wAAAABUBVCpqqqqqqqqqqqqFUAVAAAAAAAA//////////////////////////////////////////////////8AAAAAVBVQqaqqqqqqqqqqqgVQVQAAAAAAAPz///////////////////////////////////////////////8/AAAAAFRVQKWqqqqqqqqqqqoFVFUAAAAAAAD8////////////////////////////////////////////////PwAAAABVVUWlqqqqqqqqqqpqQVVVAAAAAAAA8P///////////////////////////////////////////////z8AAAAAVVVVpaqqqqqqqqqqalVVVQEAAAAAAPD///////////////////////////////////////////////8PAAAAAFVVVaWqqqqqqqqqqmpVVVUBAAAAAADA////////////////////////////////////////////////DwAAAEBVVVWlqqqqqqqqqqpqVVVVAQAAAAAAwP///////////////////////////////////////////////w8AAABAVVVVhaqqqqqqqqqqClVVVQUAAAAAAAD///////////////////////////////////////////////8DAAAAQFVVVaGqqqqqqqqqqgpVVVUFAAAAAAAA/P//////////////////////////////////////////////AwAAAFBVVVWhqqqqqqqqqqoKVFVVBQAAAAAAAPz//////////////////////////////////////////////wMAAABQVVVVoKqqqqqqqqqqClRVVQUAAAAAAADw//////////////////////////////////////////////8AAAAAUFVVVaCqqqqqqqqqqgpUVVUVAAAAAAAAwP//////////////////////////////////////////////AAAAAFRVVRWgqqqqqqqqqqoKUFVVFQAAAAAAAMD//////////////////////////////////////////////wAAAABUVVUVgKqqqqqqqqqqClBVVRUAAAAAAAAA/////////////////////////////////////////////z8AAAAAVFVVFYCqqqqqqqqqqgpQVVVVAAAAAAAAAP////////////////////////////////////////////8/AAAAAFVVVQWAqqqqqqqqqqoCQFVVVQAAAAAAAAD8////////////////////////////////////////////PwAAAABVVVUFgKqqqqqqqqqqAkBVVVUBAAAAAAAA8P///////////////////////////////////////////w8AAABAVVVVAaCqqqqqqqqqqgoAVVVVAQAAAAAAAPD///////////////////////////////////////////8PAAAAQFVVVQGgqqqqqqqqqqoKAFVVVQUAAAAAAADA////////////////////////////////////////////AwAAAFBVVVUBoKqqqqqqqqqqCgBVVVUFAAAAAAAAAP///////////////////////////////////////////wMAAABUVVVVAKCqqqqqqqqqqgoAVFVVFQAAAAAAAAD///////////////////////////////////////////8DAAAAVFVVVQCgqqqqqqqqqqoKAFRVVRUAAAAAAAAA/P//////////////////////////////////////////AAAAAFVVVRUAoKqqqqqqqqqqKgBQVVVVAAAAAAAAAPD//////////////////////////////////////////wAAAEBVVVUVAKiqqqqqqqqqqqoAUFVVVQEAAAAAAADA/////////////////////////////////////////z8AAABAVVVVFQCoqqqqqqqqqqqqAFBVVVUBAAAAAAAAwP////////////////////////////////////////8/AAAAUFVVVQUAqqqqqqqqqqqqqgJQVVVVBQAAAAAAAAD/////////////////////////////////////////PwAAAFBVVVUFAKqqqqqqqqqqqqoCQFVVVQUAAAAAAAAA/P///////////////////////////////////////w8AAABUVVVVBYCqqqqqqqqqqqqqCkBVVVUVAAAAAAAAAPz///////////////////////////////////////8PAAAAVVVVVQGAqqqqqqqqqqqqqipAVVVVFQAAAAAAAADw////////////////////////////////////////AwAAAFVVVVUBoKqqqqqqqqqqqqoqAFVVVVUAAAAAAAAAwP///////////////////////////////////////wMAAEBVVVVVAKCqqqqqqqqqqqqqqgBVVVVVAAAAAAAAAMD///////////////////////////////////////8DAABAVVVVVQCoqqqqqqqqqqqqqqoAVFVVVQEAAAAAAAAA////////////////////////////////////////AAAAUFVVVVUAqKqqqqqqqqqqqqqqAFRVVVUBAAAAAAAAAPz//////////////////////////////////////wAAAFBVVVUVAKqqqqqqqqqqqqqqqgBUVVVVBQAAAAAAAAD8//////////////////////////////////////8AAABUVVVVBQCqqqqqqqqqqqqqqqoAUFVVVQUAAAAAAAAA8P////////////////////////////////////8/AAAAVFVVVQWAqqqqqqqqqqqqqqqqAlBVVVUVAAAAAAAAAPD/////////////////////////////////////PwAwAFVVVVUBgKqqqqqqqqqqqqqqqgJAVVVVFQAAAAAAAADA/////////////////////////////////////w8AAABVVVVVAaCqqqqqqqqqqqqqqqoKAFVVVVUAAAAAAAAAAP////////////////////////////////////8PAAxAVVVVVQCgqqqqqqqqqqqqqqqqCgBVVVVVAAAAAAMAAAD/////////////////////////////////////DwAMQFVVVVUAqKqqqqqqqqqqqqqqqioAVFVVVQAAAAAMAAAA/P///////////////////////////////////wMAD1BVVVUVAKiqqqqqqqqqqqqqqqoqAFRVVVUBAAAAPAAAAPz///////////////////////////////////8DAA9QVVVVBQCoqqqqqqqqqqqqqqqqqgBQVVVVAQAAADwAAADw////////////////////////////////////A8ADUFVVVQUAqKqqqqqqqqqqqqqqqqoAQFVVVQUAAAD8AAAA8P///////////////////////////////////wPAA1RVVVUBAKiqqqqqqqqqqqqqqqqqAkBVVVUFAAAA8AMAAMD///////////////////////////////////8A8ANUVVVVAACqqqqqqqqqqqqqqqqqqgIAVVVVFQAAAPAPAADA////////////////////////////////////APADVVVVVQAAqqqqqqqqqqqqqqqqqqoKAFRVVRUAAADwDwAAAP///////////////////////////////////wDwA1VVVRUAgKqqqqqqqqqqqqqqqqqqCgBUVVUVAAAA8D8AAAD///////////////////////////////////8A/ENVVVUFAICqqqqqqqqqqqqqqqqqqioAUFVVVQAAAPD/AAAA/P////////////////////////////////8/APxDVVVVBQCgqqqqqqqqqqqqqqqqqqoqAEBVVVUAAADA/wMAAPz/////////////////////////////////PwD/U1VVVQEAoKqqqqqqqqqqqqqqqqqqqgBAVVVVAQAAwP8DAAD8/////////////////////////////////z8A/1dVVVUAAKiqqqqqVaqqqqqqqqqqqqoAAFVVVQUAAMD/DwAA8P////////////////////////////////8/AP9XVVUVAACoqqqqalWpqqqqqqqqqqqqAgBUVVUVAADA/w8AAPD/////////////////////////////////P8D/V1VVFQAAqKqqqlZVpaqqqqqqqqqqqgIAVFVVVQAAwP8/AADA/////////////////////////////////z/A/1dVVQUAAKqqqqpVVVWqqqqqqqqqqqoCAFBVVVUBAMD//wAAwP////////////////////////////////8/wP9XVVUFAACqqqpaVVVVqaqqqqqqqqqqCgBQVVVVAQDA//8AAMD/////////////////////////////////P8D/V1VVBQCAqqqqVVVVVZWqqqqqqqqqqgoAUFVVVQUAwP//AwAA/////////////////////////////////z/w/1dVVQUAgKqqalVVVVVVqaqqqqqqqqoqAFBVVVUVAMD//wMAAP////////////////////////////////8P8P9VVVUFAICqqlZVVVVVVZWqqqqqqqqqKgBQVVVVVQDA//8PAAD/////////////////////////////////P/D/VVVVBQCgqmpVVVVVVVVVpaqqqqqqqioAQFVVVVUBwP//DwAA/////////////////////////////////z/0f1VVVQEAoKpWVVVVVVVVVVWqqqqqqqqqAEBVVVVVBcD//z8AAPz///////////////////////////////8/9H9VVVUBAKCqVVVVVVVVVVVVlaqqqqqqqgBAVVVVVQXA//8/AAD8////////////////////////////////f/VfVVVVAQCoqlVVVVVVVVVVVVWVqqqqqqoAQFVVVVUVwP///wAA/P///////////////////////////////3/1X1VVVQAAqKpVVVVVVVVVVVVVVZWqqqqqAABVVVVVFcD///8AAPz///////////////////////////////9/9V9VVVUAAKiqVVVVVVVVVVVVVVVVVamqqgIAVVVVVVXA////AwD8////////////////////////////////f/VXVVUVAACqalVVVVVVVVVVVVVVVVVVqaoCAFRVVVVVwP///wMA8P/////////////////////////////////1V1VVFQAAqmpVVVVVVVVVVVVVVVVVVaWqAgBUVVVVVcH///8DAPD/////////////////////////////////9VdVVQUAAKpqVVVVVVVVVVVVVVVVVVWlqgIAUFVVVVXB////DwDw//////////////////////////////////VVVVUFAACqalVVVVVVVVVVVVVVVVVVpaoCAFBVVVVVxf///w8A8P/////////////////////////////////3VRVVAQAAqmpVVVVVVVVVVVVVVVVVVaWqAgBAFVVVVfX///8PAPD/////////////////////////////////11UVVQAAAKhaVVVVVVVVVVVVVVVVVVWlqgIAQFVUVVX1////PwDw/////////////////////////////////19VBVUAAACgWlVVVVVVVVVVVVVVVVVVpaoAAABVVFVV9f///z8A8P////////////////////////////////9/VQUVAAAAgFpVVVVVVVVVVVVVVVVVVaWqAAAAFFBVVfX///8/APD/////////////////////////////////f1UBBQAAAABaVVVVVVVVVVVVVVVVVVWlKgAAAABQVVX9////PwDw/////////////////////////////////39VAQAAAAAAWFVVVVVVVVVVVVVVVVVVlQoAAAAAUFVV/f////8A8P////////////////////////////////9/VQAAAAAAAFBVVVVVVVVVVVVVVVVVVZUCAAAAAEBVVfz/////APD/////////////////////////////////f1UAAAAAAABQVVVVVVVVVVVVVVVVVVWVAAAAAABAFVX//////wDw/////////////////////////////////38VAAAAAAAAVFVVVVVVVVVVVVVVVVVVFQAAAAAAABVU//////8A8P////////////////////////////////9/FQAAAAAAAFRVVVVVVVVVVVVVVVVVVRUAAAAAAAAUUP//////APz/////////////////////////////////fwUAAAAAAABUVVVVVVVVVVVVVVVVVVUVAAAAAAAAAAD//////wD8/////////////////////////////////38FAAAAwAAAVFVVVVVVVVVVVVVVVVVVFQAAAAAAAADA//////8A/P////////////////////////////////9/BQAAAMADAFRVVVVVVVVVVVVVVVVVVRUAAAAAAAAAwP//////APz/////////////////////////////////fwEAAADAAwBUVVVVVVVVVVVVVVVVVVUVAAAAAAAAAPD//////wD///////////////////////////////////8NAAAAwAMAVFVVVVVVVVVVVVVVVVVVFQAAAAAAAADw//////8A////////////////////////////////////Pw8AAMADAFRVVVVVVVVVVVVVVVVVVRUAAAAAAAAA8P//////AP////////////////////////////////////8PAADADwBUVVVVVVVVVVVVVVVVVVUVAAAAAAAAAPz//////8D/////////////////////////////////////DwAAwA8AVFVVVVVVVVVVVVVVVVVVFQAAAAAAwAD8///////A/////////////////////////////////////w8AAMAPAFRVVVVVVVVVVVVVVVVVVQUAAAAAAMAA//////8/8P////////////////////////////////////8/AADADwBUVVVVVVVVVVVVVVVVVVUFAAAAAADwAP//////P/D/////////////////////////////////////PwAA8D8AVFVVVVVVVVVVVVVVVVVVBQAAAAAA8AD//////z/8/////////////////////////////////////z8AAPA/AFRVVVVVVVVVVVVVVVVVVQUAAAAAAPzA//////8//P////////////////////////////////////8/AADw/wBUVVVVVVVVVVVVVVVVVVUFAAAAAAA/wP//////D////////////////////////////////////////wAA8P8AVFVVVVVVVVVVVVVVVVVVBQAAAAAAP/D//////8////////////////////////////////////////8AAPD/AFRVVVVVVVVVVVVVVVVVVQUAAAAAwD/w///////z////////////////////////////////////////AwDw/wNUVVVVVVVVVVVVVVVVVVUFAAAAAPA//P///////////////////////////////////////////////wMA8P8DVFVVVVVVVVVVVVVVVVVVBQAAAADwD/z///////////////////////////////////////////////8DAMD/D1RVVVVVVVVVVVVVVVVVVQEAAAAA/A//////////////////////////////////////////////////DwDA/z9VVVVVVVVVVVVVVVVVVVUBAAAAAP/D/////////////////////////////////////////////////z8AwP9/VVVVVVVVVVVVVVVVVVVVAQAAAMD/w/////////////////////////////////////////////////8/AMD//1VVVVVVVVVVVVVVVVVVVQEAAADw//D//////////////////////////////////////////////////wDA//9VVVVVVVVVVVVVVVVVVVUBAAAA/P/8//////////////////////////////////////////////////8AwP//V1VVVVVVVVVVVVVVVVVVAQAAAPw/////////////////////////////////////////////////////A8D//19VVVVVVVVVVVVVVVVVVQAAAAD//////////////////////////////////////////////////////w8A//9fVVVVVVVVVVVVVVVVVVUAAADA//////////////////////////////////////////////////////8/AP//X1VVVVVVVVVVVVVVVVVVAAAA8P///////////////////////////////////////////////////////wD//19VVVVVVVVVVVVVVVVVVQAAAPD///////////////////////////////////////////////////////8D/P9fVVVVVVVVVVVVVVVVVVUAAAD8////////////////////////////////////////////////////////D/D/f1VVVVVVVVVVVVVVVVVVAAAA///////////////////////////////////////////////////////////w/39VVVVVVVVVVVVVVVVVFQAAAP//////////////////////////////////////////////////////////z/9/VVVVVVVVVVVVVVVVVRUAAMD/////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVUVAADA/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVFQAAwP////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVRUAAPD/////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVUVAADw/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVFQAA8P//////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVQUAAPD//////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVUFADDw//////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVBQAw8P//////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVQUA/PD//////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVUFAPzw//////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVBQD88P//////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVRUA//P//////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVf/z//////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVdX/z///////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVX//////////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVV//////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVf//////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVX//////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVV//////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVf3/////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVX9/////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV9f//////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVX//////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVV////////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVX9//////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV9f//////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVf///////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVX///////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVV9f///////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVdX///////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV////////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVf///////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVV9f///////////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVfX///////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVf////////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVfX///////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVf////////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVf3///////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVX1/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVfX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVV/f////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVVVV/f////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVf3///////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVX1////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVVV1f///////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVX/////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVfX///////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVV1f///////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVX///////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////////19VVVVVVVX1VVVVVVVVVVVV//////////////////////////////////////////////////////////////9fVVVVVVVV1V9VVVVVVVVVVf//////////////////////////////////////////////////////////////X1VVVVVVVdX/VVVVVVVVVVX9/////////////////////////////////////////////////////////////19VVVVVVVVV/39VVVVVVVVV/f////////////////////////////////////////////////////////////9fVVVVVVVVVf//X1VVVf1VVf3/////////////////////////////////////////////////////////////f1VVVVVVVVX9/////////1/1/////////////////////////////////////////////////////////////39VVVVVVVVV/f//////////9f////////////////////////////////////////////////////////////9/VVVVVVVVVfX///////////f/////////////////////////////////////////////////////////////f1VVVVVVVVX1/////////////////////////////////////////////////////////////////////////39VVVVVVVVV9f////////////////////////////////////////////////////////////////////////9/VVVVVVVVVfX/////////////////////////////////////////////////////////////////////////f1VVVVVVVVXV/////////////////////////////////////////////////////////////////////////39VVVVVVVVV1f//////////////////////////////////////////////////////////////////////////VVVVVVVVVdX//////////////////////////////////////////////////////////////////////////1VVVVVVVVXV//////////////////////////////////////////////////////////////////////////9VVVVVVVVV1f//////////////////////////////////////////////////////////////////////////VVVVVVVVVdX//////////////////////////////////////////////////////////////////////////1VVVVVVVVXV//////////////////////////////////////////////////////////////////////////9XVVVVVVVVVf//////////////////////////////////////////////////////////////////////////V1VVVVVVVVX//////////////////////////////////////////////////////////////////////////1dVVVVVVVVV//////////////////////////////////////////////////////////////////////////9XVVVVVVVV1f//////////////////////////////////////////////////////////////////////////X1VVVVVVVdX//////////////////////////////////////////////////////////////////////////19VVVVVVVXV//////////////////////////////////////////////////////////////////////////9fVVVVVVVV1f//////////////////////////////////////////////////////////////////////////f1VVVVVVVdX//////////////////////////////////////////////////////////////////////////39VVVVVVVXV////////////////////////////////////////////////////////////////////////////VVVVVVVV1f///////////////////////////////////////////////////////////////////////////1VVVVVVVfX///////////////////////////////////////////////////////////////////////////9XVVVVVVX1////////////////////////////////////////////////////////////////////////////V1VVVVVV9f///////////////////////////////////////////////////////////////////////////19VVVVVVfX///////////////////////////////////////////////////////////////////////////9/VVVVVVX9////////////////////////////////////////////////////////////////////////////f1VVVVVV/f////////////////////////////////////////////////////////////////////////////9VVVVVVf3/////////////////////////////////////////////////////////////////////////////V1VVVVX9/////////////////////////////////////////////////////////////////////////////19VVVVV/f////////////////////////////////////////////////////////////////////////////9fVVVVVf3/////////////////////////////////////////////////////////////////////////////f1VVVVX9//////////////////////////////////////////////////////////////////////////////9VVVVV/f//////////////////////////////////////////////////////////////////////////////V1VVVf3//////////////////////////////////////////////////////////////////////////////19VVVX9////////////////////////////////////////////////////////////////////////////////VVVV/f///////////////////////////////////////////////////////////////////////////////1dVVf3///////////////////////////////////////////////////////////////////////////////9fVVX9////////////////////////////////////////////////////////////////////////////////f1VV9f////////////////////////////////////////////////////////////////////////////////9VVfX/////////////////////////////////////////////////////////////////////////////////X1X1/////////////////////////////////////////////////////////////////////////////////39V1f//////////////////////////////////////////////////////////////////////////////////V9X//////////////////////////////////////////////////////////////////////////////////39V////////////////////////////////////////////////////////////////////////////////////V/3//////////////////////////////////////////////////////////////////////////////////3/1////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
let _undineExactRegionBytes = null;
const _getUndineExactRegion = (nx, ny) => {
  if (!_undineExactRegionBytes) {
    const raw = atob(UNDINE_EXACT_REGION_2BIT);
    _undineExactRegionBytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  const [w, h] = UNDINE_EXACT_REGION_SIZE;
  const x = Math.min(w - 1, Math.max(0, Math.floor(nx * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor(ny * h)));
  const i = y * w + x;
  const region = (_undineExactRegionBytes[i >> 2] >> ((i & 3) * 2)) & 3;
  return region < 3 ? region : -1;
};
// 保存済みの正式RGBマスクは本体画像と同じ座標で作成されている。
// 本番、エディタの「合成」、「ゲームで試す」のすべてがこの対応表を通る。
const EXACT_DYE_MASKS = Object.freeze({ Mocchi:MOCCHI_DYE_MASK, Yaobikuni:YAOBIKUNI_DYE_MASK, Plant:PLANT_DYE_MASK, Eiki:EIKI_DYE_MASK, Pandora:PANDORA_DYE_MASK, KenshiMocchi:KENSHI_MOCCHI_DYE_MASK, Yggdrasil:YGGDRASIL_DYE_MASK, MelWhip:MEL_WHIP_DYE_MASK, Ghost:GHOST_DYE_MASK, Spooky:SPOOKY_DYE_MASK, Melody:MELODY_DYE_MASK, Kuromy:KUROMY_DYE_MASK, Illumine:ILLUMINE_DYE_MASK, Dreamy:DREAMY_DYE_MASK,
  // 2026-10-26 から、色相ルール・埋め込み部位マップで分けていた子も、境目を絵の線へ寄せ直した配信マスクで染める
  // (tools/image/refine-dye-mask.js。分け方は前と同じ)。配信マスクは下の色相ルール・埋め込み部位マップより優先される
  Undine:UNDINE_DYE_MASK, Tiger:TIGER_DYE_MASK, Suezo:SUEZO_DYE_MASK, Golem:GOLEM_DYE_MASK, Pixie:PIXIE_DYE_MASK,
  // キュービ・オリヒメ(2026-10-27・案の段階・5部位)
  Kyubi:KYUBI_DYE_MASK, Orihime:ORIHIME_DYE_MASK,
  ...(DYE_V2_ON ? DYE_V2_MASKS : {}) });
// 絵が2枚ある種族の、絵ごとのマスク(2026-12-19 フロリエル・公開の印の内側)。[絵, その絵のマスク] を並べ、'*' はほかの絵すべて。
// 絵はキャッシュキー(?v=)を除いて比べる。戦いの盤面・小さい枠の絵(monster-battle/・monster-thumbs/)は変身後の絵から作っているので、変身後のマスク('*')
// 書いていない種族は EXACT_DYE_MASKS(種族に1つ)
const EXACT_DYE_MASKS_BY_ART = Object.freeze({
  Pandora: Object.freeze([[PANDORA_ANGEL_IMG, DYE_V2_ON ? PANDORA_ANGEL_DYE_V2_MASK : PANDORA_ANGEL_DYE_MASK], [PANDORA_DEVIL_IMG, DYE_V2_ON ? PANDORA_DEVIL_DYE_V2_MASK : PANDORA_DEVIL_DYE_MASK], ['*', EXACT_DYE_MASKS.Pandora]]), // 技の中で分かれた2人
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: Object.freeze([[FLORIEL_BASE_IMG, FLORIEL_BASE_DYE_MASK], ['*', FLORIEL_DYE_MASK]]) } : {}),
});
const exactDyeMaskUrlFor = (baseId, imgUrl) => {
  const byArt = EXACT_DYE_MASKS_BY_ART[baseId];
  const plain = (u) => String(u || '').split('?')[0];
  const hit = byArt && byArt.find(([art]) => art === '*' || art === imgUrl || plain(art) === plain(imgUrl));
  return hit ? hit[1] : (EXACT_DYE_MASKS[baseId] || null);
};
const EXACT_DYE_MASK_PLACEMENT = Object.freeze({ scaleX: 1, scaleY: 1, x: 0, y: 0 });
// タッチ式マスクエディタの対象は ALL_PLAYER_MONSTERS から実行時に生成する。
// モンスター名・画像URLをDebug用に複製せず、新規ベースモンも自動的に候補へ加わる。
// パンドラは正式な5色マスクを使う。赤=①、緑=②、青=③、黄=④、マゼンタ=⑤。
MASU_COLOR_REGION_HUES.Pandora = [
  { hue:0, noAAGuard:true, noEdgeGuard:true },
  { hue:120, noAAGuard:true, noEdgeGuard:true },
  { hue:240, noAAGuard:true, noEdgeGuard:true },
  { hue:60, noAAGuard:true, noEdgeGuard:true },
  { hue:300, noAAGuard:true, noEdgeGuard:true },
];
// 染色の大型アップデート(印が入のときだけ): 部位の数を新しい表で上書きする
if (DYE_V2_ON) for (const [id, n] of Object.entries(DYE_V2_REGION_COUNT)) MASU_COLOR_REGION_HUES[id] = Array.from({ length: n }, (_, i) => ({ hue: i * 45, noAAGuard: true, noEdgeGuard: true }));
const makeDyeMaskEditorTargets = () => Object.values(ALL_PLAYER_MONSTERS).map(monster => ({
  id:String(monster.id).toLowerCase(), baseId:monster.id, name:monster.name, imageUrl:monster.imgUrl,
  maskUrl:exactDyeMaskUrlFor(monster.id, monster.imgUrl),
  hasMask:Array.isArray(MASU_COLOR_REGION_HUES[monster.id]) && MASU_COLOR_REGION_HUES[monster.id].length > 0,
}));
// Debug専用。画像全体の透明余白を除外し、実際に描かれた輪郭同士が重なる初期調整値を求める。
// 戻り値は256x384の調整プレビュー基準のpxと倍率で、本番補正やセーブデータには書き込まない。
const DYE_MASK_DEBUG_PREVIEW_SIZE = Object.freeze({ width:256, height:384 });
const _getImageAlphaBounds = (url) => new Promise((resolve, reject) => {
  const image = new window.Image();
  image.onload = () => {
    try {
      const width=image.naturalWidth||image.width, height=image.naturalHeight||image.height;
      const canvas=document.createElement('canvas'); canvas.width=width; canvas.height=height;
      const context=canvas.getContext('2d', { willReadFrequently:true });
      if(!context)throw new Error('Canvasを利用できません');
      context.drawImage(image,0,0,width,height);
      const pixels=context.getImageData(0,0,width,height).data;
      let left=width,top=height,right=-1,bottom=-1;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>0){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
      if(right<left||bottom<top)throw new Error('非透明部分がありません');
      resolve({left:left/width,top:top/height,right:(right+1)/width,bottom:(bottom+1)/height});
    }catch(error){reject(error);}
  };
  image.onerror=()=>reject(new Error('画像を読み込めません'));
  image.src=url;
});
const _calculateDyeMaskAutoFit = async (bodyUrl, maskUrl) => {
  const [body,mask]=await Promise.all([_getImageAlphaBounds(bodyUrl),_getImageAlphaBounds(maskUrl)]);
  const scaleX=(body.right-body.left)/(mask.right-mask.left), scaleY=(body.bottom-body.top)/(mask.bottom-mask.top);
  const bodyCenterX=(body.left+body.right)/2, bodyCenterY=(body.top+body.bottom)/2;
  const maskCenterX=(mask.left+mask.right)/2, maskCenterY=(mask.top+mask.bottom)/2;
  return {
    x:+((bodyCenterX-(.5+scaleX*(maskCenterX-.5)))*DYE_MASK_DEBUG_PREVIEW_SIZE.width).toFixed(2),
    y:+((bodyCenterY-(.5+scaleY*(maskCenterY-.5)))*DYE_MASK_DEBUG_PREVIEW_SIZE.height).toFixed(2),
    scaleX:+(scaleX*100).toFixed(2), scaleY:+(scaleY*100).toFixed(2),
  };
};
const _loadExactDyeMask = (url, width, height, placement = null) => new Promise((resolve) => {
  try {
    const image = new window.Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) { resolve(null); return; }
        context.imageSmoothingEnabled = false;
        const uniformScale = placement?.scalePercent ? placement.scalePercent / 100 : 1;
        const scaleX = placement?.scaleX || uniformScale, scaleY = placement?.scaleY || uniformScale;
        const drawWidth = width * scaleX, drawHeight = height * scaleY;
        const drawX = (width - drawWidth) / 2 + width * (placement?.x || 0) + (placement?.xPx || 0);
        const drawY = (height - drawHeight) / 2 + height * (placement?.y || 0) + (placement?.yPx || 0);
        context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
        resolve(context.getImageData(0, 0, width, height).data);
      } catch (_) { resolve(null); }
    };
    image.onerror = () => resolve(null);
    image.src = url;
  } catch (_) { resolve(null); }
});
const _exactDyeMaskRegion = (pixels, offset) => {
  if (!pixels || pixels[offset + 3] < 20) return -1;
  const r = pixels[offset], g = pixels[offset + 1], b = pixels[offset + 2];
  if (r > 200 && g < 80 && b < 80) return 0;
  if (g > 200 && r < 80 && b < 80) return 1;
  if (b > 200 && r < 80 && g < 80) return 2;
  if (r > 200 && g > 200 && b < 80) return 3;
  if (r > 200 && g < 80 && b > 200) return 4;
  // 6部位より多い子のマスク(2026-12-19 フロリエルの変身後): 水色=⑥ 橙=⑦。5部位の子のマスクには無い色
  if (g > 200 && b > 200 && r < 80) return 5;
  if (r > 200 && g >= 96 && g <= 160 && b < 80) return 6;
  if (b > 200 && g >= 96 && g <= 160 && r < 80) return 7; // 青緑より暗い青=⑧(2026-12-22 エイキの8部位)
  return -1;
};
// 部位マスクは1体ぶんで3枚のdataURLを持つので、際限なく溜めるとメモリを圧迫する
// (docs/refactor/TECH_DEBT_AUDIT.md TD-10)。染め上がりの側(_dyeRecolorCache)と同じく、
// 使った順に並べ替えて上限までで古いものから捨てる。
//
// 上限は「部位マスクを持つモンスター20体」に余裕を足した数。通常のプレイでは
// ここへ届かないので、これまでと同じく一度作ったマスクを使い回す(作り直しは起きない)。
// 効くのは、デバッグの染色マスクエディタで位置や倍率を動かしたときのように
// キーが操作のたびに増える場合で、そこだけが青天井にならなくなる。
const DYE_REGION_MASK_CACHE_MAX = 32;
const _dyeRegionMaskCache = new Map();
const _dyeRegionMaskCacheGet = (key) => {
  const hit = _dyeRegionMaskCache.get(key);
  if (hit) { _dyeRegionMaskCache.delete(key); _dyeRegionMaskCache.set(key, hit); } // 使ったものを末尾へ(=新しい側へ)
  return hit || null; // 無いときの返し方を _dyeRecolorCacheGet とそろえる
};
const _dyeRegionMaskCacheSet = (key, promise) => {
  _dyeRegionMaskCache.set(key, promise);
  while (_dyeRegionMaskCache.size > DYE_REGION_MASK_CACHE_MAX) _dyeRegionMaskCache.delete(_dyeRegionMaskCache.keys().next().value);
};
// タッチ式エディタから試す間だけ使うBlob URL。保存領域や正式な画像参照は変更しない。
const _temporaryDyeMasks = Object.create(null);
const getDyeRegionMasks = (baseId, imgUrl, debugPlacement = null) => {
  debugPlacement = debugPlacement || (_temporaryDyeMasks[baseId] ? { maskUrl:_temporaryDyeMasks[baseId] } : null);
  const hues = MASU_COLOR_REGION_HUES[baseId];
  if (!hues || hues.length === 0) return null;
  const cacheKey = baseId + '::' + imgUrl + (debugPlacement ? `::debug:${debugPlacement.maskUrl||''}:${debugPlacement.xPx}:${debugPlacement.yPx}:${debugPlacement.scaleX}:${debugPlacement.scaleY}` : '');
  const cachedMasks = _dyeRegionMaskCacheGet(cacheKey);
  if (cachedMasks) return cachedMasks;
  const promise = new Promise((resolve) => {
    try {
      const img = new window.Image();
      img.onload = async () => {
        try {
          const natW = img.naturalWidth || img.width, natH = img.naturalHeight || img.height;
          // 解析は元の解像度ではなく縮小した画像で行う。
          // マスクはCSSのmask-imageとして表示サイズへ引き伸ばして使うため、立ち絵の表示は
          // せいぜい250px程度。1000px超の元絵をそのまま1画素ずつ判定すると1体あたり
          // 数秒かかり(実測3〜7秒)、起動時の読み込みが毎回長くなっていた。
          // 判定は正規化座標で行っており、平滑化の半径も画像幅に比例させているため、
          // 縮小しても部位の分かれ方は変わらない。
          // 正式マスクがあるモンスターは、保存済みPNGの色を染色部位として使う。
          // マスクの透明／無彩色部分は対象外のままにし、色相推定による目や境界への誤染色を防ぐ。
          // 正式登録前のパンドラだけはDEBUG定義の保存済みマスクを直接選ぶ。
          // どの経路を通るかで解析サイズが変わるので、縮小率を決める前に確定させる。
          const exactMaskUrl = debugPlacement?.maskUrl || exactDyeMaskUrlFor(baseId, imgUrl);
          // 正式マスクは平滑化も色相の境界除外も通らない(「マスクの色を読むだけ」)ため、
          // 解析サイズを上げても重くならない。境目のズレを減らすためこちらだけ高解像度にする
          const weightedExact = !!(exactMaskUrl && !debugPlacement && MASK_EXACT_WEIGHTED_IDS[baseId] && Math.max(natW, natH) <= MASK_EXACT_WEIGHTED_MAX_SIZE);
          const analysisMax = exactMaskUrl ? (weightedExact ? MASK_EXACT_WEIGHTED_MAX_SIZE : ((DYE_V2_ON && DYE_V2_MASK_SIZE_OF[baseId]) || MASK_EXACT_ANALYSIS_MAX_SIZE)) : MASK_ANALYSIS_MAX_SIZE;
          const scale = Math.min(1, analysisMax / Math.max(natW, natH));
          const w = Math.max(1, Math.round(natW * scale)), h = Math.max(1, Math.round(natH * scale));
          const regionDefs = _resolveRegionDefsForSize(baseId, hues, natW);
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = w; srcCanvas.height = h;
          const srcCtx = srcCanvas.getContext('2d');
          if (!srcCtx) { resolve(null); return; }
          let src = null;
          const readSrc = () => {
            srcCanvas.width = w; srcCanvas.height = h; // 大きさを入れ直すと、下書きも設定もまっさらになる
            srcCtx.imageSmoothingEnabled = true;
            srcCtx.imageSmoothingQuality = 'high';
            srcCtx.drawImage(img, 0, 0, w, h);
            src = srcCtx.getImageData(0, 0, w, h).data;
          };
          readSrc();
          if (DYE_V2_ON && exactMaskUrl && !debugPlacement && DYE_V2_SMOOTH_IDS[baseId]) {
            // 使える端末では裏の作業で作る(画面が止まらない・2026-12-25)。待つ間は、透明度だけ残して画素と下書きを手放す。作れなかった時だけ、下の今までのやり方で作る
            const ink = _inkOf(src); _letGoPixels(src); src = null; srcCanvas.width = srcCanvas.height = 1;
            const viaWorker = await _smoothMasksInWorker(exactMaskUrl, w, h, regionDefs.length, ink, DYE_V2_FALLBACK[baseId]);
            if (viaWorker) { resolve(viaWorker); return; }
            srcCanvas.width = w; srcCanvas.height = h;
            const urls = [], id = srcCtx.createImageData(w, h);
            const ok = await _smoothExactMaskAlphas(exactMaskUrl, w, h, regionDefs.length, ink, (k, alpha) => {
              for (let i = 0; i < alpha.length; i++) id.data[i * 4 + 3] = alpha[i];
              srcCtx.putImageData(id, 0, 0);
              urls[k] = srcCanvas.toDataURL();
            }, DYE_V2_FALLBACK[baseId]);
            if (ok && urls.length === regionDefs.length) { if (_dyeCrowded()) { srcCanvas.width = srcCanvas.height = 1; img.onload = img.onerror = null; img.src = ''; } /* 描き終えた下書きと、ここで読んだ元の絵を手放す(画面に出ている <img> とは別の物) */ resolve(urls); return; }
            readSrc();
          }
          const exactMask = exactMaskUrl
            ? await _loadExactDyeMask(exactMaskUrl, w, h, debugPlacement || EXACT_DYE_MASK_PLACEMENT)
            : null;
          const aaAlphaThreshold = baseId === 'Mocchi' ? 96 : 200;
          const maskCanvases = regionDefs.map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
          const maskCtxs = maskCanvases.map(c => c.getContext('2d'));
          if (maskCtxs.some(c => !c)) { resolve(null); return; }
          const maskDatas = maskCtxs.map(ctx => ctx.createImageData(w, h));
          // 境目の配分を α に書いたマスク(MASK_EXACT_WEIGHTED_IDS)は、部位の割合をそのまま書き出す(平滑化などは通らない)
          if (weightedExact && exactMask && w === natW && h === natH) {
            for (let i = 0; i < w*h; i++) {
              const o = i*4;
              for (const [k, f] of _weightedExactMaskShares(exactMask, o, regionDefs.length)) {
                const d = maskDatas[k].data;
                d[o+3] = Math.min(255, d[o+3] + Math.round(src[o+3] * f));
              }
            }
            resolve(maskCtxs.map((ctx, idx) => { ctx.putImageData(maskDatas[idx], 0, 0); return maskCanvases[idx].toDataURL(); }));
            return;
          }
          // 塗り分けの境目(色が隣接するピクセルとの間でにじむ部分)も誤判定しやすいため、
          // 先に全ピクセルの色相を計算しておき、隣接ピクセルと色相が大きく違う場所も除外する。
          // 正式マスクのときは下の色相判定を丸ごと通らないので、この表も作らない
          // (高解像度で解析するぶん、作ると無駄に時間だけかかる)
          const hueMap = new Float32Array(w*h).fill(NaN);
          if (!exactMask) for (let i = 0; i < w*h; i++) {
            const o = i*4;
            if (src[o+3] < 20) continue;
            hueMap[i] = _rgbToHsv(src[o], src[o+1], src[o+2])[0];
          }
          const hueAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? NaN : hueMap[y*w+x];
          // 1パス目: 画素ごとに所属部位を判定してグリッド化する(-1=無染色のまま)
          const grid = new Int8Array(w*h).fill(-1);
          for (let i = 0; i < w*h; i++) {
            const o = i*4;
            const r = src[o], g = src[o+1], b = src[o+2], a = src[o+3];
            if (a < 20) continue;
            const x = i % w, y = (i / w) | 0;
            const [hh, ss, vv] = _rgbToHsv(r, g, b);
            // 背景の飾りなど、そもそも染色対象にしない画素はここで除外する
            if (!exactMask && _isExcludedDyePixel(baseId, hh, ss, vv, x / w, y / h)) continue;
            // 保存済みの正解見本がある2体は、その輪郭座標を色相推定より優先する。
            const region = exactMask
              ? (() => { const reg = _exactDyeMaskRegion(exactMask, o); return reg < regionDefs.length ? reg : -1; })()
              : baseId === 'Pandora'
                ? _getPandoraExactRegion((x + 0.5) / w, (y + 0.5) / h)
                : baseId === 'Mia'
                  ? _getMiaExactRegion((x + 0.5) / w, (y + 0.5) / h)
                : baseId === 'Undine'
                  ? _getUndineExactRegion((x + 0.5) / w, (y + 0.5) / h)
                  : _classifyDyePixel(hh, ss, vv, x / w, y / h, regionDefs);
            if (region < 0) continue;
            const def = regionDefs[region];
            // 輪郭線のうち実際に半透明でにじんでいる1px(自分自身の不透明度が低いピクセル)は
            // 色が正確でなく誤判定しやすいため、染色対象から除外し常に元の絵のまま残す。
            // 以前は「隣が透明に近いか」で判定していたため、体の輪郭を縁取る不透明な線画
            // (太さがあり色も正確)まで巻き込んで無染色のまま残ってしまい、染色後にモンスター
            // 元々の縁取り色だけが浮いて見える不具合があった。自分自身の不透明度で判定する
            // ことで、本当ににじんでいる最外周のみを除外し、輪郭線本体は正しく染色されるようにする。
            // ただし尻尾の先や小さな翼のように1〜2px幅しかない細い付属物は、全域が薄い不透明度に
            // なって丸ごと消えてしまうため、部位定義でnoAAGuard:trueを指定すればこの除外もスキップできる
            // (posBboxで位置を絞っているぶん、色のにじみを気にする理由がそもそも無い部位向け)
            const skipAAGuard = !!(def && typeof def === 'object' && def.noAAGuard);
            if (!exactMask && !skipAAGuard && a < aaAlphaThreshold) continue;
            // 塗り分けの境目(色が隣接するピクセルとの間でにじむ部分)も誤判定しやすいため、
            // 隣接ピクセルと色相が大きく違う場所は既定で除外する。ただし目のように細い部位は
            // 全域が境目になってしまい丸ごと消えるため、部位定義でnoEdgeGuard:trueを指定すれば
            // この除外をスキップできる。band/posBboxは色を見ずに位置だけで判定する部位なので、
            // 石材のようなノイズ質感がある絵だと隣接色相差の誤爆でごま塩状に穴が空きやすい。
            // 位置だけで確定している以上そもそも色境界を気にする必要がないため、既定で除外をスキップする。
            // 白バケツ(white:true)判定はそもそも彩度・明度だけで確定しており色相を見ていないため、
            // 白に近いピクセル同士でもRGBのわずかなノイズで色相が大きく暴れる(例:彩度0.13の
            // ほぼ白いピクセルが隣接ピクセルと色相が100°以上ズレる)性質があり、この色相差ベースの
            // 境界除外をそのまま当てはめると白い毛並みのテクスチャ線が無差別にごま塩状に無染色化されて
            // しまう(イブリースの羊毛でガビガビに見えていた主因)。白バケツ判定は自己のS/Vで既に
            // 確定しているため、こちらも既定で除外をスキップする
            const wantsEdgeGuard = !(def && typeof def === 'object' && (def.noEdgeGuard || def.posBbox || def.band || def.white));
            if (!exactMask && wantsEdgeGuard && ss >= 0.1 && vv >= 0.12) {
              let isColorEdge = false;
              for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
                const nh = hueAt(nx, ny);
                if (!Number.isNaN(nh) && _hueDist(hh, nh) > 35) { isColorEdge = true; break; }
              }
              if (isColorEdge) continue;
            }
            grid[i] = region;
          }
          // 2パス目: 毛並みなど細かい濃淡で判定がごま塩状に入れ替わる箇所を、
          // 周囲の多数決で均して滑らかな塊にする(境界のジグザグ自体は保つ)。
          // 強さ(半径・回数)はモンスターごとにMASU_COLOR_SMOOTHで調整
          const { radius, iterations } = _getSmoothParams(baseId, w);
          let smoothed = grid;
          // 正式RGBマスクはエディタで確定した境界そのものが正本なので、自動平滑化しない。
          for (let iter = 0; !exactMask && iter < iterations; iter++) {
            const next = new Int8Array(smoothed);
            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                const i = y*w + x;
                if (smoothed[i] < 0) continue;
                const counts = {};
                for (let dy = -radius; dy <= radius; dy++) {
                  for (let dx = -radius; dx <= radius; dx++) {
                    const nx = x+dx, ny = y+dy;
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    const nv = smoothed[ny*w+nx];
                    if (nv < 0) continue;
                    counts[nv] = (counts[nv] || 0) + 1;
                  }
                }
                let bestK = smoothed[i], bestC = -1;
                for (const k in counts) { if (counts[k] > bestC) { bestC = counts[k]; bestK = +k; } }
                next[i] = bestK;
              }
            }
            smoothed = next;
          }
          // 目のように面積が小さい部位(noEdgeGuardまたはposBboxで指定)は、周囲を広い部位(体など)に
          // 囲まれているため多数決の平滑化で塗り潰されて消えてしまうことがある。
          // そのため元の判定(1パス目の結果)を平滑化後に上書き復元し、確実に残す
          for (let i = 0; i < w*h; i++) {
            const orig = grid[i];
            if (orig < 0) continue;
            const def = regionDefs[orig];
            if (def && typeof def === 'object' && (def.noEdgeGuard || def.posBbox)) smoothed[i] = orig;
          }
          // 元絵が解析サイズより大幅に大きいモンスターは、マスクだけ高解像度で書き出す
          // 正式RGBマスクには自動生成マスク用の輪郭拡張も適用しない（透明領域を染めないため）。
          const hiRes = !exactMask && MASK_HIRES_BASE_IDS[baseId] ? _buildHiResMaskUrls(smoothed, regionDefs, src, w, h, natW, natH) : null;
          if (hiRes) { resolve(hiRes); return; }
          for (let i = 0; i < w*h; i++) {
            const best = smoothed[i];
            if (best < 0) continue;
            maskDatas[best].data[i*4+3] = src[i*4+3]; // マスクはアルファのみ使う(CSS maskとして重ねる)
          }
          const urls = maskCtxs.map((ctx, idx) => { ctx.putImageData(maskDatas[idx], 0, 0); return maskCanvases[idx].toDataURL(); });
          resolve(urls);
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = imgUrl;
    } catch (e) { resolve(null); }
  });
  _dyeRegionMaskCacheSet(cacheKey, promise);
  return promise;
};
// 部位ごとの染まり方の調整。書かなければ「選んだ色の彩度でそのまま塗る」(既定)。
//   gloss … 元のイラストの彩度に比例させるときの基準彩度。
//           true なら画像全体の最大彩度、数値ならその値を基準にする。
//           光沢のあるグラデーション塗り(彩度の低いハイライト〜彩度の高い陰の帯で立体感を
//           出している絵)を、彩度を一律に固定して塗り潰してしまわないための設定。
//           淡い絵は最大彩度が一部の濃い箇所(モッチーなら口ばし)に引っぱられて全体が
//           白っぽくなるため、体の彩度に合わせた基準を数値で直接指定する。
//   sat   … 選んだ色の彩度に掛ける倍率。1未満にすると淡く仕上がる。
//           絵によっては同じ色でも色が乗りすぎて重く見えるので、その調整に使う。
// 値はモンスターごとに1つ書けば全部位に、配列で書けば部位ごとに効く(並びは MASU_COLOR_REGION_HUES と同じ)。
//
// 部位ごとに書き分けられるようにしているのは、白い部分にまったく色が入らなくなるため。
// 元の彩度に比例させる塗りは「元が白い＝染めても白い」になるので、白を基準色にした部位
// (アークの染色②は元の彩度が0.008しかない)は明度しか変わらず、暗い色を選んだときだけ
// 変化して見える＝「黒しか入らない」状態になっていた。白い部位は比例させず狙った彩度で塗る。
const MASU_COLOR_REGION_DYE = {
  // フロリエル: ①〜③(髪・翼・耳 / 毛・耳・翼)は淡い色なので、元の彩度に合わせたつやで階調を残す。④⑤は白と濃い色が混ざるのでつや無し
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: [{ gloss: 0.3 }, { gloss: 0.3 }, { gloss: 0.3 }, {}, {}, {}, {}] } : {}),
  // アークは3部位とも色が乗りすぎて重く見えたため、sat で全体を控えめにしている。
  // とくに染色①は面積がいちばん広く、少し色が乗るだけで重く見えるので大きく下げてある
  // (染め上がりの彩度で 0.75 → 0.48 → 0.25 と二段階で薄くした)。
  // 染色②は白い部分なので比例させず(gloss なし)、そのぶん sat を強めに下げる。
  Ark: [{ gloss: 1.0, sat: 0.45 }, { sat: 0.72 }, { gloss: 0.45, sat: 0.85 }],
  Tiger: { gloss: true },
  Mocchi: { gloss: 0.22 },
  // 近日公開予定の2体(2026-09-28・ユーザー指示「染色はこのゲームの重要な部分だから本気で仕上げて」)。
  // gloss の値は、その部位の元の絵の彩度の中央値〜上のほう(濃い所)に合わせた。濃い所は選んだ色になり、
  // 髪のハイライト・カエルのツヤ・淡い緑のドレスのように元が淡い所は淡いまま残るので、立体感が消えない
  // (gloss なしだと、青や紫に染めたとき髪がべったり1色になっていた)。
  // メルホイップ(5部位): ①イチゴと②服・傘は元が濃い(中央値0.90/0.88)。⑤髪は白いつやが多い(中央値0.38)ので
  // 0.7 にして、つやを残す。③フリル・白い線と④ケーキは元がほぼ白で、比例させると色が乗らないので gloss を付けない
  Yggdrasil: [{ gloss: 0.9 }, { gloss: 0.93 }, { gloss: 0.72 }],
  MelWhip: [{ gloss: 0.9 }, { gloss: 0.9 }, {}, {}, { gloss: 0.7 }],
  // ゴースト: ①帽子は暗い紺(彩度の中央値0.35・上のほう0.42)、③リボンは濃い赤(0.89)。
  // ②体はほぼ白に近いクリーム(0.20)で、比例させると色が乗らないので gloss を付けない
  Ghost: [{ gloss: 0.42 }, {}, { gloss: 0.9 }],
  // スプーキー: ①帽子・服(彩度の中央値0.92)と③かぼちゃの顔(0.78)は濃い。②手・しっぽはほぼ白(0.17)なので付けない。
  // ④リボンと胸元の飾りは淡いクリーム(0.36・上のほう0.51)なので、上のほうに合わせて淡い所を淡いまま残す。
  // ⑤しっぽの先の枝は茶色の木(0.60)
  Spooky: [{ gloss: 0.92 }, {}, { gloss: 0.78 }, { gloss: 0.51 }, { gloss: 0.6 }],
  // メロディー: ①淡いピンク(彩度の中央値0.23・上のほう0.33)、②頭巾(0.46/0.49)、④象の青(0.37/0.46)、⑤耳の黄(0.42)は
  // 上のほうに合わせて淡い所を淡いまま残す。③白い所はほぼ白(0.06)なので gloss を付けない
  Melody: [{ gloss: 0.33 }, { gloss: 0.49 }, {}, { gloss: 0.46 }, { gloss: 0.42 }],
  // クロミー: ①傘のピンク(彩度の中央値0.37・上のほう0.56)と⑤生き物の紫(0.36/0.40)は上のほうに合わせる。
  // ②フリルは白いひだとクリーム色の影が混ざっていて、gloss を付けると白いひだに色が乗らず白い筋が残ったので付けない。
  // ③黒い帽子(0.15)と④白い所(0.04)も元の彩度がほぼ無いので付けない
  Kuromy: [{ gloss: 0.56 }, {}, {}, {}, { gloss: 0.4 }],
  // イルミネ(2026-10-22・案の段階): 5部位とも元の彩度が高い(上のほう ①0.73 ②0.74 ③0.71 ④0.59 ⑤0.56)ので、上のほうに合わせて
  // 光る髪のつやと体の陰影を残す
  Illumine: [{ gloss: 0.73 }, { gloss: 0.74 }, { gloss: 0.71 }, { gloss: 0.59 }, { gloss: 0.56 }],
  // ドリーミィ(2026-10-22・案の段階): ①体の毛(0.17/0.31)はクリーム色の陰影を残すため上のほうに合わせる。
  // ②雲(0.15/0.22)は上のほうに合わせる。付けないと雲の縞(桃・水色・黄)が消えて1色ののっぺりした塗りになった
  // (配色の見本で確かめた。白い所は淡く残るが、雲のもこもこの形が見えるほうを選んだ)。
  // ③帽子は付けない。付けると白いてっぺんが灰色に濁って、染めると帽子が透けて見えた(2026-10-22 社長「直す」。元の絵は不透明)
  // ④玉(0.58/0.71)と⑤ピンクの飾り(0.48/0.55)は上のほうに合わせて玉のつやを残す
  Dreamy: [{ gloss: 0.15 }, { gloss: 0.22 }, {}, { gloss: 0.71 }, { gloss: 0.55 }],
  // キュービ(2026-10-27・案の段階): ①髪(彩度の中央値0.32・上のほう0.39)・②しっぽと耳(0.14/0.53。橙とクリームの毛)・④胸の紫・下駄・房(0.57/0.79)・
  // ⑤手袋と脚の茶(0.52/0.53)は上のほうに合わせて陰影を残す。③服の白(0.15)は付けない
  Kyubi: [{ gloss: 0.39 }, { gloss: 0.53 }, {}, { gloss: 0.79 }, { gloss: 0.53 }],
  // オリヒメ(2026-10-27・案の段階): ①髪(0.43/0.51)・③着物(0.26/0.44)・④羽織(0.49/0.55)・⑤手袋と靴下(0.44/0.49)は上のほう。
  // ②しっぽと羽衣は淡い(0.18/0.25)が、ドリーミィの雲と同じく付けないと桃・水色・黄の縞が消えて1色になるので上のほうに合わせる
  Orihime: [{ gloss: 0.51 }, { gloss: 0.25 }, { gloss: 0.44 }, { gloss: 0.55 }, { gloss: 0.49 }],
};
if (DYE_V2_ON) { Object.assign(MASU_COLOR_REGION_DYE, DYE_V2_REGION_DYE); MASU_COLOR_TARGET.black = DYE_V2_BLACK; }
const _NO_REGION_DYE = { gloss: false, sat: 1 };
// 指定した部位に効く染め方の設定を返す(配列でなければ全部位に同じ設定が効く)
const _regionDyeSettingFor = (baseId, regionIdx) => {
  const v = MASU_COLOR_REGION_DYE[baseId];
  if (!v) return _NO_REGION_DYE;
  const one = Array.isArray(v) ? v[regionIdx || 0] : v;
  if (!one) return _NO_REGION_DYE;
  return { gloss: one.gloss || false, sat: Number.isFinite(one.sat) ? one.sat : 1, shade: one.shade || null, floor: DYE_V2_ON ? (one.floor || DYE_V2_GLOSS_FLOOR) : 0 };
};
// ImageDataのピクセル配列(RGBA)を、指定した染色色idの狙った色相・彩度に置き換える(明度は元の陰影を保つ)
const _recolorImageData = (data, colorId, baseId, regionIdx) => {
  const t = _resolveColorTarget(colorId);
  if (!t) return;
  const { gloss, sat, shade, floor } = _regionDyeSettingFor(baseId, regionIdx);
  _recolorPixels(data, t, gloss, sat, shade, floor);
};
// 画素の置き換えの本体。色の決め方(t・gloss・sat)は呼ぶ側で決めて渡す。
// _rgbToHsv / _hsvToRgb 以外を使わないので、そのまま裏の作業(Worker)へ写して動かせる(_dyeRecolorWorker)
const _recolorPixels = (data, t, gloss, sat, shade, floor) => {
  const targetS = Math.max(0, Math.min(1, t.s * sat));
  let satRef = 1;
  if (typeof gloss === 'number') {
    satRef = Math.max(0.05, gloss);
  } else if (gloss) {
    // 光沢グラデーションを保つ部位は、画像全体の最大彩度を基準に各ピクセルの彩度を正規化する
    // (元絵の彩度が高い部分ほど狙った彩度に近づき、低いハイライト部分はより白っぽく残る)
    let maxS = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i+3] < 10) continue;
      const s = _rgbToHsv(data[i], data[i+1], data[i+2])[1];
      if (s > maxS) maxS = s;
    }
    satRef = Math.max(maxS, 0.3);
  }
  for (let i = 0; i < data.length; i += 4) {
    if (data[i+3] < 10) continue;
    const [, ss, vv] = _rgbToHsv(data[i], data[i+1], data[i+2]);
    const dim = !shade ? 1 : Math.max(shade.min, 1 - shade.k * (shade.luma
      ? Math.max(0, 1 - (data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114) / 255 / shade.luma)
      : Math.max(0, ss - shade.from)));
    const newV = t.vMin + (t.vMax - t.vMin) * vv * dim;
    const newS = gloss ? targetS * Math.max(floor || 0, Math.min(1, ss / satRef)) : targetS; // floor = つやの所の下限(DYE_V2_GLOSS_FLOOR。印が切のあいだは0)
    const [r, g, b] = _hsvToRgb(t.h, newS, newV);
    data[i] = r; data[i+1] = g; data[i+2] = b;
  }
};
// imgUrlの画像全体を指定色に染め直した画像をCanvasで生成し、dataURLで返す(色ごとにキャッシュ)
// 染め直した絵(dataURL を返す Promise)の控え。1枚が数百KBになるので、無制限に持つと染色した
// マスモンを多く持つ人が一覧やランキングを行き来するうちに端末のメモリを食い続け、iPhone Safari で
// タブが読み込み直される原因になる(docs/refactor/TECH_DEBT_AUDIT.md TD-10)。件数で上限を決め、
// いちばん長く使っていないものから捨てる。捨てても表示中の <img> は受け取った dataURL を
// そのまま持っているので絵は消えず、次に要ったときに作り直すだけ。
const DYE_RECOLOR_CACHE_MAX = 96;
const _dyeRecolorCache = new Map();
const _dyeRecolorCacheGet = (key) => {
  const hit = _dyeRecolorCache.get(key);
  if (hit) { _dyeRecolorCache.delete(key); _dyeRecolorCache.set(key, hit); } // 使ったものを末尾へ(=新しい側へ)
  return hit || null;
};
const _dyeRecolorCacheSet = (key, promise) => {
  _dyeRecolorCache.set(key, promise);
  while (_dyeRecolorCache.size > DYE_RECOLOR_CACHE_MAX) {
    const oldKey = _dyeRecolorCache.keys().next().value;
    const old = _dyeRecolorCache.get(oldKey);
    _dyeRecolorCache.delete(oldKey);
    _dyeBlobEvict(old);
  }
};
// 裏の作業で作った絵は blob: のURLで渡す(dataURL だと、絵を貼るたびに長い文字列の読み解きで画面が止まった。
// 40体で1回目0.6秒・2回目1.2秒)。blob: のURLは自分で片づけないと端末のメモリに残り続けるので、
// 控えから捨てられ、しかもどの絵も使っていない(数が0)ときだけ片づける。表示中の絵は片づけない。
// 使う側(DyedMonsterImage・bakeDyedMonsterCanvas)は、受け取ったらすぐ _dyeBlobRetain、要らなくなったら _dyeBlobRelease
const _dyeBlobRefs = new Map();
const _dyeBlobEvicted = new Set();
const _isDyeBlobUrl = (url) => typeof url === 'string' && url.startsWith('blob:');
const _dyeBlobRevokeIfUnused = (url) => {
  if (!_dyeBlobEvicted.has(url) || _dyeBlobRefs.get(url)) return;
  _dyeBlobEvicted.delete(url);
  try { window.URL.revokeObjectURL(url); } catch (_) { /* 片づけられなくても表示には関係しない */ }
};
const _dyeBlobRetain = (url) => { if (_isDyeBlobUrl(url)) _dyeBlobRefs.set(url, (_dyeBlobRefs.get(url) || 0) + 1); };
const _dyeBlobRelease = (url) => {
  if (!_isDyeBlobUrl(url)) return;
  const n = (_dyeBlobRefs.get(url) || 0) - 1;
  if (n > 0) { _dyeBlobRefs.set(url, n); return; }
  _dyeBlobRefs.delete(url);
  _dyeBlobRevokeIfUnused(url);
};
const _dyeBlobEvict = (promise) => {
  Promise.resolve(promise).then((url) => {
    if (!_isDyeBlobUrl(url)) return;
    _dyeBlobEvicted.add(url);
    // 受け取った直後の使う側が数を足し終えてから確かめる(Promise の続きは setTimeout より先に走る)
    setTimeout(() => _dyeBlobRevokeIfUnused(url), 0);
  }, () => {});
};
// 染め直しを裏の作業(Worker)で行う(2026-10-09・ユーザー報告「ゲームを始めてマスモン一覧を押すと少し固まる」)。
// 起動して初めてマスモン一覧を開くと、染色した子の数×部位の数だけ、1024px前後の絵を1画素ずつ染め直して
// PNGへ書き出す処理が画面と同じ所で走り、40体(半分が染色)で3秒以上止まっていた(染色なしなら0.2秒)。
// 作る絵は同じ(同じ大きさ・同じ計算・同じPNG。渡し方だけ blob: のURL。片づけ方は _dyeBlobRefs)。OffscreenCanvas が無い端末や、途中で失敗したときは
// null を返し、呼ぶ側が今までどおり画面側で作る
let _dyeRecolorWorker = null;
// 画面に並んでいる、染めた子の絵の数(DyedMonsterImage が出入りで数える)。多い時だけ、染色の作り方を静かな形へ替える(2026-12-25)
//   静かな形 = 部位の絵は画面側で作る・裏の作業は1つ・重ねる絵は <img> で読み、1体ずつ順番に焼く。絵の見た目は同じ(目で分からない差だけ)
//   速い形のままだと、染めた子が多い一覧を下へ送る時に、ブラウザの中で返事待ちのまま画面が答えなくなる事があった
//   (検査機で、染めた75体を含む150体の一覧が52回中4〜8回・静かな形は0回)。数字と道具: docs/progress/dye-freeze-20261225/README.md
const DYE_CROWD = 10;
let _dyedShown = 0;
// 効かせるのは、固まりを確かめた Chromium 系(Android の Chrome など)だけ。iPhone の系統(WebKit)は確かめていないので、速い形のまま(窓口 2026-12-25)
//   見分けは、Chromium だけが持つ navigator.userAgentData の名乗りの1つだけ。iPhone の Chrome は WebKit なので持っていない。無い・読めない時は速い形
const _dyeIsChromium = (nav) => { try { return nav.userAgentData.brands.some((b) => b.brand === 'Chromium'); } catch (_) { return false; } };
const DYE_CHROMIUM = typeof window !== 'undefined' && _dyeIsChromium(window.navigator);
const _dyeCrowded = () => DYE_CHROMIUM && _dyedShown > DYE_CROWD;
// 部位の多い子を待たせないように、速い形では裏の作業を2つにして、交互に頼む(1つめが動く端末で、頭が4つ以上あるときだけ)
let _dyeRecolorWorker2 = null;
let _dyeRecolorWorkerBroken = false;
let _dyeRecolorSeq = 0;
const _dyeRecolorWaiting = new Map();
const _dyeRecolorWorkerGet = () => {
  const second = !_dyeCrowded() && DYE_V2_ON && _dyeRecolorSeq % 2 === 1 && !!_dyeRecolorWorker && !_dyeRecolorWorkerBroken && (Number(window.navigator && window.navigator.hardwareConcurrency) || 0) >= 4;
  if (second && _dyeRecolorWorker2) return _dyeRecolorWorker2;
  if (!second && (_dyeRecolorWorker || _dyeRecolorWorkerBroken)) return _dyeRecolorWorker;
  try {
    if (typeof window === 'undefined' || typeof window.Worker !== 'function' || typeof window.OffscreenCanvas !== 'function'
      || typeof window.OffscreenCanvas.prototype.convertToBlob !== 'function'
      || typeof window.Blob !== 'function' || !window.URL || typeof window.URL.createObjectURL !== 'function') {
      _dyeRecolorWorkerBroken = true; return null;
    }
    const code = [
      `const _rgbToHsv = ${_rgbToHsv.toString()};`,
      `const _hsvToRgb = ${_hsvToRgb.toString()};`,
      `const _recolorPixels = ${_recolorPixels.toString()};`,
// 元の絵の画素は、同じ絵の部位を続けて染めるあいだだけ持つ(部位の数だけ読み直さない)。使い終わって1.5秒で放す
      'let _src = { key: "", p: null }, _timer = 0;',
// 同時に染めるのは、裏の作業1つにつき2つまで(2026-12-22)。部位が7〜8の子で、染めかけの絵が部位の数だけ同時に残らないように
      'let _running = 0; const _line = [];',
      `const _most = ${DYE_V2_ON ? 2 : 3};`,
      'const _take = () => (_running < _most ? (_running++, Promise.resolve()) : new Promise((go) => _line.push(go)));',
      'const _give = () => { const go = _line.shift(); if (go) go(); else _running--; };',
// 染める入れ物(画素とキャンバス)は使い回す。1枚ごとに作ると、片づくまで 1024px で約8MBずつたまっていく
      'let _pool = [];',
      'const _box = (w, h) => { const i = _pool.findIndex((b) => b.w === w && b.h === h); if (i >= 0) return _pool.splice(i, 1)[0]; const canvas = new OffscreenCanvas(w, h); return { w, h, canvas, ctx: canvas.getContext("2d", { willReadFrequently: true }), img: new ImageData(w, h) }; };',
      'const _loadSrc = async (url, w, h) => {',
      '  const res = await fetch(url);',
      '  if (!res.ok) throw new Error("load");',
      '  const bmp = await createImageBitmap(await res.blob());',
      '  const canvas = new OffscreenCanvas(w, h);',
      '  const ctx = canvas.getContext("2d");',
      '  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";',
      '  ctx.drawImage(bmp, 0, 0, w, h);',
      '  if (bmp.close) bmp.close();',
      '  return ctx.getImageData(0, 0, w, h).data;',
      '};',
// 部位の絵(getDyeRegionMasks)。数える入れ物が1体で約20MBになるので、必ず1体ずつ作る
      `const _exactDyeMaskRegion = ${_exactDyeMaskRegion.toString()};`,
      `const _letGoPixels = ${_letGoPixels.toString()};`,
      `const _smoothMaskLabels = ${_smoothMaskLabels.toString()};`,
      `const _smoothMaskParts = ${_smoothMaskParts.toString()};`,
      'let _maskLine = Promise.resolve();',
      'const _masks = async ({ id, url, w, h, count, ink, from }) => {',
      '  try {',
      '    const res = await fetch(url); if (!res.ok) throw new Error("load");',
      '    const bmp = await createImageBitmap(await res.blob()), W = bmp.width, H = bmp.height;',
      '    let canvas = new OffscreenCanvas(W, H), ctx = canvas.getContext("2d", { willReadFrequently: true });',
      '    ctx.drawImage(bmp, 0, 0); if (bmp.close) bmp.close();',
      '    const L = _smoothMaskLabels(ctx, W, H, count);',
      '    canvas.width = w; canvas.height = h;',
      '    const img = new ImageData(w, h), blobs = [];',
      '    await _smoothMaskParts(L, W, H, w, h, count, ink, async (k, alpha) => {',
      '      for (let i = 0; i < alpha.length; i++) img.data[i * 4 + 3] = alpha[i];',
      '      ctx.putImageData(img, 0, 0);',
      '      blobs[k] = await canvas.convertToBlob({ type: "image/png" });',
      '    }, from);',
      '    canvas.width = canvas.height = 0; _letGoPixels(img.data, ink);',
      '    self.postMessage({ id, blob: blobs });',
      '  } catch (err) { self.postMessage({ id, blob: null }); }',
      '};',
// 渡された絵を、そのまま PNG に固める(_canvasPng)
      'const _png = async ({ id, bmp }) => {',
      '  try {',
      '    const c = new OffscreenCanvas(bmp.width, bmp.height), r = c.getContext("bitmaprenderer");',
      '    if (r) r.transferFromImageBitmap(bmp); else { c.getContext("2d").drawImage(bmp, 0, 0); bmp.close(); }',
      '    const blob = await c.convertToBlob({ type: "image/png" }); c.width = c.height = 0;',
      '    self.postMessage({ id, blob });',
      '  } catch (err) { self.postMessage({ id, blob: null }); }',
      '};',
      'self.onmessage = async (e) => {',
      '  if (e.data.bmp) { _png(e.data); return; }',
      '  if (e.data.ink) { _maskLine = _maskLine.then(() => _masks(e.data)); return; }',
      '  const { id, url, w, h, t, gloss, sat, shade, floor } = e.data;',
      '  const key = url + "|" + w + "x" + h;',
      '  await _take();',
      '  try {',
      '    clearTimeout(_timer);',
      '    if (_src.key !== key) _src = { key, p: _loadSrc(url, w, h) };',
      '    const px = await _src.p, box = _box(w, h), imgData = box.img;',
      '    imgData.data.set(px);',
      '    _recolorPixels(imgData.data, t, gloss, sat, shade, floor);',
      '    box.ctx.putImageData(imgData, 0, 0);',
      '    const blob = await box.canvas.convertToBlob({ type: "image/png" });',
      '    if (_pool.length < _most) _pool.push(box);',
      '    self.postMessage({ id, blob });',
      '  } catch (err) { if (_src.key === key) _src = { key: "", p: null }; self.postMessage({ id, blob: null }); }',
      '  _give();',
      '  clearTimeout(_timer); _timer = setTimeout(() => { _src = { key: "", p: null }; _pool = []; }, 1500);',
      '};',
    ].join('\n');
    const url = window.URL.createObjectURL(new window.Blob([code], { type: 'text/javascript' }));
    const worker = new window.Worker(url);
    worker.onmessage = (e) => {
      const done = _dyeRecolorWaiting.get(e.data && e.data.id);
      if (!done) return;
      _dyeRecolorWaiting.delete(e.data.id);
      done(e.data.blob || null);
    };
    worker.onerror = () => {
      // 裏の作業ごと動かない端末。待っているものは画面側で作り直してもらい、以後は使わない
      _dyeRecolorWorkerBroken = true; _dyeRecolorWorker = null; _dyeRecolorWorker2 = null;
      for (const done of _dyeRecolorWaiting.values()) done(null);
      _dyeRecolorWaiting.clear();
      try { worker.terminate(); } catch (_) { /* 止められなくてもよい */ }
    };
    if (second) { _dyeRecolorWorker2 = worker; return worker; }
    _dyeRecolorWorker = worker;
  } catch (_) { if (second) return _dyeRecolorWorker; _dyeRecolorWorkerBroken = true; _dyeRecolorWorker = null; }
  return _dyeRecolorWorker;
};
// 絵の読み込み(と画素への展開)も裏の作業で行う。画面側で絵を渡す形にすると、その展開だけで40体ぶん約1秒止まっていた
const _recolorInWorker = async (imgUrl, w, h, t, dye) => {
  try {
    if (!t || typeof imgUrl !== 'string' || !imgUrl) return null;
    const worker = _dyeMaskWait.off ? null : _dyeRecolorWorkerGet();
    if (!worker) return null;
    const url = new window.URL(imgUrl, window.location.href).href;
    const id = ++_dyeRecolorSeq;
    const blob = await _dyeWorkerAsk(worker, id, { url, w, h, t, gloss: dye.gloss, sat: dye.sat, shade: dye.shade, floor: dye.floor });
    return blob ? window.URL.createObjectURL(blob) : null;
  } catch (_) { return null; }
};
// 裏の作業に1つ頼んで、返事を待つ。だめなら null
//   返事が無いままだと、染めた子がずっと元の色で出る。最後の返事から長く待っても来なければ、画面側で作り直してもらう(順番を待っているだけの時は待つ)
//   1度でも返事が来なければ、次からは頼まない(新しい子を出すたびに待たせない)。あとから返事が届いたら(アプリを裏に回して止まっていただけの時など)、また頼む
const _dyeWorkerAsk = (worker, id, msg, give = []) => new Promise((resolve) => {
  // 待った長さは、1秒ずつ見て足す(アプリを裏に回して止まっていた間は数えない。戻った時に、まとめて「返事なし」にしないため)
  let timer = 0, left = _dyeMaskWait.ms, seen = _dyeMaskWait.at, at = Date.now();
  const look = () => {
    const now = Date.now(); if (_dyeMaskWait.at !== seen) { seen = _dyeMaskWait.at; left = _dyeMaskWait.ms; } else left -= Math.min(2000, now - at); at = now;
    if (left > 0) { timer = setTimeout(look, Math.min(left, 1000)); return; }
    _dyeMaskWait.off = true; _dyeRecolorWaiting.set(id, () => { _dyeMaskWait.off = false; }); resolve(null);
  };
  _dyeRecolorWaiting.set(id, (x) => { clearTimeout(timer); _dyeMaskWait.at = Date.now(); resolve(x); });
  try { worker.postMessage({ id, ...msg }, give); } catch (_) { _dyeRecolorWaiting.delete(id); resolve(null); return; }
  look();
});
// 描き終えた canvas を PNG にする(染めた子の1枚・顔)。固めるのは裏の作業(画面側の toBlob は、1枚ごとに画面が細かく止まり、できあがるのも遅い)。
//   渡すのは画素をそのまま写した物なので、絵は同じ。裏の作業が使えない・返事が無い時は、今までどおり画面側で固める
const _canvasPng = async (canvas) => {
  let bmp = null;
  try {
    const worker = !_dyeMaskWait.png || _dyeMaskWait.off || typeof window.createImageBitmap !== 'function' ? null : _dyeRecolorWorker || _dyeRecolorWorkerGet();
    if (worker) { bmp = await window.createImageBitmap(canvas); const blob = await _dyeWorkerAsk(worker, 'png' + (++_dyeMaskSeq), { bmp }, [bmp]); if (blob) return blob; }
  } catch (_) { /* 下の今までのやり方で固める */ }
  try { if (bmp) bmp.close(); } catch (_) { /* 渡し終えていれば、もう手元に無い */ }
  return new Promise((done) => { try { canvas.toBlob(done, 'image/png'); } catch (_) { done(null); } });
};
// 部位の絵を裏の作業で作る(2026-12-25)。染めた子を初めて出す時に、部位の数だけ数えて PNG に固める間、画面が止まっていた。
//   1つめの裏の作業だけに頼む(2体分を同時に作らない)。返すのは今までと同じ data: の URL の並び。作れなければ null
const _smoothMasksInWorker = async (maskUrl, w, h, count, ink, from = {}) => {
  try {
    const worker = _dyeCrowded() ? null : _dyeRecolorWorker || _dyeRecolorWorkerGet();
    if (!worker || _dyeMaskWait.off || typeof window.FileReader !== 'function') return null;
    const url = new window.URL(maskUrl, window.location.href).href, id = 'mask' + (++_dyeMaskSeq);
    const blobs = await _dyeWorkerAsk(worker, id, { url, w, h, count, ink, from });
    if (!Array.isArray(blobs) || blobs.length !== count) return null;
    const urls = await Promise.all(blobs.map((blob) => new Promise((resolve) => { const r = new window.FileReader(); r.onload = () => resolve(r.result); r.onerror = () => resolve(null); r.readAsDataURL(blob); })));
    return urls.every((u) => typeof u === 'string' && u.startsWith('data:image/png')) ? urls : null;
  } catch (_) { return null; }
};
let _dyeMaskSeq = 0;
// png = 焼いた1枚を PNG に固める所も、裏の作業でするか。いまは切(2026-12-25): 入れると、画面が答えなくなるのが少し増えた(検査機で52回中 8回 → 11回)。数が少ない時だけ入れる形は、まだ試していない
const _dyeMaskWait = { png: false, ms: 20000, at: 0, off: false }; // ms … 待つ長さ / at … 最後に返事が来た時刻 / off … 返事が来なかったので、いまは頼まない
// 染め直した絵の長い辺の上限(px)。書いていない子は元の絵の大きさのまま(表は 15-dye-v2.jsx)
const RECOLOR_MAX_SIDE = DYE_V2_ON ? DYE_V2_RECOLOR_MAX_SIDE : Object.freeze({});
const getRecoloredImage = (imgUrl, rawColorId, baseId, regionIdx) => {
  // 濃さ(@NN)は重ねるときの透明度で表現するので、染め直した画像そのものには影響しない。
  // ここで外しておかないと、濃さを変えるたびに同じ絵をもう一度作ってしまう
  const colorId = splitColorAlpha(rawColorId).base;
  if (!_resolveColorTarget(colorId)) return null;
  // 同じ画像・色でも、光沢保持などbaseId固有の染色規則が異なり得るため、
  // 通常表示とすべての呼び出し元で同じ条件のキャッシュだけを共有する。
  // 染め方は部位ごとに変えられるので、その設定もキーへ入れる。部位が違っても
  // 設定が同じなら同じ画像を使い回すので、書き分けていないモンスターの負荷は変わらない。
  const dye = _regionDyeSettingFor(baseId, regionIdx);
  const cacheKey = baseId + '::' + dye.gloss + '/' + dye.sat + (dye.shade ? '/' + (dye.shade.luma ? 'L' + dye.shade.luma : dye.shade.from) + '-' + dye.shade.k + '-' + dye.shade.min : '') + '::' + imgUrl + '::' + colorId;
  const cached = _dyeRecolorCacheGet(cacheKey);
  if (cached) return cached;
  const promise = new Promise((resolve) => {
    try {
      const img = new window.Image();
      img.onload = async () => {
        try {
          const natW = img.naturalWidth || img.width;
          const natH = img.naturalHeight || img.height;
          const scale = baseId === 'Mocchi'
            ? Math.min(1, MASK_ANALYSIS_MAX_SIZE / Math.max(natW, natH))
            : Math.min(1, (RECOLOR_MAX_SIDE[baseId] || Infinity) / Math.max(natW, natH));
          const w = Math.max(1, Math.round(natW * scale));
          const h = Math.max(1, Math.round(natH * scale));
          // 使える端末では裏の作業で作る(画面が止まらない)。作れなかったときだけ、下の今までのやり方で作る。
          // 縮小して作る絵(モッチー)は、縮め方が画面側と裏の作業でわずかに違い色が変わるので、今までどおり画面側で作る
          // (小さい絵なので軽い)。縮小しない絵は、画面側で作ったものと1画素も違わないことを確かめてある
          const viaWorker = scale === 1 || RECOLOR_MAX_SIDE[baseId] ? await _recolorInWorker(imgUrl, w, h, _resolveColorTarget(colorId), dye) : null;
          if (viaWorker) { resolve(viaWorker); return; }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { resolve(null); return; }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);
          _recolorImageData(imgData.data, colorId, baseId, regionIdx);
          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL());
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = imgUrl;
    } catch (e) { resolve(null); }
  });
  _dyeRecolorCacheSet(cacheKey, promise);
  return promise;
};
// 部位間の既定色フォールバック: 指定した部位が「元の色」(未設定)のとき、別の部位の色をそのまま
// 引き継いで表示する。ライガーは耳・尻尾の先端(染色③)が未設定なら本体(染色①)の色に自動で
// 追従するようにし、「染色①だけで耳まで含めた全身が染まる」→染色③は耳・尻尾だけを別の
// アクセント色にしたいときだけ使う任意スロット、という運用にする
const MASU_COLOR_FALLBACK_REGION = { Tiger: { 2: 0 }, ...(DYE_V2_ON ? DYE_V2_FALLBACK : {}) };
// 染め直した絵の置き場所の名前。濃さ(@NN)は絵に影響しないので名前へ含めない
const _recoloredKey = (idx, colorId) => idx + '|' + splitColorAlpha(colorId).base;
// 立ち絵が縦長(2:3〜5:6)のモンスター(ユグドラシル以降の新しい子も含む。2026-10-07に追加。メロディー・クロミーは本体登録後に効く)。一覧やアイコンの丸枠は正方形なので、既定の object-cover だと
// 上下が25%ずつ切られ、頭のてっぺんと尾びれが欠ける。画像は加工せず、ここに入れたモンスターだけ
// object-contain で全身を収める(横長・正方形の絵はこれまでどおり object-cover のまま)
// イルミネ・ドリーミィ(2026-10-22 公開)は足し忘れていて、マスモンの詳細の丸で上下が切られ「大きく・中心がずれて」見えていた(2026-10-26 社長の指摘)
const MONSTER_ART_CONTAIN_IDS = Object.freeze(['Undine', 'Yaobikuni', 'Mia', 'Pandora', 'Eiki', 'Yggdrasil', 'MelWhip', 'Ghost', 'Spooky', 'Melody', 'Kuromy', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime']);
const monsterArtFitStyle = (baseId, style) => (MONSTER_ART_CONTAIN_IDS.includes(baseId) ? { ...style, objectFit: 'contain' } : style);
// ★同じ主血統の立ち絵の見た目の大きさをそろえる、表示の倍率(2026-10-29 社長「同血統は基本的に立ち絵はほぼ同じサイズに」・案A。
//   2026-10-30 社長「MB管理の図鑑で全部血統ごとに確認してサイズを同じぐらいに」で、図鑑に並ぶ全員(下書きのカードだけの子も)を対象に、
//   1体ずつの数字の表から「絵の中身の範囲」(ART_CONTENT_BOXES。tools/image/make-art-content-boxes.js が測る)で計算する形へ替えた)。
//   絵の画素は動かさない。その子の立ち絵(imgUrl)を「全体を収める」(contain)で出すときだけ、絵の要素を scale する
//   (マスクは同じ要素・同じ箱の中にあるので一緒に動く。待機アニメの部品の軸は MonsterIdleArt が同じ式で動かす)。
//   切り抜く丸いアイコン(cover)・顔アイコン・円盤石アイコン・小さい版(サムネ)は対象外(src か収め方が違う)。
//   決め方: 正方形の箱に contain で入れたときの中身の高さを測り、同じ主血統でいちばん高い子に合わせる。
//   ただし中身の幅は箱の MONSTER_ART_SCALE_MAX_W まで(横に広い子は幅で頭打ち)。中身のまんなかを箱のまんなかへ寄せる(tx・ty)
// <monster-art-scale>
const MONSTER_ART_SCALE_MAX_W = 0.98;
let _monsterArtScaleTable = null;
const monsterArtScaleTable = () => {
  if (_monsterArtScaleTable) return _monsterArtScaleTable;
  const table = {};
  const boxes = typeof ART_CONTENT_BOXES === 'object' && ART_CONTENT_BOXES ? ART_CONTENT_BOXES : null;
  const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : null;
  if (!boxes || !all) return table;   // まだ読み込みの途中なら、作らずに次の呼び出しでもう一度試す
  const drafts = typeof UPCOMING_MONSTER_DRAFTS === 'object' && UPCOMING_MONSTER_DRAFTS ? UPCOMING_MONSTER_DRAFTS : {};
  const lineageMap = typeof MONSTER_LINEAGE_MAP === 'object' && MONSTER_LINEAGE_MAP ? MONSTER_LINEAGE_MAP : {};
  const groups = {};
  for (const [id, mon] of Object.entries({ ...drafts, ...all })) {
    if (!mon || !mon.imgUrl) continue;
    const main = (lineageMap[id] || mon.draftLineage || {}).main;
    const box = boxes[String(mon.imgUrl).split('?')[0].replace(/^images\//, '')];
    if (!main || !Array.isArray(box)) continue;
    const [x0, y0, x1, y1, a] = box;
    // 正方形の箱に contain で入れたときの、箱に対する中身の幅・高さ・まんなか
    const wide = a >= 1;
    const iw = wide ? 1 : a, ih = wide ? 1 / a : 1;
    const ox = (1 - iw) / 2, oy = (1 - ih) / 2;
    (groups[main] = groups[main] || []).push({ id, h: (y1 - y0) * ih, w: (x1 - x0) * iw,
      cx: ox + ((x0 + x1) / 2) * iw, cy: oy + ((y0 + y1) / 2) * ih });
  }
  for (const list of Object.values(groups)) {
    if (list.length < 2) continue;
    const target = Math.max(...list.map((r) => r.h));
    for (const r of list) {
      const scale = Math.min(target / r.h, MONSTER_ART_SCALE_MAX_W / r.w);
      if (!(scale > 1.02)) continue;
      table[r.id] = Object.freeze({ scale: Math.round(scale * 1000) / 1000,
        tx: Math.round(-(r.cx - 0.5) * scale * 1000) / 1000, ty: Math.round(-(r.cy - 0.5) * scale * 1000) / 1000 });
    }
  }
  _monsterArtScaleTable = table;
  return table;
};
// </monster-art-scale>
const _artPathOf = (url) => (typeof url === 'string' ? url.split('?')[0] : '');
// その絵に掛ける倍率(掛けないなら null)。src がその子の立ち絵で、収め方が contain のときだけ
const monsterArtScaleOf = (baseId, src, className, style) => {
  const table = monsterArtScaleTable();
  const def = baseId && Object.prototype.hasOwnProperty.call(table, baseId) ? table[baseId] : null;
  if (!def) return null;
  const mon = (typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[baseId])
    || (typeof UPCOMING_MONSTER_DRAFTS === 'object' && UPCOMING_MONSTER_DRAFTS && UPCOMING_MONSTER_DRAFTS[baseId]) || null;
  if (!mon || !src || _artPathOf(src) !== _artPathOf(mon.imgUrl)) return null;
  const fit = (style && style.objectFit) || (/(^|\s)object-contain(\s|$)/.test(className || '') ? 'contain' : '');
  return fit === 'contain' ? def : null;
};
const monsterArtScaleSources = () => [
  typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS,
  typeof UPCOMING_MONSTER_DRAFTS === 'object' && UPCOMING_MONSTER_DRAFTS,
];
// 図鑑の一覧では1枚ごとに全員の絵を探さず、その描画中だけ絵から種を引く。
// 同じ絵が複数あるときは元の探索と同じ順で最初の1件を残す。
const monsterArtIdsByPath = () => {
  const ids = new Map();
  for (const list of monsterArtScaleSources()) {
    if (!list) continue;
    for (const [id, mon] of Object.entries(list)) {
      if (!mon) continue;
      const path = _artPathOf(mon.imgUrl);
      if (!ids.has(path)) ids.set(path, id);
    }
  }
  return ids;
};
// 素の <img> で baseId を持たない所(図鑑の一覧の丸い絵)向け: 絵の道からその子を引いて、倍率を返す
const monsterArtScaleBySrc = (src, idsByPath = null) => {
  if (!src) return null;
  const path = _artPathOf(src);
  if (idsByPath) {
    const id = idsByPath.get(path);
    return id === undefined ? null : monsterArtScaleOf(id, src, 'object-contain', null);
  }
  for (const list of monsterArtScaleSources()) {
    if (!list) continue;
    for (const [id, mon] of Object.entries(list)) if (mon && _artPathOf(mon.imgUrl) === path) return monsterArtScaleOf(id, src, 'object-contain', null);
  }
  return null;
};
const monsterArtScaleTransform = (def, base) => {
  if (!def) return base;
  const own = `${def.tx || def.ty ? `translate(${(def.tx * 100).toFixed(1)}%, ${(def.ty * 100).toFixed(1)}%) ` : ''}scale(${def.scale})`;
  return base ? `${base} ${own}` : own;
};
// ── 立ち絵の体の真ん中を、枠の真ん中へ合わせる(2026-12-22 社長「ライガーが尻尾をみてセンターライン決めてるからひだりにずれてみえる。場面場面では直したんだけど治ってないのがたまにある」) ──
// ★立ち絵(全身の絵)を真ん中に置く所は、必ずここを通す。DyedMonsterImage・MonsterArtFrame は中で通る。
//   素の <img> は style={monsterArtStyle(src, 今のstyle, className)}。画面ごとの継ぎ足しで直さない(tools/image/art-body-axis-check.js が見張る)。
// ・位置は表(data/images/images-ally.js の ART_BODY_AXIS)から引く。描くたびに測らない
// ・object-position の横を「体の割合」、translate の横を「(0.5−体の割合)×倍率」にすると、枠の縦横比や contain / cover に関係なく
//   絵の余白のぶんが打ち消し合って、体の真ん中がちょうど枠の真ん中に来る
// ・transform は使わない(攻撃や弾む動き・左右の反転は transform で付くので、消し合わない)
// ・左右を反転する CSS を絵そのものに掛ける所は、同じ所に --mh-art-flip:-1 を書く(親を反転する所は要らない)
// ・CSS のほうで下合わせ(object-position の縦)にしている所は、同じ所に --mh-art-py:100% を書く
// ・大きさは変えない(2026-12-22 社長「B 大きさは今のまま」)。尻尾の先は絵の箱から少し出てよい。
//   枠で切り取る所(overflow-hidden の小さい丸など)だけ artRoom / room に 1 を渡し、尻尾が切れない大きさまで下げる(足もとの高さは変えない)
let _artAxisAliases = null;
// 小さい版・戦い用に縮めた版の道 → 元の立ち絵の道(中の絵の置き方は同じ)
const _artAxisAliasOf = (path) => {
  if (!_artAxisAliases) {
    const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : null;
    if (!all) return path;
    const map = new Map();
    for (const [id, mon] of Object.entries(all)) {
      const own = _artPathOf(mon && mon.imgUrl);
      if (!own) continue;
      const thumb = typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS ? _artPathOf(MONSTER_THUMBS[id]) : '';
      const battle = typeof MONSTER_BATTLE_ART === 'object' && MONSTER_BATTLE_ART ? _artPathOf(MONSTER_BATTLE_ART[id]) : '';
      if (thumb && _artPathOf(mon.iconUrl) === own) map.set(thumb, own);
      if (battle) map.set(battle, own);
    }
    _artAxisAliases = map;
  }
  return _artAxisAliases.get(path) || path;
};
const _artKeyOf = (src) => _artAxisAliasOf(_artPathOf(src).replace(/^\.\//, '')).replace(/^images\//, '');
// 体の真ん中の横の割合。表に無い絵(ずれていない絵)は null
const monsterArtAxisOf = (src) => {
  if (!src || typeof ART_BODY_AXIS !== 'object' || !ART_BODY_AXIS) return null;
  const key = _artKeyOf(src);
  return Object.prototype.hasOwnProperty.call(ART_BODY_AXIS, key) ? ART_BODY_AXIS[key] : null;
};
const _artPlacementCache = new Map();
// 置き方 { axis, scale, x, y, tx, ty }。x・y … 描いた絵の幅・高さに対する動かす量 / tx・ty … 正方形の枠に対する量(canvas・待機アニメの軸用)。
// fitted … 全体を収める(contain)と分かっている所か(このときだけ倍率を触る)/ def … 同じ血統の大きさをそろえる倍率(monsterArtScaleOf)
// room … 切れない幅が絵の箱の何倍あるか。決めなければ大きさを下げない。枠で切り取る所は 1
const monsterArtPlacementOf = (src, fitted = true, def = null, room = Infinity) => {
  const axis = monsterArtAxisOf(src);
  if (axis === null) return null;
  const file = _artKeyOf(src);
  const key = `${file}|${fitted ? 1 : 0}|${def ? def.scale : 1}|${room}`;
  if (_artPlacementCache.has(key)) return _artPlacementCache.get(key);
  const box = (typeof ART_CONTENT_BOXES === 'object' && ART_CONTENT_BOXES && ART_CONTENT_BOXES[file]) || [0, 0, 1, 1, 1];
  const [x0, , x1, y1, a] = box;
  const iw = Math.min(1, a), ih = Math.min(1, 1 / a);
  const base = fitted && def ? def.scale : 1;
  // 切り捨てる(丸めで枠から出ないように)
  const scale = fitted ? Math.floor(Math.min(base, (0.5 * room) / (Math.max(axis - x0, x1 - axis) * iw)) * 1000 + 1e-6) / 1000 : 1;
  const foot = base * (y1 - 0.5) + (fitted && def ? def.ty / ih : 0);
  const x = (0.5 - axis) * scale, y = scale === 1 && base === 1 ? 0 : foot - scale * (y1 - 0.5);
  const out = Object.freeze({ axis, scale, x, y, tx: x * iw, ty: y * ih });
  _artPlacementCache.set(key, out);
  return out;
};
const _artPct = (v) => `${Math.round(v * 10000) / 100}%`;
// 縦の置き場所(下合わせなど)を、今の style・className から読む。どちらにも無ければ CSS の --mh-art-py(既定 50%)
const _artPosY = (style, className) => {
  const given = style && typeof style.objectPosition === 'string' ? style.objectPosition.trim() : '';
  const word = given || (/(^|\s)object-bottom(\s|$)/.test(className || '') ? 'bottom' : /(^|\s)object-top(\s|$)/.test(className || '') ? 'top' : '');
  if (!word) return 'var(--mh-art-py, 50%)';
  const last = word.split(/\s+/).pop();
  return /bottom/.test(word) ? '100%' : /top/.test(word) ? '0%' : word.includes(' ') && last !== 'center' ? last : '50%';
};
// inner … 枠のうち絵を描く所の割合(padding で狭めている所だけ 1 より小さい)
const monsterArtPlacementStyle = (place, style, className, inner = 1) => {
  if (!place) return style;
  const py = _artPosY(style, className);
  const x = _artPct(place.x * inner), y = _artPct(place.y * inner);
  const posY = place.y === 0 && place.scale === 1 ? py : `calc(50% + (${py} - 50% - ${_artPct(place.y)}) / ${place.scale})`;
  return { ...(style || {}),
    // 弾む動きが translate を使う所(msx-hop など)は、この2つを足して動かす
    '--mh-art-tx': `calc(var(--mh-art-flip, 1) * ${x})`, '--mh-art-ty': y,
    translate: `calc(var(--mh-art-flip, 1) * ${x}) ${y}`,
    objectPosition: `${_artPct(place.axis)} ${posY}`,
    ...(place.scale !== 1 ? { scale: String(place.scale) } : {}) };
};
// 素の <img> 用。直さなくてよい絵なら、渡した style をそのまま返す
const monsterArtStyle = (src, style, className = '', room = Infinity) => {
  if (monsterArtAxisOf(src) === null) return style;
  const fit = (style && style.objectFit) || (/(^|\s)object-contain(\s|$)/.test(className) ? 'contain' : '');
  return monsterArtPlacementStyle(monsterArtPlacementOf(src, fit === 'contain', null, room), style, className);
};
// 技カードのアイコンのように、絵は出すのに baseId を持ち回れない場所がある。
// そこだけ収め方が抜けていて、ウンディーネ・ヤオビクニの固有技カードで頭が切れていた。
// 表を二重に持つと片方だけ直して食い違うので、上の MONSTER_ART_CONTAIN_IDS から
// そのモンスターが使う画像URLを集めておき、URLからも同じ判断ができるようにする。
// ALL_PLAYER_MONSTERS は data/ally-monsters.js にあり、読み込み順の都合で最初に
// 呼ばれたときに作る(モジュール読み込み時点ではまだ無い場合がある)
let _monsterArtContainUrls = null;
const monsterArtUrlNeedsContain = (url) => {
  if (typeof url !== 'string' || !url) return false;
  if (!_monsterArtContainUrls) {
    const urls = new Set();
    const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
    for (const baseId of MONSTER_ART_CONTAIN_IDS) {
      const monster = all[baseId];
      if (!monster) continue;
      const thumb = typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS ? MONSTER_THUMBS[baseId] : null;
      for (const each of [monster.imgUrl, monster.iconUrl, monster.faceIconUrl, monster.unique && monster.unique.icon, thumb]) {
        if (each) urls.add(each);
      }
    }
    _monsterArtContainUrls = urls;
  }
  return _monsterArtContainUrls.has(url);
};
// 小さい枠(画面で 64px 以下)に出すモンスターの絵(2026-10-27 オート無限周回のメモリ対策・社長の決定)。
// 30体ほどはアイコンが立ち絵そのもの(1024四方前後)で、48px の丸い枠にもその大きさのまま展開されていた。
// ビルドで作った「短い辺 192px の小さい版」(MONSTER_THUMBS・tools/image/make-monster-thumbs.js)があれば、それを返す。
// ・専用のアイコンを持つ子(アイコンが立ち絵と別の絵)は、絵が変わってしまうのでアイコンのまま
// ・大きく出す所(図鑑・大きい立ち絵)と、染色する絵には使わない(呼ぶ側で決める)
const monsterSmallIconUrl = (base) => {
  if (!base) return '';
  const icon = base.iconUrl || base.imgUrl || '';
  if (base.iconUrl && base.iconUrl !== base.imgUrl) return icon;
  const thumb = typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS ? MONSTER_THUMBS[base.id] : null;
  return thumb || icon;
};
// 部位マスクは絵にぴったり重ねる必要がある。絵は object-fit(cover/contain)で枠へ収めるのに、
// マスクだけ既定の mask-size:100% 100%(枠いっぱいへ引き伸ばす)にすると、絵とマスクで縮尺が
// 変わって位置がずれる。正方形の絵を正方形の枠へ入れているあいだは cover も contain も
// 100% 100% も同じ結果になるので長く気付けなかったが、プラント(1536x1024)のように
// 正方形でない絵では大きくずれ、花のマスクが葉や花びらの途中に掛かってしまっていた。
// baseIdごとの表で持つと正方形でない絵が増えるたびに書き足す必要があり、書き忘れると
// また同じずれが出るため、絵の収め方そのものをマスクへ写す。
// 収め方は style.objectFit(MONSTER_ART_CONTAIN_IDSの指定)か、呼び出し側のTailwindクラスで決まる。
const monsterArtMaskSize = (className, style) => {
  const fit = style?.objectFit
    || (/(^|\s)object-contain(\s|$)/.test(className || '') ? 'contain' : '')
    || (/(^|\s)object-cover(\s|$)/.test(className || '') ? 'cover' : '');
  return (fit === 'contain' || fit === 'cover') ? fit : '100% 100%';
};
// マスモンの画像を、部位別の染色(masuColors配列)を反映して表示するコンポーネント。
// 部位分割データが無いモンスターは画像全体を染め直した1枚を表示する。
// 部位ごとの染め絵を、型(マスク)で切り抜いて元の絵に重ね、1枚の絵に焼く(2026-10-13・社長「染色がずれてる?」)。
// 前は CSS の mask-image で重ねていたが、Android の折りたたみ(Chrome 系)のチャットのアイコンで型が効かず、
// 部位ごとの染め絵がまるごと重なって「全身1色」「灰色の影だけ」に見えていた。焼いた1枚を <img> で出せば、
// 端末の型の描き方に左右されない。重ね方は bakeDyedMonsterCanvas・CSS の mask と同じ(型のアルファで切り抜く・同じ縦横比で全面に重ねる)。
// 焼いた絵は blob: のURLで渡す(data URL へ書き出すと画面と同じ所で止まる。40体で合計2秒)。片づけは染め絵と同じ仕組み
// (_dyeBlobRetain / _dyeBlobRelease・控えから捨てるときに _dyeBlobEvict)。同じ組み合わせは控えから返す
const DYED_BAKE_MAX_SIDE = 768;
const DYED_BAKE_CACHE_MAX = 64;
const _dyedBakeCache = new Map();
let _dyeBakeLine = Promise.resolve(); // 染めた子がたくさん並んでいる時に、1体ずつ焼くための列
const _bakeDyedLayers = (key, src, layers) => {
  const hit = _dyedBakeCache.get(key);
  if (hit) { _dyedBakeCache.delete(key); _dyedBakeCache.set(key, hit); return hit; }
  const one = async (alone) => {
    try {
      if (typeof document === 'undefined') return null;
      // 速い形: 読んだ絵は ImageBitmap にして描き、描き終えたらその場で手放す(部位の多い子で、ほどいた絵が部位の数だけ同時に残らないように。2026-12-22)
      //   染め絵と型は <img> を通さずに読み(<img> だと、ほどいた絵が ImageBitmap とは別にもう1枚残る)、先の部位も2つまで読んでおく
      // 静かな形(alone。染めた子がたくさん並んでいる時・_dyeCrowded): <img> で、1体ずつ・1部位ずつ順番に読み、描き終えたらすぐ中身を手放す
      //   <img> の広げた絵は閉じる命令が無いので、同時に広げておく枚数を減らして、メモリの山を低くする(何体も同時に焼くと、体の数だけ重なる)
      const fast = DYE_V2_ON && typeof window.createImageBitmap === 'function' && !alone;
      const bitmap = async (img) => { if (!fast || !img) return img; try { return await window.createImageBitmap(img); } catch (_) { return img; } };
      const layerArt = async (url) => {
        if (fast && typeof window.fetch === 'function') { try { return await window.createImageBitmap(await (await window.fetch(url)).blob()); } catch (_) { /* 下の読み方で読む */ } }
        return bitmap(await _loadArtImage(url));
      };
      const letGo = (img) => { try { if (img && img.close) img.close(); else if (img && alone) { img.onload = img.onerror = null; img.src = ''; } } catch (_) { /* 手放せなくても焼いた絵には関係しない */ } };
      const base = await bitmap(await _loadArtImage(src));
      if (!base) return null;
      const natW = base.naturalWidth || base.width, natH = base.naturalHeight || base.height;
      if (!(natW > 0) || !(natH > 0)) return null;
      const scale = Math.min(1, DYED_BAKE_MAX_SIDE / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale)), h = Math.max(1, Math.round(natH * scale));
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      const layer = document.createElement('canvas'); layer.width = w; layer.height = h;
      const ctx = out.getContext('2d'), lctx = layer.getContext('2d');
      if (!ctx || !lctx) return null;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      lctx.imageSmoothingEnabled = true; lctx.imageSmoothingQuality = 'high';
      ctx.drawImage(base, 0, 0, w, h);
      letGo(base);
      const load = (l) => { _dyeBlobRetain(l.url); return Promise.all([layerArt(l.url), layerArt(l.mask)]).catch(() => [null, null]).finally(() => _dyeBlobRelease(l.url)); };
      const list = layers.filter(Boolean), ahead = [];
      for (const [at, l] of list.entries()) {
        const now = ahead.shift() || load(l);
        while (fast && ahead.length < 2 && at + 1 + ahead.length < list.length) ahead.push(load(list[at + 1 + ahead.length]));
        const [recolored, mask] = await now;
        if (!recolored || !mask) return null;   // 1枚でも読めなければ焼かない(前の重ね方へ戻す)
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, w, h);
        lctx.drawImage(recolored, 0, 0, w, h);
        lctx.globalCompositeOperation = 'destination-in';
        lctx.drawImage(mask, 0, 0, w, h);
        letGo(recolored); letGo(mask);
        lctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = l.alpha / 100;
        ctx.drawImage(layer, 0, 0);
        ctx.globalAlpha = 1;
      }
      const blob = await _canvasPng(out);
      if (alone) layer.width = layer.height = out.width = out.height = 1; // 下書きの面もすぐ手放す
      return blob && window.URL && typeof window.URL.createObjectURL === 'function' ? window.URL.createObjectURL(blob) : null;
    } catch (e) { return null; }
  };
  const promise = _dyeCrowded() ? (_dyeBakeLine = _dyeBakeLine.then(() => one(true))) : one(false);
  _dyedBakeCache.set(key, promise);
  while (_dyedBakeCache.size > DYED_BAKE_CACHE_MAX) { const oldKey = _dyedBakeCache.keys().next().value; const old = _dyedBakeCache.get(oldKey); _dyedBakeCache.delete(oldKey); _dyeBlobEvict(old); }
  // 焼けなかったものは控えに残さない(次に描くときにもう一度試す)
  promise.then((url) => { if (!url && _dyedBakeCache.get(key) === promise) _dyedBakeCache.delete(key); });
  return promise;
};
// 染め色の並びをそろえる(部位の色が無い子は、読み替え表 MASU_COLOR_FALLBACK_REGION で別の部位の色を流用する)。
// DyedMonsterImage と先読み(warmDyedMonsterImage)で同じ並びを使うため、ここへ切り出した
// 変身前の絵(2026-12-19 フロリエル・公開の印の内側)。この絵を出すときは、育てた子の変身前の色(colorsBefore)で染める。
//   変身前の色は getMasuColors が返す配列に、保存されない形(数えない項目)で付けて渡す(withMonsterBeforeColors)。
//   付いていない・壊れているときは、変身前の絵は染めない(変身後の色をそのまま塗ると、形の違う絵に別の部位の色が乗る)。
//   絵はキャッシュキー(?v=)を除いて比べる。書いていない種族は今までどおり(どの絵も colors で染める)
const MONSTER_BEFORE_ARTS = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: Object.freeze([FLORIEL_BASE_IMG]) } : {}),
});
const _plainArtUrl = (u) => String(u || '').split('?')[0];
// 変身前の絵の部位数(種族の部位数 dyeRegionCount より少ないとき。フロリエルは変身後7・変身前5)
const MONSTER_BEFORE_REGION_COUNT = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: 5 } : {}),
});
const monsterHasBeforeForm = (baseId) => !!(baseId && MONSTER_BEFORE_ARTS[baseId]);
// 変身後の姿の絵(2026-12-21 社長「全部ちゃんと変身前に直して」)。変身前の姿がある子は、ふだんの絵(imgUrl・faceIconUrl)が変身前で、
//   変身後は formAfterImgUrl / formAfterFaceIconUrl に持つ。変身後を出してよいのは、攻撃の瞬間・変身の演出・図鑑の「変身後」・変身後の染めだけ。
//   ほかの子は imgUrl / faceIconUrl をそのまま返す
const _monsterOf = (baseId) => (baseId && typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[baseId] : null);
const monsterAfterArtUrl = (baseId, fallback = '') => { const m = _monsterOf(baseId); return (m && (m.formAfterImgUrl || m.imgUrl)) || fallback || ''; };
const monsterAfterFaceUrl = (baseId, fallback = '') => { const m = _monsterOf(baseId); return (m && (m.formAfterFaceIconUrl || m.faceIconUrl)) || fallback || ''; };
const isMonsterAfterArt = (baseId, src) => { const m = _monsterOf(baseId); return !!(m && m.formAfterImgUrl && src && _plainArtUrl(m.formAfterImgUrl) === _plainArtUrl(src)); };
const monsterBeforeArtUrl = (baseId) => (monsterHasBeforeForm(baseId) ? MONSTER_BEFORE_ARTS[baseId][0] : '') || '';
const isMonsterBeforeArt = (baseId, src) => {
  const arts = baseId && src ? MONSTER_BEFORE_ARTS[baseId] : null;
  return !!(arts && arts.some((a) => _plainArtUrl(a) === _plainArtUrl(src)));
};
// モンサクの染めは6色まで(保存 run.colors.slice(0, 6)・順位表の送り・サーバーの jsonb_array_length(dye) > 6)。
//   7部位の子(フロリエルの変身後)は、モンサクでは⑦のタブを出さない(2026-12-19 窓口の決め 案1。本編だけ7部位)
const MONSUC_DYE_REGION_MAX = 6;
const monsucDyeRegionCount = (baseId) => Math.min(MONSUC_DYE_REGION_MAX, dyeRegionCount(baseId));
// 絵ごとの部位数。変身前の絵は MONSTER_BEFORE_REGION_COUNT、ほかは種族の部位数(dyeRegionCount)
const dyeRegionCountForArt = (baseId, src) => {
  const all = dyeRegionCount(baseId);
  const before = isMonsterBeforeArt(baseId, src) ? MONSTER_BEFORE_REGION_COUNT[baseId] : null;
  return Number.isInteger(before) && before > 0 && before < all ? before : all;
};
// 変身前の色の読み方(無い・壊れている = 染めていない)。色の名前は文字列だけを通す
const normalizeMasuColorsBefore = (value) => (Array.isArray(value) ? value.slice(0, 8).map((c) => (typeof c === 'string' && c ? c : null)) : []);
// 変身後の色の配列の写しに、変身前の色を数えない項目として付ける(JSON に書いても残らない・並びと長さは変わらない)
const withMonsterBeforeColors = (colors, before) => {
  const arr = Array.isArray(colors) ? colors.slice() : [];
  try { Object.defineProperty(arr, 'colorsBefore', { value: normalizeMasuColorsBefore(before), enumerable: false }); } catch (_) {}
  return arr;
};
// 絵に合う色を選ぶ。変身前の絵なら付けてある変身前の色、それ以外は渡された色のまま
const _dyeColorsForArt = (baseId, src, masuColors) => (isMonsterBeforeArt(baseId, src)
  ? normalizeMasuColorsBefore(masuColors && masuColors.colorsBefore)
  : masuColors);
const _dyedColorsOf = (baseId, masuColors, src) => {
  const rawColors = (src !== undefined ? _dyeColorsForArt(baseId, src, masuColors) : masuColors) || [];
  const hues = MASU_COLOR_REGION_HUES[baseId];
  const fallbackMap = MASU_COLOR_FALLBACK_REGION[baseId];
  return (fallbackMap && hues) ? hues.map((_, idx) => _colorOrNone(rawColors[idx] || (fallbackMap[idx] !== undefined ? rawColors[fallbackMap[idx]] : rawColors[idx]))) : rawColors;
};
// 焼きの材料(部位ごとの染め絵+マスク+濃さ)と、焼きの控えの名前をそろえる。DyedMonsterImage と先読みで共有する。
//   そろっていない(マスク待ち・染め絵待ち)ときは key が空になる
const _dyedBakeOf = (baseId, src, colors, masks, recolored) => {
  const hues = MASU_COLOR_REGION_HUES[baseId] || [];
  if (!hues.length || !masks || !colors.some(Boolean)) return { layers: null, key: '' };
  const layers = hues.map((_, idx) => {
    const url = colors[idx] && masks[idx] && recolored[_recoloredKey(idx, colors[idx])];
    return url ? { url, mask: masks[idx], alpha: colorAlphaOf(colors[idx]) } : null;
  });
  const ready = hues.every((_, idx) => !colors[idx] || !masks[idx] || Object.prototype.hasOwnProperty.call(recolored, _recoloredKey(idx, colors[idx])));
  return { layers, key: ready ? [baseId, src, ...layers.map((l) => (l ? `${l.url}#${l.alpha}` : '-'))].join('|') : '' };
};
// battleArt: 戦いの盤面(画面で 85px 以下)に出すとき。染めていない元の立ち絵なら、出す絵だけを戦い用に縮めた版(MONSTER_BATTLE_ART)にする
//   (2026-12-10 r1210-002 いちかの端末でグランドスラム2戦で絵の置き場が 47→122MB に増えて落ちた)。
//   大きさの倍率・体の中心・型などの表は元の絵のパス(src)で引くので、見た目の決め方は変わらない。染める絵は元のまま
// 戦いの盤面の札(battleArt)だけに掛ける表示の倍率(2026-12-19 社長「フロリエルなんか小さくない？」・公開の印の内側)。
//   フロリエルの変身後は、翼・光の輪・長い裾が絵の上下左右いっぱいに広がり、体は細い。同じ血統の大きさそろえ(monsterArtScaleTable)は
//   血統でいちばん背の高い子を基準にするので、フロリエル自身には倍率が掛からず、札の中で体が小さく見えていた。
//   絵は描き直さない(表示の倍率だけ)。図鑑の大きな立ち絵・一覧・マーケットなどには効かない(battleArt を付けた所だけ)
const MONSTER_BATTLE_ART_SCALE = Object.freeze({
  // フロリエルの変身後(花束の絵)は余白が広く、札で小さく見える(#10346)。変身後の絵(formAfterImgUrl)にだけ掛ける(「<id>:after」)
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { 'Floriel:after': Object.freeze({ scale: 1.45, tx: 0, ty: 0.05 }) } : {}),
});
// 絵がふだんの絵(imgUrl)なら <id>、変身後の絵(formAfterImgUrl)なら <id>:after の名前で表を引く
const _monsterBattleArtKey = (baseId, src) => {
  const base = _monsterOf(baseId);
  if (!base || !src) return '';
  if (isMonsterAfterArt(baseId, src)) return `${baseId}:after`;
  return _plainArtUrl(src) === _plainArtUrl(base.imgUrl || '') ? baseId : '';
};
const monsterBattleArtScaleOf = (baseId, src) => {
  const key = _monsterBattleArtKey(baseId, src);
  return key && Object.prototype.hasOwnProperty.call(MONSTER_BATTLE_ART_SCALE, key) ? MONSTER_BATTLE_ART_SCALE[key] : null;
};
const monsterBattleArtUrl = (baseId, src) => {
  const table = typeof MONSTER_BATTLE_ART === 'object' && MONSTER_BATTLE_ART ? MONSTER_BATTLE_ART : null;
  const key = table ? _monsterBattleArtKey(baseId, src) : '';
  return (key && table[key]) || src;
};
// 戦いの盤面で出す姿(2026-12-20 社長「バトル中は変身前の姿で、攻撃するときだけ変身して攻撃する」)。
//   変身前の姿がある子(monsterHasBeforeForm)は、攻撃の動きの間だけ変身後(formAfterImgUrl)、それ以外は変身前の絵(ふだんの絵 imgUrl)。
//   染めた色は絵で選ばれる(変身前の絵には変身前の色・_dyedColorsOf)。ほかの子は今までどおり立ち絵
const monsterBattleFormSrc = (baseId, imgUrl, attacking) => {
  if (!(typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(baseId))) return imgUrl;
  return attacking ? monsterAfterArtUrl(baseId, imgUrl) : (monsterBeforeArtUrl(baseId) || imgUrl);
};
// formFlash: 姿が切り替わったときに一瞬光らせる(戦いの盤面の変身・切り替わるたびに key を替えて付け直す)
const DyedMonsterImage = ({ baseId, src, masuColors, alt, className, style: flashlessStyle, draggable, debugMaskPlacement = null, battleArt = false, formFlash = false, artRoom = Infinity }) => {
  const givenStyle = formFlash ? { ...(flashlessStyle || {}), animation: 'mhFormFlash 320ms ease-out' } : flashlessStyle;
  // 同じ血統の立ち絵の大きさをそろえる倍率(monsterArtScaleTable)。マスクの位置合わせ(debugMaskPlacement)の画面では掛けない
  const artScale = debugMaskPlacement ? null : monsterArtScaleOf(baseId, src, className, monsterArtFitStyle(baseId, givenStyle));
  // 戦いの盤面の札(battleArt)だけの倍率(MONSTER_BATTLE_ART_SCALE)があれば、そちらを使う
  const shownScale = (!debugMaskPlacement && battleArt && monsterBattleArtScaleOf(baseId, src)) || artScale;
  // 体の真ん中が絵の真ん中に無い子は、倍率も位置も monsterArtPlacementOf にまとめる(中身の四角の真ん中=尻尾込みへ寄せない)
  const fitStyle = monsterArtFitStyle(baseId, givenStyle);
  const placement = debugMaskPlacement ? null : monsterArtPlacementOf(src, ((fitStyle && fitStyle.objectFit) || (/(^|\s)object-contain(\s|$)/.test(className || '') ? 'contain' : '')) === 'contain', shownScale, artRoom);
  const rawStyle = !placement && shownScale ? { ...(givenStyle || {}), transform: monsterArtScaleTransform(shownScale, givenStyle && givenStyle.transform) } : givenStyle;
  const placedStyle = placement ? monsterArtPlacementStyle(placement, fitStyle, className) : monsterArtFitStyle(baseId, rawStyle);
  // 待機アニメの型(MonsterIdleArt)は絵と同じ所を切り抜く
  const style = placement && placedStyle.maskImage ? { ...placedStyle, WebkitMaskPosition: placedStyle.objectPosition, maskPosition: placedStyle.objectPosition } : placedStyle;
  const maskSize = monsterArtMaskSize(className, style);
  const hues = MASU_COLOR_REGION_HUES[baseId];
  const [masks, setMasks] = useState(null);
  const [recolored, setRecolored] = useState({});
  // いま使っている染め絵のURL(blob: は数えておき、控えから捨てられても表示中は片づけさせない)
  const heldDyeUrlsRef = useRef([]);
  const holdDyeUrls = (urls) => { urls.forEach(_dyeBlobRetain); heldDyeUrlsRef.current.forEach(_dyeBlobRelease); heldDyeUrlsRef.current = urls; };
  useEffect(() => () => holdDyeUrls([]), []);
  const colors = _dyedColorsOf(baseId, masuColors, src);
  const colorKey = colors.join('|');
  // 染め始める(下の useEffect)より前に、並んでいる数を数え終える
  const dyedHere = colors.some(Boolean);
  React.useLayoutEffect(() => { if (!dyedHere) return undefined; _dyedShown++; return () => { _dyedShown--; }; }, [dyedHere]);
  useEffect(() => {
    if (!hues || hues.length === 0 || !colors.some(Boolean)) { setMasks(null); return; }
    let cancelled = false;
    Promise.resolve(getDyeRegionMasks(baseId, src, debugMaskPlacement)).then(urls => { if (!cancelled) setMasks(urls); });
    return () => { cancelled = true; };
  }, [baseId, src, colorKey, debugMaskPlacement?.maskUrl, debugMaskPlacement?.xPx, debugMaskPlacement?.yPx, debugMaskPlacement?.scaleX, debugMaskPlacement?.scaleY]);
  // 染め直した画像は部位ごとに作る(光沢保持の設定を部位ごとに変えられるため)。
  // 設定が同じ部位はgetRecoloredImage側のキャッシュで同じ画像を共有するので、
  // 書き分けていないモンスターでは作る枚数はこれまでと変わらない
  useEffect(() => {
    const wanted = colors.map((c, idx) => [idx, c]).filter(([, c]) => c);
    // 中身が同じなら前のものをそのまま使う(新しい空の箱を入れるたびに描き直しが1回増えていた。
    // 待機の動きで部位ごとに絵を重ねる子は、その枚数ぶん増えていた)
    if (wanted.length === 0) { holdDyeUrls([]); setRecolored((prev) => (Object.keys(prev).length === 0 ? prev : {})); return; }
    let cancelled = false;
    // 濃さ(@NN)は重ねる透明度で出すので、作る絵は濃さ抜きの色で1枚。
    // 置き場所の名前も濃さ抜きにしておくと、スライダーを動かしている間に絵を作り直さない
    Promise.all(wanted.map(([idx, c]) => Promise.resolve(getRecoloredImage(src, c, baseId, idx)).then((url) => [_recoloredKey(idx, c), url])))
      .then((entries) => {
        if (cancelled) return;
        holdDyeUrls(entries.map(([, url]) => url));
        const next = Object.fromEntries(entries);
        setRecolored((prev) => {
          const keys = Object.keys(next);
          return (keys.length === Object.keys(prev).length && keys.every((k) => prev[k] === next[k])) ? prev : next;
        });
      });
    return () => { cancelled = true; };
  }, [baseId, src, colorKey]);
  // 型を重ねる子は、そろったら1枚に焼く(型の調整画面 debugMaskPlacement のときは、動かしながら見るので焼かない)。
  // baked: undefined = 焼いている途中(元の絵を出す)/ null = 焼けなかった(前の CSS の重ね方)/ 文字列 = 焼いた絵
  // 焼きの材料と名前は _dyedBakeOf でそろえる(先読みと共有)。型の調整画面(debugMaskPlacement)のときは焼かない
  const { layers: bakeLayers, key: bakeKey } = debugMaskPlacement ? { layers: null, key: '' } : _dyedBakeOf(baseId, src, colors, masks, recolored);
  const [baked, setBaked] = useState({ key: '', url: undefined });
  // 表示している焼いた絵は片づけない(控えから捨てられても、使い終わるまで残す)
  useEffect(() => {
    const url = baked.url;
    if (!url) return undefined;
    _dyeBlobRetain(url);
    return () => _dyeBlobRelease(url);
  }, [baked.url]);
  useEffect(() => {
    if (!bakeKey) return undefined;
    let cancelled = false;
    _bakeDyedLayers(bakeKey, src, bakeLayers).then((url) => { if (!cancelled) setBaked({ key: bakeKey, url: url || null }); });
    return () => { cancelled = true; };
  }, [bakeKey]);
  if (!hues || hues.length === 0) {
    const recoloredSrc = colors[0] && recolored[_recoloredKey(0, colors[0])];
    const alpha = colorAlphaOf(colors[0]);
    // 濃さを下げているときだけ、元の絵の上に染めた絵を薄く重ねる。
    // 100%(既定)のときは今までどおり画像1枚だけを出す
    if (recoloredSrc && alpha < MASU_COLOR_ALPHA_MAX) {
      return (
        <div className={className} style={{...style, position:'relative', overflow:'hidden'}}>
          <img src={src} alt={alt} draggable={draggable} style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'inherit', objectPosition:'inherit'}}/>
          <img src={recoloredSrc} alt="" draggable={false} style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'inherit', objectPosition:'inherit', opacity:alpha/100}}/>
        </div>
      );
    }
    return <img src={recoloredSrc || (battleArt && !colors.some(Boolean) ? monsterBattleArtUrl(baseId, src) : src)} alt={alt} draggable={draggable} className={className} style={style}/>;
  }
  if (!masks || !colors.some(Boolean)) {
    return <img src={battleArt && !colors.some(Boolean) ? monsterBattleArtUrl(baseId, src) : src} alt={alt} draggable={draggable} className={className} style={style}/>;
  }
  if (!debugMaskPlacement) {
    const bakedUrl = bakeKey && baked.key === bakeKey ? baked.url : undefined;
    if (bakedUrl) return <img src={bakedUrl} alt={alt} draggable={draggable} className={className} style={style}/>;
    if (bakedUrl === undefined) {
      // ★新しい色を焼いているあいだは、同じ絵のひとつ前に焼いた絵を出し続ける(2026-10-23 社長「染色するときに色の変化の動きがかくつく」)。
      //   元の絵(src)へ戻していたため、色を変えるたびに「染めた絵 → 元の色 → 新しい色」と一瞬もどってチラついていた
      if (baked.url && baked.key && baked.key.startsWith(`${baseId}|${src}|`)) return <img src={baked.url} alt={alt} draggable={draggable} className={className} style={style}/>;
      return <img src={src} alt={alt} draggable={draggable} className={className} style={style}/>;
    }
  }
  return (
    <div className={className} style={{...style, position:'relative', overflow:'hidden'}}>
      <img src={src} alt={alt} draggable={draggable} style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'inherit', objectPosition:'inherit'}}/>
      {hues.map((_, idx) => (colors[idx] && masks[idx] && recolored[_recoloredKey(idx, colors[idx])]) ? (
        <img key={idx} src={recolored[_recoloredKey(idx, colors[idx])]} alt="" draggable={false} style={{
          position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'inherit', objectPosition:'inherit',
          WebkitMaskImage:`url(${masks[idx]})`, maskImage:`url(${masks[idx]})`,
          WebkitMaskSize:maskSize, maskSize:maskSize,
          WebkitMaskPosition:(placement && style.objectPosition) || 'center', maskPosition:(placement && style.objectPosition) || 'center',
          WebkitMaskRepeat:'no-repeat', maskRepeat:'no-repeat',
          opacity:colorAlphaOf(colors[idx])/100,
        }}/>
      ) : null)}
    </div>
  );
};
// 顔アイコン用の切り取り焼き: (染めた)全身絵から MONSTER_FACE_CROP の範囲だけを切り取った絵を blob: で返す。
// 染めの材料は DyedMonsterImage と同じ控え(マスク・染め直し・焼き)を通すので、部位の色は全身表示と必ず一致する。
// 控えの持ち方も焼きと同じ(名前で引き、古いものから捨てる。表示中の絵は使う側が retain する)。
// 失敗したら null を返し、呼び出し側は今までの顔アイコンの出し方へ戻す
const FACE_BAKE_MAX_SIDE = 384;
const _faceBakeCache = new Map();
const bakeMonsterFaceImage = (baseId, src, masuColors) => {
  const crop = baseId ? MONSTER_FACE_CROP[baseId] : null;
  if (!crop || !src) return Promise.resolve(null);
  const colors = _dyedColorsOf(baseId, masuColors, src);
  const hasColor = colors.some(Boolean);
  const key = `face|${baseId}|${src}|${hasColor ? colors.join('|') : '-'}`;
  const hit = _faceBakeCache.get(key);
  if (hit) { _faceBakeCache.delete(key); _faceBakeCache.set(key, hit); return hit; }
  const promise = (async () => {
    try {
      if (typeof document === 'undefined') return null;
      let fullUrl = src;
      let overlay = null; // 部位の無い子の単色染めで、濃さが最大でないときだけ上に薄く重ねる
      if (hasColor) {
        const hues = MASU_COLOR_REGION_HUES[baseId] || [];
        if (hues.length) {
          const masks = await getDyeRegionMasks(baseId, src);
          if (!masks) return null;
          const wanted = colors.map((c, idx) => [idx, c]).filter(([, c]) => c);
          const entries = await Promise.all(wanted.map(([idx, c]) => Promise.resolve(getRecoloredImage(src, c, baseId, idx)).then((url) => [_recoloredKey(idx, c), url])));
          const bakedOf = _dyedBakeOf(baseId, src, colors, masks, Object.fromEntries(entries));
          if (!bakedOf.key || !bakedOf.layers) return null;
          fullUrl = await _bakeDyedLayers(bakedOf.key, src, bakedOf.layers);
          if (!fullUrl) return null;
        } else {
          const rec = await Promise.resolve(getRecoloredImage(src, colors[0], baseId, 0));
          if (!rec) return null;
          const alpha = colorAlphaOf(colors[0]);
          if (alpha < MASU_COLOR_ALPHA_MAX) overlay = { url: rec, alpha: alpha / 100 };
          else fullUrl = rec;
        }
      }
      _dyeBlobRetain(fullUrl);
      const base = await _loadArtImage(fullUrl).finally(() => _dyeBlobRelease(fullUrl));
      if (!base) return null;
      const natW = base.naturalWidth || base.width, natH = base.naturalHeight || base.height;
      if (!(natW > 0) || !(natH > 0)) return null;
      const sx = Math.round(crop[0] * natW), sy = Math.round(crop[1] * natH);
      const sw = Math.max(1, Math.round((crop[2] - crop[0]) * natW)), sh = Math.max(1, Math.round((crop[3] - crop[1]) * natH));
      const side = Math.max(1, Math.min(FACE_BAKE_MAX_SIDE, Math.max(sw, sh)));
      const out = document.createElement('canvas'); out.width = side; out.height = side;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(base, sx, sy, sw, sh, 0, 0, side, side);
      if (overlay) {
        const over = await _loadArtImage(overlay.url);
        if (!over) return null;
        ctx.globalAlpha = overlay.alpha;
        ctx.drawImage(over, sx, sy, sw, sh, 0, 0, side, side);
        ctx.globalAlpha = 1;
      }
      const blob = await _canvasPng(out);
      return blob && window.URL && typeof window.URL.createObjectURL === 'function' ? window.URL.createObjectURL(blob) : null;
    } catch (e) { return null; }
  })();
  _faceBakeCache.set(key, promise);
  while (_faceBakeCache.size > DYED_BAKE_CACHE_MAX) { const oldKey = _faceBakeCache.keys().next().value; const old = _faceBakeCache.get(oldKey); _faceBakeCache.delete(oldKey); _dyeBlobEvict(old); }
  // 焼けなかったものは控えに残さない(次に描くときにもう一度試す)
  promise.then((url) => { if (!url && _faceBakeCache.get(key) === promise) _faceBakeCache.delete(key); });
  return promise;
};
// 顔アイコンの表示部品。MONSTER_FACE_CROP に範囲がある種は、(染めた)全身絵から顔を切り取って出す。
// 範囲が無い種・切り取りを焼いている間・焼けなかったときは、今までどおりの出し方
// (染色ありは DyedMonsterImage、無染色は専用顔アイコン faceSrc)へ戻す。
// 切り取りには全身絵の大きさそろえ(monsterArtScale)は掛けない(範囲そのものが構図を決めるため)
const MonsterFaceImage = ({ baseId, src, faceSrc, masuColors, alt, className, style, draggable }) => {
  const crop = baseId ? MONSTER_FACE_CROP[baseId] : null;
  const colors = _dyedColorsOf(baseId, masuColors, src);
  const hasColor = colors.some(Boolean);
  const colorKey = colors.join('|');
  const faceKey = `${baseId}|${src}|${colorKey}`;
  const [face, setFace] = useState({ key: '', url: undefined });
  // 表示している切り取り絵は片づけない(控えから捨てられても、使い終わるまで残す)
  useEffect(() => {
    const url = face.url;
    if (!url) return undefined;
    _dyeBlobRetain(url);
    return () => _dyeBlobRelease(url);
  }, [face.url]);
  useEffect(() => {
    if (!crop || !src) return undefined;
    let cancelled = false;
    bakeMonsterFaceImage(baseId, src, masuColors).then((url) => { if (!cancelled) setFace({ key: faceKey, url: url || null }); });
    return () => { cancelled = true; };
  }, [baseId, src, colorKey]);
  const fallback = hasColor
    ? <DyedMonsterImage baseId={baseId} src={src} masuColors={masuColors} alt={alt} className={className} style={style} draggable={draggable}/>
    : <img src={faceSrc || src} alt={alt} draggable={draggable} className={className} style={style}/>;
  if (!crop) return fallback;
  const url = face.key === faceKey ? face.url : undefined;
  if (url) return <img src={url} alt={alt} draggable={draggable} className={className} style={style}/>;
  return fallback;
};
// 染め絵を先に作って、控え(マスク・染め直し・焼きのキャッシュ)へ入れておく先読み。
// 起動後の空き時間に自分のモンスターぶんを温めるのに使う(60-app の先読み)。
// いままでは色マスクだけを温めていたので、画面を開いたときに染め直しと焼きの実時間ぶん、
// 素の絵が見えていた(2026-11-18 染色の反映漏れの修正)。作り方は DyedMonsterImage と同じ控えを通す。
// 失敗しても困らないよう、成否だけを返す(呼び出し側は無視してよい)
const warmDyedMonsterImage = async (baseId, src, masuColors) => {
  try {
    if (!baseId || !src) return false;
    const colors = _dyedColorsOf(baseId, masuColors, src);
    if (!colors.some(Boolean)) return false;
    const hues = MASU_COLOR_REGION_HUES[baseId] || [];
    const wanted = colors.map((c, idx) => [idx, c]).filter(([, c]) => c);
    const entries = await Promise.all(wanted.map(([idx, c]) => Promise.resolve(getRecoloredImage(src, c, baseId, idx)).then((url) => [_recoloredKey(idx, c), url])));
    // 部位の無い子は、染め直しまでで温め終わり(出すときは colors[0] の染め絵をそのまま使う)
    if (!hues.length) return entries.some(([, url]) => !!url);
    const masks = await getDyeRegionMasks(baseId, src);
    if (!masks) return false;
    const { layers, key } = _dyedBakeOf(baseId, src, colors, masks, Object.fromEntries(entries));
    if (!key || !layers) return false;
    return !!(await _bakeDyedLayers(key, src, layers));
  } catch (_) { return false; }
};
// DyedMonsterImage と同じ絵(object-contain・部位マスク・濃さ)を、size×size の canvas 1枚へ焼く。
// モンヒロビートの演奏画面で使う(2026-09-25)。DOM のまま出すと、元絵(最大1024px)と
// 部位ごとの染め絵・マスクを何枚も重ねた要素になり、その要素を拡大・縮小するたびに
// 端末はマスクを掛け直して描き直す。演奏中は落ちてくるノーツの顔が毎フレーム大きくなるので、
// それがそのままカクつきになっていた(ユーザー報告「モンスターノーツを踏むと画面が飛ぶ」)。
// 焼いてしまえば、あとは小さな絵を1枚置くだけになる。
// 染め絵・マスクは DyedMonsterImage と同じキャッシュ(getRecoloredImage / getDyeRegionMasks)から取る。
// 読めなかったときは null を返す(呼び出し側は絵を出さないだけにする)。
const _loadArtImage = (url) => new Promise((resolve) => {
  if (!url || typeof window === 'undefined' || !window.Image) { resolve(null); return; }
  const img = new window.Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = url;
});
const _loadDyeArtImage = (url) => _loadArtImage(url); // 焼くときの読み込み(_bakeDyedMonsterCanvasRaw の中で名前を借りるため)
const _drawContain = (ctx, img, size) => {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (!(w > 0 && h > 0)) return;
  const k = Math.min(size / w, size / h), dw = w * k, dh = h * k;
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
};
// 焼いた絵にも、同じ血統の立ち絵の大きさをそろえる倍率を掛ける(DOM の contain と同じ見え方。モンスターノーツ)
// spill で焼いた絵の、もとの正方形に対する広さ(体の真ん中から尻尾の先までの2倍。はみ出さない子は 1)
const monsterArtBakeSpill = (baseId, src) => {
  const place = monsterArtPlacementOf(src, true, monsterArtScaleOf(baseId, src, 'object-contain', null));
  if (!place) return 1;
  const [x0, , x1, , a] = (typeof ART_CONTENT_BOXES === 'object' && ART_CONTENT_BOXES && ART_CONTENT_BOXES[_artKeyOf(src)]) || [0, 0, 1, 1, 1];
  return Math.max(1, Math.ceil(2 * Math.max(place.axis - x0, x1 - place.axis) * Math.min(1, a) * place.scale * 100) / 100);
};
// spill で焼いた絵を出す <img> の style。箱は前と同じ正方形のまま、広げたぶんだけ大きくして、前と同じ大きさ・場所に見せる
// max … すぐ横に字がある所の上限(尻尾の先が字にかからない大きさまで)
const monsterArtBakeStyle = (baseId, src, style = undefined, max = Infinity) => { const f = Math.min(max, monsterArtBakeSpill(baseId, src)); return f > 1 ? { ...(style || {}), scale: String(f) } : style; };
const bakeDyedMonsterCanvas = async (opts, size) => {
  const out = await _bakeDyedMonsterCanvasRaw(opts, size);
  const lineage = out && opts ? monsterArtScaleOf(opts.baseId, opts.src, 'object-contain', null) : null;
  // 体の真ん中も DOM と同じ所へ置く。plainPlace … ビートクエスト(出す側で寄せる)は今までの置き方のまま
  // 正方形の canvas からはみ出すと尻尾が切れるので、room 1 で収める。spill … 大きさは下げず、canvas を正方形のまま広げて描く(出す側は monsterArtBakeStyle で同じだけ大きくして戻す)
  const spill = opts && opts.spill && !opts.plainPlace ? monsterArtBakeSpill(opts.baseId, opts.src) : 1;
  const def = (out && opts && !opts.plainPlace && monsterArtPlacementOf(opts.src, true, lineage, spill)) || lineage;
  if (!def || typeof document === 'undefined') return out;
  const scaled = document.createElement('canvas');
  scaled.width = Math.round(out.width * spill); scaled.height = Math.round(out.height * spill);
  const sctx = scaled.getContext('2d');
  if (!sctx) return out;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  const w = out.width * def.scale, h = out.height * def.scale;
  sctx.drawImage(out, (scaled.width - w) / 2 + def.tx * out.width, (scaled.height - h) / 2 + def.ty * out.height, w, h);
  return scaled;
};
const _bakeDyedMonsterCanvasRaw = async ({ baseId, src, masuColors, loadedBase }, size) => {
  // 読んだ絵は ImageBitmap にしてから描き、焼き終えたら close() で手放す(2026-12-13 r1210-002 追記8)。
  //   <img> のまま canvas へ描くと、原寸の元絵・染め絵・型(1枚 3〜5MB)が canvas の側の「ほどいた絵の置き場」に残り続け、
  //   助手ライフの床のマスモン4体で約100MB が閉じても戻らなかった。描く画素と縮め方は同じ(焼いた絵は変わらない)
  const held = [];
  const _loadArtImage = async (url) => {
    // 顔の寸法を測った元絵があれば、同じ絵をもう一度読むのを省く。染め絵や型は従来どおり。
    const img = url === src && loadedBase ? loadedBase : await _loadDyeArtImage(url);
    if (!img || typeof window === 'undefined' || typeof window.createImageBitmap !== 'function') return img;
    try { const bmp = await window.createImageBitmap(img); held.push(bmp); return bmp; } catch (_) { return img; }
  };
  try {
    if (typeof document === 'undefined' || !src || !(size > 0)) return null;
    const px = Math.max(1, Math.round(size));
    const hues = MASU_COLOR_REGION_HUES[baseId];
    const rawColors = _dyeColorsForArt(baseId, src, masuColors) || [];
    const fallbackMap = MASU_COLOR_FALLBACK_REGION[baseId];
    const colors = (fallbackMap && hues) ? hues.map((_, idx) => _colorOrNone(rawColors[idx] || (fallbackMap[idx] !== undefined ? rawColors[fallbackMap[idx]] : rawColors[idx]))) : rawColors;
    const base = await _loadArtImage(src);
    if (!base) return null;
    const out = document.createElement('canvas');
    out.width = px; out.height = px;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (!hues || hues.length === 0) {
      const recoloredUrl = colors[0] ? await Promise.resolve(getRecoloredImage(src, colors[0], baseId, 0)) : null;
      _dyeBlobRetain(recoloredUrl);
      const recolored = recoloredUrl ? await _loadArtImage(recoloredUrl).finally(() => _dyeBlobRelease(recoloredUrl)) : null;
      const alpha = colorAlphaOf(colors[0]);
      if (recolored && alpha < MASU_COLOR_ALPHA_MAX) {
        _drawContain(ctx, base, px);
        ctx.globalAlpha = alpha / 100;
        _drawContain(ctx, recolored, px);
        ctx.globalAlpha = 1;
      } else {
        _drawContain(ctx, recolored || base, px);
      }
      return out;
    }
    const masks = colors.some(Boolean) ? await Promise.resolve(getDyeRegionMasks(baseId, src, null)) : null;
    _drawContain(ctx, base, px);
    if (!masks) return out;
    const layer = document.createElement('canvas');
    layer.width = px; layer.height = px;
    const lctx = layer.getContext('2d');
    if (!lctx) return out;
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = 'high';
    for (let idx = 0; idx < hues.length; idx++) {
      if (!colors[idx] || !masks[idx]) continue;
      const recoloredUrl = await Promise.resolve(getRecoloredImage(src, colors[idx], baseId, idx));
      if (!recoloredUrl) continue;
      _dyeBlobRetain(recoloredUrl);
      const [recolored, mask] = await Promise.all([_loadArtImage(recoloredUrl), _loadArtImage(masks[idx])]).finally(() => _dyeBlobRelease(recoloredUrl));
      if (!recolored || !mask) continue;
      // CSS の mask-image(アルファで切り抜く・mask-size:contain・中央)と同じことを canvas でする
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, px, px);
      _drawContain(lctx, recolored, px);
      lctx.globalCompositeOperation = 'destination-in';
      _drawContain(lctx, mask, px);
      lctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = colorAlphaOf(colors[idx]) / 100;
      ctx.drawImage(layer, 0, 0);
      ctx.globalAlpha = 1;
    }
    return out;
  } catch (e) {
    return null;
  } finally {
    held.forEach((bmp) => { try { bmp.close(); } catch (_) { /* 手放せなくても焼いた絵には関係しない */ } });
  }
};
// 種族チャレンジの全カードが使う、共通のモンスター絵の枠。
//
// 【なぜ共通部品にするか】
// これまでは MONSTER_ART_CONTAIN_IDS へモンスターIDを1体ずつ手で足す方式だったので、
// 新しいモンスターを追加するたびに書き忘れて頭や足が切れていた。
// ここでは baseId に関係なく必ず
//   ・固定サイズの枠
//   ・object-fit: contain（縦横比を変えず、枠へ全体を収める）
//   ・中央配置
// にするので、どのモンスターが増えても切れない。Base の <img> と
// マスモンの DyedMonsterImage のどちらも同じ規則で描く。
const MonsterArtFrame = ({ baseId, src, alt='', masuColors=null, className='', frameStyle=null, children=null }) => {
  // contain は inline style で指定する。className 側に object-cover が混ざっても
  // inline style が必ず勝つので、枠ごとに崩れることがない
  const fit = { width:'100%', height:'100%', objectFit:'contain', objectPosition:'center' };
  // 素の <img> のときも、同じ血統の立ち絵の大きさをそろえる倍率を掛ける(DyedMonsterImage は中で掛ける)
  const plainScale = Array.isArray(masuColors) ? null : monsterArtScaleOf(baseId, src, '', fit);
  const plainPlace = Array.isArray(masuColors) ? null : monsterArtPlacementOf(src, true, plainScale, 1); // この枠は切り取るので 1
  return (
    <span
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ ...(frameStyle||{}) }}
    >
      {Array.isArray(masuColors)
        ? <DyedMonsterImage artRoom={1} baseId={baseId} src={src} alt={alt} masuColors={masuColors} draggable={false} style={fit}/>
        : <img src={src} alt={alt} draggable={false} style={plainPlace ? monsterArtPlacementStyle(plainPlace, fit) : plainScale ? { ...fit, transform: monsterArtScaleTransform(plainScale) } : fit}/>}
      {children}
    </span>
  );
};
// 本番の染色モーダルとDebugで共有する色選択UI。色ID（元色=null、プリセット、カスタム）を
// そのまま受け渡し、表示側も共通のDyedMonsterImageへ渡すため、Debug専用の色変換を持たない。
// 部位の番号。タブは6つまで並べられるようにしておく(2026-10-27 社長「タブは6ぐらいまで置けるように」)
const DYE_REGION_LABELS = ['①','②','③','④','⑤','⑥','⑦','⑧'];
// 染色の画面(マスモンを染める)。部位ごとのタブで切り替え、1部位ずつ大きいボタンで色を選ぶ(2026-10-27 社長が案Cを選んだ)。
// 以前は小さな窓の中に、直径92pxの丸い顔アイコンと、全部位の色のボタン(29個×部位の数)が縦に積まれていて、
// モンスターが小さく、下の部位まで長く送る必要があった。いまは画面いっぱいに出し、上に全身・下に1部位ぶんの操作を置く。
// 保存の形(色idの配列)は変えない。濃さ・カスタム・「−」「＋」は DyeRegionColorControls のまま
// form / onFormChange: 変身前の姿がある子(monsterHasBeforeForm)だけ、上に「変身後/変身前」の切り替えを出す(2026-12-19 フロリエル)。
// rfc: 新しい見た目の時だけ '' を渡す(refreshCWindow())。石と金の見た目は 42-refresh-c-win.jsx の [data-rfc-dye]。渡さなければ今までの色のまま(ビートクエスト)
//   どちらの姿を染めているかは呼ぶ側が持ち、src(その姿の絵)と colors(その姿の5色)を替えて渡す。渡さなければ今までどおり
const DYE_FORM_ITEMS = [{ id: 'after', label: '変身後', attrs: { 'data-dye-form': 'after' } }, { id: 'before', label: '変身前', attrs: { 'data-dye-form': 'before' } }];
const DyeTabbedSheet = ({ baseId, src, name, colors, onChange, onCustom, title, plainTitle = false, onClose, footer, note, form = null, onFormChange = null, rfc, 'aria-label': ariaLabel }) => {
  const [region, setRegion] = useState(0);
  const regionCount = dyeRegionCountForArt(baseId, src);
  const current = Math.min(region, Math.max(0, regionCount - 1));
  // 部位の名前(助手のマスモンの表と共用)。タブに書くのは、部位が5つ以上で名前がどれも4字までのとき(2段・1つ70px前後に収まる)
  const partRows = DYE_V2_ON && typeof ASSISTANT_MASMON_DYE_PARTS !== 'undefined' ? ASSISTANT_MASMON_DYE_PARTS[baseId] : null;
  const partNames = Array.isArray(partRows) && partRows.length === regionCount && !isMonsterBeforeArt(baseId, src) ? partRows.map((x) => x[0]) : null;
  const tabNames = !!partNames && regionCount > 4 && partNames.every((n) => n.length <= 4);
  const showForm = !!(onFormChange && monsterHasBeforeForm(baseId) && typeof SegSwitch === 'function');
  // 変身前の絵を出すときは、その色を変身前の色として付けて渡す(染めの部品は変身前の絵に付けてある色だけを使う)
  const stageColors = isMonsterBeforeArt(baseId, src) ? withMonsterBeforeColors([], colors) : colors;
  return (
    <div data-dye-sheet data-rfc-dye={rfc} className="fixed inset-0 flex flex-col gap-2 bg-slate-950 px-3"
      style={{ position:'fixed', inset:0, zIndex:31500, paddingTop:'calc(0.75rem + env(safe-area-inset-top))', paddingBottom:'calc(1rem + env(safe-area-inset-bottom))' }}
      role="dialog" aria-modal="true" aria-label={ariaLabel || title}>
      <div className="w-full max-w-md [@media(orientation:landscape)_and_(max-height:500px)]:max-w-3xl mx-auto flex-1 min-h-0 flex flex-col gap-2">
        <div className="flex items-center justify-between shrink-0">
          <h3 className="text-sm font-black text-white">{plainTitle || rfc !== undefined ? null : '🎨 '}{title}</h3>
        </div>
        {/* 横向きの低い画面では、左に全身・右にタブと色のボタンを並べる(縦に積むと色が1段しか見えない) */}
        <div className="flex-1 min-h-0 flex flex-col gap-2 [@media(orientation:landscape)_and_(max-height:500px)]:flex-row">
        <div className="shrink-0 h-[42%] flex flex-col gap-1 [@media(orientation:landscape)_and_(max-height:500px)]:h-full [@media(orientation:landscape)_and_(max-height:500px)]:w-[42%]">
        {/* モンスターの全身 */}
        <div data-dye-stage className="relative flex-1 min-h-0 rounded-2xl bg-gradient-to-b from-fuchsia-950/60 to-slate-950 border border-fuchsia-400/30 flex items-center justify-center p-2">
          <DyedMonsterImage baseId={baseId} src={src} alt={name} masuColors={stageColors} draggable={false} className="w-full h-full object-contain"/>
        </div>
        {note}
        </div>
        <div className="flex-1 min-h-0 flex flex-col gap-2">
        {/* 染める姿の切り替え(変身前の姿がある子だけ)。染色もどき1個で、選んでいる側の姿だけが染まる */}
        {showForm && <SegSwitch data-dye-forms aria-label="染める姿" style={{ flexShrink: 0 }} items={DYE_FORM_ITEMS} value={form === 'before' ? 'before' : 'after'} onChange={(id) => { setRegion(0); onFormChange(id); }}/>}
        {/* 部位のタブ。6つでも縦320で読めるよう、番号と選んだ色の小さな丸だけにする(押せる高さ44px) */}
        {regionCount > 1 && (
          // 7つ以上は4つずつ2段、名前を書く5〜6つは3つずつ2段にする(1つの幅を56px近く残すため。ui-rules の「6つ以上は2段」)
          <div data-dye-tabs role="tablist" aria-label="染める部位" className={regionCount > 6 || tabNames ? `grid ${regionCount > 6 ? 'grid-cols-4' : 'grid-cols-3'} gap-1 shrink-0` : 'flex gap-1 shrink-0'}>
            {Array.from({ length: regionCount }, (_, i) => (
              <button key={i} type="button" role="tab" aria-selected={current === i} aria-label={`染色${DYE_REGION_LABELS[i] || i + 1}${partNames ? ` ${partNames[i]}` : ''}`} onClick={() => setRegion(i)}
                className={`flex-1 min-w-0 min-h-[44px] rounded-xl border font-black text-[15px] flex items-center justify-center gap-1 active:scale-95 ${current === i ? 'bg-fuchsia-600 border-fuchsia-300 text-white' : 'bg-slate-800 border-white/10 text-fuchsia-200'}`}>
                {tabNames
                  ? <span className="min-w-0 flex flex-col items-center leading-tight"><span className="text-[13px]">{DYE_REGION_LABELS[i] || i + 1}</span><span className="text-[11px] whitespace-nowrap">{partNames[i]}</span></span>
                  : <span>{DYE_REGION_LABELS[i] || i + 1}</span>}
                {colors[i] && colors[i] !== MASU_COLOR_KEEP && <span data-dye-tab-swatch className="inline-block w-2.5 h-2.5 shrink-0 rounded-full border border-white/50" style={{ background: getColorSwatchHex(colors[i]) }}/>}
              </button>
            ))}
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-y-auto mh-scroll">
          <DyeRegionColorControls baseId={baseId} count={regionCount} colors={colors} onChange={onChange} onCustom={onCustom} only={current} big names={partNames}/>
        </div>
        </div>
        </div>
        {footer}
      </div>
    </div>
  );
};
// only: その部位だけを出す(染色の画面の部位タブ) / big: 色のボタンを大きくする(高さ48px・色の名前10px)。
// どちらも省けば今までどおり(図鑑の「染めてみる」は全部位を並べる)
// count: 部位の数を絵ごとに替えるとき(変身前の絵。省けば種族の部位数)
const DyeRegionColorControls = ({ baseId, colors, onChange, onCustom, only = null, big = false, names = null, tone = 'pink', count = null }) => {
  const regionCount = Number.isInteger(count) && count > 0 ? count : dyeRegionCount(baseId);
  const regionLabels = DYE_REGION_LABELS;
  // 選択中のふちの色。モンサクでは「選択中=黄色ふち」の約束にそろえるため tone='yellow' を渡す(周回点検 第2回 低-7)
  const selCls = tone === 'yellow' ? 'border-yellow-300 ring-2 ring-yellow-300' : 'border-fuchsia-400 ring-2 ring-fuchsia-400';
  return <div className="space-y-2">{Array.from({length:regionCount},(_,i)=>i).filter(i=>only==null||i===only).map((idx)=>{ const from=DYE_V2_ON?(MASU_COLOR_FALLBACK_REGION[baseId]||{})[idx]:undefined; return (
    <div key={idx} className="bg-black/30 rounded-xl p-2 border border-white/5">
      <div className={names?'text-[12px] text-fuchsia-200 font-black mb-1':'text-[8px] text-fuchsia-300 font-black uppercase mb-1'}>{names&&names[idx]?`${regionLabels[idx]||idx+1} ${names[idx]}`:regionCount>1?`染色${regionLabels[idx]||idx+1}`:'染色'}</div>
      <div className={big?'grid grid-cols-5 gap-1 [&>button]:min-h-[48px] [&>button>span:last-child]:text-[10px] [&>button>span:first-child]:w-5 [&>button>span:first-child]:h-5':'grid grid-cols-6 gap-0.5'}>
        <button onClick={()=>onChange(idx,null)} className={`flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${!colors[idx]?selCls:'border-white/10'}`}><span className="w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center" style={{background:'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#ef4444)'}}><RotateCcw size={7}/></span><span className="text-[5.5px] font-black">{from!==undefined?`${regionLabels[from]}と同じ`:'元の色'}</span></button>
        {from!==undefined&&<button onClick={()=>onChange(idx,MASU_COLOR_KEEP)} className={`flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${colors[idx]===MASU_COLOR_KEEP?selCls:'border-white/10'}`}><span className="w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center" style={{background:'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#ef4444)'}}><RotateCcw size={7}/></span><span className="text-[5.5px] font-black">元の色</span></button>}
        {/* 色を選び直しても濃さは引き継ぐ(色だけ変えたいときに毎回つまみを直さなくてよいように) */}
        {Object.keys(MASU_COLOR_TARGET).map(colorId=><button key={colorId} onClick={()=>onChange(idx,withColorAlpha(colorId,colorAlphaOf(colors[idx])))} className={`flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${splitColorAlpha(colors[idx]).base===colorId?selCls:'border-white/10'}`}><span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{backgroundColor:MASU_COLOR_SWATCH[colorId]}}/><span className="text-[5.5px] font-black">{MASU_COLOR_LABELS[colorId]}</span></button>)}
        <button onClick={()=>onCustom(idx)} className={`flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${_parseCustomColorId(colors[idx])?selCls:'border-white/10'}`}><span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{background:_parseCustomColorId(colors[idx])?getColorSwatchHex(colors[idx]):'conic-gradient(#ef4444,#eab308,#22c55e,#06b6d4,#3b82f6,#d946ef,#ef4444)'}}/><span className="text-[5.5px] font-black">カスタム</span></button>
      </div>
      {/* 濃さ(透過率)。色を選んでいる部位にだけ出す。「元の色」には濃さの意味が無いため */}
      {colors[idx]&&colors[idx]!==MASU_COLOR_KEEP&&<div className="mt-1.5 flex items-center gap-2">
        <span className="text-[8px] font-black text-slate-300 shrink-0">濃さ</span>
        <input type="range" min={MASU_COLOR_ALPHA_MIN} max={MASU_COLOR_ALPHA_MAX} step={5} value={colorAlphaOf(colors[idx])}
          onChange={e=>onChange(idx,withColorAlpha(colors[idx],e.target.value))}
          aria-label={`染色${regionLabels[idx]||idx+1}の濃さ`} className="flex-1 min-w-0 min-h-[32px] accent-fuchsia-500 touch-none"/>
        <span className="text-[8px] font-black text-fuchsia-200 w-8 text-right shrink-0">{colorAlphaOf(colors[idx])}%</span>
      </div>}
      {/* 濃さも1ずつ動かせる(2026-10-27 社長。表の「濃さ100%」などにぴったり合わせるため)。押しっぱなしで続けて動く */}
      {/* 並びはカスタム色の「−」「+」と同じ全幅(左に「−」・中央に数字・右に「+」)。右寄せ(justify-end)にすると左が大きく空く。
          字の中央寄せは flex で明示する(.msx のボタン初期化 text-align:inherit に負けて「−」「+」が左端へ寄るため) */}
      {colors[idx]&&colors[idx]!==MASU_COLOR_KEEP&&<div data-dye-alpha-steppers className="mt-1 flex items-center gap-1.5">
        <RepeatStepButton data-dye-alpha-step="down" aria-label={`染色${regionLabels[idx]||idx+1}の濃さを1下げる`} disabled={colorAlphaOf(colors[idx])<=MASU_COLOR_ALPHA_MIN}
          onStep={()=>onChange(idx,withColorAlpha(colors[idx],colorAlphaOf(colors[idx])-1))}
          className="min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30">−</RepeatStepButton>
        <span className="min-w-0 flex-1 text-center text-[11px] font-black text-white tabular-nums">濃さ{colorAlphaOf(colors[idx])}%</span>
        <RepeatStepButton data-dye-alpha-step="up" aria-label={`染色${regionLabels[idx]||idx+1}の濃さを1上げる`} disabled={colorAlphaOf(colors[idx])>=MASU_COLOR_ALPHA_MAX}
          onStep={()=>onChange(idx,withColorAlpha(colors[idx],colorAlphaOf(colors[idx])+1))}
          className="min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30">+</RepeatStepButton>
      </div>}
    </div>
  );})}</div>;
};
// マスモンの全身表示は画面ごとにiconUrlへ切り替えず、通常表示と同じ立ち絵を使う。
// iconUrlしか持たない旧データも従来どおり表示できるようフォールバックは残す。
const masuDisplayImageUrl = (base) => base?.imgUrl || base?.iconUrl || '';
// 位置・大きさ・間隔は元画像全体を基準にした0〜1の正規化値だけを持つ。
// 表示先のCanvas寸法へ換算するのは描画時だけなので、透明余白を含む立ち絵でも各プレビューの同じ部位に重なる。
const makePatternLayer = (patch={}) => ({ pattern:'stripe', target:'all', color:'#38bdf8', opacity:55, size:0.08, spacing:0.16, rotation:0, x:0.5, y:0.5, placed:true, visible:true, ...patch });
const makePatternSettings = () => ({
  mode:'all',
  // デバッグ画面へ入った直後と初期化後は、素の立ち絵から始める。
  // レイヤー自体は残すことで、模様を選んだ瞬間から各方式を編集できるようにする。
  fullPattern:makePatternLayer({pattern:'none'}),
  regionPatterns:{0:makePatternLayer({pattern:'none',target:'1'}),1:makePatternLayer({pattern:'none',target:'2'}),2:makePatternLayer({pattern:'none',target:'3'}),3:makePatternLayer({pattern:'none',target:'4'}),4:makePatternLayer({pattern:'none',target:'5'})},
  decals:[],
  selectedLayer:'full',
});
const MASU_PATTERN_REPEAT_OPTIONS = [['stripe','縞模様'],['dot','水玉'],['leopard','ヒョウ柄'],['camouflage','迷彩'],['check','チェック柄'],['scale','鱗'],['honeycomb','ハニカム'],['lightning_repeat','雷模様'],['flame_repeat','炎模様'],['wave','波模様'],['crack','ひび割れ'],['star_repeat','星柄'],['heart_repeat','ハート柄'],['paw_repeat','肉球柄'],['rune_repeat','魔法文字'],['digital','デジタル柄']];
const MASU_PATTERN_POINT_OPTIONS = [['star','星'],['heart','ハート'],['scar','傷跡'],['paw','肉球'],['crown','王冠'],['flame','炎'],['lightning','雷'],['moon','月'],['sun','太陽'],['magic_circle','魔法陣'],['skull','ドクロ'],['wing','羽'],['number','数字'],['alphabet','アルファベット']];
const MASU_PATTERN_PRESET_COLORS = ['#38bdf8','#ef4444','#f59e0b','#22c55e','#a855f7','#ec4899','#f8fafc','#1f2937'];
// デバッグ画面だけで使う模様レイヤー。Canvasへ描き、保存データや元画像には触れない。
const MasuPatternLayer = ({ baseId, src, settings }) => {
  const canvasRef = useRef(null);
  const [displaySize,setDisplaySize]=useState({width:0,height:0});
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    const update=()=>{const rect=canvas.getBoundingClientRect();const next={width:Math.max(1,rect.width),height:Math.max(1,rect.height)};setDisplaySize(prev=>Math.abs(prev.width-next.width)<.5&&Math.abs(prev.height-next.height)<.5?prev:next);};
    update();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
    observer?.observe(canvas);
    window.addEventListener('resize',update);
    return()=>{observer?.disconnect();window.removeEventListener('resize',update);};
  },[]);
  useEffect(() => {
    const canvas=canvasRef.current;
    if (!canvas || !src || settings.pattern==='none') { const ctx=canvas?.getContext('2d'); if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height); return; }
    let cancelled=false;
    const loadImage=url=>new Promise(resolve=>{const img=new window.Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=url;});
    (async()=>{
      const body=await loadImage(src);
      const masks=settings.target==='all'?null:await Promise.resolve(getDyeRegionMasks(baseId,src));
      const maskUrl=masks?.[Math.max(0,Number(settings.target)-1)];
      const mask=maskUrl?await loadImage(maskUrl):body;
      if(cancelled||!body||!mask)return;
      // CSS表示寸法とは別にDPR込みの内部解像度を持つ。元画像寸法固定のCanvasを
      // 横長プレビューへCSSで変形していた旧経路と違い、各表示先で一度だけ最終解像度へ縮小する。
      const dpr=Math.max(1,window.devicePixelRatio||1);
      const w=Math.max(1,Math.round(displaySize.width*dpr)),h=Math.max(1,Math.round(displaySize.height*dpr));
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');if(!ctx)return;
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.clearRect(0,0,w,h);ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,settings.opacity/100));ctx.fillStyle=settings.color;ctx.strokeStyle=settings.color;
      // object-fit:containの立ち絵と同じ矩形へ座標・寸法をDPR単位で合わせる。
      const bodyW=body.naturalWidth||body.width,bodyH=body.naturalHeight||body.height,fit=Math.min(w/bodyW,h/bodyH);
      const drawW=bodyW*fit,drawH=bodyH*fit,offsetX=(w-drawW)/2,offsetY=(h-drawH)/2;
      const point=settings.mode==='point';ctx.translate(offsetX+settings.x*drawW,offsetY+settings.y*drawH);ctx.rotate(settings.rotation*Math.PI/180);
      const basis=Math.min(drawW,drawH),unit=Math.max(1,basis*settings.spacing),motif=Math.max(1,basis*settings.size),extent=Math.hypot(drawW,drawH)*1.5;
      const star=(x,y,r)=>{ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r,px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();};
      const heart=(x,y,r)=>{ctx.beginPath();ctx.moveTo(x,y+r*.8);ctx.bezierCurveTo(x-r*1.4,y-r*.1,x-r*.8,y-r,x,y-r*.35);ctx.bezierCurveTo(x+r*.8,y-r,x+r*1.4,y-r*.1,x,y+r*.8);ctx.fill();};
      const paw=(x,y,r)=>{ctx.beginPath();ctx.ellipse(x,y+r*.25,r*.65,r*.52,0,0,Math.PI*2);ctx.fill();for(let i=-1.5;i<=1.5;i++){ctx.beginPath();ctx.arc(x+i*r*.38,y-r*.48-Math.abs(i)*r*.05,r*.22,0,Math.PI*2);ctx.fill();}};
      const tile=(draw)=>{for(let yy=-extent;yy<=extent;yy+=unit)for(let xx=-extent;xx<=extent;xx+=unit)draw(xx+((Math.round(yy/unit)&1)*unit*.5),yy);};
      if(point){
        if(!settings.placed){ctx.restore();return;}
        const r=motif*2.2,p=settings.pattern;ctx.lineWidth=Math.max(1,r*.12);ctx.lineCap='round';ctx.lineJoin='round';
        if(p==='star')star(0,0,r);else if(p==='heart')heart(0,0,r);else if(p==='paw')paw(0,0,r);else if(p==='number'||p==='alphabet'){ctx.font=`900 ${r*2}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p==='number'?'7':'M',0,0);}else if(p==='moon'){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(r*.45,-r*.2,r*.85,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation='source-over';}else if(p==='sun'){ctx.beginPath();ctx.arc(0,0,r*.55,0,Math.PI*2);ctx.fill();for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.75,Math.sin(a)*r*.75);ctx.lineTo(Math.cos(a)*r*1.2,Math.sin(a)*r*1.2);ctx.stroke();}}else if(p==='magic_circle'){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();star(0,0,r*.72);}else if(p==='crown'){ctx.beginPath();ctx.moveTo(-r,r*.65);ctx.lineTo(-r,-r*.55);ctx.lineTo(-r*.35,0);ctx.lineTo(0,-r*.8);ctx.lineTo(r*.35,0);ctx.lineTo(r,-r*.55);ctx.lineTo(r,r*.65);ctx.closePath();ctx.fill();}else if(p==='skull'){ctx.beginPath();ctx.arc(0,-r*.15,r*.75,0,Math.PI*2);ctx.fill();ctx.fillRect(-r*.45,r*.35,r*.9,r*.55);}else if(p==='lightning'){ctx.beginPath();ctx.moveTo(r*.15,-r);ctx.lineTo(-r*.65,r*.1);ctx.lineTo(-r*.05,r*.05);ctx.lineTo(-r*.25,r);ctx.lineTo(r*.7,-r*.25);ctx.lineTo(r*.1,-r*.15);ctx.closePath();ctx.fill();}else if(p==='flame'){ctx.beginPath();ctx.moveTo(0,r);ctx.bezierCurveTo(-r*1.1,r*.3,-r*.35,-r*.25,0,-r);ctx.bezierCurveTo(r*.15,-r*.2,r*1.1,r*.25,0,r);ctx.fill();}else {ctx.beginPath();ctx.moveTo(-r,-r*.65);ctx.quadraticCurveTo(0,-r*.15,r,-r*.7);ctx.quadraticCurveTo(r*.15,0,r,r*.75);ctx.quadraticCurveTo(0,r*.2,-r,r*.65);ctx.stroke();}
      }else if(settings.pattern==='stripe'){
        ctx.lineWidth=motif;for(let x=-extent;x<=extent;x+=unit){ctx.beginPath();ctx.moveTo(x,-extent);ctx.lineTo(x,extent);ctx.stroke();}
      }else if(settings.pattern==='dot'||settings.pattern==='leopard'){
        for(let y=-extent;y<=extent;y+=unit)for(let x=-extent;x<=extent;x+=unit){const offset=(Math.round(y/unit)&1)*unit*.5,r=motif*(settings.pattern==='dot'?0.5:0.65);ctx.lineWidth=Math.max(1,motif*.18);ctx.beginPath();ctx.arc(x+offset,y,r,0,Math.PI*2);settings.pattern==='dot'?ctx.fill():ctx.stroke();if(settings.pattern==='leopard'){ctx.beginPath();ctx.arc(x+offset+r*.25,y-r*.1,r*.48,0,Math.PI*2);ctx.stroke();}}
      }else if(settings.pattern==='star_repeat'){tile((x,y)=>star(x,y,motif*.5));
      }else if(settings.pattern==='heart_repeat'){tile((x,y)=>heart(x,y,motif*.5));
      }else if(settings.pattern==='paw_repeat'){tile((x,y)=>paw(x,y,motif*.5));
      }else if(settings.pattern==='crack'){
        ctx.lineWidth=Math.max(1,motif*.18);for(let y=-extent;y<=extent;y+=unit)for(let x=-extent;x<=extent;x+=unit){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+motif*.45,y+motif*.65);ctx.lineTo(x-motif*.25,y+motif*1.2);ctx.lineTo(x+motif*.6,y+motif*2);ctx.stroke();ctx.beginPath();ctx.moveTo(x+motif*.45,y+motif*.65);ctx.lineTo(x+motif*1.1,y+motif);ctx.stroke();}
      }else if(settings.pattern==='check'||settings.pattern==='digital'){tile((x,y)=>ctx.fillRect(x-motif*.45,y-motif*.45,motif*(settings.pattern==='digital'?.9:1.6),motif*(settings.pattern==='digital'?.45:1.6)));}
      else if(settings.pattern==='wave'||settings.pattern==='scale'){ctx.lineWidth=Math.max(1,motif*.16);tile((x,y)=>{ctx.beginPath();ctx.arc(x,y,motif*.65,0,Math.PI);ctx.stroke();});}
      else if(settings.pattern==='honeycomb'){ctx.lineWidth=Math.max(1,motif*.14);tile((x,y)=>{ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,px=x+Math.cos(a)*motif*.55,py=y+Math.sin(a)*motif*.55;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.stroke();});}
      else if(settings.pattern==='rune_repeat'){ctx.font=`900 ${motif}px serif`;ctx.textAlign='center';tile((x,y)=>ctx.fillText('ᚱ',x,y));}
      else if(settings.pattern==='camouflage'){tile((x,y)=>{ctx.beginPath();ctx.ellipse(x,y,motif*.75,motif*.4,(x+y)%2,0,Math.PI*2);ctx.fill();});}
      else if(settings.pattern==='lightning_repeat'||settings.pattern==='flame_repeat'){ctx.lineWidth=Math.max(1,motif*.25);tile((x,y)=>{ctx.beginPath();ctx.moveTo(x-motif*.4,y-motif*.5);ctx.lineTo(x+motif*.15,y);ctx.lineTo(x-motif*.1,y+motif*.55);ctx.stroke();});}
      ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,offsetX,offsetY,drawW,drawH);ctx.globalCompositeOperation='source-over';
    })();
    return()=>{cancelled=true;};
  },[baseId,src,displaySize.width,displaySize.height,settings.mode,settings.pattern,settings.target,settings.color,settings.opacity,settings.size,settings.spacing,settings.rotation,settings.x,settings.y,settings.placed]);
  return <canvas ref={canvasRef} aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none'}}/>;
};
const patternLayers = settings => [settings.fullPattern&&{...settings.fullPattern,_key:'full'},...Object.entries(settings.regionPatterns||{}).map(([key,value])=>value&&({...value,_key:`region:${key}`})),...(settings.decals||[]).map(value=>({...value,mode:'point',target:'all',placed:true,_key:`decal:${value.id}`}))].filter(layer=>layer&&layer.visible!==false);
const PatternedMasuImage = ({ masu, base, colors, settings, className='' }) => <div className={className} style={{position:'relative',overflow:'hidden'}}><DyedMonsterImage artRoom={1} baseId={masu.baseId} src={masuDisplayImageUrl(base)} alt={masu.name} masuColors={colors} className="w-full h-full object-contain"/>{patternLayers(settings).map(layer=><MasuPatternLayer key={layer._key} baseId={masu.baseId} src={masuDisplayImageUrl(base)} settings={layer}/>)}</div>;
const PatternPlacementPreview = ({ masu, base, colors, settings, selectedDecal, onSelectDecal, onChangeDecal, onAddDecal, className='' }) => {
  const pointers=useRef(new Map()),gesture=useRef(null);
  const point=e=>{const r=e.currentTarget.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};};
  const down=e=>{if(settings.mode!=='point')return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);pointers.current.set(e.pointerId,p);const ps=[...pointers.current.values()];if(ps.length===1){const hit=[...(settings.decals||[])].reverse().find(d=>d.visible!==false&&Math.hypot(d.x-p.x,d.y-p.y)<Math.max(.055,d.size*2.8));const decal=hit||selectedDecal;if(hit)onSelectDecal(hit.id);if(!decal){onAddDecal(p);return;}if(!hit)onChangeDecal(decal.id,{x:p.x,y:p.y});gesture.current={id:decal.id,x:hit?decal.x:p.x,y:hit?decal.y:p.y,start:p,moved:false};}else if(ps.length===2&&selectedDecal){gesture.current={id:selectedDecal.id,size:selectedDecal.size,rotation:selectedDecal.rotation,distance:Math.hypot(ps[1].x-ps[0].x,ps[1].y-ps[0].y),angle:Math.atan2(ps[1].y-ps[0].y,ps[1].x-ps[0].x)};}};
  const move=e=>{if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,point(e));const ps=[...pointers.current.values()],g=gesture.current;if(!g)return;if(ps.length===1&&g.start){const dx=ps[0].x-g.start.x,dy=ps[0].y-g.start.y;g.moved=g.moved||Math.hypot(dx,dy)>.005;onChangeDecal(g.id,{x:Math.max(0,Math.min(1,g.x+dx)),y:Math.max(0,Math.min(1,g.y+dy))});}else if(ps.length===2&&g.distance){const distance=Math.hypot(ps[1].x-ps[0].x,ps[1].y-ps[0].y),angle=Math.atan2(ps[1].y-ps[0].y,ps[1].x-ps[0].x);onChangeDecal(g.id,{size:Math.max(.02,Math.min(.25,g.size*distance/g.distance)),rotation:g.rotation+(angle-g.angle)*180/Math.PI});}};
  const up=e=>{pointers.current.delete(e.pointerId);gesture.current=null;};
  return <div className={className} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{position:'relative',overflow:'hidden',touchAction:settings.mode==='point'?'none':'auto',cursor:settings.mode==='point'?'crosshair':'default'}}><PatternedMasuImage masu={masu} base={base} colors={colors} settings={settings} className="w-full h-full"/>{selectedDecal&&settings.mode==='point'&&<span aria-hidden="true" style={{position:'absolute',left:`${selectedDecal.x*100}%`,top:`${selectedDecal.y*100}%`,width:`${Math.max(24,selectedDecal.size*520)}px`,height:`${Math.max(24,selectedDecal.size*520)}px`,transform:'translate(-50%,-50%)',border:'2px dashed #67e8f9',borderRadius:'50%',pointerEvents:'none'}}/>}</div>;
};
// カードやアイテムの icon 欄には「絵文字1文字」と「画像」が混在している。
// 2026年8月に画像を base64 の埋め込みから images/ 以下のPNGファイルへ移したため、
// 「data: で始まるかどうか」では画像だと判定できなくなり、アシストカードや
// ブリーダーの教えのアイコンがパスの文字列のまま画面に出る不具合を出した。
// 判定はこの1か所に集約し、以後どちらの形でも画像として扱えるようにする。
const isImageIconValue = (v) => typeof v === 'string' && (v.startsWith('images/') || v.startsWith('data:') || /^https?:\/\//.test(v));
// ききの元画像は全身を含むため、アシストカードで使う丸アイコンだけ顔へ寄せる。
// 同じ画像を使うプロフィール用アイコンは別IDなので、従来のプロフィール構図を維持する。
const KIKI_FACE_ICON_ADJUSTMENT = Object.freeze({ scale:2.37, x:0, y:19 });
const iconAdjustmentTransformStyle = ({ scale=1, x=0, y=0 }={}) => ({ transform:`translate(${x}%, ${y}%) scale(${scale})`, transformOrigin:'center center' });
const ASSIST_CARD_ICON_STYLES = Object.freeze({
  kiki: KIKI_FACE_ICON_ADJUSTMENT,
});
const AssistCardIcon = ({ icon, cardId, className='', style }) => (
  <span aria-hidden="true" style={style} className={`relative overflow-hidden rounded-full inline-block shrink-0 align-middle ${className}`}><img src={icon} alt="" draggable={false} style={monsterArtStyle(icon, {WebkitTouchCallout:'none',WebkitUserSelect:'none',userSelect:'none',pointerEvents:'none',...iconAdjustmentTransformStyle(ASSIST_CARD_ICON_STYLES[cardId])}, "absolute inset-0 w-full h-full object-contain", 1)} className="absolute inset-0 w-full h-full object-contain"/></span>
);
// 全画面演出(effect)の見た目。種類ごとの大きさ・光り方・色をここ1か所にまとめる。
// 以前は表示側のJSXへ `effect.type==='unique'?…:(effect.type==='enhance'?…:…)` を
// 4か所へ書き並べていたため、種類を1つ足すだけで同じ三項演算子を全部直す必要があった。
//
// transcendEnhance(超越強化)は通常強化(enhance)を土台に、一段強い光と大きさにしてある。
// 超越強化は確定しても何も起きず、通常強化だけが全画面演出を持っていた
// (2026-09-12・ユーザー指摘「超越強化が音もなく地味。普通の強化と同じかそれより派手めにして」)。
// 超越強化の演出を出しておく長さ。通常強化(1200ms)より少し長く取って、
// 上がった項目を読み終えられるようにする
const TRANSCEND_ENHANCE_FX_MS = 1600;
const EFFECT_VISUALS = {
  unique: {
    size: '180px', emoji: '128px', icon: 60,
    throb: 'specialThrob 500ms ease-in-out infinite',
    glow: 'drop-shadow-[0_0_45px_rgba(168,85,247,0.95)]',
    label: 'text-purple-100 bg-purple-600/30 border-purple-400/60 drop-shadow-[0_0_20px_rgba(168,85,247,0.8)]',
    sub: 'text-indigo-400',
  },
  enhance: {
    size: '160px', emoji: '120px', icon: 48,
    throb: 'specialThrob 500ms ease-in-out infinite',
    glow: 'drop-shadow-[0_0_45px_rgba(251,191,36,0.9)]',
    label: 'text-amber-100 bg-amber-600/30 border-amber-400/60 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]',
    sub: 'text-amber-300',
  },
  transcendEnhance: {
    size: '184px', emoji: '134px', icon: 58,
    throb: 'mhTranscendFxThrob 620ms ease-in-out infinite',
    glow: 'drop-shadow-[0_0_55px_rgba(253,230,138,0.95)]',
    label: 'text-amber-50 bg-gradient-to-r from-amber-500/40 via-pink-500/35 to-sky-500/35 border-amber-200/70 drop-shadow-[0_0_24px_rgba(253,230,138,0.9)]',
    sub: 'text-amber-200',
  },
};
const EFFECT_VISUAL_DEFAULT = Object.freeze({
  size: '150px', emoji: '112px', icon: 48, throb: undefined,
  glow: 'drop-shadow-[0_0_50px_rgba(255,255,255,0.4)]',
  label: 'text-white bg-white/10 border-white/20', sub: 'text-indigo-400',
});
const effectVisual = (type) => EFFECT_VISUALS[type] || EFFECT_VISUAL_DEFAULT;

// 札の小さな丸(64px 以下)に出す絵が、モンスターの立ち絵そのもの(1000px 前後)なら、小さい版(MONSTER_THUMBS)にする
//   (2026-12-10 r1210-002 戦いの手札の 26px の丸に立ち絵がそのまま展開されていた)。立ち絵でない絵はそのまま
let _monsterIdByImgUrl = null;
const cardIconDrawUrl = (icon, sizePx) => {
  if (!(Number(sizePx) <= 64) || typeof MONSTER_THUMBS !== 'object' || !MONSTER_THUMBS) return icon;
  if (!_monsterIdByImgUrl) {
    _monsterIdByImgUrl = new Map();
    const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
    for (const m of Object.values(all)) if (m && m.imgUrl && m.id && !_monsterIdByImgUrl.has(m.imgUrl)) _monsterIdByImgUrl.set(m.imgUrl, m.id);
  }
  const id = _monsterIdByImgUrl.get(icon);
  return (id && MONSTER_THUMBS[id]) || icon;
};
// icon欄が画像なら<img>、絵文字ならそのまま返す。sizePxは画像のときの表示サイズ
const cardIconNode = (icon, sizePx, cardId) => isImageIconValue(icon)
  ? (ASSIST_CARD_ICON_STYLES[cardId]
    ? <AssistCardIcon icon={icon} cardId={cardId} style={{width:sizePx,height:sizePx}}/>
    : <img src={cardIconDrawUrl(icon, sizePx)} alt="" draggable={false} style={monsterArtStyle(cardIconDrawUrl(icon, sizePx), {width:sizePx,height:sizePx,WebkitTouchCallout:'none',WebkitUserSelect:'none',userSelect:'none',pointerEvents:'none'})} className={`rounded-full ${monsterArtUrlNeedsContain(icon)?'object-contain':'object-cover'} inline-block shrink-0`}/>)
  : icon;
