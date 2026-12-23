# 引き継ぎメモ: 大型アップデート公開のまとめ役(イッシンくん6・2026-12-23 23:40・公開済み)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモ → `docs/progress/big-update-release/RELEASE-DAY.md`(戻し方)の順に読む。

### いま
- まとめ役の仕事は終わり(窓口・23:39)。下の「公開の後の仕事」の2と3は、担当がまだ決まっていない
- **公開した。** 印の PR #10661(先端 e9082588)を窓口が 23:26 にマージ(39d245a3)。本番の版は「2026-12-23 23:26」
- 本番を縦21・横21画面回り、例外0・読めないファイル0。配られた本体とお知らせは、CI を通した物と同じ
- 本番で見ていない: 神殿の儀式の実行・染色・SINGULARITY の演奏・β4 への本物の登録・iPhone の実機・音
- モンサク β4 の SQL の VERIFY は4行とも ok・assistant-chat の配り直しも済み(版40)。どちらも窓口
- 検査用の #10656・#10662 は閉じた(枝は残してある)

### 決まった事
- プロフィールの記録の2列・フレンドの入口は新しい形のまま(r1223-144)。23時に公開(r1223-146)
- 新しい試合の技を入れる(r1223-121)・重さは公開の後に軽くする、iPhone の確かめは条件にしない(r1223-120)
- BEAT_QUEST_RELEASE は false のまま

### 公開の後の仕事
1. ログインボーナスの窓: 背の低い縦(390×664・375×667・320×568)で「閉じる」が画面の下に隠れる(ミハリくん9)。`42-refresh-b.jsx` の `.rfb-daybox{max-height:58vh}`。前後の写真で社長の OK をもらってから出す。**担当はシツライくん3、出すのはシラセくん5**(お知らせの並びの直しと一緒・窓口が頼み済み)
2. 撮り比べを細かく分ける: 枝 `claude/big-update-split-check-1223` の 5022acd3 の1コミットだけを新しい PR で入れる(#10662 の CI 4組は緑・ミハリくん9 OK)。e9082588 では縦が20分の上限で時間切れになり、回し直しで18分だった。次の大きい PR までに入れる
3. `mode/rhythm-ability-badge-replay-browser-check`: 同時に回すと落ち、1本だと通る(2回続けて)。原因を調べる

### そのほか残る事(公開の前に書いた分)
撮り比べの控えを消す PR・モンヒロバトルの軽量化・台帳の許可の決まりの PR・#10649 を残すか閉じるか・`visual-compare` の `--part` の時も SIZES とのそろいを見る(ミハリの細かい点)

### 会話
窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係10 session_0113GBaEwybPkRa48YMz4oZm / ミハリくん9 session_0113GBaAkRibirqT8bSYwoBM / ソダテくん5 session_0113GBaEQ9gVXtisA3MDGENA / シツライくん3 session_0113GBaB1ruGEob2ftxAXLds / セイトンくん2 session_0113GBaEbzKMDuDBDP5PFFqf / ダン session_0113GBaB9HdCUBQHNDwwi3Wm / マトメくん session_0113GBaFDmcv4uhGHobMz5nF / シラセくん5 session_0113GBaEnxss2NCT6N7cboA3 / ジンくん4 session_0113GBaDeSsfQxhVVHcCUnLy / オンガクくん4 session_0113GBaEG1HMX66JmLxNheUr / トリヤくん session_0113GBaC6wmL4iSEzUtcTR9Y / アワセくん session_0113GBaBs5axLmCo8oAN9ibQ
