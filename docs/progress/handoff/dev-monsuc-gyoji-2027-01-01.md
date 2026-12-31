# 引き継ぎメモ: モンサクの季節の行事(2027-01-01)

担当の名前は「モンサク行事くん6」(1/1 6時から。その前は行事くん5)。受け持ちは季節の行事だけ。モンサクのほかの画面(重さ・試合の勝ち負け・技の伝授)は「モンサクくん2」なので触らない。
最初に [`docs/progress/monsuc-remake-1231/README.md`](../monsuc-remake-1231/README.md) の「1つ目」「2つ目」を読む。写真と動画は同じ所の `xmas/`・`hw1/`〜`hw3/`・`xmas2/`・`xmas3/`・`hana1/`〜`hana3/`・`natsu1/`〜`natsu3/`。

## 目的

モンヒロサクセスの季節の行事を、7つの行事 × 3年ぶん、全部「専用の場面・違う遊び・見せ場・記念の品」のある物に作り直す。終わりは、棚の21点が全部もらえて、社長が公開の印 `monsucSeason` を入れる時。

## 社長の言葉(そのまま)

- 「季節イベント弱すぎるからとれするより効果高くしたい」「ひとつひとつの作りが弱い」「演出も弱い」(2026-12-31)
- 「これを基準にする」(2026-12-31・クリスマス1年目を見て)
- 「飾りとして残す」(記念の品)・「字を直して進める」(記念の品の棚・r1226-747)

## 触るファイルと関数

- 芯: `monster-hero/data/monhero-success-events.js` の `SEA_V`・`MEMENTO`・`SHOW`・`mod` / 台本: `docs/progress/player-raise/script/season-show.js` → `node tools/success/build-script.js`
- 画面: `56-monsuc-season-kit.jsx`(共通の台 `MsxSeasonShow`・`MSX_SEASON_DEFS`)・`56-monsuc-season-nt1.jsx`・`nt2.jsx`・`nt3.jsx`(夏祭り。共通の絵 `msxNtSrc`・泳ぐ金魚 `msxNtFrames`・旗 `msxNt2Cloth`)・`56-monsuc-memento.jsx` の `MSX_MEMO_LOOK`・`56-monsuc-dex.jsx` の `MSX_SHOW_TITLE`
- 絵と音: `tools/success/season-props/`(夏祭りは `nt1_props.py`・`nt2_props.py`・`nt_make.py`・`nt2_make.py`・`nt3_props.py`・`nt3_make.py`・`sound_nt.py`)。元の絵は枝 `codex-monsuc-season2-1231` の `images/success/season`
- 確かめる: `tools/success/monsuc-season-shoot.js` の `EV` と遊びを通す所・`monsuc-season-resume-check.js` の `job`・`act`・`monsuc-season-show-check.js` の `TURN`
- 枝と PR は下の表

## いまの場所(2027-01-01 7時ごろ・担当「モンサク行事くん6」)

枝は下から順に積んである。**送るのは下から1つずつ、窓口の合図(前の PR が main に入った知らせ)の後に1回で**(`node tools/ctx.js ci-turn push "題"`)。

