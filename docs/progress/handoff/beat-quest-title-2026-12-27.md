# 引き継ぎ: ビートクエストの入口・題の画面・旅の絵(ハジメくん → ハジメくん2・2026-12-27)

枝 `claude/beat-quest-turn-story-hajime`(main から分かれている。続きもこの枝で)。**動画の形は社長 OK(r1226-266)。PR はまだ出していない。** 公開の印は切のまま。
動画と作り方: [`../beat-quest-title-entry-2026-12-27/README.md`](../beat-quest-title-entry-2026-12-27/README.md)。動画は、下の「1行に」の直しの前に撮った物。

## 決まった事(社長)

- r1226-226 題の画面 = 夕焼けの丘 / 227 入口 = 金ぶちの石で1段(立ち絵は今の大きさ) / 228 ホームの印 = この形(公開した時だけ) / 229 旅の絵 = 作り直し
- r1226-221 横向きボタンを、題の画面・旅の絵・お話・相棒選びにも
- r1226-243 読む・選ぶ場面では、声の入った曲を使わない
- **r1226-266 通しの動画の形でよい。続きがある人には、起動ごとに1回だけ「つづきから」。**「消えた歌を、取りもどせ」は出はじめから1行に → 直した(390幅・320幅で確認)

## できている事

- `39-beat-quest-title.jsx` 題の画面と旅の絵(1枚のキャンバス・時刻だけで決まる)/ `39-beat-quest-starter.jsx` 出す・閉じる
- `80-screen-rhythm-quest.jsx` `RhythmBeatHubTile`(入口の石)・入口の画面から「つづきから」/ `42-refresh-f.jsx` 横の並び / `69-home-refresh.jsx` ホームの印(イベントの「開催中」がある間は、そちらを先に出す)
- `60-app.jsx`・`70-bootstrap.jsx` お話の右上の横向きボタン
- 見た印は `mh_beat_quest_tutorial_v2` の seen に `title-trip`・`mode-entry`(新しいキーは無し)

## 残り(この順がおすすめ)

1. **題の曲**: 声入りの BRAND NEW SKY を、声なしの曲へ。`BeatQuestTitle` の `playBGM('melo_brand_new_sky')`。ネイロくん(session_0113GBaCQtGe9dvJTZM4qZik)が代わりを選んでいる
2. **旅の絵の歌**(お母さんの歌・声入り): 窓口の返事は「差し替え」。`tools/audio/beat-quest-title-mix.js` の `MIX` の1行(`bgm-matane-no-atode.mp3`)を替えて `node tools/audio/beat-quest-title-mix.js` → `node tools/build.js`。116BPM(1拍 0.517秒)に合う物を。速さが違う時は `BQ_TRIP_T.beat` と場面の時刻も合わせる
3. **音の出口**: ネイロくんの `claude/neiro-bq-hit-se` が main に入った後、題の画面(入口 RHYTHM_HUB・クエスト RHYTHM_QUEST の両方)と旅の絵の効果音が、ゲームの中で鳴るかを確かめる。押して飛ばした時に、音も同じ時刻へ飛ぶかも見る。動画の音は後から重ねた物で、ゲームで録った音ではない
4. **見返す入口**(回想): まだ無い。旅の絵は1回だけなので、あとから見られる所が要る
5. **字1.2倍**・**重さ**(iPhone): まだ見ていない。旅の絵の前に、色の抜けた絵を17枚作る(この箱で約0.4秒ぶん。題の画面の間に1コマ5msずつ)
6. **ホームの配置の検査**: 2件の NG は、ビルドと同時に回した時だけ出た。単独で回し直して全部通った(158件)。PR の前にもう1度、単独で
7. **PR**: `node tools/run-checks.js --changed` は全部は回していない。撮り比べの控え・更新履歴とヘルプ(印の中なので要否は `changelog-help-update` スキルで判断)・`ctx.js gate`
8. main に入ったら、ビークエくん137・エンくん・ネイロくんへ知らせる

## 相手と分け方

- ビークエくん137(session_0113GBaCf3ZMC7qCJQmeSKXG): `39-beat-quest-starter.jsx` の「捨てる枝」と重なる。重ねるのは137。相棒を保存する所・案内の札の `<p>`・`onPick` には触らない。公開の印4つの行と、目印 `data-rhythm-mode-hub` などは形を変えない
- エンくん(session_0113GBaBRauuLs5sWwNQTKhJ): 台詞・相棒選びの言葉・`beatQuestStoryBegin` の順番。旅の絵の終わりは `bq_ch1_ep1_pre` の1行目へつながる
- ネイロくん: 14.5秒で全部の音を止めて渡す。その先の環境音はネイロくん
