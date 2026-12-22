// 実装済みのモンスターの染色の部位分けを、**分け方は変えずに境目だけ**元の絵の線・色の変わり目へ寄せて、
// 配信マスク(PNG)にする(2026-10-26・社長「実装されてるモンスターの染色マスクも確認してズレがあったら
// 調整してきれいにして」)。
//
//   node image/refine-dye-mask.js <id> [--out <パス>]   … 試すだけ。既定の出力は tools/out/dye-mask-review/<id>-refined.png
//   node image/refine-dye-mask.js <id> --apply          … 配信マスク(monster-hero/images/monsters/<名前>-dye-mask.PNG)へ書き、
//        images-ally.js のキャッシュキーを付け直す。初回は出発点を tools/art-sources/dye-masks/<名前>-dye-mask-before-refine.png に残す。
//        色相ルール・埋め込み部位マップの子は、15-dye-and-art.jsx の EXACT_DYE_MASKS へ足し、部位定義を {hue:0…} の形にする(手で)
//
// 出発点は「いまゲームが実際に使っている部位分け」(色相ルール・配信マスク・埋め込み部位マップのどれでも、
// getDyeRegionMasks の結果を原寸へ引き伸ばしたもの)。形(四角い範囲・位置の帯)で部位を決めた子や、
// 解析サイズ(384px)で作った子は、境目が絵の線から数画素ずれたり、まっすぐな切れ目が出たりする。
//
// やること
//   ① 元の絵を「同じ色が続くかたまり」に分ける。暗い線(絵の輪郭線・目・口)と半透明のふちは、かたまりに入れない。
//      となりとの色の差が小さく(near)、かたまりの最初の色からも離れすぎない(far)画素だけつなぐ
//   ② かたまりごとに、いまの部位分けの多数決を取る。いちばん多い部位が snap 以上なら、かたまり全体をその部位にする
//      (境目が絵の線・色の変わり目へ寄る)。足りないかたまり(同じ色の面を、形でわざと分けている所)は、
//      いまの分け方のまま残して、中の小さな点だけならす
//   ③ 暗い線は、いまの部位のまま。ただし線のまわりにその部位が無い(はみ出した)ときは、まわりで多い部位へ。
//      染めない線で、まわりが1つの部位だけのもの(瞳のふち・外周の輪郭線)は、その部位へ
//   ④ 小さな点をならす: ほかの部位に囲まれた小さなかたまり(部位の点・つやの点)は、囲んでいる部位へ入れる。
//      暗い点(瞳・口)と、染めない所の中の点はそのまま
//   ⓪ 子ごとの指示(CONFIGS の pre): 今の部位分けが部品を丸ごと別の部位に入れている所は、おおまかな多角形(絵の画素座標)で
//      部位を指示してから①〜④を通す(スキル §4 の指示図と同じ考え方。境目は①②で絵の線へ寄る)
//   ⑤ 子ごとの手直し(CONFIGS): keep … この範囲は今の分け方のまま / set … この範囲の、ある部位を別の部位へ
//      (範囲は絵の幅・高さに対する割合 [x0,y0,x1,y1])
const fs = require('fs');
const path = require('path');
const { currentLabels, labelsToMaskCanvas } = require('./dye-mask-lib');

