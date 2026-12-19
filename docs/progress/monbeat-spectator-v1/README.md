# モンヒロビート｜観戦中の判定が隠れる問題
320×568の縦画面で5人を観戦しながらスタンプを開くと、進行と順位の欄が判定の数字に重なる。姿勢を変えなくても読めるよう、短い縦画面でスタンプ展開中だけ順位欄とスタンプ欄をそれぞれスクロール可能にする。新しく順位を切ったり、スタンプや観戦メッセージを隠したりしない。開く・閉じる・入室・視点のボタンは44px以上。待機の文字は暗い画面で読みやすくして状態として扱い、視点の選択状態を読み上げへ伝える。
- 最新main a958c996400188a34318c920edec138da45f2c52。変更は monster-hero/src/parts/77-screen-rhythm-multi.jsx の RhythmWatchScreen 周りだけ。元blob 1bc0d549b8d6e36e8eb498a8a1baf0652c637c34、候補 e32d707485fc4c908ca9d3271bfde52df4c26d74、元配信77番 81f2f40bbe96e0d7e5ecffc24fc4a1d5173d8e23。パッチSHA256 d08394133a7ec509f435452ea80a65693d63506d256a4a9de85e5dc2f1b15dc5。
- 入口・募集一覧・接続・チャットの通信・得点・保存・演奏・譜面／ノーツ・1.5秒同期の処理は変更なし。既存の背景・アバターを使用。正式取り込み時は標準ビルド・検査が必要。
- 既存のモード選び・対戦記録・フリーロビーとの差分は、両順で同じ内容（compat.txt）。
## 比較
PC Chromiumの320×568、390×844、844×390。実アカウント不要。接続後の画面を調べるため入口ボタンは対象にせず、実ゲームの観戦処理を架空WebSocketにつないだ。サービスワーカー、外部通信を遮断、RESTはローカルの偽物。観戦の間に偽WebSocketへ既存の視点連絡だけが出たことを確認。
- 待機→演奏中、5人のスコア／順位／判定、スタンプ開閉、2人目へ視点を切り替えた値、譜面を表示しない案内、曲の終了、観戦を閉じてモード選びへ。旧新とも値が同じ、保存の主要4項目不変、表示エラーなし。
- 320で重なる現行の判定6項目が新版では見える。順位欄を送ると最後まで押せる。通常表示と横でも窓が画面内に収まる。
- 実スマホ、実際の部屋・実通信やネット対戦の同期状況は未確認。軽量化の数値ではない。
## 再現
```sh
export GAME_REPO=/absolute/path/to/monhero
export MONHERO_ROOT="$GAME_REPO" CHROMIUM=/absolute/path/to/chromium
export OUT="$PWD/run"
mkdir -p "$OUT/isolated" src/monster-hero/src/parts
cp "$GAME_REPO/monster-hero/src/parts/77-screen-rhythm-multi.jsx" src/monster-hero/src/parts/
(cd src && git apply --check ../monbeat-watch-ui.patch && git apply ../monbeat-watch-ui.patch)
node build-watch.cjs src "$OUT/isolated"
VARIANT=before node verify-watch.cjs
VARIANT=after node verify-watch.cjs
```
