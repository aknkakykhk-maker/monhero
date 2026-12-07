# 引き継ぎメモ: バトル部 演出の一新を全部の技で公開(2026-12-07・ジンくん)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
窓口: session_0113GBaCCe57vnmvsZ6f3TFr。報告は最後の発言に書いて止まる(send_message は使わない)。追跡表 r1207-014。

## いまの状態

- 済み(main):
  - PR #9224(5つの技の一新の公開)は窓口がマージ済み
  - PR #9237(全部の技へ広げた作り・印 `BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE` は切)・#9239(レイドで落ちる直し・枠の大きさの層)
- **社長が全技の動画を見て「このまま公開」(台帳 r1205-056 追記8)**
- 枝 `claude/battle-fx-renew-all-release`(**手元だけ・まだプッシュしていない**。前の会話は命令の許可判定が返らなくなって止まった):
  - 公開の印を true・更新履歴(今日のバトルの項目へまとめ、「すべての技で…属性ごとの形に」・16:15・seenAliases 済み)・ヘルプ「技の演出と音」の1文
  - #9239 を取り込み済み。`BattleFxRenewSprite` は新しい作り(`<b>` の背景を送る)に、溜めの色の `tone`(外の `<i>` の filter)を残した形でつながっている
  - 撮り直しとメモリの記録 `docs/progress/battle-fx-renew-2026-12-07/all-v2/README.md`
  - **この枝は新しい会話の環境には無い**。無ければ main から作り直す(下の「作り直し方」)

## 次にやること

1. 枝があれば `git push -u origin claude/battle-fx-renew-all-release`。無ければ作り直す
2. メモリを比べる(窓口「直しの後の約191MB から大きく増えないこと」)
   - `node tools/battle/raid-memory-compare.js --only on`(黒いサンタ・段階5・1戦・端末の細かさ3倍)。印を入れた状態の数字は all-v2/README.md:
     1戦目のあと cc 136 / image_memory 99 / discardable 103 / partition_alloc 218 / v8 63 / malloc 79 / GPU 38(MB)
   - 比べる相手: 17 の `BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE` だけ false にして build → 同じ命令 → true に戻して build
   - **約191MB がどの数字(cc・partition_alloc など)か前の会話では分からなかった**。#9239 の PR 本文か、レイドの直しの会話(session_0113GBaD8VZzFBsKcrtAe3nv)の報告で内訳を確かめる
3. `node tools/run-checks.js --changed`(元から落ちる: assistant 系・`long-bgm-chunk`・`bgm-all-tracks`・`success-sound`。更新履歴の並びの逆転2か所も main から)
4. `node tools/ctx.js gate` → `node tools/ctx.js ship "モンヒロバトルの演出の一新を全部の技で公開"`。印を true にするのでミハリが要るはず → PR までで【報告】ミハリ待ち。
   マージを権限で断られたら【報告】に「マージを PR #番号」と書けば窓口がマージする

## 作り直し方(枝が無いとき)

- `monster-hero/src/parts/17-release-changelog-login-missions.jsx`: `BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE = true`(コメントに「2026-12-07 社長が動画を見て『このまま公開』(追記8)」)
- `monster-hero/data/changelog.js`: 題「バトルの技の演出と音を新しくし、画面を見やすくしました」の項目の
  「ハム・ミタラシ・ザン・ピクシー・ライガーの技は…ほかの技も順に新しくしていきます。」を
  「すべての技で、当たったときの光とはじけ方を、打撃・炎・雷・魔法・斬撃・闇・氷・水・草・光の属性ごとの形にし、音も新しくしました。」へ。
  date を実時刻にして配列の先頭へ移し、`node tools/changelog/changelog-id-stable-check.js --fix`(コミット時刻と比べる検査は、main にある題なら飛ばす)
- `monster-hero/data/help.js` の「技の演出と音」: 「打撃・炎・斬撃・魔法・雷など技ごとに違います」→「打撃・炎・雷・魔法・斬撃・闇・氷・水・草・光の属性ごとに違います」
- `node tools/build.js`

## 道具と手がかり

- 全技の作り: `24-battle-fx-renew.jsx` の `BATTLE_FX_RENEW_ELEM`(属性ごとの絵と音)・`battleFxRenewElemOf`(技の色 form と体の動き body から属性)・`battleFxRenewElemSpec`
- 撮り比べ: `node tools/battle/battle-fx-renew-compare.js stage --all --tag <名> [--only a01,a11]`(前 = ファイルの印のまま / 後 = `__mhBattleFxRenewAllPreview`)。印を true にしたあとは前も後も新しい見え方
- 余分な枝 `claude/battle-fx-renew-release`(前の会話が誤って作り直した)はプロキシで消せなかった。窓口に頼んである
