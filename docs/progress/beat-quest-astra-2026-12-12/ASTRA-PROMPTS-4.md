# アストラ(チャッピー)への頼み文 第4弾: 読んで考える仕事(2026-12-12 窓口)

社長の選択: ほかの遊びの第二の目・ヘルプと更新履歴の点検・第2章の下書きの点検・ビートクエストの遊びの案。
**1本にまとめた頼み文。** 枠の中をそのまま1つの会話に貼る。届いた物は点検係が全部確かめてから使う(提案を正解としない)。

```
スマホのカードバトルゲーム「モンスターヒーロー」(ブラウザで遊ぶ静的サイト・個人開発)の開発を、外からの目として手伝ってください。作るのは報告書(Markdown)だけです。コード・台本・データは変えないでください。
4つを順番に作り、1つできるごとに下の「■GitHubへ置く」でコミットしてから次へ進んでください。途中で止まったら、どこまで置いたかを言ってください。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 保存データの決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/rules/SAVE_DATA_RULES.md
- 前回の点検の形(この形で書く): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/review-beat-quest-prs.md
- 開けなかったら、作り始めずにそう言う

■作るもの
1) ほかの遊びの点検(ファイル名 review-other-modes.md)
   - 次の PR を開き、差分と説明を読んで、穴・矛盾・見落としを探す。とくにモンヒロビートのダンジョンの「違う遊び」は 12/14(月)4:00 に自動で公開されるので最優先: #9590 #9597 #9599 #9601 #9602 #9606 #9614 #9630 #9632。ほかに #9568 #9609 #9655
   - 見る所: 保存データ(mh_ で始まるキー)を壊す・古い形を読めなくする / ランキングの点数をずるく伸ばせる・違う条件が混ざる / 時刻で公開する所の境目(日付・時差・月曜4時) / 公開の印が切れているのに見える / 画面が真っ白・止まる・進めなくなる
   - 見つけた事ごとに「PR番号・ファイルと行・何が起きるか・根拠・直す案」。大事な順に。根拠のない感想は書かない
2) ヘルプと更新履歴の点検(ファイル名 review-help-changelog.md)
   - ヘルプ https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/data/help.js と更新履歴 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/data/changelog.js (どちらも大きいので、ヘルプは全部・更新履歴は最近3か月ぶん)を、遊ぶ人の目で読む
   - 分かりにくい所・古くなった説明(今のゲームと食い違う所)・同じ事の書き分けのずれ・誤字・画面の名前が正式名でない所を探す。食い違いは、根拠としてゲームのコード(monster-hero/src/parts/)の場所も書く
   - 「ヘルプの頁・何がおかしいか・直す案」の表に
3) 第2章の台本の下書きの点検(ファイル名 review-ch2-draft.md)
   - 第2章の下書き https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/ch2-script-draft.md を、第1章の台本 https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/ch1-script.md と物語の案 https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/README.md と照らす
   - 口調のずれ(みゅあは https://github.com/aknkakykhk-maker/monhero/blob/main/docs/spec/ASSISTANT_MUA_VOICE.md ・ほかの子は第1章とゲームに今ある台詞)・第1章との矛盾・伏線の抜け・題の付け方・外側の場面の決まり違反を、行ごとに指摘。台詞を書き換えたファイルは作らない(指摘と案だけ)
4) ビートクエストの遊びの案(ファイル名 ideas-beat-quest-play.md)
   - 設計書 https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-design-2026-12-11/PLAN.md と今のゲームを読み、第2章〜第12章で章ごとに足すと楽しい「新しい叩き方・しかけ・ボス戦の変わった決まり」の案を、章ごとに2〜3個
   - どれも「何が楽しいか・音ゲーの叩き方がどう変わるか・作る手間(小/中/大)・今の仕組みで足りるか」を書く。台詞は書かない。名前はすべてオリジナル

■絶対に守ること
- コード・台本・データは変えない(報告書を足すだけ)
- 推測と確かめた事を分けて書く。確かめた所は根拠(ファイル・行・PR)を書く
- 各ファイルの最後に、見つけた数・案の数を一言そえる

■GitHubへ置く(1つできるごとに)
リポジトリ aknkakykhk-maker/monhero の main ブランチへ、ファイルを追加してコミットしてください。
置き場所: docs/progress/beat-quest-astra-2026-12-12/received/
ファイル名: 上の各ファイル名(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 資料: <資料の名前>(アストラで作成)
コミットしたら、そのリンクを見せる。置けなかったときだけ、本文をそのまま渡す。

■クロードへの引き継ぎ(4つすべて終わったら、最後にそのままコピーできる文を1つ書く)
---
クロードへ。外からの目の報告 第4弾を置きました。
置き場所: docs/progress/beat-quest-astra-2026-12-12/received/(review-other-modes.md・review-help-changelog.md・review-ch2-draft.md・ideas-beat-quest-play.md)
コミット: (コミットのリンクを全部)
お願い: 資料として受け取り、指摘は1つずつ今の main で確かめて、正しい物だけ持ち主の部の会話で直してください(提案を正解としない)。とくに 12/14 4:00 に公開されるダンジョンの指摘を先に。台帳に1行足してください。
---
```
