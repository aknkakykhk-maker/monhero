# 事件簿の柱時計の音を予告編と同じ作り方に(台帳 r1129 バトル部・社長 21:20)

社長「柱時計の音もしょぼい。なんで予告動画みたいないい感じの音にしないの？ここで作ったんだから同じの作れるんじゃないの？」
→ 予告編(`docs/progress/xmas-trailer/make/build9.sh`)の柱時計の鐘と同じ式で作った。

予告編の鐘: 196Hz・392.5Hz・588Hz・1034Hz の4つの正弦波を 1 : 0.6 : 0.35 : 0.2 で重ね、exp(-1.4t) で 3.2 秒かけて減らす。三打は 0.7 秒おきで、前の打の残りに次が重なる。

## 聞き比べ(前 → 後)

| どこで鳴るか | 前 | 後 | 作り |
| --- | --- | --- | --- |
| 帯の「鐘」(十二の鐘など・42 か所) | [bell-before](bell-before.mp3)(ゲームの効果音 guard。前はこれに下がる2音 trainingFail を重ねていた。書き出しは guard だけ) | [bell-after](bell-after.mp3)(三打) | 素材庫の `clockChime`(上の式をその場で合成) |
| 〔音:時を打つ〕(5 か所) | [clock-strike-before](clock-strike-before.mp3)(ピアノの曲から切り出して音程を下げた音) | [clock-strike-after](clock-strike-after.mp3) | `se-xmas-clock-strike.mp3` を上の式で作り直した(-18 LUFS にそろえた。最大 -6.0dBTP。作り直しは `python3 -I tools/audio/se-library-build.py --only clock-strike`) |
| 帯の「時計」(29 か所) | [tick-before](tick-before.mp3)(小さな金属のチク) | [tick-after](tick-after.mp3) | 待つ間と同じ重い振り子 `clockHeavy`(#8281) |

扉を叩く・ぶつかる・倒れる・閉まる音の前後は [`../HEAVY-SE-R1126-115-13.md`](../HEAVY-SE-R1126-115-13.md)(#8336)。

## 外の録音の効果音(まだ入れていない)

社長の選択「外の、ゲームに使ってよいと許された録音の効果音を使ってよい」。この会話の環境からは、CC0 などの録音素材の置き場
(kenney.nl・freesound.org・opengameart.org・pixabay.com)がどれも網で止められていて取り出せなかった(2026-11-29 21:50 に確かめた)。
取れるようになったら、元の音と出どころ・許諾の条件の一覧を `tools/art-sources/se-library/` に残してから入れる。
