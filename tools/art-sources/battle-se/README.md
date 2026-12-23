# 戦いの音に重ねる層(見本・まだゲームに入れていない)

2026-12-23 社長「音も頑張って欲しいね」。OK済みの戦いの音(`se-bt2-*`・枝 claude/ex-se-samples)はそのまま土台に使い、無い所だけを足す: 溜め・低い響き・破片・余韻・ボスの登場・3体へ順に当たる音・撃破。

- 作り直し: `python3 tools/art-sources/battle-se/build.py tools/art-sources/se-library/opengameart <出す先>`(材料が CC0 でなければ止まる)
- `layers/` = 音 25本(1本 3〜24KB・96kbps・モノラル)。頭が当たりの時刻。`-rise` `-charge` `-gather` `-growl` は溜めで、終わりに短い静けさがある
- 材料の出どころ・作者・許可・元のページ: `sources.json`(10パック・全部 CC0。元の置き場の `index.json` の許可の欄で確かめた)。合成の音(低い響き・風・きらめき・光線)は自作
- 見本の時刻と重ねる大きさ: `sample-mix.py`。見本の動画は枝 claude/battle-se-layers-media
- `sample-*.py` は見本を作った時の控えで、作業用の場所のファイル名を読む(そのままでは動かない)

## モンサクの試合(2026-12-23 社長「この形で広げる」。大型アップデートに入れる・まだゲームに入れていない)

決まり: 社長「属性関係ないのに属性ぽくしないで。もっと技に合わせたエフェクトで」。火・雷・氷の音は、名前がはっきりそう言う技だけ(OK済みの `se-bt2-*` を使う)。見本で OK をもらった9つの技の音は変えない。

- 音: `monsuc/` 164本(計 約1.7MB。いちばん重い観客のざわめきで約70KB)。作る道具は `monsuc.py`(見本の分と3段階のビーム)・`monsuc-more.py`(広げた分)・`beatquest.py`(k- と bit- と w-)。出どころは `monsuc/sources.json`(無い物は録音を使わない合成)
- 表: `monsuc-table.json`。349の技を名前で引く。技の一覧から作り直す: `python3 monsuc-assign.py <bout-techs.js の LIST を JSON にした物>`(`fin`・`techDb` などの大きさは作り直されないので、技を足したら測り直す)
- 大きさ: 表の `_dB` のとおり。349の技すべてを、×1・×2・会心・とどめで計算し、山が 1.0 を超えないことを確かめた
- 観客の声: `crowd/`(freesound の CC0 が4本。各ページの許可の欄を 2026-12-22 に確かめた。取ったのは会員でなくても聞ける試聴用の mp3)。ざわめき `crowd-bed` はくり返して敷く
- 見本の動画: 枝 claude/battle-se-layers-media の monsuc-bout-with-sound-2.mp4・9-landscape-se.mp4・8-portrait-stadium-night-se.mp4

### モッチ砲3つ(2026-12-23 作り直し。社長が「A 風と息」に決めた)

絵が「口からの太い光線」(金・青・赤)になったので、もち・しぶきの音をやめた。音は `mochi-beam-2.py`(`python3 mochi-beam-2.py <opengameart> <出す先> A`)の14本。

- `cannon-charge-m1〜3` 溜め / `cannon-fire-m1〜3` 光線 / `ray-hit-m1〜3` 当たり / `ray-tick-1〜3` 続けて当たる1発ずつ / `ray-fade` 光が消える / `ray-burst` とどめの光のはじけ
- 当たる・続けて当たる・消える・はじける は別々の音なので、画面の速さ(×2)でも絵に合う。外れとガードでは光線だけが鳴る
- 前の `cannon-burst`・`mochi-swell`・`final-blast` は消した(`mochi-stick` はぺろりんが使う)(`monsuc.py` を回し直すと出てくるので、写さない)。`cannon-charge`・`cannon-fire`(印なし・-mid・-big)はメガレイなどが使っている
- 短い動画に音を付ける: `measure/clip_mix.py`(部品と同じ決まりで混ぜる)

社長の答え(12/23)「機械音的だからもっとエフェクトにあった音にしたい」→ 録音を主役にした2案を `mochi-beam-2.py` で作った(A 風と息 / B 水と粒。動画は docs/progress/battle-se-2026-12-23/mochi-beam-A-wind.mp4・mochi-beam-B-water.mp4)。**社長が A に決めた(12/23)。一定の高さで鳴り続ける合成の音を主役にしない。** 測る道具は `measure/steady.py`。

### 機械っぽい音の作り直し(2026-12-23 社長「もっとエフェクトにあった音に」)

