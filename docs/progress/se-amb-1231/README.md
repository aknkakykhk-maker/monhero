# 番号21　効果音と環境音

[通しで聞く](kikikurabe.mp4) ／ [効果音 46 本](kikikurabe-se.mp4) ／ [環境音 15 本・各8秒](kikikurabe-amb.mp4)

MP3 は合計 9,785,953 バイト。すべて 44.1 kHz。試聴動画の効果音には表示のため前後に間を置き、環境音の抜粋だけ両端を 0.1 秒ずつフェードした。
**聞いて確かめていない。** 扉ごとの材質、スマホでの聞き分け、環境音のつなぎ目は実際の再生で確認してほしい。

依頼表は内訳を優先。ビートアタックは木・銅・銀・金・虹を分けて9本、作る・鍛えるは刻印まで8本。
大砲は装てんから発射まで連続、花火は上昇と開花を別々にした。
既存の命中音や操作音は追加していない。弓は張力の変化、鞭はしなり、数字は総ダメージの桁送りに合わせた専用音。

## 一覧

効果音はモノラル 160 kbps。基準の se-bq-h-cut-l と同じ条件で約 −16 LUFS を目標にし、真のピークの上限を優先。
環境音はステレオ 128 kbps。値は MP3 を復号して FFmpeg の ebur128 で測った。短い効果音も測れるよう測定時だけ末尾に 0.4 秒の無音を追加。
開始は振幅の絶対値が 0.003 を超えるまでの時間。秒数は復号後の標本数から検証した。

