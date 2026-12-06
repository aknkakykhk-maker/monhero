# 神殿と中の画面を1画面・手本の水準に(2026-12-06 台帳 r1206-003)

社長(写真 [`president-shots-2026-12-06/`](../president-shots-2026-12-06/))「神殿は1画面に収まるようにしてほしい」「中に入った画面はまだしょぼい表示なんだね」。
見た目だけ。値段・数字・保存データ・遊び方は変えない。できた画面から1つずつ PR にする。

## 1. 神殿の入口

社長の写真では、大きな絵の下の「再生・合体」の板と6つの板のうち、下の段(お布施・転生・寄付)が画面の下で切れていた。
社長の端末はホーム画面に置いたアプリの形で、上下の安全な余白のぶん、使える高さが 844 より短い。絵の高さを「画面の高さの 40%」と
決め打ちしていたので、吹き出しが3行になると板が下へ押し出された。

| | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 直す前 | ![](entrance/before-390x844.png) | ![](entrance/before-320x568.png) | — |
| 直した後 | ![](entrance/after-390x844.png) | ![](entrance/after-320x568.png) | ![](entrance/after-844x390.png) |

### 突き合わせ

| 社長の指摘・起きていたこと | 直し方 |
| --- | --- |
| 下の段の板が切れて、送らないと見えない | 絵を「残りの高さいっぱい・上限は高さの 40%」(`PlaceHero` の `short`。マーケットの入口と同じ)にし、板の一覧は中身の高さ(`flex-initial`)にした。吹き出しが何行でも、板は全部最初から見え、絵が縮んで吸う。390×844 は送りなし、320×568 も送りなし(絵は 155px) |
| 「1周目 W7/10・休み」の札が絵の角にはみ出す | 裏クイックの札は、押せる物にかからない所を探して浮く。絵は押せる物でないので角に乗っていた。見出しの右に札の置き場所(`data-quick-anywhere-slot`・96×40)を空け、そこに入るようにした(HOME と同じ仕組み) |
| 絵は主役のまま | 絵は消さず、上限 40% のまま。縮むのは足りないときだけ |

変えていない物: 板の並び・言葉・押した先・検査の目印(`mh-temple-menu-card`・`mh-transcend-link`・`data-soul-rank-link`)。

## 2. 神殿の中の画面(再生のベースモン選び・合体・限界突破・超越・魂格進化・お布施・転生・寄付)

社長の写真2枚目(再生のベースモン選び): 紺の札に小さな丸い絵と名前・総合力が並ぶだけで、神殿の中だと分かる物が無い。
ほかの7つも同じで、紺の札 + 色ちがいの帯(紫・黄・桃)+ 2〜3行の説明が上に積まれていた。

止め絵はマスモンを8体入れて撮った(`SHOT_MASU=1`・ボットのまっさらなブラウザだけ)。

| 画面 | 直す前 390×844 | 直した後 390×844 | 直す前 320×568 | 直した後 320×568 |
| --- | --- | --- | --- | --- |
| regen | ![](inner/regen-before-390x844.png) | ![](inner/regen-after-390x844.png) | ![](inner/regen-before-320x568.png) | ![](inner/regen-after-320x568.png) |
| fusion | ![](inner/fusion-before-390x844.png) | ![](inner/fusion-after-390x844.png) | ![](inner/fusion-before-320x568.png) | ![](inner/fusion-after-320x568.png) |
| rebirth(別の PR・ミハリの確認つき。gate が表示用の `normalizeMasuProgression` の行を保存データの疑いとして拾ったため) | ![](inner/rebirth-before-390x844.png) | ![](inner/rebirth-after-390x844.png) | ![](inner/rebirth-before-320x568.png) | ![](inner/rebirth-after-320x568.png) |
| transcend | ![](inner/transcend-before-390x844.png) | ![](inner/transcend-after-390x844.png) | ![](inner/transcend-before-320x568.png) | ![](inner/transcend-after-320x568.png) |
| soul | ![](inner/soul-before-390x844.png) | ![](inner/soul-after-390x844.png) | ![](inner/soul-before-320x568.png) | ![](inner/soul-after-320x568.png) |
| offering | ![](inner/offering-before-390x844.png) | ![](inner/offering-after-390x844.png) | ![](inner/offering-before-320x568.png) | ![](inner/offering-after-320x568.png) |
| reincarnate | ![](inner/reincarnate-before-390x844.png) | ![](inner/reincarnate-after-390x844.png) | ![](inner/reincarnate-before-320x568.png) | ![](inner/reincarnate-after-320x568.png) |
| donation | ![](inner/donation-before-390x844.png) | ![](inner/donation-after-390x844.png) | ![](inner/donation-before-320x568.png) | ![](inner/donation-after-320x568.png) |

