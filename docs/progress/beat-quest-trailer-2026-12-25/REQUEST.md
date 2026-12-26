**使わない(社長 r1223-962)。** 撮る所からコーデックスに頼む事になった。今の説明は `docs/progress/handoff/beat-quest-trailer-2026-12-26.md`。下は前の進め方の頼み文。

# 紹介動画の仕上げの頼み文: ビートクエスト体験版(縦・約117秒)

**下書き。** 素材の一部は、まだ「仮」。撮り直しが全部そろうまで、社長に貼ってもらわない。そろったら、この1行を消す。

コードと道具(ffmpeg など)で組み立てる人でも、動画の編集の道具を使う人でも、同じ物ができるように書いてある。秒・字・場所は全部、表にある。
分からない所があったら、作り始める前に聞いてください。

## 0. 始める前に

次のどれか1つでもできない時は、**作り始めずに「○○ができない」とだけ返事をしてください**。代わりの物を作らないでください。

- 2章の素材を全部取れる(公開のリポジトリなので、ログインは要らない)
- 動画を並べ、字の絵と音を重ねて、1本の mp4 に書き出せる(1080×1920・約117秒)
- 7章の置き場所へ、mp4 をコミットできる

## 1. できあがりの形

- 縦 1080×1920・30コマ/秒・3511コマ(約117.0秒)・H.264(yuv420p)と AAC・60MB 以下
- 作り方: 場面の動画15本を**番号の順にすき間なくつなぎ**、**字の絵を重ね**、`soundtrack.m4a` を**頭から1本重ねる**。これでできあがり
- 場面の長さと順番は変えない。1コマでも変えると、曲と、叩く音と、技の音がずれる

## 2. 素材(全部ある。探したり作ったりしない)

全部、同じリポジトリ aknkakykhk-maker/monhero の、同じ枝 `claude/beat-quest-trailer-media-20261225` の、同じフォルダ `docs/promo/beat-quest-trial-trailer-2026-12-25/` にある。表の中のファイル名は、このフォルダから見た名前。

| 物 | ファイル |
| --- | --- |
| **組み立ての表**(人が読む用。動画の順番と秒・字・出す時刻・曲・効果音・置く位置) | [HYOU.md](https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trailer-media-20261225/docs/promo/beat-quest-trial-trailer-2026-12-25/HYOU.md) |
| 同じ表(道具で読む用) | [kumitate.json](https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trailer-media-20261225/docs/promo/beat-quest-trial-trailer-2026-12-25/kumitate.json) |
| 場面の動画15本 | `scenes/S01.mp4` 〜 `scenes/S15.mp4` |
| 字の絵14枚(1080×1920・背景は透明。S01 は字なし) | `ji/S02.png` 〜 `ji/S15.png` |
| 通しの音 | [soundtrack.m4a](https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trailer-media-20261225/docs/promo/beat-quest-trial-trailer-2026-12-25/soundtrack.m4a) |
| 手本(小さい絵。この並びと、字の場所にそろえる) | [tehon.mp4](https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trailer-media-20261225/docs/promo/beat-quest-trial-trailer-2026-12-25/tehon.mp4) |
| ロゴ・ポスター・風車の丘の絵(もう組んである。場面が壊れていた時だけ使う) | `assets/` |

全部取る例(動画だけの枝なので、履歴は1つ分だけ):

```
git clone --depth 1 --single-branch --filter=blob:none --sparse -b claude/beat-quest-trailer-media-20261225 https://github.com/aknkakykhk-maker/monhero.git sozai
cd sozai && git sparse-checkout set docs/promo/beat-quest-trial-trailer-2026-12-25
```

- 場面の動画に入っている音は使わない(消す)
- 縦の中に横の画面を置く場面(S14 の後ろ半分)と、上に演奏・下に技の場面(S06・S07・S08・S10・S11)は、**もう縦 1080×1920 に組んである**。位置の数は HYOU.md の表4

## 3. 字

- 言葉・場所・大きさ・出す時刻は HYOU.md の表1。**足さない・変えない**
- いちばん確かなのは、`ji/` の絵をそのまま、左上をそろえて等倍で重ねる事
- 自分で字を置く時の決まり: 太いゴシック体(丸ゴシックか角ゴシック)を1つだけ・白 `#FFFFFF`・横は画面の真ん中・1行 1000px 以内(超える時だけ小さくする)・後ろに濃い紺 `#0A0C28` のぼかした影(広がりは字の大きさの 1/6、ぼかし 7px)
- 出し方: 場面が始まって0.2秒後から、0.25秒でうすい所から現れ、場面の終わりまで出す。S12 だけ、頭から2.15〜2.4秒で消す。動かさない・回さない・はねさせない

## 4. 音

- **`soundtrack.m4a` を、大きさも変えずにそのまま使う**。曲・叩く音・技の音が全部入っている。全体の大きさは -14 LUFS、いちばん大きい所は約 -2 dB
- 足さない・削らない・速さを変えない・自動の音の調整をかけない。動画の0秒 = 音の0秒
- どの曲・どの効果音が何秒に入っているかは HYOU.md の表2・表3(確かめる時のため。重ね直さない)

