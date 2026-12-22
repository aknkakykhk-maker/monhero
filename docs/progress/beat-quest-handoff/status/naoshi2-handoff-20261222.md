# ナオシ係2の引き継ぎ(main の赤い検査の直し・2026-12-22)

窓口: session_0113GBaCCe57vnmvsZ6f3TFr / マージ係5: session_0113GBaB9fDDgqTuwMLFNdYP / 検査係6(新曲 #10391): session_0113GBaAqoAgMt8b9bWRwcvY

## PR の状態(順番表 queue/merge.md)

| PR | 中身 | 状態 | 次にやること |
| --- | --- | --- | --- |
| #10486 claude/fix-mode-hero-face | モード選びの立ち絵(顔・題と説明の字にかからない)。rhythm-multi-layout-check の赤 | 直して 9bf25844 を送った。手元 454/454・CI 待ち | CI 成功で行を末尾へ移して「準備済み」→ マージ係5・検査係6・窓口へ |
| #10489 claude/fix-remaining-red-checks | 折れ方・はみ出し(モンヒロビートの知らせ・MFバトルカードの台詞)と検査4本の追従 | CI 全部成功・保留(窓口の写真確認待ち。写真は status/naoshi2-red-wraps-20261222/) | 窓口の OK で同じく「準備済み」へ。更新履歴の文も窓口の確認待ち |

2つとも更新履歴の先頭に足すので、後から入る方は `node tools/merge-main.js` で取り込む(両方残す)。

## まだ赤い・直していない物

- assistant/assistant-life-home-layout-check.js と assistant-life-taste-check.js: 控え(run-checks-known-fail.json)にあり、窓口の判断待ち
- masmon-battle/masmon-battle-check.js: フローリエルが無いという NG。台帳 r1219-004 で無視してよい
- mode/rhythm-run-progress-check.js: 混んだ台で1回だけ落ちる(検査係5から。PR #10424 の CI と、今回の手元の4組同時でも落ちて、1本の回し直しは成功)。
  推測: openRhythm が曲えらびの画面を最大15秒だけ待ち、出なくても先へ進む。急ぎではない・未着手
- 検査には出ていないが見つけた物:
  - モード選びを回転 320×568 にすると「👾」のボタンが画面の外へ出る(main でも同じ。検査はこの大きさを測らない)
  - 幅320の横向きで2人以上だと、モンヒロビートのマルチの上の帯が2段になる(直すには配置の判断が要る)