|場面|音源|秒|LUFS|dBTP|開始 ms|作り方|
|---|---|---:|---:|---:|---:|---|
|無限回廊・武器の重い扉|[se-x-maze-iron](../../../monster-hero/audio/se-x-maze-iron.mp3)|1.68|-16.0|-3.4|0.02|鉄の掛け金、減速する歯車、戸当たり|
|無限回廊・石と結晶の扉|[se-x-maze-crystal](../../../monster-hero/audio/se-x-maze-crystal.mp3)|1.89|-15.9|-8.2|0.05|低い摩擦、石粒と結晶の共鳴|
|無限回廊・木の葉の扉|[se-x-maze-leaves](../../../monster-hero/audio/se-x-maze-leaves.mp3)|1.16|-16.0|-3.8|0.02|枝の弾みと細かな葉擦れ|
|無限回廊・黒い門|[se-x-maze-black](../../../monster-hero/audio/se-x-maze-black.mp3)|2.16|-16.0|-6.4|0.07|下降するうなりと吸い込み、低い衝撃|
|無限回廊・木の店の扉|[se-x-maze-shop](../../../monster-hero/audio/se-x-maze-shop.mp3)|1.42|-16.0|-7.5|0.02|木の掛け金、蝶番のきしみと二重の鈴|
|無限回廊・階段を下りる|[se-x-maze-stairs](../../../monster-hero/audio/se-x-maze-stairs.mp3)|1.46|-16.0|-4.9|0.02|少しずつ遠くなる靴底と砂の擦れ|
|無限回廊・番人の門が開く|[se-x-maze-gate](../../../monster-hero/audio/se-x-maze-gate.mp3)|2.14|-16.0|-5.9|0.05|鎖の巻き上げと落とし格子の停止|
|無限回廊・番人が現れる|[se-x-maze-keeper](../../../monster-hero/audio/se-x-maze-keeper.mp3)|1.95|-16.0|-6.8|0.05|低い震えに金属の倍音と足踏みを重ねる|
|無限回廊・袋に入れて持ち帰る|[se-x-maze-bag](../../../monster-hero/audio/se-x-maze-bag.mp3)|0.91|-16.0|-4.9|0.18|布の揺れ、小物の落下、ひもを締める音|
|ビートアタック・大ボスの登場|[se-x-beat-boss](../../../monster-hero/audio/se-x-beat-boss.mp3)|2.31|-16.0|-6.5|0.07|二重の大太鼓、広がる金属板と空気の震え|
|ビートアタック・総ダメージの数字が回る|[se-x-beat-count](../../../monster-hero/audio/se-x-beat-count.mp3)|0.72|-15.9|-8.2|0.02|桁が繰り上がる高速の歯と細い電子音|
|ビートアタック・総ダメージの確定|[se-x-beat-stop](../../../monster-hero/audio/se-x-beat-stop.mp3)|0.48|-16.5|-3.4|0.00|桁が一斉に固定される二連の留め具と短い共鳴|
|ビートアタック・点の段・木|[se-x-beat-wood](../../../monster-hero/audio/se-x-beat-wood.mp3)|0.48|-18.0|-3.5|0.02|木の胴と短い板の振動|
|ビートアタック・点の段・銅|[se-x-beat-copper](../../../monster-hero/audio/se-x-beat-copper.mp3)|0.65|-16.3|-3.5|0.02|木の胴に銅の余韻を重ねる|
|ビートアタック・点の段・銀|[se-x-beat-silver](../../../monster-hero/audio/se-x-beat-silver.mp3)|0.88|-16.0|-5.7|0.02|硬い二重の響きと銀の粒|
|ビートアタック・点の段・金|[se-x-beat-gold](../../../monster-hero/audio/se-x-beat-gold.mp3)|1.19|-16.0|-7.3|0.02|低い支えと三層の金属の響き|
|ビートアタック・点の段・虹|[se-x-beat-rainbow](../../../monster-hero/audio/se-x-beat-rainbow.mp3)|1.63|-16.0|-8.0|0.02|五層の共鳴に散る光と長い残響|
|ビートアタック・宝箱が開く|[se-x-beat-chest](../../../monster-hero/audio/se-x-beat-chest.mp3)|1.48|-16.1|-3.5|0.00|錠の解除、ふたと中の宝のきらめき|
|作る・鍛える・つち・軽く打つ|[se-x-forge-light](../../../monster-hero/audio/se-x-forge-light.mp3)|0.57|-18.0|-3.3|0.00|小さな金床と短い高音|
|作る・鍛える・つち・打ち込む|[se-x-forge-medium](../../../monster-hero/audio/se-x-forge-medium.mp3)|0.71|-17.0|-3.3|0.05|中域の金属共鳴と跳ね返り|
|作る・鍛える・つち・重く打つ|[se-x-forge-heavy](../../../monster-hero/audio/se-x-forge-heavy.mp3)|0.93|-18.2|-3.4|0.00|低い台座の振動と厚い金属の響き|
|作る・鍛える・火に入れる|[se-x-forge-heat](../../../monster-hero/audio/se-x-forge-heat.mp3)|1.21|-16.0|-7.7|0.00|炉の膨らみと飛び散る火の粉|
|作る・鍛える・冷やす|[se-x-forge-quench](../../../monster-hero/audio/se-x-forge-quench.mp3)|1.41|-16.0|-7.7|0.93|水に沈む気泡と蒸気の減衰|
|作る・鍛える・できた・ふつう|[se-x-forge-done](../../../monster-hero/audio/se-x-forge-done.mp3)|0.88|-16.0|-6.8|0.02|金床の返りと澄んだ共鳴|
|作る・鍛える・できた・特別|[se-x-forge-special](../../../monster-hero/audio/se-x-forge-special.mp3)|1.74|-16.0|-7.7|0.00|金床、浮き上がる高調波と光の粒|
|作る・鍛える・刻印を彫る|[se-x-forge-engrave](../../../monster-hero/audio/se-x-forge-engrave.mp3)|0.97|-16.0|-7.6|0.00|三画の切削と刃先の振動|
|武器・大砲の装てんと発射|[se-x-weapon-cannon](../../../monster-hero/audio/se-x-weapon-cannon.mp3)|1.69|-16.0|-5.0|0.02|砲弾の転がり、閉鎖、爆圧と砲身の鳴り|
|武器・拳当ての連打|[se-x-weapon-combo](../../../monster-hero/audio/se-x-weapon-combo.mp3)|0.91|-16.0|-4.9|0.32|間隔を縮める革の風切りと拳当ての金具|
|武器・鏡の反射|[se-x-weapon-mirror](../../../monster-hero/audio/se-x-weapon-mirror.mp3)|0.98|-16.0|-7.9|0.25|上下に折り返す光とガラスの振動|
|武器・旗を振る|[se-x-weapon-flag](../../../monster-hero/audio/se-x-weapon-flag.mp3)|1.06|-16.0|-8.3|1.88|大きな布の返しと端のはためき|
|武器・鞭のしなり|[se-x-weapon-whip](../../../monster-hero/audio/se-x-weapon-whip.mp3)|0.69|-16.0|-5.1|1.47|革を引き戻す風と先端が返る瞬間の破裂|
|武器・扇を開く|[se-x-weapon-fan](../../../monster-hero/audio/se-x-weapon-fan.mp3)|0.47|-16.0|-5.9|0.02|扇骨の連続音と紙の張り|
|武器・弓を引く|[se-x-weapon-bow](../../../monster-hero/audio/se-x-weapon-bow.mp3)|1.12|-16.0|-6.9|0.05|弓幹のきしみと張力が増す弦の振動|
|武器・魔導書をめくる|[se-x-weapon-tome](../../../monster-hero/audio/se-x-weapon-tome.mp3)|0.94|-16.0|-4.8|0.02|厚い紙の擦れと魔力の余韻|
|モンサク・金魚すくいの水|[se-x-festival-scoop](../../../monster-hero/audio/se-x-festival-scoop.mp3)|0.79|-16.0|-5.4|0.20|浅い水のかき分けとすくい上げた滴|
|モンサク・紙がやぶれる|[se-x-festival-tear](../../../monster-hero/audio/se-x-festival-tear.mp3)|0.49|-16.0|-7.1|0.48|濡れた繊維が順に切れる短い雑音|
|モンサク・花火が上がる|[se-x-festival-launch](../../../monster-hero/audio/se-x-festival-launch.mp3)|1.34|-17.0|-3.3|0.00|筒の反動と上昇する笛、尾の火花|
|モンサク・花火が開く|[se-x-festival-burst](../../../monster-hero/audio/se-x-festival-burst.mp3)|1.77|-16.0|-6.1|0.02|空中の破裂と遅れて散る火の粉|
|モンサク・もちをつく|[se-x-festival-mochi](../../../monster-hero/audio/se-x-festival-mochi.mp3)|0.65|-18.0|-3.3|0.00|臼の共鳴と粘りが離れる音|
|モンサク・こまが回る|[se-x-festival-top](../../../monster-hero/audio/se-x-festival-top.mp3)|1.91|-16.0|-6.2|0.00|回転が落ちる軸と床の擦れ|
|モンサク・そりがすべる|[se-x-festival-sled](../../../monster-hero/audio/se-x-festival-sled.mp3)|1.5|-16.0|-7.3|1.20|雪面の粒とそりの振動|
|モンサク・雪玉が当たる|[se-x-festival-snowball](../../../monster-hero/audio/se-x-festival-snowball.mp3)|0.52|-16.6|-3.6|0.02|圧縮される雪と散る粉|
|モンサク・木のかざりを付ける|[se-x-festival-trim](../../../monster-hero/audio/se-x-festival-trim.mp3)|0.88|-16.0|-8.0|0.02|枝の揺れ、金具と小さな鈴|
|モンサク・技の巻物が開く|[se-x-festival-scroll](../../../monster-hero/audio/se-x-festival-scroll.mp3)|0.96|-16.0|-4.7|0.02|木の軸と広がる紙のひだ|
|モンサク・覚えた！|[se-x-festival-learn](../../../monster-hero/audio/se-x-festival-learn.mp3)|1.21|-16.0|-8.8|0.05|上向きの光と重なる高い共鳴|
|モンサク・棚に品を飾る|[se-x-festival-shelf](../../../monster-hero/audio/se-x-festival-shelf.mp3)|0.61|-16.8|-3.3|0.00|木の棚の共鳴、品の揺れと静止|
|環境音・昼の港|[amb-harbor](../../../monster-hero/audio/amb-harbor.mp3) [波形](amb-harbor.png)|36|-30.0|-14.9|—|うねり、泡、音高の曲線が異なるカモメと係留具|
|環境音・石の回廊|[amb-hall](../../../monster-hero/audio/amb-hall.mp3) [波形](amb-hall.png)|36|-30.0|-17.5|—|空洞の共鳴、石粒の散乱と壁の反射|
|環境音・夜の海と灯台|[amb-lighthouse](../../../monster-hero/audio/amb-lighthouse.mp3) [波形](amb-lighthouse.png)|36|-30.0|-15.7|—|長い波、霧笛の近接した倍音|
|環境音・海の底|[amb-abyss](../../../monster-hero/audio/amb-abyss.mp3) [波形](amb-abyss.png)|36|-30.0|-16.0|—|低い水圧音と浮上する泡の群れ|
|環境音・宝箱の島の波打ちぎわ|[amb-island](../../../monster-hero/audio/amb-island.mp3) [波形](amb-island.png)|36|-30.0|-16.7|—|砕ける短い波、細かい泡と砂粒|
|環境音・昼の森|[amb-forest](../../../monster-hero/audio/amb-forest.mp3) [波形](amb-forest.png)|36|-30.0|-17.6|—|樹冠を渡る風と、長さや高さの違う鳥のさえずり|
|環境音・夜の虫|[amb-insects](../../../monster-hero/audio/amb-insects.mp3) [波形](amb-insects.png)|36|-30.0|-17.3|—|三方向の羽音を違う間隔で振幅変調|
|環境音・小川|[amb-brook](../../../monster-hero/audio/amb-brook.mp3) [波形](amb-brook.png)|36|-30.0|-19.7|—|速い流れと小さな気泡の重なり|
|環境音・町の広場|[amb-square](../../../monster-hero/audio/amb-square.mp3) [波形](amb-square.png)|36|-30.0|-17.4|—|帯域雑音のざわめき、横切る足音と食器|
|環境音・夏祭りの夜|[amb-matsuri](../../../monster-hero/audio/amb-matsuri.mp3) [波形](amb-matsuri.png)|36|-30.0|-16.0|—|遠い太鼓の皮鳴りと雑音による人混み|
|環境音・雪の夜|[amb-snow](../../../monster-hero/audio/amb-snow.mp3) [波形](amb-snow.png)|36|-30.0|-18.0|—|高域を抑えた空気と枝から落ちる粉雪|
|環境音・地下の水路|[amb-canal](../../../monster-hero/audio/amb-canal.mp3) [波形](amb-canal.png)|36|-30.0|-17.5|—|水の流れと壁を往復する泡の反響|
|環境音・光る石の洞|[amb-cavern](../../../monster-hero/audio/amb-cavern.mp3) [波形](amb-cavern.png)|36|-30.0|-17.4|—|わずかにずれた鈴の振動と長い残響|
|環境音・大時計の間|[amb-clock](../../../monster-hero/audio/amb-clock.mp3) [波形](amb-clock.png)|36|-30.0|-15.5|—|間隔が伸びて止まりかける振り子と歯車|
|環境音・星空の底|[amb-stars](../../../monster-hero/audio/amb-stars.mp3) [波形](amb-stars.png)|36|-30.0|-18.1|—|左右で干渉する低い持続音と非整数倍音|

