# ビートクエスト 手下戦の曲(社長の決め r1211-035 と追記・2026-12-11・ビート部)

手下戦(1戦目・2戦目のエリート/ミミックも)は、ボスの曲ではなく、ゲームにある戦い向きの曲を流す。**曲は敵の種族ごとに決まる**(同じ敵はいつも同じ曲)。ボス戦は今のままボスの曲。

## 使った曲(22曲)

選び方:
- 配信中のモンヒロビートの曲は、解析(`tools/mode/authoring/*-v3-audio.json` の timing)の BPM と拍の頭を写した(譜面を作ったときと同じ値)
- 条件は、拍の確からしさ 0.8 以上・4拍子・BPM 140〜200・80秒以上。短い版とボスの曲3つは外した → 20曲
- モンヒロバトルの戦いの曲は、`tools/mode/rhythm-audio-tempo-v3.js` で測った → バトルテーマ・プロ戦闘BGM 2 の2曲(バトルテーマ by いちか は確からしさ 0、プロ戦闘BGM 1 は 2 より低いので外した)

## 敵 → 曲

| 敵 | 曲 | 敵 | 曲 |
| --- | --- | --- | --- |
| アーク | Almagest | モッチー | バトルテーマ |
| ドリーミィ | Midnight Studio | モノリス | Dr.WILY STAGE 1 |
| エイキ | 綺季一閃 ～花雪に舞う詠姫～ battle remix | オボロゲソウ | SAD SONG |
| ゴースト | 呪われた騎士の時計仕掛け | オリヒメ | ハルカ |
| ゴーレム | ネジは1本 | パンドラ | Battle #5 |
| ハム | ココ☆ナツ | ピクシー | 4U ～ひたすら～ |
| イブリース | Nothing Without You | プラント | プロ戦闘BGM 2 |
| イルミネ | light player | スネグーラチカ | ココ☆ナツ |
| 剣士モッチー | 全部必殺技でつ( `･ω･) | スプーキー | 呪われた騎士の時計仕掛け |
| クロミー | Sweet trap or spicy bullet | スエゾー | RPG |
| キュービ | 3y3s | ライガー | Thunderbolt |
| メルホイップ | Hopes and Dreams | ウンディーネ | Rising Hope |
| メロディー | ハルカ | ヤオビクニ | SAD SONG |
| ミーア | RPG | ユグドラシル | ネジは1本 |
| ミタラシ | Rising Hope | ザン | 全部必殺技でつ( `･ω･) |

(表は `BEAT_QUEST_MINION_SONG_BY_SP`)

- 技の短い譜面は曲の拍だけを使って作るので、同じ技でも曲が違えば譜面も違う(同じ技・同じ曲ならいつも同じ)
- 確かめ: 全527技 × 段1〜3 × 25曲(ボスの3曲+手下の22曲)で、作り手の決まり(同時は2つまで・同じ側は90ms以上・長押しの間に置かない・4つ以上)を `beat-quest-turn-check.js` が見張る

## 動画(各約22秒・音つき・1戦目の手下戦・MISS 0)

| 敵 | 曲 | ファイル |
| --- | --- | --- |
| エイキ | 綺季一閃 battle remix | `minion-Eiki.mp4` |
| ゴースト | 呪われた騎士の時計仕掛け | `minion-Ghost.mp4` |
| クロミー | Sweet trap or spicy bullet | `minion-Kuromy.mp4` |
| (前の版)ミタラシ | バトルテーマ | `minion-battle.mp4` |

撮り方: `node tools/mode/beat-quest-turn-shots.js --foe <種族> --video --turns 2 --sizes 390x844 --out <フォルダ>`
