# モンビー難易度｜HARDの試遊優先順（12/21）
- 3y3s HARDを速度演出ON/OFFの追加候補にする。実スコアと計算は同じ方向だが、Lvを2上げる根拠にはまだならない。
- メガロバニア サンズ戦 HARDは速度演出なし。別の難しさを調べる候補とし、速度演出の係数に混ぜない。
- 配信Lv・譜面・判定・ランキングは変更なし。今ここで決めてほしいことはなし。

| HARD | 現行 → A / Bの試算 | 実スコア（近いLv帯との満点比の差） | 次 |
| --- | --- | --- | --- |
| 3y3s | 22 → 24 / 25（478頭中225頭が演出影響の候補） | 直近5 IDがすべて低く、中央値−3.53ポイント。別の匿名ログでは演出影響の頭のMISS 3.33%、非影響1.12% | 速度演出だけON/OFFで叩き比べ。2つのデータは別集団で、全曲から候補を拾った後の探索結果 |
| メガロバニア サンズ戦 | 20 → 20 / 20（速度演出なし） | 長期8 IDで中央値−1.49ポイント、別ログのMISSは対照とほぼ同じ | 通常の配置や難易度表示を別枠で試遊する。速度演出OFFとの比較で差を説明しない |

既存[試遊キット](level-scrollfx-proposal-20261221-pocke_v2/trial/README.md)はMASTER用のまま。HARDに追加するときは実際のHARD描画から対象を固定し、MASTERの時刻とノーツ番号を流用しない。3y3s HARDは曲時計97.852秒と98.088秒の集計箇所を探す起点とし、判定直前300msの速度差・グループ別除外を調べて同一TAP/FLICK頭と等速の対照を事前登録する。225頭は試算全体の影響数であり、そのまま試遊の採用数ではない。対象を固定して機械のON/OFFで同一判定を点検してから、同一端末・持ち方・判定調整・速度でON先/OFF先を半数ずつに分け、同じ参加者内のMISS差・DOWN率を別々に見る。対象IDの確定、人による試遊、iPhone実機は未実施。

[試算の元表](level-scrollfx-proposal-20261221-pocke/all-levels.csv)／[実スコアの照合](level-score-evidence-20261221-pocke.md)。[既存の決め](https://github.com/aknkakykhk-maker/monhero/blob/c7146bd3f812746023be4b40233f7b42bcefa0a1/docs/progress/handoff/battle-2026-11-28c.md)どおり地上側の自動算定とHELLのLAMIA相当は別扱い。[曲に合わせた既存演出](https://github.com/aknkakykhk-maker/monhero/blob/c7146bd3f812746023be4b40233f7b42bcefa0a1/docs/progress/handoff/beat-2026-12-06-canvas.md)も維持する。
