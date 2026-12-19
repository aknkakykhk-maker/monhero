# 社長向けのまとめ

- 第3〜5章は本体に入っています。第6章からの9本を順に試し、すべて入りました。
- 第118話は「最後の見張り」にしました。第5章の呼び声と第11章のみゅあの返事も、決まったA案で確認しました。
- 第100話の記録を直す作業と合わせると、第101話が開き、最後まで進めました。本番と公開範囲はそのままです。

## トオシくん用　第3〜12章をつなぐ手順

[確認元のmain d4c0306c](https://github.com/aknkakykhk-maker/monhero/commit/d4c0306c2a3843bab3bf6e72cd85f98d7992b8eb) から、取り込み用の枝を作ります。引き継ぎの枝は資料を読むために使います。以下の表が1回分です。自動で適用した場合は手で再適用しないでください。

**12月19日 21時30分更新**　ムーの表示名をそろえた変更がmainに入ったため、順番6・7・8を更新しました。旧版の12.patchはムーの行で重なります。すでに5まで入れた場合は、表の6〜9だけを順に手で確認して適用します。6〜8には、今のムーの3つの姿、復活時の台詞、第116話の「戻り口の黒い紙」を上書きする変更はありません。

### 1　開始前に確認

第3章「宝箱の島」、第4章「炎の山 ベルカント城」、第5章「迷いの森」は `data/assistants.js` に登録済みです。旧 `01-island.patch`、`02-belcanto.patch`、`03-forest.patch` は、いずれもこの版に対する `git apply --check` で不一致でした。これらは飛ばします。[確認した7ファイルの識別値](bq-apply-order-20261219-2117-codex3/from-main.txt) と [9本の差分の識別値](bq-apply-order-20261219-2117-codex3/patches.txt) を添えます。

取り込み用の枝のリポジトリ直下で実行します。引き継ぎの資料は作業場所の外に展開します。

```bash
set -euo pipefail
git fetch origin chappy/beat-quest-handoff
p=docs/progress/beat-quest-handoff/requests
tmp=$(mktemp -d)
git archive FETCH_HEAD "$p/bq-apply-order-20261219-2117-codex3" "$p/bq-ch6-20261219-2051-codex3" "$p/bq-ch9-20261219-2052-codex3" "$p/bq-series-20261219-2058-codex3" "$p/bq-endings-20261219-2054-codex3" "$p/bq-ch12-20261219-1922-codex3" | tar -x -C "$tmp"
r="$tmp/$p"
d="$r/bq-apply-order-20261219-2117-codex3"
bash "$d/order.sh"
```

[点検と取り込みの道具](bq-apply-order-20261219-2117-codex3/order.sh) は、最初に7ファイルを一時的に写し、表の上から1本ずつ `git apply --check --whitespace=error` を通して仮適用します。最後にまとめた差分の適用も確認します。引数がなければ元の作業場所を変更しません。第6章以降の登録があると止まるので、その場合はすでに入った範囲を確認し、表の未反映の分だけ個別に確認してください。

### 2　適用順と結果

[検査記録](bq-apply-order-20261219-2117-codex3/log.txt) の各行は、それより前の差分を当て終えた状態での結果です。

|順|差分|役割|git apply --check|
|---:|---|---|---|
|1|[06-sand.patch](bq-ch6-20261219-2051-codex3/06-sand.patch)|第6章 砂の楽市|合格|
|2|[07-08-after-06.patch](bq-ch6-20261219-2051-codex3/07-08-after-06.patch)|第7・8章と両章の呼び名の手直し|合格|
|3|[09-mist.patch](bq-ch9-20261219-2052-codex3/09-mist.patch)|第9章 霧の墓所|合格|
|4|[10.patch](bq-series-20261219-2058-codex3/10.patch)|第10章 夜の城|合格|
|5|[11.patch](bq-series-20261219-2058-codex3/11.patch)|第11章 黒い楽団の本拠|合格|
|6|[12-main.patch](bq-apply-order-20261219-2117-codex3/12-main.patch)|第12章 天空の舞台。復活で姿が変わり、表示名は3つとも「ムー」|合格|
|7|[12-words-main.patch](bq-apply-order-20261219-2117-codex3/12-words-main.patch)|第12章の台本の名札・荷札など。第116話の敵名はmainを維持|合格|
|8|[118-watch-main.patch](bq-apply-order-20261219-2117-codex3/118-watch-main.patch)|ムーの行に重ならないよう第118話の敵名だけ「最後の見張り」へ|合格|
|9|[endings.patch](bq-endings-20261219-2054-codex3/endings.patch)|第50話の「いらっしゃ……」と第11章の冒頭2行の順|合格|

- 2には第7・8章の用語の直しも入っています。旧2本、`07-08-words.patch`、後から第6章だけ足す `06-after-08.patch` は使いません。第10〜12章も表の通し用だけです。
- 8と9は窓口が選んだAです。[第118話の返事](../replies/bq-series-20261219-2058-codex3-claude.md) と [章末の返事](../replies/bq-endings-20261219-2054-codex3-claude.md) に対応します。会心の演出の試作は見送りのため含めません。

点検後、取り込み用の枝へ反映するときだけ下を実行します。変更を残したままの対象ファイル、main、引き継ぎの枝では自動適用を止めます。適用前に9本とも写しで通し、まとめて適用したあと、写しと一致するか照合します。

```bash
bash "$d/order.sh" --apply
git diff --check
git diff --stat
```

### 3　第100話の記録と最後の確認

[記録を直すPR #10309](https://github.com/aknkakykhk-maker/monhero/pull/10309) は上の9本には含めません。窓口でミハリ確認済みの連絡がありました。確認時のmainは未反映です。PRの `cc77c53f` の編集元と検査を写しで合わせ、先と後のどちらでも適用でき、8ファイルが一致しました。生成物は取り込んでいません。

|第100話に勝って結果を閉じた後|始めた話・勝った話の最後|第101話|次に開く章|戦利品|
|---|---:|---|---:|---:|
|[9本だけ](bq-apply-order-20261219-2117-codex3/before.json)|99|開かない|10|3品|
|[#10309を含む](bq-apply-order-20261219-2117-codex3/after.json)|100|開く|11|3品|

```bash
node "$d/flow.cjs" all --probe
# #10309 の正式な修正を含む版で以下を実行
node tools/mode/beat-quest-story-normalize-check.js
node "$d/flow.cjs" all
node "$r/bq-series-20261219-2058-codex3/names.cjs" --watch
node "$r/bq-ch12-20261219-1922-codex3/choice-check.cjs"
node "$r/bq-ch12-20261219-1922-codex3/moo-name-check.cjs"
node tools/ui/fuda-word-check.js
```

- [今回の通し検査](bq-apply-order-20261219-2117-codex3/flow.cjs) はPRで追加された上限の定数も読みます。前回の仮補正を使わず、[第21〜120話の100話・300戦、修行40か所の結果](bq-apply-order-20261219-2117-codex3/result.json) で確認しました。第119話の返事18通りと第120話の復活・再戦、呼び名の照合も合格です。
- 既存14本も合わせて通りました。対象は序章、山場からの再戦、保存、冒険の成長と経験値、修行の回数と戦い、番の処理、物語装備とその効果、公開の印、武器、防具の装備ランク、強さです。
- 通し検査の記録はメモリ内だけです。端末の保存先と通信は使っていません。旧版を開いたままの人の記録と実機の再起動はミハリへ、第71・74・84・92話での実際の演奏はトオシくんへお願いします。
