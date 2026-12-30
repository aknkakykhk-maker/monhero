# 【モンヒロサクセス】遊んだ人の声3つ 12/30 点検報告

- 土台 main: `09eb2d5392cd7f7b5ac2e218f3bfa9d2ab41213c`
- 専用枝: `chatgpt/monsuc-feedback3-1230`、実装の最終コミット: [4338e256](https://github.com/aknkakykhk-maker/monhero/commit/4338e2566cdc3ad9da0833d195d340d170e8e2cf)／[下書きPR #11312](https://github.com/aknkakykhk-maker/monhero/pull/11312)
- 第1段 `917cf94e` → 第2段 `d4f8e148` → 第3段 `4338e256`。別の合体・アシスト・ビークエの作業は混ぜていない。マージ・公開は未実施。

## 1. 大会の日の持ち物

新しい大会の日だけ、芯の既存 `itemTurn` を 0 へ戻す。自主大会・デビュー戦再挑戦には従来の準備画面の持ち物入口を使い、二重の受付にしない。同じ月の連戦、すでに使った後、砂時計での再試合、保存の再開では増えない。普通の育成日に1個、次の月にも1個。大会の日の緑汁など4種類は、修行に行けないので無駄に消費しない（芯と画面双方）。実、汁、人気の効果のターン判定は変えていない。保存名・形を変えていない。HF進出札の黒い縁取りも取って他の金札と同じ読める濃茶にした。

| 画面 | 390×664 | 320×568 | 844×390 |
|---|---|---|---|
| 大会の日（回復できる） | [画像](stage1/cup-bag-ready-390.png) | [画像](stage1/cup-bag-ready-320.png) | [画像](stage1/cup-bag-ready-844.png) |
| 修行できない日（汁は不可） | [画像](stage1/cup-bag-elixir-390.png) | [画像](stage1/cup-bag-elixir-320.png) | [画像](stage1/cup-bag-elixir-844.png) |
| 使用後（2個目は不可） | [画像](stage1/cup-bag-used-390.png) | [画像](stage1/cup-bag-used-320.png) | [画像](stage1/cup-bag-used-844.png) |

## 2. 助手の台詞

社長承認の24文を正本台本 `docs/progress/player-raise/script/turn-desk-1230.js` に置き、`node tools/success/build-script.js` で各助手の生成物を更新した。既存の決まった日の台詞 `turn.cup.before`（大会名の差し込み）を使用。みゅあ・ソラシドの段にも承認文のみ。同じ文に統一し、未承認の言い換えはしない。読めない場合は従来共通文を出す。既存の選んだ後の修行説明も変えない。

| えるびんの場面 | 390×664 | 320×568 | 844×390 |
|---|---|---|---|
| 月の受付 | [画像](stage2/open-390.png) | [画像](stage2/open-320.png) | [画像](stage2/open-844.png) |
| 大会なし | [画像](stage2/none-390.png) | [画像](stage2/none-320.png) | [画像](stage2/none-844.png) |
| 決まった日の受付 | [画像](stage2/forced-390.png) | [画像](stage2/forced-320.png) | [画像](stage2/forced-844.png) |
| 修行 | [画像](stage2/shugyo-390.png) | [画像](stage2/shugyo-320.png) | [画像](stage2/shugyo-844.png) |

## 3. 修行の条件から能力へ

条件の「まだ」は押せるボタン（右側に「上げる ›」、高さ44px以上）。能力の該当行・覚えている技の熟練の行を開いて目立つ黄色枠で囲む。未習得なら修行表の該当する技を選択表示するだけ。能力Pが0でも入れる。自動配分なし。戻り先は修行の同じ行き先、選択枠、注目中の技、技表のスクロール位置。未確定の振り分けを捨てる既存の確認窓を保つ。決定した分だけ反映。

| 場面 | 390×664 | 320×568 | 844×390 |
|---|---|---|---|
| 条件を見ている（押す前） | [画像](stage3/condition-before-390.png) | [画像](stage3/condition-before-320.png) | [画像](stage3/condition-before-844.png) |
| かしこさに移動 | [画像](stage3/stat-focus-390.png) | [画像](stage3/stat-focus-320.png) | [画像](stage3/stat-focus-844.png) |
| アイスコフィンの熟練へ | [画像](stage3/mastery-focus-390.png) | [画像](stage3/mastery-focus-320.png) | [画像](stage3/mastery-focus-844.png) |
| 決定後の技詳細（覚えられる） | [画像](stage3/tech-after-390.png) | [画像](stage3/tech-after-320.png) | [画像](stage3/tech-after-844.png) |
| 操作の短い動画 | [動画](stage3/condition-navigation-390.mp4) | [動画](stage3/condition-navigation-320.mp4) | [動画](stage3/condition-navigation-844.mp4) |

[未習得の条件を押した場合（390）](stage3/unlearned-jump-390.png)

お知らせ起票・「持ちこみ」「修行」のヘルプ、持ちこみ画面の説明も更新。

## 検査・限界

- `monsuc-cup-item-day-check.js`、独立した芯24組、実画面3幅（袋、汁不可、回復1回、再開、自由大会・再挑戦の直行）合格。独立12場面の実操作も合格。
- `build-script.js --check`、`success-script-check.js`、`success-script-engine-check.js`、新規 `monsuc-desk-lines-check.js` 合格（8人×9親密度、承認24文の完全一致、既存の大会前台詞）。独立の台本検査960場面、実画面3幅×8人×3場面も合格。
- 新規 `monsuc-condition-nav-check.js` は実画面3幅合格。独立監査も3幅で能力・熟練、決定・未確定確認・破棄、0P、未習得、既存選択維持、復帰スクロール12回一致。844×390の対象行が画面外だった問題は親スクロールで修正し、最終実座標y195〜239（画面内）。390・320も各行画面内。320幅では長い条件の「上げる ›」は右寄せで折り返す（全文とタップは確認、高さ110px）。同一行を強制して小さくしない。
- `act-no-peak-check.js`、`monsuc-save-safety-check.js`（149件）合格。既存検査は、必要な新入口の1操作を追加した以外、削除・緩和なし。3つの新規回帰検査を正規の検査選択に追加した。
- 手元の一部既存検査：旧コミット `bec14650` が疎な作業コピーに無い比較（aid2）、既定ブラウザ実行パス不足（tsuika-show）は手元環境で未完。正式CIは順番を予約して送信：[CI 52678656101](https://github.com/aknkakykhk-maker/monhero/actions/runs/52678656101) 結果待ち。
- 写真・短動画はいずれも正規ゲーム部品の変換物をブラウザで開いて合成の検査用育成を操作したもの。欠けていた一部の既存画像は正本から読み込み直した。動画は操作部分のみ切り出し、音を付けていない。音声や利用者の育成データ、通信、ランキング送信は使わない。実機iPhone未確認。通常の育成式、報酬、ランキング、既存保存構造は変更していない。

独立監査最終：各段の実操作合格。台詞のエンジン検査は960+960=1,920件。320の右ラベルは同一行には収まらず折り返すが、条件のボタン高110px・全文・操作を確認。検査15分上限で停止。ローカル3段のツリーを1段ずつGitHubと照合し一致、最終差分25ファイル、末尾空白4行のみ清掃済み。実機未確認。未マージ・未公開。
