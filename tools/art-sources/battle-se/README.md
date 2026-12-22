# 戦いの音に重ねる層(見本・まだゲームに入れていない)

2026-12-23 社長「音も頑張って欲しいね」。OK済みの戦いの音(`se-bt2-*`・枝 claude/ex-se-samples)はそのまま土台に使い、無い所だけを足す: 溜め・低い響き・破片・余韻・ボスの登場・3体へ順に当たる音・撃破。

- 作り直し: `python3 tools/art-sources/battle-se/build.py tools/art-sources/se-library/opengameart <出す先>`(材料が CC0 でなければ止まる)
- `layers/` = 音 25本(1本 3〜24KB・96kbps・モノラル)。頭が当たりの時刻。`-rise` `-charge` `-gather` `-growl` は溜めで、終わりに短い静けさがある
- 材料の出どころ・作者・許可・元のページ: `sources.json`(10パック・全部 CC0。元の置き場の `index.json` の許可の欄で確かめた)。合成の音(低い響き・風・きらめき・光線)は自作
- 見本の時刻と重ねる大きさ: `sample-mix.py`。見本の動画は枝 claude/battle-se-layers-media
- `sample-*.py` は見本を作った時の控えで、作業用の場所のファイル名を読む(そのままでは動かない)

## モンサクの試合(作り直し中)

2026-12-23 社長「属性関係ないのに属性ぽくしないで。もっと技に合わせたエフェクトで」。音も火・雷・氷・魔法に聞こえる材料をやめ、技ごとに作り直した。新しい映像が出来たら当て直して社長に聴いてもらう

- 音: `monsuc/` 51本(計 約650KB)。作り直し: `python3 tools/art-sources/battle-se/monsuc.py tools/art-sources/se-library/opengameart <出す先>`。共通の部品は `selib.py`
- 技の名前 → 鳴らす音・ずらすms・大きさ: `monsuc-table.json`。合わせる時刻は枝 claude/battle-fx-boost-proto の sound-times.json の名前
- 観客の声: `crowd/`(freesound の CC0 が4本。各ページの許可の欄を 2026-12-22 に確かめた。取ったのは会員でなくても聞ける試聴用の mp3。出どころは `crowd/index.json`)
- 見本の動画: 枝 claude/battle-se-layers-media の monsuc-se-compare-1.mp4(作り直す前の音)

## ビートクエスト(③で決定・映像の時刻が固まるのを待つ)

- 音: `beatquest/` 59本(計 約640KB)と `layers/` の撃破・会心・全体攻撃・ボスの登場。作り直し: `python3 tools/art-sources/battle-se/beatquest.py tools/art-sources/se-library/opengameart <出す先>`
- 表: `beatquest-table.json`。映像と同じく「何が起きる技か」(`battleFxBoostWhatOf` の k)と強さ0〜3で引く。属性の音は、炎・水・氷・光・闇が起きる技だけ

### ビートクエストへ入れる時の決まり(シアゲくんと 12/23)

- PR の順番: #10562 → シアゲくんの次の PR(枝 claude/beat-quest-ch5-6-painted-20261222)→ ジンくんの演出 → **ヒビキの音** → シアゲくんの第5・6章の背景
- 戦いの終わりの音(`beatQuestOverSe`・結果の場面の後に1回)は社長OK済みなので触らない
- 替えてよいのは、結果の場面の音(`beatQuestSceneSe`)と K.O. の2つ(`se-bt-ko`・`se-raid-boom-big`)。撃破を足した時の山を測り直す
- 検査 `tools/mode/beat-quest-se-check.js`(鳴る回数)・音つきの動画 `tools/mode/beat-quest-polish-battle-shoot.js --video`
- 技の演出の担当は、12/23 からジンくん2(session_0113GBaBr4KM77Bie2brBBGJ)。前のジンくんと決めた時刻と引き方は、そのまま伝えた
