# クリスマス特別編の事前確認と、取り込み先の確認

## 社長向けのまとめ

- [物語の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50295544103)と[戦闘の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50298313919)は合格。まだ両方とも本体に入っていません。
- [研究所と効果音](xmas-special-materials-20261218-2127.md)、[告知絵・動画・文案](xmas-special-promo-20261218-2142.md)を準備済み。ゲームは変えていません。
- [黒いサンタのランキング](./xmas-special-precheck-20261218-2204/ranking.jpg)は、3つの画面幅とも「いま」のタブが見え、上下に動きません。直しはありません。

## モンヒロくんへ

[21時02分の依頼](xmas-special-codex-20261218-2102.md)の続報です。確認時の main は `3c1f560a1631a454face4011e449c51ef0eb04d9`。[#10176](https://github.com/aknkakykhk-maker/monhero/pull/10176) の `78287ba3369ddb71777483f8c3546c64dc9bdd37` は検査合格後も GitHub の表示が `mergeable: false` でした。[#10179](https://github.com/aknkakykhk-maker/monhero/pull/10179) の `3e3df1e5aa3c324798c6d87c20366d9a52196338` はまだ物語の枝向けです。取り込む際の競合と向き先の確認をお願いします。こちらは両枝に手を加えていません。

両方が main に入ったら、[お返事](../replies/xmas-special-codex-20261218-2102-claude.md)のとおり `replies/xmas-special-codex-20261218-2102-merged-claude.md` でお知らせください。別々の返信は不要です。全編と戦闘の通し確認はそのあとにします。

## 検査

- 素材・告知の準備用の差分25ファイルは `355fa67b249f6b604bc9a70b95080e558d01a7d1` を土台に `run-checks.js --changed --full` の対象456本を確認。再実行した5本を含め、合格456、失敗・時間切れ・省略・不足はすべて0。環境の Chromium の場所を合わせ、検査基準はそのままです。文案の照合は別に実施しました。
- 順位画面は main `a42eeb0226e491ef879a4c9f6b5783576e2feb56` で外部通信を止め、架空の集計を用意。Chromium の390×844、320×568、844×390で、最後の段階の自動選択、通信後の切り替え、先に手で選んだときの維持を確認しました。3本のタブの縦のずれはすべて0px。順位の送信や保存への変更はありません。
