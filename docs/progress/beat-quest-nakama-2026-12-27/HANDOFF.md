# 引き継ぎ(エンくん2 → 次の担当・2026-12-27)

文脈が50万トークンになったので替わる。最初に `DODAI-5-MONOGATARI.md`(決まり)→ この1枚。

## 第1話の PR #11226(枝 `claude/beat-quest-nakama-enkun`)
- 社長 OK 済み: 第1話の流れ(r1226-320)・「最初から / 続きから」(r1226-321)。印は切のまま・お知らせ無し
- 保存の点検は、ミハリくん57(`session_0113GBaCNqVhb4ke3rcbqbip`)。作りは OK(56)。直した先端の差だけ見てもらう(端末の値の読み直し・素材の受け取り済みの印・`beat-quest-commit-check.js` の表に足した行)
- 手元の検査は474本 OK。次の1手: PR の CI が全部成功 + ミハリの OK → 窓口へ(マージ係が入れる)

## 次の PR(枝 `claude/beat-quest-trial-end-1227`・途中。上の枝から分けた)
- N35: 第10話を初めて終えた後の1枚 `39-beat-quest-trial-bye.jsx`。写真はその枝の `docs/progress/beat-quest-trial-end-2026-12-27/`(yoko-owari・tate-owari … 終わりの1枚 / yoko-6wa-yoru・tate-6wa-yadoya … 第6話の夜)。押した先3つ(クエストバトル・修行の場・合体技)は通った。まだ: 第10話の結果から本当に出るか・検査・320幅・回した横・社長の写真の OK
- N29: 第6話の終わりを夜の広場と宿屋へ(写真で確認済み)。村長を白いひげで立たせる物は書いたが、**画面ではまだ見ていない**(配信物が古かった)
- ドラと下っぱは全身の絵が無い。ぽっけに頼むかは、窓口が社長に聞いている
- 上の PR が main に入ったら、main を取り込んでから PR にする

## 相手のいる残り
- アンナイくん2: 槍の「手に入れた」は、`beatQuestGiftWearOn` が main に入ると自動で外れる。入ったら合わせた画面で確かめ、`tools/undefined-reference-check.js` の `beatQuestGiftWearOn` の行を消す
- ネイロくん3(`session_0113GBaC6YTuWrd4PDfLzLuJ`・PR #11219・枝 `claude/neiro-bq-story-bgm`): 重ねて確かめ済みで、場面と曲はずれない。後から main に入る方で4か所ぶつかる。解き方:
  1. `data/assistants.js` の `beatQuestStoryLines` の終わり … `beatQuestStandFill` → `beatQuestStarterApply(rows, cast)` → `beatQuestStorySoundOn(no, which, その結果, ep, ch)` の順に全部通す
  2. `60-app.jsx` の `bq0MemoryRoute` のまわり … 音の枝の方を残す
  3. `80-screen-rhythm-quest.jsx` … 武器を受け取る場面は、こちらの `giftFirst` の形に、`bgm` と同じ書き方で `bq0Amb` も引き継ぐ / `beatQuestStoryBegin` の頭は両方残す / 相棒を選んだ直後は `early()` の後に後半のお話(選んだ直後の名前と色の窓は出さない)
  4. `beat-quest-arm-gift-check.js` … 合図の1行はこちらの形・「品名(r1226-295)」の塊は main の形
  `beat-quest-prologue-check.js` の最後の無音の行は、音の枝の方を残す
- ソウビくん2: 属性の印は `BeatQuestElementIcon` の中身だけが替わる。印の後ろに丸や枠を敷かない
- N17(3行の文の箱が画面の上の端に重なる)は、この担当の仕事になった(窓口 12/27・クロオビくんは閉じた)。原因と直す所: 枝 `claude/screen-fill-handoff-1227` の `docs/progress/handoff/dev-screen-fill-2026-12-27.md`。立ち絵の居る枚は `BEAT_QUEST_STAND_CSS` の `[data-story-banner]` の行が勝つ。黒い帯の直し(#11212・束128)が main に入った後で見る

## 公開の PR までに足す物(ミハリくん57)
- 体験版の記録を捨てる枝 `claude/beat-quest-tameshita-kiroku-134` の名簿 `BEAT_QUEST_TRIED_NAMES` と `beatQuestLiveKeys` に、`mh_beat_quest_resume_v1` を足す。無いと、体験版で選ぶ所まで進んだ人に、公開の後も「続きから」が出て、オープニングが飛ぶ
- 2つの窓でほぼ同時に同じ続きを始めると、途中までの経験値が両方に入る。止めない(ミハリくん57の判断)

## 道具と気を付ける事
- 始まりから1戦目までの時間と動画: `tools/first-battle-time.js`(`ROOT=<作業フォルダ> PORT=49301 MODE=fast|read W= H= [VIDEO=<フォルダ>]`)
- 配信物の作り直しは1回2〜3分。検査と同時に回すと、音と時間を見る検査が落ちる
- 縦の `beat-quest-orient-check.js --part tate` の前の NG は、ほかの撮影と同時に回していた時の物。単独で見直す
