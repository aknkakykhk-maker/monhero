// ===== 事件簿の影絵の絵(2026-12-01) =====
//   社長「既存の画像をただシルエットにするんじゃなくて形を模倣して新たにシルエットを作ることはできる？」→ 社長が画像生成(チャッピー)で
//   場面の姿勢どおりの色付きの絵を作り、白い背景を切り抜いた物(images/story-sil/・tools/art/sil-cutout.py)。画面では1色に塗って影絵にする。
//   色を塗るのは SVG の filter(XmasNovelSilDefs): 絵の形(透けていない所)だけを1色にする。CSS は filter: url(#mh-nv-sil-pink) など
//   元絵: tools/art-sources/promo/xmas-2026/received/silhouette/(頼み文 docs/progress/xmas-silhouette-*-chappy.md)

// ---- ピンクのしおりの話「影だけの夜」: 2人の絵 ----
//   src … 絵のパス(検査 image-asset-check が字のままのパスで使っているかを見るので、つなげて作らない) / who … 絵に描かれている人(この人が話す行は、この絵のまま)
const XMAS_NOVEL_PINK_ART = Object.freeze({
  mask: { src: 'images/story-sil/pink_01_erubin_shirase_mask.png', who: ['erubin', 'shirase'], tone: true }, // 仮面ごしに見つめる
  kiss: { src: 'images/story-sil/pink_02_erubin_shirase_kiss.png', who: ['erubin', 'shirase'], tone: true }, // 仮面を下げて、口づけ
  lean: { src: 'images/story-sil/pink_03_erubin_shirase_lean.png', who: ['erubin', 'shirase'], tone: true }, // 胸に額を寄せる
  shoulder: { src: 'images/story-sil/pink_04_dra_kuroba_shoulder.png', who: ['dra', 'kuroba'], tone: true }, // 毛布を分けて、肩を寄せて座る
  cheek: { src: 'images/story-sil/pink_05_dra_kuroba_cheek.png', who: ['dra', 'kuroba'], tone: true }, // 丸い頬へかがむ
  topple: { src: 'images/story-sil/pink_06_dra_kuroba_topple.png', who: ['dra', 'kuroba'], tone: true }, // 支えをなくして横に倒れる
  candle: { src: 'images/story-sil/pink_07_haitani_ichika_candle.png', who: ['haitani', 'ichika'], tone: true }, // ろうそくで鍵盤を照らす
  hand: { src: 'images/story-sil/pink_08_haitani_ichika_hand.png', who: ['haitani', 'ichika'], tone: true }, // 手袋を外して、指先へ
  tiptoe: { src: 'images/story-sil/pink_09_haitani_ichika_cheek.png', who: ['haitani', 'ichika'], tone: true }, // 背伸びして頬へ
  // ももすけ×もちまるの3枚は、もちまるの正しい形で描き直した版(_v2・2026-12-01 社長)。抱く絵と毛布の絵は1色だと人どうしがくっつくので、
  //   濃淡の絵(tone: 元絵の線を濃く・もちまるの甲羅とくちばしを白く・tools/art/sil-cutout.py --lines)にして、画面で桃色の濃淡に置き換える
  hug: { src: 'images/story-sil/pink_10_momosuke_mochimaru_hug_v2.png', who: ['momosuke', 'mochimaru'], tone: true }, // 毛布にくるまって、ぎゅっと抱える
  pile: { src: 'images/story-sil/pink_11_momosuke_mochimaru_pile_v2.png', who: ['momosuke', 'mochimaru', 'kiki', 'atsu', 'myua'], tone: true }, // 毛布のかたまり
  kagami: { src: 'images/story-sil/pink_12_mochimaru_kagami_v2.png', who: ['mochimaru'] }, // 鏡もちにされる
});
//   場面ごとに、地の文の言葉 → 出す絵。その地の文から次に当たる地の文までこの絵(null で消す)。上から順に1つめに当たった物
const XMAS_NOVEL_PINK_CUES = Object.freeze({
  'SK-E1': [[/窓辺の影は、えるびんと白瀬/, 'mask'], [/仮面を顔の前に上げた/, 'mask'], [/カーテンのこちら側/, 'mask']],
  'END-S1': [[/カメラを下ろした/, 'mask'], [/影が、ゆっくり重なった/, 'kiss'], [/額だけを残して/, 'lean'], [/カーテンのこちら側/, 'lean'], [/明け方|灯りが戻|写真は1枚も/, null]],
  'END-S2': [[/ばっと離れた/, 'mask'], [/仮面は、白瀬の手/, 'mask'], [/集合写真|焼き増し/, null]],
  'SK-D1': [[/暖炉の前の影は、ドラと黒羽/, 'shoulder'], [/肩と肩が、くっついた/, 'shoulder']],
  'END-S3': [[/2つの影を壁に映して/, 'shoulder'], [/ドラの影のほうへ、かがんだ/, 'cheek'], [/毛布の半分/, 'shoulder'], [/次の朝/, null]],
  'END-S4': [[/横に倒れた/, 'topple'], [/灯りが戻った/, null]],
  'SK-H1': [[/ピアノのそばの影は、灰谷とイチーカ/, 'candle']],
  'END-S5': [[/ピアノが鳴った/, 'candle'], [/手袋を片方ずつ外した/, 'hand'], [/頬に/, 'tiptoe'], [/背中を向けて立って/, 'tiptoe'], [/次の朝|その日いちにち/, null]],
  'END-S6': [[/手袋を片方だけ持ったまま/, 'hand'], [/ただ並んでいるだけ/, 'candle'], [/次の朝/, null]],
  'SK-M1': [[/ふわふわの耳の影と/, 'hug']],
  'END-S7': [[/両腕でぎゅっと抱えて/, 'hug'], [/毛布のかたまり/, 'pile'], [/毛布の反対側/, 'hug']],
  'END-S8': [[/白っぽい何か|鏡もち/, 'kagami'], [/もちまるのおやつ/, null]],
});
// 前の影(名前の無い丸い人影)のままにする場面(今は無し。絵の描き直し待ちのときに足す)
const XMAS_NOVEL_PINK_OLD_SCENES = Object.freeze([]);
// いまの行で出す2人の絵(無ければ null)。場面の頭から、いまの行までの地の文を順に見る
const xmasNovelPinkTabOf = (scene, row) => {
  const cues = scene && scene.pink && XMAS_NOVEL_PINK_CUES[scene.id];
  if (!cues || !row || !Array.isArray(scene.rows)) return null;
  let cur = null;
  for (const r of scene.rows) {
    if (r && r.t === 'band') {
      const hit = cues.find(([re]) => re.test(String(r.x || '')));
      if (hit) cur = hit[1];
    }
    if (r === row) break;
  }
  const a = cur ? XMAS_NOVEL_PINK_ART[cur] : null;
  return a ? { key: cur, src: a.src, who: a.who, tone: !!a.tone } : null;
};
// 2人の絵を出す行か(地の文の行・絵の中の人が話す行)
const xmasNovelPinkTabFor = (scene, row) => {
  const t = xmasNovelPinkTabOf(scene, row);
  if (!t) return null;
  if (row.t === 'band') return t;
  if (row.t === 'line' && row.w && t.who.includes(row.w)) return t;
  return null;
};

