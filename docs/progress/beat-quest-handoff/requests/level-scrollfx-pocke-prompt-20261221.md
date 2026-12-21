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

■先に、譜面に関わる決まりと道具を全部学んでください(社長「譜面関係の全てのデータを学習させて」)
読む順番のおすすめ。全部 main の物です(開けなかったら、そう言ってください)。
1. 譜面の道具の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/CLAUDE.md
2. 新曲の手順(譜面の作り方・難易度の割り振り・Lv. の狙い方・手の決まり・流れの速さ 6-3・チェインスライド): https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/rhythm-song-add/SKILL.md
3. 譜面を描く道具の地図: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/CHART_DRAWERS.md
4. 譜面の生成ツールの歩み(Rev.38 など・前後の比べの絵つき): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-chart-tools/README.md ・ https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-chart-tools/REV38.md ・ https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-chart-tools/REV38-HELL.md ・ https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-chart-tools/NEXT-PLAN.md
5. 手の決まり(指が届くか・持ち替え・交差): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-chart-hand-rules.js
6. 譜面の点検(社長が「理不尽」と言った物を見つける): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-chart-audit.js
7. Lv. の計算: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-chart-level.js ・ https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-hell-level.js ・ https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-level-combined-report.js
8. 流れの速さの演出の良い例・悪い例: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat/scroll-fx-good-bad-2026-12-05/README.md ・ 検査 https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-scroll-fx-check.js
9. 社長の決めごと(ビート部・譜面に関わる行を窓口が抜き出した物):
   - ビート部の決めごと: https://github.com/aknkakykhk-maker/monhero/blob/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/level-scrollfx-learn-20261221/beat-decisions.md
   - 台帳から「譜面・ノーツ・HELL・Lv.・流れ・スライド・長押し・空中」を含む行の全部: https://github.com/aknkakykhk-maker/monhero/blob/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/level-scrollfx-learn-20261221/chart-decisions-all.md
10. 曲と譜面のデータ: monster-hero/data/rhythm-mode.js(約8.6MB)。全部は読まず、比べたい曲だけ取り出す。手本の6曲とボス曲は必ず見る。
11. 前にぽっけが作った DEINOS PHAINEIN の読み取りと HELL 試作: https://github.com/aknkakykhk-maker/monhero/blob/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/deinos-phainein-reference-20261221-pocke.md ・ https://github.com/aknkakykhk-maker/monhero/blob/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/deinos-phainein-pocke-hell91-confirmed-20261221-1633.md

学んだあと、案の頭に「学んだ物の一覧と、案に効いた決めごと(台帳の行の番号)」を書いてください。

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
