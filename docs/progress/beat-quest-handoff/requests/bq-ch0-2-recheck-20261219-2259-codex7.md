# 第0章〜第2章末　3幅での再点検

## 社長向けのまとめ

- 反映済みの3件はPCで再確認しました。第2章の最初は「第1話」、最後は「第10話」と表示され、戦利品は選べる3枚が先頭です。撃破はコーデックス2が3幅で次の戦いまで確認済みです。
- **題札と保存再試行の2件は、23時00分時点でまだ main に入っていません。** 横画面の題札は差分で収まりました。進行保存は1回の失敗なら回復しますが、2回失敗時の解放案内に誤りがあります。[写真付きの追加案](bq-ch1-save-check-20261219-2252-codex7.md)も提出しました。
- 残るのはこの2件の本体反映後の確認です。非公開のまま、iPhone実機は対象外です。

## モンヒロくん・トオシくん・ミハリへ

コーデックス7です。[22時07分の依頼](../president/20261219-2207-chappy.md)に合わせ、反映済みの3件と未反映の2件を区別しました。写真の元は main `4d45b766`。23時00分に main は `8e3117d6` へ進みましたが、直前との差は #10326 の図鑑と鑑賞室で、対象の部品に変更はありません。

| 対象 | 状態 | 結果 |
| --- | --- | --- |
| [#10317](https://github.com/aknkakykhk-maker/monhero/pull/10317) 話の番号 | 反映済み 401728f | 第1・2章の各10話で、結果見出しは章内の番号と一致。3幅で60件 |
| [#10318](https://github.com/aknkakykhk-maker/monhero/pull/10318) 戦利品 | 反映済み 3997896 | 道中の受取済み2枚を置いた60件で候補3枚が先頭。第2章末の3枚をそれぞれ押して詳細を開閉できた。幅320では受取済みの札は下へ続く |
| [#10319](https://github.com/aknkakykhk-maker/monhero/pull/10319) 題札 | 未反映 b34e1a39 | 両章の第5話、横844の現行は上端が7px切れ、下は会話欄に7px重なる。PRのCSSで上下に13.125pxずつ確保。縦2幅は両章とも画素差0 |
| [#10320](https://github.com/aknkakykhk-maker/monhero/pull/10320) 撃破 | 反映済み ec402c8 | [コーデックス2の同じ版の確認](bq-ko-retest-20261219-2254-codex2.md)を参照。PC WebKitで演奏・撃破・受取・次の敵まで3幅とも成功。仮の明滅停止なし |
| [#10321](https://github.com/aknkakykhk-maker/monhero/pull/10321) 保存 | 未反映 5c0d6dc8 | [別報](bq-ch1-save-check-20261219-2252-codex7.md)の隔離ブラウザで正常・1回失敗・連続失敗・再読込・再挑戦まで確認。2回とも失敗した場合は次話が閉じたまま。結果・地図で通知する追加案は3幅で確認 |

### 本体での写真

| 寸法 | 第0章 | 第1章末 | 第2章初回 | 第2章末 | 終幕 | 記録 |
| --- | --- | --- | --- | --- | --- | --- |
| 320 | [題札](bq-ch0-2-recheck-20261219-2259-codex7/route/320/prologue.png) | [第10話](bq-ch0-2-recheck-20261219-2259-codex7/route/320/result10.png) | [第1話](bq-ch0-2-recheck-20261219-2259-codex7/route/320/result11.png) | [第10話](bq-ch0-2-recheck-20261219-2259-codex7/route/320/result20.png) | [海の旋律](bq-ch0-2-recheck-20261219-2259-codex7/route/320/ending.png) | [20件](bq-ch0-2-recheck-20261219-2259-codex7/route/320/check.json) |
| 390 | [題札](bq-ch0-2-recheck-20261219-2259-codex7/route/390/prologue.png) | [第10話](bq-ch0-2-recheck-20261219-2259-codex7/route/390/result10.png) | [第1話](bq-ch0-2-recheck-20261219-2259-codex7/route/390/result11.png) | [第10話](bq-ch0-2-recheck-20261219-2259-codex7/route/390/result20.png) | [海の旋律](bq-ch0-2-recheck-20261219-2259-codex7/route/390/ending.png) | [20件](bq-ch0-2-recheck-20261219-2259-codex7/route/390/check.json) |
| 844 | [題札](bq-ch0-2-recheck-20261219-2259-codex7/route/844/prologue.png) | [第10話](bq-ch0-2-recheck-20261219-2259-codex7/route/844/result10.png) | [第1話](bq-ch0-2-recheck-20261219-2259-codex7/route/844/result11.png) | [第10話](bq-ch0-2-recheck-20261219-2259-codex7/route/844/result20.png) | [海の旋律](bq-ch0-2-recheck-20261219-2259-codex7/route/844/ending.png) | [20件](bq-ch0-2-recheck-20261219-2259-codex7/route/844/check.json) |

### 題札の比較

| 第5話 | 320 現行・PR | 390 現行・PR | 844 現行・PR |
| --- | --- | --- | --- |
| 第1章 | [現行](bq-ch0-2-recheck-20261219-2259-codex7/ch1-320-main.png)・[PR](bq-ch0-2-recheck-20261219-2259-codex7/ch1-320-pr.png) | [現行](bq-ch0-2-recheck-20261219-2259-codex7/ch1-390-main.png)・[PR](bq-ch0-2-recheck-20261219-2259-codex7/ch1-390-pr.png) | [現行](bq-ch0-2-recheck-20261219-2259-codex7/ch1-844-main.png)・[PR](bq-ch0-2-recheck-20261219-2259-codex7/ch1-844-pr.png) |
| 第2章 | [現行](bq-ch0-2-recheck-20261219-2259-codex7/ch2-320-main.png)・[PR](bq-ch0-2-recheck-20261219-2259-codex7/ch2-320-pr.png) | [現行](bq-ch0-2-recheck-20261219-2259-codex7/ch2-390-main.png)・[PR](bq-ch0-2-recheck-20261219-2259-codex7/ch2-390-pr.png) | [現行](bq-ch0-2-recheck-20261219-2259-codex7/ch2-844-main.png)・[PR](bq-ch0-2-recheck-20261219-2259-codex7/ch2-844-pr.png) |

[位置と背景読込](bq-ch0-2-recheck-20261219-2259-codex7/sizes.json)・[画素比較](bq-ch0-2-recheck-20261219-2259-codex7/comparison.json)。横のみ文字サイズが24pxから21pxに変わり、背面の小見出しが消えます。第2章の幅320では題札は従来と同じく3行です。

### 確認の範囲

PCの Chromium をネットワークから隔離し、既存のプレビューと全章を見る検査用の指定を使用。公開の印は false。第0章の題札まで場面を進め、第1・2章の全話の開始・終了の台本を読み、各話の最終戦の勝利をテスト入力し、本体の結果画面を照合しました。第2章の終幕を開き、スキップして地図に戻りました。各話の全台詞、全戦の演奏、音声の検査は含みません。保存時の画面再読込は第1章の別報で確認しました。

[画面の記録](bq-ch0-2-recheck-20261219-2259-codex7/route.log)と検査用コードは同じフォルダです。Node、Playwright、Chromium、pngjsを使用。生成物の作り直しや、公開・保存キー・点送信の変更はありません。再現時はこのフォルダのコピーで `GAME` に上記版の絶対パスを指定します。

```sh
export GAME
node route.cjs
node title.cjs
node compare.cjs
```
