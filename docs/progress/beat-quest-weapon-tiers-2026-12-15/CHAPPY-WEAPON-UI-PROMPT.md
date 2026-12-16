スマホのカードバトルゲーム「モンスターヒーロー」の中の音楽ゲームの冒険「ビートクエスト」の、武器まわりの仕事を3つお願いします。前に頼んだ「バランス点検の確かめと直し」のプルリクエストを出し終えてから始めてください(同じファイルを触るので)。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- ビート部の手引き: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/depts/beat.md
- 見た目の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/SKILL.md
- 武器の設計(§14 が形ごとの役割と傾き): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-weapon-tiers-2026-12-15/PLAN.md
- 技の覚え方: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-weapon-tiers-2026-12-15/TECH-LEARN-PLAN.md
- 武器の計算と技の表: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-weapon.jsx
- 装備と武器の画面: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/80-screen-rhythm-quest.jsx
- 開けなかったら、作り始めずにそう言う

■仕事(1つずつ別のプルリクエストに)
1) 武器の札から「○段」の表示を消す(社長「段表示はいらない。強さとかで位わかる」)
- 持ち物・装備の枠・武器を選ぶ欄・鍛冶場の、武器の札の右下の「○段」を消す
- 強化(+)と★の表示はそのまま残す

2) 「武器の詳しい窓」を作る
- 武器を選ぶ(持ち物・装備の枠・鍛冶場から)と開く窓
- 上に名前・絵・レア度の枠の色・役割と傾き(例「火力型 攻撃+3%・素早さ−10%」)。段の数字は出さない
- 技の枠を1つずつ(通常・固有・形の技・添えの技・伝説の技): 名前・技の段と★・短い効き目の説明(例「回復30%・2ターン少しずつ回復」。敵の数字は出さない)・熟練の細い棒(次の段まで)・まだ開いていない枠は開く条件
- その武器を持ったときのステータスの変化(攻撃 580 → 597 のように。メインとサブで違うなら分ける)
- 効き目の説明文は技の効果の表から作る(手で書かない)。プレイヤー向けの言葉にする(作業の言葉・内部の名前を出さない)
- 見た目の決まりに従う(絵を主役に・飾りの絵文字やグラデーションを足さない・幅320でもはみ出さない)

3) 装備と技の総点検
- 武器を持てる子それぞれについて、持てる形(2〜3種)・その子自身の最初の2つの技・形×段ごとに武器から入る技が、そろっているかを全部調べる(抜け・重なり・名前と中身のずれ・使えない技が出る組み合わせ)
- 見つけた物は直し、調べた道具は tools/mode/ に検査(node で動く .js)として残す

■絶対に守ること
- 保存キー(mh_*)の名前・意味を変えない・消さない。ランキングの表や送信に触らない
- monster-hero/src/game-system.jsx と game-system.compiled.js は生成物なので手で直さない(クロードが作り直す)。直すのは monster-hero/src/parts/*.jsx
- .github/ のファイルを作らない・変えない。検査を消す・飛ばす・緩めることをしない
- ビートクエストは公開の印を切ってお休み中(BEAT_QUEST_RELEASE は false のまま)。更新履歴とヘルプは書かない
- 書く文とコミットメッセージは日本語

■GitHubへ置く(コードを含むので main へは直接入れない)
リポジトリ aknkakykhk-maker/monhero に、main から枝を作ってコミットし、main 向けのプルリクエストを出す。枝と題:
- chappy/weapon-tier-badge「ビートクエスト: 武器の札から段の表示を消す」
- chappy/weapon-detail「ビートクエスト: 武器の詳しい窓」
- chappy/weapon-tech-audit「ビートクエスト: 装備と技の総点検」
説明に「何を変えたか・どこを見ればよいか」を書く。マージはしない。終わったらプルリクエストのリンクを見せる。置けなかったときだけ、ファイルを渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。武器まわりの3つのプルリクエストを出しました。
PR: (段の表示を消す・詳しい窓・総点検、それぞれのリンク)
見る所: (画面のどこが変わったか)
総点検で見つけて直した物: (一覧)
お願い: build と検査を回し、390×844 と 320×568 の止め絵を撮って社長に見せてからマージ。
---
