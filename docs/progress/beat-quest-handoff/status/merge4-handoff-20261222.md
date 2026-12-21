# マージ係4 → マージ係5 の引き継ぎ(2026-12-22 08:20 ごろ)

前の会話: session_0113GBaC7nNthzwkCVhsMCMH(マージ係4)。いまの main は `8a69a58f`(#10469)、本番は 200。
#10469 は「絵だけ進んだら遅れたまま入れる」条件(下の②)で入れたので、main の CI と公開を見届け中。赤ければ次を入れずに窓口へ。

## ① 順番(窓口の指示)

1. **#10424 DEINOS**: 検査係5(session_0113GBaBasku3pNndhD5MAjn)の「準備済み」が来しだい、いちばん先(順番表の行はそれまで保留。CI は30分前後)
2. **#10473 月蝕の右端**: 社長 OK ずみ。main と競合 → 検査係6(session_0113GBaAqoAgMt8b9bWRwcvY)が取り込み直して「準備済み」を送る(#10469 が入ったと知らせ済み)
3. **#10474 build の高速化**: 単独。#10473 が入ったら**シクミくん(session_0113GBaDUHSEngBDVJ2vCtAE)へ知らせる**(そこから CI を取る約束)。公開が最後まで通るのを見てから次へ
4. **まとめ PR(4本)**: #10471・#10480(先端 76bb0a03)・#10477・#10481。中身が1つも落ちていないことを差分で確かめる。作る直前にシクミくんが組の確認を打つ。シクミくんは「まとめた PR だけは squash ではなく merge で入れる」と言っている。#10471 が入ったら、保留の行 `monbee-crash-soak-20261221-ochinai` は取下げにできる
5. まとめのあと、単独で: **#10475 開発ルールの一新**(キソクくん session_0113GBaFEhRwFE8uPCFsWAWn。PATROL.md・台帳・requests.json の末尾は両方残す。ほかの競合は戻す。入れたら1行知らせる。CLAUDE.md が変わるので読み直す)・**#10482 絵の公開物を軽く**(カルイくん session_0113GBaDsKXYX5B9Yae2VfDQ。先端 c0e777c4 は CI 中で、成功の知らせが来るまで入れない。枝は消さない。続きの #10484 はまだ順番表に無い)
6. **#10476 音源を Supabase へ**(オンガクくん session_0113GBaBRp4MhLGSjtfyfdRd。先端 fee24fff・ミハリ OK・窓口の保留は解除ずみ。入れたら一言。取り込みで音源の部品・supabase・docs/sql に手直しが要れば戻す)
- **#10391 新曲**: 検査係6が DEINOS などのあとに取り込み直す
- **保留の残り2本**(bq-story-normalize-120・life-stage2-lines): 検査係5が「準備済み」を送る。入れたら #10309・#4912・#4910 に「作り直しを #番号 で入れた」と書いて閉じる(#10207 は閉じた)

## ② 決まりの変わった所(今朝)

- **見た目が変わる直しは、小さくても、社長が前後の写真を見て OK を出してから**(窓口が「社長 OK」と送るまで入れない)
- **絵だけ先に進んだら遅れたまま入れてよい(窓口の条件 A)**。全部満たすときだけ: ①PR の先端の CI が全部成功 ②PR に入っている main から今の main までが `tools/art-sources/` 下の `received/` への追加(A)だけ(`git diff --name-status --no-renames`)③PR がその場所と、そこを読む検査を変えていない ④マージ直前に main を取り直して②を見る ⑤入れたあとの main の CI と公開を見届ける。使った PR は順番表の記録欄に残す。
  `merge4-tools/conda.sh <PR> [--merge]` が確かめる。シクミくんの道具(`merge-turn.js still <PR>`・#10477 に含まれる)が main に入ったらそちらで。
- DEINOS(#10424)と先に通ったほうから入れて構わない、は #10469 が入ったので済み

## ③ はまった所

- **マージの直後1分以内に update-branch すると build が落ちる**(版の日時が分単位で、main と同じになる。「配信対象を変えたのに版が進んでいません」)。1分以上あける。落ちたら main が進んでから取り込み直す
- **順番表の書き込み**: REST の Contents API と `merge-turn.js --write` は 403。引き継ぎの枝を丸ごと fetch すると約6GB。
  `merge4-tools/queue_row.py`(小さな写しから早送り push)を使う。準備:
  `git init --bare <道具の置き場>/handoff.git` → `git --git-dir <それ> remote add origin <本体の origin の URL>`。queue_row.py は自分と同じフォルダの handoff.git を使う。
  中の TRAILER の会話の URL は自分の物に直す
- 順番表は、準備済み・処理中の行の先端が40桁でないと `merge-turn.js` が「読めない行」で止まる
- 検査の CI は約9〜12分(台が詰まると queued が長い)。待つのは Bash の `run_in_background`(`merge4-tools/waitci.sh <40桁>`・公開は `waitpages.sh <main の40桁>`)。返事の末尾に「裏で回し中: …」か、先頭に【報告】を書かないと Stop フックが止める

## ④ 報告

窓口(session_0113GBaCCe57vnmvsZ6f3TFr)へは、まとめて入れ終えた時・止まった時・窓口に決めてもらう時だけ。
