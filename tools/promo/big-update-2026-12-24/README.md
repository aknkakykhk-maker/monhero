# 大型アップデートの紹介動画(2026-12-24)の作り方

場面の一覧は [`SCENES.md`](SCENES.md)。できあがりは `tools/art-sources/promo/monster-hero-big-update-20261224-*.mp4`(full = 試合の技あり / nobout = 技なし)。

**1コマずつ撮る**: この作業環境には GPU が無いので、ページの中の時計を止め、1/30秒ずつ進めては1枚撮る(`cap.js`)。ゲームの描き方・動き・計算は本物のまま。1コマ約0.05秒で撮れる。
通信は手元のにせの Supabase だけ。保存データはまっさらなブラウザに `seed.js` で作る。版の日付と番号・敵の体力と攻撃の数字・催しの日付・SINGULARITY の途中の評価の文字は、字だけを隠す。

| 道具 | 撮る物 |
| --- | --- |
| `beat.js` | モンヒロビートの演奏(自動の手)・曲えらび。叩く音は `../beat-stage-taps.js` が `se.json` から焼く |
| `battle.js` | 必殺技・EXスキル・タクティクスバトル |
| `monsuc.js` | モンヒロサクセスの庭・助手・特別な力・合体 |
| `ui.js`・`card.js`・`scenes/*.js` | マーケットなどの画面・カード・スタート画面・ホーム・染色・神殿・助手の部屋 |
| 試合の技 | 枝 `claude/monsuc-boutfx-waza-mi`・`-waza-o` の `tools/success/bout-fx/bout-shoot.js --pick … --at …`(名前を日本語に、体力の数字を隠した写しで撮る) |
| `logo.py`(本物のロゴと円盤石)・`plates.js`(難易度の札)・`sgscene.py`(札が割れる場面と題字)・`sound.py`(曲のつなぎの音)・`text.js`・`ekonte.py`・`compose.py`・`finish.sh`・`sheet.sh` | 字 → 絵コンテ → 組み立て → 60MB 以下に仕上げ → 1秒ごとの一覧 |
| `flip-flags.sh`・`shoot-all.sh` | 公開の枝の作業場の印を手元だけで真にして組む(コミットしない)→ 全場面を4本並べて撮り直す |
| `bout-shoot-promo.js` | 試合の技を撮る(`tools/success/bout-fx/bout-shoot.js` の写し。名前を日本語に、体力の数字を隠した物) |
| `titlescene.py` | 始まりのタイトルの見せ場(動きと光だけを足す)。材料は `scenes/title-layers.js` の `tl/`(控え `keep/tl/`)と `scenes/boot-home.js boot` の `bt/door` |
| `bridge.py`・`revealscene.py` | 主題曲の終わり → 無音 → SINGULARITY が開くまでの、音(`theme.wav`・`bridge.wav`)と絵。絵は社長 OK の渦 `warp.webp`(控え `keep/`。元は予告の画像の `coming-soon/src/warp.py`) |
| `stagescene.py` | SINGULARITY の演奏を、横長のまま幅いっぱいに組む。背景は、ゲームの演奏の背景の絵 `images/rhythm-look/eclipse.webp` を素材のフォルダへ写して使う。演奏は `VIEW=768x432` で撮る |
| `glitch.py` | 撮った素材の、1〜2コマだけのちらつきを探す(当たりの光・揺れも拾うので、絵を見て決める) |

撮る版は、公開の印を手元だけで真にして組む(**コミットしない**)。使った枝: 束2 `claude/bundle-21-1223`(画面・モンサク・神殿・助手の部屋)/ `claude/beat-big-update-rest-1223`(演奏)/ `claude/tactics-clear-20261222`(バトルとタクティクス。ダイスキライライは `claude/battle-fx-daisuki-20261223` の技の部品5つを手元で重ねた)/ `claude/dye-done-fx-20261223`(染色)/ `claude/card-vs-light-20261223` / `claude/boot-door-20261223`。

曲: 主題曲「Monster Hero」の頭 → 無音 → 33小節目(技なしは41小節目)から終わりまで → 無音 →「綺季一閃 ～花雪に舞う詠姫～」の 172.05秒(111小節目)から。つなぎの音は、ゲームの効果音だけで作る。

## 素材の控え

`keep/` に、撮ったコマを短い動画にして置いてある(約17MB。演奏と試合の技は重いので外した)。作業のフォルダが消えた時の戻し方:

1. `keep.sh load <作業のフォルダ> tools/promo/big-update-2026-12-24/keep`
2. 演奏を撮り直す: 横画面なので `VIEW=844x390` を付ける。`HIDE_RANK=1 node beat.js <版> <作業>/sgw kiki_issen SINGULARITY film 176000 217000`・`node beat.js <版> <作業>/mhw monster_hero HELL film 137000 152700`・動きの見本 `w-spin`(kaze_ga_soyogu 24300 26700)・`w-split`(wrath_of_the_thorn_king 9200 11300)・`w-flip`(coconatsu 12400 14500)。叩く音は `../beat-stage-taps.js`(`sgw-taps.wav` は 185000 から20秒・`mhw-taps.wav` は 137500 から15秒)。続けて `plates.js` と `sound.py`
3. 試合の技を撮り直し、`link-bout.py <作業のフォルダ>` で並べる
4. `text.js` → `logo.py`(石の下地 `stone.jpg` は `images/home-refresh/ui/stone.webp` を緑の石の色に重ねた物)→ `finish.sh`
