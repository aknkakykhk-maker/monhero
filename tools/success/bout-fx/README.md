# モンサクの試合の新しい演出: 作る・撮る道具

本体は `monster-hero/src/parts/56-monsuc-boutfx-*.jsx`(gl 描く道具 / tex 小さな絵 / techs 技の表 / show 部品と体の動き / stage 舞台 `MsxBoutStage`)。印は `RELEASE_FLAGS.monsucBoutNew`。道具は `window.__MSX_BOUT = true` で開く。

- `bout-full-check.js` 技の絵を置く面がいっぱいになる組み合わせで、絵が欠けない・重ならないかの検査(`--all` で全部の種族)
- `bout-next-tex.js` 技の始まりの止まり(技の絵を作って面へ置く時間)を技ごとに出す。`--full` 技8つずつ / `--sf 0.5` 速さ2倍 / `--limit 40` 超えたら落とす
- `bout-next-same.js` 次の技の絵を先に作っても、試合の絵が同じかを点ごとに比べる検査
- `bout-stall.js` 本物の画面で流して、50msより長い止まりが、いつ・どの処理で起きたか(`new --match pandora --gpu --dev --sec 28`)。ほかの重い物と同時に回さない
- `bout-shoot.js` 本物の試合の画面で撮る(見本の試合 約31秒・1技ずつ・全技)。使い方はファイルの頭
- `bout-draw-hash.js` 技を決まった時刻で描かせて、画素のしるしを出す。2つの版の見た目が1画素も変わっていないかを比べる(1回に1技)
- `bout-see.sh` 1技のコマを大きく並べる(作りながら見る用)/ `bout-check5.sh` 小さい相手・よけ・ガード・とどめ・攻め手が右の5通りを1枚に
- `bout-techs-check.js` 全349技に絵が付いているかの検査
- `bout-floriel.js` フロリエルの、試合に本当に出る18個の名前(共通の表とは名前がちがう)/ `floriel-se.js`・`floriel-se-fit.py` その音の組み立てと、大きさ合わせ
- `bout-se-mix.py` 動画のコマに、ゲームと同じ決まりで音を重ねる / `bout-se-pair.sh` 2つの技を左右に並べる
- `bout-techs.js` 技ごとの「何が起きる技か」(もとの表は `docs/progress/monsuc-bout-20261222/TECHS.md`)
- `bout-log.js` 見本の試合の記録(数字は作り物。ゲームの計算は使わない)
- 描き直しの前後を見せる道具: `bout-shoot.js --old <前の技のファイル> --old-se <前の音の表>`(前の姿で撮る)→ `bout-pair-film.py`(前 → 後の動画・音つき)/ `bout-gap.js`(前後のコマの間隔。処理4倍遅く)/ `bout-zoom.py`(付け根と継ぎ目を5倍で見る)
- 1体をまとめて作る時の道具: `bout-row.sh`(1技1行の並べ写真)/ `bout-tex-sheet.js`(小さな絵の一覧)/ `bout-film-pair.sh` → `bout-pair-film.py`・`bout-pair-atari.py`・`bout-real-sheet.py`(前後の動画・写真)/ `bout-gap.js --fill --dsf 2 --now <フォルダ>`(1コマを塗る時間を 前・今・後 で比べる)
