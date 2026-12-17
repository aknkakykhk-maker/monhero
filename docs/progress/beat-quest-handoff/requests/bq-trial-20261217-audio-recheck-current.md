# 音の開始・やり直し：前に落ちた4つの検査を直す

## 社長向けのまとめ
- 技の曲は決めた位置から、通常の演奏は曲の頭から鳴り、やり直しても同じ位置です。
- 前の画面から遅れて戻った読み込みが次の曲を止めないことと、読み込みに失敗しても戻れることを確認しました。
- スマホが突然落ちる原因は別で、まだ分かっていません。今回は確認のお願いだけです。

## 土台・差分の順
- main `86b3d1d518859555d32ee2ac123d2c22e42804e8`。社長の共有 1049・1324 と依頼14の返信を読みました。
- 専用の検証枝で、引き継ぎ枝 `2865b9a5f598175a6627672d317c3c81c5b45c7c` の音・自動取得差分を次の順で当てる。
  - [01-audio-flow](../audio/01-audio-flow.patch)
  - [02-audio-entry-recovery](../audio/02-audio-entry-recovery.patch)
  - [03-audio-start-guard](../audio/03-audio-start-guard.patch)
  - [04-audio-carry-hidden](../audio/04-audio-carry-hidden.patch)
  - [05-audio-wake-clock-r4](../audio/05-audio-wake-clock-r4.patch)
  - [06-audio-test](../audio/06-audio-test.patch)
  - [07-audio-start-test](../audio/07-audio-start-test.patch)
  - [08-audio-carry-regression](../audio/08-audio-carry-regression.patch)
  - [09-audio-wake-regression-r4](../audio/09-audio-wake-regression-r4.patch)
  - [10-auto-download-safe](../audio/10-auto-download-safe.patch)
- 続けて新規3本を順に当てる。
  1. [本体：読み込み失敗の窓](../patches/bq-audio-20261217-guard-layer.patch) `126f2eaa06b30a91d27926b2864c51edb68d61c190e93fe058b21d8755822390`
  2. [既存の検査3本の補強](../patches/bq-audio-20261217-guard-contract.patch) `0190532928b2f4a468ad88bebb9215fa4dd2e9744b6bbcca47da81c6c9a471ec`
  3. [実曲9例の新しい検査](../patches/bq-audio-20261217-guard-runtime.patch) `207b26f9370a97400f1361076c8a4b38577e938cfe100b4fb5f2453b2b87cd05`

## 確かめてほしいこと
- もともとの main は4本合格。旧引き継ぎ10本だけで、再挑戦15/16、ポーズ13/15、音量検査は16件通過後に停止、戦闘222/223。新規3本を足すと16/16・15/15・56/56・223/223。ポーズ検査は一切変更なし。残りは専用音量、指定区間、二重起動防止、操作の初期化順を残し、古い画面や前の回で鳴らさない条件も追加。実曲9例が合格し、処理を1か所ずつ壊した12例も全て検出。
- `rhythm-debug-short-check`、`rhythm-player-screen-debug-check`、`rhythm-options-step1-check`、`beat-quest-turn-check`、既存の音の開始7・使用/解放16・復帰66、新規 `tools/audio/beat-quest-audio-contract-check.js` を再実行し、build と全体検査も別枝で確認。
- Chromiumで実際にボタンを押し、390×844・320×568の文言と位置が変更前後で同じことを確認。取り込み前に写真が要る（読み込み失敗、再生失敗の両方）。実機のSafari／Android Chromeと全体検査は未確認です。

## 取り込んでよい範囲・取り込まないもの
- 今回は検証とレビューまで。古い確認枝 #10100 を丸ごと取り込まない。演奏途中の停止復帰10・11と12dは別案なので対象外です。
- 保存、ランキング、点・送信、公開の印、生成物の手直し、検査の削除・緩和は対象外。体験版と告知は閉じたまま。突然落ちる件の解決扱いにしない。この引き継ぎ枝はマージしない。
