# 音を付ける時刻の表(EXスキル32個・ほかのボス13体)

社長 12/22「exの音が少ししょぼいね」。音はオンガクくんが作り直す(今ある音だけで。重さ・技ごとの個性・決まった感じ・質)。**映像は決まりのまま。**

- **直すのは `tools/battle/fx-boost/fx-sounds.js` だけ。** 技ごとに [時刻ms, 音の名前, 大きさ]。技ごとに1本にまとめた音でもよい(`[[0, '名前', 1]]`)
- 時刻は、カットインや映像が出た瞬間を 0 とした、本当の時刻(ミリ秒)
- 聞きながら見る動画: `45-ex-skills.mp4`(EX。1つ1.67秒おきに始まる)・`47-boss-specials.mp4`

## どの技にも共通の瞬間

| | EXスキル | ほかのボス |
| --- | --- | --- |
| 始まり | 0 帯が破れて開く(〜190) | 0 目もとの寄り |
| 出る | 70〜330 立ち絵が横から飛び出す | 420 全身へ切り替わる |
| 名前 | 330〜560 燃えて出る | 430〜640 燃えて出る |
| 終わり | 1330 帯が閉じる → 1440〜1590 光が使った子の札へ飛ぶ | 1430 ゆれ → **1520 画面が破れる** → 1670 当たり(当たりの音は別) |
| 長さ | 1600 | 1900 |

戦いの速さが ×2〜×4 の時は、映像も速くなる(×2 で 2倍、×4 は 2.5倍まで)。音は、表の時刻を同じ倍率で早めて鳴らす(音の高さは変えない)。

とばした時: ボスは 1450 へ飛ぶ。それまでの音は止め、1450 から後の音だけ鳴らす。

## EXスキル

