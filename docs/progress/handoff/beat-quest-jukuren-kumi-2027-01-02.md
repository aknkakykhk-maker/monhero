# HANDOFF: 武器の熟練の組み込み(ジュクレンくん5 → 次の会話・区切り3から)

読む順: `CLAUDE.md` → この1枚 → 戦いの入口の表だけ [前のメモ](beat-quest-jukuren-kumikomi-2027-01-01.md)「戦いの計算へ差し込む所」「罠」。見本の働きは `docs/progress/beat-quest-jukuren-2027-01-01/mihon/` の `kouka.js`(刀 = `JKS`・`VAL`)・`kouka-hoka.js`(手甲・鈴・弓 = `JXS`・`VAL`・`begin`)・`kouka-20.js`(20種類 = `HOOKS`・`begin`・`keep`)。

## 目的

ビートクエストの武器の熟練(24種類 × 30個)を本体へ入れる。印は切のまま。PR は6区切りが全部そろってから1回・**窓口の合図まで作らない**。ミハリの点検が必ず要る。

## 枝

`claude/bq-jukuren-kumi-0102`(土台は第3章の枝 `claude/bq-ch3-0101` の 9d54442db。第3章が main に入ったら main を取り込む)。push 済み・PR なし。続きは同じ枝で。

## 社長の言葉

r1226-853(窓口が 2027-01-02 に伝えた言葉):「敵は強くしなくていいよ」

社長から直に来た言葉は無い。下は窓口の依頼文(2027-01-02)にある社長の決めの写しで、社長の言い回しそのままではない。元は台帳 r1226-816・818・831・833・834。

- 「熟練値」は戦いの後に持っていた武器種へ1体ずつ。強い敵・武器の技・演奏の成績で多く・負けても少し・オートは成績の上乗せなし / Lv.100まで約117周 / 節目の試練だけ足す(15・5つの型) / 常時パッシブ / 熟練の技はランク1〜5・動きを新しくするのはランク5だけ・でかい物は4と5だけ / 武器のランクと関係なし / 全部の遊びで効く / 第1章の敵には足さない

## 決まった事

- 窓口(依頼文): ①4枠に別々の武器種なら全部の枠で効かせる(入れた後に隊の強さを測り、強すぎたら知らせる) ②敵に付く物が2体で重なったら強い方1つだけ ③敵に足す分は**作らない**(下の社長の決めで取り消し) ④技の名前117は案を全部作る(種族の口ぶり・武器・効き目に合う名前。いまある技・ほかの作品とかぶらない。一覧にして窓口へ。社長が見るまで仮) ⑤たまる物の印は、戦いの画面を狭くしない形を2案、写真で
- 画面の字は短く、システム的に。「札」「アビリティ」「免許」は使わない
- 返事待ち: 上がる早さ(下の注)・画面の写真

注: 前のメモの「第10話の周回で Lv.30 まで約117周」と、依頼文の「Lv.100まで約117周」は数が合わない。**式は前のメモのまま**(第10話の周回で Lv.30 まで117周)入れてある。窓口へ確かめを出した。

## できた物

| 区切り | 中身 | 確かめ |
| --- | --- | --- |
| 1 保存・熟練値・表 | `39-beat-quest-jukuren.jsx`(印・式・保存・精算)・`-jukuren-kinds.jsx`(表)。つないだ所: `80-screen-rhythm-quest.jsx`・`-turn.jsx`(`beatQuestRunSettle`)・`-auto.jsx`・`-attack.jsx`・`-resume.jsx`・`-starter.jsx`(`beatQuestResetKeys`) | `tools/mode/beat-quest-jukuren-check.js` 14件。印が切の時は読まない・書かない・印を残さない/印が入の時もほかの保存は1字も変わらない、まで見ている |
| 2 画面 | `39-beat-quest-jukuren-ui.jsx`。入口は `-status.jsx`・`-lvup.jsx`(`BeatQuestGrowGate` の `jk`)・結果の画面5つ | `tools/mode/beat-quest-jukuren-shots.js`(縦390・320・横844 × 8場面。崩れを数える。印は配信物を渡す時だけ差し替え)。写真: [beat-quest-jukuren-kumi-2027-01-02/](../beat-quest-jukuren-kumi-2027-01-02/) |

空で置いてある物: `beatQuestJukurenBonus`(育ちの +◯%。区切り3)・`BEAT_QUEST_JUKUREN_NAMES`(区切り5)。`BeatQuestJukurenScreen` の `onTrial` は、まだどこからも渡していない(区切り4)。

- 熟練値の「敵のLv」は、経験値と同じ話の番号・修行の Lv・階の深さ(`beatQuestAdventureRewardLv`)。手下の `foe.lv` は攻撃からの逆算で、話より低い
- 途中の話の分は、続きの記録の `team[].jk` に持つ(隊の並びを替えても、その子に付く)

## 触るファイルと関数

枝 `claude/bq-jukuren-kumi-0102`・PR なし。全部 `monster-hero/src/parts/`。区切り3で触るのは次。

- 新しく `39-beat-quest-jukuren-fight.jsx`・`parts.json`
- `39-beat-quest-turn.jsx`: `beatQuestTurnApply`・`beatQuestCritOf`・`beatQuestFoeAim`(狙われやすさ)・`beatQuestRunNext`(`carry` と形態替え)
- `39-beat-quest-arm.jsx`: `beatQuestArmBegin`・`beatQuestArmTake`・`beatQuestArmHurt`・`beatQuestArmCover`
- `39-beat-quest-gear-ui.jsx`: `bqgStatsOf` / `39-beat-quest-force.jsx`: `beatQuestForceOf` / `39-beat-quest-status.jsx`
- 検査: `tools/mode/beat-quest-jukuren-check.js` に足す

