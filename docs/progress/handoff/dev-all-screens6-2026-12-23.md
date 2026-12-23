# 引き継ぎメモ: 大型アップデート公開のまとめ役(イッシンくん6・2026-12-23 20:35)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモ → 公開の枝の `docs/progress/big-update-release/RELEASE-DAY.md` の順に読む。

### 目的
大型アップデートを、今夜(12/23)準備できしだい公開する。マージは社長の「公開して」を窓口が伝えた後だけ。

### 社長の言葉
- 「とりあえず準備できたらおしえて」(r1223-126)・「俺の確認はしない。アプデ後軽量化をしてく」(r1223-120)・新しい試合の技は「いれる」(r1223-121)・曲の前は「円盤石の輪」(r1223-119)

### いま
- 印の PR **#10661**(枝 claude/big-update-release-20261224・先端 b85df0ae・印10個入り)。CI は1周目(21:05〜21:10 ごろ終わる)。**この先端は入れない**
- 次に送る中身は枝 `claude/big-update-release-next-1223`(b85df0ae + シツライくん3の題字の続き。写真は窓口 OK 済み)
- プロフィールの検査2本の直しは枝 `claude/profile-checks-ready` の先頭の1コミット(cbc4d8e8)。**社長が「記録の2列・フレンドの入口は今のまま」と答えたら** cherry-pick する。前の形へ戻す返事なら画面を直す

### 次の1手(もう1周の中身)
1. ソダテくん5の、モンサクの育成の画面の直し(セリフ2行+新しい助手の帯で頭が切れる)を入れる。**必ず入れてから公開**(窓口)
2. いまの CI の赤を見て直す / プロフィールの返事を入れる
3. お知らせの日時を**送る直前の実時刻**へ: 公開の枝のルートで `node docs/progress/big-update-release/paste.js`(`--at` は使わない。未来の日時は changelog-order-check が落ちる)→ `node tools/build.js`(絵の `?v=` が付く)→ コミット
4. 印は入ったまま。`big-update-release-check` の表に monsucBoutNew は無いので、手で true を見る。BEAT_QUEST_RELEASE は false
5. `node tools/ctx.js ci-turn push --urgent "今夜の公開"` → CI 約40分
6. 先端を ミハリくん9・マージ係10・オンガクくん4・窓口へ
7. 全部緑+ミハリ OK → 窓口へ「準備完了」→ 窓口: 社長の「公開して」→ Disk IO → SQL(APPLY_TEST → APPLY → VERIFY)→ マージ係へ → マージ → version.json が変わるのを見る(約10〜18分)→ 本番を1周 → 窓口が assistant-chat の配り直し

### 決まった事
- 重さは公開を止めない。モンヒロバトルのクイックで 0.1秒超の止まり 13 → 22.5回(手元・CPU 4分の1)。公開の後に軽くする
- #10649「公開する時の状態で見る」・#10615 は入れない
- マージの許可の決まりを変える台帳(枝 claude/merge-relay-rule-20261223)は、公開の後の単独の PR
- 検査は緩めない・消さない

### 試して駄目だった事
- `tools/site-source.html` の BOOT_DOOR_RELEASE を手で true にすると CI がすぐ落ちる(ビルドが打つ。元は false のまま)
- `git fetch --depth=5` で手元の履歴が切れ、無いぶつかりが出た。`--shallow-since=2026-12-15` で取る
- 作業場所に tools/node_modules が無いと ui-kanji-check が嘘の赤になる
- :8899 を使う検査は、同じ箱で2つ同時に回さない
- 部の会話ではサブエージェントは使えない

### 触るファイル
- 印を入れる道具 `docs/progress/big-update-release/flags.sh`、控えを書く道具 `intended.py`(どちらもこの枝)
- 撮り比べの控え `tools/browser/visual-intended.json`(101件)。公開の後の PR で消す

### 会話
窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係10 session_0113GBaEwybPkRa48YMz4oZm / ミハリくん9 session_0113GBaAkRibirqT8bSYwoBM / ソダテくん5 session_0113GBaEQ9gVXtisA3MDGENA / シツライくん3 session_0113GBaB1ruGEob2ftxAXLds / セイトンくん2 session_0113GBaEbzKMDuDBDP5PFFqf / ダン session_0113GBaB9HdCUBQHNDwwi3Wm / マトメくん session_0113GBaFDmcv4uhGHobMz5nF / シラセくん5 session_0113GBaEnxss2NCT6N7cboA3 / ジンくん4 session_0113GBaDeSsfQxhVVHcCUnLy / オンガクくん4 session_0113GBaEG1HMX66JmLxNheUr / トリヤくん session_0113GBaC6wmL4iSEzUtcTR9Y / アワセくん session_0113GBaBs5axLmCo8oAN9ibQ

### 公開の後に残る事
撮り比べの控えを消す PR・モンヒロバトルの軽量化・台帳の許可の決まりの PR・#10649 を残すか閉じるか・`visual-compare` の `--part` の時も SIZES とのそろいを見る(ミハリの細かい点)
