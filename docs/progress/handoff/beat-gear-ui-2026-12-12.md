# 引き継ぎメモ: ビート部 ビートクエストの装備まわりの画面 r1211-038(2026-12-12 テンポくん)

次の会話は CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat` → このメモ →
`docs/progress/beat-quest-gear-ui-2026-12-12/README.md`(できた物 その1〜その6・突き合わせ表・正直に言う所)の順に読む。

## 社長・窓口の決め(この仕事の中で届いた物)

- 画面の形は止め絵の案のまま作る。装備の絵は**チャッピーに頼まず、こちらで描く**(「ここで作れる範囲のもので。数が多いからね」)
- 土台は最終で約300種類・第1章は約40(一覧 `GEAR-BASES.md`)。名前はこのまま
- できた物から1つずつ PR。公開の印 `BEAT_QUEST_RELEASE=false` は切ったまま
- 数字は設計書(`docs/progress/beat-quest-design-2026-12-11/PLAN.md`)のまま作り、**1か所の表から読む**(最終の数字が決まったら表だけ差し替える)
- 刻印は「形と見せる画面まで」→ 継承 → 覚醒 の順
- **ship の前に必ず `node tools/ctx.js gate` を単独で打つ。保存の形に触れる物は PR で止め、ミハリの OK のあとにマージ**(その5で gate が `insc` の追加を拾えず、確認なしでマージされた)

## 出した PR

| PR | 中身 | 状態 |
| --- | --- | --- |
| #9728 | その1: 装備の絵の描き方(形×素材×差し色・40個)・付け替え4枠・持ち物・詳細・鍵・おすすめ | main |
| #9729 | その2: 絞り込み・図鑑(キー `mh_beat_quest_gear_book_v1`) | main |
| #9730 | その3: 鍛冶場の強化 +10・まとめて分解(キー `mh_beat_quest_mats_v1`) | main |
| #9731 | その4: 進化・限界突破・合成 | main |
| #9732 | その5: 刻印の形と見せる画面 | main(**ミハリの確認はマージ後**・窓口がミハリへ頼んだ) |
| #9733 | その6: 継承・作り直し(枝 `claude/beat-gear-ui-6`) | ミハリ待ち(見回り係が回した。OK なら見回り係がマージ) |

## 残り

1. **マスモンの覚醒**(窓口の判断待ち)。こちらの案: A 形と画面を作る(隊員に `awake` 0〜2・素材に魂と番人の石・覚醒の画面。効き目は Lv 上限 +10・+20 だけ。技の枠5つは入れない)/ B Lv 上限の設計(上限100・第1章10)が本体に入るまで待つ。今の本体の Lv 上限は 50
2. 継承の画面の下の空き(空き枠が無い時・渡せる装備が少ない時)。受ける装備の絵を大きく出す形に
3. まだ無い物: セットの線と中身・組の保存(組1〜3・キー `mh_beat_quest_sets_v1`)・落とし物の札に刻印を出す(今は受け取った時に決まる)・落とし物を拾う瞬間の演出(§F-6)・結果の音・横画面(844×390)の止め絵・章の札(第2章を足す時)
4. 中身が仮・まだ効かない物(README「正直に言う所」): 進化の費用と ★の伸び(仮の値)・進化の石の入手先が無い・限界突破は戦いに効かない・刻印4つ(技の威力・MARVELOUS・GREAT 救い・フルコンボ)は式が無く落ちない・土台は11品だけ中身があり残り29個は絵と名前だけ

## どこに何があるか

- 画面: `monster-hero/src/parts/39-beat-quest-gear-ui.jsx`(絵 `BeatQuestGearIcon`・見た目の表 `BEAT_QUEST_GEAR_LOOKS`・`BeatQuestGearScreen`・`BeatQuestGearForge`・`BeatQuestGearFuse`・`BeatQuestGearCodex`・`BeatQuestGearFilter`)
- 計算と数字の表: `39-beat-quest-turn.jsx`(`BEAT_QUEST_FORGE`・`BEAT_QUEST_INSCS`・`BEAT_QUEST_INSC_RULE`・整える関数)
- 保存の窓口: `80-screen-rhythm-quest.jsx`(`BEAT_QUEST_STORE`)。キーは `docs/spec/SAVE_DATA.md`
- 検査: `node tools/mode/beat-quest-turn-check.js`
- 撮る道具: `node tools/mode/beat-quest-gear-shots.js --empty`(止め絵 01〜31・崩れを数える・強化や合成の後の数も確かめる)。止め絵は png で出るので webp に直して `real/` へ

## 気をつけること

- **この会話からの `ship --gate-ok` は権限で断られる**(見回り係か窓口がマージする)。`ship` だけのマージは通る。保存に触れる時は `ship "<題>" --no-merge` で止める
- 前の PR の上に枝を重ねると、前の PR が main に入った時に取り込みでぶつかる。main と前の枝の差が0行なら、生成物(`game/*`・`index.html`)は main 側・ほかはこちら側を取って `node tools/merge-main.js --continue`
- 保存キーの名前に「dex」「zukan」を入れない(`lineage-dex-check.js` がモンスター図鑑の見張りで拾う)
- 画面の文はひらがなの語を漢字に(`ui-kanji-check.js`。「はずす」→「外す」)
- `run-checks.js --changed` は約3分。本体を触ったら `node tools/build.js` を先に
