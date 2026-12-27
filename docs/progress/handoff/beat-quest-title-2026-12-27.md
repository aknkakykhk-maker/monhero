# 引き継ぎ: ビートクエストの入口・題の画面・旅の絵(ハジメくん・2026-12-27)

枝 `claude/beat-quest-turn-story-hajime`。**main へは入れない・PR も出さない(社長の OK 待ち)**。公開の印は切のまま。
動画と作り方: [`../beat-quest-title-entry-2026-12-27/README.md`](../beat-quest-title-entry-2026-12-27/README.md)

## 決まった事(社長)

- r1226-226 題の画面 = 夕焼けの丘 / 227 入口 = 金ぶちの石で1段(立ち絵は今の大きさ) / 228 ホームの印 = この形(公開した時だけ) / 229 旅の絵 = 作り直し
- r1226-221 横向きボタンを、題の画面・旅の絵・お話・相棒選びにも
- r1226-243 読む・選ぶ場面では、声の入った曲を使わない

## できている事

- `39-beat-quest-title.jsx` 題の画面と旅の絵(1枚のキャンバス・時刻だけで決まる)/ `39-beat-quest-starter.jsx` 出す・閉じる
- `80-screen-rhythm-quest.jsx` `RhythmBeatHubTile`(入口の石)・入口の画面から「つづきから」/ `42-refresh-f.jsx` 横の並び / `69-home-refresh.jsx` ホームの印
- `60-app.jsx`・`70-bootstrap.jsx` お話の右上の横向きボタン
- 見た印は `mh_beat_quest_tutorial_v2` の seen に `title-trip`・`mode-entry`(新しいキーは無し)

## 残り

1. 社長の返事: 動画の形でよいか・続きがある人にも題を出すか(いまは、ゲームを開くごとに1回)
2. 音: 題の曲を声なしの曲へ(`BeatQuestTitle` の `playBGM('melo_brand_new_sky')`)。お母さんの歌がだめなら `tools/audio/beat-quest-title-mix.js` の1行を替えて作り直す。返事はネイロくん(session_0113GBaCQtGe9dvJTZM4qZik)から
3. 効果音がゲームの中で鳴るかを確かめる(ネイロくんの `claude/neiro-bq-hit-se` が入った後)
4. 旅の絵を見返す入口(回想)・字1.2倍・iPhone での重さ
5. `home-layout-check.js` の NG 2件(横とタブレット縦で、上の帯の「プロフィール・設定・お知らせ」が覆われる)。原因はまだ分からない。main でも出るかを比べる
6. `node tools/run-checks.js --changed` は全部は回していない。撮り比べの控えも要る
7. 更新履歴とヘルプ(公開の PR に合わせる)。main に入ったら、ビークエくん137・エンくん・ネイロくんへ知らせる

## 相手と分け方

- ビークエくん137(session_0113GBaCf3ZMC7qCJQmeSKXG): `39-beat-quest-starter.jsx` の「捨てる枝」と重なる。重ねるのは137。相棒を保存する所・案内の札の `<p>`・`onPick` には触らない
- エンくん(session_0113GBaBRauuLs5sWwNQTKhJ): 台詞・相棒選びの言葉・`beatQuestStoryBegin` の順番
