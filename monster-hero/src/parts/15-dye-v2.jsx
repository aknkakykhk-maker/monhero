// 染色の大型アップデート(2026-12-22 社長「染色も大型アプデ」)。印 DYE_V2_OPEN(data/ally-monsters.js)が true のときだけ使う表を、ここにまとめる。
// 印が切のあいだは DYE_V2 が null で、15-dye-and-art.jsx は前の表・前の計算のまま動く(絵も保存も変わらない)。
// 公開したあとは、この表を 15-dye-and-art.jsx の表へまとめ直してよい。
const DYE_V2_ON = typeof DYE_V2_OPEN !== 'undefined' && DYE_V2_OPEN === true;
// 部位を増やした子の部位の数(社長「大ざっぱな子は全部増やす」「もっと細かく染色したほうが良さそう」)。配信マスクが正本。
// 前からの番号はそのまま、新しい部位は後ろに足した。作り方は tools/image/add-dye-parts.py(エイキだけ make-eiki-dye-mask-8.py)
const DYE_V2_REGION_COUNT = Object.freeze({ Eiki: 8, Yggdrasil: 6, Snegurochka: 7, Mia: 7, Pixie: 7, Pandora: 8,
  Oboro: 6, Plant: 6, Iblis: 7, Ark: 6, Mitarashi: 6, Yaobikuni: 6, Undine: 5,
  Tiger: 6, Ham: 6, Golem: 5, Zan: 6, Suezo: 6, Mocchi: 5, MelWhip: 8, KenshiMocchi: 8, Illumine: 7 });
// 新しい部位の色が無いとき、どの部位の色を引き継ぐか(前に染めた子の見え方を変えないため)。書いていない新しい部位は、色を選んだ人だけ染まる
const DYE_V2_FALLBACK = Object.freeze({ Eiki: { 3: 0, 4: 2, 5: 1 }, Yggdrasil: { 3: 0, 4: 2 }, Snegurochka: { 3: 1, 4: 2, 6: 1 },
  Mia: { 4: 1 }, Pixie: { 3: 2, 4: 2, 5: 2, 6: 0 }, Pandora: { 5: 1, 6: 2 },
  Oboro: { 3: 0, 4: 0, 5: 1 }, Plant: { 3: 0, 4: 0 }, Iblis: { 3: 1, 4: 1 }, Ark: { 3: 0, 4: 0, 5: 1 }, Mitarashi: { 3: 1, 4: 0 },
  Yaobikuni: { 3: 0, 4: 0, 5: 0 }, Undine: { 3: 1, 4: 1 },
  Tiger: { 2: 0, 3: 0, 4: 1 }, Ham: { 3: 0, 4: 0, 5: 0 }, Golem: { 3: 0, 4: 0 }, Zan: { 3: 0, 4: 0, 5: 2 }, Suezo: { 3: 2, 4: 0 }, Mocchi: { 3: 0, 4: 0 },
  MelWhip: { 5: 1 }, KenshiMocchi: { 5: 1, 6: 1 }, Illumine: { 5: 2, 6: 0 } });