### 突き合わせ(どの画面にも同じ形で当てた)

| 前(AIっぽい所) | 後 | 決まり |
| --- | --- | --- |
| 神殿の中だと分かる物が無い(紺の地と紺の札だけ) | 見出しのすぐ下に**神殿の絵の帯**(`TempleBand`・縦は 84〜120px)。入口の主役の絵と同じ絵 | §0b-2・10 |
| 色ちがいの帯(桃「虹のプシュケー 所持」・黄「勇者の証 所持」・紫の2行の説明)が画面ごとにばらばら | 帯の下の端に**石の札を1枚**敷き、所持・要る物を1行で(入口の石の板と同じ色)。超越は「要る物 🌈5,000 💎1,000,000 / 所持 🌈N」(足りなければ赤) | §0b-3・6・§6 |
| 2〜3行の説明(超越・魂格進化・寄付・合体の見出しの補足) | 1行にした。数字は前と同じ定数から | §0b-6 |
| 「タップすると再生前の性能を確認できます」 | 消した(札を押せば分かる)。見出しの右に数だけ(「8体」) | §0b-8 |
| 再生: 紺の札に 48px の丸い絵 | **石の札**(`PlaceCard`)に全身の絵を札いっぱい・下合わせ。名前と総合力の2行は前と同じ | §0b-1・10・§8 |
| マスモンの一覧の札のふちが画面ごとに紫・黄・空色・紫 | 中身(共通のモンスターの札)はそのまま、**ふちを石の色**にそろえた(`.mh-temple-card`)。選んだ札は黄(§6 の選択中) | §6 |

変えていない物: 押した先・並び・並べ替え・数字・値段・保存・検査の目印(`data-transcend-candidate`・`data-soul-rank-candidate`・`data-breakthrough-why` など)。
選んだ後の画面(固有技選択・超越の儀式・魂格進化の儀・お布施の量を決める画面・合体の副と確認)は、次の PR で同じ形に直す。
| 寄付の下の列: 紫→橙のグラデーションの「選んだマスモンを寄付する」・「虹のプシュケー ×0」が 320 で折れる | 金の板 `PlateButton`「寄付する ▶」・プシュケーは決まった記号 🌈 にして1行 | §3・§9 |
| 説明の行(`renderScreenNote`)が 320 で2行に折れる(合体・限界突破・転生・お布施) | 1行に短くした。前の文の中身は「詳しく」の中にそのまま | §0b-6 |

撮り方: `SHOT_MASU=1 node tools/browser/visual-shoot.js --only temple-regen,temple-fusion,temple-rebirth,temple-transcend,temple-soul,temple-offering,temple-reincarnate,temple-donation --sizes tate,tate-s,yoko`
(場面 `temple-*` は既定では撮らない。`SHOT_MASU=1` はボットのまっさらなブラウザにマスモンを8体入れる)

## 3. マーケットの中の画面(ダイヤショップの4つのタブ・ブリーダーP交換所・アイテム交換所・ビートP交換所)

社長の写真3枚目(ダイヤショップ): 水色の帯に所持ダイヤ・水色の帯に「品を押すと詳しく見られます…」・紺の札の羅列。
マーケットの入口(M/B管理とマーケットの入口)は別の会話が直しているので触っていない。

