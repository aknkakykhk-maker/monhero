---
name: rhythm-song-add
description: Add a new song to モンヒロビート (the rhythm-game mode of モンスターヒーロー). Use when the user drops an audio file (mp4/m4a/mp3) plus one jacket image, or says 新曲実装 / 曲追加 / この曲入れて. Covers the whole run — extracting and loudness-matching the audio, resizing the jacket, analyzing tempo, generating the 5 charts, asking the user about difficulty (the one place to stop), writing the changelog with the jacket and an optional link to someone else's game, running the checks, and publishing through PR and merge. Also lists the traps actually hit while adding 3 songs.
---

# モンヒロビートに新曲を足す

**このスキルだけで最後まで通せるように書いてある。** ただし譜面生成の仕組みそのものを触るときは
[`docs/spec/RHYTHM_MODE.md`](../../../docs/spec/RHYTHM_MODE.md) を開くこと（そちらが正本）。

運用ルールは下の「守ること」(⑥-3 の本文)と、[`monster-hero/audio/CLAUDE.md`](../../../monster-hero/audio/CLAUDE.md)(⑥-2 画像・音源)が根拠。
**聞き返すのは難易度だけ。** それ以外は最後まで黙って通す。

## 守ること(ルートの CLAUDE.md ⑥-3 から移した本文。ここが正本)

**「新曲実装」と動画・画像だけが投げられたら、それ以上聞き返さずに最後まで通す。**
曲名は動画のファイル名から取る(UTF-8 を16進で綴った名前ならデコードする)。
経緯の記録(読まなくてよい): [`docs/history/rules/RHYTHM_SONG.md`](../../../docs/history/rules/RHYTHM_SONG.md)、仕組みの正本:
[`docs/spec/RHYTHM_MODE.md`](../../../docs/spec/RHYTHM_MODE.md)

> ⚠️ **例外はひとつだけ。難易度は、こちらで決めずに聞く**(2026-09-12の指示)。
> 依頼に指定があればそれに従う。無ければ、解析と生成を通したうえでいったん止めて、
> ①難易度ごとのレベル・ノーツ数・密度、②既存曲の帯の中でどのあたりか、
> ③`challengeFactor` を変えたときの候補、の3つを並べて報告し、どうするか聞く。
> 決まったら `challengeFactor` に書く。**測り方(`CHALLENGE_*`)は触らない**。
> ここ以外では聞き返さない(ジャケット加工・音量そろえ・マーカー登録・更新履歴は聞かずに進める)。

- **名前は5か所で綴りが違う**(songId / 音源の一覧のid / BGMのtrack id / 譜面のマーカー名 / ファイル名)。
  新曲では `monster-hero/rhythm-charts/<songId>.js` から対応表ができる。[曲ファイルの作り方](../../../tools/mode/song-files/README.md) を参照
- **ヘルプは触らない**(`{t:'data'}` が実データから作る)。更新履歴へ1件書き、
  `assistantNotice:{id:'update_notice_◯◯_v1',type:'content'}` を付ける
- **お知らせにジャケットの絵を付ける。** 項目へ `image:'images/song-art/◯◯.jpg'` を1行
  (`?v=` は手で書かない)。`node tools/changelog/song-art-notice-check.js` を通す
- **お知らせに書いてよい Lv. は、その曲のものだけ。** 比較でほかの曲の数字を並べない。
  上下を伝えたいなら「いままででいちばん難しい譜面になりました」のように数字を出さずに書く
- **レベルとノーツ数は行を分ける**(`レベルは …` と `ノーツ数は …` の2行)
- よその作品の曲は、更新履歴へ `link:{url,label}` を書けば相手のページへのボタンが出る
  (**https だけ通る**関門 `changelogSafeLink` を経由する)。**宣伝の文面は教えてもらった事実だけで書く**。
  作者名は曲ファイルの `audio.creator` へ入れる（`BGM_TRACKS` に自動反映）
- **最初のノーツは2秒より後にする**(2026-10-11 社長の決定。既存曲はいちばん早くて1.8秒)。早いと、始まった瞬間に
  ノーツが道の途中から出る(Grievous Lady で起きた。最初のノーツが0.31秒)。ゲームの始まり方は変えない。
  早いときは**音源の頭に無音を足して譜面ごとずらす**(ノーツは省かない)。WAV の段階で `-af "adelay=2000|2000"` を通してから
  エンコードし、解析は `--bpm <同じ値> --beat-zero <元の拍の頭+足した長さ>` で拍の格子もずらす(`RHYTHM_SONG_BEATS`・`DURATION_MS` も直す)。
  **生成器は足した無音の手前の音にもノーツを置く**ので、足す長さは「最初の拍の頭が2秒を超える」だけ取る
  (Against My Own Shadow は1秒では 1.86秒になり、2秒足して 2.44秒になった)
- 難易度が既存の帯から大きく外れるときは `chartIntensity:'extreme'` を使う
- **MASTER・HELL はタップ9割以下・帯(長押し・スライド)の割合は EXPERT 以上**(`rhythm-width-variety-check.js`)。新曲は控え `rhythm-chart-mix-baseline.json` に足さない。
  例外は社長が決めた譜面だけ(reason_short/MASTER … 2026-12-03 社長「この曲だけ決まりの例外にして下げる」。長押しを減らして Lv.59 から50台前半へ)。
  `sustainScale`(長押しを減らす)は1より小さい値しか効かず、Lv. は下がるがタップの割合は上がるので、この決まりとぶつかる
- **譜面の見本は、音つきの動画・普通の速さ・字幕つきで見せる**(2026-12-10 r1210-100 社長「そんな画像見せられても全くわかんないよね」)。
  GIF・止め絵だけで見せない。MASTER は曲の頭から終わりまでの通しを1本、HELL は山場を含む30秒ほどを1本。縦持ち・幅360ほどの mp4。
  撮るのは `node tools/mode/rhythm-chart-sample-video.js --notes <譜面.json> --song <曲> --marker <曲>-v3-master --diff MASTER --clips 0-<曲の秒> --fps 15 --w 360 --h 780`
  **HELL は `--notes`・`--marker` を付けず** `--song <曲> --diff HELL --clips <山場>` で、いまの譜面をそのまま撮る(差し替えでは空中の高さが落ちる)。
  MISS(「途中で切れた」)が出たら見せずに、譜面か道具のどちらが悪いかを調べて直してから撮る(譜面の側の間違いが見つかったことがある)。
  字幕は場面(ボスの登場・止まって動く×3 など)の秒の間だけ出す。ASS ファイルを書き、`ffmpeg -i <動画> -vf subtitles=<字幕.ass> -c:a copy <出力>` で焼く(日本語の字体は WenQuanYi Zen Hei)。
  できた動画は `docs/progress/<作業の場所>/` にコミットして窓口へ送る
- **遊ぶ長さは5分まで**(`rhythm-song-length-check.js` の `MAX_PLAY_MS`)。超える曲は一覧の `playEndMs` で小節の区切りに終える(デュラハンの形)。
  最後まで遊べるのは社長が例外にした曲だけ(同じ検査の `LONG_PLAY_ALLOWED`: altar_world_tree・walkure・kiss_mystery・reason。reason は 2026-12-02 社長「最後まで遊べる例外」)。超えたら難易度と一緒に聞く
- **新曲は手の流れを狙う配置を使う**(2026-10-21 社長「新しい譜面から流れを狙う」)。曲の一覧に `flowPlacement:true` を書いてから譜面を作る
  (なで・階段・往復・左右交互を狙い、同じ側の大きな跳びを減らす)。既存の曲には書かない(書くと作り直したときに譜面が変わる)。
  本文は `docs/rules/CHART_ENGINE.md`「手の流れを狙う配置」
- **新曲は CHAIN SLIDE を聞かせ所に置く**(2026-12-10・Rev.47・社長「チェインスライド作ってから譜面生成ツールは一緒にアプデしたの？」)。
  曲の一覧に `chainSlide:true` と `chainShapes:true`(くの字・ジグザグなどの形・Rev.48)を書いてから譜面を作る(手順は「6-1. CHAIN SLIDE」)。既存の曲には書かない(書くと作り直したときに譜面が変わる)
- **今後の新曲は基本 HELL あり**(2026-10-18 社長「今後の新曲は基本ヘルありで」)。地上の5難易度と一緒に HELL も作って公開する。
  手順は「6-2. HELL」。依頼で「HELL なし」と言われたときだけ外す。HELL の Lv. も難易度を聞くときに一緒に並べる
- **モンスターノーツは、どの難易度にも4個ちょうど**(TAP の枠1〜4を1個ずつ。2026-10-11 社長「どの曲も基本4個入るルールだよ」)。
  生成器は必ず4個置く。手で書いた・写した譜面は `t(時刻,サブレーン,幅,枠)` の4つ目で付ける(ノーツの数・時刻は変えない)。
  `node tools/mode/rhythm-monster-four-check.js` が公開曲の全難易度を見張る(例外の表は持たない。4個でない譜面は直す)
  (`challengeFactor` は5難易度まとめて効き、上げすぎるとレベルがむしろ下がる)


---

## 0. 受け取るもの

| もの | 形 |
| --- | --- |
| 音源 | mp4 / m4a / mp3 のどれか1つ |
| ジャケット | 画像1枚 |
| 歌詞カード(届いたときだけ) | 画像(裏ジャケット等)。§3 の終わりのとおり登録する |

「短く切って」と頼まれた長い曲・写真から作るジャケットは、先に [`song-short-cut`](../song-short-cut/SKILL.md) スキルで仕上げる。

