# ビートクエスト: 防具とアクセをモンスターの見た目に出す(モッチー・ライガー・スエゾー)

**公開の印 `BEAT_QUEST_WEAR_ON` は切・配信の一覧(`parts.json`)にも入れていない。** 遊ぶ人の画面は何も変わらない。

| 見る物 | 写真 |
| --- | --- |
| 3体の15通り(仮面・マント・胴着・盾・首飾り × U・t08・t14) | [モッチー](mocchi-full.webp) / [ライガー](tiger-full.webp) / [スエゾー](suezo-full.webp) |
| 14の位の全部 | [モッチー](ranks-mocchi.webp) / [ライガー](ranks-tiger.webp) / [スエゾー](ranks-suezo.webp) |
| 付け根の5倍 | [seams3-5x.webp](seams3-5x.webp) |
| 本当に付けた装備で、入口・研究所・ステータス・「装備の表示」の窓 | [screens.webp](screens.webp) |
| 技・敵の技・倒れる場面・染めた色・横画面 | [moves.webp](moves.webp) |
| 1回目の見本の動画 | [モッチー](mocchi.mp4) / [ライガー](tiger.mp4) / [スエゾー](suezo.mp4) |

## 部品(この順で並べる)

| 部品 | 中身 |
| --- | --- |
| `39-beat-quest-wear-gear.jsx` | 装備の表。装備の絵の目印(目の穴・背すじ・すそ…)と、体のどこへ運ぶか。14の位 |
| `39-beat-quest-wear.jsx` | 体の表 `BEAT_QUEST_WEAR_KIDS`(1体足すと全部の装備が付く)と描き方。選ぶ画面・技の舞台・ライガーの横向き・スエゾーのしっぽ |
| `39-beat-quest-wear-kit.jsx` | 付けている防具とアクセ → 見た目、部位ごとの表示、絵の用意 |

本体は、差し込み口 `BEAT_QUEST_WEAR_IN`(`39-beat-quest-wield-grip.jsx`)だけを呼ぶ。印が切の間は空で、どの画面も今までと同じ道を通る。

**印を入れる日にする事**: ①`parts.json` で武器の部品(`39-beat-quest-wield-grip.jsx`)より後に3つを並べる ②`BEAT_QUEST_WEAR_ON` を `true` にする ③`beat-quest-wear-off-check.js` の「配信対象に入っていない」「印が切」の2つを逆にする ④更新履歴とヘルプ ⑤ミハリの確認

## 見え方の決まり

- 装備の一覧用の絵を、体に合わせてなめらかに曲げて重ねる。モンスターの元の絵は変えない
- 仮面で葉っぱの帽子が隠れるのはそのまま(社長の決め)
- 下げる物のひもは、着る物の下を通る。端は体の後ろへ回り込んで消える。胴着の時は、びょうと短いひもで下げる
- スエゾーは、玉を頭に見立てて下に胴着を着せる。下げる物は、舌に隠れない右側。指揮棒と音叉も、持ち手をひもに結んでまっすぐ下げる
- アクセは3つまで付くので、下げる物が重ならないよう、空いている所へ回す(`beatQuestWearPins`)
- 必殺(EX)と合体技の場面は、今は武器も出ない素の姿なので、防具とアクセも出ない

## 部位ごとの表示

- ステータス画面の「装備の表示」で、武器・頭・体・腕・下げ物を、1体ずつ・全員まとめて選べる。窓の上にいまの姿が出て、その場で替わる
- 部位は「見える所」で分ける。胸の枠の仮面・お守りの枠の花は「頭」
- 保存は新しいキー `mh_beat_quest_wear_see_v1`。武器の表示(`mh_beat_quest_wield_see_v1`)は形も意味も変えない。見た目だけで、強さは変わらない

## 重さ

CPU を4倍遅くして、敵の技の場面の用意を4回ずつ測った(`beat-quest-wield-shots.js --perf`)。

| | 1回目 | 2回目 | 3回目 | 4回目 |
| --- | --- | --- | --- | --- |
| 装備なし | 2636ms | 1253ms | 1599ms | 1562ms |
| 装備あり(マント・腕輪・花・鈴) | 3289ms | 2462ms | 1098ms | 1260ms |

- 着せた形は、同じ装備なら1度だけ作る。入口に3体が並んだ時に焼けるので、戦いの中では使い回すだけ
- 入口で焼けていないまま、戦いを開いてすぐ技が出ると、4倍遅い状態では舞台が間に合わず、1回目だけ前の演出で出る(元からある決まり)

## 撮り直す・確かめる

```sh
node tools/build.js
node tools/mode/beat-quest-wear-off-check.js                       # 印が切・品×位の表の抜け・表示の保存
node tools/mode/beat-quest-wear-shots.js Mocchi <出す先> chest-mask:U,chest-vest:t14+arm-ring:t12
node tools/mode/beat-quest-wield-shots.js --out <出す先> --only on --scenes stand,tech,own,foe --wear chest-vest:t12+arm-bangle:t12
node tools/mode/beat-quest-wield-place-shots.js --out <出す先> --scenes hub,gear --wear 'Mocchi=cursed_mask:L+gamble_ring:R;Tiger=…;Suezo=…'
node tools/mode/beat-quest-wield-place-shots.js --out <出す先> --scenes status --kid 1 --wear '…'
```

## まだの事

- 実機
- 残り28体(体の表を1体ずつ足す)
- 位15・16(絵は main にあるが、まだ手に入らない)と、いまの品が使っていない絵(指ぬきでない手甲の Ⅴ〜・`arm-tool`)
