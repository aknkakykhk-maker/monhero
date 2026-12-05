# 見た目の決まり — 良い例と悪い例

[`SKILL.md`](SKILL.md) の各決まりに、いまのゲームの実物を付けた。止め絵は 2026-12-05 に撮った物(390×844 と 320×568)と、その日の社長の指摘の写真。
`P/` は `docs/progress/` の略。新しい止め絵は `P/ui-rules-2026-12-05/shots/` にある。

| 決まり | 悪い例(こうしない) | 良い例(こうする) |
| --- | --- | --- |
| §2 骨組み・下の空き | `P/ui-rules-2026-12-05/shots/bad-life-room.jpg` 助手の部屋。場面が小さく、下半分が空。`bad-monsuc-basemon-empty.jpg` 札1枚の下が全部空。`bad-battle-ranking-empty.jpg` 0件のとき画面の 58% が空 | `good-market.jpg` 見出し → 助手 → 一覧が上から詰まり、札が幅いっぱい。`good-life-friend.jpg` 主なボタン → 行の一覧 → 下のタブ |
| §2 戻る・画面の名前 | `bad-mb-title-320.jpg` 320 幅で「M/B管理へ戻る」が幅を取り、画面の名前が2行に折れる。モンヒロバトルの入口は矢印だけの戻る | `good-mission.jpg`「← 戻る」+ 名前が1行 |
| §3 ボタン | `P/monsuc-finish-polish-2026-12-05/president-finish.png` 下の左「🐾 マスモンボックスを見る」が細い枠で切れる(社長「下の文字のはみ出しやそもそもサイズバランスが悪い」)。`bad-life-sheet-buttons.jpg` 青・緑・橙・緑の帯のボタンが1つの窓に並び、どれが主か分からない。`bad-monsuc-new-320.jpg` 進む「次へ ▶」より白い「ストーリー詳細」の方が目立つ | `P/monsuc-finish-polish-2026-12-05/after/r3-E10.png`・`r3-E10-s320.png` 2つが同じ幅・同じ高さで、言葉を「マスモンボックス」に短くして収めた |
| §4 ふち・光 | `bad-monsuc-box-menu.jpg` 選んでいない札(マスモンボックス・メモリアルモンスター)が黄に光る。`P/monsuc-finish-polish-2026-12-05/president-masmon-box.png` 並べ替え・表示のボタンが黄のふち(黄は「選択中」の色)。`P/monsuc-aid-select-2026-12-05/president-kiki.png`「ほかの助手 5人は準備中」が点線 | `good-changelog.jpg` 札は 1px のふち・色の帯は左の1本だけ。光る物が無い |
| §5 字の段 | 9px 以下の字(バトル中のカード名 6.6px・曲えらびの難易度 7px。機械の指摘「字が小さい」57件) | `good-life-friend.jpg` 字が 16 / 13 / 11px の3つだけで読める |
| §6 色の役 | `bad-settings-selected-color.jpg` 選択中が水色(バトル設定)。BGMアレンジは紫、画面テーマは金、M/B管理のタブは桃 — 同じ「選んでいる」が4色 | モンサクの「選択中は黄のふち」(`MONSUC_UI.md` §7)。`ScreenTabs` の選んだタブ |
| §7 アイコンと字 | `P/monsuc-aid-select-2026-12-05/president-kiki.png`「トレーニングの組み合わせ」。絵文字の幅が違い、札の左端・矢印の位置が行ごとにずれる(社長「位置も助手ごとにあってないしみづらい」) | `P/monsuc-aid-select-2026-12-05/side-390x844-bottom.jpg` 絵は決まった幅の箱・3列の升でそろう |
| §8 一覧の札 | `P/monsuc-finish-polish-2026-12-05/president-masmon-box.png` 種族が出る子と出ない子・「Lv.19 •」が2行に割れる子・ランクの札が無い子(社長「ここも統一感ない」「名前決めたときだけ足される仕様だとこうなるよね」) | `P/monsuc-finish-polish-2026-12-05/after/r3-X0.png` どの子も 名前・種族・総合力の3行、未育成にも札、Lv は絵の左下 |
| §9 字を収める | `bad-life-room.jpg` 丸い札「もっと見る ▼ ようす・おしゃべり・マスモン・予定・家具」の両端が切れる。`bad-home-320.jpg` 下の看板「モンヒロサクセス」「MFバトルカード」が切れ、右の「ミッション」「ギフト」が丸に重なる。`bad-beat-result-320.jpg`「もう1度プ/レイ」と言葉の途中で折れる。`bad-life-house-320.jpg` 部屋の名札と用事の字が絵文字・顔に重なる | `good-changelog.jpg` 長い要約は「…」で1〜2行に切り、続きは「詳細 ▼」 |
| §10 320 幅 | 上の `bad-home-320.jpg`・`bad-mb-title-320.jpg`・`bad-monsuc-new-320.jpg`(お話の箱が題の絵に重なる) | `P/monsuc-finish-polish-2026-12-05/after/r3-E10-s320.png`・`r3-X0-s320.png` |
| §11 お祝い | `P/monsuc-finish-polish-2026-12-05/president-finish.png`「育成完了!」と名前・評価・総合力が家の絵の上にじかに乗って読めない。評価が小さな1行に埋もれ、下に大きさの違う札が3つ(社長「なんか全体的に手抜き感すごいね」) | `P/monsuc-finish-polish-2026-12-05/after/r3-E10.png` 濃い帯に「育成完了!」・金ふちの札に3つの升(評価・総合力・順位)・台詞1つ・同じ大きさのボタン2つ |
| §12 絵 | `P/assistant-sleep-size-2026-12-05/before.png` 寝ている助手の頭が服ごとに 0.30〜0.62 倍に縮む・顔が布団の下(社長「寝るときのみゅあのサイズ感がわるい」)。`bad-life-room.jpg` 部屋の主役が場面の 1/3 しかない | `P/assistant-sleep-size-2026-12-05/after.png` 24 姿を並べて顔の大きさがそろう |
| §13 助手ごとの差 | `P/monsuc-aid-select-2026-12-05/president-atsu.png`・`president-kiki.png` 助手を替えると欄の位置・順がずれ、ききは途中から出る | `P/monsuc-aid-select-2026-12-05/side-390x844-top.jpg` 3人で絵の箱・見出し・「助手ごとの違い」が同じ高さ。差は色と中身だけ |
| §14 窓 | `bad-life-sheet-buttons.jpg` 右上 ✕ の窓と、下に「閉じる」の窓(今日あったこと)が同じ助手ライフの中に混ざる。題の上に英語 `WHERE · BATTLE` | `good-changelog.jpg` 題の帯 → 中身だけ送る → 足に「閉じる」1つ |

