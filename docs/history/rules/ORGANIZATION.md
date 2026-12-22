# 組織と仕事の割り振り

部ごとの手引き(受け持つファイル・入口の関数・検査・決まり)は [`docs/depts/`](../../depts/README.md)。新しい会話の作り方とモデルは [`MODEL_ROUTING.md`](../../rules/MODEL_ROUTING.md)・[`SESSION_HANDOFF.md`](../../rules/SESSION_HANDOFF.md)(2026-11-11)。

■組織(2026-10-27 社長「ある部署の中に社員を増やして仕事の割当させないと部署が多すぎてよくわかんないことになる」)
窓口(統括部長モンヒロくん session_0113GBaCCe57vnmvsZ6f3TFr)は、部長と社長室とだけ話す。部長が社員に仕事を割り振り、社員の報告を集めて窓口へ上げる。

| 部署 | 部長 | 社員 |
| --- | --- | --- |
| カード部(MFバトルカード) | ソランドくん session_01Nd9mE4xnf4BvZF8ia7G4BZ(ソラシドのコピー。遊ぶ人の目で見る部長) | デッキくん session_01Tst6Rt9k8EXY37zQwwbdzd(前の部長。混血・台詞・277)/リプレイくん session_01Jw9U7KFaeYk5R5oQRLpu1c(ランキング・戦績)/ブレイブくん session_01JVCTL76hMSV1TP5Z9RMnui(対戦画面の見た目)/ツナグくん session_01SG4ZP7u89w7hsJ8zpmSyhY(マルチの新機能)/パックくん session_013UUeQXE9ZnXG7KQNCuXiUJ(新しいカード)/ミカエシくん session_01KGELHQvX5nDVyGHALsmxmQ(過去の対戦を見る)/ナガメくん session_01DkCfFVPA26NohVsXjxrigt(観戦)/テンケンくん session_01B3iViypMktdDvDja3N9zkX(全カードの総点検)/フキダシくん session_01Ns7khAXWwVrLT2GCnDK3Yy(助手の台詞)/ルールくん session_01M4gcAd7eVGyDESAmhky57B(混血とルール)/前カード部長 session_012m5VoUqjgBCRCgiVyjdYiB(割り振りは部長) |
| バトル部(モンヒロバトル・Tier の研究) | ジンくん session_01VKmd8sYDuhtmYMJMz95MDp | セコンドくん session_01VKTcSbgZtBChiibCjAYVgW/レフェリーくん session_013j3vPELgtDfDhHcSzW81PR/アリーナくん session_01GC6TmQQkN6wfT4a8EymrPz/ダイスくん session_01DT3gL9ZEpezajUTxh9fEfB(元 研究所) |
| ビート部(モンヒロビート・助手の台詞) | テンポくん session_01SG7SEGSmUcyxyymHyDVipd | オンプくん session_01WaDzrhPE2Q6PDmeAgFPTwG/カゲくん session_01CDD9oDTcNPzYzw1txYJndF/リバースくん session_01DfgZpuPHnVgxrwQiurqUQ1/マクアケくん session_01JgrcvWE4GJff7cTHDPoecb |
| モンスター部(図鑑・モンスターの絵・新モンスター・染色) | ズカンくん session_01UuhN9L3PoQXeR6w3rggzQq | ソメくん session_01FMnScf6fx7a1Bakahouj7w(実装済みのモンスターの染色マスクの見直し) |
| 開発部(HOME・マーケット・育成・顔アイコンの仕組み・設定・ヘルプ・デバッグ・検査・速さ) | クラフトくん session_01VRYhgmPT7CS6iFeyRbpz1p | ツギハギくん session_013rpgaeX66wEHCjGJsdfzpK(設定・ヘルプ・お知らせ・プロフィール・デバッグ・検査の道具)/ハヤテくん session_0133K7pRryaJnSb2Yk3oQtoh(速さ)/ドライバーくん session_01QSmyXKq2qGHrvHDTCv2h2g・ストックくん session_0169T9CNRwoH1QW1vKpEsUy5(元 修理部。メモリ・発熱・落ちた検査)/ガードくん session_012TESL6HTwLnNNvrMJLnHAN(元 守り部。保存データとランキングの見張り)/ピンセットくん session_01SPwyyGL5vwYvuDU9Bzts2t・ヤスリくん session_01Wyn2J3kuKNp9MmbffDj3oc(元 修理部) |
| 社長室(窓口の直属) | — | カゲあつくん session_01RcNXDm6emVPx3VRAzHb32e(社長の分身。仕事を見つけて部長に頼む。直さない)/ダメダシくん session_013PjVKh5sdbiJbni1W5pZhr(見つけて一覧にする。直さない) |

■部長の仕事
・窓口・社長室から来た仕事を、社員に割り振る(自分で持ってもよい)。だれが何をしているかを docs/progress/<部署>-board.md に表で持つ
・社員の報告(PR番号・更新履歴の文案・社長に聞くこと)を集めて、まとめて窓口へ上げる
・社員が止まっていたら、次の仕事を渡す。部署の中で同じファイルがぶつからないように分ける
・社員が足りなければ、窓口に「社員を足してほしい」と言う(窓口が作る)
■社員の仕事
・部長から仕事を受け、報告は部長へ送る(窓口へ直接は送らない。急ぎの事故・SQL・社長に聞くことは、部長と窓口の両方へ)
