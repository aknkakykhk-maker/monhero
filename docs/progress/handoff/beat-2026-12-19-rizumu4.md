# 引き継ぎメモ: ビート部 リズムくん4(2026-12-19)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

## 済んだ物(12/19・どれも main 入り・CI 緑)

コーデックス2の差分は、どれも手を加えずに当てた。差分は引き継ぎの枝 `chappy/beat-quest-handoff` の `docs/progress/beat-quest-handoff/requests/` にある。

- #10299 案2のメモ(`beat-2026-12-19-lazy-count-notes.md`)。自分で作った案2(#10298)は取り消しで閉じた
- #10302 `rhythm-result-effect-check.js` の直し(結果画面の外枠の印を、並びではなく同じ外枠にそろっているかで見る)
- #10304 案2: 譜面のノーツの数をビルドのときに数えて `index.html` の `<script id="mh-rhythm-counts">` に置く(`tools/mode/rhythm-count-table.js`。`build.js` が書き、`--check` が見る)。HOME までの数え 665→6回
- #10308 iPhone の入力の遅れの試作1(光の柱のぼかしの型を演奏前に1枚)+ `rhythm-judgment-line-height-check.js` の直し(デバッグの技ランクの試しを数から外す)
- #10311 試作2(指を置いたままの微動で光だけの予約を省く)
- #10313 rotate(縦横を変えて3秒後に前の向きだけの文字画像を手放す)
- #10314 screens 1(曲選びの小さいジャケットを近づいてから読む)/ #10315 screens 2(ダンジョンの入口でノーツの数だけ見る)
- #10316 life(演奏の診断を送るときだけ停止・背景・例外・縦横の回数を1行足す)。**gate が「ミハリ要らない」だったのでマージした。そのあと窓口から「life はミハリへ」と届いたが、既に入っていた**。窓口に伝えてある。ミハリに後から見てもらうかは窓口の判断
- #10320 撃破の揺れ(mhqsKnock)の60%を `filter:brightness(1)` に(撃破の演出中に落ちる件)

## 残り(窓口 12/19 の順: rotate → screens → life → boot-js → home-market → bq-battle-light)

- **boot-js**(`boot-js-20261219-2103-codex1/prototype.patch`): 譜面(約6.8MB)を TAP TO START のあとに読む。検査・CI 緑ならマージしてよい(窓口)
- **home-market**(`home-market-light-20261219-2100-codex2`): HOME の先読みを15秒後へ・マーケットの入口の照合を減らす。横向きのマーケットで最長のコマ間隔が延びた件があるので、測り直してから
- **bq-battle-light**(`bq-battle-light-20261219-2058-codex2`・motion.patch・prediction.patch): #10320 が入ったので、着手してよい状態
- screens の残り(結果画面 layer/prefetch/number・モード選び mode・フリー free): 窓口の判断待ち(結果は README が「iPhone で先に確かめる」、mode は「採用保留」、free は効果が未確認)。ほかの軽量化は新しい部署へ回すと窓口が言っている

## 気づいたこと

- main の進みが CI より速く、緑になる頃には生成物(`monster-hero/game/10-core.js`・`index.html`・`version.json`)でぶつかる。`node tools/merge-main.js` → ぶつかった生成物は `git checkout --theirs` → `node tools/build.js` → `--continue`。parts の差が CI 緑の版と同じなら、プッシュしてすぐマージした
- `gh api .../merge` は、まとめのジョブ(wide-checks)が終わる前でも通ることがある。分けたジョブ4本と、まとめの結論を見てからマージする
- この箱に WebKit は無い。Chromium は `/opt/pw-browsers/chromium`(`CHROME=` で渡す)。コーデックス2の測りの道具は `webkit` を `chromium` に替えた写しで回した
- 写真: 曲選びは物語の窓がかぶるので、撮る瞬間だけ一覧を含まない上の窓を隠した。助手の吹き出しの文はランダムで、行の位置が少しずれる
- `rhythm-mode.js` を変えたら、`build.js` で案2の表(`index.html`)も作り直される。`node tools/mode/rhythm-count-table.js` で確かめる
