// モンヒロサクセス 台本: 作り込んだ季節の行事(2026-12-31 社長「ひとつひとつの作りが弱い」「演出も弱い」)。
// 出す所: 56-monsuc-season-xmas.jsx。どの行事かは data/monhero-success-events.js の表 SHOW。
// 場面の名前(行事の id + '.x' のあと):
//   (そのまま) 始まり・箱の名前(choice) / a・b・c 開けた箱の中身(イベント図鑑で読む) / great・good・miss できばえごとのひとこと / keep 記念の品
// 吹き出しは1つ・2行まで(全角36字くらい)。季節の服の絵の全部の表情にある物だけを言う。形は README.md
const MONSUC_SCRIPT_SEASON_SHOW = Object.freeze([
  // ---- 12月・1年目: 雪の夜のプレゼント ----
  { id:'ev.season.pdec1.x.narr1', who:'narr', t:'雪の夜。庭のツリーの前に、プレゼントの箱が3つ届いた。' },
  { id:'ev.season.pdec1.x.choice.a', who:'choice', c:'a', t:'赤い箱を開ける' },
  { id:'ev.season.pdec1.x.choice.b', who:'choice', c:'b', t:'青い箱を開ける' },
  { id:'ev.season.pdec1.x.choice.c', who:'choice', c:'c', t:'緑の箱を開ける' },
  { id:'ev.season.pdec1.x.a.narr1', who:'narr', t:'赤い箱から、グローブと盾のおもちゃが飛び出した。{mon}は、さっそく構えてみせた。' },
  { id:'ev.season.pdec1.x.b.narr1', who:'narr', t:'青い箱から、的と羽の靴のおもちゃが飛び出した。{mon}は、雪の上を軽やかに跳ねた。' },
  { id:'ev.season.pdec1.x.c.narr1', who:'narr', t:'緑の箱から、ハートと本のおもちゃが飛び出した。{mon}は、大事そうに抱きしめた。' },
  // みゅあ
  { id:'ev.season.pdec1.x.mua1', who:'mua', e:'excited', t:'見て、プレゼント届いてる！ {mon}、どの箱にする？🎁' },
  { id:'ev.season.pdec1.x.mua1b', who:'mua', e:'excited', bond:[1,2], t:'見てください、プレゼントです！ {mon}、どの箱にしますか？🎁' },
  { id:'ev.season.pdec1.x.great.mua1', who:'mua', e:'excited', t:'やばっ、まぢで大当たりぢゃん！！ {mon}、すごーい！' },
  { id:'ev.season.pdec1.x.great.mua1b', who:'mua', e:'excited', bond:[1,2], t:'すごいです、大当たりです！！ {mon}、やりましたね！' },
  { id:'ev.season.pdec1.x.good.mua1', who:'mua', e:'happy', t:'いいの出たね！ {mon}、うれしそう♪' },
  { id:'ev.season.pdec1.x.good.mua1b', who:'mua', e:'happy', bond:[1,2], t:'いいのが出ましたね！ {mon}、うれしそうです♪' },
  { id:'ev.season.pdec1.x.miss.mua1', who:'mua', e:'wink', t:'ちゃんといいの入ってたよ！ {mon}、よかったね♪' },
  { id:'ev.season.pdec1.x.miss.mua1b', who:'mua', e:'wink', bond:[1,2], t:'ちゃんといいものが入ってました！ {mon}、よかったですね♪' },
  { id:'ev.season.pdec1.x.keep.mua1', who:'mua', e:'happy', t:'箱の底にもう1つ！ 今日の思い出に飾っとこ✨' },
  { id:'ev.season.pdec1.x.keep.mua1b', who:'mua', e:'happy', bond:[1,2], t:'箱の底にもう1つありました！ 今日の思い出に飾りましょう✨' },
  // あつ
  { id:'ev.season.pdec1.x.atsu1', who:'atsu', e:'excited', t:'お、プレゼント届いてるぞ！ {mon}、どれ開ける？笑' },
  { id:'ev.season.pdec1.x.great.atsu1', who:'atsu', e:'excited', t:'うわ、大当たりだ！ {mon}、持ってるなー笑' },
  { id:'ev.season.pdec1.x.good.atsu1', who:'atsu', e:'happy', t:'いいじゃん、当たりだな！ {mon}、似合ってるぞ笑' },
  { id:'ev.season.pdec1.x.miss.atsu1', who:'atsu', e:'wink', t:'中身はちゃんといいやつだな！ 次はもっと狙おう笑' },
  { id:'ev.season.pdec1.x.keep.atsu1', who:'atsu', e:'happy', t:'底にもう1個あったぞ。これ、飾っとくか笑' },
  // きき
  { id:'ev.season.pdec1.x.kiki1', who:'kiki', e:'excited', t:'プレゼントが届いていまつ♪♪ {mon}、どの箱にしまつか？' },
  { id:'ev.season.pdec1.x.great.kiki1', who:'kiki', e:'excited', t:'大当たりでつ！！ {mon}、とっても素敵でつ♪♪' },
  { id:'ev.season.pdec1.x.good.kiki1', who:'kiki', e:'happy', t:'いいものが出ました♪♪ {mon}、うれしそうでつ' },
  { id:'ev.season.pdec1.x.miss.kiki1', who:'kiki', e:'wink', t:'中身は、ちゃんと素敵でつよ♪♪ {mon}、よかったでつね' },
  { id:'ev.season.pdec1.x.keep.kiki1', who:'kiki', e:'happy', t:'箱の底に、もう1つ入っていました♪♪ 思い出に飾りまつ' },
  // ももすけ
  { id:'ev.season.pdec1.x.momosuke1', who:'momosuke', e:'excited', t:'プレゼントきたー！！ {mon}、どれ開けるの？ w' },
  { id:'ev.season.pdec1.x.great.momosuke1', who:'momosuke', e:'excited', t:'大当たり！！ さすが、ももの{mon}だね w' },
  { id:'ev.season.pdec1.x.good.momosuke1', who:'momosuke', e:'happy', t:'いいの出たじゃん！！ {mon}、もっと喜んでいいよ♡' },
  { id:'ev.season.pdec1.x.miss.momosuke1', who:'momosuke', e:'wink', t:'中身はかわいいから合格！！ {mon}、よかったね♡' },
  { id:'ev.season.pdec1.x.keep.momosuke1', who:'momosuke', e:'happy', t:'底にもう1個みっけ！！ ももとの思い出にしてね♡' },
  // ドラ
  { id:'ev.season.pdec1.x.dra1', who:'dra', e:'excited', t:'プレゼントが届いてるぞ。{mon}、どの箱がいい？' },
  { id:'ev.season.pdec1.x.great.dra1', who:'dra', e:'excited', t:'大当たりだな！ {mon}、すごいぞ。えへへ' },
  { id:'ev.season.pdec1.x.good.dra1', who:'dra', e:'happy', t:'いいのが出たな。{mon}、うれしそうだな。えへへ' },
  { id:'ev.season.pdec1.x.miss.dra1', who:'dra', e:'wink', t:'中身はちゃんといい物だからな。{mon}、よかったな' },
  { id:'ev.season.pdec1.x.keep.dra1', who:'dra', e:'happy', t:'底にもう1つ入ってたぞ。おでが飾ってやるからな' },
  // きゅうこ
  { id:'ev.season.pdec1.x.kyuko1', who:'kyuko', e:'excited', t:'プレゼント届いてるよぉ。{mon}、伸ばしたい力で選ぼうねぇ笑' },
  { id:'ev.season.pdec1.x.great.kyuko1', who:'kyuko', e:'excited', t:'大当たり！ タイミング完璧だねぇ。{mon}、すごいよぉw' },
  { id:'ev.season.pdec1.x.good.kyuko1', who:'kyuko', e:'happy', t:'いいの出たねぇ。{mon}、よく似合ってるよぉ笑' },
  { id:'ev.season.pdec1.x.miss.kyuko1', who:'kyuko', e:'wink', t:'中身はちゃんといい物だよぉ。{mon}、よかったねぇ笑' },
  { id:'ev.season.pdec1.x.keep.kyuko1', who:'kyuko', e:'happy', t:'ほい、底にもう1つあったよぉ。記念に飾ろうねぇ笑' },
  // ソラシド(bond の無い行は丁寧語・c = Lv9〜15・d = Lv16〜)
  { id:'ev.season.pdec1.x.sorashido1', who:'sorashido', e:'excited', t:'プレゼントが届いてます！ {mon}、どの箱にしますか？笑' },
  { id:'ev.season.pdec1.x.sorashido1c', who:'sorashido', e:'excited', bond:[9,15], t:'プレゼントが届いてるっす！ {mon}、どの箱にするっすか？笑' },
  { id:'ev.season.pdec1.x.sorashido1d', who:'sorashido', e:'excited', bond:16, t:'プレゼントが届いてるな！ {mon}、どの箱にしましょうか笑' },
  { id:'ev.season.pdec1.x.great.sorashido1', who:'sorashido', e:'excited', t:'うぉぉぉ！ 大当たりです！ {mon}、完璧です・・・！' },
  { id:'ev.season.pdec1.x.great.sorashido1c', who:'sorashido', e:'excited', bond:[9,15], t:'うぉぉぉ！ 大当たりっす！ {mon}、完璧っす・・・！' },
  { id:'ev.season.pdec1.x.great.sorashido1d', who:'sorashido', e:'excited', bond:16, t:'うぉぉぉ！ 大当たりだ！ {mon}、完璧ですね・・・！' },
  { id:'ev.season.pdec1.x.good.sorashido1', who:'sorashido', e:'happy', t:'計算どおり、いい物が出ました笑 {mon}、似合ってます' },
  { id:'ev.season.pdec1.x.good.sorashido1c', who:'sorashido', e:'happy', bond:[9,15], t:'計算どおり、いい物が出たっす笑 {mon}、似合ってるっす' },
  { id:'ev.season.pdec1.x.good.sorashido1d', who:'sorashido', e:'happy', bond:16, t:'計算どおり、いい物が出たな笑 {mon}、似合ってますよ' },
  { id:'ev.season.pdec1.x.miss.sorashido1', who:'sorashido', e:'wink', t:'中身はちゃんといい物です。{mon}、よかったですね笑' },
  { id:'ev.season.pdec1.x.miss.sorashido1c', who:'sorashido', e:'wink', bond:[9,15], t:'中身はちゃんといい物っす。{mon}、よかったっすね笑' },
  { id:'ev.season.pdec1.x.miss.sorashido1d', who:'sorashido', e:'wink', bond:16, t:'中身はちゃんといい物だ。{mon}、よかったですね笑' },
  { id:'ev.season.pdec1.x.keep.sorashido1', who:'sorashido', e:'happy', t:'箱の底に、もう1つありました。記念に飾りましょう笑' },
  { id:'ev.season.pdec1.x.keep.sorashido1c', who:'sorashido', e:'happy', bond:[9,15], t:'箱の底に、もう1つあったっす。記念に飾るっす笑' },
  { id:'ev.season.pdec1.x.keep.sorashido1d', who:'sorashido', e:'happy', bond:16, t:'箱の底に、もう1つあったぞ。記念に飾りましょう笑' },
  // えるびん
  { id:'ev.season.pdec1.x.erubin1', who:'erubin', e:'excited', t:'プレゼントが届いてるね。{mon}、好きな箱を選んでいいよ☺️' },
  { id:'ev.season.pdec1.x.great.erubin1', who:'erubin', e:'excited', t:'大当たりだね。{mon}、日ごろのがんばりのおかげかな☺️' },
  { id:'ev.season.pdec1.x.good.erubin1', who:'erubin', e:'happy', t:'いい物が出たね。{mon}、うれしそうでよかった☺️' },
  { id:'ev.season.pdec1.x.miss.erubin1', who:'erubin', e:'wink', t:'中身はちゃんといい物だよ。{mon}、よかったね' },
  { id:'ev.season.pdec1.x.keep.erubin1', who:'erubin', e:'happy', t:'箱の底に、もう1つ入ってたよ。今日の記念に飾ろうか☺️' },
]);
if (typeof module !== 'undefined' && module.exports) module.exports = { MONSUC_SCRIPT_SEASON_SHOW };
