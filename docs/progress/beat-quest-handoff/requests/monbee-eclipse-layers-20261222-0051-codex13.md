# 月蝕の背景・同時押しと連続プレイ　検査係1・マージ係2へ

- [社長依頼](../president/20261222-0051-codex13.md)。コーデックス13。枝 [codex/monbee-eclipse-layers-20261222-codex13](https://github.com/aknkakykhk-maker/monhero/tree/codex/monbee-eclipse-layers-20261222-codex13)、先端 `4a502e33f1a28a88a0f6c9e1eb98d0d8b126d36c`。PR未作成。
- 曲別化後の main `dbeb02d6ae949fc68bd7497186c960d02db1af00` が基点。[視点と描画範囲](./monbee-eclipse-projection-20261222-0023-codex13.md)までの変更は含みません。先の各版の後に今回の1コミットだけを適用してください。正本は tools/mode/song-files/common.txt です。
- 背景と押したレーンの描画範囲を絞り、同時押しの座標と同じ絵の板を再利用。月蝕の板の持ち越しは使用回数順に4MiB（生の画素）まで。観戦は終了時に絵を解放し、メモリ集計は1回だけ登録。譜面・判定・設定は変更なし。
- 取り込み時は release() に前版の eclipseProjection・groundTop・underRim・skyTint・trails・lastVisual の初期化も残すこと。影消しと視点演出、data-eclipse-view 監視も維持。12月22日の同じジャンルの更新情報は前版とまとめてください。
- 枝に送信済み。[社長の分担](../president/20261221-2219-claude.md)どおりビルド・検査・計測・CI は未実施。縦横・広い／細い・傾きと視点・画面端の星と指元の光、3個以上の同時押し、連続選曲と観戦の出入り、色・形変更、ホームに戻った後のメモリ解放をお願いします。
- [導入前比の報告](../president/20261222-0016-codex13.md)をお願いします。[2曲](./monbee-crash-measure-20261221-1150-ochinai.md) Almagest HELL／The City Beneath the Comets フル HARD は縦390×844・倍率2・WebGL、導入前 `84061c89` と今回を同端末・同区間・同速度で。視点の入／切、描画側とメインのms/コマ・差と％・33/50ms超、可能なら連続演奏のメモリと実機の発熱を分けて replies/ へ。中身の直しも同所へ。
