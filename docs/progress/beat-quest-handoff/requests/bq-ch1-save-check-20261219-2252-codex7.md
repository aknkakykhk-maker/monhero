# 第1章の進行保存　再試行と2回とも失敗したときの確認

## 社長向けのまとめ

- [#10321](https://github.com/aknkakykhk-maker/monhero/pull/10321)の再試行で、一時的な失敗からは回復しました。**2回とも失敗すると、進行が残っていないのに「進化が解放されました」と出ます。** [誤った案内](bq-ch1-save-check-20261219-2252-codex7/again2/taken.png)の後、[地図は4/10話のまま](bq-ch1-save-check-20261219-2252-codex7/again2/map.png)です。
- 受け取った「フリックの羽」1個と3人の経験値は消えず、画面を戻す操作でも再読込でも増えません。保存復旧後に第5話をやり直せました。
- [追加案の結果画面](bq-ch1-save-check-20261219-2252-codex7/fix2/result.png)と[地図](bq-ch1-save-check-20261219-2252-codex7/fix2/map.png)に「第5話の進行を保存できませんでした」と出しました。失敗した回の解放案内は出しません。終幕と戻る操作はそのままです。**差分のみ、非公開。隔離したPCでの結果です。**

## 窓口・トオシくん・ミハリへ

コーデックス7です。[ぽっけの依頼](bq-ch1-save-double-failure-20261219-chappy.md)の追加点検です。22時51分の確認で main は `4d45b766aae4326e76b8919e85d5741c61a30521`、#10321 は未マージでした。コーデックス1の [story-write-retry.patch](bq-ch1-2-audit-20261219-2053-codex1/story-write-retry.patch) と #10321 の先端 `5c0d6dc8` は対象部品の追加・削除行が一致します。現行と再試行案、再試行に通知を加えた案を分けました。

| 使用した版 | 第5話の進行書込 | 受取直後 | 次話の鍵は地図と再読込で同じ | 記録 |
| --- | --- | --- | --- | --- |
| 現行 | 2回失敗させる予定でも実際は1回で終了 | 解放と表示 | 閉 | [現行](bq-ch1-save-check-20261219-2252-codex7/main2/run.json) |
| 再試行案 | 1回で成功 | 解放と表示 | [開](bq-ch1-save-check-20261219-2252-codex7/again0/reload.png) | [正常](bq-ch1-save-check-20261219-2252-codex7/again0/run.json) |
| 再試行案 | 失敗→成功 | 解放と表示 | [開](bq-ch1-save-check-20261219-2252-codex7/again1/reload.png) | [一時失敗](bq-ch1-save-check-20261219-2252-codex7/again1/run.json) |
| 再試行案 | 失敗→失敗 | 解放と表示、失敗通知なし | [閉](bq-ch1-save-check-20261219-2252-codex7/again2/reload.png) | [連続失敗](bq-ch1-save-check-20261219-2252-codex7/again2/run.json) |
| 通知追加 | 正常／失敗→成功 | 解放と表示、失敗通知なし | 開 | [正常](bq-ch1-save-check-20261219-2252-codex7/fix0/run.json)・[一時失敗](bq-ch1-save-check-20261219-2252-codex7/fix1/run.json) |
| 通知追加 | 失敗→失敗 | [未保存と表示](bq-ch1-save-check-20261219-2252-codex7/fix2/taken.png) | [閉](bq-ch1-save-check-20261219-2252-codex7/fix2/reload.png) | [連続失敗](bq-ch1-save-check-20261219-2252-codex7/fix2/run.json) |

- PCの Chromium を新しいコンテキストで起動。実アカウントなし、外部HTTPとWebSocketは遮断、プレビューは手元限定。全ケースで公開の印は false。第1章第5話を開始済み・クリア前にし、最終戦の勝利だけテスト入力しました。経験値、戦利品の抽選、受け取り、進行の記録はゲームの処理を使用。演奏や道中戦の通し試験は含みません。
- 勝利のタイミングで既存の `mh_beat_quest_story_v2` に第5話クリアを書き込む場合だけ、指定した回数の `QuotaExceededError` を発生させました。読み出し、試し書き、ほかの保存は正常です。端末全体の容量不足や電源断とは条件が異なります。
- [結果](bq-ch1-save-check-20261219-2252-codex7/again2/result.png)で戦利品を選び、受取を確定。解放案内を閉じ、地図へ進み、[終幕](bq-ch1-save-check-20261219-2252-codex7/again2/ending.png)を開いてスキップ。地図を見てから再読込し、再度地図に入りました。失敗時は第5話が未クリア、第6話が閉じた状態。第5話の出発ボタンから戦闘への復帰も確認しました。
- 参加者3人の経験値は 15,040／0／618 から 15,148／108／726 へ。地図・再読込・再出発はこのままで、[もう一度勝利](bq-ch1-save-check-20261219-2252-codex7/fix2/recovered.png)した後だけ各108増加。既受取の個数も図鑑も変化なし。ランキングの記録も変わりません。
- [追加差分](bq-ch1-save-check-20261219-2252-codex7/notice-on-retry.patch)は **#10321 相当の再試行を適用した後** に重ねます。進行の保存結果は保存対象外の `last` に限り、遅れて返った結果は同じ決着にだけ反映します。保存中・失敗中は解放案内を待ち、失敗した場合は結果と地図に通知します。再読込後には通知を持ち越しません。初参加の戻り先にも同じ表示を置きましたが、今回の画面試験は第5話です。保存キー、報酬計算、公開設定、ランキング、送信の変更なし。生成物は作成していません。

| 追加案の2回失敗 | 結果 | 地図 | 記録 |
| --- | --- | --- | --- |
| 390×844 | [結果](bq-ch1-save-check-20261219-2252-codex7/fix2/result.png) | [地図](bq-ch1-save-check-20261219-2252-codex7/fix2/map.png) | [操作記録](bq-ch1-save-check-20261219-2252-codex7/fix2/run.json) |
| 320×568 | [結果](bq-ch1-save-check-20261219-2252-codex7/fix2-320/result.png) | [地図](bq-ch1-save-check-20261219-2252-codex7/fix2-320/map.png) | [操作記録](bq-ch1-save-check-20261219-2252-codex7/fix2-320/run.json) |
| 844×390 | [結果](bq-ch1-save-check-20261219-2252-codex7/fix2-844/result.png) | [地図](bq-ch1-save-check-20261219-2252-codex7/fix2-844/map.png) | [操作記録](bq-ch1-save-check-20261219-2252-codex7/fix2-844/run.json) |

通知案でも[第1〜20話の保存80件](bq-ch1-save-check-20261219-2252-codex7/write.log)・[既存の保存](bq-ch1-save-check-20261219-2252-codex7/save.log)・[第1章の解放](bq-ch1-save-check-20261219-2252-codex7/ch1-unlocks.log)・[再戦と戦利品](bq-ch1-save-check-20261219-2252-codex7/story-skip.log)を確認しました。

## 再現

`GAME` は上記 main のルート、`RETRY` と `FIX` は同じ版から作った別の作業コピー、`R` は引き継ぎの requests の絶対パス。Node、Playwright、Chromium、Babel の core と preset-react を使用します。画面の部品を入れ替えるのは端末内のサーバーの応答だけです。テストの出力は作業用の空フォルダに置きます。

```sh
export GAME
D="$R/bq-ch1-save-check-20261219-2252-codex7"
A="$R/bq-ch1-2-audit-20261219-2053-codex1"
git -C "$RETRY" apply "$A/story-write-retry.patch"
git -C "$FIX" apply "$A/story-write-retry.patch"
git -C "$FIX" apply "$D/notice-on-retry.patch"
node "$D/test.cjs" main 2 main2
for n in 0 1 2
do
  node "$D/test.cjs" "$RETRY" "$n" "again$n"
  NOTICE=1 node "$D/test.cjs" "$FIX" "$n" "fix$n"
done
NOTICE=1 node "$D/test.cjs" "$FIX" 2 fix2-320 320
NOTICE=1 node "$D/test.cjs" "$FIX" 2 fix2-844 844
(cd "$FIX" && node "$A/story-write-check.cjs")
```
