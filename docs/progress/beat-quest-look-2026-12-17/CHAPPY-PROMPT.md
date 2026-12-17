スマホのカードバトルゲーム「モンスターヒーロー」の中の音楽ゲームの冒険「ビートクエスト」の、**見た目の作り直し**をお願いします。社長の言葉は「全体的にAIじみた見た目が嫌だからそれを全部直させて」です。範囲はビートクエストの画面全部で、進め方は「先に1画面で見本を作り、社長がよいと言ったら残りを一気に」です。

今回は**見本の1画面だけ**を作ってください。残りの画面は、社長の OK のあとで別に頼みます。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- ビート部の手引き: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/depts/beat.md
- 見た目の決まり(とくに「0b. AIっぽさをなくす(柱)」): https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/SKILL.md
- 見た目の決まりの部品と例: https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/PARTS.md と https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/EXAMPLES.md
- 戦いの画面: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-battle.jsx
- 冒険の画面(入口・地図・装備・持ち物・鍛冶場など): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/80-screen-rhythm-quest.jsx
- 装備の窓: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-gear-ui.jsx
- 開けなかったら、作り始めずにそう言う

■見本にする画面: 戦いの画面(1つだけ)
- ビートクエストでいちばん長く見る画面なので、ここで方向を決めます
- 「AIっぽい所」を見た目の決まり 0b のとおりに置きかえる。例:
  - 同じ形の札が並ぶだけ・どこも同じ太さの枠と影 → 絵(味方・敵のモンスター)を主役に大きく、文字と飾りを減らし、大小の差をつける
  - 飾りの絵文字・どこにでもあるグラデーションや光 → 外す
  - 「タップで詳しく」のような説明の文 → 外す(押せる物は形で分かるように)
  - ボタンは板のボタン・はんこ/ランプの切り替えなど、ゲームらしい形にする
- 遊び方・数字・効き目・技の並び・押したときの動きは変えない(見た目だけ)
- 幅 320 でもはみ出さない。縦長(390×844)と横画面の両方で崩れない

■絶対に守ること
- 保存キー(mh_*)の名前・意味を変えない・消さない。ランキングの表や送信に触らない
- monster-hero/src/game-system.jsx と game-system.compiled.js、monster-hero/game/*.js、index.html は生成物なので手で直さない(クロードが作り直す)。直すのは monster-hero/src/parts/*.jsx だけ
- .github/ のファイルを作らない・変えない。検査を消す・飛ばす・緩めることをしない
- ビートクエストは公開前(BEAT_QUEST_RELEASE は false のまま)。更新履歴(monster-hero/data/changelog.js)とヘルプは書かない
- 画像を新しく作る必要があれば、作らずに「こういう絵があるとよい」と書き出すだけにする
- 書く文とコミットメッセージは日本語

■GitHubへ置く(コードを含むので main へは直接入れない)
リポジトリ aknkakykhk-maker/monhero に、main から枝 chappy/bq-look-battle を作ってコミットし、main 向けのプルリクエストを出す。題は「ビートクエスト: 戦いの画面のAIっぽさをなくす(見本)」。
説明に「何を変えたか(前→後)・どこを見ればよいか・ほかの画面に広げるときの決まり(色・枠・ボタン・字の大きさ)」を書く。マージはしない。終わったらプルリクエストのリンクを見せる。置けなかったときだけ、ファイルを渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの戦いの画面の見た目の見本のプルリクエストを出しました。
PR: (リンク)
変えた所: (前→後の一覧)
ほかの画面に広げるときの決まり: (色・枠・ボタン・字の大きさ)
お願い: build と検査を回し、前と後の止め絵(390×844・320×568・844×390)を並べて社長に見せる。社長の OK のあとマージし、残りの画面(入口・地図・装備・持ち物・鍛冶場・結果・オープニング)を同じ決まりで頼み直す。
---
