# 特別編『光の輪に花が咲くまで』の音と表情(2026-12-20)

社長「まず優先はクリスマス特別編の音響関連」「事件簿をみならって」。コーデックスの試作2件を今の main に当てた(当てただけ・中身は変えていない)。
物語・戦闘・保存・ランキングは変えていない。**音は社長に聞いてもらってから入れる**(この PR はマージしない)。

## 聞き比べ(A = 今の公開版・B = 提案・場面ごと15秒・20組)

コーデックスが作った物: [xmas-special-sound-20261220-0154-codex1/listen.md](https://github.com/aknkakykhk-maker/monhero/tree/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/xmas-special-sound-20261220-0154-codex1/listen.md)
(フォルダーごと手元に置いて `index.html` を開くと、同じ秒から A と B を切り替えられる)

- A(今)はこの PR の前の main と同じ鳴り方(曲の指定の無い所はずっと Dear Santa)
- B は、段落ごとに曲・無音・余韻を決め、歌の入った曲を外し、効果音(泡・ノック・歓声・足音など)を足した物。表紙と目次は無音

**社長に確かめてほしいこと**: B は事件簿の曲「Snowfall」(`nv_snowfall`)を第1・4・5・7・12話・エピローグの10か所で使っている。
台帳 r1208-002 は「事件簿の4曲は事件簿の中だけで流す」。特別編で使ってよいか、聞いたうえで決めてほしい(仕組みの上では鳴る)。

## 表情(左 = 今・右 = 提案)

コーデックスが撮った物(30場面・40組・縦390/縦320/横844): [xmas-special-expression-20261220-0211-codex1/photos.md](https://github.com/aknkakykhk-maker/monhero/tree/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/xmas-special-expression-20261220-0211-codex1/photos.md)

この PR のビルドで、同じ場面が試作どおりに出るかを撮り直して確かめた(エラー0・はみ出し0):

- `face-390x844.jpg` / `face-320x568.jpg` / `face-844x390.jpg`: 第4話209(目をぎゅっと閉じる)・第6話38(両手を上げる)・第8話264(起きているうさぎは苦しげな目)

## 確かめた音の呼び出し(この PR のビルド・縦390)

- 第4話209 → プロフィールテーマへ切り替え / 第6話38 → 強化テーマ / 第9話0 → 実験の泡の効果音 / 閉じる → 曲を止めてイベントページの曲へ戻る
