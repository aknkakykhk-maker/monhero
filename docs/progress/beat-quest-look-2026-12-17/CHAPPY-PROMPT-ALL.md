スマホのカードバトルゲーム「モンスターヒーロー」の中の音楽ゲームの冒険「ビートクエスト」の、**見た目の作り直しの続き(残りの画面全部)**をお願いします。

社長の言葉は「ビークエはバトル画面と同じように全画面同じように改善してほしい」です。戦いの画面(PR #10141・枝 chappy/bq-look-battle)で作った見た目と部品の決まりを、ビートクエストのほかの画面全部に広げてください。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- ビート部の手引き: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/depts/beat.md
- 見た目の決まり(とくに「0b. AIっぽさをなくす(柱)」): https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/SKILL.md
- 画像の扱いの決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/CLAUDE.md
- 前の頼み文(戦いの画面の見本と部品の作り方・絵の置き方の決まりは同じ): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-look-2026-12-17/CHAPPY-PROMPT.md
- 戦いの画面の作り直し(お手本): https://github.com/aknkakykhk-maker/monhero/pull/10141
- 冒険の画面(入口・地図・結果・装備・持ち物・鍛冶場など): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/80-screen-rhythm-quest.jsx
- 装備の窓: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-gear-ui.jsx
- 相棒選び・オープニング: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-starter.jsx
- 開けなかったら、作り始めずにそう言う

■先にやること: 戦いの画面の直し(#10141 の枝に足す)
前に渡した直し(味方の番・敵の番をひと目で分かるように・横画面で味方の頭が切れる・記録の帯の字が板の下に潜る・「手下/ー/ボス」の札の字が小さい)がまだなら、先にそれを済ませる。

■広げる画面(ビートクエストで出る画面全部)
コードの名前を手がかりに、出てくる画面と窓を全部たどる。少なくとも次のもの:
- 入口(BeatQuestScreenMain)・地図(BeatQuestMapScreen)・話の場面(BeatQuestScene)・遊ぶ前の確認(BeatQuestPlayGateView)
- オープニング(BeatQuestOpening)・相棒選び(BeatQuestStarterPick)
- 結果と落とし物(BeatQuestRunResult・BeatQuestDropFlip・BeatQuestExpRow)
- 装備(BeatQuestGearScreen)・持ち物と図鑑(BeatQuestGearCodex・BeatQuestGearTile・BeatQuestGearFilter)・装備の詳細(BeatQuestGearDetail)
- 鍛冶場と合成(BeatQuestGearForge・BeatQuestWeaponForge・BeatQuestGearFuse)・覚醒(BeatQuestAwakeScreen)
- わざの窓・ランクの窓(BeatQuestTechSheet・BeatQuestRankSheet・BeatQuestGearSheet・BeatQuestPickSheet)
見落としがあれば足す。逆に、ビートクエストの外の画面(モンヒロビートの曲選び・ダンジョン・本編など)は触らない。

■進め方
1. 画面ごとに、戦いの画面と同じ決まりで作り直す。決まり(#10141 で決めた物):
   - 風景と元絵(モンスター・装備の絵)を主役に。四角い札の並びをやめる
   - 色の役目: 緑は体力、金はガッツ、赤は敵の予告。そのほかの色を増やさない
   - 板は木、帯は布、記録や説明は紙。枠は9分割で角を保つ
   - 文字は絵に焼かない。狭い画面でも10px以上、主な操作は44px以上
   - 飾りの絵文字・どこにでもあるグラデーションや光は使わない
2. 足りない部品の絵は、画像生成で作る。戦いの画面で作った部品は使い回す(同じ部品を作り直さない)
   - 絵の置き場所: 原本は tools/art-sources/beat-quest-look/received/ に main へ直接コミット(ファイル名は <画面>-<部品>.png。同じ名前があれば上書きせず _v2)。切り抜く物は背景を透過した PNG
   - ゲームで使う絵は monster-hero/images/ui/beat-quest-<画面>/ に置く(原本はそのまま残す)
3. コードは画面のまとまりごとに枝を分けて、main 向けのプルリクエストにする。マージはしない
   - chappy/bq-look-hub「ビートクエスト: 入口・地図・話の場面のAIっぽさをなくす」
   - chappy/bq-look-opening「ビートクエスト: オープニングと相棒選びのAIっぽさをなくす」
   - chappy/bq-look-result「ビートクエスト: 結果と落とし物のAIっぽさをなくす」
   - chappy/bq-look-gear「ビートクエスト: 装備・持ち物・詳細・鍛冶場・合成・覚醒のAIっぽさをなくす」
   - chappy/bq-look-sheets「ビートクエスト: わざ・ランクなどの窓のAIっぽさをなくす」
   - それぞれの説明に「何を変えたか(前→後)・どこを見ればよいか」を書く
4. 遊び方・数字・効き目・押したときの動き・並び順は変えない(見た目だけ)。幅 320 でもはみ出さない。縦長と横画面の両方で崩れない

■絶対に守ること
- 保存キー(mh_*)の名前・意味を変えない・消さない。ランキングの表や送信に触らない
- monster-hero/src/game-system.jsx と game-system.compiled.js、monster-hero/game/*.js、index.html は生成物なので手で直さない(クロードが作り直す)。直すコードは monster-hero/src/parts/*.jsx だけ
- .github/ のファイルを作らない・変えない。検査を消す・飛ばす・緩めることをしない
- ビートクエストは公開前(BEAT_QUEST_RELEASE は false のまま)。更新履歴(monster-hero/data/changelog.js)とヘルプは書かない
- モンスター・助手・装備の絵そのものは描き直さない(今の絵を使う)。描くのは画面の部品と背景だけ
- 書く文とコミットメッセージは日本語

■クロードへの引き継ぎ(プルリクエストを1つ出すたびに、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの見た目の作り直しのプルリクエストを出しました(<画面のまとまり>)。
部品の絵: (コミットのリンク)
PR: (リンク)
変えた所: (前→後の一覧)
お願い: build と検査(image-asset-check を含む)を回し、前と後の止め絵(390×844・320×568・844×390)を並べて社長に見せる。社長の OK のあとマージ。台帳 r1217-014 に1行足してください。
---
