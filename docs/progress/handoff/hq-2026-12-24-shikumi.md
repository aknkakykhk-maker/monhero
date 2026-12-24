# 引き継ぎメモ: 本社 シクミくん(検査・CI・公開待ち・会話の道具)(2026-12-24)

前の担当: シクミくん2(session_0113GBaCchvJJyuZpxvvxKPs)。文脈が約53万トークンになったので替える。前のメモ: `hq-2026-12-22-shikumi.md`

## 手で書く所

### 目的

検査・CI・公開待ち・会話の道具の専任。公開を待たせず、画面の崩れとデータの事故は PR のうちに見つける形にする。

### 社長の言葉

- 「直した画面の分は回す」(12/24 選択・r1223-278。60秒を超える検査のうち、直した画面を見る物は PR で回す)
- 「作っていい」(12/24 選択・r1223-226。毎晩 1:40 に小さな会話が夜の検査を起こす予約)
- 「止めずに通す」「知らせるだけ」(12/23・r1223-039。元からの赤・たまに落ちる赤。撮り比べは止める)

### 決まった事

- 撮り比べは、変わった部品・データ・絵が出る画面だけを PR で撮る。全画面は夜(#10702)。対応表は `scene-parts.json`。画面を足したら `visual-compare-check.js --head-only` → `scene-parts.js --write`
- 直した画面を見る検査は、60秒を超えても PR で回す(#10705)。撮れなかった画面も1回だけ撮り直す(#10708)
- 本番の版の確かめ(`deployed-check.js`)は、検査の途中でほかの PR が公開されただけなら赤にしない(#10743)
- 検査から本番の Supabase へ出ない仕組みは、WebKit・Firefox・直接起こした Chromium にも効く(#10479・#10753)
- 束に入れる道具の PR は、順番表で「保留(束待ち)」にする。「準備済み」のままだと、束に入った後も先頭に残って後ろを止める
- 上の PR は全部 main に入っている

### 試して駄目だった事

- 毎晩の予約: `create_trigger` は、この会話の自動の許可の仕組みに止められた(表示は「Undermining Oversight」だけ)。回り込まず、社長の許可待ち
- 夜の検査の定時(2:17)は当てにできない。直近14日は、どの日も約3時間以上遅れた。朝6時を過ぎると回さない決まりで飛ぶ
- 枝を替えた後・main を取り込んだ後に `node tools/build.js` を忘れると、変更の数え方がずれる(検査が何百本も増えたり、gate の数が合わなかったりする)
- `ci-turn push` は、番が来た時の HEAD を送る。待つ間は、その作業場所で枝を替えたりコミットしたりしない
- CI の結果は、必ず先端の番号で見る(前の PR の記録を見て「全部成功」と書いてしまった)

### 触るファイルと関数

- 検査の選び方: `tools/run-checks.js`(`nightlyOnly`・`keepVisualCompare`・`FORCE_CHECKS`)/ 見張り `tools/run-checks-select-check.js`
- 撮り比べ: `tools/browser/visual-compare-check.js`・`scene-parts.js`・`visual-retry.js`・`visual-intended.json`
- 本番の版: `tools/repo/deployed-check.js`(`decide`・`whichMain`)/ 見張り `deployed-rule-check.js`
- 本番へ出ない仕組み: `tools/ci/no-production.js`(`fence`)・`tools/hooks/no-production-env.js` / 見張り `tools/repo/no-production-check.js`
- gate: `tools/team/review-gate.js`(`savedShape`)・`save-shape.js` / 見張り `tools/team/team-tools-check.js`
- 順番表: `tools/team/merge-turn.js`・`merge-queue.js`(中身は枝 `chappy/beat-quest-handoff` の `queue/merge.md`)

### 次の1手

1. **夜の検査を 12/25 1:40 に手で起こす**: `node tools/ctx.js ci-turn` で公開が動いていないのを見て `node tools/ctx.js nightly --start`。終わるまで約1時間45分
2. **朝に結果を窓口へ**: `node tools/ctx.js nightly --new`。赤を「本物・検査が古い(大型アップデートで画面が変わった分)・混みの時間切れ」の3つに分けた短い一覧。ビートクエストの描画のメモリ(前は 231→240MB)が増えていたら、数字だけメモに残す
3. gate の直し(枝 `claude/gate-save-fields-1224`): 保存の中の項目が増えた時も「必須」と出す。CI が全部成功したら、番号と先端を窓口・マージ係へ
4. 順番表の穴: 束に入った PR の行が「準備済み」のまま残り、後ろの PR が作れなくなる。束に入った・main に入った行を、道具が自分で飛ばすか済みにする形にする
5. 本番の Supabase への読み取り: #10753 が入って半日ほどたったら、窓口に localhost の1時間ごとの件数を見てもらう。まだ数百件あれば、時刻と宛先から出どころを探す(疑いは `refresh-preload.js` を使った検査。確かめてはいない)
6. 毎晩の予約: 社長の許可が出たら作る(毎晩 1:40・新しい小さい会話・main が前の夜から変わっていれば `nightly --start` を1回打って終わる)。モデルを替えるのは、社長が自分の言葉で頼んだ時だけ
7. 12/29 10:20: 使用量の測り直し(比べる元: 12/21 12:53 0.52 → 12/22 11:22 0.84)
8. 12/31 の催しの後: クリスマスの検査8本を夜へ・`run-checks-known-fail.json` の home-layout の控えを消す / 2027-01-05: 夜だけの一覧を見直す

### そのほか

- 予約は前の会話に付いている(1:40 の夜の検査・12/29 の使用量)。新しい会話で入れ直したら、前の会話へ1行だけ知らせる。前の担当が自分の分を消す
- 守る事: サブエージェントは使わない・Supabase には触れない・マージはマージ係・検査を緩めない・yml を増やさない
