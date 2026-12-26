# アーク通常姿の体（C束・準備）
- 正本: main `monster-hero/images/monsters/ark.png`（1024×1024、実絵 [55,212,970,813]）。旧 `claude/beat-quest-combo-d22-20261224` / `claude/beat-quest-combo-d23-20261224` の rig を読み、切り分け場所だけ参考にした。main および別担当の prep-3/4 枝に同名の完成 rig が無いことを調べた。公式の idle の冠・輪のマスクも確認した。変身姿は含めない。
- 元絵の顔・耳・丸い手足・お腹の紋章・翼・尾・冠と光輪をそのまま使用。現行の通常立ち絵は衣装や手持ちの剣を持たないため、服・武器・握り指を追加しない。翼と胴の付け根・肩・腰は連続した変形格子でつなぐ。冠は元絵の画素だけを輪と別にして、小さい画面でもすき間を残す。新しい白縁・べた塗り・filter なし。
- Chromiumの `beatQuestStageArt` に登録して、元の姿、翼を上げる、飛び出す、翼を下げる、片翼で旋回、待機の6姿勢を確認（`poses.png`）。無変形と公式PNGの直接描画のRGBA差0。半透明50%で最大アルファ128/255。6姿勢すべてで大きな連結領域1個＋冠1個（正本同様）。3pxを超える余分な孤立部品なし。
- `x5-launch.png` / `x5-guard.png`: 2姿勢の前後2コマ＋そのコマの5倍拡大。冠・輪・顔・耳根・首・左右肩・丸い手・左右翼根・腰・足・尾根・尾を点検。腕や翼を大きく曲げても切れ目や白縁の追加が見えない。元絵に武器・露出した握り指が無いため、武器を握る位置の模型検証は対象外。
- 6姿勢と前後2コマずつ、複合角度36姿勢で逆転格子なし。極端な複合角度は裏返らない範囲まで補正する。実機・染色版、完成場面の端、動画、d08と同環境での重さは未検証。
- API: `stage.tex: ['ark-im']`, `stage.make: Q=>({...beatQuestArkArt(Q,参加者の添字)})`, `beatQuestArkKit(K)(x,足元,高さ,姿勢)`。姿勢は `wingL/wingR`（正が上げる。共通 wing も可）、`armL/armR`、`footL/footR`、`earL/earR`、`tail`、`tilt/lean`、`crown/halo`、`spread`、`rot/flip/mid/sx/sy/a`。高さは絵がある部分の601px基準。アークは元絵から横に広いので、完成画面では翼の左右を確かめる。 `mark: pts=>…` で `handL/handR, wingL/wingR, wingRootL/wingRootR, chest, face, crown, halo, tail` 等の座標取得。