**曲名は音源のファイル名から取る。** UTF-8を16進で綴った形で届くことがある
（`E7A681E696AD…` → `禁断のレジスタンス`）。

> 💡 ファイル名が `________.mp3` のようにアンダースコアだけのときは、
> **その数が日本語の文字数**。ジャケットに書かれている文字と数を照合すれば分かる
> （8つ → 「もう一つの世界へ」が8文字で一致した）。

`songId` は**アンダースコアだけ**を使う。**ハイフンを入れてはいけない**
（全国ランキングが `Rhythm-<songId>-<難易度>` を `-` で3つに割って戻すので、
ハイフンがあると割れ方が変わって**その曲のランキングだけが黙って空になる**）。

---

## 1. 下ごしらえ（最初に1回だけ）

```bash
# tools の依存。これが無いと reencode が「Playwright がありません」で止まる
cd tools && npm install && cd ..

# mp4 / m4a から音を出すのに要る。リポジトリの依存には足さない
mkdir -p "$SCRATCH/ffwork" && cd "$SCRATCH/ffwork" && npm init -y && npm install ffmpeg-static
FF="$SCRATCH/ffwork/node_modules/ffmpeg-static/ffmpeg"
```

`$SCRATCH` はセッションのスクラッチ用ディレクトリ。

> ⚠️ **Playwright の Chromium は AAC も Opus も読めない。** `rhythm-audio-reencode.js` へ
> mp4 / m4a を直接渡すと `EncodingError: Unable to decode audio data` で止まる。
> ffmpeg で WAV にしてから渡す。mp3 は Chromium が読めるのでそのまま渡せる。
> 解析は読み込みの経路で結果が変わるので、既定の Chromium のまま使う(2026-10-01 社長。`MHB_AUDIO_DECODE` で変えない)。

---

## 2-0. 届いた音源がその曲かを確かめる（聞き比べ）

曲名・ジャケットと音源が合っているかは、こちらでは聞いて確かめられない。**別の曲の音源のまま公開し、取り下げて作り直したことがある**
（2026-10-21 BLACK SHOUT #3253 → #3255）。2 で手を入れる前に、届いた音源をそのまま次の道具に通す。

```bash
# 数字(長さ・鳴り始め・鳴り終わり・大きさ)と、聞き比べ用の短い mp3 を3本作る(音源そのものは書き換えない)
node tools/mode/rhythm-audio-listen.js --in <届いた音源> --out "$SCRATCH/listen"

# 参考の動画・音源(プレイ動画・公式の動画・社長が前に送った同じ曲など)が手元にあるときは、機械でも突き合わせる
node tools/mode/rhythm-audio-listen.js --in <届いた音源> --out "$SCRATCH/listen" --ref <参考の動画か音源>
```

| 出るもの | 見ること |
| --- | --- |
| 長さ・鳴り始め・鳴り終わり | 曲の長さとして不自然でないか(short ver. の依頼なのに5分ある・頭に長い無音がある、など) |
| `listen-1-head.mp3`(冒頭15秒)・`listen-2-peak.mp3`(いちばん大きい15秒)・`listen-3-tail.mp3`(終わり10秒) | 7 の報告で社長へ送る(下) |
| `--ref` の「同じ曲」 | 参考の4か所(各20秒)が音源のどこに当たるか。4か所のずれが0.1秒の内にそろい、一致が0.5以上なら同じ曲 |

- **「同じ曲」と出たら**: 進めてよい。7 の報告に「参考と突き合わせて同じ曲」と1行書く
- **「同じ曲とは言えない」「ずれはそろうが一致が低い」と出たら**: 譜面を作る前に止まる。3本の mp3 を送り、選択式で聞く(下)
- **参考が無いとき**: 機械では確かめられないので、7 の報告で必ず社長に聞く

社長への聞き方(7 の報告と一緒に。参考が無いとき・合わなかったとき):

1. `SendUserFile` で3本の mp3 を送る(アプリの中ですぐ聞ける。冒頭だけだとイントロが似た別の曲を見落とすので、いちばん大きい所も送る)
2. 数字(長さ・鳴り始め)を1行で添える
3. `AskUserQuestion` で「この音源は〈曲名〉で合っていますか」を聞く。選択肢は「合っている」「違う曲(音源を送り直す)」「版が違う(full / short など)」

> 💡 道具の実測(2026-10-26): 同じ音源の切り抜きは一致 0.996〜0.998、同じ曲の full と short は 0.98 前後。
> 別の曲は4か所のずれが100秒以上ばらけた(1か所だけなら一致 0.74 も出るので、1か所では決めない)。

---

## 2. 音源（元の音質のまま -14 LUFS へそろえる）

> **2026-11-15 社長(r1115-143)「ゲーム内ダウンロードがあるから画質・音質を変に下げない」**: 受け取った音源は**元のサンプルレート・ビットレート相当のまま**入れる
> (44.1kHz / 128kbps へ落とさない)。そろえるのは **-14 LUFS の音量とタグ・埋め込み絵の除去だけ**。

**最初に、受け取った元の音源を `tools/art-sources/song-audio/<songId>/` へそのまま置く**(配信しない場所。2026-11-02 社長。あとで音質を上げ直すときに要る)。

```bash
RATE=<元のサンプルレート。ffmpeg -i で見る。48000 など>  KBPS=<元のビットレート相当。mp3 192 / 256 / 320 など>

# ① 映像とタグを落として素のWAVへ(元のサンプルレートのまま。mp3も同じ手順でよい)
$FF -v error -i src.mp3 -map_metadata -1 -vn -ac 2 -ar $RATE -c:a pcm_s16le full.wav

# ② mp3へ（リポジトリのツールで。元の音質のまま）
node tools/mode/rhythm-audio-reencode.js --in full.wav \
  --out monster-hero/audio/bgm-<slug>.mp3 --kbps $KBPS --rate $RATE

# ③ いまの大きさを測る
$FF -hide_banner -nostats -i monster-hero/audio/bgm-<slug>.mp3 \
  -af loudnorm=I=-14:TP=-1:print_format=json -f null - 2>&1 | grep -E 'input_i|input_tp'

# ④ 倍率を出して、もう一度エンコードし直す（②をやり直す。mp3を二重に通さない）
#    dB = min(-14 - いまのLUFS, -1 - いまの真のピーク)   倍率 = 10^(dB/20)
node tools/mode/rhythm-audio-reencode.js --in full.wav \
  --out monster-hero/audio/bgm-<slug>.mp3 --kbps $KBPS --rate $RATE --gain <倍率>
```

**エンコーダの頭の遅れは、サンプルレートで変わる**(44.1kHz で約25.0ms・48kHz で約23.0ms)。譜面の時刻は新しい曲ならこの mp3 で解析するので
そのままでよいが、**すでにある mp3 を作り直すときは、前の版と波形を突き合わせて 0.1ms 以内**にそろえる:
前の版・新しい版を `ffmpeg -ac 1 -ar <同じ値> -f f32le` で生に落として相互相関(numpy)でずれを測り、
WAV の頭へ `-af "adelay=<ずれのサンプル数>S|<同>S"` で無音を足して作り直す(Sparkling Pink Overture は 98 サンプルで 0.005ms まで合った)。
そのあと `rhythm-released-audio-lock-check.js --update --reason` で控えを更新する。

**圧縮はしない**（音の表情が変わる）。上限に当たったらそこで止める。

実例: -14.99 LUFS / -1.76 dBTP の曲は、目標まで上げるとピークが超えるので
**+0.76dB で止めて -14.22 LUFS / -0.98 dBTP**。これで正しい。

`BGM_TRACKS` の `gain` では直せない（実装が 0〜1.25倍にクランプするので +1.9dB まで）。

---

## 3. ジャケット（元の大きさのまま JPEG へ）

```bash
node -e "require('./tools/node_modules/sharp')('<元絵>')
  .jpeg({quality:95,mozjpeg:true})
  .toFile('monster-hero/images/song-art/<slug>.jpg').then(r=>console.log(r.width,r.height,r.size))"
```

**縮めない**(2026-11-15 社長 r1115-143)。元が PNG なら JPEG(quality 95)へ変えるだけ。正方形でない元絵だけ、`fit:'cover'` で正方形に切る。
`?v=` は手で書かない（`tools/build.js` が中身のハッシュから付ける）。`node tools/image-asset-check.js` を通す。

> ⚠️ 正方形でない元絵を切るときは、人物の顔やタイトル文字が切れていないか、書き出した絵を目で見て確かめる
> （実際に1曲めで切れて、あとから差し替えになった）。

**歌詞カード(裏ジャケット)が届いたら、同じ時に登録する**(2026-12-07「ネジは1本」で抜けた・r1207-007)。
大きさはそのまま JPEG にして `monster-hero/images/song-lyrics/<songId>-1.jpg` に置き(切る・縮める・塗るは禁止)、
曲ファイルに `"lyricCards":["images/song-lyrics/<songId>-1.jpg"]` を足す
(`?v=` は `tools/build.js` が書き直す)。`node tools/mode/rhythm-lyric-cards-check.js` を通す。

**歌詞の時刻(演奏・鑑賞で出る歌詞)も同じ時に作る**(2027-01-01「YOU SHALL RISE」で抜けた・r1226-838)。カードの字のとおり `tools/mode/lyrics/<songId>.txt` へ1行ずつ写し、
声だけに分けた音(demucs)へ `tools/mode/lyrics/rhythm-lyrics-fa.py` で合わせて `aligned/<bgmTrackId>.json` に置き、`node tools/mode/lyrics/rhythm-lyrics-export.js` で書き出す。
short ver. も別に作る。`node tools/mode/rhythm-lyrics-data-check.js` が抜けを止める(ヘルプの曲の並びは自動で増える)。

