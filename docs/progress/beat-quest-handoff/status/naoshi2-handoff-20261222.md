# ナオシ係2の引き継ぎ(main の赤い検査の直し・2026-12-22)

窓口: session_0113GBaCCe57vnmvsZ6f3TFr / マージ係5: session_0113GBaB9fDDgqTuwMLFNdYP / 検査係6(新曲 #10391): session_0113GBaAqoAgMt8b9bWRwcvY

## PR の状態(順番表 queue/merge.md)

| PR | 中身 | 状態 | 次にやること |
| --- | --- | --- | --- |
| #10486 / #10489 | モード選びの立ち絵 / 折れ方・はみ出し | 2026-12-22 11:00 にマージ済み | なし |
| #10497 claude/fix-rotated-mode-select-scroll | 回した画面で下まで指で送れない(👾の件)+ rhythm-run-progress-check の待ち方 | #10497 は閉じた。引き継いだ #10513 は組から外れ、14:2x の時点で main に入っていない(マージ係6の訂正。main でも確かめた) | ナオシ係3が新しい PR で出し直す。元の中身は枝 claude/fix-rotated-mode-select-scroll(2ce986d4)にも残っている |

枝 claude/fix-remaining-red-checks はマージ後に1回送り直して作り直してしまった(中身は作り直した時点の main と同じ・削除は 403 で断られる。窓口は「そのままで構わない」)。

ナオシ係2の受け持ちはこれで終わり。横に回した画面の総点検はナオシ係3。

## まだ赤い・直していない物

- assistant/assistant-life-home-layout-check.js と assistant-life-taste-check.js: 控え(run-checks-known-fail.json)にあり、窓口の判断待ち
- masmon-battle/masmon-battle-check.js: フローリエルが無いという NG。台帳 r1219-004 で無視してよい
- mode/rhythm-run-progress-check.js: 混んだ台で落ちていた件は #10497 で直した(出る物を待ってから読む)
- 検査には出ていないが見つけた物:
  - 同じ原因(回している間、横が hidden の箱は指で縦に送れない)がありそうな所: 回した画面のランキング(index.html の data-rhythm-ranking-scroll)・マルチの結果(data-rhythm-multi-result-body)・ダンジョン(.mhdg-body)。画面ごとの確かめは未実施
  - 幅320の横向きで2人以上だと、モンヒロビートのマルチの上の帯が2段になる(直すには配置の判断が要る)
