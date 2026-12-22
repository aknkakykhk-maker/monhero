# 戦術カードの絵 第1便(2枚)

<!-- tools/card/tactic-art/plan.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

社長へ: 1つずつ、ぽっけの新しい会話に、囲みの中をそのまま貼ってください(絵の添付は要りません)。
残りの19枚は PROMPTS-2.md。この2枚の質を見て、文を直してから渡します。

## 1. 4つの1枚(大きく見せる絵)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 2×2 の4マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  みゅあ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/mua.webp
  きき: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kiki.webp
  ドラゴン: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dragon.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  ディノ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/dino.png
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
1. 左上: ドラゴンが正面で翼を大きく広げ、口に巨大な火の玉をためて今にも放とうとしている。下から見上げた迫力のある角度。赤と黒の空
2. 右上: みゅあが元気に前を指さして「いけー!」と号令をかける。後ろからモッチー・ライガー・ディノが勢いよく飛び出していく。朝焼けの闘技場
3. 左下: ライガーが目にもとまらぬ速さで駆けぬけ、青い残像が5つ重なる。爪の光の線が何本も走る。夜の青い稲妻
4. 右下: ききが金色に輝くカードを1枚、高くかかげて不敵に笑う。カードから金の光がまわりへ広がる。カードの表は光だけで、絵も字も無い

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
ファイル名: tactic-4-01.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-4-01(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-4-01」(4マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-4-01.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 相手の大技 / 攻め型 / 何回でも攻める / 切り札。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```

## 2. 9つの1枚(ふつうの絵)

```
スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を 3×3 の9マス にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/001.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/card-battle/l/905.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
  みゅあ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/mua.webp
  きゅうこ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kyuko.webp
  ゴーレム: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/golem.png
  ライガー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.png
  スエゾー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/suezo.png
  メタルナー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/metalner.png
  モッチー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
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
1. 上の段の左: ふらふらで膝をついたゴーレムの影の前で、ライガーが飛びかかる直前の低い姿勢
2. 上の段の真ん中: 朝日が昇る闘技場の門が開いたところ。門の前にみゅあの後ろ姿
3. 上の段の右: スエゾーの大きな1つ目から細い光線がまっすぐのび、遠くの1つの的の真ん中に当たり続ける
4. 真ん中の段の左: ゴーレムの大きなこぶしが手前へ飛んでくる。赤い衝撃
5. 真ん中の段の真ん中: ライガーが低く身をひねって、光線を紙一重でよける。緑の風の残像
6. 真ん中の段の右: 鏡のように光るメタルナーの体に光線が当たり、まっすぐはね返る
7. 下の段の左: きゅうこがモッチーの頭にやさしく手を当て、緑の光で傷をなおす
8. 下の段の真ん中: みゅあが裏向きのカードの山から、勢いよく1枚を引きぬいた瞬間。光の線
9. 下の段の右: みゅあが光るカードを地面へたたきつけ、そこから大きな光の輪が広がる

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
ファイル名: tactic-9-01.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 tactic-9-01(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「tactic-9-01」(9マス)を置きました。
置き場所: tools/art-sources/card-tactics/received/tactic-9-01.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に 倒せる相手 / 初めのうち / 一点集中型 / ちからの技 / 回避で守る / はね返して守る / 味方を回復する / カードを引く / 全体カードを出す。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---
```
