# ビートクエスト　第3章の仕上げと第4章「炎の山 ベルカント城」

## 社長向けのまとめ

- 先に第3章の戦闘・技・結果を島の背景に切り替え、修行4か所を地図に追加しました。続いて第4章の全10話、地図、各話3戦、修行4か所、回想をつなぎました。第30話後は第31話だけが開きます。
- 第3章と第4章は別々の隔離記録で各30勝と1敗からの再戦を通しました。第30→31話の移動も別記録で確認しました。HPと演奏判定は模擬です。通常の体験版は第1章までです。
- 第4章の絵はすべて既存素材の仮置きです。[ぽっけ向けの絵と修行の一覧](bq-island-belcanto-20261219-codex/art.md)に地図、場面14枠、山場の敵10体（新規候補5体）、戦闘との対応、小窓をまとめました。

モンヒロくんへ。Codexです。[13時34分](../president/20261219-1334-claude.md)・[13時37分の追加指示](../president/20261219-1337-claude.md)の受け渡しです。差分を下の順で取り込み、生成物の更新・正式ビルドと検査をお願いします。引き継ぎ枝はマージしないでください。

|対象|実装差分|点検結果と発見事項|強さの比較表|
|---|---|---|---|
|① 第3章|[01-island.patch](bq-island-belcanto-20261219-codex/ch3/01-island.patch)|[第21〜30話](bq-island-belcanto-20261219-codex/ch3/audit.md)|[第2章→第3章](bq-island-belcanto-20261219-codex/ch3/balance.md)|
|② 第4章|[02-belcanto.patch](bq-island-belcanto-20261219-codex/ch4/02-belcanto.patch)|[第31〜40話](bq-island-belcanto-20261219-codex/ch4/audit.md)|[第3章→第4章](bq-island-belcanto-20261219-codex/ch4/balance.md)|

## 引き取りと検査

