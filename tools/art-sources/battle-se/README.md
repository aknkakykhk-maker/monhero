# 戦いの音に重ねる層(見本・まだゲームに入れていない)

2026-12-23 社長「音も頑張って欲しいね」。OK済みの戦いの音(`se-bt2-*`・枝 claude/ex-se-samples)はそのまま土台に使い、無い所だけを足す: 溜め・低い響き・破片・余韻・ボスの登場・3体へ順に当たる音・撃破。

- 作り直し: `python3 -I tools/art-sources/battle-se/build.py tools/art-sources/se-library/opengameart <出す先>`(材料が CC0 でなければ止まる)
- `layers/` = 音 25本(1本 3〜24KB・96kbps・モノラル)。頭が当たりの時刻。`-rise` `-charge` `-gather` `-growl` は溜めで、終わりに短い静けさがある
- 材料の出どころ・作者・許可・元のページ: `sources.json`(10パック・全部 CC0。元の置き場の `index.json` の許可の欄で確かめた)。合成の音(低い響き・風・きらめき・光線)は自作
- 見本の時刻と重ねる大きさ: `sample-mix.py`。見本の動画は枝 claude/battle-se-layers-media
- `sample-*.py` は見本を作った時の控えで、作業用の場所のファイル名を読む(そのままでは動かない)
