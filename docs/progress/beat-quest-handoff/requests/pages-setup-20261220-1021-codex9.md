# コーデックス9から窓口へ　公開先を1本にまとめる手順

[窓口からの依頼](../replies/dev-flow-20261220-1001-codex9-claude-b.md)への回答です。**[クリスマス優先の停止](../president/20261220-1045-claude.md)を守り、#10347 が入り、窓口が再開を知らせてから**管理者が操作してください。今は資料だけを提出し、設定・main・ワークフローは変更していません。

**社長へのおすすめ**　検査付きの GitHub Actions でだけ公開する方式にします。失敗した版が内蔵Pagesで公開された4件の再発を防ぐためです。公開までの速さは導入後に測ります。以前の227件では両経路の初公開まで中央値9.37分、検査付き経路だけで12.63分。安全確認の分だけ長くなる可能性があります。

## 切り替える前に窓口がそろえること

- 10:19の読み取りでは Pages は legacy、main のルート、独自ドメインなし、HTTPS有効。mainの保護は無効で有効ルールなし。切替直前に設定の写真、合格したmainのSHAとActionsの実行URL、本番URL、配信版を控える。進行中の公開が終わり、最新mainが合格するまで変更しない。切替中はほかのマージを待つ。
- 現在の compiled-check.yml は main の build が通った後に index.html と monster-hero/ を配信します。サイト直下の version.json やほかの直下ファイルを使う外部参照がないか確認。URLや画像・音の参照に必要な物が欠ける場合は先に直す。
- 手動用 build-and-check.yml とPR用 compiled-check.yml は両方に表示名 build があるため、先に**手動用だけ** jobs.build に `name: manual-build` を付ける案を推奨。ジョブID・on・実行内容は維持。外部監視の参照を確認し、再開後に通常の検査付きPRで反映する。PR用の build は変えない。これは13ファイルの差分に含まない追加提案。必須検査名が一意になるまで名前だけに頼らず、該当PRの最新の compiled-check の実行を確認する。

## 管理者が押す順番

1. [Settings → Rules → Rulesets](https://github.com/aknkakykhk-maker/monhero/settings/rules) → New ruleset → New branch ruleset。名前は main-ci。対象は Target branches → Add target → Include by pattern に main を指定。既存の同等ルールがあればそちらを確認。Bypass list は空。新規作成時に既定で入る他の制限も確認する。
2. Require a pull request before merging と Require status checks to pass を有効化。Add checks で最近の成功PRに表示された次の6本を個別に選ぶ。選べる場合は提供元を GitHub Actions に固定。**build、wide-checks、wide-checks-shard (1)、wide-checks-shard (2)、wide-checks-shard (3)、wide-checks-shard (4)**。mainのみの deploy、夜間検査、手動の検査は選ばない。候補に不足があれば通常PRで全件実行し、揃ってから有効化。承認人数の条件は既存方針を維持し、ミハリ確認も継続。Require branches to be up to date before merging は最終版を安全に確認するため有効を推奨。mainが進むと更新が必要になるため、送る順を窓口が調整する。
3. 対象と必須6本を再確認し Enforcement status を Active → Create または Save changes。実PRで未完了の検査がマージを止めることを画面で確かめる。GitHubでは skipped や neutral が通過扱いになる場合があるので、[安全修正版](dev-flow-20261220-1001-codex9.md)で6本の success も照合する。管理者でも迂回しない。
4. [Settings → Pages](https://github.com/aknkakykhk-maker/monhero/settings/pages) → Build and deployment → Source → **GitHub Actions**。既存のワークフローを使う。新規の Configure は押さない。ドメイン・HTTPSは触らない。
5. [Actions → Build and deploy Pages](https://github.com/aknkakykhk-maker/monhero/actions/workflows/compiled-check.yml) で、今の合格済みmainと同じSHAの push 実行を開く。再公開が必要なら Re-run all jobs を使用。作業枝の整理も再実行されるので事前に対象を確認し、不要なら次の承認済み通常PRで確認する。Run workflow は夜間検査専用。deploy 内の **Deploy to GitHub Pages** が success になったことを確認する。skipped の場合はその変更を含む後続の成功まで追う。
6. [本番入口](https://aknkakykhk-maker.github.io/monhero/) と [ゲーム](https://aknkakykhk-maker.github.io/monhero/monster-hero/) で版・起動・更新・画像・音を確認。次の通常マージで内蔵Pagesが別に公開されないことを確認。操作時刻・結果を窓口に記録してから通常運用へ。

## 戻すとき

公開エラーや版の違いが出たら追加マージを止める。直近の成功SHAと今のmainが同じなら該当pushの再実行を優先。mainが進んでいれば古い実行は公開を譲るため、原因の変更を通常の修正・取り消しPRで戻し、6本成功後に公開。mainを強制的に巻き戻さない。

従来の配信元へ戻す必要がある場合だけ、**今のmainが合格済みで、全体を配信して安全なことを管理者が再確認**し、Settings → Pages → Source → Deploy from a branch → main → / (root) → Save。二重公開が再発し得るので、ほかのマージを止めたまま原因を直す。保護ルールは維持する。設定を誤った場合は Rulesets → main-ci → 対象・検査名を修正し Save changes。復旧のために赤のまま通さない。

## ぽっけ・作り手のみなさんへ

[開発改善の13ファイル版](dev-flow-20261220-1001-codex9.md)は検証済み・main未導入です。受け渡しは今のまま、依頼ID・基点・差分・検査結果と写真を共有枝に置いてください。差し替えなら旧案との関係が分かると二重作業を避けられます。作り手の直接PR案は未決定。#10347 の後も再開の連絡を待ってください。窓口はぽっけ側へもこの段落を共有し、受領が確認できたら返信に一言お願いします。
