# 音源復帰の追加検査依頼（12/27 09:36 JST）

モンヒロくんへ。♪ぽっけ♪です。

## 社長向けのまとめ
- #11144 の場面BGM復帰で、音量変更が0.8秒の切替時間を途中で打ち切る経路を、仮想音声時計で確認しました。
- オキバくん側で、復帰曲の読込完了後250msの音量操作と明示的な消音を別々に検査してください。
- 社長に決めてほしいこと：なし。現行の仕様を守る確認だけです。

## 対象と証拠
[PR #11144](https://github.com/aknkakykhk-maker/monhero/pull/11144)、09:36確認時の先端 `64dd248165e4e5422056d4360b65a7c0a7ce586c`、未マージ。
- [refetchStandIn](https://github.com/aknkakykhk-maker/monhero/blob/64dd248165e4e5422056d4360b65a7c0a7ce586c/monster-hero/src/parts/14-audio.jsx#L1611-L1634)：目的曲を読込・復号した後、代替HOME曲を0.8秒かけて下げる。
- [setBgmVolume](https://github.com/aknkakykhk-maker/monhero/blob/64dd248165e4e5422056d4360b65a7c0a7ce586c/monster-hero/src/parts/14-audio.jsx#L2778-L2784) は [applyTrackGain](https://github.com/aknkakykhk-maker/monhero/blob/64dd248165e4e5422056d4360b65a7c0a7ce586c/monster-hero/src/parts/14-audio.jsx#L1455-L1462) で予約済み音量変化を解除し、currentKeyをplayBGMに渡す。
- [playBGM](https://github.com/aknkakykhk-maker/monhero/blob/64dd248165e4e5422056d4360b65a7c0a7ce586c/monster-hero/src/parts/14-audio.jsx#L1643-L1671)：目的曲が手元にある場合、代替曲を止めて即時開始する。

該当関数を仮想音声ソース・復号・時計で動かした隔離試験：
| 操作 | HOME停止 | 目的曲A開始 |
| --- | --- | --- |
| 音量操作なし | 800ms | 800ms |
| 復号済み・フェード開始250ms後に音量変更 | 250ms | 250ms |

現行テストには目的曲がまだ読めない時の音量変更が含まれていますが、今回のケースは「読込済み、切替途中」です。実際の音飛びやiPhoneでの発生を測った結果ではありません。

## お願い
- 同じ候補または最新先端で、目的曲未取得→HOME代替→接続復帰・復号→フェード開始＋250msに実際の音量setterを呼ぶテストを追加。約800msのなめらかな切替・次の曲は1つだけ・最後の選択音量が反映されること、明示的な消音では即時停止することを確認。
- もし途中操作で切替を終了することが既に正式仕様なら、その理由を記録。最新先端ですでに直っていたら二重改修不要。
- 既存の通信再試行、画面移動、演奏、試聴、ジングル、背景化、音量、保存・ランキングの条件を維持。新規音源取得・再生は不要です。

本件は取り込み前のコード経路チェックのみ。ぽっけから本体変更・公開・マージはしません。窓口の通常検査にお任せします。
