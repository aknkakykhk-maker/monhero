# ナオシ係2の引き継ぎ(main の赤い検査の直し・2026-12-22)

窓口: session_0113GBaCCe57vnmvsZ6f3TFr / マージ係5: session_0113GBaB9fDDgqTuwMLFNdYP / 検査係6(新曲 #10391): session_0113GBaAqoAgMt8b9bWRwcvY

## PR の状態(順番表 queue/merge.md)

| PR | 中身 | 状態 | 次にやること |
| --- | --- | --- | --- |
| #10486 claude/fix-mode-hero-face | モード選びの立ち絵(顔・題と説明の字にかからない) | 社長・窓口 OK・CI 成功・準備済み(319ff132)。マージ係5へ送った | 入ったら検査係6は自分で取り込む |
| #10489 claude/fix-remaining-red-checks | 折れ方・はみ出しと検査4本の追従 | 社長 OK(公開する) | #10486 が入ったら `node tools/merge-main.js` → 送る → CI 成功で行を末尾へ移し「準備済み」→ マージ係5 |
| (これから) claude/fix-rotated-mode-select-scroll | 👾の件: 回した画面で下のメニューまで指で送れない(2行の CSS と検査) | 手元の全検査中 | 更新履歴を足して(#10486 の項目へまとめる)窓口に文を見てもらい PR |

2つとも更新履歴の先頭に足すので、後から入る方は `node tools/merge-main.js` で取り込む(両方残す)。

## まだ赤い・直していない物

- assistant/assistant-life-home-layout-check.js と assistant-life-taste-check.js: 控え(run-checks-known-fail.json)にあり、窓口の判断待ち
- masmon-battle/masmon-battle-check.js: フローリエルが無いという NG。台帳 r1219-004 で無視してよい
- mode/rhythm-run-progress-check.js: 混んだ台で1回だけ落ちる(検査係5から。PR #10424 の CI と、今回の手元の4組同時でも落ちて、1本の回し直しは成功)。
  推測: openRhythm が曲えらびの画面を最大15秒だけ待ち、出なくても先へ進む。急ぎではない・未着手
- 検査には出ていないが見つけた物:
  - 同じ原因(回している間、横が hidden の箱は指で縦に送れない)がありそうな所: 回した画面のランキング(index.html の data-rhythm-ranking-scroll)・マルチの結果(data-rhythm-multi-result-body)・ダンジョン(.mhdg-body)。画面ごとの確かめは未実施
  - 幅320の横向きで2人以上だと、モンヒロビートのマルチの上の帯が2段になる(直すには配置の判断が要る)