// 絵の形を塗る filter(読む画面に1つ置く)。2026-12-01 社長「ピンクのシルエットはもっと大人びた感じに」:
//   明るい桃色のベタ塗りをやめ、深いローズ〜ワインの色。中は少し透かす(カーテン越しの影)。縁の淡い桃色の光は CSS の drop-shadow
//   pink … 立ち絵(話し手)を深いローズ1色に / pinktone … 濃淡の絵(2人の絵)を「地=深いローズ・線=淡い桃色の細い光・もちまるの目じるし=深いワイン」に
const XmasNovelSilDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true" data-xmas-novel-sil-defs>
    <filter id="mh-nv-sil-pink" colorInterpolationFilters="sRGB"><feFlood floodColor="#6a1f3a" floodOpacity="0.88" /><feComposite in2="SourceAlpha" operator="in" /></filter>
    <filter id="mh-nv-sil-pinktone" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="-0.491 -0.491 -0.491 0 1.585  -0.518 -0.518 -0.518 0 1.37  -0.518 -0.518 -0.518 0 1.47  0 0 0 0.88 0" /></filter>
    <filter id="mh-nv-sil-black" colorInterpolationFilters="sRGB"><feFlood floodColor="#030204" /><feComposite in2="SourceAlpha" operator="in" /></filter>
  </svg>
);
