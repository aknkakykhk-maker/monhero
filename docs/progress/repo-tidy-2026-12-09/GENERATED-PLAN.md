# 生成物を main に記録しない仕組み(設計・判断待ち)

2026-12-09 開発部 クラフトくん / 台帳 r1209-005 の②(社長「リポジトリをもっと使いやすく整理して」)

まだ何も変えていない。窓口の OK のあとに作る。

## 1. いまの形と困りごと

- `node tools/build.js` が作る大きい生成物3つを、変更のたびに main へ記録し直している。
  - `monster-hero/src/game-system.jsx`(parts をつないだ物・18.5MB・gzip 5.2MB)
  - `monster-hero/game-system.compiled.js`(配信用JS・16.1MB・gzip 3.7MB)
  - `monster-hero/tailwind.css`(見た目のCSS・0.3MB)
- parts を1行直すだけの PR でも、この約35MB(縮めて約9MB)が履歴に1回ぶん増える。直近19日で main に 4160 コミット。履歴 13GB の主な原因。
- 取り込みのたびにこの3つがぶつかる(`merge-main.js` が道具で解いている)。プッシュも毎回重い。
- CI は「記録済みの配信用JSが、parts の正規ビルドと1バイトも違わない」ことを毎回確かめている(`build.js --check`)。
  つまり **同じ parts と同じ道具の版からは、誰が作っても同じ物ができる** ことは、いまの CI が毎回証明している。これが今回の土台。

## 2. 変える形(案A・推奨)

**大きい3つだけ記録をやめ、公開のときに CI が作る。小さい印は今まで通り記録する。**

| 物 | いま | 変えたあと |
| --- | --- | --- |
| game-system.jsx / game-system.compiled.js / tailwind.css | main に記録 | 記録しない(`.gitignore`)。手元と CI がそれぞれ作る |
| index.html の印(本体JSのキャッシュキー GAME_BUILD・版の日時・起動の大きさ)・version.json・asset-manifest.json・サーバ用の写し・縮小絵 | main に記録 | **変えない**(今まで通り `node tools/build.js` が打ち、記録する) |
| 公開(compiled-check.yml の build → deploy) | 記録済みの物をそのまま配る | **作る → 記録済みの印と突き合わせる → 合えば配る**。合わなければ公開しない |

印を記録に残すのが要点。GAME_BUILD は「配信用JSの中身のハッシュ」なので、CI が作った配信用JSのハッシュが
記録済みの GAME_BUILD と違えば(=ビルドを忘れた・道具の版がずれた)、今と同じく公開の前に落ちる。
「記録した版の印」と「配る中身」が必ず同じになる、という今の守りはそのまま残る。

### 手元で変わること

- clone した直後は3つが無いので、1回作る(約45秒)。`node tools/build.js --materialize`(新しく足す: 版の日時を進めずに3つだけ作る)。
  - 新しい会話では環境の準備(④ setup script)が済ませる。
  - 保険として、検査の土台 `tools/harness.js` が「無い・parts より古い」ときに自動で作り直す(game-system.jsx を読む道具は345本あるので、1か所で受ける)。
- 部の作業の流れ(parts を直す → `node tools/build.js` → `run-checks.js --changed` → gate → ship)は **変わらない**。
- 取り込み(`merge-main.js`)で3つがぶつからなくなる。プッシュが毎回約9MB軽くなる。

### 道具とワークフローの直し

| 物 | 直し |
| --- | --- |
| `tools/build.js` | `--materialize` を足す。`--check` は「3つを作った物と比べる」から「印と中身が合うか」へ(中身は記録に無いので、手元の3つが parts の正規ビルドと同じかを見る・今と同じ比べ方) |
| `tools/harness.js` | 3つが無い・古いとき自動で作る |
| `compiled-check.yml` | build・wide-checks-shard・nightly-checks-shard・nightly-perf の `npm ci` のあとに「3つを作る」1手順を足す。build は そのあと今と同じ `build.js --check`。**yml は増やさない** |
| `build-and-check.yml`(モバイル用) | 変えなくてよい(作り直して印だけコミットする形になる) |
| `tools/merge-main.js` | 3つを「作り直す物」の一覧から外す。切り替えのときだけ起きる「枝は直した・main は消した」のぶつかりを解く処理を足す |
| `tools/team/ship.js` | 動きは変えない。最後に「本番の版の確かめ」(下の道具)を案内する |
| `tools/mode/rhythm-perf-gate.js`(夜の重さの比べ) | 比べる元のコミットを別の場所へ取り出したあと、そこでも3つを作る |
| 新しい道具 `tools/repo/deployed-check.js` | 本番の index.html・version.json・配信用JSの先頭を取り、main の印と同じかを見る |
| 手引き(CLAUDE.md ⑥・AGENTS.md・BUILD_CHECKS.md・README・DEVELOPMENT) | 「生成物をコミットする」の書き方を直す(CLAUDE.md は増やさない) |

