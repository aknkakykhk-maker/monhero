// ===== 事件簿の影絵の絵(2026-12-01) =====
//   社長「既存の画像をただシルエットにするんじゃなくて形を模倣して新たにシルエットを作ることはできる？」→ 社長が画像生成(チャッピー)で
//   場面の姿勢どおりの色付きの絵を作り、白い背景を切り抜いた物(images/story-sil/・tools/art/sil-cutout.py)。画面では1色に塗って影絵にする。
//   色を塗るのは SVG の filter(XmasNovelSilDefs): 絵の形(透けていない所)だけを1色にする。CSS は filter: url(#mh-nv-sil-pink) など
//   元絵: tools/art-sources/promo/xmas-2026/received/silhouette/(頼み文 docs/progress/xmas-silhouette-*-chappy.md)

// ---- ピンクの栞の話「影だけの夜」: 2人の絵 ----
//   src … 絵のパス(検査 image-asset-check が字のままのパスで使っているかを見るので、つなげて作らない) / who … 絵に描かれている人(この人が話す行は、この絵のまま)
const XMAS_NOVEL_PINK_ART = Object.freeze({
  mask: { src: 'images/story-sil/pink_01_erubin_shirase_mask.webp', who: ['erubin', 'shirase'], tone: true }, // 仮面ごしに見つめる
  kiss: { src: 'images/story-sil/pink_02_erubin_shirase_kiss.webp', who: ['erubin', 'shirase'], tone: true }, // 仮面を下げて、口づけ
  lean: { src: 'images/story-sil/pink_03_erubin_shirase_lean.webp', who: ['erubin', 'shirase'], tone: true }, // 胸に額を寄せる
  shoulder: { src: 'images/story-sil/pink_04_dra_kuroba_shoulder.webp', who: ['dra', 'kuroba'], tone: true }, // 毛布を分けて、肩を寄せて座る
  cheek: { src: 'images/story-sil/pink_05_dra_kuroba_cheek.webp', who: ['dra', 'kuroba'], tone: true }, // 丸い頬へかがむ
  topple: { src: 'images/story-sil/pink_06_dra_kuroba_topple.webp', who: ['dra', 'kuroba'], tone: true }, // 支えをなくして横に倒れる
  candle: { src: 'images/story-sil/pink_07_haitani_ichika_candle.webp', who: ['haitani', 'ichika'], tone: true }, // ろうそくで鍵盤を照らす
  hand: { src: 'images/story-sil/pink_08_haitani_ichika_hand.webp', who: ['haitani', 'ichika'], tone: true }, // 手袋を外して、指先へ
  tiptoe: { src: 'images/story-sil/pink_09_haitani_ichika_cheek.webp', who: ['haitani', 'ichika'], tone: true }, // 背伸びして頬へ
  // ももすけ×もちまるの3枚は、もちまるの正しい形で描き直した版(_v2・2026-12-01 社長)。抱く絵と毛布の絵は1色だと人どうしがくっつくので、
  //   濃淡の絵(tone: 元絵の線を濃く・もちまるの甲羅とくちばしを白く・tools/art/sil-cutout.py --lines)にして、画面で桃色の濃淡に置き換える
  hug: { src: 'images/story-sil/pink_10_momosuke_mochimaru_hug_v2.webp', who: ['momosuke', 'mochimaru'], tone: true }, // 毛布にくるまって、ぎゅっと抱える
  pile: { src: 'images/story-sil/pink_11_momosuke_mochimaru_pile_v2.webp', who: ['momosuke', 'mochimaru', 'kiki', 'atsu', 'myua'], tone: true }, // 毛布のかたまり
  kagami: { src: 'images/story-sil/pink_12_mochimaru_kagami_v2.webp', who: ['mochimaru'] }, // 鏡もちにされる
});
//   場面ごとに、地の文の言葉 → 出す絵(3つめが 'close' なら寄り: 上半身を画面いっぱいに大きく。口づけの直前など盛り上がる所。2人が縦に寄り添う絵だけ。横長の絵・離れて立つ絵は寄ると顔が切れるので引きのまま)。その地の文から次に当たる地の文までこの絵(null で消す)。上から順に1つめに当たった物
const XMAS_NOVEL_PINK_CUES = Object.freeze({
  'SK-E1': [[/窓辺の影は、えるびんと白瀬/, 'mask'], [/仮面を顔の前に上げた/, 'mask'], [/カーテンのこちら側/, 'mask']],
  'END-S1': [[/カメラを下ろした/, 'mask'], [/影が、ゆっくり重なった/, 'kiss', 'close'], [/額だけを残して/, 'lean'], [/カーテンのこちら側/, 'lean'], [/明け方|灯りが戻|写真は1枚も/, null]],
  'END-S2': [[/ばっと離れた/, 'mask'], [/仮面は、白瀬の手/, 'mask'], [/集合写真|焼き増し/, null]],
  'SK-D1': [[/暖炉の前の影は、ドラと黒羽/, 'shoulder'], [/肩と肩が、くっついた/, 'shoulder']],
  'END-S3': [[/2つの影を壁に映して/, 'shoulder'], [/ドラの影のほうへ、かがんだ/, 'cheek'], [/毛布の半分/, 'shoulder'], [/次の朝/, null]],
  'END-S4': [[/横に倒れた/, 'topple'], [/灯りが戻った/, null]],
  'SK-H1': [[/ピアノのそばの影は、灰谷とイチーカ/, 'candle']],
  'END-S5': [[/ピアノが鳴った/, 'candle'], [/手袋を片方ずつ外した/, 'hand'], [/頬に/, 'tiptoe', 'close'], [/背中を向けて立って/, 'tiptoe'], [/次の朝|その日いちにち/, null]],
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
  let cur = null; let close = false;
  for (const r of scene.rows) {
    if (r && r.t === 'band') {
      const hit = cues.find(([re]) => re.test(String(r.x || '')));
      if (hit) { cur = hit[1]; close = hit[2] === 'close'; }
    }
    if (r === row) break;
  }
  const a = cur ? XMAS_NOVEL_PINK_ART[cur] : null;
  return a ? { key: cur, src: a.src, who: a.who, tone: !!a.tone, close } : null;
};
// 2人の絵を出す行か(地の文の行・絵の中の人が話す行)
const xmasNovelPinkTabFor = (scene, row) => {
  const t = xmasNovelPinkTabOf(scene, row);
  if (!t) return null;
  if (row.t === 'band') return t;
  if (row.t === 'line' && row.w && t.who.includes(row.w)) return t;
  return null;
};

// 影と背景の色の組(2026-12-01 社長「色はピンク系でも良いと思うけどいいかんじによろしく」→ 3案を見本に並べて選んだ)。
//   teal … 青緑〜水色の半透明の影 × 赤紫の部屋 / glow … 淡い桃色の光る影 × 深い紫の部屋 / rose … 桃色の影 × 暗い青の部屋
//   flood … 立ち絵(話し手)を塗る1色 / tone … 濃淡の絵(2人の絵)を塗る色の行列(地=影の色・線=明るい細い光の線・もちまるの目じるし=濃い色)
//   背景の色と縁の光は CSS(.mh-nv[data-nv-pinklook=…])
const XMAS_NOVEL_PINK_LOOK = 'rose'; // 3案から選んだ: 桃色はピンクの栞の話らしく、暗い青との差がいちばん大きく輪郭がくっきり浮き、夜の静けさで大人っぽい
const XMAS_NOVEL_PINK_LOOKS = Object.freeze({
  teal: { flood: '#4cc3cf', op: 0.78, tone: '-0.457 -0.457 -0.457 0 1.39  -0.19 -0.19 -0.19 0 1.246  -0.152 -0.152 -0.152 0 1.197  0 0 0 0.8 0' },
  glow: { flood: '#ffd0e6', op: 0.74, tone: '0 0 0 0 1  -0.198 -0.198 -0.198 0 1.256  -0.09 -0.09 -0.09 0 1.116  0 0 0 0.76 0' },
  rose: { flood: '#f07fb5', op: 0.8, tone: '-0.045 -0.045 -0.045 0 1.058  -0.315 -0.315 -0.315 0 1.257  -0.189 -0.189 -0.189 0 1.174  0 0 0 0.82 0' },
});
// 絵の形を塗る filter(読む画面に1つ置く)。人物の影は半透明、輪郭はくっきり、中は少し明るさのむら。2人が重なる所は境目の細い光の線で分ける
const XmasNovelSilDefs = () => {
  const lk = XMAS_NOVEL_PINK_LOOKS[XMAS_NOVEL_PINK_LOOK] || XMAS_NOVEL_PINK_LOOKS.teal;
  return (
    <svg width="0" height="0" style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true" data-xmas-novel-sil-defs>
      <filter id="mh-nv-sil-pink" colorInterpolationFilters="sRGB"><feFlood floodColor={lk.flood} floodOpacity={lk.op} /><feComposite in2="SourceAlpha" operator="in" /></filter>
      <filter id="mh-nv-sil-pinktone" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={lk.tone} /></filter>
      <filter id="mh-nv-sil-black" colorInterpolationFilters="sRGB"><feFlood floodColor="#030204" /><feComposite in2="SourceAlpha" operator="in" /></filter>
      <filter id="mh-nv-sil-ghost" colorInterpolationFilters="sRGB"><feFlood floodColor="#eef5ff" floodOpacity="0.92" /><feComposite in2="SourceAlpha" operator="in" /></filter>
    </svg>
  );
};
// 空中をゆっくり漂う、ぼんやり光る桃色の玉(数は控えめ)。動きを減らす設定では止める
const XMAS_NOVEL_PINK_BOKEH = Object.freeze([
  { x: 12, y: 24, s: 46, d: 0, t: 17 }, { x: 78, y: 18, s: 30, d: -6, t: 21 }, { x: 64, y: 52, s: 58, d: -11, t: 24 },
  { x: 28, y: 64, s: 26, d: -3, t: 19 }, { x: 88, y: 70, s: 40, d: -14, t: 23 }, { x: 46, y: 34, s: 20, d: -8, t: 16 },
]);
const XmasNovelPinkBokeh = () => (
  <div className="mh-nv-bokeh" aria-hidden="true" data-xmas-novel-pink-bokeh>
    {XMAS_NOVEL_PINK_BOKEH.map((b, i) => <i key={i} style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.s, height: b.s, animationDelay: `${b.d}s`, animationDuration: `${b.t}s` }} />)}
  </div>
);
// 影だけの夜の入口の題(最初の地の文の行だけ): ふちが光る丸い字の題と、光るハートを少し(2026-12-01 社長が見せた参考の雰囲気。題字は事件簿の自前)
const XMAS_NOVEL_PINK_TITLE_ROW = 'SK-1-1';
const XMAS_NOVEL_PINK_HEARTS = Object.freeze([{ x: 14, y: 30, s: 22, d: 0.9 }, { x: 82, y: 22, s: 16, d: 1.3 }, { x: 74, y: 64, s: 26, d: 1.1 }, { x: 22, y: 70, s: 14, d: 1.6 }, { x: 54, y: 12, s: 12, d: 1.9 }]);
const XmasNovelPinkTitle = () => (
  <div className="mh-nv-pinktitle" aria-hidden="true" data-xmas-novel-pink-title>
    {XMAS_NOVEL_PINK_HEARTS.map((h, i) => (
      <svg key={i} className="heart" viewBox="0 0 32 30" style={{ left: `${h.x}%`, top: `${h.y}%`, width: h.s, height: h.s, animationDelay: `${h.d}s` }}>
        <path d="M16 29 C6 21 1 15 1 9 C1 4 5 1 9 1 C12 1 14.5 3 16 5.5 C17.5 3 20 1 23 1 C27 1 31 4 31 9 C31 15 26 21 16 29 Z" />
      </svg>
    ))}
    <div className="ttl">影だけの夜</div>
    <div className="sub">― もしもの話 ―</div>
  </div>
);

