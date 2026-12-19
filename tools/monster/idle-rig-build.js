#!/usr/bin/env node
// 味方モンスターの待機アニメ(翼の羽ばたき・しっぽの揺れ など)の「切り抜き」と「動かし方の表」を作る。
//
// 【仕組み】(2026-09-24 ユーザー指示「ミーアで試して」→「他の味方モンスターもアニメーション実装よろしく」)
// 絵は1枚のPNGなので描き足しはしない。同じ絵を「体」と「動かす部分(翼・しっぽ・耳・花…)」に
// マスクで切り抜いて重ね、部分だけを付け根を軸に回す。全体の動き(浮く・跳ねる・呼吸…)は種ごとに1つ。
// 全体の動き body: hover(浮く) / bounce(弾む) / breathe(呼吸) / sway(揺れる) / swim(泳ぐ) /
//   jelly(ぷるぷる) / hop(跳ねて見回す) / heavy(体重を移す) / glide(大きく浮いて傾く) / drift(漂って回る)。
//   動きそのものは 70-bootstrap.jsx の .mon-idle--<body> と keyframes
//
// 【ここで書くもの】
// RIGS の1体ぶん = { id, img, body, parts:[{ name, poly, pivot, anim, amp, dur, delay, layer }] }
//   poly  : 切り抜く範囲。元絵の左上を(0,0)、右下を(100,100)とした % の多角形
//   pivot : 回す軸。同じく元絵の %
//   anim  : flapL / flapR(羽ばたき) / swing(ゆったり揺れ) / swingIn(amp の向きへだけ揺れる。体の手前の手など) / wag(しっぽ振り) / twitch(ときどきピクッ) / bob(上下)
//   layer : back(体の後ろ) / front(体の前)。翼・しっぽは back、頭の上の花や耳は front
//   keep  : 多角形の中でも、この色の画素だけを部分にする(毛・腕・体を巻き込まないため)。
//           { minLum, maxLum }(明るさ0〜255) / { hue:[下,上], minSat }(色相0〜360・彩度0〜1)
//           orDark:N … 明るさNより暗い画素(輪郭線)は色に関係なく部分に入れる
//           { maxSat } … 彩度がこれより高い画素は入れない(白・灰の部分の隣に色の付いた体があるとき)
//   share : 付け根の重なり。この多角形の中の画素は、部分と体の両方に描く(2026-09-24 ユーザー指摘「よーく見ると切れてる」)。
//           部分を回すと付け根のつなぎ目にすき間が開き、背景が細く見えて「切れて」見えた。
//           back(体の後ろ)の部分なら、体のふちの画素を部分にも持たせる→止まっているときは体に隠れ、動くとすき間を埋める。
//           front(体の前)の部分なら、部分の根元の画素を体にも残す→部分が動いて空いた所に同じ絵が見える。
//           付け根の近く(軸のまわり)だけを小さく囲む。広く取ると、止まっている絵が二重に見える
//   確かめ方: node tools/monster/idle-rig-preview.js <出力先> <ID> … いちばん動いた姿勢を合成し、抜けを赤紫で塗る
// masks:{ body:定数名 } と部分の mask:定数名 で、手で作ったマスクを直接使うこともできる(いまは誰も使っていない)。
//
// 【出すもの】
//   monster-hero/images/monsters/idle/<id>-<name>.png … 部分のマスク(少し太らせる)
//   monster-hero/images/monsters/idle/<id>-body.png   … 体のマスク(部分を抜いた残り)
//   data/images/images-ally.js の「待機アニメのマスク」区画 … 画像のパス(?v= は build.js が付ける)
//   src/parts/24-battle-fx.jsx の「MONSTER_IDLE_RIGS」区画 … 動かし方の表(軸は正方形の枠での % に直す)
//
//   node tools/monster/idle-rig-build.js        … 作り直す(そのあと node tools/build.js)
//   node tools/monster/idle-rig-build.js --check … 表・マスクが今の定義と合っているかだけ見る
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..', '..');
const GAME = path.join(ROOT, 'monster-hero');
const OUT_DIR = path.join(GAME, 'images', 'monsters', 'idle');
const IMAGES_JS = path.join(GAME, 'data', 'images', 'images-ally.js');
const FX_JSX = path.join(GAME, 'src', 'parts', '24-battle-fx.jsx');
// マスクの長い辺(px)。図鑑の大きな立ち絵(スマホで 540px 前後)でも境目が粗くならない大きさ
const MASK_LONG = 512;
// 付け根のぼかし幅の既定(元絵の長い辺に対する %)。部分ごとに blend で変えられる
const BLEND_DEFAULT = 5;
// 付け根とみなす範囲(回転軸からの距離。元絵の長い辺に対する %)。部分ごとに joint で変えられる。
// ★体に触れている所を全部付け根にすると、翼の先が体の脇に触れている所まで止まり、翼がちぎれて見えた
const JOINT_DEFAULT = 7;
// 体と接している所に沿った帯の幅(元絵の長い辺に対する %)。部分ごとに backfill で変えられる(0 で無し)。
// ★部分が体のふちに重なって描かれていると、部分が動いた瞬間にその下が穴になり、黒い線に見えた
//   (2026-09-26 ユーザー指摘「動いてる部分でまだ切れてるとこがある」、モッチーの手)。
//   その帯は体の側にも絵を残す。止まっているときは部分と同じ絵が重なるだけで、動いたときだけすき間を埋める
const BACKFILL_DEFAULT = 1.2;

