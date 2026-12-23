#!/usr/bin/env node
// クリスマスのミステリーノベル: 決めた行から事件簿を開いて止め絵を撮る(r1126-043 主役の書き分けの見せ用)。
//   保存(mh_xmas_novel_v1)の「続き」を、撮りたい場面・行・派(f_A1)にして開き、「続きから」を押して撮る。
//   撮る物は下の SHOTS。行は台本の番号(7-1-3a など)で書く
// 使い方: node tools/novel/xmas-novel-shots.js <出力ディレクトリ>   (縦 390×844・2倍)
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --ghost-art  カノンの亡霊の絵と12年前のイチーカ(r1202-013)を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-046   幕間と過去編(r1126-046)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-065   亡くなった人のシルエット(r1126-065)の組を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-071   改行の位置(r1126-071)の組を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-076   謎の客2人の全身の絵(寄り・ふだん・引き・死の場面)の組を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-067   立ち絵の見せ方(寄り・ふだん・引き)の組を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-062   足した選択肢とエンド(r1126-062)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-077   眠りのドラ(r1126-077)のルートを縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-108   分かれ道とエンド 第1弾(r1126-108)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115de 主役の探偵 えるびん(r1126-115 追記19)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115j  第1章 A1 のほかの助手の道(r1126-115 追記16)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115-15  立ち絵の当て直し(r1126-115 追記15)の組を縦で撮る(前と後を並べる用)
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115-15g 黒羽・白瀬の寄り・ふだん・引き(r1126-115 追記15)を縦で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-117   ふりがな(r1126-117)の組を縦・横・横小で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115wt  ワトソンくんの表情6枚を寄り・ふだん・引きで縦に撮る(絵の位置も出す・r1126-115 追記11①)
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115bm 真エンドのあとの変化(しおりの瞬間・予告・序章の違い)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115xb 本編に足した強制バッド6つ(r1126-115 追記20)の選択・場面・エンドを撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115u  上書きの聖夜(r1126-115 追記32 案 N13)の選択・場面・エンドを撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --trailer9     予告編 第9版に挟む画面を 360×640 の2倍で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115z  ワトソンくんの道(r1126-115 追記33)の組を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --assault     襲われる・死に近づく場面の演出(〔演出:…〕)を、台本を変えずに差し込んで撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --death-sil   死の場面の影の絵(遺体の行・2026-12-01)を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --pink-sil    影だけの夜の影絵(2人の絵・話し手の桃色の影・2026-12-01)を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --death-look  死の見せ方(登場人物の窓・倒れた帯)を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --past-cast    12年前の人5人の絵(過去編・もしもの道・上書きの聖夜)を縦と横で撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --shadow      黒いサンタの影が残る場面と消えた場面(r1129)を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --at137       総点検 137 立ち絵の顔の大きさと切れ方(縦と横)
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --end-close   結末の題を最後に出す(結末の頭と締めの札の動き)を撮る
//         node tools/novel/xmas-novel-shots.js <出力ディレクトリ> --r1126-115fx 読む画面の演出(紙・文字の出方・動きの途中)の組を撮る
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PORT = 8000 + Math.floor(Math.random() * 900);
const SHOTS = [
  { name: '01-a1', row: 'A1', side: 0, label: '第1章 A1(どっちを手伝う？)' },
  { name: '02-a2-atsu', row: 'A2', side: 1, label: 'あつ派 A2 の選択肢' },
  { name: '03-a2-sora', row: 'A2', side: 2, label: 'ソラシド派 A2 の選択肢' },
  { name: '04-x1-sora', row: '2-X-6s', side: 2, label: 'ソラシド派 END-X1 の場面' },
  { name: '05-x2-atsu', row: '5-X-4a', side: 1, label: 'あつ派 END-X2 の場面' },
  { name: '06-x3-sora', row: '6-X-10s', side: 2, label: 'ソラシド派 END-X3 の場面' },
  { name: '07-c7-atsu', row: '7-1-13a', side: 1, label: 'あつ派 第7章 ソラシドがドラを名指し' },
  { name: '08-c8-atsu', row: '8-1-14a', side: 1, label: 'あつ派 第8章「謎は全て解けた!」' },
  { name: '09-c8-sora', row: '8-1-15s', side: 2, label: 'ソラシド派 第8章「真実はいつもひとつ!」' },
  { name: '10-c8-past', row: '8-3-12', side: 1, label: '第8章 12年前(ももすけ)' },
];
// 幕間と過去編(r1126-046)。list: 起動画面の「章から」の一覧(真グッドを見たあと)を撮る
const SHOTS_046 = [
  { name: '01-m1-secret', row: '1-M-8', side: 1, label: '幕間 眠る客(？？？)' },
  { name: '02-m2-kuroba', row: '2-M-16', side: 1, label: '幕間 鍵をかけた部屋(黒羽「あいつ」)' },
  { name: '03-m3-ichika', row: '3-M-7', side: 2, label: '幕間 古い鍵(イチーカ)' },
  { name: '04-m4-shirase', row: '4-M-6', side: 2, label: '幕間 書きかけの手紙(白瀬)' },
  { name: '05-m5-dra', row: '5-M-12', side: 1, label: '幕間 手をつけないクッキー(ドラ)' },
  { name: '06-m6-mochi', row: '6-M-9', side: 2, label: '幕間 帳面の名前(もちまる)' },
  { name: '07-past-list', list: true, label: '「章から」の一覧(過去編が開いた)' },
  { name: '08-past-kuroba', row: '12-1-9', side: 0, label: '過去編 ホールの子守歌(黒羽)' },
  { name: '09-past-lie', row: '12-4-7', side: 0, label: '過去編 早すぎた鐘(黒羽のうそ)' },
  { name: '10-past-shirase', row: '12-6-3', side: 0, label: '過去編 雪原の朝(白瀬)' },
  { name: '11-past-mochi', row: '12-7-4', side: 0, label: '過去編 開けておく扉(もちまる)' },
];
// 真グッドと普通のグッドの終わり方の書き分け(r1126-054)
const SHOTS_054 = [
  { name: '01-c8-promise-atsu', row: '8-3-23a', side: 1, label: '真ルート 第8章 正しい時刻で鳴らそう(あつ派)' },
  { name: '02-c9-soup', row: '9-2-10', side: 2, label: '終章 もちまるのスープ' },
  { name: '03-g-promise', row: 'G-16f', side: 1, label: '真グッド いつか、お客さんとして' },
  { name: '04-g-last', row: 'G-20z', side: 1, label: '真グッド 最後の一文' },
  { name: '05-outg', row: 'OUT-G-3c', side: 1, label: '真グッドのあと 画面の前' },
  { name: '06-c11n-sora', row: '11-N-82s', side: 2, label: '遅すぎた真相 もう、終わりにしましょう(ソラシド派)' },
  { name: '07-n-leave', row: 'N-13c', side: 2, label: '普通のグッド 山道を下りる' },
  { name: '08-n-last', row: 'N-13f', side: 2, label: '普通のグッド 最後の地の文' },
];
// 予告の手紙(r1126-058)
const SHOTS_058 = [
  { name: '01-letter-atsu', row: '2-L-4', side: 1, label: 'あつ派 赤い字の手紙' },
  { name: '02-letter-sora', row: '2-L-4', side: 2, label: 'ソラシド派 赤い字の手紙' },
  { name: '03-letter-after', row: '2-L-8', side: 2, label: 'ソラシド派 みんなが黙る間' },
  { name: '04-letter-truth', row: '8-3-7b', side: 1, label: '真ルート きゅうこが手紙を明かす' },
];
// 選択肢とエンドを足した分(r1126-062)。endings: 見たエンディング(保存に入れておく)/ history: エンドヒストリーの一覧 / tap: 開いてから画面を叩く回数(エンドの札まで進める)
const ALL_ENDS = ['END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-G', 'END-N', 'END-A', 'END-B', 'END-O', 'END-O2'];
const SHOTS_062 = [
  { name: '01-a2b-atsu', row: 'A2b', side: 1, label: 'あつ派 予告の手紙のあとの選択(A2b)' },
  { name: '02-x4-atsu', row: '2-Y-5', side: 1, label: 'あつ派 END-X4 黒いフードの影が紙を差しこむ' },
  { name: '03-x4-sora', row: '2-Y-13s', side: 2, label: 'ソラシド派 END-X4 裏の階段の下' },
  { name: '04-q7a', row: 'Q7a', side: 1, label: '1回目の推理 Q7a(人を選ぶ)' },
  { name: '05-m1', row: '7-P1-8', side: 2, label: 'END-M1 ももすけが吹雪の中へ' },
  { name: '06-m1-end', row: 'M1-3', side: 2, label: 'END-M1 雪の上の髪飾り' },
  { name: '07-m2', row: 'M2-4', side: 1, label: 'END-M2 薪小屋のもちまる' },
  { name: '08-m3', row: 'M3-7', side: 1, label: 'END-M3 二通目の赤い字の手紙' },
  { name: '09-m4-atsu', row: '7-4-9', side: 1, label: 'あつ派 END-M4 帽子を(プレイヤー)に' },
  { name: '10-m4-sora', row: '7-5-8', side: 2, label: 'ソラシド派 END-M4 ワトソンくんを(プレイヤー)に' },
  { name: '11-m5-atsu', row: 'M5-5a', side: 1, label: 'あつ派 END-M5 鏡の扉の奥(ソラシド)' },
  { name: '12-m5-sora', row: 'M5-5s', side: 2, label: 'ソラシド派 END-M5 鏡の扉の奥(あつ)' },
  { name: '13-a10-sora', row: 'A10', side: 2, label: 'ソラシド派 後半 屋根裏の声の選択(A10)' },
  { name: '14-x5-atsu', row: '10-X-5', side: 1, label: 'あつ派 END-X5 板の上の影' },
  { name: '15-a1-omake', row: 'A1', side: 0, endings: ['END-G'], label: '真グッドのあとの A1(③推理はお休み)' },
  { name: '16-omake', row: '1-O-13', side: 3, endings: ['END-G'], label: 'おまけ 黒いサンタが7人' },
  { name: '17-omake-kyuko', row: '1-O-25', side: 3, endings: ['END-G'], label: 'おまけ きゅうこもケーキ' },
  { name: '18-out-o', row: 'OUT-O-2', side: 3, endings: ['END-G'], label: 'おまけのあと 画面の前' },
  { name: '19-m1-card', row: 'M1-7', side: 2, tap: 3, label: 'END-M1 エンドの札' },
  { name: '20-history-few', history: true, endings: ['END-X1', 'END-M1', 'END-M4', 'END-G'], label: 'エンドヒストリー(まだの物は？？？)' },
  { name: '21-history-all', history: true, endings: ALL_ENDS, label: 'エンドヒストリー(全部見たあと)' },
];
// 眠りのドラ(r1126-077)。ソラシド派の第7章 A7 から、おまけのエンドと画面の前まで。縦と横で撮る
const SHOTS_077 = [];
[['01-a7', 'A7', 'A7 の選択肢(②ワトソンくんの奥の手)'], ['02-okunote', '7-W-3', 'ドラさんの口を、お借りします'], ['03-arere', '7-W-5', 'あれれ〜？'],
  ['04-pshu', '7-W-8', 'プシュッ(針が飛び出す)'], ['05-masui', '7-W-9', 'ノートパソコン型麻酔銃'], ['06-nemu', '7-W-10', 'ドラが眠る'], ['07-isu', '7-W-11', 'ひじかけ椅子'],
  ['08-henseiki', '7-W-13', '椅子の後ろに隠れる'], ['09-dora-voice', '7-W-14', 'ドラの声で推理を始める'], ['10-mua', '7-W-15', '寝たまましゃべった'],
  ['11-hat', '7-W-20', '帽子からクッキーのくず'], ['12-mochi', '7-W-21', 'もちまるのクッキー'], ['13-slip', '7-W-24', 'ワトソンくん……じゃなかった'],
  ['14-photo', '7-W-25', 'くずは0個'], ['15-logic', '7-W-27', '着てたなら、くずだらけ'], ['16-not-me', '7-W-28', 'その服を着てたのは、おでじゃない'],
  ['17-erubin', '7-W-29', '筋は通ってる'], ['18-shinjitsu', '7-W-30', '真実は、いつもひと——'], ['19-peko', '7-W-31', 'おでの腹は、いつもぺこぺこだ'],
  ['20-battery', '7-W-35', '電池の残り 1%'], ['21-guu', '7-W-36', 'いびきの声まね'], ['22-shh', '7-W-38', 'あつだけがのぞきこむ'],
  ['23-wake', '7-W-41', 'ドラが起きる'], ['24-solved', '7-W-43', 'おでが……解いたのか？'], ['25-tensai', '7-W-45', 'おで、天才だったのか'],
  ['26-nanimo', '7-W-47', '何もなかった顔'], ['27-muri', '7-W-48', 'それはさすがに無理ある'], ['28-end-title', 'O2-1', 'エンディング 眠りのドラ'],
  ['29-end-nemuri', 'O2-2', '眠りのドラと呼ばれる'], ['30-end-hari', 'O2-4', '針は残り0本'], ['31-end-close', 'O2-5', 'おまけ、おしまい'],
  ['32-out-conan', 'OUT-O2-1', '画面の前 みゅあ'], ['33-out-kyuko', 'OUT-O2-5', '画面の前 きゅうこ'], ['34-out-last', 'OUT-O2-8', '画面の前 最後の帯']].forEach(([name, row, label]) => {
  SHOTS_077.push({ name: `${name}-tate`, row, side: 2, label: `${label}(縦)` });
  SHOTS_077.push({ name: `${name}-yoko`, row, side: 2, land: true, label: `${label}(横)` });
});
SHOTS_077.push({ name: '35-card-tate', row: 'O2-5', side: 2, tap: 14, label: 'エンドの札(縦)' });
SHOTS_077.push({ name: '35-card-yoko', row: 'O2-5', side: 2, tap: 14, land: true, label: 'エンドの札(横)' });
SHOTS_077.push({ name: '36-history', history: true, endings: ALL_ENDS, label: 'エンドヒストリー(16本・全部見たあと)' });
SHOTS_077.push({ name: '37-a7-atsu', row: '7-2-1', side: 1, label: 'あつ派 第7章は A7 なしで推理へ(比べ用)' });
// 亡くなっているのが見つかる場面のシルエット(r1126-065)。縦と横で撮る(land: 横 844×390)
const SHOTS_065 = [];
[['01-kuroba', '3-1-4', 1, '第3章 黒羽(雪原)'], ['02-kuroba-hands', '3-1-7', 1, '第3章 黒羽の手'], ['03-shirase', '5-4-5', 1, '第5章 白瀬(鏡の裏の通り道)'],
  ['04-erubin', '10-1-4', 1, '後半 えるびん(客室のベッド)'], ['05-momosuke', '10-2-7', 1, '後半 ももすけ(はしごの下)'], ['06-mochimaru', '10-3-7', 1, '後半 もちまる(裏口の外の雪)'],
  ['07-x1', '2-X-6a', 1, 'END-X1 裏口の前(あつ)'], ['08-x1-sora', '2-X-7', 2, 'END-X1 裏口の前(ソラシド)'], ['09-x2', '5-X-4a', 1, 'END-X2 書斎'],
  ['10-x3', '6-X-10a', 1, 'END-X3 扉の外の雪'], ['11-x4', '2-Y-13a', 1, 'END-X4 裏の階段の下'], ['12-x5', '10-X-10a', 1, 'END-X5 はしごの下'],
  ['13-m2', 'M2-4', 1, 'END-M2 薪小屋のもちまる'], ['14-m5', 'M5-5a', 1, 'END-M5 通り道(ソラシド)'], ['15-m5-atsu', 'M5-5s', 2, 'END-M5 通り道(あつ)']].forEach(([name, row, side, label]) => {
  SHOTS_065.push({ name: `${name}-tate`, row, side, label: `${label}(縦)` });
  SHOTS_065.push({ name: `${name}-yoko`, row, side, land: true, label: `${label}(横)` });
});
// 改行の位置(r1126-071)。直す前と後を並べる。縦と横で撮る
const SHOTS_071 = [];
[['01-coat', '3-1-4', 1, '地の文「灰色のコートの影」'], ['02-cake', '1-O-25', 1, 'ト書き「ケーキをほおばって」'], ['03-got', '1-3-12c', 1, '手がかりを手に入れた【二通目の招待状】'],
  ['04-clue', '4-1-6c', 1, '手がかり帳に書きとめた'], ['05-santa', '11-N-3', 1, '地の文「黒いサンタが座りこんで」'], ['06-say', '7-1-12a', 1, '台詞(ぶら下げ)'],
  ['07-out', 'OUT-1-3', 0, '外側の台詞「上書きできません」'], ['08-band', '2-M-8', 1, '幕間の地の文'], ['09-say2', '1-5-13', 1, '台詞'], ['10-choice', 'A10', 1, '選択肢']].forEach(([name, row, side, label]) => {
  SHOTS_071.push({ name: `${name}-tate`, row, side, label: `${label}(縦)` });
  SHOTS_071.push({ name: `${name}-yoko`, row, side, land: true, label: `${label}(横)` });
});
// 立ち絵の見せ方(r1126-067)。寄り・ふだん・引きを縦と横で撮る(前と後を並べる用)
const SHOTS_067 = [];
[['1-yori-atsu', '8-1-14a', 1, '寄り 第8章「謎は全て解けた!」(あつ)'], ['2-yori-erubin', '5-4-8', 1, '寄り 第5章 白瀬を見つけたえるびん(泣く)'],
  ['3-fudan-kyuko', '1-4-6', 1, 'ふだん 第1章 ねじ巻きを申し出るきゅうこ'], ['4-fudan-shirase', '3-5-3', 1, 'ふだん 第3章 窓辺の白瀬'],
  ['5-hiki-kyuko', '1-O-25', 1, '引き おまけ ケーキをほおばるきゅうこ'], ['6-hiki-kuroba', '1-3-2', 1, '引き 第1章 黒羽の登場']].forEach(([name, row, side, label]) => {
  SHOTS_067.push({ name: `${name}-tate`, row, side, label: `${label}(縦)` });
  SHOTS_067.push({ name: `${name}-yoko`, row, side, land: true, label: `${label}(横)` });
});
// 立ち絵の当て直し(r1126-115 追記15)。場面まるごとの寄り・引きをやめた所と、暗い場面の明るい差分を直した所を、前と後で縦に撮る
const SHOTS_115_15 = [['1-out-kyuko', '0-20', 1, '外側 1件だけのセーブデータ(きゅうこ・不穏)'], ['2-yuushoku-dra', '1-5-2', 1, '第1章 夕ごはん(ドラ)'],
  ['3-yuki-atsu', '3-1-5', 1, '第3章 雪の上の影(あつ)'], ['4-yuki-momo', '3-1-11', 1, '第3章 雪の上の影(ももすけの悲鳴)'], ['5-kako-kyuko', '8-3-7', 1, '第8章 12年前の聖夜(きゅうこ)'],
  ['6-q1-sora', '7-Q1-3a', 1, '第7章 疑われた助手(ソラシド)'], ['7-oikake-atsu', '6-7-4a', 1, '第6章 きゅうこを追うあつ'], ['8-kuroba-ikari', '2-1-3', 1, '第2章 楽譜が無い黒羽']]
  .map(([name, row, side, label]) => ({ name, row, side, label }));