// 部位の名前。染色の画面のタブと、助手のマスモンの表(ASSISTANT_MASMON_DYE_PARTS)で使う
const DYE_V2_PARTS = Object.freeze({
  Eiki: [['髪', '', 7], ['刀', 'clear', 2], ['兜と鎧', 'white', 18], ['花と房', '', 11], ['袖と衣', 'wide', 47], ['足元の水', 'clear', 7], ['金のふち', 'face', 5], ['黒い布', 'face', 4]],
  Yggdrasil: [['髪', '', 15], ['カエル', '', 28], ['角と杖', '', 5], ['葉', '', 33], ['マント', '', 5], ['お腹', 'white', 7]],
  Snegurochka: [['髪とヒレ', '', 36], ['衣装', '', 8], ['腕', 'white skin', 9], ['帽子', '', 6], ['尾', 'white', 25], ['ファー', 'face', 8], ['飾り', 'face', 4]],
  Mia: [['髪', '', 16], ['服', '', 19], ['服の模様', '', 7], ['翼', 'face', 25], ['ブーツ', '', 9], ['頭の羽根', 'face', 3], ['赤い模様', 'face', 1]],
  Pixie: [['髪', '', 15], ['肌', 'white skin', 45], ['服と腕', '', 9], ['翼', '', 17], ['しっぽ', '', 3], ['足の毛', '', 10], ['角', '', 2]],
  Pandora: [['靴下', '', 4], ['黒い服', 'dark', 15], ['白い服', 'white', 11], ['紫の髪', '', 8], ['白い髪', 'white', 8], ['悪魔の翼', 'dark', 15], ['天使の翼', 'white', 19], ['金の飾り', 'face', 1]],
  Oboro: [['花びら', 'wide', 31], ['茎と足', '', 18], ['本体', 'white skin', 19], ['内側の花', '', 13], ['花の芯', '', 1], ['葉', '', 20]],
  Plant: [['花びら', '', 22], ['葉と茎', '', 33], ['本体', 'white skin', 14], ['内側の花', 'white', 21], ['花の芯', '', 2], ['根', 'face', 5]],
  Iblis: [['白い毛', 'wide white', 43], ['紫の所', '', 9], ['翼', 'dark', 14], ['顔と腕', 'dark', 15], ['頭の輪', '', 1], ['角', 'face', 8], ['月', 'face', 8]],
  Ark: [['体', 'wide', 52], ['白い羽', 'white', 7], ['王冠と輪', '', 6], ['翼', '', 17], ['しっぽ', '', 9], ['お腹', 'white', 9]],
  Mitarashi: [['体', 'wide', 50], ['お腹', '', 27], ['口ばし', 'face', 7], ['頭の殻', '', 11], ['翼', '', 4], ['目', 'face', 1]],
  Yaobikuni: [['髪', '', 20], ['桃色の髪', '', 12], ['肌', 'white skin', 20], ['尾', 'wide', 38], ['腕のひれ', '', 8], ['胸の布', '', 2]],
  Undine: [['髪', '', 37], ['肌', 'skin', 11], ['服', 'white', 12], ['尾', '', 31], ['腕のひれ', '', 8]],
  Tiger: [['毛', 'wide', 40], ['胸と顔', 'white', 27], ['耳', '', 8], ['しっぽ', '', 8], ['足', 'white', 16], ['目', 'face', 1]],
  Ham: [['体の毛', '', 39], ['おなか', 'white', 32], ['耳の内側', '', 10], ['前髪', '', 4], ['足先', '', 7], ['耳の外側', '', 7]],
  Golem: [['胴', '', 28], ['両腕', '', 38], ['足の石', '', 6], ['頭', '', 7], ['脚', '', 21]],
  Zan: [['体', '', 31], ['目', 'face', 1], ['腕の刃', '', 36], ['兜', '', 10], ['脚', '', 19], ['刃先', '', 3]],
  Suezo: [['体', 'wide', 48], ['瞳', 'face', 21], ['口', '', 5], ['舌', '', 6], ['足', '', 9], ['白目', 'face', 11]],
  Mocchi: [['頭', 'skin', 18], ['頭の葉', '', 10], ['口ばし', '', 7], ['お腹', 'skin', 47], ['手と足', 'skin', 18]],
  MelWhip: [['イチゴ', '', 1], ['服', '', 14], ['フリル', '', 9], ['ケーキ', 'white', 37], ['髪', '', 9], ['傘', '', 15], ['果物', 'face', 11], ['生地', 'face', 6]],
  KenshiMocchi: [['肌', 'skin', 20], ['コート', 'dark', 38], ['髪', 'dark', 15], ['左の剣', '', 3], ['右の剣', '', 3], ['銀のふち', '', 9], ['ブーツ', 'dark', 8], ['口ばし', 'face', 4]],
  Illumine: [['体', 'dark skin', 18], ['後ろの髪', 'dark', 12], ['光る髪', 'clear', 31], ['金の飾り', '', 4], ['目と模様', 'face', 1], ['裏地', 'clear', 18], ['ドレス', 'dark', 17]],
});
// 部位の境目をなめらかに書き出す子。マスクを縮めるときに画素を間引くと、細い線が点線に、部位の境目が階段に見えた。
//   ここに書いた子は、縮めた1画素に入る部位の割合を数えて、その割合を透明度にする(_smoothExactMaskAlphas)
const DYE_V2_SMOOTH_IDS = Object.freeze({ Yggdrasil: true, Snegurochka: true, Mia: true, Pixie: true, Pandora: true,
  Oboro: true, Plant: true, Iblis: true, Ark: true, Mitarashi: true, Yaobikuni: true, Undine: true,
  Tiger: true, Ham: true, Golem: true, Zan: true, Suezo: true, Mocchi: true, MelWhip: true, KenshiMocchi: true, Illumine: true,
  Eiki: true, Dreamy: true, Ghost: true, Spooky: true, Melody: true, Kuromy: true, Kyubi: true, Orihime: true });
