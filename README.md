# 助手ライフ　社長へ、1分で読めるまとめ

**おすすめは「今のふたり」。** 家を開いたら、まず一緒にいる2人の姿と「見る」。初回は1回で話が始まる良さを残し、毎日は贈り物・手紙・写真に2回以内で届く形です。

家の作り直しは[画面案](docs/progress/codex-life-2026-12-26/screens.md)まで。次の3つはこの枝で動きます。

- [贈り物](docs/progress/codex-life-2026-12-26/B.md)は、使う前に上がる量と残り回数を確認。2人の窓から引き合わせを1回で予約。
- [置き手紙](docs/progress/codex-life-2026-12-26/C.md)は、10人へ同じ言葉なら一覧から約39回→2回。1人だけ書き替え、お礼もまとめて。
- [アルバム](docs/progress/codex-life-2026-12-26/D.md)は風景24枚、配信分3.20MB。昔のチェキも押して拡大。

### 決めてほしい3点

1. **家の主役**　おすすめは[今のふたり](docs/progress/codex-life-2026-12-26/design/home-390.jpg)。写真帳は思い出へ、時間割は町へ。
2. **手紙の進め方**　おすすめは未送信の相手を選択済みにし、見本と合計を確認して送信。個別訪問も残す。
3. **公開順**　おすすめは贈り物 → 手紙 → 写真。家は初回の1画面から試す。

[3案の比較](docs/progress/codex-life-2026-12-26/A.md) ・ [前後の写真](docs/progress/codex-life-2026-12-26/photos.md) ・ [押した回数](docs/progress/codex-life-2026-12-26/audit.md)

[試遊の手順と結果](docs/progress/codex-life-2026-12-26/README.md)

---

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

---

```text
■窓口への引き継ぎ
作業枝　claude/codex-life-20261226
基準　main c07b11b38 から着手。更新 9b1b4782f でも単独適用を確認。
mainへの反映、PR作成、本番書き込みなし。
取り込み用　B 2ccde70e9　C 542556cf9　D 2e8cd4ab6
Dの途中版 b77d0d252 は取り込み不要。Aは企画と画面案。
資料　docs/progress/codex-life-2026-12-26/README.md
おすすめ　今の2人を家の主役に。贈り物、手紙、写真の順で公開し、家は初回から試す。
試遊　node tools/build.js の後、node docs/progress/codex-life-2026-12-26/offline/play.js C 10
変更検査は手元467本合格。カード部屋の1本は単独再実行で合格。
実機と本番での通信、GitHubのCIは未検証。
通信断時は結果の窓を閉じずに再確認。再起動をまたぐポイント付与は保証外。
```
