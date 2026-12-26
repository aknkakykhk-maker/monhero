# d21　深淵にて語らう二つの罪
パンドラ × イブリース｜ひとこと：深淵もまた、耳をすます

1. イブリースはパンドラの光と闇の争いに耳を傾ける。天使と悪魔に一度だけ分かれたパンドラは、それぞれ黒い翼の左右に立つ。ふたりの力をあえて少し払う。
2. 二つの声がひとつに重なる。イブリースが黒い翼を大きく開くと、敵の左右へ金の光柱と紫の闇柱が同時に落ちる。
3. 柱が消えたあと、光は攻撃ではなく味方へ戻って全員をやさしく包む。パンドラはいつもの半々の一体に戻り、イブリースの横へ立つ。

![左右に立った正本の光・闇のパンドラとイブリース。落下した二つの柱が敵を打ち、床へ回復光が戻る。](key.png)

- 背景: main の `monster-hero/images/story-bg/bq_castle_cellar.webp` の明暗を深淵風に。パンドラの分身には公式の `pandora-angel.PNG` と `pandora-devil.PNG`、イブリースは通常型。第三・第四の分身は作らない。
- 効果: 2体のライフ10%を払う、大きな一撃、味方全員のライフ20%回復。変えない。
- 元背景に描かれていた床の音符4つは、この技に無関係なので決め絵の画面用だけ同じ床の石目で覆った。背景の原画には変更なし。二人の声の光は口もと横へ出し、顔・角・輪は覆わない。

## 分身の原画の出典（窓口20:20の質問への回答）

白と紫は、公式の既存別全身絵 [pandora-angel.PNG](https://github.com/aknkakykhk-maker/monhero/blob/fb4c79c417475985eea11f9fc7b40a4b91e35745/monster-hero/images/monsters/pandora-angel.PNG)（512×768、blob `e5cb1812d93cb09772bc47b4330f9a15d3dad4fb`）と [pandora-devil.PNG](https://github.com/aknkakykhk-maker/monhero/blob/fb4c79c417475985eea11f9fc7b40a4b91e35745/monster-hero/images/monsters/pandora-devil.PNG)（512×768、blob `fd3315ee67c59f05e999ff314a98e72d4c595ce1`）そのもの。通常半身の片側を反転して複製した物ではない。元絵の天使は画面右の白翼・輪、悪魔は画面左の紫翼・角。正本の服・手足・顔を保つ。左右反転、新規補描き、新規分身原画、染色マスク使用はなし。透明余白を取り、縦横同率で縮尺、全身位置と回転だけを変えて舞台に配置した。技の外側の光は独立レイヤー。既存 `monster-hero/data/images/images-ally.js` のPANDORA_ANGEL_IMG / PANDORA_DEVIL_IMG、`24-battle-fx-boost-daisuki.jsx` でも同じ素材を参照。親が実画像とこの決め絵を見比べ、別担当2人が原画・作成記録を照合した。
