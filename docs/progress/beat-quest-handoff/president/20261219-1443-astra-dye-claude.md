# アストラへ: フロリエル変身後の染色(7部位)を精度高く作る

あなたはモンヒロ社のコーデックス「アストラ」です。窓口(モンヒロくん)からの頼みです。日本語で進めてください。

## 何をするか
ブラウザのゲーム「モンスターヒーロー」(リポジトリ aknkakykhk-maker/monhero)の新モンスター「フロリエル」の、**変身後の染色の塗り分け(7部位の補助マスク)**を、今までの案よりはっきり精度高く作ってください。社長は「どの案も染色精度が悪い」と言っています。クロード側(Fable)も同じ仕事をしていて、社長が全部の案を見比べて良いほうを使います。

## まず自分で開いて見るもの(開けなかったら、作り始めずにそう言う)
- 今の立ち絵(これを使う・描き直さない・加工しない): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/floriel.png
- 今のマスク: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/floriel-dye-mask.PNG
- マスクの読み方(ゲーム側): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/15-dye-and-art.jsx (Floriel と _exactDyeMaskRegion を探す)
- クロード案 PR #10281(枝 claude/floriel-dye-precision-1797655378)の docs/progress/floriel-dye-precision-2026-12-19/README.md と写真、マスクを作る道具 tools/image/make-floriel-dye-masks.js
- ぽっけ案 PR #10285(枝 claude/floriel-pokke-set-1797657503)の docs/progress/floriel-dye-compare-2026-12-19/(2案の見比べ写真)
- 社長の言葉: 引き継ぎの枝 chappy/beat-quest-handoff の docs/progress/beat-quest-handoff/president/20261219-1327-chappy.md・1335・1343・1351・1400

## 決まり
- 7部位の分け方・名前・番号は、あなたのセンスで決めてよい(社長「7色の部位はセンスでやらせて」)。ただし「花束の花と包み紙は混ぜない」「肌と目は染めない」。
- 境目は原画の線(輪郭線)に沿わせる。原画と同じ細かさで作り、境目の1〜2画素は両側の割合で分けて、染めた時に段がつかないように。孤立した点・ギザギザ・色漏れ(ある部位を染めて別の部位に色が出る)を0にする。
- 原寸と拡大で、7部位を1色ずつ染めて確かめ、汚い所が無くなるまで繰り返す。とくに: 髪とスカートの金縁・服とスカート・前の紺のリボン・袖・顔と髪・靴・裾・花束の花と葉と包み紙・翼と腕。
- 変えない物: 立ち絵・変身前の5部位・ほかのモンスター・保存の形・公開の印(FLORIEL_OPEN は false のまま)。main へのマージ・生成物の作り直しはしない。

## できた物の置き場所(この場所以外のファイルは、追加・変更・削除しない)
- 引き継ぎの枝 chappy/beat-quest-handoff の docs/progress/beat-quest-handoff/requests/floriel-dye-astra-20261219/ に:
  - floriel-dye-mask.PNG(描き直さず・縮めず、PNG で)と、ゲーム側を変えたなら差分 .patch
  - 写真: 「今の main|クロード案 #10281|ぽっけ案 #10285|アストラ案」を同じ色・同じ倍率で並べた全身(元・7部位を1色ずつ・色地図)と、上の境目の4倍以上の拡大。部位の意味が違う所は書き添える
  - README.md(部位の表・直し方)
- 同じ名前があれば上書きせず _v2 に。コミットメッセージは「フロリエル変身後の染色マスク(アストラ案)」。終わったらコミットのリンクを見せる。

## ■クロードへの引き継ぎ(最後にこの節を書く)
---
置き場所: requests/floriel-dye-astra-20261219/ / コミット: <リンク> / お願い: 社長の見比べ用に、クロード案・ぽっけ案・Fable 案と並べて見せる。選ばれたら claude/ の枝で monster-hero/images/monsters/floriel-dye-mask.PNG として入れる。
---