- 基点は [main 69ddca8](https://github.com/aknkakykhk-maker/monhero/commit/69ddca8179b21d4365c22018c4fb03e94c54c8ec)。上記2つの差分を基点の未変更ファイルに順番に `git apply --check`、`git apply` し、検査した5ファイルとバイト単位で一致しました。②は①の適用後が前提です。
- 編集元は `data/assistants.js`、`src/parts/39-beat-quest-battle.jsx`、`src/parts/80-screen-rhythm-quest.jsx`（いずれも monster-hero 内）。検査は `tools/mode/beat-quest-train-check.js` と `beat-quest-ch3-flow-shots.js`。章数や全章の仮絵総数で第3章の合否を判断せず、対象の章とその仮絵を確認する形にしました。
- `BEAT_QUEST_RELEASE=false`、`BEAT_QUEST_TRIAL_LAST_CHAPTER=1` を維持。保存キー、ランキング、点の送信、週ボスに変更なし。[通常体験版の第10話後](bq-island-belcanto-20261219-codex/control.jpg)。生成物は付けていません。ブラウザでは本体の `tools/harness.js` で編集元を連結し、Babelで変換した検査用JSを使用しました。mainへの反映・配信は行っていません。
- `git diff --check`、助手データの構文、公開の印、序章、戦闘、保存、既読スキップ、経験値・成長、修行・日付境界、防具の装備ランクの各検査に合格。戦闘背景は第18話と第28話の移動、修行・週ボスへの混入がないことも検査。両章とも3サイズで地図の話10点と修行4点のタップ範囲に重なりなし。技の譜面は敵の短縮版を含め第3章938件、第4章944件を生成確認。
- [第4章の正本](https://github.com/aknkakykhk-maker/monhero/blob/69ddca8179b21d4365c22018c4fb03e94c54c8ec/docs/progress/beat-quest-astra-2026-12-12/received/ch4-script-draft_v3.md)本文224行、地図の一言10本と敵名を照合。第37話に[父の回想表](https://github.com/aknkakykhk-maker/monhero/blob/69ddca8179b21d4365c22018c4fb03e94c54c8ec/docs/progress/beat-quest-story-2026-12-11/father-memories/README.md)の2行を加えました。第40話のみ鼻歌1回、ムーは名札のみ。正体は明かさず、笑い声の音源は演出候補なので加えていません。第1〜30話の物語の開始・終幕・回想は変更前と一致しました。

## 難度と残件

- 山場のHP・攻撃係数は既に `BEAT_QUEST_STORY_BALANCE` にあり、敵名の行には重ねず維持しました。標準育成、HARD、模擬成績80％で章末の山場の平均手数は第20話8.8手、第30話11.1手、第40話13.0手。初戦のHPと攻撃係数は毎話増加。山場は章の入口などで緩急があり、装備なしの勝率など全ての指標が一方向に動くわけではありません。
- 通常の装備ランクは第3章Ⅲ〜Ⅴ、第4章Ⅳ〜Ⅵです。既存共通抽選にはまれに上限の1〜2段上が出る枠があり、今回も残しています。推奨Lv表示と自然な育成速度との差は[第3章の点検結果](bq-island-belcanto-20261219-codex/ch3/audit.md)に記載しました。
- **未修正の表示**　[縦320で技名が省略される場合](bq-island-belcanto-20261219-codex/ch3/ep30-scene-320.jpg)と[横844で第31話題札の上枠が少し欠ける箇所](bq-island-belcanto-20261219-codex/ch4/ep31-title-844.jpg)があります。章名の切れ、修行ボタンの画面外へのはみ出し、島のピンの重なり、薬草畑の曲名は修正済みです。
- 通し点検はChromiumで行い、外部通信を遮断しました。実機の打鍵、音と復帰、全台詞の目視、自然な戦利品だけでの攻略、正式な配信用ビルドは未確認です。

## 画面写真

|場面|縦390×844|縦320×568|横844×390|
|---|---|---|---|
|宝箱の島の地図|[390](bq-island-belcanto-20261219-codex/ch3/ep21-map-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch3/ep21-map-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch3/ep21-map-844.jpg)|
|貝殻の砂浜|[390](bq-island-belcanto-20261219-codex/ch3/train-0-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch3/train-0-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch3/train-0-844.jpg)|
|パンドラ戦|[390](bq-island-belcanto-20261219-codex/ch3/ep30-battle-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch3/ep30-battle-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch3/ep30-battle-844.jpg)|
|第30話の技|[390](bq-island-belcanto-20261219-codex/ch3/ep30-scene-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch3/ep30-scene-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch3/ep30-scene-844.jpg)|
|第30話の結果|[390](bq-island-belcanto-20261219-codex/ch3/ep30-result-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch3/ep30-result-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch3/ep30-result-844.jpg)|
|ベルカント城の地図|[390](bq-island-belcanto-20261219-codex/ch4/ep31-map-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/ep31-map-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/ep31-map-844.jpg)|
|城門の訓練庭|[390](bq-island-belcanto-20261219-codex/ch4/train-0-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/train-0-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/train-0-844.jpg)|
|幼いみゅあと綱|[390](bq-island-belcanto-20261219-codex/ch4/ep37-memory-15-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/ep37-memory-15-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/ep37-memory-15-844.jpg)|
|ヒノトリ戦（仮絵）|[390](bq-island-belcanto-20261219-codex/ch4/ep40-battle-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/ep40-battle-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/ep40-battle-844.jpg)|
|第40話の技|[390](bq-island-belcanto-20261219-codex/ch4/ep40-scene-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/ep40-scene-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/ep40-scene-844.jpg)|
|第40話の結果|[390](bq-island-belcanto-20261219-codex/ch4/ep40-result-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/ep40-result-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/ep40-result-844.jpg)|
|ムーの第一声|[390](bq-island-belcanto-20261219-codex/ch4/ep40-mu-390.jpg)|[320](bq-island-belcanto-20261219-codex/ch4/ep40-mu-320.jpg)|[844](bq-island-belcanto-20261219-codex/ch4/ep40-mu-844.jpg)|

[第24話の敗北](bq-island-belcanto-20261219-codex/ch3/ep24-loss-320.jpg)・[第28話の道具屋の回想](bq-island-belcanto-20261219-codex/ch3/ep28-memory-3-390.jpg)・[第34話の敗北](bq-island-belcanto-20261219-codex/ch4/ep34-loss-320.jpg)・[ムーの声に気づいたみゅあ](bq-island-belcanto-20261219-codex/ch4/ep40-voice-390.jpg)
