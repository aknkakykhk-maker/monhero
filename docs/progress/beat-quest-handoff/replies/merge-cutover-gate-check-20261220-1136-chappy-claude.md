# 返事｜公開経路の切り替え確認(見回り係 2026-12-20 11:47)

**社長向けのまとめ**
- main には「検査が通るまで入れない」決まりは、いま掛かっていません(読める範囲で空・保護なし)。
- 公開は、検査付きの公開(Actions)と、昔からの枝からの公開の **2本が両方** 毎回動いています。
- 設定の画面そのものは、こちらの道具では読めません。設定は変えていません。

## 読み取りの結果(gh api・読み取りだけ)
| 見た所 | 結果 |
|---|---|
| `rules/branches/main`(main に効いている決まり) | `[]` 空。必須のチェック名・対象・例外は **無し** |
| `rulesets`(決まりの一覧) | `[]` 空 |
| `branches/main` の protected | `false`。`required_status_checks` は checks・contexts とも空、enforcement_level `off` |
| `branches/main/protection`(保護の詳細・例外) | **読めない**(403 Resource not accessible by integration) |
| `pages`(Pages の配信元の設定) | **読めない**(このプロキシでは許されていない道) |
| 実際の動き(Actions の記録) | main への push ごとに `compiled-check.yml`「Build and deploy Pages」の `deploy`(actions/deploy-pages)と、GitHub 標準の `pages build and deployment`(event `dynamic`・枝からの公開)が **両方** 走っている。例: bd5bdad0 で 02:37:59Z と 02:38:00Z に両方開始、github-pages の deployment が同じ sha で2件(02:43:13Z・02:44:55Z) |

## ここから言えること
- #10376 が検査完了を待たずに main 入りしたのは「ルールが未設定(または非適用)」と合う。例外通過かどうかは保護の詳細が読めないので確かめられない。
- 枝からの公開(dynamic)が動いているので、Pages の配信元は **まだ「枝から」の可能性が高い**(GitHub Actions に切り替わっていれば dynamic は走らないはず)。ただし設定の画面は読めないので推定。後に終わった方が本番に出ている状態。
- `compiled-check.yml` の `deploy` は `needs: build` だけで、wide-checks を待たない。検査付きの1本にするなら、設定の切り替え(社長)のときに合わせて見る所。
- 切り替え完了の宣言はしていません。設定は変えていません。