| 技 | 見せ場の時刻 | いまの音(仮) |
| --- | --- | --- |
| モノリス「みんなをかばう」 | **420** 盾が1つ目をはじく<br>**640** 2つ目をはじく<br>**860** 3つ目をはじく | 0 se-ms-cut-rise ×0.7<br>420 se-bt-guard ×1<br>640 se-bt-guard ×1<br>860 se-raid-gong ×0.7<br>1440 se-bt-magic-cast ×0.5 |
| モッチー「ガッツ全開っちー」 | **380** 1段大きくなる<br>**600** 2段<br>**820** 3段・いちばん強い | 0 se-ms-cut-rise ×0.7<br>380 se-ms-kiki-hit ×0.8<br>600 se-ms-kiki-hit ×0.9<br>820 se-ms-big-boom ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| ミタラシ「ドラゴンだっちー」 | **400** 炎が体を包む<br>**640** 火の尾がひと回り<br>**900** 炎が噴き上がり大きくなる | 0 se-ms-cut-rise ×0.7<br>400 se-bt-fire-cast ×0.9<br>640 se-ms-fire ×0.8<br>900 se-bt-fire-big ×1<br>1440 se-bt-magic-cast ×0.5 |
| エイキ「緋桜瞬歩」 | **380** 右へ瞬間移動・斬撃<br>**560** 左へ瞬間移動・斬撃<br>**1180** 最後の斬り抜け・帯が斬れる | 0 se-ms-cut-rise ×0.7<br>370 se-bt-swing ×0.9<br>550 se-bt-blade-1 ×1<br>1180 se-ms-slash-l ×1<br>1440 se-bt-magic-cast ×0.5 |
| ザン「血踊」 | **360** 連続の斬撃が始まる<br>**640** 4つ目の斬撃<br>**1000** 最後の一撃<br>(斬撃 330・430・530・640・750・1000) | 0 se-ms-cut-rise ×0.7<br>320 se-ms-slash-s ×0.8<br>430 se-bt-blade-1 ×0.8<br>530 se-ms-slash-s ×0.8<br>640 se-bt-blade-3 ×0.9<br>750 se-ms-slash-s ×0.8<br>1000 se-ms-slash-l ×1<br>1440 se-bt-magic-cast ×0.5 |
| フロリエル「花結びの輪舞」 | **420** 花の輪が開く<br>**700** 回る<br>**960** 満開 | 0 se-ms-cut-rise ×0.7<br>420 se-ms-magic-s ×0.8<br>700 se-bt-plant-hit ×0.7<br>960 se-ms-magic-l ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| アーク「抗えぬ宿命を追え」 | **360** 光の柱1<br>**620** 光の柱2<br>**900** 光の柱3・中央 | 0 se-ms-cut-rise ×0.7<br>360 se-raid-bell ×0.6<br>620 se-bt-holy-hit ×0.8<br>900 se-bt-holy-hit ×1<br>1440 se-bt-magic-cast ×0.5 |
| イブリース「堕天の烙印」 | **420** 烙印が燃え始める<br>**700** 黒い羽<br>**960** 焼きついて炎の輪が広がる | 0 se-ms-cut-rise ×0.7<br>420 se-bt-fire-cast ×0.8<br>700 se-ms-dark ×0.8<br>960 se-bt-fire-hit ×1<br>1440 se-bt-magic-cast ×0.5 |
| ピクシー「お気に入りの魔法」 | **400** 魔法陣が開く<br>**640** 輪が広がる<br>**900** 大きな輪 | 0 se-ms-cut-rise ×0.7<br>400 se-ms-magic-s ×0.8<br>640 se-ms-magic-l ×0.8<br>900 se-bt-magic-hit ×0.9<br>1440 se-bt-magic-cast ×0.5 |
| ミーア「オン・ステージ！」 | **380** ライトがつく<br>**660** 輪が広がる<br>**940** 大きな輪 | 0 se-ms-cut-rise ×0.7<br>380 se-ms-cheer ×0.9<br>660 se-flower-story-cheer-claps ×0.7<br>940 se-ms-fanfare ×0.6<br>1440 se-bt-magic-cast ×0.5 |
| スネグーラチカ「クリスマスプレゼント」 | **420** はねる・贈り物が降る<br>**660** 箱の光<br>**900** 光があふれる | 0 se-ms-cut-rise ×0.7<br>380 se-bt-card-pick ×0.9<br>640 se-bt-card-pick ×0.9<br>900 se-ms-fanfare ×0.6<br>1440 se-bt-magic-cast ×0.5 |
| ウンディーネ「生命の泉」 | **400** 泡がのぼる<br>**660** 水面の輪<br>**940** 大きな輪 | 0 se-ms-cut-rise ×0.7<br>400 se-bt-water-hit ×0.8<br>660 se-ms-water ×0.9<br>940 se-bt-holy-hit ×0.6<br>1440 se-bt-magic-cast ×0.5 |
| ヤオビクニ「悠久の刻」 | **680** 時が止まる<br>**1030** 動き出す(針は逆回り) | 0 se-ms-cut-rise ×0.7<br>200 se-xmas-clock-tick ×1<br>420 se-xmas-clock-tock ×1<br>670 se-xmas-clock-strike ×0.9<br>1040 se-ms-magic-s ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| パンドラ「パンドラの箱」 | **420** 翼が開き始める<br>**700** 翼が開ききる<br>**960** 大きな輪 | 0 se-ms-cut-rise ×0.7<br>420 se-bt-holy-hit ×0.8<br>700 se-ms-dark ×0.8<br>960 se-ms-magic-l ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| ライガー「雷狼影」 | **340** 雷1<br>**620** 雷2・影の狼が出る<br>**900** 雷3・いちばん大きい | 0 se-ms-cut-rise ×0.7<br>340 se-bt-elec-charge ×0.8<br>620 se-bt-thunder ×0.8<br>900 se-ms-thunder ×1<br>1440 se-bt-magic-cast ×0.5 |
| プラント「緑のめぐみ」 | **420** 葉が舞う<br>**700** 木もれ日と風の輪<br>**960** 満ちる | 0 se-ms-cut-rise ×0.7<br>420 se-bt-plant-hit ×0.8<br>700 se-xmas-gust ×0.7<br>960 se-bt-holy-hit ×0.6<br>1440 se-bt-magic-cast ×0.5 |
| オボロゲソウ「おぼろ返し」 | **420** 波紋1<br>**700** 波紋2<br>**1000** 波紋3 | 0 se-ms-cut-rise ×0.7<br>420 se-raid-bell ×0.7<br>700 se-ms-magic-l ×0.7<br>1000 se-bt-magic-hit ×0.7<br>1440 se-bt-magic-cast ×0.5 |
| スエゾー「サイコロックオン」 | **430** 照準が出る<br>**640** 照準が合う<br>**900** 縛りつける | 0 se-ms-cut-rise ×0.7<br>430 se-bt-magic-cast ×0.7<br>640 se-ms-magic-s ×0.8<br>900 se-bt-magic-hit ×1<br>1440 se-bt-magic-cast ×0.5 |
| ハム「ハムボクシング」 | **430** ジャブ<br>**640** ストレート<br>**900** 最後の一撃 | 0 se-ms-cut-rise ×0.7<br>430 se-bt-jab ×1<br>640 se-bt-punch ×1<br>900 se-ms-strike-l ×1<br>1440 se-bt-magic-cast ×0.5 |
| ゴーレム「捨て身」 | **140** はじめの炎<br>**600** 大きな炎・前へ出る | 0 se-ms-cut-rise ×0.7<br>150 se-bt-fire-cast ×0.7<br>600 se-bt-fire-big ×1<br>1440 se-bt-magic-cast ×0.5 |
| 剣士モッチー「ソード・コンバージョン」 | **300** 斬撃1<br>**430** 斬撃2<br>**1200** 最後の斬撃・帯ごと斬れる | 0 se-ms-cut-rise ×0.7<br>290 se-bt-blade-1 ×1<br>420 se-bt-blade-3 ×1<br>1200 se-bt-blade-2 ×1<br>1440 se-bt-magic-cast ×0.5 |
| ユグドラシル「世界樹の守り」 | **430** 守りの球が広がる<br>**700** 葉がのぼる<br>**960** 満ちる | 0 se-ms-cut-rise ×0.7<br>430 se-bt-plant-hit ×0.8<br>700 se-ms-magic-l ×0.8<br>960 se-bt-holy-hit ×0.7<br>1440 se-bt-magic-cast ×0.5 |
| メルホイップ「スイーツパラダイス」 | **380** はねる1<br>**620** はねる2<br>**860** はねる3 | 0 se-ms-cut-rise ×0.7<br>380 se-bt-card-pick ×0.9<br>620 se-bt-card-pick ×0.9<br>860 se-ms-kiki-hit ×0.7<br>1440 se-bt-magic-cast ×0.5 |
| ゴースト「オフリィアボイド」 | **430** 右へすり抜ける<br>**660** 左へすり抜ける<br>**900** 元へ戻る | 0 se-ms-cut-rise ×0.7<br>430 se-raid-whoosh ×0.8<br>660 se-raid-whoosh ×0.8<br>900 se-ms-dark ×0.7<br>1440 se-bt-magic-cast ×0.5 |
| キュービ「九尾幻灯」 | **340** 狐火が1つずつともり始める<br>**620** 3つ目あたり<br>**900** 5つそろって輪が広がる | 0 se-ms-cut-rise ×0.7<br>340 se-bt-fire-cast ×0.6<br>620 se-bt-fire-cast ×0.7<br>900 se-ms-fire ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| オリヒメ「星合の刻」 | **420** 2つの星が近づく<br>**860** 星が出会って光る | 0 se-ms-cut-rise ×0.7<br>420 se-xmas-love-shimmer ×0.9<br>860 se-bt-holy-hit ×0.9<br>1440 se-bt-magic-cast ×0.5 |
| オリヒメ(支え)「焦がれ待つ天ノ河」 | **420** 天の川と桜<br>**700** 惑わせる渦<br>**980** 余韻 | 0 se-ms-cut-rise ×0.7<br>420 se-xmas-love-shimmer ×0.9<br>700 se-ms-magic-l ×0.7<br>980 se-xmas-love-afterglow ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| スプーキー「トリックコンフューズ」 | **420** 渦が回る<br>**660** 輪が広がる<br>**900** 最後のひとゆれ | 0 se-ms-cut-rise ×0.7<br>420 se-ms-magic-s ×0.8<br>660 se-xmas-novel-laugh ×0.7<br>900 se-bt-magic-hit ×0.8<br>1440 se-bt-magic-cast ×0.5 |
| メロディー「おねがい♪メロディボックス」 | **400** はねる・クッキー<br>**640** ハートと音符<br>**900** 満ちる | 0 se-ms-cut-rise ×0.7<br>400 se-xmas-love-shimmer ×0.8<br>640 se-bt-card-pick ×0.9<br>900 se-ms-kiki-hit ×0.6<br>1440 se-bt-magic-cast ×0.5 |
| クロミー「悪夢全開！メロディ・キー」 | **420** 鍵が回って現れる<br>**700** 悪夢の炎<br>**1180** 帯が裂ける | 0 se-ms-cut-rise ×0.7<br>420 se-ms-dark ×0.9<br>700 se-raid-dark ×0.9<br>1180 se-ms-slash-l ×1<br>1440 se-bt-magic-cast ×0.5 |
| イルミネ「ジエンド」 | **400** 楔2本<br>**640** 楔2本<br>**880** 最後の楔2本・いちばん強い | 0 se-ms-cut-rise ×0.7<br>400 se-raid-slash ×0.8<br>640 se-raid-slash ×0.9<br>880 se-raid-dark ×1<br>1440 se-bt-magic-cast ×0.5 |
| ドリーミィ「ミルフィーシールド」 | **360** 雲が1枚重なる<br>**580** 重なる<br>**800** 重なって光る | 0 se-ms-cut-rise ×0.7<br>360 se-xmas-love-shimmer ×0.8<br>580 se-ms-magic-s ×0.7<br>800 se-bt-holy-hit ×0.8<br>1440 se-bt-magic-cast ×0.5 |

