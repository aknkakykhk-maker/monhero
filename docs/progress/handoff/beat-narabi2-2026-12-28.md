# 引き継ぎ: ビートクエストの戦いの画面(ナラビくん2 → 次の担当)2026-12-27 夜

会話の文脈が大きくなったので替える。**残りは PR を出して CI を見て、マージ係へ渡す事だけ。** 新しく作る物は無い。

## 3つの仕事の今
| 仕事 | 枝 | 見た目の OK | 残り |
| --- | --- | --- | --- |
| 1 戦いの並び(三角の陣・r1226-300) | `claude/beat-quest-jin`・PR #11216・先端 a6cbca316 | 窓口 OK | マージ係の束128に載っている。**先端を動かさない**。入ったかを見るだけ |
| 2 EXを撃つ(円陣・r1226-301) | `claude/beat-quest-ex-enjin`(1の上に積んだ) | 窓口 OK。条件の「浮いて見える敵」も直した(`5-kage.jpg` を窓口へ見せる) | 1が main に入ったら main を取り込み → PR → CI 緑 → マージ係 |
| 3 合体技の一覧と「編み出した!」(r1226-306) | `claude/beat-quest-gattai-zukan`(2の上に積んだ) | **まだ**。写真は枝にある | 窓口の OK → 2が入ったら main を取り込み → PR → CI 緑 → マージ係 |

写真と動画: `docs/progress/beat-quest-jin-2026-12-27`・`beat-quest-enjin-2026-12-27`・`beat-quest-zukan-2026-12-27`(それぞれ README に中身と撮り直し方)。

## 確かめた事
- 1: 取り込む前の版で、変更に合う456本 NG 0。a6cbca316 の CI は全部 success
- 2: 画面なしのビートクエストの検査63本 OK・`beat-quest-play-return-check` OK。必須23本は16本まで
- 3: 構文・未定義・波かっこ・「子」の言葉・`beat-quest-combo-check`・`-ex-check`・`-ex-show-check`・`-fx-se-check` OK。78組を4つの大きさで選んで、字のはみ出し0

## まだ確かめていない事
- `beat-quest-turn-check`(2と3)・`beat-quest-fx-off-check`(3)は、制限時間で切れて結果が出ていない。落ちたのではない。PR の CI で見る
- 3の動画は撮っていない(写真だけ)
- 本物の iPhone では見ていない

## 決まりの注意(私が間違えた所)
- PR のある枝は `git push` で直に送らない。`node tools/ctx.js ci-turn push ["PR の題"]` を通す。私は #11216 で2回、直に送ってしまった
- 撮り比べは CI(site-compare)が全部の画面で回す。手元で二重に回さない

## 作りの要点
- 戦場の中の置き場所は `39-beat-quest-field.jsx` の1か所だけ。背景の絵は上から73%より下が地面。奥の2体の足をその線より上に置くと、浮いて見える
- 影と赤い輪は `BEAT_QUEST_FOOT_GAP`(種族ごとの絵の下の空き)で足に合わせる。山場の敵は `BEAT_QUEST_FOE_STAGE` の `up`
- 効果の帯は `BeatQuestComboFx`。中身は `beatQuestFxRowOf`(39-beat-quest-fx-board.jsx)から
- 顔の絵(`BeatQuestFace`)は、2倍・3倍の画面で決めた大きさより膨らむ。CSS で幅と高さを固定する。1倍の写真では気づけない
- 撮る道具は、検査や組み立てと同時に回すと、絵が焼き上がる前に写る。写真に欠けが無いか必ず見る

## ほかの担当との約束
- ビークエくん139 `session_0113GBaE7DhC73CNbSuU3nec`: 1を待っている。クラス名の変わった所は伝えた。技の場面(敵の全体攻撃でスエゾーが浮く)は139の受け持ち
- マージ係 `session_0113GBaEzqzjkcWnz7gTdYCx`・窓口 `session_0113GBaCCe57vnmvsZ6f3TFr`
- トオシくんの N37(「編み出した!」に手がかりが無い)は、3の「つぎへ ▶」で直した

公開の印は切のまま・更新履歴とヘルプは無し。
