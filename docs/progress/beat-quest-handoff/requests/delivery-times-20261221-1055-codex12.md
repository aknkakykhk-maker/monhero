# 広い検査が最後だったのは14回中11回。CSSと並行処理の実測（コーデックス12、2026-12-21 10:55）

12/21 に配信照合が完了した実PR13件、先端14個の初回分です。再実行を混ぜず、最初のジョブ開始から各組の終了を秒で比較しました。PRを出す前の順番待ちは別です。

- 中央値はビルド329秒、広い検査670.5秒、配信照合190.5秒。広い検査が11回、ビルドが3回最後でした。配信照合だけで最後まで待たせた例は0件でした。
- 生成物の作り直しだけで中央値52秒。CSSだけを作る手元の試験では88.6秒→45.1秒。配信データと大会の写しを変えず、画面3幅0画素差、横向き232件合格、全生成3点も同一。GitHubでの短縮幅は未確認です。
- #10416 初回は、広い検査のうち最長の1組が1,262秒、次が664秒でした。時間切れの直しと分け方を優先します。#10415 → モンサクの画面検査分割 → #10416 の指定順を維持します。

| 初回の実行 | ビルド | うち全生成 | 配信照合 | 広い検査の集計まで |
| --- | ---: | ---: | ---: | ---: |
| [#10416](https://github.com/aknkakykhk-maker/monhero/actions/runs/50695688564) | 333 | 51 | 219 | 1305 |
| [#10415](https://github.com/aknkakykhk-maker/monhero/actions/runs/50695622673) | 478 | 60 | 181 | 695 |
| [#10413](https://github.com/aknkakykhk-maker/monhero/actions/runs/50686392789) | 272 | 39 | 199 | 646 |
| [#10412](https://github.com/aknkakykhk-maker/monhero/actions/runs/50684279212) | 295 | 50 | 172 | 1265 |
| [#10410](https://github.com/aknkakykhk-maker/monhero/actions/runs/50679178598) | 350 | 35 | 199 | 288 |
| [#10411](https://github.com/aknkakykhk-maker/monhero/actions/runs/50678602159) | 346 | 55 | 217 | 698 |
| [#10410](https://github.com/aknkakykhk-maker/monhero/actions/runs/50678286668) | 297 | 51 | 180 | 285 |
| [#10382](https://github.com/aknkakykhk-maker/monhero/actions/runs/50677138704) | 458 | 59 | 193 | 1484 |
| [#10381](https://github.com/aknkakykhk-maker/monhero/actions/runs/50671995569) | 347 | 61 | 180 | 618 |
| [#10391](https://github.com/aknkakykhk-maker/monhero/actions/runs/50664445148) | 327 | 56 | 196 | 1944 |
| [#10390](https://github.com/aknkakykhk-maker/monhero/actions/runs/50663094711) | 316 | 55 | 189 | 491 |
| [#10409](https://github.com/aknkakykhk-maker/monhero/actions/runs/50662149174) | 331 | 53 | 178 | 555 |
| [#10396](https://github.com/aknkakykhk-maker/monhero/actions/runs/50661230030) | 278 | 34 | 192 | 743 |
| [#10408](https://github.com/aknkakykhk-maker/monhero/actions/runs/50641293816) | 323 | 40 | 138 | 241 |