## 次の1手: 区切り3(戦いの計算)の設計 ── まだ1行も書いていない

新しい `39-beat-quest-jukuren-fight.jsx`。`parts.json` は `-jukuren.jsx` のすぐ後。

**持ち主ごとに状態を分ける。** `st.jk = [{ i, k, S, F, M }]`(隊員の番号 × 種類ごとに1つ・全部 JSON になる物だけ)。見本の変数は、この置き換えでほぼ機械的に移せる:

| 見本 | 本体 |
| --- | --- |
| `st.z◯`・`st.gs`・`st.cz` | `S.◯`(持ち主の、戦いの分) |
| `st.foe.cr / zj / st / zh / rp / sq / wd` | `F.◯`(敵に付く物) |
| `me.z◯`・`m.z◯`・`w.z◯` | `M[隊員の番号].◯` |
| `me.jk.fx`・`fx2` | 使った熟練の技の効果(最後に使った物を `S.fx`・`S.fx2` に持つ) |
| `me.jk.over` | `floor((Lv. − 100) / 10)` |
| `st.jkLife` | 敵のライフの割合 / `st.jkRt` はその番の成績 |

- 覚えている数 `p` は、`beatQuestJukurenRows` の `v` を、`beatQuestJukurenHas` の行だけ上書きで合わせた物(種類・Lv.・勝った試練ごとに控える)。刀・手甲・鈴・弓は `on(Lv)` で書く(数は `VAL`)
- 武器を装備していない種類の熟練の技(技の極め)は、`p` を空にして持ち主に足す(技の効果だけ動く)
- **重なり(窓口②)**: 同じ種類を2体が持つ時は、ダメージの倍率は大きい方・受ける倍率は小さい方・狙われやすさは大きい方・痛み(爪・鞭)は大きい方だけ。大槌は、片方が休ませたらもう片方の「足止め」も0にする。種類が違えば掛け合わせる
- 倒れた持ち主の働きは止まる(斧だけは残る)。回復は立っている子だけ
- 追い打ちは `beatQuestPortShield` を通す(港のボスの守りを飛び越えない)。見せる用に、その番の記録へ `jk:[{k,v}]` を足す
- ラウンドの終わりに倒した時: `beatQuestPortRevive` → まだ0なら `killed`・`over = 'win'`。その時は `st.round += 1` から下を飛ばす
- 予測は本体の計算を複製した状態で回すので、`st` を作り直す今の作り(先頭で JSON 複製)のままでよい
- 次の戦いへ: `beatQuestRunNext` の `carry` に、残る物(`za zb zc zd zcarry`・`ki uke yo bc`)を足す。港のボスの形態替え(`run.nextPhase`)は全部引き継ぎ、ラウンドで数える物は `st.round` を引く
- 鈴 Lv.34「次の仲間の成績 +3%」は、見本では遊び手の側で足している。本体ではダメージに直す(`beatQuestAttackMul(成績+3%) ÷ 今の倍率`、上限なら +3%)
- 常時の分(攻撃・防御・ライフ・素早さ)は `beatQuestArmBegin` の `statOn` の**外**。ステータス(`bqgStatsOf`)と総合力(`39-beat-quest-force.jsx`)にも同じ分。ステータスの能力の下に「熟練 +◯」(写真 `1-status-tate.jpg`)
- 熟練の分を敵には足さない(r1226-853)。表も関数も取り除いた。前のメモと TEKI.md の案は使わない
- 育ちの +◯%(Lv.12・76 の48行)は、`st.jk` に数えを持たせて `beatQuestJukurenBonus(st, i, form, win)` で返す

確かめ(窓口へ送る物): ①印が切の時、前の版(`9d54442db`)と同じ種で、話・周回・修行・回廊の戦いの状態を1手ずつ比べて違い0 ②同じ計算の、種類ごと1体の強さが `SETSUMEI-20.md` の表(±0.03)と合うか ③4枠に別々の種類・3体とも育てた隊の強さ(Lv.15・25・35・50・100)。測る道具は `tools/mode/beat-quest-port-run.js`・`-port-teams.js`・`-port-world.js`(本体を変えずに数を差し替える)。1回1分ほど・`worker_threads` で4つに分ける

## 区切り4〜6

- 4 試練: 型は5つ(前のメモの表)。決まりと目標は表の `trial`。入口の見本は `mihon/jukuren.jsx` の `JukurenTrial`。勝ったら `jukuren.won` だけを書く
- 5 技: 体験版39組 × ランク1〜3。id は `jk:<種類>:<ランク>`。`/^wa:/`・`/^w[qa]:/` で武器の技を見分けている所(`beatQuestTechPlain`・`beatQuestArmBegin` の `m.techs`/`saved`・オート・絵)を全部見る。`from:'arm'`・`form`・`jkt` を持たせる
- 6 たまる物の印: 2案を写真で

## 試して駄目だった事

- `BEAT_QUEST_RESET_KEYS` の中に条件つきで足すと、名簿の検査が文字を拾い損ねる → 別の `beatQuestResetKeys` に分けた
- 結果の画面で、4種類持ちを2列にすると320幅で重なる → 1行ずつの形にした
- **ビルドは約2分20秒**。裏で回し、終わってから撮る(途中で撮ると古い版が写る)