---

## 4. 名前は5か所で綴りが違う

| どこ | 形 | 例 |
| --- | --- | --- |
| songId（`RHYTHM_SONG_ENTRIES` / `RHYTHM_DEMO_SONG_IDS` / レベル表） | `_` 区切り | `freedom_dive` |
| 音源の一覧のid（`rhythm-song-registry.json` / `RELEASED_TRACKS`） | 同じ | `freedom_dive` |
| BGMのtrack id（`BGM_TRACKS` / `bgmTrackId`） | `melo_` を付ける | `melo_freedom_dive` |
| 譜面のマーカー（`RELEASED_MARKERS` / `// <…-notes>`） | `-` 区切り＋`-v3` | `freedom-dive-v3` |
| ファイル名 | `-` 区切り | `bgm-freedom-dive.mp3` / `freedom-dive.jpg` |

新曲は `tools/mode/rhythm-runtime-notes.js` の `RELEASED_MARKERS` と `RELEASED_TRACKS` へ1行ずつ足す(忘れると、盛り上がる区間が書かれず、§6 の `collect` が「曲の一覧情報が不正です」で止まる)。音源IDが曲IDと異なる場合は `trackId` に書く。
曲ファイルの `beats` が `RHYTHM_SONG_BEATS` に入る（道の演出の拍の線が使う）。
値は解析ファイルの `timing` の `[beatMs, beatZeroMs, beatsPerBar]`。`node tools/mode/rhythm-song-beats-check.js` が抜けと写し間違いを見つける。
§6 で入れ物を作ってから `node tools/mode/rhythm-song-climax.js --write` を打つ（盛り上がる区間の表 `RHYTHM_SONG_CLIMAX`。オプション「盛り上がりの光」が使う）。
抜けると `node tools/mode/rhythm-climax-fx-check.js` が落ちる。

---

## 5. 解析（テンポは必ず候補を比べる）

```bash
# 音源の一覧へ1件足してから
node tools/mode/rhythm-audio-analyze-v3.js --track <track_id> --write
```

初めて解析すると、一覧のその曲へ `"chartRevision": <最新>`（譜面の作り方のリビジョン。2026-10-05 時点で 28。遊んだ記録から学んだ調整値が書き足されると、それより大きい番号になる。`docs/spec/RHYTHM_PLAY_LOG.md`）が自動で入る。
Rev.9 からは、パイプライン（`--write`）が生成の前に音の層の解析 `authoring/<曲>-v3-layers.json` を作る（主役の追跡の材料。**コミットに含める**）。
生成のときに `主役の追跡: ドラム◯小節・歌や主旋律◯小節…` と出ていれば効いている（`効かない` と出たら層の解析を作り直す）。
Rev.12 からは、パイプラインが生成の直後に区間の差し替え（`rhythm-chart-v3-splice.js --apply`）を通す。難易度ごとに `差し替えた` / `差し替えない（理由）` と出る。
**消さない**。新しい曲だけが最新の作り方で作られる（既存曲は書いてあるリビジョンのまま）。
中身の一覧は `tools/mode/rhythm-chart-v3-revision.js` の冒頭。Rev.8 は横フリックの向きを払う指の動きで決め、
写しの小節の FLICK も元の小節に揃える（`docs/spec/RHYTHM_CHART_ENGINE_ROADMAP.md` の段1）。
生成のときに `譜面の作り方: MHB CHART ENGINE Rev.8（フレーズの写しあり）…` のように出ていれば効いている
（譜面生成ツールの名前が **MHB CHART ENGINE**、作り方の世代が **Rev.**。2026-09-26 に「版」から呼び名を改めた）。

> 入るリビジョンは `rhythm-chart-v3-revision.js` の `CHART_REVISION_LATEST`(最新リビジョン)。**Rev.5からは6レーン**の譜面になる
> (2026-09-26。道が6レーン・サブレーン12本になった)。パイプラインの `--release` が、譜面を束ねる
> `mhChart(レベル,ノーツ,長さ,6)` の4つ目も書くので、手で `,6` を足さなくてよい。
> 空のマーカーを足すときの `mhChart(…)` は3つのままでよい(書き出しのときに直る)。

`meter-doubt`（3拍子と判定したが、強い打点が4拍子の位置に多い）が出たら、**示された代わりの候補（4/3倍の BPM・4拍子）を最初に試す**
（2026-09-26。人が直した crossing_field・freedom_dive は、どちらもこの代わりの候補が正解だった。`node tools/mode/rhythm-audio-meter-opinion.js` で全曲を見られる）。
2026-09-29 からは、止める警告の強さ(1.8以上)なら**解析が自動でその候補に直す**（`meter-corrected` の注意が出る・`timing.source` は `auto-corrected`）。
直った値のまま進めてよいが、聞いてずれていれば `--no-auto-meter` か `--bpm` で決め直す。やや疑わしい(1.5〜1.8)ときは今までどおり `meter-doubt` の注意だけ。
`meter-rare`（5拍子・7拍子と判定した）が出たら、まず4拍子（`--beats-per-bar 4`）を試す（only my railgun は5拍子と読んでいた）。
テンポが途中で揺れる曲は、Rev.21 から生成器が自動で合わせる（なめらかに揺れ、半分の区間で確かめられたときだけ。`node tools/mode/rhythm-chart-tempo-warp.js` で見られる）。
`tempo-ambiguous`（ほかの候補と拮抗）が出たら、**必ず候補を比べる**。
(2026-12-03 にテンポの自動判定を強化した。曲の一覧104曲での当たりは 71%→77%。それでも外れるので比べるのは変わらない。
判定を直したときは `node tools/mode/rhythm-tempo-truth-report.js` で当たりが下がっていないかを数字で見る)
このスキルで足した3曲は**全部これが出た**。

```bash
for BPM in <自動の値> <その半分> <その3/4>; do
  node tools/mode/rhythm-audio-analyze-v3.js --track <track_id> --bpm $BPM 2>&1 | grep -E "テンポ|格子"
done
```

**「格子への集まり」がいちばん高い速さを選ぶ**(強い打点が8分の格子±15ms に集まる割合が、でたらめの何倍か。合っていれば2倍以上・1倍台なら速さか拍の頭が違う)。
半分・倍は同じ格子の仲間なので、どちらでも高く出る。

> ⚠️ **±43ms の「乗り」で選ばない**(2026-12-26・台帳 r1226-105)。16分の間隔が短いほど高く出て、174 BPM より速ければ**どんな音でも100%**になる。
> 前はこれで決めていて、速い方の間違いを選んでいた(公開中の119曲のうち33曲が音とずれていた。departure は 176 を 156.25、Stay With Me は 128 を 170 で登録)。
> 調べ: [`docs/progress/beat/chart-timing-survey-2026-12-26/README.md`](../../../docs/progress/beat/chart-timing-survey-2026-12-26/README.md)

譜面を作って `RELEASED_TRACKS` に入れたら `node tools/mode/rhythm-song-tempo-check.js --song <songId>` を必ず見る(`--area newsong` にも入っている)。
赤なら、控えに足さずに速さ・拍の頭を直して譜面を作り直す。速さが途中で動く曲は次の「テンポが少しずつ変わる曲」へ。
`--beats-per-bar 4` と `--beat-zero <ms>` も指定できる。

倍テンポを疑うときは「拍に音が乗る率」を**偶数拍と奇数拍に分けて**見るのが早い。

### テンポが少しずつ変わる曲（2026-10-05・Rev.28）

20秒ごとの局所テンポが一方向へ動き続ける曲（Emerald Rush は 150.0 → 153.0 BPM）は、1つのテンポの格子から拍が最大で1拍近くずれる。
なめらかな揺れ（Rev.21/23）は幅の上限があるので効かない（「途中で段差のように跳ぶ」と出る）。

1. 基準のテンポ（自動の値）と拍の頭のまま、5秒ごとに拍の位置のずれを測り、前の窓からつないでいく（±80ms の範囲で探す）
2. 前後と3点でならし、音源の一覧へ `"warpPoints":[[時刻ms,ずれms],…]` を書く。ゲームの拍の表 `RHYTHM_SONG_BEATS` の5つ目にも同じ点を書く（4つ目のつなぎ目が無ければ `[]`）
3. 解析の打点が ±15ms・±30ms の格子に乗る割合が上がることを確かめる（Emerald Rush は 33% → 51%・64% → 81%）
4. `node tools/mode/rhythm-chart-rev28-check.js` が、2つの点の一致と、ノーツが「格子＋曲線のずれ」に乗ることを見る
5. **`warpPoints` を書く新曲には `"alignFaces":true` も書く**(2026-12-28 Kanon)。書かないと、場面の顔・句の動きが曲線を引く前の格子で打点を見て、音の無い所へノーツを足す
6. 区切りごとに大きく「ため」る曲(Kanon は 169 → 143 BPM)は、拍と小節の頭(和音の変わり目)を一緒に追って、小節ごとに点を書く。測り方は [`kanon-2026-12-28`](../../../docs/progress/beat/kanon-2026-12-28/README.md)

### すでにある曲の short ver. ・切り貼りした版（2026-10-03・Rev.26）

元の曲の録音を途中で切ってつないだ版は、**つなぎ目から先の拍が、前の格子から一定の量だけずれる**。
1つのテンポのままだと、後ろ半分のノーツが音より最大で16分の半分ほど早い・遅いになる。

