// モンヒロサクセス 台本 下書き(2026-12-22 社長「ライバル=同じ1人にする」): この育成のライバルとの4回の場面(みゅあ・あつ・きき)
// 出るのは公開の印 monsucRivalOne の後ろだけ。数字・勝ち負けの数は言わない(画面が「2勝1敗」と出す)。形は README.md。
//   first=ジュニア期の始めの出会い / none=まだ試合をしていない / up=勝ち越し / down=負け越し / even=五分
const MONSUC_SCRIPT_RIVAL_ONE = Object.freeze([
  { id:'ev.rv1.first.narr1', who:'narr', t:'トレーニング場の向こうで、{rival}が黙々と走りこんでいる。ふと足を止めて、{mon}をまっすぐ見つめた。' },
  { id:'ev.rv1.first.mua1', who:'mua', e:'surprise', t:'ねぇ、あの子ずっと{mon}のこと見てない？ …これってライバルってやつぢゃん！' },
  { id:'ev.rv1.first.mua1b', who:'mua', e:'surprise', bond:[1,2], t:'あの、{rival}がずっと{mon}のことを見ています…。もしかして、ライバルでしょうか！' },
  { id:'ev.rv1.first.atsu1', who:'atsu', e:'excited', t:'お、{rival}がこっち見てるな。…目ぇつけられたぞ、{mon}笑' },
  { id:'ev.rv1.first.kiki1', who:'kiki', e:'normal', t:'{rival}でつ。あの目は、{mon}を認めた目でつね。長いつきあいになりそうでつ' },

  { id:'ev.rv1.none.narr1', who:'narr', t:'町の広場で、{rival}とすれちがった。おたがい、何も言わずに会釈をかわす。' },
  { id:'ev.rv1.none.mua1', who:'mua', e:'normal', t:'{rival}とは、まだちゃんと戦ってないんだよね。どっかで当たるかな？' },
  { id:'ev.rv1.none.mua1b', who:'mua', e:'normal', bond:[1,2], t:'{rival}とは、まだきちんと戦っていませんね。どこかで当たるでしょうか' },
  { id:'ev.rv1.none.atsu1', who:'atsu', e:'normal', t:'{rival}とはまだやれてないな。大会の案内に名前があったら、出てみるのもありだぞ' },
  { id:'ev.rv1.none.kiki1', who:'kiki', e:'normal', t:'{rival}とは、まだ火力くらべをしていませんね。大会の案内で、名前を探してみましょう' },

  { id:'ev.rv1.up.narr1', who:'narr', t:'夕方の道で、{rival}が待っていた。前に会ったときより、ひとまわりたくましく見える。' },
  { id:'ev.rv1.up.mua1', who:'mua', e:'surprise', t:'{rival}、まぢ仕上げてきてるぢゃん…！ 前に負けたの、くやしかったんだね' },
  { id:'ev.rv1.up.mua1b', who:'mua', e:'surprise', bond:[1,2], t:'{rival}、とても強くなっています…！ 前に負けたのが、くやしかったんですね' },
  { id:'ev.rv1.up.atsu1', who:'atsu', e:'excited', t:'{rival}、追いかけてきてんな笑 追われる側ってのは、気が抜けないぞ' },
  { id:'ev.rv1.up.kiki1', who:'kiki', e:'happy', t:'{rival}、ずいぶん鍛えてきましたね。{mon}に勝ちたい一心でつ。いいライバルでつ♪♪' },

  { id:'ev.rv1.down.narr1', who:'narr', t:'練習を終えた{rival}が、{mon}に気づいて手を振った。その背中は、まだ少し遠い。' },
  { id:'ev.rv1.down.mua1', who:'mua', e:'troubled', t:'{rival}、やっぱオーラあるよね…。でも{mon}だって、前とはちがうもん！' },
  { id:'ev.rv1.down.mua1b', who:'mua', e:'troubled', bond:[1,2], t:'{rival}は、やっぱり強そうです…。でも{mon}も、前とはちがいますよ！' },
  { id:'ev.rv1.down.atsu1', who:'atsu', e:'normal', t:'{rival}には借りがあるな。まあ見てろって。{mon}、ちゃんと差をつめてるから' },
  { id:'ev.rv1.down.kiki1', who:'kiki', e:'normal', t:'{rival}の一撃、まだ覚えていまつ。でも、次は押し返せまつ。{mon}も、そういう顔でつ' },

  { id:'ev.rv1.even.narr1', who:'narr', t:'{rival}が、{mon}のとなりにならんだ。どちらからともなく、同じ速さで走りだす。' },
  { id:'ev.rv1.even.mua1', who:'mua', e:'happy', t:'見て見て、いっしょに走ってる！ 次で決着だねｗ' },
  { id:'ev.rv1.even.mua1b', who:'mua', e:'happy', bond:[1,2], t:'見てください、いっしょに走っています！ 次で決着ですね' },
  { id:'ev.rv1.even.atsu1', who:'atsu', e:'happy', t:'{rival}とは五分か。こういうのが一番おもしろいんだよな笑' },
  { id:'ev.rv1.even.kiki1', who:'kiki', e:'happy', t:'{rival}とは互角でつ。次の一撃で決まりまつね ( ˘ω˘)9グッ!' },
  // ももすけ・ドラ(下書き・2026-12-22)
  { id:'ev.rv1.first.momosuke1', who:'momosuke', e:'surprise', t:'え、{rival}がめっちゃ見てくる w これ、ライバルってやつじゃん！！' },
  { id:'ev.rv1.none.momosuke1', who:'momosuke', e:'normal', t:'{rival}とまだ当たってないね。早く{mon}のこと、見せつけてやりたい w' },
  { id:'ev.rv1.up.momosuke1', who:'momosuke', e:'excited', t:'{rival}、また来た w {mon}の追っかけになってるじゃん♡' },
  { id:'ev.rv1.down.momosuke1', who:'momosuke', e:'troubled', t:'{rival}に負けっぱなしは、ももがイヤ！！ 次は{mon}が主役だからね' },
  { id:'ev.rv1.even.momosuke1', who:'momosuke', e:'happy', t:'{rival}と五分じゃん！！ 次で決めたら、いちばん目立てるよ♡' },
  { id:'ev.rv1.first.dra1', who:'dra', e:'normal', t:'あれが{rival}か。……いい目をしてるな。{mon}、覚えられたぞ' },
  { id:'ev.rv1.none.dra1', who:'dra', e:'normal', t:'{rival}とは、まだ一度もやってないな。あわてるな、その日は来る' },
  { id:'ev.rv1.up.dra1', who:'dra', e:'happy', t:'{rival}に勝ち越してるな。向こうも研究してくるぞ。気は抜くなよ' },
  { id:'ev.rv1.down.dra1', who:'dra', e:'troubled', t:'{rival}には借りがあるな。負けた試合は全部覚えてる。おでと返しにいこう' },
  { id:'ev.rv1.even.dra1', who:'dra', e:'happy', t:'{rival}と五分か。こういう相手がいると伸びるんだよな。おでにもいたよ' },
]);
if (typeof module !== 'undefined') module.exports = { MONSUC_SCRIPT_RIVAL_ONE };
