# 引き継ぎ: ビートクエストの入口・題の画面・旅の絵(ハジメくん → ハジメくん2・2026-12-27)

枝 `claude/beat-quest-turn-story-hajime`(main から分かれている。続きもこの枝で)。**動画の形は社長 OK(r1226-266)。PR はまだ出していない。** 公開の印は切のまま。
動画と作り方: [`../beat-quest-title-entry-2026-12-27/README.md`](../beat-quest-title-entry-2026-12-27/README.md)。動画は、下の「1行に」の直しの前に撮った物。

## 12-29: 公開の形へ載せた(ハジメくん3)

枝 `claude/beat-quest-title-kokai-1229`(公開用の枝 `claude/beat-quest-kokai-pr-1229` に重ねた物)。続きはこの枝で。窓口の合図の後、公開用の枝へ早送りする。下の「いま」より後の項目は、12-27 の時点の話。

## いま(ハジメくん2・12-27 23時)— 窓口の指示で一時停止。「再開」が来たら、次の1手から

**次の1手**: PR #11204(効果音の出口・束127)が main に入ったのを確かめる → main を取り込む → `node tools/build.js`(約2分・裏で)→ `node tools/mode/beat-quest-title-sound-check.js`(音の2件が OK になるはず。いまは出口が0なので NG)→ `beat-quest-opening-check.js`・`home-layout-check.js` → PR(公開の印は切・更新履歴は載せない)→ ミハリくん55 → CI → マージ係

- 写真は窓口 OK 済み: `D-mikaesu.jpg`(始まりを見る)・`E-monogatari-button.jpg`(「物語」の字と縁・「始める」・遅い回線の見せ方)。下の「残り」の 1・2・4・5 は済み
- 曲: 題の画面は Emerald Rush(`BQ_TITLE_BGM`・r1226-274)。お母さんの歌は `se-bq-trip.mp3` の1本だけ残す(r1226-277)。音の相談はネイロくん2(session_0113GBaBT6TKPyCZ3g5L3nks)
- 手元の検査: 落ちた11本のうち9本は直した版で通った(その後の「物語」の幅の直しの後は、写真だけで確かめた)。`first-battle-offer-browser-check.js` は2回 NG・3回目 OK(混雑と見ているが、言い切れない)。`rhythm-loudness-check.js` は途中で止めたので未確認(CI で回る)
- N26(遅い回線)の分け方: 題の画面と旅の絵の見せ方はこちら(済み)。絵の先読み・相棒選びとお話の紙の色・最初の曲はオキバくん8(session_0113GBaDxJBF4KQfbaeGeZUa)へ希望を送った。返事待ち。`39-beat-quest-starter.jsx` は、こちらが main に入った上に重ねてもらう
- iPhone での重さは測っていない(社長に見てもらう)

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