- 作る道具: `monsuc-2.py`(`python3 monsuc-2.py <opengameart> <出す先>`)。録音の流れと粒の道具は `flowlib.py`
- 見本6技と帯の音 `band-cloth` は社長がOK(12/23「この方向で広げる」「新しい音」)。帯を替えるのはモンサクの新しい試合だけ。公開中の帯の音 `se-cb-cutin` は変えない
- 広げた分: 音を作り直した37技(`t2-*`)と、溜めの音だけを替えた33技(`ga-*` 10種類)。どの技にどの音かは `monsuc-2-assign.py` の表。社長「技の音はそのまま確認無しで進めていいよ」(12/23)なので、聞き比べの動画は作らず、数字で確かめて進める
- 表を技の一覧から作り直した時は `monsuc-assign.py` → `monsuc-2-assign.py` → `moves-assign.py` の順に回す
- 歌・音符・鈴の6技(歌う・ピアノワルツ・ドクロ音符ショット・黒音符バースト・メリークリスマス・ジングルベル)はそのまま

### 絵を1技ずつ作り込んだ技(エンシュツくん2 から順に届く)

- 音 `monsuc-moves.py`(`v-<技>-<瞬間>`)・瞬間の時刻 `moves-marks.json`・表の行 `moves-assign.py`
- 技が届いたら: `python3 pull-moves.py <届いた枝>`(絵の側の `monster-hero/data/bout-moves/*.js` から marks・止め・続けて当たる所を読む)→ 音と行を**後ろに**足す → `moves-assign.py` → `final.py` → `similar.py` → `export-game.py`
- 瞬間は、部品へ `move(q)` の1行に「名前: 時刻」でそのまま渡る(絵の側の `56-monsuc-boutfx-show.jsx` の times。行の始まりからの ms)。当たりの瞬間は止めが入るので、当たりより後は 絵の時刻 + 止め×0.9 になる
- **同じ名前の技を、ちがう種類の子が持つ事がある**(かみつき・ひっかき・体当たり・コンビネーション)。その時だけ表は「種類/名前」(例 `tiger/体当たり`)で引く。部品へは `move(q)` の `fam`(絵の側の MSX_FX_FAMILY の値)で渡る。種類は `node owners.js <絵の枝>` → `families.json`
- 落ちる・着地の音だけは `v-c-*` を何技かで使う(音の数を増やしすぎないため)。ほかは1技ずつ
- 瞬間の名前に `mid`・`last`・`hit`・`multi` は使えない(表の言葉と重なる)
- 新しい音は `SEED=True` の後ろに書く。音ごとに乱数が決まっているので、`python3 monsuc-moves.py <opengameart> <出す先> <名前の頭>…` でその分だけ作れる。前の家族の音は変わらない
- 会心の時の下げ方は `measure/fit_crit.py` → `moves-crit.json`(行を直したら、`moves-assign.py` → `fit_crit.py` → `moves-assign.py`)
- 済み: 詠姫18技・剣士モッチー18技・ザン12技・モッチー14技・ピクシー/ミア17技・ライガー16技(動画 docs/progress/battle-se-2026-12-23/tiger-se.mp4)・正拳・大パンチ・ストレート・バックナックル・超バックナックル・クロノキネシス・恨み帳メテオ(動画 docs/progress/battle-se-2026-12-23/seven-moves-se.mp4)
- まったく同じ音の行を使う技が、まだ 217 ある(62組。`similar.py`)。その技の絵ができた時に、1つずつ分ける

### 残っている事

- メガレイ・ギガレイなど、ほかの太い光線の太さの段が決まったら合わせる
- 349の技を絵に合わせる(音は社長が 12/23 に「このまま」)
- 割れ止めをオンガクくん2(session_0113GBaCHqMy9SYY6u9GMd1B)に相談する。入れば `master` を -4 から -2 へ戻せる

## ビートクエスト(2026-12-23 社長の決定で後回し。ここまでの形を置いてある)

- 音: `beatquest/` 59本(計 約640KB)と `layers/` の撃破・会心・全体攻撃・ボスの登場。作り直し: `python3 tools/art-sources/battle-se/beatquest.py tools/art-sources/se-library/opengameart <出す先>`
- 表: `beatquest-table.json`。映像と同じく「何が起きる技か」(`battleFxBoostWhatOf` の k)と強さ0〜3で引く。属性の音は、炎・水・氷・光・闇が起きる技だけ

### ビートクエストへ入れる時の決まり(シアゲくんと 12/23)

- PR の順番: #10562 → シアゲくんの次の PR(枝 claude/beat-quest-ch5-6-painted-20261222)→ ジンくんの演出 → **ヒビキの音** → シアゲくんの第5・6章の背景
- 戦いの終わりの音(`beatQuestOverSe`・結果の場面の後に1回)は社長OK済みなので触らない
- 替えてよいのは、結果の場面の音(`beatQuestSceneSe`)と K.O. の2つ(`se-bt-ko`・`se-raid-boom-big`)。撃破を足した時の山を測り直す
- 検査 `tools/mode/beat-quest-se-check.js`(鳴る回数)・音つきの動画 `tools/mode/beat-quest-polish-battle-shoot.js --video`
- 技の演出の担当は、12/23 からジンくん2(session_0113GBaBr4KM77Bie2brBBGJ)。前のジンくんと決めた時刻と引き方は、そのまま伝えた