const TOOLS_DIR = path.join(__dirname, '..');
const DEFAULTS = { near: 22, far: 90, darkV: 60, snap: 0.6, snapDist: 6, speck: 60, thin: 1.6, lineFix: true };
// 子ごとの設定。書いていない値は DEFAULTS
const CONFIGS = {
  // オボロゲソウ(①花 ②茎・葉・足 ③本体): 花びらの中の線と、葉に重なる花びらの先(前は y 590 で横にまっすぐ切れていた)を①へ。
  // 花から首へのびる茎は②。角は絵の線の上に置いた
  Oboro: { post: [
    { from: [-1, 1, 2], to: 0, poly: [[100, 352], [160, 378], [208, 410], [216, 440], [240, 405], [295, 398], [343, 412], [338, 440], [322, 475], [285, 503], [305, 530], [310, 575], [292, 641], [250, 628], [210, 600], [194, 572], [180, 592], [140, 607], [74, 613], [80, 560], [100, 525], [135, 500], [105, 470], [92, 420], [92, 380]] },
    { from: [-1, 1, 2], to: 0, poly: [[675, 412], [750, 388], [800, 420], [805, 375], [870, 330], [925, 325], [925, 380], [905, 440], [890, 465], [940, 475], [955, 520], [967, 575], [895, 580], [858, 570], [842, 555], [840, 590], [800, 625], [758, 640], [735, 600], [738, 560], [750, 525], [762, 505], [710, 470]] },
    { from: -1, to: 0, poly: [[330, 80], [730, 80], [730, 520], [330, 520]] },
    { from: 0, to: 1, poly: [[304, 505], [500, 540], [500, 610], [330, 600], [314, 570], [310, 535]] },
    { from: 0, to: 1, poly: [[500, 540], [600, 555], [700, 508], [752, 503], [736, 562], [700, 590], [600, 610], [500, 610]] },
  ] },
  // イブリース(①毛 ②顔・耳・足 ③翼): 閉じた目のクリーム色は染めない(前は半分だけ染まっていた)。目のまわりの線は②。翼の付け根は③
  Iblis: { post: [
    { from: [-1, 0, 1], to: -1, hue: [30, 65], sat: [0.08, 0.5], val: [0.85, 1], poly: [[200, 220], [250, 220], [250, 247], [200, 247]] },
    { from: [-1, 0, 1], to: -1, hue: [30, 65], sat: [0.08, 0.5], val: [0.85, 1], poly: [[284, 220], [340, 220], [340, 247], [284, 247]] },
    { from: [-1, 0], to: 1, val: [0, 0.84], poly: [[196, 218], [254, 218], [254, 249], [196, 249]] },
    { from: [-1, 0], to: 1, val: [0, 0.84], poly: [[280, 218], [344, 218], [344, 249], [280, 249]] },
    { from: 1, to: 2, val: [0, 0.32], poly: [[135, 270], [160, 285], [153, 312], [130, 312]] },
    { from: 1, to: 2, val: [0, 0.32], poly: [[397, 270], [372, 285], [379, 312], [402, 312]] },
  ] },
  // 剣士モッチー: 銀のふち取り②の、線のわきに残った明るい所と、肌①のふちに残った桃色を埋める。黒い輪郭線は今までどおり染めない
  KenshiMocchi: { keepDark: 0.42, post: [
    { from: -1, to: 1, sat: [0, 0.2], val: [0.42, 1], poly: [[90, 480], [1164, 480], [1164, 1225], [90, 1225]] },
    { from: -1, to: 0, hue: [325, 12], sat: [0.25, 1], val: [0.6, 1], poly: [[480, 500], [790, 500], [790, 645], [480, 645]] },
    { from: -1, to: 0, hue: [325, 12], sat: [0.25, 1], val: [0.6, 1], poly: [[400, 860], [860, 860], [860, 1080], [400, 1080]] },
  ] },
  // パンドラ(①=右足の網タイツ ②=悪魔の側の服・翼・しっぽ ③=天使の側の服・翼・輪 ④=紫の髪 ⑤=淡い髪)。
  // フリル・胸のリボン・すその、点々と染まらない所と段々の縁を埋める。肌(薄紫・肌色)とお腹の模様は染めないまま
  // (多角形は服の上だけ。肌は薄紫が彩度0.1〜0.15・肌色が0.1以上なので、白い布は彩度0.085までにして分ける)
  Pandora: { post: [
    // 首の黒い布と左の肩ひも(黒)は②。右半分の点々も②にそろえる。金の飾りは今のまま
    { from: [-1, 2], to: 1, val: [0, 0.45], poly: [[470, 466], [546, 466], [546, 516], [512, 532], [470, 520]] },
    { from: -1, to: 1, val: [0, 0.45], poly: [[448, 566], [490, 512], [514, 528], [470, 572]] },
    // 紫の髪④のてっぺんの明るいつや
    { from: -1, to: 3, hue: [280, 325], sat: [0.45, 1], poly: [[418, 90], [511, 90], [511, 190], [418, 190]] },
    // 左目のまつ毛(黒)と目じりの白は染めない
    { from: 3, to: -1, val: [0, 0.3], poly: [[372, 326], [420, 326], [420, 402], [372, 402]] },
    { from: 3, to: -1, sat: [0, 0.25], val: [0.75, 1], poly: [[372, 320], [420, 320], [420, 402], [372, 402]] },
    { from: -1, to: 1, val: [0, 0.6], poly: [[405, 562], [512, 562], [512, 712], [405, 712]] },
    { from: -1, to: 1, sat: [0.35, 1], poly: [[405, 562], [512, 562], [512, 712], [405, 712]] },
    { from: -1, to: 2, sat: [0, 0.07], val: [0.75, 1], poly: [[512, 586], [535, 572], [575, 568], [604, 586], [612, 712], [512, 712]] },
    { from: -1, to: 2, sat: [0.35, 1], poly: [[512, 590], [548, 590], [548, 712], [512, 712]] },
    { from: -1, to: 1, val: [0, 0.6], poly: [[388, 766], [507, 792], [506, 975], [270, 975], [270, 880]] },
    { from: -1, to: 1, sat: [0.4, 1], poly: [[388, 766], [507, 792], [506, 975], [270, 975], [270, 880]] },
    { from: -1, to: 2, sat: [0, 0.085], val: [0.7, 1], poly: [[507, 792], [630, 764], [740, 880], [740, 975], [504, 975]] },
    { from: -1, to: 2, hue: [34, 58], sat: [0.2, 1], poly: [[507, 792], [630, 764], [740, 880], [740, 960], [504, 960]] },
    { from: -1, to: 2, sat: [0, 0.13], val: [0.7, 1], poly: [[507, 792], [630, 764], [740, 880], [740, 955], [504, 955]] },
    { from: -1, to: 1, sat: [0, 0.085], val: [0.75, 1], poly: [[345, 570], [416, 570], [416, 650], [345, 650]] },
    { from: -1, to: 2, sat: [0, 0.085], val: [0.75, 1], poly: [[602, 570], [664, 570], [664, 650], [602, 650]] },
    { from: -1, to: 1, sat: [0, 0.085], val: [0.75, 1], poly: [[365, 985], [495, 985], [495, 1045], [365, 1045]] },
    { from: -1, to: 1, val: [0, 0.45], poly: [[225, 745], [340, 745], [340, 840], [225, 840]] },
    { from: -1, to: 1, val: [0, 0.45], poly: [[205, 940], [375, 940], [375, 1160], [205, 1160]] },
  ], fillHoles: [
    { to: 1, max: 160, poly: [[345, 562], [512, 562], [512, 712], [345, 712]] },
    { to: 2, max: 160, poly: [[512, 562], [664, 562], [664, 712], [512, 712]] },
    { to: 1, max: 260, poly: [[388, 766], [507, 792], [506, 975], [270, 975], [270, 880]] },
    { to: 2, max: 260, poly: [[507, 792], [630, 764], [740, 880], [740, 975], [504, 975]] },
    { to: 1, max: 200, poly: [[200, 940], [380, 940], [380, 1220], [160, 1220]] },
  ] },
  // モッチー: 口ばし③の点が、足と葉の境・体の外の縁に混じっていた。口ばしは y 240〜356 にしか無いので、その上と下の③は体①へ。
  // 右手の先(x 838 から右)は、マスクが縦に切れて染まらなかった(目とお腹の白い所は染めないまま)
  Mocchi: { post: [
    { from: 2, to: 0, poly: [[0, 0], [1024, 0], [1024, 236], [0, 236]] },
    { from: 2, to: 0, poly: [[0, 362], [1024, 362], [1024, 1024], [0, 1024]] },
    { from: 2, to: 0, poly: [[0, 230], [306, 230], [306, 366], [0, 366]] },
    { from: 2, to: 0, poly: [[712, 230], [1024, 230], [1024, 366], [712, 366]] },
    { from: -1, to: 0, poly: [[720, 380], [1024, 380], [1024, 720], [720, 720]] },
  ] },
  // 石の面ごとのかたまりを多数決で1つの部位にそろえる(縦横の直線をやめて、石の切れ目で分ける。2026-10-27 社長)
  // 肩の石は腕②(社長)。肩の上の面は胸と同じ色で続いているので、肩の上の明るい稜線((345,215)→(290,335)・右は
  // (708,215)→(770,335))と、その先の切れ込み・肩の下のふちの線を角にした多角形で分ける。稜線の先から切れ込みまで
  // (左 (290,335)→(291,361)・右 (770,335)→(765,357))の約30pxだけは、絵に線が無い
  // 右の脇の下の石(左と同じく腕②)の中が①と②のぎざぎざだった。左は透明な隙間(x 680〜715)、上は胴の石のふちの線
  // ((712,462)→(748,433))に囲まれているので、角をそこに置いた多角形で②にする
  Golem: { near: 14, far: 60, snap: 0.01, snapDist: Infinity, post: [
    { from: 0, to: 1, poly: [[711, 463], [748, 433], [800, 433], [800, 565], [711, 565]] },
    { from: 0, to: 1, poly: [[349, 212], [236, 222], [156, 330], [184, 359], [281, 394], [291, 361], [290, 335]] },
    { from: 0, to: 1, poly: [[706, 212], [832, 214], [912, 330], [882, 352], [788, 394], [765, 357], [770, 335]] },
  ] },
  // 白い毛は②、紫の毛は①。あご下・胸の陰になった白い毛と、右後ろ足(四角い範囲の外で縦に切れていた)が①に入っていた。
  // 白い毛は陰でも彩度が低い(0.28未満)か青緑寄り、紫の毛は色相240前後で彩度0.5前後なので、色で分ける。尾の先の白(染めない)は触らない
  Tiger: { far: 250, snap: 0.01, snapDist: Infinity, pre: [
    { from: 0, to: 1, sat: [0, 0.28], poly: [[0, 300], [700, 300], [700, 1024], [0, 1024]] },
    // あご下の陰は青緑(色相150〜228)に寄っていて彩度も少し高い。紫の毛は色相240前後
    { from: 0, to: 1, sat: [0, 0.45], hue: [150, 228], poly: [[0, 300], [700, 300], [700, 1024], [0, 1024]] },
    // 尾の先の白い毛も②(2026-10-27 社長が決めた)。尾の白は体の白とつながっていないので、尾のまわり(x 700 より右。
    // 脚の白は x 690 まで、尾の白は x 735 から)で、彩度0.28未満を②にする。紫の毛(彩度0.5前後)は動かない
    { from: [-1, 0], to: 1, sat: [0, 0.28], poly: [[700, 400], [1024, 400], [1024, 720], [700, 720]] },
  ] },
  // 黒目は②。明るい下半分と右のふちが体①に入っていた。黒目②から、色が続くかぎり体①へ広げる(黒目のまわりの黒い線で止まる)。
  // 最初は円で指示していて、円を y=405 で切った所に黒目の上のふちが体のまま残っていた(2026-10-27 部長の指摘で作り直し)
  // 頭のてっぺんの暗い紫(明るさ0.36〜0.47)は後ろの髪②なのに、四角い③(光る髪)のかたまりになっていた。
  // ②から、明るさ0.5以下の画素をたどって③へ広げる(光る髪は明るいので動かない)
  Illumine: { grow: [{ from: 2, to: 1, diff: 40, val: [0, 0.5], box: [230, 60, 580, 280] }], post: [
    // 2026-12-22: 顔のふちに混じった②、目のまわり・体の線に混じった③、頭のふちに混じった③(どれも暗い所)を、まわりの部位へ
    { from: 2, to: 1, val: [0, 0.5], poly: [[190, 60], [600, 60], [640, 300], [480, 300], [470, 150], [320, 150], [300, 300], [150, 300]] },
    { from: [-1, 1, 2], to: 0, val: [0, 0.5], poly: [[318, 182], [345, 160], [396, 148], [447, 160], [474, 182], [480, 240], [466, 285], [430, 306], [362, 306], [328, 285], [314, 240]] },
    { from: [-1, 2], to: 0, val: [0, 0.32], poly: [[290, 306], [502, 306], [640, 560], [520, 640], [480, 925], [312, 925], [272, 640], [152, 560]] },
    // 額の2本の巻き毛は、先まで④(前は桃色の所が③や⑤になっていた)
    { from: [-1, 0, 1, 2, 4], to: 3, val: [0.5, 1], poly: [[284, 140], [324, 148], [364, 158], [348, 214], [292, 214]] },
    { from: [-1, 0, 1, 2, 4], to: 3, val: [0.5, 1], poly: [[366, 134], [468, 134], [480, 200], [446, 200], [430, 166], [372, 174]] },
  ] },
  // 脚は体の毛①なのに、脚の中の四角い所だけが①で、まわりは雲②になっていた。脚は赤茶のふちの線で囲まれているので、
  // ①から色の差の小さい画素をたどって広げる(ふちの線で止まる)
  // ボタンの目の中の花(水色)は⑤(区分け「⑤=ボタンの目」)なのに①だった。⑤から、目の中だけたどる。
  // 顔の左下の雲(淡い桃・水色)に③(帽子)が入り込んでいたので、②からたどって戻す
  Dreamy: { grow: [
    { from: 1, to: 0, diff: 25, hue: [12, 58], sat: [0.15, 1], box: [150, 480, 420, 712] },
    { from: 0, to: 4, diff: 90, hue: [170, 358], box: [232, 160, 275, 220] },
    { from: 2, to: 1, diff: 30, box: [185, 160, 255, 220] },
  ], post: [
    // 額にかかる雲②の、黄色い影が体①に入っていた(2026-12-22)
    { from: 0, to: 1, poly: [[268, 112], [325, 112], [336, 158], [268, 158]] },
  ] },
  // エイキ(区分け: ①=髪・腹のリボン・桜系の飾り / ②=刀身・足元のオーラ / ③=鎧)。2026-10-27 部長・社長の答え:
  // 羽の内側の濃い紫の板は③(色相295〜330・明るさ0.62以下)、桃色の房飾り・結び目は①(色相326〜352・彩度0.55以上・明るさ0.62以上。紫の板は色相317前後で明るさ0.6以下なので分かれる)、
  // 足元の桃色の花びらも①(淡いので彩度0.3以上)。
  // 範囲(房飾り7本と足元のまわり)はゆるく取り、境目は色の条件で決める。足元のオーラ(②)は from に入れないので動かない
  Eiki: { edgeFill: false, pre: [
    { from: [-1, 0], to: 2, hue: [295, 330], sat: [0.3, 1], val: [0, 0.62], poly: [[0, 300], [1024, 300], [1024, 1130], [0, 1130]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[150, 520], [210, 520], [210, 700], [150, 700]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[20, 780], [100, 780], [100, 920], [20, 920]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[290, 720], [380, 720], [380, 980], [290, 980]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[375, 520], [450, 520], [450, 680], [375, 680]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[525, 520], [600, 520], [600, 680], [525, 680]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[720, 520], [810, 520], [810, 700], [720, 700]] },
    { from: [-1, 2], to: 0, hue: [326, 352], sat: [0.55, 1], val: [0.62, 1], poly: [[860, 780], [950, 780], [950, 930], [860, 930]] },
    { from: [-1, 2], to: 0, hue: [318, 352], sat: [0.3, 1], val: [0.6, 1], poly: [[380, 980], [600, 980], [600, 1135], [380, 1135]] },
  ] },
  // 黒目は彩度1.0、まぶたの黄色は0.57なので、彩度0.85以上の画素だけ進む
  // 黒目のふちの暗い帯も黒目なので、暗い画素(線の扱い)も進む(lines)
  // 黒目の上のふちの暗い所は線として扱われ、線のそろえで①へ戻っていたので、最後にもう一度たどる(growPost)
  Suezo: { grow: [{ from: 0, to: 1, diff: 40, sat: [0.85, 1], lines: true, box: [400, 360, 760, 690] }], growPost: [{ from: 0, to: 1, diff: 40, sat: [0.85, 1], lines: true, box: [400, 360, 760, 690] }], post: [
    // 黒目と白目の境に、まぶた①の細い輪が残っていた(2026-12-22)。黒目のふちは彩度0.8以上で暗い(明るさ0.85以下)。y 662 から下はまぶた
    { from: [-1, 0], to: 1, sat: [0.8, 1], val: [0, 0.85], poly: [[395, 350], [765, 350], [765, 662], [395, 662]] },
  ] },
  // 腕の肌色は肌③、緑のひれは①。左腕は肌色の所まで①、右腕は上半分だけ③で、左右が食い違っていた
  Yaobikuni: { grow: [
    // 肌色(色相0〜45)は肌③から、緑・黄緑(55〜140)はひれ①から、色が続くかぎり広げる。桃色の髪(色相340前後)はどちらにも入らない。
    // 最初は四角い範囲と色相で決めていて、範囲の下のふち(y=830)でしっぽのふちの黄緑の筋が横に切れていた(2026-10-27 作り直し)
    { from: [0, 1], to: 2, diff: 40, hue: [0, 45], box: [100, 380, 920, 900] },
    { from: [1, 2], to: 0, diff: 40, hue: [55, 140], box: [0, 380, 1024, 1536] },
    // しっぽの左のふちのつや(淡い黄緑の白っぽい筋。x 333〜338・y 843〜870)が染めないままだったので、①からたどる
    { from: -1, to: 0, diff: 40, hue: [50, 110], sat: [0.05, 1], box: [315, 800, 365, 960] },
  ] },
  // 腕と手(水色のひれ)は肌②。手の先とひじのまわりが髪①に入っていた。肌②から、色が続くかぎり髪①へ広げる
  // (2026-10-27 部長の指摘「形で範囲を決めない」。最初は多角形で指示していて、左腕の上に縦の直線が残っていた)
  // 腕は色相190〜208、髪は218〜228(どちらも水色〜青のぼかしなので、色相で分ける)
  // 手のそばの髪の筋(色相210〜235・彩度0.85以上)が肌②に入っていた所は、髪①から色をたどって取り戻す
  Undine: { grow: [
    { from: 0, to: 1, diff: 40, hue: [185, 208], box: [150, 560, 800, 860] },
    // しっぽ(y 745 から下・x 300〜645)も同じ青なので、そこには入らないよう、腕の上と手のそばに分ける
    // 箱は1つの範囲としてまとめて使う(分けて順に広げると、箱の継ぎ目で髪の筋が横一直線に切れた)
    { from: 1, to: 0, diff: 40, hue: [210, 235], sat: [0.85, 1], boxes: [[150, 420, 380, 745], [150, 745, 298, 900], [590, 420, 860, 745], [648, 745, 860, 900]] },
    // 左の髪の筋の先(x 228〜238・y 758〜775)は半透明のふちなので、半透明もたどる(lines)。手の輪郭の暗い青(明るさ0.85未満)には入らない
    { from: 1, to: 0, diff: 40, hue: [208, 235], sat: [0.85, 1], val: [0.85, 1], lines: true, box: [215, 740, 240, 785] },
  ] },
  // ピクシー(2026-11-14 社長「ピクシーの染色めちゃくちゃ荒いね」): ①髪 ②肌 ③服・翼・しっぽ。
  // 色相ルールでは髪の下の内側(薄紫・色相260〜330)が③や染めない所になり、青に染めると顔の横に赤・ピンクの筋が残った。
  // 頭のまわり(顔の四角は外す)の、色相250〜10・彩度0.12以上(ふちの淡い紫も)を髪①にする。顔の肌(彩度0.07)・角と翼の爪(彩度0.1〜0.2・色相15〜30)・
  // 赤い目(顔の四角の中)は入らない。胸のハートの白(肌の色が見えている所)は肌②
  Pixie: { pre: [
    { from: [-1, 1, 2], to: 0, hue: [250, 10], sat: [0.12, 1], poly: [[462, 145], [716, 145], [716, 292], [462, 292]] },
    { from: [-1, 1, 2], to: 0, hue: [250, 10], sat: [0.12, 1], poly: [[462, 292], [522, 292], [522, 342], [552, 342], [552, 398], [466, 398]] },
    { from: [-1, 1, 2], to: 0, hue: [250, 10], sat: [0.12, 1], poly: [[648, 292], [714, 292], [704, 360], [692, 398], [622, 398], [622, 342], [648, 342]] },
    // 前髪の先(下へとがった所)は y 298 まで下りている。上の四角(y 292 まで)では先が肌②に残り、染めると前髪の下ふちが
    // 段々に見えた(2026-11-14 窓口)。前髪の先は明るい(明るさ0.82以上・彩度0.3以上)ので、暗いまつ毛(0.75以下)は入らない
    { from: [-1, 1, 2], to: 0, hue: [320, 10], sat: [0.3, 1], val: [0.82, 1], poly: [[520, 288], [650, 288], [650, 300], [520, 300]] },
    // あごの下に見える髪の先(紫・色相280〜330)。チョーカーの赤(色相350前後)は入らない
    { from: [-1, 1, 2], to: 0, hue: [280, 330], sat: [0.12, 1], poly: [[552, 342], [622, 342], [622, 398], [552, 398]] },
    { from: [-1, 0, 2], to: 1, sat: [0, 0.15], val: [0.8, 1], poly: [[545, 398], [615, 398], [615, 448], [545, 448]] },
    // 首の影の帯(チョーカーの上・彩度0.2〜0.5・明るい)は肌②。チョーカー(彩度0.7・明るさ0.7以下)は③のまま
    { from: [-1, 0, 2], to: 1, sat: [0.15, 0.5], val: [0.85, 1], poly: [[558, 366], [610, 366], [610, 384], [558, 384]] },
  ], post: [
    // 赤い目(瞳・まつ毛)は染めない。髪①と肌②に混ざって入り、青に染めると目が青く欠けた。目の四角の中の、彩度0.25以上の赤だけ
    // 目の外の髪のふち(左 x 517 まで・右 x 646 から)にかからないよう、まつ毛の高さ(y 308 まで)だけ外へ広げる
    // 目の四角の上のほう(y 300 まで)は前髪の先と重なるので、暗いまつ毛(明るさ0.82未満)だけ
    { from: [0, 1, 2], to: -1, hue: [320, 20], sat: [0.25, 1], val: [0, 0.82], poly: [[517, 295], [562, 295], [562, 300], [517, 300]] },
    { from: [0, 1, 2], to: -1, hue: [320, 20], sat: [0.25, 1], val: [0, 0.82], poly: [[602, 295], [648, 295], [648, 300], [602, 300]] },
    { from: [0, 1, 2], to: -1, hue: [320, 20], sat: [0.25, 1], poly: [[517, 300], [562, 300], [562, 332], [521, 332], [521, 308], [517, 308]] },
    { from: [0, 1, 2], to: -1, hue: [320, 20], sat: [0.25, 1], poly: [[602, 300], [648, 300], [648, 308], [644, 308], [644, 332], [602, 332]] },
    // 前髪と額の境目は色で決め直す。かたまりの多数決で、前髪のあいだの肌のくさびが髪①に約10px食い込み、
    // 染めると前髪の下ふちが段々に見えた(2026-11-14 窓口)。肌(彩度0.12未満・明るさ0.9以上)は肌②、明るい赤は髪①
    { from: [-1, 0], to: 1, sat: [0, 0.12], val: [0.9, 1], poly: [[516, 250], [652, 250], [652, 345], [516, 345]] },
    { from: [-1, 1], to: 0, hue: [320, 10], sat: [0.3, 1], val: [0.82, 1], poly: [[516, 250], [652, 250], [652, 298], [516, 298]] },
    // 目のふちの明るい画素(肌と目のあいだのにじみ・彩度0.25未満)は肌②。染めない所のまま残ると、肌を濃い色にしたとき
    // 目のまわりに白・ピンクの点や四角が出た(2026-11-14 窓口)
    { from: -1, to: 1, sat: [0, 0.25], val: [0.8, 1], poly: [[514, 292], [566, 292], [566, 336], [514, 336]] },
    { from: -1, to: 1, sat: [0, 0.25], val: [0.8, 1], poly: [[598, 292], [651, 292], [651, 336], [598, 336]] },
    // 右のまつ毛の先(x 627〜646)は髪の上へはみ出して描かれ、髪①に入っていた。まつ毛は暗い(明るさ0.75以下)ので、それだけ
    { from: [0, 1, 2], to: -1, hue: [320, 20], sat: [0.25, 1], val: [0, 0.75], poly: [[624, 294], [647, 294], [647, 312], [624, 312]] },
    // 髪の中に残った、染めない暗い点(髪の影の線)は髪①へ。顔の四角(目)には入らない
    { from: -1, to: 0, hue: [250, 10], sat: [0.12, 1], poly: [[462, 145], [716, 145], [716, 292], [462, 292]] },
    { from: -1, to: 0, hue: [250, 10], sat: [0.12, 1], poly: [[462, 292], [516, 292], [516, 342], [552, 342], [552, 398], [466, 398]] },
    { from: -1, to: 0, hue: [250, 10], sat: [0.12, 1], poly: [[649, 292], [714, 292], [704, 360], [692, 398], [622, 398], [622, 342], [649, 342]] },
    // 右の翼の爪(③)の左のふち1画素が髪①に入っていた(爪のまわりに髪は無い・x 692 より左は透明)
    { from: 0, to: 2, poly: [[693, 340], [716, 340], [716, 376], [693, 376]] },
    // 目のまわりにまぎれた髪①の画素(前髪の先より下・髪のふちより内側)。暗いのはまつ毛(染めない)、明るいのは肌②
    { from: 0, to: -1, val: [0, 0.8], poly: [[519, 297], [566, 297], [566, 336], [519, 336]] },
    { from: 0, to: 1, val: [0.8, 1], poly: [[519, 297], [566, 297], [566, 336], [519, 336]] },
    { from: 0, to: -1, val: [0, 0.8], poly: [[598, 297], [644, 297], [644, 336], [598, 336]] },
    { from: 0, to: 1, val: [0.8, 1], poly: [[598, 297], [644, 297], [644, 336], [598, 336]] },
    // まつ毛の帯(瞳より上・y 292〜308)の、細い線と線にはさまれた明るい画素と線のふちの中間色(明るさ0.7以上)は肌②。
    // となりが肌でないので下の erode では寄らず、濃い色の肌の中に白い点として残った。瞳はこの高さでは暗い
    { from: -1, to: 1, val: [0.7, 1], poly: [[514, 292], [566, 292], [566, 308], [514, 308]] },
    { from: -1, to: 1, val: [0.7, 1], poly: [[598, 292], [651, 292], [651, 308], [598, 308]] },
  ], erode: [
    // 目のふちの明るいにじみ(明るさ0.8以上)を、となりの肌②へ2画素まで寄せる
    { from: -1, to: 1, val: [0.8, 1], passes: 2, poly: [[514, 292], [566, 292], [566, 336], [514, 336]] },
    { from: -1, to: 1, val: [0.8, 1], passes: 2, poly: [[598, 292], [651, 292], [651, 336], [598, 336]] },
  ] },
};