1. 元の曲の音源と5秒ごとに相関で突き合わせ、ショートのどこが元のどこかを出す（前半は頭を切った34.5msぶん遅れて並ぶ）
2. テンポと拍の頭は**元の曲の登録値を引き継ぐ**（拍の頭は前半のずれを足す。例 440 → 474）
3. つなぎ目の時刻を0.5秒刻みの相関で探し、ずれを「小節の頭がそろう量」で出す（飛ばした長さを小節の長さで割った余りを負にしたもの）
4. 音源の一覧へ `"splices":[{"atMs":<つなぎ目>,"shiftMs":<ずれ>}]` を書き、ゲームの拍の表 `RHYTHM_SONG_BEATS` の4つ目にも `[[atMs,shiftMs]]` を書く
5. `node tools/mode/rhythm-chart-rev26-check.js` が、2つの値の一致と、つなぎ目の前後でノーツがそれぞれの格子に乗ることを見る

ジャケットは元の曲のものを使い回す（`artwork` に同じ絵）。`displayName` は元の曲と同じにして、`subtitle` に「～◯◯～ short ver.」と書く。

**既存の曲の別の版（short ver.・remix・-Another- など）を足したら、曲ファイルに `"version":{"original":"元の曲ID","label":"short ver."}` を書く**。
`RHYTHM_SONG_VERSION_GROUPS` のその組の末尾に入る（2026-10-03）。
曲えらびでは版がまとめて1行になり、難易度ボタンの上で切り替わる。組に入れ忘れると別の行に並び、`node tools/mode/rhythm-song-version-check.js`
（表示名が同じ公開曲が同じ組に入っているか）が落ちる。`RHYTHM_DEMO_SONG_IDS` にはビルドが末尾へ足す（公開の範囲・ランキング送信はこちら）。

### 全編から short ver. を切り出す(2026-10-18・ROSE)

「全編と short の両方を」と頼まれ、short の音源が届いていないときは自分で切る。決まりは「頭からサビの終わりまで」
(`docs/spec/RHYTHM_ROADMAP.md`。SIX ÉTERNEL・Stay With Me・綺季一閃 と同じ)。

1. 全編を先に解析し(`--write`)、解析ファイルの `structure.sections` を見る
2. **いちばん盛り上がる(`intensity` が最大の)サビのブロックの終わり**で切る。次の区切りの頭1小節でフェードアウトする
   (ROSE: 86.6〜113.5秒のサビ・強さ0.85 → `--from 0 --to 115.396 --fade-out 1.92`。長さ 1分55秒)
3. 無音を足した全編の WAV から `rhythm-audio-reencode.js --from 0 --to … --fade-out …` で作り、音量は short だけで測ってそろえる
4. 同じ録音の頭から切るので、テンポと拍の頭は全編と同じ値で解析する(`--bpm` `--beat-zero` を全編と同じに。`splices` は要らない)
5. songId は `<全編>_short`、`displayName` は全編と同じ・`subtitle:'short ver.'`、ジャケットは全編と同じ絵。`RHYTHM_SONG_VERSION_GROUPS` に
   `[['<全編>','原曲'],['<全編>_short','short ver.']]` の組を1行足す(先頭が行を押したときの版)

---

## 6. 入れ物を作って譜面を流し込む

[曲ファイルの作り方](../../../tools/mode/song-files/README.md) に沿って曲情報を一時ファイルに用意する。
曲情報・音源・拍・5難易度と HELL の入れ物・曲順は `monster-hero/rhythm-charts/<songId>.js` の1ファイルで管理する。
`data/rhythm-mode.js` は従来の譜面作成ツールと検査用の全曲版。書き出したら、ビルドの前に必ず対象曲に戻す。

```bash
node tools/mode/song-files/author.js new <songId> <曲情報のJSON>
node tools/mode/rhythm-chart-v3-pipeline.js --track <track_id> --release
node tools/mode/rhythm-song-climax.js --write
node tools/mode/rhythm-chart-level.js --write
node tools/mode/song-files/author.js collect <songId>
node tools/build.js
```

### 6-0. 新しい作り方で譜面を作る(新曲は基本これ・2026-12-22 社長「この方向で仕上げる」)

場面(Aメロ・盛り上がる前・サビなど)と曲調に合わせて譜面の顔を変える作り方。上の `rhythm-chart-v3-pipeline.js --release` の行だけを、次に置きかえる。ほかの行は同じ。

```bash
bash tools/programs/install.sh stems                            # その環境で1回だけ(約1.3GB。リポジトリの外に入る)
# 曲の一覧(rhythm-song-registry.json)のその曲に "stemsV4": true と、いつもの "chainSlide": true, "chainShapes": true, "flowPlacement": true を書く
node tools/mode/chart-make-v2.js --track <track_id> --work <作業フォルダ> --install
node tools/mode/rhythm-chart-v3-pipeline.js --track <track_id> --release --from-authoring
```

- 先に §5 の解析を済ませる(テンポは今までどおり候補を比べる)。解析は作業フォルダの `plain/` に控えが残る
- 出てきた**場面の並びと曲調を、曲を聴いて確かめる**。「自信なし」の所は特に。曲調が違えば `--style rock|electro|ballad|folk|cute|pop` を付けて `--from merge` でやり直す
- 場面が違うときは、曲の一覧に `"scenesByHand":[[始まりms,"verse"],…]`(名前は `rhythm-chart-scenes.js` の `SCENES`)を書いて `--from merge`。歌詞が届いていれば、歌の時刻(`tools/mode/lyrics/`)から決める
- HELL は今までどおり 6-2(`rhythm-hell-mix.js`)。書き足した解析を読むので、同じ場面の顔が付く
- 直しの言い方とつまみの表は [`docs/progress/beat/chart-gen-v2-20261222/README.md`](../../../docs/progress/beat/chart-gen-v2-20261222/README.md)。難易度は今までどおり §7 で社長に聞く
- 楽器を分ける道具が入らない環境では、今までの作り方(`--release`)で作ってよい。その場合は `stemsV4` を書かない
- 分けた音・学習済みの重みは、コミットしない・外へ送らない

全曲版にほかの曲の変更が混じったときは `collect` が止まる。正本の差分を先に調べ、既存曲の中身は変えない。

**通したら必ず点検する**(2026-11-11・MHB CHART ENGINE Rev.37):

```bash
node tools/mode/rhythm-chart-review.js --track <track_id> --picture docs/progress/<作業の場所>/review   # 表・気になる所・ここを見て・止め絵
```

- パイプラインは 生成 → 区間の差し替え → 自動修正 → **手の仕上げ**(横持ちの親指で押せない所・押さえている帯の中を位置だけで直す)の順に通る。
  モンスターノーツ4個・帯の中0は道具が直すので、手で直さない(残ったら「気になる所」の先頭に出る)
  押さえ中の交差・押せない(縦持ちも)・MASTER のタップ9割超えも、手の仕上げの最後の手段(Rev.44)がずらす・抜く・フリックへ替えるので手で抜かない。何をしたかは仕上げの表示と `handFinish.lastResort`
- 「気になる所」の先頭に出るもの(押せない・帯の中・太さの飛び・モンスター4個でない・難易度の差が無い)は直してから進む。
  「※」(公開中の同じ難易度の帯の外)は、依頼の狙いどおりなら理由を添えてそのまま進めてよい
- **EXPERT・MASTER の交差・真ん中越えは、手の仕上げが既定で減らす。いちばん盛り上がる区切りの交差は見せ場として残す**(2026-11-11 社長の決定)。
  それでも多い(`交差/100`・`届きにくい/100` に※)ときは、難易度を聞くときに「`handFinish:'smooth'` にすると 交差 ◯→◯」の数字も並べる
  (`node tools/mode/rhythm-chart-flow-fix.js --track <track_id> --mode smooth` は書かずに数字だけ出す)。依頼に「交差はありでいい」「普通に作って」とあれば、
  曲の一覧へ `handFinish:'must'` を書いて作り直す。本文と「社長の言い方 → 道具・つまみ」の表は `docs/rules/CHART_ENGINE.md`「作った譜面の点検と仕上げ」

> Lv. は**新しい測り方(v3)**で測る(2026-10-20 の v2 = 地上と空中の入り乱れを重く・押さえている手の側に来るノーツも重く、に
> 2026-10-21 の「重なって見える近いレーンへ短い間に高さの違うノーツ(見分けにくい所)」をいちばん重く、を足したもの)。
> 新曲の songId を `rhythm-chart-level.js` の `LEVEL_V1_SONGS` へ**足さない**(足すと前の測り方になる)。決まりの本文は `docs/rules/CHART_ENGINE.md`「Lv. の新しい測り方」

> ⚠️ `RHYTHM_SONGS[].bgmTrackId` を書き忘れる・綴りを違えると「曲えらびには並ぶのに無音で始まる」。
> `node tools/mode/rhythm-bgm-track-id-check.js` が `BGM_TRACKS` との突き合わせと音源ファイルの有無を見張る(2026-12-03 から。`--area mode` にも入る)。

### 6-1. CHAIN SLIDE(新曲は基本あり・2026-12-10・Rev.47)

CHAIN SLIDE の決めごと(台帳 r1209-017 とその追記)どおりの帯を、**譜面を作る段で**曲の聞かせ所に置く。
できた譜面の短いなぞる帯を置き換える古い道具(`rhythm-chain-slide-add.js`)は、公開中の曲へ社長の指示で足すときだけ使う。

1. 曲の一覧(`tools/mode/authoring/rhythm-song-registry.json`)のその曲に `"chainSlide":true` を書く
   (難易度をしぼるときは `["EXPERT","MASTER","HELL"]` のように並べる)。そのあと上の `rhythm-chart-v3-pipeline.js --release` と 6-2 の HELL を回せば入る
