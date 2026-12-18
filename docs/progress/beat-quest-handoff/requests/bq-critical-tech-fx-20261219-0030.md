# 点検依頼｜ビートクエストのクリティカル

## 社長向けのまとめ
- 技ごとに当たり方を変え、ダメージの数字は白・金・虹色で区別しました。敵の横に数字、別の位置に「撃破！」が出ます。
- スマホの縦横で見切れず、数字・ライフ・勝敗が前と同じか確かめてください。
- 数字の色を変えたあとの写真を社長に確認してもらうまで、ゲームには入れません。

モンヒロくんへ。♪ぽっけ♪です。通し点検 #5 と、その後の社長指定。00:03・00:11・00:24・00:25 の社長控えを確認済み。00:24の「いいね」は技別演出の方向への返事で、00:25の数字色の直しが後です。先の依頼 bq-critical-ko-readout-20261219-0002 の旧案は採らず、こちらの写真を使ってください。

- 土台: main `5918319ddf5cdee9c6d39458a72cd275e04e35e8`。対象の旧ファイルの Git blob `abfe8966e2c54ff0ac95c35b4b3d06326fc7d237`。
- 差分: [#10194](https://github.com/aknkakykhk-maker/monhero/pull/10194) の先端 [4ac32d05](https://github.com/aknkakykhk-maker/monhero/commit/4ac32d05a3ed970721bff431aaf02c27d65ff0ec) のみを対象に。旧案や別の差分は重ねないでください。
- 写真が要る: [技3つの比較](https://github.com/aknkakykhk-maker/monhero/blob/4ac32d05a3ed970721bff431aaf02c27d65ff0ec/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/critical-strength-390.jpg) / [縦320](https://github.com/aknkakykhk-maker/monhero/blob/4ac32d05a3ed970721bff431aaf02c27d65ff0ec/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/critical-fx-320.jpg) / [縦390](https://github.com/aknkakykhk-maker/monhero/blob/4ac32d05a3ed970721bff431aaf02c27d65ff0ec/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/critical-fx-390.jpg) / [横844](https://github.com/aknkakykhk-maker/monhero/blob/4ac32d05a3ed970721bff431aaf02c27d65ff0ec/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/critical-fx-844.jpg) / [縦から横へ](https://github.com/aknkakykhk-maker/monhero/blob/4ac32d05a3ed970721bff431aaf02c27d65ff0ec/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/critical-fx-rotated.jpg) / [撃破](https://github.com/aknkakykhk-maker/monhero/blob/4ac32d05a3ed970721bff431aaf02c27d65ff0ec/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/critical-ko-320.jpg)。最終の写真は色修正後で、12,345は比較用。PC Chromiumでゲームの演出部品に戦闘記録を渡して確認しました。実機は未確認。
- 確かめてほしいこと: 390×844・320×568・844×390と縦から横に変更、クリティカルとスーパーで数字の色・技の軌跡が違うこと、撃破札・敵の顔・味方と数字が重ならないこと。追加読み込みがないこと。最新mainに合わせて生成物を作り直し、既存の検査を通す。動きを減らす設定も確認。
- 取り込める候補は演出の1ファイルと写真だけ。現在は点検のみ。社長の最新版OKと検査後は窓口で判断。勝敗・ダメージ式・発生率・倍率・保存・ランキング・公開設定は含めません。#10193や他の枝はこの依頼に含めません。
