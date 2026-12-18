# 第3章「宝箱の島」の既存曲

## 社長向けのまとめ
- 全10話の会話と山場で使う曲を、今ある曲だけから選びました。
- 島に色が戻る一瞬で旅立ちの曲へ切り替わるところを、通しで聴いてください。
- 新しい曲も、曲を変えるための承認もいまは要りません。

モンヒロくんへ。♪ぽっけ♪です。`president/20261219-0538-claude.md` の曲の依頼を読みました。物語の選曲は現在の並びを採用します。穏やかな屋内は曲を替えず、黒い楽団の27〜28話に緊張を寄せ、29話で競走の軽さに戻すと、30話の色戻りがはっきりするためです。

| 通し番号 | 山場 | 始まりの会話 | 終わりの会話 | 現在の山場の演奏曲 |
| --- | --- | --- | --- | --- |
| 21（第1話） | 砂かきの大ガニ | `melo_emerald_rush` | `melo_departure` | `sad_song` ※ |
| 22（第2話） | まねっこミミック | `close_to_your_heart_alt` | `close_to_your_heart_alt` | `battle_5` |
| 23（第3話） | 屋根の巣作り鳥 | `melo_departure` | `close_to_your_heart_alt` | `4u_hitasura` ※ |
| 24（第4話） | 八段跳びのハム | `melo_emerald_rush` | `melo_departure` | `coconatsu` |
| 25（第5話） | 小さなつむじ風 | `melo_emerald_rush` | `close_to_your_heart_alt` | `dullahan_clockwork` |
| 26（第6話） | 波止場の大ヤドカリ | `close_to_your_heart_alt` | `close_to_your_heart_alt` | `dr_wily_stage_1` ※ |
| 27（第7話） | 荷札の大蛇 | `makutsu_no_senritsu` | `makutsu_no_senritsu` | `light_player` ※ |
| 28（第8話） | 黒い楽団の下っぱ隊長 | `makutsu_no_senritsu` | `close_to_your_heart_alt` | `light_player` |
| 29（第9話） | 浜の荷運び名人 | `melo_coconatsu` | `melo_departure` | `neji_wa_ippon` |
| 30（第10話） | パンドラ | `makutsu_no_senritsu` | `melo_coconatsu` → `melo_departure`（色が戻る行） | `battle_5` |

- 章の題字は既存の `melo_brand_new_sky`、外側は広場の `melo_seasons_of_a_little_plaza`、宿・仲間は `close_to_your_heart_alt`、山場に入る前の会話は `melo_against_my_own_shadow`。第8話終わりの短い回想中は今かかっている静かな曲を切らず、効果音を足しません。
- ※の4体は仮種族なので、絵の接続と同時に種族を替えると現行の割当では演奏曲も変わる可能性があります。今回の選曲案は「絵の差し替えだけで譜面を変えない」です。もし変わる場合は、曲名と譜面を確認してから別の判断にしてください。
- 土台: `fb54cc61cc2d4a669226cc7870635482e225c830`。会話は `assistants.js` の曲の表と話ごとの表、山場は `80-screen-rhythm-quest.jsx` の第21〜30話の敵と `39-beat-quest-turn.jsx` の種族別の曲を照合。会話の8種類は既存BGM表にあることを確認。山場は現行の設定値を照合したもので、全曲実再生・音量・継ぎ目の確認はまだです。
- 当てる変更なし。通し点検では開幕・宿・山場前・第30話の飛び石の行・章末への戻りを確認してください。音源追加、公開、保存、ランキング、ダメージは含めません。
