# 第2章「港町ミナトーン」台本

第11〜20話。章内の札は第1〜10話。第2稿で、各話を「始まり」「1戦目の後」「ボスの前」「終わり」に分けた。

- この台本から `node tools/mode/beat-quest-story-build.js --ch 2 --write-data` で本体の `BEAT_QUEST_STORY_CH2` を作る。
- 武器を渡す場面は `data/assistants.js` の `BEAT_QUEST_ARM_GIFT_LINES`。ボスの前の続きで流す。預かり物の白い手袋は武器に含めない。
- 地図の短い台詞は本編に重ねない。宿の夜と仲間の話は勝った後に続ける。画面の前に戻るのは章末だけ。

## OUT-章の追加　届いたディスク

```js
{ bg:'monhero_plaza', bgm:'plaza', who:'kiki', e:'troubled', fxText:'広場のベンチに、また平たい小包。包み紙の折り目に、小さな貝殻がはさまっている', holdMs:3300, t:'……また、差出人が書いてないでつ。宛名の字は、前と同じでつね', frame:'none', bq0Se:['cloth'] },
{ who:'dra', e:'excited', fxText:'中には円盤が1枚。「ビートクエスト　追加のディスク　第2章」', holdMs:2900, t:'続きだな！ おでが入れるからな、えへへ' },
{ who:'momosuke', e:'surprise', t:'港で船に乗るなら、もも船長で出るかもよ！？ w' },
{ who:'mua', e:'happy', t:'ぢゃあ船長、スタートどうぞ〜♪ {name}、続きからね！' },
{ bg:'bq2_fog_bridge', bgm:'title', band:true, fxText:'第2章 港町ミナトーン\n第1話 霧のむこうの手', holdMs:1500, bandBig:true, frame:'game', portFx:'fog' },
```

## 第1話「霧のむこうの手」

### 始まり　道しるべが歩く

```js
{ bg:'bq2_fog_bridge', bgm:'calm', who:'atsu', e:'happy', fxText:'ペザンテの背中の橋。渡りきらないうちに、前もうしろも真っ白になった', holdMs:3000, t:'ただいまー！ ……って、俺んちどこ笑 なんも見えないんだけど！', portFx:'fog', stand:['mua','atsu'], mood:{ mua:'surprise' } },
{ who:'mua', e:'troubled', fxText:'みゅあだけが、来たほうの空をふり返っていた', holdMs:2400, t:'……ねえ。前にさ、黒い雲から、なんか聞こえなかった？' },
{ who:'takt', e:'normal', t:'雲から、ですか。どのような音でしょう' },
{ who:'mua', e:'happy', t:'……んーん、なし！ 霧で耳までもわもわしてるだけかも', pose:{ mua:'normal' } },
{ bgm:'field', who:'kiki', e:'surprise', fxText:'足もとの石の道しるべが、ずる、ずる、と霧の奥へ動きだした', holdMs:2800, t:'道しるべが……歩いていまつ！', shake:true, mood:{ mua:'surprise', atsu:'surprise' } },
{ who:'atsu', e:'surprise', t:'待って待って！ それ持ってかれたら、誰も町に着けないやつ！笑' },
{ who:'mua', e:'excited', t:'{name}、追っかけよ！ ……たぶん、あっち！' },
```

### 地図の1行

```js
1階:  { who:'atsu', e:'normal', t:'石の魚の鼻を右な。そこ、俺の通学路だったとこ笑' },
4階:  { who:'kiki', e:'surprise', t:'魚の鼻に、ぷるぷるした物がくっついていまつ！' },
```

### 1戦目の後　だれかが手を振っている

```js
{ bg:'bq2_fog_bridge', bgm:'calm', who:'mua', e:'surprise', fxText:'霧の上に、灯台の窓がひとつ。白い手袋が、ゆっくり揺れている', holdMs:2800, t:'あつ、上見て！ 高い所で、だれか手ぇ振ってる！', portFx:'glove', stand:['atsu','mua'] },
{ who:'atsu', e:'happy', t:'あれ灯台だ。歌姫のミーアが、いつも歌って船を呼んでるんだよ笑' },
{ who:'kiki', e:'troubled', t:'お口は動いてまつけど……歌、聞こえませんね', mood:{ mua:'troubled', atsu:'troubled' } },
{ who:'takt', e:'normal', t:'歌が、取られているんですね。黒い雲が、ここにも来たのでしょう' },
{ who:'mua', e:'happy', fxText:'沖には小さな帆がいくつも。どの船も、霧の手前で止まったまま動かない', holdMs:3000, t:'大きく、大きく、ひと休み。……また、大きく、大きく、ひと休み。なんの合図だろ', portFx:'glove', pose:{ mua:'normal' } },
{ who:'dra', e:'excited', fxText:'防波堤の先に、マントの影が仁王立ちしている', holdMs:2400, t:'遅かったな！ 海は、おでが見つけておいたからな！', stand:['mua'], mood:{ mua:'surprise' } },
{ who:'takt', e:'normal', t:'草原からずっと走って……とうとう着いたんですね、海に' },
{ who:'dra', e:'excited', fxText:'ドラは霧の中へ走っていった。少しして、そちらで大きな水しぶきが上がった', holdMs:3100, t:'つぎは船だ！ おでが先に見つける！ さらば！', portFx:'splash', bq0Se:['splashFar'] },
{ who:'atsu', e:'happy', t:'……そっち、もう海なんだけど笑', stand:['atsu'] },
```

### ボスの前　片方の長ぐつ

```js
{ bg:'bq2_fog_bridge', bgm:'boss', who:'npc_net', e:'normal', fxText:'石の魚の鼻に、水の玉がしがみついている。道しるべも、浮きも、片方の長ぐつも、ぎゅっと抱えたまま', holdMs:3700, t:'あいつは波止のつぶ。船が来なくなってから、なんでも抱えこむんだ。……さびしいんだろうな', stand:['mua','npc_net'] },
{ who:'mua', e:'surprise', t:'おじさん、長ぐつ片っぽしか履いてなくない？' },
{ who:'npc_net', e:'normal', t:'……あれだ' },
{ who:'mua', e:'wink', t:'おじさんのだったｗ 待ってて、取り返してくる！' },
{ who:'npc_net', e:'troubled', t:'黒い雲が通った夜から、ずっとこの霧だ。歌が聞こえねえから、船は港の入り口が分からねえ', stand:['mua','npc_net'], mood:{ mua:'troubled' } },
{ who:'npc_net', e:'troubled', t:'沖の船の水は、あと3日ぶんしかねえんだ' },
{ who:'mua', e:'surprise', t:'3日！？ ……急がなきゃ。道しるべ取り返して、灯台に行こ！', stand:['mua','npc_net'] },
```

続いて、短剣を受け取る場面。

### 終わり　長ぐつと、返事

```js
{ bg:'bq2_fog_bridge', bgm:'bright', who:'atsu', e:'excited', fxText:'水の玉がほどけて、道しるべがことんと立った。石の魚の鼻が、港を指す', holdMs:3000, t:'思い出した、俺んちあっち！笑', stand:['atsu','mua'], bq0Se:['knock'], mood:{ mua:'excited' } },
{ who:'mua', e:'happy', fxText:'小さなしずくになった波止のつぶが、長ぐつを押して、漁師の前まで運んできた', holdMs:3200, t:'……返しに来たの？ えらいぢゃん♪', pose:{ mua:'excited' } },
{ who:'npc_net', e:'happy', fxText:'漁師はそのまま、長ぐつに足を入れた', holdMs:2200, t:'おう、ありがとよ。……中、びしょびしょだな', stand:['mua','npc_net'] },
{ who:'atsu', e:'normal', fxText:'灯台の窓で、また白い手袋が揺れる。大きく、大きく、ひと休み', holdMs:2800, t:'ミーアの、あれさ。歌の途中で息つぐとこだ。……ミーア、歌ってるつもりなんだよ…', portFx:'glove', stand:['atsu','mua'], mood:{ mua:'troubled' } },
{ who:'mua', e:'surprise', fxText:'みゅあが大きく手を振り返す。手袋がぴたりと止まって、今度は小さく、何度も振り返してきた', holdMs:3500, t:'いまの、あたしにだよね！？ 返事きたぁ〜✨', portFx:'glove', mood:{ mua:'happy' } },
{ who:'mochimaru', e:'wink', fxText:'もちまるも、みゅあのとなりで両手を振った', holdMs:2300, t:'鳴らなくても、ちゃんと届くっちー。ぼくの鈴と、おんなじだっちー', mood:{ mua:'happy' } },
{ who:'takt', e:'happy', t:'ええ、届いていますね。灯台へ行きましょう。歌がどこへ行ったのか、ミーアさんなら知っているはずです', portFx:'lamp', mood:{ mua:'excited' } },
```

