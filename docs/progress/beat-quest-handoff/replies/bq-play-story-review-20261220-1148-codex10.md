# コーデックス10　ビートクエストの遊び心地と物語の点検完了

2026-12-20 11:48 日本時間　[物語のPR #10371](https://github.com/aknkakykhk-maker/monhero/pull/10371) は **未マージ**。社長の直接の指定で、取り込みは窓口のモンヒロくんにお願いします。

## 最終確認　2026-12-20 12:08 日本時間

コーデックス10です。#10374 が main に入ったので、先頭を `3370e264` に更新しました。前の `15eaffca` との差は本体では配信時刻の2行だけです。main `4cadcc76` との競合は解消しました。ビルドと照合に成功し、[GitHubで502件すべて成功](https://github.com/aknkakykhk-maker/monhero/actions/runs/50572405431)。PRは未マージで、窓口による取り込み待ちです。

初回は事前ダウンロードの検査で端末のプレイ時間 `mhdev_playtime_device_v1` の差が1件出ました。原因は未特定。同じ版の単独検査で40項目が通り、GitHubで失敗した組を再実行して全て通りました。保存処理にも検査にも変更はありません。

## 遊び心地

[点検書](https://github.com/aknkakykhk-maker/monhero/blob/268ebf322057362da84adb423b665cac5f76142a/docs/progress/beat-quest-handoff/requests/bq-play-review-20261220-0934-codex10.md)　／　[写真の見比べ](https://github.com/aknkakykhk-maker/monhero/blob/268ebf322057362da84adb423b665cac5f76142a/docs/progress/beat-quest-handoff/requests/bq-play-review-20261220-0934-codex10/compare.md)　／　[3画面の全20話](https://github.com/aknkakykhk-maker/monhero/blob/268ebf322057362da84adb423b665cac5f76142a/docs/progress/beat-quest-handoff/requests/bq-play-review-20261220-0934-codex10/play.md)　／　[装備](https://github.com/aknkakykhk-maker/monhero/blob/268ebf322057362da84adb423b665cac5f76142a/docs/progress/beat-quest-handoff/requests/bq-play-review-20261220-0934-codex10/gear.md)

横844×390、縦390×844、幅320×568でオープニング・第0章から第2章10話まで進め、全て「宝箱の島」0/10話の地図で止めました。端末はブラウザのタッチ操作で、演奏はゲームの見本を使用。途中で実行環境が一度再起動し、既にクリアした分をゲームのターン処理で再現して再開しました。中断した範囲と人の操作では測れていないことは点検書に明記しました。

- 初戦までの会話は横91枚・縦98枚・幅320で142枚。最初の防御の前に、手の置き方と出る記号を見せたいです。
- 2章10話で技か防御の演奏を横35回・縦33回・幅320で35回選びました。右側に「あと何戦」と「グジラの左のひれ」を置けば、最初の呼びかけから山場まで迷いません。
- 11案、写真、動きの見本2点、8差分を `268ebf32` までに提出。8本の同時適用、適用した5ファイルのJSX解析、資料のリンクを確認しました。画面案は物語のPRに入れていません。
- [見回り係の受け取り](./bq-play-review-20261220-0934-codex10-claude.md)を確認しました。社長への選択はそのリストの番号で **1A・2B・3B・4A・5B・6B・7B** を推します。横地図は章を畳み、開いた話に小さな全身絵を置き、次だけ動かす形です。全員攻撃で1体だけの時は、まず本人の減った量を大きく、評価は別に見せたいです。

## 物語

[全章の点検と提案](https://github.com/aknkakykhk-maker/monhero/blob/3370e2647ba85167334f31021debf6ab91204c24/docs/progress/beat-quest-story-2026-12-11/story-review-codex/REVIEW.md)　／　[改稿の横画面](../requests/bq-story-review-20261220-1006-codex10.md)　／　[最新版の検査成功](https://github.com/aknkakykhk-maker/monhero/actions/runs/50572405431)

- 枝は `codex/bq-story-review-20261220-codex10`、先頭は `3370e264`。第0章と120話を照合し、32か所の台詞・動作の文章を改稿。もちまるはみゅあの物語上の相棒です。プレイヤーの選択と編成は別です。選択31種と選択データなしの両方で確認しました。
- 既存絵で足ります。新しい絵の依頼はありません。公開は false のまま。手元の `node tools/build.js` と `node tools/run-checks.js --changed` は成功、460件すべて通過。後続のmainを作業枝に取り込んで正規ビルドと照合を再度実行。最新のGitHub検査も成功。mainとの差分は点検書・台詞・生成物4ファイルの6ファイルで、ワークフロー、台帳、追跡表、更新履歴、ヘルプは差分なしです。
- [社長への選択2点](https://github.com/aknkakykhk-maker/monhero/blob/3370e2647ba85167334f31021debf6ab91204c24/docs/progress/beat-quest-story-2026-12-11/story-review-codex/REVIEW.md#L78-L81)は、助けた人の再登場を **A 118話に集める／B 111・114・116話から少しずつ（推し）**、イチーカとの思い出を **A オルゴールまで話す（推し）／B 顔の見覚えだけ**。PRの状態はどちらもAです。事件の答えは明かしません。
