# ビートダンジョンの違う遊び(r1210-104)の作業の記録

社長の方向(r1210-104): 落とし物はすべて持ち越し・無限回廊の週間ランキングは装備ありと素潜りで分ける・段1〜5を全部作り、公開の印を切ったまま積んで一度に公開・ビートPの店と祭壇は入れる。
設計案と見本の止め絵: [`../beat-dungeon-hacksla-2026-12-10/README.md`](../beat-dungeon-hacksla-2026-12-10/README.md)(枝 claude/beat-dungeon-hacksla-plan-1210)

見る方法: デバッグの「ビートダンジョン」の欄の「ダンジョンの違う遊びを見る」を入にしてから潜り始める(端末だけ・`mh_rhythm_dungeon_v2_preview_proto`)。

## 段1(この PR): 分かれ道・呪いの階・遊びの変わる強化

- 分かれ道: B2 から、ボスの階以外。B2 は扉2つ・B3 から3つ。普通の部屋は必ず1つ。扉は 普通・呪い・休憩所(曲なし・ライフ +300)・謎(入るまで秘密)・番人の前室(次がボスで強化を持っているとき・強化を1つ手放して選び直す)
- 呪い5つ: 左右反転・急に現れる(奥を40%隠す)・速いノーツ(+3)・重い一打(減り ×1.5)・回復なし。B20 から呪いの部屋は呪い2つ。ごほうびは呪い1つにつきビートP ×1.5 ぶん
- 強化4つ(違う遊びの潜りだけ): ボス殺し・予知(扉の先の曲の Lv. と謎の中身が見える)・呪い返し(呪いの階の点数 ×1.5・ビートP ×2 ぶん)・完璧の加護(FULL COMBO で越えるとライフ満タン)
- 歌わない部屋(休憩所・前室)も1階として数える(深さに入る・ビートPと強化は無し)
- 保存: `mh_rhythm_dungeon_run_v1` に項目(doors・room・swap・note)を足すだけ。違う遊びの潜りだけ(`v2: true`)。正規化 `rhythmDungeonNormalizeV2`
- 演奏: 呪いの設定は演奏の中だけで上書き(保存しない)。回復なしは `rhythmDungeonScaleLife` の4つめの引数
- 検査: `tools/mode/rhythm-dungeon-v2-check.js`(計算)・`rhythm-dungeon-v2-browser-check.js`(実際のブラウザ)

| | 縦 320×568 | 縦 390×844 | 横 844×390 |
|---|---|---|---|
| 分かれ道 | ![](v2-1-doors-320x568.webp) | ![](v2-1-doors-390x844.webp) | ![](v2-1-doors-844x390.webp) |
| 呪いの曲 | ![](v2-2-reveal-curse-320x568.webp) | ![](v2-2-reveal-curse-390x844.webp) | ![](v2-2-reveal-curse-844x390.webp) |
| 呪い(左右反転)の演奏 | ![](v2-3-play-mirror-320x568.webp) | ![](v2-3-play-mirror-390x844.webp) | ![](v2-3-play-mirror-844x390.webp) |
| 休憩所のあとの地図 | ![](v2-4-map-rest-320x568.webp) | ![](v2-4-map-rest-390x844.webp) | ![](v2-4-map-rest-844x390.webp) |
| 番人の前室 | ![](v2-5-ante-320x568.webp) | ![](v2-5-ante-390x844.webp) | ![](v2-5-ante-844x390.webp) |