2. どこに置くかは書く前に見られる: `node tools/mode/rhythm-chart-chain-slide.js --track <track_id>`(譜面の無い所へ置いたときの見込み。
   生成の表示の `CHAIN SLIDE: ◯本(◯秒 chorus_head …)` が本当の置き場所)
3. 置く所: サビの頭(chorus_head)・16分で詰まった言葉の並び(word_run・節が1つ1つに乗る)・盛り上がりの強い一発(climax)。
   形: 地上・0.3〜0.5秒・普通のスライドより急(CHAIN SLIDE の上限の9割まで)・3本に1本は少し曲げる。帯の中の音は節が受け持つ
4. 量: EASY・NORMAL は0本・HARD は1本まで(いちばん盛り上がるサビの頭だけ)・EXPERT 1.2本/分(5本まで)・MASTER 2本/分(8本まで)・HELL 2.5本/分(10本まで)。
   参考の型(`refShapes`)の CHAIN SLIDE も同じ上限に数える
5. 節(白い板)の時刻はゲームと同じ置き方で書き出しのときに付く(`rhythm-chain-slide-nodes.js`)。HELL では空へ上げない(地上のまま)。
   手で `nodeMs` を書かない
6. 検査: `node tools/mode/rhythm-chart-chain-slide-check.js`(道具の決まり)と `node tools/mode/rhythm-node-band-check.js`(公開する譜面の CHAIN SLIDE が
   地上・0.25〜1秒・上限まで・節が16分の置き方)。どちらも `--area newsong` に入っている
7. 難易度を聞くとき(7.)に、難易度ごとの CHAIN SLIDE の本数も並べる。更新履歴には「CHAIN SLIDE が入った」ことを曲の告知に含めてよい(道具の話は書かない)
8. **CHAIN SLIDE の形(くの字・ジグザグなど・新曲は基本あり・Rev.48・台帳 r1210-071)**: 曲の一覧に `"chainSlide":true` と一緒に `"chainShapes":true` を書く。書くと、1本の帯の中で向きが急に変わる形
   (浅い/深いくの字・行って戻る・階段・ジグザグ・広がる/狭まるジグザグ・S字・鏡・端を押さえながら・折れ目でタップ)を聞かせ所ごとに組み合わせて置く。
   折れる位置はその曲の音の並びに合わせ、同じ形が続かないよう散らす。HARD は1本の斜めだけ・形は EXPERT から(ジグザグ・S字・鏡などは MASTER から)。
   形をしぼるときは `["kink_shallow","zigzag"]` のように並べる。見込み: `node tools/mode/rhythm-chart-chain-shapes.js --track <track_id>`・形の一覧: 引数なしで打つ。
   社長が12の形の見本(`docs/progress/chain-slide-shapes-2026-12-10/`)を見て「全部使う」。既存の曲には書かない(書くと作り直したときに譜面が変わる)。
   難易度を聞くとき(7.)は、本数に加えて入った形も並べる(生成の表示の `CHAIN SLIDE: ◯本(◯秒 word_run zigzag …)`)

### 6-2. HELL(新曲は基本あり・2026-10-18)

本文は `docs/rules/CHART_ENGINE.md`(曲の解析から一から作る・交差は上下に分ける・押さえている帯の中に置かない・
引き出し R1〜R5 は曲に合うときだけ)。手本は Against My Own Shadow と ROSE。

1. §6 の曲情報の `levels` に `"HELL":1` を含めて入れ物を作る。
2. `RHYTHM_HELL_CHARTS` と `RHYTHM_PROTO_SONGS` の `<songId>_hell_debug` は自動で付く。
3. `rhythm-hell-mix.js` の `SONGS` へ、直前の新曲の行にならって1行足す(無いと `--write` が断る。`zero`・`beat` は曲ファイルの `beats` と同じ値)。標準は
   `source:'audio'`・`crosses:'auto'`・`crossUpper:'mover'`・`crossDepth:-1`・**`precision:true`**（2026-11-11）。
   比べる `variant` や曲に固有の設定は曲ファイルの `hell` に書く。`drawers` は書かない。
4. `variant` を 0〜3 で比べ、**モンスター4個・水平クロス0・帯の中0**を満たすうち、横持ちの「交差」「届きにくい」が少ないものを選ぶ
   (ROSE は激しさ中間で、全編 1・short 3)。**歯ごたえ(`chartIntensity`・`challengeFactor`)を変えたら比べ直す**(同じ variant でもモンスターが4個から2個に減った)。`node tools/mode/rhythm-hell-mix.js --song <曲> --write` で書く(Lv. も書く)。書いたら `node tools/mode/song-files/author.js collect <曲>` でその曲に戻す

5. **空中・地上は指を離した位置へ**(2026-10-21 社長「見分けづらいってのが相当難易度高い」): `rhythm-hell-mix.js` が、重なって見える近いレーンへ
   短い間に高さの違うノーツが来る所(見分けにくい所)の空中のタップを、自動で地上へ下ろす。**山場にも残さず0件にする**
   (2026-10-21・公開中の HELL もすべて0件に直した)。`SONGS` に `mixedWindows` は書かない(仕組みは残っているが、使うのは社長が決めたときだけ)。本文は `docs/rules/CHART_ENGINE.md`「HELL の地上と空中の入り乱れ・見分けにくさ」
5-2. **指が同じ位置に来る形は Lv. ごとの許す数まで**(2026-10-22 社長「空中入り交じるとまじで厳しいからなんでもかんでもそういうのいれないで」):
   空中スライドの通り道・押さえている所の真上真下に来るノーツを、`rhythm-hell-mix.js --write` が `rhythm-hell-sameplace-fix.js` で
   横へずらす・地上へ下ろす・抜くで直す(許す数 Lv.45未満0・45〜54は2・55〜64は4・65以上は6。盛り上がる区間のものから残す)。
   `rhythm-chart-hand-rules-check.js` が超えたら止める。曲が `RHYTHM_HELL_CHARTS` に無いと直さないので、手順2を先に済ませる
6. **HELL をもっと重くしてほしいと言われたら**(2026-10-18・Toward the Stars): 曲の一覧に `hellDensity`(例 1.3)を書いて拾う音を増やし、
   `SONGS` の `phrases`(例 `['L','both','R','both']`)で両手とも地上の小節を減らす。どちらも書いた曲の HELL にだけ効く。本文は `docs/rules/CHART_ENGINE.md`「HELL を重くする」。
   上げても山と休みは残す(6-4・検査 ⑨)。MASTER だけ重くするのは `chartIntensityByDifficulty`(例 `{"MASTER":"extreme","HELL":"extreme"}`)。EASY〜EXPERT は変わらない

### 6-2b. SINGULARITY の動き(HELL を作った曲は必ず・2026-12-23)

SINGULARITY は、HELL の譜面を曲ごとに違う激しい視点で遊ぶ難易度。譜面は増やさず、**視点の動きだけ**を作る。
**HELL の譜面が決まったあと**に作る(空中のノーツが無い曲は対象外)。

```bash
node tools/build.js                                                                  # 先に。曲と拍をゲームのデータに入れる
node tools/mode/rhythm-singularity-script.js --track <曲>                            # 型がまだ無いので、曲の読み取りと14の型の一覧を出して止まる(終了コード2)
node tools/mode/rhythm-singularity-script.js --track <曲> --type 主,副 --write       # 型を決めて作る。型の表と動きの両方へ書く
node tools/mode/song-files/build.js && node tools/build.js                           # 表示の Lv. が曲えらびに入る
node tools/mode/rhythm-singularity-check.js                                          # 決まりを守っているか・HELL の譜面と合っているか
```

- **型は担当が決めて、そのまま先へ進む**(社長の返事を待たない)。曲名・歌詞・曲の感じと、一覧の動きの説明・例の曲を見て、
  主と副を1つずつ選び、理由を1行残す。音の数字から自動では決めない(115曲で試して、主の型が案3つに入ったのは43%。
  多い型を3つ並べるだけの40%と変わらなかった)
- **難易度を聞くとき(§7)に「動きの型は ○○+○○ にしました(理由)」と1行添える。** 違うと言われたら、`--type` を変えてもう一度打つだけ
- **HELL の譜面をあとで直したら**(歯ごたえ・`variant`・ノーツの直し)、`--track <曲> --write` をもう一度。忘れると検査が曲名を出して止める
- 表示の Lv. は HELL の Lv. から毎回計算する。手で書かない
- 手で組む見せ場は `tools/mode/singularity/hand/<曲>.json`(ボス曲など)。作り直しても消えずに重なる
- SINGULARITY の公開の印が切のあいだは、更新履歴に SINGULARITY の事を書かない(作る所まではやっておく)

### 6-3. 流れの速さの演出(ボス曲など・2026-12-05 r1205-062 追記2)

社長「急に通り過ぎる」「こんなふざけた譜面つくるな」(前の Thunderbolt・Almagest)、そのあと
「ほかは同じじゃなくてちゃんと音楽にあってと言うか理不尽じゃなかったよ。そういうのを見習ってほしい」。
**手本は公開中の6曲(LAMIA・3y3s・NNRT・Sheriruth・Grievous Lady・Evans)。** 止まる・戻る・一気に来るも使ってよいが、6曲の範囲に入れる。
付けるなら `<NAME>_SCROLL_FX` を `rhythmScrollFxChart(mhChart(…),<NAME>_SCROLL_FX)` で全難易度(HELL も)に同じ物を付ける。

