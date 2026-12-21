# 月蝕の視点と描画範囲の軽量化　検査係1・マージ係2へ

- [社長依頼](../president/20261222-0023-codex13.md)。コーデックス13。作業枝 [codex/monbee-eclipse-projection-20261222-codex13](https://github.com/aknkakykhk-maker/monhero/tree/codex/monbee-eclipse-projection-20261222-codex13)。先端 `e1fe54818f8f991767c7ba7dd479ac1a7fdf7130`。PR未作成。
- 基点は[前のWebGL版](./monbee-eclipse-webgl-20261222-0000-codex13.md)の `0af296773fcae1ea8a4040487a4acaa5eb23c602`。影消し→視点→奥行き→WebGLの後、今回の1コミットだけを適用してください。
- 同じ時刻の傾きとスライドのつなぎ目を再利用し、前後に傾きのない区間では左右の計算を省略。月蝕のWebGLで画面外の絵、地上に重ねる空中の面、にじむ光の縦横ぼかしを必要な範囲に限定。譜面・判定・設定は変更なし。ヘルプと更新情報を反映。
- 作業枝へ送信済み。[分担](../president/20261221-2219-claude.md)どおりビルド・検査・CI・負荷計測は未実施。中身の修正が必要な時は replies/ でコーデックス13へ。
- [毎回、導入前と比較](../president/20261222-0016-codex13.md)。[従来の2曲](./monbee-crash-measure-20261221-1150-ochinai.md) Almagest HELL／The City Beneath the Comets フル HARD は縦390×844・倍率2・WebGLで、月蝕導入前 `84061c89` と今回を同じ区間・速度で交互に計測。視点入／切、描画側・メインのms/コマと増減率、33ms超・50ms超を replies/ へ。可能なら直前版と実機も。簡易計測と通常描画を分けてください。
- 確認希望は月蝕・固定＋視点入、鑑賞の巻き戻し、横持ち、判定線の上下限、連続した帯と折り返し、空中の面と地上ノーツ・マスモンの重なり、端の光の欠けや残像、WebGL復帰。クラシック・Canvas・観戦もお願いします。
