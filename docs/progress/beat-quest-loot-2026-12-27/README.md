# 戦利品を1つ選ぶ画面の見本(r1226-223・まだ組み込みの途中)

前と2案を並べた止め絵。案A = 縦の札を3枚 / 案B = 横長の札を3段。`1-tate`(縦390)・`2-mawashita-yoko`(縦持ちのまま回した横)・`3-yoko-844`(横)・`4` `5`(選ぶ前・武器入り)。

- 部品: `monster-hero/src/parts/39-beat-quest-loot.jsx`。`window.__mhLootLook`(`'a'` か `'b'`)を入れた時だけ出る。入れなければ今の画面のまま
- 枠と光の絵: 今ある絵から組んだ物。作り直し `python3 tools/mode/art/beat-quest-loot-frames.py`
- 「おすすめ」は、装備の「おすすめで付ける」と同じ点数(`beatQuestItemScore`)。武器には点数が無いので、武器が混ざる時は出さない
- まだの物: 出て来る動きと音・持ち物がいっぱいの時・4つ以上の候補・320幅
