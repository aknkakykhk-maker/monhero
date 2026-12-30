# 窓口へ：第4話50%・5回以内の勝率の独立実測

## 社長向けのまとめ
- #11309 最新 `572dd55d` は正式CI 559/559合格。ただし5回以内の勝率は計算上の推定で、実際の再戦回数を数えていなかった。
- 同じ40組・同じ種・同じ育成・同じ再戦を数え直すと、ライガーが24/40（60%）、目安32/40（80%）に未達。
- 窓口へ：正しい集計で確認し、合格線を変更せず対応の判断をお願いします。ゲーム本体・検査の正本・公開状態は変更していません。

[PR #11309](https://github.com/aknkakykhk-maker/monhero/pull/11309) ｜ [検査結果](https://github.com/aknkakykhk-maker/monhero/actions/runs/52683122878) ｜ [検査の111–114行](https://github.com/aknkakykhk-maker/monhero/blob/572dd55d6a9e10df989a0bd95e3bd69ae903fb88/tools/mode/beat-quest-force-check.js#L109-L114) ｜ [実際の再戦ループの87–98行](https://github.com/aknkakykhk-maker/monhero/blob/572dd55d6a9e10df989a0bd95e3bd69ae903fb88/tools/mode/beat-quest-trial-balance.js#L87-L98)

## 独立実測
5回以内に初めて勝った組を、既存の15回までの再戦ループの中で数えた。追加戦闘なし。第4話の計40組、成績50%、`--gear std --drops --ex 1 --grow 3` と既存の乱数・進行はまったく同じ。窓口の最新コミットと、測定に使う28ファイルすべてのGit blob SHA一致を確認したうえで、手元の写しの集計と出力だけを足した。正式CIの結果とは区別する。

|相棒|1回目|2回目|3回目|4回目|5回目|5回以内|15回とも未勝利|現行の推定|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|モッチー|40|0|0|0|0|40/40 (100%)|0|100%|
|ライガー|14|5|3|1|1|24/40 (60%)|11|88.4%|
|スエゾー|29|7|2|0|0|38/40 (95%)|0|99.8%|

現在の `1 - (1 - trained.wins / 40) ** 5` は初戦の平均勝率からの推定。隊ごとに強さの違いがあるため、各組の5回以内の実際の成否とは一致しない。ライガーの例では緑になるが、実測は未達。

再現：手元のコピーの `beat-quest-trial-balance.js` で row に `firstWins: Array(15).fill(0)` を追加、`R.tries++; won = x.win;` の間に `if (x.win) R.firstWins[a]++;` を追加、`--fourth-json` に `firstWins: r.firstWins, within5: r.firstWins.slice(0,5).reduce((a,b)=>a+b,0), stuck:r.stuck` を出力。通常の挙動は同一。

```sh
for pick in Mocchi Tiger Suezo; do
  node tools/mode/beat-quest-trial-balance.js --fourth-json --pick "$pick" --eps 4 --gear std --drops --ex 1 --camps 40 --rates 50 --grow 3
done
```

窓口へのお願い：50%は各相棒40組中32以上を実測で判定する形にし、60%初回9割以上、80%初回全勝はそのまま維持。第4話の未達をどう直すかは担当と社長の決めに沿って判断。第2章の別作業と競合しないよう、#11309は現状下書きのまま。ぽっけはゲームの性能・合格線・保存・公開を変更していません。iPhone実機未確認。