const args = process.argv.slice(2);
const id = args.find(a => !a.startsWith('--'));
const outArg = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
if (!id && require.main === module) { console.log('使い方: node image/refine-dye-mask.js <id> [--out <パス>]'); process.exit(1); }
const cfg = { ...DEFAULTS, ...(CONFIGS[id] || {}) };

const hsvOf = (d, i) => {
  const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
  let h = 0;
  if (dl) { if (mx === r) h = 60 * (((g - b) / dl) % 6); else if (mx === g) h = 60 * ((b - r) / dl + 2); else h = 60 * ((r - g) / dl + 4); }
  if (h < 0) h += 360;
  return [h, mx ? dl / mx : 0, mx];
};
// 点が多角形の中か(座標は絵の画素)
const inPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const refine = (srcData, Lin, W, H, cfg) => {
  const N = W * H;
  // 子ごとの指示(pre): 多角形の中を、ある部位にしてから仕上げる(指示図の代わり)。
  // 多角形はおおまかでよい。そのあとの①②で、境目が絵の線・色の変わり目へ寄る
  const L0 = new Int8Array(Lin);
  for (const pr of cfg.pre || []) {
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (const [x, y] of pr.poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
      const i = y * W + x;
      if (L0[i] < -1 || !inPoly(x + 0.5, y + 0.5, pr.poly)) continue;
      if (pr.from !== undefined && !(Array.isArray(pr.from) ? pr.from : [pr.from]).includes(L0[i])) continue;
      // hue: [下, 上] … その色相の画素だけ(肌色とひれの緑のように、ぼかしで続く2色を色で分けるとき)
      // sat: [下, 上] … その彩度の画素だけ(陰で暗くなった白い毛と、紫の毛を分けるとき)
      if (pr.sat) { const sat = hsvOf(srcData, i)[1]; if (sat < pr.sat[0] || sat > pr.sat[1]) continue; }
      if (pr.val) { const va = hsvOf(srcData, i)[2]; if (va < pr.val[0] || va > pr.val[1]) continue; }
      if (pr.hue) { const [h, sat] = hsvOf(srcData, i); if (sat < 0.06 || !(pr.hue[0] <= pr.hue[1] ? (h >= pr.hue[0] && h <= pr.hue[1]) : (h >= pr.hue[0] || h <= pr.hue[1]))) continue; }
      L0[i] = pr.to;
    }
  }
  const scale2 = (Math.max(W, H) / 1024) ** 2;
  const px = (i) => [srcData[i * 4], srcData[i * 4 + 1], srcData[i * 4 + 2]];
  const vOf = (i) => Math.max(srcData[i * 4], srcData[i * 4 + 1], srcData[i * 4 + 2]);
  const d = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const opaque = (i) => L0[i] >= -1;
  const isLine = (i) => !opaque(i) || srcData[i * 4 + 3] < 250 || vOf(i) < cfg.darkV;
  const nb4 = (i) => { const x = i % W, o = []; if (x > 0) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (i >= W) o.push(i - W); if (i < N - W) o.push(i + W); return o; };

  // ① かたまりに分ける
  const seg = new Int32Array(N).fill(-1);
  const segs = [];
  for (let s = 0; s < N; s++) {
    if (seg[s] >= 0 || !opaque(s) || isLine(s)) continue;
    const k = segs.length, seed = px(s), members = [s];
    seg[s] = k;
    for (let q = 0; q < members.length; q++) {
      const p = members[q], cp = px(p);
      for (const n of nb4(p)) {
        if (seg[n] >= 0 || !opaque(n) || isLine(n)) continue;
        const cn = px(n);
        if (d(cp, cn) <= cfg.near && d(seed, cn) <= cfg.far) { seg[n] = k; members.push(n); }
      }
    }
    segs.push(members);
  }
  // ② 多数決。付け直すのは、もとの境目から snapDist 画素以内だけ(境目のずれを直すため。離れた所まで塗り替えると、
  // 金の星とスカートの金のしまのように、つながった別の部品の分け方まで変えてしまう)
  const L = new Int8Array(L0);
  let snapped = 0, kept = 0;
  const SNAP_D = Number.isFinite(cfg.snapDist) ? Math.max(1, Math.round(cfg.snapDist * Math.sqrt(scale2))) : Infinity;
  const bdist = new Uint16Array(N).fill(65535);
  if (Number.isFinite(SNAP_D)) {
    let front = [];
    for (let i = 0; i < N; i++) if (opaque(i) && nb4(i).some(j => opaque(j) && L0[j] !== L0[i])) { bdist[i] = 0; front.push(i); }
    for (let dd = 1; dd <= SNAP_D && front.length; dd++) {
      const next = [];
      for (const i of front) for (const j of nb4(i)) if (opaque(j) && bdist[j] > dd) { bdist[j] = dd; next.push(j); }
      front = next;
    }
  }
  for (const members of segs) {
    const cnt = new Map();
    for (const p of members) cnt.set(L0[p], (cnt.get(L0[p]) || 0) + 1);
    let top = null, tn = 0;
    for (const [lab, n] of cnt) if (n > tn) { tn = n; top = lab; }
    if (cnt.size === 1) continue;
    if (tn / members.length >= cfg.snap) { for (const p of members) if (bdist[p] <= SNAP_D || !Number.isFinite(SNAP_D)) L[p] = top; snapped++; }
    else kept++;
  }
  // ②の続き: 細いかたまり(石のふちの明るい面・スカートの折り目の淡い線)で、まわりの8割以上が1つの部位なら、その部位へ。
  // まわりが透明(絵の外)の細い部品(剣・細い髪)は、まわりが1つの部位にならないので動かない
  let thin = 0;
  for (let k = 0; k < segs.length; k++) {
    const members = segs[k];
    if (members.length > 4000 * scale2) continue;
    const lab = L[members[0]];
    if (members.some(p => L[p] !== lab)) continue;
    const around = new Map();
    let per = 0;
    for (const p of members) for (const n of nb4(p)) {
      if (seg[n] === k) continue;
      per++;
      const key = !opaque(n) ? 'T' : isLine(n) ? null : L[n];
      if (key !== null) around.set(key, (around.get(key) || 0) + 1);
    }
    if (!per || members.length / per >= cfg.thin) continue;
    let top = null, tn = 0, all = 0;
    for (const [key, n] of around) { all += n; if (n > tn) { tn = n; top = key; } }
    if (top === null || top === 'T' || top === lab || tn / all < 0.8) continue;
    for (const p of members) L[p] = top;
    thin++;
  }
  // ②の続き(子ごと): grow … to の部位から、色が続くかぎり from の部位へ広げる(形でなく絵の色と線で決める)。
  // となりとの色の差が diff 以下で、暗い線でない画素だけ進む。進んでよい範囲 box(絵の画素 [x0,y0,x1,y1])はゆるく取り、
  // 部品がその中に収まるようにする(色が途切れた所で止まるので、box のふちは境目にならない)。boxes で複数の箱を1つの範囲にできる
  let grown = 0;
  const runGrow = (list) => { for (const g of list || []) {
    const gb = g.boxes || [g.box];
    const inB = (i) => { const x = i % W, y = (i - x) / W; return gb.some(b => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]); };
    let front = [];
    for (let i = 0; i < N; i++) if (L[i] === g.to && inB(i) && (g.lines || !isLine(i))) front.push(i);
    while (front.length) {
      const next = [];
      for (const i of front) for (const j of nb4(i)) {
        if (!(Array.isArray(g.from) ? g.from.includes(L[j]) : L[j] === g.from) || !inB(j) || (isLine(j) && !g.lines) || !opaque(j) || d(px(i), px(j)) > g.diff) continue;
        if (g.sat) { const sa = hsvOf(srcData, j)[1]; if (sa < g.sat[0] || sa > g.sat[1]) continue; }
        if (g.val) { const va = hsvOf(srcData, j)[2]; if (va < g.val[0] || va > g.val[1]) continue; }
        if (g.hue) { const h = hsvOf(srcData, j)[0]; if (!(g.hue[0] <= g.hue[1] ? (h >= g.hue[0] && h <= g.hue[1]) : (h >= g.hue[0] || h <= g.hue[1]))) continue; }
        L[j] = g.to; grown++; next.push(j);
      }
      front = next;
    }
    // 広げた部品のふちに残った、元の部位の細い筋(ぼかし・線のきわ)を④でならせるよう、
    // 広げた部位に囲まれた from の小さな塊はそのあとの「小さな点をならす」で拾う
  } };
  runGrow(cfg.grow);
  if (grown) console.log(`色をたどって広げた画素 ${grown}`);
  // ③ 暗い線: まわり(半径3)に同じ部位が無ければ、まわりで多い部位へ
  if (cfg.lineFix) {
    const next = new Int8Array(L);
    for (let i = 0; i < N; i++) {
      if (!opaque(i) || !isLine(i) || L[i] < 0) continue;
      const x = i % W, y = (i - x) / W;
      const cnt = new Map();
      let same = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!opaque(j) || isLine(j)) continue;
        if (L[j] === L[i]) same++;
        cnt.set(L[j], (cnt.get(L[j]) || 0) + 1);
      }
      if (same || !cnt.size) continue;
      let top = null, tn = 0;
      for (const [lab, n] of cnt) if (n > tn) { tn = n; top = lab; }
      next[i] = top;
    }
    L.set(next);
    // 染めない暗い線のうち、まわり(半径3)が1つの部位だけのもの(瞳のふち・部位の中の線・絵の外周の輪郭線)は、その部位へ。
    // 染めても線は暗いまま残るので、白やパステルで染めたときに線の途切れが点線になって見えるのを防ぐ。
    // まわりに染めない所(白目・肌など)がある線はそのまま
    for (let pass = 0; pass < 2; pass++) {
      const nx2 = new Int8Array(L);
      for (let i = 0; i < N; i++) {
        if (!opaque(i) || !isLine(i) || L[i] !== -1) continue;
        const x = i % W, y = (i - x) / W;
        let only = null, mixed = false;
        for (let dy = -3; dy <= 3 && !mixed; dy++) for (let dx = -3; dx <= 3; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (!opaque(j) || (isLine(j) && L[j] === -1)) continue;
          if (L[j] < 0 || (only !== null && L[j] !== only)) { mixed = true; break; }
          only = L[j];
        }
        if (!mixed && only !== null) nx2[i] = only;
      }
      L.set(nx2);
    }
    // 部位と部位のあいだの線は、まわり(半径2)の線の多数決でそろえる(交互に入って点線に見えるのを防ぐ)
    for (let pass = 0; pass < 2; pass++) {
      const nx3 = new Int8Array(L);
      for (let i = 0; i < N; i++) {
        if (!opaque(i) || !isLine(i) || L[i] < 0) continue;
        const x = i % W, y = (i - x) / W;
        const cnt = new Map();
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (!opaque(j) || !isLine(j) || L[j] < 0) continue;
          cnt.set(L[j], (cnt.get(L[j]) || 0) + 1);
        }
        let top = L[i], tn = 0;
        for (const [lab, n] of cnt) if (n > tn) { tn = n; top = lab; }
        nx3[i] = top;
      }
      L.set(nx3);
    }
  }
  // ④ 小さな点をならす
  const SPECK = Math.max(4, Math.round(cfg.speck * scale2));
  let specks = 0;
  for (let pass = 0; pass < 2; pass++) {
    const seen = new Uint8Array(N);
    for (let s = 0; s < N; s++) {
      if (seen[s] || !opaque(s)) continue;
      const lab = L[s], comp = [s];
      seen[s] = 1;
      const around = new Map();
      let edge = false;
      for (let q = 0; q < comp.length; q++) {
        const p = comp[q];
        if (p % W === 0 || p % W === W - 1 || p < W || p >= N - W) edge = true;
        for (const n of nb4(p)) {
          if (!opaque(n)) { edge = true; continue; }
          if (L[n] === lab) { if (!seen[n]) { seen[n] = 1; comp.push(n); } }
          else around.set(L[n], (around.get(L[n]) || 0) + 1);
        }
        if (comp.length > SPECK) break;
      }
      if (comp.length > SPECK) { // 大きいかたまりは残りも見た印だけ付ける
        for (let q = 0; q < comp.length; q++) for (const n of nb4(comp[q])) if (opaque(n) && L[n] === lab && !seen[n]) { seen[n] = 1; comp.push(n); }
        continue;
      }
      if (edge || around.size !== 1) continue;
      const outer = [...around.keys()][0];
      if (outer < 0) { if (lab >= 0 && comp.every(p => isLine(p))) continue; }
      // 暗い点(瞳・口・線)を染めない所から部位へは入れない
      if (lab < 0 && comp.some(p => vOf(p) < cfg.darkV + 30)) continue;
      for (const p of comp) L[p] = outer;
      specks++;
    }
  }
  // ④の続き: 部位と部位のあいだに挟まった、暗くない小さな塗り残し(まぶたのふちの淡い線など)は、
  // 画素ごとに色がいちばん近いとなりの部位へ。透明に触れるもの・染めない所(白目など)とつながるものはそのまま
  {
    const seen = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (seen[s0] || !opaque(s0) || L[s0] !== -1) continue;
      const comp = [s0];
      seen[s0] = 1;
      let bad = false;
      for (let q = 0; q < comp.length; q++) {
        for (const n of nb4(comp[q])) {
          if (!opaque(n)) { bad = true; continue; }
          if (L[n] === -1 && !seen[n]) { seen[n] = 1; comp.push(n); }
        }
        if (comp.length > SPECK) bad = true;
      }
      if (bad || comp.some(p => vOf(p) < cfg.darkV + 30)) continue;
      for (const p of comp) {
        let best = -1, bd = Infinity;
        const x = p % W, y = (p - x) / W;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (L[j] < 0) continue;
          const dd = d(px(p), px(j));
          if (dd < bd) { bd = dd; best = L[j]; }
        }
        if (best >= 0) L[p] = best;
      }
      specks++;
    }
  }
  // growPost … grow と同じことを、仕上げの最後にもう一度(暗い線として扱われる所は、③の線のそろえで元へ戻るため)
  runGrow(cfg.growPost);
  // ⑤ 子ごとの手直し。post … 仕上げたあとで、多角形の中のある部位を別の部位へ(角は絵の線の上に置く。
  // 同じ色の面が続いていて、多数決では分けられない所だけに使う)
  for (const pr of cfg.post || []) {
    for (let i = 0; i < N; i++) {
      if (!opaque(i)) continue;
      const x = i % W, y = (i - x) / W;
      if (pr.from !== undefined && !(Array.isArray(pr.from) ? pr.from : [pr.from]).includes(L[i])) continue;
      // sat / val / hue … pre と同じく、その色の画素だけ(同じ範囲の中で、目と肌のように色の違う所を分けるとき)
      if (pr.sat || pr.val || pr.hue) {
        const [h, sat, va] = hsvOf(srcData, i);
        if (pr.sat && (sat < pr.sat[0] || sat > pr.sat[1])) continue;
        if (pr.val && (va < pr.val[0] || va > pr.val[1])) continue;
        if (pr.hue && (sat < 0.06 || !(pr.hue[0] <= pr.hue[1] ? (h >= pr.hue[0] && h <= pr.hue[1]) : (h >= pr.hue[0] || h <= pr.hue[1])))) continue;
      }
      if (inPoly(x + 0.5, y + 0.5, pr.poly)) L[i] = pr.to;
    }
  }
  // fillHoles … 多角形の中の、染めない小さな穴(max 画素まで)のうち、まわりが to の部位だけで囲まれたものを to へ。
  // 布のしわ・フリルの線が点々と染まらずに残る子に使う。多角形は布の上だけに置く(肌・目・飾りにかけない)
  for (const fh of cfg.fillHoles || []) {
    const seen = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (seen[s0] || L[s0] !== -1 || !opaque(s0)) continue;
      const comp = [s0]; seen[s0] = 1; let ok = true;
      for (let q = 0; q < comp.length; q++) {
        const p = comp[q], x = p % W, y = (p - x) / W;
        if (!inPoly(x + 0.5, y + 0.5, fh.poly)) ok = false;
        for (const n of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
          if (n < 0 || n >= N) continue;
          if (L[n] === -1 && opaque(n)) { if (!seen[n]) { seen[n] = 1; comp.push(n); } } else if (L[n] !== fh.to) ok = false;
        }
      }
      if (ok && comp.length <= fh.max) for (const p of comp) L[p] = fh.to;
    }
  }
  // erode … 多角形の中で、ある部位(from)の画素のうち、となり(上下左右)が to の部位で、色の条件に合うものを to へ移す。
  // passes 回くり返す(目のふちの明るいにじみを、まわりの肌へ1〜2画素寄せるとき。表示ではマスクを縮めて読むので、
  // 境目が1画素ずれると、染めない明るいにじみが濃い色の肌の中に白い点として出る)
  for (const er of cfg.erode || []) {
    for (let pass = 0; pass < (er.passes || 1); pass++) {
      const moved = [];
      for (let i = 0; i < N; i++) {
        if (L[i] !== er.from || !opaque(i)) continue;
        const x = i % W, y = (i - x) / W;
        if (!inPoly(x + 0.5, y + 0.5, er.poly)) continue;
        const [, sat, va] = hsvOf(srcData, i);
        if (er.sat && (sat < er.sat[0] || sat > er.sat[1])) continue;
        if (er.val && (va < er.val[0] || va > er.val[1])) continue;
        if ((x > 0 && L[i - 1] === er.to) || (x < W - 1 && L[i + 1] === er.to) || (y > 0 && L[i - W] === er.to) || (y < H - 1 && L[i + W] === er.to)) moved.push(i);
      }
      for (const i of moved) L[i] = er.to;
    }
  }
  // keepDark … 前の部位分けで染めていなかった暗い画素(明るさがこの値より下)は、染めないまま残す
  // (黒い輪郭線をわざと染めない子。線が半分だけ染まると、白く染めたとき線が切れ切れに見える)
  if (cfg.keepDark) for (let i = 0; i < N; i++) if (L0[i] === -1 && opaque(i) && hsvOf(srcData, i)[2] < cfg.keepDark) L[i] = -1;
  const inBox = (i, b) => { const x = (i % W + 0.5) / W, y = (Math.floor(i / W) + 0.5) / H; return x >= b[0] && x < b[2] && y >= b[1] && y < b[3]; };
  for (const b of cfg.keep || []) for (let i = 0; i < N; i++) if (inBox(i, b)) L[i] = L0[i];
  for (const s of cfg.set || []) for (let i = 0; i < N; i++) if (opaque(i) && inBox(i, s.box) && (s.from === undefined || L[i] === s.from)) L[i] = s.to;
  return { L, snapped, kept, specks, thin, segs: segs.length };
};

