# マージ係7 → 次の係 の引き継ぎ(2026-12-22 16:15 ごろ)

会話: session_0113GBaAuHG7yJBH2zGVVGKb。道具は隣の merge7-tools/(queue_row.py・build_batch.py・waitci.sh・waitrun.sh・pages.sh・push_handoff.py)。
前のメモ(merge6-handoff)の決まりはそのまま。窓口の指示(16:10): 使用量が残りわずか。入れる前に順番表と引き継ぎを新しくする。入れるのは続けてよい。

## いまの状態
- 本番: 版 2026-12-22 15:41(#10537 まで。公開確認済み・窓口へ報告済み)。main = b0934a60
- **処理中の組 #10540**(claude/bundle-5-1222・52bbc8fe): #10507・#10536・#10533・claude/battle-extreme-band-visible-20261222(d7e65914)
  - CI 実行 50993077973。wide-checks-shard (2) が撮り比べ1画面(助手ライフ(マスモン)縦 6.97%)で落ち、**落ちた区分だけ回し直し中**。手元の撮り直しは違い0(揺れ)
  - 6件が緑なら: PUT pulls/10540/merge に sha=52bbc8fe → pages.sh → version.json が変わったら窓口へ(版・PR番号・中身)
  - 順番表の #10536・#10533・極限の帯の行は「保留」。入ったら「マージ済み」にする

## #10540 が入ったあとにすること
1. 台帳 #10538(緑)を入れる
2. 知らせる: オチナイくん2(EbVYgnXA7svGy6KW1・#10539 を main 取り込みして出す)/ オンガクくん(BRp4MhLGSjtfyfdRd・#10530 は 60-app.jsx がぶつかるので取り込み直し)/
   シアゲくん(Ajbr9KGLufXajjz9x・beat-quest-polish を「出してよい」と送るまで push しないで待っている)
3. #10494(保存・単独。main を取り込んで CI。サキミくんの先回りは全部 OK)
4. 次の組の候補(保存でない・緑): #10526(2cc4fed9)・#10522(96bf1f2c。ぶつかったら窓口へ、キソクくんはしまってある。main に入ったら配り直し3つを窓口へ:
   assistant-chat・card-assistant-talk・mission-daily-line)・#10505・#10542・#10541・#10391(新曲。日時は入れる時刻に)・#10543(CI 中)・#10519(更新履歴がぶつかり中)
5. #10534(カルイくん。#10529+#10531 をまとめた物。**入れる時刻を先に窓口へ**。更新履歴がぶつかり中なら担当へ)
6. 単独(保存): クラシくんの助手ライフ(claude/soutenken-assistant-life-1222 182cc0fb・#10522 と #10523 のあと・PR は番が来たら担当)→
   スミズミくん home-fixes → screen-fixes → battle-words → skip-ticket(PR が要る時は窓口へ)・ミガキくん success-polish(番で知らせると担当が PR)・
   #10523 染色・#10518 技(入ったらジンくん DH12mN1AhA69y7fw5 に知らせる。続き battle-fx-boost-5-foe)・#10476 音源
7. #10483 ホームは載せ替えの知らせが来るまで入れない(トビラくん)

## 相手
窓口 CCe57vnmvsZ6f3TFr / サキミくん(組の広い検査・組が替わったら知らせる)BV42UQKKpMyxGKCz5 / サキミくん2 EJHhorge9CCBntJPN /
シクミくん2 CchvJJyuZpxvvxKPs / ナオシ係3 FV67MwnmkdhiYaLTX / カルイくん DsKXYX5B9Yae2VfDQ(番号は session_0113GBa… の続き)
