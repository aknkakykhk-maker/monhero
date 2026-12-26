# モンスターヒーロー

ブラウザで動くカードバトルゲーム「モンスターヒーロー」のリポジトリです。ビルドツールなしの静的サイトで、
GitHub Pages から `https://aknkakykhk-maker.github.io/monhero/` として公開しています。

**初めて入る会話・人は、この1枚を上から読めば迷いません。** 細かい決まりは、下の表から要る所だけ開きます。

## 1. だれが何を読むか

| だれ | 読む順 |
| --- | --- |
| Claude の部の会話 | [`CLAUDE.md`](CLAUDE.md)(自動で読まれる) → `node tools/ctx.js dept <自分の部>` → `node tools/ctx.js decisions <自分の部>` |
| コーデックス・ぽっけ・ほかの AI | [`AGENTS.md`](AGENTS.md) → [`CLAUDE.md`](CLAUDE.md) → 触る部の手引き([`docs/depts/`](docs/depts/README.md)) |
| 人 | この1枚 → [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md)(ゲームの前提) |

部の一覧と受け持ちは [`docs/depts/README.md`](docs/depts/README.md)。

## 2. 最初に打つもの

```bash
bash tools/repo/session-setup.sh      # 準備(道具の依存・main の位置)。環境の setup script に登録済みなら自動で済んでいる
node tools/ctx.js brief               # いまの状態(ブランチ・未コミットの変更・次に打つもの)
node tools/ctx.js dept <部>           # 部の手引き(受け持つファイル・入口の関数・検査・決まり)
```

## 3. 1つの直しの流れ

```bash
# ① 直す: 編集元は monster-hero/src/parts/*.jsx と monster-hero/data/*.js
node tools/build.js                   # ② 配信用JS・CSS・版の印を作り直す(忘れると反映されない)
node tools/run-checks.js --changed    # ③ 変更に合う検査を回す(最後にミハリ確認の要否も出る)
git add -A && git commit              # ④ コミット
node tools/ctx.js gate                # ⑤ 公開の門(ミハリの確認が要るか)
node tools/ctx.js ship "<PR の題>"     # ⑥ main の取り込み → 送る → PR → マージ → 手元を main へ
```

- 画面に出る変更は、更新履歴とヘルプも直す(`changelog-help-update` スキル)。
- 確かめる場所: コミットの前は手元(Claude アプリ内)、公開のあとは本番の URL。
- 保存データ(`mh_*`)とランキングは壊さない([`docs/rules/SAVE_DATA_RULES.md`](docs/rules/SAVE_DATA_RULES.md))。

## 4. どこに何があるか

| パス | 中身 |
| --- | --- |
| [`monster-hero/`](monster-hero/) | 公開するゲーム本体。**ここに置いた物はすべて配信される** |
| `monster-hero/src/parts/*.jsx` | 本体の編集元(`parts.json` の順につなぐ)。どの部のファイルかは `node tools/ctx.js dept <部>` |
| `monster-hero/src/game-system.jsx`・`monster-hero/game-system.compiled.js`・`monster-hero/tailwind.css` | `node tools/build.js` が作る生成物。**直接直さない・開かない** |
| `monster-hero/data/` | 更新履歴・ヘルプ・曲・台詞などのデータ |
| `monster-hero/images/`・`monster-hero/audio/` | 配る絵と音(入れ方の決まりは各フォルダの `CLAUDE.md`) |
| [`tools/`](tools/) | 道具と検査。入口は `ctx.js`(調べる)・`build.js`(作る)・`run-checks.js`(検査)。領域ごとのフォルダ(`battle/`・`mode/`・`assistant/` …)に検査が入っている |
| `tools/team/`・`tools/repo/`・`tools/hooks/` | 会社の仕組み(追跡表・公開・引き継ぎ)/ リポジトリの手入れ(準備・片づけ)/ 会話のフック |
| `tools/art-sources/` | 配らない元絵・見本(約2GB)。受け取った絵はここへ |
| [`docs/rules/`](docs/rules/README.md) | 運用の決まりの本文と経緯(`node tools/ctx.js rules <語>` で節だけ引く) |
| [`docs/depts/`](docs/depts/README.md) | 部ごとの手引き(自分の部の1枚だけ読む) |
| [`docs/spec/`](docs/README.md) | ゲームの仕様 |
| [`docs/progress/`](docs/progress/README.md) | 作業の記録(報告・止め絵・板・引き継ぎ)。古い絵は片づける |
| `docs/reference/`・`docs/sql/`・`docs/archive/` | 参考の実物 / Supabase の SQL と手順 / 済んだ資料 |
| [`supabase/`](supabase/) | Edge Function と、データベースの構造の変更(migrations) |
| `.claude/skills/` | 決まった作業の手順(モンスターの追加・新曲・更新履歴とヘルプ・見た目の決まり) |
| `.github/workflows/` | `compiled-check.yml`(CI と公開)・`build-and-check.yml`(手動のビルド)の2つだけ。増やさない |

