# 難易度を並べている所の全部(作る人向け)

2026-12-22 の main で数えた。「自動」は、難易度の一覧(`RHYTHM_EXTRA_DIFFICULTIES`)に1行足せば付いてくる所。P = `monster-hero/src/parts/`。

## 出す所

| 所 | 直す事 | 場所 |
| --- | --- | --- |
| 難易度の一覧・満点 | 1行足す(id `SINGULARITY`・105万) | `tools/mode/song-files/common.txt` の `RHYTHM_EXTRA_DIFFICULTIES` |
| 譜面 | HELL の譜面をそのまま返す口を1つ。空中ノーツが無い曲では返さない | 同 `rhythmWithHellChart` |
| 開く条件 | `SINGULARITY:'MASTER'` を2つの表へ | 同 `RHYTHM_DIFFICULTY_UNLOCK_BY`・`…_STEP_UNLOCK_BY` |
| 曲えらび・部屋の難易度えらび | 自動。札は SINGULARITY を、6枚の下に横いっぱいの1段で並べる(見本 `2-seven.webp`・`42-refresh-f.jsx`) | P`29-rhythm-screens.jsx:2519`・P`77-screen-rhythm-multi.jsx:6399` |
| 色 | 足す(4か所。無いと EASY の緑になる) | P`29…:1326`・P`30-rhythm-play.jsx:517`・P`58-screen-rhythm.jsx:135・232`・P`42-refresh-f.jsx:19`(キョクメンくん) |
| 自己ベスト | 自動(`mh_rhythm_best_v1`/`v2` に項目が増えるだけ)。`bonus` を足す | P`13-bgm-and-rhythm-settings.jsx:1271・1369` |
| 曲ごとの順位・全曲合算・週間 | 自動。絞り込みの札は8つになる | P`58…:1747・1939` |
| イベントの点・遊んだ回数 | 自動。回数ボーナスの割合を足す | `monster-hero/data/rhythm-event.js:865` |
| 結果・記録の詳細・履歴 | 自動。点の内わけ(コンボボーナス)を足す | P`30…:4335・4375`・P`73-screen-rhythm-history.jsx:82`・P`58…:1817` |
| ビートランク | 経験値を足す(無いと0) | P`18-player-rank.jsx:22` |
| レイド | 重みを足す(無いとダメージが0。HELL で一度起きた) | P`35-raid-jack.jsx:158` |
| 称号(FC・AE・AM) | 自動 | P`25-storage.jsx:267` |
| フレンドの実績 | 自動(7行。受け取る側の上限は8行) | P`34-friends-api.jsx:757` |
| 観戦 | 見ている人にも同じ動きを流す | P`77…:3781` |
| 動きの型 | 曲ごとに2つ。表に無い曲は、譜面の細かさと速さから仮に決まる。新曲を足す時に1行書く | `common.txt` の `RHYTHM_SINGULARITY_SONG_TYPES` |
| 背景 | 月蝕の1枚を、曲の前に型の色へ塗り替える(絵は増やさない) | `common.txt` の `RHYTHM_SINGULARITY_LOOKS`・`rhythmSingularityPaint`・P`30…` の `RhythmMoonBackdrop` |
| 専用の見せ場 | 17曲。手で組んだ台本を、型の台本の上に重ねる | `RHYTHM_SINGULARITY_HAND`(道具にする時は `tools/mode/singularity/<曲>.json`) |
| 「刃」の表示 | 演奏のあいだ main に `data-rhythm-view-wild="1"` を付ける | P`30-rhythm-play.jsx`(ダン)・P`30-rhythm-hud-look.jsx`(リッタイくん) |
| 鑑賞 | 自動(クリア前でも選べる) | P`29…:1871` |
| 助手とのセッション | 自動。上手さは HELL の値 | P`80-screen-rhythm-assistant-session.jsx:99`・P`33-rhythm-assistant-session.jsx:203` |
| 助手のチャット(順位の質問) | 自動。難易度の説明の1行だけ足す | P`56-assistant-chat.jsx:85`・`supabase/functions/assistant-chat/core.js:155` |
| ヘルプの表 | 自動。説明の項目を足す | P`20-market-notices-help.jsx:1002・1160・1206` |

## HELL として扱う所(同じ譜面・同じ判定にするため)

ここへ `SINGULARITY` のまま渡すと、**同じ譜面なのに判定や相棒の上手さが変わる**。譜面の難易度を返す関数を1つ作り、全部そこを通す。

| 所 | そのまま渡すと | 場所 |
| --- | --- | --- |
| スライドの途中の確かめ(判定) | Lv. が上がった分だけ細かくなり、判定が厳しくなる | `rhythmChartJudgeLevel`(P`30…:2318`) |
| 追従の許し・刻みの数え方 | 今は既定が同じ値なので変わらないが、頼らない | `common.txt` の `RHYTHM_SLIDE_TRACKING_BY_DIFFICULTY`・`RHYTHM_COMBO_TICK_DIVISION` |
| 相棒の点・慣れ・性格・マスモンランキング | EASY 扱いになる | P`33-rhythm-buddy.jsx:28・513` |
| その譜面だけの演出・数え直しの印 | 付かない | `common.txt` の `RHYTHM_CHART_SPECIAL_FX`・`RHYTHM_CHART_RESETS` |

## 出さない所

| 所 | 理由 |
| --- | --- |
| ビートダンジョン・無限回廊 | 段(初級〜HELL)と点の決まりは今のまま。HELL の段の見え方は、設定のとおり |
| ビートクエスト | 専用の譜面・専用の画面。視点は動かない |
| フレンドに見せる「曲ごとのベスト」 | いちばん上の難易度だけを出す作り。低い点の SINGULARITY が良い HELL を隠すので、HELL までで選ぶ(P`34…:747`) |
| 最後に選んだ難易度の記憶 | HELL も覚えない作り。同じにそろえる(P`13…:262`) |

## 点からランクを出している所(11か所)

ボーナス込みの点を渡すと、105万に届かなくても MF が付く。ボーナスを引いた点で出す。
P`29…:2300・2490`・P`30…:1385・4258`・P`58…:1550・1787・1817`・P`73…:88`・P`77…:229・2708・2732`。
マルチの組のランクと順位は、ボーナスを入れない点で比べる(人によって難易度が違うため)。

## 古い版のアプリ

- 自己ベスト: 知らない難易度の記録を、捨てずにそのまま残す(P`13…:1308`。id は英大文字24字まで → `SINGULARITY` は入る)
- 曲ごとの順位: 新しい難易度の行は出ない。全曲合算・週間には入る
- マルチ: 札に SINGULARITY の字が出る。観戦では譜面が出ず、数字だけになる
