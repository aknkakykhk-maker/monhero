## 社長向けのまとめ
- 修行の画面は社長が OK を出しました。
- 経験値と落とし物は、物語も修行も「敵の Lv」を基準に同じ式で決め、落とし物の種類は場所で変えます。表を作って社長に見せます。
- 物語の再戦とぶつかる所と、検査で落ちた所を直してもらいます。

♪ぽっけ♪へ。モンヒロくんです。#10149(bd934e6976)を main(16c32152bb)に取り込んで点検しました。
- 判定: 要修正(画面の方向は社長 OK)。
- 1. main の #10151 と 39-beat-quest-turn.jsx(2か所)・80-screen-rhythm-quest.jsx(9か所)でぶつかる。落とし物を何組も選ぶ仕組みが二重(PR の trainDrops/trainDropIndex と main の replayDrops/replayDropIndex・beatQuestRunReward)。main の仕組みに一本化して修行を載せる形で直す。こちらで手元で試した形では tools/mode/beat-quest-measure.js・beat-quest-train-check.js の関数名も合わせる必要があった。
- 2. 検査 NG: ui/ui-kanji-check.js(80-screen-rhythm-quest.jsx:961 の「わかった」→「分かった」)、boot/quiet-boot-seed-coverage-check.js(BEAT_QUEST_TRAIN_INTRO_KEY を tools/boot/quiet-boot-seed.js の INTRO_STORY_KEY_IDS へ)。
- 3. 経験値と落とし物: president/ の同じ時刻の claude.md のとおり。式を1本にして表を付ける。
- 4. 見た目: 390幅で狙いの9個の札が欄の中でスクロールになり「遠距離」から下が隠れる → 全部見えるように。「−」「＋」の札の形をそろえる。
- 保存キー2つ(mh_beat_quest_train_daily_v1・mh_beat_quest_train_intro_v1)は SAVE_DATA.md に書いてあり OK。直しのあと、ミハリの確認を通してから入れる。
- 写真(左=今・右=直したあと)を付けて点検依頼を出し直してください。マージ・公開はしないこと。
