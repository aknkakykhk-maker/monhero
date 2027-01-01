# 引き継ぎメモ: モンサクの季節の行事(2026-12-31)

担当の名前は「モンサク行事くん2」。受け持ちは季節の行事だけ。モンサクのほかの画面(重さ・試合の勝ち負け・技の伝授)は「モンサクくん2」なので触らない。
最初に [`docs/progress/monsuc-remake-1231/README.md`](../monsuc-remake-1231/README.md) の「1つ目」「2つ目」を読む。写真と動画は同じ所の `xmas/`・`hw1/`・`hw2/`・`hw3/`。

## 目的

クリスマス1年目(社長「これを基準にする」)と同じ作り込みで、残りの行事を作る。クリスマス1年目とハロウィン1〜3年目は作り終わり(PR #11350 の枝1本にまとめた。#11344 は窓口が閉じる)。社長「今ある分から先に出す」。
順番: **クリスマス 2・3年目** → バレンタイン(2月)1〜3年目 → 七夕(7月)1〜3年目 → 初もうで・花見・夏祭り(各1〜3年目)・最後の初もうで・最後の花見。
バレンタイン以降の場所の絵と小物は、コーデックスの番号13(枝 `codex-monsuc-places-1231`)が作り、窓口が見てから渡す。行事の月ごとに PR を分ける。マージは窓口の合図まで待つ。

## 決まった事

- 伸びは、大成功がその年のトレーニング1回の約2倍・成功1.3倍・おしい1倍。芯の `size` は 1年目 1.1/1.4/2.2・2年目 1.85/2.35/3.65・3年目 2.8/3.65/5.7(能力2つを伸ばす形のとき)。`monsuc-season-show-check.js` が見張る
- 手で遊ぶ所は行事ごとに違う物。済み: 走る灯りを止める(12月1年目)・線をなぞる・暗い所を照らして探す・左右に動かして受け止める
- 記念の品の効き目は月ごとに1種類。12月 = 大成功の確率、10月 = 修行で技を覚える確率。ストレスの割引は丸めで消えるので使わない。2月・7月は別の種類にして、重なりすぎを防ぐ(芯の `mod` にある `sab`・`fail` が候補)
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
6. 確かめる: `node tools/success/monsuc-season-shoot.js --event poct1`(`--dsf 2`・`SHOT_DIR=`・`--video`)。新しい行事は道具の `EV` の表と、遊びを通す所を足す

## 試して駄目だった事

- `monsuc-season-shoot.js --live` は、組み立て済みの部品に `const` で書いた口があると差し替わらない。共通の台を直した時は `node tools/build.js`(約2分)をしてから撮る
- Blender の平らな形を `offset` で縮めると、とがった所が裏返る。輪かくは距離の絵から取る(`inset`・`soft`・`glyph`)
- くりぬいた後の色は、点でなく面の角ごとに持たせる(点だと切り口で白くにじむ)
- 320幅は、記念の品の効き目の行が2行になると板からはみ出す。1行に収める

## 次の1手

クリスマス2年目(29ターン目)の台本 `ev.season.pdec2` を読んで、遊びを決める(灯りを止める・なぞる・照らして探す・受け止める、とは違う物)。

## まだの事

- 実機では見ていない。遊びの難しさ(`MSX_HW1_PLAY`・`MSX_HW2_PLAY`・`MSX_HW3_PLAY`)と音は、社長が触ってから直す見込み
- 更新履歴とヘルプは、印 `monsucSeason` と同時に出る形で書いた。保存は、前の PR で足したキーに品の id が増えるだけだが、マージの前にミハリの確認が要る
