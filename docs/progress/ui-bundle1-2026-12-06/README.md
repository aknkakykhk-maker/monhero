# 束1 HOMEの上と横の窓+共通の窓 AIっぽさ直し(2026-12-06・台帳 r1206-004)

社長「ミッションやお知らせやギフトや各ページほぼすべてだから改善したい」(r1206-004 追記1)。一覧は [`ui-all-screens-2026-12-06`](../ui-all-screens-2026-12-06/README.md) の束1。
**見た目だけ。** 報酬の量・受け取りの動き・保存データは変えていない。決まりは [`ui-rules` スキル](../../../.claude/skills/ui-rules/SKILL.md) §0b・§3。

## ミッション(`52-screen-missions.jsx`)

| 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- |
| ![](shots/mission-390-before.webp) | ![](shots/mission-390-after.webp) | ![](shots/mission-320-before.webp) | ![](shots/mission-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 桃→橙の全幅の帯ボタン(タブごとに橙・紫・赤紫のグラデ) | 金の厚い板 `PlateButton` 1つ(主は1画面に1つ) |
| タブが1つずつ違う色 | 3つとも同じ金(選んでいる物だけ色) |
| 見出しの頭の線のアイコン・「戻る」だけ | アイコンを外し「← ホームへ戻る」 |
| 札ごとに同じ強さの橙の「受け取る」 | 受け取れる札だけ黄のふち(見せ場)+ 薄い板の「受け取る」。済みは暗く「受け取り済み」の字だけ |
| 題の頭の遊びの印の丸い札 | 印は条件の行の頭へ(題は字だけ) |
| 報酬の札の色分け・頭の 🎟️🎫 | 1色の札・名前だけ(「報酬:」の字も外した) |
| 「次回更新」の丸い札 | 右寄せの注(11px)1行 |

## ギフトボックス(`53-screen-gift-box.jsx`・見た目は `70-bootstrap.jsx` の `.mh-gift-*`)

| 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- |
| ![](shots/gift-390-before.webp) | ![](shots/gift-390-after.webp) | ![](shots/gift-320-before.webp) | ![](shots/gift-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 金の全幅ボタン+金ふちの全幅の「ログインボーナス一覧を見る」が縦に2本 | 主「◯件 全て受け取る」(金の板)と副「ログインボーナス」(薄い板)を横に1列 |
| 札が全部水色の光るふち・金の「受け取る」が全部同じ強さ | 札は静かなふち・受け取るは薄い板(主は上の1つだけ) |
| タブの水色・藍 | 金にそろえた |
| 題 14px・札の印の茶色の地 | 題 13px(字の段)・印はふちだけ |

## プロフィール(`56-screen-profile.jsx`)

| 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- |
| ![](shots/profile-390-before.webp) | ![](shots/profile-390-after.webp) | ![](shots/profile-320-before.webp) | ![](shots/profile-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 扉6枚が同じ形・色違い・頭に絵文字(🏆💬📖🎨👥📦) | よく開く「記録」「助手」は大きい札(`TapCard`・助手は顔の絵)、残り4つは薄い板の小さい扉(320 幅は2列)。絵文字なし |
| いちばんの記録3枚が金・紫・桃の色違いの札 | 1枚の札を3つに区切る。値を 16px にして主役に・見出しは注 11px |
| 持ちもの3枚の色違い・9px の見出し | 1枚の札を3つに区切る・見出し 11px |

## イベント回想(一覧・お話の終わり。`60-app.jsx` の回想の窓)

| 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- |
| ![](shots/replay-list-390-before.webp) | ![](shots/replay-list-390-after.webp) | ![](shots/replay-list-320-before.webp) | ![](shots/replay-list-320-after.webp) |
| ![](shots/replay-end-390-before.webp) | ![](shots/replay-end-390-after.webp) | ![](shots/replay-end-320-before.webp) | ![](shots/replay-end-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 紫の札の羅列・ジャンルごとの色のふちと地 | 札は静かなふち1色。進み具合のゲージは黄1色 |
| 見出しの頭の絵文字(🌸)・ジャンルの札の頭の絵文字・シリーズの札の絵文字の升・絵文字の並び | 外した(絵がある物 = 曲のジャケット・助手の顔 は残す) |
| 9px の日付・説明 | 10〜11px |
| 2行の紫の丸いボタン「▶ 第2話を見る / 副題」 | 金の板1行「第2話を見る ▶」。副題はボタンの下に注で |
| 「閉じる」の灰色の帯 | 薄い板 |

## 更新履歴(お知らせ)の窓(`60-app.jsx` の窓・見た目は `70-bootstrap.jsx` の `.mh-title-dialog--changelog`)

| 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- |
| ![](shots/home-changelog-390-before.webp) | ![](shots/home-changelog-390-after.webp) | ![](shots/home-changelog-320-before.webp) | ![](shots/home-changelog-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 題の頭の「✦」・見出しの帯のグラデ | 外した・単色の帯。題 16px |
| 話題の頭の絵文字(🏆🖥️⚔️🎀) | 外した(見出しの字で分かる) |
| 選んだタブの橙グラデ+影 | 単色の橙がへこむ形 |
| 9px の NEW・10px の数・12px の本文 | 10px・11px・13px(字の段)。本文と閉じた行は言葉の切れ目で折る |
| 丸い灰色の「閉じる」 | 薄い板 |

## 共通の窓: 確認窓(`ConfirmSheet`)・閉じる(`ModalCloseButton`)・手に入れたもの(`60-app.jsx`)

| | 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- | --- |
| 確認窓 | ![](shots/confirm-sheet-390-before.webp) | ![](shots/confirm-sheet-390-after.webp) | ![](shots/confirm-sheet-320-before.webp) | ![](shots/confirm-sheet-320-after.webp) |
| 手に入れたもの | ![](shots/reward-receipt-390-before.webp) | ![](shots/reward-receipt-390-after.webp) | ![](shots/reward-receipt-320-before.webp) | ![](shots/reward-receipt-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 確認窓: 決めるが上・キャンセルが下の全幅2本 | 足は「キャンセル(左・薄い板)/ 決める(右・金の板・消す操作は赤の板)」。決める字が7字以上なら縦2段 |
| 確認窓: 題・本文が言葉の途中で折れる | 言葉の切れ目で折る(`jaWrap`) |
| 全部の窓の「閉じる」が角丸の暗いボタン | 薄い板 `PlateButton thin`(`ModalCloseButton` を直したので全部の窓に効く) |
| 手に入れたもの: 小さい題・品の名前と数が1つの字の中央そろえ | 題は濃い帯の上に 20px・品は「名前 … 数」の行で数を黄の 16px に |
| 手に入れたもの: 💎 の水色の帯のヒント | 注の1行 |

撮る場面を足した: `visual-shoot.js --only reward-receipt,confirm-sheet`(`tools/browser/visual-scenes.js`)。

## プロフィールの中の頁: 記録・助手・見た目(`56-screen-profile.jsx` の `page==='records'|'assistant'|'looks'`)

| | 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- | --- |
| 記録 | ![](shots/profile-records-390-before.webp) | ![](shots/profile-records-390-after.webp) | ![](shots/profile-records-320-before.webp) | ![](shots/profile-records-320-after.webp) |
| 助手 | ![](shots/profile-assistant-390-before.webp) | ![](shots/profile-assistant-390-after.webp) | ![](shots/profile-assistant-320-before.webp) | ![](shots/profile-assistant-320-after.webp) |
| 見た目 | ![](shots/profile-looks-390-before.webp) | ![](shots/profile-looks-390-after.webp) | ![](shots/profile-looks-320-before.webp) | ![](shots/profile-looks-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 記録: モードの札の頭の絵文字(🏆⚡🎓🔥🧬)・札ごとに違う色のふち | 絵文字を外し、ふちは1色。モードの色は札の左の細い線と値の字だけ。札そのものを押す `TapCard`(角の印) |
| 記録: 「モードをタップすると詳しい記録を確認できます」 | 消した(押せることは角の印で分かる) |
| 記録: ビートの履歴の金の札・トロフィーの線のアイコン・「›」・長い説明 | 静かな札 + 件数を数字の主役(16px)に。説明は1行 |
| 記録: モンヒロビートの実績表の 8〜9px の字・長い説明 | 10〜11px・説明は1行に |
| 助手: 仲良し度のゲージのグラデ | 助手の差し色1色 |
| 助手: 桃の「ごほうび一覧」(線のアイコン+「›」)・🏡 の「助手ライフを開く ▸」 | 薄い板 `PlateButton thin`(絵文字なし) |
| 助手: 金の「次にもらえる飾り枠」の札と「›」 | 押せる札 `TapCard`・飾り枠の絵を 44px に |
| 助手: 選んでいる助手が差し色の2pxのふち +「(選択中)」の字 | 選択中は黄のふち(全画面で同じ)・字は外した |
| 見た目: 画面の半分が空き・主役なし | いまのアイコン + フレームを大きく(押すと選び直す)。空きの高さに合わせて伸びる |
| 見た目: 性別の選択中が水色 | 押し込む切り替え(`.mhg-seg`・選んだ側がへこんで黄) |
| 見た目: 札の頭の絵文字(🖼️📖👗)・見出しの色分け | 絵がある物は絵(アイコン・フレームの絵・助手の顔)。図鑑は絵なし。見出しは1色。札は `TapCard` |

## ログインボーナスの窓: 受け取った窓・7日の一覧の窓(`60-app.jsx` の `renderLoginBonusList`・`loginBonusPopup`・`showLoginBonusList`)

| | 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- | --- |
| 受け取った窓 | ![](shots/login-bonus-popup-390-before.webp) | ![](shots/login-bonus-popup-390-after.webp) | ![](shots/login-bonus-popup-320-before.webp) | ![](shots/login-bonus-popup-320-after.webp) |
| 一覧の窓(ギフトから) | ![](shots/login-bonus-list-390-before.webp) | ![](shots/login-bonus-list-390-after.webp) | ![](shots/login-bonus-list-320-before.webp) | ![](shots/login-bonus-list-320-after.webp) |

| AIっぽかった所 | 直し方 |
| --- | --- |
| 題の上の大きな ✦・一覧の窓の題の頭の ✦・紺→黒のグラデの地 | 外した。題は濃い帯の上(「手に入れたもの」の窓と同じ形)・地は1色 |
| 「3日目のログインボーナスを獲得しました!」の長い文・「報酬はギフトボックスへ送られました。」 | 帯の中に「3日目」を数字の主役(20px)で。届く先は一覧の窓の帯の注1行へ |
| もらった品が水色の大きな字の帯 | 「名前 … 数」の行(数を黄で大きく)。「手に入れたもの」と同じ |
| 7日の行の 7〜8px の字・品の水色・「/」区切り | 日の数を 20px の主役に・品は 11px の白・「・」区切りで言葉の切れ目で折る。今日は黄のふち(見せ場)・済みは暗く |
| 水色と灰の2つのボタン | 主「ギフトを確認」(金の板)+ 副「閉じる」(薄い板)。一覧の窓の閉じるは共通の薄い板 |
| 320 幅で窓の上下が画面の外へはみ出し、ボタンが押せない | 窓の外側を送れるようにし、中身を減らして 320×568 に収めた |

## チュートリアル(初めての案内)の窓(`60-app.jsx` の `aria-label="初めての案内"`)

| | 前 390 | 後 390 | 前 320 | 後 320 |
| --- | --- | --- | --- | --- |
| 最初の頁 | ![](shots/tutorial-first-390-before.webp) | ![](shots/tutorial-first-390-after.webp) | ![](shots/tutorial-first-320-before.webp) | ![](shots/tutorial-first-320-after.webp) |
| 最後の頁 | ![](shots/tutorial-last-390-before.webp) | ![](shots/tutorial-last-390-after.webp) | ![](shots/tutorial-last-320-before.webp) | ![](shots/tutorial-last-320-after.webp) |

助手の顔と吹き出しが主役の形はもとから良いので、形は変えずにボタンと字だけ直した。

| AIっぽかった所 | 直し方 |
| --- | --- |
| 差し色のべたの丸いボタン・灰のボタン(押しても沈まない) | 主は金の厚い板・戻る/今は見ない/ヘルプは薄い板(押すと沈む)。系統の主の色にそろえる |
| 丸い灰の「スキップ」10px | 小ボタン `ChipButton` |
| 「1 / 12」と助手の名前が 10px で字間を空けた差し色 | 11px。数は灰の注・名前は差し色のまま |
| 頁の題 11px | 13px(本文の段) |
| 「この話をヘルプで詳しく見る」38px | 「ヘルプで詳しく見る」薄い板 44px |

残し: つづきの練習の誘いの「今は見ない」(`data-battle-more-later`)は、押すと誘いの記録を保存する行なので、見た目だけの直しでは触らず前の灰のボタンのまま。
