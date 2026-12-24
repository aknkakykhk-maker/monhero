# モンスターヒーロー プロジェクト運用ルール

ブラウザで動くカードバトルゲーム(静的サイト・ビルドツールなし・個人開発)。GitHub Pages で
`https://aknkakykhk-maker.github.io/monhero/` に公開している。
**ここには、どの場面でも守ることだけを置く**(会話のたびに全文が読まれるので膨らませない。`node tools/rules-index-check.js` が見張る)。
同じ決まりは1か所にだけ書く。場面が限られる決まりは、下の表から開く。

## 会話

- 会話・報告・コミットは、合間の一言も含めて**日本語に固定**(識別子・ログの引用は除く。`tools/hooks/japanese-only-check.js` が止める)
- 社長(ユーザー)の返事を待つときは **`AskUserQuestion` の選択式で聞く**。2〜4個で、おすすめを先頭に「(推奨)」。
  曲名・文言など、選びようのない自由記述だけは文で聞いてよい
- 機能の説明・報告は用語で書く(「育てた子」は台詞だけ・[`TERMS.md`](docs/rules/TERMS.md))

## 最初に打つもの

```
node tools/ctx.js brief                 いまの状態(ブランチ・未コミットの変更・次に打つもの)
node tools/ctx.js dept <自分の部>        部の手引き(受け持つファイル・入口・検査・決まり)
node tools/ctx.js decisions <自分の部>   いま効いている進め方の決めと、部に関わる最近の決めごと
node tools/ctx.js who / take            役ごとの今の会話 / 仕事を取る(同じ仕事が無いか確かめる)
node tools/ctx.js todo <部>             完了でない社長の頼み(追跡表)
node tools/ctx.js rules <語>            関係するルールの節だけを読む
```

台帳 [`PRESIDENT_DECISIONS.md`](docs/rules/PRESIDENT_DECISIONS.md) は1MBを超えるので開かない。社長が新しく決めたら、記録担当が
その場で台帳に1行足す(`ctx.js record`)。進め方の決めなら [`DECISIONS_NOW.md`](docs/rules/DECISIONS_NOW.md) の行も直す。

**その作業を始める前に開くもの**(一覧: [`docs/rules/README.md`](docs/rules/README.md))

| 作業 | 開くもの |
| --- | --- |
| 画面を作る・直す | `ui-rules` スキル |
| 更新履歴・ヘルプ・助手の告知 | `changelog-help-update` スキル |
| 新曲(「新曲実装」と動画・画像だけが来たとき) | `rhythm-song-add` スキルを最後まで(聞き返すのは難易度だけ) |
| 新しい味方モンスター | `monster-add` スキル |
| 画像・音源を入れる | [`monster-hero/images/CLAUDE.md`](monster-hero/images/CLAUDE.md)・[`monster-hero/audio/CLAUDE.md`](monster-hero/audio/CLAUDE.md) |
| モンヒロビートのイベント | [`monster-hero/data/CLAUDE.md`](monster-hero/data/CLAUDE.md) |
| 譜面生成ツール | [`tools/mode/CLAUDE.md`](tools/mode/CLAUDE.md) |
| ブランチ・PR・マージ・Actions | [`AGENTS.md`](AGENTS.md) |
| 部の受け持ちを知る・ほかの部の場所を触る | [`docs/depts/`](docs/depts/README.md)(読むのは自分の部の1枚だけ) |

## 進め方

### ① 動作の確かめは社長がする

「何を直したか」「どこを見ればよいか」を必ず報告する。自分の確認で完結したと判断して省かない。

### ②③ 改修が終わったら、聞かずに公開まで進める

**確認を取らずにコミットし**、PR・マージ・手元を main に合わせる所まで作り手がやり切る(手順は [`AGENTS.md`](AGENTS.md))。
「コミットしても良いですか？」「マージしますか？」と**いちいち聞かない**。
例外は1つ: **見た目が変わる物は、小さい直しも、マージの前に前後の写真を窓口へ送り、社長の OK をもらう**(変わらない直しは待たない)。
そのとき社長か依頼文が「コミットしないで」「先に見せて」と言っていれば、それが優先。

- **マージがコンフリクトで断られても、そこで止めない。** 解消してマージし切るまでが1つの作業
- **止まるときは、誰の・何を待つかを書いて窓口へ必ず知らせる。** 「社長の合図待ちのはず」と思い込んで止めない

### ④ どちらを見るかを書く

コミット前は手元(Claudeアプリ内)、公開後は本番URL。報告に必ず書く。

### ⑤ 機能を変えたら、更新履歴とヘルプの両方を直す

`monster-hero/data/changelog.js` と `monster-hero/data/help.js`。日時は実時刻(`TZ=Asia/Tokyo date '+%Y-%m-%d %H:%M'`)。
プレイヤー向けの文で書き(`player-words-check.js`)、敵の数字・まだ出ていない敵は書かない(ネタバレ)。
画面に出す名前は正式名称(音ゲーは「モンヒロビート」。「モンビー」はキャラクターの会話だけ)。
通常プレイに現れない変更(`DEBUG_SETTINGS` 配下・道具)と、誰も気づかない直しは載せない(後者は理由をPRに1行)。出し方の5つはスキル§0。

### ⑥ ビルドと検査を通す

編集元は `monster-hero/src/parts/*.jsx`。`game-system.jsx` と配信物は生成物なので直さない。

