# 引き継ぎメモ: ビークエくん128(ビートクエストの公開前点検の直し・2026-12-26)

窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx / 確認の担当は窓口に聞く(ミハリ34 session_0113GBaF7BkBhtAdcQQFo4z3 は、最後に送った時は止まっていた)。
読む順: CLAUDE.md → docs/depts/beat.md → このメモ → 126のメモの表(枝 claude/beat-quest-126-memo-1226)→ 報告書(枝 claude/codex-beat-quest-review-20261226)。この枝は main へ入れない。

## 目的

ビートクエスト体験版の公開の前に、点検で見つかった所を1つずつ別のPRで直す。公開の印は切のまま。

## 出したPR(どちらも社長の写真OK済み)

| PR | 中身 | 残り |
| --- | --- | --- |
| #11012(枝 claude/beat-quest-yokoku-128・d27adeed) | ③⑥ 予告と記録の数字 | CI 全部成功・確認OK。束78(#11010)が main に入ったら取り込み(tools/mode/beat-quest-measure.js がぶつかる: 書き出しの並びに beatQuestHurtOf を足した行。両方残す)→ ビートクエストの検査 → 差を確認の担当へ → マージ係へ |
| #11018(枝 claude/beat-quest-day-wins-128・2a95be52) | 周回の連勝 →「今日の勝利」 | CI はこれから。保存の形に触れたので確認の担当が要る(**まだ頼めていない**)。そろったらマージ係へ |

## 残りの仕事(窓口が決めた順)

1. **手加減**(初めての戦いだけ)… 形は社長・窓口のOK済み。勝てる割合の計算も済み。中身は窓口への便だけにあり、PR・コミット・検査のコメント・資料に書かない。強さに関わるので別のPR
2. **⑤ 説明の文** … 枝 claude/beat-quest-setsumei-128(9d35c2586)に途中の1コミット。#11012 の上に積んである(#11012 が main に入ったら main を取り込む)。下の節
3. ①② … 枝 claude/beat-quest-retry-127。記録のPR(127が持つ)が main に入ったら main を取り込み、検査 → PR
4. ④⑦⑧ … 126の表。④は 80-screen-rhythm-quest.jsx の .bqr-detail-paper・.bqr-detail-facts に明るい地を直に付ける。⑦は入口の BeatQuestStatRow に、戦いの計算の数(beatQuestForceTeam(q.party, hubGear) の隊員。総合力の画面も同じ物)を渡す。⑧は修行の札の「最初の曲：…／2回目からは毎回変わります」(80 の data-beat-quest-train-song)。先読みが間に合わない時は別の曲になる(39-beat-quest-song-pick.jsx の beatQuestSongTake)。窓口の決めは「注意書きを足さず、字を減らすか実際に合わせる」
5. 小さい物: 技の場面の間にキーボードや読み上げで「ガッツをためる」を押すと「成績 undefined%」(39-beat-quest-battle.jsx の BeatQuestScene・39-beat-quest-aura.jsx の BeatQuestPlainHit)
6. 作った武器の装備ランクが章で上がらない件(急がない)。体験版(第1章)の強さが1つも変わらない事を検査で示せる時だけ直し、変わるなら直さず窓口へ。中身は窓口の便
7. バックアップの復元の小さい直し(monster-hero/data/mhsave-backup.js)。記録のPRの後・別のPR。起こし方は窓口か確認の担当の便(ここに書かない)

## ⑤ の途中(枝 claude/beat-quest-setsumei-128)

入れた物(計算の検査 ex・arm・combo・support-result・turn・predict・talent・tech-effect は OK。**画面はまだ一度も見ていない・写真もまだ**):

- 武器: beatQuestArmFxNow(戦いと説明が同じここを読む)/ beatQuestArmRows(成績95・80・60%・それより下の数と、続くラウンド)。「効果」の窓は、武器の技の時にこれを並べる(前は「追加効果なし」)
- EX: 31種の say・up を書き直し(26字・18字まで)。beatQuestExSay(部品, 成績)= 今の数字の文、beatQuestExNow(戦い, 撃つ並び)= 撃つ前の板に出す数。組と部品を決める所を beatQuestExPartsOf に寄せ、撃つ計算と同じ物を読む
- 笛など: beatQuestArmApplyLog が戻ったライフ(hl)と復活(rise)を記録へ。記録の文は beatQuestFxWords。「+0・」は出ない

残り:

- 新しい検査: 20種 × レア度 × 4つの成績で、beatQuestArmRows の数と beatQuestArmApply の結果が合う / 31種 × 4つの成績で beatQuestExSay と beatQuestExRun の結果が合う / 武器の say と、125の短い字(beatQuestArmShort。#10998 の続きの枝 claude/beat-quest-yougo-1226)の数が表と合う / 笛の記録。書き出しは beat-quest-measure.js に足す
- 画面を4つの大きさで見る。心配な所: 撃つ板(.bqx-p .now)の高さ(3体の時)、「効果」の窓の長さ、合計の札で支援の名前が長い時
- 前後の写真 → 窓口 → OK → PR

125(session_0113GBaBt4NdchNhdjQqXBbW)との決め: EX の文は全部こちら・武器の短い字は125。「倒せる?」→「撃破？」、「危ない」→「危険」、「倒される」→「倒れる」は125の枝。区切りは全角の「：」、「1体あたり」「被ダメージ予測」「クリティカル時：最大」。
124(session_0113GBaBgNAfJdMCVNcKdUpB)から: 敵の記録には後から l.tl が付く(「不屈」の文が読む)。beat-quest-talent-check を、こちらの直しの後にも回す。

## 試して分かった事

- 検査 run-checks.js --changed は11〜18分。回している間は src を直さない(次の直しは手順の文に書いておき、終わってから当てる)。4組で同時に回すとメモリが足りなくなり、boot/asset-storage-check.js がたまに落ちる(1本なら通る)
- visual-compare-check.js は --help が無く、いきなり全部撮り始める(20分以上)。CI が大きさごとに回すので、手元では要らない
- 組み立ては MH_SITE_SOURCE_DATE_EPOCH=<秒> を付けて約80秒
- 保存の武器の記録 mh_beat_quest_weapons_v3 は中身が v:3 でないと使われない(写真の道具で周回の画面が出ない時はこれ)
- 戦いの画面で読む見た目の決まりは、39-beat-quest-auto-ui.jsx では「.bqq-pr .day」の行のあたりまで。その下の @media の並びは、戦いの画面では読まれない

## 道具(kit/ は126・127の枝の物に足した分)

- kit.js … OVER=<版の置き場> を付けると、その版の配信物で開く。main の版と直した版を別々の置き場に控えて、前後を同時に撮れる(控える物: game/・index.html・version.json・tailwind.css・asset-manifest.json・game-system.compiled.js・data の *-body.js と *-list.js)
- p36.js <出力先> <名> <幅> <高> … 味方の番の予測・効果・敵の全体の技・合計の札 / pday.js … 話の画面・勝ち・ボス・結果・負け。並べるのは cmp.py・cmpd.py(道は /tmp/bq/ に直してある)