## ほかのボスの必殺技(社長「13体とも入れる」12/22)

| 技 | 見せ場の時刻 | いまの音(仮) |
| --- | --- | --- |
| カワズモー「大回転落とし」 | **470** 相手を持ち上げる<br>**750** ジャンプして回り始める<br>**1010** 回りながらいちばん高く(1520 で破れ、**1840** に地面へ落ちる。落ちる音は戦いの側。音は枝 `claude/ex-se-samples` の `0094d3c3`(= `051cb17f`)・社長「この音で入れる」) | 0 se-ms-cut-rise ×0.7<br>470 se-bt-swing ×0.9<br>690 se-bt-swing ×0.9<br>910 se-bt-swing ×0.8<br>1010 se-ms-strike-l ×1 |
| メタルナー「宙ポン拳」 | **480** 拳1<br>**690** 拳2<br>**950** 最後の拳 | 0 se-ms-cut-rise ×0.7<br>480 se-bt-jab ×1<br>690 se-bt-punch ×1<br>950 se-ms-strike-l ×1 |
| イナリ「にゃんぷうき」 | **480** 風が巻く<br>**750** 強まる<br>**1010** いちばん強い | 0 se-ms-cut-rise ×0.7<br>480 se-xmas-gust ×0.9<br>750 se-xmas-wind-gust-long ×0.7<br>1010 se-bt-plant-hit ×0.9 |
| コイノボリ「キングウェーブ」 | **480** 波が立ち上がる<br>**750** 背たけをこえる<br>**1030** 押し寄せる | 0 se-ms-cut-rise ×0.7<br>480 se-ms-water ×0.9<br>750 se-bt-water-hit ×0.9<br>1030 se-ms-water ×1 |
| デルピエロ「ブラッディクロス」 | **480** 斬撃1<br>**690** 斬撃2<br>**1010** 横の斬撃・十字が光る | 0 se-ms-cut-rise ×0.7<br>480 se-ms-slash-l ×1<br>690 se-bt-blade-3 ×1<br>1010 se-raid-slash ×1 |
| ドクドク「めいどのみやげ」 | **480** ハートがふくらむ<br>**750** どくんと脈打つ<br>**1010** はじけそうに大きく | 0 se-ms-cut-rise ×0.7<br>480 se-xmas-love-shimmer ×0.8<br>750 se-bt-magic-hit ×0.8<br>1010 se-raid-dark ×0.8 |
| ラミア「帝釈崩天」 | **390** 雷1<br>**670** 雷2<br>**950** 雷3・いちばん大きい | 0 se-ms-cut-rise ×0.7<br>390 se-bt-elec-charge ×0.8<br>670 se-bt-thunder ×0.8<br>950 se-ms-thunder ×1 |
| ニャルラトホテプ「無貌の讃歌」 | **480** 魔法陣が開く<br>**750** 讃歌の波<br>**1010** 強まる | 0 se-ms-cut-rise ×0.7<br>480 se-raid-bell ×0.8<br>750 se-ms-dark ×0.8<br>1010 se-bt-magic-hit ×0.9 |
| スプラッター「エクスキューション」 | **480** 斧をためる<br>**910** 斧をふり下ろす<br>**950** 血しぶき | 0 se-ms-cut-rise ×0.7<br>480 se-raid-charge ×0.8<br>910 se-raid-slash ×1<br>920 se-ms-big-boom ×0.7 |
| ジャック「めいどのトリート」 | **470** 渦が回る<br>**710** 輪が広がる<br>**950** 最後のひとゆれ | 0 se-ms-cut-rise ×0.7<br>470 se-ms-magic-s ×0.8<br>710 se-xmas-novel-laugh ×0.7<br>950 se-bt-magic-hit ×0.8 |
| ぱんぷきん「めいどのトリート」 | **480** 小さくはねる<br>**730** 着地して大きくはねる<br>**1030** 着地・中の火が燃え上がる | 0 se-ms-cut-rise ×0.7<br>480 se-bt-swing ×0.8<br>730 se-bt-jab ×0.9<br>1030 se-ms-strike-l ×1・se-bt-fire-big ×0.9 |
| 覚醒サンタ「瞬黒撃」 | **410** 連続の斬撃が始まる<br>**690** 4つ目の斬撃<br>**1050** 最後の一撃<br>(斬撃 380・480・580・690・800・1050) | 0 se-ms-cut-rise ×0.7<br>370 se-ms-slash-s ×0.8<br>480 se-bt-blade-1 ×0.8<br>580 se-ms-slash-s ×0.8<br>690 se-bt-blade-3 ×0.9<br>800 se-ms-slash-s ×0.8<br>1050 se-ms-slash-l ×1 |
| ムー「ルインクロス」 | **470** 息を吸い込み始める<br>**770** 口もとに黒い力がたまりきる<br>**950** 黒いブレスを吐く(1520 まで吐き続け、戦いの画面でもつづく) | se-boss-moo(枝 `claude/ex-se-samples` の `9c82449f`・社長「この音で入れる」) |