// ---- 死の場面の影(2026-12-01 社長「死ぬときは…形を模倣して新たにシルエットを作る」→ 画像生成の絵 deaths_01〜21) ----
//   読む画面の倒れた影(XmasNovelBody)と「遺された影」の頁で、立ち絵を回した寝姿の代わりに出す。黒く塗るのは filter(mh-nv-sil-black)
//   src … 絵 / w・h … 絵の大きさ(置く箱の縦横比) / up … 座る・机に伏せる・うずくまる(立てて置く)。ほかは横たわる絵
//   flip … 頭が右にある絵は左右を返し、頭を左(血だまりの側)にそろえる
const XMAS_NOVEL_DEATH_ART = Object.freeze({
  atsu_reach: { src: 'images/story-sil/deaths_01_atsu_reach.webp', w: 1988, h: 561, flip: true },
  sorashido_reach: { src: 'images/story-sil/deaths_02_sorashido_reach.webp', w: 1829, h: 896 },
  atsu_sit: { src: 'images/story-sil/deaths_03_atsu_sit.webp', w: 1548, h: 1040, up: true },
  sorashido_sit: { src: 'images/story-sil/deaths_04_sorashido_sit.webp', w: 1357, h: 921, up: true },
  atsu_desk: { src: 'images/story-sil/deaths_05_atsu_desk.webp', w: 1202, h: 1045, up: true },
  sorashido_desk: { src: 'images/story-sil/deaths_06_sorashido_desk.webp', w: 1264, h: 985, up: true },
  kuroba: { src: 'images/story-sil/deaths_07_kuroba_prone.webp', w: 1546, h: 1041, flip: true },
  shirase: { src: 'images/story-sil/deaths_08_shirase_sit.webp', w: 1147, h: 1027, up: true },
  erubin: { src: 'images/story-sil/deaths_09_erubin_reach.webp', w: 1553, h: 963 },
  momosuke: { src: 'images/story-sil/deaths_10_momosuke_supine.webp', w: 1714, h: 932, flip: true },
  mochimaru: { src: 'images/story-sil/deaths_11_mochimaru_reach_v2.webp', w: 1751, h: 650 },
  kiki: { src: 'images/story-sil/deaths_12_kiki_supine.webp', w: 1693, h: 984, flip: true },
  kyuko: { src: 'images/story-sil/deaths_13_kyuko_side.webp', w: 1408, h: 1017 },
  myua: { src: 'images/story-sil/deaths_14_myua_curl.webp', w: 1486, h: 1048, up: true },
  kanon: { src: 'images/story-sil/deaths_15_kanon_prone.webp', w: 1700, h: 721 },
  atsu_kyuko: { src: 'images/story-sil/deaths_16_atsu_kyuko_pile.webp', w: 1588, h: 849, pair: ['atsu', 'kyuko'] },
  atsu_supine: { src: 'images/story-sil/deaths_17_atsu_supine.webp', w: 1717, h: 695 },
  sorashido_supine: { src: 'images/story-sil/deaths_18_sorashido_supine.webp', w: 1718, h: 891, flip: true },
  ichika: { src: 'images/story-sil/deaths_19_ichika_prone.webp', w: 1503, h: 875 },
  dra: { src: 'images/story-sil/deaths_20_dra_slump.webp', w: 1056, h: 858, up: true },
  issa: { src: 'images/story-sil/deaths_21_issa_supine.webp', w: 1682, h: 798, flip: true },
  // 追加の6枚(2026-12-01): ねじれた姿(社長が選んだ高い所から見た別案)・横向き・玄関の外でうずくまる
  atsu_twisted: { src: 'images/story-sil/deaths_22_atsu_twisted_alt_high_angle.webp', w: 1713, h: 939 },
  sorashido_twisted: { src: 'images/story-sil/deaths_23_sorashido_twisted_alt_high_angle.webp', w: 1681, h: 946 },
  atsu_side: { src: 'images/story-sil/deaths_24_atsu_side.webp', w: 1670, h: 556 },
  sorashido_side: { src: 'images/story-sil/deaths_25_sorashido_side.webp', w: 1667, h: 516 },
  atsu_crouch: { src: 'images/story-sil/deaths_26_atsu_crouch.webp', w: 1547, h: 1055, up: true },
  sorashido_crouch: { src: 'images/story-sil/deaths_27_sorashido_crouch.webp', w: 1204, h: 1234, up: true },
});
// 遺体の行の文から、その人の姿勢を選ぶ(先に当たった言葉)
const XMAS_NOVEL_DEATH_POSE_WORDS = Object.freeze([
  ['desk', /突っ伏/], ['crouch', /うずくま/], ['sit', /椅子|座りこ|座った|もたれ/], ['supine', /仰向け|あおむけ|見上げ/], ['twisted', /ねじれ/], ['side', /横向き/],
]);
// その人の遺体の文(その人の名前の行 → 主役・相手の行)
const xmasNovelDeathTexts = (rows, who, flags) => {
  const lead = flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu';
  const res = (b) => (b === 'lead' ? lead : b === 'partner' ? (lead === 'atsu' ? 'sorashido' : 'atsu') : b);
  const list = Array.isArray(rows) ? rows.filter((r) => r && r.body) : [];
  const own = list.filter((r) => r.body === who || (Array.isArray(r.bodyWith) && r.bodyWith.includes(who)));
  const role = list.filter((r) => /^(lead|partner)$/.test(r.body) && res(r.body) === who);
  // 体を出さず死の記録だけの行(玄関の外でうずくまる など)も、「遺された影」の頁のために見る
  const rec = Array.isArray(rows) ? rows.filter((r) => r && !r.body && r.death && res(r.death.w) === who) : [];
  return [...own, ...role, ...rec].map((r) => String(r.x || ''));
};
// その人の死の場面の絵(無ければ null。絵の無い人は前の影のまま)。others … 同じ画面に並ぶ人(あつ×きゅうこは2人の絵1枚)
const xmasNovelDeathArtFor = (who, rows, flags, others = []) => {
  if (!who) return null;
  if ((who === 'atsu' || who === 'kyuko') && others.includes(who === 'atsu' ? 'kyuko' : 'atsu')) return { key: 'atsu_kyuko', ...XMAS_NOVEL_DEATH_ART.atsu_kyuko };
  let pose = '';
  for (const t of xmasNovelDeathTexts(rows, who, flags)) { const hit = XMAS_NOVEL_DEATH_POSE_WORDS.find(([, re]) => re.test(t)); if (hit) { pose = hit[0]; break; } }
  const key = (who === 'atsu' || who === 'sorashido') ? `${who}_${pose || 'reach'}` : who;
  const a = XMAS_NOVEL_DEATH_ART[key];
  return a ? { key, ...a } : null;
};

