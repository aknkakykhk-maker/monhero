# 引き継ぎ: 助手部ナカヨシくん → ナカヨシくん2(2026-12-26)

## 頼む仕事

きゅうこ(ふだんの服)の全身画の傷を、全部の表情で直して入れ替える。

- 台帳 r1223-910: 「おこ」は、いまの見本の直し方でいい
- 台帳 r1223-911: ほかの表情も、髪のすき間の白い残り・縁の白い点・脇の布の切れ端も含めて「全部の表情を直す」
- **「おこ」も、残っている物(下の表)を直してから仕上がり**。見本のままで終わりではない
- 直したら、全部の前後と、ひどい所の5倍を窓口へ → 社長の OK → 入れ替え → PR → マージ係

枝: `claude/kyuko-angry-sleeve-20261226`(PR なし)。**ききの PR #10970 の枝から分けている**ので、#10970 が main に入ったら先に `node tools/merge-main.js` を打つ。
#10970 の見届けは、前のナカヨシくんがする(触らない)。

## いまある物

| 場所 | 中身 |
| --- | --- |
| `docs/progress/assistant-art/kyuko-angry-sleeve-2026-12-26/` | 「おこ」の見本の前後と、直した絵 `kyuko__angry__fixed.png` |
| `tools/assistant/kiki-twintail-hair/hair_brush.py` | 直す道具の本体(`Art`。下の表) |
| `tools/assistant/kiki-twintail-hair/kyuko_angry.py` | 「おこ」の直し。`patch`(穴うめ)と `pen`(線の引き直し)もここ |
| `tools/assistant/kiki-twintail-hair/hole_list.py` | 穴の数と位置を出し、枠で囲んだ絵を書く |
| `tools/assistant/kiki-twintail-hair/derive.py` | 立ち絵・胸から上・顔へ、変わった所だけを写す(**いまは ききの道筋で固定**。きゅうこ用に直す) |
| `tools/assistant/kiki-twintail-hair/fix.py`・`hair_tips.py` | ききの直し(手本)。毛先を尖らせる `open_loop` は きゅうこでは使わない |

要る物: `pip install numpy scipy scikit-image opencv-python-headless`

| 道具 | する事 |
| --- | --- |
| `patch(s, 多角形, lo, hi, cut, enc)` | 多角形の中の穴を、まわりの布の色でうめる。白い布は `lo=215〜222, hi=256`、影は `150, 222, cut=120`。`enc=True` は線で囲まれた穴だけ(外へはみ出さない)。外の線が切れている所だけ `enc=False` |
| `pen(s, 点, 太さ, 色, 濃さ)` | 切れた線を引き直す。外の線は太さ1.5・色 (84,62,68) 前後 |
| `s.fill(多角形, 'local', .8, pale=100)` | すき間の白い残りの画素だけを、まわりの影の色に |
| `s.clear(多角形, gray=True)` | 灰色っぽい残りだけを透明に |
| `s.edge(点, 外, 内, side, line)` | なめらかな輪郭。side=1 は、進む向きの右が外 |
| `s.drop_bits(範囲)` | 離れた小さい破片を消す |
| `s.smooth_edge(範囲)` | 髪の輪郭のギザギザ取り。**色の見分けが ききの桃色用**(`hairlike`・`cloth`・`image()` の `guard`)。きゅうこのくすんだ桃色・白い服・肌では、そのまま使えない。使う前に色の条件を合わせて確かめる |

`Art.image()` は、触っていない画素を元の値で返す。`patch` は `s.manual` を全部1にして `guard` を切っている。

## 手順

1. 5倍で見て、傷の座標を取る(明るい背景 245,240,230 と暗い背景 30,34,52 の両方。白い残りは暗い背景、欠けは両方で見える)
2. 1枚ずつ直す → 5倍で見る → 直す、をくり返す。1か所の帯を隣の毛や布まで伸ばさない(小さいとげが出る)。端は細らせる(`tp`)
3. 変わった画素を数え、顔・目・口・手に入っていないか確かめる
4. 前後の写真を窓口へ。OK のあと入れ替え