const RIGS = [
  // 頭の葉は切れ目が頭の上を横切り、傾けると継ぎ目が見えたので動かさない(全体の弾みだけ)
  // 待機が地味だった子に動きを足す(2026-09-25 ユーザー指示「待機中の動きが地味なモンスターがいるからもう少し改良したい」)。
  // モッチーの手は体の輪郭そのものに付いていて、体の手前に重なって描かれている。手を回すと、外へ振れば
  // 手の下(絵に無い所)がすき間になり、内へ振っても肩の外ふちが細い筋になって残った(2026-09-26 ユーザー指摘
  // 「動いてる部分でまだ切れてる」「直ってない」)。手は動かさず、体全体のぷるぷる(jelly)だけで動かす
  { id:'Mocchi', img:'images/monsters/mocchi.png', body:'jelly', parts:[] },
  { id:'Suezo', img:'images/monsters/suezo.png', body:'hop', parts:[] },
  // 肩の岩は胸と重なっているので動かさず、肩から下の腕だけを重たく小さく揺らす(脚の後ろの層)
  { id:'Golem', img:'images/monsters/golem.png', body:'heavy', parts:[
    { name:'armL', poly:[[16,43],[26,41],[29,46],[28,52],[28,66],[27,74],[24,83],[10,83],[9.5,70],[12.5,58],[16,48]], pivot:[22,43], anim:'swing', amp:-4, dur:3000, layer:'back' },
    { name:'armR', poly:[[71,43],[80,41],[84,46],[86,58],[88,72],[86,83],[72,83],[70,72],[71,58],[72,50]], pivot:[77,43], anim:'swing', amp:4, dur:3000, delay:1500, layer:'back' },
  ]},
  { id:'Tiger', img:'images/monsters/tiger.PNG', body:'breathe', parts:[
    { name:'tail', poly:[[67.4,43],[70,42.6],[74,42.4],[78,40],[99,33],[99.5,70],[70.5,70],[69,66],[68.2,63.5],[68,61],[67.9,56],[67.8,50],[67.6,46]], share:[[67.2,42.4],[70.2,42.4],[70.2,46],[67.2,46]], pivot:[67.8,53], anim:'wag', amp:7, dur:1100, layer:'back' },
  ]},
  { id:'Ham', img:'images/monsters/ham.png', body:'breathe', parts:[
    { name:'earL', poly:[[31,0],[47,0],[47.5,22],[47.8,27],[46.5,29.5],[45.5,32.5],[42,33.8],[40,34.2],[37.5,34.2],[35.5,30],[35,27],[31,20]], pivot:[40,32.5], anim:'twitch', amp:-9, dur:3200, delay:0, layer:'back' },
    { name:'earR', poly:[[53,0],[69,0],[69,20],[65,27],[64,31],[62.8,32.8],[60,33.8],[57,33.6],[55,31],[53.5,27],[53,24]], pivot:[59.5,33], anim:'twitch', amp:9, dur:3200, delay:1300, layer:'back' },
  ]},
  { id:'Pixie', img:'images/monsters/pixie.png', body:'hover', parts:[
    { name:'wingL', poly:[[24.5,55],[25,48],[29.5,38],[34.5,30],[37.8,25.6],[39.2,25.6],[39.8,28.5],[39.8,33],[39.2,36],[38.6,39.4],[41.6,39.6],[41.6,43.4],[41,44.2],[39.5,45.8],[37.5,48.2],[35.5,50.5],[33,52.3],[27,55.5]], share:[[40.8,39.4],[43.2,39.4],[43.2,43.4],[40.8,43.4]], pivot:[41.8,41.5], anim:'flapL', amp:12, dur:900, layer:'back' },
    { name:'wingR', poly:[[59.3,25.4],[61,25.4],[62,28.5],[62.5,30],[66,34],[70,42],[73.5,52],[73,55.5],[71,55],[67,52.3],[64.5,50.5],[62.5,48.2],[60.5,45.8],[59,44.2],[58.4,43.4],[58.4,40.3],[59.4,40],[59.4,34],[59.2,32.6],[58.75,30.2],[58.75,28.6]], share:[[56.8,40],[59.2,40],[59.2,44.4],[56.8,44.4]], pivot:[58.2,42.3], anim:'flapR', amp:12, dur:900, layer:'back' },
    { name:'tail', poly:[[58,63.5],[62,63.5],[78,66],[78,79],[62,79],[59,73],[58.2,70.5],[58,67]], pivot:[57.8,67.5], anim:'wag', amp:7, dur:1600, layer:'back' },
  ]},
  // 翼は色で切り抜いた専用マスク(mia-wing-*.png)を使っていたが、袖のふちの線と袖口の縞の一部まで翼に入り、
  // 羽ばたくと袖が欠けて袖口の欠片が一緒に動いた(2026-09-24 ユーザー指摘「ミーアも少し怪しい」)。
  // 翼の形に沿った多角形にし、袖と袖口の外側を回る。軸は袖の後ろの肩の付け根
  { id:'Mia', img:'images/monsters/mia.PNG', body:'hover', parts:[
    { name:'wingL', poly:[[0,40],[6,36.5],[11,32.5],[15,30],[20.5,29.5],[24,33],[28,37],[33,38.2],[37.5,37.3],[38.9,36],[38.6,38.2],[38.1,39.5],[37.2,41],[36.2,42.6],[35.1,44.2],[34.1,45.6],[33.1,46.9],[31.9,47.8],[29.5,48],[27.6,48.4],[26.5,50],[25.5,52],[20,52.5],[10,53.5],[0,53]], keep:{ maxSat:.28 }, pivot:[41.5,38.1], anim:'flapL', amp:16, dur:1300, layer:'back' },
    { name:'wingR', poly:[[100,40],[94,36.5],[89,32.5],[85,30],[79.5,29.5],[76,33],[72,37],[67,38.2],[62.5,37.3],[61.2,38.6],[62.1,39.7],[63.1,40.9],[64.1,42.2],[65.1,43.6],[66.1,45],[67.1,46.3],[68,47.4],[69,48],[70.5,48.1],[72.4,48.4],[73.5,50],[74.5,52],[80,52.5],[90,53.5],[100,53]], keep:{ maxSat:.28 }, pivot:[58.5,38.1], anim:'flapR', amp:16, dur:1300, layer:'back' },
  ]},
  { id:'Pandora', img:'images/monsters/pandora.PNG', body:'hover', parts:[
    { name:'wingL', poly:[[0,31],[20,28.5],[26,27.5],[31,28],[32.5,31],[34,33.8],[37,36.3],[36,37.8],[35.1,38.8],[34.4,41.2],[33.3,42.4],[31.9,44.2],[30.4,45.9],[28.9,47.4],[27.5,48],[25.5,48],[23.8,48.6],[22.5,50.5],[21.5,53],[15,54.5],[3,56],[0,56]], share:[[32.5,31.5],[36,33],[37.6,36.4],[34.2,37]], pivot:[33.5,34], anim:'flapL', amp:12, dur:1200, layer:'back' },
    { name:'wingR', poly:[[68.5,26],[100,24],[100,68],[84,68],[83.3,59],[82.3,55.8],[80,53],[76.8,50.4],[74,48.6],[71.3,48.2],[70.6,47.5],[68.9,45.1],[67.3,42.9],[66.2,41.6],[65.5,39],[66.2,36.5],[68.2,33]], pivot:[67.5,36], anim:'flapR', amp:12, dur:1200, layer:'back' },
    { name:'tailL', poly:[[12,72],[20,69.5],[26.5,64],[31.5,61],[34,60.3],[36.6,60.5],[36.4,61.2],[35.8,63],[33.5,66],[31.5,68.5],[29.8,70.5],[28,73],[27.8,78],[26,83],[21,84.5],[11,80]], pivot:[35.2,61.2], anim:'swing', amp:7, dur:2000, layer:'back' },
    { name:'tailR', poly:[[66,61.8],[70,61.6],[72.5,64.5],[76,68.5],[79,71.5],[86,73],[86,85],[73,85],[71,76],[69,70.5],[66.8,66]], pivot:[67.6,63], anim:'swing', amp:-7, dur:2200, delay:400, layer:'back' },
  ]},
  { id:'Monol', img:'images/monsters/monol.png', body:'drift', parts:[] },
  // 花は花びらの形に沿って切り抜く(四角で切ると、花びらの先が体の側に残り、傾けたとき線が出た)。
  // 軸は茎の付け根。脇の花の下の花びらは葉に重なっているので、葉を少し含むのは許す
  { id:'Oboro', img:'images/monsters/oboro.png', body:'sway', parts:[
    // 2026-10-26 高画質の絵へ差し替え。花びらの先が前の範囲(左右9〜91%・上32%)から外へ出ていて、体の側にかけらが残ったので広げた
    { name:'flowerT', poly:[[31,8],[71,8],[71,36],[64,38.5],[62,45],[52.5,47],[51.8,54],[47.5,54],[47,47],[38,45],[36,38.5],[29,36]], share:[[46.5,52.5],[53,52.5],[53,56],[46.5,56]], pivot:[49.5,54.5], anim:'swing', amp:5, dur:2600, layer:'front' },
    { name:'flowerL', poly:[[4,30],[35,30],[35,47],[37,51],[40.5,54.5],[41.5,55.5],[41.5,58.3],[37,57.8],[32,57.6],[30.5,58.5],[28,59.6],[23,59.2],[20,58.2],[17,59],[12,58.8],[4,57.5]], share:[[39.5,54],[43,54],[43,59],[39.5,59]], pivot:[41,57], anim:'swing', amp:-6, dur:2300, delay:500, layer:'front' },
    { name:'flowerR', poly:[[96,30],[65,30],[65,47],[63,51],[59.5,54.5],[58.5,55.5],[58.5,58.3],[63,57.8],[68,57.6],[69.5,58.5],[72,59.6],[77,59.2],[80,58.2],[83,59],[88,58.8],[96,57.5]], share:[[60.5,54],[57,54],[57,59],[60.5,59]], pivot:[59,57], anim:'swing', amp:6, dur:2500, delay:900, layer:'front' },
  ]},
  { id:'Plant', img:'images/monsters/plant.PNG', body:'sway', parts:[
    { name:'flowerT', poly:[[32,12],[68,12],[68,36],[57,43],[52.2,47.5],[51.5,55],[47.5,55],[47,47.5],[43,43],[32,36]], share:[[46.5,53.5],[52.5,53.5],[52.5,57],[46.5,57]], pivot:[49.5,55.5], anim:'swing', amp:5, dur:2600, layer:'front' },
    { name:'flowerL', poly:[[7,34],[35,34],[35,48],[36,52.5],[41,54.5],[44.5,55.5],[44.5,59.8],[40,58.6],[35.5,57.2],[33,56.2],[30,56.5],[27.5,58.5],[25,62.4],[22,62.6],[19.5,60],[17,57],[12,55.5],[7,53]], share:[[42.5,54.5],[46.5,54.5],[46.5,60.5],[42.5,60.5]], pivot:[44,57.5], anim:'swing', amp:-6, dur:2300, delay:500, layer:'front' },
    { name:'flowerR', poly:[[93,34],[65,34],[65,48],[64,52.5],[59,54.5],[55.5,55.5],[55.5,59.8],[60,58.6],[64.5,57.2],[67,56.2],[70,56.5],[72.5,58.5],[75,62.4],[78,62.6],[80.5,60],[83,57],[88,55.5],[93,53]], share:[[57.5,54.5],[53.5,54.5],[53.5,60.5],[57.5,60.5]], pivot:[56,57.5], anim:'swing', amp:6, dur:2500, delay:900, layer:'front' },
  ]},
  { id:'Zan', img:'images/monsters/zan.png', body:'hover', parts:[
    // 2026-10-26 高画質の絵へ差し替え。内へ曲がった刃の先が前の範囲(内側のふち28.5%)を越えていたので、ひざから下の内側のふちを30.5%へ
    { name:'bladeL', poly:[[2,27],[20,29],[24.5,27.8],[27,28.2],[30.5,28.3],[29.5,31],[28.5,35],[28.5,60],[30.5,64],[30.5,92],[2,92]], share:[[28.5,27.5],[32,27.5],[32,31],[28.5,31]], pivot:[30,29.5], anim:'swing', amp:-5, dur:1800, layer:'back' },
    { name:'bladeR', poly:[[98,27],[80,29],[75.5,27.8],[73,28.2],[69.5,28.3],[70.5,31],[71.5,35],[71.5,60],[69.5,64],[69.5,92],[98,92]], share:[[71.5,27.5],[68,27.5],[68,31],[71.5,31]], pivot:[70,29.5], anim:'swing', amp:5, dur:1800, layer:'back' },
  ]},
  { id:'Mitarashi', img:'images/monsters/mitarashi.png', body:'breathe', parts:[
    // 翼は体と同じ赤の骨とふちの線を持つので、色で絞ると骨と線が体の側に残り、羽ばたくたびに
    // 「元の場所の線」と「縦にまっすぐ切れた付け根」が見えて動きがあらく見えた(2026-09-24 ユーザー指摘
    // 「ミタラシの動きがあらい」)。翼の形に沿った多角形で色を問わず切り抜き、体側の辺は体のふちに沿わせる。
    // 付け根が体の後ろへ回り込んでいるので、軸は付け根(首の切れ込みの手前)に置き、振れ幅を小さく・ゆっくりにする
    { name:'wingL', poly:[[5,45],[12,39.5],[18,36.5],[22,35],[23.5,32],[26.6,32],[26.4,37.5],[27.8,39.1],[30.3,40.6],[27.8,44.5],[25.8,47.2],[24.2,49.6],[22.8,51],[21.3,52.7],[20.6,52.3],[19.8,50.3],[17,49.5],[13,49.5],[9,48]], pivot:[28,41.5], anim:'flapL', amp:9, dur:1400, layer:'back' },
    { name:'wingR', poly:[[95,45],[88,39.5],[82,36.5],[78,35],[76.5,32],[73.4,32],[73.6,37.5],[72.2,39.1],[69.7,40.6],[72.2,44.5],[74.2,47.2],[75.8,49.6],[77.2,51],[78.7,52.7],[79.4,52.3],[80.2,50.3],[83,49.5],[87,49.5],[91,48]], pivot:[72,41.5], anim:'flapR', amp:9, dur:1400, layer:'back' },
  ]},
  // 翼は半透明で、右は大きなしっぽの前、左は体の上に重なっている。翼を切り抜いて動かすと、翼の後ろの
  // (絵に描かれていない)しっぽ・体の所が穴になり、明るさで翼だけ拾うと細かい点が体に散らばった
  // (2026-09-24 ユーザー指摘「まだ怪しいの結構いそう」)。翼は動かさず、全体をふわりと浮かせるだけにする
  { id:'Ark', img:'images/monsters/ark.png', body:'glide', parts:[
    // 頭の上に浮いている王冠と光の輪は体から離れているので、それぞれ少しずれた調子で上下させる
    { name:'crown', poly:[[44.3,20],[56,20],[56,27.3],[44.3,27.3]], joint:0, pivot:[50,24], anim:'bob', amp:-2.2, dur:1800, layer:'front' },
    { name:'halo', poly:[[44.5,27.3],[55.5,27.3],[57,29.2],[56.8,31],[53.5,32.4],[46.5,32.4],[43.2,31],[43,29.2]], joint:0, pivot:[50,30], anim:'bob', amp:-1.4, dur:1800, delay:300, layer:'front' },
  ]},
  { id:'Iblis', img:'images/monsters/iblis.png', body:'hover', parts:[
    // 翼は前足(手)の後ろ、右はさらに三日月の前にある。暗い色で拾うと手まで翼と一緒に動き、手のふちに穴が開いた
    // (2026-09-24 ユーザー指摘「まだ怪しいの結構いそう」)。手と三日月を避けて翼の見えている所だけを囲み、
    // 軸は手の後ろの肩。三日月に重なる翼は動かさない(動かすと三日月に穴が開く)ので、振れ幅は小さめ
    { name:'wingL', poly:[[25,48],[26.6,48.8],[27.3,50.5],[27,52.5],[26.5,54.3],[24,54.6],[22,55.5],[20.6,57.5],[20.5,61],[22,64],[25,65.8],[26,66.5],[26.8,70],[25.5,72.8],[20,74.2],[10,73.3],[3,70],[4,66],[12,58],[20,50.5]], share:[[23.5,65],[27.5,65],[27.5,73.5],[23.5,73.5]], pivot:[24,56], anim:'flapL', amp:6, dur:1400, layer:'back' },
    { name:'wingR', poly:[[73.3,56.2],[76,55.2],[79,51.5],[81.5,47],[92,52],[97,68],[90,70.5],[80,73.5],[72,73],[68,70.5],[67.8,67.2],[71,66.3],[74.2,64.8],[76.2,61.3],[75.8,58]], share:[[66.5,65],[71,65],[71,73.5],[66.5,73.5]], pivot:[74,57], anim:'flapR', amp:6, dur:1400, layer:'back' },
    { name:'orb', poly:[[39,1],[57,1],[57,15],[39,15]], pivot:[48,8], anim:'bob', amp:-3, dur:1900, layer:'front' },
  ]},
  { id:'Snegurochka', img:'images/monsters/snegurochka.png', body:'swim', parts:[
    // 尾びれは尾がいちばん細い所(y80)で切る。太い所で切ると傾けたとき継ぎ目が出た
    { name:'fin', joint:16, poly:[[52,79],[76,77],[76,98],[52,98]], pivot:[58.5,80], anim:'swing', amp:3, dur:1500, layer:'front' },
  ]},
  { id:'Undine', img:'images/monsters/undine.PNG', body:'swim', parts:[
    { name:'fin', joint:16, poly:[[49,78],[93,78],[93,100],[49,100]], pivot:[62,80], anim:'swing', amp:3, dur:1500, layer:'front' },
  ]},
  { id:'Yaobikuni', img:'images/monsters/yaobikuni.PNG', body:'swim', parts:[
    { name:'fin', joint:16, poly:[[55,80],[95,80],[95,100],[55,100]], pivot:[66,82], anim:'swing', amp:3, dur:1500, layer:'front' },
  ]},
  // 外側の刃の翼は、剣・房飾り・内側の刃と何重にも重なっていて、どこで切っても動かすと重なりに切れ目が出た
  // (2026-09-24 ユーザー指摘「まだ怪しいの結構いそう」)。刃は動かさず、全体をふわりと浮かせるだけにする
  { id:'Eiki', img:'images/monsters/eiki.png', body:'glide', parts:[] },
  // フロリエル: 花の輪がうさ耳の先と、翼が髪・剣と重なっていて、切り抜いて動かすと重なりに穴が開く。
  // エイキと同じく部分は動かさず、全体をふわりと浮かせるだけにする(変身後の立ち絵 floriel.png)
  { id:'Floriel', img:'images/monsters/floriel.png', body:'glide', parts:[] },
  // 背中の2本の剣を、頭の後ろに差してある所を軸に小さく揺らす(頭と髪の後ろの層)
  { id:'KenshiMocchi', img:'images/monsters/kenshi-mocchi.png', body:'jelly', parts:[
    { name:'swordL', poly:[[16,6],[23,6],[27,13],[30.5,17],[30,20],[29.3,23],[29,27],[29.8,32],[27,34],[19,29],[16,20]], pivot:[29.5,26], anim:'swing', amp:-4, dur:2400, layer:'back' },
    { name:'swordR', poly:[[77,6],[85,6],[84.5,12],[81,20],[80.5,27],[79.5,31],[73,32.5],[70,30],[69.6,24],[70,19],[74,14]], pivot:[70.5,26], anim:'swing', amp:4, dur:2400, delay:1200, layer:'back' },
  ]},
  // ここから下は近日公開予定の2体(2026-09-28。まだ図鑑にもバトルにも出ない。デバッグの「新モンスター確認」で見る)。
  // ユグドラシル: 頭上の大きな葉は、左右の角の先が葉の裏へ潜っている。葉を上へ振ると角の先が平らに切れて見えるので、
  // 下へだけ揺らす(swingIn)。軸は葉が枝に付いている所。左の小さな葉は何にも重なっていないので、ふつうに揺らす
  { id:'Yggdrasil', img:'images/monsters/yggdrasil.png', body:'breathe', parts:[
    { name:'leafTop', poly:[[30.3,5],[31,3],[34,1],[40,0],[60,0],[75,1.5],[84,6],[89,10.5],[86,11],[78,9],[70,6.3],[65,6],[62,6.2],[58,7.2],[52,8],[44,9],[40,9],[37,8.6],[35,8.1],[33.6,7.5],[32.4,6.8],[31,6]], pivot:[33,7.3], anim:'swingIn', amp:3, dur:3200, layer:'front' },
    { name:'leafSide', poly:[[10,17],[14,14.5],[19,13],[22,13.4],[23.7,15],[23.5,16.3],[20,18.6],[15,19.9],[10.3,19]], pivot:[23.2,15.8], anim:'swing', amp:-7, dur:2600, delay:700, layer:'front' },
  ]},
  // メルホイップ: 傘は頭の後ろにあり、柄だけが耳の前を通って手に握られている。握っている手を軸に、
  // 頭の輪郭に沿って切り抜いた傘を小さく揺らす(柄の下の持ち手は手の下なので動かさない)
  { id:'MelWhip', img:'images/monsters/mel-whip.png', body:'sway', parts:[
    { name:'umbrella', poly:[[0,0],[82,0],[82,21],[75,24.5],[68.5,25.2],[66.8,24.6],[66.5,21.5],[65,20.6],[62,20.8],[59,22.5],[58.5,23.2],[55,22.4],[52.3,23.5],[52,22],[50,20.5],[47,19.8],[45,20.2],[44.3,22],[44.5,24.3],[42.5,25],[41.3,26.5],[40.8,28.5],[39.5,29.5],[38.6,30],[38.6,37.3],[39.3,37.4],[39.3,39.3],[35.2,39.3],[35.2,37.4],[35.8,37.3],[35.8,30.3],[31,30.5],[29.3,31.2],[28,32.5],[20,33],[0,33]], pivot:[37.3,40.5], anim:'swing', amp:2, dur:3000, layer:'back' },
  ]},
  // ゴースト(2026-10-05・案の段階): 宙に浮く子なので体ごとふわふわ(hover)。右下へ伸びたしっぽの先を
  // 付け根を軸にゆらゆら振る。帽子のつばは顔に重なっていて切り出すと境目が出るので動かさない
  { id:'Ghost', img:'images/monsters/ghost.png', body:'hover', parts:[
    { name:'tail', poly:[[70,78.5],[100,78.5],[100,95],[86,95],[79,92.5],[73,92.5],[70,90.5]], share:[[68.5,80],[72,80],[72,91],[68.5,91]], pivot:[70.5,86], anim:'wag', amp:6, dur:1700, layer:'back' },
  ]},
  // スプーキー(2026-10-05・案の段階): ゴーストと同じく体ごとふわふわ(hover)。枝を持ったしっぽの先を付け根を軸に振り、
  // (しっぽの上辺は78.5%。右手の下端77.4%としっぽの上端79.6%のあいだの透明な所を通す。上げると右手の端が一緒に動く)
  // とんがり帽子の折れた先をゆっくり揺らす。帽子のつばとリボンは顔に重なっているので動かさない
  { id:'Spooky', img:'images/monsters/spooky.png', body:'hover', parts:[
    { name:'tail', poly:[[59,78.5],[100,78.5],[100,95],[80,95],[68,94],[59,93]], share:[[56.5,78],[61,78],[61,93],[56.5,93]], pivot:[59.5,86], anim:'wag', amp:5, dur:1900, layer:'back' },
    { name:'hatTip', poly:[[66,0],[82,0],[82,10.5],[74,10.5],[70.5,12.5],[66,12.5]], share:[[64.5,10],[73,10],[73,15],[64.5,15]], pivot:[69,12], anim:'swing', amp:-6, dur:2600, delay:500, layer:'front' },
  ]},
  // メロディー(2026-10-07・案の段階): 象に乗っている子なので体ごとゆったり息をする(breathe)。右の尻尾の毛玉だけを、
  // 青い尻尾の先(付け根)を軸に振る。すぐ左に象の耳のふちがあるので、多角形は耳の線をよけて切る
  { id:'Melody', img:'images/monsters/melody.png', body:'breathe', parts:[
    { name:'tail', poly:[[90,69],[100,69],[100,81.5],[88,81.5],[86.8,77],[87.3,74.5],[88.8,72.5],[89.4,70.5]], share:[[88,78],[91,78],[91,81],[88,81]], pivot:[89.5,79.5], anim:'wag', amp:8, dur:1800, layer:'back' },
  ]},
  // クロミー(2026-10-07・案の段階): メロディーと同じく体ごとゆったり息をする(breathe)。右の悪魔のしっぽを、
  // 体から出ている付け根を軸に振る。左のケープの玉と白い体は多角形に入れない
  { id:'Kuromy', img:'images/monsters/kuromy.png', body:'breathe', parts:[
    { name:'tail', poly:[[74,45],[86,45],[86,52.5],[78.5,52.5],[76.5,54.2],[74.6,53.4],[77,50.6],[74.6,49]], share:[[74.6,52.4],[77,52.4],[77,54.3],[74.6,54.3]], pivot:[75.6,53.4], anim:'wag', amp:7, dur:1700, layer:'back' },
  ]},
  // イルミネ(2026-10-22・案の段階): 足の先がとがった、宙に浮く子なので体ごとふわふわ(hover)。
  // 左右へ長く垂れた光る髪の先(黄〜橙)だけを、スカートの下のあたりを軸にゆらゆら揺らす。スカートの紫・青は色で外す
  { id:'Illumine', img:'images/monsters/illumine.png', body:'hover', parts:[
    { name:'hairL', poly:[[0,74],[17,74],[14,100],[0,100]], keep:{ hue:[15,75], minSat:0.15, orDark:70 }, pivot:[12,75], anim:'swing', amp:5, dur:2800, layer:'back' },
    { name:'hairR', poly:[[83,74],[100,74],[100,96],[80,96]], keep:{ hue:[15,75], minSat:0.15, orDark:70 }, pivot:[88,75], anim:'swing', amp:-5, dur:2800, delay:600, layer:'back' },
  ]},
  // ドリーミィ(2026-10-22・案の段階): 雲に乗って立つ子なので体ごとゆったり息をする(breathe)。
  // 左右に垂れた玉の飾りを、雲の髪から出ている上の端を軸に振る。となりのクリーム色の体は彩度で外す
  { id:'Dreamy', img:'images/monsters/dreamy.png', body:'breathe', parts:[
    { name:'beadsL', poly:[[0,34],[9,34],[9,82],[0,82]], keep:{ hue:[0,360], minSat:0.3, orDark:70 }, pivot:[7,35], anim:'swing', amp:2.5, dur:2400, layer:'back' },
    { name:'beadsR', poly:[[89,33],[100,33],[100,82],[89,82]], keep:{ hue:[0,360], minSat:0.3, orDark:70 }, pivot:[92,34], anim:'swing', amp:-2.5, dur:2400, delay:500, layer:'back' },
  ]},
  // 新しい16種(2026-10-24・案の段階)。まずは体の動きだけ(部位の揺れは正式実装のときに足す)
  { id:'Dino', img:'images/monsters/dino.png', body:'breathe', parts:[] },
  { id:'Gali', img:'images/monsters/gali.png', body:'sway', parts:[] },
  { id:'Naga', img:'images/monsters/naga.png', body:'sway', parts:[] },
  { id:'Dragon', img:'images/monsters/dragon.png', body:'breathe', parts:[] },
  { id:'Henger', img:'images/monsters/henger.png', body:'heavy', parts:[] },
  { id:'Durahan', img:'images/monsters/durahan.png', body:'heavy', parts:[] },
  { id:'Arrowhead', img:'images/monsters/arrowhead.png', body:'breathe', parts:[] },
  { id:'Zilla', img:'images/monsters/zilla.png', body:'breathe', parts:[] },
  { id:'Phoenix', img:'images/monsters/phoenix.png', body:'glide', parts:[] },
  { id:'Joker', img:'images/monsters/joker.png', body:'sway', parts:[] },
  { id:'Jell', img:'images/monsters/jell.png', body:'jelly', parts:[] },
  { id:'Mew', img:'images/monsters/mew.png', body:'breathe', parts:[] },
  { id:'Metalner', img:'images/monsters/metalner.png', body:'drift', parts:[] },
  { id:'Worm', img:'images/monsters/worm.png', body:'jelly', parts:[] },
  { id:'Centaur', img:'images/monsters/centaur.png', body:'breathe', parts:[] },
  { id:'Colorpandora', img:'images/monsters/colorpandora.png', body:'hop', parts:[] },
  // 派生モンスター20体(2026-10-25・案の子)。動かす部分はまだ無く、体の動きだけ
  { id:'HamLiger', img:'images/monsters/c010.png', body:'breathe', parts:[] },
  { id:'Melonbo', img:'images/monsters/c012.png', body:'hop', parts:[] },
  { id:'LavenderKeel', img:'images/monsters/c013.png', body:'drift', parts:[] },
  { id:'VirgiaHapi', img:'images/monsters/c015.png', body:'breathe', parts:[] },
  { id:'Angel', img:'images/monsters/c016.png', body:'drift', parts:[] },
  { id:'HitotsumeOuji', img:'images/monsters/c017.png', body:'sway', parts:[] },
  { id:'Tsunomaru', img:'images/monsters/c018.png', body:'hop', parts:[] },
  { id:'Bazula', img:'images/monsters/c019.png', body:'sway', parts:[] },
  { id:'NachtFalter', img:'images/monsters/c033.png', body:'drift', parts:[] },
  { id:'Katchusaur', img:'images/monsters/c034.png', body:'breathe', parts:[] },
  { id:'YoroiMocchi', img:'images/monsters/c035.png', body:'breathe', parts:[] },
  { id:'ParPurin', img:'images/monsters/c036.png', body:'jelly', parts:[] },
  { id:'DarkHenger', img:'images/monsters/c038.png', body:'drift', parts:[] },
  { id:'MamaNyaa', img:'images/monsters/c039.png', body:'breathe', parts:[] },
  { id:'Hinekuresou', img:'images/monsters/c040.png', body:'sway', parts:[] },
  { id:'Corone', img:'images/monsters/c041.png', body:'breathe', parts:[] },
  { id:'Jihad', img:'images/monsters/c042.png', body:'breathe', parts:[] },
  { id:'Gentle', img:'images/monsters/c020.png', body:'breathe', parts:[] },
  { id:'Vesuvios', img:'images/monsters/c043.png', body:'breathe', parts:[] },
  { id:'MooHybrid', img:'images/monsters/c045.png', body:'breathe', parts:[] },
  // MFバトルカードの混血15体と、2026-10-26 に立ち絵が届いた5体(案の子)。体の動きだけ
  { id:'Baron', img:'images/monsters/c051.png', body:'breathe', parts:[] },
  { id:'Aquarius', img:'images/monsters/c052.png', body:'sway', parts:[] },
  { id:'Plumler', img:'images/monsters/c053.png', body:'hop', parts:[] },
  { id:'StrikeReaper', img:'images/monsters/c054.png', body:'sway', parts:[] },
  { id:'DarkHam', img:'images/monsters/c055.png', body:'hop', parts:[] },
  { id:'HellFat', img:'images/monsters/c056.png', body:'jelly', parts:[] },
  { id:'UrokoGel', img:'images/monsters/c057.png', body:'jelly', parts:[] },
  { id:'WakakusaKenzai', img:'images/monsters/c058.png', body:'sway', parts:[] },
  { id:'Garant', img:'images/monsters/c059.png', body:'heavy', parts:[] },
  { id:'MimiNyaa', img:'images/monsters/c060.png', body:'breathe', parts:[] },
  { id:'BenihimeSou', img:'images/monsters/c061.png', body:'sway', parts:[] },
  { id:'MurasakiChu', img:'images/monsters/c062.png', body:'jelly', parts:[] },
  { id:'ArmorDragon', img:'images/monsters/c063.png', body:'heavy', parts:[] },
  { id:'Kermadix', img:'images/monsters/c064.png', body:'heavy', parts:[] },
  { id:'Gigalon', img:'images/monsters/c065.png', body:'breathe', parts:[] },
  { id:'BlueMountainHybrid', img:'images/monsters/c011.png', body:'heavy', parts:[] },
  { id:'MagnaBeetle', img:'images/monsters/c032.png', body:'heavy', parts:[] },
  { id:'GinGiLiger', img:'images/monsters/c044.png', body:'breathe', parts:[] },
  { id:'Ankylox', img:'images/monsters/c014.png', body:'heavy', parts:[] },
  { id:'Soborobent', img:'images/monsters/c037.png', body:'drift', parts:[] },
  // キュービ・オリヒメ(2026-10-27・案の子)。まずは体の動きだけ(しっぽ・羽衣の揺れは正式実装のときに足す)
  { id:'Kyubi', img:'images/monsters/kyubi.png', body:'sway', parts:[] },
  { id:'Orihime', img:'images/monsters/orihime.png', body:'drift', parts:[] },
];