**新しい曲を作るときに見る所(3行)**
1. **止まったら、来るまで待つ**: 一気に来る演出は止まり始めから来終わるまで **2.5拍以上**(6曲 2.6〜7.6拍。前の2曲は半拍止まって半拍で来る 0.9〜2.0拍)。止まるのは音が抜ける所・曲の区切りの前
2. **来る速さは目で追える所まで**: 山は **15倍まで**(ノーツ速度6。6曲 4〜14.6倍 / 前の2曲 16〜25倍)。`rush` の `len` は2拍前後(500〜650ms)が目安
3. **叩くノーツは目で追える速さで**: 演出の最中・直後に叩くノーツは、判定の前0.3秒に **15倍より速く動かさない**(6曲 最大12.9倍 / 前の2曲 23〜25倍)。だんだん変える速さを続けるなら **0.5〜1.6倍**。演出の数では縛らない(追記4 社長「演出が多いのが悪いんじゃなくて演出自体にわるいのがまざってる」)

- 止まる・戻る間に叩くノーツは口が組1(ふつうの速さ)で流す。Grievous Lady のように演出の最中にノーツを置かない(`quiet:true`)のもよい
- 最後のノーツのあとの減速は `to:0.1`(0 にはしない)
- `node tools/mode/rhythm-scroll-fx-check.js` の ⑧ が出来上がった流れの速さを測って止める(書き方は問わない。名前を挙げた例外は無い)。
  良い例と悪い例の数字: `docs/progress/beat/scroll-fx-good-bad-2026-12-05/README.md`

### 6-4. HELL は Sheriruth・Grievous Lady に寄せる(2026-12-05 r1205-062 追記3)

社長「Sheriruth・Grievous Lady この2つは完璧のヘル演出だね。新しくなるにつれていまいちになってってる」。
原因は、自動生成に任せて山と休みが消えた・`hellDensity` を上げて量で重くした・演出の中に悪い物(目で追えない速さで来る物)が混ざった、の3つ
(数字: `docs/progress/beat/hell-model-2026-12-05/README.md`)。新しい HELL は道具で作った後に次を守る。

- **山と休み**: 4秒のノーツ数の最多が平均の **1.6倍以上**、1秒以上の休みが **1分に3回以上**(手本 1.72・2.10倍 / 3.2・7.9回)
- **重さは量でなく山で**: `hellDensity` を1より上げない。重くしたいときは山の区間だけ厚くして、休みは残す
- **演出は1つずつ良い物に**: 数は縛らない(追記4)。どの演出も 6-3 の3つ(止まってから来るまで2.5拍以上・山15倍まで・叩くノーツは目で追える速さ)を守る。叩かせにくい所は `quiet:true` で外すのもよい(Grievous Lady のやり方)
- **見せ場は人が選ぶ**: 曲の聴きどころ2〜3か所を選び、そこにだけ交差・空中スライドの見せ場を置く(`rhythm-hell-mix.js` の `showcase`・`crosses` を時刻で書く。Sheriruth のやり方)。
  `rhythm-chart-review.js` の止め絵で山と休みを目で確かめる
- 検査 `rhythm-scroll-fx-check.js` の ⑨ が、まだ控えに無い HELL(作っている新曲)を止める
- **それでも目標の Lv. に届かないとき(山の音をもう拾い切っている曲)**: `rhythm-hell-mix.js` の `peakSky:[[開始ms,終わりms,'L'|'R'],…]`(山場で片手空中・2026-12-10 r1210-096)。
  人が選んだ山場(曲の12%まで)でだけ、片手を空中・片手を地上にして交互に叩かせる。量は増えず、見分けにくい形は区間の中だけ。区間と手の組み合わせを `--song` で比べてから `--write`。本文は `CHART_ENGINE.md`「HELL を重くする」

---

## 7. ★ここで止まって難易度を聞く

**唯一の聞き返しポイント**（上の「守ること」⑥-3）。依頼に難易度の指定があればそれに従う。
無ければ、次を並べて報告してから止まる。

1. **レベル・ノーツ数・毎秒ノーツ**を難易度ごとに
2. **既存曲の帯の中でどこに来るか**（帯から外れているならその旨）
3. **`challengeFactor` を変えた候補**（実際に生成して数字で示す）
4. **体感の数字**（下記）
5. **音源の確かめ**（2-0 の結果。参考が無いとき・合わなかったときは3本の mp3 を送って選択式で聞く）
6. **SINGULARITY の動きの型**（6-2b。「動きの型は ○○+○○ にしました」と理由を1行。聞くのではなく知らせる）

> ⚠️ **レベルの数字だけでは伝わらない**（実際に「38がめちゃくちゃ難しい感じしなかった」と言われた）。
> Lv. は「指の忙しさ」しか測っていないので、次も一緒に出す。
> **いまは `node tools/mode/rhythm-chart-review.js --track <track_id>` の表(最密4秒・最短ms・交差・届きにくい・休みなし秒・段の差)をそのまま並べる**(2026-11-11)。
> 下の `node -e` は、表を出せないとき(マーカーの中身だけを見たいとき)の予備。
>
> **狙いを言われたら(「MASTER 600ノーツ前後」「Lv.44 あたり」)、つまみを手で回さない**:
> `node tools/mode/rhythm-chart-tune.js --track <track_id> --target MASTER:notes=600`(約3分・書かない)が近い順に候補を出す。
> 選んだ設定を曲の一覧へ書いてからパイプラインを通し直す。`masterDensity`(MASTER だけ拾う音を増やす)・`sustainScale`(長押しを減らしてタップへ戻す)もここが試す。

```bash
node -e "
const fs=require('fs');const s=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const m=s.match(/<<マーカー>>-master-notes>([\s\S]*?)<\/<<マーカー>>-master-notes>/);
const t=[...m[1].matchAll(/[thfs]\((\d+),/g)].map(x=>+x[1]).sort((a,b)=>a-b);
let best=0;for(let i=0;i<t.length;i++){let j=i;while(j<t.length&&t[j]-t[i]<=4000)j++;if(j-i>best)best=j-i;}
const g=[];for(let i=1;i<t.length;i++){const d=t[i]-t[i-1];if(d>0)g.push(d);}g.sort((a,b)=>a-b);
console.log('最密4秒',best+'打  最短',g[0]+'ms');"
```

参考値（MASTER）: SIX ÉTERNEL Lv.38 は 30打・72ms、Monster Hero Lv.30 は 29打・86ms。

### `challengeFactor` の落とし穴

**上げすぎると逆にレベルが下がる。** 量が打点の上限に近づいて配置が素直になるため。

| 曲 | 自動 | 上げたとき |
| --- | --- | --- |
| FREEDOM DiVE↓ | MASTER 33 | 1.30 → **31** |
| The City Beneath the Comets | MASTER 33 | 1.20 → **30** |

上だけを尖らせたいときは `challengeFactor` ではなく **`chartIntensity:'extreme'`** を使う
（書いた曲にしか効かない。詳しくは `docs/spec/RHYTHM_MODE.md`「19曲目 FREEDOM DiVE↓」）。
`extreme` は全難易度が大きく上がる（Stay With Me short ver. で MASTER 20 → 34）。**中間がほしいときは `chartIntensity:'strong'`**
（extreme の倍率の平方根・16分裏は65%まで残す。同じ曲で 26。2026-10-03）。
音が格子に乗りにくい曲は `challengeFactor` を上げても MASTER が増えず、EXPERT が MASTER を追い越して「難易度の順が崩れている」で止まる。

> ⚠️ **`strong` / `extreme` で短い曲を作ると、EXPERT のほうが体感で難しくなることがある**(2026-10-07・ANiMA)。
> 置ける音を EXPERT の時点で使い切り、MASTER は同時押しで数を稼ぐので、Lv. は MASTER が上でも「叩く回数」「速い連打」は EXPERT が多い。
> 難易度を聞く前に `node tools/mode/rhythm-expert-master-order-check.js` を通す。逆転していたら、曲の一覧の
> `chartIntensityByDifficulty`(例 `{"EXPERT":"mild","MASTER":"extreme"}`。`mild` は strong の半分・`none` は倍率なし)で EXPERT を軽く・MASTER を重くした候補も並べる。
そのときは `challengeFactor` ではなく `chartIntensity` を使う。

決まったら `challengeFactor` に書く。**測り方（`CHALLENGE_*`）は触らない**（ほかの曲まで変わる）。
決めた理由は `docs/spec/RHYTHM_MODE.md` に残す（`rhythm-song-challenge-check.js` が見張る）。

Rev.20 から、自動の歯ごたえはテンポを0.35乗・拍のはっきりさを0.15乗でしか数えない（それまでは0.7乗・0.55乗。
量がすでにテンポに比例しているのに二重に数えていた。Rev.20）。遅い曲・拍の立ちが弱い曲を
人が重く直す必要は、前より少ないはず。まず自動のまま出して、帯の中の位置を見てから決める。

---

## 8. 更新履歴（ヘルプは触らない）

ヘルプは `{t:'data', id:'…'}` が実データから作るので**自動で載る**。手で書き写さない。

> ⚠️ **譜面の作り方のRev.3・Rev.4で初めて入る遊び方は、最初の1曲のときだけヘルプと更新履歴に書く**(2026-09-26)。
> Rev.3で SLIDE が曲線になり、Rev.4で **MASTER に横フリック**(左右へ払う FLICK)が出る。どちらも仕組みは入っているが、
> それを使う曲がまだ無いので、ヘルプにも更新履歴にも書いていない。`node tools/mode/rhythm-side-flick-check.js` の
> 「うち横フリック N本」が 0 から増える曲を入れるときは、ヘルプの「ノーツの色とコンボの演出」の FLICK の行と
> 操作の説明へ横フリックを足し、その曲の更新履歴にも「MASTERでは左右へ払うフリックが出ます」と書く。