## 5. ffmpeg で組み立てる例

2章のフォルダの中で動かす。これで表のとおりの1本ができる。

```
python3 - <<'PY'
import json, subprocess
J = json.load(open('kumitate.json')); S = J['scenes']; a = ['ffmpeg', '-y']; g = []; n = len(S)
for s in S: a += ['-i', s['file']]
for s in S:
    if 'text_png' in s: a += ['-loop', '1', '-framerate', '30', '-t', str(s['sec']), '-i', s['text_png']]
a += ['-i', J['audio']['file']]; k = n
for i, s in enumerate(S):
    if 'text_png' not in s: g.append(f'[{i}:v]setsar=1[v{i}]'); continue
    out = f",fade=t=out:st={s['text_out'] - s['start'] - 0.25:.3f}:d=0.25:alpha=1" if s['text_fade_out'] else ''
    g.append(f'[{k}:v]format=rgba,fade=t=in:st=0.2:d=0.25:alpha=1{out}[t{i}];[{i}:v]setsar=1[b{i}];[b{i}][t{i}]overlay=0:0:eof_action=repeat[v{i}]'); k += 1
g.append(''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0,format=yuv420p[v]')
a += ['-filter_complex', ';'.join(g), '-map', '[v]', '-map', f'{k}:a', '-frames:v', str(J['frames']), '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '3.8M', '-bufsize', '7.6M', '-c:a', 'copy', '-movflags', '+faststart', 'beat-quest-trial-trailer-draft.mp4']
subprocess.run(a, check=True)
PY
```

## 6. してはいけない事

- **ゲーム画面の代わりに、AI で作った絵や映像を使わない**。見えている画面は、全部この素材にする
- 素材の動き・顔・色・形を描き変えない。コマを足して作らない(なめらかにする補間も使わない)
- ロゴ・曲名・技の名前・ゲームの中の字を、変えない・描き直さない
- きらきらした粒・光の線・意味のない飾りの枠・絵文字を足さない。場面の切り替えは、効果を付けずにすぱっと切る
- 書かない事: お話の結末・敵の体力や強さ・プレイヤーの名前・公開の日付・「最高」「最強」「No.1」など確かめられない言葉
- ゲームのコードと、main は触らない

## 7. 進め方と置き場所

1. **仮の版**: S01〜S15 が全部入った通しを1本作り、下の場所へ置く。**ここで1度止まる**。窓口(モンヒロくん)が見て、直す所を返す
2. **仕上げ**: 返事の所を直して、仕上げの1本を置く

どちらも、フォルダは `tools/art-sources/promo/beat-quest-trial-2026-12-25/received/`。枝だけが違う。

| だれが作る | 置く枝 |
| --- | --- |
| ぽっけ | `art/inbox`(今ある枝に足す) |
| コーデックス | `codex-beat-quest-trial-trailer`(新しく作る。引き継ぎの枝への知らせは、いつもの決まり `CODEX-RULES.md` のとおり) |

- 仮の版: `beat-quest-trial-trailer-draft.mp4` / 仕上げ: `beat-quest-trial-trailer.mp4`
- 同じ名前があれば上書きせず、`_v2` を付ける。この場所以外のファイルは変えない。PR は作らない

コミットの前に、自分で確かめる事(目と耳で見られない時は、数で確かめて「見ていない」と書く):

- 3511コマ・約117.0秒ある(`ffprobe -count_packets`)/ 場面が15個、番号の順に全部ある / 黒いコマが無い(`blackdetect`。S12 の中の技の出だしの暗い所は、もとからある)
- 音の頭が動画の頭と合っている / 字が表のとおりで、切れていない・顔にかかっていない

## 8. 最後に: 「■窓口への引き継ぎ」(必ず)

仮の版と仕上げのどちらでも、終わったら、**返事の最後に、下の形の文を、そのままコピーできるコード枠1つで出す**。社長が、その枠を丸ごとコピーして窓口へ渡す。枠を分けない・枠の外に大事な事を書かない・リンクは省かずに書く。
できなかった時・途中で止まった時も、同じ形で出す。

```
■窓口への引き継ぎ
仕事: ビートクエスト体験版の紹介動画の仕上げ(仮の版 / 仕上げ のどちらか)
作った人:
置いた物: (枝の名前と、ファイルの場所)
コミットのリンク:
長さ・大きさ・コマ数:
表と違う所: (無ければ「なし」)
できなかった事・見て確かめていない事:
お願い: 窓口(モンヒロくん)が通しで見て、直す所を返してください。仕上げの版は tools/art-sources/promo/ へ移し、docs/promo/VIDEOS.md に1行足してください
```

同じ中身を、7章のフォルダの `HIKITSUGI.md` にも書いて、いっしょにコミットする(2回目は下に足す)。