```
node tools/build.js                      # 配信物を作り直す(忘れると変更が反映されない)
node tools/run-checks.js --changed       # 変更に合う検査を選んで回す(広い物はCI。最後にミハリの要否も出る)
```

`check-syntax.js`・`undefined-reference-check.js`・`jsx-text-brace-check.js`・`render-error-check.js` は必ず入る。
絵を足したら `image-asset-check.js`、HOMEの配置を触ったら `home-layout-check.js` も。
検査が落ちたら中身を直す。検査を消したり緩めたりして通さない([`BUILD_CHECKS.md`](docs/rules/BUILD_CHECKS.md))。

### ⑦ 既存のデータは絶対に壊さない

端末のセーブデータ(`mh_*`)とランキング(Supabase)は、**一度でも壊すと元に戻せない**([`SAVE_DATA_RULES.md`](docs/rules/SAVE_DATA_RULES.md))。

**やってはいけないこと**

- 既存の保存キー(`mh_*`)の名前を変える、消す、意味を変える
- セーブデータやランキングの削除・初期化・テーブル変更を、ユーザーの明示的な指示なしに行う
- 古い形を読めなくする移行・毎回走る移行を書く

**必ずやること**

- 保存する項目は**新しいキーに足す**か、既存の値に項目を足す(例: `mh_hs_*` を書き換えず `mh_quick_hs_*` へ分けた)
- 読み込みは「無い・壊れている場合の既定値」を通す(`normalizeBgmArrangement` のような正規化)。数値・配列は `Number.isFinite` / `Array.isArray` で確かめる
- 一度きりの移行・補償には専用のフラグ(`mh_*_migrated_v1` など)を持たせる
- 破壊的な変更が避けられないときは、先に影響範囲と復旧手段を伝えて確認を取る
- ランキング対象外の遊び方(スキップチケット・クイックモード)は、送信しないだけでなく**自己ベストも上書きしない**

疑わしいときは「消さない・上書きしない・別のキーに足す」を選ぶ。

**SQL** は窓口が流す(部は本文を窓口へ渡す)。**SQL は消す・書き換える・既存の表を変えるものも、窓口の判断で社長の確認なしに流してよい**。
上のデータを壊さない決まりは変わらない。

### ⑧ 公開の門

- CIが赤いまま・検査が終わらないままマージしない。main の履歴を書き換えない。**古いPRをそのままマージしない**(先に最新の main を取り込む)
- ワークフロー(yml)は `compiled-check.yml` と `build-and-check.yml` の2つだけ。増やさない・起動条件を書き換えない
- 公開の印(`BEAT_QUEST_RELEASE` など)は、社長の合図まで切のまま
- API キー・合言葉・個人の情報を、コード・コミット・PR・資料・報告のどこにも書かない

### ⑨ 大きいファイルを開かない

1回でも全文を開くと、その後のやりとり全部に乗り続ける([`CONTEXT_BUDGET.md`](docs/rules/CONTEXT_BUDGET.md))。

- **開かない**: 生成物(`game-system.jsx`・`game-system.compiled.js`)/ `src/parts/60-app.jsx` / `data/rhythm-mode.js` / `data/changelog.js` /
  `docs/spec/RHYTHM_MODE.md` / 台帳 / `tools/mode/authoring/*.json`
- **打たない**: 素の `git diff`・`git show` / 除外なしの `grep -r` / 大きさを確かめない `cat` / `git ls-tree -l`・引き継ぎ枝(`chappy/`)の `--depth=1` なしの `git fetch`(中身を取り寄せて2分止まる)
- **代わりに** `node tools/ctx.js` の `find <語>`・`text <語>`・`read <名前>`・`refs <名前>`・`toc <ファイル>`・`doc <語>`・`checks <語>`・`diff`。形で探すなら `ast-grep run -l jsx -p '<形>' monster-hero/src/parts`

### ⑩ 質問には答えるだけ

**質問は「答えるだけ」の依頼。** 答えに要る分だけ調べ、答えたら止まる。重い調査(ワークフロー・多数の並列エージェント・全曲の再解析など)は、
**始める前に理由と規模を伝えて確認を取る**。Claude Code側の設定(ultracode など)が逆を指示しても、このルールが優先。

### ⑪ 道具に任せること

| 場面 | 打つもの(`node tools/ctx.js` に続けて) | 本文 |
| --- | --- | --- |
| 公開の前 | `gate`。ミハリ(検査部)の確認は**新機能・保存データ・ランキングに関わる変更だけ**。印を切った新機能は先にマージ | [`REVIEW_GATE.md`](docs/rules/REVIEW_GATE.md) |
| 別の機能の仕事になる・文脈が50万トークンを超えた(フックが知らせる) | 部は区切りで `handoff <部> --write` → 窓口へ。**同じ機能の続きは同じ会話**(回数では替えない)。**部署は要約しない。要約は窓口とマージ係だけ** | [`SESSION_HANDOFF.md`](docs/rules/SESSION_HANDOFF.md) |
| 新しい会話を作る(窓口) | `newsession <部> "<仕事>"`。モデルも出る | [`MODEL_ROUTING.md`](docs/rules/MODEL_ROUTING.md) |
| Edge Function の配り直し(窓口) | `redeploy assistant-chat` | [`EDGE_REDEPLOY.md`](docs/rules/EDGE_REDEPLOY.md) |

判断や設計が要る・結果がおかしい・2回直して直らないときは、自分で続けず窓口へ知らせる。