| 画面 | 直す前 390×844 | 直した後 390×844 | 直す前 320×568 | 直した後 320×568 |
| --- | --- | --- | --- | --- |
| diamond | ![](market/diamond-before-390x844.png) | ![](market/diamond-after-390x844.png) | ![](market/diamond-before-320x568.png) | ![](market/diamond-after-320x568.png) |
| diamond-assist | ![](market/diamond-assist-before-390x844.png) | ![](market/diamond-assist-after-390x844.png) | ![](market/diamond-assist-before-320x568.png) | ![](market/diamond-assist-after-320x568.png) |
| diamond-item | ![](market/diamond-item-before-390x844.png) | ![](market/diamond-item-after-390x844.png) | ![](market/diamond-item-before-320x568.png) | ![](market/diamond-item-after-320x568.png) |
| diamond-costume | ![](market/diamond-costume-before-390x844.png) | ![](market/diamond-costume-after-390x844.png) | ![](market/diamond-costume-before-320x568.png) | ![](market/diamond-costume-after-320x568.png) |
| breeder | ![](market/breeder-before-390x844.png) | ![](market/breeder-after-390x844.png) | ![](market/breeder-before-320x568.png) | ![](market/breeder-after-320x568.png) |
| exchange | ![](market/exchange-before-390x844.png) | ![](market/exchange-after-390x844.png) | ![](market/exchange-before-320x568.png) | ![](market/exchange-after-320x568.png) |
| event | ![](market/event-before-390x844.png) | ![](market/event-after-390x844.png) | ![](market/event-before-320x568.png) | ![](market/event-after-320x568.png) |

| 前(AIっぽい所) | 後 | 決まり |
| --- | --- | --- |
| 売り場に入ると市場らしい物が無い | 所持の帯(`MarketBalanceBar`)を、入口と同じ**市場の絵の帯**にした(縦 84〜120px。320×568 と横の低い画面は絵を外す) | §0b-2・10 |
| 通貨ごとの色の帯(水色・黄・紫)に所持を並べる | 絵の下の端に**木の札1枚**(入口の屋台の板と同じ色)で1行。3つの通貨(アイテム交換所)も同じ札に並べる | §0b-3・§6 |
| 「品を押すと詳しく見られます。ダイヤが足りない品は値段が赤」の帯 | 消した(札を押すと沈む・値段が赤いことで分かる) | §0b-8 |
| 札が紺の地 | ふちを屋台の木の色・地を温かい暗さに(`.mh-market-card-face`)。持っている品(緑)・近日(灰)の色はそのまま | §6 |
| 値段のボタンが平らな橙の四角で、押すと縮む | 下に濃いべた影を付け、押すと沈む板にした | §3-2 |
| 320×568 のダイヤショップで値段のボタンが札の右からはみ出す(「150,000」が切れる) | 320 幅だけ札を1列にした | §9・§10 |

変えていない物: 品・値段・並び・買う手順・検査の目印(`data-market-balances`・`data-market-balance`・`data-market-row-card`)。
撮り方: `node tools/browser/visual-shoot.js --only market-diamond,market-diamond-assist,market-diamond-item,market-diamond-costume,market-breeder,market-exchange,market-event --sizes tate,tate-s,yoko`

## 4. 神殿の選んだ後の画面(再生詳細・お布施の量を決める・合体の副を選ぶ)

| 画面 | 直す前 390×844 | 直した後 390×844 | 直す前 320×568 | 直した後 320×568 |
| --- | --- | --- | --- | --- |
| 再生詳細 | ![](detail/regen-detail-before-390x844.png) | ![](detail/regen-detail-after-390x844.png) | ![](detail/regen-detail-before-320x568.png) | ![](detail/regen-detail-after-320x568.png) |
| お布施の量 | ![](detail/offering-detail-before-390x844.png) | ![](detail/offering-detail-after-390x844.png) | — | — |
| 合体の副 | ![](detail/fusion-sub-before-390x844.png) | ![](detail/fusion-sub-after-390x844.png) | ![](detail/fusion-sub-before-320x568.png) | ![](detail/fusion-sub-after-320x568.png) |

