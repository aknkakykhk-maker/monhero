# 第3章「宝箱の島」台本

通算第21〜30話。題札は章内の第1〜10話。物語は各話3戦。地図での補足は本筋に移した。

- この台本から `node tools/mode/beat-quest-story-build.js --ch 3 --write-data` で本体の `BEAT_QUEST_STORY_CH3` を作る。
- 箱の操作は第23話の屋根、第29話の宿、第30話の岬。八つの箱は低い台から順に開く。読み返しには同じ場面の文を使う。周回は戦いのみ。
- 薬草、鍵、歌のかけらは劇中の品。話の中のマスモンと旅の仲間は、戦闘の編成に含めない。父の回想に姿や声を足さない。

## OUT-章の追加　ベンチの下のディスク

```js
{ bg:'monhero_plaza', bgm:'plaza', stand:[], frame:'none', bq0Se:['cloth'], who:'kiki', e:'troubled', t:'宛名は「モンヒロの助手のみなさまへ」。……また、差出人が書いてないでつ。', fxText:'ベンチに、手のひらにのる木箱。底からひもが垂れている', holdMs:3020 },
{ who:'atsu', e:'happy', t:'これにディスクは入んないでしょ笑' },
{ who:'momosuke', e:'excited', t:'まって、ひも引いたらベンチの下からなんか出てきた！！ w' },
{ who:'mua', e:'excited', t:'「ビートクエスト　追加のディスク　第3章」！ もう宝探し始まってるぢゃんｗ' },
{ who:'atsu', e:'happy', t:'ゲームの俺、まだ父ちゃんに手ぇ振ってる笑 もう宿見えないよ？', fxText:'ディスクを入れる。海原のバルカの背中で、ひとりだけ後ろを向いている', holdMs:3510 },
{ who:'momosuke', e:'excited', t:'ねぇ、宝箱開けたらももが出てくるとか、ありそうじゃない！？♡' },
{ who:'mua', e:'wink', t:'ぢゃあ最初の箱、もも開けてみる？ {name}、続きいこ〜♪' },
{ bg:'bq3_beach', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第1話 波打ち際の箱', holdMs:1500, bandBig:true, frame:'game' },
```

## 第1話「波打ち際の箱」

### 始まり　お尻から上陸

```js
{ bg:'bq3_beach', bgm:'sea', stand:['atsu','npc_mia'], who:'atsu', e:'surprise', t:'いって！ 着くなら着くって言ってよ笑', fxText:'バルカが背中を傾けた。みんなが滑り下りる。あつは後ろ向きのまま砂に着いた', holdMs:3720 },
{ who:'npc_mia', e:'happy', t:'ふふ。わたし、着くわよって、あんなに大きな声で歌ったのに。' },
{ who:'npc_mia', e:'happy', t:'バルカ、港のみんなによろしくねー！', fxText:'港で黒い糸をほどいた左ひれが、今は空いっぱいに振られている', holdMs:3230 },
{ stand:['mua','atsu'], who:'mua', e:'excited', t:'ねえねえ{name}！ あたし、あの赤いの開けていい？' },
{ islandFx:'chest', bq0Se:['splashFar'], shake:true, band:true, fxText:'三日月の傷のある赤い宝箱。みゅあがにっこにこで開けた。薬草1つ。あつが隣の銀の箱を開けた。薬草1つ。', holdMs:4700 },
{ islandFx:'chest', bq0Se:['splashFar'], shake:true, band:true, fxText:'そこへ波が荷物ごと押し寄せる', holdMs:2180 },
```

### 1戦目の後　はしごの出番

```js
{ bg:'bq3_beach', bgm:'bright', stand:['mua','kiki'], islandFx:'chest', who:'kiki', e:'happy', t:'底まで下りるのに、はしごが要りまつね。私、見てきまつ♪', fxText:'マスモン3体が船ほどある金の箱のふたを押し上げる', holdMs:2880 },
{ islandFx:'herb', bq0Se:['cloth'], who:'kiki', e:'normal', t:'薬草1つでつ。', fxText:'はしごが揺れる。しばらくして、ききの手だけが出た', holdMs:2880 },
{ who:'mua', e:'surprise', t:'その大きさで！？ｗ' },
{ islandFx:'bell', who:'takt', e:'normal', t:'どのふたにも鈴が付いているのに、ひとつも鳴りませんでしたね。' },
{ stand:['mua','atsu'], shake:true, who:'atsu', e:'surprise', t:'あっ、俺のかばん、横に走ってるんだけど！' },
```

### ボスの前　かばんと砂の壁

```js
{ bg:'bq3_beach', bgm:'boss', stand:['atsu'], islandArt:'21', who:'atsu', e:'excited', t:'昼飯入ってるから！ そっちのはさみ、開かせて！' },
{ stand:['mua'], islandArt:'21', who:'takt', e:'troubled', t:'まず砂の壁を崩しましょう。大技は、そのすぐあとに。' },
```

