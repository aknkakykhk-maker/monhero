# 引き継ぎメモ: バトル部「遠征」(2026-12-24 夕方・エンセイくん2)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読む。前のメモは `battle-ensei-2026-12-24.md`(同じ枝。社長の言葉と決まった事の元)。

### 目的
裏のクイック周回の自動の開始をやめ、画面が見えている時間でごほうびがたまる「遠征」に替える。終わり: 社長の合図で公開の印が入り、ヘルプ・助手の案内・更新履歴もそろった時。

### 社長の言葉
- 「遠征の仕組みは面白いからちゃんも作って実装だね」「旅の記録は遊んでた時間もほしいね」「あと遠征に出てくるモンスターは設定してるモンスターな？」
- 12/24 の選択: r1223-396「この流れで作る」/ r1223-397「1周30秒まで」/ r1223-398「その間もたまる」(∞の間も)/ r1223-450「絵も画面もこのまま」(背景はビートクエストの草原の門)

### 決まった事
- 記録が無い難易度は1周2分・いちばん遅くて2分20秒・いちばん速くて30秒。続けて3周の合計から、いちばん速い値を難易度ごとに残す
- 曲・カード・プロ・ジャックの「○周ぶん」は同じ量のまま遠征へ。自分で押した∞は今までどおり
- 特別な交換品は入れない。公開の印は社長の合図まで切

### 試して駄目だった事
- 遠征をホームの上に重ねる → 開いている間にホームのお話が始まる。だから独立した画面(gameState 'EXPEDITION')
- 次の周の始め(自動で選ぶ約0.5秒)に締める → 後から戦いだけが始まる。`endExpeditionTrial` で戦いが始まるのを待つ
- 保存の確かめに `storeGet` を使う → 書けていないのに書けたと見える。`expeditionStored` でじかに読む
- `applyQuickDiamondPolicy(` は `goldForWavesClearedInMode` とじかに並べて書く(`battle-mode-check` が数を見ている)
- 検査を2つ同時に回すと、`expedition-screen-check --trial` は2分を超える。1つで回すと約1分50秒

### 触るファイルと関数
- 本体: 枝 `claude/expedition-core`。`45-expedition-core.jsx`・`45-expedition-ui.jsx`・`60-app.jsx`(`claimExpedition`・`takeExpeditionLoops`・`noteExpeditionLap`・`startExpeditionTrial`・`endExpeditionTrial`・`closeExpeditionTrial`・`renderExpedition`)・印は `17-release-changelog-login-missions.jsx`
- 検査: `tools/run/expedition-core-check.js --browser`・`tools/run/expedition-screen-check.js --trial`(検査だけ印を入にする: `window.__mhExpeditionPreview = true`)
- 写真・動画・表・下書き: 枝 `claude/expedition-points-mock` の `docs/progress/expedition-points-2026-12-24/`(`body/`・`PACE.md`・`NEWS-DRAFT.md`)

### いまの状態
- 本体の PR: 検査の順番待ち(`ci-turn push` を 19:28 に打った。19:47 で3番目)。PR が無ければ打ち直す。手元の先端は d9ad49f65(4895064e5 + 曲の1行。送られていなければ、その1行 `state === 'EXPEDITION'` を `homeBgm` の行に足し直す)
- ミハリくん13: 4895064e5 まで OK(印は切のまま・CI の全部成功が条件)。印を入れる PR の時は、もう一度見てもらう
- 手元の検査: `--changed` 469本が全部 OK(19:47)

### 次の1手
1. PR の CI を見る。全部成功 → マージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ番号と先端
2. 公開の時の PR を用意する: `NEWS-DRAFT.md` をゲームへ入れる(印で出し分け)。AUTO設定「3. モンヒロビート中に回すクイック周回」の題と、自動で始めるスイッチの扱い(写真を窓口へ)。フレンドの「オート周回中」
3. 印を入れるのは社長の合図の後。曲を1曲クリアして結果の札「遠征 +○周ぶん」を本物の画面で見る(12/24 に縦の画面で見た。横の見た目と、カード・プロ・ジャックの結果の札はまだ)
4. 窓口の返事待ち: 次の周の始まりに裏の周回を締めると、後から戦いだけが始まる(前からある不具合)。`settleQuickAnywhereRun` の頭に待ちを入れる別の PR にするか
