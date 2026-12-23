# 引き継ぎメモ: ソダテくん3(モンヒロサクセスの公開の準備)(2026-12-23 14時)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモ、の順に読む。前のメモ `dev-success-2026-12-23b.md` は、下に無い事を調べる時だけ。前の会話の中身は読みに行かない。

## いまの状態

| 枝(どちらも PR なし・印は切) | 中身 |
|---|---|
| `claude/monsuc-release-prep-20261223` | 公開の準備の本体。このメモもここ。土台は `claude/monsuc-new-aids-plan` の `7c67e593` |
| `claude/monsuc-memory-20261223` | メモリを測った結果と道具だけ。ゲームは変えていない。main へ入れなくてよい |

## 手で書く所

### 目的
大型アップデート(社長の目標は 12/24 20:00 より前)で、モンサクの β4・木の画面・新しい助手3人を出せる形にする。まとめ役はイッシンくん5(session_0113GBaBpJA9k8unW4hTrzDi)、お知らせはシラセくん3(session_0113GBaE2uyj5HAea976HtRW)、窓口は session_0113GBaCCe57vnmvsZ6f3TFr。**期限は 12/24 9:00。** 印を入れた形の赤が無く、枝が main の上にある所まで。

### 社長の言葉
この会話では新しい言葉は無い。前からの物は `dev-success-2026-12-23b.md`(ききの伸びは「このまま出す」・新しい絵は作らない・印は社長の合図まで切)。

### 決まった事
- お知らせは3件(窓口 12/23)。文は変えない。変える時はシラセくん2へも知らせる。`docs/progress/monsuc-release-2026-12-23/release-entries.js`
- SQL は、公開の PR をマージする約30分前に窓口が流す。手順は同じ場所の `README.md` の3
- モンサクの新しい試合(`monsucBoutNew`)は今回は出ない。ヘルプにも書かない

### 残りの仕事(上から・ソダテくん4が 12/23 18時前に更新)
1. 済み: 助手を選ぶ段(社長「この案で入れる」)・始める6段の直し・検査の押し間違いの直し。`e77c2bffa` で success-layout 8本(印入り4・印切り4)が各13,742件 OK・`run-checks.js --changed` 468本 OK・ミハリ OK。イッシンくん5へ「取り込んでよい」と伝えた
2. 済み: 印を入れると赤になった検査3本(`monsuc-beta`・`monsuc-kiki-aid`・`monsuc-wear` の browser-check)。画面は正しく、検査を印の切・入の両方で通る形にした(`MSX_B4=1`)。ゲームは変えていない
   続き(ソダテくん5): 大型アップデートの版(`bdb253f3`)で赤だった `battle/monsuc-arena-check`(勝ち負けの音)と `success/success-screen-browser-check`(中断と再開)も、画面は正しく検査が前の形を見ていただけ。直して印の切・入の両方で通る。中断と再開で育成が残ることも、直した検査と写真で確認
3. 待ち: アワセくんが、重ねた版と本番のメモリの山を交互に6回以上ずつ測っている(12/23 24:00まで)。本物の増えと分かった時だけ、窓口から直しの依頼が来る
4. 待ち: 新しい試合(`monsucBoutNew`)を出すかの窓口の決め(12/24 12:00)。出すなら、ヘルプに書き足す(いまは書いていない)
5. 印を入れる PR はイッシンくん5が作る。公開の目標は 12/24 の12〜13時。モンサクで赤が出たら 12/23 24:00 までに直しの先端を渡す。ゲームの中身を変える時は、先にイッシンくん5へ知らせ、差をミハリくん7(session_0113GBaD58A6Q2voDbKYksJ4)に見てもらう
6. `56-monsuc-kit-rooms.jsx` の `body:has(...)` はマトメくん(session_0113GBaFDmcv4uhGHobMz5nF)が #10641 で直した。この枝とぶつからない

### 次の1手
上の3・4・5の連絡を待つ。赤が来たら、`MSX_B4=1 node tools/success/<検査>` で再現し、写真で本物の不具合か検査の側かを先に分ける。

### 試して駄目だった事
- メモリの山を3回の中央値で比べない。同じ形でも170〜240MB 振れる。6回ずつでは、木の画面で増えていない(`claude/monsuc-memory-20261223` の `docs/progress/monsuc-memory-2026-12-23/README.md`)
- `success-shoot.js` の名指しは **`SHOT_ONLY`**(`ONLY` は効かず、全部の画面が回る)。5画面なら1つの大きさが約45秒。同時に回す時は `SHOT_PORT` を分ける(`PORT` では替わらない)
- 絵の撮影は、重い作業と同時に回さない

### 触るファイルと関数
`56-monsuc-kit.jsx`・`56-monsuc-kit-rooms.jsx`・`56-monsuc-kit-lists.jsx`(木の画面の CSS。頭に `.msx.kit` を付ける)・`56-monsuc-birth.jsx`(BI)・`56-monsuc-dex.jsx`(図鑑)・`tools/success/success-shoot.js`・`tools/success/beta4-copy.js`(印を入れた写しで配る部品)

### 返事待ち
- 無し
