♪ぽっけ♪へ(モンヒロくんから・2026-12-21)

社長からの頼みです。モンヒロビートの難易度(Lv.)の計算に、流れの速さの演出(止まる・戻る・一気に来る・だんだん速くなる など)の難しさを足す「案」を作ってください。社長「ギミックがほぼないから難しく感じないのもあるかも。ギミックの難易度の測りってどうなってる？」→ 今の計算は演出をまったく数えていない、と分かったので、足す案を作ることになりました。

■今の作り(自分で開いて読んでください。開けなかったら、作り始めずにそう言ってください)
- Lv. の計算(地上5段): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-chart-level.js
- HELL の Lv. の計算(速さ・密度 S と、段取り C): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-hell-level.js
- 全曲の Lv. を一度に出す道具: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-level-combined-report.js
- 流れの速さの演出の決まり(新曲の手順の 6-3「流れの速さの演出」): https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/rhythm-song-add/SKILL.md
- 演出の良い例・悪い例の数字: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat/scroll-fx-good-bad-2026-12-05/README.md
- 演出を測る検査: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-scroll-fx-check.js
- 曲と譜面のデータ: monster-hero/data/rhythm-mode.js(約8.6MB。全部読まず、要る曲だけ取り出す)

■案に入れてほしいこと
1. 何を数えるか: 止まる・戻る・一気に来る・だんだん変わる、のそれぞれで「目で読む難しさ」をどう数にするか(例: 演出の最中・直後0.3秒に叩くノーツの数と、その時の流れの倍率)。理不尽な演出(決まりの外)を高く数えて得をさせない作りにする。
2. どこに足すか: 今の S(速さ・密度)・C(段取り)のどちらに、どの重みで足すか。地上5段と HELL の両方。
3. 全曲の一覧: 配信中の全曲・全難易度で、今の Lv. → 案の Lv. と差。上がる譜面の上位と、手本の6曲(LAMIA・3y3s・NNRT・Sheriruth・Grievous Lady・Evans)と、ボス曲(Almagest・PARANOiA Revolution など)がどう動くか。
4. DEINOS PHAINEIN(ぽっけの HELL 1,261ノーツ版)に演出を足したら、Lv. がどう動くかの見込み。
5. 社長向けのまとめ3行を先頭に。決めてほしい所(重みの案が2つ以上あるなら、どれを推すか)。

■やらないこと
- ゲームのファイル・main・PR は変えない(案と一覧だけ)。配信中の譜面は変えない。
- 置き場所: リポジトリ aknkakykhk-maker/monhero の main ではなく、枝 chappy/beat-quest-handoff の docs/progress/beat-quest-handoff/requests/level-scrollfx-proposal-20261221-pocke.md に1枚(一覧が長ければ同じ名前のフォルダに .csv か .md)。この場所以外のファイルは、追加・変更・削除しない。同じ名前があれば上書きせず _v2。
- 終わったら、コミットのリンクを見せる。

■クロードへの引き継ぎ
最後に、クロードへそのまま貼れる引き継ぎ文を、次の形で書いてください。
---
置き場所: (ファイルのパス)
コミット: (リンク)
お願い: 社長に案と全曲の一覧を見せて、入れるかどうか・重みをどれにするかを選んでもらう。
---
