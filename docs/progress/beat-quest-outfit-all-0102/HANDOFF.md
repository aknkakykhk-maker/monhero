# 引き継ぎ: キセカエくん3 → 次の会話へ

- 枝 `claude/bq-kisekae-all-0102`。PR はまだ。説明・場面の一覧・写真・更新履歴の文の案は [README.md](README.md)
- **待っている物: 窓口から、見た目の OK(写真と動画)**

## OK が出たら

1. 最新の main を取り込む → `node tools/build.js` → `node tools/mode/beat-quest-outfit-check.js`
2. 更新履歴とヘルプを `changelog-help-update` スキルで足す(文の案は README。時刻は実時刻)
3. PR → ミハリ(共用の部品 `BeatQuestBody` を変えたので、要否は `ctx.js gate` で見る)→ マージは窓口
4. 手元の検査は 478本まで OK(15分で切った。残りの約26本は CI で見る)

## その後(仕事3・アクセを部位ごとに付ける)

- 引き継ぎは枝 `claude/bq-kisekae-0101` の `docs/progress/beat-quest-kisekae-0101/HANDOFF.md`
- 同じ所を触るファイル: `39-beat-quest-wear-kit.jsx`(`beatQuestWearRear` を足した)。この PR がマージされた後の main から枝を作れば、ぶつからない
- 耳飾り・部位を足したら、合体技の中で体の外へはみ出す所が切れないか見る(`BEAT_QUEST_RIGS_WORN`・39-beat-quest-combo-stage.jsx)。ほかの種族を装備ありにする時は、種族ごとに1行足す

## 気をつける事

- 新しく姿を出す所は `<BeatQuestBody m={隊の1体} />` だけでよい。着けない時は `wear="off"` と、検査の表にわけを書く
- お正月のおみくじの画面が撮影に重なる。種に `mh_newyear_2027_v1` を入れて済ませておく(`beat-quest-ex-shots.js` は対応済み)
- 検査を全部回している間は、撮影を並べない(メモリが足りなくなる)
