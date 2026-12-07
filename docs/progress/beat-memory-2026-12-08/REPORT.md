# モンヒロビートを出たあとの残り物(2026-12-08・r1207-008 / r1207-012 ② ビート部)

きっかけ: テスターの Android の Chrome で、モンヒロビートの最中にタブが落ちた。バトル部の測定
([`../memory-bisect-2026-12-07/REPORT.md`](../memory-bisect-2026-12-07/REPORT.md))で
「ビートの曲えらびを出て HOME に戻っても DOM 約8,500・監視 約850 が残る」と出た。

## 分かったこと

1. **DOM 約8,500・監視 約850 の残りは、測る道具の見かけだった。**
   `memory-bisect-compare.js` が `page.waitForSelector('[data-rhythm-demo-start]')` で受け取った「部品の握り」
   (DevTools が持つ参照)が、曲えらびの画面を丸ごと持ち続けていた。握らずに待つ(`locator(...).waitFor()`)と、
   曲えらび(DOM 8,083・監視 1,048)を出て HOME へ戻れば、入る前と同じ数(DOM 474・監視 399)に戻る。3回出入りしても同じ。
   → `memory-bisect-compare.js`・`raid-memory-compare.js` の待ち方を直した。
2. **本物の残り物が1つあった: 1曲遊ぶと、演奏画面(約440部品・canvas 込み)が HOME へ戻っても丸ごと残る。**
   持っていたのは2か所(ヒープの記録で根から辿った)。
   - `window.__mhTestHooks.rhythmTickCounts`(演奏画面が置く読み取り口)。出るときに4つは外していたが、これだけ外し忘れていた
     → 置いた読み取り口を全部、自分が置いた物のときだけ外す(`30-rhythm-play.jsx`)
   - `RHYTHM_TOUCH_SPAN_RUNTIME` の `glowNodes`(指の光の部品の覚え・`data/rhythm-mode.js`)。次の演奏まで前の画面の部品を持っていた
     → 演奏画面を出るときに `releaseScreen()` で手放す
   次の曲を遊ぶと入れ替わるので増え続けはしないが、ビートを出たあとずっと1画面分を持っていた。

## 同じ種類の残り物の洗い出し(ビートの受け持ちファイル全部)

| 種類 | 調べ方 | 結果 |
| --- | --- | --- |
| 画面を出たあと外れたまま持たれている部品 | 出入りのあと GC してヒープの記録を取り、外れた部品(detachedness)を全部並べて根から辿る | 直したあとは3つだけ。下の「意図して持つ物」 |
| `window.__mhTestHooks` へ置いて外さない口 | ビートの parts で `__mhTestHooks` を置く所を全部見た | 置くのは `30-rhythm-play.jsx` の1か所だけ。直した |
| モジュールの外側の変数に画面の部品を覚える所 | 同上の記録で、外側の変数から部品へ届く道を探す | `RHYTHM_TOUCH_SPAN_RUNTIME.glowNodes` だけ。直した |
| イベントの監視の外し忘れ | 出入り2回+モード選びだけの出入りで、HOME の監視の数を比べる | 増えない(入る前 +13 以内・くり返しで 0) |
| タイマー・コマ送り(rAF) | ファイルごとに set/clear・request/cancel を数え、出入りのあと HOME で動き続けるアニメを数える | HOME の動き続けるアニメは入る前と同じ。演奏画面の rAF は出ると止まる |
| 音・動画 | HOME へ戻ったときの `<audio>`・`<video>` の数 | 0(入る前も 0) |

意図して持つ物(1つだけで、くり返しても増えない): ノーツの光の小さな絵(canvas 64×52・`headGlows` の使い回し)、
HOME の背景と虹の星の先読みの絵。

## 検査

`node tools/mode/rhythm-leave-leak-check.js`(実ブラウザ・約1分半): HOME → モード選び → 曲えらび → 1曲始めて数秒 → やめる → HOME を
2回、モード選びだけを1回。HOME の DOM が 入る前+200、監視が +60 を超えた/くり返しで増えた/`<audio>`・`<video>` が残ったら止める。
`run-checks.js --changed` が `29-rhythm-screens`・`30-rhythm-play`・`58-screen-rhythm` の変更で選ぶ。直す前の版では DOM 915 で止まる。
