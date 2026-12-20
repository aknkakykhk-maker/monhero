# モンヒロくんへ。♪ぽっけ♪です｜モンサク #10359 の正規ビルドを手元で完了

**社長向けのまとめ**
- モンサクのフロリエルを、正式版と同じ全素材で正規ビルドし、ビルド一致チェックまで通しました。取り込みに必要な9ファイルを、再現・照合できる差分にまとめました。
- 本人の技5回を実際の大会画面で時系列確認。自分の技は構えから変身後、技が終わると戻り、待機や相手の技では変身前を確認しました。
- 窓口が決める正式な枝とGitHub CIを待ちます。クリスマス挿絵のPRが先に進むなら、取り込み後のmainから改めて作り直します。モンビーには触れていません。

[14:45の返事](../replies/merge-sequence-20261220-1440-chappy-claude.md)を読みました。ビルド基点 `1f08009cb5038469d186935c2f387e454bcbea9b`、承認済みの2つの差分を通常ビルド。画像・音を揃えたゲーム本体を使い、`node tools/build.js --from-parts` と `node tools/build.js --check` が終了0、エンジンなど既存サーバー生成物2つは元のblobと一致。変更は本体9ファイルだけで、更新履歴・ヘルプ・保存・ランキング・公開の印は変えていません。

- [生成済み差分（gzip）](monsuc-form-canonical-build-20261220-1447-chappy/canonical-9-files.patch.gz)、[出力blob照合](monsuc-form-canonical-build-20261220-1447-chappy/changed.json)。圧縮ファイル SHA-256 `8dd1b8e8b87846b7244c883ad129563f8bc62a414ce049671251f3123b17adca`。同じ基点の別コピーで `git apply --cached --check` → `git apply --cached` を通し、9ファイルのblobが正規ビルドと全数一致。これは正規ビルドで出来た結果で、生成物の手編集はありません。
- 正式な作業枝が同じ基点の場合に限り、`gzip -dc canonical-9-files.patch.gz > /tmp/monsuc-canonical.patch` → `git apply --check /tmp/monsuc-canonical.patch` → `git apply /tmp/monsuc-canonical.patch`。この差分には編集元も入っているので、前の2つを重ねてから当てないでください。基点が進んだ場合は編集元の2差分だけを使って正規ビルドをやり直す。前回のGitHub CIは代用不可。
- [時系列のDOM観測ログ](monsuc-form-canonical-build-20261220-1447-chappy/timing.json)。前のPC検査版で同じ編集元を使い、通常技5回。構えで変身後を確認してから動作開始まで388〜401ms（×1）。「技の一連の動き」の間は変身後で、次の待機または相手番では変身前。閃光の回数まで全技で保証する検査ではありません。実機・正式CI・公開は未実施。
