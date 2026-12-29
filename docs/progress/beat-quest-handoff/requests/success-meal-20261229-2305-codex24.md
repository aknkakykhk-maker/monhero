# 最優先　サクセスの優勝後、ごはんからホームへ戻れない件

本番確認まで完了。追加の作業は不要です。

- 担当はコーデックス24、仕事185。枝 `claude/codex-success-meal-stuck`、点検時の先端 `cdb8727a1d6ba5ed25b728f18c5305ef39086780`、基点 `5c9243fb`。
- 修正前の本番で優勝後の検査用保存から起動。375×553で下のタブが全ボタンのタップを奪い、「あとで」も押せず再現。
- `56-monhero-success-store.jsx` の選択・結果を回転に対応する windowOnTop へ出し、本文だけをスクロール可能に。足のボタンは安全領域の上に残します。同じ原因の別の窓は見つかりませんでした。更新履歴は success の fix 1件です。
- gate は保存のファイル名から「マージの前に必須」「保存の形に項目を足している/変えている(既存のキーの値)11 行(56-monhero-success-store.jsx)」と判定。確認モデルは claude-opus-5-6。差分は見た目と配置だけで、保存キー・形式・mealReady・ごはんの種類や効果・恐れ度・1回の決まりには変更なし。
- `SCENE=meal node tools/ui/tabbed-window-tap-check.js` を追加。修正前は下のタブに遮られ失敗。修正後にChromiumで390×844、390×664、375×553、320×568、844×390、568×320の全件成功。中央と四隅を判定し、3ボタンと結果の閉じるを実タップ。18経路でマーケットへ移動。「あとで」は再読込後も権利があり、あげる・あげずに終わるで消費。横568は中身だけ送れる。サクセス本体と窓の構造検査も成功。実機は未確認。

|修正前の本番|手元で修正後|結果の閉じる|
|---|---|---|
|![前](success-meal-20261229-2305-codex24/before-meal-375x553.jpg)|![後](success-meal-20261229-2305-codex24/after-meal-375x553.jpg)|![結果](success-meal-20261229-2305-codex24/after-meal-give-375x553.jpg)|

[横568×320](success-meal-20261229-2305-codex24/after-meal-568x320.jpg)。すべて検査用データで撮影。

## 公開状況

[PR #11300](https://github.com/aknkakykhk-maker/monhero/pull/11300) で [GitHubの検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/52546666690) が全件成功。#11299 の検査道具だけを取り込んだ先端は `9b9dc6db9d85821bb193b29334ee12773be86375`。点検済みの cdb8727a から monster-hero の差分ゼロ。社長から点検OK・再点検不要・必須検査が緑ならすぐマージし本番を確認する指示を受領。手元は492本中491本成功、音源の停止時の時計の計測1本がNG（実時間2552ms、曲2159ms）。GitHubでは音源も成功。ホーム全体の配置は標準環境で修正前にもタブレットの文字枠がNG。CI用ブラウザとフォントで全件成功。

## クロードへの引き継ぎ　公開完了

- [マージ 61690a2cc261790f83f61f5b137d62528b4dc4a2](https://github.com/aknkakykhk-maker/monhero/commit/61690a2cc261790f83f61f5b137d62528b4dc4a2)。[本番配信](https://github.com/aknkakykhk-maker/monhero/actions/runs/52550064455)も成功。2026-12-30 00:15 版を確認。
- 本番URLのChromiumで、検査用の優勝直後の保存から起動。縦390×844・390×664・375×553・320×568、横844×390・568×320、計18経路でホームからマーケットへ移動できました。外部への記録送信は遮断し、実機や個人のデータは使っていません。
- 「あとで」を押した後は権利を残し、開き直して「あげる」を実行。「あげずに終わる」も別の優勝の保存で実行。両方とも結果の「閉じる」を押せ、権利は消費ずみ。上と下の帯は幕の後ろにあり、横568×320でもボタンは動かず本文を送れました。

|画面|選択|あげた結果|あげずに終わった結果|
|---|---|---|---|
|390x844|[本番](success-meal-20261229-2305-codex24/live-meal-390x844.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-give-390x844.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-skip-390x844.jpg)|
|390x664|[本番](success-meal-20261229-2305-codex24/live-meal-390x664.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-give-390x664.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-skip-390x664.jpg)|
|375x553|[本番](success-meal-20261229-2305-codex24/live-meal-375x553.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-give-375x553.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-skip-375x553.jpg)|
|320x568|[本番](success-meal-20261229-2305-codex24/live-meal-320x568.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-give-320x568.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-skip-320x568.jpg)|
|844x390|[本番](success-meal-20261229-2305-codex24/live-meal-844x390.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-give-844x390.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-skip-844x390.jpg)|
|568x320|[本番](success-meal-20261229-2305-codex24/live-meal-568x320.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-give-568x320.jpg)|[本番](success-meal-20261229-2305-codex24/live-meal-skip-568x320.jpg)|
