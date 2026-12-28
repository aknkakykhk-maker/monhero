# 開発用の検証ツール

`monster-hero/` 本体(GitHub Pages で配信される静的サイト)には含まれない、開発時だけ使う
Node.js 製の検証スクリプト。ビルド工程は無いので、これらを実行してもサイトの中身は一切変わらない。

過去のセッションではこれらを一時ディレクトリ(scratchpad)に置いていたためセッションが変わるたびに
消えて作り直しになっていた。今後はこのディレクトリで管理する。

## セットアップ

```
cd tools && npm ci
```

`@babel/core` / `@babel/preset-react`(JSXの構文チェック・変換用)、`canvas`
(ブラウザのCanvas APIをNode上で再現し、染色マスクの生成を実画像で検証するため)、
`playwright`(実ブラウザでのスモークテスト用)を入れる。
`node_modules/` はコミットしない(`.gitignore` 済み)。

正規ビルドと構文確認だけが必要な Codex クラウドでは、ネイティブ依存を省く
`cd tools && npm ci --omit=optional` を使える。画像・ブラウザ系チェックも行う通常の開発環境では、
上記の `npm ci` ですべてを導入する。

`package-lock.json` を正本として `npm ci` を使う。音声・画像を再圧縮するときだけ使う
`ffmpeg-static` / `sharp` は通常のビルド依存から外しているため、必要な作業環境で
`npm install --no-save ffmpeg-static@5.2.0 sharp@0.34.5` を実行する。これらの大型・ネイティブ依存や
`node_modules/`、生成キャッシュはコミットしない。

Codex クラウドで npm レジストリが 403 を返した場合は、`npm config list` と失敗したパッケージを記録し、
レジストリや変換器を独自に差し替えない。正規ビルド不能でも安全な編集元の変更とコミット、標準の
Push / PR フローまでは進められるが、生成物未同期の PR は配信可能・完了ではない。`main` へマージする前に、
依存を利用できる環境で必ず次の両方を成功させる。

```bash
node tools/build.js
node tools/build.js --check
```

## スクリプト

置き場所は次の2種類だけ。

- **`tools/` 直下** … `CLAUDE.md` の必須手順と CI ワークフローが名指しする定番と、その裏方
  (`build.js` / `harness.js` / `stamp-*.js`)。**ここのファイル名は動かさない。**
  動かすと `CLAUDE.md` と `.github/workflows/compiled-check.yml` の書き換えが必要になり、
  CI は1つでも落ちるとデプロイを黙って飛ばすため、事故がいちばん起きやすい場所になる。
- **`tools/<分類>/`** … それ以外の場面ごとの検査。下の見出しがそのままフォルダ名。

新しいスクリプトを足すときは、まず `tools/<分類>/` へ置く。直下へ足すのは
`CLAUDE.md` の必須手順に加えるときだけ。索引の決めごとは2つ。

- **`tools/` 直下へ足したら、同じPRでこのREADMEへ1行足す。** ここは `CLAUDE.md` と CI が
  名指しする場所なので、掲載を必須にしている
- **どこへ足す場合も、ファイルの先頭に「何をするものか」を1行書く。**
  `node tools/ctx.js checks <語>` がその1行を読んで検査を探すので、書き忘れると
  日本語で探しても見つからない状態になる

どちらも `node tools/rules-index-check.js` が見張っている(CIでも回る)。
**検査を探すときは、この一覧を読むより `node tools/ctx.js checks <語>` のほうが速くて確実。**
このREADMEは分類ごとの説明や注意書きを持つ「読みもの」で、サブフォルダの全件一覧ではない
(2026-09-17時点で520本中187本はここに名前が無い)。

以下はすべて `tools/` の中で実行する。`node tools/〇〇.js` のようにリポジトリのルートから
呼んでもよい(ルート配信を前提とする実ブラウザ検査は、ルートから呼ぶほうが確実)。

### 文脈とトークンを節約する道具（改修に入る前に使う）

このリポジトリには1ファイルで数MBのものが複数ある。全文を開くとAIの文脈も人の集中力も
そこで尽きるので、「探す」「必要なところだけ読む」「変更から検査を選ぶ」を道具に寄せている。
考え方と経緯は [`docs/rules/CONTEXT_BUDGET.md`](../docs/rules/CONTEXT_BUDGET.md)。

| コマンド | 何をするか |
| --- | --- |
| `node maintenance.js` | **定期メンテナンスの点検**。全領域の検査(週次は重い4本を除く約65分)と、ワークフロー数・肥大・孤立画像・溜まったブランチの衛生チェックを回して報告する(直さない)。`--full` で月次(全検査)、`--quick` で1〜2分の手早い版、`--write` で `docs/ops/maintenance/latest.md` へ書く。運用は [`docs/ops/MAINTENANCE.md`](../docs/ops/MAINTENANCE.md)。 |
| `node ctx.js brief` | いまの状態(ブランチ・未コミットの変更・次に打つもの)を数行で出す。作業の入口。 |
| `node ctx.js find <語>` / `text <語>` | 定義／本文を探す(`where.js` へ委譲。生成物は対象外)。 |
| `node ctx.js read <ファイル> <名前>` | **その定義の本体だけ**を切り出す。終わりの行は、文字列・コメント・テンプレート文字列・正規表現を飛ばしながら括弧を数えて決める(JSXの `…}/>` を正規表現と取り違えないようにしてある)。`parts/*.jsx` のトップレベル定義1437件すべてで終端が取れることを確認済み。長すぎる定義は上限で切ったうえで**中にある定義の地図**を出すので、`sed` の範囲を当て推量しなくてよい。 |
| `node ctx.js read <ファイル> <行>` | その行の前後だけ(`-C` で幅)。 |
| `node ctx.js toc <ファイル>` | 見出し／骨格の一覧(`.md` は見出し、`.js`/`.jsx` は定義、`.json` はトップレベルのキー)。 |
| `node ctx.js doc <ファイル> <見出し>` | 巨大なMarkdownの、その節だけ。`RHYTHM_MODE.md`(0.5MB)を開かずに読むため。 |
| `node ctx.js read <名前>` | ファイル名を渡さなくても、リポジトリ全体から定義を探して切り出す。探す→読むの往復が1回で済む。 |
| `node ctx.js refs <名前>` | **その名前を使っている場所の全体像**をファイルごとの件数で出す。「5か所で綴りが違う」ような作りで1か所直し忘れると画面はふつうに動いてしまうので、footprint を先に見るためのもの。 |
| `node ctx.js doc <語>` | どの `.md` にあるか分からないとき、資料を横断して見出しを探す（語に近い順）。 |
| `node ctx.js checks [語]` | **検査スクリプトを名前と説明から引く。** スクリプト自身の先頭コメントを読む。520本すべてが説明を持っていることを `rules-index-check.js` が保証しているので、ここからなら取りこぼさない（このREADMEの一覧は520本中333本ぶん）。 |
| `node ctx.js rules [語]` | `CLAUDE.md` / `AGENTS.md` / `docs/rules/` を横断して、その語に触れている節だけを出す。 |
| `node ctx.js diff [パス…]` | 生成物を除いた差分。素の `git diff` の代わり(`--staged` `--base <ref>` `--all`)。 |
| `node ctx.js dept [部]` / `decisions <部>` | 部署別の手引き(`docs/depts/`)/いま効いている進め方の決めと、台帳から自分の部に関わる最近の行だけ(台帳は1MB超。全文を開かない)。 |
| `node ctx.js take "<仕事>" --as <名前>` / `hold` / `done` / `who [役]` | 受け持ちの表。同じ仕事を誰かが持っていれば止まる・止めるときは誰の何を待つかが要る・役から今の会話を引く。本体 `tools/team/board.js`、検査 `tools/team/board-check.js`。 |
| `node ctx.js gate` | いまの変更にミハリ(検査部)の確認が要るかを、変えたファイルと差分から判定(`run-checks.js --changed` の最後にも出る)。 |
| `node ctx.js handoff <部> [--write]` / `newsession <部> "<仕事>"` / `model "<仕事>"` | 会話を替えるときの引き継ぎメモの下書き/新しい会話のモデルと依頼文/モデルだけ引く。本体は `tools/team/`(正本は `depts.json`・`routing.json`)。 |
| `node ctx.js redeploy assistant-chat` | Edge Function の配り直しで窓口が渡す数行を作る(`tools/assistant/edge-redeploy.js`)。 |
| `node where.js` | 場所だけを知る道具(`--screens` / `--outline` / `--text`)。`ctx.js` が内部で呼ぶ。 |
| `node memory-soak.js --mode quick\|auto\|rhythm\|idle` | **長く遊んだときに、メモリが増え続けていないかを測る。**合格・不合格の検査ではなく数字を出す道具。1回ごとに強制的にごみを片付けてから、JSのヒープ・ブラウザ全体のメモリ・DOMの数・イベントの数・解いた音の本数を出す。`auto` はクイックをAUTOで回し続け、`rhythm` は曲を続けて演奏する。別の窓で `python3 tools/serve.py 8899` を起動しておく。ブラウザは1つだけ動かす(全体のメモリが混ざるため)。 |
| `node check-drift.js <検査>` | **落ちた検査が探している本体の文字の並びのうち、今は無いものと、本体でいちばん似ている行を並べる。**「書き方が変わっただけ」か「本当に消えた」かの見分けに使う(読むだけ)。 |
| `node mode/rhythm-gpu-estimate.js [--check]` | **実機が無くても GPU の重さを見積もる。**「おまかせ」4つが画面いっぱいを何回塗ったのと同じかを測り、機種の帯ごとの GPU の時間と fps の目安に直す。`--check` で `mode/gpu-budget.json` の上限を超えていないかを見る(1回5分ほど)。 |
| `node mode/rhythm-slowmo-shot.js` | **演奏画面を「コマ送り」で撮る。** ブラウザの仮想の時間で、遅い環境でも本来の速さで遊んだときの 0.083秒ごとの画面を撮る(自動で叩く・叩いたときの光も写る)。参考動画と同じ間隔で並べて見比べるときに使う。 |
| `node run-checks.js --changed` | **変更したファイルから、要る検査だけを選んで回す。** `--plan` で選んだ検査と理由だけ出す。上限は既定60本で(名指しで読む検査は上限の外)、切ったぶんは本数を必ず出す(`--limit` / `--wide` で広げる)。 |
| `run-checks-deps.js` | `--changed` の索引(2026-11-11)。検査のソースから「何を読むか」を決める。名指しで読む検査は上限の外で必ず選ぶ。選んだ検査はふつう組に分けて同時に回す(`--serial` で1本ずつ) |
| `run-checks-protect.js` | 保存データ・ランキングなどを守る検査を名前で見分ける(`run-checks.js` と `wide-checks-merge.js` が使う) |
| `run-checks-common-window.js` | どの画面にも出る窓・共通の部品を変えたかを見分け、画面の種類ごとの代表の検査を足す(`run-checks.js --changed` が使う) |
| `node run-checks.js --changed --plan` | 手元の直近14日の実測（最近3回の中央値）を時間の見積もりに使う。毎回の検査で5秒以上の物やブラウザを使う物はPRにも全件残し、手元では必須・錠・直接変更等を優先。新曲は追加IDごとの譜面と音量を手元で、全曲検査と重さの比較をPRで実行。手元ですべて実行するには `--full`。 |
| `node ci-always.js 4` | CI の build で `run-checks.js --area always --no-server` を同じ機械で分担。どの組の失敗・検査の漏れも NG。単独実行の指定があるときは全件を直列で実行。 |
| `wide-checks-merge.js` | CI の広い検査を台(ふつう4・束は8)に分けて回した結果(`run-checks.js --shard i/台数 --json`)を1つの `wide-checks.json` にまとめ、台の欠け・漏れ・重複・失敗を NG にする(2026-12-07 r1207-018)。 |
| `node site-proof-trial.js <作業場所>` | PRの広い検査と並行して、生成物を持ち込まず配信版を作り直し、現行版と全件を照合。リポジトリ外にまだ存在しないディレクトリを指定する。公開先や通常のビルドには書き込まない。 |
| `site-proof.js` | 配信物の全ファイルのパス、長さと内容を照合する。 |
| `site-time.js` | 変更の履歴から各台で同じ配信日時を決める。 |
| `site-revision.js` | 以前の版の配信物を取り出し、移行後の版はその版の編集元と道具で別に作り直す。 |
| `site-release.js` | 編集元の書き戻し、配信物の過不足と更新のお知らせの版を調べ、照合表を残す。 |
| `site-shards.js` | PR と夜の検査で、回した台すべての配信一覧を照合する。台の数を必ず渡す(PR は8・夜は4)。 |
| `site-revision-check.js` | 更新時刻・HTML・照合表の検査。欠落や浅い履歴を検出できるかも試す。 |
| `site-migrate.js` | [旧方式の作業枝の移行](../docs/rules/SITE_BUILD.md)で手書きHTMLの統合案を出す。 |
| `main-failures.js` | main のビルドと夜の検査から修正依頼を GitHub Issues に起票・更新。担当部はコメントに担当と PR を残す。手元の失敗は gh で36時間以内の夜間結果と照合し、検査名と失敗行（数字を含む）が一致したときだけ表示。通信不可でも終了コード・既存の例外一覧は変えない。 |
| `node main-failures-check.js` | 失敗の追加や時間切れを同一視しないこと、依頼の重複・回復・古い結果の扱いを外部書き込みなしで検査。 |
| `wide-checks-history.js` | CI の広い検査のまとめの段で、夜の全検査(main)の結果と、ここ24時間のほかの PR の結果を最大4件ずつ取り寄せる(`wide-checks-merge.js --history` が「元から」「不安定」を分ける材料)。取れなくても今までどおり数える(r1207-012 追記3) |
| `node wide-checks-history-check.js` | 履歴の取得が4件以内に収まり、応答の順番が逆でも取り出せた検査の順・判定が変わらないことを確認。 |
| `wide-checks-shard-check.js` | 広い検査を台に分けても、全台の和が選んだ全部と同じ(漏れ・重複なし)・分け方が毎回同じ・まとめの道具とワークフローが噛み合うことを見張る検査。 |
| `node run-checks-select-check.js` | `--changed` の選び方の見張り(名指しで読む検査の漏れ・どの領域にも入らない検査・一覧に書いた検査の在り無し) |
| `shared-serve.js` | 実ブラウザの検査の先頭で require する。:8899 の配信が無ければ立て、終わったら止める(単独で回したとき。run-checks の中では何もしない) |
| `node checks-inventory.js --json <全部回した結果>` | 検査の棚卸し(何を見るか・秒・30日で直された回数・似ている検査)を `docs/ops/checks/` へ書く |
| `node rules-index-check.js` | `CLAUDE.md` の大きさ・`docs/rules/` とのリンク・**要のことばが消えていないか**を見る。CIでも回す。 |

### ビルドと必須検査（`game-system.jsx` を触ったら必ず通す）

