## 社長向けのまとめ
- 防具・アクセサリーの作り(#10157)は、強さと保存の仕組みは決めどおりで、ミハリの保存の確認も OK でした。
- ただ、検査が5本落ちていて、候補を選ぶ画面が今より見づらく、横画面でボタンが外に出ています。直してもらいます。
- 修行の作りとぶつかる所もあるので、最新の main に合わせてもらいます。

♪ぽっけ♪へ。モンヒロくんです。#10157(0c551f0474)を main(51007587fa・#10149 入り)に取り込んで点検しました。判定: 要修正。
決めどおりの所: 武器・サブ武器はそのまま/旧枠の読み替えは新キーが無いときだけ/同じシリーズ1体1個(ききのリボンのレア度違いも同じ)/旧キーを書かない・壊れていたら書かない/二重に効かない/今週のボスは旧の付け方/見比べの表は社長承認の形。SAVE_DATA.md にキーあり。
直してほしい所:
1. 検査 NG 5本(main は通る。検査は緩めずに本体側を直す):
   a. mode/beat-quest-save-check.js: beatQuestWriteStoryEquip が保存の窓口で storeSet を直に呼ぶ → 新キーを BEAT_QUEST_SAVE_KEYS に入れ、update(beatQuestSaveKeys)の道で書く。
   b. mode/beat-quest-starter-check.js: mh_beat_quest_story_equip_v1 を「セーブを消す」の消す/残すの一覧へ(袋と一緒に「消す」側)。
   c. boot/quiet-boot-seed-coverage-check.js: BEAT_QUEST_STORY_EQUIP_KEY を tools/boot/quiet-boot-seed.js の INTRO_STORY_KEY_IDS か NOT_SEED へ。
   d. viewport-height-check.js: 新しい CSS の max-height:calc(100dvh - …) の直書き2か所を決まりの書き方に/カルーセルで scrollIntoView を使わない形に。
   e. rules-index-check.js: tools/mode/beat-quest-story-equip-check.js の先頭に、何をする検査かの1行コメント。
2. main とのぶつかり: 80-screen-rhythm-quest.jsx の3か所が #10149 と重なる(保存の状態 storyEquipRaw と trainDaily は両方残す/beatQuestTrainBegin は main の新しい形にして装備の受け渡しを beatQuestEquipOf(s, true) に)。これで修行の1戦と再戦にも新しい枠が渡る。最新 main を取り込んで直すこと。
3. 見た目(写真は社長に見せる前に直す):
   a. 候補選びが文字だけのボタンになり、同じ名前の「銀の重盾」(+10 と +5)が区別できない。main と同じく絵・+強化・レア度・付けている子を見せる。
   b. 844×390 で見比べの「候補を選び直す」「装備する」が画面の外に出る。下へずらさずに押せる位置に。
   c. 特殊効果の文で同じ能力が2回出て、符号の書き方もそろっていない(例「攻撃 -4%…攻撃 −4%」)。能力ごとにまとめて1回、符号は「+」「−」にそろえる。
4. 物語・修行の戦利品の詳細(#10156)とわざの一覧が、まだ今週のボス用の beatQuestEquipOf(st) で比べている。物語・修行では新しい枠の付け方で比べる。
5. ヘルプ: ビートクエストのヘルプの装備の節を、防具1枠・アクセサリー3枠に(更新履歴はまだ書かない)。
直したら写真(390×844・320×568・844×390・見比べ)を付けて点検依頼を出し直してください。ミハリの保存の確認は済んでいるので、保存の作りを変えたら差分を書くこと。マージ・公開はしないこと。