## オンガクくんの音(EXスキル32個・12/22・決まり)

- 枝 `claude/ex-se-samples` の `7470bf11`(`tools/art-sources/ex-se/`)。1技1本 `se-ex-◯`、余韻まで 2.7〜3.0秒・1本 約65KB。映像に付けた動画: [`49-ex-skills-new-sound.mp4`](49-ex-skills-new-sound.mp4)(70秒。1つ 2.2秒おき)
- 見せ場の時刻と、音の立ち上がりの差は 0.03秒前後。強い見せ場でずれている物は無い
- 社長「この音で入れる」(12/22)。`fx-sounds.js` の EX を入れ替え済み。**本体の公開の PR まで、音のファイルを main に入れない**
- 映像が終わっても音は止めず、鳴らし切る。次の EX を使った時は、前の音を 0.2秒で小さくする。`Audio_.se.special()` と、EX を押した時の `Audio_.se.card()` は鳴らさない。音は使う子のぶんだけ先に読む

## オンガクくんの音(ほかのボス13体・12/22・社長「音はいい」。ムーだけ技の中身が変わるので作り直し)

- 枝 `claude/ex-se-samples` の `9628c31a`。×1 は `se-boss-◯`(3.0秒)、×2 以上は山場の一撃だけの `se-boss-◯-s`(1.46秒)。映像に付けた動画: [`51-boss-fine.mp4`](51-boss-fine.mp4)(50秒・×1)
- 引き方: `FXSounds.boss(敵, FXExCut.rate(戦いの速さ))` = [本当の時刻ms, ファイル, 大きさ]。×2 以上なら短い音に替わる
- とばした時(×1): 同じ音を 1450ms から鳴らす(頭に 0.01秒の立ち上げ)
- 時刻: いちばん強い見せ場と、破れる所(1520)の差は、13体とも 0.03秒以内
- **当たりの音との重なり**: 斬る音で当たる6体(イナリ・コイノボリ・デルピエロ・スプラッター・覚醒サンタ・ムー)は、音の余韻が当たりの音より 4〜22dB 大きく、埋もれる。余韻を下げるようオンガクくんへ頼んだ