## 第2話「歌の行き先」

### 題の札

```js
{ bg:'bq2_lighthouse_day', bgm:'tense', band:true, fxText:'第2章 港町ミナトーン\n第2話 歌の行き先', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　階段から波

```js
{ bg:'bq2_lighthouse_day', bgm:'tense', who:'mua', e:'surprise', fxText:'灯台の扉を開けると、らせん階段の上から、水がごうっと下りてきた', holdMs:2900, t:'おじゃましまー……波！？ 灯台の中なのに、波きたんだけど！？', portFx:'splash', shake:true, stand:['mua','atsu'], bq0Se:['window','splash'] },
{ who:'atsu', e:'surprise', fxText:'いちばん上の踊り場で、王冠をかぶった青い影が、渦の中にふんぞり返っている', holdMs:3200, t:'俺の知ってる灯台と違う笑', portFx:'keeper', portArt:'port_keeper', stand:['atsu'] },
{ who:'takt', e:'troubled', t:'灯台の番人さんですね。……技の名前を、たいへん長く唱えるそうです', portFx:'keeper', portArt:'port_keeper', stand:['atsu'] },
{ who:'mua', e:'troubled', t:'話が長いのは王様だけでいいって！ｗ 唱えてるうちに、のぼっちゃお！', portFx:'keeper', portArt:'port_keeper', stand:['mua'] },
```

### 地図の1行

```js
1階:  { who:'kiki', e:'normal', t:'階段は内側を歩くと、少しだけ近道でつよ' },
4階:  { who:'mua', e:'troubled', t:'階段のぼってるのに、波が追っかけてくるんだけど！？' },
```

### 1戦目の後　声のない歌姫

```js
{ bg:'bq2_lighthouse_day', bgm:'calm', who:'mua', e:'happy', fxText:'踊り場のかげで、白い手袋が手招きしている。歌姫のミーアだ', holdMs:2800, t:'あっ、さっきの！ 手ぇ振ったの、あたし！', portFx:'glove', stand:['mua','npc_mia'], mood:{ mua:'surprise' } },
{ who:'atsu', e:'troubled', fxText:'ミーアは口を開いて、それから、あ、という顔で笑った。声のかわりに、胸に手を当ててお辞儀をする', holdMs:3700, t:'ミーア、ただいま。……そっか。声、出ないんだな…', stand:['atsu','npc_mia'] },
{ who:'kiki', e:'surprise', fxText:'ミーアは手袋の指で、窓のくもりに絵を描きはじめた', holdMs:2500, t:'灯台と、音符と……下から、大きなお口でつ', portFx:'note', bq0Se:['glass'] },
{ who:'atsu', e:'excited', t:'そのしっぽ、沖に住んでるバルカだ！ 子どものころ、背中に乗りたかったやつ笑' },
{ who:'kiki', e:'troubled', fxText:'黒い雲から引いた線が、バルカの口へ、まっすぐ下りている', holdMs:2700, t:'歌は、天へ集められるはずでつ。見張り塔で、そう書きました。……でも、この線は、海の底で止まっていまつ。運ぶ途中で、バルカさんが飲んでしまったんでつ', mood:{ atsu:'surprise' } },
{ who:'mua', e:'excited', t:'ってことは、まだ天まで行ってない！ 海の底なら、取りに行けるぢゃん！', stand:['mua','npc_mia'] },
```

### ボスの前　守ってくれていた

```js
{ bg:'bq2_lighthouse_day', bgm:'boss', who:'mua', e:'troubled', fxText:'ミーアがもう1枚、絵を描いた。灯台を、丸い渦がぐるりと包んでいる', holdMs:3000, t:'渦が、灯台をぎゅってしてる……。番人さん、ミーアを守ってくれてたの？', stand:['mua','npc_mia'] },
{ who:'takt', e:'normal', t:'守りを終える合図が、歌だったのでしょう。歌が消えて、いつやめればよいか、分からなくなったのですね' },
{ who:'mua', e:'troubled', t:'まじめかっ！ ……ずっとひとりで、がんばってたんだ' },
```

続いて、投げ輪を受け取る場面。

### 終わり　守るのを、代わる

```js
{ bg:'bq2_lighthouse_day', bgm:'calm', who:'mua', e:'happy', fxText:'渦がほどけた。小さな水たまりの上で、番人は、ずれた王冠をかぶり直した', holdMs:3100, t:'守ってくれて、ありがと。今日からは、あたしたちもいるからね', portFx:'keeper', portArt:'port_keeper', stand:['mua'], pose:{ mua:'normal' } },
{ who:'takt', e:'normal', fxText:'番人は胸を張って、もう一度だけ、長々と唱えた', holdMs:2400, t:'「夜明けよ海を照らせ」……いまのは、技ではなく、ごあいさつのようです', portFx:'keeper', portArt:'port_keeper', stand:['mua'] },
{ who:'mua', e:'happy', t:'あいさつまで必殺技ｗ', portFx:'keeper', portArt:'port_keeper', stand:['mua'], pose:{ mua:'excited' } },
{ who:'kiki', e:'troubled', fxText:'渦の消えた床に、黒い紙の切れはし。ふちが、細い糸でていねいに縫ってある', holdMs:3100, t:'見張り塔の、あの煙と同じ黒でつ。……でも、どうして、縫ってあるんでつかね', stand:['kiki','npc_mia'] },
{ who:'mua', e:'troubled', fxText:'ミーアが沖を指さした。霧の中で、船の明かりがひとつ、またたいている', holdMs:3000, t:'船のみんなに「ここだよ」って伝えたいんだね', stand:['mua','npc_mia'] },
{ who:'mua', e:'troubled', fxText:'窓の下に、冷めきったお茶。ミーアは笑って、また手を振りはじめた', holdMs:2900, t:'……ねえ、ミーア。最後に座ったの、いつ？' },
{ who:'mua', e:'excited', t:'歌、あたしたちが取ってくる！ ……海の底って、船がいるよね？', stand:['mua','npc_mia'] },
{ who:'atsu', e:'happy', t:'船のことなら、うちの宿で聞こ。泊まる人の半分、船乗りだから笑', stand:['atsu','npc_mia'] },
```

## 第3話「布団の高い音」

### 題の札

```js
{ bg:'bq2_harbor_inn', bgm:'bright', band:true, fxText:'第2章 港町ミナトーン\n第3話 布団の高い音', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　布団が通る

```js
{ bg:'bq2_harbor_inn', bgm:'bright', who:'atsu', e:'surprise', fxText:'宿の前の通り。布団の山が、のしのしと、一行の前を横切っていった', holdMs:2900, t:'……いま、うちの布団が歩いてった笑', stand:['atsu','npc_inn'], bq0Se:['steps'] },
{ who:'npc_inn', e:'happy', fxText:'てっぺんで、エプロン姿のおじさんが手を振っている', holdMs:2500, t:'おう、あつ！ 遅かったな。ちょうどいいとこに帰ってきた' },
{ who:'atsu', e:'surprise', t:'父ちゃん、乗ったまま普通にしゃべんないで！笑' },
{ who:'npc_inn', e:'surprise', fxText:'山からこぼれた枕を、小さな手下たちが、くわえて走りだした', holdMs:2800, t:'降りられねえんだ！ そっちの枕も頼む、持ってかれちまう！' },
{ who:'mua', e:'excited', t:'お客さんの枕ぢゃん！ {name}、受け止めて！', stand:['mua','atsu'] },
```

### 地図の1行

```js
1階:  { who:'atsu', e:'normal', t:'枕のすみっこに、船の名前が刺しゅうしてあるだろ。あれ、全部うちのお客さん笑' },
4階:  { who:'kiki', e:'surprise', t:'いちばん上に、おじさんごと乗っていまつね……' },
```

### 1戦目の後　枕の名前

```js
{ bg:'bq2_harbor_inn', bgm:'calm', who:'kiki', e:'normal', fxText:'取り返した枕は12個。ひとつずつ、ちがう糸の色', holdMs:2500, t:'枕のすみに、船の名前が縫ってありまつ', stand:['kiki','atsu'] },
{ who:'atsu', e:'happy', t:'全部うちのお客さん。船が戻ったらすぐ寝られるように、父ちゃん、毎日干してんの。……霧で、乾かないのにさ笑' },
{ who:'npc_inn', e:'happy', fxText:'遠ざかる布団の上から、声だけが返ってきた', holdMs:2300, t:'乾くさ！ ……半分くらいはな！', stand:['atsu','npc_inn'] },
{ who:'mochimaru', e:'happy', fxText:'もちまるが、自分の顔より大きい枕を、ぎゅっと抱えた', holdMs:2600, t:'帰ってくる人の布団は、ふかふかがいいっちー' },
{ who:'mua', e:'normal', fxText:'みゅあは、その枕の端を、ぽんぽんとたたいた', holdMs:2400, t:'……うん。そうだね。帰ってきたら、すぐ寝られるもんね', stand:['mua','atsu'], mood:{ atsu:'normal' } },
{ who:'takt', e:'happy', t:'布団の下に、足が4本見えました。追いかけましょう' },
```

### ボスの前　引く船がない

```js
{ bg:'bq2_harbor_inn', bgm:'boss', who:'npc_inn', e:'normal', fxText:'布団の下から、太い帆綱を巻いた、大きな体がのぞいた', holdMs:2600, t:'こいつは、船を引く力持ちだ。引く船が来ねえもんだから、うちの布団を引いてやがる', portArt:'port_hauler', stand:['npc_inn'] },
{ who:'mua', e:'troubled', t:'お仕事ないと、落ち着かないんだ。……毎日お布団干してる、おじさんみたいぢゃん', portArt:'port_hauler', stand:['mua'] },
{ who:'npc_inn', e:'happy', t:'……ははっ。おれとおんなじか', stand:['mua','npc_inn'] },
```

続いて、爪を受け取る場面。

### 終わり　順番が逆の「おかえり」・宿の夜: 歌の続き

```js
{ bg:'bq2_harbor_inn', bgm:'bright', who:'npc_inn', e:'happy', fxText:'布団の山が、ぼふん、と崩れた。おじさんが、あつの足もとまで転がってきた', holdMs:3100, t:'ふう。……おかえり、あつ', stand:['atsu','npc_inn'], bq0Se:['cloth'], mood:{ atsu:'surprise' } },
{ who:'atsu', e:'happy', t:'……ただいま。ふつう、これ最初にやるやつ笑' },
{ who:'mua', e:'excited', fxText:'力持ちが、しょんぼりと綱を引きずって、帰ろうとしている', holdMs:2700, t:'待って待って！ 船、ぜったい連れて帰るから。そしたら、いちばんに引いてよ！', stand:['mua','kiki'], mood:{ mua:'troubled', kiki:'troubled' } },
{ who:'kiki', e:'happy', fxText:'力持ちの耳が、ぴんと立った。綱を巻き直して、桟橋へ、まっすぐ駆けていく', holdMs:3100, t:'約束、書いておきまつね。「いちばんに引く」♪' },
{ bg:'bq2_inn_room_night', bgm:'calm', who:'atsu', e:'excited', fxText:'夜。あつがベッドの横で、大きく息を吸った', holdMs:2300, t:'見てて、父ちゃん。俺、最後まで歌えるようになったから笑', cut:'slide', stand:['atsu','npc_inn'] },
{ who:'atsu', e:'happy', t:'チャララ〜ラ〜ラ〜、ララ〜ン！' },
{ who:'mua', e:'happy', t:'今日も歌いきった！ えらい👏', stand:['mua','atsu'] },
{ who:'npc_inn', e:'wink', fxText:'父が、エプロンのひもを、きゅっと締め直した', holdMs:2400, t:'やるじゃねえか。……で、ここからが2番だ。チャララ〜ラ〜ラ〜、ララ〜〜ン♪', stand:['atsu','npc_inn'] },
{ who:'mua', e:'surprise', t:'2番あったの！？ しかも、高いとこ、まぢできれい……！', stand:['mua','npc_inn'] },
{ who:'atsu', e:'surprise', t:'……俺、ずっと半分だけ歌ってたの！？笑 ……あ、そうだ。父ちゃん、船って、どこで借りられる？', stand:['atsu','npc_inn'] },
{ who:'npc_inn', e:'normal', fxText:'父は宿帳を閉じて、窓の外の霧を見た', holdMs:2200, t:'船か。明日、桟橋の漁師に聞いてみな', mood:{ atsu:'normal' } },
{ who:'npc_inn', e:'troubled', t:'沖の連中の水は、あと2日ぶんだ。……頼んだぞ', mood:{ atsu:'troubled' } },
{ who:'mua', e:'troubled', fxText:'父は、窓辺に小さな明かりをひとつ置いた', holdMs:2300, t:'……それ、消さないで寝るの？', stand:['mua','npc_inn'] },
{ who:'npc_inn', e:'troubled', t:'ああ。帰ってくるやつが、迷わねえようにな', portFx:'lamp' },
{ who:'mua', e:'happy', fxText:'みゅあは布団の中から、その明かりを、少しだけ長く見ていた', holdMs:2800, t:'……うん。いいね、それ', stand:[] },
```

## 第4話「ぐるり港めぐり」

### 題の札

```js
{ bg:'bq2_pier', bgm:'bright', band:true, fxText:'第2章 港町ミナトーン\n第4話 ぐるり港めぐり', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　同じ2か所

```js
{ bg:'bq2_pier', bgm:'bright', who:'npc_net', e:'normal', fxText:'朝の桟橋。漁師の横で、片方だけの長ぐつが干してある', holdMs:2600, t:'船なら貸すよ。霧が晴れたらな。灯台で歌ってもらっといで', cut:'slide', stand:['mua','npc_net'] },
{ bg:'bq2_lighthouse_day', who:'mua', e:'surprise', fxText:'灯台。ミーアが窓の絵の、大きなお口を指さす', holdMs:2400, t:'霧を晴らすのは歌で、歌を取りに行くのは、船で……あれ？', cut:'slide', stand:['mua'] },
{ bg:'bq2_pier', who:'npc_net', e:'normal', fxText:'桟橋。漁師が、さっきと同じ角度で灯台を指さす', holdMs:2400, t:'船なら貸すよ。霧が晴れたらな', cut:'slide', stand:['mua','npc_net'] },
{ who:'mua', e:'happy', t:'ねえこれ、ぐるぐる回ってない？ この先の会話、あたし全部言えるんだけどｗ', pose:{ mua:'wink' } },
{ who:'dra', e:'excited', fxText:'また海に飛びこんだドラが、びしょぬれで桟橋によじのぼった', holdMs:2800, t:'待てい！ おでに任せろ。逆から回れば、きっと違うからな！', stand:['mua'], mood:{ mua:'surprise' } },
{ bg:'bq2_lighthouse_day', who:'takt', e:'troubled', fxText:'ドラは灯台へ走り、桟橋へ走り、また灯台へ走っていった', holdMs:2700, t:'……逆から回っても、同じ2か所ですよね。船のほかに、海の底へ行く道はないのでしょうか。あちらの図書館で調べませんか', cut:'slide', stand:['mua'] },
```

### 地図の1行

```js
1階:  { who:'kiki', e:'normal', t:'返す本はこちらでつ。あ、それは貸し出しの帳面でつ！' },
4階:  { who:'atsu', e:'surprise', t:'本棚のすき間に、青い花びら見えてる笑' },
```

### 1戦目の後　しおりの事件

```js
{ bg:'bq2_library', bgm:'calm', who:'sorashido', e:'troubled', fxText:'図書館。本の山の向こうで、だれかが頭を抱えている', holdMs:2500, t:'困りました……。本のしおりが、全部抜かれてるんです。どこまで読んだか、もう誰にもわかりません・・・！', stand:['mua','sorashido'] },
{ who:'mua', e:'happy', t:'事件が地味ｗ', pose:{ mua:'excited' } },
{ who:'sorashido', e:'excited', t:'地味じゃないです！ 今朝だけで412枚ですよ・・・！' },
{ who:'watson', e:'normal', t:'記録しました。413枚です' },
{ who:'sorashido', e:'surprise', t:'いま1枚抜かれましたね！？', bq0Se:['cloth'] },
{ who:'atsu', e:'wink', t:'本棚のすき間に、青い花びら見えてる笑' },
```

### ボスの前　最初から読んで

```js
{ bg:'bq2_library', bgm:'boss', who:'sorashido', e:'normal', fxText:'青い花が、抜いたしおりを、大事そうに葉のあいだへ並べている', holdMs:2800, t:'この図書館、歌つきの朗読会があったんです。あの花さん、いつも、いちばん前で聞いてました', portArt:'port_flower', stand:['sorashido'] },
{ who:'takt', e:'troubled', t:'しおりが無ければ、読む人は、最初から読み直しますね', portArt:'port_flower', stand:['sorashido'] },
{ who:'mua', e:'normal', fxText:'みゅあが、少しだけ笑った', holdMs:1900, t:'……もう一回、最初から読んでほしいんだ', stand:['mua','sorashido'] },
```

続いて、魔導書を受け取る場面。

### 終わり　いちばん前の席

```js
{ bg:'bq2_library', bgm:'bright', who:'sorashido', e:'happy', fxText:'飛び出したしおりを、{name}が開いた本でぱたんとはさんだ', holdMs:2900, t:'お見事です笑 自分、この図書館の攻略本係のソラシドです。こっちは記録係のワトソンくん', stand:['mua','sorashido'], bq0Se:['knock'] },
{ who:'watson', e:'normal', t:'記録しました。灯台、桟橋、灯台、桟橋、灯台……' },
{ who:'mua', e:'surprise', t:'ずっと見てたの！？ｗ' },
{ who:'sorashido', e:'excited', t:'バルカの弱点は3つです。潮を吹いた直後、左のひれの下、それと低い音を長くのばすこと・・・！' },
{ who:'mua', e:'surprise', t:'待って待って！ まだ海の底への行き方もわかってないんだけどｗ' },
{ who:'sorashido', e:'troubled', t:'あ……行き方のページ、空欄でした笑 じゃあ、自分も書きに行きます・・・！' },
{ who:'mua', e:'excited', t:'船じゃない行き方、一緒に探そ！', stand:['mua','sorashido'] },
{ band:true, fxText:'仲間加入　ソラシド', holdMs:1950, mood:{ mua:'happy', sorashido:'happy' } },
{ who:'mua', e:'normal', fxText:'花が、しおりを1枚、そっとソラシドの前に置いた', holdMs:2500, t:'ね、読んであげて。最初から', portArt:'port_flower', stand:['sorashido'], mood:{ sorashido:'normal' } },
{ who:'sorashido', e:'normal', t:'「むかし、港の図書館に、歌の好きな花がいました」', portArt:'port_flower', stand:['sorashido'] },
{ who:'kiki', e:'troubled', t:'その本、そんなお話でしたっけ', stand:['kiki','sorashido'] },
{ who:'sorashido', e:'happy', fxText:'花は目を閉じて、いちばん前の席で、最後まで聞いていた', holdMs:2700, t:'……いま作りました笑', portArt:'port_flower', stand:['sorashido'] },
```

## 第5話「網にかかった空白」

### 題の札

```js
{ bg:'bq2_library', bgm:'bright', band:true, fxText:'第2章 港町ミナトーン\n第5話 網にかかった空白', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　泡めがね

```js
{ bg:'bq2_library', bgm:'bright', who:'issa', e:'excited', fxText:'その日の昼。図書館の窓に丸い筒を当てて、見覚えのある人が手を振っている', holdMs:2900, t:'やあやあ！ ぼくの「泡めがね」、ちょっとのぞいてみて！', stand:['mua'] },
{ who:'issa', e:'normal', fxText:'筒の中、バルカの泡の中で、音符がくるりと回った', holdMs:2500, t:'黒い線にくっついた歌が、泡に包まれてるんだ。だから外まで響かないんだね', portFx:'note', bq0Se:['bubble'] },
{ who:'issa', e:'troubled', t:'消えないで、ずっと回ってる。……昔、あの人が欲しがってたのは、こういうのかなぁ' },
{ who:'mua', e:'troubled', fxText:'みゅあは、筒からなかなか目をはなさなかった', holdMs:2400, t:'……でも、だれにも聞こえないんだよね' },
{ who:'takt', e:'normal', t:'博士、筒からネジが1本転がりましたよ' },
{ who:'issa', e:'happy', t:'予備ができたってことだね！ ……おや、桟橋の網に、何か光ってるぞ' },
```

### 地図の1行

```js
1階:  { who:'mua', e:'normal', t:'ぬれた紙は、はしっこからそーっとね。あつ、くしゃみ禁止！' },
4階:  { who:'kiki', e:'surprise', t:'網の結び目が、勝手に踊りだしました！' },
```

### 1戦目の後　船の絵

```js
{ bg:'bq2_pier', bgm:'calm', who:'npc_net', e:'normal', t:'干してみたら楽譜でさ。ぬれて、端っこが網の目みたいになっちまった。だれのだろうな', stand:['kiki','npc_net'] },
{ who:'kiki', e:'happy', fxText:'網の目に見えたのは、たくさんの小さな船の絵だった', holdMs:2500, t:'これ、ミーアさんの楽譜でつ。船が帰るたびに、1そうずつ描き足してありまつ。……私の記録帳と、おんなじでつ♪' },
{ who:'atsu', e:'troubled', t:'最後の1そう、まだ帆が描いてない。……沖で待ってる船のぶんだ…', stand:['kiki','atsu'], mood:{ kiki:'troubled' } },
{ who:'kiki', e:'surprise', t:'網の結び目が、勝手に踊りだしました！', mood:{ atsu:'surprise' } },
```

### ボスの前　ひとりの拍子

```js
{ bg:'bq2_pier', bgm:'boss', who:'npc_net', e:'normal', fxText:'網の真ん中で、緑の傘がくるくる回っている', holdMs:2300, t:'ありゃ、網目の踊り手だ。おれたちが網を引く歌に合わせて、毎朝踊ってくれてたのさ', stand:['mua','npc_net'] },
{ who:'atsu', e:'surprise', t:'拍子とるたびに、網がきつくなってる笑 急いで！' },
{ who:'mua', e:'troubled', t:'歌がないから、自分で拍子とってるんだ。……ひとりだと、力入りすぎちゃうよね' },
```

続いて、ばちを受け取る場面。

### 終わり　沖へのびる綱

```js
{ bg:'bq2_pier', bgm:'field', who:'mua', e:'excited', fxText:'網がほどけた。踊り手は、{name}のばちに合わせて、最後のひと回りをゆっくり踊った', holdMs:3500, t:'じょうずー！👏 歌がもどったら、また朝に踊ってね', portFx:'splash', stand:['mua','npc_net'], bq0Se:['splashFar'] },
{ who:'npc_net', e:'normal', fxText:'踊り手の傘が、海を指した。沖の船から長い綱がのびて、灯台の下の輪につながっている', holdMs:3400, t:'あれは昔の引き綱さ。霧の日は、手でたぐって船を港まで引いたもんだ' },
{ who:'sorashido', e:'excited', t:'船のページに書き足します・・・！ 歩いて行ける所まで、まずは綱を追いましょう', stand:['mua','sorashido'] },
{ who:'watson', e:'normal', t:'記録しました。引き綱、灯台の下から、沖へ' },
{ who:'mua', e:'happy', t:'綱があれば、霧でも船と手つなげるぢゃん！ ……それに、綱をたどれば、船が無くても海の底に行けるかも！' },
{ bg:'bq2_lighthouse_day', who:'mua', e:'troubled', fxText:'楽譜を灯台へ届けた。ミーアは、帆のない船を指でなぞって、うなずいた', holdMs:3000, t:'……この船、待ってるんだね', stand:['mua','npc_mia'] },
```

## 第6話「手のひらの返事」

### 題の札

```js
{ bg:'bq2_breakwater_dawn', bgm:'field', band:true, fxText:'第2章 港町ミナトーン\n第6話 手のひらの返事', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　昨日のことみたいな昔

```js
{ bg:'bq2_breakwater_dawn', bgm:'field', who:'sorashido', e:'normal', fxText:'綱の途中に、固い結び目。その先は、岩場の穴へ下りている', holdMs:2700, t:'記録だと、この引き綱は、昔の海底通路の手すりもかねていたそうです', stand:['atsu','sorashido'] },
{ who:'atsu', e:'happy', t:'昔って、どれくらい昔？笑' },
{ who:'watson', e:'normal', t:'宿のご主人が、あつさんくらいのころです' },
{ who:'npc_inn', e:'happy', t:'おいおい、昨日のことみたいに覚えてるぞ。入り口は、引き潮のあいだだけ開くんだ', stand:['atsu','npc_inn'] },
{ who:'atsu', e:'surprise', t:'父ちゃん、なんで先に言わないの！？笑' },
{ who:'npc_inn', e:'happy', t:'船のことしか、聞かれてねえからな' },
{ who:'kiki', e:'surprise', t:'綱がふるえていまつ。向こうから、だれかが引っぱっていまつね' },
```

### 地図の1行

```js
1階:  { who:'takt', e:'normal', t:'手すりの根もとを見ましょう。岩のすき間に、何かいますね' },
4階:  { who:'atsu', e:'troubled', t:'うわ、綱に巻きついて昼寝してる笑' },
```

### 1戦目の後　いちばんに引く

```js
{ bg:'bq2_breakwater_dawn', bgm:'bright', who:'mua', e:'troubled', fxText:'みんなで引いても、結び目は動かない', holdMs:2200, t:'かったーい！ この結び目、びくともしないんだけど💦', stand:['mua','kiki'] },
{ who:'kiki', e:'excited', fxText:'桟橋のほうから、帆綱を巻いた大きな影が、まっすぐ走ってきた', holdMs:2800, t:'力持ちさんでつ！ 「いちばんに引く」……まずは、結び目からでつね♪', portArt:'port_hauler', stand:['kiki'], bq0Se:['steps'] },
{ who:'atsu', e:'surprise', fxText:'力持ちが綱をくわえて、ぐい。結び目は、ひと引きでほどけた', holdMs:2800, t:'早っ！ 俺らのがんばり、なんだったの笑', portArt:'port_hauler', stand:['atsu'] },
{ who:'takt', e:'normal', t:'手すりの根もとを見ましょう。岩のすき間に、何かいますね', portArt:'port_hauler', stand:['atsu'] },
{ who:'atsu', e:'happy', t:'うわ、綱に巻きついて昼寝してる笑', portArt:'port_sleeper', stand:['atsu'] },
```

### ボスの前　やっと眠れた

```js
{ bg:'bq2_breakwater_dawn', bgm:'calm', who:'takt', e:'normal', fxText:'張った綱を抱きしめて、番人がすやすや眠っている', holdMs:2500, t:'綱鳴りの番人さんです。綱の鳴る音を、子守歌にしていました。歌が消えてから、ずっと眠れなかったのでしょう', portFx:'breath', portArt:'port_sleeper', stand:['mua'], bq0Se:['breath'] },
{ who:'mua', e:'troubled', t:'やっと寝たとこなの！？ ……起こすの、めっちゃ悪いんだけど', portArt:'port_sleeper', stand:['mua'] },
{ who:'mua', e:'excited', fxText:'番人が、ころんと寝返りを打った。沖の明かりが、いっせいに傾く', holdMs:2900, t:'寝返りで、沖の船まで揺れちゃう！ 起こすよ、{name}！', portArt:'port_sleeper', stand:['mua'], pose:{ mua:'surprise' } },
```

続いて、弓を受け取る場面。

### 終わり　沖からの返事

```js
{ bg:'bq2_breakwater_dawn', bgm:'calm', who:'mua', e:'troubled', fxText:'番人は綱から手をはなすと、大あくびをして岩の上で丸くなった', holdMs:2800, t:'起こしてごめんね。歌がもどったら、子守歌、いちばんに頼んどくから', stand:['mua','kiki'] },
{ who:'kiki', e:'happy', fxText:'綱がまっすぐにのびた。ミーアが短く引くと、しばらくして、沖からも綱が短く一度、引かれた', holdMs:3500, t:'船のみなさんが、お返事してくれました♪', mood:{ mua:'excited' } },
{ bg:'bq2_harbor_inn', who:'watson', e:'normal', fxText:'宿の食堂。ワトソンくんが、みんなに順番に質問をしている', holdMs:2700, t:'質問です。みゅあさんは、起こす人ですか。起こされる人ですか', stand:['mua'] },
{ who:'mua', e:'troubled', t:'……どっちも、かな' },
{ who:'mua', e:'normal', t:'あたしね、鐘が鳴るちょっと前に目がさめても、布団の中で待ってたんだ。鳴ってから起きるのが、好きだったの' },
{ who:'watson', e:'happy', t:'記録しました。……この項目は、だいじに保存します' },
{ who:'npc_inn', e:'happy', t:'次の引き潮は明け方だ。鐘が鳴らねえなら、おれが起こしてやるよ', stand:['atsu','npc_inn'] },
{ who:'mua', e:'normal', t:'明け方だね。船の水も、明日まで……。ぜったい、間に合わせる！', stand:['mua','npc_inn'] },
{ who:'atsu', e:'happy', t:'父ちゃんの歌で起こされると、また寝ちゃうから気をつけて笑' },
```

## 第7話「眠らない窓」

### 題の札

```js
{ bg:'bq2_inn_room_night', bgm:'calm', band:true, fxText:'第2章 港町ミナトーン\n第7話 眠らない窓', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　冷めたお茶

```js
{ bg:'bq2_inn_room_night', bgm:'calm', who:'mua', e:'troubled', fxText:'夜中。{name}の布団の上を、灯台の細い光が行ったり来たりしている', holdMs:3100, t:'……起きてる？ ミーア、まだあそこに立ってるよ', portFx:'beacon', stand:['mua'] },
{ bg:'bq2_lighthouse_night', who:'kiki', e:'troubled', fxText:'灯台の階段。冷めたお茶と、乾いたパン。紙は、きちんとたたんで置いてある', holdMs:3100, t:'「代わります」って書いた紙、読んでくれたはずなんでつけど……', stand:['kiki','npc_mia'] },
{ who:'mochimaru', e:'happy', fxText:'もちまるがカップを両手で包む。みゅあも、上から手を重ねた', holdMs:2800, t:'ぼくたちで、もういっぺん、あっためるっちー' },
{ who:'takt', e:'normal', t:'窓の取っ手に、細い弦が絡んでいますね。これでは、窓が開きません' },
```

### 地図の1行

```js
1階:  { who:'mua', e:'normal', t:'あたし、お茶いれ直してく。先に上がってて〜' },
4階:  { who:'kiki', e:'troubled', t:'風が吹くたびに、弦が泣いているみたいでつ' },
```

### 1戦目の後　座らない人

```js
{ bg:'bq2_lighthouse_night', bgm:'calm', who:'mua', e:'normal', fxText:'沖の明かりが消えるたび、ミーアは背のびをする', holdMs:2400, t:'ミーア、代わるよ。ちょっとだけ座ろ？', stand:['mua','npc_mia'] },
{ who:'atsu', e:'troubled', fxText:'ミーアは首を横に振って、また手を振りはじめた', holdMs:2400, t:'……座れないんじゃなくて、座らないんだ。なんでだろ…', mood:{ mua:'troubled' } },
{ who:'kiki', e:'troubled', t:'この椅子、ほこりがたまっていまつ。……何日も、だれも座っていないんでつね' },
{ who:'kiki', e:'troubled', t:'風が吹くたびに、弦が泣いているみたいでつ' },
```

### ボスの前　歌の続き

```js
{ bg:'bq2_lighthouse_night', bgm:'farewell', who:'takt', e:'normal', fxText:'窓辺の弦守り。弦が、ふるえては止まる。いつも、同じ所で', holdMs:2700, t:'あの竪琴、歌の出だしを何度も探しています。続きを弾いてあげましょう', portArt:'port_harp', stand:['mua'], bq0Se:['strings'] },
{ who:'mua', e:'troubled', fxText:'みゅあは、弦の止まる所を、じっと見ていた', holdMs:2300, t:'……続き、ひとりだと出てこない時、あるよね', portArt:'port_harp', stand:['mua'] },
{ who:'sorashido', e:'excited', t:'立ってるみんなで、ひと節ずつ！ 同じラウンドに、ひとりずつ攻撃です・・・！', portArt:'port_harp', stand:['sorashido'] },
{ band:true, fxText:'解除条件　同じラウンドに生存者全員が攻撃（回復・支援を除く）', holdMs:3050, portArt:'port_harp', stand:['sorashido'] },
```

### 終わり　せーの

```js
{ bg:'bq2_lighthouse_night', bgm:'__silence_bgm__', band:true, fxText:'窓が開いた。ミーアが手袋を外して、窓のくもりに字を書く', holdMs:2850, stand:['npc_mia'], bq0Se:['window'] },
{ band:true, fxText:'「さいしょの夜　わたしがすわったら　あの子も手をふるのをやめたの」', holdMs:3150, portFx:'window' },
{ who:'atsu', e:'surprise', fxText:'沖の船の小さな窓。いすによじのぼった子どもが、白いハンカチを振っている', holdMs:3100, t:'……いる。いちばん奥の、ちっちゃい船だ…' },
{ band:true, fxText:'「わたしが立つと　あの子も立つの」', holdMs:2350, portFx:'window' },
{ who:'mua', e:'normal', t:'……ぢゃあ、みんなでいっしょに座ろ。せーので', stand:[] },
{ bgm:'farewell', who:'kiki', e:'happy', fxText:'{name}が椅子を並べた。せーので、みんなで腰を下ろす。沖のハンカチも、すとんと下がった', holdMs:3600, t:'見えまつ。座っても、ちゃんと見えていまつよ' },
{ who:'mochimaru', e:'happy', fxText:'ミーアは、やっとパンをちぎった。手袋の片方を、{name}のひざに置いたまま', holdMs:3300, t:'お茶、あったかいうちに飲むっちー' },
{ who:'kiki', e:'happy', t:'村の宿で探したのは、赤い手袋。今度は白でつね。……返す日も、書けるようにしておきまつ♪' },
{ band:true, fxText:'預かり物　白い手袋（片方）', holdMs:2150, portFx:'glove' },
```

## 第8話「潮がひらく道」

### 題の札

```js
{ bg:'bq2_inn_room_night', bgm:'__silence_bgm__', band:true, fxText:'第2章 港町ミナトーン\n第8話 潮がひらく道', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　口の鐘

```js
{ bg:'bq2_inn_room_night', bgm:'__silence_bgm__', who:'npc_inn', e:'excited', fxText:'明け方。鐘は鳴らない。かわりに、宿の廊下に声がひびいた', holdMs:2700, t:'カーン、カーン……起きろー！', portFx:'night', stand:['mua','npc_inn'], mood:{ mua:'surprise' } },
{ bgm:'bright', who:'mua', e:'happy', t:'……ふふ、鐘の代わりだ。起きた起きた〜♪', bq0Se:['window'], pose:{ mua:'excited' } },
{ who:'takt', e:'normal', t:'今日が、3日目です。潮が満ちる前に通路を抜けて、歌を取り戻しましょう', stand:['mua'], mood:{ mua:'normal' } },
{ bg:'bq2_breakwater_dawn', who:'atsu', e:'happy', fxText:'潮が引いた岩場の下に、ガラス張りの通路が現れた', holdMs:2500, t:'父ちゃんが「海の下まで窓ふきに行く」って言ってたの、ほんとだった笑', cut:'slide', stand:['atsu','sorashido'] },
{ who:'sorashido', e:'happy', t:'入り口の幅、測りました。ドラさんの肩幅と、ちょうど同じです・・・！' },
{ who:'dra', e:'excited', t:'おでが先に確かめてきたからな！ この先は……宿だった！', stand:['atsu'] },
{ who:'takt', e:'troubled', t:'それは、出口から戻ってきたんですよね' },
```

### 地図の1行

```js
1階:  { who:'kiki', e:'normal', t:'天井のお魚さん、私たちと並んで泳いでいまつね♪' },
4階:  { who:'mua', e:'surprise', t:'あの門、波が引いたら閉まっちゃうぢゃん！' },
```

### 1戦目の後　一本道

```js
{ bg:'bq2_undersea_passage', bgm:'calm', who:'takt', e:'normal', t:'ご安心ください。今度こそ、一本道です。……右です', stand:['mua','kiki'] },
{ who:'mua', e:'happy', fxText:'ガラスの向こうで、魚が1匹、首をかしげた', holdMs:2300, t:'右、壁！ｗ', pose:{ mua:'excited' } },
{ who:'kiki', e:'happy', t:'天井のお魚さん、私たちと並んで泳いでいまつね♪' },
{ who:'mua', e:'happy', fxText:'{name}が白い手袋をはめて、綱を引く。灯台から、短い返事', holdMs:2900, t:'ミーア、起きてる？ ……あ、返事きた！', pose:{ mua:'excited' } },
{ who:'mua', e:'surprise', t:'あの門、波が引いたら閉まっちゃうぢゃん！', mood:{ kiki:'surprise' } },
```

### ボスの前　ずっと数えていた

```js
{ bg:'bq2_undersea_passage', bgm:'boss', who:'sorashido', e:'normal', fxText:'三つまたの矛を持った門番が、指を折る。1、2、3、4、くるっ', holdMs:2900, t:'歌に合わせて、門を開けていた門番さんです。歌が消えてからは、ずっと自分で数えてるんですね', portArt:'port_gate', stand:['sorashido'] },
{ who:'mua', e:'troubled', t:'休まないで、ずっと！？ ……この町、がんばりすぎの人ばっかりぢゃん', portArt:'port_gate', stand:['mua'] },
{ who:'sorashido', e:'excited', t:'次の波まで、あと4拍です。門番さんがくるっと回ったら、それが合図・・・！', portArt:'port_gate', stand:['sorashido'] },
```

続いて、杖を受け取る場面。

### 終わり　声ののびる広間

```js
{ bg:'bq2_undersea_hall', bgm:'__silence_bgm__', who:'watson', e:'normal', fxText:'門が開いた。門番は指を折るのをやめて、ふう、と長い息をついた', holdMs:2900, t:'数えるのは、記録係が代わります。1、2、3、4', stand:['mua'], bq0Se:['window'] },
{ who:'mua', e:'normal', fxText:'門の先は、海の底の丸い広間。天井のガラスに、船ほどもある大きな影が映っている', holdMs:3300, t:'むー♪ ……あれ、ここ、声がよくのびる', portArt:'port_shadow', stand:['mua'] },
{ band:true, fxText:'木のタクトが、みゅあの鼻歌の終わりに合わせて、小さな輪を描いた。だれも気づかなかった', holdMs:3650, stand:[] },
{ bg:'bq0_mua_room', band:true, fxText:'お父さんが布団をかけ直す。みゅあは、その袖をつまんでいた', holdMs:2800, memory:true, figOut:true, bq0Se:['cloth'] },
{ bg:'bq2_undersea_hall', who:'mua', e:'troubled', fxText:'みゅあは、いつのまにか、自分の袖をつまんでいた', holdMs:2500, t:'……なんでもない。行こ', stand:['mua'] },
{ who:'atsu', e:'surprise', t:'……向こうのガラスに黒い線貼ってるの、だれ？', stand:['mua','atsu'], mood:{ mua:'surprise' } },
{ bgm:'tense', who:'npc_minion', e:'troubled', fxText:'白い仮面が振り返る。足もとから、灯台のほうへ黒い線が走った', holdMs:2800, t:'……見た？ 見なかったことに、してくれない？', stand:['mua','npc_minion'] },
```

## 第9話「消さない印」

### 題の札

```js
{ bg:'bq2_undersea_hall', bgm:'tense', band:true, fxText:'第2章 港町ミナトーン\n第9話 消さない印', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　ていねいな縫い目

```js
{ bg:'bq2_undersea_hall', bgm:'tense', who:'npc_minion', e:'troubled', t:'そこ、踏まないでよ。せっかく、歌をしまう袋を縫ったんだから', stand:['kiki','npc_minion'] },
{ who:'kiki', e:'happy', fxText:'ききが、黒い紙の切れはしを取り出して、糸のそばに並べた', holdMs:2700, t:'灯台で拾った紙と、同じ縫い目でつ。……とっても、ていねいでつ', mood:{ kiki:'normal' } },
{ who:'npc_minion', e:'troubled', t:'……ほめても、返さないからね' },
{ who:'takt', e:'normal', t:'楽団の方ですよね。楽器は、もう配られましたか' },
{ who:'npc_minion', e:'troubled', t:'弓だけ。弦は、歌がそろってからだって', portFx:'bow', stand:[] },
{ who:'mua', e:'surprise', t:'弓だけ！？ それで縫い物してんの！？ｗ', stand:['mua'] },
```

### 地図の1行

```js
1階:  { who:'takt', e:'normal', t:'糸をたどりましょう。向こうの端は、あの人の弓ですね' },
4階:  { who:'atsu', e:'surprise', t:'あいつ、自分の足まで縫いつけてる笑' },
```

### 1戦目の後　息をこらえている

```js
{ bg:'bq2_undersea_hall', bgm:'__silence_bgm__', who:'kiki', e:'surprise', fxText:'ガラスの向こうで、バルカが、口をぎゅっと閉じている', holdMs:2600, t:'バルカさんのお口の泡に、同じ縫い目がありまつ！', portArt:'port_whale', stand:['kiki'] },
{ who:'npc_minion', e:'troubled', t:'せっかく集めたのに、ひと息ごとにこぼれちゃうんだもん。だから縫ったの', portFx:'binding', stand:['kiki','npc_minion'], mood:{ kiki:'troubled' } },
{ who:'mua', e:'troubled', t:'それで、バルカはずっと息こらえてるの……？', portArt:'port_whale', stand:['mua'] },
{ who:'sorashido', e:'surprise', fxText:'バルカの左のひれが、ガラスをこする。ひれの陰に、黒い糸の結び目がのぞいた', holdMs:3200, t:'攻略本の絵と違います……。本の絵のひれの下には、何も描いてないのに', portArt:'port_knot', stand:['sorashido'], bq0Se:['glass'] },
{ who:'takt', e:'normal', t:'糸をたどりましょう。向こうの端は、あの人の弓ですね', portArt:'port_knot', stand:['sorashido'] },
{ who:'atsu', e:'happy', t:'あいつ、自分の足まで縫いつけてる笑', portFx:'binding', stand:['atsu','npc_minion'] },
```

### ボスの前　おしまいが来たら

```js
{ bg:'bq2_undersea_hall', bgm:'boss', who:'npc_minion', e:'troubled', fxText:'団員は、縫いつけた足のまま、歌の袋を抱きしめた', holdMs:2500, t:'しまっておけば、歌の最後は来ないでしょ。おしまいが来たら、さみしいでしょ', portFx:'binding', stand:['mua','npc_minion'] },
{ bgm:'__silence_bgm__', who:'mua', e:'troubled', fxText:'みゅあは、すぐには答えなかった', holdMs:2800, t:'……うん。さみしいよ。すっごく' },
{ bgm:'boss', who:'mua', e:'normal', t:'……あたしは、最後まで聴いてから「もう1回！」って言いたいよ' },
{ who:'sorashido', e:'excited', t:'技を1つ、縫いとめてくるはずです。でも、残りの技で行けます・・・！' },
```

### 終わり　ほどき方

```js
{ bg:'bq2_undersea_hall', bgm:'calm', who:'npc_minion', e:'surprise', fxText:'足の糸がほどけた。弓からも糸が外れた。ガラスの向こう、バルカの左のひれの下には、まだ黒い結び目がひとつ', holdMs:4000, t:'……もう1回って、言ってもいいの？ 終わったのに？', portFx:'loosen', stand:['mua','npc_minion'] },
{ who:'mua', e:'happy', t:'言う言う！ 終わったから言うの♪' },
{ who:'npc_minion', e:'normal', fxText:'団員は床の糸を巻き、暗がりへ帰りかけて、一度だけ振り返った', holdMs:2800, t:'……ひれのとこ、右の糸から引いてね。左からだと、痛いから', portArt:'port_knot', stand:['npc_minion'] },
{ who:'sorashido', e:'troubled', t:'「左のひれの下」……弱点じゃなくて、ここが痛かったんですね', portArt:'port_knot', stand:['sorashido'] },
{ who:'sorashido', e:'happy', fxText:'{name}が攻略本の「左のひれ」に丸をつけ、となりに、結び目をほどく順を絵で描き足した', holdMs:3600, t:'なるほど・・・！ 弱点の欄は「手伝ってほしい所」に書き直します笑', portArt:'port_knot', stand:['sorashido'] },
{ who:'atsu', e:'excited', fxText:'引き綱をつたって、宿からかごが届いた。人数ぶんのパンと、いっぱいの水筒', holdMs:3100, t:'父ちゃん……。よし、今度は船のお客さん、全員連れて帰る！笑', stand:['mua','atsu'], mood:{ mua:'excited' } },
{ who:'npc_inn', e:'excited', t:'(引き綱の向こうから、声だけ)おーい！ 船の水は、今日の日暮れまでだぞ！', stand:['atsu'], mood:{ atsu:'surprise' } },
{ who:'mua', e:'excited', t:'間に合わせるよ！ 結び目をほどいて、バルカも、船のみんなも、助けよ！', stand:['mua','atsu'], mood:{ atsu:'excited' } },
```

## 第10話「ただいまの続き」

### 題の札

```js
{ bg:'bq2_undersea_hall', bgm:'field', band:true, fxText:'第2章 港町ミナトーン\n第10話 ただいまの続き', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　低い音、高い音

```js
{ bg:'bq2_undersea_hall', bgm:'field', who:'sorashido', e:'excited', fxText:'丸い広間の天井に、バルカが鼻を寄せる。小さな泡の中で、音符がもがいている', holdMs:3200, t:'潮を吹いたすぐあと、左のひれの下。……あとは、あの結び目ひとつです・・・！', stand:['atsu','sorashido'], mood:{ atsu:'troubled', sorashido:'troubled' } },
{ who:'atsu', e:'excited', t:'低い音を長く、なら俺の出番だ。父ちゃんに鍛えられた笑 ぼぉー……！' },
{ who:'npc_inn', e:'excited', fxText:'引き綱をつたって、宿から、ずっと高い声が重なった', holdMs:2500, t:'2番は、おれだ！ ララ〜〜〜ン♪' },
{ who:'mua', e:'surprise', t:'海の底まで届いてるんだけど！？ おじさん、すごっｗ', stand:['mua','kiki'], mood:{ kiki:'surprise' } },
{ who:'kiki', e:'happy', t:'綱の向こうで、船のみなさんも拍をとっていまつ♪' },
```

### 地図の1行

```js
1階:  { who:'kiki', e:'normal', t:'綱の向こうで、船のみなさんも拍をとっていまつ♪' },
4階:  { who:'atsu', e:'normal', t:'高いとこは灯台に任せた。俺、下でずっとのばしてるから笑' },
```

### 1戦目の後　ひと休み

```js
{ bg:'bq2_undersea_hall', bgm:'calm', who:'mua', e:'excited', fxText:'白い手袋に、引き綱のふるえが届く。大きく、大きく、ひと休み。灯台からだ', holdMs:3100, t:'ミーアの歌の息つぎだ！ {name}、そのひと休み、空けといて！', portFx:'glove', stand:['mua'] },
{ bgm:'__silence_bgm__', who:'takt', e:'normal', t:'ええ。バルカが息をつける場所です。わたくしも、そこで止まります' },
{ bgm:'calm', who:'dra', e:'troubled', fxText:'通路の門の向こうから、戸をたたく音', holdMs:2200, t:'開けてくれー！ おでの見せ場だからな！', bq0Se:['knock'], mood:{ mua:'surprise' } },
{ who:'watson', e:'normal', t:'次に開くまで、あと4拍です。……いま、過ぎました。あと4拍です' },
```

### ボスの前　待つ戦い

```js
{ bg:'bq2_undersea_hall', bgm:'boss', who:'mua', e:'excited', fxText:'バルカが、こらえていた息で、ほおをいっぱいにふくらませた', holdMs:2800, t:'もうすぐ潮吹くよ！ {name}、吹いたすぐあと！ ひれの下の、あの糸だよ！', portArt:'port_knot', stand:['mua'] },
{ who:'kiki', e:'normal', t:'結び目は、右からでつ。団員さんが、教えてくれました', portArt:'port_knot', stand:['kiki'] },
{ who:'takt', e:'normal', t:'大きく、大きく、ひと休み。……その、ひと休みに。糸だけを、そっと', portFx:'glove', portArt:'port_knot', stand:['mua'] },
```

### 終わり　おかえりなさい・消した明かり・船出

```js
{ bg:'bq2_undersea_hall', bgm:'__silence_bgm__', who:'takt', e:'happy', fxText:'{name}のタクトが止まる。ひと息ぶんの静けさのあと、ぷくん。泡がはじけて、光るかけらが飛び出した', holdMs:3400, t:'歌のかけら、ふたつ目。「海の旋律」です', portFx:'pearl', stand:[], bq0Se:['pearl'] },
{ bg:'bq2_lighthouse_day', bgm:'sea', who:'npc_mia', e:'happy', fxText:'灯台の窓。ミーアが大きく息を吸う。今度は、港じゅうに声が届いた', holdMs:2900, t:'おかえりなさーい！ ……あっ。歌う前に、言っちゃった', stand:['npc_mia'] },
{ bg:'bq2_harbor_clear', who:'npc_net', e:'excited', fxText:'霧が晴れて、海に色が戻る。力持ちが綱をくわえて、いちばんに船を引いた', holdMs:3100, t:'どの船も「ただいま」だとよ。ははっ、うるせえくらいだ！', portFx:'clear', stand:['atsu','npc_net'], mood:{ atsu:'excited' } },
{ who:'atsu', e:'happy', fxText:'いちばん最後の小さな船が、桟橋に着いた', holdMs:2300, t:'ほら、最後のちっちゃいお客さん、いす持ってきた笑' },
{ bg:'bq2_harbor_clear', band:true, fxText:'白い手袋がミーアの手に戻った。ききが、空けておいた欄に日付を入れた。ミーアは灯台の下で、その子の隣に座って、最後まで歌った', holdMs:4650, portFx:'glove', stand:[] },
{ who:'mua', e:'excited', fxText:'歌が終わる。いちばんに立ち上がったのは、みゅあだった', holdMs:2700, t:'もう1回！！', stand:['mua','npc_mia'], pose:{ mua:'happy' } },
{ bg:'bq2_harbor_inn', bgm:'calm', who:'npc_inn', e:'happy', fxText:'夕方。父が宿帳を閉じて、窓辺の小さな明かりを、ふっと消した', holdMs:2800, t:'……よし。全員、帰ったな', portFx:'night', stand:['mua','npc_inn'] },
{ who:'mua', e:'troubled', fxText:'みゅあは、明かりの消えた窓を、少しだけ長く見ていた', holdMs:3300, t:'……いいなぁ。……あ、なんでもない！ お布団はこぶの手伝う〜！', portFx:'night' },
{ bg:'bq2_harbor_clear', bgm:'title', who:'npc_mia', e:'happy', t:'ねえ。わたしの歌が聞こえなくなるのって、どのあたりかしら。そこまで行って、その先でも歌ってみたいの。連れていってくれる？', cut:'slide', stand:['mua','npc_mia'], mood:{ mua:'excited' } },
{ band:true, fxText:'旅の仲間に加入　ミーア（戦闘への参加なし）', holdMs:2550, mood:{ mua:'happy' } },
{ who:'sorashido', e:'happy', fxText:'バルカが桟橋に背中を寄せ、みんなのぶんだけ、ひれを下げる', holdMs:2800, t:'次は宝箱の島ですね。移動の欄に「背中」って書くの、初めてです笑', stand:['atsu','sorashido'], mood:{ atsu:'happy' } },
{ who:'atsu', e:'excited', fxText:'宿の窓で、父が大きく手を振っている。あつは、灯台が豆つぶになるまで振り返していた', holdMs:3400, t:'父ちゃーん！ 2番、練習しとくからー！笑' },
```

## OUT-章末　画面の前で

```js
{ bg:'monhero_plaza', bgm:'plaza', who:'atsu', e:'happy', fxText:'画面の前で。曲が終わっても、あつが低い音をのばしている', holdMs:2700, t:'……っぷは。ゲームの俺、どこで息してたんだろ笑', frame:'none', stand:[] },
{ who:'kiki', e:'happy', t:'私も、あの窓の子といっしょに座っちゃいました♪' },
{ who:'sorashido', e:'happy', t:'攻略本係とワトソンくん……事件簿のときと、おんなじ組でした・・・！' },
{ who:'mua', e:'normal', t:'ゲームのあたし、鼻歌ばっかりｗ でもミーアの「おかえりなさーい」、まぢ泣けた〜' },
{ who:'momosuke', e:'troubled', t:'で、もも船長は！？ 船ごと出番なくなったんだけど！！ w' },
{ band:true, fxText:'ソフトの箱の裏に、来たときには無かった一行が増えている。「第3章 宝箱の島」', holdMs:3450 },
```
