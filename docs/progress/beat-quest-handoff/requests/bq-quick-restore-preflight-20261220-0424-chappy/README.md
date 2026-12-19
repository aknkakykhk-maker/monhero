# 裏クイックの調査：Google連携の「復元する」直前に変更を検知する隔離候補
基点 main `2aae5f354eab6beb95a80deb075bf5450da5c0ef`。編集元1ファイル `monster-hero/src/parts/26-cloud-save.jsx` だけの差分。既定OFF。受取済み記録・報酬計算・ゲームの残高・保存キー・順位・公開状態の変更はない。ミハリの審査前で、これを当てても裏クイックの実精算は使えない。

## 意図と境界
クラウド復元は、端末のセーブを控えた後いくつかの非同期処理を経て、各キーを同期で順に書き戻す。間に別タブで得た分まで古い版へ戻り得る。候補はセッションを読んだ後のローカル値（正規の mh_ の生文字列、あつ～るの対象キー。mh_cloud_ は除外）を控え、**ダウンロードの後・書き戻す直前**に全キーの値とログイン中の所有者IDを同期で比べる。新旧キー・値・所有者の差、読み取り異常では適用に進めず再試行を案内。端末控えには開始時の内容を渡す。時刻やキーの列挙順だけには依存しない。キーを追加・削除しない。平常の自動/手動バックアップの処理は対象外。

## 実際に確かめた範囲
[Nodeの結果42走](restore-races-node.json)。現行main・候補OFF・候補ONを各14条件。同じ編集元から mhCloudRestore / cloudPutLocalTo / 圧縮と復号 / mhApplyBackupRestore の関数を読み込み、Nodeの分離VMで実行。表のボタンや認証サーバーを使用せず、アカウント・通信・控え保存・localStorage は全て架空。現行と候補OFFの比較はこの14条件のみ。

| 試験のまとまり | main・候補OFF | 候補ON |
|---|---|---|
| ダイヤの変更3タイミング、新規キー、キー消失、あつ～る変更、所有者切替、ログアウト、空から追加 (9) | 全て処理を続ける | 全て書き戻し前に拒否。復元済み印なし |
| 通常、クラウド管理メタのみ、他アプリのキーのみ (3) | 元どおり復元 | 同じ |
| キー1個適用後の容量不足 (1) | 一部適用、失敗 | 同じ。架空ダイヤは900、XPは5のまま |
| 完了後に古い書き手が更新 (1) | 上書き可 | 同じ。復元印あり、架空ダイヤが125へ戻る |

**この候補で防げないもの**：開始時と終了時が同じ値の途中変更 (ABA)、照合直後の旧タブ書込、端末やプロセスの中断、複数キーの部分適用、異なる端末間の競合。控え保存が終わってから競合を見つける場合、クラウドの控え枠がすでに更新されている場合がある。拒否は**端末への書き戻しと復元済み印を止める**だけ。実際のGoogle・実アカウント・外部バックアップ・本番復元・実iPhoneには一切触れていない。ブラウザ実行用の別検査も同梱するが、この環境ではChromium実体がなく実行未確認。

## 再現
この資料フォルダを絶対パス `PACK`、対象リポジトリを `REPO` として環境変数に設定。全て一時作業ディレクトリで行う。ゲームの実データを読み込まない。
```sh
set -eu
base=2aae5f354eab6beb95a80deb075bf5450da5c0ef
tmp=$(mktemp -d)
src=monster-hero/src/parts/26-cloud-save.jsx
mkdir -p "$tmp/monster-hero/src/parts"
git -C "$REPO" show "$base:$src" > "$tmp/before.jsx"
cp "$tmp/before.jsx" "$tmp/$src"
git -C "$REPO" show "$base:monster-hero/data/mhsave-backup.js" > "$tmp/mhsave-backup.js"
(cd "$tmp" && patch -p1 < "$PACK/restore-guard.patch")
node "$PACK/restore-races-node.cjs" "$tmp/before.jsx" "$tmp/$src" "$tmp/mhsave-backup.js"
# 任意・Chromium/Playwrightを使える場合だけ。隔離した同一originの2タブ
# CHROMIUM=/path/to/chromium python "$PACK/restore-races.py" "$tmp/before.jsx" "$tmp/$src" "$tmp/mhsave-backup.js"
```
Node試験器は同梱の restore-races.py から通信の架空部品を読みます。JSXの中の実関数を照合しているが、正式ビルド・本体画面の検査ではない。実際の報酬をONにする条件は変わらない。残高・受取履歴・世代を1つの正本として確定し、旧タブ／クラウド復元／助手等の派生先を同じ境界に参加させ、独立点検を通すまで閉じる。

