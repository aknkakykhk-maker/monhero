# 引き継ぎメモ: クリスマス特別編の演出の見直し(2026-12-25)

仕事の表の番号 105(セイヤくん・r1223-578 / r1223-579)。枝 `claude/xmas-special-review-1225`(PR なし・資料だけ・ゲームは変えていない)。
次の会話は CLAUDE.md → AGENTS.md → `ui-rules` スキル → このメモ → [README.md](README.md) と [README-2.md](README-2.md) の順に読む。台本と止め絵は、要る段落だけ見る。

## 済んだ事

- 全14編を縦390で送り、一覧・写真・音の測り・API の点検(4.28ドル / 上限15ドル)まで済み。窓口へ2回に分けて送った

## 窓口の返事を待っている事

1. 直す順
2. 大きさと位置の決め(`size-plan.jpg`)と、夜の背景(`night-plan.jpg`)の方向
3. 音量を事件簿と同じ別枠にするか(社長に聞く。急に大きくなる人が出る)
4. 新しい絵(博士の表情・変身したイブリースとアーク・雪の街・研究所の廊下)
5. 曲(聴き比べを作ってから社長へ)

返事が来るまで、直しには手を付けない。

## 直す時の当て所(`monster-hero/src/parts/79-xmas-special.jsx`)

| 直す物 | 場所 |
| --- | --- |
| 大きさ・位置 | `XmasSpecial` の `<style>` の `.fl-seat` 〜 `.fl-figure` と、`XmasIllustration`。人数で割る作りをやめ、キャラごとの高さと位置の表にする。人の目・顎の割合は `tools/mock.py` の `F` |
| 人を残す | `XmasIllustration` の `actor`(話者だけ)と `clearPortraits`・`xmasPortraitSceneStarts` |
| 抱く・ひざ | `xmasRabbitGround`(第5話の354は362に)・`data-carry` |
| 背景 | `bg` の決め方(「廊下」が「研究所」より先に当たる・「屋外」に時刻が無い)と `--portrait-frame`(縦の切り出し) |
| 仲間の数・出る範囲 | `xmasGuestSpans` |
| 着替え | `costume`(第6話の18は33に) |
| 曲・環境音 | `xmasSpecialScore`。鳴らす口は `60-app.jsx` の `xmasSpecialBgmRef` を読む所(playBGM / stopBGM → fadeToBGM / fadeOutBGM) |
| 効果音 | `xmasSpecialFx`(1段落遅い5つは README-2 の共19) |

落とし穴:

- Erfolg(ピアノ ver.)は頭に2.1秒の無音がある。そのまま使うと遅れて聞こえる
- 事件簿専用の4曲(Snowfall など・r1208-002)は特別編で使わない
- 効果音のうち短い物は、LUFS の数字が正しく出ない(se-bt-punch)。録って最大値で見る
- 台本に音の指定がある7か所(`xmasSpecialSe`)は作者の指定。動かす前に窓口へ
- 過去イベント(`xmasSpecialReader`)と事件簿からも同じ部品で開く。3つとも同じに見えるか確かめる
- 検査: `tools/xmas-special-check.js`

## 道具(`tools/`)

- `walk.js <幅> <高さ> <出力> <話,話>` … 全段落を送り、四角と止め絵を残す(2話で約1分)
- `rec.js … <話>` + `aud.py <話>` … 切り替わりの前後だけ録って大きさと時刻を出す。外の網から読めない Tone.js は、同じ版を `tone/` に置いて渡す(`tools/node_modules/tone` にもある)
- `batch.js go <話,話>` / `get <番号>` … API のまとめ送り。`MH_PRODUCTION_OK=1` を頭に付ける。1回だけ送る口は150秒で切れるので使わない。考える量が多いと返事が切れるので `max_tokens` 32000・`medium` にする
- どれも作業用の置き場の道のまま。使う時に直す
