# H3 WAVE 結果の画面(月例点検 2026-12)

## 結論: 画面の不具合ではなく、検査が古かった

- `tools/battle/wave-result-layout-check.js` は WAVE 結果の JSX を切り出して描く。
  2026-12-07(r1207-008 ②-7)に画面へ「次のWAVEへ持ち越すガッツ」(`tacticsUnits`)が足されたが、
  検査の切り出しには `tacticsUnits` が無く、`ReferenceError: tacticsUnits is not defined` で全部の大きさが真っ黒になっていた(6 件 NG)。
- ゲーム本体は `WaveResultScreen({ …, tacticsUnits = null })` と既定値を持ち、呼び出し側(60-app.jsx)も必ず渡しているので、プレイヤーの画面は描けている。
- あわせて、検査のダミー値に `baseRecoveryDelta` が無く「通常 NaN%」と出ていた(ゲームは必ず入れている)ので、実際の範囲の値に直した。

## 直したこと(検査だけ)

- 切り出しの `Screen` に `tacticsUnits` を足し、「内訳が最も多いとき」に 4 体ぶんの持ち越しガッツを入れた
- 自動回復率のダミー値を割合(±5%)にし、`baseRecoveryDelta` を足した

## 止め絵

`before-<幅>-<full|min>.png`(直す前: 真っ黒)/ `after-<幅>-<full|min>.png`(直した後)。
幅 320(320×568)・390(390×844)・393(393×852)。検査の切り出し(Tailwind を手で再現した簡易の見た目)で撮ったもの。

## 同じ形の結果画面の洗い出し(r1207-012 ②)

| 画面 | 見たこと | 結果 |
| --- | --- | --- |
| WAVE 結果 | 上のとおり | 検査を直した |
| 勝ち・負け・リタイア(68-screen-run-result.jsx) | 外枠に justify-center+はみ出し無し / `result-score-fit-check`・`masu-register-check` | OK |
| レイドのジャック・クリスマスの結果(60-app.jsx) | `justifyContent:'safe center'` で対策済み / `raid-jack-screen-browser-check`・`raid-jack-battle-browser-check`・`raid-xmas-chain-browser-check` | OK(screen は1回目にクリック待ちの時間切れ、2回目は全部OK=揺れ) |
| タクティクス | WAVE 結果を共用 / `tactics-browser-check` | OK |
| スキップの結果(67-screen-pick.jsx) | 外枠は justify-center 無し | OK |
| クエスト | 「クエスト」という結果画面はゲームに無い。近い育成の結果(TRAINING_RESULT)は寸法を測る検査が無い | 対象外(新しい検査は足さない決まり) |
