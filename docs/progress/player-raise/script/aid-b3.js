// モンヒロサクセス 台本: β3 助手別の仕組み(2026-12-04 バトル部 ジン・台帳 r1204-003 追記5・r1204-008 追記3/4)
// 設計: docs/progress/monsuc-aid-identity-2026-12-04/README.md(§1・§8・§10・§18・§19)。β3 の印の中で使う(既定は切)。
// みゅあ「キラキラ声援」/ あつ「あつ流アレンジ」/ きき「一撃入魂」。形は README.md。みゅあの行は Lv1・2 版(b・bond:[1,2])つき。
//
// 場面 id と出し方(開発部の差し替えの口はこの id で引く。say = くじで1本 / event = 場面の行を順に全部)
//  みゅあ(エール → ✨ キラキラ声援)
//   turn.aid.mua.intro        event  仕組みの紹介(1話のあと・初回だけ)
//   turn.aid.mua.gain         say    エールがたまった(遊ぶ・休む・褒める・大会で勝つ)
//   turn.aid.mua.nogain       say    ストレスが高くてたまらなかった
//   turn.aid.mua.cheer        say    声援の一言(カットインの大きな吹き出し。文字「いっけぇー!」は画面側)
//   turn.aid.mua.first        say    その育成ではじめての声援で1行増える紹介
//   turn.aid.mua.fx.voice     say    演出の一言: 3話の前(声だけ・手でメガホン)
//   turn.aid.mua.fx.breath    say    演出の一言: 3話 a(深呼吸)のあと
//   turn.aid.mua.fx.omamori   say    演出の一言: 3話 b(お守り)のあと
//   turn.aid.mua.fx.uchiwa    say    演出の一言: 固有イベント「応援うちわ作り」のあと
//  あつ(🔀 あつ流アレンジ・最大3回・いつでも使える。号令はふだん無し・3話 a の「約束の1枚」だけで1人呼べる = 追記4)
//   場面 id は 56-monsuc-atsuarr.jsx が引く scn.atsu.arr.*(資料 monsuc-aid-identity-2026-12-04 §20-4)
//   turn.aid.atsu.intro       event  仕組みの紹介(1話のあと・初回だけ)
//   scn.atsu.arr.intro        say    札をはじめて開いたとき / .pick 2回目から / .last 最後の1回 / .call 約束の1枚 / .cap 上限の能力を選んだとき
//   scn.atsu.arr.cut.s|m|l    say    カットイン(札の人数 3人まで / 4人 / 5人以上)/ .cut.call 約束の1枚で呼んだとき
//   scn.atsu.arr.ep2.a|b・ep3.a|b  say  お話の結果の一言(選び方ごと)
//   scn.atsu.arr.end4         event  4話のいい結末の追加(アレンジを3回とも使って入ったとき)
//  きき(🔥 一撃入魂・体力が上限の7割以上)
//   turn.aid.kiki.intro       event  仕組みの紹介(1話のあと・初回だけ)
//   turn.aid.kiki.pick        say    札で一撃入魂を選んだとき
//   turn.aid.kiki.cut         say    カットイン(画面が暗く止まる → 衝撃の線)。文字「一撃だけ、でつ」は画面側
//   turn.aid.kiki.lowhp       say    体力が7割に足りなくて選べないとき
//   turn.aid.kiki.rest        say    一撃のあと、休むをすすめる(体力が7割を切ったターンのはじめなど)
//  お話の結果(みゅあ・きき): ax3.<助手>.ep2.a|b・ep3.a|b(say)/ ax3.<助手>.end4(say・4話のいい結末の追加)
//
// 結果の数字(×1.5・×2.4 など)は台本に書かない(画面が出す)。助手は数字を言わない(PLAN §6)。
const MONSUC_SCRIPT_AID_B3 = Object.freeze([
  // ═══════════ みゅあ「キラキラ声援」 ═══════════
  // 紹介(1話のあと・初回だけ)
  { id:'turn.aid.mua.intro.mua1', who:'mua', e:'excited', t:'ねぇ{name}、いいこと思いついた！ {mon}と遊んだり休んだりしたぶん、あたしの「エール」がたまってくの✨' },
  { id:'turn.aid.mua.intro.mua1b', who:'mua', e:'excited', bond:[1,2], t:'{name}、いいことを思いつきました！ {mon}と遊んだり休んだりしたぶん、あたしの「エール」がたまっていくんです✨' },
  { id:'turn.aid.mua.intro.mua2', who:'mua', e:'wink', t:'たまったら、ここぞってトレーニングで「キラキラ声援」！ あたしが全力で叫ぶから、{mon}もぜったい伸びるって' },
  { id:'turn.aid.mua.intro.mua2b', who:'mua', e:'wink', bond:[1,2], t:'たまったら、ここぞというトレーニングで「キラキラ声援」です！ あたしが全力で応援するので、{mon}もきっと伸びますよ' },
  { id:'turn.aid.mua.intro.mua3', who:'mua', e:'troubled', t:'あ、でも{mon}がピリピリしてると声出ないかも。ムリさせすぎないでねｗ' },
  { id:'turn.aid.mua.intro.mua3b', who:'mua', e:'troubled', bond:[1,2], t:'でも、{mon}がピリピリしていると、うまく声が出ないかもしれません。無理はさせないでくださいね' },
  // エールがたまった
  { id:'turn.aid.mua.gain.mua1', who:'mua', e:'happy', t:'エールちゃーじ完了♪ 次の声援、もっと大きい声出せそう！' },
  { id:'turn.aid.mua.gain.mua1b', who:'mua', e:'happy', bond:[1,2], t:'エールがたまりました♪ 次の声援は、もっと大きな声が出せそうです！' },
  { id:'turn.aid.mua.gain.mua2', who:'mua', e:'wink', t:'{mon}の笑顔見てたら、エールあふれてきたんだけどｗ' },
  { id:'turn.aid.mua.gain.mua2b', who:'mua', e:'wink', bond:[1,2], t:'{mon}の笑顔を見ていたら、エールがあふれてきました' },
  { id:'turn.aid.mua.gain.mua3', who:'mua', e:'excited', t:'よし、のど温まってきた！ いつでも叫べるからね、{name}' },
  { id:'turn.aid.mua.gain.mua3b', who:'mua', e:'excited', bond:[1,2], t:'のどが温まってきました！ いつでも応援できますよ、{name}' },
  // ストレスが高くてたまらない
  { id:'turn.aid.mua.nogain.mua1', who:'mua', e:'troubled', t:'…{mon}、ちょっとピリピリしてる。いまは声かけても届かない気がする' },
  { id:'turn.aid.mua.nogain.mua1b', who:'mua', e:'troubled', bond:[1,2], t:'…{mon}、少しピリピリしています。いまは声をかけても届かない気がします' },
  { id:'turn.aid.mua.nogain.mua2', who:'mua', e:'troubled', t:'エール、今日はたまんないや。一回遊んで、気持ちリセットしよ？' },
  { id:'turn.aid.mua.nogain.mua2b', who:'mua', e:'troubled', bond:[1,2], t:'今日はエールがたまりませんでした。一度遊んで、気持ちを切りかえませんか？' },
  // 声援の一言(カットインの吹き出し)
  { id:'turn.aid.mua.cheer.mua1', who:'mua', e:'excited', t:'{mon}ーっ！ いけるいける、まぢでいける！！' },
  { id:'turn.aid.mua.cheer.mua1b', who:'mua', e:'excited', bond:[1,2], t:'{mon}、いけますよ！ ぜったいいけます！！' },
  { id:'turn.aid.mua.cheer.mua2', who:'mua', e:'excited', t:'あたしの声、ぜんぶもってけー！ {mon}、ファイトー！✨' },
  { id:'turn.aid.mua.cheer.mua2b', who:'mua', e:'excited', bond:[1,2], t:'あたしの声、ぜんぶ届けます！ {mon}、ファイトです！✨' },
  { id:'turn.aid.mua.cheer.mua3', who:'mua', e:'happy', t:'見てるよ、{mon}！ いちばん近くで見てるからね！' },
  { id:'turn.aid.mua.cheer.mua3b', who:'mua', e:'happy', bond:[1,2], t:'見ていますよ、{mon}！ いちばん近くで見ていますからね！' },
  { id:'turn.aid.mua.cheer.mua4', who:'mua', e:'wink', t:'せーのっ、{mon}世界一ー！ 今日いちばんの顔見せてｗ' },
  { id:'turn.aid.mua.cheer.mua4b', who:'mua', e:'wink', bond:[1,2], t:'せーのっ、{mon}世界一ー！ 今日いちばんの顔を見せてください！' },
  { id:'turn.aid.mua.cheer.mua5', who:'mua', e:'excited', t:'とどけーっ！ {mon}ならできるって、あたし知ってるもん💖' },
  { id:'turn.aid.mua.cheer.mua5b', who:'mua', e:'excited', bond:[1,2], t:'とどけーっ！ {mon}ならできるって、あたしは知っていますから💖' },
  // その育成ではじめての声援
  { id:'turn.aid.mua.first.mua1', who:'mua', e:'excited', t:'はじめてのキラキラ声援、いっくよー！ {name}も心の中でいっしょに叫んでね！' },
  { id:'turn.aid.mua.first.mua1b', who:'mua', e:'excited', bond:[1,2], t:'はじめてのキラキラ声援、いきます！ {name}も心の中でいっしょに応援してくださいね！' },
  // 演出の一言(話の段ごと)
  { id:'turn.aid.mua.fx.voice.mua1', who:'mua', e:'excited', t:'メガホンなくても平気！ 両手を口にあてれば、あたしの声は届くんだから♪' },
  { id:'turn.aid.mua.fx.voice.mua1b', who:'mua', e:'excited', bond:[1,2], t:'メガホンがなくても平気です！ 両手を口にあてれば、あたしの声は届きますから♪' },
  { id:'turn.aid.mua.fx.breath.mua1', who:'mua', e:'happy', t:'すー…はー…。よし、落ち着いた。いっちばんきれいな声、出すね' },
  { id:'turn.aid.mua.fx.breath.mua1b', who:'mua', e:'happy', bond:[1,2], t:'すー…はー…。はい、落ち着きました。いちばんきれいな声を出しますね' },
  { id:'turn.aid.mua.fx.omamori.mua1', who:'mua', e:'wink', t:'お守り、光ってる…！ {mon}もあたしも、ひとりぢゃないってことだね' },
  { id:'turn.aid.mua.fx.omamori.mua1b', who:'mua', e:'wink', bond:[1,2], t:'お守りが光っています…！ {mon}もあたしも、ひとりではないってことですね' },
  { id:'turn.aid.mua.fx.uchiwa.mua1', who:'mua', e:'excited', t:'うちわ、ばっさばさ振っちゃう！ 「{mon} 世界一」、ちゃんと見えてるー？ｗ' },
  { id:'turn.aid.mua.fx.uchiwa.mua1b', who:'mua', e:'excited', bond:[1,2], t:'うちわを思いきり振りますね！ 「{mon} 世界一」、ちゃんと見えていますか？' },

  // ═══════════ あつ「あつ流アレンジ」 ═══════════
  // 紹介(1話のあと・初回だけ。event)
  { id:'turn.aid.atsu.intro.narr1', who:'narr', t:'下見の帰り道。あつがトレーニングのメニュー表を広げて、赤ペンで何かを書きこんでいる。' },
  { id:'turn.aid.atsu.intro.atsu1', who:'atsu', e:'normal', t:'ふだんのメニューは、トレーニングごとに上がる能力が決まってるだろ？ そこ、俺が組み替えてやるよ笑' },
  { id:'turn.aid.atsu.intro.atsu2', who:'atsu', e:'wink', t:'上がるとこを、{name}の好きなとこにできる。「あつ流アレンジ」な！' },
  { id:'turn.aid.atsu.intro.atsu3', who:'atsu', e:'happy', t:'ただし回数は決まってる。仲間がたくさん集まった日に使うのがおすすめだよ笑' },
  // 札をはじめて開いたとき
  { id:'scn.atsu.arr.intro.atsu1', who:'atsu', e:'happy', t:'メニュー表、{name}の好きに組み替えていいぞ。人が多い日ほど、組み替えがいがあるからな笑' },
  { id:'scn.atsu.arr.intro.atsu2', who:'atsu', e:'wink', t:'さ、どこを伸ばす？ 赤ペンはもう持ってるぞ笑' },
  // 2回目からの札
  { id:'scn.atsu.arr.pick.atsu1', who:'atsu', e:'normal', t:'今日はどこ伸ばす？ 先に押したとこほど、しっかり伸ばしてやるよ笑' },
  { id:'scn.atsu.arr.pick.atsu2', who:'atsu', e:'happy', t:'得意を伸ばすか、穴を埋めるか。{name}の作戦に乗るよ笑' },
  { id:'scn.atsu.arr.pick.atsu3', who:'atsu', e:'wink', t:'{mon}の次の一手、いっしょに組もうぜ笑' },
  // 最後の1回の札
  { id:'scn.atsu.arr.last.atsu1', who:'atsu', e:'normal', t:'これがラストの組み替えな。いちばん効くとこに入れてこ笑' },
  { id:'scn.atsu.arr.last.atsu2', who:'atsu', e:'happy', t:'最後の1回か…。ここは{name}の勘を信じるわ笑' },
  // 約束の1枚の札(3話で約束を選んだ育成の最後の1回)
  { id:'scn.atsu.arr.call.atsu1', who:'atsu', e:'normal', t:'これは約束の1枚。来てないやつも1人、呼んでくるからな！' },
  { id:'scn.atsu.arr.call.atsu2', who:'atsu', e:'excited', t:'約束、覚えてるぞ。今日だけは総力戦な笑' },
  // 上限の能力を選んだとき
  { id:'scn.atsu.arr.cap.atsu1', who:'atsu', e:'wink', t:'そっちはもう仕上がってる。まだ伸びるとこに回しとこ笑' },
  { id:'scn.atsu.arr.cap.atsu2', who:'atsu', e:'happy', t:'そこはこれ以上入らないって。むだにしないのが準備ってやつだよ笑' },
  // カットイン(札の人数 3人まで)
  { id:'scn.atsu.arr.cut.s.atsu1', who:'atsu', e:'excited', t:'よし、今日はこっち伸ばすぞ。メニューは俺が組み直した笑' },
  { id:'scn.atsu.arr.cut.s.atsu2', who:'atsu', e:'normal', t:'人数は少なくても、狙いがはっきりしてりゃ十分だろ笑' },
  { id:'scn.atsu.arr.cut.s.atsu3', who:'atsu', e:'happy', t:'{mon}、今日は狙いがはっきりしてる。迷わずいけよ笑' },
  // カットイン(4人)
  { id:'scn.atsu.arr.cut.m.atsu1', who:'atsu', e:'wink', t:'いい人数そろってんな。いつもの場所で、いつもと違うとこ鍛えるぞ笑' },
  { id:'scn.atsu.arr.cut.m.atsu2', who:'atsu', e:'excited', t:'これだけいりゃ回せる。あつ流、見せてやるよ笑' },
  // カットイン(5人以上)
  { id:'scn.atsu.arr.cut.l.atsu1', who:'atsu', e:'excited', t:'全員そろってんじゃん！ この1回、ぜんぶ狙いどおりに回すぞ笑' },
  { id:'scn.atsu.arr.cut.l.atsu2', who:'atsu', e:'excited', t:'パーティ全員集合…！ いちばんおいしいとこで使うの、分かってるな、{name}笑' },
  // カットイン(約束の1枚で呼んだとき)
  { id:'scn.atsu.arr.cut.call.atsu1', who:'atsu', e:'excited', t:'約束の1枚だ。…おーい、こっち来い！ 今日は全員で行くぞ！' },
  { id:'scn.atsu.arr.cut.call.atsu2', who:'atsu', e:'excited', t:'来てないやつも連れてきた。あの舞台の前の、総仕上げだ！' },
  // お話の結果の一言(2話・3話。選び方ごと)
  { id:'scn.atsu.arr.ep2.a.atsu1', who:'atsu', e:'happy', t:'作戦どおりに組むなら、メニュー表は俺の得意分野だ。アレンジもきっちり決めてこうぜ笑' },
  { id:'scn.atsu.arr.ep2.b.atsu1', who:'atsu', e:'wink', t:'{mon}の得意で押すなら、アレンジもそこに寄せる。とことん尖らせてこ笑' },
  { id:'scn.atsu.arr.ep3.a.atsu1', who:'atsu', e:'normal', t:'最後のアレンジは、約束の1枚にとっとく。そのときは、来てないやつも呼んでくるからな！' },
  { id:'scn.atsu.arr.ep3.b.atsu1', who:'atsu', e:'happy', t:'自分たちのペースで、な。アレンジも、ここぞってときに使えば十分だよ笑' },
  // 4話のいい結末の追加(アレンジを3回とも使って4話に入ったとき。event)
  { id:'scn.atsu.arr.end4.narr1', who:'narr', t:'客席の最前列に、見覚えのある顔がそろっていた。メニュー表を組み替えるたびに、いっしょに汗を流した仲間たちだ。' },
  { id:'scn.atsu.arr.end4.atsu1', who:'atsu', e:'excited', t:'あいつら、ぜんぶ見てたんだな…。{mon}、おまえの背中、ちゃんと届いてたぞ笑' },

  // ═══════════ きき「一撃入魂」 ═══════════
  // 紹介(1話のあと・初回だけ)
  { id:'turn.aid.kiki.intro.narr1', who:'narr', t:'岩場からの帰り道。ききは、ひびの入った岩を何度もふり返っていた。' },
  { id:'turn.aid.kiki.intro.kiki1', who:'kiki', e:'normal', t:'{name}。さっきの一撃、トレーニングでもやってみましょう' },
  { id:'turn.aid.kiki.intro.kiki2', who:'kiki', e:'excited', t:'体力がたっぷりある日だけ、1回のトレーニングに全部のせまつ。名づけて「一撃入魂」でつ ( ˘ω˘)9グッ!' },
  { id:'turn.aid.kiki.intro.kiki3', who:'kiki', e:'happy', t:'そのぶん、すごく疲れまつ。休んで、のせて、また休む。それが私たちのやり方でつ♪♪' },
  // 札で選んだとき
  { id:'turn.aid.kiki.pick.kiki1', who:'kiki', e:'normal', t:'体力、じゅうぶんでつ。……のせましょうか' },
  { id:'turn.aid.kiki.pick.kiki2', who:'kiki', e:'excited', t:'今日は打ちこむ日でつね。考えるのは、あとにしましょう' },
  { id:'turn.aid.kiki.pick.kiki3', who:'kiki', e:'happy', t:'いい目をしてまつ、{mon}。全部、この1回に' },
  // カットイン
  { id:'turn.aid.kiki.cut.kiki1', who:'kiki', e:'normal', t:'……一撃だけ、でつ' },
  { id:'turn.aid.kiki.cut.kiki2', who:'kiki', e:'excited', t:'えんりょはいりません。全部のせまつ' },
  { id:'turn.aid.kiki.cut.kiki3', who:'kiki', e:'normal', t:'倒される前に、倒す。……いきまつ' },
  // 体力が足りない
  { id:'turn.aid.kiki.lowhp.kiki1', who:'kiki', e:'troubled', t:'あれま……体力が足りません。のせる前に、まず休みましょう' },
  { id:'turn.aid.kiki.lowhp.kiki2', who:'kiki', e:'normal', t:'いまの{mon}では、一撃が軽くなりまつ。ためてから、でつ' },
  { id:'turn.aid.kiki.lowhp.kiki3', who:'kiki', e:'troubled', t:'そなのか……打ちたいのは分かりまつ。でも、今日はがまんでつ' },
  // 一撃のあと休むをすすめる
  { id:'turn.aid.kiki.rest.kiki1', who:'kiki', e:'happy', t:'おつかれさまでつ。全部のせたあとは、しっかり休むのも特訓でつ (´ー`*)ウンウン' },
  { id:'turn.aid.kiki.rest.kiki2', who:'kiki', e:'normal', t:'次の一撃のために、今日は休みましょう。火力は、ためるものでつ' },
  // ═══════════ お話の結果の一言(2話・3話。選び方ごと)と4話のいい結末の追加 ═══════════
  // 場面 id は 56-monsuc-aidx.jsx の MsxAxStory が引く ax3.<助手>.ep<話>.<a|b> / ax3.<助手>.end4(say)
  //  みゅあ 2話 a 今日は休もう / b もう1本   3話 a 深呼吸 / b お守り   4話 エールをためて入ったいい結末(声が届いた)
  { id:'ax3.mua.ep2.a.mua1', who:'mua', e:'happy', t:'休むのも作戦！ のんびりしてる{mon}見てると、エールじわじわたまるんだよねｗ' },
  { id:'ax3.mua.ep2.a.mua1b', who:'mua', e:'happy', bond:[1,2], t:'休むのも作戦です！ のんびりしている{mon}を見ていると、エールがじわじわたまります' },
  { id:'ax3.mua.ep2.b.mua1', who:'mua', e:'excited', t:'張り切る{mon}見てたら、エール一気にあふれちゃった！ …ちょっとだけ、のど休ませるねｗ' },
  { id:'ax3.mua.ep2.b.mua1b', who:'mua', e:'excited', bond:[1,2], t:'張り切る{mon}を見ていたら、エールが一気にあふれました！ …少しだけ、のどを休ませますね' },
  { id:'ax3.mua.ep3.a.mua1', who:'mua', e:'happy', t:'すー…はー…。深呼吸したら、いつもより早く声出せそう！ まぢで！' },
  { id:'ax3.mua.ep3.a.mua1b', who:'mua', e:'happy', bond:[1,2], t:'すー…はー…。深呼吸をしたら、いつもより早く声が出せそうです！' },
  { id:'ax3.mua.ep3.b.mua1', who:'mua', e:'wink', t:'このお守り、大会にも持ってくね！ 試合のたびに、あたしの声もいっしょに行くからｗ' },
  { id:'ax3.mua.ep3.b.mua1b', who:'mua', e:'wink', bond:[1,2], t:'このお守り、大会にも持っていきますね。試合のたびに、あたしの声もいっしょです' },
  { id:'ax3.mua.end4.mua1', who:'mua', e:'excited', t:'ちゃんと…届いたよね、あたしの声！ {mon}、いちばん近くで見てたよ💖' },
  { id:'ax3.mua.end4.mua1b', who:'mua', e:'excited', bond:[1,2], t:'ちゃんと…届きましたよね、あたしの声！ {mon}、いちばん近くで見ていました💖' },
  { id:'ax3.mua.end4.mua2', who:'mua', e:'happy', t:'最後の声援、ぜったい届いてた！ {mon}、ありがと。まぢで世界一ｗ' },
  { id:'ax3.mua.end4.mua2b', who:'mua', e:'happy', bond:[1,2], t:'最後の声援、ぜったい届いていました！ {mon}、ありがとう。本当に世界一です' },
  //  きき 2話 a 守りも練習 / b 攻めを磨く   3話 a 迷わず押し切る / b 無理しない   4話 一撃入魂を使っていたいい結末(あの岩の続き)
  { id:'ax3.kiki.ep2.a.kiki1', who:'kiki', e:'normal', t:'守りにも、一撃はのせられまつ。受けきるのも、立派な一本でつ' },
  { id:'ax3.kiki.ep2.b.kiki1', who:'kiki', e:'excited', t:'一本のあとは、体がまだ熱いでつ。その熱のまま、ちからを打ちこみましょう ( ˘ω˘)9グッ!' },
  { id:'ax3.kiki.ep3.a.kiki1', who:'kiki', e:'excited', t:'少しくらい疲れていても、もうためらいません。のせると決めたら、のせまつ' },
  { id:'ax3.kiki.ep3.b.kiki1', who:'kiki', e:'happy', t:'無理はしません。全部のせても、心は静かなままでいられそうでつ♪♪' },
  { id:'ax3.kiki.end4.kiki1', who:'kiki', e:'happy', t:'あの岩の続き……今度は、ちゃんと割れました' },
  { id:'ax3.kiki.end4.kiki2', who:'kiki', e:'excited', t:'考えるより先に、体が動いてました。……一撃、届きましたね ( ˘ω˘)9グッ!' },
]);

if (typeof module !== 'undefined' && module.exports) module.exports = { MONSUC_SCRIPT_AID_B3 };
