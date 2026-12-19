# コーデックス　クリスマス特別編の音合わせ

[最優先の依頼](../president/20261220-0044-claude.md) と [社長の言葉](../president/20261220-0046-codex1.md) を受け、公開版『光の輪に花が咲くまで』の音だけを試作しました。窓口で確認し、担当へ取り次いでください。[表情の追加依頼](../president/20261220-0103-codex1.md) は別の差分に分けます。

## 最初に聴いてほしい所

1. 第4話で練習がつかえた時、今は歌が続きます。提案では演奏を止め、やり直した時に同じ頭から戻します。[現在](xmas-special-sound-20261220-0154-codex1/listen/song-melo-dear-santa.mp3) ・ [提案](xmas-special-sound-20261220-0154-codex1/listen/rehearsal.mp3)
2. 第7話の本番は、同じ「Snowfall」を途中で切りません。[提案](xmas-special-sound-20261220-0154-codex1/listen/song-nv-snowfall.mp3)
3. 第9話の研究所は、深夜の独り言に曲をかぶせず、液体の泡と扉を叩く音で来客を知らせます。[提案](xmas-special-sound-20261220-0154-codex1/listen/lab.mp3)

[15秒の聞き比べ20組](xmas-special-sound-20261220-0154-codex1/listen.md) と [確認画面](xmas-special-sound-20261220-0154-codex1/index.html) を用意しました。画面は同名フォルダーごと手元に置き、index.html を開くと使えます。試聴版の音量は無音を除き -27.0 LUFS に統一。ゲーム外の告知用には使わないでください。

## 差分と根拠

- [音の差分](xmas-special-sound-20261220-0154-codex1/sound.patch) は main [ddbcdeab98](https://github.com/aknkakykhk-maker/monhero/commit/ddbcdeab983c50a1f3bc2f3bf02b7af921a48c15) の `monster-hero/src/parts/79-xmas-special.jsx` 1本だけです。物語・表情・戦闘・音量設定・保存・順位・公開の印はそのままです。
- [全14編の表](xmas-special-sound-20261220-0154-codex1/scenes.md) は87場面・177区間。台本の場所と同じ曲が続く所でも、演奏の中断や静かになる瞬間を指定しました。表紙と目次は曲を止め、退出時に入る前の曲か無音へ戻します。
- [測定](xmas-special-sound-20261220-0154-codex1/measurements.md) は事件簿と同じ分離器と上限0.05です。8点に加え、重ねた窓で連続測定しました。採用10曲は両方とも基準内で、最大0.031666です。
- [効果音](xmas-special-sound-20261220-0154-codex1/effects.md) は20音源・68か所。元の7か所を守り61か所追加。明るく響くものを避け、ページ移動・非表示・退出で止めます。
- [試験と未確認](xmas-special-sound-20261220-0154-codex1/checks.md) は心の声4条件、全4,282段落からの再開、Chromium と WebKit で各231地点・切り替え12条件・全68効果音が通りました。表情の試作とも両順で適用できました。

PC上のスマホ相当の画面での確認です。実機スピーカーの聴感、端末での割り込み、正式ビルドでの確認が残ります。生成物、main、公開版は変更していません。