守ること: 顔・目・口・手は1画素も変えない。元からある髪の輪は残す。全体をぼかさない・縁を削って細らせない・白い縁取りを作らない・べた塗りにしない。

元の絵: いまゲームで使っている WebP(画質90)しか見当たらない。GitHub の 11/29 より前の `fullbody/kyuko__*.png` に、劣化前の PNG があるかは**まだ見ていない**。
ききは枝 `chappy/kiki_twintail` に原本があり、同じ設定で書き直すと今のファイルと1バイトも違わなかった。先に探すと画質が落ちない。

## 表情ごとの傷(暗い背景・縦の上半分を約1.2倍で見た。座標は全身画の画素)

「穴」は囲まれた透明の所。40画素より小さい穴は、ほとんどが白い服の縁の点々。**5倍で見たのは「おこ」だけ**なので、ほかは5倍で見直す。

| 表情 | 直す所 | 小さい穴 |
| --- | --- | ---: |
| ふつう(土台 `kyuko.webp` と同じファイル) | 右のフリルの端の欠け x768-800 y812-827 / 右の肩の線の抜け x737-757 y715-738・x700-722 y689-704 / 首の右の髪のすき間の白い残り x587-612 y600-639 / 左のほほの横の白い残り x270-295 y518-542 / 首の左 x412-424 y590-599 / 三つ編みと肩の間 x223-246 y624-645 | 59 |
| うれしい | 手の右上の髪のすき間 x584-599 y485-521 / 首の右の髪の残り(x527-569 y410-500 の左上) / 右の後ろ髪 x604-622 y118-140 / 三つ編みの先と服の間 | 60 |
| ウインク | 左の肩と三つ編みの間 x237-294 y550-566(黒い線の切れ端も) / 首の右 x515-529 y470-506 / 右の毛先のすき間 x626-636 y769-800 / 左の横髪の内側の白い残り | 114 |
| びっくり | 右の毛先のすき間 x584-597 y768-803 / 左右の肩 x187-207 y632-646・x652-670 y638-650 / 首の右の髪の残り(x530-564 y508-568 のまわり) / 左の三つ編みの先がちぎれている(x140 y780 付近) | 75 |
| こまった(**ひどい**) | 左の肘の手の指の欠け x179-199 y1127-1149 / 三つ編みの先の白い残りとちぎれ x71-100 y693-877 / 三つ編みの上 x202-216 y556-582 / あごの右の髪と灰色の残り(x464-549 y496-651 の左上) / 右の毛先のすき間 x623-638 y800-832 | 80 |
| おこ | 見本で直したほかに: 右の脇の下の布の切れ端 / 首の右の髪のすき間の白い残り x495-508 y576-632 / 三つ編みのまわり x241-274 y511-554 / 縁の点々 | 143 |
| なき | 左の横髪の内側の白い残り x153-189 y461-506 / 三つ編みの左 x70-100 y553-616 / 右のほほの横 x488-506 y464-486(**涙のそば。涙は消さない**) / 右の毛先のすき間 x465-475 y656-673 / 左の袖の縁 | 83 |
| わくわく | 左のほほの横の白い残り x275-306 y562-599 / 首の左 x398-415 y651-667 / 三つ編みと肩 x221-234 y725-737 / 右の髪と服の間 x479-502 y686-848・x529-550 y814-848 / 左の手と袖の線の抜け x89-112 y683-706・x97-123 y1077-1103・x166-175 y839-867 / 右の袖の下のフリル | 92 |

- **穴でも正しい物**(うめない): 右の横髪の輪(ふつう x641-657・うれしい x612-636・ウインク x570-600・びっくり x607-642・こまった x555-607・おこ x554-569・なき x551-569)、腕と体の間、足の間
- 腰から下の穴も数字には出ている(ふつう x210-232 y2142-2271・x570-608 y2170-2282、うれしい x178-193 y1733-1751、なき x71-104 y1588-1601、びっくり x492-498 y1649-1671 ほか)。**腰から下は目で見ていない**
- 縁の白い点々: 外の黒い線のすぐ外側か内側に、白い画素が並んでいる。穴うめと、線の外の白だけを消す直しが要る