- 12/22 夕方: 余韻を下げた版(`637bc8bf`)で測り直し、5体とも当たりの音の方が 4〜12dB 大きい(×1・×2・×2.5)。ムーは黒いブレスに変わったので作り直し中

## ふだんの技の音(51本)と、技の型の対応

- 音は枝 `claude/ex-se-samples` の `se-bt2-◯`(社長「この音で入れる」12/22)。**どの型にどの音かは `tools/battle/fx-boost/fx-sounds-bt.js` の表 `R`**。味方・敵・ビークエの全部の技で引けて、無い音・壊れた時刻は 0(`node bt-sound-check.js <音のある所>`)
- 引き方: `FXBt.list(act, { rk, el, unique, crit, res })` = [始まりからの ms, ファイル, 大きさ]。`act` は技の組み立て(`I`・`hits`・`se`)
- 鳴らし方の決まり: 体の音(`p-`)は当たるたび、飛ばす・投げる・歌う技は出す時に1回。属性の音は、ふつうの技が最初の当たりで `h-`、必殺技が始めに `c-`(溜め)・最後の当たりで `b-`。90ms より細かい連打は間引く。守る・反射は `guard`、よけた時は当たりの音なし、吸収は `heal`、会心は `crit` を足す
- これを使う時は、組み立てが持っている古い音(`act.se`)は鳴らさない
- まだ使う所が無い音: `debuff`(弱らせる効果)・`enemy`(敵のふつうの攻撃)。技の型ではなく、効果が付いた時・敵の番の始まりに、本体の側で鳴らす物と見ている
- **耳では確かめていない**(時刻と有無だけ)。型ごとの組み合わせは、社長はまだ聞いていない
