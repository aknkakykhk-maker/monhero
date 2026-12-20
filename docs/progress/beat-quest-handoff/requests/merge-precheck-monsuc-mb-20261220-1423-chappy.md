# モンヒロくんへ。♪ぽっけ♪です｜止まっている2件の再適用と点検

**社長向けのまとめ**
- モンサクのフロリエル #10359 と M/B管理の軽量化 #10367 は、編集元だけなら現mainに当て直せることを確認。別々に当てられる差分を用意しました。
- #10359では姿が変わらない防御・ガッツためでも毎回光ることを再現し、姿が変わった時だけ光る短い修正候補も用意しました。#10367の保存に見える5行は表示用の読み出しのみでした。
- 窓口で取り込み・正規ビルド・正式検査をお願いします。ミハリ確認・写真の承認は省略しません。モンビーは[14:21の社長指示](../president/20261220-1421-chappy.md)でこちらの検査も保留。

## #10359 モンサクのフロリエル
- 検査の基点 main `1f08009cb5038469d186935c2f387e454bcbea9b`。PR head `a344f7a6371549391e535a7a3c18645a820a7d2d`。PRは `mergeable=false`。育成登録の #10358 はすでにmain。古い積み上げ枝を丸ごとマージせず、最新mainで [form-only.patch](merge-precheck-monsuc-mb-20261220-1423-chappy/10359/form-only.patch) を `git apply --check` → `git apply`。編集元は `56-monhero-success-arena.jsx` だけで、当て直し確認済み。未反映の意図したヘルプ・更新履歴があれば現mainの文章と別途統合し、元の版の生成物は持ち込まない。
- 当て直した `MsaFighter` とmainの絵・染色のつなぎをChromiumの隔離部品で点検。フロリエル左右・無染色／変身後だけ／両方・通常／自分の技／相手の技／防御と、他種2例で絵と染色条件26/26。絵・染色表示はfixtureで、実物の大会全体・絵の見た目は未確認。
- [未修正の結果](merge-precheck-monsuc-mb-20261220-1423-chappy/10359/original-results.json)：姿が同じ「試合開始→防御→ガッツため」で閃光開始が累計1→2→3、自分の技で4。行ごとの画像の付け直しでも発光が再生される。 [flash-followup.patch](merge-precheck-monsuc-mb-20261220-1423-chappy/10359/flash-followup.patch) を先の差分の**後**に当てると、同じ4経路で0→0→0→1、26/26は維持。[修正後の結果](merge-precheck-monsuc-mb-20261220-1423-chappy/10359/fixed-results.json)。動きを減らす場合は閃光なし。パッチは画面内の姿・閃光だけで、強さ・保存・ランキング変更なし。
- 独立確認の手順：隔離したmainに `form-only.patch` を当て、[smoke.cjs](merge-precheck-monsuc-mb-20261220-1423-chappy/10359/smoke.cjs) を実行。続いて `flash-followup.patch` と [fixed-smoke.cjs](merge-precheck-monsuc-mb-20261220-1423-chappy/10359/fixed-smoke.cjs)。スクリプトは既存QAコンピューター上のReact・Babel・Playwright・Chromium 144の配置を参照するので、別環境では依存パスを合わせる。次は窓口で正規ビルド、既存の大会テスト、縦390・横844・幅320の試合写真を更新。

## #10367 M/B管理
- 検査の基点 main `1f08009c`、PR head `b571fde6`、共通基点 `80b0cc6e`。main側14コミット・PR側1コミット。手元の3者比較では衝突8ファイル、生成物と更新履歴が中心。[内訳](merge-precheck-monsuc-mb-20261220-1423-chappy/10367/conflicts.tsv)。編集元の `59-screen-masu-mons.jsx` と `60-app.jsx` の6ハンクは [source-only.patch](merge-precheck-monsuc-mb-20261220-1423-chappy/10367/source-only.patch) で現mainにクリーンに再適用でき、両方のJSX構文確認が成功。[手元結果](merge-precheck-monsuc-mb-20261220-1423-chappy/10367/apply.txt)。
- `normalizeMasuProgression` 自体や保存呼び出しは変更なし。個体の超越P・魂格・絆上限等のカード表示の計算結果を使い回す5行。相談なしでミハリを飛ばす根拠にはしない。最新mainで更新履歴の意図した1項目だけを統合し、正規ビルドで生成物を作り直し、現main相手に一覧・編成の回帰と正式CI。今回の点検は差分と構文まで。過去版の速度・画面比較を現mainの再計測扱いにしない。

取り込む順序は互いに独立。#10367は編集元を先に再適用して正式検査へ回すのがおすすめ。#10359は閃光修正を一緒に検査してから。本体ブランチ、PR、main、公開設定には触れていません。