## 3. 本番に古い版・壊れた版が出ない確かめ方

1. **公開の前(CI・自動)**: build ジョブが 3つを作る → `build.js --check`(GAME_BUILD=作った配信用JSのハッシュ・tailwind の指紋・起動の大きさ・一覧)→ 動かす検査(`compiled-runtime-check` ほか今と同じ)→ `_site` に3つが入っているかを確かめてから上げる。どれか落ちれば公開しない。Pages は前の公開のまま残る。
2. **公開のあと(道具)**: `node tools/repo/deployed-check.js` が本番 `https://aknkakykhk-maker.github.io/monhero/` の
   index.html の GAME_BUILD・version.json・配信用JSの先頭の `source-sha256` を取り、main の値と比べる。
3. **切り替えの前に、動きを変えずに実証する(段1)**: 記録は残したまま、CI に「作った3つが記録済みと同じか」を足して数日回す。
   CI の機械でも同じ物ができることを、本番で使う前に何十回も確かめられる。
4. **遊ぶ人への影響**: キャッシュキーは中身のハッシュなので、切り替えの PR(parts を変えない)では GAME_BUILD が変わらない。取り直しも起きない。

## 4. 戻し方

- 切り替えの PR を revert する1つの PR で戻る(`.gitignore` を戻す → `node tools/build.js` → 3つを add)。道具は「記録があってもなくても動く」形で作るので、戻したあともそのまま動く。
- 公開が途中で失敗した場合、Pages は前の公開のまま(壊れた版は出ない)。直して push し直すだけ。
- 履歴は書き換えない。過去の 13GB は減らないが、これ以上は増えにくくなる。

## 5. 進め方(2段)

| 段 | 中身 | 本番の動き |
| --- | --- | --- |
| 段1 準備の PR | `--materialize`・harness の自動作成・`deployed-check`・merge-main の直し・CI に「作って記録済みと比べる」を足す | 変わらない(記録も公開も今のまま) |
| 段2 切り替えの PR | 3つを `git rm --cached`・`.gitignore`・CI を「作って印と突き合わせて配る」へ・手引きの直し | 配る中身は同じ。作る場所が CI になる |

段2の前に窓口から各部へ1回知らせが要る: **作業中の枝は、次の取り込みを「main の最新の merge-main.js」で行う**
(`git fetch origin main && git checkout origin/main -- tools/merge-main.js && node tools/merge-main.js`)。
古い merge-main.js のままだと「枝は直した・main は消した」で止まる見込み(段1で実際に試して、止まり方と直し方を報告に書く)。

## 6. 心配な所

- **開いている枝とのぶつかり**(上のとおり。段1で試す)。Codex の枝も同じ。
- **道具の版**: CI と手元で Babel・tailwind の版が違うと中身が変わる。`tools/package-lock.json` で固定済みで、いまの CI の `--check` が毎回一致を確かめている。ずれたら公開の前に落ちる(出ない)。
- **GitHub の画面だけで直す(モバイル)**: 今と同じく「ビルドと検査(手動実行)」を回す。印だけがコミットされる。
- **社長のアプリ内の確認(ローカル)**: `node tools/build.js` 済みの作業ツリーを開くので今まで通り。

## 7. 窓口に決めてほしいこと

1. 進め方: **A. 2段で切り替える(推奨)** / B. 段1(準備と実証)だけ入れて、切り替えは様子を見てから / C. やらない
2. tailwind.css(0.3MB・変わるのはクラスを足したときだけ)も外すか: **外す(推奨・3つを同じ扱いにして決まりを1つにする)** / 残す(効き目は小さいので、JS の2つだけ外す)

## 8. 段1でやったこと・確かめたこと(2026-12-09・窓口の判断 A・tailwind.css も外す)

記録も公開も今のまま。入れた物:

| 物 | 中身 |
| --- | --- |
| `node tools/build.js --materialize` | 大きい生成物3つだけを作る(版の印は進めない)。`--force` で必ず作り直す |
| `compiled-check.yml` の build | `npm ci` のあと「いちから作り直して、記録済みと1バイトも違わないか」を毎回確かめる手順を足した(違えば公開しない) |
| `tools/harness.js`・`tools/run-checks.js`・`tools/team/ship.js`・`tools/repo/session-setup.sh` | 3つが手元に無ければ作る保険(在るときは何もしない) |
| `tools/merge-main.js` | 「記録されているのに `.gitignore` に載っている」生成物を枝の記録から外す。「枝は直した・main は消した」のぶつかりは消す側を取る |
| `node tools/repo/deployed-check.js` | 本番の版が main と同じか・配った中身と印が合うかを外から見る(`--wait 15` で公開の直後に待てる) |

手元で確かめたこと:

