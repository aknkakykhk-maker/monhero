# タップ抜け修正と「みんなで対戦」

## 確認範囲

- 60-app.jsx から、ソロと同じ RhythmTapTest にマルチの指定が渡ります。各自の画面でタップを判定します。入力の突き合わせ履歴は演奏の始めに初期化します。
- 77-screen-rhythm-multi.jsx では、各自の判定後のスコアとコンボを通常3秒ごとに、観戦対象の詳細を1秒ごとに送ります。相手から届いた生の指の位置で判定する箇所はありません。順位の札はタッチを通します。
- [タップの差分](../monbeat-tap-20261220-0013-codex2.md)は各自の入力に効きます。プレイヤーが押した打鍵を拾えた分は得点や順位に影響します。部屋、通信、結果送信、譜面、判定の幅、点数の計算式は同じです。

## ローカルでの試験

| 試験 | 結果 |
| --- | --- |
| [2人で実際の入力処理から相手欄まで](relay.txt) | B 側のみで 1,815 ms に開始の指が変更一覧のみにある通知、2,525 ms にポインタのみを送信。補完1回を含む2打。2打とも MARVELOUS。本人も A の相手欄も 6,899 点。A 自身は入力・得点ともゼロ |
| [部屋の進行](multi.txt) | 仮想時計・通信を使う検査91項目が通過。開始、離脱、時間切れ、結果移行など |
| [3人の順位と結果](live-board.txt) | 表示用の点数を指定して29項目通過。順位の逆転、縦横の表示、結果の送信1回、終了後の停止を含む |
| [観戦](spectate.txt) | 81項目通過。部屋への入退室、観戦者が演奏人数に入らないこと、観戦の配信と表示など |
| [観戦の開始](spectate-start.txt) | 2人部屋では曲選び中からの観戦と演奏途中からの観戦が通過。1人＋助手の部屋では接続前の呼び出しに失敗。[修正前も同じ](multicheck-watch-original-1.txt)。接続状態が open になってから呼び直すと[13項目通過](multicheck-watch-patched-0.txt) |
| 選曲の保持 | 再読込後に中断の案内が出てタイムアウト。初回と同じ手順で案内を閉じると[7項目通過](keep-song.txt) |
| [配置](layout.txt) | モード選択のタイル、助手の立ち絵や吹き出しなどは入力修正の前後で同じ26項目が不一致。双方137項目通過。正式なレイアウトの期待値は別途確認が必要 |
| 複数指 | multi-finger-assign、mode-multitouch、mode-simultaneous-input、tap-during-hold と前回提出の tap-replay が通過 |

実機や本番への通信はしていません。Linux Chromium 上のページ同士で、偽の WebSocket と BroadcastChannel を使って部屋の通信を中継しました。参加端末の違い、ネットワーク遅延、iOS による通知の実際の欠け方は再現対象外です。窓口へは、実機でのタップ修正確認に2人部屋の連打・片方の長押し・観戦開始と結果画面も含めるようお願いします。

## 2人の追試

検査の土台は 2270b23。差分適用後の作業用ツリーを用意してください。既存の検査と生成物を保つため、追試には使い捨ての作業ツリーを使います。下の WORK は親ディレクトリ、ゲーム本体が WORK/repo、検査用ファイルが WORK/multi にある構成です。Node.js、Python 3、Playwright、Chromium が必要です。

```sh
R=docs/progress/beat-quest-handoff/requests/monbeat-multi-20261220-0053-codex2
mkdir -p "$WORK/multi"
cp "$R/prepare.py" "$R/play-two.cjs" "$WORK/multi/"
cp "$R/serve.cjs" "$WORK/"
cd "$WORK/repo"
python3 ../multi/prepare.py
node ../multi/play-two.cjs
MH_LIVE_PLAYERS=2 node tools/mode/local-multi-relay.js
```

[検査用コピーの準備](prepare.py)では配信をループバックに限り、外部の通信を遮断します。[リスナーの差し替え](serve.cjs)は配信時に限ります。[2打の検査](play-two.cjs)は演奏中の譜面で次の地上タップを探します。曲や選曲設定が違えば点数も変わるため、相手欄との一致、自分への混入がないこと、判定が2回であることを見ます。
