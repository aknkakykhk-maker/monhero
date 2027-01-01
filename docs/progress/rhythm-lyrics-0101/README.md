# 歌詞の追加・時刻の直し・鑑賞の「歌詞 入/切」(2027-01-01 r1226-838)

社長「もんびーの鑑賞で歌詞のオンオフどこいった？」「めろその新曲が歌詞出てない ほかにもあったらなおして」。

## 見る物
- 写真(左から・上から 直す前 → 後「歌詞 入」 → 後「歌詞 切」): `縦390-前-後入-後切.jpg`・`縦320-…`・`横844-…`
- 動画: `you-shall-rise-鑑賞-0m22s.mp4`(0:22〜0:53・普通の速さ・音つき。1コマずつ撮って、同じ区間の音源を付けた物)

## 歌詞を足した曲
| 曲 | 歌詞の元 | 行 |
| --- | --- | ---: |
| YOU SHALL RISE | 歌詞カードの字 | 49 |
| The City Beneath the Comets short ver. | 全編の歌詞の1番だけ(short で歌うのは 0:29〜1:19 の1番だけ。全編とは別の録音なので、ずらさず合わせ直した) | 16 |
| Beyond the Same Sky・short ver. | 社長からもらった歌詞(`docs/progress/beat/chart-fix-2026-11-22/vocal-split/lyrics-parts.txt`)。歌で2回くり返す1行は足した | 45・30 |

## 前から出ていた曲の直し
1. 行が「！」などで終わると、歌の途中で行が消えていた(28行)
2. 行の頭が、音より平均0.2〜0.8秒早かった。0.25秒を超えてずれていた行だけ直した
3. 「🔄 横」で回していると、歌詞が画面の下で切れていた

| 曲(音源) | 直した行 | 直す前とのずれ 平均 | 最大 |
| --- | ---: | ---: | ---: |
| melo_battle_5 | 29 / 31 | 1.52秒 | 28.6秒 |
| melo_battle_5_short | 17 / 20 | 0.52秒 | 0.9秒 |
| melo_datte_sukidamon | 22 / 23 | 0.74秒 | 1.3秒 |
| melo_heroes_horizon | 20 / 34 | 0.30秒 | 0.9秒 |
| melo_hyouka | 34 / 40 | 0.42秒 | 1.0秒 |
| melo_hyouka_short | 14 / 14 | 0.44秒 | 0.8秒 |
| melo_kanon | 6 / 38 | 0.08秒 | 1.0秒 |
| melo_kanon_short | 4 / 16 | 0.07秒 | 0.3秒 |
| melo_kimimachi_loop | 34 / 36 | 0.78秒 | 7.0秒 |
| melo_make_room | 15 / 42 | 0.18秒 | 1.9秒 |
| melo_matane_no_atode | 25 / 30 | 0.52秒 | 1.1秒 |
| melo_neji_wa_ippon | 33 / 36 | 0.51秒 | 1.1秒 |
| melo_rebellion | 38 / 49 | 0.42秒 | 1.1秒 |
| melo_rebellion_short | 22 / 31 | 0.38秒 | 1.0秒 |
| melo_stay_with_me_short | 40 / 42 | 0.77秒 | 1.5秒 |
| melo_the_city_beneath_the_comets_full | 8 / 43 | 0.72秒 | 26.7秒 |
| pandora_boss | 57 / 62 | 0.67秒 | 1.4秒 |

最大が大きい2行は、直す前の時刻に声が無い事を確かめた(Battle #5 の 2:29 → 2:58、The City Beneath the Comets の 3:14 → 3:40)。

## どのくらい合っているか(耳では確かめていない)
- YOU SHALL RISE: 「声だけに分けた音」と「元の音」で別々に合わせ、行の頭の差は49行のうち47行で平均0.015秒・最大0.14秒。残り2行(0:23「初日の出より」・1:11「You shall rise!」)は別々の答えになったので、前後の行とサビ2回目の並びから選んだ
- 声の立ち上がり(直前が静かで測れる行だけ)との差:

| 曲 | 測れた行 | 平均 | 最大 |
| --- | ---: | ---: | ---: |
| YOU SHALL RISE | 12 / 49 | 0.29秒 | 0.73秒(0:23。歌詞に無い掛け声の頭を拾っている見込み) |
| The City Beneath the Comets short ver. | 5 / 16 | 0.15秒 | 0.22秒 |
| Stay With Me short ver. | 26 / 42 | 0.06秒 | 0.28秒 |
| Battle #5 | 6 / 31 | 0.13秒 | 0.38秒 |

- ほかの曲は、元の音に合わせただけで、立ち上がりとは比べていない。サビの重なった声・掛け声は自信が低い

## 全曲の突き合わせ
歌詞カード・歌詞の文が手元にある曲(short ver.・フル版も)は、全部に歌詞のデータがある。`node tools/mode/rhythm-lyrics-data-check.js` が見張る。

### 歌があるのに、歌詞の文が手元に無い曲
歌の有無は、曲の2か所(25秒ずつ)を小さい音声認識で聞いた見込み。聞き取った字は間違いが多いので、歌詞には使っていない。

- **このゲームのために作られたとみられる9曲**は、**歌詞なしのまま(社長の決め・2027-01-01 r1226-847)**。聞かない・作らない: Monster Hero・Monster Hero -Another- / SIX ÉTERNEL(2つの版) / 綺季一閃(short も) /
  Desert Crown(お話の資料に一部の行だけある) / BRAND NEW SKY / 全部必殺技でつ / Beyond the Falling Sky(short も) / Glass Crown(short も) / Against My Own Shadow
- **ほかの作り手の曲とみられる曲**は、今のまま出さない: 風がそよぐ場所 / Close To Your Heart / トリコ / 4U ～ひたすら～ / 禁断のレジスタンス / crossing field /
  Nothing Without You / もう一つの世界へ / only my railgun / Rising Hope / ハルカ / Crazy Party Night(フルも) / Monster(short も) / Journey / ROSE(short も) / SAD SONG(short も) /
  Toward the Stars, Paradise or Truth short ver. / BLACK SHOUT / light player(short も) / 月が満ちる前に(short も) / Altar of the World Tree(short も) / ヒューマノイド / サウダージ(short も) /
  departure!(short も) / RPG(short も) / Midnight Studio(short も) / 英雄の証 ミラクル☆ミルクティ版 / Dr.WILY STAGE 1 おっくせんまん版 / 天翔る翼 / ワルキューレ(short も) /
  Kissからはじまるミステリー(short も) / Dear Santa(short も) / winter fall(short も) / Reason(short も) / ココ☆ナツ / Burning Flower / さよならの前に
- **はっきりしない曲**(言葉として聞き取れなかった): Wrath of the Thorn King(唱える声だけかもしれない) / Sweet trap or spicy bullet(short も) / FREEDOM DiVE↓ / Sheriruth / LAMIA / PARANOiA Revolution
- 上に無い曲は、言葉が聞き取れなかった(歌は無い見込み)

分け方(どちらの作り手か)は曲名からの見立てで、確かめていない。
