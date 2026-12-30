# 共有経験値・技の付け替え　実画面と点検結果

社長19:08指示、[依頼](../requests/pokke-1230-handson2.md)。ここまでの2つだけ。 [下書きPR #11317](https://github.com/aknkakykhk-maker/monhero/pull/11317) `e103373fbe8d72fde6632939c0ff5e837dab5736`（基点main 410e589f、手元最終826678c8とツリー `6d192292bdaeafb626065d47239636c322ecde47` 完全一致）。マージ・公開なし。残り4案内とデータ切替は開始しない。

## 動画と実際の段順・文言
[実画面の段順・文言全記録](MEDIA-REPORT.md) と [文言表](https://github.com/aknkakykhk-maker/monhero/blob/e103373fbe8d72fde6632939c0ff5e837dab5736/docs/progress/beat-quest-handson-2026-12-30/WORDS-2.md)。
|案内|縦390×664|横844×390|
|---|---|---|
|共有経験値|[動画 30.125秒](share-390x664.mp4)・[確認窓](share-390x664-confirm.jpg)・[全段](share-390x664-contact.jpg)・[検証記録](share-390x664-verify.json)|[動画 31.417秒](share-844x390.mp4)・[確認窓](share-844x390-confirm.jpg)・[全段](share-844x390-contact.jpg)・[検証記録](share-844x390-verify.json)|
|技の付け替え|[動画 26.958秒](tech-390x664.mp4)・[全段](tech-390x664-contact.jpg)・[検証記録](tech-390x664-verify.json)|[動画 26.333秒](tech-844x390.mp4)・[全段](tech-844x390-contact.jpg)・[検証記録](tech-844x390-verify.json)|

Chromiumの実画面・合成の検査用保存で通常操作（実プレイヤーの保存ではない）。すべてH.264 24fps 無音、全フレーム復号が成功し、目視でも確認。共有は最終826678c8、技は42bd8062（最終差分は共有確定時の案内重なりだけ、技は同じ）。共有600→488、ライガー経験468→580、Lv5→6。他の子や物は不変。技は「もっちゃん・桜もちの宴・葉桜斬り・もちき」→「もっちゃん・桜もちの宴・葉桜斬り・もんた」。持ち物・共有経験値・武器3技不変。両方とも入口に戻り完了印を確認。

## 独立点検
- 共有残り1の未案内の旧記録（縦390）：23/23、残高1→0、スエゾーLv7→8、追加で上げられない時に「＋」を押させない。
- 技・横844：26/26、技の結果見出しと文の折返しを修正後、1〜4番の順と4番だけ入れ替わった実画面を確認。縦横動画も同じ内容。
- 確認モーダルの暗幕の下に案内が沈む点を撮影時に検出。826678c8で共有確定の時だけ前面に出し、縦横再録画・監査。横では矢印が元窓の重複した説明の「振った経験…」に一部重なるが、上の案内で費用・戻せない旨が全文読め、2ボタンには重ならない。窓口の目視をお願いします。
- 最終版320×568：確定前「あとで」→通常キャンセル→再読込→「遊び方」から再開 17/17。残高1・3体経験・手持ちを維持。案内による付与や消費なし。
- 本人の操作で既に選択された仲間を再度押させない、最後の段に「あとで」なし。新依頼どおり実践案内に「案内をやめる」札なし、既存の第1〜3話の案内順を変更せず。保存名/形・消費・報酬・順位不変。実際のiPhone未確認。

## 指定検査（全8本を1本ずつ実行、first-tap、Linux Chromium）
|検査|結果|
|---|---|
|undefined-reference|2/2合格、3353定数。初回メモリ2GBで `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory` exit134、最終4.8GB再実行合格（19:20:31〜21:41）|
|viewport-height|13/13合格|
|mode/beat-quest-handson|6/6合格（既存4、追加2）|
|mode/beat-quest-howto|35合格・1NG。320×568「属性」 `el: 絵が切れる`、他サイズ/新案内項目合格。元mainの同項目のDOM、CSS、素材ツリー、検査は同一。元mainでの実再現は未確認（19:21:41〜22:45）|
|mode/beat-quest-ep1-flow|92秒の上限でexit124。モッチー390・ライガー844で第1話完走、既存の案内順・14項目合格。スエゾー320途中再開未確認（19:22:45〜24:17）|
|mode/beat-quest-orient --part tate|72/72合格（19:24:17〜25:36）|
|同 yoko|70/70合格（19:25:36〜26:55）|
|同 rot|88/88合格（19:26:55〜28:16）|

指定8本中6本合格、1NG、1未完。既存検査の削除・緩和なし。一般画面の静かな起動用のseen一覧には指定どおりlater-share/later-techを追加、表示した状態は上の独立・録画検査で分離。 [正式CI](https://github.com/aknkakykhk-maker/monhero/actions/runs/52731097362) の判定と窓口の確認待ち。全体合格ではない。

## 差分範囲
10ファイルのみ（guide/status/auto-ui/howto/80-screen-rhythm-quest、help/changelog、文言表、quiet-boot-seed、handson-checkへの2検査追加）。武器・技の画面部品（arm*/weapon/turn）とcut/vanish/ex-show/battle、旧 #11314 枝には一切変更なし。生成物をコミットしていない。武器技の別PRを取り込む時は、現行の技の入れ替えUI・候補・名称/数字がその場の新しい値になるかを窓口で再点検をお願いします。
