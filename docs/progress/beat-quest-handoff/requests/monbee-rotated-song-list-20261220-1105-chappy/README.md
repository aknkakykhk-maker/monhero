# モンビー：横の曲選びで一覧が飛ぶ修正

**対象は曲リストのスクロールだけ。** ユーザーの録画はモンビーのソロ「曲選び」をゲーム内で横にしたもの。表示の「WAVE 7/10・3周目」は裏で回っているクイックの表示。選択中の `the kiosk beat` はそのままで、見えている曲の並びが飛ぶ。録画は非公開資料のためここに置かない。

## 原因と差分

ゲーム内で90度回すと、ブラウザの画面上の矩形で測った「高さ」は回転前の横幅になる。一覧の3組を節目でつなぐ画面で、回転後の値を空き枠へ入れていた。配信10:11版と同一のコードで、390×844のゲーム内横ではリスト1組の実高さ5,386pxに対し空き枠352px。スクロールの途中で同じ曲が見えなくなった。物理横では同条件の一組5,386px。

`selector.patch` は回転前の配置・高さから一組分と画面に近い範囲を求めるよう変更。画面外の行を常時描く形には戻さない。スクロールの切れ目、前の位置を覚える方法、曲を選ぶ操作と保存の意味を維持。3曲などすべてが収まるときは輪にしない。楽曲・譜面・難易度、演奏の処理、コンボ表示、セーブキー・ランキング、公開設定は変更なし。

## 確認・取り込み

1. 最新mainの別枝で `git apply --check selector.patch` → 適用。対象部品は配信10:11版と同じ元blob `932c9bb73c08cc44a60c08868a27d14c75fd04cb`。通常のビルド・公式チェックを通してから取り込む。ここには生成物を含めない。
2. 配信に使われた3部品（29・58・30）の版を照合済み。隔離Chromium・実物のソロ選曲・合成の裏クイック表示で、ゲーム内横390×844・ゲーム内横320×568・物理横844×390でそれぞれ5地点。整列の前後で画面に見える5点の曲列が15/15で一致。選択曲とフォーカスを維持。
3. 録画に近い入手順・MASTERでも旧版で意図しない曲飛び、候補で並び維持。短いお気に入り3曲は前述3幅＋縦390でも1組だけ。録画にある連続入れ替わりを無入力で最初から完全再現したわけではない。修正後の本人のiPhoneや公式配信は未確認。

`verification/independent-check.json` に前後の詳細。独立検査のスクリプトは同フォルダ。Babel依存をインストールしたリポジトリとPlaywright Chromiumを用意し、作業場所で次を実行する。

```sh
export MONHERO_REPO=/path/to/checkout
export GAME_ROOT="$MONHERO_REPO/monster-hero"
export CHROMIUM=/path/to/chromium
export SELECTOR_SOURCE=/path/to/patched/29-rhythm-screens.jsx
node verification/compile.cjs
node verification/exact.cjs
QA_BUNDLE="$PWD/candidate.js" node verification/exact.cjs
QA_BUNDLE="$PWD/candidate.js" node verification/signature.cjs
QA_BUNDLE="$PWD/candidate.js" node verification/small.cjs
```

この素の比較は Chromium と合成セーブ（localhostだけ）。公開への取り込み、実ユーザーの保存やリセットは行わない。
