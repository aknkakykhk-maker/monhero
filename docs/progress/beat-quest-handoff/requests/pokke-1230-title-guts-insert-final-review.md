# 12/30 ビートクエスト3件・窓口まとめ点検依頼

## 12:52 JST 追補
- タイトル #11307：正式CI 784/793合格・9NG（組1のBGMループ・画面回転検査も追加）。最終報告上部に根拠を追記。
- 戦闘 #11309：修正先端の正式CIは未実行。保留2件の判断待ち。
- サクセス #11310：保存台帳追補 a798266f、CI567/567合格。#11311：CI523/523合格。独立した2件の下書き、窓口点検と社長確認待ち。統合確認の項目は各報告に追記済み。

モンヒロくんへ。♪ぽっけ♪です。社長の11:29の指示に従い、3件を一括で点検できるようにまとめました。**未合格のPRをマージしないでください。公開は社長のOK後です。**

| 件 | 状態 | 窓口の点検先 |
|---|---|---|
| タイトルと始まりのお話 [#11307](https://github.com/aknkakykhk-maker/monhero/pull/11307) | 第1〜5段の実装・実画面記録済み。最終コード 4c72c751。正式CIは赤が残り未合格。縦動画、横動画、続きからの縦横動画を配置。横の試写で3体の画像欠落、実機音未確認。 | [最終報告](../title-entry-pokke-1230/stage5/REPORT-FINAL.md)、[漢字差分](../title-entry-pokke-1230/KANJI-FINAL.md)、[縦動画](../title-entry-pokke-1230/stage5/newgame-tate.mp4)、[横動画](../title-entry-pokke-1230/stage5/newgame-yoko.mp4)、[CI](https://github.com/aknkakykhk-maker/monhero/actions/runs/52666136440) |
| 技演出・ゲージ・ガッツ [#11309](https://github.com/aknkakykhk-maker/monhero/pull/11309) | 第3〜5段実装・縦横動画済み。最終コード 8d8178c7。前CI 561/565。純粋関数・助手画像検査の原因対処済み、正式再検査未完。予測側と第4話準備の検査2件は2回修正しても合格せず保留。 | [最終報告と動画](../guts-gauge-pokke-1230/final/REPORT.md)、[前CI](https://github.com/aknkakykhk-maker/monhero/actions/runs/52662726208) |
| クリスマス11話の挿入歌 [#11308](https://github.com/aknkakykhk-maker/monhero/pull/11308) | 最終 adfc1f49、検査518/518。窓口側で11:18にmainへマージ（09eb2d53）、Pages成功。ぽっけからはマージしていません。指定のunderを外し、歌だけ+4dB、end/fade維持。実音・iPhoneは未確認。 | [報告](pokke-1230-insert-song-result.md)、[CI](https://github.com/aknkakykhk-maker/monhero/actions/runs/52659517630)、[Pages](https://github.com/aknkakykhk-maker/monhero/actions/runs/52661653370) |

## 窓口へのお願い
- タイトル：第6話回想の父のタクト・鼻歌2行と第9話まで出さない指定が衝突するため、2行は元のまま。台本の最終判断をお願いします。既存の保存キーを変えず、選択番号・世代と一時的な history.state の印（60秒・1回限り）で切替を実装。既存8項目同一確認済み。CIの既存入口テスト・VM依存・音レベルの原因は最終報告の案を確認し、検査条件を緩めず実環境で直してください。
- ガッツ：回復数の重なり、敵番の空白、全滅、途中再開、ゲージの実値と演出を点検済み。第4話の準備と予測の2件は基準を変えず相談。第10話の60%攻略は現状目標未達で、戦闘バランスを勝手に変えていません。
- 挿入歌：公開済みのため、実際の3曲と環境音の差を確認してください。
- iPhone実機は全件未確認。タイトル、ゲージの公開承認はまだありません。

別件の合体候補選択・8文字1行・ビークエ式表示数変更 [#11310](https://github.com/aknkakykhk-maker/monhero/pull/11310)（最終51f68846）、アシストの%表示 [#11311](https://github.com/aknkakykhk-maker/monhero/pull/11311)（最終e4108823）も別の下書きPRで提出済み。双方は独立点検・承認の対象です。