const ROOT = path.join(TOOLS_DIR, '..');
const ALLY_IMAGES = path.join(ROOT, 'monster-hero/data/images/images-ally.js');
const MASK_DIR = path.join(TOOLS_DIR, 'art-sources/dye-masks');
// 配信する染色マスクのファイル名(拡張子なし)と、images-ally.js の定数名。
// すでに配信マスクを持つ子はそのファイル、無い子は立ち絵のファイル名から決める
const maskNames = (dye) => {
  const ally = fs.readFileSync(ALLY_IMAGES, 'utf8');
  const exact = dye.EXACT_DYE_MASKS && dye.EXACT_DYE_MASKS[id];
  if (exact) {
    const file = exact.split('?')[0].replace(/^images\/monsters\//, '');
    const m = ally.match(new RegExp(`const ([A-Z0-9_]+) = "images/monsters/${file.replace(/[.]/g, '[.]')}\\?v=`));
    return { file, constName: m && m[1] };
  }
  const imgConst = `${id.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_IMG`;
  const m = ally.match(new RegExp(`const ${imgConst} = "images/monsters/([a-z0-9-]+)[.]`, 'i'));
  if (!m) throw new Error(`${imgConst} が images-ally.js に見つからない`);
  return { file: `${m[1]}-dye-mask.PNG`, constName: `${id.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_DYE_MASK` };
};
// 出発点の部位図を PNG から読む(約束の色 → 部位。透明は染めない。絵の透明な所は -2)
const labelsFromPng = async (file, srcData, W, H) => {
  const { loadImage } = require('canvas');
  const { getData } = require('./dye-mask-lib');
  const md = getData(await loadImage(file), W, H, false);
  const L = new Int8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (srcData[i * 4 + 3] < 128) { L[i] = -2; continue; }
    const R = md[i * 4], G = md[i * 4 + 1], B = md[i * 4 + 2];
    L[i] = md[i * 4 + 3] < 20 ? -1 : (R > 200 && G < 80 && B < 80) ? 0 : (G > 200 && R < 80 && B < 80) ? 1 : (B > 200 && R < 80 && G < 80) ? 2 : (R > 200 && G > 200 && B < 80) ? 3 : (R > 200 && G < 80 && B > 200) ? 4 : -1;
  }
  return L;
};

