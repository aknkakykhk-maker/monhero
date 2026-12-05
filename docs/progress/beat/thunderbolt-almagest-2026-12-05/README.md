# 新曲 Thunderbolt・Almagest(ボス曲)— r1205-001 テンポくん 2026-12-05

社長(02:30)「両方ボス曲」「白い方が上位ボス」。Thunderbolt(金の龍)・Almagest(白いロボ)。songId `thunderbolt`・`almagest`。
難易度は社長の選択「B」(Thunderbolt の HELL を軽くして格下のボスと分かる差に)。

## 音源・ジャケット・解析

| | Thunderbolt | Almagest |
| --- | --- | --- |
| 元 | `tools/art-sources/song-audio/thunderbolt/original.mp3`(44.1kHz・320kbps・2分3秒) | `…/almagest/original.mp3`(44.1kHz・320kbps・1分40秒) |
| 配る音源 | 頭に1秒の無音・元の音質のまま・-14.00 LUFS / -2.11 dBTP | 無音なし・元の音質のまま・-14.00 LUFS / -3.41 dBTP |
| テンポ | 188.00 BPM・4拍子(±15ms 79%。半分 51%・3/4 43%) | 178.03 BPM・4拍子(±15ms 62%。半分 49%・3/4 51%) |
| 最初のノーツ | 2.833 秒 | 2.883 秒 |
| ジャケット | 1254×1254 のまま JPEG | 1199×1312 → 上を残して 1199×1199(顔・題字は切れていない) |

最初は2曲とも2秒の無音を足したが、最初のノーツが3秒を超えた(`rhythm-song-challenge-check.js`)ので、無音を減らして作り直した。

## 流れの速さの演出(LAMIA・3y3s・NNRT と同じ口)

Thunderbolt: 前奏の後半で加速 → 0:48.8 の1拍の抜けで止まって奥から来る → 1:06 からの静かな間奏でゆっくり(0.7倍)→ 1:21.7 からのせり上がりで加速 →
1:26.8 の突入の前の2拍で止まり一気に来る(1.3倍)→ 1:38・1:51・1:56 の拍の抜けで止まって奥から来る → 最後の山で 1.5倍 → 最後の一打でだんだん止まる。

Almagest(上位なので「戻る」も入れた): 0:12.8 の抜けで止まる → 0:14.2 の畳みかける1小節で加速(1.3倍)→ 0:38.4 から落ち着いて 0.75倍 →
0:50.6 のいちばん強い所の前の2拍で**奥へ戻って止まり**、一気に来て 1.4倍 → 1:14.2 で止まりかけて動き出す → 1:20 のいちばん強い所へ 1.5倍 →
1:25.3 の抜けで止まり静かな終わりへ 0.75倍 → 最後にだんだん止まる。

段差の速さ変化(`speed`)は使わない(r1115-175「滑らかにだけ」)。

### 見かけの入れ替わり(後のノーツが手前に見える時間の合計・ノーツ速度 1300ms の道)

| 曲 | MASTER | HELL |
| --- | --- | --- |
| LAMIA | 2.0秒 | 1.5秒 |
| NNRT | 0.0秒 | 0.0秒 |
| **Thunderbolt** | **0.0秒** | **0.0秒** |
| **Almagest** | **0.0秒** | **0.0秒** |

道 500ms も 0。いちばん遅い 7000ms で Thunderbolt の 1:51.5 だけ 0.1秒。最初の版の「行って戻る」(Almagest 1:14)と「戻ってから止まる」(Thunderbolt 1:26)が
入れ替わり 1.3秒・0.5秒を出したので、止まりかけて動き出す/止まって奥から来るに替えた。

## 譜面(社長の選択 = 案B)

| | EASY | NORMAL | HARD | EXPERT | MASTER | HELL |
| --- | --- | --- | --- | --- | --- | --- |
| Thunderbolt Lv. | 10 | 12 | 18 | 28 | 39 | 62 |
| Thunderbolt ノーツ | 281 | 322 | 444 | 522 | 641 | 656 |
| **Almagest Lv.** | **11** | **15** | **22** | **38** | **53** | **73** |
| Almagest ノーツ | 255 | 315 | 381 | 526 | 588 | 613 |

- 2曲とも `flowPlacement`・`handFinish:'smooth'`。押せない0・帯の中0・交差0(MASTER)・モンスター4個(全難易度)
- Thunderbolt: `masterDensity:1.2`・EXPERT の長押し `sustainScale 0.75`(MASTER・HELL の帯の割合を EXPERT 以上にするため)。HELL variant 0・`hellDensity 0.9`(案B。量そのままなら 69)
- Almagest: 拍の所に音が少ない曲で、自動だと Lv.8〜30 と Thunderbolt より下。`chartIntensity:'extreme'`・`challengeFactor:1.45`、EASY・NORMAL だけ `strong` に
  やわらげた(extreme のままだと EASY の最短 84ms・片手の続き7)。EXPERT の長押し 0.85。HELL variant 1・`hellDensity 1.2`(1.4・1.5・両手の小節でも同じ譜面で頭打ち)
- HELL の「見分けにくい所」1か所ずつは、地上のタップの位置だけ横へ(34.19秒・14.17秒)
- HELL のタップが9割を超えた(91.3%・94.5%)ので、MASTER の手の仕上げと同じ「拍の頭の単打を音の強い順にフリックへ」を HELL にもする道具
  `tools/mode/rhythm-hell-tap-share-fix.js` を足して通した(Thunderbolt 4個 → 89.5%・Almagest 31個 → 89.4%)
- 止め絵: `review/`(地上5難易度)

## 決めごとの突き合わせ

| 台帳・決まり | どこで満たすか |
| --- | --- |
| r1205-001 両方ボス曲 | `RHYTHM_SONG_GENRE_TAGS` に2曲 `['boss']`・流れの速さの演出・ボス曲の告知の一覧に2曲を足した(既読の印は `seenAliases` で保った) |
| r1205-001 白い方(Almagest)が上位 | 上の表: 6難易度すべて Almagest > Thunderbolt。更新履歴も「さらに手ごわい、上位のボス曲」 |
| r1126-110(ボス曲は止まる・動く・速さ・戻る) | 上の演出の表。Almagest は「戻る」あり |
| r1115-175 滑らかにだけ | `speed` を使わず `ease`・`stop`→`rush(peak)` だけ |
| 2026-11-15 r1115-143 音質を下げない | 44.1kHz・320kbps のまま。ジャケットは縮めない |
| 2026-10-11 最初のノーツは2秒より後(3秒以内) | 2.833秒・2.883秒 |
| 2026-10-18 新曲は HELL あり | 2曲とも HELL |
| 2026-10-11 モンスター4個 | 全難易度 4個(`rhythm-monster-four-check`) |
| MASTER・HELL のタップ9割以下・帯が EXPERT 以上 | `rhythm-width-variety-check` OK |
| MASTER は公開曲の最高を超えない | Almagest MASTER 53 = Reason 53(超えない) |
| 新曲はビートP500 | `RHYTHM_SONG_PRICES` に2曲 |
| 配信中の曲の譜面を変えない | ほかの曲のマーカー・Lv. の行は不変(差分で確認)。控え(手の決まり)は新曲の行だけ足した |
