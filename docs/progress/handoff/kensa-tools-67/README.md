# 検査部の道具(67)

写しの作り方・片づけは `kensa-tools-66/README.md`(同時に2つまで)。写しを作り直さず、中で `git checkout --detach <先端>` → `node tools/build.js`(約70秒)と使い回すと早い。main と合わせた形は `git merge --no-commit --no-ff <先端>` で作る。

どれも `.txt` を外し、`@S@` を自分の作業置き場、`@W@` を写しのフォルダの名前へ置き換えて使う。

| 道具 | 使い所 |
| --- | --- |
| `old-shim.cjs` | 古い Android(Chrome 96)のまね。`node -r <これ> tools/mode/<検査>.js` で、今ある検査をそのまま古い端末の形で回せる(roundRect・createConicGradient・findLast を消し、`:has()` で探すと止まる) |
| `mk-dump.py` → `cmp.py` | main と枝の2つの写しで、ビートクエストの全部の画面の部品の場所を書き出し、1px より大きい差だけを出す(回していない 375x553・390x664・667x331・568x320)。「ふつうの縦・横に影響が無いか」はこれで見る。写しの名前は main 側が `mm`、枝の側が `m76` の決め打ち。1つの写しで約5分・同時に2つのブラウザ |
| `w2.js` | 本物の窓2つ(同じ保存)で、話の終わりの戦利品を、選ばずに開き直す → 受け取る → 前の窓でも受け取る → 閉じる、を通す。`tools/mode/lib/zz-page.js`(下)が要る |
| `tr.js` | 倒した時の場面から戦利品までの移り変わりを、1コマごとの字で出す。`--case 0,1,2,3,4`(ふつう・途中で飛ばす・連打・EX・EX を連打) |
| `auto.js` | 「おすすめで付ける」を、ランダムな持ち物で42回押し、ほかの仲間・ダンジョン・保存・重さを見る |

`zz-page.js` は `tools/mode/lib/beat-quest-battle-page.js` の写し。`browser.newPage({…})` を `const cx = await browser.newContext({…}); const page = await cx.newPage();` に替え、`main({` の後へ `cx, PASS: passTitle, URL0: <入口のアドレス>, TUT: …beatQuestTutorialAllSeed(), STO: eventStorySeed(),` を足す。2つ目の窓には保存の種を入れない。使い終わったら写しから消す。

## 覚えておく事

- 束の足し算の照合: `git merge-tree --write-tree <main> <先端>` の木と、束の先端を `git diff --stat` で比べる。枝が届く前に組んでおき、届くのは裏で待つ
- 「再現しない = 検査の時機の問題」と決めない。#11278 の「技セットの窓」の赤は、9回試して再現しなかったが、本物の不具合(印の数え直し漏れ)だった。CI の記録に部品の名前と数字が無い時は、まずそれを出してもらう
- `git fetch` と `git diff --stat` を1つの命令に詰めると、2分を超えて裏へ回る事がある。`timeout 60` を付けて分ける