## 作り直す版(きゅうこのふだんの服)

| 版 | 場所(`monster-hero/images/` から) | 枚数 | 作り方 |
| --- | --- | ---: | --- |
| 全身 | `assistant/fullbody/kyuko.webp`・`kyuko__<表情>.webp` | 9(土台=ふつう) | `art_webp.save`(画質90) |
| 画面に出す版 | `assistant/fullbody-view/kyuko*.webp` | 9 | `fullbody-view-make.py` と同じ縮め方。**`--write` をそのまま打つと、取り出し直後は全部の服(188枚)を作り直す**。きゅうこだけ作る |
| 立ち絵 | `assistant/stand-normal/kyuko_<表情>.webp` | 8 | 変わった所だけ写す(`life-stand-from-fullbody.py` で切り直すと枠の大きさが変わり、位置がずれる) |
| 胸から上 | `assistant/kyuko_<表情>.webp` | 9(寝顔を含む) | 変わった所だけ写す |
| 顔アイコン | `assistant/face/kyuko_<表情>.PNG` | 9(寝顔を含む) | 変わった所だけ写す。傷が見える物だけ |
| 軽い版の顔 | `small-art/assistant/face/kyuko_*.PNG` | 9 | `node tools/image/make-small-art.js` |

- `home-refresh/home/kyuko.webp` と `life-room/kyuko-*` もきゅうこの絵。元がどれか・同じ傷があるかは**まだ見ていない**
- 寝顔は全身画が無い(胸から上と顔だけ)。同じ傷があるかは**まだ見ていない**
- ほかの服(サンタ・冬服)は今回の外

## 入れ替えた時に直す記録

1. `tools/assistant/life-fullbody-edge-check.js` の `COMPLETE_SHA256` の `kyuko*` 9行(社長の OK の後だけ。台帳の番号を行に書く)
2. `tools/assistant/life-stand-made.json` の `"kyuko"`(8表情の sha1 をつないだ頭12文字。順番は normal happy wink surprise troubled angry crying excited)
3. `tools/image/assistant-art-catalog.json` の `kyuko/normal/*`(元の絵は `tools/art-sources/assistants/kyuko/normal/` に残す)→ コミットしてから `node tools/image/assistant-art-catalog.js`
4. `node tools/image/make-art-content-boxes.js`
5. 更新履歴1件(細かい直し・`minor:true`・`group:'assistant'`)。文は窓口に見てもらう。同じ日の「助手」の細かい直しは1件にまとめる決まり
6. `node tools/build.js`(忘れると build・image-asset・data-cache-key・late-text の4つが落ちる)

## 検査

- `node tools/run-checks.js --changed`(約9〜13分・裏で) / `node tools/browser/visual-compare-check.js`(約15分・裏で) / `node tools/ctx.js gate`
- 関わる物: `assistant/life-fullbody-edge-check.js`・`assistant/life-stand-stale-check.js`・`assistant/life-stand-edge-check.js`・`assistant/face-icons-cut-check.js`(顔は胸から上の絵から切った物と平均差1.5まで)・`assistant/art-edge-check.js`・`assistant/fullbody-view-check.js`・`image/art-content-box-check.js`・`image/assistant-art-catalog.js --check`

## はまった所

- 画面の写真を撮る時、絵を差し替えても古い絵が出た。`serviceWorkers: 'block'` で直った。「お出かけ中」の画面は、全身画ではなく立ち絵を使う
- `ship` は順番の表の先頭でないと送れない。今回は `node tools/ctx.js ci-turn push "<題>" --body-file <本文>` で PR を作り、マージ係へ渡した
- 検査を回している間に main が進み、`changelog.js` の先頭がぶつかった。送る直前に `node tools/merge-main.js`
- 窓口の返事と行き違い、作りすぎた。大きく進める前に便を読む
