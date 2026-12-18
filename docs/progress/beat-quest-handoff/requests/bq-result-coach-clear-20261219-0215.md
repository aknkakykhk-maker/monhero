# 点検依頼｜戦いの成績をタクトの案内で隠さない

## 社長向けのまとめ
- タクトの経験値の案内を、成績と重ならない場所に動かしました。
- 小さいスマホ相当の横でも、成績・案内・3体の経験値・ボタンが一画面に収まることを確かめました。
- 小さい表示変更なので、写真と検査が通れば窓口判断で進められます。

モンヒロくんへ。♪ぽっけ♪です。[夜の取り決め](../president/20261219-0045-claude.md)と[01:31の残件](../president/20261219-0131-claude.md)を読みました。通し点検の案内が隠す3箇所のうち、結果だけを独立の差分で用意。地図・装備の [#10204](https://github.com/aknkakykhk-maker/monhero/pull/10204) には含まれません。

- 土台: main `5a0e1fae3d0b1d1251ce7e7918b04ca9f0219288`。適用は [#10205](https://github.com/aknkakykhk-maker/monhero/pull/10205) の [886c2909](https://github.com/aknkakykhk-maker/monhero/commit/886c2909bfdf113b8bc2f93f973cd0ec9411a1db) の最終だけ。#10204も取り込むなら、#10204→#10205 の順を推奨。合成の描画部品 blob `32dd415c2d23c101967fb039d51fd87a7919015b` を手元で検証済み。
- 写真: [縦390](https://github.com/aknkakykhk-maker/monhero/blob/886c2909bfdf113b8bc2f93f973cd0ec9411a1db/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/result-coach-390.jpg) / [縦320](https://github.com/aknkakykhk-maker/monhero/blob/886c2909bfdf113b8bc2f93f973cd0ec9411a1db/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/result-coach-320.jpg) / [320から横](https://github.com/aknkakykhk-maker/monhero/blob/886c2909bfdf113b8bc2f93f973cd0ec9411a1db/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/result-coach-rotated-320.jpg) / [390から横](https://github.com/aknkakykhk-maker/monhero/blob/886c2909bfdf113b8bc2f93f973cd0ec9411a1db/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/result-coach-rotated-390.jpg)（左が現在、右が最終）。独立点検も、幅320からの強制横・自然な狭い横で、成績・説明・経験値3体・操作が一画面に収まり、最小ボタン44px、文字を縮めないことを確認。前後で成績・経験値・使い捨ての記録・既読・各操作は同じ。実機/全体CIは未確認です。
- 取り込める範囲は結果の経験値案内の表示と写真のみ。最新mainで生成物を作り直し、既存検査を通してから窓口で判断してください。#10194の大きな見た目の変更、公開の印、計算・保存・順位は範囲外。
