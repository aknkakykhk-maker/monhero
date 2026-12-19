# モンヒロビート｜フリーマッチの入口・部屋一覧

モード選びのフリーマッチ札から開く窓のみ。選び方3つを同じ板で整理し、部屋が無いときは「部屋を作る」、募集があるときは「部屋に入る」を拾いやすくしました。部屋一覧は募集名が折り返せる罫線の一覧で、人数と「入る」「観戦」が一列。対戦記録と同じ、光り続けない配色。新規画像・アニメーションはありません。

## 変更範囲
`monster-hero/src/parts/77-screen-rhythm-multi.jsx` のみ（main `1326c28721f19e7aa75a600fcc3092ceb0b216ec`、元blob `1bc0d549b8d6e36e8eb498a8a1baf0652c637c34`、候補blob `8682f729071d9b639b71360463aa137b793a1752`）。挿したCSSと目印2つだけを外すと元のファイルに完全一致します。モード入口の大きい札・対戦の本体・観戦画面・接続・受付・処理・点や並び・保存は変えていません。フレンドや演奏中の部屋が出る場合も窓内に限って配色を適用。別のモード選び、記録、ビートLv、曲選び、結果、一時停止、設定、鑑賞の差分と前後の順で適用しても、7対象ファイルがバイト一致。

## 隔離検査
320×568、390×844、844×390。主画面のタイトル→ホーム→モンヒロビートから開き、募集3件（通知の順と異なる並び。同人数・古いデータを含む）、募集0件、受付接続失敗の9条件を現在と候補の別起動で比較。既存の空表示・並び・本文と操作はそのまま。入口→一覧→戻る、閉じるボタンと窓外から閉じる。募集の試験で観戦して元の一覧に戻る。待ち時間の試験データでは作成（窓と一覧）・入る・おまかせが既存の待ち時間案内で止まること、対戦参加の購読が追加されないことを確認。

受付接続失敗は専用エラー表示ではなく、現行と同じ募集0件になります。エラー表示の追加はこの表示差分には入れていません。試験は架空のWebSocketとHTTP応答のみ。実ユーザー、実ルーム、実通信・送信はありません。PC版Chromiumの検証で、実スマホ・実ルーム作成/参加・正式CI・公開は未確認。

## 再現
`git apply --check lobby.patch`。適用先は上記main。配信物は本体の正規の手順で生成してください。今回の試験に限り、一括配信元 `e476be61f05115ee3361c54d5bb4c5da4e4d87d2` の該当配信部品だけをBabelで再生成して組み込みました。元のチェックアウトは変更しません。

```sh
export MONHERO_REPO=/absolute/path/to/clean/monhero PATCHED_SRC=/absolute/path/to/patched/monhero MONHERO_CHROMIUM=/absolute/path/to/chromium
export BASELINE_COMPILED="$MONHERO_REPO/monster-hero/game-system.compiled.js" OUT="$PWD/output"
mkdir -p "$OUT" && unset ASSET_DIR
RUNTIME_DIR="$OUT/base" node build.cjs base
RUNTIME_DIR="$OUT/lobby" node build.cjs lobby
for FIXTURE in full empty failure; do
  export FIXTURE
  CANDIDATE=0 RUNTIME_DIR="$OUT/base" node verify-lobby.cjs
  CANDIDATE=1 RUNTIME_DIR="$OUT/lobby" node verify-lobby.cjs
done
```

### 提出直前の再照合
最新main `a958c996400188a34318c920edec138da45f2c52` で、編集元77と配信分割77のblobは上の試験土台と同一。main差分はビークエ第3章の敵絵等で、77への競合はありません。9条件は上記試験土台で実施。モード入口新案・対戦記録新案も重ねた390×844の募集3件で、一覧・順番・観戦・戻る・待ち時間の挙動が同じことを追加確認。
