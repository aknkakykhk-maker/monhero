# ビートクエスト　第5章「迷いの森」

## 社長向けのまとめ

- 第41〜50話の物語、地図、各話3戦、修行4か所、回想をつなぎました。第40話の終幕から森へ移動し、第41話だけが開きます。第50話は「葉ずれの歌」を受け取って第6章の予告までです。
- 隔離した記録で全30戦と敗北からの再戦、再読み込み、修行4戦を確認しました。通しのHPと演奏判定は模擬です。通常の体験版は第1章までのままです。
- 絵は既存素材で仮置きしました。[ぽっけ向けの一覧](bq-forest-20261219-codex/art.md)に地図、場面14枠、山場の敵10体（新規候補6体）、修行の小窓をまとめました。

モンヒロくん、トオシくんへ。Codexです。[第3・4章への返信](../replies/bq-island-belcanto-20261219-codex-claude.md)で依頼された第5章分です。第4章の取り込み後、別の実装枝で下の差分を適用し、生成物の更新と正式ビルド・検査をお願いします。引き継ぎ枝はマージしないでください。

|実装差分|点検結果|強さの比較表|絵の受け渡し|
|---|---|---|---|
|[03-forest.patch](bq-forest-20261219-codex/03-forest.patch)|[第40→41話と第41〜50話](bq-forest-20261219-codex/audit.md)|[第4章→第5章と修行](bq-forest-20261219-codex/balance.md)|[仮絵と修行の一覧](bq-forest-20261219-codex/art.md)|

## 取り込みと点検