| コマンド | 内容 |
| --- | --- |
| `node build.js` | `src/parts/*.jsx` と `tools/site-source.html` などから配信物を生成。取り寄せた直後にも使う。ゲームのHTMLと連結後の本体への直接の編集は残らない。 |
| `node build.js --check` | compiled が jsx と一致しているか、`tailwind.css` が今のソースから作られているかを確認する(古ければ終了コード1)。出荷前チェック用。 |
| `node build-tailwind.js` | 配信用の見た目のCSS `monster-hero/tailwind.css` を作る。**中身が変わったときだけ**作り直す(`--force` で必ず、`--check` で古くないかだけ見る)。`build.js` から自動で呼ばれるので、ふつうは直接叩かなくてよい。`landscape:` を自前回転(`data-mh-view-rotation`)でも効かせる差し替えはこの設定に入っている。 |
| `node build-assistant-chat-digest.js` | 助手とおしゃべりの中継役が読む材料 `monster-hero/data/assistant-chat-digest.json`(ヘルプの中身・助手の人柄)を、`help.js`・`assistants.js` から作る。公開の印が付いたヘルプははぶく。`build.js` が毎回呼ぶ。`--check` で古くないかだけ見る。説明は `docs/spec/ASSISTANT_CHAT.md` |
| `node build-card-tournament-bundle.js` | MFバトルカード大会のサーバの関数が試合を回すためのルールの写し `supabase/functions/card-tournament-run/game.js` を、カードの部品から作る。`build.js` が毎回呼ぶ。`--check` で古くないかだけ見る。説明は `docs/spec/CARD_TOURNAMENT.md` |
| `node debug-passphrase-hash.js <合言葉>` | デバッグ設定の入口の合言葉を、塩と PBKDF2 のハッシュにして出す(2026-10-20)。出た値だけを `25-storage.jsx` の `DEBUG_PASSPHRASE_*` へ書く。合言葉そのものはソース・コミット・PR に書かない。 |
| `node player-gift-mark.js <ギフトのid>` | その人だけに届くお詫びの宛先を、伏せた印にして出す(2026-12-27)。PLAYER ID は標準入力から打ち、出た印だけを `PLAYER_COMPENSATION_GIFTS` の `playerMarks` へ書く。ID そのものはソース・コミット・PR に書かない。 |
| `node build-asset-manifest.js` | 事前ダウンロード(Service Worker `monster-hero/sw.js`)が使う音源・画像の一覧と版の印 `monster-hero/asset-manifest.json` を作る。`build.js` が毎回呼ぶので手で打つことはふつう無い。`--check` で古くなっていないかだけ見る(`build.js --check` も見る)。説明は `docs/spec/ASSET_PREFETCH.md` |
| `node check-syntax.js` | `monster-hero/game-system.jsx` をBabelで変換して構文エラーが無いか確認する。**改修後は必ず実行する。** |
| `node conflict-marker-check.js` | 配信されるファイル(`monster-hero/` の .html .js .json .css と `src/parts`)に、マージのぶつかりの印(行頭の `<<<<<<<` `=======` `>>>>>>>`)が残っていないか確認する。#5487 で `index.html` に印が残り本番の起動が止まった経緯から足した。生成物がぶつかったら `merge-main.js` で解消 → `build.js` → この検査、の順。 |
| `node undefined-reference-check.js` | `game-system.jsx` が「その場所からは見えない変数」を参照していないか、Babelでスコープをたどって確認する。構文としては正しいので `check-syntax.js` では見つからず、その画面を開いた瞬間だけ真っ白になる類の不具合を防ぐ。**改修後は必ず実行する。** |
| `node jsx-text-brace-check.js` | JSXの中に、閉じ忘れ・閉じすぎでできた「{」「}」がそのまま文字として混ざっていないかを調べる。`{cond&&<div>…</div>}` の開き `{cond&&` を書き忘れると、余った `}` は画面に出る文字として扱われ構文エラーにならない。**改修後は必ず実行する。** |
| `node new-writing-check.js` | 古い Android の Chrome(96 まで)に無い書き方(`findLast`・`createConicGradient`・`:has()` での探し方など)を、守り無しで使っていないかを見る。構文は通るので `check-syntax.js` では気づけない。 |
| `node render-error-check.js` | 画面が真っ白になる類の不具合(JSの実行時エラー)を、実際にブラウザで開いて確かめる。構文も参照先も正しいのに描画した瞬間だけ落ちる(宣言前の定数を読むなど)場合はここでしか止められない。**改修後は必ず実行する。** |
| `node heap-snapshot-diff.js <前> <後>` | ページのメモリの写し(heap snapshot)を2枚比べ、増えた部品の種類(数・大きさ)と、後で新しく現れた部品をつかんでいる鎖を出す。写しは `memory-soak.js --snapshot-at 10,40 --snapshot-dir <フォルダ>` で取る |
| `node debug-trials-check.js` | デバッグ設定のいちばん上の「確認待ちの試作」(`81-debug-trials.jsx` の `DEBUG_TRIALS`)と、設定の画面の入口(デバッグ設定を開いたことのある端末だけ)を実際のブラウザで確かめる。`--shots <フォルダ>` で写しも出す |
| `node compiled-runtime-check.js` | 配信用コードが `jsxDEV` / automatic JSX runtime など、`index.html` が用意していないランタイムを参照していないことと、React / ReactDOM の読込順を確認する。 |
| `node boot-flow-check.js` | 音声失敗時のTITLE遷移、全画面タイトルタップ、同期的な多重実行防止、GAME準備と演出の並列化を静的に確認する。 |
| `node update-notice-check.js` | 新バージョンの定期検知、常時表示、キャッシュ回避付き更新を静的に確認する。 |
| `node split-late-text.js` | data/changelog.js・help.js を、起動で読む一覧(…-list.js)と、開いた時に読む本文(…-body.js)に分ける。build.js が毎回呼ぶので手では打たない |
| `node stamp-version.js` | BUILD_DATE(index.html の `window.__mhBuildDate`。本体の中には書かない)と version.json を現在の日本時間に揃える(data/*.js・tailwind.css・画像のキーは中身のハッシュ)。手で書くと未来の時刻が入るので必ずこれを使う。 |
| `node stamp-game-build.js [--check]` | 本体JSのキャッシュキー(index.html の `GAME_BUILD`)を、`game-system.compiled.js` の中身のハッシュ(12桁)に合わせる(2026-10-27 速さ部。それまではビルドの時刻)。build.js が本体を書き出した直後に呼び、`build.js --check` と `boot/data-cache-key-check.js` が一致を見張る。版が同じなら中身も同じになるので、事前ダウンロードに本体をためる土台になる(docs/progress/speed/download-plan.md)。 |
| `node game-chunks.js [--check]` / `node game-chunks-check.js` | 本体(`game-system.compiled.js`)を部品の境目で切れ端(`monster-hero/game/*.js`)に分け、index.html の `GAME_CHUNKS`(ファイル・版・大きさ)を打つ(2026-12-11 r1211-031)。公開で変わった切れ端だけを遊ぶ人が取り直す。build.js が本体を書き出した直後に呼び、`--check` は切れ端をつなぐと本体と1バイトも違わないかを見る。実ブラウザの確かめは `boot/game-chunks-browser-check.js` |
| `node run-checks.js --changed` | **変更したファイルから要る検査を選んで回す**(上の節を参照)。何を通すか毎回考えずに済み、選び漏れも無くなる。 |
| `node run-checks.js --area required` | **検査を領域ごとにまとめて回す入口。**`required` は CLAUDE.md ⑤⑥ の必須検査、`ci` は `compiled-check.yml` と同じ並び、`battle` `masu` `mode` などはフォルダ単位、`all` は全部(30分以上)。`--list` で一覧、`--json <出力先>` で結果を保存。実ブラウザ検査に必要な配信(`serve.py`)は自動で起動し、playwright が無い環境ではそれを要る検査を SKIP にする。検査の中身や判定は変えず、既存スクリプトを順に呼ぶだけ。 |
| `node run-checks.js --area all --parallel 5` | **全部の検査を5組に分けて同時に回す**(1本ずつだと2時間を超える。5組で1時間弱)。同時に回して落ちたものは最後に1本で回し直し、通ったら分けて出す。組は前回の時間 `run-checks-times.json` で平らに分け、同じポートを使う検査は同じ組へ、自分で :8899 を立てる検査と時間を測る検査は最後に1本ずつ。`--plan` で組み分けだけ出す・`--save-times` で時間の記録を書き直す |
| `node merge-main.js` | **main を取り込む。** 生成物(game-system.jsx・compiled.js・index.html・version.json・tailwind.css など)のぶつかりは main 側を取って build.js で作り直し、10-core.jsx の BUILD_DATE・更新履歴の先頭のぶつかりも解く。parts・data の中身の競合は止めて知らせる(直したら `--continue`)。最後にぶつかりの印・更新履歴・`build.js --check` を確かめてコミット |
| `node stamp-boot-sizes.js` | 起動時に読み込むファイルの実サイズ(バイト)を `index.html` の `__mhBoot` へ書き込む。`build.js` から自動で呼ばれる。 |
| `node boot/data-cache-key-check.js` | index.htmlが読み込むdata/*.jsのキャッシュキーが中身と一致しているか確認する(古いデータが読まれて画面が真っ暗になるのを防ぐ)。 |

### 起動・トップ・はじめての案内

| コマンド | 内容 |
| --- | --- |
| `node boot/boot-check.js` | 起動時の事前ロード画面と、画面遷移でBGMが重ならないことを確認する。 |
| `node boot/boot-progress-check.js` | 起動ローディングのゲージが実際の読み込みに沿って動き、最後に100%へ届くかを確かめる。 |
| `node boot/root-redirect-check.js` | ルートURLがLF APPSを描画せず、`location.replace`でゲームへ直接遷移することを確認する。 |
| `node boot/update-notice-dismiss-check.js` | 新バージョン通知が「押すと更新／×で今回は閉じる」の2択になっているか確認する。 |
| `node boot/ui-preferences-check.js` | 設定値の読み込みを確認する。保存が無ければ従来の初期値、壊れた値なら初期値へ戻ることを見る。 |
| `node boot/new-player-onboarding-check.js` | 空の保存領域から始まる新規プレイヤーの流れ(助手をえらぶ → 選んだ助手のあいさつ → プロフィール設定 → 村の案内)と、途中再開導線・既存プレイヤーへ助手選択を出さないことを確認する。 |
| `node boot/kiki-intro-check.js` | きき加入の会話(既存プレイヤーへ初回ログインで1回だけ)を確認する。台本の掛け合いと固定の呼び方(みゅあ→ひめちん / きき→みゅあちん)、プレイヤー向けの呼び方を使っていないこと、未閲覧フラグだけで判定せずオンボーディング完了と合わせて出していること、新規プレイヤーには出ないこと、会話で助手や仲良し度が変わらないこと、会話画面が発言者ごとの顔と表情で描けて縦画面で見切れないことを確認する。 |
| `node boot/onboarding-preview-check.js` | デバッグの「初回プレイを最初から再生」を確認する。入口が1つに統合されていること、再生の順番が本番と同じ(助手選択→あいさつ→プロフィール→村の案内→HOME)で画面も台本も作り直していないこと、途中でやめても控えた値へ必ず戻ること、iPhone縦画面で帯と見出しが重ならないことを見る。**いちばんの要は「保存が走らないこと」**で、本体の `storeSet` をそのまま取り出して動かし、再生中に流れうる保存(助手の選択・きき加入フラグ・名前・アイコン・mh_onboarded・案内の既読・仲良し度など)を実際に呼んで1件も書かれないこと、メモリの控えにも残らないこと、終了後はまた保存できることまで確かめる。 |
| `node assistant/assistant-select-render-check.js` | 「助手をえらぶ」画面のJSXだけを取り出してReactで描き、落ちずに全助手が並ぶこと・顔と紹介と選ぶボタンが出ること・縦画面向けに2列でスクロールできることを確認する(BGMの事前ロードが終わらないサンドボックスでも、この画面だけは実際に描いて確かめられる)。 |
| `node assistant/assistant-unlock-notice-render-check.js` | プロフィールで出す「解放の案内」(仲良し度が届いて新しくできるようになったことを一度だけ知らせる説明)のJSXだけを取り出してReactで描き、落ちずに出ること・見出しと本文とページ番号と顔が出ること・途中は「次へ」最後は「閉じる」になること・ページ番号が行きすぎても最後のページに収まることを見る。加えて、要素の木からボタンを取り出して**実際に押し**、「次へ」が次のページへ、「閉じる」が既読の記録へつながっているかまで確かめる(押しても何も起きない状態を防ぐ)。出さない条件(解放Lv未満・既読・プロフィール以外・はじめての案内中・イベント回想中)でも1つも描かれないこと、本文を画面へ直接書かず `data/assistants.js` から受け取っていることも見る。`assistant-bond-check.js` がデータ側(いつ出すか・何が入るか)を見るのに対し、こちらは「その本文が本当に画面へ出るか」を担当する。 |
| `node assistant/assistant-call-honorific-check.js` | 助手の呼び方で敬称が重ならないか(改善部 N1「モンヒロくん」→「モンヒロくんさん」)。名前の終わりが くん・さん・ちゃん・様(ひらがな・カタカナ・漢字の揺れも)なら、どの助手・どの段でも名前だけで呼ぶこと、ふつうの名前は今までどおり敬称が付くこと、Lv6 から選べる呼び方の型でも {name} のすぐ後ろの敬称だけを付けず自由に書いた言葉は残すこと、セリフの {name}・おしゃべり・呼び方のプレビューが同じ決まりを通ることを見る。敬称の一覧は呼び方の型から集める(書き写さない)。 |
| `node assistant/assistant-line-report.js` | 助手のセリフが、どの場面に何本あるかを一覧にする(検査ではなく調べるための道具)。本文は `ASSISTANT_SCENES` の定義と、あとから合流する `addAssistantLinePack` の束に分かれていてファイルを読んでも実数が分からないため、本体と同じ `assistantSceneLines()` を通して合流後の本数を数える。少ない順に並ぶので、セリフを増やすときはここを見て手を付ける場面を決める。`--scene <場面キー>` でその場面の中身を全部、`--min <本数>` でその本数に届いていない場面だけを出せる。足す先は `data/assistants.js` の `linesExtra` の束。 |
| `node boot/event-replay-check.js` | イベント回想(プロフィールから、見たことのある会話イベントを何度でも見返す機能)を確認する。 |
| `node boot/gift-login-check.js` | ギフト受取と、日本時間4時更新のログインボーナスを本番ソースの関数で検証する。 |
| `node boot/mission-check.js` | デイリー・ウィークリー・マンスリーのJST期間、達成条件、バッジ、ギフト報酬と重複防止を確認する。 |
| `node boot/gift-claim-transaction-check.js` | ギフト箱の「受け取る」が、ダイヤ・強化ポイント・アイテム・ギフト箱(＋経験値が増えたときは経験値と「配った総数」)を**まとめて1つの取引**(`saveStoredValuesOrRollback`)で保存し、成立しなかったら画面を1つも動かさずに戻ることを見る。1件ずつ storeSet していたころは、途中で失敗すると「ダイヤは増えたのにアイテムが入っていない」という片方だけの状態がそのまま残った。取引関数そのものの挙動は `masu/save-transaction-check.js` が実際に走らせて固定している |
| `node boot/save-state-pairing-check.js` | プレイヤーの資産を持つ主要キー(`mh_gifts` / `mh_gold` / `mh_owned_items` / `mh_breeder_xp` / `mh_missions` / `mh_breeder_points`)について、「画面の state 更新」と「保存」が必ず対になっているかを見る。setGold だけ書いて storeSet を忘れると『画面では増えたのに再起動で戻る』、storeSet だけ書くと画面と保存が食い違う。どちらもプレイヤーから見れば資産が消える。1か所の更新関数へ寄せる作業(STEP 3)の前に、いまの状態を機械的に固定するために置いた。対とみなすのは ①近くに `storeSet('<キー>')` ②近くに取引関数(`saveStoredValuesOrRollback` / `saveMarketBalances` / `persistSpeciesChallengeClearReward` など。増やしたら `SAVE_HELPERS` へ足す) ③起動時の読込(直前2行以内に `storeGet('<キー>')`)の3つ。マスモン一覧は書く場所が30箇所以上で事情が違うので `masu/masu-save-pairing-check.js` が別に見る |
| `node boot/parts-purity-check.js` | `src/parts/parts.json` で `pure:true` とした部品(マスモン育成の式・難易度の表・敵の行動など)が、React・JSX・document・window・storeGet/storeSet・localStorage・Audio_・fetch・タイマーを**外から降ってくる名前として**使っていないことを確認する。2026-09-11 に正規表現からBabelのスコープ解析へ切り替えた。以前は名前が一致するだけで弾いていたので、`({...,storeSet,storeGet}) => ...` のように**引数で受け取っている**関数まで「保存に依存している」と判定していた(`19-difficulties-and-rules.jsx` がこれで `pure:true` にできなかった)。いまは「その部品の中で宣言されていない参照」だけをNGにするので、依存性注入は通り、グローバルを掴んだ瞬間に落ちる。文字列やコメントの中の綴りも拾わない |
| `node boot/legacy-save-boot-check.js` | 旧形式のセーブ(マスモン導入前・各種一度きり移行の前)を localStorage に入れて実ブラウザで2回起動し、旧 `mh_bond_xp` からマスモンが作られること、旧キーを消さないこと、ダイヤ・XP・ハイスコアが変わらないこと、既存プレイヤー扱いになること、2回目の起動で何も二重適用されないことを確かめる。保存層・起動時読込を触る前の安全網。 |
| `node boot/save-keys-check.js` | 本体とデータが使う保存キー(`mh_*`)がすべて `docs/spec/SAVE_DATA.md` に載っているかを確かめる。キーを足したら文書へも 1 行足す。保存キーでない `mh_` 文字列(URL のクエリ)は検査の中に理由つきで除外してある。 |
| `node boot/soul-rank-backup-check.js` | 既存`.mhsave`バックアップの実関数を使い、魂格段階・最高初到達Lv・魂格特性、勇者の証、魂格再編の書がエンコード→デコード→復元で完全一致することを確認する。 |
| `node ui/screen-effects-check.js` | 画面ライフサイクルの登録簿(`useScreenEffects`)の約束ごとを固定する。偽のタイマーを入れて実際に動かし、画面を離れたときに「画面専用は止まる / 進行は止まらない」ことと、種別を書き忘れたときに止めない側へ倒れることを見る。あわせて `docs/refactor/SCREEN_EFFECTS_MAP.md` の目印が `60-app.jsx` にちょうど1つあり、表の件数が本体の `setTimeout` の数と一致することを突き合わせる(表が古くなると落ちる)。 |
| `node ui/screen-effects-browser-check.js` | 同じ hook を本物の React で動かし、画面を移ったとき・アンマウントしたときの止まりかたを実ブラウザで確かめる。「新しい画面が登録したタイマーを古い画面の後始末が止めてしまう」類は React の実行順そのものなので、実物でしか出ない。 |
> **画面の中身を探す検査を書くときは `harness.js` の `readAppSource()` を使う。**
> STEP 6 で画面は `60-app.jsx` から `5x-screen-*.jsx` へ1つずつ移っていくため、
> `60-app.jsx` を直接読むと、見ている画面が移った瞬間に何も見つけられなくなる
> (静かに対象外になるほうが、落ちるより厄介)。`readAppSource()` は本体と
> 切り出した画面をつないだ文字列を返す。

| `node ui/screen-parts-check.js` | MonsterHeroGame から切り出した画面部品(`51-screen-*.jsx`)の型を固定する。画面が `gameState` を直接読まないこと・`setGameState` を直接呼ばないこと(遷移は props で受け取る)・連結順が `60-app.jsx` より前であること・実際に呼ばれていることを見る。STEP 6 で 13 画面を切り出す間、1画面目で決めた型が崩れないようにするためのもの。 |
| `node boot/screen-error-boundary-check.js` | 画面の描画で例外が出ても真っ白にならず「ホームへ戻る」が出ること(`MhErrorBoundary`)を確かめる。ソースで2段の境界とデバッグ設定の入口を見たあと、実ブラウザでデバッグ設定の「画面エラーの受け止めを試す」を押し、受け止め画面 → ホームへ戻る、を通す。 |
| `node boot/mission-gift-badge-check.js` | ミッション・ギフトの未受取バッジ、ミッション一括受取、編成決定後の戻り先、ランキングのタブ分離を確認する。 |
| `node boot/market-notice-check.js` | マーケットへ商品を足したのに助手の告知(`assistantNotice`)を付け忘れていないか、告知idの重複・種類・本文の有無を確認する。 |
| `node boot/rainbow-transcend-fruit-market-check.js` | 虹の超越の実が既存IDのまま1000プシュケーで常設販売され、不足時・連続購入・既存ダイヤ商品・2キー保存のロールバックが安全であることを確認する。価格表示がカード内で1行に収まり、ダイヤ購入と色で見分けられることも見る。 |
| `node boot/market-item-quantity-purchase-check.js` | マーケットの消耗アイテム(type:'item')全体で、価格タップ→個数選択シートが開いてまとめ買いできることを確認する。虹の超越の実だけの専用対応だった個数選択を全アイテムへ広げたときに追加した。ダイヤ商品を複数個まとめて買っても単価×個数どおりに計算され、消耗アイテムが「所持済み」扱いにならず続けて買えることを見る。 |

### バトル

| コマンド | 内容 |
| --- | --- |
| `node battle/battle-check.js` | 実際にWAVEを自動で戦い、距離撃の取得・撃破ファンファーレ・引き継ぎ技の強化を確認する。 |
| `node battle/battle-balance-check.js` | 難易度カードと全WAVE詳細が共通の敵生成を使い、WAVE1の敵情報を難易度カードへ戻していないことを確認する。 |
| `node battle/battle-scenario-check.js` | バトルのれんしゅう(台本どおりに動くバトル)の数値を、実際の計算式で検算する。 |
| `node battle/damage-parity-check.js` | 与ダメージの予測表示(`getAttackPredictedDmg`)と実処理(`processTurn` の攻撃ブロック)を本体から切り出し、乱数を固定して同じ入力で回し、合計が一致することを確かめる(勇者 5 種 × 攻撃者 × カード 8 種 × 補正 × 会心 = 2,560 通り)。あつの挑発(`stun_atsu`。メインに会心が乗らない)のブロックも切り出し、`buildAttackHits` を `mainCanCrit:false` で通していることと、予測との完全一致を 320 通りで見る。一本化(STEP 5)の前後で等価であることの安全網。 |
| `node battle/battle-damage-preview-check.js` | 味方の連撃・追撃を含む共通予測と、選択中ガードを反映した敵の予定ダメージ表示を確認する。おりょう・ゴーレム・モッチー/ミタラシ・ききのように「使ったターンからすぐ効く」カードを攻撃カードより先に選んだとき、カード選択中の「合計DMG」がその上乗せぶんを正しく含むかを、実際の処理(processTurn)と同じ並び順で検算する。 |
| `node battle/battle-card-gesture-check.js` | カード名を含むカード全体から約10pxでスワイプへ切り替わり、終了後のclickを無効化しつつ通常タップと技変更を維持することを確認する。 |
| `node auto-turn-check.js` | AUTOの1ターン判断helperについて、ガッツ・枚数・割当先・固有技の所有枠・スロット上限の合法判定、4方針、固定乱数、入力stateの非破壊性を確認する。 |
| `node auto-turn-integration-check.js` | AUTOの1ターン判断結果が選択stateを経由せず既存processTurnへ明示入力され、手動ACTION経路と共通の戦闘処理を使うことを確認する。 |
| `node auto-battle-check.js` | 通常バトルのAUTO ON/OFF、連続実行の同期ロック、実行条件、合法行動なしの停止、手動カード操作・ACTION・緊急回復との排他を確認する。 |
| `node run/auto-full-run-check.js` | WAVE結果・Quick成長結果・Quick加入結果が既存handlerとWAVE後AUTOロックを使って1回だけ進み、WAVE10の終了順序、自動再挑戦・マスモン自動登録を追加していないことを確認する。 |
| `node run/unique-initial-in-battle-check.js` | マスモンに設定した「初期技」が、バトルで実際に配られる固有技カードになるところまでを確認する。山札を組み立てる本体のコードをそのまま動かし、継承技を初期技にすると威力・消費・固有技Lvごとその技が1枚目になること、未設定・無効IDは自前技へ落ちること、ラン中に手で切り替えたらその選択が優先され次のWAVEでも戻らないこと、ラン開始と配置時に前の周回の一時選択(slotUniqueChoice)を消していること、消すのは一時選択だけで保存には触らないことを見る。 |
| `node run/auto-repeat-initial-teaching-check.js` | AUTO∞で「1周目の最初に確定したアシストカードを次の周回でもそろえる」ことを確認する。覚えるのはラン開始時の1枚だけ(手動でもAUTOでも／∞がONでなくても)、WAVE途中のカードでは書き換えない、覚えたIDが今の候補に無ければこれまでのランダム選択へ落とす、テンプレートへ持たせるのは安定したIDだけでカードや強化状態は持ち越さない、新しい保存キーやAUTO設定の項目を増やしていない、までを見る。 |
| `node run/auto-repeat-template-check.js` | AUTO∞の再周回テンプレートが安定IDだけを保持し、個体消失・Pro制約違反を安全に失敗させ、正規の新規ラン初期化を再利用することを確認する。 |
| `node run/auto-repeat-ui-check.js` | ∞周回ONで通常AUTOもON、∞周回単独OFFで通常AUTO維持、通常AUTO OFFで`stopAllAuto()`が使われることと、状態を保存しないことを確認する。 |
| `node run/eco-mode-internal-check.js` | 省エネモードの初期OFF・3段階cycle・入力制限・AUTO∞/`stopAllAuto()`との停止連動・非永続化に加え、lite/ultraの描画差、必須戦況表示、戦闘処理・速度・CHAMPIONへの非干渉を確認する。 |
| `node battle/battle-carousel-check.js` | 難易度カードの順序・スワイプ/矢印・敵生成共通化・全WAVE詳細・挑戦導線を確認する。 |
| `node battle/battle-menu-browser-check.js` | 390×844の実ブラウザでHOMEから難易度画面へ入り、例外ゼロ・矢印/スワイプ・全WAVE詳細・戻る/再入場・勇者選択を確認する。 |
| `node battle/battle-mode-check.js` | チャレンジ／クイック／プロの報酬と記録を確認する。クイックの育成・プシュケー優先・ダイヤ優先の各方針、他モードへの非適用、ランキング分離、WAVEごとの自動成長、伴モン加入、画面・BGM設定の結線を見る。 |
| `node battle/score-shrink-check.js` | スコアを全モード 1/1000 にした(2026-10-03)ことを確認する。WAVEのスコアがモードを見ずに `shrinkBattleScore` を通ること、端末に残った自己ベスト(チャレンジ・クイック・プロ・極限・種族チャレンジ)と送信待ちを一度だけ縮める移行が対象のキーだけを縮めること(タクティクス・モンヒロビートは触らない)、二度走らせても二重に縮まないこと、保存に失敗したら半分だけ縮んだ状態を残さず次の起動でやり直せることを、擬似の保存先で実際に動かして見る。 |
| `node battle/score-shrink-browser-check.js` | スコア 1/1000 化の端末データ移行を、実際のブラウザで確かめる。古い大きい自己ベスト・種族チャレンジの自己ベスト・送信待ちを仕込んで起動し、1/1000 になること、完了フラグが立つこと、タクティクスとモンヒロビートの記録が変わらないこと、二度目の起動で二重に縮まないことを見る。Supabaseは偽の応答で代用する。 |
| `node battle/battle-mode-select-check.js` | バトルの入口(バトルモード選択 → 難易度選択 → モード別スコアランキング)を実ブラウザで開き、押して進めることを確かめる。 |
| `node battle/battle-tutorial-check.js` | バトルチュートリアル(操作しながら覚える練習)の3つの入口(デバッグ設定・はじめての案内の最後・ヘルプ)を確認する。 |
| `node battle/battle-tutorial-v2-check.js` | いま本番で使っているバトルチュートリアル(バトルの仕組みえらびから始まる版)を、実ブラウザで通してみる。 |
| `node battle/battle-tutorial-tactics-check.js` | タクティクスバトルのれんしゅう(公開前・デバッグからだけ)を実ブラウザで通し、1体ずつのライフの枠・狙いつきの予告・「カードを選ぶ → 使う子の枠 → ACTION」の3手・このモードだけの技(連撃)の予告までを確かめる。練習の結果がタクティクスの記録(`mh_tactics_*`)へ書かれないことも見る。 |
| `node battle/enemy-scan-check.js` | ENEMY SCANと実戦の行動定義・確率・威力倍率の共有、表示時に乱数を消費しないことを確認する。 |
| `node battle/enemy-defeat-check.js` | 反射ダメージの未満・同値・超過の境界値と、通常攻撃・固有技・連撃・追撃・反射が二重実行防止つきの共通撃破処理へ進むことを確認する。 |
| `node battle/reflect-enemy-hp-check.js` | 反射(モノリスの勇者特性・固有技の障壁)で敵のライフが増えないことを確認する。反射はライフを絶対値で書き戻すため、クロージャが持つ「ターン開始時の `enemy.hp`」を使うと、そのターンに削ったぶんがまるごと巻き戻って敵が回復してしまう(実際に出した不具合)。敵の行動中に古い `enemy.hp` を読んでいないこと、最新のライフを呼び出し側から受け取っていること、撃破判定と同じ値を使い回していることを見たうえで、Reactのstateと同じ振る舞いを再現して代表的な場面のライフを実際に計算する。 |
| `node battle/wave-result-layout-check.js` | WAVEリザルトが背の低い端末でも「次へ進む」に届くかを実ブラウザで測る。内訳が長いWAVE後半に、あふれたぶんが上下へはみ出して押せなくなる(しかも `overflow-hidden` でスクロールもできない)状態を防ぐ。320x568・375x667・393x852で、ボタンが画面内にあること・先頭が上へはみ出さないこと・あふれたぶんをスクロールで追えること・押せる高さ(44px以上)があることを数値で見る。 |
| `node battle/hero-marker-check.js` | バトル画面で「どれが勇者モンか」「勇者特性で同時使用枚数が増えているか」が分かるかを確認する。勇者モンの判定が種idで1か所にまとまっていること、モンスター枠に王冠が出ること、枚数の加算が計算と表示で同じ出どころを使っていること、ヘルプにも載っていることを見る。 |
| `node battle/guard-card-check.js` | デッキに入るガードカードの枚数を確かめる。 |
| `node battle/guard-defense-balance-check.js` | 丈夫さの基本防御とガード値を、表示と実処理で同じ式から出していることを固定する。 |
| `node battle/move-hint-layout-check.js` | 敵の「移動しようとしている」吹き出しの大きさと位置を、実ブラウザで測る。 |
| `node battle/unique-range-check.js` | 固有技系統IDによる重複補正と、距離撃の威力判定・移動先・優先順を確認する。 |
| `node battle/unique-effect-check.js` | 固有技の「効果の説明文」と実際の実装が食い違っていないかを見張る。 |
| `node battle/dist-aptitude-check.js` | 間合い適性が距離ごとの補正値(%)として扱われ、編成全員ぶんが置いた距離に関係なく4距離すべてへ加算されるか確認する。 |
| `node battle/balance-second-card-check.js` | 同じターンの2枚目以降のカードが効果半減になるか(アシストカードは対象外)と、かどみうむの効果量・説明文を確認する。 |
| `node battle/card-icon-check.js` | カードやアイテムの `icon` 欄が、画像と絵文字へ正しく振り分けられているかを確認する。 |
| `node battle/debug-battle-check.js` | 隠しデバッグ戦の敵データ再利用、通常記録からの分離、BGM・終了導線・フラグ解除を静的に確認する。 |
| `node battle/eiki-motion-check.js` | エイキの攻撃モーション(桜の花びら)を実ブラウザで測る。花びらのCSSと定義を本体から取り出して同じDOMへ当て、12枚のCSS小片が斬撃方向へ動くか・高速斬撃後に短い余韻を残して1回だけ終わるか(常時アニメーションになっていないか)・終わったあと残らないか・枠からはみ出して横スクロールを増やさないか・動きを減らす設定の端末では流さず淡く出て消えるだけか(`eikiSakuraFade`)を確かめる。 |
| `node battle/rpg-debug-check.js` | ダンジョンRPG戦闘テスト(デバッグ専用試作)の回帰チェック。6ステータス(ライフ・ちから・丈夫さ・ガッツ・素早さ・運)の純粋計算(1/10変換・素早さ/運の初期値10・1P＝ライフ+6/他+2・敵の自動配分・ダメージ式・ガッツ・行動値・回避率・クリティカル率)と戦闘の進行(コマンド入力→行動順→実行→次ターン)を本体から取り出して実際に動かす。乱数は本体が受け取る rng を差し込んで固定するので「たまたま当たった」で通らない。あわせて「入口はデバッグ設定だけ」「マスモンを使わない」「保存・報酬・ランキングへ触れない」「既存デバッグ戦と混ざらない」「通常バトルの式を変えていない」も確認する。対象は選ばなくてよい仕組み(自動でライフ最小の敵を狙う・敵をタップしてねらいを固定/解除・ねらった敵が倒れたら自動へ戻る・敵のタップで行動を消費しない)も、実際に `rpgLowestHpEnemy()` を動かして確かめる。コマンドのやり直し(`rpgUndoCommand` / `rpgCanUndo`)も実際に戦闘を組み立てて動かし、戻した味方の入力だけが消えること・ほかの味方の選択やライフ/ガッツ/ターン数が変わらないこと・元の状態を書き換えないこと・実行が始まったら戻せないことを確かめる。ダメージの数字は、読める大きさ(通常18px以上・会心22px以上)か・消えるまで0.8秒以上あるか・消す時間がアニメーションと揃っているか・同じ相手へ続けて当たっても出し直すかを、CSSと実装の実値から見る。技の演出(技名の帯・閃光・横だけの揺れ・衝撃波)は、実際に技が出たとき(技を使った回数が増えたとき)だけ出すか・演出の長さと消す時間が揃っているか・技の直後だけ次の行動までの間を長くとるか(`rpgStepDelay` を実際に動かす)も確かめる。さらに、実際に戦闘を決着まで流して「1手ぶんの演出・ダメージ表示を1度も取りこぼさない」ことを確かめる(`rpgSteppedOnce`)。rpgResolveStep は「まだ続く／決着／そのターンの最後」の3通りの抜け方をするため、planStepの増加だけを見ているとターン最後の行動と決着の一撃が丸ごと表示されなくなる。攻撃モーションは表示だけの追加なので、通常バトルと同じ `atkMotion` からモーションを選んでいるか・味方は上/敵は下へ動くか・防御では出さないか・戦闘の計算へ触っていないか、編成画面の人数を1か所へまとめて上に置いているかも見る。 |
| `node battle/rpg-debug-layout-check.js` | ダンジョンRPG戦闘テストの3画面(編成・戦闘・結果)を、本体のJSXとCSSのまま実ブラウザの320x568・375x667・393x852で描いて測る。戦闘画面は 敵1〜4体・コマンド入力中・技一覧を開いた状態・対象選択中・行動順8体の実行中・攻撃モーション中(味方/敵)・ねらいを固定した状態・2体まで決めてやり直せる状態・ダメージの数字が出た瞬間・技の演出中・技名とダメージが同時(敵1/2/4体) の13通りを見て、横スクロールが起きないこと、敵の立ち絵が画面幅の20%以上あって切れないこと、行動順8体が折り返して収まること、行動順の枠が味方(青い丸)と敵(赤い角丸四角)で色も形も違うこと(同じモンスターが両側に居ても見分けられるため)、いま動いている1体を光らせても枠の色が味方・敵のままであること、コマンド・技一覧・もどるが画面内で押せる大きさにあること、いま入力中の味方が1体だけ強調されることを数値で確かめる。すでにコマンドを決めた味方は、カードがタップできるボタンになっていて（44px以上）選んだコマンドが札で出ること、まだ決めていない味方は押せないこと、行動の実行が始まったら誰も押せないことも見る。攻撃モーションはアニメーションを途中で止めて位置を測り、動くのは1体だけ・味方は上/敵は下・終わると元の位置へ戻る・横幅が増えないことを見る。編成は6ステータスのステ振り行と、いちばん上の「人数」がスクロールせずに押せて詳細カードより上にあることも見る。コマンド入力中は「ねらい」の表示がはみ出さないこと、光る敵と🎯が1体だけであること、自動のときはライフ最小の敵が選ばれていることも見る。ダメージの数字はアニメーションを出はじめで止めてから測り、当たった数だけ出るか・通常/会心/回避/戦闘不能が読めるか・小さすぎないか・味方の名前と重ならないか・画面の外へ出ないかを確かめる。技の演出は、技名の帯と撃った本人の名前が読める大きさで出るか・長い技名でも切れず画面からはみ出さないか・技を受けた相手にだけ衝撃波が出るかを見る。技名の帯とダメージの数字は同じ瞬間に出るので、敵1・2・4体すべてで両方を出して重ならないことも測る(帯はモンスターの頭の上ではなく敵エリアのすぐ下へ出す)。結果は会心・回避を含む9列の表がはみ出さないことを見る。確認用の画像を `tools/out/rpg-debug-layout/` へ出す(モンスターの絵は実物)。 |

### 難易度とモード（チャレンジ／クイック／プロ／極限）

`node mode/rhythm-mode-foundation-check.js` は、音ゲー基盤の5難易度・最大スコア・ノーツ種別・判定・保存normalize・テスト曲とデバッグ限定導線を確認する。

`node mode/rhythm-mode-tap-engine-check.js` は、STEP 2AのTAP判定境界・FAST/SLOW・コンボ・自動MISS・90%＋10%スコア・AudioContext同期・TAP限定テスト譜面・非公開状態を確認する。

`node mode/rhythm-input-scenario-check.js` は、本番の入力関数を Node で動かし、実機の確認項目（高速TAP・交互・隣接・端レーン・同時押し・HOLD・HOLD+TAP・持ち替え2通り・SLIDE・SLIDE+TAP・FLICK・終点フリック・入力の古さの補正・リスタート）を1つの表で確かめる。検査側の `tick` は本体の `visitNote` と同じ順・同じ条件で書く。

`node mode/rhythm-residual-tap-rejudge-check.js` は、TAP成功後に残った同じ指がサブレーン境界付近で数px揺れても未来TAPを再判定しないこと、明確な横移動なら従来どおり再判定すること、1回の物理接触から出る接触幅用の疑似TAPが同時刻だけを補って88ms先など別時刻へ分散しないことを実処理で確認する。

`node mode/rhythm-hand-simulate.js` は、両手の指のシミュレート（ビームサーチで数ノーツ先まで見る）の合成テスト。「いまだけ見れば左手が楽だが、左手を使うと次が取れない」配置でその場最適が押せないと言い、先読みが押し方を見つけること、本当に押せない配置は押せないままであることを固定する。STEP6・STEP7・生成器・品質レポートはこのシミュレートを共通で使う。

`node mode/rhythm-chart-quality-report.js --all [--baseline <dir>] [--write]` は、自動生成した譜面を6つの軸（押せる／音／読める／流れ／飽きない／難易度なり）で数値化する。impossible が1件でもあれば不合格。`--baseline` で前回の JSON と比べ、↑↓を付ける。パイプライン（`rhythm-chart-v3-pipeline.js`）が自動修正のあとに呼ぶ。

`node mode/rhythm-chart-feel-report.js --track <曲id> [--difficulty MASTER]` は、遊んだときの気持ちよさに近いものを**区間(8秒・譜面メモと同じ区切り)ごと**に測り、気になる区間を順に並べる(2026-09-26・`docs/spec/RHYTHM_CHART_ENGINE_ROADMAP.md` の段0)。単調さ(リズムが違うのに同じ動きの並びが直前4・8小節に出る)・横フリックの向きの自然さ(次のノーツ／来た向き／外向き、もう片方の指へ向かう「ぶつかる」)・1本の指の急な切り返し・SLIDEの荒い着地・忙しさ・旋律と逆向きの動き・重なって見えるノーツ・種類の切り替わり。重みは暫定で、感想と合うまで品質の6軸には入れない。`--all` で全曲の要約。`node mode/rhythm-chart-feel-report-check.js` が、正解の分かっている小さな譜面で数え方を見張る。

`mode/rhythm-side-flick.js` は、横フリックの向きの決め方(Rev.8〜)。払う指の動きで決める(①同じ指が次に取るノーツの方向 ②来た向き ③もう片方の指から離れる外向き。もう片方の指へ向かう向きは付けない)。生成器と自動修正(レーンを動かしたあとに付け直す)と気持ちよさの物差しが同じものを使う。`node mode/rhythm-chart-rev8-check.js` は Rev.8 全体(学び直しの番号・手のモデルの SLIDE の読み方・6レーンの中央・横フリックの向き・Rev.7 の譜面が1バイトも変わらないこと)を、実際に Rev.7 と Rev.8 で作って見張る。自動修正(`rhythm-chart-v2-step7-autofix.js`)は `--source v3 --input-dir <dir>` で、生成器の `--output-dir` に書いた譜面を authoring/ を触らずに直せる。

`node mode/rhythm-audio-layers-v3.js --track <曲id> [--write]` は、音の「層」を解析する(2026-09-26・段2)。32kHz で読み、打楽器と音程楽器を分け(HPSS。スペクトルを時間方向・周波数方向の中央値でならす)、16分ごとの層の強さと、既存の打点ごとのキック・スネア・ハイハットの分類を出す。既存の `*-v3-audio.json` は読むだけで、書き出しは `authoring/<曲>-v3-layers.json`。分類は検証音では正しいが、実際の曲では参考値(生成器には使わない)。`node mode/rhythm-audio-layers-v3-check.js` が、正解の分かっている音(キック・スネア・ハイハット・裏拍のベース・伸びる和音)で見張る。

`mode/rhythm-chart-focus.js` は、主役の追跡(Rev.9〜)。音の層の解析から小節ごとに「ドラム / 歌・主旋律 / 混ざり」のどれを追うかを決め(切り替えにコストを付けた動的計画法)、追っている層に合う打点を拾う優先度で後押しする。`node mode/rhythm-chart-rev9-check.js` が、決め方・後押しの向き・層の解析が無い曲では Rev.8 と同じになること・狙いどおりに選び直していることを見張る。

`node mode/rhythm-chart-generate-latest-check.js` は、譜面の作り方が最新リビジョンだけであることを見張る(2026-10-12)。最新以外の `--chart-revision` で止まる・作った譜面の番号が最新・どの難易度もモンスターノーツ4個。前のリビジョンごとの検査(rev8〜rev25・rev29)は古い作り方と一緒に外した(git の記録 c2094ad53 にある)。本文: `docs/rules/CHART_ENGINE.md`

`node mode/rhythm-play-log.js --fetch --report --learn --write` は、モンヒロビートの遊んだ記録(サーバーの rhythm_play_logs)を読み、譜面ごとの押す時刻のばらつき・ミス・低音の聞こえ方を測って、生成器の調整値(`authoring/chart-play-tuning.json`)を学ぶ(2026-09-28・MHB CHART ENGINE Rev.17)。`--import <file>` で JSON / JSONL からも取り込める。仕組みは `docs/spec/RHYTHM_PLAY_LOG.md`。`mode/rhythm-chart-low-lag.js` は低音の打点の遅れを測り、`mode/rhythm-chart-play-tuning.js` はリビジョンごとの調整値を読む。`node mode/rhythm-play-log-check.js` が、ゲームの送り方・SQL・学び方(作り物の記録で)・調整値0の Rev.17 が Rev.16 と同じ譜面になることを見張る。

`node supabase-apply.js <SQLの名前>` は、`docs/sql/` に用意した3本組(`*_APPLY_TEST.sql` → `*_APPLY.sql` → `*_VERIFY.sql`)を、Supabase の Management API で順に流す(2026-09-30)。予行演習が通らなければ本番は流さない。`drop table` / `truncate` / `delete from` / `drop column` などの消す操作を含むSQLは流さない。鍵は環境変数 `SUPABASE_ACCESS_TOKEN`、通信先は `api.supabase.com`(環境のネットワーク設定で許可)。`--dry` で流す順だけ、`--query "select ..."` で読み取りだけの問い合わせ。見張りは `supabase-apply-check.js`。

`node mode/rhythm-touch-diag.js --fetch --report` は、モンヒロビートのタッチの診断(サーバーの rhythm_touch_diagnostics・2026-09-30)を読み、iPhone と Android を比べて、指がどの段階で消えているか(ブラウザがタッチを落とした・ブラウザより手前で消えた・同時5本・取り消し・処理の遅れ・道の外)を判定する。つながらないときは `--import <file>`。見張りは `mode/rhythm-touch-diag-check.js`(SQLを手元の PostgreSQL 16 で流す)と `mode/rhythm-touch-bridge-check.js`(実際に曲を流し、タッチを落とした状況を作って取り戻しと二重防止を見る)。仕組みは `docs/spec/RHYTHM_TOUCH_DIAG.md`。

`node mode/rhythm-virtual-player.js --track <曲id> [--difficulty MASTER] [--runs 200]` は、仮想プレイヤーに作者用の譜面を遊ばせ、ミスの見込み・押す時刻のばらつき・いちばんつまずく区間を出す(2026-09-28・Rev.18 の区間の差し替えも使う)。`node mode/rhythm-virtual-player-check.js` が見張る。`mode/rhythm-chart-repeats.js` は4つの手がかりの多数決で繰り返しを見つけ(Rev.18)、`node mode/rhythm-chart-rev18-check.js` が見張る。写した小節のリズムをそろえる Rev.19 は `node mode/rhythm-chart-rev19-check.js`、歯ごたえをテンポの数字から切り離す Rev.20 は `node mode/rhythm-chart-rev20-check.js` が見張る。`node mode/rhythm-chart-tempo-warp.js` は、テンポの揺れ(Rev.21)に合わせる曲と揺れの幅を一覧する(なめらかに揺れ、半分の区間で確かめた曲だけ。`node mode/rhythm-chart-rev21-check.js` が見張る。Rev.23 の読み方 v2 は `node mode/rhythm-chart-rev23-check.js`)。`node mode/rhythm-chart-ending.js` は、曲の終わりの余韻(Rev.22)で締める曲と最後の一発を一覧する(`node mode/rhythm-chart-rev22-check.js` が見張る)。`node mode/rhythm-check-spots.js --all --write` は、曲ごとの「ここを確かめて」リスト(`docs/spec/RHYTHM_CHECK_SPOTS.md`)を作る(2026-09-29・気になり点・仮想プレイヤーのつまずき・弱い音・音から離れたノーツ・急に詰まる所・出だしと終わりを秒数付きで)。`node mode/rhythm-robot-play.js --all --parallel 3`(`python3 tools/serve.py` を立てた状態で)は、ロボットに本物のゲームで全曲・全難易度を通しで遊ばせ、ノーツの時刻ぴったりのタッチで MARVELOUS にならないノーツを探す。`node mode/rhythm-visual-sync-check.js`(`python3 tools/serve.py` を立てた状態で)は、本物のゲームをブラウザで遊ばせ、縦・端末ごと横・横画面ボタンで回す、の3つで、ノーツが判定ラインに見える時刻と曲の時刻のずれを1コマずつ測る(2026-09-29・どれも中央 ±1ms)。

`node mode/rhythm-chart-rev26-check.js` は、MHB CHART ENGINE Rev.26(曲のつなぎ目の段差・2026-10-03)と、激しさの中間 `strong` を見張る。音源の一覧の `splices` を書いた曲だけつなぎ目から先に一定のずれを返すこと、ゲームの拍の表(`RHYTHM_SONG_BEATS` の4つ目)が同じ値であること、拍の線の計算がつなぎ目の前後で正しいこと、譜面のノーツがつなぎ目の前は格子・後ろは格子+ずれに乗ること、`strong` が `extreme` の倍率の平方根で作られていることを確かめる。

`node mode/rhythm-song-version-check.js` は、曲えらびで同じ曲の別の版をまとめる表(`RHYTHM_SONG_VERSION_GROUPS`・2026-10-03)を見張る。表の曲がどれも公開中で1曲が2つの組に入っていないこと、表示名が同じ公開曲が同じ組に入っていること(版を足したときの入れ忘れ)、実際の曲えらびで一覧の行が組ごとに1つ・行を押すといつも原曲・難易度の上の切り替えで選んでいる曲がその版になることを確かめる。

`node mode/rhythm-chart-rev28-check.js` は、MHB CHART ENGINE Rev.28(人が測った拍のずれの曲線・2026-10-05)を見張る。点のあいだを直線でつなぐ計算、音源の一覧の `warpPoints` を書いた曲だけ Rev.28 で曲線を使うこと(Rev.27 以前・書いていない曲には効かない)、ゲームの拍の表(`RHYTHM_SONG_BEATS` の5つ目)が同じ点で拍の頭と線の時刻に曲線を足すこと、譜面のノーツが「格子＋曲線のずれ」に乗ることを確かめる。

`node mode/rhythm-expert-master-order-check.js` は、公開中の曲で EXPERT のほうが MASTER より「叩く回数」(同じ時刻は1回)・「速い連打」(90ms 以内)が3%より多くないかを見る(2026-10-07・ANiMA で体感の難しさが逆転していた)。直し方は曲の一覧の `chartIntensityByDifficulty`(難易度ごとの激しさの上書き。`mild` / `strong` / `extreme` / `none`)。

`node mode/rhythm-song-climax.js [--write|--check]` は、曲ごとの盛り上がる区間の表(`RHYTHM_SONG_CLIMAX`・data/rhythm-mode.js の `<rhythm-song-climax>` の間)を、解析ファイルの区切りの強さ(structure.sections の intensity)から作る(2026-09-29・オプション「盛り上がりの光」)。曲を足したら `--write` を打つ。`node mode/rhythm-climax-fx-check.js` が表の古さ・設定の既定値・CSS・叩いた場所の判定の部品の使い回し・ランクの演出の条件を見張る。

`node mode/rhythm-robot-play.js --song <曲id> --difficulty <難易度> --settings '{"climaxFx":true}' --shots 20000,60000 --shot-dir <dir>` は、ロボットに演奏の設定を渡して遊ばせ、曲のその時刻で画面を撮る(2026-09-29)。盛り上がりの光が点いた・消えた時刻、叩いた場所の判定の数、ランクが上がったときの文字も最後に出す。

`node mode/rhythm-audio-meter-opinion.js` は、テンポ・拍子の二つ目の意見(2026-09-26)。自動判定が3拍子の曲で、強い打点(低音と大きな一発)が小節の4等分と3等分のどちらに多いかを比べ、4拍子の読み違い(正しいテンポの 3/4 で3拍子と読む)を疑う。解析の警告 `meter-doubt` にもなる(1.8以上で止める・1.5以上で注意、4/3倍の BPM・4拍子を代わりの候補として示す)。止める警告の強さなら、解析(`rhythm-audio-analyze-v3.js`)がその候補で自動で解析し直す(2026-09-29・`timing.source` が `auto-corrected`・注意 `meter-corrected`・格子への乗りが悪くなるときと `--no-auto-meter` のときは直さない。`node mode/rhythm-audio-meter-autofix-check.js` が見張る)。引数なしで一覧の曲を全部見る。`node mode/rhythm-audio-meter-opinion-check.js` が見張る。

`node mode/rhythm-audio-triplet-mix.js` は、16分の曲に3連符が混ざっていないかを見る(2026-09-29)。3連の位置(拍の1/3・2/3)に乗る打点の割合を偶然の割合と比べ(2.5倍以上)、3連が集まる小節が全体の8%・6小節以上あれば、解析の警告 `triplet-mixed`(軽い注意・止めない)を出す。譜面は16分へ丸めるので、その小節は聞いて確かめる。いまの曲には3連が混ざる曲が無い(多くて1.8倍)ので、3連の位置へ寄せる生成は作っていない。引数なしで解析済みの曲を全部見る。`node mode/rhythm-audio-triplet-mix-check.js` が見張る。

`node mode/rhythm-chart-v3-splice.js --track <曲id> [--count 4] [--chart-revision <版>] [--output-dir <dir>]` は、区間ごとに良い候補を継ぎ合わせる(2026-09-26・段5)。生成器の `--variant` で候補を作り、曲の区切りごとに気になり点(気持ちよさの物差しと同じ数え方)を数えて、同じ名札の区切りはまとめて同じ候補を採る。継ぎ目で押せない所が出た区切りは候補0へ戻す。Rev.14 以降の曲では、差し替えたあとも気になり点の高い区切りが残れば候補を4本足して選び直す(二段目)。authoring/ も公開データも書き換えない(書き出すのは `--output-dir` を渡したときの自動修正前の譜面だけ)。`--apply` はパイプラインが Rev.12 以降の曲で生成の直後に呼び、関門(押せない配置が無い・品質の6軸の合計が下がらない・気になり点が減る)を通った難易度だけ authoring/ の生成結果を差し替える(`--chart-dir` で書き出し先、`--chart-revision` で試すリビジョンを変えられる)。`node mode/rhythm-chart-v3-splice-check.js` が見張る。

`node mode/rhythm-mode-tap-completion-check.js` は、STEP 2Bのプレイエリア基準ノーツ移動、ポーズ／再開／リスタート／中断のライフサイクル、正式リザルト条件、BEST統合、NEW RECORD、音源・入力セッション・rAFのcleanup、非公開状態を確認する。
`node mode/rhythm-options-step1-check.js` は、既存 `mh_rhythm_settings_v1` の後方互換normalize、音量・速度・サイズ・判定補正・表示・演出・端末設定、直接タップ試聴、保存時だけの確定、判定窓／hitbox／DOM判定ラインの不変を確認する。
`node mode/rhythm-debug-short-check.js` は、同一のあつ杯テーマ音源を使う約60秒のDEBUG専用総合譜面について、短縮時間、4ノーツ種別、幅1〜4、0.5レーン／可変幅SLIDE、複合入力、audio clock終了、再スタート分離、正式EASY候補とMP3の非変更を確認する。
`node mode/rhythm-easy-v2-review-check.js` は、EASY正式候補v1の78ノーツを保持したv2-review準備データ、22候補の詳細・機械推奨・未入力decision、全尺品質監査、機械的不正なし、正式runtime未接続を確認する。`node mode/rhythm-easy-v2-review-build.js` でv1・100点draft・282点onset候補から同データを再生成できる。
`node mode/rhythm-audio-timing-analyze.js --v2 --track <trackId> --summary --require-ffmpeg` は、自動譜面制作V2 STEP1の全尺特徴解析を実行し、500ms窓・250ms刻みのenergy、low/mid/high、帯域attack、onset density、spectral change、intensity、confidence、downbeat候補をCLIへ要約表示する。`--write` で `mode/authoring/*-v2-features.json` を決定的に再生成する。
`node mode/rhythm-mode-note-perspective-check.js` は、上部・中央・判定ライン付近の5レーンについて、左右境界・中央・ノーツ幅・Touch／Pointer／SLIDE入力の逆投影が同じprojection結果になることと、時刻を変えない非線形Y移動、HOLD／SLIDE帯、判定ライン、番号、押下発光、描画用rAFの一本化を数値と実装経路の両方で確認する。
`node mode/rhythm-mode-sublane-projection-check.js` は、旧5レーン互換を保つ10サブレーン座標、TAP幅1〜4、左右端、奥／手前の共通projection、サブ境界とHOLD／SLIDE／ENDバーの回帰を確認する。
`node mode/rhythm-note-geometry-audit.js` は、ノーツ速度1.0〜12.0（0.1刻み・6.0=2150ms）の変換式と、速度1／3／6／10／12 × ノーツサイズ80／100／120％の全組み合わせについて、ノーツ頭・HOLD帯・SLIDE帯・ENDバーの実描画位置を実ブラウザで測り、共通projectionからのズレとレーン外へのはみ出しを検出する。ノーツサイズは頭だけに掛かり、帯とENDバーはレーンgeometry基準のままであることもここで確認する。帯は上端と下端の2点だけを見ると途中の歪みを見逃すため、clipPath／polygonを実際に線形補間した値を**画面内の複数の高さ**で突き合わせる（画面より長い帯のケースも含む）。
`node mode/rhythm-rank-check.js` は、スコアランク(暫定値: G→F→E→D→C→B→A→S→SS→M、絶対スコアのしきい値)の並び・境界値・難易度ごとの上限ランクが自然に下がること、HUD/リザルトへの結線、BESTの保存形式を増やしていないことを確認する。

`node mode/rhythm-orientation-check.js` は、端末を回して画面の大きさが変わったときに、見た目のgeometryだけを測り直し、プレイ中の状態を壊さないことを確かめる。擬似DOM上で縦→横→縦と回し、(1)大きさが変わったときだけ組み直すこと(回転中の連続resizeで無駄働きしない)、(2)回転の再配置でrAFを増やしていないこと、(3)再配置がrun・audio・スコア・コンボ・判定に触っていないこと、(4)入力側のrectキャッシュも回転で捨てること、を検証する。譜面・判定窓・スコア式を画面の向きで分けていないことも固定する。

`node mode/rhythm-input-cost-check.js` は、「指の座標 → レーン」の変換1回ごとに強制レイアウトが走っていないかを、擬似DOM上で実際に動かして数える。同じフレームのあいだは `getBoundingClientRect()` を測り直さず共有する作りにしたので、12回の指移動でレイアウト測定が1回に収まることを実測する。ただし**キャッシュがズレると入力位置がずれる**ため、この検査の主目的は鮮度の確認で、フレームが変わったら測り直すこと・resize / orientationchange / scroll で捨てることを固定する。あわせてサブレーン発光の要素キャッシュと差分更新、入力の逆投影・途中追従の猶予を変えていないことも確認する。

`node mode/rhythm-canvas-geometry-check.js` は、canvas 版のノーツ座標(`rhythmNoteCanvasGeometry`)が DOM 版(`rhythmLayoutNoteVisual`)と同じ場所を指しているかを Node 上で突き合わせる(2026-09-07・canvas 化)。要素もどきへ DOM 版の書き込み(width / translate・HOLD 帯の clipPath・SLIDE 帯の polygon・ENDバーの left/top/width)を受け取り、11種のノーツ × 速度3 × 進み3 で 0.05px 以内を要求する。CI で回す。

`node mode/rhythm-sky-line-front-check.js` は、月蝕で、空中の線と空中の面の手前が、地上のノーツより「手前」に見えるかを画素で確かめる(2026-12-22)。地上のホールドが横切る所で線の色が変わらないこと・面の下にある間だけ少し暗いこと・空中を叩いた光が線の後ろに隠れないことを、2D と WebGL・縦と横・空中の道の見え方3つと、見やすい視点で見る。

`node mode/rhythm-clear-view-check.js` は、見やすい視点(`rhythmPlayView` の `clear`)が「見た目だけ」を変えているかを確かめる(2026-12-22)。入口の切り替え(空中のある譜面だけ・傾きと視点は止まる・読めない値は切)、空中の面の形(道の形と線の高さは月蝕と同じ・手前の断面だけが厚い)、本物の演奏画面での同じ瞬間のノーツの位置・幅・ひし形の高さ・判定・点(月蝕（固定）と同じ)、空中の無い譜面が1画素も変わらないことを見る。
`node mode/rhythm-slide-rise-check.js` は、見やすい視点の「地上から空中へ上がる・下りるスライド」が、色が無くても坂と分かり、帯がくすまないかを確かめる(2026-12-23)。坂の数え方(`rhythmSlideRamps`)・折れ目の白黒の明るさの差・帯の見えやすさと色(月蝕（固定）と比べる)・2D の描き方との差を見る。
`node mode/rhythm-sky-hold-glow-check.js` は、空中のスライドを押さえている間、その下の床のレーンが光らないかを、本物の鑑賞の画面で確かめる(2026-12-23)。指を床の高さに置いたまま押さえた時と、空中の高さで押さえている間は床の光を止めないことも見る。
`node mode/rhythm-sky-over-line-check.js` は、空中のノーツ(スライドの空中にある部分も)が空中の線の「上」に、床に着いた部分と地上のノーツが「下」に描かれるかを、本物の演奏画面で確かめる(2026-12-23)。描く順と、線と交わる所の画素の両方を、ふだんの月蝕・見やすい視点・SINGULARITY で見る。

見やすい視点を作るときに使う道具(検査ではない・2026-12-22):

| 道具 | 何をするか |
| --- | --- |
| `mode/rhythm-slide-rise-measure.js` | 坂のスライドの見え方を数字で出す(折れ目の白黒の明るさの差・帯の見えやすさ・床の変わり方)。見た目の案を並べて比べられる |
| `mode/rhythm-quick-overlay.js` | 変えた部品と演奏コードだけを4秒ほどで組み立て、撮る道具に渡す重ね置き(`--overlay`)を作る。全部の組み立て(1〜2分)を待たずに見た目を試せる |
| `mode/rhythm-screen-same.js` | 2つの版の演奏画面を、同じ瞬間で丸ごと撮って1画素ずつ比べる。「公開の印が切なら今と同じ」を確かめるときに使う |
| `mode/rhythm-watch-shot.js` | マルチの観戦の道だけを、部屋を作らずに出し、曲の決めた時刻で止めて撮る |
| `mode/rhythm-view-shots.js` | 演奏画面を、時計を止めて1コマずつ進めながら撮る。同じ曲・同じ瞬間・同じ叩き方で、見た目(月蝕・月蝕（固定）・クラシック・見やすい視点)を並べられる |
| `mode/rhythm-view-compare-video.js` | 上で撮ったコマを並べて、曲の音と説明を付けた1本の動画にする |
| `mode/rhythm-view-types.js` | ノーツの種類ごとに、ほかと重ならない瞬間を探して、iPhone と同じ細かさで切り出す |
| `mode/rhythm-clear-view-measure.js` | 板とまわりの明るさの比(面の下の地上・面の外の地上・空中)と、空中の線の色のずれ、位置のずれを数字で出す |
| `mode/rhythm-sky-confuse-scan.js` | HELL 全曲から、空中と地上を取り違えやすい場面(重なり・同時押し)を数える |

`node mode/rhythm-canvas-render-check.js` は、canvas 版の描画(`RHYTHM_CANVAS_RENDERER`)を実ブラウザ(Playwright Chromium)で動かし、粒の中心に画素が置かれること・何も無い場所が透明のままなこと・種類ごとの色(TAP=桃・FLICK=緑・HOLD=水色・SLIDE=紫・モンスター=金)・120フレーム描き続けたときの1フレームの JS 時間(中央値 4ms 未満)を確かめる。`--shot <path.png>` で描いた絵を保存できる。Playwright が無い環境では SKIP。

`node mode/rhythm-render-cost-check.js` は、音ゲーのノーツ描画が1フレームあたりどれだけ「レイアウト」と「塗り直し」を起こしているかを、本番の `rhythm-mode.js` を読み込んだ実ブラウザ(Playwright Chromium)のトレースで数える(発熱対策の物差し・2026-09-07)。本体と同じ構造のノーツ(TAP×6・FLICK×1・HOLD×2・SLIDE×1)を本体の tick と同じ順で毎フレーム動かし、TAP/FLICK はレイアウトも塗り直しも 0、HOLD はレイアウト 0、全種類でレイアウト≦1(SLIDE の SVG の形の更新だけ)・塗り直し≦6 を要求する。`--report` で数値だけ、`--types=TAP,HOLD` で種類を絞って切り分け、`--write` で `mode/authoring/rhythm-render-cost.json` へ書き出す。Playwright が無い環境では SKIP。

`node mode/rhythm-canvas-note-cost.js` は、**本番で使われている canvas 描画**が、ノーツの種類ごとに1個あたりどれだけ重いかを実ブラウザで測る(2026-09-12)。上の `rhythm-render-cost-check.js` は DOM 版(`rhythmLayoutNoteVisual`)しか測っておらず、本番の canvas 版(`RHYTHM_CANVAS_NOTES_PUBLIC_RELEASE = true`)の数字が誰も無かったため足した。`RHYTHM_CANVAS_RENDERER` を canvas へ繋ぎ、種類ごとに同じノーツを1個だけ毎フレーム描いて、`drawNote` の時間と 2D コンテキストの `drawImage` / 塗り / 線 / グラデーションの回数を数える。スプライトのキャッシュが効いたあとの定常状態を見たいので、ウォームアップぶんは捨てる。`--strict` を付けるとしきい値で落とす。Playwright が無い環境では SKIP。 先焼き(`warmSprites`)が効いているかも見る: 時間は機械の調子で揺れるので、**曲の中で新しく作られるスプライトの枚数**で判定する(先焼きなし11枚 → 先焼きあり0枚)。

`node mode/rhythm-held-pair-variety-check.js` は、押さえノーツの同時押さえ(HOLD/SLIDEを2本いちどに押さえる)が**決めごと1つに戻っていないか**を確かめる(2026-09-12)。ユーザー指示「決めごとがあるとつまんなくなる / バリエーションが大事」に対する見張り。語彙(`HELD_PAIR_SHAPES` 8種)の点数づけを直接動かして「動き量の組み合わせで3種類以上の形が1位になる」「使った形は後ろへ回る」「直前と同じ形は続けて出ない」「曲がちがえば並びも変わる」を見たうえで、実際にベース帯つきで解析→生成し、**2組以上置いた難易度では形が2種類以上使われる**ことを確かめる。わざと「必ず anchor_out」へ戻すと6件落ちる。

`node mode/rhythm-double-slide-check.js` は、**同時スライド**(2本のSLIDEをいちどになぞる)が
曲によって丸ごと欠けないこと・指2本で押せることを確かめる(2026-09-12)。ユーザー指示
「同時スライドは結構重要な譜面だから入る仕組みを構築してほしい」に対する見張り。
同時押さえ(15.5)はベースと旋律が同時に動いている場所待ちで、実測だと曲ごとに0〜3箇所しか無く
SLIDE＋SLIDEが一度も出なかったため、狙って置く段(15.6)を別に持たせた。この検査は
6曲を実際に生成して「8割以上の曲で1組は出る」「EASY/NORMAL/HARDには出ない」
「置いた組は2本とも動くSLIDE」「重なるすべての押さえノーツと指2本ぶん空いている」
「2本押さえているあいだに3本目を要求する打点が残っていない」「形が3種類以上」を見る。
`--tracks a,b,c` で曲を指定できる。

`node mode/rhythm-slide-fan-check.js` は、**スライドの分岐・合流**（1本が2本になる／2本が1本になる）が
形として成立していて指2本で押せることを確かめる(2026-09-12)。データ形式(`slidePoints`)は変えずに、
**2本のSLIDEの端をそろえる**だけで出している（設計書 §3.1.12 の「形式から要る、は思い違いだった」）。
6曲を実際に生成して「EASY/NORMAL/HARDには出ない」「ほとんどの曲で出る」「分岐と合流の両方が出る」
「2本目の頭が実際に鳴っている音に乗っている」「親のSLIDEが2本目の区間をまるごと含む」
「分岐は終わりがそろう／合流は親が1拍以上残る」「分岐点で指2本が入り、反対の端では0.5レーン以上開く」
「2本押さえているあいだに3本目を要求する打点が残っていない」を見る。`--tracks a,b,c` で曲を指定できる。

`node mode/rhythm-density-ceiling-check.js` は、譜面の量の上限(`DENSITY_TARGET.hardMaxPerSecond`)が
**品質レポートの帯とずれていないこと**と**歯ごたえで持ち上がらないこと**を確かめる(2026-09-12)。
`maxPerSecond` は歯ごたえ(最大1.9倍)を掛けるので速い曲では上限として働かず、実測で
SIX ÉTERNEL(BPM207)のEXPERTが毎秒4.56＝MASTERの上限4.6に迫っていた。そこで `factor` を掛けない
上限を足し、値は**レポートが減点を始めるところ**(`BANDS.density` の上端＋許容0.6)へ置いた。
⚠️ ここを帯の真ん中へ絞るとユーザー指示「もっと振れ幅がほしい」に反するので、
この検査は**いまの17曲が1曲も柵に当たらないこと**（＝いまの難易度が動かないこと）まで見る。

`node mode/rhythm-hand-restrike-check.js` は、**1本の指で叩き直す間隔の下限**が
少し動いただけで人間に無理な速さを許していないことを確かめる(2026-09-12)。
手のモデル(`rhythm-hand-simulate.js` の `evaluateFinger`)は同じレーンのときだけ
`restrikeLimitMs`(105ms)を見ていて、少しでも動くなら距離だけで判定していた——
0.5レーンなら28ms＝**1本の指で毎秒36打**が「押せる」扱い。
実測で譜面の交互率が低い原因はこれだった(同じ指に割り当てられた328組のうち278組が
「レーン差0.3〜0.8・間隔83ms」)。限界は **max(叩き直しの下限, 距離ぶんの移動時間)** へ直した。
この検査は「指が2本空いていれば左右へ振り分けられる」「1本しか空いていなければ押せない」
「下限が距離に関係なく効く」「大きく動くときは移動時間が効く」を見る。

`node mode/rhythm-glide-slide-check.js` は、**走る音（アルペジオ・トレモロ）をなぞるSLIDE**が
実際に鳴っている音の上にあることと、ほかの押さえる形を食い潰していないことを確かめる(2026-09-12)。
ユーザー指示「スライドにする材料を広げる」で入れた段（設計書 §3.1.17）の見張り。
それまでSLIDEの材料は伸びている音だけで、音階を駆け上がる音は1音ずつ短いので全部単押しになっていた。
検査は「半分以上の曲で出る」「頭が実際に鳴っている音に乗っている」
「音が動いていないのに動く経路を引いていない」「走る音(8分以下で打点4つ以上)の上にある」を見る。
⚠️ 判定は**印(`glideSlide`)で拾う**。条件で拾おうとすると端から端まで動くSLIDE(スイープ)まで
混ざって誤検出する。⚠️ 指は2本しかないので長く押さえる形どうしは取り合いになる。
食い潰していないことは `rhythm-held-pair-variety-check.js` と
`rhythm-double-slide-check.js` のほうが見る。

`node mode/rhythm-chart-v3-candidates.js --track <曲id> --count 6` は、同じ曲から譜面の候補を何本か作って6軸で自動採点し、いちばん良いものを選ぶ(2026-09-12)。V2にあった STEP5 をV3へ移したもの。生成器の `--variant N` で候補を作り、`rhythm-chart-quality-report.js` で採点する。**押せない箇所がある候補は失格**。同点なら variant の小さいほう(＝いまの作り方に近いほう)を採る。`--write` で勝った候補を authoring/ へ書き出す(ランタイムへは反映しない)。⚠️ `--variant 0` は指定なしと1バイトも変わらない(既存曲の譜面を変えないため)。`node mode/rhythm-chart-v3-candidates-check.js` がそこと「候補どうしに点数の差が付くこと」を見張る。

`node mode/rhythm-perf-check.js` は、音ゲーの性能計測(デバッグ限定)が「計測のために本体を重くしていない」ことを確かめる。記録器を実際にNode上で動かし、既定OFF・OFFのあいだは一切記録しないこと・フレーム時間と16.7/25/33ms超の数え方・一時停止で空いた数秒を平均へ混ぜないことを検証する。あわせて、計測用のrequestAnimationFrameを増やしていないこと、各計測箇所(measureTravel / areaRect / ジェスチャー側rAF / SLIDE polygon / サブレーン発光)へ結線されていること、判定窓・スコア式・既存の保存キーを変えていないこと、デバッグ専用なので更新履歴・ヘルプへ載せていないことも固定する。

`node mode/rhythm-record-fx-check.js` は、モンヒロビートでハイスコアを更新したときの演出(結果画面に重なる「NEW RECORD!」・数字の数え上げ・約3秒で外れる・金色の札が残る。2026-10-06)を、曲を最後まで流して実際の画面で確かめる(約3分。`SHOT=/tmp/x` で途中の画面写真も撮る)。出す条件(初めて・失敗・練習・演出量最小・軽量モードでは出さない)と、transform・opacity だけを動かすことも文字列で見る。

`node mode/rhythm-achievement-check.js` は、モンヒロビートの実績の仕組み(フルコンボ・オールエクセレント・オールマーベラスの台帳と、後から足す報酬の受け口。2026-10-05)の実装を取り出して、偽の保存で動かして確かめる。称号の数え方・壊れた保存値・BESTとの同期・報酬ルールの検証と一度だけ渡すこと・順番待ち・画面側の配線を見る。`node mode/rhythm-achievement-browser-check.js` は、本物のゲームを開いて、開いたときの取り込みと、BESTの保存値が書き換わらないことを見る。

`node tools/mode/beat-options-back-browser-check.js` は、オプションの「最初の設定に戻す」「見てみる」「実際の画面で合わせる」と、曲選びでスマホの「戻る」を押したときを本物の画面で確かめる(2026-12-22 総点検 25・73・104番)。`--ref 版` で前の版でも動く。

`node tools/mode/rhythm-monster-hit-layers.js [--song almagest --diff HARD] [--effect MINIMAL --cutin 0] [--steady off]` は、モンスターノーツを叩いた瞬間に合成の層がいくつ新しくでき・何が塗り直されるかを数える(2026-12-22 のかくつき調べ)。Chromium の数で、前後の比べに使う。合格・不合格の検査ではない。

`node tools/mode/rhythm-ability-badge-replay-browser-check.js` は、能力の残り時間(右上)と能力名の札が、リザルトから「もう1度プレイ」したあとも出ることを本物の画面で確かめる(2026-12-22)。`--ref 版` で前の版でも動く。
`node tools/battle/raid-result-offline-browser-check.js` は、電波が悪くてもクリスマスのレイドの戦いが終わったらすぐ結果が出て、記録が残り、送れたら中身が変わることを本物の画面で確かめる(2026-12-22 総点検123番)。`node tools/mode/rhythm-multi-lobby-reconnect-check.js` は、マルチの待っている人・部屋の一覧が、切れたあとつなぎ直すことを確かめる(147番)。
`node tools/mode/rhythm-dungeon-retreat-browser-check.js` は、ビートダンジョンの帰還を1回確かめる窓(端末の戻る・演奏中・回した横)、鍛えられない装備、週をまたいだ回の文、ビートランクの読み直しを本物の画面で確かめる(2026-12-22 総点検)。

`node tools/mode/rhythm-dungeon-endless-restart-browser-check.js` は、無限回廊の一時停止に「リスタート」が出ず、ふつうのダンジョンには出ることを本物の画面で確かめる(2026-12-22 総点検666番)。
`node tools/mode/rhythm-eclipse-sky-only-browser-check.js` は、描画方式「月蝕」の道の傾きと視点演出が、空中ノーツのある譜面だけで動くことを本物の画面で確かめる(2026-12-22)。`--ref 版`・`--size 844x390`。
`node tools/mode/rhythm-combo-milestone-overlap-check.js` は、100コンボごとの大きな字が判定の字(地上・空中)に重ならないことを本物の画面で確かめる(2026-12-22)。`SONG=almagest` で空中のある曲。

`node mode/rhythm-monster-slots-check.js` は、モンスターノーツ用のマスモン設定(最大4体)を実際にNode上で動かして確かめる。最大4体・1〜3体でも成立すること・1〜4枠の並び順がそのまま登場順になること・同じベースモンスターは別個体でも重ねられないこと(ミーア＋ミーアは不可／ミーア＋パンドラは可／ハム＋ザンは可)を固定する。とくに重視するのは**保存を壊さないこと**で、保存値の正規化は形だけを整え所持確認をしない(マスモン一覧を読む前でも設定が消えない)こと、手放した個体や重複は使うときにだけ落として保存値を書き換えないことを検証する。あわせて新しい保存キー `mh_rhythm_monsters_v1` へ分けていること、マスモン本体(`mh_masu_mons`)へ書き込まないこと、判定窓・スコア式・ライフを変えていないことも確認する。

`node mode/rhythm-monster-notes-check.js` は、モンスターノーツ(譜面表現・専用ノーツ表示・能力4種)を実際にNode上で動かして確かめる。譜面は通常のTAPへ `monsterSlot:1〜4` を1行足すだけで書けること、初期実装がTAP専用であること、書き間違い(同じ枠を2回・時刻の順と枠の順のずれ・TAP以外への付与・範囲外)を拾えることを固定する。能力は主血統から決まることを血統カタログの実データで確かめ(ミーア→元気／イヴリース→無敵／オボロ→元気／エイキ→根性／みたらし→我慢)、GREAT以上でだけ発動すること、元気+200・無敵6秒ダメージ0・我慢15秒50%軽減・根性の復活50とストック挙動を数値で検証する。DOWN→根性で蘇生したときに**蘇生ノーツ自身は加点せず次のノーツから再開する**ことも、スコア計算をそのまま動かして確かめる。判定窓・スコア式・ライフの値・既存の `rhythmLifeAfter` を変えていないことも併せて見る。

`node mode/rhythm-hud-wedge-check.js` は、プレイ画面のHUD(スコア・コンボ・ライフ等)が、レーンの台形の左右にできる空きウェッジ(奥へ向かって狭くなる分だけ左右に空く三角形の余白)だけを使い、台形の頂点(遠近projectionの基準点)を一切覆っていないことを実ブラウザで測る。過去にHUDへ全幅の背景パネルを敷いて台形の頂点を覆ってしまい、遠近感が変わってプレイしづらくなる不具合を実機プレイで出したため、(1)プレイエリアの高さが実際に増えていること、(2)台形の最上部・中心ピクセルがHUDの背景に覆われずレーンの背景色のままであること、(3)HUD本文の実際の描画範囲(葉要素のgetBoundingClientRect。truncateされたテキストノードのクリップ前レイアウト幅は使わない)が、それが描かれる高さの台形へ一切かぶらないこと、を4つの画面サイズ(320〜428px幅)で確認する。JSXのHUDからclassを取り出して手書きCSSへ写すため、知らないTailwindクラスが出てきたら失敗する。

`node mode/rhythm-landscape-hud-check.js` は、横画面(landscape)のHUD配置(§6.2「案A: サイドウェッジ集約」)を実ブラウザで測る。rhythm-hud-wedge-check.jsと同じ考え方を横向きビューポート(844x390 / 926x428 / 667x375)で行う。Tailwindの`landscape:`バリアントは`@media (orientation: landscape)`そのものなので、縦画面用のCSSシムをそのまま流用できず(縦向きビューポートではlandscape:が発火しない)、シム自体をlandscape:プレフィックスに対応させたうえで横向きビューポートを渡す。(1)台形の頂点がHUDに覆われないこと、(2)HUD本文(左右それぞれ)がそれが描かれる高さの台形の外側に収まること、(3)HUD本文の高さが縦画面のまま流用した場合の実測(約39%)より明確に小さいこと(20〜24%程度)、(4)ポーズボタンが横画面でも44px未満に縮んでいないこと、(5)プレイ画面自身が左右のSafe Area(ノッチ)ぶんを`env(safe-area-inset-left/right)`で確保していること、を固定する。isLandscapeという向き判定がrun・audio・スコア・コンボ・判定に一切触れていないことも確認する。


`node mode/rhythm-life-check.js` は、音ゲーの既存ライフ値・判定窓・スコア式を保ったまま、ライフ1以上での回復、0以降の不可逆DOWN、0到達判定までの加点と以降のスコア固定、曲・判定・コンボの継続、リザルトscore・ランク・BESTの固定スコア利用、保存キー不変を実処理で確認する。
`node mode/rhythm-mid-tracking-check.js` は、HOLD/SLIDEの途中追従判定(暫定値)を確認する。猶予(暫定120ms)を超えて経路・帯から外れたままの場合だけMISSを確定すること、猶予内に戻ればカウントをリセットすること、HOLDにも横ズレ判定(帯の半分幅+0.15レーン)が効くこと、途中失敗時は指を離す前にその場でMISS確定させることを、擬似DOM上でbind/record/releaseを直接動かして検証する。

`node mode/rhythm-glow-road-width-check.js` は、押したサブレーンの光(指の位置で光る台形)が、横向きの「道の幅」(ふつう・細い)に合わせて切り直されることを確認する(2026-10-07・横向きでだけ光が押した位置からずれていた)。

`node mode/rhythm-sync-audit-check.js` は、同期の総点検(2026-11-11)で入れた守りと診断を、実際に曲を流して確かめる(iPhone では、離しの合図なしに指の一覧から消えて戻っただけの指を入力にしない・Android は今までどおり・曲の時計の止まりは直し方を入れていても元の時計で数える)。資料は `docs/spec/RHYTHM_TOUCH_DIAG.md`「同期の総点検」。

`node mode/rhythm-timing-diag-check.js` は、実機でしか分からないことの診断(`stats.timing`)と、直し方の切り替え(`inputAgeCap` / `smoothSongClock` / `autoPauseOnHidden`・既定はすべて切ってある・この端末だけで入れる上書き `mh_rhythm_fix_override_v1`)が崩れていないかを確認する(2026-10-07)。報告ツール `rhythm-touch-diag.js --report` の「タイミングの診断」も見張る。

`node mode/rhythm-frame-diag-check.js` は、演奏中の1コマの重さをタッチの診断の行へ足す仕組み(`stats.frame`・2026-10-11)を見張る。足すだけ・約200バイト・frame の無い古い行を読んでも壊れない・送り先は今までどおり、を確かめる。

`node mode/rhythm-input-position-check.js` は、押した位置・時刻まわり(判定ラインより下の受付・道の外から滑ってきた指・押さえ始めの時計・疑似タップの時刻)の取り決めが消えていないかを文字で確認する(2026-10-07)。
`node mode/rhythm-audio-independence-check.js` は、音ゲーのBGM専用gainがメインのbgmGainを経由せずdestinationへ直結していること、曲ごとの音量差はsafeTrackGainで正規化すること、タップ音がもともとメインのSE音量と無関係であること、そして全体ミュート(タイトルの「音がオフです」)だけは`window.__mhAudioEnabled`経由で両方に共通で効くことを確認する。
`node mode/rhythm-failed-hold-trail-check.js` は、MISSになったHOLD／SLIDEを譜面上の終端まで薄いグレーで流し続け、TAP／FLICKは従来どおり消えること、判定・コンボ・スコアへ影響していないことを確認する。
`node mode/rhythm-screen-layout-check.js` は、音ゲーのデバッグ／オプション／プレイの各画面が「固定ヘッダー＋スクロール1つ（＋固定フッター）」で閉じ、座標校正などのデバッグUIが `document.body` 直下の固定レイヤーとしてプレイ画面へ重ならないことを確認する。あわせて実ブラウザで座標校正スクリプトを動かし、トグルがデバッグ画面とポーズメニューの中へ入ること、プレイ中に画面へ浮かないこと、ON/OFFが画面をまたいで保持されることを実測する。
`node mode/rhythm-mode-tap-width-input-check.js` は、可変幅TAPの10サブレーン入力、幅1の最小タッチ許容、左右端・範囲外、隣接同時押し、旧5レーン互換、描画projectionの逆変換、WIDTH TESTと既存ジェスチャーの回帰を確認する。
`node mode/rhythm-sky-hold-glow-check.js` は、空中のスライドを押さえている間、その下の床のレーンが光らないかを、本物の鑑賞の画面で確かめる(2026-12-23)。指を床の高さに置いたまま押さえた時と、空中の高さで押さえている間は床の光を止めないことも見る。
`node mode/rhythm-mode-hold-width-check.js` は、可変幅HOLDの幅1〜4の始点・帯・ENDバー投影、10サブレーン開始入力、幅1許容、旧HOLD互換、1指と1ノーツ、2指同時HOLD、HOLD中TAP、終端判定とSLIDE描画軽量化の回帰を確認する。
`node mode/rhythm-mode-end-bar-check.js` は、HOLD／SLIDE終端バーがruntimeで延期された値ではなく元のendTimeMsを使い、終点レーンと共通projectionへ揃い、帯と接続して入力を遮らないことを確認する。
`node mode/rhythm-mode-slide-path-check.js` は、SLIDE帯が判定と同じslidePointsの各区間を一定幅のSVG polygonとして描き、共通projection、通過済み区間の除去、終端バーとの一致、TAP／HOLD／FLICKと判定ロジックの回帰を確認する。あわせて、polygon DOM・slidePoints・frame内レイアウト計測の再利用と表示外更新のスキップも確認する。`node mode/rhythm-mode-slide-sublane-check.js` は、位置・幅補間と幅2の±0.82互換に加え、WIDTH TEST MASTERのS字・ジグザグ・0.5レーン往復・幅1→4→1・多数point・別TAP/HOLD、および多数pointでも1区間1polygonとなることを確認する。
| `node mode/rhythm-mode-hold-engine-check.js` | 音ゲーSTEP 3AのHOLD終端・早離しMISS・Pointer EventsのpointerId別2本指入力・EASY TAP回帰とNORMAL混在譜面を確認する。 |

| コマンド | 内容 |
| --- | --- |
| `node mode/difficulty-item-check.js` | 新難易度(Grand Master/Hell/Legend)の表示と色、絆経験値チケットのまとめ使いを確認する。 |
| `node mode/extreme-challenge-check.js` | 極限チャレンジ(正式版)を確認する。EXTREME〜INFINITYの倍率と解放の連鎖、Grand Master以上クリアの解放条件、アシストカード50%がEXTREME固有ルールに閉じていること、正式プレイは報酬・クリア記録を保存しデバッグプレイでは保存しないこと、既存の保存キーと全国ランキングへ混ぜていないことを見る。 |
| `node mode/extreme-reward-check.js` | 極限チャレンジの数値を本番の定義で計算して確かめる。EXTREMEの敵×13と報酬倍率、通常難易度(Beginner〜Legend)の敵性能に回帰がないこと(powerOverride=nullを0と取り違えない)、解放判定の境界を見る。 |
| `node mode/extreme-browser-check.js` | 極限チャレンジを実ブラウザで遊んで確認する。未解放時のロック表示、Grand Masterクリア後の解放、EXTREMEを押してバトルが始まること、敵の強さが×13、極限ルール発動の表示、通常難易度に影響が無いこと、正式公開の初回案内が1回だけ出ることを見る。 |
| `node mode/nightmare-rules-check.js` | NIGHTMAREのWAVE後強化50%、自動回復率・距離適性のプラス50%／マイナス200%を代表値で確認し、WAVE後距離強化との分離、EXTREMEと通常モードへの非適用も確認する。 |
| `node mode/ultimate-rules-check.js` | 正式ULTIMATEの解放・報酬・記録共通経路と、累計ターンによる敵強化・供モン加入ボーナス低下、WAVEターンによるトレーニング低下、DISTANCE BREAK、デバッグ戦との分離を代表値で確認する。 |
| `node mode/extreme-difficulty-theme-check.js` | 極限チャレンジ6難易度の固有色、色の重複なし、上位ほど少し強い発光、カード内の主要アクセントへのテーマ反映を確認する。 |
| `node mode/ultimate-card-layout-check.js` | iPhone縦画面向けに全極限難易度カードを共通の外寸(400px)へ収め、説明・「特殊ルールあり」の1行・4操作(ルール詳細/全WAVE詳細/挑戦/ランキング)・下余白と、カード・ページドット・助手コメントの分離を確認する。**特殊ルールの本文をカードへ並べていないこと**と、特殊ルール欄の文字を10px未満へ小さくして詰め込んでいないことも見る(ルールが増えるたびにカードを大きくする・文字を小さくする、という直し方を封じるため)。ルール詳細のSafe Area・縦スクロール・44pxの閉じる操作も確認する。 |
| `node mode/infinity-rules-check.js` | 極限チャレンジ INFINITY を確認する。基本設定(敵×50 / スコア×20 / 経験値×45 / ダイヤ×30 / 虹80 / ULTIMATEクリアで解放)に加えて、**特殊ルールの計算を本体から切り出してそのまま動かし**、敵+0.75%/T・加入B -0.75pt/T(最低10%)・与ダメ -1.0pt/T(最低30%)・トレーニング -0.75pt/T・距離強化50%・ガッツ150%・BREAK 25Tとその倍率・与ダメ低下→BREAKの適用順を数値表で突き合わせる。CHAOSの与ダメ50%と加入B50%、NIGHTMAREのWAVE後強化50%をINFINITYへ重複適用していないこと、既存4難易度(とくにULTIMATEの35T / -0.75pt / 下限25%)が変わっていないこと、記録キーとランキングキーが既存方式のまま分離されていること、クイックへINFINITYを足していないことも見る。 |
| `node mode/god-rules-check.js` | 極限チャレンジ GOD の正式設定、INFINITYクリア解放、神威Lv1〜5、累計ターン与ダメ低下、20Tごとの上限なしDISTANCE BREAK、Lv5の安全距離消失、複合倍率の最終1回floor、通常/デバッグ導線、既存難易度回帰、Quick除外を確認する。 |
| `node mode/god-rules-check.js` | 未公開GODの内部設定、神威Lv1〜5、20TごとのDISTANCE BREAK、安全距離のLv5解除、ターン倍率×BREAK倍率の一括適用、170Tまでの有限性、将来用記録・ランキングID、通常非公開・デバッグ限定・Quick非対応を本体helperで確認する。 |
| `node mode/extreme-rule-detail-browser-check.js` | 「ルール詳細」を実ブラウザで開いて確認する。5難易度すべてで開けて難易度ごとに違う内容が出ること、INFINITYの主要ルールが全部載ること、閉じるとシートだけ消えて**選択中の難易度が変わらない**こと、ULTIMATE未クリアならINFINITYがロックされ解放条件が読めることを、実際に押して確かめる。このサンドボックスはTailwindのCDNへ出られずクラスによる寸法が再現できないため、**見た目(px)の確認にはならない**。 |
| `node mode/chaos-rules-check.js` | CHAOSの特殊ルール(与ダメージ50%・加入ボーナス50%・消費ガッツ150%、いずれも端数切り捨て)と、極限チャレンジの説明文を確認する。 |
| `node mode/quick-chaos-check.js` | クイックCHAOSの3報酬方針、同難易度解放、特殊ルール共有、ランキング除外、デバッグ保存なし、既存記録キー、カード構成、一度きり通知を確認する。 |
| `node mode/quick-extreme-special-rules-check.js` | クイック極限難易度が極限本体の `specialRules` を共用することに加え、クイックULTIMATEの公開順・3報酬方針・自動成長低下・全回復・開始表示・固定カード高・ランキング除外・更新通知を確認する。 |
| `node mode/quick-extreme-render-check.js` | クイック難易度カルーセルの再描画で、EXTREME/NIGHTMAREが通常難易度表に無くても表示・報酬値を解決できることを固定する。 |
| `node mode/quick-difficulty-unlock-check.js` | クイックの難易度解放条件を確認する。極限のNIGHTMAREクリアでクイックNIGHTMAREが解放され、EXTREMEやCHAOSのクリアだけでは解放されないことを見る。 |
| `node mode/species-challenge-foundation-check.js` | 種族チャレンジの内部ID、既存定義を参照する14難易度の順序、初期・順次解放の純粋判定、初回クリア報酬、および本番モード選択UIへ未表示であることを確認する。 |
| `node mode/species-challenge-progress-check.js` | 種族チャレンジの種族×難易度進行保存を確認する。壊れた値の正規化、種族・難易度・クリア・初回報酬受取の独立、非破壊更新、冪等性、Expertクリアによる同種族だけのMaster解放を見る。 |
| `node mode/species-challenge-profile-check.js` | プロフィールの種族チャレンジ要約を確認する。正規化済みの11種族×14難易度から最高スコアと対応する種族・難易度を安定順で抽出し、`cleared`だけを154組中のクリア数として数えること、未記録、通常チャレンジや全国ランキングとの分離、154カードを直接描画しないこと、狭い縦画面向けの既存カード構造、タップ時の全種族ランキング導線を見る。 |
| `node mode/species-challenge-debug-check.js` | デバッグ設定内の種族チャレンジ進行画面がSTEP1 helperと既存保存キーを再利用し、種族一覧・14難易度表示・種族別の独立した解放／リセットを行うことを確認する。 |
| `node mode/species-challenge-ally-simulation-check.js` | 種族チャレンジのデバッグ画面で、勇者・供モン0〜3体の同種制約、Base/Masu同種判定、WAVE2/4/6の任意順加入、二重加入防止、加入なしでもガッツ回復対象を維持すること、加入時だけ既存の特殊難易度ボーナス計算を使うこと、新しい保存キーがないことを確認する。 |
| `node mode/species-challenge-integration-check.js` | STEP1〜STEP2の種族チャレンジ基盤を横断確認する。14難易度と種族別解放、勇者・供モン編成とWAVE加入、既存`specialRules` resolver、超越の実、保存キー、初回報酬合計、および本番UI・配布・MARKET・ランキングへ未接続であることを実値と静的検査で固定する。 |
| `node mode/species-challenge-battle-check.js` | STEP5Bのデバッグ実戦接続を確認する。Base/Masu勇者、既存通常・極限難易度、WAVE2/4/6の事前選択供モン加入、二重加入防止、候補なし進行、保存抑止、終了後の選択導線、および本番BATTLE MODE未公開を静的に固定する。 |
| `mode/species-challenge-lineage-stub.js` | （直接実行しない共有モジュール）種族チャレンジ系checkが血統ヘルパー（`monsterLineageOf` / `dexMainLineages`）を実物のまま読み込むための共通処理。「種族」は主血統なので、選択validationも報酬もここを通る。checkごとに読み込みを書き写すと片方だけ直して食い違うため1か所へまとめてある。偽物のスタブは作らない。 |
| `node mode/species-challenge-clear-flow-check.js` | 種族チャレンジの「クリアしたときに何が確定するか」を確認する。WAVE10の勝利からだけ確定すること、敗北・リタイアからは確定しないこと、1ランにつき1回だけでクリア回数が二重に増えないこと、保存するのはデバッグの「実進行保存で実戦確認」から始めたランだけであること、HOMEへ戻ると保存フラグ・確定フラグを必ず落として通常バトルへ漏らさないこと、全国ランキングへ送らないこと、自己記録が種族×難易度で独立して積み上がることを見る。★報酬の個数そのものは `species-challenge-clear-reward-check.js` が正本なので重複して持たない。 |
| `node mode/species-challenge-clear-reward-check.js` | STEP5C1の種族別クリア確定と初回の超越の実報酬を確認する。14難易度の個数、種族・難易度ごとの冪等性、途中保存後のtarget count復旧、他所持品の保持、既存2キー以外を増やさないことを見る。 |
| `node mode/species-challenge-reward-claimed-check.js` | 初回クリア報酬(超越の実)をもう受け取ったかどうかが画面で分かるかを、実ブラウザで確認する(自前でポートを開くので `python3 tools/serve.py` は不要)。保存データへ「クリア済み・受取済み」を1組だけ仕込んでから開き、受け取った難易度は報酬がグレー＋取り消し線＋「✅ 受取済み」になり、まだの難易度は元の色＋「初回クリアのみ」のままであること、クリア済みの難易度は見出しに✅が付くこと、出撃確認でも受取済みと分かることを見る。★このサンドボックスはTailwindのCSSを読めないため、色そのものではなく実際の見た目を決めているclassで判定する。 |
| `node mode/species-challenge-selection-flow-check.js` | 種族チャレンジの選択フロー(種族→難易度→勇者→供モン→確認)を確認する。種族が主血統単位であること、同じモンスターを勇者・供モンで重複させないこと、モンスターの絵を共通枠(`MonsterArtFrame`)で切らずに収めること、選択SEに既存の`Audio_.se.tap`を使うこと、難易度確定後に通常のPICK_HEROへ落ちないこと、選択フローが保存キーを読み書きしないことを見る。 |
| `node mode/species-challenge-browser-check.js` | 種族チャレンジを実ブラウザ(iPhone相当の390×844)で通しで遊んでみる。デバッグ設定(DEBUG MENU)→⚔️バトル→⚔️バトルモード→本番と同じBATTLE MODEカルーセルから入れること、種族選択(11血統)・難易度(14)・勇者・供モン・出撃確認・バトルまで進めること、勇者と同じモンスターが供モン候補に出ず同じモンスターのマスモンも「選択済み」で選べなくなること、供モン0体でも出撃できること、種族チャレンジランキングが種族タブ＋14難易度で開くこと、各画面が横にはみ出さないこと、どこでも実行時エラーが出ないことを見る。★このサンドボックスはTailwind CDNへ出られないため、見た目そのものは確認できない。 |
| `node mode/species-challenge-release-readiness-check.js` | 種族チャレンジが「一般公開直前の完成状態」になっているかを確認する。本番のクリア報酬(経験値・ダイヤ・虹のプシュケー・ブリーダー経験値・絆経験値)を既存の共通処理へ通し数値を複製していないこと、クリア回数が他モードの通算クリア数を書き換えないこと、全国ランキングが種族×難易度で154通りに分かれ既存のチャレンジ・プロ・極限のキーと衝突しないこと(Supabaseはスキーマ変更なし)、公開フラグがfalseで全国ランキングへ送らないこと、旧(モンスター1体単位)の超越の実を同じ血統のマスモンへ使えて超越強化UIからも選べることを見る。★報酬の個数そのものは `species-challenge-clear-reward-check.js` が正本。 |
| `node mode/species-challenge-unlock-check.js` | 種族チャレンジの解放条件と、公開フラグ1つで全部そろって出るかを確認する。解放条件が「チャレンジ Master・Grand Master・Hell・Legend のどれかを1回以上クリア」で、判定が既存の `mh_clears_*` を読むだけ(新しい解放フラグを作っていない)こと、解放前はモードカードの開始ボタンとランキング導線が押せず条件が画面に出ること、`SPECIES_CHALLENGE_PUBLIC_RELEASE` が false のあいだはヘルプ項目・更新履歴・助手の告知がどれも出ず、true にすると同時に出ること、難易度idがチャレンジと同名(Master など)でも `mh_hs_*` / `mh_highest_wave_*` / `mh_clears_*` / `mh_attempts_*` へ一切書き込まないこと、種族チャレンジが使う保存キーが進行の1つ(`mh_species_challenge_progress_v1`)だけであることを見る。 |
| `node mode/species-challenge-auto-join-check.js` | 種族チャレンジのWAVE中の供モン合流が、手動でもAUTOでも「出撃前に選んだ供モン」だけに限られることを確認する。AUTO設定に他モードのモンスターが残っていても候補から外れないこと、候補の作り方が`speciesChallengeJoinPool()`へ1本化され`joinCandidatePool()`が種族チャレンジを最優先すること、`setupMon`がスロットへ置く前に加入判定して弾いた供モンを盤面へ残さないこと、選択画面が無音にならないよう`BGM_STATE_MAP`へ登録されていることを見る。 |
| `node mode/pro-mode-check.js` | プロモードを実ブラウザで最初から遊んでみて、仕様どおりに動くかを確かめる。 |
| `node mode/skip-ticket-check.js` | スキップチケット(序/破/急)の値段・配布・報酬計算と、スコアやランキングに記録しないこと、勇者モン選択のタブを確認する。 |
| `node mode/eiki-debug-check.js` | 新レアモンスター「エイキ」の正式実装(市販開始後)の回帰チェック。定義(能力値・成長値・間合い適性)、通常技9個と固有技9段階、血統(ザン×？？？)、勇者特性「桜花連舞」と固有効果「緋桜連華」の実装、EXTREME等の効果倍率の掛かり方、モーション(`eikiSakuraCombo`)の登録、立ち絵・顔アイコン・染色マスク・円盤石の参照先を確認する。円盤石は、円盤の外接矩形で正規化してから外周のリングを共通の土台 `DISC_STONE_BASE` と比べ、土台を別デザインへ描き直していないかを実測する(「どのくらい違えば同じ土台か」は既存の円盤石から決めるので、検査側に固定値を書かない)。あわせて**正式実装で表へ出ていること**――マーケットに本人アイコン・円盤石アイコン・円盤石(3000ダイヤ)がそろって並ぶこと、更新履歴とヘルプに反映されていること、初期解放(`STARTER_MONSTER_IDS`)には入れていないこと――も見る。 |
| `node mode/eiki-combo-damage-check.js` | エイキの連撃を「実際の数値」で確かめる。実装(`game-system.jsx`)の連撃ブロックそのものを切り出して動かし、元ダメージ・各連撃のダメージ・スタック数・現在の加算値を並べて出す。桜花連舞(勇者=エイキのとき10%×2、自身の固有技ならさらに30%)、緋桜連華(エイキ発の固有技なら誰が使っても15%×2)、固有技1回ごとの連撃+3%が全連撃へ同じように乗ること、ザンの連撃(30%/20%)が従来どおりであることを見る。会心は乱数なので測定中だけ会心しない側に固定する。 |

### ラン中の育成・報酬・リザルト

| コマンド | 内容 |
| --- | --- |
| `node run/training-check.js` | 修行の難易度・参加券・24マスマップ・一時保存・道具・報酬・BGM/SE・二重確定防止を確認する。 |
| `node run/training-reward-check.js` | WAVE後のトレーニング（4種×2回選択）の計算・同一項目2回の複利・ULTIMATE低下・クイック非適用・2回そろうまで決定できないUIを確認する。 |
| `node run/post-wave-phase-check.js` | WAVEクリア後の強化フェーズ（トレーニング・供モン・配置・固有技・アシストカード）の手順の並びが、実際の進み方と同じ条件で組まれているか・各画面が自分の段を出すか・ラン開始時には出さないかを確認する。 |
| `node run/ally-join-view-check.js` | 供モン合流(PICK_ALLY)の画面を確認する。「現在のステータス」パネル(4ステータス＋間合い適性4距離)、候補カードが加算量ではなく合流後の値と変化量を出すこと、あふれても上側へ届くこと、そして本体の `allyJoinPreview` をそのまま動かして通常／ULTIMATE(累計ターンで加算低下)／NIGHTMARE(適性半減)の数値が実際の合流処理と一致することを見る。 |
| `node run/masu-register-check.js` | ラン終了画面(優勝/敗北/リタイア)の「マスモンとして登録する」にたどり着けるかを確認する。1WAVE以上クリアしたときだけ案内が出ること、リタイアでも獲得内訳を作ってから結果を出すこと、3画面とも中央のスクロール領域が `justify-center` ではなく(はみ出すと上側へ永久に届かなくなるため)内側を `m-auto` で寄せていること、登録の案内を獲得内訳より前に置いていることを見る。 |
| `node run/guts-recovery-check.js` | 固有技の強化画面で、強化ポイント1つを使って現在ガッツを10回復できることを確認する。押せる条件と回復後の値の式を本体からそのまま取り出して動かし、最大を超えないこと・満タンやポイント0では何も起きないこと・持っているポイントぶんだけ使えることを数値で見る。同じ描画の間に連打しても1ポイントで2回ぶん回復できないこと(同期の錠)、ガッツ回復を取り消す導線が無いこと、技の＋／－・ポイントの持ち越し・WAVEクリア時の付与・クイックモードの自動強化に触れていないこと、iPhone縦画面でタップしやすいことも確認する。 |
| `node run/bond-reward-check.js` | 周回終了時の勇者・参加・控えマスモンへの絆経験値配分、重複防止、上限・強化ポイント計算を確認する。 |
| `node run/auto-repeat-bond-level-cap-check.js` | AUTO∞の絆経験値だけが現在のブリーダーLvと個体levelCapの低い方で止まり、既存の超過Lv・XPを巻き戻さないこと、通常AUTO・手動・チケットなどの共通経路には制限が掛からないことを確認する。 |
| `node run/unique-skill-point-check.js` | 固有技ポイント(限界突破・転生で「あとで決める」を選んだときに残るぶん)を検証する。 |
| `node run/inherited-unique-definition-check.js` | 継承した固有技の定義を確認する。旧スナップショット名ではなく `monId` から最新の固有技名を参照していることを見る。 |
| `node run/inherited-unique-level-check.js` | 継承固有技のLvを確認する。ラン中の強化、Lv.8上限、明示した下位Lvを恒久Lvへ戻さないことを見る。 |
| `node run/ranking-finish-check.js` | ラン終了時のランキング処理が、再び画面遷移を通信待ちにしたり多重送信を許したりしないかを、配信用ソースと生成物の両方で確認する。実通信には依存しない。 |

### マスモンの育成・神殿・保存形式

| コマンド | 内容 |
| --- | --- |
| `node masu/enhance-point-total-check.js` | 強化ポイントの「総数」の数え方が、どの経路でも同じであることを確認する。レベルアップ(applyBondXpGain)・読み込み時の不足補填(reconcileMasuPoints)・転生の総数計算(buildMasuReincarnation)の3つが、共通関数 `levelBasedEnhancePoints`（限界突破34回以上なら1レベルにつき2〜3ポイント／Lv400まで）を使っていることを見る。さらに実際に動かして、レベル・上限・限界突破・転生・継承のどの組み合わせでも「転生して同じレベルへ戻すと総数がちょうど転生ぶんだけ増える」ことを確かめる。★ここが食い違うと、倍率で貯めたポイントが転生のたびに消えて戻らなくなる。 |
| `node masu/masu-save-pairing-check.js` | マスモン一覧(`mh_masu_mons`)の画面 state 更新(`setMasuMons`)と保存(`storeSet` または `storeSet` を注入する取引関数)が必ず対になっているかを確かめる。書き忘れ(画面だけ反映されて再起動で戻る)を機械的に止める。 |
| `node masu/save-transaction-check.js` | 複数キーをまとめて保存する取引関数 `saveStoredValuesOrRollback` を、storeGet/storeSet を差し替えて実際に走らせ、成功・途中の例外・読み戻し不一致・巻き戻しの一部失敗のどれでも「全部 before か全部 next」にしかならないことと、神殿の 6 箇所(合体・限界突破・超越・超越交換・転生・再生)がそれを通していることを確かめる |
| `node masu/monster-power-check.js` | 総合力(モンスターの育成結果を1つの数値にした派生指標)の計算式を検算する。能力1あたりの点・間合い適性1段階=+10・4距離すべてを合計すること・固有技1個=+100とLv1段階=+200/3、未使用強化ポイント/絆Lv/限界突破/転生/合体/勇者特性/合流ボーナスを加点しないこと、最後だけ四捨五入すること、一括強化のプレビューが実データを書き換えず確定後の値と一致すること、詳細・一覧・並べ替え・強化画面が同じ共通関数を使っていることを確認する。 |
| `node masu/monster-list-filter-check.js` | ベースモン一覧・マスモン一覧が種別チェックの影響で空にならないか確認する。 |
| `node masu/masu-growth-breakdown-check.js` | マスモン詳細の育成内訳を実ブラウザ(390px / 375px)で確かめる。ステータスが1項目1行で現在値がいちばん目立つこと、基礎UP(超越)0ならピンクのバッジを・通常強化0なら緑のバッジを出さないこと、行や距離をタップすると「元 ＋ 基礎UP ＋ 強化 ＝ 現在」の内訳が開いて数字が必ず一致すること、ステータスと間合い適性の内訳を同時に開けて内訳自体は1つずつしか開かないこと、桁が大きい個体でも現在値が欠けず要素が画面外へ出ないこと、全画面の不透明なレイヤーが二重にならないこと、下まで送っても中身が枠に収まること、ベースモン詳細には内訳もバッジも出ないことを見る。★見た目を測るため、配信している `monster-hero/tailwind.css` をそのまま使う(効いているかも毎回確かめる)。 |
| `node masu/monster-detail-unified-check.js` | モンスター詳細(編成・ベースモン一覧・マスモン一覧・勇者モン選択・ランキング)が、外枠・上部サマリー・本文まで1つのマスターUIを通っているか確認する。呼び出し元固有の操作だけを引数で受け取っていること、上部サマリーの並び(総合力・絆Lv/上限・限界突破・転生・超越)、限界突破(rebirthCount)と転生(reincarnateCount)を取り違えていないこと、一覧カードでも超越を含む育成表示が欠落していないことも見る。神殿の再生確認は、購入前の基礎性能表示だけ本文部品を直接再利用する例外として検査する。 |
| `node masu/monster-detail-actions-check.js` | マスモン詳細の育成導線が対象個体を引き継ぎ、神殿の機能を混ぜていないことを確認する。 |
| `node masu/auto-repeat-breakthrough-setting-check.js` | AUTO∞の個体別「自動限界突破」設定を確認する。OFF / ブリーダーLv自動追従 / 固定Lvの3モード、既存の数値設定をfixedとして引き継ぐ後方互換、不正値のOFF化、既存`mh_masu_mons`だけへの保存、スマホ向けselect、現在の追従上限表示を見る。 |
| `node masu/auto-repeat-breakthrough-execution-check.js` | AUTO∞自動限界突破の内部判定を確認する。固定Lv・自動追従・OFF、カンスト・素材・ブリーダーLv上限、既存数値設定の互換、ID重複排除、複数個体の順次残高判定、限凸後のダイヤ/虹のプシュケー保護境界、手動限界突破の非影響を見る。 |
| `node masu/bulk-enhance-check.js` | マスモンの「まとめて強化」が正しく動くか確認する。 |
| `node masu/direct-enhance-input-check.js` | 通常強化・超越強化のポイント数直接入力を確認する。整数だけを受け付け、残りポイントと間合い適性Mの上限で止まること、従来の1P・5P・10P・MAXと長押し操作を残すこと、ヘルプ・更新履歴への反映を見る。 |
| `node masu/breeder-level-cap-check.js` | ブリーダーレベルの計算(`levelInfo`)に実質的な上限が無いことを確認する。以前はループの安全策(200回まで)がそのままレベル上限になっており、Lv.201から上がらなくなっていた。固定回数の`for`ループが残っていないこと、実際に計算関数を動かしてLv.201を超えて正しく上がることを見る。**あわせて、その打ち切りが兼ねていた安全弁の代わりが効いているかも見る**: `NaN`・`Infinity`・文字列などの壊れた保存値は「`xp < need`」がいつまでも偽になるため、守りが無いとその場で無限ループして画面が固まる。1秒以内にLv.1へ落ち着くこと、正しい数値文字列は従来どおり数値として扱うこと、極端に大きい経験値でも短時間で終わることを確認する。 |
| `node masu/fusion-rebirth-check.js` | 合体で上がったレベルぶんの強化ポイントが配られるか、合体・転生の消費ダイヤ単価(絆レベル1あたり50)を確認する。 |
| `node masu/fusion-detail-check.js` | 合体詳細ページと、ランキングへ載せる合体履歴・総合力スナップショットを確認する。 |
| `node masu/fusion-breakthrough-check.js` | 合体と同時に行う複数回限界突破の事前計算を、本番関数で検証する。 |
| `node masu/fusion-reincarnate-bonus-check.js` | 転生ボーナスを確認する。旧セーブを一度だけ正規化すること、保存済みの実ボーナスを回数から再計算しないこと、二重実行ロックを継承加算より前に取ることを見る。 |
| `node masu/fusion-animation-browser-check.js` | 通常合体と「限界突破して合体」が、実ブラウザで同じ演出を最後まで表示することを確認する。 |
| `node masu/rebirth-check.js` | Lv30上限移行の補償、二重補償防止、転生条件・費用・効果、固有技Lv、星表示、演出、保存キー、神殿BGMを確認する。 |
| `node masu/breakthrough-item-check.js` | 限界突破専用アイテム「虹のプシュケー」を確認する。所持数がそのまま限界突破の可否になるため、数え方を固定する。 |
| `node masu/breakthrough-star-check.js` | 限界突破の★(凸数と色・個数)と、最終限界突破(Lv.180 → Lv.200)を確認する。★は保存せず `rebirthCount` から毎回組み立てる。 |
| `node masu/donation-check.js` | 神殿の寄付額、マスモン削除、8体編成の補正、二重実行防止、保存キー、BGM・戻り先・一覧タイトルを確認する。 |
| `node masu/temple-update-check.js` | 神殿の合体・寄付・再生の仕様と後方互換性を編集元ソースから確認する。再生個体の90〜110%の能力差と間合い適性の維持、既存個体との互換性、合体の費用・継承条件、寄付報酬、二重処理ロック、円盤石画像の実在を見る。 |
| `node masu/unique-setting-check.js` | マスモン詳細の「固有技設定」(並び順・初期技)を実装から取り出して確認する。安定キー(自前=`own` / 継承=`inhId:<id>`)で保存すること、並び替えても各技の固有技Lvが入れ替わらないこと、旧セーブ互換(設定なし→従来順／初期技なし→自前／消えた技は無視／増えた技は末尾へ／無効IDは自前へフォールバック)、バトルで初期技が最初に選ばれ切替候補も設定順になること、「初期状態に戻す」が固有技Lv・固有技Pを戻さないこと、新しい保存キーやAUTO設定を増やしていないこと、画面(↑↓ボタン・44px以上・初期技表示)とヘルプ・更新履歴・仕様書までを見る。 |
| `node masu/transcendence-check.js` | 神殿の「超越」(Lv400・35凸の個体だけが行える、Lv上限を500まで伸ばす育成)を実装から取り出して確認する。解放条件・コスト(虹のプシュケー5,000＋ダイヤ100万)の1回だけの消費、限界突破の上限が35凸のままであること、Lv400以降の必要XP、超越ポイントの入り方と100個→1Pの交換、基礎値・間合い適性への反映と上限M、転生・リセットで消えないこと、旧セーブが未超越として読めること、画面まわり(入口・確認・演出・バッジ)とヘルプ・更新履歴を見る。 |
| `node masu/soul-rank-step1-check.js` | 魂格システムSTEP1の基盤を確認する。旧個体の正規化、魂格0〜ⅤのLv上限基盤、Lv500以降の正式XP、Lv501〜1000の魂格P初到達と転生後の二重取得防止、Lv401〜1000の実Lv帯別超越P、転生保持、共通絆XP経路、新しいmh_*保存キーを増やしていないことを固定する。 |
| `node masu/soul-rank-step2-check.js` | 魂格システムSTEP2の魂格進化Ⅰ〜Ⅴと勇者の証を確認する。5段階の必要Lv・Lv上限・ダイヤ・証コスト、進化で実Lv/XPを変えないこと、高難度の実クリア報酬とQuick/デバッグ除外、3保存値のロールバック、神殿導線、所持・リザルト表示、Safe Area・44/52px操作、STEP3以降を混ぜていないことを固定する。 |
| `node masu/soul-rank-step3-check.js` | 魂格システムSTEP3を確認する。18種の魂格特性、魂格Pの導出・振り分け、+1/+5/MAX・連携1回限り、物理上限、魂格再編の書と勇者の証交換、使用済み魂格P×10の総合力、マスモン詳細から専用全画面・3タブ・個別強化シートへ進むUI、既存mh_*保存互換、STEP4以降へ未接続であることを固定する。 |
| `node masu/soul-rank-step4-check.js` | 魂格システムSTEP4の戦闘接続を確認する。本人攻撃補正、会心・連撃、省気、鉄壁、統一特殊防御、威圧、自動ガッツ、連携、手動/AUTO共通経路を固定する。 |
| `node masu/soul-rank-step5a-check.js` | 魂格システムSTEP5Aの合体継承を確認する。副の方が上位魂格のときだけ選択可能、不足段階の進化コスト合算、主の魂格P履歴・特性維持、副の最高到達Lv・特性非コピー、保存失敗時のロールバック、通常合体維持を固定する。 |
| `node masu/soul-rank-step5b-check.js` | 魂格システムSTEP5Bのランキングスナップショットを確認する。記録時の魂格段階・振り分け・使用済みPを保存し、未使用Pを保存しないこと、旧ランキング互換を固定する。 |
| `node masu/soul-rank-step5c-check.js` | 魂格システムSTEP5Cのランキング表示を確認する。ランキング一覧の記録時魂格バッジ、詳細の魂格段階・全振り分け・使用済み魂格P、読み取り専用表示を固定する。 |
| `node masu/soul-rank-step6a-check.js` | 魂格システムSTEP6Aの魂格バッジを確認する。魂格Ⅰ〜Ⅴの青/黄/緑/赤/虹、魂格Ⅰ以上で「超」を置換、魂格Ⅴの常時アニメーション禁止、個体表示への共通接続を固定する。 |
| `node masu/transcend-fruit-item-check.js` | 全プレイアブル種のbaseIdから種族別「超越の実」のitemIdが生成され、虹の実と各種族の所持数が独立すること、追加・消費・不足・不正値を安全に扱い、既存の`mh_owned_items`以外へ保存キーを増やさないことを確認する。 |
| `node masu/transcend-fruit-use-check.js` | 選択した種族別／虹の超越の実だけを1・10・MAXで消費して既存の超越ポイントへ加算すること、別種族・不足を完全拒否し、未超越・低Lv個体や他の育成値を変えないこと、および2保存キーの再読込不一致時に両方を更新前へ戻すことを確認する。 |
| `node masu/transcend-badge-position-check.js` | 超越マーク(「超」の丸バッジ)が、丸く切り抜いたモンスターの絵に重なっていないかをブラウザで測る。本番のCSSと本番で使っている枠の大きさ(48/56/64/68/80/36px)をそのまま持ち込み、「絵の丸」と「マークの丸」の中心距離が半径の和以上あるかを数値で確かめる。角へ置けば必ず外、とは限らないため。 |
| `node masu/masu-enhance-layer-check.js` | マスモンの詳細・通常強化・超越強化を実ブラウザで開き、画面いっぱいの不透明なレイヤーが同時に2枚重なっていないかを測る。詳細モーダル(z=31000)が強化画面(z=30000)を覆って超越強化が見えなくなる不具合を出したため。虹のプシュケーの交換UIが実際に見えているか、戻ったあとに暗い画面が残らないかも確認する。`python3 tools/serve.py` で配信した状態で実行する。 |
| `node masu/transcend-debug-check.js` | 超越デバッグ画面(デバッグ設定 →「超越確認」)を実ブラウザで開いて確認する。入口がデバッグ設定の中だけであること、画面が出て超越マーク・対象選択・準備のボタンがそろっていること、演出が再生されセーブが変わらないこと、書き換えるのが既存の保存キーだけで必ず確認を出すこと、デバッグ専用なので更新履歴・ヘルプへ載せていないことを見る。`python3 tools/serve.py` で配信した状態で実行する。 |
| `node masu/party-set-check.js` | 編成セット(セット1〜5、通常用など)の正規化を確認する。 |
| `node masu/pasture-check.js` | HOME放牧設定の0体・1体・5体保存、旧セーブ互換、削除済みID除外、歩行タイマーの停止を確認する。 |
| `node masu/masu-baseline-resolution-check.js` | マスモンの旧形式を非変更で維持すること、新規通常・再生個体の新旧表現と総合力、再生乱数回数、適性強化・リセット・転生、最新ベースへの新形式だけの追従、適性上限Mに加え、第4段階の非保存ドライラン分類・候補・保全・一覧集計を確認する。 |
| `node masu/legacy-regeneration-baseline-check.js` | 旧再生個体の4能力から歴代ベースを判定する純粋関数を検査する。 |
| `node masu/legacy-dist-apt-boosts-check.js` | 第6B-2の旧距離適性候補について、通常種の安全判定・不正値拒否・旧ゴーレム保留・新形式ゴーレム正常・入力非変更・保存処理不在を確認する。 |
| `node masu/legacy-masu-migration-diagnosis-check.js` | 第6B-3の個体全体診断について、能力・間合いの独立分類、SAFE_EXACT/PARTIAL/AMBIGUOUS/BLOCKED/ALREADY_MODERN、歴代ベースからの個体差と能力変化量、間合い・既存ポイントの保全、総合力再計算、入力非変更、保存処理不在を確認する。 |
| `node masu/safe-masu-baseline-migration-check.js` | 第6Cの実移行について、SAFE_EXACTだけへの診断候補追加、全非対象分類の無変更、保存直前の個体差・基礎値差ぶんの能力変化・4距離・現行式の総合力・ポイント・旧フィールド・再診断、冪等性、歴代ベース、34凸・35凸、旧保存への再適用を確認する。 |

### モンスター個別・アシストカード・マーケット

| コマンド | 内容 |
| --- | --- |
| `node monster/monster-stats-table.js` | 新しい味方モンスターの数値を決めるときに出す比較表。全20種を合計順に並べ、ライフ・ガッツ・ちから・丈夫さ・合計の幅と、間合い適性の分布、供モン加算の幅を出す。`--hp 420 --guts 140 --atk 200 --def 40` のように仮の値を渡すとその行を差し込んで順位と「下から何番目か」を示し、`--like Pixie` で近い4種だけを並べる。検査ではなくレポート。 |
| `node monster/golem-balance-check.js` | 勇者モンの素の能力が壊れた形になっていないかを、実装と同じ式で見張る。 |
| `node monster/snegurochka-check.js` | スネグーラチカ系3体の基礎能力・適性・合流値、絶氷の楔の状態と距離条件、自動ガッツ回復率の加算と上限(勇者限定)、特性説明を確認する。 |
| `node monster/mermaid-monsters-check.js` | ウンディーネ／ヤオビクニ(スネグーラチカと同系統の人魚)を確認する。ステータス・合流ボーナス・距離適性・通常技9段階・固有技9段階・専用モーション・絶氷の楔と氷海の支配者の共有、マーケット6商品、アイコンを画像複製ではなくscale/x/yで合わせていること、3色染色の部位、スネグーラチカに影響が無いことを見る。 |
| `node monster/mermaid-browser-check.js` | ウンディーネ／ヤオビクニを実ブラウザで確認する。マーケットのアイコン／円盤石タブに6商品が並ぶこと、4つのブリーダーアイコンと2つの円盤石を実際に購入できること、円盤石でモンスターが解放されベースモン一覧に出ること、購入したアイコンがプロフィール選択に並び設定でき、再読み込みしても残ることを見る(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node monster/meloso-assist-check.js` | メロソのカード定義、マーケット解放、6枠維持、回復・ガード・枚数条件・次ターン予約・予測共通化を確認する。 |
| `node monster/kiki-assist-check.js` | ききのアシストカード(応援／本気／全力全開)の定義と種別を確認する。 |
| `node monster/poltz-assist-check.js` | ポルツのアシストカード(弁当／挫折／目覚め)の定義と、発動処理を実際に動かして1回あたり・累計の効果量とEXTREME倍率、発動する／しない場面の結線を確認する。 |
| `node monster/lineage-dex-check.js` | 血統データ(主血統×副血統)とモンスター図鑑を確認する。全プレイヤーモンスターに血統と図鑑説明があり欠損や綴り間違いが無いこと、純血/派生種/レアの判定、？？？(レア血統)を安全に扱えること、モンスターがいない血統に画像を作っていないこと、図鑑の一覧・詳細が全モンスターぶん組み立てられること(体数は実データから数える)、解放判定に既存の mh_unlocked_monsters を使い図鑑用の保存キーを増やしていないこと、技・能力を既存データから引いていること、ヘルプ/更新履歴/仕様書の反映までを見る。 あわせて**図鑑が種族(主血統)順に並んでいること**も見る。同じ種族がひとまとまりで出るか、種族の並びが血統カタログの定義順か、種族の先頭がその種族を代表するモンスターか、絞り込みチップも同じ順かを、期待する並びを検査側へ書き写さずに性質として確かめる(以前は `ALL_PLAYER_MONSTERS` の定義順のままで、モンスターを足した順に並び同じ種族が離れて出ていた。2026-09-08・ユーザー指摘)。 |
| `node monster/monster-list-filter-check.js` | モンスター一覧(編成・ベースモン一覧・マスモン一覧)の並べかえと種族しぼりこみを確認する。画面で選べる並べかえがすべて保存できること(片方だけに足すと「選べるのに開き直すと戻る」になる)、種族の項目を持たない既存の保存値が既定値で補われ並べかえ・表示設定を失わないこと、しぼりこみと並べかえが同時に効くこと、種族名を画面へ書き写していないことを見る。 |
| `node monster/market-icon-check.js` | マーケットのアイコン商品を確認する。 |
| `node monster/kenshi-mocchi-check.js` | 新レアモンスター「剣士モッチー」(モッチー×？？？)の正式実装の回帰チェック。定義(能力値350/185/25/130・間合い適性A/A/C/D・供モン加入値)、通常技9個と固有技9段階(`ソニック・リープ`〜`スターバースト・ストリーム`)、固有倍率2.4/消費ガッツ48が既存の共通成長式でLv8に6.4倍/128になること、血統(モッチー×？？？)と図鑑説明を見る。**勇者特性「二刀流」と固有効果「ソードスキル」は数値で実測する**――`ATTACK_COMBO_RULES` と `buildAttackHits` を実装から切り出して動かし、通常攻撃の50%+50%分割、自身の固有技の10%×3、ソードスキルの20%×2、連撃ダメージ+3%が各連撃の率へ加わること、3充填ごとの永久追加連撃10%に本数の上限が無いこと、連撃が「直前のヒット」ではなく分割前の基準ダメージ基準であること、継承した固有技では勇者特性ぶんが付かないことを確かめる(ハム・ザン・エイキ・パンドラ・アーク・モッチー・ミタラシのヒット列が変わっていない回帰も同じ場で測る)。あわせて同時使用可能枚数+1が `HERO_CARD_BONUS_MONSTER_IDS` の1か所だけで決まること、**正式実装で表へ出ていること**(マーケットに本人アイコン・円盤石アイコン・円盤石3000ダイヤ、更新履歴・ヘルプへの反映、初期解放には入れないこと)、専用モーション `kenshiTwinBlade` の登録、染色が5部位として成立していること、デバッグ画面(モンスター画像・染色確認)の枠が本番と同じ形であることも見る。正式実装前に使っていた `kenshi-mocchi-debug-check.js` は、④を「表へ出ていること」へ反転させたうえでこのファイルへ畳んである。 |
| `node monster/monster-art-fit-check.js` | ウンディーネ・ヤオビクニ(縦長2:3の立ち絵)が、丸枠・正方形枠の一覧で頭のてっぺんや尾びれを欠かさず表示できているかを確認する。 |

### ランキング（Supabase）

| コマンド | 内容 |
| --- | --- |
| `node ranking/ranking-check.js` | ランキングの集計仕様(スコアは当時のまま固定/ブリーダーLv・絆Lvは最新)を確認する。通信はスタブ。 |
| `node ranking/ranking-request-check.js` | Normal/Hard/MasterのData APIリクエスト、難易度正規化と`eq`取得、旧`clear_id=NULL`表示、`clear_id`重複防止を通信スタブで確認する。 |
| `node ranking/species-all-ranking-check.js` | 種族チャレンジの「全種族」ランキング(種族を問わない全国ランキング)を確認する。`Species-all-<難易度id>` は保存には使わない読み取り専用の合成キーで、取得のときだけその難易度の全種族ぶんの `Species-<血統id>-<難易度id>` へ展開し、`in.(...)` で1回のリクエストにまとめる。実装から関数を切り出して動かし、キーの組み立てと読み戻し・実在キーだけへの展開・他モードのキーが混ざらないこと・組み立てたURLが元のキー一覧へ戻ること・送信側は種族別キーのままで全種族キーへ書き込まないこと・タブの並びと取得キーの決め方までを見る。 |
| `node ranking/ranking-normal-display-check.js` | NormalのGET 3件が変換・絞り込み・並べ替え・重複排除を経て、正規化済みの同一stateキーで画面へ3件表示されることを確認する。 |
| `node ranking/ranking-normal-integration-check.js` | 結果送信の入口からinsert相当、成功判定、ローカル退避までを一続きで確認する。 |
| `node ranking/ranking-refresh-race-check.js` | 保存前GETと保存後の強制GETの競合を、Normalのstate反映まで再現する回帰テスト。 |
| `node ranking/ranking-party-check.js` | ランキングpartyの役割保存、旧記録互換、供モン人数と勇者重複防止を確認する。 |
| `node ranking/ranking-member-level-check.js` | スコアランキングの編成に、そのプレイ時点の絆Lvが表示されるか確認する。 |
| `node ranking/ranking-monster-icon-check.js` | ランキングのモンスターアイコンがID・名前・旧記録から解決できるか確認する。 |
| `node ranking/ranking-monster-detail-check.js` | ランキングの編成から開くモンスター詳細を確認する。 |
| `node ranking/ranking-detail-distance-check.js` | ランキングの表示まわり(間合いの出し方など)を確認する。 |
| `node ranking/ranking-dye-color-check.js` | ランキングの記録に載せる染色カラーが、実際の染色と同じ部位に付くかを確認する。 |
| `node ranking/ranking-dye-cost-check.js` | ランキングの編成に実際の染色色を出す場合の重さを実測する。 |
| `node ranking/ranking-run-stats-check.js` | スコアランキングの「◯◯ターンでクリア」「WAVE ◯ で終了」を、Supabaseをスタブした実ブラウザで確認する。列がある場合の表示(クリアはターン数・途中終了はWAVE・古い記録は何も出さない)に加えて、**列がまだ無い環境でスコアの保存が落ちないこと**を見る。ここが崩れるとSQLを適用するまで新しい記録が1件も残らなくなる(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node ranking/profile-frame-check.js` | プロフィールフレーム(アイコンの外側に重ねる飾り枠)をまとめて確認する。未公開(`released:false`)の豪華フレームが選択画面にもランキングにも出ないこと、共通部品 `ProfileAvatar` を全画面が通ること(フレームは `pointer-events:none`・外側を切らない・太さは割合)、図鑑/マーケット/円盤石には付かないこと、`profile_frame` の列がまだ無い環境でもスコアが必ず保存されること(実際に送信関数を動かして確かめる)、順位・スコアの決め方が変わっていないことを見る。 |
| `node ranking/profile-frame-unlock-check.js` | 助手の仲良し度でもらえる飾り枠のしかけを見る。助手ごとに3枚・Lv2/5/7 であること、**`released`(描いてよいか)と `unlock`(自分が選べるか)が別物**であること(一緒にすると解放した人の枠が他人の画面で消える)、間のLvを飛ばしても取りこぼさないこと、保存キーが新設のみであること、一度もらったら外さないことを、実装の関数を動かして確かめる。 |
| `node ranking/profile-frame-unlock-browser-check.js` | 同じものを実ブラウザで通す。仲良し度が低い人(鍵つきで並ぶ・押すと条件と進み具合が出る・押しても選べない)と、高い人(起動しただけで配られている・助手が知らせる・選べる)の2通りで確かめる(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node ranking/breeder-profile-check.js` | ランキングに出す「いまの見た目」(`breeder_profiles`)のしかけを見る。引き当ての規則(①ID ②名前が1人に定まるときだけ ③見つからなければ記録の値)を実装そのものを動かして確かめ、**記録(`rankings`/`bond_levels`)を書き換えていないこと**・表がまだ無い環境で壊れないこと・送るきっかけが1か所だけで、起動してセーブデータを読み終えた時点でも送る(一度も設定を変えていない人も登録される)こと・全ランキングの7つのエントリ生成が差し替えを通ることを見る。 |
| `node ranking/breeder-profile-browser-check.js` | 同じものを実ブラウザで通す。記録にはすべて**昔の見た目**を入れ、プロフィール表だけに**いまの見た目**を置いて、①IDが合えば改名していても新しい見た目で出る ②IDの無い古い記録も名前が1人に定まれば出る ③同名の人が2人いるときは当てない ④表に居ない人は記録のまま、の4つに分かれることを確かめる。あわせて**改名しても1人1行にまとまる**こと(ブリーダーLv・絆Lv)も見る(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node ranking/profile-frame-sql-check.js` | `docs/sql/rankings/PROFILE_FRAME_*.sql` を、実際の PostgreSQL へ流して確かめる。本番と同じ順番でSQLを流した使い捨てのデータベースを作り(`RHYTHM_TOTAL_APPLY` → … → `RANKINGS_SCORE_BIGINT_APPLY` と `BOND_LEVELS_APPLY`)、そのうえで `rankings` 側と `bond_levels` 側それぞれの予行演習 → 本番用 → 確認用を通す。列が増えること・ビュー4つと関数5つがフレームIDを返すこと・**集計の型と値を変えていないこと**・二重適用に強いこと・変な値を検査制約が弾くことを見る。SQLはCIで実行していないため「本番で流すまで分からない」ずれ(2026-09-15の `42P16` など)を、ここで拾う。PostgreSQL が入っていない環境では SKIP する。 |
| `node ranking/profile-frame-browser-check.js` | プロフィールフレームを、Supabaseをスタブした実ブラウザで通して確かめる。HOME → プロフィール → フレームを選ぶ → 再読み込み → ランキングまで実際に進み、フレームなしのときに枠の要素が1つも無いこと(いまと同じ見た目)、選んだその場でHOMEとプロフィールへ反映されること、再読み込みしても残ること、未公開フレームが選択画面に出ないこと、ランキングに他プレイヤーの枠が出ること、32pxのアイコンでも枠が2px以上はみ出すこと、枠が親に切られていないこと、iPhone縦画面で横にはみ出さないことを見る(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node ranking/bond-ranking-check.js` | 絆ランキングの全party集計、新旧個体識別、最高Lv重複排除、空・失敗表示を確認する。 |
| `node ranking/bond-ranking-dedupe-check.js` | 同じ人・同じ種類のマスモンが、個体ID付きの記録と古い記録に分かれて二重に並ばないことを確認する。 |
| `node ranking/power-ranking-check.js` | 総合力ランキング（バトルモード選択画面の「総合力」タブ）を確認する。並べ替えの本体 `collectPowerRankingEntries` を実際に動かして、総合力の高い順になること・総合力が残っていない古い記録を参考値で補わないこと・同点のときの並びが安定することを見る。あわせて、種族タブが絆Lvと同じ血統idで絞れているか、タブを押したときの取得が `levelKind='bond'`（絆Lvと同じ1回）になっているかも見る。ここをタブ名の `'power'` のまま渡すと、存在しない取得になって一覧が永久に空になる。 |
| `node ranking/bond-levels-live-sync-check.js` | 絆Lv・総合力ランキングのリアルタイム更新(2026-09-27)を確認する。手持ちのマスモンから作る行が周回の終わりと同じ `bondLevelRowsFromParty` を通ること、前に送った内容と同じ行は送らず育てた個体だけを送ること、保存した指紋(`mh_bond_live_sync_v1`)が壊れていても落ちないこと、画面側が読み込み完了前に送らず・送れた行だけを覚えることを見る。 |
| `node ranking/power-ranking-browser-check.js` | 総合力ランキングのタブを、Supabaseをスタブした実ブラウザで開いて確かめる。文字列の検査では拾えない「タブを開いた瞬間だけ真っ白」を防ぐためのもので、バトル → 「総合力」タブまで実際に進み、一覧が出ること・絆Lvではなく総合力の高い順に並ぶこと・総合力が残っていない古い記録が載らないこと・行の「詳細 ›」から1体ぶんの詳細が開くことを見る（`python3 -m http.server 8899` でルートを配信した状態で実行する）。 |
| `node ranking/bond-ranking-species-check.js` | 絆Lvランキングのタブが主血統（種族）ごとにまとまっていることを確認する。タブの並びを画面側へ書き写していないか、全モンスターに主血統があるか（タブから漏れないか）、モンスターidを持たない古い記録も名前から種族を引けるかを見る。 |
| `node ranking/battle-log-check.js` | レイドの1回ごとの記録(raid_battle_logs・2026-10-21 下準備・docs/spec/BATTLE_LOG.md)と記録の範囲を確かめる。`RELEASE_FLAGS.battleLog` が偽で、偽のあいだは送らないこと(真にすると raid_battle_logs へ1回送る仕組みが動くこと)、送る形が決めた項目(イベント・a/b・段階・source・結果・ダメージ・ターン・スコア・monsterId・数)だけで名前・ブリーダーID・マスモンの中身を通さず、レイドでない入力からは行を作らないこと、送る所がレイドの2か所(レイドバトル・グランドスラム / モンヒロビート挑戦)だけで通常のバトルからは送らないこと(2026-10-21 社長「レイドとタクティクスプロのベースモンのデータでいい」)、raid_jack_hits への送り方を変えていないこと、SQL(docs/sql/battle-log/BATTLE_LOGS_*.sql)が新しい表2つだけを作り、本番用が1本・1つのトランザクションで、予行演習が同じ中身で rollback、確かめ用が読むだけなことを見る。 |
| `node ranking/tactics-pro-log-check.js` | タクティクスプロの1回ぶんの記録(tactics_pro_logs・2026-10-21 下準備・docs/spec/BATTLE_LOG.md)を確かめる。ベースモンだけの回に限る(マスモンが混ざれば入れ物を作らない)こと、`RELEASE_FLAGS.battleLog` が偽なら入れ物を作らず送らないこと、真にして10 WAVE ぶんを流すと難易度・勇者モンと間合い・候補5体・WAVE ごとの3体と選んだ1体・アシカ・トレーニング・EX・固有技・与えた/受けたダメージ・倒れた回と敵・WAVE ごとの残りライフ・届いた WAVE・ターン・負けた原因が全部入ること、勝ち・やめた回も1行になること、名前が入らず大きさが上限(24KB)に収まること(1回のおおよその大きさを出す)、ゲームの14か所につながっていること、SQL が既存の表に触らないことを見る。 |
| `node ranking/bond-ranking-submit-check.js` | 絆Lvランキングへ、そのプレイの絆Lv(`party[].bondLevel`)がちゃんと載るかを確認する。 |
| `node ranking/bond-levels-table-check.js` | 絆Lvの正本テーブル(`bond_levels`)まわりを、Supabaseをスタブした実ブラウザで確認する。テーブルがある場合は正本の全員が並び、正本にまだ載っていない人は記録側の集計で補われること、テーブルが無い場合(適用前)は404を受けても壊れず従来どおり表示されることを見る(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node ranking/bond-levels-schema-match-check.js` | アプリが送るリクエストの形(取得する列・upsertで送る列・`on_conflict`・`Prefer`)と、本番へ適用したテーブル定義(`docs/sql/bond-levels/BOND_LEVELS_APPLY.sql`)が食い違っていないかを突き合わせる。上のスモークはSupabaseを差し替えた偽物で動くため、列名を打ち間違えても200が返って通ってしまう。`bond_levels` は削除の権限をわざと与えていない(消せない)ので、間違った形で書き始める前にここで止める。`rankings` へ後から足した列(`docs/sql/run-stats/RUN_STATS_APPLY.sql` の `turns` / `reached_wave`)も同じ考え方で照合する。 |
| `node ranking/breeder-ranking-browser-check.js` | Supabaseをスタブした実ブラウザで、全難易度のブリーダーLv集約、重複排除、複数件のDOM表示、タブ往復後の保持を確認する。 |
| `node ranking/breeder-ranking-paging-check.js` | ブリーダーLvランキングが「よく遊ぶ人の記録に取得枠を食われて下位の人が消える」状態に戻っていないかを、Supabaseをスタブした実ブラウザで確認する。記録が数百件ある人と1件しかない人を混ぜ、全員が並ぶこと・1人1件にまとまること・ページ送りしていることを見る(`python3 -m http.server 8899` でルートを配信した状態で実行する)。 |
| `node ranking/emergency-audio-breeder-check.js` | 起動タップ内の音声有効化、保存ミュート保護、ブリーダーLvランキングの独立取得と表示状態を確認する。 |

### 助手（みゅあ・きき）

| コマンド | 内容 |
| --- | --- |
| `node assistant-check.js` | 助手(ナビゲーター)システムを確認する。助手の定義・表情画像・場面(scene)の登録・吹き出しの共通コンポーネントに加え、JSXで使うsceneが実在すること、sceneのhelp参照先が実在すること、1画面につき5種類以上のセリフがあること、実際に引いて直前と同じものが出ないこと、条件つきのセリフが通常より優先されること、説明書のような言い回しや語尾の偏りが無いことを見る。 |
| `node assistant-bond-check.js` | 助手との仲良し度を確認する。段階と呼び方、どのLvでも話すことが尽きないか、行動ごとの獲得量と1日上限が指定どおりか(表で1つずつ突き合わせる)、1日の合計上限が行動ごとの上限の合計へ自動追随しているか、Lvアップに必要な累積量を変えていないか、みゅあとききの保存が混ざらないかを見る。**助手のアシストカード分は本体の `grantEquippedAssistantCardBond` / `addAssistantBondFor` を取り出して実際に走らせ**、みゅあカード→みゅあ・ききカード→きき・選択中の助手が別でも本人へ入ること、両方編成なら両方へ入ること、編成保存だけでは増えず実際のバトル開始とカード使用でだけ数えること、選んでいない助手のLvアップ通知を出さないことまで確認する。加えて、**解放の案内(その画面で一度だけ出す説明)の土台**も見る。案内がデータで定義されid が重ならないこと、解放Lvに届くまで出さず届いたら出ること、本文へLvを直書きせず助手ごとの呼び方の例に合わせて変わること、一度見たら二度と出ないこと、既読の記録が壊れた値でも文字列の配列へ落ちること、記録が新しい保存キーへ分かれていること、**画面(プロフィール)から実際に呼び出して起動時に既読を読み・読み終えたら保存しているか**、アップデートの案内(HOME)と出す画面が分かれていること、ヘルプと更新履歴に書いてあること、そして「あとからセリフを足す束(`linesExtra`)がある」「どの場面も5本以上ある」ことを確かめる。描画そのものは `assistant/assistant-unlock-notice-render-check.js` が受け持つ。 |
| `node assistant-bond-reward-check.js` | 助手の仲良し度のLvごとのごほうび(Lv2〜30)を確かめる。表の中身が決定どおりでギフトとして読めること、最初に配った量(`ASSISTANT_BOND_LEVEL_REWARDS_V1`)が残っていること、越えたLvだけ・助手ごとに1回だけ届くこと、今の量の印 `mh_assistant_bond_rewards_v2` があればギフトが一覧から消えていても二重に届かないことを見る。最初の量の印(`mh_assistant_bond_rewards_v1`)がある節目は**差のぶんだけ**「追加ぶん」で届き(多く渡した品は取り上げない)、まだの人には今の量だけが届くことも見る。**本体の届ける処理(`deliverAssistantBondRewards`)を取り出して保存の上で実際に走らせ**、起動時にまとめて届くこと・何度・同時に呼んでも増えないこと・v1 の印を書き換えないこと・保存に失敗したらギフトも印も元のままなことまで確かめる。 |
| `node assistant-bond-reward-browser-check.js` | 同じごほうびを実ブラウザで見る(`python3 tools/serve.py 8899` を立ててから・`WIDTH=320` で狭い画面)。Lv30・Lv25 の人が起動するとギフトボックスへまとめて届き(前の量を受け取った節目は追加ぶん)、受け取ると桁の大きいダイヤが数として足されて HOME の表示がはみ出さないこと、開き直して二重に届かないこと、プロフィールの「ごほうび一覧」に Lv2〜30・もらった所/次/まだ・飾り枠の絵・呼び方が並び横にはみ出さないことを見る。`SHOT_DIR=<フォルダ>` で写真を残す。 |
| `node assistant/assistant-update-notice-check.js` | 正式アップデートの初回助手案内について、通知ID、データ形式、既読の正規化、新規プレイヤー保護、終了時保存、遷移先、デバッグ通知の隔離を確認する。 |
| `node assistant-face-check.js` | 助手の顔アイコンが「顔が真ん中」に切り出せているかを見る。丸く切って使う場所が多いため、中央からずれると欠ける。表情画像を差し替えたら流す。 |
| `node make-assistant-faces.js` | 助手の表情画像(`monster-hero/images/assistant/myua_*.PNG`)から、吹き出し用の小さい顔アイコンを `images/assistant/face/` へ書き出す。元絵は1枚1.5MBあるので、表情画像を差し替え・追加したら必ず流し直す。 |
| `node assistant/daily-masu-advice-check.js` | みゅあの日次ワンポイント案内の本文データ、7体・8体の条件、通常ログインとDEBUGの共通表示経路、本文領域の可視スタイルを確認する。 |

### ヘルプ（更新漏れの検出）

| コマンド | 内容 |
| --- | --- |
| `node help-coverage-check.js` | 「機能を足したのにヘルプに載っていない」を検出する。全画面(gameState)が HELP_SCREEN_COVERAGE に載っているか、難易度・アイテム・ログボ・ミッション・教えが実データから全件出ているかを確認する。 |
| `node help-guide-check.js` | ヘルプ(攻略情報局)を確認する。data/help.js のデータの形、全項目に助手のひとことがあること、カテゴリ→項目→本文の3階層で描かれていること、本文の数値が実際の計算と一致することを見る。 |
| `node help-render-check.js` | ヘルプ画面のJSXを切り出してReactで実際に描画し、カテゴリ一覧・項目一覧・全項目の本文が最後まで描けることを確認する(未定義の変数を参照していれば失敗する)。 |
| `node help-live-flags-check.js` | 公開中の機能のヘルプの頁・節と更新履歴が、読み込みの途中で印を読めずに一覧から抜けていないか(2026-12-22 総点検22番) |
| `node late-text-check.js` | 更新履歴とヘルプの本文を、窓を開いた時に読む形が元と同じに動くか(2026-12-24 r1223-389)。既読の印・並び・分類・助手の告知・全部の本文を元のデータと比べ、読めない時のやり直しもブラウザで見る |
| `node help-bubble-fold-check.js` | ヘルプの上の助手の吹き出しを「たためる」ことを実際の画面(横844×390)で確認する。はじめはひらいている・「▴」でたたむと何も出ず `mh_bubble_collapsed_v1` に `help` が入る・読み込み直してもたたんだまま・上の助手の顔でひらける・壊れた値でも落ちない。配信は `tools/serve.py` を :8899 で |

### 見た目・レイアウト

| コマンド | 内容 |
| --- | --- |
| `node layout-consistency-check.js` | モンスターカードの大きさ統一と個体名が転生オーラより前面にあること・難易度カードの高さ・マーケットの商品カードの並び・Masterの文字色・各画面に縦スクロールがあるかを確認する。 |
| `node home-layout-check.js` | HOME画面の配置(みゅあの吹き出し・施設・はじめての案内)を、実ブラウザで測って重なりを数値で確かめる。HOMEの見た目を触ったら流す。 |
| `node text/japanese-linebreak-check.js` | 日本語の行の折り返し(禁則処理)が効いているかを実ブラウザで測る。ブラウザの既定は禁則がゆるく、長音「ー」や小書き仮名「っ」が行頭へ出る(実機の図鑑で「恐ろしいモンスタ／ー。」「通常攻撃のダメ／ージが」と折り返していた。2026-09-08・ユーザー指摘)。直し方は共通CSSの `body { line-break: strict; }` 1行だけだが、見た目にしか出ないので検査が無いと消えても気づけない。文章は実データ(図鑑説明・勇者特性・固有効果)からそのまま集めるので、モンスターを足せば自動で対象になる。幅を240〜400pxまで1pxずつ振って流し込み、行頭に来てはいけない文字で始まる行が1つでも出たらNG。文字の位置は Range API で測る(spanで包むと折り返しの判定そのものが変わる)。**指定を外すと本当に破れること**も併せて確かめ、検査が素通りしていないことを保証する。 |
| `node image/face-render-check.js` | 顔アイコンが実ブラウザで正しく描画されるか確認し、アイコン選択画面と同じ見た目のスクリーンショットを出す。 |

### 音まわり

| コマンド | 内容 |
| --- | --- |
| `node audio/bgm-check.js` | BGMが実際に鳴っているかを、実ブラウザのWeb Audioそのもので確認する(要 `python3 tools/serve.py`)。`AudioContext.decodeAudioData` と `AudioBufferSourceNode.start/stop` を差し替えて、「どのmp3をデコードしたか」「どれが鳴り始めたか」「そのときAudioContextが動いていたか」を直接見る。タイトルの既定BGM(Monster Hero -Another-)の再生／いちか4曲・パンドラ専用曲・タイトルの2曲(Monster Hero / Monster Hero -Another-)のデコード成功／BGMアレンジ画面からの試聴／試聴停止後に元のBGMへ復帰／何度試聴しても無音・二重再生にならない／AudioContextを止めてもタップで再開できる／アレンジで選んだ曲がHOMEで実際に鳴る、までを通しで確認する。`DEBUG_BGM=1` を付けるとページ内の`console.log('[DBG]...')`をそのまま出力し、再生の呼び出し順を追える。★2026年8月に作り直した。以前は `document.querySelectorAll('audio')` を見ていたが、BGMは2026年7月にHTMLAudioElementをやめており、空配列に対する `every()` が素通りして何も観測できていなかった。 |
| `node audio/bgm-arrangement-check.js` | BGMトラック登録、場面別アレンジ保存、最終ボス後のクリア曲、試聴、曲別音量補正を確認する。 |
| `node audio/pandora-boss-bgm-check.js` | 専用曲「Stay With Me ～Locked Fate～」がBGMアレンジから選択・試聴でき、パンドラを勇者モンにしたムー戦だけではモード別曲より優先されることを確認する。通常戦・デュラハン戦・供モンだけがパンドラ・他の勇者では既存ルーティングを維持し、専用MP3と編集元・配信用コードの登録も検査する。 |
| `node audio/eiki-boss-bgm-check.js` | エイキを勇者モンにしたムー戦だけで専用曲「綺季一閃 ～花雪に舞う詠姫～」をモード別曲より優先し、通常戦・デュラハン戦・供モンだけがエイキ・他の勇者では既存BGMを維持すること、BGMアレンジから選択・試聴できることを確認する。 |
| `node audio/title-bgm-default-check.js` | タイトル画面のデフォルトBGMを「Monster Hero -Another-」へ変更したことを確認する。Monster HeroとMonster Hero -Another-は生成元が別の曲(同じ曲の高音質版ではない)であることを踏まえ、2曲ともBGMアレンジの選択・試聴・保存対象に含まれること、既定値がMonster Hero -Another-になっていること、起動時のタイトル再生が決め打ちの`'title'`ではなく`bgmArrangement.title`を参照していること、`normalizeBgmArrangement`を実際に切り出して「titleキーが無い旧保存・空の保存は新しい既定へ自動で解決される」「自分でタイトル曲(Monster Hero含む)を選んでいる人の保存は上書きされない」ことを検査する。 |
| `node audio/bgm-arrangement-layout-check.js` | BGMアレンジのタブが、いちばん狭い端末でも1行に収まるかを実際に測る。配信している `monster-hero/tailwind.css` を読み込み、320／375／390pxのブラウザでカテゴリのタブとバトルモードのタブを描いて、行数・文字のはみ出し・44px以上の高さ・横スクロールの有無を見る。バトルモードのタブは公開前(4つ)と公開後(種族チャレンジを含む5つ)の両方を測るので、モードを足したのに列数を増やし忘れると2行になって検出できる。 |
| `node audio/title-first-tap-sound-check.js` | 扉の1回目のタップで、タイトルの曲が本当に音として出るか(出口の波の大きさを測る)。曲が先に届く・あとから届く・長く押す・開き直し・iPhone の音の鍵のまね・消音。 |
| `node audio/title-bgm-check.js` | iOS相当の自動再生制限を再現し、最初のタップだけでタイトルBGMが鳴るか、起動タップがトップ画面へ届いていないかを確認する。 |
| `node audio/audio-route-check.js` | BGMのaudio要素が再生前にWeb Audioへ接続され、iOSのメディア再生経路へ漏れないことを確認する。 |
| `node audio/tap-sound-trace.js` | 起動画面のタップからの出来事(イベント・再生・Web Audioの接続)を時系列で並べる。音まわりの調査用。 |
| `node audio/compress-audio.js` | 配信するBGM(MP3)のビットレートをそろえて軽くする。引数なしなら対象を表示するだけで書き換えない。 |

### 画像と染色

| コマンド | 内容 |
| --- | --- |
| `node xmas-special-check.js` | クリスマス特別編の脚本・CG・心の声・しおりを検査する |
| `node image-asset-check.js` | 画像の参照先が実在するか、キャッシュキー(`?v=`)が中身と一致しているか、使われていない画像が残っていないかを確認する。 |
| `node image/image-report.js` | `monster-hero/images/` のPNGをフォルダごとにサイズ順で出す。中身が同じ重複ファイル・どこからも参照されていないファイルも検出する。 |
| `node image/monster-image-quality-check.js` | 敵・味方の全身画像数、PNG読込、透過隅、可視画素を検査する。 |
| `node image/extract-images.js [--dry-run]` | data/*.js に base64 で埋め込まれた画像をPNGファイルとして `monster-hero/images/` へ書き出し、定数をそのパスへ置き換える。置き場所はスクリプト内の `PLACEMENT` 表で決める。 |
| `node image/import-monster-art.js` | 受け取ったモンスターのイラストを、ゲームで使う形(正方形・余白そろえ・透過)へ整えて `monster-hero/images/monsters/` へ書き出す。 |
| `node image/compress-images.js` | 配信する画像(PNG)を、見た目を落とさない範囲で軽くする。引数なしなら対象を表示するだけで書き換えない。`--force <monster-hero/からの相対パス>` を付けたファイルだけは画質基準(PSNR34dB以上・差の見える画素12%以下)を満たさなくても採用する。使ってよいのは**等倍と表示サイズで実際に見比べて差が分からないことを確かめたとき**だけで、採用時は測定値を⚠付きで必ず表示する。エイキの立ち絵・円盤石は元絵の色数が36万色あり(他のモンスターは256色に減色済み)、減色のディザリングで「差の見える画素」が2〜3割になるが、これは滑らかな階調に乗る細かい点のばらつきで等倍でも分からない。基準そのものを緩めると他の絵の劣化を見逃すため、1枚ずつ明示する形にしてある。 |
| `node image/trim-art-margin.js <立ち絵> [--mask <染色マスク>] [--pad N] [--dry-run]` | 立ち絵の外側に残った透明な余白を切り落とし、共通枠(`MonsterArtFrame`)で他のモンスターと同じくらいの大きさに並ぶようにする。染色マスクを渡すと**必ず同じ矩形で**一緒に切る(別々に切ると染色が壊れるため)。切るのは透明な画素だけで、絵そのものは拡大・縮小・描き直ししない。エイキは上109px・下209pxの余白があり共通枠で他の0.89倍にしかなっていなかった。実行後は `node tools/build.js` でキャッシュキーを更新し、顔アイコンを作り直すこと。 |
| `node image/home-background-to-jpeg.js [--write]` | HOME画面の背景(`data/images/home-background.png`)をJPEGへ変換して軽くする。背景は写真調でcompress-images.jsの256色パレット化(基準未達)には向かないため専用に用意した。品質80〜98を低いほうから順に試し、基準(PSNR34dB以上・差の見える画素12%未満)を満たす最初の(最も軽い)品質を採用する。`--write`で実際に変換し、`game-system.jsx`側の参照も一緒に`.jpg`へ書き換える。実行後は`node tools/build.js`が必要。 |
| `node image/make-disc-icon.js <立ち絵> <出力PNG> [--fit 0.9] [--y 0] [--dry-run]` | 立ち絵を、全モンスター共通の円盤石の土台(`images/disc-icons/disc-stone-base.PNG`)へ重ねて円盤石アイコンを作る。土台の模様は消さない。円盤もキャラも「透明な余白を除いた実体」を測ってから置くので、元絵の余白の量が違っても同じ収まりになる(絵ごとに手で位置を合わせない)。出来上がりは768x768(2026-10-27 に1254から縮めた。画面での最大は約500px)。実行後は `node image/compress-images.js --write` で減色し、`node tools/build.js` でキャッシュキーを更新すること。 |
| `node image/shrink-disc-icons.js [--write]` | 円盤石の絵(`images/disc-icons/*-disc.PNG`)の長い辺を768pxへ縮め、元と同じ256色パレットのPNGで書き出す(2026-10-27 速さ部。1254px角で1枚0.5MB超あり、HOMEの裏の先読みで8.7MBになっていた)。縮めた結果を「元をフルカラーのまま縮めた物」と比べ、compress-images.js と同じ基準(PSNR34dB以上・差の見える画素12%以下)を下回れば書き換えない。見せ方の値(scale/x/y)は割合なのでそのまま使える。引数なしなら結果を出すだけ。実行後は `node tools/build.js`。 |
| `node image/make-disc-icon-transparent.js [名前...] [--dry-run]` | 円盤石アイコン(`images/disc-icons/`)に残っている白い背景を透過にする。外周から白いところだけをたどるので、キャラクターの白い部分(肌・翼)は残る。引数なしなら全部を見て、背景が残っているものだけ書き換える。実行後は `node tools/build.js` でキャッシュキーを更新すること。 |
| `node image/make-face-icons.js [--preview] [MOCCHI ...]` | 立ち絵から顔部分を切り出して256pxの顔アイコンを作り、`images/monster-icons/face/` のPNGを上書きする。モンスターIDを指定すると対象だけを更新する。切り出し範囲はスクリプト内の `FACE_BOXES`。 |
| `node image/grid-overlay.js 変数名...` | 立ち絵に0.1刻みの目盛りを重ねたPNGを出す。顔クロップや染色bboxの範囲を実測するときに使う。 |
| `node image/region-map.js [モンスターID...]` | 部位分けを色分けしたPNGを `out/` に書き出す。目視確認用。 |
| `node image/dye-report.js [モンスターID...]` | 染色もどきの部位マスクを実画像で生成し、部位ごとの画素数・被覆率を出力する。回帰テスト用。 |
| `node image/dye-report.js --save-baseline` | 現在の結果を `dye-baseline.json` に保存する。以降は実行のたびに差分が表示される。 |
| `node image/dye-region-map.js out.png <ID> [y0 y1]` | 染色もどきの部位分けを絵で確かめる。元の絵と、部位ごとに塗り分けた絵（①赤・②緑・③青・④黄・⑤マゼンタ）を左右に並べて書き出す。被覆率だけでは分からない「どこが混ざっているか」を見るために使う。 |
| `node image/dye-alpha-check.js` | 染色の「濃さ(透過率)」を確かめる。 |
| `node browser/screen-render-cost-check.js` | 画面を開いたときの描画時間と、その間の「長いタスク」(50ms以上・画面が固まる原因)を実ブラウザで測る。`browser/perf-check.js` は起動までしか測らないので、一覧を開いたときの重さを見る道具として置いた。ランキングは50件返すスタブで測る。上限は1画面500ms・長いタスク200ms(2026-09-12の実測は21〜62ms・長いタスクは全画面0ms)。Tailwind の CDN へ出られないぶん実機より軽く出るので、**改修の前後で比べる**ために使う。結果は [`docs/refactor/RENDER_COST_REPORT.md`](../docs/refactor/RENDER_COST_REPORT.md) |
| `node mode/rhythm-live-frame-report.js` | **本番の index.html をそのまま開いて実際に演奏させ**、そのあいだのフレーム間隔・詰まったフレーム数・スタイル再計算/レイアウト/JSの時間・長いタスク・canvasへの描き込み回数を測る(報告だけ。しきい値で落とさない)。既存の `rhythm-render-cost-check` と `rhythm-canvas-render-check` は**自前の小さなページ**で測るので配信CSSが当たっておらず、「見た目のCSSが効いた状態での重さ」は分からなかった。`--compare` を付けると、**その画面で実際に使うクラスだけのCSS**(2026-09-12より前のCDNのJIT相当)を作って同じ手順で測り、フレーム間隔と computed style を並べる。`--cpu 4` でCPUを1/4に絞ると実機のスマホに近づく。`--draw` で1フレームあたりの drawImage / fill / stroke / グラデーション作成の回数を出す。ヘッドレスなので**絶対値は実機と違う。同じ条件で2つを比べるための道具**。 |
| `node layout/tailwind-static-report.js` | 静的CSSで**欠けるクラス**が増えていないかを数える(切替は2026-09-12に済み)。配信しているCSSの大きさと、`className` のテンプレートリテラルのうち**クラス名を組み立てているもの**の数を数える。組み立てていると Tailwind が文字列として見つけられず、静的化したときにそこだけ崩れる。自前CSSのクラス(`index.html` と parts から772種を収集)と、クラス名を文字として書いた条件式(`${cond ? ' m-auto' : ''}`)は除く。結果は [`docs/refactor/TAILWIND_STATIC_REPORT.md`](../docs/refactor/TAILWIND_STATIC_REPORT.md) |
| `node image/dye-cache-limit-check.js` | 染色の2つのキャッシュ(染め上がり `_dyeRecolorCache` 96件・部位マスク `_dyeRegionMaskCache` 32件)に上限があり、あふれたら**使っていないものから**捨てることを、実際に上限+1件入れて確かめる。どちらも1件がdataURLを持つので重く、とくに部位マスクは1体ぶんで3枚。上限が無いと、デバッグの染色マスクエディタで位置や倍率を動かしたときのようにキーが増え続ける場面で際限なく積み上がる(TD-10)。部位マスクの上限は「部位マスクを持つモンスターの数」より大きいことも見るので、ふつうに遊んでいるだけでマスクを作り直すことにはならない |
| `node image/dye-edge-check.js` | 染色もどきの「輪郭の塗り残し」を実測して見張る。部位マスクは縮小画像で作るため、等倍へ戻すと境界に隙間が出やすい。 |
| `node image/dye-quality-report.js` | 染色もどきの部位マスクの品質を実測し、モンスターごとに比べる。輪郭のギザギザや白い縁の原因調査用。 |
| `node image/dye-mask-editor-check.js` | 汎用染色マスクエディタの縦横比、本体内だけの描画、外部連結領域だけの掃除、Undo、境界警告、PNG正規化と輪郭内の透明穴維持を確認する。あわせて**5部位マスク(パンドラ・剣士モッチー)の黄=④・マゼンタ=⑤が赤へ潰れないこと**と、**3部位のモンスターでは黄・マゼンタへ寄せないこと**(寄せると対応するマスクが無く、そのモンスターの染色が丸ごと消える)も見る。 |
| `node image/mia-dye-mask-check.js` | ミーアの染色1（髪）・染色2（茶色い上着・スカート・靴）・染色3（緑の衣装・靴下）と対象外部位を、検査時だけ正解見本 `art-sources/dye-masks/mia-dye-mask.PNG` と画素単位で比較する。 |
| `node image/undine-dye-mask-check.js` | ウンディーネの染色1（髪）・染色2（顔、首、耳、腕、尻尾、尾びれ）・染色3（服）と3色同時の本番マスクを、正解見本 `art-sources/dye-masks/undine-dye-mask.PNG` と画素単位で比較する。正解PNGは検査時だけ読み込むので、配信フォルダには置いていない。 |
| `node image/yaobikuni-dye-mask-check.js` | ヤオビクニの染色1（髪・胸飾り・両腕〜手・下半身〜尾びれ）・染色2（左右のヒレ／羽状部分）・染色3（顔・耳・首〜胴体）を、保存済み3色マスクと画素単位で比較する。 |
| `node image/mocchi-dye-mask-check.js` | モッチーの染色1（体）・染色2（頭の葉）・染色3（口ばし）を、保存済み3色マスク `images/monsters/mocchi-dye-mask.PNG` と画素単位で比較する。 |
| `node image/make-plant-dye-mask.js` | プラントの原本 `art-sources/monsters/PLANT.PNG` から、透過を掃除した立ち絵 `images/monsters/plant.PNG` と3色マスク `images/monsters/plant-dye-mask.PNG`（赤=花／緑=葉と茎／青=白い体）を作り直す。実行後は `node tools/build.js` でキャッシュキーを更新すること。 |
| `node image/plant-dye-mask-check.js` | プラントの染色1（花）・染色2（葉と茎）・染色3（白い体、口の中は除外）を保存済み3色マスクと画素単位で比較し、あわせて立ち絵に薄い霞・離れたゴミが残っていないかを見る。境目から離れた内側での取り違えは1画素も許さない。 |
| `node image/mocchi-eye-unmask.js [--write]` | モッチーの正式マスクから**目**を染色対象外にする。目が染色①（体）に入っていて、白などで染めると瞳まで薄くなっていた（2026-09-11・ユーザー指摘）。位置は手で書き写さず、元絵の暗い塊の上位2つ＋内側の穴（白いハイライト）＋アンチエイリアス3pxで機械的に決める。何度実行しても結果は同じ。外した範囲は `MOCCHI_EYE_BOXES` を `notBbox` として宣言してあるので `dye-edge-check` も数えない |
| `node image/undine-region-rebuild.js [--write]` | ウンディーネの染色マスクを作り直す。見本の塗り残し（髪の毛先・腕のヒレ・尾びれのふち）をいちばん近い部位で埋め、そこから `UNDINE_EXACT_REGION_2BIT` を作り直す。埋める相手は `dye-edge-check` が数える画素だけなので、白いハイライト・黒い輪郭線・目は触らない。実測で輪郭の塗り残し 22.89%→0.57%／内側 2.18%→0%。大きさは 256x384 のままなので起動時に読むJSは増えない |
| `node image/convert-dye-mask.js <入力PNG> <出力PNG> --map R,G,B=1 … / --snap [--dry-run]` | 承認済みの染色マスクPNGを、このリポジトリの仕様（赤=染色1／緑=染色2／青=染色3／黄=染色4／マゼンタ=染色5／透明=対象外）へ**色だけ**置き換える。マスクの形・範囲は1画素も触らず、対応表に無い色は対象外（透明）にして件数を報告する。外部で作ったマスクが別の色分け（水色など）で届いたときに、手で塗り直して形を変えてしまうのを防ぐために通す。`--map` を書く代わりに `--snap` を付けると、本番と同じ判定（`_exactDyeMaskRegion`）で1画素ずつ読んで純色へそろえる。**どの画素がどの染色になるかは1画素も変わらず**、境界のアンチエイリアスや背景の黒が落ちるぶん配信サイズだけが下がる（剣士モッチーの実測 953KB→37KB）。 |
| `node image/art-source-fidelity-check.js` | 配信中の立ち絵が、原本(`art-sources/monsters/`)から**絵そのものを削っていないか**を見張る。背景を透過にする加工は閾値を誤ると絵まで消すが、`compress-images.js` のPSNR判定は残っている画素の色しか見ないので消えた画素に気づけない。実際にパンドラで、頭上の輪の内側を透過しようとして輪の金色を4772画素ぶん削り取り、輪が途切れたまま公開してしまった(コミット `ad1f3af`)。原本と配信画像の大きさが同じものだけを比べ、余白を切ってあるエイキ・作り直すプラントは理由を出して対象外にする。減色で境界の半透明画素が落ちるぶんは0.35%まで許す(作り直しただけなら0.18%、輪を削っていた公開版は0.88%)。 |
| `node image/dye-precision-check.js [モンスターID...]` | 正式マスク(`EXACT_DYE_MASKS`)を持つモンスター全部について、染色の精度を**元絵の原寸**で測る。「白フリンジ(染めるはずが染まらない縁)」「取り違え(別の部位の色になる)」「はみ出し(対象外なのに染まる)」の3つを割合で出す。既存の `<名前>-dye-mask-check.js` は解析解像度どうしで比べるため、解析を細かくすると境界の画素が増えて一致率だけ下がり、見た目の良し悪しと逆に動く(実際に384→768pxへ上げたとき起きた)。こちらは表示と同じく補間ありで原寸へ戻してから比べるので、解析解像度を変えても指標の意味が変わらない。マスクのアルファには元絵のアルファが掛かっているため、生のアルファではなく元絵に対する比で見る。実装側に正式マスクを足してここへ書き忘れると先頭のOK/NGで落ちる。 |
| `node image/dye-density-check.js` | 染色の濃さ100%で、どの部位も選んだ色がはっきり出るか(子ごとの係数で薄めていないか)を見る。2026-12-22 社長の決め |
| `node image/dye-parts-inherit-check.js` | 部位を増やした子で、前に染めた色の見え方が変わっていないか(増やす前のマスクと比べる)・中身の無い部位が無いかを見る。2026-12-22 |
| `node image/dye-v2-mask-match-check.js [子の名前,…]` | 新しい染め方のマスク(`dye2/`)が、ゲームの作るマスクへ同じ場所・同じ部位の順で映るかを全員分見る。印が切でも入でも新しい形で見る。2026-12-23 |
| `node image/dye-v2-check.js` | 染色の大型アップデート(印 `DYE_V2_OPEN`)が、切のあいだは前のまま・入にすると新しい表になるか、お詫びのギフトが入のときだけ1回届くかを見る。2026-12-22 |
| `node image/eiki-dye-mask-check.js [--preview 出力PNG]` | エイキの染色1（髪・腹部のリボン・桜装飾）・染色2（刀身・足元のオーラ）・染色3（鎧・足本体）を、承認済みマスク `images/monsters/eiki-dye-mask.PNG` と画素単位で比較する。縮小でどうしてもずれる「境目の帯」と、それ以外の「部位の取り違え」を分けて見て、後者は1画素も許さない。`--preview` を付けると本番と同じ重ね方で実際に染めた見本PNGを書き出す（Tailwindが読めないこのサンドボックスで、どこが染まるかを目で確かめる手段）。 |

### 通し確認・性能

| コマンド | 内容 |
| --- | --- |
| `node assistant-bubble-wrap-check.js` | 助手の吹き出しの中身が、箱からはみ出さないことを実際に測って確かめる。 |
| `node auto-settings-check.js` | AUTO設定・個体識別・供モンの自動加入・配置のフォールバックを確かめる。 |
| `node playtime-check.js` | プロフィールの「プレイ時間」を確かめる。 |
| `node teaching-roster-size-check.js` | アシストカードの編成が、いつでも「ちょうど6枚」になるかを確かめる。 |
| `node viewport-height-check.js` | 画面の高さの取り方が、どの端末でも「1画面に収まる」ものになっているかを確かめる。 |
| `node stamp-audio-keys.js` | 音源(`audio/*.mp3`)のキャッシュキーを、中身のハッシュから書き直す(`build.js` が呼ぶ)。 |
| `node browser/feature-check.js` | 実ブラウザでゲームを起動し、主要機能が動くかを確認する。 |
| `node browser/perf-check.js` | 読み込みにかかる時間と転送量を実ブラウザで計測する。 |
| `node browser/smoke.js` | 実ブラウザ(Chromium)で `data/*.js` を読み込み、画像の変数がすべて解決されるか確認する。事前にリポジトリのルートをHTTPで配信しておくこと(`python3 tools/serve.py`)。 |
| `node browser/visual-shoot.js` | 見た目の点検(r1119-014)。モンヒロ全体の場面(`browser/visual-scenes.js`・`--list` で一覧)を縦390×844・横844×390・小さい横568×320・PC1280×800で撮り、機械の見つけ方(画面の文の undefined・NaN・null・`${`・字と字/字と絵の重なり・読みにくい色・横はみ出し・文字の折れ・コンソールのエラー・前の版との差)をかける。HOME から人と同じボタンで開き、デバッグの合言葉は使わない。にせの Supabase なので本番の保存・ランキングへは送らない。結果は `tools/out/visual/<日時>/summary.md`。モンサクは `--with-monsuc`(入口)・`--monsuc-deep`(既存の撮影の道具) |
| `node browser/visual-api-send.js <結果>` | 上の止め絵を分析の入り口(Edge Function)経由で Claude API(claude-opus-5-6)に見てもらう送る口。既定は量と費用の見込みだけ出す(`--flagged` で機械が見つけた絵だけ・`--write-payload` で中身を書く・`--send` は `VISUAL_API_URL`/`VISUAL_API_PASS` があるときだけ)。1回 $20 を超える見込みなら送らない |

`dye-baseline.json` は「現在正しいとされている染色結果」の記録なので、
染色を意図的に変更したときだけ `--save-baseline` で更新すること。

モンスターIDは `MASU_COLOR_REGION_HUES` のキー(`Iblis` / `Suezo` / `Mocchi` / `Mitarashi` /
`Golem` / `Pixie` / `Tiger` / `Ham` / `Oboro` / `Zan` / `Ark` / `Monol`)。省略すると全モンスター。

## 検証用サーバー

ブラウザを使う検証スクリプトは、リポジトリのルートがHTTPで配信されている必要がある。

```
python3 tools/serve.py     # http://localhost:8899
```

`python3 -m http.server` ではなくこれを使うこと。標準のものは1リクエストずつしか処理できず、
BGMのmp3(合計約20MB)を読み込んでいるあいだ他のファイルが返せずページが止まってしまう。

## 画面の見た目をこのサンドボックスで測る（Tailwindは配信物をそのまま使う）

Tailwind は 2026-09-12 に **CDN(`cdn.tailwindcss.com`)から静的CSSへ切り替えた**。
配信しているのは `monster-hero/tailwind.css`(111KB)で、`index.html` が
`<link rel="stylesheet" href="tailwind.css?v=…">` で読む。

このおかげで、**検査でも本物と同じCSSがそのまま効く**。以前はCDNへ出られないぶん
検査のたびに手元でCSSを作って差し込んでいたが、その細工は要らなくなった
(`tools/layout/build-tailwind-for-checks.js` は役目を終えたので消した)。

- **`index.html` を配って開く検査**(`landscape-screens-check.js` など)は**何もしなくてよい**。
  ページが自分でCSSを読む
- **`setContent` で部品だけを組み立てる検査**(`audio/bgm-arrangement-layout-check.js` など)は、
  配信しているCSSを読んで差し込む

```js
const css = fs.readFileSync(path.join(root,'monster-hero','tailwind.css'),'utf8');
await page.addStyleTag({ content: css });
```

**効いているかを必ず確かめること。** 効いていないと `flex` も `w-full` も無い状態で
数字だけは出てしまい、「はみ出していない」の測定がまるごと意味を失う
(実測すると、スタイルが効かないプレイエリアは 844px の画面で 3352px になる)。

```js
const twOn = await page.evaluate(()=>{const d=document.createElement('div');d.className='flex';
  document.body.appendChild(d);const on=getComputedStyle(d).display==='flex';d.remove();return on;});
check('Tailwind のCSSが効いている(測った数字に意味がある)', twOn);
```

**わざとCSSを落として測る検査**もある。`mode/rhythm-start-sequence-check.js` と
`mode/rhythm-first-run-layout-check.js` は「CSSが最後まで来なかったいちばん悪い場合」を
作るのが目的なので、`page.route('**/tailwind.css*', r => r.abort())` で自分から落とす。
以前はCDNを落としていた場所で、**落とす相手が変わっただけ**。

それ以外の検査に入っていた `page.route('**cdn.tailwindcss.com**', …)` は、
もう誰も取りに行かないURLなので全部消した(49ファイル)。残しておくと
「ここではTailwindが効かない」と読めてしまい、位置を測る検査の前提を取り違える。

CSSを作り直すのは `node tools/build.js`(中身が変わったときだけ `tools/build-tailwind.js` を呼ぶ)。
古いまま公開していないかは `node tools/build.js --check` と
`node tools/boot/data-cache-key-check.js` が見張る。

## 出荷手順

1. `game-system.jsx` などを改修する
2. `node build.js` で `game-system.compiled.js` を作り直す(**忘れると変更が反映されない**)
3. `node check-syntax.js` / `node undefined-reference-check.js` / `node image/dye-report.js` / `node browser/feature-check.js` を通す
4. `data/changelog.js` の先頭に今回の更新内容を追記する
5. `node build.js` で `BUILD_DATE`・`version.json`・更新履歴の最新日時を現在時刻(JST)に揃え、生成物を更新する
6. コミット → PR → squash マージ

## リポジトリの構成

```
index.html                    monster-hero/ へ転送するだけの入口
README.md AGENTS.md CLAUDE.md DEVELOPMENT.md   ルートに置く文書はこの4つだけ
monster-hero/                 ★ここに置いたものはすべて配信される★
  index.html                  配信のエントリ。ここから下のファイルを読み込む
  game-v4.html                旧URL。index.html へのリダイレクトだけ置いている
  game-system.compiled.js     ★自動生成物★ src/game-system.jsx を tools/build.js で変換したもの
  src/game-system.jsx         ゲーム本体のソース(配信されない。改修はここに行う)
  data/
    images/                   立ち絵・アイコンの置き場所を書いたパス表(images-ally.js / images-enemy.js)
    ally-monsters.js          味方モンスターの定義
    enemy-monsters.js         敵モンスターの定義
    breeder.js                アシストカード・マーケット・ブリーダー用の画像
    skills.js                 技・ガード・カードの色定義
    assistants.js             助手(みゅあ・きき)の定義と場面別のセリフ
    help.js                   ヘルプ本文
    changelog.js              更新履歴(更新のたびに先頭へ追記する)
  images/                     ゲームが実際に読む画像だけ
  vendor/                     React / ReactDOM(CDNを使わず同梱している)
  audio/                      BGMのmp3(タイトル/別ページ/通常戦/ボス戦の4曲)
  icons/ manifest.json version.json
tools/                        開発用の検証スクリプト(配信されない)
  build.js                    ★CLAUDE.md と CI が名指しする定番はここに置く(21本)
  harness.js                  本体から関数を取り出すための共通ヘルパー
  check-syntax.js  undefined-reference-check.js  jsx-text-brace-check.js
  render-error-check.js  compiled-runtime-check.js  boot-flow-check.js
  update-notice-check.js  image-asset-check.js  layout-consistency-check.js
  home-layout-check.js  help-*-check.js  assistant-*-check.js  stamp-*.js
  boot/                       起動・トップ・はじめての案内(16本)
  battle/                     バトル(24本)
  mode/                       難易度とモード(27本)
  run/                        ラン中の育成・報酬・リザルト(10本)
  masu/                       マスモンの育成・神殿・保存形式(23本)
  monster/                    モンスター個別・アシストカード(16本)
  ranking/                    ランキング(21本)
  assistant/                  助手(3本)
  audio/                      音まわり(6本)
  image/                      画像と染色(32本)
  browser/                    通し確認・性能(3本)
  art-sources/                配信しない原本・検査用の見本画像
  out/                        検査が書き出すPNGなど(Git管理外)
  node_modules/               検査用の依存(ゲームへは同梱しない)
docs/                         仕様・SQL・調査記録(案内は docs/README.md)
supabase/migrations/          再現可能なDB構造変更の正本
.github/workflows/            生成物の一致検査 → 必須検査 → Pagesへのデプロイ
```

絵の実体は `monster-hero/images/` のPNGにまとめてあるので、ゲームのバランスやデータを直すときに
開くファイル(`ally-monsters.js` など)と、めったに開かない画像ファイルが混ざらない。

`monster-hero/` の下はそのまま配信されるので、**ゲームが一度も読まないファイルをここへ置かない**。
検査用の正解見本や差し替え前の原本は `tools/art-sources/` に置く(`tools/art-sources/README.md`)。
置き場所を間違えると `node image-asset-check.js` の「使われていない画像が残っていない」で止まる。

## ブラウザに配信しているもの

`monster-hero/` は静的サイトとして配信される。以前は React・Tailwind・Babel をすべてCDNから読み、
さらに `game-system.jsx` を毎回取得しなおしてブラウザ上でJSXを変換していたため、
ページを開くたびに数秒かかっていた。現在は次のようにしている。

- **React / ReactDOM**: `monster-hero/vendor/` に同梱(CDNへの往復が2回減る)
- **ゲーム本体**: `tools/build.js` で事前変換した `game-system.compiled.js` を普通の `<script>` で読む
  (Babel本体(約2.8MB)のダウンロードも、端末上での変換(モバイルで数秒)も不要になる)
- **Tailwind**: 現状はCDNのまま(実行時にCSSを生成する方式のため、静的CSS化は別途対応が必要)
- **BGM**: `audio/` のmp3。合計17MBあるが `preload='none'` で画面に応じて必要な曲だけを
  読み込むため、初期表示には影響しない(SEは引き続きTone.jsで生成している)

## 仕組み

`game-system.jsx` は素の `<script type="text/babel">` として読ませる前提の1枚岩ファイルで、
モジュールのexportが無い。そのため `harness.js` では次の手順で染色ロジックだけを取り出している。

1. Babel(preset-react)でJSXを変換する
2. 末尾に `globalThis.__dyeExports = { ... }` を追記して、トップレベルの `const` を取り出せるようにする
3. React / ReactDOM / document / window の最小スタブを用意した `vm` コンテキストで実行する
   (`document.createElement('canvas')` は node-canvas を返し、`window.Image` も node-canvas のものを使う)

これにより `getDyeRegionMasks` などを本番と同じコードのまま Node 上で呼べる。

## ランキング終了処理の回帰確認

`node run/ranking-finish-check.js` で、最終リザルトがランキング通信を待たないこと、同じ周回を
多重送信しないためのロックがあること、送信直後に全難易度を再取得しないことを確認できる。

## 神殿（再生・合体・寄付）の回帰確認

`node tools/masu/temple-update-check.js` で、再生個体の90〜110%の能力差と間合い適性の維持、既存個体との互換性、合体の費用・継承条件、寄付報酬、二重処理ロック、円盤石画像の実在を確認できる。

### AUTO中BGM継続チェック

```bash
node tools/audio/auto-bgm-continuity-check.js
```

AUTO中の敵撃破ファンファーレ／WAVE後BGMの既定OFF、戦闘BGM継続、BGMアレンジのON/OFF設定、更新情報・ヘルプ・開発ルールへの反映を確認します。


- `mode/rhythm-mode-multitouch-check.js` — 音ゲーのiPhone向け複数指Touch Events、指ごとのidentifier管理、5レーン座標変換、Pointer Eventsとの二重処理防止、ノーツ表示が入力を遮らないことを確認する。
