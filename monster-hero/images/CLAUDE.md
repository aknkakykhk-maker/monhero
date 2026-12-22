# 画像を入れるときの決まり(モンスターの絵・アイコン・曲えらびのジャケット)

ルートの [`CLAUDE.md`](../../CLAUDE.md) から、**この場所のファイルを触るときだけ要る決まり**を移したもの
(Claude Code はこのフォルダのファイルを読んだときにこのファイルを読み込む)。決まりの重さはルートと同じ。
移した一覧: [`docs/rules/README.md`](../../docs/rules/README.md)「節の置き場所」。

> 同じ本文を `monster-hero/images/CLAUDE.md` と `monster-hero/audio/CLAUDE.md` の両方に置いている。直すときは両方を直す
> (`node tools/rules-index-check.js` が両方の要のことばを見張る)。

### ⑥-2 画像・音源は、画質・音質を下げずに形だけそろえる

> **2026-11-15 社長(r1115-143)「ゲーム内ダウンロードがあるから画質を下げなくていい。音源も同じ」**: 絵は元の大きさ・色数のまま、音源は元の音質のまま。そろえるのは余白・透過・音量・タグなどの形だけ。下の表の大きさ・ビットレートは昔の決めで、新しく入れる物には当てはめない(詳細 ASSETS.md)


ユーザーから受け取った画像や音源を**そのままリポジトリへ入れない**。スマホの通信量に直接効く。
詳細と手順: [`docs/rules/ASSETS.md`](../../docs/rules/ASSETS.md)

| 種類 | そろえる形 | 目安 |
| --- | --- | --- |
| 曲えらびのジャケット(`images/song-art/`) | 512×512 JPEG(`sharp` の `fit:'cover'` / `quality:80` / `mozjpeg`) | 60〜90KB |
| モンビーの音源(`audio/`) | 44.1kHz / 128kbps ステレオmp3。`-map_metadata -1 -vn` でタグとジャケットを落とす | 1曲3〜4MB |
| モンスターの絵・アイコン(`images/`) | `tools/image/png-to-webp.js`→`tools/image-asset-check.js` | — |

> 2026-11-02 社長の決め「全曲 44.1kHz / 128kbps に上げる」(前の標準は 32kHz / 96kbps で、高い音が削れてこもった)。前の作り方の曲は、元の音源が残っている曲から作り直す(今のファイルから上げ直しても良くならないので、元の音源の無い曲はそのまま)。どの曲が済んだかは `docs/rules/ASSETS.md`

- **曲を入れるときは、受け取った元の音源を `tools/art-sources/song-audio/<songId>/` へ加工せずに残す**(配信しない場所。2026-11-02 社長。元の音源が無いと、あとで音質を上げ直せない)
- **曲の音量は全部そろえる。** 統合ラウドネス **-14 LUFS** / 真のピーク上限 **-1 dBTP**。
  かける倍率は `min(-14 - いまのLUFS, -1 - いまの真のピーク)` の1つだけで、**圧縮はしない**。
  `node tools/audio/rhythm-loudness-check.js --ffmpeg <パス>` で確かめる
- **`BGM_TRACKS` の `gain` では直せない**(実装が0〜1.25倍にクランプする)。音源そのものをそろえる
- **音源を差し替えたら、必ず `node tools/build.js` を通す。** `loadBuffer` が
  `cache:'force-cache'` を使うため、URLが同じままだと古い音のままになる
- すでに公開した音源を作り直すときは、エンコーダの頭の遅れ(1104 サンプル。32kHz で 34.5ms・44.1kHz で 25.0ms)を前の版とそろえ、前の版と波形を突き合わせてずれが0.1ms以内かを確かめる
- **すでにゲームに入っている音源が使えるなら、コピーを作らない**(`bgmTrackId` を指すだけにする)
- 入れたあと、足した絵や音源が起動時の読み込み(`index.html` の `SIZES`)へ混ざっていないか確かめる。
  ジャケットも曲の音源も**開いたときに初めて読む**側が正しい(起動時に読むmp3はタイトル曲だけ)

### ⑥ から移した: 絵を差し替えたとき

- 助手の絵の縁は原本のまま(r1126-095 追記2・`assistant-image-registry` スキル)
- モンスターの絵やアイコンを差し替え・追加したら、`node tools/build.js` でキャッシュキーを
  更新したうえで `node tools/image-asset-check.js` を通す。絵の実体は `monster-hero/images/` の
  PNGで、`data/images/images-*.js` と `data/breeder.js` にはそのパスだけを書く(base64で埋め戻さない)
- 見た目のCSS(Tailwind)が古いまま公開していないかは `node tools/build.js --check` と
  `node tools/boot/data-cache-key-check.js` が見張る