const constName = (id, name) => `IDLE_${id.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_${name.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_MASK`;
const fileName = (id, name) => `${id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}-${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}.png`;

// 多角形の中か(偶奇規則)
const inPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};
// 絵の % → 正方形の枠(object-fit:contain)の %
const toBox = (w, h, [px, py]) => {
  const s = Math.max(w, h);
  const ox = (s - w) / 2, oy = (s - h) / 2;
  const r = (v) => Math.round(v * 10) / 10;
  return [r((ox + px / 100 * w) / s * 100), r((oy + py / 100 * h) / s * 100)];
};
const writeMask = async (file, mw, mh, fn) => {
  const buf = Buffer.alloc(mw * mh * 4);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const p = (y * mw + x) * 4; buf[p] = buf[p + 1] = buf[p + 2] = 255;
    const v = fn(x, y); buf[p + 3] = v === true ? 255 : (v ? Math.max(0, Math.min(255, Math.round(v))) : 0);
  }
  const png = await sharp(buf, { raw: { width: mw, height: mh, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
  return png;
};

const replaceBlock = (text, begin, end, body) => {
  const a = text.indexOf(begin), b = text.indexOf(end);
  if (a < 0 || b < 0 || b < a) throw new Error(`区画の目印が見つかりません: ${begin}`);
  return text.slice(0, a + begin.length) + '\n' + body + text.slice(b);
};

(async () => {
  const check = process.argv.includes('--check');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const consts = [];
  const rigs = [];
  let stale = [];
  for (const rig of RIGS) {
    const meta = await sharp(path.join(GAME, rig.img)).metadata();
    const W = meta.width, H = meta.height;
    const sc = MASK_LONG / Math.max(W, H);
    const mw = Math.round(W * sc), mh = Math.round(H * sc);
    const at = (x, y) => [ (x + 0.5) / mw * 100, (y + 0.5) / mh * 100 ];
    // 色で絞るとき用に、元絵をマスクと同じ大きさへ縮めた画素
    const px = await sharp(path.join(GAME, rig.img)).resize(mw, mh, { fit:'fill' }).ensureAlpha().raw().toBuffer();
    const passes = (x, y, keep) => {
      if (!keep) return true;
      const i = (y * mw + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (keep.orDark != null && lum < keep.orDark) return true;
      if (keep.minLum != null && lum < keep.minLum) return false;
      if (keep.maxLum != null && lum > keep.maxLum) return false;
      // maxSat: 色の濃い画素は部分に入れない(白・灰の翼から、隣の茶色い袖のふちを外すため)
      // ほとんど透明な画素(ふちのにじみ)は色で分けない。分けると体の側に点が残る
      if (keep.maxSat != null && px[i + 3] < 140) return true;
      if (keep.maxSat != null) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx && (mx - mn) / mx > keep.maxSat) return false; }
      if (keep.hue) {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, sat = mx ? d / mx : 0;
        if (sat < (keep.minSat ?? 0.25)) return false;
        let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
        if (h < keep.hue[0] || h > keep.hue[1]) return false;
      }
      return true;
    };
    const parts = [];
    // ★部分どうしの範囲が重なると、同じ画素が2か所で別々に動いて継ぎ目が出る(オボロゲソウの花で起きた)。
    //   各画素は「先に書いた部分」だけのものにする。太らせるのも、ほかの部分の画素には広げない
    const owner = new Int16Array(mw * mh).fill(-1);
    rig.parts.forEach((part, index) => {
      if (!part.poly) return;
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        const i = y * mw + x; if (owner[i] >= 0) continue;
        const [qx, qy] = at(x, y); if (inPoly(qx, qy, part.poly) && passes(x, y, part.keep)) owner[i] = index;
      }
    });
    const ownedBy = (x, y) => (x < 0 || y < 0 || x >= mw || y >= mh) ? -2 : owner[y * mw + x];
    // ★付け根のぼかし(2026-09-24 ユーザー指摘「まだ切れがある」「ちゃんと直して」)。
    //   体と部分をくっきり分けると、部分を回したとき付け根で境目がずれ、すき間や段差が「切れ目」に見えた。
    //   付け根(体の絵と接している所)から blend の幅だけ、体の絵から部分の絵へ少しずつ切り替える。
    //   付け根は動かず、先へ行くほど大きく動くので、しなるように見えて切れ目が出ない。
    //   back(体の後ろ)の部分: 部分は全部描き、上に重なる体のマスクを付け根で濃く・先へ向かって薄くする
    //   front(体の前)の部分: 下の体は付け根の幅だけ残し、上に重なる部分のマスクを付け根で薄く・先へ向かって濃くする
    const opaque = (x, y) => px[(y * mw + x) * 4 + 3] > 100;
    const backfillOf = [];
    const fadeOf = rig.parts.map((part, index) => {
      const R = Math.max(1, (part.blend ?? BLEND_DEFAULT) / 100 * MASK_LONG);
      const JR = (part.joint ?? JOINT_DEFAULT) / 100 * MASK_LONG;
      const pvx = part.pivot[0] / 100 * mw, pvy = part.pivot[1] / 100 * mh;
      const dist = new Float32Array(mw * mh).fill(Infinity);
      const queue = [];
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        if (owner[y * mw + x] !== index) continue;
        if (Math.hypot(x + 0.5 - pvx, y + 0.5 - pvy) > JR) continue;
        let joint = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (ownedBy(nx, ny) === -1 && opaque(nx, ny)) { joint = true; break; }
        }
        if (joint) { dist[y * mw + x] = 0; queue.push(y * mw + x); }
      }
      // 部分の中だけを通る距離(8方向・斜めは √2)。付け根の無い部分(体と接していない)はぼかさない
      for (let q = 0; q < queue.length; q++) {
        const i = queue[q], x = i % mw, y = (i - x) / mw;
        for (const [dx, dy, w] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]) {
          const nx = x + dx, ny = y + dy; if (ownedBy(nx, ny) !== index) continue;
          const j = ny * mw + nx, d = dist[i] + w;
          if (d < dist[j] && d <= R) { dist[j] = d; queue.push(j); }
        }
      }
      // 体と接している所からの距離(部分の中だけを通る)。backfill の帯に使う
      const BF = Math.max(0, (part.backfill ?? BACKFILL_DEFAULT) / 100 * MASK_LONG);
      const edgeDist = new Float32Array(mw * mh).fill(Infinity);
      if (BF > 0) {
        const eq = [];
        for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
          if (owner[y * mw + x] !== index) continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (ownedBy(nx, ny) === -1 && opaque(nx, ny)) { edgeDist[y * mw + x] = 0; eq.push(y * mw + x); break; }
          }
        }
        for (let q = 0; q < eq.length; q++) {
          const i = eq[q], x = i % mw, y = (i - x) / mw;
          for (const [dx, dy, w] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]) {
            const nx = x + dx, ny = y + dy; if (ownedBy(nx, ny) !== index) continue;
            const j = ny * mw + nx, d = edgeDist[i] + w;
            if (d < edgeDist[j] && d <= BF) { edgeDist[j] = d; eq.push(j); }
          }
        }
      }
      backfillOf[index] = (x, y) => edgeDist[y * mw + x] <= BF;
      // 0 = 付け根(体の絵のまま) → 1 = 部分の絵。なめらかにつなぐ
      return (x, y) => { const d = dist[y * mw + x]; if (!(d < R)) return 1; const t = d / R; return t * t * (3 - 2 * t); };
    });
    for (const [partIndex, part] of rig.parts.entries()) {
      let maskConst = part.mask;
      if (!maskConst) {
        maskConst = constName(rig.id, part.name);
        const file = fileName(rig.id, part.name);
        // 部分は1px太らせる(体との境目に継ぎ目が出ないように。後ろの層は体に隠れる)
        const png = await writeMask(file, mw, mh, (x, y) => {
          const own = ownedBy(x, y);
          if (own === partIndex) return part.layer === 'front' ? 255 * fadeOf[partIndex](x, y) : true;
          // 付け根の重なり: 体の画素も部分に持たせる(ほかの部分の画素は取らない)
          if (own === -1 && part.share && inPoly(...at(x, y), part.share)) return true;
          if (own >= 0) return false; // ほかの部分の画素には広げない
          // ★体の絵がある画素へは広げない(2026-09-26 ユーザー指摘「動いてる部分でまだ切れてるとこがある」)。
          //   広げた1px には隣の体のふちの線(ミーアの袖・パンドラの腕)が入り、部分と一緒に動いて
          //   「体から離れた細い線」に見えた。付け根のつなぎ目は blend と backfill で埋めてあるので、
          //   広げるのは透明なふち(元の絵のアンチエイリアス)だけでよい
          if (opaque(x, y)) return false;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ownedBy(x + dx, y + dy) === partIndex) return true;
          return false;
        });
        const dest = path.join(OUT_DIR, file);
        if (check) { if (!fs.existsSync(dest) || !fs.readFileSync(dest).equals(png)) stale.push(file); }
        else fs.writeFileSync(dest, png);
        consts.push(`const ${maskConst} = "images/monsters/idle/${file}";`);
      }
      parts.push({ name: part.name, mask: maskConst, origin: toBox(W, H, part.pivot), anim: part.anim, amp: part.amp, dur: part.dur, delay: part.delay || 0, layer: part.layer });
    }
    let bodyConst = null;
    if (rig.parts.length) {
      if (rig.masks && rig.masks.body) bodyConst = rig.masks.body;
      else {
        bodyConst = constName(rig.id, 'body');
        const file = fileName(rig.id, 'body');
        // 体 = どの部分のものでもない画素 ＋ 部分の付け根のぼかし ＋ 付け根の重なり(share)
        const png = await writeMask(file, mw, mh, (x, y) => {
          const own = ownedBy(x, y);
          if (own < 0) return true;
          const part = rig.parts[own];
          if (!part) return false;
          if (part.share && inPoly(...at(x, y), part.share)) return true;
          if (backfillOf[own](x, y)) return true;
          const f = fadeOf[own](x, y);
          if (part.layer === 'front') return f < 1;
          return 255 * (1 - f);
        });
        const dest = path.join(OUT_DIR, file);
        if (check) { if (!fs.existsSync(dest) || !fs.readFileSync(dest).equals(png)) stale.push(file); }
        else fs.writeFileSync(dest, png);
        consts.push(`const ${bodyConst} = "images/monsters/idle/${file}";`);
      }
    }
    rigs.push({ id: rig.id, body: rig.body, bodyMask: bodyConst, parts });
  }
  const imagesBlock = consts.join('\n') + '\n';
  const rigLines = rigs.map(r => `  ${r.id}: { body:'${r.body}', bodyMask:${r.bodyMask || 'null'}, parts:[${r.parts.map(p =>
    `{ mask:${p.mask}, origin:'${p.origin[0]}% ${p.origin[1]}%', anim:'${p.anim}', amp:${p.amp}, dur:${p.dur}, delay:${p.delay}, layer:'${p.layer}' }`).join(', ')}] },`).join('\n');
  const fxBlock = `const MONSTER_IDLE_RIGS = Object.freeze({\n${rigLines}\n});\n`;
  const B1 = '// ==== 待機アニメのマスク(tools/monster/idle-rig-build.js が書く。手で直さない) ====';
  const E1 = '// ==== 待機アニメのマスク ここまで ====';
  const B2 = '// ==== MONSTER_IDLE_RIGS(tools/monster/idle-rig-build.js が書く。手で直さない) ====';
  const E2 = '// ==== MONSTER_IDLE_RIGS ここまで ====';
  const imagesJs = fs.readFileSync(IMAGES_JS, 'utf8');
  const fxJsx = fs.readFileSync(FX_JSX, 'utf8');
  // images-ally.js の ?v= は build.js が付けるので、比べるときは外す
  const stripV = (t) => t.replace(/\?v=[0-9a-f]+/g, '');
  const nextImages = replaceBlock(imagesJs, B1, E1, imagesBlock);
  const nextFx = replaceBlock(fxJsx, B2, E2, fxBlock);
  if (check) {
    if (stripV(nextImages) !== stripV(imagesJs)) stale.push('images-ally.js の区画');
    if (nextFx !== fxJsx) stale.push('24-battle-fx.jsx の MONSTER_IDLE_RIGS');
    if (stale.length) { console.log(`NG: 待機アニメの表・マスクが定義と合っていません: ${stale.join(', ')}。node tools/monster/idle-rig-build.js を実行してください`); process.exit(1); }
    console.log(`OK: 待機アニメ ${rigs.length}体(部分 ${rigs.reduce((a, r) => a + r.parts.length, 0)}か所)の表とマスクは定義どおり`);
    return;
  }
  fs.writeFileSync(IMAGES_JS, nextImages.replace(/(const IDLE_[A-Z_]+_MASK = "images\/monsters\/idle\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g, '$1"'));
  fs.writeFileSync(FX_JSX, nextFx);
  console.log(`書き出しました: ${rigs.length}体 / 部分 ${rigs.reduce((a, r) => a + r.parts.length, 0)}か所。続けて node tools/build.js`);
})();
