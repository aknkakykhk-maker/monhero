# 大きいファイルを開かずに済ませる(`ctx.js` の使い方)

開かない・打たないの一覧は [`CLAUDE.md`](../../CLAUDE.md) ⑨。1回でも全文を開くと、その後のやりとり全部に乗り続ける(2026-09-08 社長「トークン量がかなりえぐい」)。

| ファイル | 大きさ | 代わりにすること |
| --- | --- | --- |
| `monster-hero/src/game-system.jsx`・`game-system.compiled.js`・`monster-hero/game/*.js` | 数MB | 生成物。読む必要がない。直すのは `src/parts/*.jsx` |
| `monster-hero/src/parts/60-app.jsx` | 2MB | `ctx.js read 60-app.jsx <名前>`。画面の場所は `node tools/where.js --screens` |
| `monster-hero/data/rhythm-mode.js` | 1MB超 | `ctx.js text <曲ID>` |
| `monster-hero/data/changelog.js` | 1MB前後 | 新しい項目は先頭に足すので `head -80` で足りる |
| `docs/spec/RHYTHM_MODE.md` | 0.5MB | `ctx.js toc` で見出し → `doc` で節だけ |
| `docs/rules/PRESIDENT_DECISIONS.md` | 1MB超 | `ctx.js asked <語か番号>` / `decisions <部>` |
| `tools/mode/authoring/*.json` | 0.4MB〜 | 中身を読まず、道具経由で扱う |

```
node tools/ctx.js find <語>              定義を探す
node tools/ctx.js text <語>              本文を探す(生成物は最初から対象外)
node tools/ctx.js read <名前>            その定義の本体だけ(置き場所も終わりの行も機械が決める)
node tools/ctx.js read <ファイル> <行>    その行の前後だけ(-C で幅)
node tools/ctx.js refs <名前>            使っている場所の全体像(名前を変える前に。直し忘れを防ぐ)
node tools/ctx.js toc <ファイル>          見出し・骨格の一覧(.md .js .json)
node tools/ctx.js doc <語>               資料の見出しを探す / doc <ファイル> <見出し> でその節だけ
node tools/ctx.js rules <語>             ルールの該当節だけ
node tools/ctx.js checks <語>            検査を「名前と何を見るか」で引く
node tools/ctx.js diff [パス…]           生成物を除いた差分
```

- 探してから読む(`find` → `read`)。長すぎる定義は上限で切り、中の地図を出す。`--max` を大きくするのは本当に必要なときだけ
- 検査の出力は最後だけ見る(`2>&1 | tail -20`)。落ちた理由の行は `run-checks.js` が拾って出す
- 検査や道具を足したら、先頭に「何をするものか」を1行書く(`checks` がそこを読む。`rules-index-check.js` が見張る)
- 別の仕事に移るときは、やりかけを残したまま重ねない([`SESSION_HANDOFF.md`](SESSION_HANDOFF.md))
