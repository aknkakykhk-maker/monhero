# 引き継ぎメモ: バトル部「遠征」(2026-12-24 夕方・エンセイくん2)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読む。前のメモは `battle-ensei-2026-12-24.md`(同じ枝。社長の言葉と決まった事の元)。

### 目的
裏のクイック周回の自動の開始をやめ、画面が見えている時間でごほうびがたまる「遠征」に替える。終わり: 社長の合図で公開の印が入り、ヘルプ・助手の案内・更新履歴もそろった時。

### 社長の言葉
- 「遠征の仕組みは面白いからちゃんも作って実装だね」「旅の記録は遊んでた時間もほしいね」「あと遠征に出てくるモンスターは設定してるモンスターな？」
- 12/24 の選択: r1223-396「この流れで作る」/ r1223-397「1周30秒まで」/ r1223-398「その間もたまる」(∞の間も)/ r1223-450「絵も画面もこのまま」(背景はビートクエストの草原の門)

### 決まった事
- 記録が無い難易度は1周2分・いちばん遅くて2分20秒・いちばん速くて30秒。続けて3周の合計から、いちばん速い値を難易度ごとに残す
- 曲・カード・プロ・ジャックの「○周ぶん」は同じ量のまま遠征へ。自分で押した∞は、画面を見ている間だけ(下の「裏の周回を無くす」)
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
- 本体の PR: まだ無い。19:56 に `ci-turn push` を打ち直して順番待ち(1回めは、待つ間に1行足したため断られた。待つ間は手元の版を変えない)。PR が無ければ打ち直す。先端 d9ad49f65 は送ってある。題と本文は docs/progress/expedition-points-2026-12-24/PR-BODY.md
- ミハリくん13: 4895064e5 まで OK(印は切のまま・CI の全部成功が条件)。印を入れる PR の時は、もう一度見てもらう
- 手元の検査: `--changed` 469本が全部 OK(19:47)

### 次の1手
1. PR の CI を見る。全部成功 → マージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ番号と先端
2. 公開の時の PR を用意する: `NEWS-DRAFT.md` をゲームへ入れる(印で出し分け)。AUTO設定「3. モンヒロビート中に回すクイック周回」の題と、自動で始めるスイッチの扱い(写真を窓口へ)。フレンドの「オート周回中」
3. 印を入れるのは社長の合図の後。曲を1曲クリアして結果の札「遠征 +○周ぶん」を本物の画面で見る(12/24 に縦の画面で見た。横の見た目と、カード・プロ・ジャックの結果の札はまだ)
4. 下の「裏の周回を無くす」を、公開の時の PR に入れる(いま順番待ちの PR には足さない)

### 裏の周回を無くす(社長 12/24 r1223-499・500)
- 社長「クイック無限はあってもいいけど裏で回せるのはなくしていいね」「画面を離れたら止まる」。遠征の公開と同時に入れる
- ∞は残す。クイックの戦いの画面を見ている間だけ回り、HOME などへ離れたら止まる。遠征は、画面を見ている∞の間もたまる(r1223-398 と同じ)
- 離れた時の扱い(窓口の案): 途中の周は無し・終わった周の分はもらえる。今の周回のごほうびを失わない事が最優先。今の締め方 `settleQuickAnywhereRun` は途中の周の倒した WAVE ぶんも入るので、どちらにするかは写真か説明を付けて窓口へ
- 「周が始まってすぐにモンヒロバトルを押すと戦いへ引き戻される」(前からの不具合)は、別に直さない。無くした後に、離れても戦いの画面へ戻らない事を確かめる。離れた時も `endExpeditionTrial` と同じ待ち(戦いが始まるまで)が要る見込み
- 遠征の印と同じ印で出し分ける。印が切の間は今のまま

片づけの一覧(名前で探した物。中身はまだ読んでいない):

| 物 | 場所 |
| --- | --- |
| 演奏のあとの追いつき `CATCH_UP_SPEED`・`catchUpUntilRef` | 60-app |
| 裏で進めてよい画面の判定 `rhythmBackgroundRun`・`cardBackgroundRun`・`assistantLifeBackgroundRun`・`quickAnywhereBackgroundRun`・`quickAnywhereRunRef` | 60-app・58-screen-rhythm |
| ホームなどの小さな帯 `renderQuickAnywhereStrip`・`45-quick-anywhere-float.jsx`(遠征の札が使うので部品は残す) | 60-app |
| 周回の札と詳細 `CardQuickRunDetail`・`RhythmQuickRunPill` | 84-screen-card-battle・77-screen-rhythm-multi・60-app |
| 自動の開始 `autoQuickRunAutoStartEnabled` と AUTO設定のスイッチ | 18-points-and-auto・60-app |
| 事件簿の3倍 `xmasNovelQuickBoostNow` | 60-app |
| 裏の戦いの音を止める `setBackgroundSeQuiet`(モンサクも使うので残す) | 14-audio・14-success-sound・60-app |
| フレンドの「オート周回中」 | 34-friends-api・75-screen-friends・60-app |
| 案内 g3a〜g3c・auto、ヘルプ | 56-quick-guide・help.js・help-body.js |
| 検査 27本ほど(`quickAnywhere`・`BackgroundRun` を見ている物) | tools/battle/quick-run-anywhere-*・run-stage-check、tools/mode/rhythm-background-*・rhythm-catch-up-check・quick-rhythm-guide-check、tools/assistant/assistant-life-quick-*・quick-guide-* ほか。消さず、新しい決まりに合わせて直す |

保存は消さない: `mh_auto_settings_v1`(自動で始めるスイッチの値も)・`mh_quick_*`・`mh_quick_loop_time_v1`・案内を見た印。
