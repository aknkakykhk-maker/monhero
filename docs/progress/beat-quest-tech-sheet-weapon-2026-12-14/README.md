# 技セットの窓に武器のわざを出す(2026-12-14・テンポくん)

#9983 の残り(ミハリの気づき)。技セットの窓(`BeatQuestTechSheet`)に、戦いと同じ「持っている武器のわざ」を渡すようにした。

- 候補: 戦い(`beatQuestTurnStart`)と同じ `beatQuestMemberWeaponTechs`(メインの武器の全部 + サブ1本につき選んだ1つ)
- 同じ名前の自身のわざは武器の方に1つにまとまる(台帳 r1213-001 追記41)。窓で付けて見える4つは戦いと同じ
- 武器のわざの札には小さな「武器」の印
- 保存: キー・形は変えない(技の id の並び)。同じ名前の自身のわざがある武器のわざを付けたときは、自身のわざの id で残す(武器を外したら自身のわざに戻る)
- 検査: `tools/mode/beat-quest-weapon-check.js`「技セットの窓」の3つ

## 止め絵(撮るブラウザの中だけで、1体目のモッチーに弓・U を持たせた)

`node tools/mode/beat-quest-turn-shots.js --out <このフォルダ> --sizes 390x844,320x568 --turns 1 --sheet --sheet-weapon`

- `tech-sheet-390x844.webp` / `tech-sheet-320x568.webp` … モッチー(武器あり)。「もちき」「もちもち応援」などに「武器」の印
- `tech-sheet-3-*.webp` … ピクシー(武器なし)。今までどおり

## 追記: サブ武器の印(#9985 から拾った)

- サブ武器のわざの札は「サブ」の印(メインは「武器」)。`tech-sheet-wmain-390x844.webp`(メインだけ)・`tech-sheet-wsub*-390x844.webp`(サブあり・モッチ砲に「サブ」)
- 撮り方: `node tools/mode/beat-quest-turn-shots.js --out <フォルダ> --sizes 390x844 --turns 1 --sheet-weapons`(武器なし / メインだけ / サブありを撮る・`--sizes 390x844,320x568`)
- 印は名前の右(上の段)に置く。下の段「ランク・威力・型」は切れずに収まる(縦320は前からの決まりで型を出さない)。止め絵 `tech-sheet-w*-390x844.webp`・`tech-sheet-w*-320x568.webp`(撮るブラウザでは案内の吹き出しを見たことにして撮る)
