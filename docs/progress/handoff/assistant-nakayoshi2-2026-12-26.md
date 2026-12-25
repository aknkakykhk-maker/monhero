# 引き継ぎ: 助手部ナカヨシくん2(2026-12-26)

## 目的

きゅうこ(ふだんの服)の絵の傷を、8つの表情で直して入れ替える。1つの PR にまとめてマージ係へ渡す。

## 社長の言葉・決まった事

- 台帳 r1223-910: 「おこ」の袖とフリルは見本の形でよい
- 台帳 r1223-911: ほかの表情も全部直す(髪のすき間の白い残り・縁の白い点・脇の布の切れ端も含む)
- **描き直した8表情の仕上がりは、まだ社長の OK をもらっていない**(窓口が写真を見せて返事待ち)。OK の台帳番号が届くまで、PR をマージしない
- 窓口から: 待つ間に、枝の上で全部の版をそろえる準備と検査を進めてよい

## いまある物(枝 `claude/kyuko-angry-sleeve-20261226`・main 取り込み済み f7e07158f)

| 場所 | 中身 |
| --- | --- |
| `docs/progress/assistant-art/kyuko-all-expressions-2026-12-26/` | 前後の写真25枚と、足した線の一覧(README) |
| `tools/art-sources/assistants/kyuko/normal/original/` | WebP にする前の全身画の PNG(履歴 7d171f10f2 から。今の WebP と同じ中身) |
| `tools/assistant/kyuko-normal-fix/make.py` | 全身画8枚を直す(約20秒)。`spec.py` が表情ごとの直す所、`unwhite.py` が縁、`ops.py` が筆 |
| `tools/assistant/kyuko-normal-fix/install.py` | 直した全身画から、全部の版を作ってゲームの置き場へ入れる |
| `tools/art-sources/assistants/kyuko/normal/fixed-2026-12-26/` | 直した全身画の PNG(目録の「元の絵」) |

## 試して駄目だった事

- 囲まれた穴を全部不透明に戻す: 正しく透けた縁まで白く戻る(1〜2画素の点だけ戻す)
- 細い毛先まで同じ縁の処理をかける: 先が白い点々になる(`tips` で場所を指定し、元の画素を残す)
- 足した所を1色や単純なグラデーションでうめる: 切り紙に見える(房の線・影・ハイライトを `st` で足す)
- 枝を `--depth=1` で取ったまま `merge-main.js`: 共通の祖先が無くて止まる(この枝だけ `--depth=60` で取り直した)
- `merge-main.js` は2分以上かかる。裏で回す

## 検査の結果(81af8adef)

- `run-checks.js --changed`: 475本中 474本 OK。赤は `life-fullbody-edge-check.js` の1本だけ(社長の OK 待ち)
- `visual-compare-check.js`: 39画面・違い 0。きゅうこの新しい絵が、この39画面のどれかに写っているかは確かめていない
- 更新履歴の文は窓口の了解済み: 題「きゅうこの絵の、欠けやちぎれを直しました」/ 本文「きゅうこのふだんの服の絵で、袖やフリルの欠け・髪の毛先のちぎれ・ふちの白い点が見えていたのを、全部の表情で直しました。」

## 残り(次の1手)

1. 社長の OK が届いたら、`tools/assistant/life-fullbody-edge-check.js` の `COMPLETE_SHA256` の `kyuko*` 9行を新しい値にし、台帳の番号をすぐ上に書く(**OK の前に書かない**。それまでこの検査は赤で正しい)
2. 更新履歴1件(細かい直し・`minor:true`・`group:'assistant'`)。文は上の物
3. `node tools/run-checks.js --changed` → PR(`ci-turn push`)→ マージ係
4. OK が出ず直しになったら、`spec.py` を直して make → install をやり直す