| 前(AIっぽい所) | 後 | 決まり |
| --- | --- | --- |
| 再生詳細: 見出しの名前と 128px の小さな絵 | 神殿の絵の上にモンスターを全身で大きく立たせ(主役)、名前は絵の下の石の札 | §0b-9・10 |
| 再生詳細: 黄の枠の費用と、金のふつうのボタン | 費用は石の札1行(足りなければ赤)・決めるボタンは金の板(`PlateButton`) | §3-2・§6 |
| お布施・合体の副: 紺の札に 64px の丸い顔 / 見出しの下の2行の補足 | 神殿の絵の帯の左にモンスターを立たせ、名前・Lv・何を選ぶかは石の札へ。紫の枠は石のふちに | §0b-2・6 |

お布施の量の 320×568 は、撮る道具がはじめての案内の札の下の子を押せず撮れていない(画面の形は 390 と同じ・低い画面は帯の絵が外れて石の札だけ)。
残り(固有技選択・超越の儀式・魂格進化の儀・転生の固有技選択・合体の確認)は、条件を満たすマスモンが要るので次の仕事に回す。

## 4. 選んだ後の画面の残り(固有技選択・超越の儀式・魂格進化の儀・合体の確認)

撮り方: `SHOT_MASU=2 node tools/browser/visual-shoot.js --only temple-rebirth-skill,temple-reincarnate-skill,temple-transcend-ritual,temple-soul-ritual,temple-fusion-confirm --sizes tate,tate-s`
(`SHOT_MASU=2` は8体に、転生・超越・魂格進化に届いた3体と、虹のプシュケー・勇者の証を足す。ボットのまっさらなブラウザだけ)

### 4-1. 固有技選択(限界突破・転生)

| 画面 | 直す前 390×844 | 直した後 390×844 | 直す前 320×568 | 直した後 320×568 |
| --- | --- | --- | --- | --- |
| 限界突破 | ![](ritual/rebirth-skill-before-390x844.png) | ![](ritual/rebirth-skill-after-390x844.png) | ![](ritual/rebirth-skill-before-320x568.png) | ![](ritual/rebirth-skill-after-320x568.png) |
| 転生 | ![](ritual/reincarnate-skill-before-390x844.png) | ![](ritual/reincarnate-skill-after-390x844.png) | ![](ritual/reincarnate-skill-before-320x568.png) | ![](ritual/reincarnate-skill-after-320x568.png) |

| 前(AIっぽい所) | 後 | 決まり |
| --- | --- | --- |
| 紺の札に 80px の丸い顔。神殿の中だと分からない | **神殿の絵にモンスターを全身で立たせる舞台**(`TempleStage`。再生詳細の `.stage` と同じ)。名前・Lv・上限・強化ポイントは下の端の石の札に1行ずつ | §0b-2・9・10 |
| 黒い枠が2〜3つ(必要ダイヤと式・プシュケーと式・所持) | 下の列に**石の札1行**(必要 💎 🌈 / 所持 💎 🌈。足りない数は赤)。ダイヤの式は注 10px の1行 | §0b-6・§6 |
| 2行の説明「LvUPする固有技を1つ選べます…」 | 1行「上げる固有技を1つ選ぶ(最大Lv.8)」 | §0b-6 |
| 選んだ技が紫・「あとで決める」が橙の地に白いふち | 札のふちを石の色(`.mh-temple-card`)、選んだ札は黄のふち 2px(§6 の選択中) | §4・§6 |
| 紫の丸いボタン | 金の板 `PlateButton`。押せない理由をボタンの字で(「固有技を選んでください」「ダイヤが足りません」) | §3 |
| 転生の回数の ±・MAX が紺のボタン | 薄い板(`PlateButton thin`)・「MAX」は「最大」 | §3 |
| 画面の名前「限界突破・固有技選択」が 390 でも 320 でも切れる | 「固有技を選ぶ」(どちらの儀式かは戻るの言葉で分かる) | §2・§9 |

