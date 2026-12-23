// モンヒロサクセス 台本: きき編の「1連のストーリー」(2026-12-04 バトル部 ジン・台帳 r1204-003 追記1/5・r1204-008 追記4)
// みゅあ編(arc-mua.js)と同じ形: 固有イベント4つ・ヒーローズファイナルの3連戦・エンディング3つ・お祝い・特別演出。β3 の印の中で使う(既定は切)。
// ききの4話(asst-kiki.js: 岩に一撃 → 守りを忘れた → ためらいの過去 → 迷わず押し切る)と、静かな敬語(「でつ」「まつ」)・
// でも考えるより先に体が動く力押し・「一撃入魂」(aid-b3.js)につながるように書いた。話し方の決まりは asst-kiki.js の頭。
//   {rival} … ヒーローズファイナルで選んだ相手のモンスターの名前 / {owner} … その子を育てている人
//   場面の id: scn.kiki.uq.<名前>(固有イベント)/ scn.kiki.summit.r<1〜3>.(pick|win|lose)(r2x = ライバルに会っていない育成)/
//             scn.kiki.end.(bad|good|super)/ scn.kiki.party.(bad1|good1〜3|super1〜3)/ scn.kiki.fx.super(特別演出)
//
// 開発部へ(monhero-success-arc.js の ARC.kiki に足す案。数はみゅあと同じ物差し・決めるのは開発部と窓口):
//   uniq: scn.kiki.uq.firewood「薪割りのお手伝い」7〜12 / scn.kiki.uq.armwrestle「腕相撲大会」14〜21 /
//         scn.kiki.uq.library「静かな図書館」22〜28 / scn.kiki.uq.rock「岩場ふたたび」32〜40(rate 0.35)
//     ch の案: firewood a=ちから+ / b=丈夫さ+ ・ armwrestle a=人気+・仲良し+ / b=ちから+ ・ library a=かしこさ+ / b=ストレス− ・ rock a=主の能力+ / b=仲良し+
//   summit: ['pop', 'rival', 'champ'](みゅあと同じ並び) / title: 'ききの迷わない一撃'
const MONSUC_SCRIPT_ARC_KIKI = Object.freeze([
  // ═══════════ 固有イベント ═══════════
  // A 薪割りのお手伝い(ジュニア期)
  { id:'scn.kiki.uq.firewood.narr1', who:'narr', t:'近所のおばあさんの家の前に、丸太が山のように積まれている。ききが袖をまくった。' },
  { id:'scn.kiki.uq.firewood.kiki1', who:'kiki', e:'normal', t:'冬の薪が足りないそうでつ。……お手伝いしてきまつ' },
  { id:'scn.kiki.uq.firewood.narr2', who:'narr', t:'ききが手刀をひとふり。丸太が、気持ちいい音を立ててまっぷたつに割れた。' },
  { id:'scn.kiki.uq.firewood.kiki2', who:'kiki', e:'happy', t:'あれま、きれいに割れました♪♪ {mon}もやってみまつか？' },
  { id:'scn.kiki.uq.firewood.choice.a', who:'choice', c:'a', t:'{mon}も薪を割る' },
  { id:'scn.kiki.uq.firewood.choice.b', who:'choice', c:'b', t:'割った薪を運ぶ' },
  { id:'scn.kiki.uq.firewood.a.narr1', who:'narr', c:'a', t:'{mon}の一撃で、丸太がこっぱみじんに飛び散った。おばあさんが目をまるくしている。' },
  { id:'scn.kiki.uq.firewood.a.kiki1', who:'kiki', e:'excited', c:'a', t:'……割りすぎましたね。でも、いい火力でつ ( ˘ω˘)9グッ!' },
  { id:'scn.kiki.uq.firewood.b.narr1', who:'narr', c:'b', t:'重い薪の束を、{mon}が何往復もして軒下まで運んだ。' },
  { id:'scn.kiki.uq.firewood.b.kiki1', who:'kiki', e:'happy', c:'b', t:'力持ちでつね。おばあさんが、おまんじゅうをくれまつって♪♪' },

  // B 腕相撲大会(ジュニア後半〜ミドル前半)
  { id:'scn.kiki.uq.armwrestle.narr1', who:'narr', t:'町の広場に「腕相撲大会」ののぼりが立った。ききが、そのはり紙をじっと見つめている。' },
  { id:'scn.kiki.uq.armwrestle.kiki1', who:'kiki', e:'normal', t:'{name}。……私、これに出てもいいでつか' },
  { id:'scn.kiki.uq.armwrestle.kiki2', who:'kiki', e:'troubled', t:'でも、{mon}が出たほうがトレーニングになるかもしれません。どうしましょう' },
  { id:'scn.kiki.uq.armwrestle.choice.a', who:'choice', c:'a', t:'ききが出るのを応援する' },
  { id:'scn.kiki.uq.armwrestle.choice.b', who:'choice', c:'b', t:'{mon}が出る' },
  { id:'scn.kiki.uq.armwrestle.a.narr1', who:'narr', c:'a', t:'静かにひじをついたききが、大きな男たちを次々に倒していく。広場がどよめいた。' },
  { id:'scn.kiki.uq.armwrestle.a.kiki1', who:'kiki', e:'excited', c:'a', t:'優勝しちゃいました……。{name}と{mon}の声、ちゃんと聞こえてました ٩(´ᵕ`)۶' },
  { id:'scn.kiki.uq.armwrestle.b.narr1', who:'narr', c:'b', t:'{mon}が台にかじりつき、ふんばって、ふんばって、相手の腕を押したおした。' },
  { id:'scn.kiki.uq.armwrestle.b.kiki1', who:'kiki', e:'happy', c:'b', t:'押し切りましたね。考えるより先に、体が動いてました。それでいいんでつ♪♪' },

  // C 静かな図書館(ミドル期)
  { id:'scn.kiki.uq.library.narr1', who:'narr', t:'雨の日。ききが分厚い本を抱えて、図書館の窓ぎわに座っている。表紙には「試合の作戦と分析」。' },
  { id:'scn.kiki.uq.library.kiki1', who:'kiki', e:'normal', t:'たまには、頭も使ってみようと思いまつ。……むずかしい字が多いでつね' },
  { id:'scn.kiki.uq.library.narr2', who:'narr', t:'3ページ目で、ききのまぶたがゆっくりと下がってきた。' },
  { id:'scn.kiki.uq.library.kiki2', who:'kiki', e:'troubled', t:'……はっ。寝てません。寝てませんよ。どうしましょう、{name}' },
  { id:'scn.kiki.uq.library.choice.a', who:'choice', c:'a', t:'いっしょに読み進める' },
  { id:'scn.kiki.uq.library.choice.b', who:'choice', c:'b', t:'外で体を動かそう' },
  { id:'scn.kiki.uq.library.a.narr1', who:'narr', c:'a', t:'1ページずつ、声に出して読んでいく。{mon}も横で、図をのぞきこんでいた。' },
  { id:'scn.kiki.uq.library.a.kiki1', who:'kiki', e:'happy', c:'a', t:'なるほど……。「相手が構えを直す前に打て」。結局、先に倒すのが正解でつね (´ー`*)ウンウン' },
  { id:'scn.kiki.uq.library.b.narr1', who:'narr', c:'b', t:'雨上がりの道を、ききと{mon}が全速力でかけていく。' },
  { id:'scn.kiki.uq.library.b.kiki1', who:'kiki', e:'excited', c:'b', t:'こっちのほうが、ずっと頭が冴えまつ。本は……また今度にしましょう♪♪' },

  // D 岩場ふたたび(プロ期)
  { id:'scn.kiki.uq.rock.narr1', who:'narr', t:'夜明け前。ききに連れられて、はじめて特訓した町はずれの岩場へ。あの大きな岩に、ひびが残っている。' },
  { id:'scn.kiki.uq.rock.kiki1', who:'kiki', e:'normal', t:'あの日の一撃のあとでつ。……{mon}、ずいぶん大きくなりましたね' },
  { id:'scn.kiki.uq.rock.kiki2', who:'kiki', e:'happy', t:'もう一度、打ってみまつか。それとも、すこしお話ししましょうか' },
  { id:'scn.kiki.uq.rock.choice.a', who:'choice', c:'a', t:'もう一度、岩に打ちこむ' },
  { id:'scn.kiki.uq.rock.choice.b', who:'choice', c:'b', t:'岩に座って話をする' },
  { id:'scn.kiki.uq.rock.a.narr1', who:'narr', c:'a', t:'{mon}の一撃が岩の真ん中をとらえる。ひびが走り、大きな岩がふたつに割れた。' },
  { id:'scn.kiki.uq.rock.a.kiki1', who:'kiki', e:'excited', c:'a', t:'……割れました。あの日はひびだけだったのに。{mon}、もう迷いはありませんね ( ˘ω˘)9グッ!' },
  { id:'scn.kiki.uq.rock.b.narr1', who:'narr', c:'b', t:'朝日がのぼるまで、ききは岩に腰かけて、ぽつりぽつりと話した。昔のこと、{mon}と出会ってからのこと。' },
  { id:'scn.kiki.uq.rock.b.kiki1', who:'kiki', e:'happy', c:'b', t:'こんなにしゃべったの、ひさしぶりでつ。……{name}には、なんでも話せちゃいまつね' },

  // ═══════════ ヒーローズファイナルの3連戦(ききが相手を選ぶ) ═══════════
  // 1回戦: 人気がいちばん高い常連
  { id:'scn.kiki.summit.r1.pick.narr1', who:'narr', t:'ヒーローズファイナルの朝。組み合わせ表を見上げて、ききがひとつ深呼吸をした。' },
  { id:'scn.kiki.summit.r1.pick.kiki1', who:'kiki', e:'normal', t:'1回戦は{rival}でつ。いちばん人気で、客席はほとんど向こうの応援でつね' },
  { id:'scn.kiki.summit.r1.pick.kiki2', who:'kiki', e:'excited', t:'でも、関係ありません。人気より火力でつ ( ˘ω˘)9グッ!' },
  { id:'scn.kiki.summit.r1.win.kiki1', who:'kiki', e:'excited', t:'勝ちました♪♪ 客席がしーんとして、そのあと大きな拍手でした ٩(´ᵕ`)۶' },
  { id:'scn.kiki.summit.r1.win.kiki2', who:'kiki', e:'normal', t:'次は、たぶん……{name}も同じ相手を思い浮かべてまつね' },
  { id:'scn.kiki.summit.r1.lose.kiki1', who:'kiki', e:'troubled', t:'そなのか……。でも、ひとつもためらっていませんでした。それがうれしいでつ' },
  // 準決勝: この育成のライバル
  { id:'scn.kiki.summit.r2.pick.narr1', who:'narr', t:'準決勝の組み合わせが貼り出された。名前を見つけて、ききが静かにこぶしをにぎった。' },
  { id:'scn.kiki.summit.r2.pick.kiki1', who:'kiki', e:'normal', t:'準決勝は{rival}……。やっぱり、上がってきました' },
  { id:'scn.kiki.summit.r2.pick.kiki2', who:'kiki', e:'excited', t:'何度もぶつかった相手でつ。今日は、倒される前に倒しまつ' },
  { id:'scn.kiki.summit.r2.win.kiki1', who:'kiki', e:'excited', t:'勝ちました……！ {rival}に勝ちましたよ、{mon}。私、声が出ちゃいました' },
  { id:'scn.kiki.summit.r2.win.kiki2', who:'kiki', e:'happy', t:'{rival}、強かったでつ。いい相手がいたから、{mon}の一撃はここまで重くなりました' },
  { id:'scn.kiki.summit.r2.lose.kiki1', who:'kiki', e:'troubled', t:'……{rival}、強かったでつね。でも{mon}は、最後まで押し切ろうとしていました' },
  // 準決勝: ライバルに会っていない育成。強い常連が相手(会っていない子を前提に話さない)
  { id:'scn.kiki.summit.r2x.pick.narr1', who:'narr', t:'準決勝の組み合わせが貼り出された。勝ち上がってきた名前を見て、ききが小さくうなずいた。' },
  { id:'scn.kiki.summit.r2x.pick.kiki1', who:'kiki', e:'normal', t:'準決勝は{rival}でつ。ここまで負けなしの、いちばん強い常連さんでつね' },
  { id:'scn.kiki.summit.r2x.pick.kiki2', who:'kiki', e:'excited', t:'強い相手ほど、火力の見せどころでつ。全部のせていきましょう' },
  { id:'scn.kiki.summit.r2x.win.kiki1', who:'kiki', e:'excited', t:'勝ちました……！ {rival}に勝ちましたよ、{mon}。私、声が出ちゃいました' },
  { id:'scn.kiki.summit.r2x.win.kiki2', who:'kiki', e:'normal', t:'次は決勝でつ。いちばん奥で、王者が待っていまつ' },
  { id:'scn.kiki.summit.r2x.lose.kiki1', who:'kiki', e:'troubled', t:'……強かったでつね、{rival}。でも{mon}の一撃、いちばん重かったでつ' },
  // 決勝: 王者
  { id:'scn.kiki.summit.r3.pick.narr1', who:'narr', t:'決勝の舞台。いちばん奥で、王者の{rival}が静かに待っている。' },
  { id:'scn.kiki.summit.r3.pick.kiki1', who:'kiki', e:'normal', t:'……あの日、私がためらった一撃。{mon}は、もう迷わないでつね' },
  { id:'scn.kiki.summit.r3.pick.kiki2', who:'kiki', e:'excited', t:'{mon}、えんりょはいりません。いちばん上まで、押し切ってきてください' },
  { id:'scn.kiki.summit.r3.win.kiki1', who:'kiki', e:'excited', t:'勝ちました……！ 勝ちましたぁ！ {mon}、ヒーローズファイナル優勝でつ♪♪' },
  { id:'scn.kiki.summit.r3.lose.kiki1', who:'kiki', e:'troubled', t:'……届きませんでした。でも、ここまで押し切ったのは、ほんとうにすごいことでつ' },

  // ═══════════ エンディング ═══════════
  // バッド: ヒーローズファイナルで負けて終わる
  { id:'scn.kiki.end.bad.narr1', who:'narr', t:'夕暮れの帰り道。ききは、いつもよりゆっくり歩いている。' },
  { id:'scn.kiki.end.bad.kiki1', who:'kiki', e:'crying', t:'……くやしいでつ。優勝、見せてあげたかったでつ' },
  { id:'scn.kiki.end.bad.narr2', who:'narr', t:'{mon}が、ききの手にそっと頭をすりよせた。' },
  { id:'scn.kiki.end.bad.kiki2', who:'kiki', e:'happy', t:'……はい。ためらわずに戦えたこと、それが私の宝物でつ。帰ったら、あったかいスープにしましょう' },
  // グッド: 決勝に勝つ
  { id:'scn.kiki.end.good.narr1', who:'narr', t:'表彰台のいちばん上。紙吹雪の中で、{mon}がトロフィーを掲げた。' },
  { id:'scn.kiki.end.good.kiki1', who:'kiki', e:'excited', t:'{mon}、優勝でつ……！ {name}、見ましたか。迷わない一撃でした ( ˘ω˘)9グッ!' },
  { id:'scn.kiki.end.good.narr2', who:'narr', t:'客席のききに向かって、{mon}が大きくこぶしを突き上げた。' },
  { id:'scn.kiki.end.good.kiki2', who:'kiki', e:'happy', t:'……私も、思わず手をふり返しちゃいました。今日はお祝いでつね♪♪' },
  // 超グッド: 決勝に勝つ・親密度が最大・連続イベントを完走
  { id:'scn.kiki.end.super.narr1', who:'narr', t:'表彰台のいちばん上。鳴りやまない拍手の中、ききは静かに目を閉じていた。' },
  { id:'scn.kiki.end.super.kiki1', who:'kiki', e:'crying', t:'夜明けの岩場で、一撃だけって言ったあの日から……ずっと、いっしょでしたね' },
  { id:'scn.kiki.end.super.narr2', who:'narr', t:'ききがポケットから、あの岩のかけらを取り出して、そっとにぎりしめた。' },
  { id:'scn.kiki.end.super.kiki2', who:'kiki', e:'excited', t:'{name}、{mon}。あの日の続き、いちばんきれいな形で見せてもらいました。ありがとうございまつ' },

  // ═══════════ お祝い ═══════════
  { id:'scn.kiki.party.bad1.narr1', who:'narr', t:'おつかれさま会。テーブルには、ききが作った湯気の立つスープ。' },
  { id:'scn.kiki.party.bad1.kiki1', who:'kiki', e:'happy', t:'今日まで、おつかれさまでつ。{mon}、おかわりもありまつよ♪♪' },
  { id:'scn.kiki.party.good1.narr1', who:'narr', t:'祝勝会。トレーニング場に、ごちそうがずらりと並んだ。' },
  { id:'scn.kiki.party.good1.kiki1', who:'kiki', e:'excited', t:'かんぱいでつ♪♪ {mon}、今日はいちばん大きいお肉をどうぞ ٩(´ᵕ`)۶' },
  { id:'scn.kiki.party.good2.narr1', who:'narr', t:'次の日。町の腕相撲大会から、{mon}に「特別ゲストで来てほしい」と招待状が届いた。' },
  { id:'scn.kiki.party.good2.kiki1', who:'kiki', e:'wink', t:'あれま。{mon}、すっかり町の力自慢でつね。私も、出ていいでつか？' },
  { id:'scn.kiki.party.good3.narr1', who:'narr', t:'夜、{name}の部屋に、ききからの手紙が届いていた。小さな、きちんとした字。' },
  { id:'scn.kiki.party.good3.kiki1', who:'kiki', e:'happy', t:'「{mon}の一撃を、いちばん近くで見られて幸せでした。これからも、火力は正義でつ」' },
  { id:'scn.kiki.party.super1.narr1', who:'narr', t:'町じゅうがお祭りさわぎ。商店街には「おめでとう {mon}」の旗が並んでいる。' },
  { id:'scn.kiki.party.super1.kiki1', who:'kiki', e:'surprise', t:'あれま……どこを見ても{mon}でつ。薪割りのおばあさんまで、旗をふってまつ' },
  { id:'scn.kiki.party.super2.narr1', who:'narr', t:'ヒーロー新聞の取材。「強さのひみつは？」とたずねられて、ききがすこし考えた。' },
  { id:'scn.kiki.party.super2.kiki1', who:'kiki', e:'happy', t:'迷わないこと、でつ。あとは……たくさん食べて、たくさん休むことでつ♪♪' },
  { id:'scn.kiki.party.super3.narr1', who:'narr', t:'夕方。町はずれの岩場で、ふたつに割れた岩に3人で並んで座った。' },
  { id:'scn.kiki.party.super3.kiki1', who:'kiki', e:'happy', t:'ここが、はじまりの場所でつ。また来ましょうね、{mon} (´ー`*)' },

  // ═══════════ 特別演出(超グッド = 親密度が最大) ═══════════
  { id:'scn.kiki.fx.super.narr1', who:'narr', t:'割れた岩の前で、ききが{mon}と{name}の手を取った。' },
  { id:'scn.kiki.fx.super.kiki1', who:'kiki', e:'normal', t:'私、ずっと静かにしているほうが楽だと思ってました。でも……' },
  { id:'scn.kiki.fx.super.kiki2', who:'kiki', e:'crying', t:'いまは、大きな声で言いたいでつ。私の最高のチームでつ、って ٩(´ᵕ`)۶' },
]);

if (typeof module !== 'undefined' && module.exports) module.exports = { MONSUC_SCRIPT_ARC_KIKI };
