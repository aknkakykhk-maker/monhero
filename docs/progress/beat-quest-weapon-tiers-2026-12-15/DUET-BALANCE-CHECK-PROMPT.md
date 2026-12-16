モンスターヒーローのビート部の仕事をお願いします(クロードデュエットへ・2つ目の頼み)。前に頼んだ3つ(段の印を外す・武器の詳しい窓・装備と技の総点検)とは別の PR にしてください。

■まず読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 社長の決めごと: node tools/ctx.js decisions beat を打って読む(台帳の全文は開かない)
- 外の目の点検報告(チャッピー作・これを確かめる): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/review-balance-weapons.md
- 武器の設計: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-weapon-tiers-2026-12-15/PLAN.md
- 測る道具: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/beat-quest-weapon-tier-table.js と https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/beat-quest-run-length.js
- 開けなかったら、作り始めずにそう言う

■仕事: 点検報告の指摘を1つずつ確かめる(提案を正解としない)
1) 指摘ごとに、式の検算と測る道具で「本当/一部本当/違う」を決める。
2) 道具が指摘のとおり今の実際の装備(その子の技2つ+武器の技・形の傾き・狙われやすさ・★・サブ武器・防具)を通っていないなら、まず道具をそう測れるように直す。測り方を本物に寄せる直しで、検査の合格線は変えない・検査を消さない・緩めない。
3) 結果を docs/progress/beat-quest-weapon-tiers-2026-12-15/BALANCE-REVIEW-CHECK.md にまとめる: 指摘ごとに「本当か・測った数字(何回測ったか)・直す案(数字まで)・遊びへの影響の大きさ」。大事な順。
4) 本当だった物のうち、社長の決めごとに沿い、保存データとランキングに触れない直し(例: 山場の敵のレベルの引き継ぎ・支援の手を経験値に数える・回廊の上限を越えた抽選を下の段へ戻す)は、同じ PR の別コミットで本体(monster-hero/src/parts/*.jsx)を直してよい。直したら node tools/build.js と node tools/run-checks.js --changed を通し、直す前と後の勝率を資料に書く。
5) ランキングの点(週ボスの撃破後の点・上限)と保存データに関わる物は、直す案を書くところまで。本体は触らない。

■社長の決めごと(前提)
- 強さの差は小さく。段の差もレベルの差も微差。伸びの中心は強化(+と★)
- 武器を持つと「少し強い」くらい。劇的な強化にしない
- 物語は1章ごとに3段、ごく低い確率で+2段まで。無限回廊の上限は「クリアした章の上限+2段」
- 形ごとの役割(火力・速攻・タンク・会心・平均・精密・サポート・回復・弱体・連打)は PLAN.md の §14 のとおり
- その子自身の技は初めの2つ。ほかは武器から。サブ武器の枠はレベルで0→3
- 体験版は止めたまま(BEAT_QUEST_RELEASE は false のまま。変えない)

■絶対に守ること
- 保存キー(mh_*)の名前・意味を変えない・消さない。ランキングの表や送信に触らない
- 新しいワークフロー(yml)を作らない。検査を消す・飛ばす・緩めることをしない
- コミットはすべて日本語。会話も日本語
- 自分ではマージしない

■GitHubへ置く
枝 claude/duet-balance-check を main から作り、コミットして PR を出す(題: ビートクエスト: バランス点検の確かめと直し)。PR の説明に「確かめた結果の要約・本体を直した所・直す前と後の数字・残した案」を書く。main へ直接は入れない。終わったら PR のリンクを見せる。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。バランス点検の確かめと直しの PR を出しました。
PR: (PR のリンク)
資料: docs/progress/beat-quest-weapon-tiers-2026-12-15/BALANCE-REVIEW-CHECK.md
本体を直した所: (一覧)
残した案(ランキング・保存データ): (一覧)
お願い: 確かめてマージ。ランキングに関わる案はミハリへ。
---
