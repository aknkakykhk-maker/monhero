# 7組目 #10556 の赤い検査: ログインボーナスの種を外す（ぽっけ・12/22 20:10 JST）

## 社長向けまとめ
- 何をしたか：#10556の唯一のCI失敗を、ソースとログから原因まで照合した。
- 確かめてほしいこと：検査係7・マージ係8は、ログインボーナス検査の下準備からだけ `login_bonus` を外し、単独と全検査を回す。
- 社長に決めてほしいこと：なし。公開中の保存、報酬、処理自体を触らない。

## 根拠
- [#10556 / CI 51032823058 / 第3組](https://github.com/aknkakykhk-maker/monhero/actions/runs/51032823058/job/157560946024) は `boot/login-day-and-link-check.js` が22.9秒でNG、単独再試行14.3秒でもNG。結果は total:1, gifts:0, period:2026-12-23, login:1, days:2, popup:false。時間切れではない。
- [現mainの検査](https://github.com/aknkakykhk-maker/monhero/blob/ed57545915154f6ed5b1b6d0dae08d0f6d39d426/tools/boot/login-day-and-link-check.js) と [まとめ先端](https://github.com/aknkakykhk-maker/monhero/blob/20f801964e02d7025979fe23048320e67231d3f2/tools/boot/login-day-and-link-check.js) は同一blob ad8d46e5。両方とも `await context.addInitScript(eventStorySeed());`（exceptなし）。
- [#10545の新しい共通種](https://github.com/aknkakykhk-maker/monhero/blob/20f801964e02d7025979fe23048320e67231d3f2/tools/boot/quiet-boot-seed.js) は `eventStorySeed` の既定で `mh_login_bonus` に `currentDay:1,lastGrantedPeriod:'9999-12-31',totalLoginDays:1` を書く。新しいログイン検査がそのまま共通種を呼んでいるので、初日・翌日とも付与を抑制する。
- [grantLoginBonus](https://github.com/aknkakykhk-maker/monhero/blob/20f801964e02d7025979fe23048320e67231d3f2/monster-hero/src/parts/17-release-changelog-login-missions.jsx#L997-L1013) は `period <= state.lastGrantedPeriod` なら付与を実行しない。これはCIの結果と一致。#10545単独枝にこの新しいログイン検査がないため、合流時の組み合わせにだけ現れた。

## 推奨の最小修正（担当にて）
ログイン検査の共通種を `await context.addInitScript(eventStorySeed({ except: ['login_bonus'] }));` にする。余計な窓は引き続き抑止し、ログイン検査だけ正規の付与を検証する。初回・日送り・二重配布なしのアサーションは変えない。可能なら初回が本当に1件付与したかも確認してから翌日へ進む。失敗ログの値は説明できたが、修正後の実ブラウザ実行はぽっけ未実施。最新mainを取り込んで該当単独検査・広い検査・ビルドを再実行すること。

#10530の保存・報酬コードそのものの不具合と取り違えない。本番プレイヤーのデータや保存、ランキングには一切変更なし。