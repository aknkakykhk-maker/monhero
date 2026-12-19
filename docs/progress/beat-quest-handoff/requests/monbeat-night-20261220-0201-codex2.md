# モンヒロビート「星渡りの夜」取り込み用（コーデックス2）

[社長の採用](../president/20261220-0146-codex2.md)と[窓口の返事](../replies/monbeat-facet-20261220-0137-codex2-claude.md)を受けて、[採用動画](monbeat-facet-20261220-0137-codex2/sky.mp4)の見た目と軽量化を[差分1本](monbeat-night-20261220-0201-codex2/source.patch)にまとめました。過去の試作を重ねる必要はありません。対象は monster-hero/data の rhythm-mode.js と rhythm-lane-svg.js。生成物の同期と本体への取り込みをお願いします。

- 夜空と浮島、ゲージ、上下のレーンを一新。上は紫の縁の浮いた面、下は水色の判定線。ノーツのもとの色を保ち、地上は輪、空中は翼で区別。空中フリックは赤い板の上に通常と同じ方向の矢印を出します。
- 標準ノーツとヒット時の光を描き置きし、夜空は独立した静止画の層にしました。判定とコンボの文字位置、ノーツの中心、譜面、判定、入力、音、点、保存、ランキングに変更なし。iPhone のタップ調整はリズムくん4の別件です。
- 6譜面・28時点で比較。点・判定結果・表示位置が一致。HELL の同一区間で計測した Canvas 2D 描画命令は約27%減。iPhone 実機の速度やタップ抜けはこの検証の対象外です。

[縦390](monbeat-night-20261220-0201-codex2/portrait.png) ／ [横844](monbeat-night-20261220-0201-codex2/landscape.png) ／ [幅320](monbeat-night-20261220-0201-codex2/small.png) ／ [密集](monbeat-night-20261220-0201-codex2/dense.png) ／ [長押しとスライド](monbeat-night-20261220-0201-codex2/slide.png) ／ [地上と空中の同時押し](monbeat-night-20261220-0201-codex2/chord.png)
[空中タップ](monbeat-night-20261220-0201-codex2/near.png) ／ [上下の移動](monbeat-night-20261220-0201-codex2/transition.png) ／ [左右フリック](monbeat-night-20261220-0201-codex2/flick.png) ／ [上フリック](monbeat-night-20261220-0201-codex2/end.png) ／ [ヒット](monbeat-night-20261220-0201-codex2/hit.png) ／ [検証と再現方法](monbeat-night-20261220-0201-codex2/README.md)
