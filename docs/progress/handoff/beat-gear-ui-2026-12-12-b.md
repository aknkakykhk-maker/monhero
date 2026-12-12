# 引き継ぎメモ: ビート部 ビートクエストの装備まわり その7〜(2026-12-12 テンポくん・2本目)

前のメモ `beat-gear-ui-2026-12-12.md` の続き。次の会話は CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat` → 前のメモ → このメモ →
`docs/progress/beat-quest-astra-2026-12-12/VERIFIED.md`(アストラの資料の確かめ・数字の点検の4件)の順に読む。

## この会話で出した PR

| PR | 中身 | 状態 |
| --- | --- | --- |
| #9738 | その7: マスモンの覚醒(表 `BEAT_QUEST_AWAKE`・保存に `awake`/`soul`/`keeper` を足す・覚醒の画面・止め絵 32〜37) | ミハリ OK(bc88c475)。main を取り込み直した head は 63d8487b(取り込みだけ)。見回り係がマージする |
| #9739 | アストラの資料の確かめ(道具 `tools/mode/beat-quest-astra-check.js`・`VERIFIED.md`) | main |
| #9740 | 数字の点検の4件の直し(防ぎは割る形で上限1.5・攻撃の足し算は +140% まで・経験値は章の基準38×成績・`balance-sim.js --plan` が回る) | main(gate「要らない」) |

## 装備の公開の印を入れる前の宿題(ミハリの指摘・#9738)

1. **覚醒の素材(覚醒の魂・番人の石)の入手先が無い。** 設計書 §A-7: 魂 = 週替わりボス(週3つまで)・石 = 深層の番人(10階ごと)。素材の数(段1 = 魂3・石1 / 段2 = 魂6・石2)も仮
2. **覚醒 Lv70 のボスへの与ダメが、ランキングの上限 50万に近い。** 上限の見直しは点数の SQL の変更が要る。SQL の本文は部で書いて窓口へ渡す(こちらからは流さない)。まだ書いていない。数字の点検(`balance-review.md`「ランキングの余裕」)の試算も合わせて見る

## 残り(上から)

1. #9738 がマージされたら: 継承の画面の下の空き(受ける装備の絵を大きく)
2. アストラの資料②`received/inscriptions-legends-sets.md`(刻印4つの式・伝説24・セット12・継承後の倍率)を今の式と設計書に突き合わせる。頭の「刻印の式」しか読んでいない
3. 数字の点検の残り(第1章の難しさ・ランキングの上限・後半章の試算・限界突破で刻印が増えない)
4. 窓口の判断待ち: 攻撃の固有効果との掛け合わせをどこまで許すか・刻印に強化と進化を掛ける形を設計書どおり(★は +10%)にするか・アストラの長い名前11個を短くする案(`VERIFIED.md` §1)・#9740 にあとからミハリの確認を入れるか
5. 前のメモの「まだ無い物」(セットの線と保存・落とし物の札の刻印・拾う瞬間の演出・横画面の止め絵)

## 気をつけること(足した分)

- 同じファイル(`39-beat-quest-turn.jsx`・`39-beat-quest-gear-ui.jsx`・`80-screen-rhythm-quest.jsx`)を触る PR を2本並べると、先のマージで後の PR がぶつかる。`node tools/merge-main.js` → 生成物(`game/10-core.js`・`index.html`)は main 側を取り(`git checkout --theirs`)→ `node tools/build.js` → `git add -A monster-hero` → `node tools/merge-main.js --continue`
- 隊員の Lv は `beatQuestLevelOf(m.exp, m.aw)`(覚醒の段を渡す)。`m.aw` は `party.awake` から写した物(表が正)
- 経験値の式を変えたので、`balance-sim.js` の「遠征の回数で届く Lv」は 50遠征で Lv10。章の基準は第1章の 38 だけ(章が本体に入ったら `BEAT_QUEST_EXP.runBase` を章ごとに)
- 撮る道具 `beat-quest-gear-shots.js` は覚醒の場面(32〜37)まで撮る。全部で約3分