// 総点検 AT-2611E-137: 顔の大きさをそろえ、あつの指と腕が左端で切れないように当て直した。縦と横で、助手7人・ドラ・イチーカ・謎の客2人を撮る
const SHOTS_AT137 = [];
[['01-c8-atsu', '8-1-14a', 1, 'あつ派 第8章「謎は全て解けた!」(寄り)'], ['02-atsu', '8-1-3a', 1, 'あつ ふだん'], ['03-sora', '1-3-8', 1, 'ソラシド'], ['04-kyuko', '1-4-6', 1, 'きゅうこ'],
  ['05-myua', '1-4-8', 1, 'みゅあ'], ['06-kiki', '1-5-5', 1, 'きき'], ['07-momo', '1-4-1', 1, 'ももすけ'], ['08-erubin', '1-3-13', 1, 'えるびん'], ['09-dra', '1-5-2', 1, 'ドラ'],
  ['10-ichika', '1-3-10', 1, 'イチーカ'], ['11-kuroba', '2-1-3', 1, '黒羽'], ['12-shirase', '3-5-3', 1, '白瀬']].forEach(([name, row, side, label]) => {
  SHOTS_AT137.push({ name: `${name}-tate`, row, side, label: `${label}(縦)` });
  SHOTS_AT137.push({ name: `${name}-yoko`, row, side, land: true, label: `${label}(横)` });
});
// 謎の客2人の寄り・ふだん・引き(r1126-115 追記15 の続き)。1枚の全身の絵を助手と同じく切り分ける
const SHOTS_115_15G = [['g1-kuroba-yori', '2-1-3', 1, '寄り 第2章 楽譜が無い黒羽'], ['g2-kuroba-fudan', '1-5-3', 1, 'ふだん 第1章 夕ごはんの黒羽'], ['g3-kuroba-hiki', '1-3-2', 1, '引き 第1章 黒羽の登場'],
  ['g4-shirase-yori', '3-5-4', 1, '寄り 第3章 窓辺の白瀬「12年前」'], ['g5-shirase-fudan', '3-5-3', 1, 'ふだん 第3章 窓辺の白瀬'], ['g6-shirase-hiki', 'IF1-2-16', 1, '引き もしも 扉の向こうの白瀬']]
  .map(([name, row, side, label]) => ({ name, row, side, label }));
