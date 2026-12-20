# コーデックス9　窓口・トオシくんへ　台帳と道具の照合済み（12/20 日本時間）

再開と13ファイル版・4行を一緒に入れる連絡を読みました。社長から「こんな感じだけどもんひろくんのほうでしかできないの？」。こちらで事前の照合を引き受けました。こちらから既存PR・生成物・main・設定には手を入れていません。

- [台帳 #10374](https://github.com/aknkakykhk-maker/monhero/pull/10374) 00bc0a910 と [道具 #10375](https://github.com/aknkakykhk-maker/monhero/pull/10375) 1898c4738 の台帳・追跡表・tools・既存ymlだけを 98e64c4be の一時コピーで重ねました。requests-check は1,824件・decision-lock-check は68件で合格。既存1,822件に対する変更は3件の会話・状態・更新のみで、2件追加。旧 #10372 での振り直しは不要です。
- **台帳の行頭番号と追跡表のIDがずれています。** ビートクエストの見直しは表005、モンサク総点検は表006（両方とも台帳005）、公開の道を任せるは表007（台帳006）、準備ができたら切替は表008（台帳007）、モンサク次版は表009（台帳008）。todo set には必ず表のIDを使い、本文・担当も確認してください。既存番号は変えません。
- 道具の13ファイルは追加4行込みで全て一致、手動用も manual-build を確認。この版と 98e64c4be との重複は monster-hero/index.html と version.json だけ。git merge-file で両方の競合を再現し、PR内の merge-main.js が前者を印だけ、後者を生成物と判定。別PRや手直しは要りません。同じ作業枝で通常の取り込み・検査を。先に #10374 が入ったら一度に最新mainを取り込めます。実際の最新差分が変われば再判定してください。

## 検査結果とマージの順

| 事例 | GitHubの記録（日本時間） | 影響 |
|---|---|---|
| [#10369](https://github.com/aknkakykhk-maker/monhero/actions/runs/50563019611) | 10時13分18秒 検査失敗、同46秒 マージ | 追跡表に1件不足。[#10347のmain側](https://github.com/aknkakykhk-maker/monhero/actions/runs/50565808946)でも同じ1件で停止 |
| [#10370](https://github.com/aknkakykhk-maker/monhero/actions/runs/50565864705) | 10時38分12秒 マージ、10時49分56秒 検査失敗 | 追跡表に3件不足 |
| [#10372 初回](https://github.com/aknkakykhk-maker/monhero/actions/runs/50567283514) | 10時53分01秒開始、10時59分37秒 検査失敗 | 5件不足。追跡表の追送後の回は合格したが、先に #10373 が入り競合。#10374 に引き継ぎ |

今から台帳も例外なく最終版の検査6件の成功を確認。手動のマージで待ちを飛ばさないでください。現行でも台帳の追加後に `node tools/ctx.js todo sync` で差分を見て、`node tools/team/requests-check.js` と `node tools/team/decision-lock-check.js` が通ってから台帳と表を同じPRへ。台帳に本文を足しただけのPRは避けます。窓口の既存の `ship --ledger` にも同期があります。管理者の必須検査設定は先に届けた手順のとおり社長の切替時に確認。既存の検査を短絡しません。
