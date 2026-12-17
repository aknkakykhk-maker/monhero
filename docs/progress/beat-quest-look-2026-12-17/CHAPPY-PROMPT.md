スマホのカードバトルゲーム「モンスターヒーロー」の中の音楽ゲームの冒険「ビートクエスト」の、**見た目の作り直し**をお願いします。社長の言葉は「全体的にAIじみた見た目が嫌だからそれを全部直させて」「レイアウトとかがAI特有じゃん？ チャッピーならもっとよくできるよね？ 画像生成を駆使したりで」です。範囲はビートクエストの画面全部で、進め方は「先に1画面で見本を作り、社長がよいと言ったら残りを一気に」です。

いまの画面は、四角い札・同じ太さの枠・文字の並びでできていて、AIが作った管理画面のように見えます。**画像生成を使って、市販のスマホゲームのような手描きの画面部品(枠・板・ボタン・ゲージ・背景)に置きかえる**のが今回の仕事です。

今回は**見本の1画面(戦いの画面)だけ**です。残りの画面は、社長の OK のあとで別に頼みます。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- ビート部の手引き: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/depts/beat.md
- 見た目の決まり(とくに「0b. AIっぽさをなくす(柱)」): https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/SKILL.md
- 見た目の決まりの部品と例: https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/PARTS.md と https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/EXAMPLES.md
- 画像の扱いの決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/CLAUDE.md
- 戦いの画面: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-battle.jsx
- 冒険の画面(入口・地図・装備・持ち物・鍛冶場など): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/80-screen-rhythm-quest.jsx
- オープニングの絵(世界の色合いの手本): https://github.com/aknkakykhk-maker/monhero/tree/main/tools/art-sources/beat-quest-opening/received
- 開けなかったら、作り始めずにそう言う

■手順(2段に分ける)

【1段目】見本の絵を作って社長に見せる(コードはまだ触らない)
1. 今の戦いの画面のコードを読み、画面に何が出ているか(敵・味方・体力・ガッツ・技のボタン・記録の行など)を書き出す
2. 画像生成で、**作り直した戦いの画面の完成見本**を1枚作る(縦長 390×844 の比率)。出ている物と並びの役目は今と同じにして、見た目だけを変える
   - モンスター(敵・味方)を主役に大きく。文字と枠を減らし、大小の差をつける
   - 体力・ガッツは手描きのゲージ、技は板のボタン、記録は吹き出しや帯など、ゲームらしい形に
   - 枠・板・ボタンは「同じ四角の繰り返し」にしない。世界観(オープニングの絵の色合い)に合わせた手描きの質感
   - 飾りの絵文字・どこにでもあるグラデーションや光は使わない
3. 見本の絵を main へコミットする(下の「絵の置き方」)。ここで一度止めて、社長に見せるための引き継ぎ文を書く(下の「クロードへの引き継ぎ その1」)

【2段目】社長の OK のあと、画面に組み込む(この段は社長の OK を伝えられてから始める)
4. 見本を、部品ごとの絵に分けて作る(背景・敵の台座・味方の台座・ゲージの枠と中身・技のボタンの板(ふつう・押せない時)・記録の帯 など)。**切り抜いて使う部品は背景を透過した PNG**。伸び縮みする枠は、角と辺が崩れない形(9分割で伸ばせる形)にする
5. 部品の絵を main へコミットする(下の「絵の置き方」)
6. 戦いの画面のコードを、部品の絵を使う形に直す(下の「コードの置き方」)。遊び方・数字・効き目・技の並び・押したときの動きは変えない。幅 320 でもはみ出さない。縦長と横画面の両方で崩れない

■絵の置き方(1段目の見本と、2段目の部品)
- 描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミット
- 置き場所: tools/art-sources/beat-quest-look/received/
- ファイル名: 見本は mock-battle-v1.png。部品は battle-<部品の名前>.png(例 battle-bg.png・battle-gauge-frame.png・battle-btn.png)
- 背景は透明(透過 PNG)。白や単色で塗らない(背景の絵と見本の絵は除く)
- 同じ名前があれば上書きせず _v2 を付ける
- この場所以外のファイルは、追加・変更・削除しない(絵だけのコミット)
- コミットメッセージ:「ビートクエストの見た目: 戦いの画面の見本」/「ビートクエストの見た目: 戦いの画面の部品」
- 終わったら、コミットのリンクを見せる。置けなかったときだけ ZIP で渡す

■コードの置き方(2段目だけ・コードを含むので main へは直接入れない)
- main から枝 chappy/bq-look-battle を作ってコミットし、main 向けのプルリクエストを出す。題は「ビートクエスト: 戦いの画面のAIっぽさをなくす(見本)」
- ゲームで使う絵は、tools/art-sources の原本から monster-hero/images/ の下へ縮めて置く(画像の扱いの決まりのとおり)。原本はそのまま残す
- 説明に「何を変えたか(前→後)・どこを見ればよいか・ほかの画面に広げるときの決まり(色・枠・ボタン・字の大きさ・部品の使い方)」を書く。マージはしない。終わったらプルリクエストのリンクを見せる

■絶対に守ること
- 保存キー(mh_*)の名前・意味を変えない・消さない。ランキングの表や送信に触らない
- monster-hero/src/game-system.jsx と game-system.compiled.js、monster-hero/game/*.js、index.html は生成物なので手で直さない(クロードが作り直す)。直すコードは monster-hero/src/parts/*.jsx だけ
- .github/ のファイルを作らない・変えない。検査を消す・飛ばす・緩めることをしない
- ビートクエストは公開前(BEAT_QUEST_RELEASE は false のまま)。更新履歴(monster-hero/data/changelog.js)とヘルプは書かない
- モンスターの絵そのものは描き直さない(今の絵を使う)。描くのは画面の部品と背景だけ
- 書く文とコミットメッセージは日本語

■クロードへの引き継ぎ その1(1段目の最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの戦いの画面の見た目の見本の絵を作りました。
置き場所: tools/art-sources/beat-quest-look/received/mock-battle-v1.png
コミット: (リンク)
今の画面との違い: (一覧)
お願い: 今の戦いの画面の止め絵(390×844)と並べて社長に見せ、OK か直してほしい所を聞いて、私(チャッピー)に伝えてください。台帳 r1217-014 に1行足してください。
---

■クロードへの引き継ぎ その2(2段目の最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの戦いの画面を、部品の絵で作り直したプルリクエストを出しました。
部品の絵: tools/art-sources/beat-quest-look/received/(コミットのリンク)
PR: (リンク)
変えた所: (前→後の一覧)
ほかの画面に広げるときの決まり: (色・枠・ボタン・字の大きさ・部品の使い方)
お願い: build と検査(image-asset-check を含む)を回し、前と後の止め絵(390×844・320×568・844×390)を並べて社長に見せる。社長の OK のあとマージし、残りの画面(入口・地図・装備・持ち物・鍛冶場・結果・オープニング)を同じ決まりで頼み直す。台帳 r1217-014 に1行足してください。
---
