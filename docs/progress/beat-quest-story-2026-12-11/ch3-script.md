# 第3章「宝箱の島」台本

第21〜30話。章内の札は第1〜10話。第2稿(2027-01-01)で、第2章と同じ「説明の紙が先 → 押すと台詞」の形に書き直した。

- この台本から `node tools/mode/beat-quest-story-build.js --ch 3 --write-data` で本体の `BEAT_QUEST_STORY_CH3` を作る。
- 元の案は、コーデックスの材料(下書きPR #11354 の `script.md` の右の列)。ソラシドの7つの台詞だけ、第2章の口調(「自分」「〜です」)に直した。前の稿は git の履歴にある。
- `second:'foe'` … 2戦目がふつうの敵の時だけ出す行 / `second:'mimic'` … 2戦目がミミックの時だけ出す行。読み返しでは、ふつうの敵の方を出す。
- `tint` … 背景にかける時間の色(`dusk` 夕方 / `night` 夜の外 / `lamp` 夜の部屋)。次に背景が変わるまで続く
- `islandArt` … その話のボスの絵 / `islandFx` … 小道具 / `islandBox` … 箱を向ける遊び(初めての時だけ。読み返しはふつうに送る)。
- `bgm` は、本体が場所の環境音に置き換える(社長 r1226-745)。曲は鳴らない。

## OUT-章の追加　届いたディスク

```js
{ bg:'monhero_plaza', bgm:'plaza', frame:'none', stand:[], bq0Se:['cloth'], who:'kiki', e:'troubled', fxText:'広場のベンチに小さな木箱。底からひもが垂れている', t:'『モンヒロの助手のみなさまへ』。また差出人が書いてないでつ' },
{ who:'atsu', e:'happy', t:'これにディスク入んないでしょ笑' },
{ who:'momosuke', e:'excited', t:'ひも引いたら、ベンチの下から出てきた！！ｗ' },
{ who:'mua', e:'excited', t:'追加のディスク、第3章！ もう宝探し始まってるぢゃん♪' },
{ stand:[], who:'atsu', e:'happy', fxText:'ディスクを入れると、バルカの背中に後ろ向きのあつが映った', t:'ゲームの俺、まだ父ちゃんに手ぇ振ってる笑' },
{ who:'momosuke', e:'excited', t:'宝箱開けたら、ももが出てくるとかない！？♡' },
{ who:'mua', e:'wink', t:'ぢゃあ最初の箱、もも開けてみる？ {name}、続きいこー！' },
{ band:true, bandBig:true, bg:'bq3_beach', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第1話 波打ち際の箱', holdMs:1500 },
```

## 第1話「波打ち際の箱」

### 始まり

```js
{ bg:'bq3_beach', bgm:'field', stand:['atsu', 'npc_mia'], bq0Se:['splashFar'], who:'atsu', e:'troubled', fxText:'バルカが背中を傾けた。あつだけ後ろ向きのまま、砂浜にどすん', t:'いって！ 着くなら着くって言ってよ笑' },
{ who:'npc_mia', e:'happy', t:'着くわよって、あんなに大きな声で歌ったのに' },
{ who:'npc_mia', e:'happy', t:'バルカ、港のみんなによろしくねー！' },
{ stand:['mua', 'atsu'], bq0Se:['cloth'], islandFx:'chest', who:'mua', e:'excited', fxText:'港で黒い糸をほどいた左ひれが大きく振られる。浜には三日月の傷の赤い箱と銀の箱', t:'{name}、赤いの開けていい？ ……薬草、ひとつ！', mood:{ atsu:'excited' } },
{ islandFx:'chest', who:'atsu', e:'happy', t:'じゃあ俺、銀の！ ……こっちもひとつ笑' },
{ stand:['mua', 'atsu'], bq0Se:['splashFar'], who:'mua', e:'surprise', fxText:'鳴らない鈴が揺れた。波に乗った手下が、みんなの荷物をさらっていく', t:'待って、あたしの薬草も入ってる！ 追いかけよ！', mood:{ atsu:'surprise' } },
```

### 1戦目の後

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua', 'kiki'], bq0Se:['cloth'], islandFx:'chest', who:'kiki', e:'normal', fxText:'荷物を引き上げると、3体が船ほどの金の箱を開けた', t:'はしごがありまつね。私、底まで見てきまつ♪', islandBig:true },
{ stand:['mua', 'kiki'], islandFx:'herb', who:'kiki', e:'happy', fxText:'はしごがぐらぐら揺れ、ききの手だけが出た', t:'薬草ひとつでつ', mood:{ mua:'surprise' } },
{ islandFx:'herb', who:'mua', e:'surprise', t:'その大きさで！？ｗ' },
{ stand:['mua', 'atsu'], islandFx:'bell', who:'takt', e:'normal', fxText:'ふたの鈴はまた鳴らず、あつのかばんが横に走りだした', t:'どの箱も、鈴の音がしませんね', mood:{ atsu:'surprise' } },
{ islandFx:'bell', who:'atsu', e:'surprise', t:'てか、俺のかばん、どこ行くの！？' },
{ second:'foe', bg:'bq3_beach', bgm:'calm', stand:['atsu', 'foe2'], bq0Se:['steps'], who:'atsu', e:'troubled', fxText:'かばんを追う足元に、手下が砂をかけてきた', t:'足跡、消えちゃうって！ そこ、どいて！' },
{ second:'mimic', bg:'bq3_beach', bgm:'calm', stand:['atsu', 'foe:BqMimic'], bq0Se:['steps'], who:'atsu', e:'surprise', fxText:'かばんを追う足元で、砂に埋もれた箱が歯をむいた', t:'こっちは俺の足が昼飯かよ！？' },
```

### ボスの前

```js
{ bg:'bq3_beach', bgm:'boss', stand:['atsu'], bq0Se:['bqHeart'], islandArt:'21', who:'atsu', e:'excited', fxText:'砂の壁の向こうで、大ガニがかばんのひもを挟んでいる', t:'それ、みんなの昼飯！ はさみ開いてくれー！' },
{ islandArt:'21', who:'takt', e:'normal', t:'砂が崩れましたら、間を置かずにもう一撃です！' },
```

### 終わり

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['cloth'], who:'mua', e:'happy', fxText:'かばんは戻った。切れた肩ひもで、{name}が金の箱のはしごを結ぶ', t:'荷物、あたしのとこ半分空いてるよ', pose:{ mua:'normal' } },
{ who:'atsu', e:'happy', t:'ひとつ、ふたつ、みっつ。これでぐらぐらしないね笑' },
{ stand:['mua', 'kiki'], bq0Se:['steps'], islandFx:'chest', who:'kiki', e:'surprise', fxText:'赤いふたがすうっと閉じた。小さな裸足の跡が林まで続いている', t:'三日月の傷。さっきの箱でつね', mood:{ mua:'surprise' } },
{ islandFx:'chest', who:'mua', e:'normal', t:'だれが閉めてくれたんだろ。見に行こっか！' },
```

## 第2話「三日月の傷」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_grove', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第2話 三日月の傷', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_grove', bgm:'field', stand:['mua'], bq0Se:['steps'], who:'takt', e:'normal', fxText:'林に一歩入ったみゅあが、くるっと浜へ引き返した', t:'それ、さっきも開けましたよね' },
{ who:'mua', e:'wink', t:'閉まってるとさぁ、もう1回開けたくなんない？ｗ' },
{ bg:'bq3_beach', cut:'slide', bgm:'field', stand:['mua', 'kiki'], bq0Se:['cloth'], islandFx:'herb', who:'mua', e:'surprise', fxText:'右手にはさっきの薬草。赤い箱を開けると、左手にもうひとつ', t:'……増えた！' },
{ islandFx:'herb', who:'kiki', e:'normal', t:'根っこに土が付いてまつね。まだ湿っていまつ' },
{ islandFx:'herb', who:'sorashido', e:'excited', t:'よーし！ 自分が見張ります・・・！' },
{ stand:['mua', 'sorashido'], bq0Se:['steps'], islandFx:'chest', who:'watson', e:'normal', fxText:'ソラシドの背後に楽譜をくわえた箱。林から手下が飛び出した', t:'記録しました。見張りの後ろに、見張りが1名' },
{ islandFx:'chest', who:'mua', e:'surprise', t:'ソラシド、後ろ！ {name}、先に手下を止めよ！' },
```

### 1戦目の後

```js
{ bg:'bq3_grove', bgm:'calm', stand:['mua', 'kiki'], bq0Se:['cloth'], who:'kiki', e:'happy', fxText:'手下を追い払うと、枝の上でピクシーが地図の切れはしを振った', t:'落ち葉の下にも2枚♪ {name}、端を合わせてみてください', mood:{ mua:'excited' } },
{ second:'foe', bg:'bq3_grove', bgm:'calm', stand:['mua', 'foe2'], bq0Se:['steps'], who:'mua', e:'troubled', fxText:'最後の切れはしを手下が踏んでいる', t:'引っぱったら破れちゃう。先にどいてもらお！' },
{ second:'mimic', bg:'bq3_grove', bgm:'calm', stand:['mua', 'foe:BqMimic'], bq0Se:['cloth'], who:'mua', e:'surprise', fxText:'最後の切れはしを挟んだ箱に、歯が並んでいる', t:'楽譜の箱とは別のやつ！ 紙、食べちゃだめー！' },
```

### ボスの前

```js
{ bg:'bq3_grove', bgm:'boss', stand:['mua', 'sorashido'], who:'sorashido', e:'excited', fxText:'3枚を合わせると、浜と林の境に赤いばつ印', t:'自分の計算だと、ここから南に半歩です・・・！' },
{ who:'mua', e:'surprise', t:'……あたしの足の下ぢゃん！' },
{ stand:['mua'], bq0Se:['strings'], islandArt:'22', who:'takt', e:'surprise', fxText:'小箱には薬草ひとつ。その後ろで楽譜が足首に巻きつき、ふたが笑った', t:'さっきの楽譜です！ 歯が見えるまでガッツをためて、一気に！' },
```

### 終わり

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua', 'kiki'], bq0Se:['steps'], islandFx:'herb', who:'sorashido', e:'normal', fxText:'ミミックが逃げた。赤い箱に小さな手が薬草を入れて、ぱたん', t:'足跡がふた筋。行きも帰りも、はだしです・・・！' },
{ islandFx:'herb', who:'mua', e:'happy', t:'あたしが取ったから、また入れてくれたんだ', pose:{ mua:'normal' } },
{ islandFx:'herb', who:'kiki', e:'normal', t:'金の箱のはしごも、あの手で……？' },
{ stand:['mua'], bq0Se:['cloth'], islandFx:'chest', who:'mua', e:'happy', fxText:'小さな手が金の箱の底に薬草を置き、はしごの結び目を確かめた', t:'あ、みっつとも触ってる。もう揺れないよー♪' },
{ bg:'bq3_bell_town', cut:'slide', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['steps'], who:'atsu', e:'surprise', fxText:'泥の足跡の先に、色のあせた町。屋根の上にまで箱が並ぶ', t:'うわ、あそこまで届けに行くの！？', mood:{ mua:'surprise' } },
```

## 第3話「屋根の上まで」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_bell_town', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第3話 屋根の上まで', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_bell_town', bgm:'field', stand:['atsu', 'kiki'], bq0Se:['cloth'], who:'atsu', e:'happy', fxText:'はしごのてっぺんに泥の跡。下の布団に、小さな足の形のへこみがふたつ', t:'とりあえず、もう1枚敷いとこ笑' },
{ who:'kiki', e:'normal', t:'宿の方に聞きました。薬草を入れて回るのは、チェレさんだそうでつ' },
{ stand:['kiki', 'npc_mia'], islandFx:'bell', who:'npc_mia', e:'normal', fxText:'宿の看板には八つの鈴と、海の向こうの赤い山とお城', t:'『岬の箱を　順に鳴らせば　海の向こうへ　渡れます』' },
{ islandFx:'bell', who:'takt', e:'normal', t:'鈴が鳴らないままでは、あのお城に渡れませんね' },
{ stand:['atsu'], bq0Se:['steps'], who:'atsu', e:'surprise', fxText:'下に敷いた布団を手下が引きずっていく', t:'そこに落っこちたら危ないって！ 布団、取り返そ！' },
```

### 1戦目の後

```js
{ tint:'lamp', bg:'bq3_island_inn', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['cloth'], who:'atsu', e:'excited', fxText:'夜。戻った布団の端をそろえ、あつが両手を広げた', t:'父ちゃんと約束した2番、いくよ！ チャララ〜ラ〜ラ〜、ララ〜ン！', mood:{ mua:'excited' } },
{ who:'mua', e:'happy', t:'おー！ 今日、高いとこ裏返んなかったね♪' },
{ who:'atsu', e:'wink', t:'最後ちょっと短くしたけどね笑' },
{ bg:'bq3_bell_town', cut:'slide', bgm:'calm', stand:['mua'], bq0Se:['cloth'], who:'mua', e:'excited', fxText:'朝。屋根に引かれるシーツをふたりでつかむと、ピクシーが下をくぐった', t:'もっかいやって！ あたしもくぐりたーいｗ' },
{ second:'foe', bg:'bq3_bell_town', bgm:'calm', stand:['mua', 'foe2'], bq0Se:['steps'], who:'mua', e:'surprise', fxText:'シーツの向こうで、手下が布団に飛びついた', t:'今度は布団ごと！？ {name}、引き戻そ！' },
{ second:'mimic', bg:'bq3_bell_town', bgm:'calm', stand:['mua', 'foe:BqMimic'], bq0Se:['cloth'], who:'mua', e:'surprise', fxText:'シーツをめくると、箱が布団の端にかみついている', t:'穴あいちゃう！ その口、開けてー！' },
```

### ボスの前

```js
{ bg:'bq3_bell_town', bgm:'boss', stand:['atsu'], bq0Se:['bqHeart'], islandArt:'23', who:'atsu', e:'surprise', fxText:'屋根で大鳥が布団をくわえた。足が瓦を離れる', t:'あれ、宿の布団で巣作る気だ！ 足ついたら、みんなで引いて！' },
```

### 終わり

```js
{ bg:'bq3_bell_town', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['cloth'], islandFx:'herb', who:'atsu', e:'happy', fxText:'鳥が去った。{name}が箱を空けて煙突の陰で待つと、小さな手が薬草を入れ、茎をはしごに向けた', t:'あっ、こっち向けてくれた！ これなら俺でも取れる笑' },
{ stand:['mua', 'atsu'], islandFx:'herb', who:'mua', e:'wink', fxText:'隣の薬草が風でくるり。あつの指が空をつかんだ', t:'{name}、チェレのまねしてみよ！ あつ、もう1回ね！', mood:{ atsu:'surprise' } },
{ band:true, stand:['mua', 'atsu'], bq0Se:['pearl'], islandBox:'lesson', fxText:'茎がはしご側を向いた。あつの指が、ひょい', mood:{ atsu:'excited', mua:'excited' } },
{ who:'atsu', e:'excited', t:'取れた！ ……あれ、見てるよ！' },
{ stand:['atsu', 'npc_mia'], bq0Se:['steps'], who:'npc_mia', e:'happy', fxText:'煙突の陰で小さな手も、ひょい。ぼふん。布団にへこみがふたつ増えた', t:'チェレ、岬のほうへ走っていくわ！' },
```

## 第4話「海に並ぶ八つ」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_chest_cape', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第4話 海に並ぶ八つ', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_chest_cape', bgm:'field', stand:['sorashido', 'npc_mia'], islandFx:'bell', who:'sorashido', e:'normal', fxText:'海峡に台が八つ。歌に合わせて箱を開けても、薬草がひとつずつ。鈴は揺れるだけ', t:'攻略本だと、鈴が鳴るたび、飛び石が1枚上がるはずです・・・', mood:{ sorashido:'troubled' } },
{ islandFx:'bell', who:'takt', e:'normal', t:'今、上がってきたのは……海藻が1本ですね' },
{ stand:['npc_mia'], bq0Se:['splashFar'], islandArt:'24', who:'ham', e:'excited', fxText:'海藻を頭にのせたハムが、台の下から顔を出した', t:'吾輩と八段、競ってみるか？ 勝ったらこれをやろう！' },
{ stand:['mua'], bq0Se:['steps'], who:'mua', e:'surprise', fxText:'一段目へ駆けた途端、手下が砂を蹴り上げた', t:'うわっ、足元見えない！ 先に道、あけてもらお！' },
```

### 1戦目の後

```js
{ bg:'bq3_chest_cape', bgm:'calm', stand:['mua'], bq0Se:['steps'], who:'mua', e:'excited', fxText:'砂が晴れた。ピクシーが砂に丸を描き、自分の影を指さした', t:'丸に入ったら影を踏むんだね！ えいっ！' },
{ who:'watson', e:'normal', t:'記録しました。1回目、空振り。2回目、空振り。3回目……' },
{ who:'mua', e:'troubled', t:'待ってｗ あたしの番だけ数えるのやめて〜！' },
{ second:'foe', bg:'bq3_chest_cape', bgm:'calm', stand:['mua', 'foe2'], who:'mua', e:'surprise', fxText:'丸がすっぽり影に入った。台の上から手下が飛んでくる', t:'この影でっか！ 降りてくるとこ、見えたよ！' },
{ second:'mimic', bg:'bq3_chest_cape', bgm:'calm', stand:['mua', 'foe:BqMimic'], who:'mua', e:'surprise', fxText:'丸に四角い影が落ちた。箱のふたに歯が光る', t:'落ちてくる！ 影から出て、迎え撃つよ！' },
```

### ボスの前

```js
{ bg:'bq3_chest_cape', bgm:'boss', stand:['npc_mia'], bq0Se:['bqHeart'], islandArt:'24', islandFx:'notes', who:'ham', e:'excited', fxText:'ハムが六つ目の台に足をかけた。向かい風で海藻がぴんと伸びる', t:'ここからは二段まとめてだ。吾輩の後ろじゃ、風に飛ばされるぞ！' },
{ islandArt:'24', islandFx:'notes', who:'npc_mia', e:'normal', t:'六つ目で踏んばって、八つ目で追い抜くのよ。ラン、リ、ラ、リ、ラン、リ、ラ、ロン！' },
```

### 終わり

```js
{ bg:'bq3_chest_cape', bgm:'calm', stand:['mua'], bq0Se:['steps'], islandArt:'24', who:'mua', e:'happy', fxText:'先に着いた3体へ、ハムが胸を張って海藻を差し出した', t:'ほんとにそれなんだ🤣ｗ ありがとー！' },
{ stand:['kiki', 'npc_mia'], bq0Se:['cloth'], islandFx:'herb', who:'kiki', e:'happy', fxText:'海藻を透かして見ると、下から順にふたが開く。八つ目でかごは空っぽだ', t:'チェレさんでつ。ひと箱にひとつずつ、また入れてくれました' },
{ islandFx:'herb', who:'npc_mia', e:'happy', t:'今度はチェレの歩く速さで歌ってみたいわ。ほら、もう薬草畑の坂よ' },
```

## 第5話「坂を下るかご」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_herb_hill', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第5話 坂を下るかご', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_herb_hill', bgm:'field', stand:['mua'], bq0Se:['cloth'], islandFx:'herb', who:'mua', e:'excited', fxText:'葉っぱの間からかごへ、薬草がひょい、ひょい、ひょい', t:'あたしもやるー！ ほいっ！' },
{ stand:['mua'], islandFx:'herb', who:'mua', e:'happy', fxText:'かごを越えた1枚を小さな手が受け止め、すぐに隠れた', t:'ナイス〜！ ……{name}、ちょっと離れてみよっか？' },
{ stand:['mua'], bq0Se:['steps'], who:'mua', e:'surprise', fxText:'畑の端で手下が葉を踏みながら、かごに向かって走りだした', t:'そこ、せっかく摘んだとこ！ かごまで来る前に止めよ！' },
```

### 1戦目の後

```js
{ bg:'bq3_herb_hill', bgm:'calm', stand:['mua', 'kiki'], bq0Se:['pearl'], islandFx:'herb', who:'kiki', e:'happy', fxText:'畑の端に座った{name}へ、ひょい。投げ返そうと摘んだ葉はハートの形', t:'あら、今度はこっちと投げっこでつね♪', mood:{ mua:'excited' } },
{ islandFx:'herb', who:'mua', e:'happy', t:'それ、投げるのもったいなーい！ あたしの手帳にはさんどくね♡' },
{ stand:['mua', 'sorashido'], bq0Se:['steps'], who:'mua', e:'surprise', fxText:'風にあおられ、かごが荷車の道へ。ごろん、ごろごろごろっ', t:'かごってあんな速いの！？ まぢで追いつけない！', mood:{ sorashido:'surprise' } },
{ who:'sorashido', e:'excited', t:'曲がり角はあとひとつ。下は自分に任せてくださいー！' },
{ second:'foe', bg:'bq3_herb_hill', bgm:'calm', stand:['mua', 'foe2'], who:'mua', e:'excited', fxText:'曲がり角に手下が立ち、ソラシドの行く手をふさいだ', t:'{name}、先にあそこ通れるようにしよ！' },
{ second:'mimic', bg:'bq3_herb_hill', bgm:'calm', stand:['mua', 'foe:BqMimic'], who:'mua', e:'surprise', fxText:'坂の下でふたが開いた。かごの行き先に、大きな口', t:'かごごと食べる気！？ 先にあの箱、止めよ！' },
```

### ボスの前

```js
{ bg:'bq3_herb_hill', bgm:'boss', stand:['kiki', 'atsu'], bq0Se:['cloth'], islandFx:'herb', who:'kiki', e:'happy', fxText:'かごは止まった。こぼれた薬草のそばで、小さな両手がこちらを拝む', t:'はい、私たちが拾いまつ。坂の下に置きまつね' },
{ islandFx:'herb', who:'atsu', e:'happy', t:'最後の1枚だけ載せて、そのガッツポーズ笑' },
{ stand:['mua'], bq0Se:['bqHeart'], islandArt:'25', who:'takt', e:'surprise', fxText:'積み直した薬草を、坂のつむじ風がまた巻き上げる', t:'風にガッツまでさらわれます。使える技は今のうちに！', mood:{ mua:'surprise' } },
```

### 終わり

```js
{ bg:'bq3_herb_hill', bgm:'calm', stand:['mua', 'kiki'], bq0Se:['cloth'], who:'watson', e:'normal', fxText:'かごの底から『チェレへ』と書いた紙。折り目を伸ばすと、小さな指が何度も宛名をなぞる', t:'お届け物の引き換え券ですね。受け取りは町の荷揚げ場で' },
{ stand:['mua', 'atsu'], bq0Se:['steps'], who:'kiki', e:'happy', fxText:'紙を胸に抱いた足音が遠ざかり、配達の人に聞いたききが戻ってきた', t:'チェレさん宛てのお届け物、これが初めてだそうでつ' },
{ who:'mua', e:'happy', t:'ぎゅーってしてたよ、あの紙。何が届くのかなぁ', pose:{ mua:'normal' } },
{ who:'atsu', e:'normal', t:'俺も、そろそろ家になんか送ろうかな…' },
{ tint:'dusk', bg:'bq3_bell_town', cut:'slide', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['window'], who:'atsu', e:'normal', fxText:'宿の二階の角に、ぽっと明かりがともった', t:'……あの窓、うちと一緒だ！' },
```

## 第6話「一番いい部屋」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_island_inn', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第6話 一番いい部屋', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_island_inn', bgm:'field', stand:['mua', 'atsu'], bq0Se:['cloth'], who:'mua', e:'excited', fxText:'あつが布団を手の幅だけずらすと、寝転んだまま窓いっぱいに海が見えた', t:'海に浮いてるみたい！ {name}、ここ寝てみて！' },
{ who:'atsu', e:'happy', t:'俺んちも二階の角が一番いい部屋！ 朝の船、寝たまま見えるんだよね笑' },
{ who:'npc_mia', e:'happy', t:'あの部屋、朝いちばんの船から枕がふたつ並んで見えるのよ' },
{ who:'atsu', e:'surprise', t:'え、こっちも見えてんの！？' },
{ bg:'bq3_island_quay', cut:'slide', bgm:'field', stand:['atsu'], bq0Se:['splashFar'], who:'atsu', e:'surprise', fxText:'窓の下で綱がぴんと張った。桟橋に出ると、手下が杭から綱を外そうとしている', t:'船、流れちゃうって！ 俺が結び直すから、そっち頼む！' },
```

### 1戦目の後

```js
{ tint:'lamp', bg:'bq3_island_inn', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['cloth'], who:'atsu', e:'happy', fxText:'綱を結び直して部屋へ。船の明かりが窓を横切る中、あつが布団に顔をうずめた', t:'チャララ〜ラ〜ラ〜、ララ〜〜ン！' },
{ who:'mua', e:'happy', t:'ふふ。最後、布団が歌ってたよ', pose:{ mua:'normal' } },
{ stand:['mua', 'atsu'], who:'atsu', e:'troubled', fxText:'あつの指が枕のすみをなぞる。ミナトーンの宿なら、船の名前が縫ってある所だ', t:'俺さ、うちの宿、継ぐかどうか迷ってんだよね…' },
{ who:'mua', e:'normal', t:'……うん' },
{ who:'atsu', e:'happy', t:'客が来るの、めちゃくちゃ好き！ 知らなかった島の話とか聞けるし笑' },
{ who:'atsu', e:'troubled', t:'で、帰る朝になるとさ、俺もその船、乗りたくなる…' },
{ stand:['mua', 'atsu'], who:'atsu', e:'normal', fxText:'{name}も隣に寝転んだ。船の明かりが窓の端で小さくなる', t:'父ちゃん、宿の窓で手ぇ振ってたじゃん？ あそこに俺がずっと立ってたらってさ…' },
{ who:'mua', e:'normal', t:'……あつのお父さんも、一緒に乗りたかった日、あったのかな' },
{ tint:'night', bg:'bq3_island_quay', cut:'slide', bgm:'calm', stand:['kiki'], bq0Se:['splashFar'], who:'kiki', e:'surprise', fxText:'指が止まった。しばらくして、桟橋をたたく音がした', t:'船が動くたび、岩も動きましたよ。……足が出ました！' },
{ tint:'night', second:'foe', bg:'bq3_island_quay', bgm:'calm', stand:['kiki', 'foe2'], bq0Se:['steps'], who:'kiki', e:'troubled', fxText:'手下が船と桟橋の間に板を押し出した', t:'このままでは船に当たりまつ。押し返しましょう！' },
{ tint:'night', second:'mimic', bg:'bq3_island_quay', bgm:'calm', stand:['kiki', 'foe:BqMimic'], bq0Se:['cloth'], who:'kiki', e:'surprise', fxText:'船をつなぐ綱に、箱の歯が食いこんだ', t:'結び直したばかりの綱でつ！ ほどける前に離してもらいましょう！' },
```

### ボスの前

```js
{ tint:'night', bg:'bq3_island_quay', bgm:'boss', stand:['atsu'], bq0Se:['bqHeart'], islandArt:'26', who:'atsu', e:'excited', fxText:'夜の船が迫る。桟橋の真ん中で、岩を背負ったヤドカリがはさみを開いた', t:'おーい！ そこ空けて！ 船、入ってくるよ！' },
{ islandArt:'26', who:'takt', e:'normal', t:'はさみが開きました、今です。次は殻ごと来ますよ！' },
```

### 終わり

```js
{ tint:'night', bg:'bq3_island_quay', bgm:'calm', stand:['mua'], bq0Se:['bqDock'], shakeAt:1200, islandFx:'chest', who:'mua', e:'surprise', fxText:'船が着いた。荷物はたったひとつ。屋根より高い金の箱が下りてきた', t:'白い荷札に『チェレへ』だ！ ……ちょ、どこまで大きいの！？', islandBig:true },
{ stand:['mua', 'kiki'], bq0Se:['steps'], who:'kiki', e:'happy', fxText:'倉庫まで荷車の跡が2本。その間に、小さな裸足の跡が続いている', t:'途中から、駆け足になってまつよ♪' },
```

## 第7話「白い荷札」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_storehouse', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第7話 白い荷札', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_storehouse', bgm:'field', stand:['mua', 'kiki'], bq0Se:['cloth'], islandFx:'bell', who:'kiki', e:'surprise', fxText:'朝の倉庫。チェレが白い荷札と券を重ねた。宛名はぴったり。腰に鍵束、手に光る鈴', t:'裏にも字がありまつよ。ワトソンくん、読めまつか？' },
{ islandFx:'bell', who:'watson', e:'normal', t:'『島じゅうの鈴の音を、ひとつに集めて持っておいで。引き換えに、この宝箱をきみに』' },
{ stand:['mua', 'kiki'], islandFx:'bell', who:'mua', e:'troubled', fxText:'荷札の下には、黒い線が五本引いてある', t:'どの箱も鳴らないの、チェレがその鈴に音を集めたから？' },
{ islandFx:'bell', who:'takt', e:'normal', t:'黒い楽団の印です。島の鈴を集めさせたのは、ムーの手下ですね' },
{ stand:['mua'], bq0Se:['strings'], islandFx:'bell', who:'mua', e:'surprise', fxText:'荷札が鈴を巻き取り、荷物の下へ滑りこんだ。手下が棚の前に立つ', t:'待って！ まだチェレ、開けてないよ！ {name}、そこ通してもらお！' },
```

### 1戦目の後

```js
{ bg:'bq3_storehouse', bgm:'calm', stand:['atsu', 'sorashido'], bq0Se:['cloth'], islandFx:'herb', who:'sorashido', e:'excited', fxText:'手下の後ろの棚に、1番、2番、4番、5番の荷札が並ぶ', t:'3番がないです！ 上から3段、奥へ3つ、横に3つ……そこですね・・・！' },
{ islandFx:'herb', who:'atsu', e:'happy', t:'3番の箱にも薬草ひとつ。そろそろ畑できるね笑' },
{ second:'foe', bg:'bq3_storehouse', bgm:'calm', stand:['atsu', 'foe2'], bq0Se:['steps'], who:'atsu', e:'surprise', fxText:'棚の下で手下が白い紙を奥へ引きこむ', t:'その先に鈴がある！ そいつの手、離させて！' },
{ second:'mimic', bg:'bq3_storehouse', bgm:'calm', stand:['atsu', 'foe:BqMimic'], bq0Se:['cloth'], who:'atsu', e:'surprise', fxText:'3番の隣の箱が口を開け、白い紙に食いついた', t:'鈴まで食われちゃう！ そっちの箱、止めて！' },
```

### ボスの前

```js
{ bg:'bq3_storehouse', bgm:'boss', stand:['mua'], bq0Se:['bqHeart'], islandArt:'27', who:'mua', e:'excited', fxText:'棚から飛び出した長い荷札。鈴を巻いたまま、紙のしっぽが床を打つ', t:'{name}、しっぽが床に来たら踏んで！ あたし、鈴のほう持つ！' },
```

### 終わり

```js
{ bg:'bq3_storehouse', bgm:'calm', stand:['mua', 'kiki'], bq0Se:['strings'], islandFx:'bell', who:'kiki', e:'surprise', fxText:'紙が切れた。転がる鈴を団員が靴で止め、隊長の帽子に隠した', t:'あの帽子……見張り塔の！', mood:{ mua:'surprise' } },
{ stand:['mua','chere_peek'], bq0Se:['cloth'], who:'mua', e:'troubled', fxText:'ぎい。金の箱をのぞいたチェレが、はしごを下り、もう一度上ってすみまでのぞいた', t:'……薬草ひとつ。茎、手前にしてある' },
{ stand:['mua', 'atsu'], bq0Se:['steps'], islandFx:'chest', who:'atsu', e:'surprise', fxText:'{name}がはしごの横のひもをたどる。結び目は、ひとつ、ふたつ、みっつ', t:'……これ、俺のかばんのひもだ！', islandBig:true },
```

## 第8話「受け取りの印」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_storehouse', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第8話 受け取りの印', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_storehouse', bgm:'field', stand:['mua'], islandArt:'28', islandFx:'chest', who:'atsu', e:'angry', fxText:'はしごの結び目のすぐ横で、隊長が受け取りの紙を広げた', t:'これ浜にあった箱じゃん！ 船でぐるっと回ってきただけかよ！', mood:{ mua:'surprise' }, islandBig:true },
{ islandArt:'28', islandFx:'chest', who:'npc_minion_boss', e:'normal', t:'島で一番大きな宝箱だぞ。苦労したんだ、船に載せるのも', islandBig:true },
{ islandArt:'28', islandFx:'chest', who:'mua', e:'troubled', t:'中に薬草入れたの、チェレだよ？', islandBig:true },
{ islandArt:'28', islandFx:'chest', who:'npc_minion_boss', e:'normal', t:'中身までは約束しておらん。さあ、受け取りの印をここに', islandBig:true },
{ stand:['mua'], bq0Se:['cloth'], islandArt:'28', who:'mua', e:'happy', fxText:'赤いインクに小さな手が触れた。ぺたん。隊長の鼻にくっきり手形', t:'あはっ、鼻、真っ赤ぢゃん🤣ｗ' },
{ bg:'bq3_island_quay', cut:'slide', bgm:'field', stand:['mua'], bq0Se:['strings'], islandArt:'28', who:'npc_minion_boss', e:'angry', fxText:'隊長が船へ走る。帽子の鈴から空へ伸びる黒い線の下で、手下が道をふさいだ', t:'歌が消えんように、ひとつ残らずしまっておけとの仰せだ！', mood:{ mua:'surprise' } },
{ islandArt:'28', who:'takt', e:'surprise', t:'手下を抜けて、線が雲に届く前に鈴を！ 島の歌が持っていかれます！' },
```

### 1戦目の後

```js
{ bg:'bq3_island_quay', bgm:'calm', stand:['kiki', 'atsu'], bq0Se:['cloth'], who:'kiki', e:'excited', fxText:'赤い手形のついた樽の先で、配達の荷車が溝にはまっている', t:'チェレさんが近道を教えてくれてまつ！', mood:{ atsu:'troubled', kiki:'troubled' } },
{ who:'watson', e:'normal', t:'記録しました。車輪の下の隙間を見たあつさんが、板の代わりにこちらを見ました' },
{ who:'atsu', e:'troubled', t:'ごめん、今ちょっとだけ考えた笑' },
{ stand:['mua'], bq0Se:['bqCart'], who:'mua', e:'surprise', fxText:'{name}が板切れを差しこむと、荷車は配達の人を乗せたまま走りだした', t:'速っ！ そのまま船までお願いー！' },
{ second:'foe', bg:'bq3_island_quay', bgm:'calm', stand:['mua', 'foe2'], who:'mua', e:'excited', fxText:'走る荷車の前に、手下が樽を転がしてくる', t:'今止まったら追いつけない！ あたしたちで道あけよ！' },
{ second:'mimic', bg:'bq3_island_quay', bgm:'calm', stand:['mua', 'foe:BqMimic'], who:'mua', e:'surprise', fxText:'走る荷車に、箱が歯をむいて飛び乗った', t:'乗せるのはそこまで！ 車輪かじられる前に降ろそ！' },
```

### ボスの前

```js
{ bg:'bq3_island_quay', bgm:'boss', stand:['mua'], bq0Se:['bqHeart'], islandArt:'28', who:'mua', e:'excited', fxText:'船べりで隊長が弓を引く。帽子の鈴から伸びた五本の線が張りつめた', t:'{name}、あの弓！ 強いの一発、お願い！' },
{ islandArt:'28', who:'npc_minion_boss', e:'surprise', t:'ま、待て！ まだあごひもを結んでおらん！' },
```

### 終わり

```js
{ bg:'bq3_island_quay', bgm:'calm', stand:['mua'], bq0Se:['strings'], islandArt:'28', who:'npc_minion_boss', e:'troubled', fxText:'帽子が飛び、線が切れた。赤い手で鈴を受け止めると、チェレの腰の鍵束が鳴った', t:'お、覚えておけ！ ……そこの船、待ってくれえ！', mood:{ mua:'surprise' } },
{ islandArt:'28', who:'mua', e:'normal', t:'……もちまる。あの鍵の音……' },
{ bg:'bq_town_shop', cut:'slide', bgm:'calm', stand:['bq0_young_mua','bq0_mochimaru'], memory:true, figOut:true, bq0Se:['knock'], who:'bq0_mochimaru', e:'normal', fxText:'色のあせた道具屋。鍵束を掛け釘へ。パンで両手がふさがった父の合図は、ひじで、とん、とん', t:'外に出た人が帰ってこられるように、鍵はかけないっちー' },
{ stand:['bq0_young_mua','bq0_mochimaru'], memory:true, figOut:true, bq0Se:['knock'], who:'bq0_young_mua', e:'normal', fxText:'いつもはひじで返すみゅあが、その朝は先に、とん、とん。もちまるも戸に耳をつけた', t:'だったら、お父さんも、帰ってきたら入れるね' },
{ bg:'bq3_island_quay', cut:'slide', bgm:'calm', stand:['mua'], bq0Se:['splashFar'], islandFx:'bell', who:'mua', e:'happy', fxText:'桟橋に波の音が戻る。みゅあの手が鈴へ伸びた', t:'チェレ、ナイス〜！ ね、みんなの箱に音を戻そっか', pose:{ mua:'excited' } },
{ stand:['mua','chere_bell'], bq0Se:['glass'], who:'mua', e:'troubled', fxText:'チェレが鈴を抱いて身をすくめた。がちゃん。島じゅうの箱に鍵が掛かる', t:'あっ……ごめん。いきなり手ぇ出したら、びっくりするよね', mood:{ mua:'surprise' } },
{ bg:'bq3_chest_cape', cut:'slide', bgm:'calm', stand:['mua', 'atsu'], islandFx:'chest', who:'atsu', e:'troubled', fxText:'岬でチェレがくるりと回った。八つだった箱が、九つになった', t:'チェレ、はしご上り直してたよな。もう一回見たら違うかもって…', mood:{ mua:'surprise' } },
{ islandFx:'chest', who:'mua', e:'normal', t:'……あたし、チェレに開けてもらいたい箱、ある' },
```

## 第9話「枕に縫う名前」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_island_inn', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第9話 枕に縫う名前', holdMs:1500 },
```

### 始まり

```js
{ tint:'dusk', bg:'bq3_island_inn', bgm:'field', stand:['mua', 'atsu'], bq0Se:['cloth'], islandFx:'ribbon', who:'mua', e:'happy', fxText:'夕方、宿の台所。みゅあが手のひらにのるお菓子の空き箱を出す', t:'これならはしごいらないし、何回でも自分で開けられるよね', pose:{ mua:'normal' } },
{ islandFx:'ribbon', who:'atsu', e:'normal', t:'中身、赤い箱で取ったやつ？' },
{ islandFx:'ribbon', who:'mua', e:'wink', t:'あれはあたしがもらったやつだもん。あげないよ〜ｗ' },
{ stand:['mua', 'kiki'], islandFx:'herb', who:'mua', e:'happy', fxText:'手帳を開く。{name}が摘んだハートの葉が、1枚だけ残っていた', t:'あたし、こっちに座るね。チェレは向かいの席！ 茎もリボンも、チェレのほうだよ♪', pose:{ mua:'excited' } },
{ islandFx:'herb', who:'kiki', e:'happy', t:'ほどくのも、つまむのも、同じ手でできまつね♪' },
{ band:true, stand:['mua', 'atsu'], bq0Se:['pearl'], islandBox:'pack', fxText:'リボンと茎を向かいにそろえ、ふたを閉じた。『チェレへ』。席を替えて手を伸ばす' },
{ islandFx:'address', who:'mua', e:'happy', t:'うん、届く！ 指先だけで取れるね！', pose:{ mua:'excited' } },
{ stand:['mua', 'atsu'], islandFx:'address', who:'atsu', e:'normal', fxText:'あつが向かいの空いた席を見ている', t:'なあ、ここの宿って、枕の布、分けてもらえないかな？', mood:{ mua:'normal' } },
{ islandFx:'address', who:'mua', e:'surprise', t:'枕？ え、チェレ泊めるの？' },
{ islandFx:'address', who:'atsu', e:'happy', t:'違う違う笑 俺もさ、泊まってほしい人がひとりいるんだよね！' },
{ tint:'lamp', stand:['atsu', 'npc_mia'], bq0Se:['cloth'], who:'atsu', e:'happy', fxText:'夜。あつの針が、ひと目ごとに歌と進む', t:'チャララ〜ラ〜ラ〜、ララ〜〜ン♪' },
{ who:'npc_mia', e:'happy', t:'今夜は最後の音まで届いたわ。ちょっとだけ、鼻に抜けたわね' },
{ stand:['mua', 'atsu'], bq0Se:['window'], who:'atsu', e:'normal', fxText:'明かりに透かした枕の布に、右上がりの『父ちゃん』', t:'父ちゃん、うちの宿で寝転んで朝の船見たことないんだよ。一番いい部屋なのに！', mood:{ mua:'normal' } },
{ who:'atsu', e:'happy', t:'帰ったら一晩だけ俺が宿やる！ 父ちゃん、お客さんね笑' },
{ who:'mua', e:'happy', t:'ふふっ、朝起きたら、もう下でごはん作ってそう', pose:{ mua:'normal' } },
{ who:'atsu', e:'excited', t:'うわ、絶対やる笑 俺が先に起きなきゃ！ 継ぐかどうかは、その朝、父ちゃんと話してみるよ！' },
{ bg:'bq3_beach', cut:'slide', bgm:'field', stand:['mua'], bq0Se:['steps'], who:'suezo', e:'normal', fxText:'朝。浜の白線で、島のスエゾーが盆に水を張った', t:'岬まで箱を傾けんと運べるか？ まずはこの水や。ひとしずくも、こぼしたらあかんで！' },
{ stand:['mua'], who:'suezo', e:'surprise', fxText:'真っ先に渡ったピクシーの盆には水が半分。両ほっぺたは、ぷうっ', t:'確かにこぼしてへんけど！ それ、どうやって盆に戻すんや！', mood:{ mua:'excited' } },
{ stand:['atsu'], bq0Se:['steps'], who:'atsu', e:'excited', fxText:'予行の相手が砂に線を引き、両腕を広げて通せんぼした', t:'盆を傾けずにあそこ抜けたら、本番だね！' },
```

### 1戦目の後

```js
{ bg:'bq3_beach', bgm:'calm', stand:['kiki'], bq0Se:['cloth'], islandFx:'ribbon', who:'kiki', e:'excited', fxText:'水を置き、{name}が結び目を確かめた。浜から岬まで白線が続く', t:'届けたい箱をひとつ抱えて、岬まで。用意……出発でつ！' },
{ second:'foe', bg:'bq3_beach', bgm:'calm', stand:['mua', 'foe2'], bq0Se:['steps'], who:'mua', e:'excited', fxText:'白線の内側へ、隣の走者が大きく踏みこんだ', t:'箱と箱がぶつかっちゃう！ 横、すり抜けよ！' },
{ second:'mimic', bg:'bq3_beach', bgm:'calm', stand:['mua', 'foe:BqMimic'], bq0Se:['steps'], who:'mua', e:'surprise', fxText:'足元の箱がぴょんと跳ね、小箱のリボンにかみついた', t:'そっち引っぱったらほどける！ 走りながら振り切るよ！' },
```

### ボスの前

```js
{ bg:'bq3_beach', bgm:'boss', stand:['mua'], bq0Se:['bqHeart'], islandArt:'29', who:'mua', e:'troubled', fxText:'最後の直線。大箱を抱えた名人の足がじわじわ砂に沈む', t:'足元、割れそう！ 今のうちに傷、治しとこ！ もうちょっとで岬だよ！' },
```

### 終わり

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua', 'atsu'], bq0Se:['cloth'], islandFx:'ribbon', who:'mua', e:'normal', fxText:'白線を越えた。名人が大箱を下ろして拍手する。小箱の結び目の下に、みんなで書いた『チェレへ』', t:'ね、あたしが最初に赤い箱開けたとき、どんな顔してた？', mood:{ atsu:'excited', mua:'excited' } },
{ islandFx:'ribbon', who:'atsu', e:'happy', t:'もう笑っちゃうくらい、にっこにこ笑' },
{ islandFx:'ribbon', who:'mua', e:'normal', t:'……チェレ、1回くらい見たかなぁ。あたしたちがそういう顔してるとこ' },
{ bg:'bq3_chest_cape', cut:'slide', bgm:'calm', stand:['mua'], islandFx:'chest', who:'mua', e:'happy', fxText:'九つの箱の手前に座り、みゅあはあの日と同じように、にっこり笑った', t:'チェレ。今度はあたしが、ここで待ってるね', pose:{ mua:'normal' } },
```

## 第10話「もう一度、ふたを」

### 題の札

```js
{ band:true, bandBig:true, bg:'bq3_chest_cape', bgm:'title', frame:'game', fxText:'第3章 宝箱の島\n第10話 もう一度、ふたを', holdMs:1500 },
```

### 始まり

```js
{ bg:'bq3_chest_cape', bgm:'field', stand:['npc_mia'], bq0Se:['splashFar'], who:'npc_mia', e:'normal', fxText:'波打ち際でミーアが歌う。沖まで飛んだピクシーが、歌に合わせてくるくる回る', t:'灯台からじゃ、ここまで聞こえなかったわね' },
{ stand:['npc_mia'], who:'npc_mia', e:'happy', fxText:'ミーアが靴を脱いで、もう一歩だけ海へ入った', t:'わたしがここで歌えば、あんなに遠くまで届くのね' },
{ stand:['mua'], bq0Se:['steps'], who:'mua', e:'surprise', fxText:'砂浜に手下が駆け込み、座っていたみゅあの前に砂が飛んだ', t:'わっ！ {name}、箱に砂が入る前に止めて！' },
```

### 1戦目の後

```js
{ bg:'bq3_chest_cape', bgm:'calm', stand:['mua', 'sorashido'], bq0Se:['steps'], islandFx:'chest', who:'sorashido', e:'troubled', fxText:'台に八つ、砂にひとつ。箱が跳ねては入れ替わる。右、左、右、右、上', t:'台は八つ。箱は九つ。ひとつはチェレさんです・・・！', mood:{ mua:'surprise' } },
{ islandFx:'chest', who:'takt', e:'troubled', t:'……わたくし、今、目で追うのを諦めました' },
{ islandFx:'chest', who:'mua', e:'normal', t:'{name}、お菓子の箱、ちょっと貸して' },
{ stand:['mua', 'atsu'], bq0Se:['cloth'], islandFx:'ribbon', who:'atsu', e:'happy', fxText:'リボンを向こうにして海を見るふり。砂の上の箱から手が出て、端をみゅあの手前に直した', t:'……あ、やっぱり笑' },
{ islandFx:'ribbon', who:'mua', e:'happy', t:'ありがと。ね、ここに誰の名前、書いてあるか見える？', pose:{ mua:'normal' } },
{ stand:['kiki'], bq0Se:['glass'], islandArt:'30', islandFx:'address', who:'kiki', e:'troubled', fxText:'指の下から『チェレへ』。九つ目の箱に黒と白の翼が広がり、チェレが鈴を抱いて八つの箱をかばう', t:'白い荷札と同じ宛名でつ。……また鈴を取りに来たと思ったんでしょうか' },
{ second:'foe', bg:'bq3_chest_cape', bgm:'calm', stand:['mua', 'foe2'], bq0Se:['splashFar'], who:'mua', e:'surprise', fxText:'最初の波に手下が流されてきた。後ろには小箱がある', t:'ここで受け止めよ！ 小箱まで流されちゃう！' },
{ second:'mimic', bg:'bq3_chest_cape', bgm:'calm', stand:['mua', 'foe:BqMimic'], bq0Se:['splashFar'], who:'mua', e:'surprise', fxText:'沖から歯のある箱が流れてきた。台の前で口を開ける', t:'あれは別の箱！ リボンに食いつく前に止めよ！' },
```

### ボスの前

```js
{ bg:'bq3_chest_cape', bgm:'boss', stand:['mua', 'npc_mia'], bq0Se:['splashFar'], islandFx:'wave', who:'mua', e:'excited', fxText:'翼が閉じた。鈴の音が大波になってみゅあを押し戻し、3体が次の波の前に並んだ', t:'箱は無事だよ！ あたしも、ほら、このとおり！', mood:{ mua:'surprise' } },
{ islandFx:'wave', who:'npc_mia', e:'surprise', t:'ひとつの鈴から八つの音がいっぺんに！ わたしがひとつずつ歌うわ' },
{ islandFx:'wave', who:'atsu', e:'excited', t:'ハムと跳んだときと一緒！ 六つ目で踏んばって、八つ目でいくよ！' },
{ islandFx:'wave', who:'mua', e:'excited', t:'{name}、波に合わせて！ あたし、ここで箱持って待ってる！' },
```

### 終わり

```js
{ bg:'bq3_chest_cape', bgm:'calm', stand:['npc_mia'], islandFx:'notes', who:'npc_mia', e:'normal', fxText:'最後の波が薄くほどけて、ミーアの足元へ引いていく', t:'ラン、リ。ラ、リ。ラン、リ。ラ、ロン！' },
{ stand:['mua'], bq0Se:['cloth'], islandArt:'30', islandFx:'ribbon', who:'mua', e:'normal', fxText:'砂に置いた小箱の手前にリボンの端。向こうから伸びた手には、あと指一本ぶん届かない', t:'この箱ね、何にも持ってこなくていいんだよ' },
{ band:true, stand:['mua'], islandBox:'return', fxText:'ふたは閉じたまま、リボンをチェレのほうへ。みゅあは両手を膝に戻した' },
{ islandFx:'address', islandArt:'30', who:'mua', e:'happy', t:'……開けてみて？', pose:{ mua:'normal' } },
{ stand:['mua'], bq0Se:['pearl'], islandArt:'30', islandFx:'unseal', who:'mua', e:'happy', fxText:'チェレがリボンをほどき、手前の茎をつまんでハートの葉を光に透かす', t:'ほら、指先だけで届いた♪', pose:{ mua:'excited' } },
{ stand:['mua'], bq0Se:['cloth'], islandArt:'30', islandFx:'closed', who:'takt', e:'surprise', fxText:'にっこにこで箱に戻し、ぱたん', t:'それ、さっきも……' },
{ stand:['mua'], bq0Se:['pearl'], islandArt:'30', islandFx:'open', who:'takt', e:'happy', fxText:'チェレが、もう一度開けた', t:'いえ。何度でも、どうぞ' },
{ stand:['mua'], bq0Se:['glass'], islandArt:'30', islandFx:'bell', who:'mochimaru', e:'excited', fxText:'チェレがお辞儀して鈴を振る。八つの音がふたに戻り、遠く、宿の屋根の鈴が鳴った', t:'今度は、ぼくにも聞こえるっちー！', mood:{ mua:'happy' } },
{ band:true, stand:['npc_mia'], fxText:'{name}の手に歌のかけら『箱の鈴』と島じゅうの鍵。低い台から、箱を開けるたびに飛び石が上がる' },
{ islandBox:'cape', who:'atsu', e:'surprise', t:'七つ開けて、薬草7つ！ あと一つ……あれ、チェレどこ行った？' },
{ stand:['mua'], islandArt:'30', who:'mua', e:'excited', fxText:'八つ目、ちりん。大きな箱の底で、チェレがハートの薬草をぎゅっと抱いている', t:'あははっ、入ってたの、チェレぢゃん🤣ｗ 一緒に行こ〜！' },
{ bg:'bq3_chest_cape_color', cut:'slide', bgm:'calm', stand:['mua'], bq0Se:['pearl'], islandArt:'30', islandFx:'shine', who:'mua', e:'happy', fxText:'{name}の手に小さな手が重なる。最後の石が上がり、草に緑が、屋根に赤が戻った', t:'チェレ、見える？ あの赤い山の向こうに、お城！', pose:{ mua:'excited' } },
{ band:true, stand:[], fxText:'旅の仲間に加入　チェレ（戦闘への参加なし）' },
```

## OUT-章末　画面の前で

```js
{ bg:'monhero_plaza', bgm:'plaza', frame:'none', stand:[], bq0Se:['cloth'], who:'momosuke', e:'surprise', fxText:'画面の前で、ももすけが届いた木箱を何度も開け閉めしている', t:'箱から出る役、ほんとにあったのに！！ もも、箱にも入れないの！？ｗ' },
{ who:'kiki', e:'happy', t:'ふふっ。私、何度でもどうぞって言うところ、好きでつ♪' },
{ who:'atsu', e:'happy', t:'ゲームの俺、あの朝、何時に起きるんだろ笑' },
{ who:'mua', e:'wink', t:'{name}、ももがよそ見してる間に、あの木箱ちょっと貸して〜♪' },
{ stand:[], bq0Se:['pearl'], islandFx:'herb', who:'momosuke', e:'excited', fxText:'ももすけがまた開けた。包み紙を切り抜いた薬草ひとつ。茎は、ももすけのほうに', t:'……ちょっと待って、もう1回開ける♡' },
{ stand:[], who:'mua', e:'happy', fxText:'ソフトの箱の裏に、一行増えた\n『第4章　炎の山 ベルカント城』', t:'続きはまた今度ね、{name}♪' },
```