// ---- カノンの亡霊の白い影(r1202-013・2026-12-02 社長がチャッピーで作った絵 ghost_01・ghost_02 を tools/art/sil-cutout.py で切り抜いた物) ----
//   元絵: tools/art-sources/promo/xmas-2026/received/silhouette/(頼み文 docs/progress/xmas-main-story-review/GHOST-ART-PROMPTS.md の A)
//   白く塗るのは filter(mh-nv-sil-ghost)。黒いサンタの影とは別(亡霊は白い影)。選択肢を待つ間・結末の一枚絵の上には出さない
const XMAS_NOVEL_GHOST_ART = Object.freeze({
  window: { src: 'images/story-sil/ghost_01_kanon_window.webp', mark: 'ghostwin', frame: 'far' },
  kneel: { src: 'images/story-sil/ghost_02_kanon_kneel.webp', mark: 'ghostkneel', frame: 'pair' },
});
// 行ID → 出す影(場面の頭からその行まで、表の行が続く所だけ)
const XMAS_NOVEL_GHOST_ROWS = Object.freeze({
  // 窓の霜に手の形が浮かぶ(KG-1)
  'KG-1-15': 'window', 'KG-1-16a': 'window', 'KG-1-16s': 'window', 'KG-1-17': 'window',
  // 屋根裏で眠るきゅうこの枕もと(KG-4)
  'KG-4-6': 'kneel', 'KG-4-7': 'kneel', 'KG-4-8': 'kneel', 'KG-4-9': 'kneel', 'KG-4-10': 'kneel',
  // 開けた裏口の前の雪の中(KG-12・KG-13)
  'KG-12-5': 'window', 'KG-12-6': 'window', 'KG-12-7': 'window', 'KG-12-8': 'window', 'KG-12-9': 'window', 'KG-12-10': 'window', 'KG-12-11': 'window',
  'KG-13-1': 'window', 'KG-13-2': 'window', 'KG-13-3': 'window', 'KG-13-15': 'window', 'KG-13-16': 'window',
  // 結末: 一緒に行く(KG3)・ひとりきり(KG4)。おやすみ(KG1)は一枚絵に描かれているので出さない
  'KG3-1': 'window', 'KG3-2': 'window', 'KG3-3': 'window', 'KG4-1': 'window', 'KG4-2': 'window', 'KG4-3': 'window', 'KG4-4': 'window',
});
const xmasNovelGhostFor = (scene, row) => {
  if (!row || !row.id || !Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GHOST_ROWS, row.id)) return null;
  const a = XMAS_NOVEL_GHOST_ART[XMAS_NOVEL_GHOST_ROWS[row.id]];
  return a ? { key: XMAS_NOVEL_GHOST_ROWS[row.id], src: a.src, mark: a.mark, frame: a.frame } : null;
};