// マスクを読む大きさの上限(書いていない子は MASK_EXACT_ANALYSIS_MAX_SIZE)
const DYE_V2_MASK_SIZE_OF = Object.freeze({});
// 染め直した絵の長い辺の上限(px)。画面に出すときは768px(DYED_BAKE_MAX_SIDE)へ縮めて焼くので、見た目の細かさは変わらない。
//   部位の数だけ染めた絵を持つので小さくする。ミーア・パンドラは顔の切り取りに260px・311px残すため960
//   モッチーは前から384px。ここに書くと、染める計算を裏の作業(Worker)でする
const DYE_V2_RECOLOR_MAX_SIDE = Object.freeze({ Mocchi: 384, Mia: 960, Eiki: 768, Oboro: 768, Yggdrasil: 768, Snegurochka: 768, Pixie: 768, Pandora: 960,
  Plant: 768, Ark: 768, Mitarashi: 768, Yaobikuni: 960, Undine: 960,
  Tiger: 768, Ham: 768, Golem: 768, Zan: 768, Suezo: 768, MelWhip: 768, KenshiMocchi: 768, Illumine: 768,
  Monol: 768, Dreamy: 768, Ghost: 768, Spooky: 768, Melody: 768, Kuromy: 768, Kyubi: 768, Orihime: 768 });
