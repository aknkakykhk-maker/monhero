# クリスマス特別編「光の輪に花が咲くまで」　研究所と効果音

## 研究所

すべて 1254×1254 の不透明な PNG 原画。特別編の挿絵 [実験室](https://github.com/aknkakykhk-maker/monhero/blob/f528b4ae5f2921ca7243977a1332f265b4f1adce/monster-hero/images/xmas-special-2026/g13.webp)と[モンスターたちの部屋](https://github.com/aknkakykhk-maker/monhero/blob/f528b4ae5f2921ca7243977a1332f265b4f1adce/monster-hero/images/xmas-special-2026/memory1.webp)、本編の[雪山](https://github.com/aknkakykhk-maker/monhero/blob/355fa67b249f6b604bc9a70b95080e558d01a7d1/monster-hero/images/story-bg/xmas_snowfield_cliff.jpg)を手本に、人物のいない背景を画像生成で制作。

[台本](https://github.com/aknkakykhk-maker/monhero/blob/f528b4ae5f2921ca7243977a1332f265b4f1adce/monster-hero/data/xmas-special-2026.json)で書斎を代用していた場面に絞った対応。挿絵、屋外、廊下、意識の中はそのまま。縦横比を保って枠を満たすとき、下記の位置を使うと縦でも横でも主な物が残る。

|原画|場面|表示位置（横・縦）|
|---|---|---|
|[lab-night.png](lab-night.png)|第9話冒頭の実験室。夜の窓と泡立つフラスコ|50% 51%|
|[lab-entry.png](lab-entry.png)|第9話の入口。扉の下から雪に漏れる光|50% 69%|
|[lab-treatment.png](lab-treatment.png)|処置室。色のついた液体の管と冷たい台|56.6% 43%|
|[lab-playroom.png](lab-playroom.png)|モンスターたちの部屋と第12話のボール遊びの記憶。敷物と青いボール|54% 68%|
|[lab-day.png](lab-day.png)|回想とエピソードゼロの実験室。朝の窓と実験台|50% 51%|

第12話のボール遊びでは、うさぎと文章を重ねても青いボールが左に見える位置に合わせた。本体の背景は原画と同じ寸法の可逆 WebP。

## 効果音

台本の段落は各編の先頭を 0 として数える。音源はすべて 48 kHz、24 ビット、ステレオ PCM の WAV。収録済みの音を編集し、新しく作った音を重ねた。楽曲の抜粋や台詞の収録は含まない。

|編・段落|台本の指定|素材|秒|
|---|---|---|---:|
|第2話 321|シャッター音|[se-shutter.wav](se-shutter.wav)|0.58|
|第5話 91|軽快なクリスマスのメロディ|[se-toy-santa.wav](se-toy-santa.wav)|3.18|
|第6話 419|マイクの音|[se-mic-check.wav](se-mic-check.wav)|0.88|
|第7話 19|拍手と歓声|[se-cheer-claps.wav](se-cheer-claps.wav)|2.87|
|第7話 60|笑い声と拍手|[se-laugh-claps.wav](se-laugh-claps.wav)|2.54|
|第7話 156|拍手|[se-applause.wav](se-applause.wav)|2.12|
|第9話 240|爆発音|[se-lab-blast.wav](se-lab-blast.wav)|2.36|

本体では [効果音の素材庫](../../../../docs/progress/SE_LIBRARY.md) の基準に合わせ、44.1 kHz ステレオ 192 kbps の MP3 を使用。音量は一律の倍率で調整し、目標は −18 LUFS、真のピークは −1 dBTP 以下。ファイル名は原音の `se-` を `se-flower-story-` に置き換えた。

### 音の出典

- シャッターは owlishmedia の [202 More Sound Effects](https://opengameart.org/content/202-more-sound-effects) から Camera_01.wav と Camera_02.wav の音を重ねた。
- サンタ人形とマイクのスイッチ、爆発とガラス片は rubberduck の [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) から switch_01.ogg、switch_02.ogg、explosion.ogg、glass_01.ogg、glass_03.ogg を使った。上の2組の出典と許諾は[本編の素材庫の記録](../../se-library/opengameart/index.json)にある。
- 拍手は Sclolex の [small_applause.wav](https://freesound.org/people/Sclolex/sounds/261617/) の別々の区間を使い、歓声には jayfrosting の [Woo 3.wav](https://freesound.org/people/jayfrosting/sounds/333420/)、笑い声には mrmunk の [Small Group Laughter](https://freesound.org/people/mrmunk/sounds/337795/) を合わせた。3本とも公開の高音質試聴音源を使用。
- 上記の録音はいずれも [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 表示を確認。人形の短い旋律と鈴、マイクの響き、爆発の低音と残響は今回のために新しく作った。