// 謎の客2人を全身の絵に(r1126-076)。寄り・ふだん・引きと死の場面を縦と横で撮る
const SHOTS_076 = [];
[['1-kuroba-yori', '2-M-14', 1, '寄り 幕間 鍵をかけた部屋の黒羽'], ['2-kuroba-fudan', '2-1-3', 1, 'ふだん 第2章 楽譜が消えた黒羽'], ['3-kuroba-hiki', '1-3-2', 1, '引き 第1章 黒羽の登場'],
  ['4-shirase-yori', '3-5-4', 1, '寄り 第3章 窓辺の白瀬「12年前」'], ['5-shirase-fudan', '3-5-3', 1, 'ふだん 第3章 窓辺の白瀬'], ['6-shirase-hiki', '1-3-6', 1, '引き 第1章 白瀬の登場'],
  ['7-kuroba-shi', '3-1-4', 1, '死の場面 第3章 黒羽(雪原)'], ['8-kuroba-shi-te', '3-1-7', 1, '死の場面 第3章 黒羽の手'], ['9-shirase-shi', '5-4-5', 1, '死の場面 第5章 白瀬(鏡の裏の通り道)']].forEach(([name, row, side, label]) => {
  SHOTS_076.push({ name: `${name}-tate`, row, side, label: `${label}(縦)` });
  SHOTS_076.push({ name: `${name}-yoko`, row, side, land: true, label: `${label}(横)` });
});
// 開幕前の総点検 4・5・9・12番(上の帯の題・血だまり・横の窓・ソラシド派の持ち物)。縦と横で撮る
const SHOTS_FINAL = [];
[['01-where', '7-1-12a', 1, '4番 上の帯の題(第七章)'], ['02-kuroba', '3-1-4', 1, '5番 黒羽(凍死)'], ['03-shirase', '5-4-5', 1, '5番 白瀬(凍死)'], ['04-x2', '5-X-5', 1, '5番 END-X2(首)'],
  ['05-x3-sora', '6-X-10s', 2, '12番 ソラシド派 END-X3'], ['06-choice', 'A1', 0, '9番 選択肢の窓']].forEach(([name, row, side, label]) => {
  SHOTS_FINAL.push({ name: `${name}-tate`, row, side, label: `${label}(縦)` });
  SHOTS_FINAL.push({ name: `${name}-yoko`, row, side, land: true, label: `${label}(横)` });
});
[['tate', false], ['yoko', true]].forEach(([v, land]) => SHOTS_FINAL.push({ name: `08-false-end-${v}`, row: '11-A-1a', side: 1, land, label: `r1126-087 偽りの解決(2回目)の上の帯(${v === 'tate' ? '縦' : '横'})` }));
SHOTS_FINAL.push({ name: '07-gameover-yoko', row: '2-X-10s', side: 2, tap: 14, land: true, label: '9番 GAME OVER の札(横)' });
// 縦の上の題(台帳 r1126-091)。いちばん長い題の場面を、小さい iPhone(375×667)と 390×844 で撮る
const SHOTS_091 = [
  { name: '01-where-se', row: '1-2-1', side: 0, vp: { width: 375, height: 667 }, label: '第一章 ホールのもみの木(375×667)' },
  { name: '02-where-390', row: '1-2-1', side: 0, label: '第一章 ホールのもみの木(390×844)' },
  { name: '03-where-c7', row: '7-1-12a', side: 1, vp: { width: 375, height: 667 }, label: '第七章(375×667)' },
];
// ネタバレの点検(第3章の前に死んだ人が分かる表示が無いか)
const SHOTS_SPOIL = [['01-c1-panel', '1-6-4'], ['02-c2-panel', '2-5-8'], ['03-c2-end', '2-5-6'], ['04-c1-start', '1-1-5'], ['05-c2-mid', '2-3-1']]
  .map(([name, row]) => ({ name, row, side: 0, label: `ネタバレの点検 ${row}` }));
