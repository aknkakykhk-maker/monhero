// モンヒロサクセス 台本: あつ編の「1連のストーリー」(2026-12-04 バトル部 ジン・台帳 r1204-003 追記2/5・r1204-008 追記4)
// みゅあ編(arc-mua.js)と同じ形: 固有イベント4つ・ヒーローズファイナルの3連戦・エンディング3つ・お祝い・特別演出。β3 の印の中で使う(既定は切)。
// あつの4話(scenario.js: 大舞台の下見 → 格上の研究 → 昔の負けの約束 → あの舞台で勝つ)と、面倒見のいい兄貴分・準備で負けない・
// 「あつ流アレンジ」(aid-b3.js)につながるように書いた。あつの行は最後に必ず「笑」か記号か顔文字(assistants.js の speechQuirks)。
//   {rival} … ヒーローズファイナルで選んだ相手のモンスターの名前 / {owner} … その子を育てている人
//   場面の id: scn.atsu.uq.<名前>(固有イベント)/ scn.atsu.summit.r<1〜3>.(pick|win|lose)(r2x = ライバルに会っていない育成)/
//             scn.atsu.end.(bad|good|super)/ scn.atsu.party.(bad1|good1〜3|super1〜3)/ scn.atsu.fx.super(特別演出)
//
// 開発部へ(monhero-success-arc.js の ARC.atsu に足す案。数はみゅあと同じ物差し・決めるのは開発部と窓口):
//   uniq: scn.atsu.uq.morning「朝練の約束」7〜12 / scn.atsu.uq.kohai「後輩たちの先生」14〜21 /
//         scn.atsu.uq.notes「夜の研究ノート」22〜28 / scn.atsu.uq.towel「古いタオル」32〜40(rate 0.35)
//     ch の案: morning a=体力少し−・仲良し+ / b=体力+ ・ kohai a=人気+ / b=主の能力+ ・ notes a=かしこさ+ / b=ストレス− ・ towel a=仲良し+ / b=主の能力+
//   summit: ['pop', 'rival', 'champ'](みゅあと同じ並び) / title: 'あつの自慢のチーム'
const MONSUC_SCRIPT_ARC_ATSU = Object.freeze([
  // ═══════════ 固有イベント ═══════════
  // A 朝練の約束(ジュニア期)
  { id:'scn.atsu.uq.morning.narr1', who:'narr', t:'まだ空が白いうち。窓の外を、あつが軽い足どりで走っていく。' },
  { id:'scn.atsu.uq.morning.atsu1', who:'atsu', e:'happy', t:'お、起きてた？ 毎朝これだけは欠かさないんだよ笑' },
  { id:'scn.atsu.uq.morning.atsu2', who:'atsu', e:'wink', t:'{mon}も来る？ 眠いなら、無理しなくていいけど笑' },
  { id:'scn.atsu.uq.morning.choice.a', who:'choice', c:'a', t:'いっしょに走る' },
  { id:'scn.atsu.uq.morning.choice.b', who:'choice', c:'b', t:'今日はゆっくり寝かせる' },
  { id:'scn.atsu.uq.morning.a.narr1', who:'narr', c:'a', t:'朝もやの中を、あつと{mon}が並んで走る。坂の上で、ちょうど日がのぼった。' },
  { id:'scn.atsu.uq.morning.a.atsu1', who:'atsu', e:'excited', c:'a', t:'いいペースじゃん！ こういう朝の積み重ねが、あとで効いてくるんだよ笑' },
  { id:'scn.atsu.uq.morning.b.narr1', who:'narr', c:'b', t:'{mon}は丸くなったまま、すうすうと寝息を立てている。' },
  { id:'scn.atsu.uq.morning.b.atsu1', who:'atsu', e:'normal', c:'b', t:'寝るのも仕事のうち。起きたらしっかり動いてもらうからな笑' },

  // B 後輩たちの先生(ジュニア後半〜ミドル前半)
  { id:'scn.atsu.uq.kohai.narr1', who:'narr', t:'トレーニング場に、町の小さなモンスターたちが集まってきた。みんな、あつのまわりをぐるぐる回っている。' },
  { id:'scn.atsu.uq.kohai.atsu1', who:'atsu', e:'troubled', t:'こいつら、前に一回遊んでやったら毎日来るようになってさ…笑' },
  { id:'scn.atsu.uq.kohai.atsu2', who:'atsu', e:'happy', t:'せっかくだし、{mon}も相手してやってくれない？ 先輩らしいとこ、見せてやってよ笑' },
  { id:'scn.atsu.uq.kohai.choice.a', who:'choice', c:'a', t:'みんなで鬼ごっこをする' },
  { id:'scn.atsu.uq.kohai.choice.b', who:'choice', c:'b', t:'{mon}がお手本の技を見せる' },
  { id:'scn.atsu.uq.kohai.a.narr1', who:'narr', c:'a', t:'追いかけて、追いかけられて。トレーニング場が笑い声でいっぱいになった。' },
  { id:'scn.atsu.uq.kohai.a.atsu1', who:'atsu', e:'excited', c:'a', t:'{mon}、すっかり人気者じゃん！ 町じゅうに名前広まるぞ、これ笑' },
  { id:'scn.atsu.uq.kohai.b.narr1', who:'narr', c:'b', t:'{mon}の一撃に、小さなモンスターたちが目をまるくして拍手した。' },
  { id:'scn.atsu.uq.kohai.b.atsu1', who:'atsu', e:'wink', c:'b', t:'見られてると気合い入るだろ？ 教えるのって、自分がいちばん伸びるんだよ笑' },

  // C 夜の研究ノート(ミドル期)
  { id:'scn.atsu.uq.notes.narr1', who:'narr', t:'夜おそく。あつの部屋だけ、まだ明かりがついている。机には試合の記録と、びっしり書きこまれたノート。' },
  { id:'scn.atsu.uq.notes.atsu1', who:'atsu', e:'normal', t:'お、{name}。次の相手の試合、もう一周だけ見ときたくてさ笑' },
  { id:'scn.atsu.uq.notes.atsu2', who:'atsu', e:'troubled', t:'…正直、目がしょぼしょぼしてきた。手伝ってくれたら助かるけど、どうする？' },
  { id:'scn.atsu.uq.notes.choice.a', who:'choice', c:'a', t:'いっしょに試合を見る' },
  { id:'scn.atsu.uq.notes.choice.b', who:'choice', c:'b', t:'あたたかい飲み物を持っていく' },
  { id:'scn.atsu.uq.notes.a.narr1', who:'narr', c:'a', t:'ふたりで画面を止めては、ノートに矢印を書きこんでいく。{mon}も横で、じっと見ていた。' },
  { id:'scn.atsu.uq.notes.a.atsu1', who:'atsu', e:'excited', c:'a', t:'ほら、ここでいつも半歩下がる。{mon}も分かってきたな？ 頭も鍛えとかないと笑' },
  { id:'scn.atsu.uq.notes.b.narr1', who:'narr', c:'b', t:'湯気の立つカップを受け取って、あつはやっとペンを置いた。' },
  { id:'scn.atsu.uq.notes.b.atsu1', who:'atsu', e:'happy', c:'b', t:'…ありがとな。根つめすぎると、俺がバテるわ笑 今日はここまで！' },

  // D 古いタオル(プロ期)
  { id:'scn.atsu.uq.towel.narr1', who:'narr', t:'荷物の整理をしていたら、あつのかばんの底から、すり切れたタオルが出てきた。大会の名前が、うすく刺しゅうしてある。' },
  { id:'scn.atsu.uq.towel.atsu1', who:'atsu', e:'surprise', t:'うわ、まだ入ってたんだ、それ…笑' },
  { id:'scn.atsu.uq.towel.atsu2', who:'atsu', e:'normal', t:'昔負けた大会で、もらったやつ。捨てられなくてさ。…ちょっと恥ずかしいな笑' },
  { id:'scn.atsu.uq.towel.choice.a', who:'choice', c:'a', t:'そのときの話を聞く' },
  { id:'scn.atsu.uq.towel.choice.b', who:'choice', c:'b', t:'「今度は、勝って持ち帰ろう」' },
  { id:'scn.atsu.uq.towel.a.narr1', who:'narr', c:'a', t:'あつはタオルをたたみ直しながら、ぽつぽつと話しはじめた。ふだんより、ずっとゆっくりした声で。' },
  { id:'scn.atsu.uq.towel.a.atsu1', who:'atsu', e:'happy', c:'a', t:'…こんな話、{name}にしかしてないからな。聞いてくれてありがと笑' },
  { id:'scn.atsu.uq.towel.b.narr1', who:'narr', c:'b', t:'あつは一瞬だまって、それから{mon}の頭をくしゃっとなでた。' },
  { id:'scn.atsu.uq.towel.b.atsu1', who:'atsu', e:'excited', c:'b', t:'…上等じゃん。{mon}、聞いたな？ 練習、もう一本いくぞ笑' },

  // ═══════════ ヒーローズファイナルの3連戦(あつが相手を選ぶ) ═══════════
  // 1回戦: 人気がいちばん高い常連
  { id:'scn.atsu.summit.r1.pick.narr1', who:'narr', t:'ヒーローズファイナルの朝。組み合わせ表の前で、あつがノートをめくっている。' },
  { id:'scn.atsu.summit.r1.pick.atsu1', who:'atsu', e:'normal', t:'1回戦は{rival}。人気いちばん、客席はほぼ向こうの応援だな笑' },
  { id:'scn.atsu.summit.r1.pick.atsu2', who:'atsu', e:'wink', t:'でも試合の映像は全部見てきた。人気で勝負は決まんないって、教えてやろ！' },
  { id:'scn.atsu.summit.r1.win.atsu1', who:'atsu', e:'excited', t:'勝った！ 作戦どおりじゃん、{mon}！ 客席、ちょっとこっちに寄ってきたな笑' },
  { id:'scn.atsu.summit.r1.win.atsu2', who:'atsu', e:'normal', t:'次はたぶん、{name}も思ってるやつが上がってくる。気ぃ抜くなよ…！' },
  { id:'scn.atsu.summit.r1.lose.atsu1', who:'atsu', e:'troubled', t:'…負けたか。でも差はほとんど無かった。{mon}、胸張って帰ろ笑' },
  // 準決勝: この育成のライバル
  { id:'scn.atsu.summit.r2.pick.narr1', who:'narr', t:'準決勝の組み合わせが貼り出された。あつがノートを閉じて、小さく笑った。' },
  { id:'scn.atsu.summit.r2.pick.atsu1', who:'atsu', e:'normal', t:'準決勝は{rival}。…やっぱ来たな。ここまで何回もぶつかってきた相手だ笑' },
  { id:'scn.atsu.summit.r2.pick.atsu2', who:'atsu', e:'excited', t:'向こうも{mon}のこと研究してきてるはず。だったら、準備の差で上いくぞ！' },
  { id:'scn.atsu.summit.r2.win.atsu1', who:'atsu', e:'excited', t:'勝った…！ {rival}に勝ったぞ、{mon}！ 今日のは完璧だった！' },
  { id:'scn.atsu.summit.r2.win.atsu2', who:'atsu', e:'happy', t:'{rival}、強かったな。いいライバルがいたから、ここまで鍛えられたんだよ笑' },
  { id:'scn.atsu.summit.r2.lose.atsu1', who:'atsu', e:'troubled', t:'…{rival}、やっぱ強えわ。でも{mon}、一歩も引かなかった。それで十分だよ笑' },
  // 準決勝: ライバルに会っていない育成。強い常連が相手(会っていない子を前提に話さない)
  { id:'scn.atsu.summit.r2x.pick.narr1', who:'narr', t:'準決勝の組み合わせが貼り出された。勝ち上がってきた名前を見て、あつがノートに丸をつけた。' },
  { id:'scn.atsu.summit.r2x.pick.atsu1', who:'atsu', e:'normal', t:'準決勝は{rival}。ここまで負けなしの、いちばん強い常連だな笑' },
  { id:'scn.atsu.summit.r2x.pick.atsu2', who:'atsu', e:'excited', t:'格上上等。こういう相手に勝つために、ずっと準備してきたんだろ？' },
  { id:'scn.atsu.summit.r2x.win.atsu1', who:'atsu', e:'excited', t:'勝った…！ {rival}に勝ったぞ、{mon}！ 今日のは完璧だった！' },
  { id:'scn.atsu.summit.r2x.win.atsu2', who:'atsu', e:'normal', t:'次は決勝。いちばん奥で、王者が待ってる…！' },
  { id:'scn.atsu.summit.r2x.lose.atsu1', who:'atsu', e:'troubled', t:'…強かったな、{rival}。でも{mon}の動き、今までで一番よかったよ笑' },
  // 決勝: 王者
  { id:'scn.atsu.summit.r3.pick.narr1', who:'narr', t:'決勝の舞台。いちばん奥で、王者の{rival}が静かに待っている。' },
  { id:'scn.atsu.summit.r3.pick.atsu1', who:'atsu', e:'normal', t:'…作戦、いろいろ考えてきたけどさ。ここまで来たら、もう言うことないわ笑' },
  { id:'scn.atsu.summit.r3.pick.atsu2', who:'atsu', e:'excited', t:'{mon}、積んできたもの全部出してこい。かかってこいって顔でな！' },
  { id:'scn.atsu.summit.r3.win.atsu1', who:'atsu', e:'excited', t:'…勝った。勝ったぁ！！ {mon}、ヒーローズファイナル優勝だぞ！！' },
  { id:'scn.atsu.summit.r3.lose.atsu1', who:'atsu', e:'troubled', t:'…あと一歩だった。でもな、ここまで来たのは本物の強さだよ笑' },

  // ═══════════ エンディング ═══════════
  // バッド: ヒーローズファイナルで負けて終わる
  { id:'scn.atsu.end.bad.narr1', who:'narr', t:'夕暮れの帰り道。あつは、すり切れたノートを小わきに抱えて歩いている。' },
  { id:'scn.atsu.end.bad.atsu1', who:'atsu', e:'troubled', t:'…くやしいな。優勝、見せてやりたかったわ笑' },
  { id:'scn.atsu.end.bad.narr2', who:'narr', t:'{mon}が、あつの横にぴたりと並んだ。歩幅をそろえるように。' },
  { id:'scn.atsu.end.bad.atsu2', who:'atsu', e:'happy', t:'…そうだな。負けた日のことも、ちゃんと次の準備になる。帰って、うまいもん食お笑' },
  // グッド: 決勝に勝つ
  { id:'scn.atsu.end.good.narr1', who:'narr', t:'表彰台のいちばん上。紙吹雪の中で、{mon}がトロフィーを掲げた。' },
  { id:'scn.atsu.end.good.atsu1', who:'atsu', e:'excited', t:'{mon}、優勝！！ な、言ったろ？ 準備は裏切らないって笑' },
  { id:'scn.atsu.end.good.narr2', who:'narr', t:'客席のあつに向かって、{mon}がこぶしを突き上げた。' },
  { id:'scn.atsu.end.good.atsu2', who:'atsu', e:'happy', t:'…まじで、最高のチームだわ。{name}、今日は全力で祝うぞ笑' },
  // 超グッド: 決勝に勝つ・親密度が最大・連続イベントを完走
  { id:'scn.atsu.end.super.narr1', who:'narr', t:'表彰台のいちばん上。客席には、あの日の小さなモンスターたちも並んで、大きく手をふっている。' },
  { id:'scn.atsu.end.super.atsu1', who:'atsu', e:'crying', t:'誰もいない会場を下見したあの日から…ほんとに、ここまで来たんだな…' },
  { id:'scn.atsu.end.super.narr2', who:'narr', t:'あつが、かばんの古いタオルをぎゅっとにぎりしめた。' },
  { id:'scn.atsu.end.super.atsu2', who:'atsu', e:'excited', t:'{name}、{mon}。あの日の続き、最高の形で見せてもらったよ。おまえらは俺の自慢だ！' },

  // ═══════════ お祝い ═══════════
  { id:'scn.atsu.party.bad1.narr1', who:'narr', t:'おつかれさま会。あつが、山もりの焼きそばを作ってくれた。' },
  { id:'scn.atsu.party.bad1.atsu1', who:'atsu', e:'happy', t:'今日までおつかれ！ {mon}、食って寝たら、また一緒に走ろうな笑' },
  { id:'scn.atsu.party.good1.narr1', who:'narr', t:'祝勝会。トレーニング場に、町の人たちがごちそうを持ち寄ってくれた。' },
  { id:'scn.atsu.party.good1.atsu1', who:'atsu', e:'excited', t:'かんぱーい！ 主役は{mon}な。いちばんでかい肉、持ってけ笑' },
  { id:'scn.atsu.party.good2.narr1', who:'narr', t:'次の日の朝。トレーニング場に、小さなモンスターたちが行列を作っていた。' },
  { id:'scn.atsu.party.good2.atsu1', who:'atsu', e:'wink', t:'みんな{mon}に弟子入りしたいってさ笑 先生、どうする？' },
  { id:'scn.atsu.party.good3.narr1', who:'narr', t:'夜、{name}の机に、あつのノートの最後のページが置いてあった。' },
  { id:'scn.atsu.party.good3.atsu1', who:'atsu', e:'happy', t:'「作戦も準備もやりきった。あとは{mon}の強さだった。ありがとな」…読むなよ、恥ずいから笑' },
  { id:'scn.atsu.party.super1.narr1', who:'narr', t:'町の広場で、優勝のお祝いが開かれた。商店街には「おめでとう {mon}」の旗がずらり。' },
  { id:'scn.atsu.party.super1.atsu1', who:'atsu', e:'excited', t:'どこ見ても{mon}じゃん笑 ちょっと、俺まで照れてきたんだけど！' },
  { id:'scn.atsu.party.super2.narr1', who:'narr', t:'ヒーロー新聞の取材。「勝てたひみつは？」と聞かれて、あつがマイクを{mon}に向けた。' },
  { id:'scn.atsu.party.super2.atsu1', who:'atsu', e:'wink', t:'俺はメニュー組んだだけ。走ったのも勝ったのも、{mon}だよ笑' },
  { id:'scn.atsu.party.super3.narr1', who:'narr', t:'夕方。あの大会の会場の、誰もいない客席に、3人で並んで座った。' },
  { id:'scn.atsu.party.super3.atsu1', who:'atsu', e:'happy', t:'最初に来たときは、ここ見上げるだけだったよな。…次はどこ行く？笑' },

  // ═══════════ 特別演出(超グッド = 親密度が最大) ═══════════
  { id:'scn.atsu.fx.super.narr1', who:'narr', t:'あつが古いタオルを広げて、{mon}の首にそっとかけた。' },
  { id:'scn.atsu.fx.super.atsu1', who:'atsu', e:'normal', t:'これ、もう俺のじゃないわ。勝ったやつが持ってるもんだろ？笑' },
  { id:'scn.atsu.fx.super.atsu2', who:'atsu', e:'crying', t:'…ありがとな、{name}、{mon}。俺のパーティは、世界一だよ( *˘ω˘*)ノ' },
]);

if (typeof module !== 'undefined' && module.exports) module.exports = { MONSUC_SCRIPT_ARC_ATSU };
