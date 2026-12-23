# 引き継ぎメモ: ソダテくん3(モンヒロサクセスの公開の準備)(2026-12-23 14時)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモ、の順に読む。前のメモ `dev-success-2026-12-23b.md` は、下に無い事を調べる時だけ。前の会話の中身は読みに行かない。

## いまの状態

| 枝(どちらも PR なし・印は切) | 中身 |
|---|---|
| `claude/monsuc-release-prep-20261223` | 公開の準備の本体。このメモもここ。土台は `claude/monsuc-new-aids-plan` の `7c67e593` |
| `claude/monsuc-memory-20261223` | メモリを測った結果と道具だけ。ゲームは変えていない。main へ入れなくてよい |

## 手で書く所

### 目的
大型アップデート(社長の目標は 12/24 20:00 より前)で、モンサクの β4・木の画面・新しい助手3人を出せる形にする。まとめ役はイッシンくん4(session_0113GBaB4rjZCw2xsEm1GC6Z)、お知らせはシラセくん2(session_0113GBaF5kfhFqymtRqX2A2o)、窓口は session_0113GBaCCe57vnmvsZ6f3TFr。**期限は 12/24 9:00。** 印を入れた形の赤が無く、枝が main の上にある所まで。

### 社長の言葉
この会話では新しい言葉は無い。前からの物は `dev-success-2026-12-23b.md`(ききの伸びは「このまま出す」・新しい絵は作らない・印は社長の合図まで切)。

### 決まった事
- お知らせは3件(窓口 12/23)。文は変えない。変える時はシラセくん2へも知らせる。`docs/progress/monsuc-release-2026-12-23/release-entries.js`
- SQL は、公開の PR をマージする約30分前に窓口が流す。手順は同じ場所の `README.md` の3
- モンサクの新しい試合(`monsucBoutNew`)は今回は出ない。ヘルプにも書かない

### 残りの仕事(上から)
1. **印を入れた形の success-layout の赤を直す**(イッシンくん4の頼み・4本とも赤)。1枚ずつ見る命令:
   `MSX_B4=1 SHOT_PORT=19914 SHOT_DIR=<フォルダ> SHOT_SIZES=land667 SHOT_ONLY=RW1 node tools/success/success-shoot.js`(先に `node tools/build.js`。名札は base・ip・land・land667・s320・big・landbig・s320big)
   - 済み「ボタンが押せない」のうち rest・stats: 本当は押せる。検査がボタンを絵文字(🛌・📊・💪・🎈)で探していて、木の画面に絵文字が無かった。`success-shoot.js` を、字だけでも探す形に直した(縦390と横667の全画面で確認)
   - A・B 横667と横844の大きい字で、下の段(通院・遊ぶ・修行・大会)が「記録」「メニュー」の帯の下に入って重なる。写真 `docs/progress/monsuc-release-2026-12-23/layout/yoko667.webp` の左。**スマホを横にした時は「縦向きにしてね」が上に出るので、この画面は見えない**(iPhone 13・SE の横で、出る条件に当たる事を確認)。見えるのは、背の低い PC の窓など
   - C・D 幅320と縦390の BI「デビュー期 1年目 8月 残」が枠からはみ出す・「みゅあの力」が上へ4pxずれる(BI は生まれる演出)
   - T4 の仲間の札が 44px より低い(168×33)・R1 の大きい字の折れ「を引きしめさ/せる」・幅320の大きい字の「友情タッグのチャンスあり」が12px
   - 済み DX5・DX6・DX7「dexch:0」: 検査の側。図鑑が先に読んで覚えた分が使われ、検査の書き足しが出ていなかった。`seeall` で覚えた分も入れ替える形に直し、縦390で通った。図鑑の記録は欠けていない
   - PL1「next」: 縦390・横667とも残っている。結果と声かけが1枚になり、間の「次へ」が無くなったためと思うが、まだ確かめていない(手順は `['cont','train','go','next','praise',…]`)
   - 直したあとの数(この枝だけに印を入れた形・全画面): 縦390は残り2つ(BI のはみ出し・PL1)。横667は、下の段の重なりが15と PL1 だけ。T4 の低い札は、この枝の縦390では出ない(イッシンくん4の重ねた版で出た物)
   - ip・land・s320・big・landbig・s320big は、直したあとにまだ回していない
2. **束2が main に入ったら**(イッシンくん4が知らせる)、`claude/monsuc-release-prep-20261223` を main の上へ移し、検査を回し、先端をイッシンくん4とシラセくん2へ送る
3. 印を入れる PR で要る事: `monsuc-aid2-check.js` の「印が切のまま」の1行を直す・助手の絵を撮る(`README.md` の4)。まとめ役へ伝達済み

### 次の1手
`node tools/build.js` のあと、上の1の命令で横667の RW1 を開き、下の段が「記録」「メニュー」に重なるのを `56-monsuc-kit.jsx` の CSS で直す。

### 試して駄目だった事
- メモリの山を3回の中央値で比べない。同じ形でも170〜240MB 振れる。6回ずつでは、木の画面で増えていない(`claude/monsuc-memory-20261223` の `docs/progress/monsuc-memory-2026-12-23/README.md`)
- `success-shoot.js` の名指しは **`SHOT_ONLY`**(`ONLY` は効かず、全部の画面が回る)。5画面なら1つの大きさが約45秒。同時に回す時は `SHOT_PORT` を分ける(`PORT` では替わらない)
- 絵の撮影は、重い作業と同時に回さない

### 触るファイルと関数
`56-monsuc-kit.jsx`・`56-monsuc-kit-rooms.jsx`・`56-monsuc-kit-lists.jsx`(木の画面の CSS。頭に `.msx.kit` を付ける)・`56-monsuc-birth.jsx`(BI)・`56-monsuc-dex.jsx`(図鑑)・`tools/success/success-shoot.js`・`tools/success/beta4-copy.js`(印を入れた写しで配る部品)

### 返事待ち
- イッシンくん4: 束2が main に入った知らせ
