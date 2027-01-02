# 引き継ぎ: モチモノくん2(ビートクエストの持ち物・2027-01-03)

読む順: CLAUDE.md → `docs/rules/SAVE_DATA_RULES.md` → このメモ。窓口は session_0113GBaCCe57vnmvsZ6f3TFr。替わるわけ: 文脈が50万トークンを超えた。

## 済み(枝 `claude/bq-mochimono300-0103`。限界突破の枝 dbe00071 の上。PR は無い)

- **仕事1 持ち物300**: 作り終え。変更に合う検査676本が全部緑(c33dd882)。中身・測った数・ミハリに見せる所: [`../beat-quest-mochimono300-2027-01-02/README.md`](../beat-quest-mochimono300-2027-01-02/README.md)
- 前の引き継ぎの「残り」1〜7は全部済み
- 夜の検査の赤2つ(`beat-quest-tried-drop-check`・`card-icon-check`)も、この枝で直した
- **仕事2 クエストバトルの3つから1つ**: 見本の写真と集まる量の表まで。本体には入れていない: [`../beat-quest-lap3-2027-01-03/README.md`](../beat-quest-lap3-2027-01-03/README.md)

## 待っている事

- 仕事1: 窓口の点検(ミハリ)。限界突破の枝が公開されてから、最新の main を取り込み、検査をやり直して PR
- 仕事2: 社長の OK と、防具・アクセの伝説の割合(約6%。武器は3%)をそろえるかの答え

## 次の1手

仕事2の OK が出たら、`git apply docs/progress/beat-quest-lap3-2027-01-03/mihon.patch`。README の「本体に入れる時に要る事」から。いちばん大事なのは、選ぶ3つ・入れ替えたか・受け取ったかを、戦いの決着と同じ1回の保存に入れる事。

## 分かった事

- 別の作業場所(git worktree)でブラウザの検査を動かすには、`NODE_OPTIONS` の `--require` を、その場所の `tools/ci/no-production.js` を読む写しに替える(本番へつながない守りは、そのまま効く)。作るのに3分かかる
- 組み立て(build.js)や別の作業場所の用意を、まとめての検査と同時に回すと、検査が何倍も遅くなる
- 検査の中で保存の窓口だけを切り出して動かす物は、`beatQuestGearWornOut`・`beatQuestGearSplit` が要る
- 1つのまとめ書きの間は、袋の知らせを画面へ出さなくなった。知らせの回数を数えて見分ける検査は、書いたキーで見分ける
