# 引き継ぎ: ビートクエストの数字のまとめ役(14 → 次の担当・12/24 18:35)

最初に読む物: [`SUMMARY.md`](SUMMARY.md)(変えた数と理由)→ [`EQUIP.md`](EQUIP.md)(装備できない武器の案)→ 能力と専用武器は `../beat-quest-talent-2026-12-24/FOR-PRESIDENT.md`・`talents.js`・`uniques.js`(数字の正)

## 終わった事
- 枝 `claude/beat-quest-balance-20261224`(main c4ff05fca から)。本体は `39-beat-quest-arm.jsx`・`39-beat-quest-turn.jsx` の値だけ。`run-checks --changed` は手元458本すべて OK。CI の17本は PR が無いのでまだ
- 社長の OK(窓口から): 能力47種と画面 r1223-399 / 専用武器10本 400 / 刻印の身軽を「前の番と違う武器の技 +12%まで」に変える 401 / 第2章からの選び直しはかけら20 402

## 待っている事
1. 社長: 装備できない武器の表(EQUIP.md)。OK の後に本体へ(装備の画面・おまかせ・落ちる武器のくじ・外した武器を持ち物へ戻す)
2. 社長か窓口: 経験値を Lv20 まで軽くするか(ランキングに響く・戻せない)
3. 15(session_0113GBaAqCD7PrRZbnKH8Ri2): オートのもらえる量。**0.4倍は未定**: 社長の決め r1223-373「オートでも、もらえる数は減らさない」とぶつかるので、15 が窓口に聞いている。返事までは1倍 / 13(session_0113GBaC2kVuVDuDsjFujoAh): ラッシュ 0.22・+0.15 を入れた知らせ
4. 20(session_0113GBaBCKCLZezmQ9TRKTTs): 防具とアクセの刻印の上限。合わせて第10話で2〜2.5番までと伝えた

## 次にやる事
0. 装備の表の受け口は、15 が `39-beat-quest-auto.jsx` に置く `beatQuestArmCan(sp, form)` と表 `BEAT_QUEST_ARM_CAN`(**装備できる** form の並び・載っていない種族は全部)。`equip-table.js` は**できない**物の並びなので、逆にして渡す
1. 能力・専用武器・刻印の計算の部品を本体へ。その前に、保存の形 `perks`(`mh_beat_quest_farm_v1` に足す)をミハリくん12(session_0113GBaDgmmjjf9xy6LKsEUw)に見てもらう。`beatQuestNormalizeArm`・`beatQuestArmsForSave` は、周回の担当の物
2. 歌をのむ大剣は、まだほとんど効かない。本体へ入れる時に合わせ直す
3. 名前の分け方: 12(session_0113GBaDxGSBWVyvtXDfGRry)が `beatQuestArmApply` の返す名前で見え方を選んでいる。名前を変える・足す時は知らせる

## 道具の使い方
- 第1章の表: `run.sh tools/mode --reps 80 [--armor standard]` / 武器の出番: `roles.sh tools/mode --reps 480 --tries 40 [--no 8]` / 1つだけ変える: `vary.sh tools/mode --reps 100 --rates 80 [--weapons]`
- 数の試しは `--set '{"元の文字":"新しい文字"}'`。本体を書き替えずに測れる
- 能力・専用武器は `../beat-quest-talent-2026-12-24/run.sh tools/mode --set uniq|own|common|build --boost 0 --hp 1`