| 順 | 物 | 枝 | 社長 | 残り |
| --- | --- | --- | --- | --- |
| 1 | クリスマス1年目・ハロウィン1〜3年目 | `claude/monsuc-season-halloween`(PR #11350・行事くん2の担当) | OK | main に入るのを待つ |
| 2 | プレゼントつかみどり(12月2年目) | `claude/monsuc-season-xmas2` | OK(r1226-744) | main を取り込み、検査 → PR。お知らせ・ヘルプは入れ済み |
| 3 | 記念の品の棚 | `claude/monsuc-kinen-shelf` | OK(r1226-747「字を直して進める」・直し済み) | 2の後に PR |
| 4 | そりすべりの丘(12月3年目) | `claude/monsuc-season-xmas3` | 動画を見せて返事待ち(窓口の指摘2点は直し済み) | 3の後に PR |
| 5 | 花びらあつめ(花見1年目) | `claude/monsuc-season-hana` | 題字の雪を桜に替えた(1/1 3:20)。返事待ち | 4の後に PR |
| 6 | ごちそう重箱(花見2年目) | `claude/monsuc-season-hana2` | 動画を窓口へ送った。返事待ち | 5の後に PR |
| 7 | 夜桜ちょうちん(花見3年目) | `claude/monsuc-season-hana3` | 動画を窓口へ送った。返事待ち | 6の後に PR |
| 8 | 金魚すくい(夏祭り1年目) | `claude/monsuc-season-natsu1` | 窓口から社長へ送った(1/1)。返事待ち。手元の検査は全部OK | 7の後に PR |
| 9 | たるの力くらべ(夏祭り2年目) | `claude/monsuc-season-natsu2` | 窓口から社長へ送った(1/1)。窓口の指摘2点(ろくろ → 車輪・吹き出しの位置)は直し済み。返事待ち。手元523本OK | 8の後に PR |
| 10 | 花火の夜(夏祭り3年目) | `claude/monsuc-season-natsu3` | 作り終えて枝へ送った。窓口の指示(1/1 7時・同時の作業は3つまで)で止めている。再開は窓口の知らせを待つ | 下の「3年目の残り」 → 9の後に PR |

### 3年目「花火の夜」の残り(再開したら、ここから)

1. 窓口の注文③: 育てられる全部のモンスターで「モンスターの形の花火」を撮り、1枚に並べて見せる(`monsuc-season-shoot.js --event aug3 --size tate --species <名前> --only 7d`)。見たのは Mocchi・Tiger・Golem・Suezo の4体だけで、4体とも形が分かった。黒いモンスターは、暗い所の決まり(`msxNt3Kata` の `dark`)を確かめる
2. 手元の検査: 必須の23本は、直したあと `undefined-reference-check.js` を回し直してOK(ほかは直す前にOK)。`--area success` は11本までOKで止めた。残りは回していない
3. 窓口の注文の①(板は320幅で59px・必ず解ける)②(5倍で見て、つなぎ目は切れていない)④(ふつうの速さで中央17ms、4倍遅くすると見せ場だけ中央33ms)⑤(canvas の `filter` は使っていない。板のかげは CSS の `drop-shadow`)は済み
4. 動画と写真を窓口へ見せて、社長の返事をもらう

PR のまとめ方(窓口と決めた形): 1本目 = 2と3(枝 `claude/monsuc-kinen-shelf` 1つ)、2本目 = 4〜7(社長の返事がそろってから、いちばん上の枝1つ)、金魚すくいと力くらべはその後。**窓口のマージの操作が社長の許可待ちなので、窓口の合図までPRを出さない**

次に作る順: 初もうで1〜3 → 七夕1〜3 → バレンタイン1〜3 → 最後の初もうで・最後の花見。お盆は作らない。

### 次の1手

1. #11350 が main に入ったら(窓口が知らせる)、下から1つずつ PR。毎回 main を取り込み、`node tools/build.js` → `run-checks.js --changed`(手元 約520本・20分)→ `ci-turn push`。ミハリの確認は窓口が頼む
2. 待つ間は初もうで1年目(`ev.season.jan1`・id は `sho1`)。遊びの案を先に窓口へ出す(済んだ遊び: 灯りを止める・なぞる・照らして探す・受け止める・押して放す・引いて放す・なでて集める・形を合わせてつめる・順番を覚えて押す・そっと動かしてすくう・車輪をぐるぐる回す・板を回して道をつなぐ。同じ物は使わない)。絵は枝 `codex-monsuc-season2-1231` の `images/success/season`
3. 手本は `56-monsuc-season-nt1.jsx`・`nt3.jsx`、絵は `hn2_props.py`・`hn3_props.py`(共通の部品 `m`・`put`・`plate`・`lantern`・`petal5` がそのまま使える)。芯の `SEA_V` は次が 13

### 月の初めに起きる行事(1月・4月・8月)の決まり

- 「遊ぶ」と関係なく起き、ターンを使わない。1年に5つの月のうち2つ(育成ごと)。伸びは窓口の決め(案1): おしい 0.5・成功 0.7・大成功 1.1倍。芯の表に `free: true`
- 道具で開く時は、`seen` に同じターンのほかの出来事を全部入れる(入れないと、助手のお話が先に出る)。`SUC.restore` を通してから `ev` を足す(通さないと `rolled` が無くて止まる)

## 決まった事

- 伸びは、大成功がその年のトレーニング1回の約2倍・成功1.3倍・おしい1倍。芯の `size` は 1年目 1.1/1.4/2.2・2年目 1.85/2.35/3.65・3年目 2.8/3.65/5.7(能力2つを伸ばす形のとき)。`monsuc-season-show-check.js` が見張る
- 手で遊ぶ所は行事ごとに違う物。済み: 走る灯りを止める(12月1年目)・線をなぞる・暗い所を照らして探す・左右に動かして受け止める・押している間だけ動かして放す(12月2年目)
- 記念の品の効き目は月ごとに1種類。12月 = 大成功の確率、10月 = 修行で技を覚える確率、4月 = 大会の始めのガッツ、8月 = トレーニングの失敗の確率(`safe`)。ストレスの割引は丸めで消えるので使わない。2月・7月は別の種類にして、重なりすぎを防ぐ(芯の `mod` にある `sab` などが候補)
- 大成功と成功では、場所の絵を「灯りのついた絵」に差し替える。光で隠れた瞬間に1枚を替え、2枚を重ねない
- 行事の服がある助手だけ着替える(ハロウィンはみゅあ・きき・ももすけ)。社長の絵は描き直さない

## 直した事(2026-12-31・窓口のA〜C)

- A おまかせ育成でもらった品が残らない → `useMsxMemoKeep` を MonheroSuccessScreen が呼び、どの画面からでも残す
- B 窓2つで前の品が消える・読めない時に空で書く → `msxMemoKeep` が書く直前に読み直す。読めなければ書かない
- C やり直し防止 → `useMsxSeaPlay`(共通の台)。遊びの部品は `P.keep(残す物)`・`P.saved`・`P.paused`、時間のある遊びは `over(saved)` を書く。**新しい行事の遊びにも必ず入れ、`monsuc-season-resume-check.js` に足す**
- 「おばけの人形」の吊り輪が帽子から離れていた → 輪を帽子の先に付け、写す位置だけをずらした(大きさは同じ)

## 作り方(1つの行事)

1. 芯: `data/monhero-success-events.js` の `SHOW`・`MEMENTO` に足し、`SEA_V` と `since` を1つ上げる。2月は 7・19・31 ターン、7月は 12・24・36、12月は 17・29・41
2. 台本: `docs/progress/player-raise/script/season-show.js` → `node tools/success/build-script.js`。ききは「ました・ません・ましょう」をそのまま使う(「まちた」は検査が止める)
3. 場所と小物: `tools/success/season-props/` の `hw1_place.py`〜`hw3_place.py`・`hw_props.py`・`hw.py`。用意は `bash tools/programs/install.sh blender`、字体は npm の `@expo-google-fonts/mochiy-pop-one` を環境変数 `SEASON_FONT` で渡す。細かさは 22〜24 で足りる(1枚20〜40秒・場所は1枚1〜3分)。整えるのは `hw_pack.py`・`hw_props_pack.py`
4. 音: `synth.py` の音色で `sound_hw.py` と同じ形に書く
5. 画面: `56-monsuc-season-kit.jsx` の `MSX_SEASON_DEFS` に1つ足す。手本は `56-monsuc-season-hw1.jsx`〜`hw3.jsx`。名前は `parts.json`、題は `56-monsuc-dex.jsx`、品は `56-monsuc-memento.jsx`、曲は `13-bgm-and-rhythm-settings.jsx` と `data/success-sounds.js` にも足す
6. 確かめる: `node tools/success/monsuc-season-shoot.js --event poct1`(`--dsf 2`・`SHOT_DIR=`・`--video`)。新しい行事は道具の `EV` の表と、遊びを通す所を足す。途中で閉じる確かめは `monsuc-season-resume-check.js` の `job` と `act` に足す

## 試して駄目だった事

- 履歴の浅い手元では `run-checks.js --changed` がすぐ止まる。`git fetch --depth=60 origin main <自分の枝>` で取り寄せる(終わりの番号は grep を通すと0になるので、記録の頭を見る)
- 検査を回している間に次の物を作る時は、`git worktree add` で別の場所を作る(`tools/node_modules` は symlink)。撮影と Blender は検査が終わってから
- 泳ぐ魚・旗のように絵をゆらす時は、縦の列をずらす。すき通る絵は、先にコマを描いておく(`msxNtFrames`)と継ぎ目が出ない

- つかみ棒のように上から降りる物は、人物を少し下げるだけでは顔を避けられない(縦は、包みを台にのせて人物を手前の下へ置いた)。`monsuc-season-shoot.js` が、顔のある所との重なりを1コマごとに見る
- `node tools/build.js | grep …` で流すと、組み立ての失敗に気づかない。**終わりの番号を必ず見る**(お知らせの表の閉じかっこを落とした時、古い組み立てのまま撮っていた)
- お知らせの表は、枝を合わせるたびに同じ場所でぶつかる。両方を残し、`] },` が抜けていないか `node --check monster-hero/data/changelog.js` で見る
- 細い板に `border-image` を使うと、細かい画面で継ぎ目の線が出る。`background: … / 100% 100%` にする
- `xm_props.py` の `slab` は、横 ±1.5 の中の形しか描けない

- 撮る時に、ほかの重い仕事を同時に動かすと、題字が消えた後を撮ってしまう。Blender と撮影は同時に動かさない
- `run-checks.js` を回している間に、ファイルや枝を変えると結果が混ざる。回し終わってから次へ進む
- `monsuc-aid2-check.js` は、昔のコミット `bec14650` が手元に無いと落ちる(履歴の浅い手元だけ)。`git fetch --depth=1 origin <全けたの番号>` で取り寄せると通る
- 前の行事が「選ぶ所の無い形」(3年目の花見・最後の花見など)の時は、`msxSeasonRunFix` が `watch` に戻す。検査は `OLD(id)` で見る
- 上から見下ろす絵で、種や粒を「だいたいの高さ」に置くと、ななめから見た絵で浮いて見える。面の式から高さを出す
- `monsuc-season-shoot.js --live` は、行事ごとの部品(`MSX_SEASON_DEFS`)だけを今の中身に差し替える。共通の台・芯・台本を直した時は `node tools/build.js`(約75秒)をしてから撮る
- Blender の平らな形を `offset` で縮めると、とがった所が裏返る。輪かくは距離の絵から取る(`inset`・`soft`・`glyph`)
- くりぬいた後の色は、点でなく面の角ごとに持たせる(点だと切り口で白くにじむ)
- 320幅は、記念の品の効き目の行が2行になると板からはみ出す。1行に収める

- 行事の共通の台は、音を `shake`・`open`・`open-s` の名前で鳴らす。年ごとに別の音を使う時は、`MSX_SEASON_DEFS` の `se` で読みかえる(2年目の夏祭りは、これを忘れて1年目の音が鳴っていた)

## まだの事

- 実機では見ていない。遊びの難しさ(`MSX_HW1_PLAY`・`MSX_HW2_PLAY`・`MSX_HW3_PLAY`)と音は、社長が触ってから直す見込み
- 更新履歴とヘルプは、印 `monsucSeason` と同時に出る形で書いた。保存は、前の PR で足したキーに品の id が増えるだけだが、マージの前にミハリの確認が要る
- **お知らせ板の検査 `news-board-check.js` が、横844で1件赤い**(「アイテム・マーケット」の名前と日付が重なる)。行事の変更が原因ではなく、2027年になって前の年の日付に「2026/」が付き、字が長くなったため(`51-news-board.jsx` の `newsShortDay`。main も同じ作り)。直す担当は窓口が決める。直りが main に入るまで、行事の PR もこの検査で赤くなる見込み
