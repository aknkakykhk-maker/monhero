# iPhone(WebKit)だけの崩れの見回り(2026-12-24)

新しい見た目の画面を、WebKit と Chromium の両方で同じ手順で開き、全部品の位置と幅を機械で比べた。前後の写真は `before-after.webp`。

## 見つけた物

| | 画面 | iPhone だけに起きる事 | 原因 | 直し |
| --- | --- | --- | --- | --- |
| 1 | 全部の画面(目に見えたのは助手ライフの家の札) | 狭い所の文が余計に折れて、下が切れる | `.mh-app { text-wrap: pretty }`。WebKit 26 は行の数を増やす(幅90pxで7行→11行・120pxで5行→7行・220px以上は同じ) | `@supports (word-break: auto-phrase)` で囲み、Chromium 系だけに掛ける |
| 2 | タクティクスプロの難易度の札 | 「ブリーダー×1.5」が枠の外へ出る | `white-space: nowrap` の中の `<wbr>` を、WebKit は折らない | その行だけ `whitespace-normal` |
| 3 | MFバトルカードのルール | 見出しの番号が全部「0」 | `content-visibility: auto` の中で `counter()` の数が切れる | 番号を部品から直に渡す(`data-card-rule-no`) |

見分けの難しい物: `<select>` が手元の WebKit では白地に薄い字になる(モンサクの並べ替えなど)。Linux 版の WebKit が端末の部品をそのまま描くためで、iPhone では出ないと見ている。実機では未確認。

## iPhone だけ崩れる CSS の形(新しく書く時に避ける)

- `display:block` の `button` に、`flex-direction:column` と `align-items:flex-start / center` が残っている(中身が縮む。モンヒロビートのモード選び)
- `white-space:nowrap` の中の `<wbr>`(折れない)
- `text-wrap: pretty` を狭い所に使う(行が増える)
- `content-visibility` や `contain: style` の中の `counter()`(0 になる)

## 道具の使い方

**WebKit の通信は、Service Worker が入ると `page.route` の差し替えを通らず、本物の Supabase へ書き込む**(この見回りの始めに起きた)。必ず `tools/one.sh` から動かす。外の網が無い囲い(`unshare -n`)の中で走り、外の網があると `shim.js` が始まらずに止まる。

```
PLAYWRIGHT_BROWSERS_PATH=$PWD/tools/out/pw-webkit node /opt/node-tools/node_modules/playwright/cli.js install webkit   # 約10秒
node /opt/node-tools/node_modules/playwright/cli.js install-deps webkit                                               # 約20秒
node tools/build.js                                        # 忘れると、手元に残った古い見た目を撮る
export WK_DIR=<置き場>; bash docs/progress/webkit-sweep-2026-12-24/tools/batch.sh t2 docs/progress/webkit-sweep-2026-12-24/tools/list-tate.txt   # 両方のブラウザで撮る(4コアで約20分)
node docs/progress/webkit-sweep-2026-12-24/tools/link.js t2                                      # 場面の名前で1か所に集める
node docs/progress/webkit-sweep-2026-12-24/tools/cmp.js $WK_DIR/v/t2/all-webkit $WK_DIR/v/t2/all-chromium 6   # ずれだけを出す
```

- `VP=844x390` で画面の大きさを替える。切り欠きの余白は縦(上47・下34)と横(左右47・下21)を自動で入れる
- `list-more.txt` は、次に回す物(フレンド・起動・周回中の札・事件簿の読む所・試合の場)

## 2周目(12/24 夜)

前後の写真は `round2-1.webp`・`round2-2.webp`・`round2-3-home.webp`。高さの低い縦(390×664)で、モンヒロビートのほかの場面を一回りした。

| | 画面 | 起きる事 | どの端末で |
| --- | --- | --- | --- |
| 1 | モンサクのトレーニング選び | 状態の札が「残り◯ターン」に重なって両方読めない | 縦の全部 |
| 2 | 合体の副を選ぶ | モンスターの絵が画面いっぱいを基準に出て、下のボタンの字を隠す | 縦で高さ641以上 |
| 3 | お布施 | モンスターの名前が押しつぶされて消える | 高さ601〜760 |
| 4 | カード・ビートのランクアップ(もらった物4つ以上) | 「押すと閉じる」が札の字に重なる | 高さ621〜720 |
| 5 | `jaWrap` を通す文の全部 | 開きかっこだけが行の終わりに残る | iPhone だけ |
| 6 | お知らせのタブ・ホームの「99+」 | 丸からはみ出す・右端で切れる | 全部 |
| 7 | 合体の確認のボタン | 2段の字がくっつく | 全部 |

- 5の原因: WebKit は `word-break:keep-all` のとき、開きかっこのすぐあとで折る(U+2060 を入れても止まらない)。かっこと次の1字を `white-space:nowrap` で包む。`keep-all` を直に書いて `jaWrap` を通さない文には、まだ残る
- **不具合でなかった物**: ① 対戦が始まった直後に WebKit が落ちる = 動きかフィルターのどちらかを切ると落ちない。落ちた所は、メインではないスレッドで層の木をたどる途中(記号が無く関数名は未確認)。Linux 版だけの描き方の所と見ている(実機は未確認)。撮る時は `STILL=1` で動きを止める ② `reward-fx-cards.js` の「マスモンに登録」で絵が巨大 = 道具が裸の絵を渡しているだけ(本編は `rwf-monpic` で包む) ③ 助手ライフの「見守る」で人が出ない = 台が混んでいて、絵の用意の途中を撮っただけ(撮り直しは未)
- 道具の足し: `shim.js` が、押せないボタン・画面の外・切れた字・行末のかっこを `trouble` に残す → `trouble.js <置き場>` で一覧。`list-2.txt` が2周目の一覧。`ENGINES=webkit`・`P=3`・`TRY=1`・`MH_ROOT`(別の作業ツリー)・`PW_WK` を渡せる。4コアでは同時3本まで(4本で負荷が25を超え、組み立てと重ねると遅い)

## 次のまとめ(縦320で見つけて、まだ直していない物・困る順)

1 モンサク320: イッサ博士の吹き出しの後半が切れて読めない(suc1/017)
2 モンサク320: トレーニングの仲間の札が、忠誠・方針の行に重なり名前が切れる(kit .s320 .v-trov top:152)
3 モンサク320: ホームの状態の札3枚目が吹き出しに隠れる(suc1/025)
4 カードの記録「うち投/了1」90-card-rank.jsx:789
5 ごほうびの窓「スコ/ア」「受け取りま/した」44-reward-fx.jsx .rwf-row small / h3
6 事件のページ「咲くま/で」「綴じられま/す」79-casebook.jsx
7 モンサク320: 「かしこさ」が棒にかかる

## まだ見ていない所

横 844×390 の一回り・縦320のモンサクの残り(suc2〜4)・390×664 の対戦中・WAVE のリザルト・強化を選ぶ所(`STILL=1`)と、フレンド・図鑑・ランキング(タブを足す直しが main に入った後)。