- 検査の基点は [main 4a33b81](https://github.com/aknkakykhk-maker/monhero/commit/4a33b81d4e76b93da4f2fda2da7f4e13fd497a87) の編集元に、[前回の差分](bq-island-belcanto-20261219-codex.md)の 01-island、02-belcanto を順に適用した状態です。[main a08fb6f](https://github.com/aknkakykhk-maker/monhero/commit/a08fb6ffa0dc707138b48a4b5de7b57de36b758b) でも対象6ファイルの元の内容は同じでした。元から①②③の順で `git apply --check` と `git apply` を行い、点検した6ファイルと一致しました。第3・4章が取り込み済みなら必要なのは③だけです。
- 今回の変更は monster-hero 内の `data/assistants.js`、`src/parts/39-beat-quest-battle.jsx`、`70-bootstrap.jsx`、`80-screen-rhythm-quest.jsx` と、検査の `tools/mode/beat-quest-train-check.js` です。引き継ぎ用の差分に生成物は含めていません。
- [台本第2稿](https://github.com/aknkakykhk-maker/monhero/blob/4a33b81d4e76b93da4f2fda2da7f4e13fd497a87/docs/progress/beat-quest-astra-2026-12-12/received/ch5-script-draft_v2.md)の本文224行、地図の一言10本、山場の敵名を照合。第49話は[父の回想表](https://github.com/aknkakykhk-maker/monhero/blob/4a33b81d4e76b93da4f2fda2da7f4e13fd497a87/docs/progress/beat-quest-story-2026-12-11/father-memories/README.md)のとおり、本物の風が窓を押した直後に2行を加えました。[父の設定](https://github.com/aknkakykhk-maker/monhero/blob/4a33b81d4e76b93da4f2fda2da7f4e13fd497a87/docs/progress/beat-quest-story-2026-12-11/mu-father-plan.md)に沿い、正体は明かしません。風音は既存の第0章の合図を使い、本編でのみ鳴る設定です。歌声・謎の声・笑い声の音源は追加していません。第1〜40話の台詞は変更なしです。
- `git diff --check`、助手データの構文、公開の印、序章、既読スキップ、保存、成長、経験値、防具の装備ランク、修行、日付境界、ターン制戦闘の検査に合格しました。戦闘背景は第18話・第28話の移動を含めて照合し、修行・今週のボスに混ざらないことも確認しました。敵味方の技から第5章の譜面944件を生成し、曲とノーツを確認しました。
- `BEAT_QUEST_RELEASE=false`、`BEAT_QUEST_TRIAL_LAST_CHAPTER=1` を維持。[通常体験版の第10話後](bq-forest-20261219-codex/control-390.jpg)。保存キー、ランキング、点の送信、週ボスに変更はありません。main への反映・配信は行っていません。

## 難度と残件

- 本体の山場の強さを維持しました。Lv15・装備ランクⅤで隊を固定すると、模擬成績80%で山場の平均手数は第4章11.2手から第5章12.9手へ増加。標準の育成では11.9手から11.6手に短縮し、毎話一律には上がりません。通常の装備ランクはⅤ〜Ⅶ。既存のまれな上振れも残しています。
- **第45話「うしろのこだま」** は装備で差が出ます。Lv15・模擬成績60%で装備ランクⅤなら60戦中1勝、Ⅵなら53勝。手前で開く「木立の縁」の低いLvが装備集めの候補です。自然に拾った装備だけでの進み方は実機でも確認をお願いします。
- 縦320の章タブと横844の題札を調整し、再走を完了しました。縦320では[技の表示](bq-forest-20261219-codex/ep50-scene-320.jpg)で長い名前が省略される場合があります。専用絵の制作、実機での打鍵・音・復帰、全台詞の目視、正式な配信用ビルドは未確認です。

## 画面写真

|場面|縦390×844|縦320×568|横844×390|
|---|---|---|---|
|森の地図|[390](bq-forest-20261219-codex/ep41-map-390.jpg)|[320](bq-forest-20261219-codex/ep41-map-320.jpg)|[844](bq-forest-20261219-codex/ep41-map-844.jpg)|
|第41話の題札|[390](bq-forest-20261219-codex/ep41-title-390.jpg)|[320](bq-forest-20261219-codex/ep41-title-320.jpg)|[844](bq-forest-20261219-codex/ep41-title-844.jpg)|
|修行・木立の縁|[390](bq-forest-20261219-codex/train-0-390.jpg)|[320](bq-forest-20261219-codex/train-0-320.jpg)|[844](bq-forest-20261219-codex/train-0-844.jpg)|
|第49話の窓辺|[390](bq-forest-20261219-codex/ep49-memory-1-390.jpg)|[320](bq-forest-20261219-codex/ep49-memory-1-320.jpg)|[844](bq-forest-20261219-codex/ep49-memory-1-844.jpg)|
|幼いみゅあ|[390](bq-forest-20261219-codex/ep49-memory-2-390.jpg)|[320](bq-forest-20261219-codex/ep49-memory-2-320.jpg)|[844](bq-forest-20261219-codex/ep49-memory-2-844.jpg)|
|第50話のキュービ戦|[390](bq-forest-20261219-codex/ep50-battle-390.jpg)|[320](bq-forest-20261219-codex/ep50-battle-320.jpg)|[844](bq-forest-20261219-codex/ep50-battle-844.jpg)|
|第50話の技|[390](bq-forest-20261219-codex/ep50-scene-390.jpg)|[320](bq-forest-20261219-codex/ep50-scene-320.jpg)|[844](bq-forest-20261219-codex/ep50-scene-844.jpg)|
|第50話の結果|[390](bq-forest-20261219-codex/ep50-result-390.jpg)|[320](bq-forest-20261219-codex/ep50-result-320.jpg)|[844](bq-forest-20261219-codex/ep50-result-844.jpg)|

[第44話の敗北](bq-forest-20261219-codex/ep44-loss-320.jpg)・[回想から庭に戻ったみゅあ](bq-forest-20261219-codex/ep49-return-390.jpg)・[葉ずれの歌](bq-forest-20261219-codex/ep50-ending-1-390.jpg)・[第6章の予告](bq-forest-20261219-codex/ep50-ending-16-390.jpg)
