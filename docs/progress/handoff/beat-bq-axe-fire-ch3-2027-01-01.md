# 引き継ぎ: ビートクエスト(ニショウくん12 → 次の担当)

替わるわけ: 文脈が約51万トークン(目安50万)。窓口: モンヒロくん。

| 枝 | 中身 | いま |
| --- | --- | --- |
| `claude/bq-lowtall-0101` | 仕事1。第1章の低い縦画面で絵が消える直し | **PR #11401**・先端 `d78178d33571eeb914ad6b2740990312fdbdb107`。社長 OK・CI 全部通った。マージは窓口 |
| `claude/bq-names28-0101` | 仕事2。ライガーの斧の3技を炎へ + 28体の技名(印は切) | **PR #11403**・先端 `3d802591ad3055a85b79a46d298fcb2daa1ec3b3`。社長 OK・手元510本 OK・撮り比べ 違い0。#11401 の上に重ねてある。CI を見て、赤なら直す |
| `claude/bq-ch3-0101` | 仕事3。第3章(印は切) | 手元581本 OK(main 5f92112d まで重ねた時)。**PR はまだ** |

ミハリ80(session_0113GBaBsNTFcwGwBYcNCGx6)に、#11401 と #11403 の「第1章で変わる所」を見てもらうよう頼んである。返事はまだ。

## 仕事3の残り

1. #11401 と #11403 が main に入ったら `node tools/merge-main.js`。仮に重ねた時にぶつかる所は下の「ぶつかる所」
2. ビルド → `node tools/run-checks.js --changed`(約30分)→ `node tools/browser/visual-compare-check.js`(7つに分けて3つずつ並べて約6分)→ `node tools/ctx.js ci-turn push "題" --body-file …` で1回だけ
3. 更新履歴は書かない(印が切)。PR にお話の先の中身を書かない
4. 第2章が main と同じかは、まだ見ていない(第1章は済み・下)。印が切のままの計算の照合は `beat-quest-port-parity-check.js`

- 第1章が main と同じ事は確かめ済み: 計算1409手で違い0。画面349種の違いは全部、撮るたびの揺れ(`docs/progress/beat-quest-ch3-2027-01-01/README.md` の終わり)

## ぶつかる所(#11403 の先端と仮に重ねた時)

- 無し

## 作った物・使い方

- 斧の2技は `data/bout-moves/beat-quest-tiger.js`(火の粉蹴り・焔の大狼)。炎撃は `beat-quest-foes.js`。炎の道具は `M.fireKit`
- 技を撮る: `beat-quest-fx-foe-sheet.js --ally Tiger --arm axe:火の粉蹴り --steps`(武器の種類は `axe`。`axe1` ではない)。4つ並べると時々「fast-forward to the past」で落ちるので、撮り直す
- `docs/progress/beat-quest-axe-fire-2027-01-01/tools/`: `q.js.txt`(足りない絵の数・決めたコマだけ・とどめ・装備)・`cmp.py.txt`(前後の音つき動画)・`map.js.txt` と `ev.js.txt`(技の割り当ての見比べ)・`same-split.py.txt`(揺れか本物か)。道の名前は書き替えて使う

## 気をつける事

- 比べる前の版は、いま公開中の版かを先に確かめる(#11395 の前後で「炎撃」の前の動きが違っていた)
- 足りない絵は黙って消える。技の絵を足したら `BEAT_QUEST_BOUT.lack` を見る
- 同じ日の細かい直し(`minor:true`)の更新履歴は1件にまとめる。題を変えたら前の印を `seenAliases` へ