// 黒(社長「もっと黒くする」。前は 0.06〜0.32 で濃い灰色だった)
const DYE_V2_BLACK = Object.freeze({ h: 0, s: 0, vMin: 0.03, vMax: 0.2 });
// つやの所(元の彩度が低い所)も、選んだ色の彩度のこの割合までは染める
const DYE_V2_GLOSS_FLOOR = 0.6;
// 部位ごとの染め方。gloss … 元の彩度に合わせて濃さに差をつける(値は「その部位の下から3〜4割め」の彩度)
//   floor … つやの所の下限を、その部位だけ変える(書かなければ DYE_V2_GLOSS_FLOOR)
//   shade … 影が明るさではなく彩度だけで塗られている部位のための影。元の彩度が from を超えた分 × k だけ暗くする(min より暗くはしない)。
//           from の代わりに luma を書くと、見た目の明るさが luma より低い分 × k だけ暗くする
// ★濃さ100%では、どの子のどの部位も選んだ色がいちばん濃く出るようにする(社長「基本マックス濃くして自分で調整できるようにして」)。
//   薄くしたい人は濃さのつまみで下げる。マスクや sat で薄めない。影・模様は shade で残す
const DYE_V2_REGION_DYE = {
  // フロリエル: ①〜③(髪・翼・耳 / 毛・耳・翼)は淡い色なので、元の彩度に合わせたつやで階調を残す。④⑤は白と濃い色が混ざるのでつや無し
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: [{ gloss: 0.22, shade: { luma: 0.9, k: 0.9, min: 0.75 } }, { gloss: 0.16, shade: { luma: 0.87, k: 0.9, min: 0.75 } }, { gloss: 0.31, shade: { luma: 0.6, k: 0.9, min: 0.75 } }, {}, {}, {}, {}] } : {}),
  // アークは前に sat で大きく薄めていた(体の濃さ42%)。2026-12-22 の決めで薄めるのをやめ、羽と紋章は影で残す
  Ark: [{ gloss: 0.7, shade: { luma: 0.6, k: 0.9, min: 0.75 } }, {}, { gloss: 0.28, shade: { luma: 0.95, k: 0.9, min: 0.75 } }, { gloss: 0.7, shade: { luma: 0.6, k: 0.9, min: 0.75 } }, { gloss: 0.7, shade: { luma: 0.6, k: 0.9, min: 0.75 } }, {}],
  Tiger: [{ gloss: 0.48 }, {}, { gloss: 0.6 }, { gloss: 0.48 }, {}, { gloss: 0.5 }],
  // モッチー: 体とくちばしは、影が「明るさは同じで色だけ濃い」塗りなので、明るさだけを残す染め方では影が消えていた
  // (黒・白で染めると、体の明るさの幅が 11.6 → 0.8 / 0.3)。shade で、元の色が濃い所を暗くして影を残す。
  // from はその部位のいちばん広い所の彩度(体 0.18・くちばし 0.44)より少し上なので、広い面の色は変わらない
  // 2026-12-23 社長「両サイドの光での色なのかな？それが染めると違和感でない？」: 元の絵は、両わきの光・首の段の明るさの差が約5%しかない。
  //   あざやかさで差をつけると約2倍に広がって別の色に見えたので、あざやかさはほぼそろえ(floor)、明るさの差だけを元の絵と同じ割合で残す(shade の luma・k)
  Mocchi: [{ gloss: 0.19, floor: 0.97, shade: { luma: 0.89, k: 1.2, min: 0.7 } }, { gloss: 0.22 }, { gloss: 0.22, shade: { from: 0.45, k: 1.2, min: 0.75 } }, { gloss: 0.19, floor: 0.97, shade: { luma: 0.89, k: 1.2, min: 0.7 } }, { gloss: 0.19, floor: 0.97, shade: { luma: 0.89, k: 1.2, min: 0.7 } }],
  // ウンディーネ: 髪も尾も影と光がどちらもいっぱいの青で塗られていて、染めると3部位とも影が消えていた。
  // luma はその部位のまんなかの明るさくらい。肌(水色)はこれより明るいので変わらない
  Undine: [{ shade: { luma: 0.38, k: 0.7, min: 0.7 } }, { shade: { luma: 0.44, k: 0.6, min: 0.7 } }, { shade: { luma: 0.94, k: 1.3, min: 0.75 } }, { shade: { luma: 0.72, k: 0.6, min: 0.7 } }, { shade: { luma: 0.8, k: 0.8, min: 0.75 } }],
  // エイキ(8部位): ⑤袖と衣の桜の模様・②刀身の光・③鎧のつやは、地と模様の明るさが同じで色だけ違う絵なので、染めると無地になっていた。
  // 地は濃く沈め、桜は少し明るく淡く残す(2026-12-22 社長「染めても模様を残す」)
  Eiki: [{}, { gloss: 0.1, shade: { luma: 0.97, k: 1.0, min: 0.72 } }, { shade: { luma: 0.95, k: 0.8, min: 0.75 } }, {}, { gloss: 0.3, shade: { luma: 0.95, k: 1.1, min: 0.7 } }, {}, {}, {}],
  // オボロゲソウ・剣士モッチー(肌①だけ): どの部位も明るさがいっぱいの色で塗られていて、染めると花びらの模様や体の影が消えていた
  Oboro: [{ shade: { luma: 0.5, k: 0.45, min: 0.75 } }, { shade: { luma: 0.67, k: 0.5, min: 0.75 } }, { shade: { luma: 0.92, k: 1.5, min: 0.75 } }, { shade: { luma: 0.93, k: 1.0, min: 0.75 } }, {}, { shade: { luma: 0.67, k: 0.5, min: 0.75 } }],
  // プラント: 外側と内側の花びら・芯の違いが、同じ色で染めると消えていた(前に染めた人の花も、模様が見えるようになる)
  Plant: [{ shade: { luma: 0.6, k: 0.6, min: 0.74 } }, {}, {}, { shade: { luma: 0.97, k: 1.0, min: 0.8 } }, { shade: { luma: 0.85, k: 0.9, min: 0.75 } }, {}],
  KenshiMocchi: [{ shade: { luma: 0.74, k: 1.3, min: 0.7 } }, {}, {}, {}, {}, {}, {}, { shade: { luma: 0.85, k: 1.0, min: 0.75 } }],
  // 近日公開予定の2体(2026-09-28・ユーザー指示「染色はこのゲームの重要な部分だから本気で仕上げて」)。
  // gloss の値は、その部位の元の絵の彩度の中央値〜上のほう(濃い所)に合わせた。濃い所は選んだ色になり、
  // 髪のハイライト・カエルのツヤ・淡い緑のドレスのように元が淡い所は淡いまま残るので、立体感が消えない
  // (gloss なしだと、青や紫に染めたとき髪がべったり1色になっていた)。
  // メルホイップ(5部位): ①イチゴと②服・傘は元が濃い(中央値0.90/0.88)。⑤髪は白いつやが多い(中央値0.38)ので
  // 0.7 にして、つやを残す。③フリル・白い線と④ケーキは元がほぼ白で、比例させると色が乗らないので gloss を付けない
  Yggdrasil: [{ gloss: 0.33 }, { gloss: 0.9 }, { gloss: 0.5 }, { gloss: 0.4 }, { gloss: 0.5 }, { shade: { luma: 0.93, k: 1.2, min: 0.75 } }],
  // 部位を増やしたとき(2026-12-22)、白い翼・白いファー・尾は、羽や毛の影がごく淡い色だけで描かれていて染めると消えたので、影で残す
  Pandora: [{}, {}, {}, {}, {}, {}, { shade: { luma: 0.96, k: 1.6, min: 0.75 } }, {}],
  Snegurochka: [{ shade: { luma: 0.74, k: 0.9, min: 0.8 } }, {}, { shade: { luma: 0.95, k: 1.0, min: 0.8 } }, {}, { shade: { luma: 0.97, k: 0.8, min: 0.8 } }, { shade: { luma: 0.96, k: 1.2, min: 0.75 } }, { shade: { luma: 0.82, k: 0.8, min: 0.75 } }],
  MelWhip: [{ gloss: 0.8 }, { gloss: 0.3 }, {}, {}, { gloss: 0.2 }, { gloss: 0.3 }, { gloss: 0.6 }, {}],
  // ゴースト: ①帽子は暗い紺(彩度の中央値0.35・上のほう0.42)、③リボンは濃い赤(0.89)。
  // ②体はほぼ白に近いクリーム(0.20)で、比例させると色が乗らないので gloss を付けない
  Ghost: [{ gloss: 0.3 }, {}, { gloss: 0.86 }],
  // スプーキー: ①帽子・服(彩度の中央値0.92)と③かぼちゃの顔(0.78)は濃い。②手・しっぽはほぼ白(0.17)なので付けない。
  // ④リボンと胸元の飾りは淡いクリーム(0.36・上のほう0.51)なので、上のほうに合わせて淡い所を淡いまま残す。
  // ⑤しっぽの先の枝は茶色の木(0.60)
  Spooky: [{ gloss: 0.87 }, {}, { gloss: 0.76 }, { gloss: 0.25 }, { gloss: 0.55 }],
  // メロディー: ①淡いピンク(彩度の中央値0.23・上のほう0.33)、②頭巾(0.46/0.49)、④象の青(0.37/0.46)、⑤耳の黄(0.42)は
  // 上のほうに合わせて淡い所を淡いまま残す。③白い所はほぼ白(0.06)なので gloss を付けない
  Melody: [{ gloss: 0.23, shade: { luma: 0.83, k: 0.9, min: 0.75 } }, { gloss: 0.45, shade: { luma: 0.68, k: 0.9, min: 0.75 } }, {}, { gloss: 0.35, shade: { luma: 0.78, k: 0.9, min: 0.75 } }, { gloss: 0.4 }],
  // クロミー: ①傘のピンク(彩度の中央値0.37・上のほう0.56)と⑤生き物の紫(0.36/0.40)は上のほうに合わせる。
  // ②フリルは白いひだとクリーム色の影が混ざっていて、gloss を付けると白いひだに色が乗らず白い筋が残ったので付けない。
  // ③黒い帽子(0.15)と④白い所(0.04)も元の彩度がほぼ無いので付けない
  Kuromy: [{ gloss: 0.22 }, {}, {}, {}, { gloss: 0.32 }],
  // イルミネ(2026-10-22・案の段階): 5部位とも元の彩度が高い(上のほう ①0.73 ②0.74 ③0.71 ④0.59 ⑤0.56)ので、上のほうに合わせて
  // 光る髪のつやと体の陰影を残す
  Illumine: [{ gloss: 0.57 }, { gloss: 0.6 }, { gloss: 0.45 }, { gloss: 0.36, shade: { luma: 0.77, k: 0.6, min: 0.75 } }, { gloss: 0.38 }, { gloss: 0.45 }, { gloss: 0.57 }],
  // ドリーミィ(2026-10-22・案の段階): ①体の毛(0.17/0.31)はクリーム色の陰影を残すため上のほうに合わせる。
  // ②雲(0.15/0.22)は上のほうに合わせる。付けないと雲の縞(桃・水色・黄)が消えて1色ののっぺりした塗りになった
  // (配色の見本で確かめた。白い所は淡く残るが、雲のもこもこの形が見えるほうを選んだ)。
  // ③帽子は付けない。付けると白いてっぺんが灰色に濁って、染めると帽子が透けて見えた(2026-10-22 社長「直す」。元の絵は不透明)
  // ④玉(0.58/0.71)と⑤ピンクの飾り(0.48/0.55)は上のほうに合わせて玉のつやを残す
  Dreamy: [{ gloss: 0.08, shade: { luma: 0.92, k: 0.9, min: 0.75 } }, { gloss: 0.08, shade: { luma: 0.92, k: 0.9, min: 0.75 } }, { shade: { luma: 0.92, k: 0.9, min: 0.75 } }, { gloss: 0.42, shade: { luma: 0.69, k: 0.7, min: 0.75 } }, { gloss: 0.42, shade: { luma: 0.69, k: 0.9, min: 0.75 } }],
  // キュービ(2026-10-27・案の段階): ①髪(彩度の中央値0.32・上のほう0.39)・②しっぽと耳(0.14/0.53。橙とクリームの毛)・④胸の紫・下駄・房(0.57/0.79)・
  // ⑤手袋と脚の茶(0.52/0.53)は上のほうに合わせて陰影を残す。③服の白(0.15)は付けない
  Kyubi: [{ gloss: 0.27 }, { gloss: 0.13, shade: { luma: 0.92, k: 0.9, min: 0.75 } }, {}, { gloss: 0.45 }, { gloss: 0.49 }],
  // オリヒメ(2026-10-27・案の段階): ①髪(0.43/0.51)・③着物(0.26/0.44)・④羽織(0.49/0.55)・⑤手袋と靴下(0.44/0.49)は上のほう。
  // ②しっぽと羽衣は淡い(0.18/0.25)が、ドリーミィの雲と同じく付けないと桃・水色・黄の縞が消えて1色になるので上のほうに合わせる
  Orihime: [{ gloss: 0.2 }, { gloss: 0.14, shade: { luma: 0.9, k: 0.9, min: 0.75 } }, { gloss: 0.19, shade: { luma: 0.88, k: 0.9, min: 0.75 } }, { gloss: 0.38 }, { gloss: 0.43 }],
};
// 新しい部位で「引き継がずに元の絵の色のまま」を選んだ印。引き継ぎの計算のあとで「色なし」に読み替える
const MASU_COLOR_KEEP = 'keep';
const _colorOrNone = (c) => (c === MASU_COLOR_KEEP ? null : c);
// ここから下の3つは、裏の作業(15-dye-and-art.jsx の _dyeRecolorWorkerGet)へも文字のまま渡す。渡した物(_exactDyeMaskRegion)のほかは、外の名前を使わない
// 使い終わった大きな入れ物を、片づけの順番を待たずにその場で手放す(待つと、次の入れ物と重なってメモリの山が高くなる)。できない端末では何もしない
const _letGoPixels = (...list) => { for (const x of list) { try { if (x && x.buffer && typeof x.buffer.transfer === 'function') x.buffer.transfer(0); } catch (_) {} } }; // 手放せなければ、ふつうの片づけを待つだけ
// マスクの全画素を、部位の番号(どこでもなければ -1)にする。画素は64行ずつ読む(元の大きさの画素を丸ごと持たない)
const _smoothMaskLabels = (context, W, H, count) => {
  const L = new Int8Array(W * H).fill(-1);
  for (let y0 = 0; y0 < H; y0 += 64) {
    const rows = Math.min(64, H - y0), px = context.getImageData(0, y0, W, rows).data;
    for (let i = 0, at = y0 * W; i < W * rows; i++) { const r = _exactDyeMaskRegion(px, i * 4); L[at + i] = r < count ? r : -1; }
    _letGoPixels(px);
  }
  return L;
};
// ink … 縮めた絵の透明度(w×h)
const _smoothMaskParts = async (L, W, H, w, h, count, ink, put, from) => {
  // 元の1画素を、縮めた先の近い2画素ずつへ、近さに応じて分ける(重みは縦横それぞれ合わせて16)
  const axis = (from, to) => {
    const at = new Int16Array(from), near = new Uint8Array(from), sum = new Float32Array(to);
    for (let i = 0; i < from; i++) {
      const f = Math.max(0, Math.min(to - 1, (i + 0.5) * to / from - 0.5)), a = Math.min(to - 1, Math.floor(f));
      at[i] = a; near[i] = a + 1 < to ? 16 - Math.round((f - a) * 16) : 16;
      sum[a] += near[i]; if (a + 1 < to) sum[a + 1] += 16 - near[i];
    }
    return { at, near, sum };
  };
  const ax = axis(W, w), ay = axis(H, h), alpha = new Uint8ClampedArray(w * h);
  // 1つの升に入る数の上限が 65535 に収まる縮め方なら、2バイトで数える(メモリが半分)。敷く部位が無い子では、敷く分の入れ物を作らない
  const Box = 256 * (Math.ceil(W / w) + 2) * (Math.ceil(H / h) + 2) < 65536 ? Uint16Array : Uint32Array, split = Object.keys(from).length > 0;
  const covered = new Box(w * h), acc = new Box(w * h), lower = new Box(w * h), laid = split ? new Box(w * h) : null, below = split ? new Box(w * h) : null;
  // 部位ごとに画素の番号を並べておき、その部位の画素だけをなぞる(部位の数だけマスク全体をなぞると、最初の1回が部位3つの子の2倍かかった・2026-12-23)
  const start = new Uint32Array(count + 1);
  for (let i = 0; i < L.length; i++) if (L[i] >= 0) start[L[i] + 1]++;
  for (let r = 0; r < count; r++) start[r + 1] += start[r];
  const order = new Uint32Array(start[count]), fill = start.slice();
  for (let i = 0; i < L.length; i++) if (L[i] >= 0) order[fill[L[i]]++] = i;
  _letGoPixels(L);
  const splat = (r, out) => {
    for (let j = start[r], end = start[r + 1]; j < end; j++) {
      const i = order[j], y = (i / W) | 0, x = i - y * W;
      const o = ay.at[y] * w + ax.at[x], wy = ay.near[y], wx = ax.near[x];
      out[o] += wx * wy;
      if (wx < 16) out[o + 1] += (16 - wx) * wy;
      if (wy < 16) { out[o + w] += wx * (16 - wy); if (wx < 16) out[o + w + 1] += (16 - wx) * (16 - wy); }
    }
  };
  for (let r = 0; r < count; r++) splat(r, covered);
  for (let k = 0; k < count; k++) {
    if (k) for (let i = 0; i < lower.length; i++) lower[i] += acc[i]; // 先に塗った部位の割合の合計
    acc.fill(0);
    splat(k, acc);
    const root = (r) => (from[r] === undefined ? r : from[r]);
    const kin = Array.from({ length: count }, (_, r) => r > k && root(r) === root(k));
    const under = kin.some(Boolean);
    if (under) { laid.set(acc); kin.forEach((on, r) => { if (on) splat(r, laid); }); }
    if (below) below.fill(0);
    for (let r = 0; r < k; r++) if (root(r) === root(k)) splat(r, below);
    alpha.fill(0);
    // 画素の番号は上の行から並ぶので、この部位のある行だけを見る(となりの1行ぶん広げる)
    const none = start[k] === start[k + 1];
    const from0 = none ? 0 : Math.max(0, ay.at[(order[start[k]] / W) | 0] - 1) * w, to0 = none ? 0 : Math.min(h, ay.at[(order[start[k + 1] - 1] / W) | 0] + 3) * w;
    for (let i = from0; i < to0; i++) {
      // 下へ敷くのは、自分の画素のとなり1つ先まで(絵を引き伸ばして描いたときにも、すき間が出ないように)
      if (!(acc[i] || (under && (acc[i - 1] || acc[i + 1] || acc[i - w] || acc[i + w]))) || ink[i] < 20) continue;
      // 絵の外との境は、絵の透明度のほうでなめらかになっているので、染まる部位だけで割合を出す
      const all = ink[i] < 250 ? covered[i] : ax.sum[i % w] * ay.sum[(i / w) | 0];
      const s = Math.min(1, (under ? laid[i] : acc[i]) / Math.max(1, all));
      if (!acc[i] && s < 0.95) continue; // となりの画素へ敷くのは、分かれた部位だけで埋まっている所だけ(ほかの部位へはみ出さない)
      // 重ねて描くので、割合のままだと境目に元の絵の色が残る。となりの割合ぶん濃くして、残りを薄める。
      //   下に同じ部位から分かれた部位が敷いてある分(kin)は、元の絵の色が見えないので濃くしない
      //   先に塗った部位(low)との境目は半分だけ、あとで塗る部位(high)との境目は多めに濃くする。どちらも同じだけ濃くすると、あとの部位が太って見えた
      const kin1 = (below ? below[i] : 0) / Math.max(1, all), low = Math.max(0, lower[i] / Math.max(1, all) - kin1);
      const high = Math.max(0, covered[i] / Math.max(1, all) - s - kin1 - low);
      const other = Math.max(0, 1 - s - kin1);
      alpha[i] = Math.round(255 * Math.min(1, s + s * (other - low * 0.5) + s * high * (1 - s)));
    }
    await put(k, alpha);
  }
  _letGoPixels(order, covered, acc, lower, laid, below, alpha);
};
// マスクを元の細かさで読み、w×h の1画素ごとに、部位の割合(0〜255)を部位の数だけ返す。
//   put(部位, Uint8ClampedArray) を部位ごとに呼ぶ(入れ物は使い回す。全部位ぶんを同時に持たない)。読めなければ false
//   from … 引き継ぎの表(DYE_V2_FALLBACK の1体ぶん)。同じ部位から分かれた部位どうしの境目では、先に塗る(番号が小さい)ほうを下まで敷く。
//   敷かないと、同じ色で染めたときに、分けた所へ元の絵の色の細い線が見えた(モッチーの首・2026-12-22)
const _smoothExactMaskAlphas = async (url, w, h, count, ink, put, from = {}) => {
  try {
    const image = await new Promise((res, rej) => { const im = new window.Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
    const W = image.naturalWidth || image.width, H = image.naturalHeight || image.height;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context || !(W > 0) || !(H > 0)) return false;
    context.drawImage(image, 0, 0);
    const L = _smoothMaskLabels(context, W, H, count);
    canvas.width = canvas.height = 0;
    await _smoothMaskParts(L, W, H, w, h, count, ink, put, from);
    return true;
  } catch (_) { return false; }
};
// 画素の並びから、透明度だけを抜き出す
const _inkOf = (src) => { const ink = new Uint8Array(src.length >> 2); for (let i = 0; i < ink.length; i++) ink[i] = src[i * 4 + 3]; return ink; };