変えていない物: 押した先・値段・数字・回数の決め方・ボタンを押せる条件・検査の目印(`data-reincarnate-times`)。

### 4-2. 超越の儀式・魂格進化の儀

| 画面 | 直す前 390×844 | 直した後 390×844 | 直す前 320×568 | 直した後 320×568 |
| --- | --- | --- | --- | --- |
| 超越の儀式 | ![](ritual/transcend-ritual-before-390x844.png) | ![](ritual/transcend-ritual-after-390x844.png) | ![](ritual/transcend-ritual-before-320x568.png) | ![](ritual/transcend-ritual-after-320x568.png) |
| 魂格進化の儀 | ![](ritual/soul-ritual-before-390x844.png) | ![](ritual/soul-ritual-after-390x844.png) | ![](ritual/soul-ritual-before-320x568.png) | ![](ritual/soul-ritual-after-320x568.png) |

| 前(AIっぽい所) | 後 | 決まり |
| --- | --- | --- |
| 紺の札に 80px の丸い顔。儀式なのに場所が見えない | 神殿の舞台にモンスターを全身で(`TempleStage`)。魂格進化は下の中身が短いので舞台を大きく(`xl`。高い画面は 58%・低い画面は 44%) | §0b-9・10 |
| 超越: 5段落の説明(題の言い直しを含む) | 石のふちの札に2行(超越ポイントのこと・転生やリセットで消えないこと)。条件(Lv.400・虹★5)は舞台の札に | §0b-6 |
| 黒い枠が2〜3つ(必要と所持を別の行で) | 下の列に石の札1行(必要 / 所持。足りない数は赤) | §0b-6・§6 |
| 赤い全幅の帯「⚠ 超越は取り消せません」 | 注の大きさの赤い1行(絵文字なし) | §0b-5・§3-6 |
| 3色のグラデーションのボタン・魂格Ⅴの5色の帯のボタン | 金の板 `PlateButton`。押せない理由をボタンの字で(320 で入る長さ「ダイヤが足りません」) | §3 |

変えていない物: 押した先・値段・数字・押せる条件・画面の名前の色(次の魂格の色)・検査の目印(`data-transcend-confirm`・`data-transcend-execute`・`data-soul-rank-confirm`・`data-soul-rank-execute`)。

### 4-3. 合体の確認

| 直す前 390×844 | 直した後 390×844 | 直す前 320×568 | 直した後 320×568 |
| --- | --- | --- | --- |
| ![](ritual/fusion-confirm-before-390x844.png) | ![](ritual/fusion-confirm-after-390x844.png) | ![](ritual/fusion-confirm-before-320x568.png) | ![](ritual/fusion-confirm-after-320x568.png) |

| 前(AIっぽい所) | 後 | 決まり |
| --- | --- | --- |
| 64px の丸い顔2つ + ✨ + 丸い札「主(残る)」「副1体(全て消える)」 | 神殿の舞台に**主を左に大きく・副を右に少し小さく**全身で並べる(`TempleStage pair`)。役は下の石の札に1行 | §0b-5・9・10 |
| 札のふちが桃・紫・黄で画面の中でばらばら | 中身(数字の行)はそのまま、ふちを石の色(`.mh-temple-card`)にそろえた | §6 |
| 魂格の引き継ぎの切り替えが iOS 風のつまみ | ランプ(灯る玉)+ 札が選択中の黄のふちに | §3-3 |
| 赤い箱の「⚠ 注意」+ 2行 | 注の大きさの赤い1行 | §0b-5・§3-6 |
| 金と紫の2つのボタンに星と ✨ の絵 | 主は金の板1つ(限界突破して合体)・通常合体は薄い板。限界突破が無いときは「合体する」が金の板 | §3 |

変えていない物: 数字の内訳の行・押した先・押せる条件・費用・検査の目印(`data-soul-rank-inherit-fusion`・`data-fusion-inherit-pick`)。合体の演出は前のまま。
