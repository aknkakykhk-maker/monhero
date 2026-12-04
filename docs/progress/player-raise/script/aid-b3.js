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
//   turn.aid.atsu.intro       event  仕組みの紹介(1話のあと・初回だけ)
//   turn.aid.atsu.cut         say    入れ替えのカットイン(ふつう)。文字「今日のメニュー、組み替えるぞ笑」は画面側
//   turn.aid.atsu.cut.full    say    入れ替えのカットイン(5人そろった札)
//   turn.aid.atsu.cut.last    say    3回目(最後の1回)を使ったとき
//   turn.aid.atsu.promise     event  「約束の1枚」を使うとき(3話 a を選んだ育成の3回目)
//   turn.aid.atsu.call.<役割> say    約束の1枚で1人呼ぶ一言({cheer} = 呼んだ子)。役割は cheer.js と同じ attacker/tank/supporter/healer/shadow/base
//   turn.aid.atsu.cap         say    上限に当たっている能力を外して、ほかへ逃がしたとき({stat} = 上限の能力)
//  きき(🔥 一撃入魂・体力が上限の7割以上)
//   turn.aid.kiki.intro       event  仕組みの紹介(1話のあと・初回だけ)
//   turn.aid.kiki.pick        say    札で一撃入魂を選んだとき
//   turn.aid.kiki.cut         say    カットイン(画面が暗く止まる → 衝撃の線)。文字「一撃だけ、でつ」は画面側
//   turn.aid.kiki.lowhp       say    体力が7割に足りなくて選べないとき
//   turn.aid.kiki.rest        say    一撃のあと、休むをすすめる(体力が7割を切ったターンのはじめなど)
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
  { id:'turn.aid.mua.cheer.mua1b', who:'mua', e:'excited', bond:[1,2], t:'{mon}ーっ！ いけます、ぜったいいけます！！' },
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
  // 紹介(1話のあと・初回だけ)
  { id:'turn.aid.atsu.intro.narr1', who:'narr', t:'下見の帰り道。あつがトレーニングのメニュー表を広げて、赤ペンで何かを書きこんでいる。' },
  { id:'turn.aid.atsu.intro.atsu1', who:'atsu', e:'normal', t:'ふだんのメニューは、トレーニングごとに上がる能力が決まってるだろ？ そこ、俺が組み替えてやるよ笑' },
  { id:'turn.aid.atsu.intro.atsu2', who:'atsu', e:'wink', t:'その1回だけ、上がる3つを{name}の好きな3つにできる。「あつ流アレンジ」な！' },
  { id:'turn.aid.atsu.intro.atsu3', who:'atsu', e:'happy', t:'ただし育成中に3回まで。いつ使うかは任せるけど、仲間がたくさん集まったトレーニングで使うのがおすすめだよ笑' },
  // 入れ替えのカットイン(ふつう)
  { id:'turn.aid.atsu.cut.atsu1', who:'atsu', e:'excited', t:'よし、今日はこっち伸ばすぞ。メニューは俺が組み直した笑' },
  { id:'turn.aid.atsu.cut.atsu2', who:'atsu', e:'wink', t:'いつもの場所で、いつもと違うとこ鍛える。これがあつ流！' },
  { id:'turn.aid.atsu.cut.atsu3', who:'atsu', e:'happy', t:'{mon}、今日は狙いがはっきりしてる。迷わずいけよ笑' },
  // 入れ替えのカットイン(5人そろった札)
  { id:'turn.aid.atsu.cut.full.atsu1', who:'atsu', e:'excited', t:'全員そろってんじゃん！ この1回、ぜんぶ狙いどおりに回すぞ笑' },
  { id:'turn.aid.atsu.cut.full.atsu2', who:'atsu', e:'excited', t:'パーティ全員集合…！ いちばんおいしいとこで使うの、分かってるね{name}笑' },
  // 3回目(最後の1回)
  { id:'turn.aid.atsu.cut.last.atsu1', who:'atsu', e:'normal', t:'これでアレンジは打ち止め。最後の1回、いちばん効くとこに入れてこ…！' },
  { id:'turn.aid.atsu.cut.last.atsu2', who:'atsu', e:'happy', t:'3回とも使い切ったな。あとは{mon}が自分で積むだけだよ笑' },
  // 約束の1枚(3話 a を選んだ育成の3回目)
  { id:'turn.aid.atsu.promise.narr1', who:'narr', t:'あつがメニュー表の最後の欄に、太い字で「約束」と書きこんだ。' },
  { id:'turn.aid.atsu.promise.atsu1', who:'atsu', e:'normal', t:'これは約束の1枚。あの舞台で勝つって決めたからな…' },
  { id:'turn.aid.atsu.promise.atsu2', who:'atsu', e:'excited', t:'来てないやつ、1人呼んでくる。今日だけは総力戦な笑' },
  // 約束の1枚で1人呼ぶ(役割ごと)
  { id:'turn.aid.atsu.call.attacker.atsu1', who:'atsu', e:'excited', t:'{cheer}、出番だ！ 前に出て、{mon}といっしょに打ちこんでくれ！' },
  { id:'turn.aid.atsu.call.tank.atsu1', who:'atsu', e:'normal', t:'{cheer}、来てくれ！ 受けの手本は、おまえがいちばんうまいからさ笑' },
  { id:'turn.aid.atsu.call.supporter.atsu1', who:'atsu', e:'happy', t:'{cheer}、手かして！ おまえがいると、みんなの動きがそろうんだよ笑' },
  { id:'turn.aid.atsu.call.healer.atsu1', who:'atsu', e:'happy', t:'{cheer}、ちょっと来て！ 今日は飛ばすから、後ろで支えてやってくれ笑' },
  { id:'turn.aid.atsu.call.shadow.atsu1', who:'atsu', e:'wink', t:'{cheer}、いるんだろ？ 隠れてないで出てこいって笑' },
  { id:'turn.aid.atsu.call.base.atsu1', who:'atsu', e:'normal', t:'{cheer}、今日はおまえの力も借りるぞ。{mon}の横、たのんだ！' },
  // 上限の能力を逃がしたとき
  { id:'turn.aid.atsu.cap.atsu1', who:'atsu', e:'wink', t:'{stat}はもう仕上がってる笑 そのぶん、まだ伸びるとこに回しとこ！' },
  { id:'turn.aid.atsu.cap.atsu2', who:'atsu', e:'happy', t:'{stat}はこれ以上入らないからな。むだにしないのが準備ってやつだよ笑' },

  // ═══════════ きき「一撃入魂」 ═══════════
  // 紹介(1話のあと・初回だけ)
  { id:'turn.aid.kiki.intro.narr1', who:'narr', t:'岩場からの帰り道。ききは、ひびの入った岩を何度もふり返っていた。' },
  { id:'turn.aid.kiki.intro.kiki1', who:'kiki', e:'normal', t:'{name}。さっきの一撃、トレーニングでもやってみましょ' },
  { id:'turn.aid.kiki.intro.kiki2', who:'kiki', e:'excited', t:'体力がたっぷりある日だけ、1回のトレーニングに全部のせまつ。名づけて「一撃入魂」でつ ( ˘ω˘)9グッ!' },
  { id:'turn.aid.kiki.intro.kiki3', who:'kiki', e:'happy', t:'そのぶん、すごく疲れまつ。休んで、のせて、また休む。それが私たちのやり方でつ♪♪' },
  // 札で選んだとき
  { id:'turn.aid.kiki.pick.kiki1', who:'kiki', e:'normal', t:'体力、じゅうぶんでつ。……のせましょうか' },
  { id:'turn.aid.kiki.pick.kiki2', who:'kiki', e:'excited', t:'今日は打ちこむ日でつね。考えるのは、あとにしましょ' },
  { id:'turn.aid.kiki.pick.kiki3', who:'kiki', e:'happy', t:'いい目をしてまつ、{mon}。全部、この1回に' },
  // カットイン
  { id:'turn.aid.kiki.cut.kiki1', who:'kiki', e:'normal', t:'……一撃だけ、でつ' },
  { id:'turn.aid.kiki.cut.kiki2', who:'kiki', e:'excited', t:'えんりょはいりません。全部のせまつ' },
  { id:'turn.aid.kiki.cut.kiki3', who:'kiki', e:'normal', t:'倒される前に、倒す。……いきまつ' },
  // 体力が足りない
  { id:'turn.aid.kiki.lowhp.kiki1', who:'kiki', e:'troubled', t:'あれま……体力が足りません。のせる前に、まず休みましょ' },
  { id:'turn.aid.kiki.lowhp.kiki2', who:'kiki', e:'normal', t:'いまの{mon}では、一撃が軽くなりまつ。ためてから、でつ' },
  { id:'turn.aid.kiki.lowhp.kiki3', who:'kiki', e:'troubled', t:'そなのか……打ちたいのは分かりまつ。でも、今日はがまんでつ' },
  // 一撃のあと休むをすすめる
  { id:'turn.aid.kiki.rest.kiki1', who:'kiki', e:'happy', t:'おつかれさまでつ。全部のせたあとは、しっかり休むのも特訓でつ (´ー`*)ウンウン' },
  { id:'turn.aid.kiki.rest.kiki2', who:'kiki', e:'normal', t:'次の一撃のために、今日は休みましょ。火力は、ためるものでつ' },
]);

if (typeof module !== 'undefined' && module.exports) module.exports = { MONSUC_SCRIPT_AID_B3 };
