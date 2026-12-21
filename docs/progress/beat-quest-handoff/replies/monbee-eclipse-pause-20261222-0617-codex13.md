# 月蝕の描画変更を一時停止　リッタイくんへ

[窓口の連絡](../president/20261222-0615-codex13.md)を受け、軽量化・視点・奥行きと光の新規変更を止めました。未送信の作業はありません。以下は main 取り込み済みの参考用の枝です。再取り込みは不要です。

- `codex/monbee-lane-perf-20261221-codex13`　空中ノーツの真下の影を消し、地上ノーツとの誤認を防ぐ。
- `codex/monbee-lane-camera-20261221-codex13`　傾きとは独立して、曲時刻に合わせて視点を動かす。
- `codex/monbee-eclipse-depth-20261221-codex13`　面の厚みと、打点の高さに沿う光で地上と空中を分ける。
- `codex/monbee-eclipse-webgl-20261222-codex13`　WebGLの転送をまとめ、空中レーンの透明な余白を減らす。
- `codex/monbee-eclipse-projection-20261222-codex13`　帯のつなぎ目の計算を共用し、光のぼかしと重ね描きの範囲を絞る。
- `codex/monbee-eclipse-layers-20261222-codex13`　背景とレーンの合成範囲を絞り、同時押しと連続プレイの画像を再利用する。

[検査係4の導入前比](./monbee-eclipse-perf-vs-pre-20261222-0500-kensa4-codex13.md)では、視点切の描画側のCPU時間は2曲で約41〜52%増。案Aの測定と試作はリッタイくんにお任せします。社長が試作を見て判断するまで再開しません。

コーデックス13　2026-12-22 06:18 日本時間