## AIっぽい所(§0b)の悪い例と良い例

| §0b の # | 悪い例(AIっぽい) | 良い例(このゲームの味) |
| --- | --- | --- |
| 1 同じ形の札の羅列・9 メリハリ | `P/ui-rules-2026-12-05/shots/bad-ai-temple-rows.jpg` 神殿。線のアイコン + 題 + 説明 + 「›」の同じ行が8つ。神殿らしい物が1つも無い | `good-home.jpg` HOME。町の絵の中に、施設ごとの絵の看板。`good-card-starter.jpg` 実物のカードの絵が主役で、字は題と1行だけ |
| 2 同じ紺〜紫・10 絵が無い | `bad-ai-monsuc-rank.jpg` モンサクのランキング。紫の地に丸い札だけ。`bad-ai-temple-rows.jpg`・`bad-settings-selected-color.jpg` も同じ色の同じ形 | `good-monsuc-home.jpg` モンサクの入口。題字のロゴ・牧場の絵・助手とモンスターが主役 |
| 3 グラデーション・4 光 | `bad-life-sheet-buttons.jpg` 青・緑・橙・緑のグラデーションの帯。`bad-monsuc-box-menu.jpg` 黄に光る札 | `P/monsuc-finish-polish-2026-12-05/after/r3-E10.png` 光は主役の後ろだけ・金ふちの札は1つ |
| 5 意味のない絵文字 | `bad-life-room.jpg` ボタン「💬 あつと話す・💗+」「🎁 贈る 💗+」「🎉 誘う ごほうび」、下のタブの 🏡 🗺 🤝 🏠 🐾。`bad-ai-monsuc-rank.jpg` 題の頭の 🏆 | `good-home.jpg` 通貨・ミッション・ギフト・施設がどれも絵(絵文字でない) |
| 6 説明が長い | `bad-ai-monsuc-rank.jpg` 題の下に2行半の説明。`bad-mb-title-320.jpg` 頭の補足 + 助手の吹き出し + 説明2行で、一覧が画面の下 1/3 | `good-card-starter.jpg` 説明は題の下の1行だけ |
| 7 飾り・8 操作の説明 | `bad-life-sheet-buttons.jpg` 題の上の `WHERE · BATTLE`。`bad-ai-monsuc-rank.jpg` 下の黄の全幅「押すと詳細が開く」 | `good-changelog.jpg` 「詳細 ▼」の小さな印だけで分かる |

## 社長の言葉と、当たる決まり

| 社長の言葉(2026-12-05) | 当たる決まり |
| --- | --- |
| 「下の文字のはみ出しやそもそもサイズバランスが悪い」 | §3 ボタン・§9 字を収める |
| 「なんか全体的に手抜き感すごいね」 | §11 見せ場・§4 札の段・§5 字の段 |
| 「ここも統一感ない」「名前決めたときだけ足される仕様だとこうなるよね」 | §0-2 中身で形を変えない・§8 一覧の札 |
| 「位置も助手ごとにあってないしみづらい」 | §7 アイコンと字・§13 助手ごとの差 |
| 「寝るときのみゅあのサイズ感がわるい」「みんな平気か確認して修正して」 | §12 絵(全員を並べて見る) |
| 「見た目のスキル作るのにいま作られてる見た目もAIっぽさをなくすようにしてほしい」 | §0b AIっぽさをなくす |
| 「いまいち助手の特色が分かんないからわかりやすく選ぶときに出して。文章多くなるならタップして詳細ページ作って」 | §13(一目で分かる短い言葉 + 詳しくはタップ) |