// r1126-108 第1弾: 名指しのあとの選択・動機ちがい・迷宮入り(縦。エンドの札とエンドヒストリーも)
const SHOTS_108 = [
  { name: '01-a7c-atsu', row: 'A7c', side: 1, label: 'あつ派 みゅあを名指ししたあとの選択' },
  { name: '02-m6', row: 'M6-6', side: 1, label: 'END-M6 人数分のマフラー' },
  { name: '03-a7d-sora', row: 'A7d', side: 2, label: 'ソラシド派 ききを名指ししたあとの選択' },
  { name: '04-m7', row: 'M7-7', side: 2, label: 'END-M7 白いページ' },
  { name: '05-r3', row: '7-R3-4', side: 1, label: 'えるびんの部屋の扉' },
  { name: '06-m8-sora', row: 'M8-5s', side: 2, label: 'ソラシド派 END-M8「鍵をかけたのは、自分たちです」' },
  { name: '07-a7f', row: 'A7f', side: 1, label: 'イチーカを名指ししたあとの選択' },
  { name: '08-m9', row: 'M9-5', side: 1, label: 'END-M9 イチーカ' },
  { name: '09-a7k-sora', row: 'A7k', side: 2, label: 'ソラシド派 動機ちがいのあとの選択' },
  { name: '10-k1-letter', row: 'K1-6', side: 2, label: 'END-K1「ちがうよ」の紙' },
  { name: '11-a10b-atsu', row: 'A10b', side: 1, label: 'あつ派 後半 見回りの選択' },
  { name: '12-a10b-sora', row: 'A10b', side: 2, label: 'ソラシド派 後半 見回りの選択' },
  { name: '13-l-shadow', row: '10-L-6', side: 2, label: '柱時計の前の影' },
  { name: '14-l2', row: 'L2-7', side: 1, label: 'END-L2 帳面の最後の行' },
  { name: '15-a11', row: 'A11', side: 1, label: '後半 今夜決めるかの選択' },
  { name: '16-l1-card', row: 'L1-9', side: 1, tap: 3, label: 'END-L1 エンドの札(迷宮入り)' },
  { name: '17-history', history: true, endings: [...ALL_ENDS, 'END-M6', 'END-M7', 'END-M8', 'END-M9', 'END-K1', 'END-L1', 'END-L2'], label: 'エンドヒストリー(23本・全部見たあと)' },
];
// r1126-108 第2弾: 前半の行動の選択4つと、そのエンド
const SHOTS_108B = [
  { name: '21-a1b-atsu', row: 'A1b', side: 1, label: 'あつ派 第1章の夜の選択' },
  { name: '22-x6-sora', row: '1-X-11', side: 2, label: 'ソラシド派 END-X6 楽譜のケースが無い' },
  { name: '23-a3-sora', row: 'A3', side: 2, label: 'ソラシド派 第3章 切れた電話の線' },
  { name: '24-x8-atsu', row: '3-X-8', side: 1, label: 'あつ派 END-X8 雪の山道' },
  { name: '25-a3b', row: 'A3b', side: 1, label: '第3章 ドラを閉じこめるか' },
  { name: '26-a2', row: 'A2-5s', side: 2, label: 'ソラシド派 END-A2 白瀬が消えた朝' },
  { name: '27-a4-atsu', row: 'A4', side: 1, label: 'あつ派 第4章の夜の選択' },
  { name: '28-x7-shadow', row: '4-X-3', side: 2, label: '開かずの部屋の影' },
  { name: '29-x7-card', row: 'X7-3', side: 1, tap: 3, label: 'END-X7 エンドの札' },
];
// r1126-108 第3弾: 真相のその先・おまけ2つ・寄り道3つ
const SHOTS_108C = [
  { name: '31-a9-atsu', row: 'A9', side: 1, label: 'あつ派 終章 きゅうこを呼び戻す選択' },
  { name: '32-g2-grab', row: '9-X-5', side: 2, label: 'ソラシド派 C9-X 振りほどかれた手' },
  { name: '33-g2-cliff', row: '9-Y-7', side: 1, label: 'C9-Y 明け方の雪原(背景の切り替え)' },
  { name: '34-g2-card', row: 'G2-9', side: 1, tap: 3, label: 'END-G2 エンドの札(真相のその先)' },
  { name: '35-a7b', row: 'A7b', side: 1, label: 'あつ派 第7章 みゅあの助手の勘' },
  { name: '36-o3-santa', row: '7-V-11', side: 1, label: 'C7-V サンタさん本人' },
  { name: '37-o3-out', row: 'OUT-O3-1', side: 1, label: 'OUT-O3 画面の前で' },
  { name: '38-a1-four', row: 'A1', side: 1, endings: ['END-G'], label: '真グッドのあと A1 の④' },
  { name: '39-o4-save', row: '1-O4-17', side: 1, label: 'C1-O4 セーブデータの名前' },
  { name: '40-o4-card', row: 'O4-3', side: 1, tap: 3, label: 'END-O4 エンドの札' },
  { name: '41-a4y', row: 'A4y', side: 1, label: '第4章 寄り道(帳面)' },
  { name: '42-a6y', row: 'A6y', side: 2, label: '第6章 寄り道(かばん)' },
  { name: '43-c6z', row: '6-Z-4', side: 2, label: 'C6-Z ドラが入り口に' },
  { name: '44-a8y', row: 'A8y', side: 2, label: '真ルート第8章 寄り道(屋根裏)' },
  { name: '45-c8z', row: '8-Z-5', side: 1, label: 'C8-Z ドラの声で開ける' },
];
// ふりがな(r1126-117)。黒羽・白瀬が初めて出る行を、縦・横・横小(667×375)で撮る。wait: 名札(影から浮かぶ)が消える前に撮る
const SHOTS_117 = [];
[['01-kuroba-intro', '1-3-2', 1, '黒羽の初登場の名札', 1700], ['02-kuroba', '1-3-5', 1, '黒羽の初登場(名札が消えたあと)', 0],
  ['03-shirase', '1-3-6', 2, '白瀬の台詞から読み始め(名前の帯)', 0], ['04-band', '1-5-6', 1, '地の文の白瀬から読み始め', 0], ['05-ch3', '3-5-3', 2, '第3章から(白瀬)', 0]].forEach(([name, row, side, label, wait]) => {
  SHOTS_117.push({ name: `${name}-tate`, row, side, wait, label: `${label}(縦)` });
  SHOTS_117.push({ name: `${name}-yoko`, row, side, wait, land: true, label: `${label}(横)` });
  SHOTS_117.push({ name: `${name}-yokosmall`, row, side, wait, vp: { width: 667, height: 375 }, label: `${label}(横小)` });
});
// r1126-115 もしもの話 ① 仮面のワルツ(紅のしおりを持っている人だけ)
const SHOTS_115 = [
  { name: '51-a1b-red', row: 'A1b', side: 1, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'しおりのあと 第1章 A1b の③' },
  { name: '52-piano', row: 'RW-1-5', side: 1, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'RW-1 真夜中のピアノ(灰谷)' },
  { name: '53-stairs', row: 'RW-2-11', side: 2, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'RW-2 12年ぶり' },
  { name: '54-waltz', row: 'RW-4-10', side: 1, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'RW-4 ワルツ' },
  { name: '55-ar1', row: 'AR1', side: 1, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'ワルツのあとの選択' },
  { name: '56-r3', row: 'RW-5c-6', side: 2, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'RW-5c 釣りはいらない' },
  { name: '57-r1-card', row: 'R1-4', side: 1, tap: 3, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'END-R1 エンドの札(もしも)' },
  { name: '58-out', row: 'OUT-RW-1', side: 1, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], label: 'OUT-RW 画面の前で' },
];
// r1126-115 視点の編 ドラの編
const SHOTS_115PD = [
  { name: '61-a2-pd', row: 'A2', side: 1, endings: ['END-G'], label: '真グッドのあと 第2章 A2 の③(✦)' },
  { name: '62-pantry', row: 'PD-1-11', side: 1, endings: ['END-G'], label: 'PD-1 すれ違う一瞬' },
  { name: '63-apd1', row: 'APD1', side: 2, endings: ['END-G'], label: '時刻つきの選択' },
  { name: '64-ribbon', row: 'PD-3-4', side: 2, endings: ['END-G'], label: 'PD-3 崖の上のリボン' },
];
// r1126-115 追記20 本編に足した強制バッド6つ(END-X9〜X14)
// 黒いサンタの影は本当に現れた場面だけ(r1129): 影が残る帯・消えた選択肢と？？？の声
const SHOTS_SHADOW = [
  { name: 'sh01-a2b', row: 'A2b', side: 1, label: '第2章 A2b 待ちぶせの選択(影なし)' },
  { name: 'sh02-q-voice', row: '1-6-3', side: 1, label: '第1章 ？？？の声(影が出てにじむ・端が暗い)' },
  { name: 'sh03-a1b', row: 'A1b', side: 1, label: '第1章 ？？？の声のあとの選択(影は消える)' },
  { name: 'sh07-b17-laugh', row: 'B-17', side: 1, label: 'END-B ？？？の笑い声(影が揺れる)' },
  { name: 'sh04-4x3', row: '4-X-3', side: 1, label: '第4章 オルゴールの前の影(残す)' },
  { name: 'sh05-10l6', row: '10-L-6', side: 1, label: '柱時計の前の影(残す)' },
  { name: 'sh06-b16', row: 'B-16', side: 1, label: 'END-B 雪原の影(残す)' },
];
const SHOTS_115XB = [
  { name: 'xb01-a2c', row: 'A2c', side: 1, label: '第2章 A2c の選択' },
  { name: 'xb02-x9', row: 'XB-9-2-6', side: 1, label: 'END-X9 母屋の灯りが消える' },
  { name: 'xb03-x10', row: 'XB-10-1-12', side: 2, label: 'END-X10 窓枠の指の跡' },
  { name: 'xb04-x11', row: 'XB-11-1-8s', side: 2, label: 'END-X11 鏡の向こうの声(ソラシド派)' },
  { name: 'xb05-x12', row: 'XB-12-1-11a', side: 1, label: 'END-X12 部屋に閉じこめる(あつ派)' },
  { name: 'xb06-x13', row: 'XB-13-1-12', side: 1, label: 'END-X13 数を数え続ける' },
  { name: 'xb07-x14', row: 'XB-14-1-6s', side: 2, label: 'END-X14 黒い箱のカード' },
  { name: 'xb08-x14-end', row: 'X14-1', side: 2, label: 'END-X14 エンドの札' },
];
// r1126-115 追記32 次の案から足した小さな結末3つ(END-O7・G3・B2)
const SHOTS_115NS = [
  { name: 'ns01-a3', row: 'A3', side: 1, endings: ['END-G', 'END-O5', 'END-O6'], label: '第3章 A3 の③(O6 のあと)' },
  { name: 'ns02-sled', row: 'IH-3-1-6', side: 2, endings: ['END-G', 'END-O5', 'END-O6'], label: 'END-O7 救助隊、到着' },
  { name: 'ns03-glove', row: 'IH-3-2-9', side: 1, endings: ['END-G', 'END-O5', 'END-O6'], label: 'END-O7 吹きだまりの手袋' },
  { name: 'ns04-o7', row: 'O7-1', side: 1, endings: ['END-G', 'END-O5', 'END-O6'], label: 'END-O7 エンドの札' },
  { name: 'ns05-an20', row: 'AN20', side: 1, endings: ['END-G'], label: '序章 AN20 の選択(✦)' },
  { name: 'ns06-letter', row: 'G3-8', side: 2, endings: ['END-G'], label: 'END-G3 きゅうこの書き置き' },
  { name: 'ns07-g3', row: 'G3-12', side: 2, endings: ['END-G'], label: 'END-G3 誰もいないホールの柱時計' },
  { name: 'ns08-an110', row: 'AN110', side: 1, endings: ['END-G'], label: '真ルート AN110 の選択(✦)' },
  { name: 'ns09-dora', row: 'KB-8-2-5', side: 2, endings: ['END-G'], label: 'END-B2 「おでのだ」' },
  { name: 'ns10-b2', row: 'B2-2', side: 1, endings: ['END-G'], label: 'END-B2 結びの1行' },
];
// r1126-115 視点の編 えるびんの編
const SHOTS_115PE = [
  { name: '71-ape0', row: 'APE0', side: 1, endings: ['END-G'], label: '真グッドのあと 第6章 C6-4 の新しい選択(✦)' },
  { name: '72-photo', row: 'PE-3-4', side: 2, endings: ['END-G'], label: 'PE-3 鏡の中の影' },
  { name: '73-hood', row: 'PE-4-11', side: 1, endings: ['END-G'], label: 'PE-4 はしごの上の黒いフード' },
  { name: '74-ape1', row: 'APE1', side: 2, endings: ['END-G'], label: 'はしごの上の選択' },
  { name: '75-camera', row: 'PE-Y-6', side: 1, endings: ['END-G'], label: 'PE-Y 差し出したカメラ(もしも)' },
  { name: '76-out', row: 'OUT-PE-4', side: 2, endings: ['END-G'], label: 'OUT-PE 画面の前で' },
];
// r1126-115 追記19 主役の探偵 えるびん(DE-erubin.md)
const SHOTS_115DE = [
  { name: '81-c7e', row: 'DE-7-1-14', side: 1, label: 'あつ派 第7章の版 C7-1e えるびんの引っかかり' },
  { name: '82-ade1', row: 'ADE1', side: 2, label: 'ソラシド派 C7-1e の最後の選択' },
  { name: '83-c8e', row: 'DE-8-1-17', side: 2, label: 'ソラシド派 第8章の版 決め台詞「……やっと、ピントが合った」' },
  { name: '84-ade2', row: 'ADE2', side: 1, label: 'はしごの下の選択' },
  { name: '85-c9e', row: 'DE-9-2-7', side: 1, label: '終章の版 窓に映る雪' },
  { name: '86-end', row: 'DE1-18', side: 2, label: 'END-DE1 ピントが合う' },
  { name: '87-out', row: 'OUT-DE1-2', side: 1, label: 'OUT-DE1 画面の前で' },
  { name: '88-de2', row: 'DE2-7', side: 1, label: 'END-DE2 空いた椅子' },
  { name: '89-adx20', row: 'ADX20', side: 2, label: 'M2 第3章 C3-5 の最後 見回りの組' },
  { name: '90-m4', row: 'DE-6-M4-7', side: 1, label: 'M4 ベッドの横で「俺に、推理させて」' },
  { name: '91-m5', row: 'DE-7-M5-2', side: 2, label: 'M5 いちばん後ろの席から手が挙がる' },
  { name: '92-x18', row: 'DE-6-X18-6', side: 1, label: 'END-X18 の場面 鏡の奥の影' },
];
// r1126-115 視点の編 ききの編
// r1126-115 追記19 助手が謎を解く道 ききの道(f_DET=2): 第7章の版・決め台詞・エンド・途中の分かれ道
const SHOTS_115DK = [
  { name: '81-c71k', row: 'DK-7-1-11', side: 2, flags: { f_DET: 2 }, label: '第7章 C7-1k 揃いすぎた毛くず' },
  { name: '82-adk1', row: 'ADK1', side: 2, flags: { f_DET: 2 }, label: '第7章 C7-1k の最後の選択(名指しエンドへの道)' },
  { name: '83-kime', row: 'DK-8-1-19', side: 2, flags: { f_DET: 2 }, label: '第8章 決め台詞「数は、うそをつかないでつ!」' },
  { name: '84-kime-atsu', row: 'DK-8-1-19', side: 1, flags: { f_DET: 2 }, label: '決め台詞(あつ派から引き継いだ周)' },
  { name: '85-dk1', row: 'DK1-17', side: 2, flags: { f_DET: 2 }, label: 'END-DK1 はじめてノートを閉じる' },
  { name: '86-out', row: 'OUT-DK1-3', side: 2, flags: { f_DET: 2 }, label: 'OUT-DK1 画面の前で' },
  { name: '87-m1', row: 'DK-2-1-9', side: 1, endings: ['END-G'], label: 'M1 停電の暗闇で、ききの声' },
  { name: '88-m6', row: 'DK-5-1-1', side: 2, endings: ['END-G'], label: 'M6 ワトソンくんの電池が切れる' },
  { name: '90-o5-issa', row: 'DK-1-Y-6', side: 2, flags: { f_DET: 2 }, label: 'おまけ END-O5 白衣の影(イッサ博士)' },
  { name: '91-o5-bon', row: 'DK-1-Y-17', side: 2, flags: { f_DET: 2 }, label: 'おまけ END-O5 ボンッのあと' },
  { name: '92-o6-dead', row: 'DK-1-Z-5', side: 2, flags: { f_DET: 2 }, endings: ['END-O5'], label: 'おまけ END-O6 倒れた白衣の影' },
  { name: '89-dk3', row: 'DK-8-X-12', side: 2, flags: { f_DET: 2 }, label: '強制バッド END-DK3 の手前' },
];
const SHOTS_115PK = [
  { name: '71-apk0', row: 'APK0', side: 1, endings: ['END-G'], label: '真グッドのあと 第5章 C5-1 の最後に出る新しい選択(✦)' },
  { name: '72-note', row: 'PK-3-10', side: 1, endings: ['END-G'], label: 'PK-3 17時41分の音' },
  { name: '73-apk1', row: 'APK1', side: 2, endings: ['END-G'], label: '時刻つきの選択' },
  { name: '74-page', row: 'PK-6-10', side: 2, endings: ['END-G'], label: 'PK-6 朝の頁「待ってまつ」' },
  { name: '75-mirror', row: 'PK-Y-14', side: 1, endings: ['END-G'], label: 'もしも 鏡の中の影' },
];
// r1126-115 視点の編 きゅうこの編(真グッド+5つの視点の編のあと)
const SHOTS_115PQ = [
  { name: '71-a9-pq', row: 'A9', side: 1, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: '終章 A9 の④(印なし)' },
  { name: '72-score', row: 'PQ-2-4', side: 2, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'PQ-2 塗りつぶされた名前' },
  { name: '73-apq1', row: 'APQ1', side: 1, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'PQ-5 かんぬきの前の選択' },
  { name: '74-hand', row: 'PQ-6b-5', side: 2, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'PQ-6b 暗闇でつないだ手' },
  { name: '75-wall', row: 'PQ-11-5', side: 1, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'PQ-11 板1枚の向こう' },
  { name: '76-pq1', row: 'PQ1-3', side: 2, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'END-PQ1 十三分' },
  { name: '77-pq2', row: 'PQ2-4', side: 1, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'END-PQ2 上がったままのかんぬき(もしも)' },
  { name: '78-out', row: 'OUT-PQ-3', side: 1, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: 'OUT-PQ 画面の前で' },
];
// r1126-115 視点の編 ももすけの編
const SHOTS_115PO = [
  { name: '71-c3-1-po', row: 'APO0', side: 1, endings: ['END-G'], label: '真グッドのあと 第3章 C3-1 の最後の新しい選択(✦)' },
  { name: '72-window', row: 'PO-1-13', side: 1, endings: ['END-G'], label: 'PO-1 窓の外の影と知らない声' },
  { name: '73-cocoa', row: 'PO-3-9', side: 2, endings: ['END-G'], label: 'PO-3 あったかいココア' },
  { name: '74-apo1', row: 'APO1', side: 2, endings: ['END-G'], label: '窓辺のドラのあとの選択' },
  { name: '75-po2', row: 'PO-6-8', side: 1, endings: ['END-G'], label: 'PO-6 ふたりのないしょ' },
  { name: '76-out', row: 'OUT-PO-3', side: 1, endings: ['END-G'], label: 'OUT-PO 画面の前で' },
];
// r1126-115 もしもの話 ② 十三番目の客(灰のしおりを持っている人だけ)
const SHOTS_115H = [
  { name: '71-a4-ash', row: 'A4', side: 1, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'しおりのあと 第4章 A4 の③' },
  { name: '72-count', row: 'HJ-1-13', side: 2, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'HJ-1 壁の影が1つ多い' },
  { name: '73-ledger', row: 'HJ-2-6', side: 1, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'HJ-2 宿帳の13行目' },
  { name: '74-bowl', row: 'HJ-3-10a', side: 1, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'HJ-3 自分の字(あつ派)' },
  { name: '75-ah1', row: 'AH1', side: 2, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: '13行目の前の選択' },
  { name: '76-close', row: 'HJ-6-3', side: 1, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'HJ-6 世話役の決まり' },
  { name: '77-h2-card', row: 'H2-5', side: 2, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'END-H2 結びの帯(もしも)' },
  { name: '78-out', row: 'OUT-HJ-1', side: 1, endings: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], label: 'OUT-HJ 画面の前で' },
];
// r1126-115 もしもの話 ③ 壁の中の宝の地図(緑のしおりを持っている人だけ)
const SHOTS_115TK = [
  { name: '71-a6y-green', row: 'A6y', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'しおりのあと 第6章 A6y の③(✦)' },
  { name: '72-map', row: 'TK-1-13', side: 2, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-1 宝の地図と4つの音符' },
  { name: '73-at1', row: 'AT1', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'うたって、のぼっての選択' },
  { name: '74-belongings', row: 'TK-2b-4', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-2b 持ち物しらべ(ネタ)' },
  { name: '75-key', row: 'TK-4-6', side: 2, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-4 オーナーの鍵' },
  { name: '76-at2', row: 'AT2', side: 2, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'オルゴールの前の選択' },
  { name: '77-letter', row: 'TK-6a-11', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-6a 母のカード(手紙)' },
  { name: '78-t1-title', row: 'T1-2', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'END-T1 最後の一音(ツリーの星)' },
  { name: '79-t2', row: 'TK-6b-5', side: 2, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-6b 宝の缶(END-T2 へ)' },
  { name: '80-out', row: 'OUT-TK-1', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'OUT-TK 画面の前で' },
  { name: '81-tk3-10', row: 'TK-3-10', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-3 宝の地図の1行目(折り返し・r1126-115 追記7④)' },
  { name: '82-tk3-11', row: 'TK-3-11', side: 1, endings: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], label: 'TK-3 宝の地図の2行目(折り返し・r1126-115 追記7④)' },
];
// r1126-115 追記19・20 助手が謎を解く道 みゅあ(det: 主役の探偵の印 f_DET)
const SHOTS_115DM = [
  { name: 'dm01-c71m', row: 'DM-7-1-14', side: 1, det: 1, label: 'C7-1m みゅあが黙って、ないしょを数える(あつ派)' },
  { name: 'dm02-c71m-s', row: 'DM-7-1-16s', side: 2, det: 1, label: 'C7-1m 主が託す(ソラシド派)' },
  { name: 'dm03-adm1', row: 'ADM1', side: 1, det: 1, label: 'C7-1m の最後の選択 ADM1' },
  { name: 'dm04-kime', row: 'DM-8-1-16', side: 1, det: 1, label: 'C8-1m 決め台詞' },
  { name: 'dm05-c82m', row: 'DM-8-2-5', side: 2, det: 1, label: 'C8-2m 板の向こうのきゅうこ' },
  { name: 'dm06-c92m', row: 'DM-9-2-10', side: 1, det: 1, label: 'C9-2m マフラーを巻く' },
  { name: 'dm07-end', row: 'DM1-9', side: 1, det: 1, label: 'END-DM1 マフラーを配る' },
  { name: 'dm08-out', row: 'OUT-DM1-4', side: 1, det: 1, label: 'OUT-DM1 画面の前で' },
  { name: 'dm09-m3', row: 'DM-4-1-6', side: 2, det: 1, endings: ['END-G'], label: 'M3 託された糸(ソラシド派)' },
  { name: 'dm10-m5', row: 'DM-7-5-6', side: 1, det: 1, endings: ['END-G'], label: 'M5 手を挙げたみゅあ' },
  { name: 'dm11-m2', row: 'DM-3-1-7', side: 2, det: 1, label: 'M2 ランタンの見回り' },
  { name: 'dm12-dm2', row: 'DM-7-X-5', side: 1, det: 1, label: 'END-DM2 の手前 ドラが引き受ける' },
  { name: 'dm13-m7', row: 'DM-10-7-10', side: 2, det: 1, label: 'M7 残った灯り(ソラシド派)' },
  { name: 'dm14-dmn1', row: 'DMN1-9', side: 1, det: 1, label: 'END-DMN1 渡せないマフラー' },
];
// r1126-115 視点の編 みゅあの編
const SHOTS_115PM = [
  { name: '65-c22-pm', row: 'APM0', side: 1, endings: ['END-G'], label: '真グッドのあと 第2章 C2-2 の最後の新しい選択(✦)' },
  { name: '66-knit', row: 'PM-2-11', side: 1, endings: ['END-G'], label: 'PM-2 窓を叩く音の外し' },
  { name: '67-apm1', row: 'APM1', side: 2, endings: ['END-G'], label: 'PM-2 隠す・見せるの選択' },
  { name: '68-blackout', row: 'PM-4-17', side: 1, endings: ['END-G'], label: 'PM-4 部屋で鐘と停電' },
  { name: '69-sleeve', row: 'PM-5-6', side: 2, endings: ['END-G'], label: 'PM-5 袖の黒い毛糸' },
  { name: '70-out-pm', row: 'OUT-PM-4', side: 1, endings: ['END-G'], label: 'OUT-PM 画面の前で' },
];
// r1126-108 第4弾 もしもの道(真グッドのあとだけ・金の選択肢)。I3 は I1・I2 を見たあとだけ
const IF_SEEN = ['END-G', 'END-I1', 'END-I2'];
const SHOTS_108D = [
  { name: '81-a5i', row: 'A5i', side: 1, endings: ['END-G'], label: '真グッドのあと 第5章 C5-2 の最後の金の選択肢' },
  { name: '82-card', row: 'IF1-1-8', side: 2, endings: ['END-G'], label: 'IF1-1 白瀬のベッドの黒いカード' },
  { name: '83-knock', row: 'IF1-2-13', side: 1, endings: ['END-G'], label: 'IF1-2 鏡の廊下の音' },
  { name: '84-kyuko', row: 'IF1-3-12', side: 2, endings: ['END-G'], label: 'IF1-3 暖炉脇から出てきたきゅうこ' },
  { name: '85-i1-card', row: 'I1-5', side: 1, tap: 9, endings: ['END-G'], label: 'END-I1 エンドの札(もしも)' },
  { name: '86-a12i', row: 'A12i', side: 1, endings: ['END-G'], label: '過去編 C12-4 の最後の金の選択肢' },
  { name: '87-lamp', row: 'IF2-2-11', side: 1, endings: ['END-G'], label: 'IF2-2 白瀬のランプ(12年前)' },
  { name: '88-letter', row: 'IF2-4-7', side: 1, endings: ['END-G', 'END-I1'], label: 'IF2-4 1通だけの招待状' },
  { name: '89-a2b', row: 'A2b', side: 2, endings: IF_SEEN, label: 'I1・I2 のあと 第2章 A2b の③(金)' },
  { name: '90-a2b-no', row: 'A2b', side: 1, endings: ['END-G', 'END-I1'], label: 'I2 を見ていないと③は出ない' },
  { name: '91-door', row: 'IF3-2-16a', side: 1, endings: IF_SEEN, label: 'IF3-2 開け放した裏口(あつ派)' },
  { name: '92-clock', row: 'IF3-3-14', side: 2, endings: IF_SEEN, label: 'IF3-3 柱時計の前で' },
  { name: '93-party', row: 'IF3-4-17', side: 1, endings: IF_SEEN, label: 'IF3-4 誰も欠けていない写真' },
  { name: '94-i3-card', row: 'I3-4', side: 2, tap: 10, endings: IF_SEEN, label: 'END-I3 エンドの札(もしも)' },
  { name: '95-out', row: 'OUT-IF3-3', side: 1, endings: [...IF_SEEN, 'END-I3'], label: 'OUT-IF3 画面の前で' },
];
// r1126-115 もしもの話 ④ 鳴りやまない鐘(銀のしおりを持っている人だけ)
const Y_SEEN = ['END-G', 'END-G2', 'END-L1', 'END-L2'];
// r1126-115 追記32 案 N13 上書きの聖夜(過去編 C12-7 のあと・白紙のしおりと I2 を見た人だけ)
const U_SEEN = ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2', 'END-I2'];
const SHOTS_115U = [
  { name: 'u01-au0', row: 'AU0', side: 1, endings: U_SEEN, label: '過去編 C12-7 のあとの上書き' },
  { name: 'u02-out', row: 'UW-1-3', side: 2, endings: U_SEEN, label: 'UW-1 画面の前(上書きしますか)' },
  { name: 'u03-arrive', row: 'UW-2-6', side: 1, endings: U_SEEN, label: 'UW-2 12年前のホールのワトソンくん' },
  { name: 'u04-rule', row: 'UW-3-7', side: 2, endings: U_SEEN, label: 'UW-3 1か所だけの決まり' },
  { name: 'u05-au1', row: 'AU1', side: 1, endings: U_SEEN, label: 'AU1 3つの選択' },
  { name: 'u06-hands', row: 'UW-4-12', side: 1, endings: U_SEEN, label: 'UW-4 針を戻す' },
  { name: 'u07-bell', row: 'UW-5-12', side: 2, endings: U_SEEN, label: 'UW-5 正しい鐘' },
  { name: 'u08-cliff', row: 'UW-7-6', side: 1, endings: U_SEEN, label: 'UW-7 崖の道' },
  { name: 'u09-window', row: 'UW-8-10', side: 2, endings: U_SEEN, label: 'UW-8 窓の外の人' },
  { name: 'u10-u1', row: 'U1-6', side: 1, endings: U_SEEN, label: 'END-U1 正しい鐘' },
  { name: 'u11-u2', row: 'U2-4', side: 2, endings: U_SEEN, label: 'END-U2 ふもとの灯り' },
  { name: 'u12-out3', row: 'OUT-UW3-3', side: 1, endings: U_SEEN, label: 'OUT-UW3 白紙の題字' },
  { name: 'u13-u3-card', row: 'U3-5', side: 1, tap: 10, endings: U_SEEN, label: 'END-U3 エンドの札(もしも)' },
];
const SHOTS_115Y = [
  { name: '71-a2b-silver', row: 'A2b', side: 1, endings: Y_SEEN, label: 'しおりのあと 第2章 A2b の④' },
  { name: '72-pendulum', row: 'YL-1-6', side: 2, endings: Y_SEEN, label: 'YL-1 振り子の扉の彫り文字' },
  { name: '73-soup', row: 'YL-2-4a', side: 1, endings: Y_SEEN, label: 'YL-2 二度目の朝(あつ派)' },
  { name: '74-watson', row: 'YL-2-9', side: 2, endings: Y_SEEN, label: 'YL-2 2つある夜の記録' },
  { name: '75-kyuko', row: 'YL-4-5', side: 1, endings: Y_SEEN, label: 'YL-4 ねじ巻き係' },
  { name: '76-ay1', row: 'AY1', side: 2, endings: Y_SEEN, label: '23時46分の選択' },
  { name: '77-y1', row: 'YL-5A-7', side: 1, endings: Y_SEEN, label: 'YL-5A 明日の来た朝' },
  { name: '78-y3', row: 'Y3-3', side: 2, endings: Y_SEEN, label: 'END-Y3 椅子が1つ多い' },
  { name: '79-out', row: 'OUT-YL-2', side: 1, endings: Y_SEEN, label: 'OUT-YL 画面の前で' },
  { name: '80-y2-card', row: 'Y2-4', side: 1, tap: 10, endings: Y_SEEN, label: 'END-Y2 エンドの札(もしも)' },
];
// r1126-115 追記33 ワトソンくんの道「十二の灯り」(真グッドのあと・第2章 A2 の⑤)
const Z_SEEN = ['END-G'];
const SHOTS_115Z = [
  { name: 'z01-a2', row: 'A2', side: 1, endings: Z_SEEN, label: '真グッドのあと 第2章 A2 の⑤' },
  { name: 'z02-lights', row: 'WZ-1-3', side: 2, endings: Z_SEEN, label: 'WZ-1 小さな灯り' },
  { name: 'z03-shelf', row: 'WZ-1-8', side: 2, endings: Z_SEEN, label: 'WZ-1 物置の段(先回り)' },
  { name: 'z04-mochi', row: 'WZ-2-11', side: 1, endings: Z_SEEN, label: 'WZ-2 階段の下(倒れた影)' },
  { name: 'z05-door', row: 'WZ-5-12', side: 1, endings: Z_SEEN, label: 'WZ-5 開かない扉' },
  { name: 'z06-dra', row: 'WZ-5-17', side: 2, endings: Z_SEEN, label: 'WZ-5 夜明けの扉' },
  { name: 'z07-why', row: 'WZ-7-7', side: 2, endings: Z_SEEN, label: 'WZ-7 記録係(乱れ)' },
  { name: 'z08-awz1', row: 'AWZ1', side: 1, endings: Z_SEEN, label: '0時まであと13分の選択' },
  { name: 'z09-z1', row: 'Z1-6', side: 2, endings: Z_SEEN, label: 'END-Z1 次の頁の宛名' },
  { name: 'z10-kyuko', row: 'WZ-8B-9', side: 1, endings: Z_SEEN, label: 'WZ-8B 雪の中の子守歌' },
  { name: 'z11-z2', row: 'Z2-5', side: 1, endings: Z_SEEN, label: 'END-Z2 差出人のない小包' },
  { name: 'z12-out', row: 'OUT-WZ-6', side: 2, endings: Z_SEEN, label: 'OUT-WZ 23時47分です' },
];
// r1126-115 外側の短い話 ⑤ 次の頁(白紙のしおりを持っている人だけ)
const W_SEEN = ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2'];
const SHOTS_115W = [
  { name: '71-a1-white', row: 'A1', side: 1, endings: W_SEEN, label: 'しおり4枚のあと 第1章 A1 の⑤(✦)' },
  { name: '72-ribbons', row: 'WP-1-2', side: 1, endings: W_SEEN, label: 'WP-1 4本のリボン' },
  { name: '73-page', row: 'WP-2-6', side: 2, endings: W_SEEN, label: 'WP-2 白紙の頁に浮かぶ字' },
  { name: '74-name', row: 'WP-2-11', side: 1, endings: W_SEEN, label: 'WP-2 最後の行' },
  { name: '75-parcel', row: 'WP-2-15', side: 2, endings: W_SEEN, label: 'WP-2 玄関の小さな包み' },
  { name: '76-w1-card', row: 'W1-4', side: 1, tap: 4, endings: W_SEEN, label: 'END-W1 エンドの札' },
];
// ワトソンくんの表情差分(r1126-115 追記11①)。表情ごとに代表の行を、見せ方3つ(frame で上書き)で撮り、絵の置き場所を並べて出す
const SHOTS_115WT = [];
[['normal', '5-5-3', 1, 'ふつう'], ['recording', '0-40', 0, '記録中'], ['alert', '3-3-5', 1, '驚き・警告'], ['thinking', '1-2-11', 1, '考え中'], ['idea', '2-3-6', 1, 'ひらめき'], ['glitch', '0-15', 0, '乱れ']].forEach(([face, row, side, label], n) => {
  [['close', '寄り'], ['normal', 'ふだん'], ['far', '引き']].forEach(([frame, fl]) => {
    SHOTS_115WT.push({ name: `${String(n + 1).padStart(2, '0')}-${face}-${frame}`, row, side, frame, rect: true, label: `ワトソンくん ${label}(${row}・${fl})` });
  });
});
// r1126-115 追記10②③ 読む画面の演出: 書かれた物の紙(物ごと)・文字の出方(驚き・恐怖・囁き・独白)・動きの途中(wait を短くして撮る)
const G = ['END-G'];
const HJ_SEEN = ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'];
const TK_SEEN = ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'];
const SHOTS_115FX = [
  { name: 'p01-invite', row: '0-29', side: 0, label: '紙 招待状(活字・金の二重線)' },
  { name: 'p02-invite-black', row: '1-3-9', side: 1, label: '紙 黒い封筒の招待状' },
  { name: 'p03-memo', row: '2-4-2b', side: 1, label: '紙 折った紙(手書き・破れ目)' },
  { name: 'p04-diary', row: '4-Z1-3', side: 1, label: '紙 日記の頁(丸い字)' },
  { name: 'p05-card-black', row: '5-3-4', side: 1, label: '紙 黒いカード' },
  { name: 'p06-letter', row: '5-4-13', side: 2, label: '紙 書きかけの手紙(便箋)' },
  { name: 'p07-memo-out', row: 'OUT-G-5', side: 1, endings: G, label: '紙 小包の底の紙' },
  { name: 'p08-card-black-if', row: 'IF1-1-8', side: 2, endings: G, label: '紙 第4弾 黒いカード' },
  { name: 'p09-letter-if', row: 'IF2-4-4', side: 1, endings: ['END-G', 'END-I1'], label: '紙 第4弾 1通だけの招待状' },
  { name: 'p10-ledger', row: 'HJ-2-6', side: 1, endings: HJ_SEEN, label: '紙 宿帳の13行目' },
  { name: 'p11-ledger-asa', row: 'HJ-6-4', side: 1, endings: HJ_SEEN, label: '紙 宿帳 ご出発の時刻' },
  { name: 'p12-note', row: 'PK-1-14', side: 1, endings: G, label: '紙 ききのノート' },
  { name: 'p13-memo-pq', row: 'PQ-4-6', side: 1, endings: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], label: '紙 扉の下の紙' },
  { name: 'p14-card', row: 'TK-3-9', side: 1, endings: TK_SEEN, label: '紙 封筒のカード(丸い字)' },
  { name: 'p15-letter-mother', row: 'TK-6a-11', side: 1, endings: TK_SEEN, label: '紙 母のカード' },
  { name: 'p16-page', row: 'WP-2-6', side: 2, endings: W_SEEN, label: '紙 白紙の頁に浮かぶ字' },
  { name: 'p17-carve', row: 'YL-1-6', side: 2, endings: Y_SEEN, label: '紙 振り子の扉の彫り文字' },
  { name: 'p18-invite-yoko', row: '0-29', side: 0, land: true, label: '紙 招待状(横)' },
  { name: 'p19-letter-yoko', row: '5-4-13', side: 2, land: true, label: '紙 手紙(横)' },
  { name: 'm01-invite-open', row: '1-3-9', side: 1, wait: 260, label: '動きの途中 紙が開いて寄る' },
  { name: 'm02-letter-writing', row: '5-4-13', side: 2, wait: 700, label: '動きの途中 紙に字が書かれていく' },
  { name: 'm03-page-rise', row: 'WP-2-6', side: 2, endings: W_SEEN, wait: 520, label: '動きの途中 白紙の頁に字が浮かぶ' },
  { name: 't01-shock', row: 'PM-3-2', side: 1, endings: G, label: '字 驚き(PM-3 みゅあ)' },
  { name: 't02-fear-voice', row: '1-M-5', side: 1, label: '字 恐怖(？？？の声)' },
  { name: 't03-fear-band', row: '3-1-9', side: 1, label: '字 恐怖(赤の帯)' },
  { name: 't04-whisper', row: 'PM-2-3', side: 1, endings: G, label: '字 囁き(小声で)' },
  { name: 't05-mono', row: 'PM-1-6', side: 1, endings: G, label: '字 独白(心の中で)' },
  { name: 'm04-ink', row: '1-M-10', side: 1, wait: 330, label: '動きの途中 字がにじんで浮かぶ(恐怖・震え)' },
  { name: 'm05-shock-pop', row: 'PM-3-2', side: 1, endings: G, wait: 90, label: '動きの途中 驚きの字が大きく寄る' },
  { name: 'm06-pageturn', row: 'PM-2-1', side: 1, endings: G, wait: 60, label: '動きの途中 場面の頭で頁がめくれる' },
  { name: 'm07-mono-ink', row: 'PM-1-7', side: 1, endings: G, wait: 260, label: '動きの途中 独白の字がにじむ' },
];

// r1126-115 追記16 第1章 A1 に、ほかの助手の推理を手伝う道(みゅあ・きき・えるびん)。選択肢が増えた A1(はじめて 5つ・全部開くと 8つ)と各道
const SHOTS_115J = [
  { name: '81-a1-first', row: 'A1', side: 0, label: 'はじめての A1(5つ)' },
  { name: '82-a1-all', row: 'A1', side: 0, endings: W_SEEN, label: '全部開いた A1(8つ)' },
  { name: '83-jm', row: '1-JM1-10', side: 0, label: 'みゅあの道 台所の聞きこみ' },
  { name: '84-jm2', row: '1-JM2-4', side: 0, label: 'みゅあの道 イチーカのポケット' },
  { name: '85-jk', row: '1-JK1-7', side: 0, label: 'ききの道 裏口の古い紙' },
  { name: '86-jk2', row: '1-JK2-10', side: 0, label: 'ききの道 柱時計の時刻' },
  { name: '87-je', row: '1-JE2-5', side: 0, label: 'えるびんの道 窓に映るホール' },
  { name: '88-a1j', row: 'A1j', side: 0, label: 'えるびんの道 誰に話す？' },
];

// r1126-115 追記12 真エンドのあとの変化: しおりを手に入れた瞬間(紅・銀と白紙が同時)・真エンドの予告・序章と第1章の小さな違い
const SHOTS_115BM = [
  { name: 'b01-red-got', row: 'M5-10', side: 1, tap: 2, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4'], label: '紅のしおりを手に入れた(エンドの札)' },
  { name: 'b02-red-mid', row: 'M5-10', side: 1, tap: 1, tapWait: 900, endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4'], label: '動きの途中 リボンが本へ落ちる' },
  { name: 'b03-silver-white', row: 'L2-9', side: 1, tap: 2, tapWait: 5000, endings: [...W_SEEN.filter((e) => e !== 'END-L2')], label: '銀と白紙のしおりが同時に' },
  { name: 'b04-g-teaser', row: 'G-21', side: 1, tap: 11, tapWait: 4000, label: '真エンドを初めて見た時の予告' },
  { name: 'b05-g-again', row: 'G-21', side: 1, tap: 11, tapWait: 4000, endings: ['END-G'], label: '2回目の真エンド(予告は出ない)' },
  { name: 'b06-watson', row: '0-15z[end_G=1]', side: 0, endings: ['END-G'], label: '序章 真エンドのあとだけの一行(ワトソンくん)' },
  { name: 'b07-clock', row: '0-41z[end_G=1]', side: 0, endings: ['END-G'], label: '序章 真エンドのあとだけの一行(振り子の音)' },
  { name: 'b08-hum', row: '1-1-10z[end_G=1]', side: 1, endings: ['END-G'], label: '第1章 真エンドのあとだけ(きゅうこの鼻歌・寄り)' },
];
// 予告編 第9版(r1127-007・r1127-022)に挟む今の事件簿の画面。360×640 の2倍(= 動画の 720×1280)で撮る
const VP_TRAILER = { width: 360, height: 640 };
const SHOTS_TRAILER9 = [
  { name: 'hall', row: '2-L-3', side: 1, vp: VP_TRAILER, label: '夜のホールと柱時計(封を切る音)' },
  { name: 'letter', row: '2-L-4', side: 1, vp: VP_TRAILER, wait: 7000, label: '予告の手紙(赤い字)' },
  { name: 'clue', row: '1-3-12c', side: 1, vp: VP_TRAILER, label: '手がかり帳「二通目の招待状」' },
  { name: 'a1', row: 'A1', side: 0, vp: VP_TRAILER, label: '第1章 A1(どっちを手伝う？)' },
  { name: 'kime-atsu', row: '8-1-14a', side: 1, vp: VP_TRAILER, label: 'あつの決め台詞' },
  { name: 'kime-sora', row: '8-1-15s', side: 2, vp: VP_TRAILER, label: 'ソラシドの決め台詞' },
];
// r1126-115 追記32 N12 別の犯人の道「十三人目の黒いサンタ」(真グッド+きゅうこの編 END-PQ1 のあと)
const SHOTS_N12 = [
  { name: '01-aj0', row: 'AJ0', side: 1, endings: ['END-G', 'END-PQ1'], label: '第1章 幕間 C1-M の最後に出る新しい選択(もしも)' },
  { name: '02-lantern', row: 'JS-1-8', side: 2, endings: ['END-G', 'END-PQ1'], label: 'JS-1 廊下の灯り' },
  { name: '03-found', row: 'JS-2-13', side: 1, endings: ['END-G', 'END-PQ1'], label: 'JS-2 開かずの部屋(倒れた影+赤)' },
  { name: '04-ribbon', row: 'JS-2-16', side: 2, endings: ['END-G', 'END-PQ1'], label: 'JS-2 結び直されたリボン' },
  { name: '05-bell', row: 'JS-4-4', side: 1, endings: ['END-G', 'END-PQ1'], label: 'JS-4 13分早い鐘' },
  { name: '06-aj3', row: 'AJ3', side: 2, endings: ['END-G', 'END-PQ1'], label: '強制バッドの分かれ目' },
  { name: '07-aj1', row: 'AJ1', side: 1, endings: ['END-G', 'END-PQ1'], label: '推理・人を選ぶ' },
  { name: '08-name', row: 'JS-6a-7', side: 2, endings: ['END-G', 'END-PQ1'], label: 'JS-6a 写真の裏' },
  { name: '09-dora', row: 'JS-6b-13', side: 1, endings: ['END-G', 'END-PQ1'], label: '惨殺編 最後の灯り' },
  { name: '10-pov', row: 'JS-P1-9', side: 2, endings: ['END-G', 'END-PQ1'], label: '犯人編 イチーカの目で' },
  { name: '11-out', row: 'OUT-JS-2', side: 1, endings: ['END-G', 'END-PQ1'], label: 'OUT-JS 画面の前で' },
];
// 12年前の人5人の絵(2026-11-29)。過去編・もしもの道・上書きの聖夜で、名札だけだった人の立ち絵と、カノンの影。早い章の写真の手がかりは絵なしのまま
const SHOTS_PAST_CAST = [];
[['01-kanon', '12-1-4', 'C12-1 カノン'], ['02-kyuko-child', '12-1-6', 'C12-1 幼いきゅうこ'], ['03-grandfather', '12-2-5', 'C12-2 祖父'],
  ['04-momosuke-child', '12-5-2', 'C12-5 幼いももすけ'], ['05-momosuke-mother', '12-5-4', 'C12-5 ももすけの母'], ['06-kanon-body', '12-6-1', 'C12-6 カノンの影(遺体)'],
  ['07-if2-grandfather', 'IF2-1-3', 'もしもの道 IF2-1 祖父'], ['08-if2-kanon', 'IF2-3-3', 'もしもの道 IF2-3 カノン'],
  ['09-uw-grandfather', 'UW-2-3', '上書きの聖夜 UW-2 祖父'], ['10-uw-kyuko-child', 'UW-5-14', '上書きの聖夜 UW-5 幼いきゅうこ'], ['11-uw-momosuke', 'UW-8-12', '上書きの聖夜 UW-8 ももすけの母'],
  ['12-photo-clue', '4-1-6c', '第4章 写真の手がかり(絵を出さない)']].forEach(([name, row, label]) => {
  const tap = name === '06-kanon-body' ? 1 : 0; // 章のはじめの行は章の札を1回送ってから撮る
  SHOTS_PAST_CAST.push({ name: `${name}-tate`, row, side: 1, endings: U_SEEN, ...(tap ? { tap } : {}), label: `${label}(縦)` });
  SHOTS_PAST_CAST.push({ name: `${name}-yoko`, row, side: 1, endings: U_SEEN, land: true, ...(tap ? { tap } : {}), label: `${label}(横)` });
});
// カノンの亡霊の絵(r1202-013・2026-12-02): 亡霊の白い影2つ・結末の一枚絵・明け方の雪原・12年前のイチーカ(ふつう・泣き顔)
const SHOTS_GHOST_ART = [];
[['01-ghost-window', 'KG-1-15', 'KG-1 窓の霜の白い影'], ['02-ghost-kneel', 'KG-4-6', 'KG-4 眠る子の枕もとの白い影'], ['03-ghost-door', 'KG-12-6', 'KG-12 開けた裏口の白い影'],
  ['04-end-kg1-cg', 'KG1-10', 'END-KG1 一枚絵「開けた裏口」'], ['05-end-kg1-dawn', 'KG1-25', 'END-KG1 明け方の雪原'], ['06-end-kg3-dawn', 'KG3-7', 'END-KG3 明け方の雪原'],
  ['07-ichika-child', '12-1-7', 'C12-1 幼いイチーカ'], ['08-ichika-child-cry', '12-6-3c', 'C12-6 幼いイチーカの泣き顔']].forEach(([name, row, label]) => {
  SHOTS_GHOST_ART.push({ name: `${name}-tate`, row, side: 1, endings: U_SEEN, label: `${label}(縦)` });
  SHOTS_GHOST_ART.push({ name: `${name}-yoko`, row, side: 1, endings: U_SEEN, land: true, label: `${label}(横)` });
});
// 死の見せ方(登場人物の窓・倒れた帯)を縦と横で撮る(死の見せ方の作り直し・docs/progress/event-xmas-2026/death-look/)
const SHOTS_DL = [];
[['p1-wz4', 'WZ-4-19', 1, ['END-G'], { kuroba: 'dead', mochimaru: 'dead' }, '登場人物の窓(記録係の聖夜・4人)'],
 ['p2-c3', '3-1-17', 1, null, {}, '登場人物の窓(第3章・黒羽)'],
 ['p3-intro', '1-6-4', 1, null, {}, '登場人物の窓(第1章・最初の夜の紹介)'],
 ['m1-wz8a-7b', 'WZ-8A-7b', 1, ['END-G'], {}, '2人の遺体(あつ・きゅうこ)'],
 ['m2-wz8a-7c', 'WZ-8A-7c', 1, ['END-G'], {}, '2人の遺体(続く行・暗転し直さない)'],
 ['b1-kuroba', '3-1-4', 1, null, {}, '倒れた帯(第3章・黒羽)'],
 ['b2-mochi', '10-3-7', 1, null, {}, '倒れた帯(第10章・もちまる)']].forEach(([name, row, side, endings, panel, label]) => {
  SHOTS_DL.push({ name: `${name}-tate`, row, side, endings, panel, wait: name[0] === 'b' || name[0] === 'm' ? 7000 : 0, label: `${label}(縦)` });
  if (name === 'p1-wz4' || name === 'b2-mochi') SHOTS_DL.push({ name: `${name}-move`, row, side, endings, panel, frames: name[0] === 'p' ? [400, 900, 1500, 2100, 2800, 3600, 4800] : [600, 2500, 4200, 4900, 5600, 7000], label: `${label}(動きの途中・縦)` });
  SHOTS_DL.push({ name: `${name}-yoko`, row, side, endings, panel, wait: name[0] === 'b' || name[0] === 'm' ? 7000 : 0, land: true, label: `${label}(横)` });
});
// 死の場面の影の絵(2026-12-01・79-xmas-novel-sil-art.jsx の deaths_01〜21): 遺体の行を縦で撮る(--death-sil。--only で絞る)。文が出きって幕が明けるまで待つ
const SHOTS_DEATH_SIL = [
  ['3-1-4', 1, 'kuroba'], ['5-4-5', 1, 'shirase-sit'], ['10-1-4', 1, 'erubin-bed'], ['10-2-7', 1, 'momosuke'], ['10-3-7', 1, 'mochimaru'],
  ['2-X-6a', 1, 'atsu-reach'], ['2-X-6s', 2, 'sorashido-reach'], ['5-X-4a', 1, 'atsu-desk'], ['5-X-4s', 2, 'sorashido-desk'], ['10-X-10a', 1, 'atsu-supine'], ['10-X-10s', 2, 'sorashido-supine'],
  ['M5-5s', 1, 'atsu-sit'], ['M5-5a', 1, 'sorashido-sit'], ['12-6-1', 1, 'kanon'], ['DK-1-Z-5', 1, 'issa'], ['DK-8-X-9', 1, 'kiki'], ['JS-2-12', 1, 'kyuko'],
  ['WZ-4-10', 1, 'ichika'], ['WZ-5-17', 1, 'dra'], ['WZ-6-16', 1, 'myua'], ['WZ-8A-7b', 1, 'atsu-kyuko'],
  ['2-Y-13a', 1, 'atsu-twisted'], ['2-Y-13s', 2, 'sorashido-twisted'], ['1-X-9a', 1, 'atsu-side'], ['1-X-9s', 2, 'sorashido-side'], ['WZ-8A-14', 1, 'sorashido-side-fire'],
].map(([row, side, name]) => ({ name: `dsil-${name}`, row, side, endings: ['END-G'], panel: {}, wait: 12000, label: `死の場面の影 ${name}(縦)` }));
SHOTS_DEATH_SIL.push({ name: 'dsil-atsu-kyuko-yoko', row: 'WZ-8A-7b', side: 1, endings: ['END-G'], panel: {}, wait: 12000, land: true, label: '死の場面の影 2人(横)' });
SHOTS_DEATH_SIL.push({ name: 'dsil-shirase-sit-yoko', row: '5-4-5', side: 1, endings: ['END-G'], panel: {}, wait: 12000, land: true, label: '死の場面の影 座る(横)' });
// 影だけの夜(ピンクのしおりの話)の影絵(2026-12-01・79-xmas-novel-sil-art.jsx): 2人の絵と、話し手の桃色の影を縦で撮る(--pink-sil)
const SHOTS_PINK_SIL = [
  ['SK-1-6', 'p00-curtain-myua'], ['SK-E1-1', 'p01-mask'], ['SK-E1-9', 'p01-myua-speaker'], ['S1-6', 'p02-lower'], ['S1-7', 'p02-kiss'], ['S1-9', 'p03-lean'],
  ['SK-D1-1', 'p04-shoulder'], ['S3-9', 'p05-cheek'], ['S4-3', 'p06-topple'], ['SK-H1-1', 'p07-candle'], ['S5-6', 'p08-hand'], ['S5-10', 'p09-tiptoe'],
  ['SK-M1-6', 'p10-hug'], ['S7-9', 'p11-pile'], ['S8-3', 'p12-kagami'],
].map(([row, name]) => ({ name: `pink-${name}`, row, side: 1, endings: ['END-G'], panel: {}, wait: 2200, label: `影だけの夜 ${name}(縦)` }));
SHOTS_PINK_SIL.push({ name: 'pink-t0-title', row: 'SK-1-1', side: 1, endings: ['END-G'], panel: {}, wait: 2600, label: '影だけの夜の入口の題(縦)' });
SHOTS_PINK_SIL.push({ name: 'pink-t1-got', row: 'R3-4', side: 1, tap: 2, tapY: 0.12, tapWait: 5200, endings: ['END-G', 'END-R1', 'END-R2'], label: 'ピンクのしおりを手に入れた(エンドの札)' });
SHOTS_PINK_SIL.push({ name: 'pink-p11-pile-yoko', row: 'S7-9', side: 1, endings: ['END-G'], panel: {}, wait: 2200, land: true, label: '影だけの夜 毛布のかたまり(横)' });
SHOTS_PINK_SIL.push({ name: 'pink-p02-kiss-yoko', row: 'S1-7', side: 1, endings: ['END-G'], panel: {}, wait: 2200, land: true, label: '影だけの夜 口づけ(横)' });
// 襲われる・死に近づく場面の演出(〔演出:…〕・docs/progress/event-xmas-2026/assault-fx/)。台本は変えず、END-B の行に撮るときだけ差し込む
const AX_DEMO = { 'B-3': ['hit', 'splat'], 'B-4': ['tunnel', 'pulse'], 'B-5': ['blur', 'tilt', 'hand'], 'B-8': ['fade'], 'B-9': ['tunnel', 'fade', 'culprit'], 'B-13': ['last'] };
const SHOTS_AX = [
  { name: 'ax1-hit', row: 'B-3', side: 1, ax: AX_DEMO, frames: [150, 350, 900, 1800], label: '衝撃' },
  { name: 'ax2-tunnel-pulse', row: 'B-4', side: 1, ax: AX_DEMO, frames: [600, 1700, 2600], label: '視界狭まる・鼓動' },
  { name: 'ax3-blur-tilt-hand', row: 'B-5', side: 1, ax: AX_DEMO, frames: [300, 600, 2600], label: 'ぼやける・傾く・手' },
  { name: 'ax5-culprit', row: 'B-9', side: 1, ax: AX_DEMO, frames: [300, 600, 1200], label: '犯人の影(視界は重なって強く)' },
  { name: 'ax6-last', row: 'B-13', side: 1, ax: AX_DEMO, frames: [800, 4000], label: '最後の思い' },
  { name: 'ax6-last-yoko', row: 'B-13', side: 1, ax: AX_DEMO, land: true, frames: [4000], label: '最後の思い(横)' },
  { name: 'ax5-culprit-yoko', row: 'B-9', side: 1, ax: AX_DEMO, land: true, frames: [600], label: '犯人の影(横)' },
];
// 結末の題を最後に出す(社長「最後に出るほうが臨場感ある」): 結末の頭(題が出ずに本文から)と、締めの「おしまい」の札の動き
const SHOTS_ENDCLOSE = [
  { name: 'ec1-start-x1', row: 'X1-1', label: '強制バッドの頭(題は出ず本文から)' },
  { name: 'ec2-close-x1', row: 'X1-99', frames: [300, 1500, 2600, 4200, 5600], label: '強制バッドの締め(暗転→題→おしまい)' },
  { name: 'ec3-start-g', row: 'G-1', label: '真グッドの頭' },
  { name: 'ec4-close-g', row: 'G-21', frames: [5600], label: '真グッドの締め' },
  { name: 'ec5-close-g-yoko', row: 'G-21', land: true, frames: [5600], label: '真グッドの締め(横)' },
];
const LIST_ALL = process.argv.includes('--ghost-art') ? SHOTS_GHOST_ART : process.argv.includes('--death-sil') ? SHOTS_DEATH_SIL : process.argv.includes('--pink-sil') ? SHOTS_PINK_SIL : process.argv.includes('--end-close') ? SHOTS_ENDCLOSE : process.argv.includes('--assault') ? SHOTS_AX : process.argv.includes('--at137') ? SHOTS_AT137 : process.argv.includes('--shadow') ? SHOTS_SHADOW : process.argv.includes('--death-look') ? SHOTS_DL : process.argv.includes('--past-cast') ? SHOTS_PAST_CAST : process.argv.includes('--n12') ? SHOTS_N12 : process.argv.includes('--trailer9') ? SHOTS_TRAILER9 : process.argv.includes('--r1126-115z') ? SHOTS_115Z : process.argv.includes('--r1126-115u') ? SHOTS_115U : process.argv.includes('--r1126-115xb') ? SHOTS_115XB : process.argv.includes('--r1126-115ns') ? SHOTS_115NS : process.argv.includes('--r1126-115dm') ? SHOTS_115DM : process.argv.includes('--r1126-115wt') ? SHOTS_115WT : process.argv.includes('--r1126-115-15g') ? SHOTS_115_15G : process.argv.includes('--r1126-115-15') ? SHOTS_115_15 : process.argv.includes('--r1126-115bm') ? SHOTS_115BM : process.argv.includes('--r1126-115fx') ? SHOTS_115FX : process.argv.includes('--r1126-115j') ? SHOTS_115J : process.argv.includes('--r1126-115pq') ? SHOTS_115PQ : process.argv.includes('--r1126-115w') ? SHOTS_115W : process.argv.includes('--r1126-115y') ? SHOTS_115Y : process.argv.includes('--r1126-108d') ? SHOTS_108D : process.argv.includes('--r1126-115pe') ? SHOTS_115PE : process.argv.includes('--r1126-115de') ? SHOTS_115DE : process.argv.includes('--r1126-115dk') ? SHOTS_115DK : process.argv.includes('--r1126-115pk') ? SHOTS_115PK : process.argv.includes('--r1126-115po') ? SHOTS_115PO : process.argv.includes('--r1126-115pm') ? SHOTS_115PM : process.argv.includes('--r1126-115h') ? SHOTS_115H : process.argv.includes('--r1126-115tk') ? SHOTS_115TK : process.argv.includes('--r1126-117') ? SHOTS_117 : process.argv.includes('--r1126-115pd') ? SHOTS_115PD : process.argv.includes('--r1126-115') ? SHOTS_115 : process.argv.includes('--r1126-108c') ? SHOTS_108C : process.argv.includes('--r1126-108b') ? SHOTS_108B : process.argv.includes('--r1126-108') ? SHOTS_108 : process.argv.includes('--spoil') ? SHOTS_SPOIL : process.argv.includes('--r1126-091') ? SHOTS_091 : process.argv.includes('--final') ? SHOTS_FINAL : process.argv.includes('--r1126-077') ? SHOTS_077 : process.argv.includes('--r1126-071') ? SHOTS_071 : process.argv.includes('--r1126-076') ? SHOTS_076 : process.argv.includes('--r1126-067') ? SHOTS_067 : process.argv.includes('--r1126-065') ? SHOTS_065 : process.argv.includes('--r1126-062') ? SHOTS_062 : process.argv.includes('--r1126-046') ? SHOTS_046 : process.argv.includes('--r1126-054') ? SHOTS_054 : process.argv.includes('--r1126-058') ? SHOTS_058 : SHOTS;

//  --only <語>: 名前にその語を含む物だけ撮る(例: --only kuroba)
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] || '' : '';
const LIST = ONLY ? LIST_ALL.filter((x) => x.name.includes(ONLY)) : LIST_ALL;

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const where = (rowId) => {
  for (const sc of ctx.S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === rowId); if (i >= 0) return { scene: sc.id, idx: i }; }
  return null;
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require(fs.existsSync(path.join(ROOT, 'tools', 'node_modules', 'playwright')) ? path.join(ROOT, 'tools', 'node_modules', 'playwright') : 'playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  try {
    for (const sh of LIST) {
      const at = sh.list || sh.history ? { scene: 'C1-1', idx: 0 } : where(sh.row);
      if (!at) { console.log(`NG: ${sh.row} が台本に無い`); bad += 1; continue; }
      const page = await (await browser.newContext({ viewport: sh.vp || (sh.land ? { width: 844, height: 390 } : { width: 390, height: 844 }), hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      if (sh.ax || sh.frame) await require('../boot/lib/whole-game').useWholeGame(page); // 本体を切れ端でなく丸ごと読ませる(書き換えを効かせる)
      if (sh.ax) { // 台本は変えずに、撮るときだけ行に〔演出〕(ax)を差し込む(配信JSの XMAS_NOVEL_AX_MOMENT の前で台本の行へ足す)
        await page.route(/game-system\.compiled\.js/, async (route) => {
          const res = await route.fetch();
          const body = (await res.text()).replace('const XMAS_NOVEL_AX_MOMENT =', `(() => { const P = ${JSON.stringify(sh.ax)}; XMAS_NOVEL_SCRIPT.scenes.forEach((sc) => (sc.rows || []).forEach((r) => { if (P[r.id]) r.ax = P[r.id]; })); })();\nconst XMAS_NOVEL_AX_MOMENT =`);
          await route.fulfill({ response: res, body });
        });
      }
      if (sh.frame) { // 見せ方を上書きして撮る(台本は変えない。配信JSの xmasNovelFrameOf の頭に1行足して返すだけ)
        await page.route(/game-system\.compiled\.js/, async (route) => {
          const res = await route.fetch();
          const body = (await res.text()).replace('const xmasNovelFrameOf = (row, scene) => {', `const xmasNovelFrameOf = (row, scene) => { if (row && row.w === 'watson') return ${JSON.stringify(sh.frame)};`);
          await route.fulfill({ response: res, body });
        });
      }
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_xmas_novel_v1', seed);
      }, { cur: sh.list || sh.history ? null : { scene: at.scene, idx: at.idx, flags: { ...(sh.side ? { f_A1: sh.side } : {}), ...(sh.det ? { f_DET: sh.det } : {}), ...(sh.flags || {}) }, clues: [], ans: {}, panel: sh.panel || {} },
        ...(sh.endings ? { endings: sh.endings, endAt: Object.fromEntries(sh.endings.map((e) => [e, '2026-12-03T12:15:00.000Z'])) } : {}),
        ...(sh.list || LIST_ALL === SHOTS_046 ? { endings: ['END-G'], snaps: { C1: { scene: 'C1-1', idx: 0, flags: {}, clues: [], ans: {}, panel: {} } } } : {}) });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      await page.locator(sh.list ? '[data-xmas-novel-map-open]' : sh.history ? '[data-xmas-novel-endings]' : '[data-xmas-novel-continue]').click({ timeout: 8000 });
      if (sh.frames) { // 動きの途中を時間ごとに撮る(押してからのミリ秒)
        const t0 = Date.now();
        for (const ms of sh.frames) { await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0))); await page.screenshot({ path: path.join(OUT, `${sh.name}-${String(ms).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 82 }); }
        console.log(`${errors.length ? 'NG' : 'OK'}: ${sh.name} ${sh.label} — ${sh.frames.length}枚${errors.length ? ` エラー ${errors[0]}` : ''}`);
        if (errors.length) bad += 1;
        await page.context().close();
        continue;
      }
      await page.waitForTimeout(sh.wait || 2600);
      // 文字送りを最後まで(1回だけ叩く。問いの行はそのまま)
      const row = await page.evaluate(() => { const r = document.querySelector('[data-xmas-novel]'); return r ? r.getAttribute('data-row') : null; });
      if (!sh.wait) await page.waitForTimeout(1200);
      for (let t = 0; t < (sh.tap || 0); t += 1) { { const vp = page.viewportSize() || { width: 390, height: 844 }; await page.mouse.click(Math.round(vp.width / 2), Math.round(vp.height * (sh.tapY || 0.76))); } /* 横でも画面の中を押す */ await page.waitForTimeout(t === sh.tap - 1 && sh.tapWait ? sh.tapWait : 1600); }
      await page.screenshot({ path: path.join(OUT, `${sh.name}.jpg`), type: 'jpeg', quality: 82 });
      const rect = sh.rect ? await page.evaluate(() => {
        const img = document.querySelector('.mh-nv-fig img'); const box = document.querySelector('[data-xmas-novel-box]');
        if (!img) return 'の絵なし';
        const r = img.getBoundingClientRect(); const b = box ? box.getBoundingClientRect() : null; const fig = img.parentElement.getBoundingClientRect();
        return ` 絵 ${img.getAttribute('src').split('?')[0].split('/').pop()} 左${Math.round(r.left)} 上${Math.round(r.top)} 幅${Math.round(r.width)} 高${Math.round(r.height)} / 切れ目${Math.round(fig.bottom)} 文字の箱の上${b ? Math.round(b.top) : '-'}`;
      }) : '';
      const probe = process.argv.includes('--probe') ? await page.evaluate(() => [...document.querySelectorAll('[data-xmas-novel-body]')].map((el) => { const lie = el.querySelector('.mh-nv-body-lie'); const r = lie ? lie.getBoundingClientRect() : null; return `${el.getAttribute('data-xmas-novel-body')}:${r ? `左${Math.round(r.left)} 上${Math.round(r.top)} 幅${Math.round(r.width)} 高${Math.round(r.height)}` : '-'}`; }).join(' / ')) : '';
      console.log(`${errors.length ? 'NG' : 'OK'}: ${sh.name} ${sh.label} — 画面の行 ${row}${rect}${probe ? ` 遺体 ${probe}` : ''}${errors.length ? ` エラー ${errors[0]}` : ''}`);
      if (errors.length) bad += 1;
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
})();