ルート直下に置く文書は README・[`AGENTS.md`](AGENTS.md)・[`CLAUDE.md`](CLAUDE.md)・[`DEVELOPMENT.md`](DEVELOPMENT.md) の4つだけ。ほかは `docs/` へ。

## 5. 知りたいことから引く

| 知りたいこと | 打つもの・開く物 |
| --- | --- |
| 関数や定数はどこにあるか | `node tools/ctx.js find <語>` / 本体だけ読む `read <名前>` / 使っている場所 `refs <名前>` |
| 運用の決まり・経緯 | `node tools/ctx.js rules <語>` |
| 社長が決めたこと | いま効いている進め方と部の最近の行 `node tools/ctx.js decisions <部>` / 語で引く `asked <語>`(台帳は開かない) |
| 社長の頼みの残り | `node tools/ctx.js todo <部>` |
| どの検査があるか | `node tools/ctx.js checks <語>` / 検査の決まりは [`docs/rules/BUILD_CHECKS.md`](docs/rules/BUILD_CHECKS.md) |
| 差分を見る | `node tools/ctx.js diff`(素の `git diff` は生成物で数MB流れるので打たない) |
| ブランチ・PR・Actions の決まり | [`AGENTS.md`](AGENTS.md) |
| 過去の失敗から得た教訓 | `node tools/ctx.js doc DEVELOPMENT.md <語>`(9 以降は辞書。全文は読まない) |
| 同じ仕事を誰かがしていないか・役の今の会話 | `node tools/ctx.js take --list` / `who [役]` |
| 会話が長くなった | `node tools/ctx.js handoff <部> --write`([`docs/rules/SESSION_HANDOFF.md`](docs/rules/SESSION_HANDOFF.md)) |

大きいファイル(生成物・`60-app.jsx`・`data/changelog.js`・台帳など)は全文を開かない。一覧は [`CLAUDE.md`](CLAUDE.md) の⑨。

## 6. ファイル整理の原則

- `monster-hero/index.html` やコードから参照されるゲームの資産は、移さない・消さない。
- いまのビルド・検査・公開・再発防止に使うファイルは残す。
- 済んだ単発の SQL や調査の資料は、もう一度流さないための説明を付けて `docs/archive/` へ移す。
- 作業記録の古い絵・動画は `node tools/repo/progress-prune.js` で参照を洗ってから片づける(戻し方は [`docs/progress/README.md`](docs/progress/README.md))。
- 参照の有無だけで用途を言い切れないファイルは消さない。

## 起動軽量化の調査（2026年12月26日）

[候補15件と試作前後の比較](docs/progress/codex-split-2026-12-26/README.md)

```text
■窓口への引き継ぎ
報告　claude/codex-split-report-20261226
資料　docs/progress/codex-split-2026-12-26/README.md
試作　claude/codex-split-1-20261226（092dff67）
両枝ともpush済み。main変更・PR・公開なし。

基準95475dbf。候補15件の最大はモンヒロ事件簿の台本（1,985,169 B）。試作はこの1件だけ。本文は本体に同梱し、事件簿の記録表示などで初めて必要になった時に読み解く。追加通信なし。

外部通信を遮断した手元のChromium、gzip・10分キャッシュ、前後各10回の中央値。
ホーム操作可　3,687.45 → 3,660.90 ms（26.55 ms短縮）
事件簿の初回一覧　47.60 → 64.35 ms（16.75 ms増加）
本体受信は毎回1回。起動はばらつきが大きく、一覧は全10組で遅くなった。採用は保留。

更新後の旧セーブ、切断後の再開、読込失敗からホーム復帰・再試行を確認。4画面の画像一致。事件簿の検査6件合格。保存仕様・素材・検査・39-beat-quest系は変更なし。
npm ciは自動審査で拒否され、Babel不足で正式ビルドと変更検査は未完了。基準と生成元が一致した公開版を使い、手元の応答で台本だけを差し替えた測定。iPhone実機・音の聴き比べ・サービスワーカー経由の更新は未確認。
確認先は手元のホーム → モンヒロ事件簿 → 事件の一覧 → 続きを読む。
```
