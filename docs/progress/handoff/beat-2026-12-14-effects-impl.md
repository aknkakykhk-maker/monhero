# 引き継ぎメモ: ビート部 わざの追加の効果の実装の前(2026-12-14・テンポくん 7本目)

読む順: CLAUDE.md → docs/depts/beat.md → `node tools/ctx.js decisions beat`(12/14 の r1213-001 追記43〜46)→ このメモ → 下書き `docs/progress/beat-quest-tech-effects-2026-12-14/DRAFT.md`(①〜④・決まったこと)と `GUTS.md`。
最初に `(cd tools && npm ci --no-audit --no-fund)`。サブエージェントは使わない。Supabase には触れない。

## この会話でマージした物
| PR | 中身 |
| --- | --- |
| #9992 | わざの追加の効果の下書き(効果16・全わざの表 TABLE.md・effects.json・止め絵の案A/B)。道具 `tools/mode/beat-quest-tech-effect-draft.js`・撮る道具 `beat-quest-turn-shots.js --sheet-mock a.js,b.js --sheet-rarity L` |
| #9993 | ラウンドごとに戻るガッツ 20 → 5(追記44・ミハリ OK)。`BEAT_QUEST_GUTS_REGEN` の1行だけ |
| #9994 | 下書きに使うガッツの案(GUTS.md・重み・式・撃てる回数)と、決まったこと(追記46)。止め絵は戻り5で撮り直し |

## 次にやる事: 効果の実装(追跡表 r1214-048・台帳 追記46)
窓口の指示: **公開の印を切ったまま、分けられる所から1つずつ PR。どれもミハリ要。画面が変わる PR は止め絵を窓口へ**。会話が長くなったら先に handoff。

決まったこと(DRAFT.md「決まったこと」):
- 数: 自身のわざ1つ・武器 ふつう1・レア2・エピック2(×1.25)・伝説3
- 熟練は**武器の1本ごと**(今の武器の熟練 `mh_beat_quest_weapons_v1` の techs[].mastery / lv から読む・新しいキーは作らない)。自身のわざの効果は熟練0で固定
- 弱体の型の効き目(`st.foe.drained` ×0.75・turn.jsx 1006 行あたり)は効果の「攻撃ダウン」へ移す。二重にかけない
- 札は案A(効果の短い字・敵にかかる物=紫・味方と自分=緑)。詳しい欄は「ガッツ」の下に効果の行・その下に熟練の点
- 付け方は下書きの決まり(名前 → 種類・型 → 個性)で全部に付ける。表は道具の中(NAME_RULES・BY_KIND・BY_HABIT・SPECIES・ROLE_FX)。本体へ入れるときは表を1か所に置き、道具は本体から読む形にする(二重に持たない・beat-quest-tech-kind-draft.js と同じやり方)
- 使うガッツ = max(6, guts×1.2) + Σ(重み×(1+0.1×熟練)×レア度の倍率)・省エネは全部を半分・上限95・最大100のまま(`beatQuestTechCost` を置き換え。重みは GUTS.md)
- 第10話の山場 成績50% の勝つ割合が戻り5で 68%→45%。**効果が入ったあとに `beat-quest-run-length.js` で測り直して窓口へ**(今は触らない)

分け方の案(上から):
1. 効果の表(名前→3つ)と数・数字の計算(画面なし・`beatQuestTechEffects(t, weapon)` のような関数・検査を足す)
2. 戦いに効かせる: 敵にかかる物(攻撃ダウン・防御ダウン・火傷・麻痺・鈍足)を `m.buffs`/`st.foe.buffs` に入れる(状態の印 `beatQuestMarksOf` は `{ name, turns, bad }` で出る)・かかり方(成績60%以上・90%で+1ラウンド・同じ物は重ならない・ボスは半分で1ラウンド短く・順番を崩さない)。弱体の型の移し替えもここ
3. 自分・味方の物(防御無視・連撃・会心アップ・吸収・先制・攻撃アップ・防御アップ・ガッツ回復・自然回復・挑発・隠れ身)。ダメージが増える物は装備の上限の内側(`beatQuestGearAtkMul`)・ヘイトは 16-10 の仕組みに足し引き
4. 使うガッツの式
5. 画面: 技セットの窓の札・詳しい欄(案A)・戦いの画面のわざのボタン(印を出すか窓口に聞く)。止め絵 → 窓口
6. 熟練: 武器の熟練の段から効果の数字(形のわざ・添えのわざは lv 0〜5。流れの技は stage − 始まりの段 を 0〜5 に丸める案)

## はまった所
- `ship` の取り込みで生成物がぶつかったら `git checkout --theirs` → `node tools/build.js` → `git add -A` → `node tools/merge-main.js --continue`
- 台帳に行を足したら `node tools/ctx.js todo sync`(しないと requests-check が NG)
- `run-checks.js --changed` は2分を超えて後ろに回ることがある。終わりは出力の「本 / OK」の行で見る
- 撮る道具は `--turns 0` だと何も撮らない(`--turns 1` にする)
- `node tools/build.js` が index.html・version.json を書き換えるので、資料だけの PR では `git checkout --` で戻す
