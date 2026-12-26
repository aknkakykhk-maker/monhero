# d20　光が濃くする影
パンドラ × イルミネ｜ひとこと「どっちの影にも、寄りそって」

1. 光の回廊で、天使のパンドラが手の明かりをかざす。デュラハンの足もとから濃い影が長く伸びる。
2. 悪魔のパンドラがその影を踏み、敵の動きを止める。影をくぐったイルミネが、背後から姿を現す。
3. イルミネが影の力で二度斬り、紫と金の火花が敵の盾ではじける。二人の技には、影の追い打ちが続く。

[決めの絵：長い影を踏み、影から二度斬る](key.png)

決まった効き目は変更しない：威力35の2連撃、2体の技に追い打ち2回（0.5・3ラウンド）。絵の背景は既存の main の monster-hero/images/story-bg/bq_castle_hall.jpg。人物は公式 pandora-angel.PNG、pandora-devil.PNG、illumine.png、敵は durahan.png の画素を使用。白い縁取り・新しい武器・補助文字なし。横844×390の静止見本。前のd20の枝は話と影の演出だけを参照し、コードは取り込んでいない。

## 分身の原画の出典（窓口20:20の質問への回答）

白と紫は、公式の既存別全身絵 [pandora-angel.PNG](https://github.com/aknkakykhk-maker/monhero/blob/fb4c79c417475985eea11f9fc7b40a4b91e35745/monster-hero/images/monsters/pandora-angel.PNG)（512×768、blob `e5cb1812d93cb09772bc47b4330f9a15d3dad4fb`）と [pandora-devil.PNG](https://github.com/aknkakykhk-maker/monhero/blob/fb4c79c417475985eea11f9fc7b40a4b91e35745/monster-hero/images/monsters/pandora-devil.PNG)（512×768、blob `fd3315ee67c59f05e999ff314a98e72d4c595ce1`）そのもの。通常半身の片側を反転して複製した物ではない。元絵の天使は画面右の白翼・輪、悪魔は画面左の紫翼・角。正本の服・手足・顔を保つ。左右反転、新規補描き、新規分身原画、染色マスク使用はなし。透明余白を取り、縦横同率で縮尺、全身位置と回転だけを変えて舞台に配置した。技の外側の光は独立レイヤー。既存 `monster-hero/data/images/images-ally.js` のPANDORA_ANGEL_IMG / PANDORA_DEVIL_IMG、`24-battle-fx-boost-daisuki.jsx` でも同じ素材を参照。親が実画像とこの決め絵を見比べ、別担当2人が原画・作成記録を照合した。
