# イルミネの体（A束・準備）
- 正本: main の `monster-hero/images/monsters/illumine.png`（792×916）。旧 `claude/beat-quest-combo-d20-20261224` の体・場面ファイルを読み、旧版が「手はドレスの中」としたことを確認。元の立ち絵には剣も露出した指も無いので、剣・指・握り手を新しく描かない。この点の代わりに袖先（手が隠れた箇所）を動かし、場面側に位置を返す。
- 共通部品は変更しない。正本から共有頂点の格子を作り、頭の形は顔ごと同じ骨に、耳・首・肩・袖・腰・裾・ひも・脚は連続的に変形させる。元の絵の金色や桃色の縁はそのまま、追加の白い縁は無し。透過は1枚に合成してから掛ける。canvas filter は使用しない。
- Chromiumの実際の `beatQuestStageArt` に登録。元の姿・影から斬る姿・守る姿・袖を振る姿・ひるがえる姿・待機姿（`poses.png`）を確認。無変形と正本の直接描画のRGBA差0。半透明50%時の最大アルファ127/255。6姿勢すべてで3pxを超える孤立部品なし。
- `x5-slash.png`、`x5-guard.png`：2つの姿勢の前後2コマ＋当該コマ、左右耳根、顔、首、左右肩、腰、左右袖先、左右ひも根、左右すそ、左右膝、つま先を5倍拡大。糸の根・肩のすき間なし。手・剣の握りの拡大は、正本に該当物が無いため対象外。
- 形の試験：上記6姿勢・前後2コマの10描画と、複数の角度を合わせた36姿勢の数値点検で格子の逆転0（危うい角度だけ自動で抑える）。端切れは完成場面で確認する。実機・染色版・完成動画・d08との比較は未検証。描画時間の最小は単独の隔離計測でありd08の基準と比較しない。
- API: `stage.tex: ['illumine-im']`、`stage.make: Q=>({...beatQuestIllumineArt(Q,参加者の添字)})`、`beatQuestIllumineKit(K)(x,足元,高さ,姿勢)`。姿勢: 全身 rot、頭 tilt/nod、耳 earL/earR、袖 sleeveL/sleeveR、spread（服の広がり）、skirt（すそのひるがえり）、ribbonL/ribbonR、stride、lean、sx/sy/flip/mid/a。光や小物の位置は `mark: pts=>…` で座標取得。目 eyeL/eyeR、face、chest、左右袖 sleeveL/R 等。旧d20の影場面用 `beatQuestIllumineShade(o)` は元絵から影と目の画像を返す。