## 作り直し

[合成処理](../../../tools/art-sources/se-amb-1231/synth.py) と [書き出し・検査](../../../tools/art-sources/se-amb-1231/make.py) を使用。
外部音源、録音、声、曲は不使用。ファイル名ごとに乱数の種を固定し、正弦波と帯域を絞った雑音で作った。
Python 3、NumPy、SciPy、Pillow、FFmpeg（libmp3lame、libx264）、ffprobe、Noto Sans CJK Bold が必要。
リポジトリの直下で次を実行する。末尾に `--review` を付けると MP3 を変更せず検査と資料生成を行う。

```sh
python3 -B tools/art-sources/se-amb-1231/make.py
```

## 環境音のつなぎ目

背景の雑音は 1 秒分を等電力で交差させ、余韻は先頭へ折り返した。遅延と詰め物を除いて復号できるよう MP3 の長さ情報を保持。ID3 タグは除去済み。FFmpeg では Info ヘッダーの識別子 Lavf がストリーム情報に表示される場合がある。
再生側でも復号後の全区間を隙間なく繰り返す想定。中央の金色の線が境界。上が左、下が右。左右共通の倍率で表示。

![昼の港の末尾2秒と先頭2秒](amb-harbor.png)

![石の回廊の末尾2秒と先頭2秒](amb-hall.png)

![夜の海と灯台の末尾2秒と先頭2秒](amb-lighthouse.png)

![海の底の末尾2秒と先頭2秒](amb-abyss.png)

![宝箱の島の波打ちぎわの末尾2秒と先頭2秒](amb-island.png)

![昼の森の末尾2秒と先頭2秒](amb-forest.png)

![夜の虫の末尾2秒と先頭2秒](amb-insects.png)

![小川の末尾2秒と先頭2秒](amb-brook.png)

![町の広場の末尾2秒と先頭2秒](amb-square.png)

![夏祭りの夜の末尾2秒と先頭2秒](amb-matsuri.png)

![雪の夜の末尾2秒と先頭2秒](amb-snow.png)

![地下の水路の末尾2秒と先頭2秒](amb-canal.png)

![光る石の洞の末尾2秒と先頭2秒](amb-cavern.png)

![大時計の間の末尾2秒と先頭2秒](amb-clock.png)

![星空の底の末尾2秒と先頭2秒](amb-stars.png)