> ⚠️ **EXPERT・MASTER は、その曲の HARD を1回クリアすると一度に開く**(2026-10-09 に新曲から、2026-10-10 に全曲へ。社長の選択・改善部の提案 G5・K1)。
> 何もしなくてもそうなる(`data/rhythm-mode.js` の `RHYTHM_DIFFICULTY_UNLOCK_BY`)。曲ごとに書き足すものは無い。

更新履歴（`monster-hero/data/changelog.js`）へ**先頭に**1件。日時は**いまの実時刻**。

```bash
TZ=Asia/Tokyo date '+%Y-%m-%d %H:%M'   # ← これをそのまま書く
```

```js
date: "2026-09-14 20:28", type:'update', title:'モンヒロビート：新曲「◯◯」を追加しました', status:'new',
image: 'images/song-art/<slug>.jpg',                          // ジャケット。告知にも同じ絵が出る
link: { url:'https://…', label:'◯◯ を開く' },                 // よその作品のときだけ
items:[
  'モンヒロビートに「◯◯」（◯分◯秒）を追加しました。曲えらびからすぐ遊べます。',
  'レベルは EASY Lv.◯ ／ NORMAL Lv.◯ ／ HARD Lv.◯ ／ EXPERT Lv.◯ ／ MASTER Lv.◯ です。',
  'ノーツ数は ◯ ／ ◯ ／ ◯ ／ ◯ ／ ◯ です。',
],
assistantNotice: { id:'update_notice_<slug>_v1', type:'content' },
```

守ること。

- **レベルとノーツ数は行を分ける**（1行に詰めると折り返した画面で数字が追えない）
- **ほかの曲の Lv. を混ぜない**（「これまでの最高は…」と並べたら、どちらがこの曲か分からなくなった）。
  上下を伝えたいなら「いままででいちばん難しい譜面になりました」のように**数字を出さずに**書く
- `image` は**1か所だけ**書く（助手の告知が `entry.image` をそのまま持っていく）

---

## 9. よその人の作品の曲のとき

| やること | どこ |
| --- | --- |
| 作者名を入れる | 曲情報の `audio.creator`（`BGM_TRACKS` に反映）（オリジナルは `'オリジナル'`） |
| お知らせにリンクを出す | 更新履歴の `link:{url,label}` |
| ジャケットを大きくしたときに紹介を出す | 曲データの `credit:{text,link:{url,label}}` |

リンクは `changelogSafeLink` を必ず通す（**https だけ**通り、`target="_blank"` と
`rel="noopener noreferrer"` が付く）。絵の外を押すと閉じる作りなので、
拡大表示のリンクには `onClick={e=>e.stopPropagation()}` を置く。

> ⚠️ **宣伝の文面は、教えてもらった事実だけで書く。**
> このサンドボックスから外部サイトは開けない（`EGRESS_BLOCKED`）ので、ゲームの中身は確かめられない。
> よその人の作品なので、確かめていないことを足すと嘘になる。
> ジャンルや特徴を書きたいなら、ユーザーに聞く。

お知らせは日が経つと埋もれるが、**ジャケットの拡大は曲を選ぶたびに目に入る**ので、
宣伝としてはそちらのほうが効く。

---

## 9-2. 助手の聞きどころ(8行)を足す(2026-11-07 社長「全部の曲」・助手とのセッション Lv.75)

新曲には、助手8人ぶんの「曲の聞きどころ」を1行ずつ足す。**抜けると `tools/mode/rhythm-assistant-session-check.js` が止める**
(公開中の曲の一覧=譜面の控えに入った時点で見張る。短い版・フル版は元の曲の行を使うので足さなくてよい)。

1. 曲の特徴を出す: `node tools/mode/rhythm-assistant-session-listen-facts.js <曲id>`(テンポ・盛り上がりの流れ・音の性格・サビの時刻)。
   一覧も書き直す: `node tools/mode/rhythm-assistant-session-listen-facts.js`
2. `docs/progress/beat-assistant-session/lines/listen-<曲id>.txt` に8行書く。形は `listen:<曲id> | <助手id> <表情> <セリフ>`
   (書き方の決まり: `docs/progress/beat-assistant-session/lines/LISTEN-GUIDE.md`)。
   **出した特徴だけで書く**(作り話の歌詞・作曲者や歌い手の話は書かない)。口調は `docs/progress/assistant-peer/VOICE.md`
3. 取り込む: `node tools/mode/rhythm-assistant-session-lines-import.js`(部品 `33-rhythm-assistant-session-lines.jsx` は手で直さない)
4. `listen-pending.json` には足さない(新曲は8行を書いてから入れる)


---

## 9-3. 有料の曲にするとき(2026-11-13 社長・台帳 2026-11-08「新曲の購入(ビートP500)の細部」)

