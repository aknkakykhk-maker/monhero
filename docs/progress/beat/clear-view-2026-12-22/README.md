# 見やすい視点の写真と動画(2026-12-22・ミトオシくん)

この枝は main に取り込まない(動画を main に入れないため)。作りは枝 `claude/beat-view-clear-20261222` と `claude/beat-sky-line-front-1222`。

| ファイル | 中身 |
| --- | --- |
| `line-fix-before-after.jpg` | 先に出す小さい直しの前後(縦・横) |
| `2-tate-A.mp4` | 案A「重なり」 |
| `3-tate-B.mp4` | 案B「柱」 |
| `4-tate-C.mp4` | 案C「形」 |
| `5-tate-AC.mp4` | おすすめ(A+C)・縦 |
| `6-yoko-AC.mp4` | おすすめ(A+C)・横 |
| `7-types-yoko-ground-1.jpg`・`8-types-yoko-ground-2.jpg` | ノーツの種類ごとの拡大(横・地上)。左=今の月蝕・中=前の A+C・右=今回 |
| `9-types-yoko-sky.jpg` | 同じく横・空中 |
| `10-types-tate-ground-1.jpg`・`11-types-tate-ground-2.jpg` | 同じく縦・地上 |
| `12-types-tate-sky.jpg` | 同じく縦・空中 |
| `13-under-word.jpg` | 判定の字(MARVELOUS)の下を通る地上のノーツ(横の0:43)。今回は、字の光だけをノーツの奥に置いた |
| `14-tate-new.mp4` | 月蝕の質感にした A+C・縦(左=今の月蝕・中=前の A+C・右=今回) |
| `15-yoko-new.mp4` | 同じく横(上=今の月蝕・中=前の A+C・下=今回) |
| `16-moving-road.jpg` | 道が動く段でも同じ手がかりが使えるかの試し(傾きは今の月蝕の動きを借りた物) |
| `21-singularity-all.jpg` | さらに SINGULARITY の試作(`claude/beat-singularity-proto-20261222`)も重ねた画面 |
| `19-tate-all.mp4`・`20-yoko-all.mp4` | 見やすい視点・刃(#10568)・光(`claude/beat-light-polish-1222`)を重ねた見え方。左(上)=今の本番。空中の光は、線のあとに描く形に直した試し |
| `18-light-order.jpg` | 演奏の光(`claude/beat-light-polish-1222`)と重ねたとき、空中の光が線の後ろに隠れる件と、順番を分けた試し |
| `17-options.jpg` | 設定の「描画方式」の前後。見やすい視点が効いているときだけ右の形になる |
| `23-rise-tate.mp4` | 地上から空中へ上がるスライドの2案・縦(左=いま・中=控えめ・右=はっきり)。作りは枝 `claude/beat-slide-rise-1223` |
| `24-rise-yoko.mp4` | 同じく横(上=いま・中=控えめ・下=はっきり) |
| `25-rise-gray-tate.jpg`・`26-rise-gray-yoko.jpg` | 上がるスライドの、色つきと白黒の前後 |
| `27-off-same.jpg` | 見やすい視点の印が切なら、演奏画面は #10587 と1画素も変わらない(6つの場面) |

23・24 は Nothing Without You HELL の 1:58〜2:18(上がるスライド7回・下りるスライド5回)を鑑賞・速さ10で撮った物。そのほかの動画は DEINOS PHAINEIN HELL の 0:35〜0:55・同じ瞬間・同じ叩き方。20秒を普通の速さ(曲の音つき)で見せ、最後に2秒ぶんを半分の速さでもう一度見せる。
種類ごとの拡大は、同じ瞬間の本物の画面を iPhone と同じ細かさで撮り、点数・判定の字・叩いた光を消して切り出した物(`tools/mode/rhythm-view-types.js`)。左の列は、板の位置がそろうように月蝕（固定）で撮った(ノーツの絵は月蝕と同じ)。
動画の撮り方: `tools/mode/rhythm-view-shots.js` → `tools/mode/rhythm-view-compare-video.js`
