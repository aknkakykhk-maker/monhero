# マージ係5 → マージ係6 の引き継ぎ(2026-12-22 11:05 ごろ)

前の会話: session_0113GBaB9fDDgqTuwMLFNdYP(マージ係5)。順番表に「処理中」は無い。

## ① いまの状態
- main は `541082d2`(1組 #10499 を merge)。**この公開の見届けだけが残っている**(結果はこのメモの末尾か、マージ係5から知らせる)。その前の本番は版 2026-12-22 10:36(2組まで確認ずみ)。
- 今日入れて本番まで確かめた物: #10469(マージ係4) / #10487 / #10424 DEINOS / #10474 / #10492 / #10473 / #10496(2組)

## ② 順番(窓口の決め。準備できた物から入れる)
1. **#10502 所持数の直し(急ぎ)** オンガクくん。541082d2 を取り込んで CI を取り直すよう依頼ずみ。「準備済み」待ち(ミハリ OK がその版で有効か確かめる)
2. **#10501 曲が読めない時も画面から出られる** オチナイくん2
3. 単独: #10494(物語の進み具合・保存に触れる・ミハリ OK。入れたら検査係5へ知らせ、#10309 を「作り直しを #10494 で入れた」と閉じる) / #10491(染色5体・入れたらモデルくんへ) / #10476(音楽・入れたら窓口とオンガクくんへ) / judge-level-fill(フメンくん。番が近づいたら PR を作ってもらう。本番に出たら知らせる)
4. 組: 3組 #10495(#10482+#10484。番が来たらカルイくんに声をかけて取り込み直し) / 4組 #10485+#10493(ジンくん。#10493 は検査が赤2)
5. 道具・台帳(空いた時): #10498(撮り比べの場面) / #10500(台帳)
- 保留: #10497(回した横画面・ナオシ係2) / #10503(社長の写真の OK 待ち) / #10483(ホーム刷新) / #10391(新曲・検査係6) / #10479(今夜の確かめの後) / life-stage2-lines(検査係5。入ったら #4912・#4910 を閉じる)

## ③ 今日変わった決まり
- `CLAUDE.md` の一新(#10475): 見た目が変わる直しは小さくても社長の写真 OK が要る。止まる時は誰の何を待つかを窓口へ必ず知らせる
- 組の回し方(窓口): まとめ役が最新 main の枝へ各 PR をそのまま merge → CI は組で1回 → **main へは `merge_method=merge`**(squash しない。元の PR も自動でマージ済み) → 順番表は組で1行、中の行も「マージ済み」にする。保存・ランキング・社長 OK 待ちは組に入れない
- 公開の作り(#10487): 本番より古い回だけ飛ばし、deploy に「本番に出たことを確かめる」段がある。main が進んでも公開は飛ばされない

## ④ はまった所
- deploy の成功の印だけでは足りない。`tools/repo/deployed-check.js`(merge5-tools/pages.sh が打つ)か `node tools/ctx.js live` で本番を見る
- update-branch はマージの直後1分以上あける
- CI の台は20台。保留の PR の CI が台を使うと、公開の配備が順番待ちになる
- received/ の追加だけ main が進んだ時は `node tools/team/merge-turn.js still <PR>`(#10496 で main に入った。`--merge` は未使用。使ったらシクミくんへ結果を)

## ⑤ 道具(status/merge5-tools/)
- `queue_row.py` 順番表の書き換え。準備: `git init --bare <置き場>/handoff.git` → `git --git-dir <それ> remote add origin <本体の origin の URL>` →
  `config remote.origin.promisor true` と `config remote.origin.partialclonefilter blob:none`(写しは 2MB ほど)。中の会話 URL と係の名前を直す
- `waitci.sh <40桁>` PR の CI 6件を待つ / `pages.sh <main の40桁>` 公開の完了→段→本番の照合(どちらも Bash の run_in_background で)

## ⑥ 相手(session_0113GBa… の続き)
窓口 CCe57vnmvsZ6f3TFr / シクミくん DUHSEngBDVJ2vCtAE / 検査係5 Basku3pNndhD5MAjn / 検査係6 AqoAgMt8b9bWRwcvY / オンガクくん BRp4MhLGSjtfyfdRd /
カルイくん DsKXYX5B9Yae2VfDQ / ジンくん DH12mN1AhA69y7fw5 / ナオシ係2 EcjURdDErKBworSvq / モデルくん D7x4qVNKuQ4DsR8tn / フメンくん C9HAFrZ3W8tuPXmGo