// ほかの道具から仕上げだけを使うとき(2026-12-19 フロリエル: 変身前と変身後の2枚の絵それぞれにマスクを作る tools/image/make-floriel-dye-masks.js)
module.exports = { refine, DEFAULTS, CONFIGS };
if (require.main === module) (async () => {
  const apply = args.includes('--apply');
  const cur = await currentLabels(id);
  if (!cur) { console.log(`${id}: 絵が見つからない`); process.exit(1); }
  const { srcData, W, H } = cur;
  const names = maskNames(cur.dye);
  // 出発点: 仕上げ直す前の部位分けを残してあればそれを使う(仕上げ直しても毎回同じ結果になるように)。
  // 無ければ、いまゲームが使っている部位分け
  const beforeFile = path.join(MASK_DIR, `${names.file.replace(/-dye-mask2?[.]PNG$/, '')}-dye-mask-before-refine.png`);
  const L0 = fs.existsSync(beforeFile) ? await labelsFromPng(beforeFile, srcData, W, H) : cur.L;
  const r = refine(srcData, L0, W, H, cfg);
  // 絵の外周の半透明のふち(不透明度20〜127)は部位図では透明扱いなので、となりの部位で埋める。
  // 埋めないと、染めたとき外周に元の色の縁が残る(tools/image/dye-edge-check.js が見張る)
  // edgeFill:false の子は埋めない(エイキ: 足元のオーラの半透明のぼかしまで②になり、見本比べの検査で取り違えと数えられた)
  for (let pass = 0; pass < (cfg.edgeFill === false ? 0 : 3); pass++) {
    const next = new Int8Array(r.L);
    for (let i = 0; i < W * H; i++) {
      if (r.L[i] !== -2 || srcData[i * 4 + 3] < 20) continue;
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j >= 0 && j < W * H && r.L[j] >= 0) { next[i] = r.L[j]; break; }
      }
    }
    r.L.set(next);
  }
  // まわりが透明な、ごく小さい点(9px未満。オーラの粒など)は染めない。ゲームはマスクを解析サイズ(最大768px)へ縮めて読むので、
  // 原寸で1〜2pxの点は縮めると消えたり、となりへずれたりする(エイキの見本比べで「境目の外の取り違え」になった)
  {
    const seen = new Uint8Array(W * H);
    for (let s0 = 0; s0 < W * H; s0++) {
      if (seen[s0] || r.L[s0] < 0) continue;
      const lab = r.L[s0], comp = [s0];
      seen[s0] = 1;
      // 数えるのを9pxで打ち切るので、打ち切ったかたまりの残りの画素から数え直すと「1pxの点」に見えてしまう。
      // 同じ部位のとなりがほかのかたまりで数え済みなら、大きいかたまりの一部として扱う
      const inComp = new Set(comp);
      let alone = true;
      for (let q = 0; q < comp.length && comp.length < 9; q++) {
        const p = comp[q], x = p % W;
        for (const n of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
          if (n < 0 || n >= W * H) continue;
          if (r.L[n] === lab) {
            if (!seen[n]) { seen[n] = 1; comp.push(n); inComp.add(n); }
            else if (!inComp.has(n)) alone = false;
          } else if (r.L[n] !== -2) alone = false;
        }
      }
      if (comp.length < 9 && alone) for (const p of comp) r.L[p] = -2;
    }
  }
  let changed = 0; for (let i = 0; i < W * H; i++) if (r.L[i] !== L0[i]) changed++;
  const out = outArg || path.join(TOOLS_DIR, 'out', 'dye-mask-review', `${id}-refined.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const png = labelsToMaskCanvas(r.L, W, H).toBuffer('image/png', { compressionLevel: 9 });
  fs.writeFileSync(out, png);
  console.log(`${id}: かたまり${r.segs} 寄せた${r.snapped} 残した${r.kept} 細い${r.thin} 点${r.specks} 変わった画素${changed}(${(changed / (W * H) * 100).toFixed(2)}%) → ${out}`);
  if (!apply) return;
  // --apply: 出発点を残す / 配信マスクを書く / キャッシュキーを付ける / 正解見本があれば更新する
  if (!fs.existsSync(beforeFile)) {
    fs.writeFileSync(beforeFile, labelsToMaskCanvas(cur.L, W, H).toBuffer('image/png', { compressionLevel: 9 }));
    console.log(`出発点を残した: ${path.relative(ROOT, beforeFile)}`);
  }
  const dest = path.join(ROOT, 'monster-hero/images/monsters', names.file);
  fs.writeFileSync(dest, png);
  const hash = require('crypto').createHash('sha256').update(png).digest('hex').slice(0, 12);
  let ally = fs.readFileSync(ALLY_IMAGES, 'utf8');
  const line = `const ${names.constName} = "images/monsters/${names.file}?v=${hash}";`;
  const re = new RegExp(`^const ${names.constName} = .*$`, 'm');
  if (re.test(ally)) ally = ally.replace(re, line);
  else {
    const imgRe = new RegExp(`^const ${id.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_IMG = .*$`, 'm');
    ally = ally.replace(imgRe, (m0) => `${m0}\n${line}`);
  }
  fs.writeFileSync(ALLY_IMAGES, ally);
  console.log(`配信マスク: ${path.relative(ROOT, dest)}(${(png.length / 1024).toFixed(0)}KB) / ${line}`);
  // 正解見本(tools/art-sources/dye-masks/)と比べる検査がある子は、見本も新しいマスクにそろえる。
  // ほかの子の検査(eiki・mocchi・plant・yaobikuni)は配信中のマスクそのものと比べるので、見本は無い
  const REFS = { Mia: 'mia-dye-mask.PNG', Undine: 'undine-dye-mask.PNG' };
  if (REFS[id]) { fs.writeFileSync(path.join(MASK_DIR, REFS[id]), png); console.log(`正解見本も更新: tools/art-sources/dye-masks/${REFS[id]}`); }
})();
