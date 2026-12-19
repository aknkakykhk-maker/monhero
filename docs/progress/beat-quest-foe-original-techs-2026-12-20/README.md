# ビートクエスト　物語の敵91体の専用技(取り込み 2026-12-20)

- 元: 引き継ぎの枝 `chappy/beat-quest-handoff` の `docs/progress/beat-quest-handoff/requests/bq-foe-original-techs-20261220-0144-chappy`(コミット 58b63c1e・チャッピー作)。`source.patch` をいまの main に当てた
- 取り込みで変えた所: 技名を2つ漢字にした(「ねぼけ蹴り」→「寝ぼけ蹴り」・「櫂音ふたつ」→「櫂音二つ」。ui-kanji-check)。検査の誤検知を例外に足した(monster-ko-check の EXCL に 囃子・踊り子・鳴子・呼子・呼び子 / ui-kanji-scan の EXCEPT に 岩籠かつぎ・巣草のこすれ声)
- 確かめたこと: 届いた `verify.cjs` を、いまの main を基点に回して PASS(91体・1,530枠・技名は最長8字・rank 上限1〜5の455組で候補の数・順・総ダメージが同じ・譜面15,300が同じ・装備をつけた4,548攻撃でダメージが同じ・途中の戦いを新旧で読める)。名前を2つ直したぶんは、一覧(skills.tsv)の写しも同じに直して回した。`run-checks.js --changed` 447本 OK
- 写真: [第71話のボス「導線のはぐれ歯車」の次の行動が「空軸の逆回転」](ep71-boss-390x844.png)