**本オープン(2026-11-07)より後の新曲は、ビートP500で1曲ずつ買って遊ぶ。** ただし LAMIA・サウダージ2曲・メガロバニア2曲は無料のまま(台帳 #5822)。
仕組みは入っている(`39-rhythm-song-owned.jsx`)。**有料の印を付ける = 次の1か所に1行足すこと**だけ。

```js
// monster-hero/src/parts/39-rhythm-song-owned.jsx
const RHYTHM_SONG_PRICES = Object.freeze({ <songId>: 500 });   // 値段もここ。変えるのもここ1か所
```

- **版が複数ある曲(原曲と short ver. など)は、1回の購入で全部の版が遊べる形にする**(2026-11-14 社長「1曲500で両方ついてくる」)。`RHYTHM_SONG_PRICES` には原曲だけを書き、同じファイルの `RHYTHM_SONG_BUNDLE_OWNER` に `<別の版の songId>: '<原曲の songId>'` を1行足す
- **有料にしない曲の手順は今までどおり**(表に書かない)。曲を足す前に、有料にするかを窓口に確かめる(はじめての1曲は無料の曲のまま)
- 画面は表に従って自動で変わる(曲えらびは 🔒値段 の札と「買う」・ビートP交換所に「曲」のタブ・助手とのセッションは持っている曲だけ)。**マルチは持っていない人もその回だけ遊べて記録も載る**ので何も足さない
- 持っている曲は新しいキー `mh_rhythm_owned_songs_v1`(曲の id の配列)。データ引き継ぎは `mh_` を全部写すので移る。**このキーの名前・形は変えない**
- **最初の有料の曲を出す日に、更新履歴とヘルプを出す**(文案は台帳「新曲をビートP500で買う仕組みの更新履歴・ヘルプはテンポの文案で『この文で』」)。2曲目以降は新曲の更新履歴の1行に「ビートP500で買えます」を足す程度
- 検査: `node tools/mode/rhythm-song-paid-check.js`(表の曲が実在するか・鍵と買う処理・マルチが鍵を見ないこと)。公開の前に `node tools/ctx.js gate`(保存データが絡むのでミハリ確認が要る見込み)

---

## 9-4. ビートクエストの曲のくじに足す(2026-12-26 社長・台帳 r1226-114「新曲が入ったら足す」・毎回やる)

ビートクエストの技の演奏(攻撃・防御)は、叩くたびに「どの曲の、どの約6秒が流れるか」をくじで引き、短い譜面をその場で作る。新曲はこのくじにも足す。
**抜けると `tools/mode/beat-quest-song-beats-check.js` が止める**(公開中の曲は、くじに有るか、外す理由が書いてあるか)。
モンヒロビートの譜面・解析は変えない。くじは保存しないので、保存データにも触らない。

1. **打つ音の出だしを測り直す**(曲の盛り上がる所の範囲をミリ秒で渡す。範囲は §5 の解析の `structure.sections` の intensity が高い所と、曲ファイルの `climax` から)

   ```bash
   node tools/mode/beat-quest-attack-onsets.js --song <songId> --hot 始め-終わり[,始め-終わり] [--double]
   ```

   - できる物: `tools/mode/beat-quest-beats/<曲>-quest-v3-audio.json`(くじ専用。同じ曲の解析が2つあれば、こちらが使われる)
   - いつもの解析は、低い響きの遅れ(40〜80ms)を別の出だしとして拾う事がある。そのまま使うと、何も鳴っていない所にノーツが乗る(さよならの前にで見つけた)
   - `--timing <速さ>,<小節の頭ms>` は、速さがゆれる曲。範囲の中だけの速さを渡し、`BEAT_QUEST_SONG_GRID` にも同じ値を書く(Kanon)
   - `--double` は BPM 120 より遅い曲。16分の間が広すぎて速い段の譜面が作れないので、倍の速さで数える
   - 曲をつないだ所(short ver. のつなぎ目)は範囲に入れない
2. **拍を1行足す**: `39-beat-quest-turn.jsx` の `BEAT_QUEST_SONG_GRID` に `<songId>: { bpm, zeroMs, endMs }`(`--double` の曲は BPM も倍で書く。`endMs` は曲の終わりの約3秒前)
3. **表を作り直す**: `node tools/mode/beat-quest-song-beats-build.js`(`39-beat-quest-song-beats.jsx` は手で直さない)
   - 範囲の中から「拍の頭で始まり、最後のノーツが小節の頭に来て、どちらでも音が鳴っている」所だけが、7秒より離して選ばれる
   - 出力の新曲の行を見る: 「合う」が **0.75 未満なら入れない**(所が1つも残らない)。範囲を広げても届かなければ、入れずに 5 へ
   - `git diff -- monster-hero/src/parts/39-beat-quest-song-beats.jsx` が、**新曲の行を足しただけ**な事(元の曲の行が変わっていたら止める)
4. **確かめる**(下の2本と、`node tools/build.js` の後に音の置き場所の検査)

   ```bash
   node tools/mode/beat-quest-song-beats-check.js                     # 足し忘れ
   node tools/mode/beat-quest-song-chart-check.js                     # 忙しさ・手の決まり・音に合う割合・くじ・通信の量
   node tools/mode/beat-quest-clip-align-check.js --songs <songId>    # 切り出した音が、曲の正しい時刻に置かれるか
   node tools/mode/beat-quest-song-video.js --out <mp4> --turns 3 --first <songId> --at 0 --songs <songId>   # 見本の動画(音つき)
   ```

   - 「60回の長い戦い」が NG なら、くじの1周ぶんが取り寄せの上限(`14-audio.jsx` の `QUEST_NET_MAX`)を超えた。「ゲームの上限は、くじを1周できて」も NG になる。上限は通信の量に関わるので、**勝手に上げず、窓口とビートクエストの担当へ聞く**(1.1周ぶんが覚えておく量の 6MB を超える前に、作りの見直しも要る)
   - 耳では確かめられない。「波形と時刻で確かめた」と正直に書く
5. **入れない曲**は、`tools/mode/beat-quest-song-skip.json` の `skip` に理由を書き、窓口へ数を知らせる(`waiting` は、この決めより前からある曲だけ。新曲は足さない)。
   **くじに入れるのは、short ver. がある曲は short だけ。short が無い曲は、遊ぶ長さが4分まで**(2026-12-28 社長・r1226-388。`beat-quest-song-beats-check.js` が見張る)。
   敵ごと・話ごとに決まっている曲が原曲なら、`39-beat-quest-song-pick.jsx` の `BEAT_QUEST_SONG_OWN` に書く(くじには出ず、ボスの曲としては流れる)

---

## 10. 検査

```bash
node tools/build.js
node tools/run-checks.js --changed --plan  # 「新曲」に全追加IDが出ることを確認
node tools/run-checks.js --changed         # 追加曲の全難易度・音量、全体の軽い検査、必須と錠
# PR の --changed --full で --area changelog,audio,newsong,mode と全曲の音量、曲ごとの重さも回す。
# 追加IDが出ないときは基点を確認。登録前の譜面だけなら従来どおり --area newsong、全体は --area mode。
```

> ⚠️ **`strong` / `extreme` で作ると、生成のあとの手直しで MASTER のモンスターノーツが4個を切ったり、押さえている帯の中にノーツが戻ったりする**(2026-10-18 ROSE。
> 自動のままでは出なかった)。`node tools/mode/rhythm-monster-four-check.js` と `node tools/mode/rhythm-chart-hand-rules-check.js` を必ず通し、
> 落ちたら時刻とノーツ数はそのまま、帯の中のタップは共通の道具 `fixHeldBand`(`rhythm-chart-hand-rules.js`)で帯の外へ、モンスターは狙いの時刻に近い拍の頭の単打へ枠を付けて直す。
> **Rev.37(2026-11-11)からは、生成器の最後(モンスターの仕上げ)と自動修正・手の仕上げ(帯の中)が道具で直す。** それでも検査が落ちたら、`rhythm-chart-review.js` の「ここを見て」で場所を見てから上の直し方をする
> 手の決まりの控えへは `--update` で全体を書き直さず(ほかの曲の行まで変わる)、新曲の行だけを足す

**ほかの曲の譜面が1バイトも変わっていないことを確かめる。**(2026-10-11、仕上げの道具が新曲のたびに Sheriruth の譜面を書き換えていた)

```bash
node tools/mode/rhythm-released-chart-lock-check.js    # 公開中の曲が控えと同じか(NG なら、その曲は元へ戻す)
# 新曲を公開するときだけ、新曲を控えに入れる(ほかの曲が「変わった」と出ている間は打たない)
node tools/mode/rhythm-released-chart-lock-check.js --update --reason "新曲 <曲名> を公開"
```

**新曲の重さはPRで自動測定。手元で再現する場合**(2026-11-21 r1119-058): `node tools/mode/rhythm-stall-check.js --song <曲id>`(HARD・約10分。前の版に無い曲は基準の曲 crossing_field と比べ、止まりが増えたら NG)

**起動時の読み込みが増えたのが譜面だけであることを確かめる。**

```bash
git diff -- monster-hero/index.html | grep -E "^[-+].*SIZES"
```

`SIZES` に入るのは起動用の `data/rhythm-list.js`。全曲版の `data/rhythm-mode.js` と曲別の `rhythm-charts/*.js` は入らない。
**mp3 とジャケットが `SIZES` に入っていたら入れ方を間違えている**（開いたときに読む側にあるのが正しい）。

### NG が出たときの切り分け

**必ず「変更前でも落ちるか」を確かめる。** このリポジトリには**前から落ちている検査が10本前後ある**。

```bash
git worktree add "$SCRATCH/pre" origin/main
ln -sfn "$PWD/tools/node_modules" "$SCRATCH/pre/tools/node_modules"
(cd "$SCRATCH/pre" && node tools/<落ちた検査>.js 2>&1 | tail -2)
```

`tail -2` だけ見て「通った」と判断しない（`grep -E "^NG|件のNG|すべてOK"` で見る）。

---

## 11. 公開

```bash
git add -A && git commit    # ②③のとおり確認は取らない
# PR とマージは AGENTS.md「PR とマージ」の順番で(node tools/ctx.js ship)
```

**曲の置き場(Supabase)へ上げる作業も、公開物から外す作業も、しない(自動)。** 新曲は、最初の公開では公開物に入り、次の毎時17分に置き場へ写り、そのあとの公開で公開物から外れる。
公開の記録の「置き場に同じ中身が無い曲 1本は残す」は正しい動き。**リポジトリの mp3 は消さない**(写す元)。
公開の次の17分を過ぎたら、手元を main に合わせて `node tools/build.js` をし、写ったかを1回見る(読むだけ):

```bash
MH_PRODUCTION_OK=1 node tools/ci/pages-songs.js plan "$SCRATCH/songs.json"   # 「置き場に同じ中身が無い曲」に新曲が出なければ、写っている
```

2時間たっても出るなら窓口へ。くわしくは [`docs/spec/ASSET_STORAGE.md`](../../../docs/spec/ASSET_STORAGE.md)「曲を足す・作り直すとき」

---

## 実際に踏んだ落とし穴（3曲ぶん）

### 届いた音源が別の曲だった（2026-10-21 BLACK SHOUT）
曲名・ジャケットと音源が合っているかを、こちらで聞き比べる手立ては無い。最初に届いた音源が別の曲のまま公開し、取り下げて作り直した(#3253 → #3255)。
**→ 2-0 の手順(`rhythm-audio-listen.js` で数字と聞き比べ用の mp3 を作り、参考があれば突き合わせ、無ければ7番の報告で社長に聞く)で防ぐ。**

### 待機ループが自分自身を見つけて止まらない

```bash
until ! pgrep -f "run-checks.js --area mode" >/dev/null; do sleep 5; done   # ← 永久に終わらない
```

`pgrep -f` が**この until 文を含むコマンドライン自身**にマッチする。検査はとっくに終わっていたのに
10時間待ち続けた。プロセスIDを控えるか、`Bash` の `run_in_background` で起動して
完了通知を待つこと。

### 更新履歴のマージで、main の項目を消す

`changelog.js` は両者が**先頭に項目を足す**ので必ず衝突する。
衝突ブロックを機械的に連結すると、**エントリの境界（`  },` と `  {`）が欠けて
main の項目が自分の項目に飲み込まれる**（実際に1件消した。件数を数えて気づいた）。

直し方。

1. 衝突ブロックを **main 側で解決**する（`=======` から `>>>>>>>` まで）
2. 自分の項目を**完全な形**（`  {` … `  },`）で組み立てる
3. 日時の**降順**になる位置へ挿入する
4. **件数と逆転を必ず数える**

```bash
node -e "
const fs=require('fs'),vm=require('vm');const ctx={Object,Number,Math,JSON,Array,String};
const src=fs.readFileSync('monster-hero/data/changelog.js','utf8');
vm.runInNewContext(src+'\nthis.out=CHANGELOG;',ctx);
const d=[...src.matchAll(/date:\s*\"([0-9-]+ [0-9:]+)\"/g)].map(m=>m[1]);
let r=0;for(let i=1;i<d.length;i++) if(d[i]>d[i-1])r++;
console.log('件数',ctx.out.length,'／逆転',r,'か所');"
```

### 更新履歴の時刻を未来に書く

`changelog-order-check.js` が**未来の日時**と**コミット時刻との1時間以上のずれ**を見る。
書く直前に `TZ=Asia/Tokyo date` を打ち、その値をそのまま使う。

### 検査が空振りしていた

自分で足した検査が**1件も拾えていなかった**ことが2回あった。

- `[^Lv]{0,40}` … 区切りに `NORMAL` が来ると **L で止まる**。否定先読み `(?:(?!Lv\.).){0,40}` にする
- 置換で「柵を外した版」を作る検査が、置換対象の文字列が変わって**必ず一致してしまう**状態になった

**検査を足したら、わざと壊した入力で落ちることを必ず確かめる。**

### authoring の生成物を作り直すと、既存の検査が落ちる

既存曲を再生成すると `rhythm-chart-v3-check.js` が落ちる（生成器と検査に前からある不整合。
**変更前の生成器でも同じく落ちる**）。新曲を足すだけなら触らないこと。
触ってしまったら `git checkout -- tools/mode/authoring/` で戻す。

### tools/node_modules が無い

セッションの最初に `cd tools && npm install`。無いと reencode が
「Playwright がありません」で止まる。