- 3つを消して `--materialize` で作り直すと、記録済みと1バイトも違わない(`git status` が空・`build.js --check` OK)。まっさらな状態で約45秒、変換の使い回しが効けば約30秒。在って最新なら1秒
- `deployed-check.js` をいまの本番に当てて OK(GAME_BUILD・版の日時・version.json・本体JSの中身・tailwind.css の中身)
- 段2の模擬(手元だけ・送っていない): main から3つの記録を外して `.gitignore` に載せた枝を作り、parts を直してビルドした作業の枝に取り込んだ
  - **新しい `merge-main.js`**: 3つの記録が枝から外れ、ファイルは手元に残り、`build.js --check` も通る
  - **古い `merge-main.js`(段1より前の枝)**: **止まらない。3つを記録し直してしまう**(ぶつかりを「こちら側を残す」で解くため)。そのまま PR をマージすると main に3つが戻る
  - **戻ってしまった main を、新しい道具の枝が取り込む**: 3つの記録が外れる(次の PR で main からも消える=自動で直る)

### 段2の前に要ること

1. 段1が main に入ったあと、**動いている枝は1回 main を取り込む**(`node tools/merge-main.js` か `ship`)。取り込んだ時点でその枝の道具が新しくなる。
   段1のあとに作った枝・1回でも取り込んだ枝は安全。危ないのは「段1より前に作って、段2のあとに初めて取り込む枝」だけ
2. そういう枝が段2のあとに出てきたら: `git fetch origin main && git checkout origin/main -- tools/merge-main.js && node tools/merge-main.js`
3. 万一古い道具で3つが main に戻っても、公開は壊れない形にする(段2の CI は「記録されていても作り直した物を配る」・落とさない)。次の取り込みで自動で外れる

### 段2で直す物(まだ入れていない)

- 3つを `git rm --cached`・`.gitignore`・`.gitattributes` の行
- `compiled-check.yml`: build の「記録済みと比べる」を「作る」だけにし、wide-checks-shard・nightly-checks-shard・nightly-perf にも「作る」1手順を足す
- `tools/mode/rhythm-perf-gate.js`: 比べる元の版に配信用JSが無いとき、その版の parts から作る
- `ctx.js brief`・`run-checks.js` の「生成物 N 件」の数え方、手引き(CLAUDE.md ⑥・AGENTS.md・BUILD_CHECKS.md・README.md)の言い回し

## 9. 段2の前に必ず要ること: Pages の公開元を「GitHub Actions」に変える(2026-12-09 に分かった)

**いまの本番は、2つの仕組みが同時に公開している。**

- main に入るたびに、`compiled-check.yml` の deploy(`index.html` と `monster-hero/` だけを配る)のほかに、
  GitHub の組み込みの「pages build and deployment」(**枝の中身をそのまま丸ごと配る**・Pages の設定が「Deploy from a branch」のときに動く)も走っている。
  同じコミットで2つの回が並んでいるのを Actions の一覧で確かめた(例: daff6d33 の回 48246015902 と 48246015035)。
- 本番で `…/monhero/docs/README.md` と `…/monhero/tools/README.md` が開ける(200)。`compiled-check.yml` の deploy はこの2つを配らないので、
  **いま本番に出ているのは「枝を丸ごと」の方**(あとから終わった方が勝つ)。
- deploy が「in progress deployment. Please cancel <新しいコミット> first」で落ちていた(#9374・#9379・#9380)のは、この2つがぶつかっていたため。
  #9383 で「main が先へ進んでいたら古い回は降りる」を入れて落ちにくくしたが、2つある限り根は残る。

**段2への影響(重大)**: 記録をやめると、枝の中には `game-system.compiled.js` と `tailwind.css` が無い。
「枝を丸ごと」の方が本番に出ると、**ゲームが開けなくなる**。だから段2は、公開元を切り替えるまで入れない。

**直し方(社長か、リポジトリの設定を触れる人)**: GitHub のリポジトリ → Settings → Pages → Build and deployment → Source を
「Deploy from a branch」から **「GitHub Actions」** に変える。これで組み込みの回は動かなくなり、`compiled-check.yml` の deploy だけが本番になる。

- 変えたあとに本番から消える物: `docs/`・`tools/`・`supabase/` など、ゲームでない物(リポジトリの中に、本番の URL でこれらを指している所は無いと確かめた)。
  公開する物が約5GB から約1GB に減り、公開も速くなる見込み。
- 変えたあとの確かめ: 何か1本マージ → `node tools/repo/deployed-check.js --wait 15` が OK / `…/monhero/docs/README.md` が 404 / Actions の一覧に「pages build and deployment」が出ない。
- 戻し方: 同じ画面で Source を「Deploy from a branch」(main・/ (root))に戻す。
- この会話からは設定を読めない・変えられない(GitHub の Pages の設定の API は、この環境から届かない)。