### 終わり　三つの結び目

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua','atsu'], who:'mua', e:'happy', t:'ほら、あつ。あたしのとこ、半分空いてるよ。', fxText:'大ガニがかばんを放した途端、肩ひもがぷつり', holdMs:2670 },
{ band:true, fxText:'{name}が切れた肩ひもではしごを金の箱に縛る。ぎゅっ、ぎゅっ、ぎゅっ。結び目は3つ。', holdMs:4280 },
{ islandFx:'chest', bq0Se:['cloth'], who:'kiki', e:'surprise', t:'三日月の傷。あれ、さっきの箱でつね。……足跡がありまつよ。', fxText:'荷物を分けている間に、赤い箱のふたがすうっと下りた', holdMs:2950 },
{ bq0Se:['steps'], band:true, fxText:'小さな裸足の跡が、林まで続いていた', holdMs:2390 },
```

## 第2話「三日月の傷」

### 題の札

```js
{ bg:'bq3_grove', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第2話 三日月の傷', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　もう1回

```js
{ bg:'bq3_grove', bgm:'field', stand:['mua'], who:'takt', e:'normal', t:'それ、さっきも開けましたよね。', fxText:'足跡を追っていたみゅあが、くるっと浜へ引き返す', holdMs:2810 },
{ who:'mua', e:'happy', t:'閉まってるとさぁ、もう1回開けたくなんない？ｗ' },
{ bg:'bq3_beach', bgm:'bright', stand:['mua','kiki'], cut:'slide', islandFx:'herb', who:'mua', e:'surprise', t:'……増えた！', fxText:'右手にさっきの薬草、左手にもう1つ', holdMs:2390 },
{ who:'kiki', e:'troubled', t:'今のは根っこに土が付いてまつね。まだ湿っていまつ。' },
{ stand:['mua','sorashido'], who:'sorashido', e:'excited', t:'自分が見張ってみます・・・！' },
{ who:'watson', e:'normal', t:'記録しました。見張りの後ろに、見張りが1名。', fxText:'ソラシドがふたに手を置いた。後ろから、口に楽譜を挟んだ箱がそろそろと近づく', holdMs:3790 },
```

### 1戦目の後　地図の切れはし

```js
{ bg:'bq3_grove', bgm:'calm', stand:['mua','kiki'], bq0Se:['cloth'], who:'kiki', e:'happy', t:'落ち葉の下にも2枚♪ {name}さん、端を合わせてみてください。', fxText:'浜からついてきたピクシーが枝の上で紙を振っている。地図の切れはしだ', holdMs:3510 },
```

### ボスの前　南に半歩

```js
{ bg:'bq3_grove', bgm:'boss', stand:['mua','sorashido'], who:'sorashido', e:'excited', t:'自分の計算だと、宝の位置はここから南に半歩ですねー！', fxText:'3枚を合わせる。浜と林の境に赤いばつ印', holdMs:2530 },
{ who:'mua', e:'surprise', t:'……あたしの足の下ぢゃん！' },
{ stand:['mua'], islandArt:'22', bq0Se:['strings'], who:'takt', e:'surprise', t:'楽譜の奥に歯が！ ふたを閉じている間にガッツをためて、開いたら一気に！', fxText:'片足を上げた所に小箱。薬草1つ。後ろから楽譜が足首に巻きつく', holdMs:3300 },
```

### 終わり　誰かの仕事

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua','sorashido'], who:'sorashido', e:'normal', t:'行きと帰りで、ふた筋。どっちも、はだしですね・・・！', fxText:'ミミックが林へ逃げた。赤い箱の前に足跡が増えている', holdMs:2950 },
{ islandFx:'herb', who:'mua', e:'happy', t:'そっかぁ、あたしが取ったから、また入れてくれたんだ。', fxText:'小さな手が赤い箱に薬草を入れている。ピクシーと目が合った途端、ぱたん', holdMs:3580 },
{ stand:['mua','kiki'], who:'kiki', e:'troubled', t:'あの手で、金の箱のはしごも下りたんでしょうか……' },
{ islandFx:'chest', bq0Se:['steps'], band:true, fxText:'金の箱のはしごに新しい泥の足跡。底まで下りた小さな手が、薬草を1つ置いた。', holdMs:3790 },
{ islandFx:'chest', bq0Se:['steps'], band:true, fxText:'肩ひもの結び目を確かめて、町へ駆けていく', holdMs:2600 },
{ bg:'bq3_bell_town', bgm:'field', stand:[], cut:'slide', band:true, fxText:'その足跡が向かう町は色があせている。屋根の上にまで宝箱が並ぶ', holdMs:3300 },
```

## 第3話「屋根の上まで」

### 題の札

```js
{ bg:'bq3_bell_town', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第3話 屋根の上まで', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　布団のへこみ

```js
{ bg:'bq3_bell_town', bgm:'field', stand:['atsu','kiki'], who:'atsu', e:'happy', t:'とりあえず、もう1枚敷いとこ笑', fxText:'宿のはしごのてっぺんに泥の足跡。真下に分厚い布団。小さな足の形にへこんでいる', holdMs:3860 },
{ who:'kiki', e:'normal', t:'宿の方に聞きました。薬草を入れて回るのは、チェレさんだそうでつ。' },
{ stand:['kiki','npc_mia'], islandFx:'bell', who:'npc_mia', e:'surprise', t:'あら、看板に八つの鈴の歌。「岬の箱を　順に鳴らせば　海の向こうへ　渡れます」。' },
{ who:'takt', e:'troubled', t:'向こう岸には赤い山とお城。鈴が鳴らないままでは、渡れませんね。' },
```

### 1戦目の後　島の宿から朝の屋根へ

```js
{ bg:'bq3_island_inn', bgm:'calm', stand:['mua','atsu'], bq0Se:['cloth'], who:'atsu', e:'happy', t:'父ちゃんと約束した2番、今日は最後までいくよ笑　チャララ〜ラ〜ラ〜、ララ〜ン！', fxText:'夜。布団の端をそろえて両手を広げる', holdMs:2390 },
{ who:'mua', e:'happy', t:'おー！ 今日、高いとこ裏返んなかったね♪' },
{ who:'atsu', e:'happy', t:'まぁ最後ちょっと短くしたけどね笑' },
{ band:true, fxText:'朝。物干しのシーツが屋根に引きずり上げられる。', holdMs:2810 },
{ bg:'bq3_bell_town', bgm:'bright', stand:['mua'], cut:'slide', bq0Se:['cloth'], who:'mua', e:'excited', t:'ねえ今のもっかいやって！ あたしもくぐりたーいｗ', fxText:'{name}とみゅあが端を持つと、間をピクシーがくぐり抜ける', holdMs:3300 },
```

### ボスの前　シーツの真ん中

```js
{ bg:'bq3_bell_town', bgm:'boss', stand:['atsu'], islandArt:'23', who:'atsu', e:'surprise', t:'あの鳥、宿の布団を巣にする気だ！ 屋根に足ついたら、みんなで引いて！' },
```

### 終わり　茎の向き

```js
{ bg:'bq3_bell_town', bgm:'bright', stand:['mua','atsu'], band:true, fxText:'鳥が飛び去った。{name}が一つ目の箱から薬草を取る。みゅあと煙突の陰で待つ。', holdMs:4000 },
{ islandFx:'herb', who:'atsu', e:'happy', t:'あ、俺でも取れる笑 指、奥まで入んないのに！', fxText:'小さな手が薬草を入れ、わざわざ茎をはしごの側に向け直した', holdMs:3160 },
{ who:'mua', e:'wink', t:'{name}、さっきの、あたしたちもやってみよ！', fxText:'風で隣の箱の薬草がくるり。あつの指が空をつかむ', holdMs:2810 },
{ band:true, fxText:'薬草の茎がはしごの側を向いた。あつが指先でひょいと摘む', holdMs:3090, islandBox:'lesson' },
{ bq0Se:['pearl'], who:'atsu', e:'excited', t:'取れた！ ……あれ、見てるよ！' },
{ stand:['atsu','npc_mia'], bq0Se:['steps'], who:'npc_mia', e:'surprise', t:'チェレ、岬のほうへ走っていくわ！', fxText:'煙突の向こうで、小さな手が同じようにひょい。屋根の端を蹴って、ぼふん。布団のへこみがふたつ増えた', holdMs:4560 },
```

## 第4話「海に並ぶ八つ」

### 題の札

```js
{ bg:'bq3_chest_cape', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第4話 海に並ぶ八つ', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　まだ上がらない石

```js
{ bg:'bq3_chest_cape', bgm:'sea', stand:['sorashido','npc_mia'], band:true, fxText:'海峡の手前に階段のような台が八つ。上には箱がひとつずつ。ミーアの歌に合わせて{name}が開ける。', holdMs:4630 },
{ islandFx:'bell', who:'sorashido', e:'normal', t:'攻略本だと、鈴が鳴るたび、海から飛び石が1枚上がるんです。', fxText:'鈴は揺れるだけ。八つ目まで薬草1つずつ', holdMs:2530 },
{ who:'takt', e:'troubled', t:'今、上がってきたのは……海藻が1本ですね。' },
{ stand:['npc_mia'], islandArt:'24', who:'ham', e:'excited', t:'吾輩と八段、競ってみるか？ 勝ったらこれをやろう！', fxText:'海藻を頭にのせたハムが顔を出す', holdMs:2250 },
```

### 1戦目の後　跳ぶ合図

```js
{ bg:'bq3_chest_cape', bgm:'field', stand:['mua'], bq0Se:['steps'], who:'mua', e:'excited', t:'影が丸に入ったら踏むんだね！ えいっ！', fxText:'ピクシーが砂に丸を描き、空を飛ぶ自分の影を指さす', holdMs:2880 },
{ who:'watson', e:'normal', t:'記録しました。1回目、空振り。2回目、空振り。3回目……' },
{ who:'mua', e:'wink', t:'待ってｗ あたしの番だけ数えるのやめて〜！' },
```

### ボスの前　六つ目と八つ目

```js
{ bg:'bq3_chest_cape', bgm:'boss', stand:['npc_mia'], islandArt:'24', who:'ham', e:'excited', t:'六つ目からは二段まとめてだ。吾輩の後ろじゃ、風に飛ばされるぞ！' },
{ stand:['npc_mia'], islandArt:'24', islandFx:'notes', who:'npc_mia', e:'normal', t:'六つ目で踏んばって。八つ目に足が着いたら追い抜くのよ。ラン、リ、ラ、リ、ラン、リ、ラ、ロン！' },
```

### 終わり　優勝賞品

```js
{ bg:'bq3_chest_cape', bgm:'bright', stand:['mua'], islandArt:'24', who:'mua', e:'happy', t:'ほんとにそれなんだ🤣ｗ', fxText:'先に着いた3体に、ハムが胸を張って海藻を差し出した', holdMs:2950 },
{ stand:['kiki','npc_mia'], islandFx:'herb', who:'kiki', e:'surprise', t:'チェレさんでつ。ひと箱に1つずつ……最後の箱で、かごが空になりました。', fxText:'ピクシーが海藻を掲げた。透けた葉の向こうで、ふたが下から順に開く', holdMs:3440 },
{ who:'npc_mia', e:'happy', t:'今度はチェレの歩く速さで歌ってみたいわ。なんて軽い足なのかしら。' },
{ band:true, fxText:'空のかごが薬草の茂る坂をぴょこぴょこ上っていく', holdMs:2810 },
```

## 第5話「坂を下るかご」

### 題の札

```js
{ bg:'bq3_herb_hill', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第5話 坂を下るかご', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　投げっこ

```js
{ bg:'bq3_herb_hill', bgm:'bright', stand:['mua'], islandFx:'herb', who:'mua', e:'happy', t:'あたしもやるー！ ほいっ！', fxText:'葉っぱの間から、かごへ薬草が飛ぶ。ひょい、ひょい、ひょい', holdMs:3160 },
{ who:'mua', e:'happy', t:'ナイス〜！ ……あれ、隠れちゃったｗ　{name}、ちょっと離れてみよっか？', fxText:'かごを飛び越えた1枚を、小さな手が受け止めた', holdMs:2740 },
```

### 1戦目の後　転がるかご

```js
{ bg:'bq3_herb_hill', bgm:'field', stand:['mua','kiki'], who:'kiki', e:'happy', t:'あら、投げっこでつね♪', fxText:'{name}が畑の端に座る。今度はかごの陰から{name}のほうへ、ひょい', holdMs:3790 },
{ islandFx:'herb', bq0Se:['pearl'], who:'mua', e:'excited', t:'これ、投げるのもったいなーい！ あたし、取っとくね♡', fxText:'投げ返そうと摘んだ1枚だけ、葉の先がハートの形。みゅあが両手で受け取った', holdMs:3720 },
{ shake:true, bgm:'tense', who:'mua', e:'surprise', t:'かごってあんなに速く転がるの！？ まぢで追いつけない！', fxText:'風が吹き上げた。かごが荷車の道に落ち、ごろん。ごろごろごろっ', holdMs:3300 },
{ stand:['mua','sorashido'], bq0Se:['steps'], who:'sorashido', e:'excited', t:'曲がり角はあと1つ。自分、下で受け止めます・・・！' },
```

### ボスの前　あと1枚

```js
{ bg:'bq3_herb_hill', bgm:'boss', stand:['kiki','atsu'], islandFx:'herb', who:'kiki', e:'normal', t:'こぼれた分は私たちが拾いまつ。坂の下に置きまつね。', fxText:'転がった薬草のそばで小さな両手がこちらを拝んでいる', holdMs:2950 },
{ who:'atsu', e:'happy', t:'なに、その最後の1枚だけでやりきったみたいなガッツポーズ笑', fxText:'{name}が積んだ薬草の山に、小さな手がもう1枚載せて、ぐっ', holdMs:3370 },
{ stand:['mua'], islandArt:'25', who:'takt', e:'troubled', t:'風にガッツを持っていかれます。今のうちに使いましょう！' },
```

### 終わり　折れた紙

```js
{ bg:'bq3_herb_hill', bgm:'calm', stand:['mua','kiki'], bq0Se:['cloth'], who:'watson', e:'normal', t:'お届け物の引き換え券ですね。受け取りは、町の荷揚げ場で。', fxText:'かごの底から半分に折れた紙が落ちた。大きな字で「チェレへ」', holdMs:3230 },
{ band:true, fxText:'{name}が折れ目を伸ばして差し出す。小さな指が「チェレへ」を一文字ずつ、何度もなぞる。', holdMs:4350 },
{ band:true, fxText:'紙を胸に抱く。弾む足音が遠ざかる', holdMs:2320 },
{ who:'kiki', e:'normal', t:'チェレさん宛てのお届け物は、これが初めてだそうでつ。', fxText:'坂の下の配達人に聞いて戻る', holdMs:2110 },
{ who:'mua', e:'normal', t:'さっきの見た？ ぎゅーってしてたよ、あの紙。何が届くのかなぁ。' },
{ stand:['mua','atsu'], who:'atsu', e:'troubled', t:'荷物かぁ……俺も、そろそろ家になんか送ろうかな…' },
{ bg:'bq3_island_inn', bgm:'calm', stand:[], cut:'slide', bq0Se:['window'], band:true, fxText:'宿の二階の角に灯がともる。港町の宿と同じ窓だ', holdMs:2740 },
```

## 第6話「一番いい部屋」

### 題の札

```js
{ bg:'bq3_island_inn', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第6話 一番いい部屋', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　窓際の布団

```js
{ bg:'bq3_island_inn', bgm:'sea', stand:['mua','atsu'], who:'mua', e:'excited', t:'わぁ……！ 海に浮いてるみたい！ {name}、ここ寝てみて！', fxText:'あつが布団を手の幅だけずらす。寝転ぶと窓いっぱいに海が見える', holdMs:3300 },
{ who:'atsu', e:'happy', t:'俺んちも二階の角が一番いい部屋！ 寝たまんま船が見えるんだよね笑' },
{ stand:['atsu','npc_mia'], who:'npc_mia', e:'normal', t:'あそこ、朝いちばんの船から、枕がふたつ並んで見えるのよ。' },
{ stand:['mua','atsu'], who:'atsu', e:'surprise', t:'え、こっちも見えてんの！？' },
{ bg:'bq3_island_quay', bgm:'field', stand:[], cut:'slide', bq0Se:['splashFar'], band:true, fxText:'窓の下で係留の綱がぴんと張った。{name}たちは外へ', holdMs:3090 },
```

### 1戦目の後　2番の続き

```js
{ bg:'bq3_island_inn', bgm:'calm', stand:['mua','atsu'], band:true, fxText:'綱を杭に結び直して部屋へ。沖を行く船の明かりが窓の端から端までゆっくり動く', holdMs:3790 },
{ bq0Se:['cloth'], who:'atsu', e:'happy', t:'チャララ〜ラ〜ラ〜、ララ〜〜ン！', fxText:'最後の「ン」で布団に顔をうずめた', holdMs:2320 },
{ who:'mua', e:'happy', t:'ふふ。最後、布団が歌ってたよ。' },
{ bgm:'farewell', who:'atsu', e:'troubled', t:'俺さ、うちの宿、継ぐかどうか迷ってんだよね…', fxText:'あつは枕のすみを指でなぞっている。ミナトーンの宿なら、船の名前が縫ってある所だ', holdMs:3930 },
{ who:'mua', e:'normal', t:'……うん。' },
{ who:'atsu', e:'happy', t:'客が来るの、めちゃくちゃ好きなんだよ！ 昨日まで知らなかった島の話とか聞けるし笑' },
{ who:'atsu', e:'troubled', t:'で、帰る朝になると、俺もその船に乗りたくなるんだよね…' },
{ who:'atsu', e:'troubled', t:'宿の窓から父ちゃんが手ぇ振ってたじゃん？ あの場所に俺がずっと立ってるとこ、想像しちゃってさ…', fxText:'{name}が隣の布団に寝転ぶ', holdMs:2250 },
{ who:'mua', e:'normal', t:'……あつのお父さんも、一緒に乗りたかった日、あったのかな。' },
{ band:true, fxText:'あつの指が止まる。しばらく二人で船を見る。外から、板をたたく音', holdMs:3370 },
{ bg:'bq3_island_quay', bgm:'tense', stand:['kiki'], cut:'slide', bq0Se:['splashFar'], who:'kiki', e:'surprise', t:'船が動くたび、桟橋の岩も動きましたよ。……足が出ました！' },
```

### ボスの前　船の明かり

```js
{ bg:'bq3_island_quay', bgm:'boss', stand:['atsu'], islandArt:'26', who:'atsu', e:'excited', t:'おーい、そこのヤドカリ！ ちょっと場所空けて！ 船、入ってくるよ！' },
{ stand:['mua'], islandArt:'26', who:'takt', e:'normal', t:'両方のはさみが開いた時が狙い目です。次は殻ごと来ますよ！' },
```

### 終わり　夜の荷物

```js
{ bg:'bq3_island_quay', bgm:'sea', stand:['mua'], islandFx:'chest', bq0Se:['window'], shake:true, who:'mua', e:'surprise', t:'あの白い荷札、「チェレへ」だ！ ……ちょ、どこまで大きいの！？', fxText:'夜の船が着いた。荷物はたったひとつ。太い綱で引かれ、屋根より高い金の宝箱が下りてくる', holdMs:4140 },
{ bq0Se:['steps'], band:true, fxText:'荷車の跡が倉庫まで2本。その間に、小さな裸足の跡が駆け足で続いていた', holdMs:3580 },
```

## 第7話「白い荷札」

### 題の札

```js
{ bg:'bq3_storehouse', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第7話 白い荷札', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　引き換え

```js
{ bg:'bq3_storehouse', bgm:'tense', stand:['mua','kiki'], band:true, fxText:'朝。半開きの戸の向こうでチェレが背伸びしている。引き換え券を白い荷札に重ねた。宛名がぴたりと合う。', holdMs:4630 },
{ islandFx:'bell', who:'kiki', e:'troubled', t:'裏にも字がありまつよ。ワトソンくん、読めまつか？', fxText:'腰には鍵束、手の中に光る鈴', holdMs:2110 },
{ bq0Se:['cloth'], who:'watson', e:'normal', t:'「島じゅうの鈴の音を、ひとつに集めて持っておいで。引き換えに、この宝箱をきみに」。' },
{ who:'mua', e:'normal', t:'チェレ、箱の鈴の音、全部その鈴に集めたの？ だからどの箱も鳴らないんだ。' },
{ who:'takt', e:'surprise', t:'荷札の下に黒い五本の線。……黒い楽団です。鈴を集めさせたのは、ムーの手下だったのですね。' },
{ islandFx:'bell', bq0Se:['strings'], shake:true, who:'mua', e:'surprise', t:'待って！ まだチェレ、箱開けてないよ！', fxText:'荷札が伸びた。光る鈴を巻き取って荷物の下へ滑り込む', holdMs:2950 },
```

### 1戦目の後　3番の棚

```js
{ bg:'bq3_storehouse', bgm:'field', stand:['atsu','sorashido'], who:'sorashido', e:'normal', t:'荷札は1番、2番、4番、5番。3番がないです。自分、上からも数えてみます・・・！' },
{ islandFx:'herb', bq0Se:['cloth'], who:'atsu', e:'happy', t:'そろそろ畑できるね笑', fxText:'上から3段目。奥へ3つ、横に3つ。3番の小箱ががたがた震える。開けると薬草1つ', holdMs:3930 },
```

### ボスの前　紙のしっぽ

```js
{ bg:'bq3_storehouse', bgm:'boss', stand:['mua'], islandArt:'27', who:'mua', e:'angry', t:'{name}、しっぽが床に来たら踏んで！ あたし、鈴のほう持つ！' },
```

### 終わり　知っている箱

```js
{ bg:'bq3_storehouse', bgm:'calm', stand:['mua','kiki'], islandFx:'bell', who:'kiki', e:'surprise', t:'あの帽子……見張り塔の！', fxText:'白い紙がぷつん。転がる鈴を団員が靴の先で止め、隊長の帽子に隠した', holdMs:3440 },
{ islandFx:'chest', bq0Se:['cloth'], who:'mua', e:'troubled', t:'……薬草1つ。茎、手前にしてある。', fxText:'ぎい。後ろで大きなふたが開く。チェレがはしごを上り、底をのぞいた', holdMs:3440 },
{ band:true, fxText:'チェレははしごを下りた。一段目で止まる。もう一度上って、今度は身を乗り出して底のすみまで見た', holdMs:4420 },
{ stand:['mua','atsu'], islandFx:'chest', bq0Se:['steps'], who:'atsu', e:'surprise', t:'……これ、俺のかばんのひもだ！', fxText:'{name}がはしごの横のひもを指でたどる。浜と同じ角度。結び目は、ひとつ、ふたつ、みっつ', holdMs:4350 },
```

## 第8話「受け取りの印」

### 題の札

```js
{ bg:'bq3_storehouse', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第8話 受け取りの印', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　判を押す場所

```js
{ bg:'bq3_storehouse', bgm:'tense', stand:['mua','atsu'], islandFx:'chest', who:'atsu', e:'surprise', t:'おい、これ浜にあった箱じゃん！ 船でぐるっと回ってきただけかよ！' },
{ stand:['mua'], islandArt:'28', who:'npc_minion_boss', e:'troubled', t:'島で一番大きな宝箱だぞ。苦労したんだ、船に載せるのも。' },
{ who:'mua', e:'normal', t:'中に薬草入れたの、チェレだよ？' },
{ stand:['mua'], islandArt:'28', who:'npc_minion_boss', e:'normal', t:'中身までは約束しておらん。さあ、受け取りの印をここに。' },
{ who:'mua', e:'happy', t:'あはっ、鼻、真っ赤ぢゃん🤣ｗ', fxText:'小さな手のひらが赤いインクに触れた。ぺたん。隊長の鼻に、手の形がくっきり', holdMs:3720 },
{ bg:'bq3_island_quay', bgm:'tense', stand:['mua'], cut:'slide', islandArt:'28', bq0Se:['strings'], who:'npc_minion_boss', e:'surprise', t:'歌が消えんように、ひとつ残らずしまっておけとの仰せだ！', fxText:'隊長が鼻を押さえて船へ走る。帽子の中で鈴が跳ねた。音を吸い上げる黒い線が五本、空へ伸びる', holdMs:4280 },
{ who:'takt', e:'surprise', t:'線が雲に届く前に鈴を取り戻しましょう！ 島の歌が持っていかれます！' },
```

### 1戦目の後　赤い手形

```js
{ bg:'bq3_island_quay', bgm:'field', stand:['kiki','atsu'], bq0Se:['cloth'], who:'kiki', e:'normal', t:'樽に手形が次々と……チェレさん、近道を教えてくれてまつ！' },
{ who:'watson', e:'excited', t:'記録しました。あつさん、板の代わりにこちらを見ました。', fxText:'配達の荷車が溝にはまっている。車輪の下にワトソンくんの厚さほどの隙間', holdMs:3580 },
{ who:'atsu', e:'happy', t:'ごめん、今ちょっとだけ考えた笑' },
{ band:true, fxText:'{name}が板切れを差し込む。荷車が配達の人を乗せたまま走り出す', holdMs:3510 },
```

### ボスの前　船の上の弓

```js
{ bg:'bq3_island_quay', bgm:'boss', stand:['mua'], islandArt:'28', who:'mua', e:'excited', t:'弓で黒い線を引っぱってる！ {name}、強いの一発、その弓にお願い！' },
{ stand:['mua'], islandArt:'28', who:'npc_minion_boss', e:'surprise', t:'ま、待て！ まだあごひもを結んでおらん！' },
```

### 終わり　戸の向こう

```js
{ bg:'bq3_island_quay', bgm:'sea', stand:['mua'], islandArt:'28', bq0Se:['strings'], who:'npc_minion_boss', e:'surprise', t:'お、覚えておけ！ ……そこの船、待ってくれえ！', fxText:'帽子が飛んだ。ピン、と線が切れる。赤い手のひらが鈴を受け止めた', holdMs:3370 },
{ bq0Se:['glass'], band:true, fxText:'チェレの腰で鍵束がじゃらんと鳴った。みゅあともちまるはその鍵を見て、顔を見合わせる', holdMs:4070 },
{ bg:'bq_town_shop', bgm:'calm', stand:[], cut:'slide', memory:true, figOut:true, who:'bq0_mochimaru', e:'normal', t:'外に出た人が帰ってこられるように、鍵はかけないっちー。', fxText:'色のあせた道具屋。もちまるが鍵束を掛け釘に戻す', holdMs:2810 },
{ bq0Se:['knock'], memory:true, figOut:true, band:true, fxText:'パンで両手がふさがった父の合図は、ひじで戸を、とん、とん。みゅあもいつも、ひじで返した。', holdMs:4280 },
{ bq0Se:['knock'], memory:true, figOut:true, band:true, fxText:'その朝は、みゅあのほうから、とん、とん。もちまるも耳を戸につけた', holdMs:3440 },
{ memory:true, figOut:true, who:'bq0_young_mua', e:'normal', t:'だったら、お父さんも、帰ってきたら入れるね。' },
{ bg:'bq3_island_quay', bgm:'calm', stand:['mua'], cut:'slide', islandFx:'bell', who:'mua', e:'normal', t:'チェレ、ナイス〜！ ね、みんなの箱に音を戻そっか。', fxText:'荷揚げ場に波の音が戻る。みゅあの手が鈴へ伸びる', holdMs:2810 },
{ bq0Se:['glass'], shake:true, who:'mua', e:'troubled', t:'あっ……ごめん。いきなり手ぇ出したら、びっくりするよね。', fxText:'チェレが鈴を抱いて身をすくめた。がちゃん。島じゅうの箱に鍵が掛かる', holdMs:3510 },
{ bg:'bq3_chest_cape', bgm:'farewell', stand:['mua','atsu'], cut:'slide', who:'atsu', e:'troubled', t:'チェレ、はしご上り直してたよな。もう一回のぞいたら、なんか違うかもって…', fxText:'岬。チェレが八つの箱の前でくるりと回った。次の瞬間、宝箱は九つ', holdMs:3370 },
{ who:'mua', e:'normal', t:'……あたし、チェレに開けてもらいたい箱、ある。' },
```

## 第9話「枕に縫う名前」

### 題の札

```js
{ bg:'bq3_island_inn', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第9話 枕に縫う名前', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　今度はこっちの番

```js
{ bg:'bq3_island_inn', bgm:'calm', stand:['mua','atsu'], islandFx:'ribbon', bq0Se:['cloth'], who:'mua', e:'normal', t:'これならはしごいらないし、何回でも自分で開けられるよね。', fxText:'夕方。宿の台所。みゅあが手のひらにのるお菓子の空き箱を出した', holdMs:3300 },
{ who:'atsu', e:'normal', t:'中身、赤い箱で取ったやつ？' },
{ who:'mua', e:'happy', t:'あれはあたしがもらったやつだもん。あげないよ〜ｗ' },
{ stand:['mua','kiki'], islandFx:'ribbon', who:'mua', e:'wink', t:'あたし、こっちに座るね。チェレは向かいの席！ 茎もリボンも、チェレのほうだよ♪', fxText:'{name}が畑で摘んだ、葉の先がハートの薬草。みゅあの手帳の間に、ちゃんと1枚残っていた', holdMs:4350 },
{ who:'kiki', e:'happy', t:'リボンをほどくのも、薬草をつまむのも、同じ手でできまつね♪' },
{ band:true, fxText:'リボンと薬草の茎を向かいの席にそろえて、ふたを閉じた。小箱の宛名は「チェレへ」', holdMs:3930, islandBox:'pack' },
{ stand:['mua','atsu'], islandFx:'address', bq0Se:['pearl'], who:'mua', e:'happy', t:'うん、届く！ 指先だけで取れるね！', fxText:'席を替え、ふたの端に手を添える', holdMs:2250 },
{ who:'atsu', e:'surprise', t:'なぁ、ここの宿って、枕の布、分けてもらえないかな？', fxText:'あつが、向かいの空いた席を見ていた', holdMs:2390 },
{ who:'mua', e:'surprise', t:'枕？ え、チェレ泊めるの？' },
{ who:'atsu', e:'happy', t:'違う違う笑 俺もさ、泊まってほしい人がひとりいるんだよね！' },
{ bgm:'sea', who:'atsu', e:'happy', t:'チャララ〜ラ〜ラ〜、ララ〜〜ン♪', fxText:'夜。ひと針ごとに歌う', holdMs:1900 },
{ stand:['atsu','npc_mia'], who:'npc_mia', e:'happy', t:'今夜は最後の音まで届いたわ。ちょっとだけ、鼻に抜けたわね。' },
{ stand:['mua','atsu'], bq0Se:['cloth'], who:'atsu', e:'normal', t:'父ちゃんさ、うちの宿で寝っ転がって、朝の船見たことないんだよ。一番いい部屋なのに！', fxText:'明かりに透かした枕の布。右上がりに「父ちゃん」', holdMs:2810 },
{ who:'atsu', e:'excited', t:'だから俺、帰ったら一晩だけ宿やってみる！ 父ちゃん、お客さんね笑' },
{ bq0Se:['window'], who:'mua', e:'happy', t:'ふふっ、朝起きたら、もう下でごはん作ってそう。' },
{ who:'atsu', e:'excited', t:'うわ、絶対やる笑 俺、先に起きなきゃ！ 継ぐかどうかはさ……その朝、父ちゃんと話してみるよ！' },
{ bg:'bq3_beach', bgm:'field', stand:['mua'], cut:'slide', bq0Se:['steps'], who:'suezo', e:'angry', t:'岬まで箱を傾けんと運べるか？ まずはこの水や。ひとしずくもこぼしたらあかんで！', fxText:'朝。浜の白線の前で、島のスエゾーが盆に水を張る', holdMs:2810 },
{ who:'suezo', e:'surprise', t:'確かにこぼしてへんけど！ それ、どうやって盆に戻すんや！', fxText:'ピクシーが真っ先に渡った。水は半分、両ほっぺたはぷうっと膨らんでいる', holdMs:3580 },
```

### 1戦目の後　朝の競走

```js
{ bg:'bq3_beach', bgm:'field', stand:['kiki'], who:'kiki', e:'excited', t:'届けたい箱をひとつ抱えて、岬まで。用意……出発でつ！' },
```

### ボスの前　砂に沈む足

```js
{ bg:'bq3_beach', bgm:'boss', stand:['mua'], islandArt:'29', who:'mua', e:'troubled', t:'名人の足、砂に沈んでる！ 地面が割れるよ、先にみんなの傷を治そ！' },
```

### 終わり　宛名

```js
{ bg:'bq3_beach', bgm:'calm', stand:['mua','atsu'], band:true, fxText:'名人が大箱を下ろして拍手。{name}の両手の上で、小箱のリボンは結んだまま。', holdMs:3930 },
{ islandFx:'ribbon', who:'mua', e:'normal', t:'ね、あたしが最初に赤い箱開けたとき、どんな顔してた？', fxText:'下にはみんなで書いた「チェレへ」の4文字', holdMs:2600 },
{ who:'atsu', e:'happy', t:'もう笑っちゃうくらい、にっこにこ笑' },
{ who:'mua', e:'troubled', t:'……チェレ、1回くらい見たかなぁ。あたしたちがそういう顔してるとこ。' },
{ bg:'bq3_chest_cape', bgm:'calm', stand:['mua'], cut:'slide', islandFx:'chest', band:true, fxText:'岬には九つの宝箱。みゅあはその手前に座って、あの日と同じように、にっこり笑った', holdMs:3930 },
```

## 第10話「もう一度、ふたを」

### 題の札

```js
{ bg:'bq3_chest_cape', bgm:'title', band:true, fxText:'第3章 宝箱の島\n第10話 もう一度、ふたを', holdMs:1500, bandBig:true, frame:'game' },
```

### 始まり　歌の届くところ

```js
{ bg:'bq3_chest_cape', bgm:'sea', stand:['npc_mia'], who:'npc_mia', e:'normal', t:'灯台からじゃ、ここまでは聞こえなかったでしょうね。', fxText:'ミーアが波打ち際で歌う。沖まで飛んだピクシーが、歌に合わせてくるくる回る', holdMs:3720 },
{ who:'npc_mia', e:'happy', t:'わたしがここで歌えば、あんなに遠くまで届くのね。', fxText:'靴を脱いで、もう一歩だけ海へ', holdMs:2180 },
```

### 1戦目の後　九つ目の箱

```js
{ bg:'bq3_chest_cape', bgm:'calm', stand:['mua','sorashido'], who:'sorashido', e:'troubled', t:'台が八つ。箱は九つ。ひとつはチェレさんなんですが……' },
{ bq0Se:['steps'], shake:true, who:'takt', e:'surprise', t:'……わたくし、今、目で追うのを諦めました。', fxText:'がたん、ごとん。右、左、右、右、上。台の上の八つと砂の上のひとつが、跳ねては入れ替わる', holdMs:4210 },
{ who:'mua', e:'normal', t:'{name}、お菓子の箱、ちょっと貸して。' },
{ stand:['mua','atsu'], islandFx:'ribbon', who:'atsu', e:'happy', t:'……あ、やっぱり笑', fxText:'みゅあが小箱を置いた。リボンは向こう向き。みんなで海を見るふりをする', holdMs:3580 },
{ islandFx:'ribbon', who:'mua', e:'normal', t:'ありがと。……ね、ここに誰の名前、書いてあるか見える？', fxText:'砂の上の箱の下から小さな手が出て、小箱をくるっと回した。リボンの端がみゅあの手前に来た', holdMs:4210 },
{ band:true, fxText:'みゅあが宛名を隠していた指をどける。「チェレへ」の字が見えた途端、九つ目の箱から黒と白の翼が広がる。', holdMs:4700 },
{ stand:['kiki'], islandArt:'30', bq0Se:['glass'], bgm:'tense', who:'kiki', e:'surprise', t:'あの白い荷札と同じ宛名でつ。……また鈴を取りに来たと思ったんでしょうか。', fxText:'チェレは残りの八つをかばって鈴を抱いた', holdMs:2530 },
```

### ボスの前　八音の大波

```js
{ bg:'bq3_chest_cape', bgm:'boss', stand:['mua','npc_mia'], islandFx:'wave', bq0Se:['splashFar'], shake:true, who:'mua', e:'happy', t:'箱は無事だよ！ あたしも、ほら、このとおり！', fxText:'ぐわん。翼が閉じ、鈴の音が波になってみゅあを押し戻す。3体が次の波の前に並んだ', holdMs:3930 },
{ islandFx:'wave', who:'npc_mia', e:'normal', t:'ひとつの鈴から八つの音がいっぺんに！ わたしがひとつずつ歌うわ。' },
{ stand:['mua','atsu'], islandFx:'wave', who:'atsu', e:'excited', t:'ハムと跳んだときと一緒だ！ 六つ目で踏んばって、八つ目でいくよ！' },
{ islandFx:'wave', who:'mua', e:'troubled', t:'{name}、波に合わせて！ あたし、ここで箱持って待ってる！' },
```

### 終わり　開けるのは誰？

```js
{ bg:'bq3_chest_cape', bgm:'sea', stand:['npc_mia'], islandFx:'notes', who:'npc_mia', e:'normal', t:'ラン、リ。ラ、リ。ラン、リ。ラ、ロン！' },
{ band:true, fxText:'みゅあが波の止まった砂に小箱を置く。チェレは向こう側。手前には、さっき直してくれたリボン。', holdMs:4350 },
{ stand:['mua'], islandArt:'30', islandFx:'ribbon', who:'mua', e:'normal', t:'この箱ね、何にも持ってこなくていいんだよ。', fxText:'向こうから小さな手が伸びた。あと指一本ぶん、届かない', holdMs:3020 },
{ band:true, fxText:'小箱を閉じたまま、リボンをチェレのほうへ。みゅあは両手を膝に戻した', holdMs:3510, islandBox:'return' },
{ stand:['mua'], islandArt:'30', islandFx:'address', who:'mua', e:'happy', t:'……開けてみて？' },
{ band:true, islandFx:'unseal', fxText:'チェレがリボンをほどく。薬草1つ。茎はチェレのほうを向いている。指先でつまみ、ハートの葉を光に透かす。', holdMs:4770 },
{ stand:['mua'], islandArt:'30', islandFx:'closed', bq0Se:['pearl'], who:'takt', e:'surprise', t:'それ、さっきも……', fxText:'にっこにこで箱に戻し、ぱたん', holdMs:2180 },
{ stand:['mua'], islandArt:'30', islandFx:'open', bq0Se:['pearl'], who:'takt', e:'happy', t:'いえ。何度でも、どうぞ。', fxText:'チェレが、もう一度開けた', holdMs:2040 },
{ band:true, fxText:'チェレは島のみんなに頭を下げ、鈴を振った。八つの音が岬のふたにひとつずつ戻る。', holdMs:3930 },
{ stand:['mua'], islandArt:'30', islandFx:'bell', bq0Se:['glass'], who:'bq0_mochimaru', e:'excited', t:'今度は、ぼくにも聞こえるっちー！', fxText:'遠く、宿の屋根の鈴も鳴った。{name}の手のひらに、歌のかけら「箱の鈴」と島じゅうの宝箱の鍵が載る', holdMs:4700 },
{ band:true, fxText:'{name}が低い台から箱を開ける。ひとつ鳴るたび、海に飛び石が1枚ずつ上がる', holdMs:3930 },
{ islandBox:'cape', who:'atsu', e:'surprise', t:'七つ開けて、薬草7つ！ あと一番でっかいのは……あれ、チェレどこ行った？' },
{ stand:['mua'], islandArt:'30', who:'mua', e:'excited', t:'あははっ、入ってたの、チェレぢゃん🤣ｗ 一緒に行こ〜！', fxText:'八つ目。ちりん。大きな箱の底に、ちょこんとチェレがひとり。ハートの薬草をぎゅっと抱いている', holdMs:4350 },
{ bg:'bq3_chest_cape_color', bgm:'bright', stand:['mua'], cut:'slide', islandFx:'shine', bq0Se:['pearl'], band:true, fxText:'{name}の手に小さな手が重なる。最後の石が上がり、岬の草に緑が、町の屋根に赤が戻る。石の向こうに炎の山と城。まだ渡らない', holdMs:5540 },
{ band:true, fxText:'旅の仲間に加入　チェレ（戦闘への参加なし）', holdMs:2670, stand:[] },
```

## OUT-章末　広場の木箱

```js
{ bg:'monhero_plaza', bgm:'plaza', stand:[], frame:'none', bq0Se:['cloth'], who:'momosuke', e:'surprise', t:'箱から出る役、ほんとにあったのに！！ もも、箱にも入れないの！？ w', fxText:'ももすけが届いた木箱を何度も開け閉めしている', holdMs:2740 },
{ who:'kiki', e:'happy', t:'ふふっ。私、最後にタクトさんが言いかけて、やめた所、好きでつ♪' },
{ who:'atsu', e:'happy', t:'ゲームの俺、あの朝、何時に起きるんだろ笑' },
{ who:'mua', e:'wink', t:'{name}、ももがよそ見してる間に、あの木箱ちょっと貸して〜♪' },
{ islandFx:'herb', bq0Se:['pearl'], who:'momosuke', e:'excited', t:'……ちょっと待って、もう1回開ける♡', fxText:'ももすけがまた開けた。包み紙を切り抜いた薬草1つ。茎は、ももすけのほうに', holdMs:3720 },
{ band:true, fxText:'ソフトの箱の裏に一行増えている。「第4章　炎の山 ベルカント城」', holdMs:3440 },
```
