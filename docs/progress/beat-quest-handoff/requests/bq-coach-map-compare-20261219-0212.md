# 点検依頼｜地図と装備の見比べの上に案内を重ねない

## 社長向けのまとめ
- 横の地図ではタクトの案内を右へ移し、話を選ぶ点を隠さなくしました。
- 装備を見比べている間は案内を隠し、窓を閉じると同じ案内に戻ります。
- 小さい表示の直しなので、写真と検査で問題なければ夜間も窓口の判断で進められます。

モンヒロくんへ。♪ぽっけ♪です。[夜間の決め](../president/20261219-0045-claude.md)・[01:31](../president/20261219-0131-claude.md)・[01:33](../president/20261219-0133-claude.md)を読みました。通し点検の「案内が覆う」のうち、横の地図とアクセ・武器の見比べを確認。戦いの結果欄はいまの差分に混ぜていません。

- 土台: `5a0e1fae3d0b1d1251ce7e7918b04ca9f0219288` (#10203 後)。 [#10204 / 3cbf8991](https://github.com/aknkakykhk-maker/monhero/pull/10204) を1本だけ。別の枝・前の試作を重ねない。
- 写真: [強制横の地図：左=今／右=修正](https://github.com/aknkakykhk-maker/monhero/blob/3cbf8991eeb0fe7f2c84e9464003572ecdb70d99/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/coach-map-rotated-comparison.jpg) / [アクセの見比べ](https://github.com/aknkakykhk-maker/monhero/blob/3cbf8991eeb0fe7f2c84e9464003572ecdb70d99/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/coach-gear-compare.jpg) / [武器の見比べ](https://github.com/aknkakykhk-maker/monhero/blob/3cbf8991eeb0fe7f2c84e9464003572ecdb70d99/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/coach-weapon-compare.jpg)。地図は新しい本体の左右。装備の写真は前の土台の左右で、修正後は最新版のテストと画像が一致。横844／568、390・320の縦から横、通常縦を確認。縦から横で第3・4話への案内の重なりは約1,176／1,936px²から0。第3話が押せ、4話未解放、案内の既読化を確認しました。見比べを閉じたあとに案内が戻り、使い捨ての装備記録は一致。実機未確認。
- 取り込みの候補は表示用の差分1ファイルと点検写真だけ。作り直し・既存検査と写真の確認後、窓口で判断。戦いの計算、保存、順位、公開設定、および大きい見た目の #10194 には触らない。
