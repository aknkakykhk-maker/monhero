# 育てた子の詳細に「シナリオ・育てた助手」を出す(2026-12-04)

社長「育成後のマスモンとかのデータに、どのシナリオでどの助手でやったかも出して。ランキングからも見れるように」

- `390x844-info.png` ほか `<幅>x<高さ>-info.png` … マスモンボックスの詳細の「育成情報」(みゅあで育てた子)。撮り方 `SHOT_DIR=… node tools/success/monsuc-detail-shot.js`
- `<幅>x<高さ>.png` … 同じ詳細の開いたところ(配置が崩れていないこと)
- `rank-390x844-kiki.png`・`rank-320x640-kiki.png` … ランキングの詳細の「育成情報」(ききで育てた登録・にせの行)
- `rank-390x844-none.png` … 助手の記録が無い前の登録(「—」)

シナリオ = 助手のお話の題名(`MSX_SCENARIOS` の title)。記録の助手 `coach` から引く(`msxCoachRows`)。
ランキングは新しい列 `coach`(SQL `supabase/migrations/202612040001_monsuc_rank_v7_coach.sql`)。
