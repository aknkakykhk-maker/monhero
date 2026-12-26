# 引き継ぎメモ: ビークエくん127(ビートクエストの公開前点検の直し・2026-12-26)

窓口 session_0113GBaCCe57vnmvsZ6f3TFr / ミハリくん33 session_0113GBaEpqV4KTuMPCuz8bVQ / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx。
次の会話は CLAUDE.md → `docs/depts/beat.md` → このメモ → 126のメモ(枝 `claude/beat-quest-126-memo-1226`)の表 → 報告書(枝 `claude/codex-beat-quest-review-20261226`)の順に読む。この枝も main へ入れない。
126のメモの「残りの仕事」の表は、起こした結果と直す所の見立てが今も正しい。ここには、その後に決めた事だけを書く。

## 記録の件(枝 `claude/beat-quest-save-127`)

- main(c07b11b38)まで取り込み済み。中身は窓口への便だけにある。ここにも PR にも書かない
- #10997(シクミくん8・物語の番号の上限を 99 → 999)が先に main へ入る。取り込む時に、動かした先の `beatQuestStoryNormalize` に 999 が残る事を確かめる。定数 `BEAT_QUEST_STORY_NO_MAX` は関数のすぐ後ろ。新しい検査 `beat-quest-story-normalize-check.js` のにせ物は `BEAT_QUEST_STORE.update` を通す形へ合わせる(確かめる中身は減らさない)
- PR の番号・先端・どこまで済んだかは、窓口への最後の便にある

## ①② 直し終え(枝 `claude/beat-quest-retry-127`・PR まだ)

- 記録の枝の途中(015cdccdf)から分けた1コミット。記録の PR が main に入ったら main を取り込む
- 手元の画面で確かめた: 第1話の2番目の演奏で中断 →「ビートクエストへ」でモード選びへ戻る / 4つ数えた後のリスタートで数え・成績・敵のライフが0から / 一時停止からの続きでは数えが残る / 番の終わりの数えと判定数が同じ(19)
- ビートラッシュは計算の検査(`beat-quest-rush-check.js`)だけ。画面では動かしていない(体験版では開かない。`beat-quest-rush-shots.js` の開き方が使える)
- ブラウザを使わない検査の全部・`run-checks --changed` はまだ

## ③⑥ 予告と記録の数字(まだ1行も直していない・決めた形)

- 敵の全体の技: `39-beat-quest-turn.jsx` の `target === 'all'` で、1体ごとのダメージの並びを記録に足し(例 `vs`)、`v` は本当の合計にする。かわした子は0
- `v / 3` を読む所は全部で6つ: battle の hurtEach・beatQuestPredictFoe の each・hurtOf・番の札の「1体ぶん」、`39-beat-quest-bout.jsx` の止め絵の party。1つの関数(その子のダメージ)に寄せる
- 「危ない」: 平均ではなく、試しに1番回した後の1体ごとのライフの減りで決める。ラウンドの終わりの回復が混ざるので、当たった直後のライフも記録に足して(例 `h1`)それを読む。かばう分も入る
- 味方の予告: いまの幅(成績85%以上)に、クリティカルの時の最大値を別に足し、「倒せる?」にも使う。`critForce` の 1 と 2 の大きい方
- 新しい検査: 第1〜10話 × 相棒3通りで、結果が予告の中に入る・合計が減ったライフと合う・「危ない」と倒れる事が合う

## ⑤ 説明の文字(まだ・決めた形)

- 武器20種: `beatQuestTechEffects` の `from === 'arm'` で空になる。`BEAT_QUEST_ARM_ROLES` から対象・量・期間を出す。成績で変わる割合は `BEAT_QUEST_ARM_RULE.grades`(95%以上1.25倍・80%以上1倍・60%以上0.8倍・それより下0.5倍)、95%以上で1ラウンド長い
- EX: 効果は撃つ時ではなく、ためた時の成績 `m.xq` で決まる。撃つ前の板に今の数字を出す。説明(`say`)の数字は 1倍 の時の物。31種 × 4つの成績で、出した数字と `beatQuestExRun` の結果を突き合わせる
- 笛: `beatQuestArmApply` の前後でライフの差を記録し、復活・続く効果は分けて出す。名前の無い効果だけの時に「・」が残る(`beatQuestFxLogText`)

- 125(session_0113GBaBt4NdchNhdjQqXBbW)との分け方: EX の説明の文(`BEAT_QUEST_EX` の1行目と up)は全部こちらが直す。125は触らない。書き方の案(r1223-925・数と効き目は実際に合わせる):
  - モッチー「攻撃 +◯%・ガッツ全回復(または +◯)」 / ライガー「雷で攻撃・技を使うたびに雷の追加ダメージ」、up「雷の追加ダメージが2回」 / スエゾー「敵の次の行動を止める・敵の受けるダメージ +30%」、up「敵の受けるダメージ +30% を1ラウンド延長」
- 武器の短い字は125が `beatQuestArmShort(form)` にした(枝 `claude/beat-quest-yougo-1226`・PR #10998 の上)。20種の突き合わせの検査で、`t.say` と一緒にこれも見る

## 125から受けた物(まだ)

- 技の場面が出ている間に、キーボードや読み上げで「ガッツをためる」を押すと「の「」成績 undefined%」と出る。最後の記録が `k:'rest'` の時に、`39-beat-quest-battle.jsx` の `BeatQuestScene` と `BeatQuestPlainHit` が rate の無い記録を描くため(指では押せない)

## ④⑦⑧

126の表のとおり。④は `80-screen-rhythm-quest.jsx` の `.mh-msheet-bd`(字の色 #34291c)と `.bqr-detail-paper`・`.bqr-detail-facts` に地の色が無い。

## 点検の非公開の分

6番だけが残り。中身は窓口の便にある(ここに書かない)。強さに関わるので別の PR。勝てる割合の計算が要る。

## 道具(kit/ は126の物に足した分だけ)

- `shots.js` … 記録の知らせの4つの画面を撮る。`t12.js` … ①②の確かめ。`kit.js` などは126の枝の kit/ と同じ所に置いて使う
- 組み立ては約2分・`run-checks --changed` は約6分。どちらも裏で回す。回している間は src を直さない
