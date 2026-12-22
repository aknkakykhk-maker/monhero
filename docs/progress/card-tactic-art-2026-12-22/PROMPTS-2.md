# 戦術カードの絵 残り19枚

<!-- tools/card/tactic-art/plan.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

**まだ渡さない。** 第1便の2枚の質を見て、頼み方(tools/card/tactic-art/make.js の prompt)を直してから渡します。直すと、ここの19枚の文も全部いっしょに変わります。
渡す時は、1つずつ、ぽっけの新しい会話に、囲みの中をそのまま貼ります(絵の添付は要りません)。

## 1. tactic-4-02(4つ・みゅあ・きき・ももすけ・あつ)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 2×2 の4マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  みゅあ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/mua.webp
  きき: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kiki.webp
  ももすけ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/momosuke.webp
  あつ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/atsu.webp
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦2・横2の4マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 左上: 石の神殿で、2つの円盤石が光の渦の中で重なり、真ん中に新しいモンスターの白い影が立ち上がる。手前にみゅあの後ろ姿
2. 右上: ききが両手のあいだに大きな金色の炎の玉を育てている。まわりから小さな炎が集まってくる。暗い洞窟
3. 左下: ももすけがいたずらっぽく片目をつぶり、積まれた裏向きのカードの塔を指でつついて崩す。カードが舞い散る。桃色の部屋
4. 右下: あつが玉座から立ち上がり、まわりに赤い剣・青い盾・金の炎・紫の渦の4つの光が輪になって浮かぶ。その1つへ手をのばす

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 4マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-4-02.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-4-02(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-4-02」(4マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-4-02.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 合体 / 溜め型 / 崩し型 / 臨機応変型。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 2. tactic-4-03(4つ・きゅうこ・ソラシド・えるびん・ドラ)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 2×2 の4マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  きゅうこ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kyuko.webp
  ソラシド: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/sorashido.webp
  えるびん: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/erubin.webp
  ドラ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/dra_normal.webp
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  モノリス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/monol.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦2・横2の4マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 左上: きゅうこが左手に赤い剣の光、右手に青い盾の光を浮かべ、落ち着いて見くらべている。左半分が赤、右半分が青の背景
2. 右上: ソラシドが夕暮れの海辺の岩に座り、のんびり待っている。となりに大きな砂時計。遠くで裏向きのカードの山が風で1枚ずつ飛んでいく
3. 左下: えるびんが両手を左右へ広げると、左右にあった金色の炎が同時に吹き消えて煙になる。灰色に静まった闘技場
4. 右下: ドラが城壁の上でどっしり構え、前にゴーレムとモノリスが壁のように並ぶ。大きな緑の光の盾が全員を包む

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- ドラは、手本の落書きのような丸い顔だけの人物。ふつうの人間やかっこいい顔に直さない。体は足さず、顔だけで描く
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 4マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-4-03.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-4-03(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-4-03」(4マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-4-03.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に バランス型 / 持久型 / 両方のガッツを0に / 守り型。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 3. tactic-4-04(4つ・デュラハン・キュービ・ヒノトリ・ジョーカー)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 2×2 の4マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  デュラハン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/durahan.png
  キュービ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/kyubi.png
  ヒノトリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/phoenix.png
  ジョーカー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/joker.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦2・横2の4マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 左上: デュラハンが盾を投げ捨て、傷だらけのよろいで剣を振りかぶって突っこむ。飛んでくる炎を正面から突きぬける
2. 右上: キュービのまわりから紫の狐火が扇のように広がり、遠くに並ぶ3つの大きな影へ1つずつ飛んでいく。真上に近い角度
3. 左下: 灰の中からヒノトリが燃え上がって舞い上がる。下は暗く、上へ行くほど金色に明るい
4. 右下: ジョーカーがマントをひるがえし、裏向きのカードを手裏剣のように投げつける。カードが手前へ大きく飛んでくる

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 4マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-4-04.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-4-04(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-4-04」(4マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-4-04.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 捨て身型 / 分散型 / 逆転型 / カードを投げる技。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 4. tactic-4-05(4つ・ゴースト・ナーガ・ヘンガー・モッチー)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 2×2 の4マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  ゴースト: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ghost.png
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
  ヘンガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/henger.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦2・横2の4マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 左上: ゴーストが青白い煙になって、目の赤く光るゴーレムの胸へ吸いこまれていく。墓場の夜
2. 右上: 足もとの大きな紫の光の輪から何本もの鎖がのび、ナーガの腕と尾をしばって技を出せなくしている
3. 左下: 宙に浮かぶ大きな時計の針をヘンガーの光線が打ちぬき、時計がひび割れて止まる。まわりの物が空中で固まっている
4. 右下: 一日の空が1枚に入った丘(左から朝・昼・夕方・夜)で、モッチーが両手を上げてにっこり笑う

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 4マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-4-05.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-4-05(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-4-05」(4マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-4-05.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に のりうつる / 技の種類を封じる場 / 相手のターンを飛ばす / いつでも。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 5. tactic-9-02(9つ・みゅあ・きき・ももすけ)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  みゅあ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/mua.webp
  きき: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kiki.webp
  ももすけ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/momosuke.webp
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: 机の上に残り少ない裏向きのカードの山。みゅあが横からのぞきこんで、あせる
2. 上の段の真ん中: みゅあが祈ると羽が光り、たおれていたライガーが光の柱の中で立ち上がる
3. 上の段の右: ききが両手に1枚ずつカードを持ち、顔の横で交差させて構える。2枚とも白く光るだけ
4. 真ん中の段の左: 裏向きのカードの山から1枚が金色の炎に変わり、ききの手のひらへ飛びこむ
5. 真ん中の段の真ん中: ききがつぼに金色の炎の玉をたくさんためこむ。つぼからあふれそう
6. 真ん中の段の右: ももすけが裏向きのカード2枚を胸に大事に抱え、残りのカードは机に置いてある
7. 下の段の左: ももすけが裏向きのカード1枚だけを両手で持って困り顔
8. 下の段の真ん中: ももすけがふうっと息を吹いて、遠くの大きな金色の炎を小さくする
9. 下の段の右: ももすけがリボンの付いた光るカードを、ピクシーへプレゼントのように手わたす

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-02.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-02(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-02」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-02.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 自分の山札が少ない / 倒れた子を戻す / ブリーダーのカードが2枚以上 / 山札からガッツへ / ガッツを多めにためる / 手札を残す型 / 自分の手札が少ない / 相手のガッツを減らす / 付けるカードをただに。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 6. tactic-9-03(9つ・ももすけ・あつ・きゅうこ)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ももすけ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/momosuke.webp
  あつ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/atsu.webp
  きゅうこ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kyuko.webp
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ももすけが色のあせた灰色のカードをえらび分け、金色のかがり火へぽいっと入れる
2. 上の段の真ん中: あつが1枚のカードを指ではさみ、得意げに見せる。カードは白く光るだけ
3. 上の段の右: あつが指を鳴らすと、赤い光のおりがナーガを閉じこめる
4. 真ん中の段の左: あつが手のカードを全部宙へ放り、新しいカードが渦を巻いて手に集まる
5. 真ん中の段の真ん中: あつが上着の内ポケットへカードをすっとしまい、口もとで人さし指を立てる
6. 真ん中の段の右: きゅうこの手もとの大写し。裏向きのカードを扇のようにたくさん広げて持つ
7. 下の段の左: きゅうこが伏せたカードに手を置き、出すかどうか考えている
8. 下の段の真ん中: きゅうこが手をたたいて応援し、ライガーがもう一度とびかかる
9. 下の段の右: きゅうこが裏向きのカードを1枚ずつていねいに、金色の炎のかがり火へくべる

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-03.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-03(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-03」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-03.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 使えないカードからガッツに / ブリーダーのカードがある / 相手を攻撃できなくする / 手札を引き直す / ブリーダーのカードを出さない / 自分の手札が多い / まだブリーダーのカードを出していない / もう1回攻撃させる / 決めた枚数だけガッツに。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 7. tactic-9-04(9つ・ソラシド・えるびん・ドラ)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ソラシド: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/sorashido.webp
  えるびん: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/erubin.webp
  ドラ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/dra_normal.webp
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ソラシドが裏向きのカードの山にそっとふたをして、かぎ付きの木箱へしまう
2. 上の段の真ん中: ソラシドがモッチーをしばる鎖を手で断ち切り、鎖がくだけて光になる
3. 上の段の右: ソラシドがしゃがんで、散らばったカードの中から光る1枚を拾い上げる
4. 真ん中の段の左: ソラシドが岩のように重そうな大きなカードをかつぎ、金色のかがり火へ運ぶ
5. 真ん中の段の真ん中: えるびんが腕を組み、目を閉じて静かに考える。後ろで赤と青の波がおだやかに静まっていく
6. 真ん中の段の右: えるびんがまっすぐ指さすと、相手の青い光の盾にひびが入り、くだける
7. 下の段の左: えるびんが片手を前へ出して、走り出そうとするライガーを静かに止める
8. 下の段の真ん中: ドラのまわりを裏向きのカードが竜巻のように回り、1つの山に積み重なる
9. 下の段の右: ドラがすごい顔で小石をぽいっと投げ、遠くのナーガの頭にこつんと当たる

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- ドラは、手本の落書きのような丸い顔だけの人物。ふつうの人間やかっこいい顔に直さない。体は足さず、顔だけで描く
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-04.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-04(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-04」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-04.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 山札節約型 / 攻撃できないを消す / 捨て札から拾う / 重いカードからガッツに / 慎重型 / 守りを封じる / 攻撃をやめる / 捨て札を山札に戻す / 小さく攻撃する。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 8. tactic-9-05(9つ・ドラ・ゴーレム・グジラ・ケンタウロス・ハム・アローヘッド・オボロゲソウ・プラント)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ドラ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/dra_normal.webp
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  グジラ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/zilla.png
  ケンタウロス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/centaur.png
  ハム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ham.png
  アローヘッド: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/arrowhead.png
  オボロゲソウ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/oboro.png
  プラント: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/plant.PNG
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ドラが青い盾の光のカード3枚を、宝箱にしっかりしまって上に乗る
2. 上の段の真ん中: ゴーレムが両手を組んで頭の上へ振り上げ、地面へたたきつける直前。こぶしが赤く光る
3. 上の段の右: グジラが地面をふみ鳴らし、地面の波と水しぶきが画面いっぱいに横へ広がる
4. 真ん中の段の左: ケンタウロスが槍を1点にねらい定める。先に、ひざをついた大きな影。槍の先に赤い光の点
5. 真ん中の段の真ん中: ハムが小さなパンチを次々と出す。こぶしの残像がたくさん。スピードの線が走る橙の背景
6. 真ん中の段の右: アローヘッドが石橋の上を、殻を閉じてゆっくり確かめながら進む。下は深い谷
7. 下の段の左: オボロゲソウが青い花粉の霧をまき、霧の中に自分は隠れる。まわりで目を回す影
8. 下の段の真ん中: 3体並んだ中で、真ん中のプラントだけがしおれて傷だらけ。そこだけ赤い光が当たる
9. 下の段の右: 3体並んだ中で、真ん中のグジラだけがとびぬけて大きく元気。胸を張る。そこだけ緑の光が当たる

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- ドラは、手本の落書きのような丸い顔だけの人物。ふつうの人間やかっこいい顔に直さない。体は足さず、顔だけで描く
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-05.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-05(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-05」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-05.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 守りのカードを残す / 大技型 / 全体型 / 仕留め型 / 速攻型 / 堅実型 / かく乱守り型 / ライフが1番少ない相手 / ライフが1番多い相手。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 9. tactic-9-06(9つ・ナーガ・ディノ・デュラハン・ヒノトリ・ウンディーネ・モッチー・ミタラシ・スエゾー)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
  デュラハン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/durahan.png
  ヒノトリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/phoenix.png
  ウンディーネ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/undine.PNG
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ミタラシ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mitarashi.png
  スエゾー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/suezo.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ナーガが両腕の筋肉をふくらませて吠える。まわりの岩が砕けて浮き上がる
2. 上の段の真ん中: 地面に爪のあとが深く残り、その先でディノが振り返ってにらむ。土けむり
3. 上の段の右: 旗を持ったデュラハンが先頭に立ち、後ろに2体の影がひかえる。旗に字も紋も無い
4. 真ん中の段の左: ディノが草原の地面を力強くふみしめて走る。土と草がはねる
5. 真ん中の段の真ん中: ヒノトリが青空の雲の上を大きく旋回する。下に小さく地面
6. 真ん中の段の右: ウンディーネが光のさす海の中を泳ぐ。泡とサンゴ
7. 下の段の左: 1つの円盤石から1本の光がのび、その中にモッチーがきりっと立つ
8. 下の段の真ん中: 2つの円盤石から赤と桃の光がのびて混ざり、その中にミタラシが立つ
9. 下の段の右: ぼんやりした影のモンスターが何体も並ぶ中で、スエゾー1体だけに金の光が当たって色がついている

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-06.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-06(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-06」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-06.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 1番攻撃の強い相手 / 前に攻撃してきた相手 / 相手のリーダー / 地上 / 空中 / 水中 / 純血 / 混血 / 決めた種族。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 10. tactic-9-07(9つ・ワーム・ディノ・ドラゴン・ハム・モッチー・ニャー・ピクシー・ケンタウロス)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ワーム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/worm.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
  ドラゴン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dragon.png
  ハム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ham.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  プラント: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/plant.PNG
  ニャー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mew.png
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
  ケンタウロス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/centaur.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: 傷ついたワームが息を切らす。体に赤いひびのような光。向こうに敵の赤い闘技場
2. 上の段の真ん中: ディノが黄色い稲妻の輪でしばられ、目を回して動けない
3. 上の段の右: ドラゴンが身を低くして力をため、体のまわりに赤い渦が何重にも巻く。横顔
4. 真ん中の段の左: ハムが地面から急に高く浮き上がり、下に影が残る。下から見上げた角度
5. 真ん中の段の真ん中: 傷ついたモッチーを、となりのプラントが葉で支える。やさしい青い光
6. 真ん中の段の右: ニャーがばんそうこうだらけで片ひざをつき、それでも目は前を見ている
7. 下の段の左: モッチーが青い鎖でしばられて困り顔。鎖は光っている
8. 下の段の真ん中: たおれて目を閉じたピクシーのそばで、モッチーが心配そうにのぞきこむ。血は描かない
9. 下の段の右: ケンタウロスが腕を組み、出番を待って闘技場の入口の影に立つ

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-07.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-07(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-07」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-07.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 相手のライフが減っている / 攻撃できない相手 / 溜めている相手 / 空中に上がった相手 / 味方のライフが減っている / このモンスターのライフ / 攻撃できない味方 / 倒れた味方 / まだ攻撃していない。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 11. tactic-9-08(9つ・ヒノトリ・ニャー・ジョーカー・ゴーレム・ゴースト・ワーム・ゲル)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  プラント: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/plant.PNG
  ヒノトリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/phoenix.png
  ニャー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mew.png
  ジョーカー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/joker.png
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  ゴースト: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ghost.png
  ワーム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/worm.png
  ゲル: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/jell.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ヒノトリの炎の前で、プラントが葉を縮めて青ざめる
2. 上の段の真ん中: ニャーがやる気いっぱいでこぶしを上げ、まわりに金色の炎の玉がいくつも浮かぶ
3. 上の段の右: ニャーがぐったり座りこみ、消えかけの小さな金色の炎を両手で守る
4. 真ん中の段の左: ジョーカーの影のまわりに、金色の炎の玉が輪になって不気味に浮かぶ
5. 真ん中の段の真ん中: ゴーレムの胸の炎が消えて煙だけになり、腕をだらりと下げる
6. 真ん中の段の右: ジョーカーが骨の手で裏向きのカードを扇のように広げ、顔をかくして目だけ光る
7. 下の段の左: ゴーストが帽子を逆さに振ってもカードが1枚も出てこず、あわてている
8. 下の段の真ん中: 大きなワームが裏向きのカードの山をかじって、残りがわずかになっている
9. 下の段の右: 捨てられたカードが小山になり、その上にゲルがとろりと座る

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-08.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-08(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-08」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-08.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 得意な相手 / 自分のガッツがたまった / 自分のガッツが少ない / 相手のガッツがたまった / 相手のガッツが少ない / 相手の手札が多い / 相手の手札が少ない / 相手の山札が少ない / 捨て札がたまった。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 12. tactic-9-09(9つ・ゴーレム・モノリス・ハム・ドラゴン・ウンディーネ・モッチー・ナーガ)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  モノリス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/monol.png
  ハム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ham.png
  ドラゴン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dragon.png
  ウンディーネ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/undine.PNG
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
  ジョーカー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/joker.png
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
  ワーム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/worm.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: 夕日の沈む闘技場。長い戦いで地面は穴だらけ。ゴーレムの長い影がのびる
2. 上の段の真ん中: カードの中から青い盾の光が立ち上がり、その後ろにモノリスがそびえる
3. 上の段の右: カードの中から緑の風が吹き出し、ハムがひらりと宙返りして飛び出す
4. 真ん中の段の左: カードの中からドラゴンの頭と燃える爪が、わくを破って飛び出してくる
5. 真ん中の段の真ん中: カードの中から大波があふれ出し、波の上にウンディーネ
6. 真ん中の段の右: モッチーとライガーとピクシーが背中合わせで円陣を組む
7. 下の段の左: 霧の向こうに、目だけ光るナーガ・ジョーカー・ワームの影が3つ並ぶ
8. 下の段の真ん中: 夕暮れの闘技場に1体だけ残ったモッチーが、足をふんばって前をにらむ。まわりに仲間はいない
9. 下の段の右: 晴れていく霧の中に、ナーガだけが1体ぽつんと立ち、追いつめられて後ずさる

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-09.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-09(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-09」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-09.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 終わりのほう / 守りのカードがある / 回避のカードがある / 大技が手にある / 全体攻撃が手にある / 味方の残り / 相手の残り / 味方が残り1体 / 相手が残り1体。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 13. tactic-9-10(9つ・ライガー・デュラハン・モッチー・ヘンガー・ピクシー・ドラゴン)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  デュラハン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/durahan.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ヘンガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/henger.png
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
  プラント: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/plant.PNG
  ニャー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mew.png
  ドラゴン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dragon.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ライガーが岩の上で勝ちほこって遠ぼえする。金の紙ふぶき
2. 上の段の真ん中: 雨の中、デュラハンが折れた剣を杖にして、それでも立ち上がろうとする
3. 上の段の右: 足もとに青い光の輪が大きく広がり、その中でモッチーが元気に跳ねる
4. 真ん中の段の左: 足もとに赤黒い光の輪が大きく広がり、その中でモッチーが重そうに肩を落とす
5. 真ん中の段の真ん中: 何も無い静かな闘技場の広い床を、ヘンガーが1体でぽつんと見回す
6. 真ん中の段の右: 手前にモッチーの後ろ姿。正面から大きな火の玉が迫る
7. 下の段の左: 巨大な黒いこぶしの影が、小さなピクシーの上に落ちてくる
8. 下の段の真ん中: 空から無数の光の矢が降り、モッチー・プラント・ニャーの3体がそろって見上げる
9. 下の段の右: ドラゴンの力強い爪の一撃。真ん中に白い衝撃の光

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-10.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-10(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-10」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-10.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 勝っている / 負けている / 自分の全体カードがある / 相手の全体カードがある / 全体カードが無い / ダメージを受けるとき / 受けると倒れる / 全体攻撃を受けた / 1番良い技。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 14. tactic-9-11(9つ・ピクシー・ガリ・ハム・ライガー・ヒノトリ・ウンディーネ・ケンタウロス・スエゾー・メタルナー)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
  ガリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/gali.png
  ハム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ham.png
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  ヒノトリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/phoenix.png
  ウンディーネ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/undine.PNG
  ケンタウロス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/centaur.png
  スエゾー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/suezo.png
  メタルナー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/metalner.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ピクシーが指先から青い稲妻の魔法を放つ
2. 上の段の真ん中: ガリの仮面が輝き、マントの中から紫と金のふしぎな光の輪があふれる
3. 上の段の右: ハムの軽い一発のジャブ。金色の小さな炎が1つだけ
4. 真ん中の段の左: ライガーが角に電気をまとって体当たりする
5. 真ん中の段の真ん中: ヒノトリが巨大な炎の鳥になって急降下する。画面いっぱいの炎
6. 真ん中の段の右: ウンディーネが両手を上げると大津波が立ち、並んだ3つの影をまとめてのみこむ
7. 下の段の左: ケンタウロスの槍が一直線に的の真ん中を突きぬく。横からの角度
8. 下の段の真ん中: 曲がりくねって逃げるハムを、スエゾーの光線が曲がりながら追いかける
9. 下の段の右: メタルナーの胸から出た銀色の輪が、ディノの体をぐるぐる巻きにする

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-11.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-11(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-11」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-11.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に かしこさの技 / 特殊の技 / 軽い技 / 中くらいの技 / 大技 / 全体攻撃 / 1体だけに攻撃 / 回避されない技 / 攻撃できなくする技。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 15. tactic-9-12(9つ・ゴースト・プラント・デュラハン・アローヘッド・グジラ・ニャー・キュービ・ナーガ・ハム)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ゴースト: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ghost.png
  プラント: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/plant.PNG
  デュラハン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/durahan.png
  アローヘッド: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/arrowhead.png
  グジラ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/zilla.png
  ハム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ham.png
  ニャー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mew.png
  キュービ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/kyubi.png
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ゴーストが口から冷たい息を吹き、相手の金色の炎を小さくする
2. 上の段の真ん中: プラントのつるが相手の影にからみ、赤い光の粒を吸い上げて花が大きく咲く
3. 上の段の右: デュラハンの剣が十字に2回きらめく。2本の光のあとが重なる
4. 真ん中の段の左: アローヘッドのとがった尾が、青い光の盾をまっすぐ突き破る
5. 真ん中の段の真ん中: ひらりとよけたハムにも、グジラの大きな水しぶきのはしがかかる
6. 真ん中の段の右: ニャーの爪が光り、相手の竜の形の影だけに大きな傷の光がつく
7. 下の段の左: キュービの大きな狐火が途中で3つに分かれて別々の向きへ飛ぶ
8. 下の段の真ん中: ナーガの両腕の爪が左右から同時に振りおろされる。左は赤、右は青の光
9. 下の段の右: ハムが投げた三日月形の光が、ぐるりと弧をえがいて手もとへ戻ってくる

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-12.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-12(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-12」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-12.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に ガッツを減らす技 / 吸い取る技 / 2回攻撃の技 / 防御で減らない技 / 回避されても半分の技 / 種族に強い技 / ダメージを割り振る技 / 2枚同時の技 / 手札に戻る技。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 16. tactic-9-13(9つ・モッチー・ディノ・ガリ・ピクシー・ウンディーネ・ヘンガー・メタルナー・ワーム)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
  ガリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/gali.png
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
  ウンディーネ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/undine.PNG
  ヘンガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/henger.png
  メタルナー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/metalner.png
  ワーム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/worm.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: モッチーのこぶしに、光るカードが1枚ぴたりと貼りついて力がみなぎる
2. 上の段の真ん中: 赤く光るカードがディノのきばに重なり、きばが大きく燃える
3. 上の段の右: 光るカードが網に変わり、ガリの前で逃げる影をつつみこむ
4. 真ん中の段の左: 光るカードが羽に変わり、重そうな金色の炎の玉をピクシーが軽々と持ち上げる
5. 真ん中の段の真ん中: ウンディーネがしずくの光をモッチーへ落とし、傷が消えていく
6. 真ん中の段の右: ガリのマントの中の闇から、裏向きのカードが1枚すうっと浮かび出る
7. 下の段の左: ヘンガーが足から青い炎を吹いて、まっすぐ空へ飛び立つ
8. 下の段の真ん中: メタルナーが銀の玉の中に入り、飛んでくる炎がすべってそれる
9. 下の段の右: 木の枝の大きなまゆが割れ、中から虹色のちょうの羽がのぞく。下にワームの抜けがら

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-13.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-13(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-13」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-13.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 付けるカード / 付ける: ダメージを上げる / 付ける: 回避させない / 付ける: ガッツを軽くする / 特殊技で回復 / 特殊技で引く / 特殊技で空中へ / 特殊技で安全に / まゆと羽化。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 17. tactic-9-14(9つ・ディノ・ゴーレム・グジラ・ニャー・デュラハン・ジョーカー・ワーム・ゲル・モノリス)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  グジラ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/zilla.png
  ニャー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mew.png
  デュラハン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/durahan.png
  ジョーカー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/joker.png
  ワーム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/worm.png
  ゲル: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/jell.png
  モノリス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/monol.png
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: 並んだ仲間の中から、ディノが1歩前へとび出す
2. 上の段の真ん中: ゴーレムが後ろであぐらをかいて腕を組み、仲間の背中を見守る
3. 上の段の右: 元気いっぱいのグジラが、疲れたモッチーの前へ出て胸をたたく
4. 真ん中の段の左: ニャーが毛布にくるまって、たき火のそばで丸くなって休む
5. 真ん中の段の真ん中: デュラハンが一太刀だけ振って、剣をさやへおさめる静かな横顔
6. 真ん中の段の右: ジョーカーの鎌の風で、裏向きのカードが何枚も空へ吹き飛ばされる
7. 下の段の左: 地面から飛び出したワームが、裏向きのカードの山を下から突き崩す
8. 下の段の真ん中: ゲルが水のかたまりをぶつけて、相手の大きな金色の炎を消す。湯気
9. 下の段の右: モノリスが地面からせり上がって壁になり、炎を受け止める

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-14.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-14(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-14」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-14.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に このモンスターから攻める / このモンスターは攻撃しない / 元気な子が先に / 弱った子は休む / 攻撃は1回だけ / 相手の手札を捨てさせる / 相手の山札を減らす / 相手のガッツを減らす / 守る。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 18. tactic-9-15(9つ・ゴーレム・ゲル・アローヘッド・デュラハン・モッチー・ディノ・ドラゴン・スエゾー)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  ゲル: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/jell.png
  アローヘッド: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/arrowhead.png
  デュラハン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/durahan.png
  ピクシー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
  ドラゴン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dragon.png
  スエゾー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/suezo.png
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: ゴーレムが両腕を顔の前で組んで、岩のように攻撃を受け止める。青い火花
2. 上の段の真ん中: ゲルのやわらかい体に火の玉がめりこみ、小さくなっていく
3. 上の段の右: 小石は殻ではじいて気にせず、上から落ちる大岩にだけアローヘッドが爪を構える
4. 真ん中の段の左: ひざをついたデュラハンが、ぎりぎりで盾をかかげて最後の一撃を止める。白い火花
5. 真ん中の段の真ん中: ゴーレムが小さなピクシーの前に背中を向けて立ち、炎を代わりに受ける
6. 真ん中の段の右: モッチーが両手を下ろして目をつぶり、風のかたまりをお腹でどんと受ける
7. 下の段の左: ディノが足をふんばり、地面から赤い光を吸い上げて体が光りだす
8. 下の段の真ん中: 怒りで真っ赤に燃えるドラゴンの顔の大写し。目が白く光る
9. 下の段の右: スエゾーが目を閉じて力をため、後ろに同じ形の大きな光の影が立つ

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-15.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-15(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-15」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-15.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 防御で守る / 半分にして守る / 大きい攻撃だけ守る / 倒れるときだけ守る / 味方をかばう / 守らない / 溜め技 / 怒り / 次のターンに倍。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 19. tactic-9-16(9つ・ディノ・ガリ・モノリス・ゴースト・ドラゴン・オボロゲソウ・メタルナー・プラント)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  ドラゴン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dragon.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
  ガリ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/gali.png
  モノリス: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/monol.png
  ゴースト: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/ghost.png
  オボロゲソウ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/oboro.png
  ナーガ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/naga.png
  メタルナー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/metalner.png
  プラント: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/plant.PNG
- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/back.jpg
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦3・横3の9マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
1. 上の段の左: 赤い光の輪から炎が吹き上がり、中のディノとドラゴンが燃える力を受ける
2. 上の段の真ん中: 光の輪の上に大きな金のてんびんが立ち、皿に金色の炎の玉がのる。後ろにガリ
3. 上の段の右: 青い光の輪の四すみにモノリスが立ち、空から落ちる巨大な火の玉が途中で小さくしぼむ
4. 真ん中の段の左: 光の輪が渦になり、裏向きのカードの山が砂のようにくずれて吸いこまれる。上にゴースト
5. 真ん中の段の真ん中: 金の光の輪の中で、ドラゴンが王のように堂々と立ち、赤いじゅうたんがのびる
6. 真ん中の段の右: 光の輪の半分が海、半分が空に変わり、地面にいたディノが水と風に包まれて驚く
7. 下の段の左: 紫の光の輪から毒の霧が立ちのぼり、オボロゲソウが笑う。奥でナーガがせきこむ
8. 下の段の真ん中: 光の輪の上に透明な天井ができ、ふくらんだ金色の炎の玉がつかえて上がれない。下にメタルナー
9. 下の段の右: 緑の光の輪から木が生え、枝に実のように裏向きのカードがなる。下にプラント

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- 9マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/card-tactics/received/
ファイル名: tactic-9-16.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-16(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-16」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-16.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 場: ダメージを足す / 場: 払うガッツを変える / 場: 大きいダメージを封じる / 場: 山札を削る / 場: 純血のプライド / 場: 特徴を変える / 場: じわじわ減らす / 場: ガッツの上限 / 場: 出すと引く。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```
