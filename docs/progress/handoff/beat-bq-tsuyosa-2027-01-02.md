# 引き継ぎ: ビートクエスト 装備の強さ(ツヨサくん → 次の担当)

替わるわけ: 文脈が50万トークンを超えた。枝 `claude/bq-tsuyosa-0102` の公開が済んだ所で渡す。
くわしい数・表・写真・測る道具: [`../beat-quest-tsuyosa-2027-01-02/README.md`](../beat-quest-tsuyosa-2027-01-02/README.md)

## 目的
武器・防具・アクセを強化した時と、装備ランクが上がった時に、数字がはっきり増えるようにする。

## 社長の言葉(窓口から届いた番号)
- r1226-916「これランク4だよね？なんか弱くない？」「もうちょい強くなってほしい」
- r1226-924「装備強化での総合影響少ないけどそのへんどうそう」
- r1226-925「いまみたら武器って強化でステ上がらない？」/ r1226-926「てか武器なのに攻撃全然上がらない？」
- r1226-927「技の威力よりステ側の強化の割合のほうがでかくしたほうが見た目良さそう」/ r1226-928「もちろん武器によって特徴があるように」
- r1226-929「まだ体験版だからある程度のバランスの変更は気にしないでいいよ」

## 決まった事
- B案「しっかり」(r1226-930)・敵は今のまま(r1226-931)・写真のOK「この形で公開へ」(r1226-937)
- 今週のボスとビートアタック(点を競う所)は、前の数のまま
- 見せる推奨は「勝てる強さ」。敵が同じなら変えない(第9・10話は 3,300・4,700)

## 本公開の前に決める物(まだ何も変えていない)
1. **第2・3章の敵の合わせ直し。** 敵はそのままなので、ふつうに育てた人の初めての勝ちは、第12話 65→100%・第26話 69→100%・第30話 77→100%。推奨(`BEAT_QUEST_FORCE_LINE` の第11話から)は今の楽な敵の線に合わせてあるので、敵を直したら測り直す(`beat-quest-force-line.js --samples 3 --back 10`)。B案の味方の伸びに合わせた敵の倍率の案は `plans.js` の B の `foe`
2. **防具とアクセを作る印(`BEAT_QUEST_GC_ON`・切)を入れる前のそろえ。** `39-beat-quest-gear-craft.jsx` の強さの計算は、見直しの前の数のまま。そのまま印を入れると、今の品が弱くなる
3. **鈴と笛の総合力。** 実際の強さより高く出ている(前の本体で、笛3本は測ると1.14倍・総合力は約1.6倍)。直すと、持っている人の総合力が下がる

## 次の仕事の土台: 「重ねる」を「限界突破」に(r1226-940〜942・まだ何も作っていない)
**社長の決め(窓口から届いた文)**: 「重ねる」を「限界突破」に改名 / 強化の上限を、装備ランクごと+5(Ⅰ +10・Ⅱ +15・Ⅲ +20・Ⅳ +25)と、1凸ごと+5(6凸まで)に / 材料は同じ装備・同じレア度だけ(装備ランクが上の物は、低いランクに使える)/ 第7話から / 防具とアクセも武器と同じ形で

**今ある場所**(前に付く `39-beat-quest-` は略)
| 事 | 武器 | 防具・アクセ |
| --- | --- | --- |
| 強化の上限 | `beatQuestWeaponPlusMax`・`BEAT_QUEST_WEAPON_POWER`(weapon.jsx。10+2×(位−1)・全体の頭打ち99)→ 実際に使うのは `beatQuestArmPlusMax`(farm.jsx) | `beatQuestGearPlusMaxOf`(turn.jsx。同じ式) |
| 第2章からの上乗せ +20 | `BEAT_QUEST_DEEP`・`beatQuestDeepPlus`(weapon.jsx) | 同じ |
| **保存を読む時の上限** | `beatQuestWeaponPlusRead` ← `beatQuestNormalizeArm`(arm.jsx) | `beatQuestGearPlusReadOf` ← `beatQuestGearForgeQuote`(turn.jsx)。前の版が読む袋には+10までで書き、本当の数は別の控え(`39-beat-gear-common.jsx` の `BEAT_QUEST_FORGE.plusMax` を使う2か所) |
| 費用・成功率 | `beatQuestWeaponForgeCost`・`beatQuestWeaponForgeRate`(weapon.jsx) | `beatQuestGearForgeQuote`(表は `BEAT_QUEST_FORGE.cost`・`rate` の10段。その先は 2×(段+1)・40→35→30%・第2章からは80%) |
| 伸び | `BEAT_QUEST_ARM_STAT`・`beatQuestArmPlusUp`(arm.jsx) | `BEAT_QUEST_GEAR_GROW`・`beatQuestArmorFlatOf`・`beatQuestGearBaseFxMul`・`beatQuestPlusMul`(turn.jsx) |
| 重ねる | `beatQuestArmMerge`(arm.jsx)・素材で `beatQuestArmFuse`(80-screen と auto.jsx)・インゴット `beatQuestHmArmDup`(hard.jsx)。数は武器の項目 `dup`・`BEAT_QUEST_ARM_GROW.dupMax` 6 | gear-craft.jsx(`beatQuestGcFodder` ほか)。数は品でなく、周回の記録の `gearDup`。**印 `BEAT_QUEST_GC_ON` の中なので、今は動いていない** |
| 画面 | farm-ui.jsx(「重ねる」の字・★)・grow-ui.jsx(枠)・visit.jsx(ほかの人の隊) | gear-ui.jsx の `mode`(強化・進化・限界突破・継承・作り直し)・gear-craft-ui.jsx |

**+55 まで伸ばす時に当たる所**
- **読む時の上限が先。** 武器のⅠは今 +30 まで(10+20)しか読まない。6凸の +40 は切り詰められ、遊びの中では弱くなる。Ⅳの +55 も同じ(今は +36)。上限を広げるのと同じ公開で、読む方も必ず広げる。前の版で開いた時の事も見る
- 全体の頭打ち 99(`plusCap`): Ⅰ〜Ⅳは55までなので届かない。ⅩⅣは 10+5×13+30 = 105 で超える。その章を出す前に決める
- 第2章からの +20 とも足さるか(足すとⅣは +75)は、決まっていない
- 伸びは「+10 まで」と「+11 から」で分かれている: 能力は半分・技の威力は1段1%→2%・防具とアクセの固定値は8%→2%。**割合と刻印は +10 で止まる**(`BEAT_QUEST_FORGE.plusMax`)。+55 だと、技の威力だけで +100%(10%+45段×2%)になり、「能力の方が主役」が逆になる。決め直しが要る
- 費用は式なので止まらない。成功率は +20 から30%のまま。+55 までのかけらの数を先に計算して、社長へ見せる
- 画面の桁: 強化の枠は `beat-quest-grow-card-check.js`(`--rows L4+54` のように強さを渡せる)で見る。今は +18・3けたまで0。読む時の上限を広げてからでないと、大きい数は撮れない。一覧の絵の右下の「+55」も見る
- 推奨と譜面の段は、決まった強化の数(`beatQuestForceNeed` の `PLUS`)で作るので動かない。強い人の譜面がやさしくなりすぎないかを見る
- 材料が変わる: 今は同じ種類ならレア度が違ってもよく、レア度が上の物は2本分・材料の `dup` も足される。「同じレア度だけ」にすると、今まで使えた物が使えなくなる。素材とインゴットで重ねる道をどうするかも決まっていない
- 今の `dup` は、1本ごとに技の威力と効果が +4%・★の数にもなる。上限 +5 に替えるのか、両方付くのかは決まっていない(替えると、今重ねている人が弱くなる)

**名前のぶつかり**: 「限界突破」は、もう別の意味で使っている。防具・アクセの `lb`(同じ品を1つ使って刻印の枠 +1・1回だけ・`beatQuestLimitBreak` のあたり)で、字は gear-ui.jsx のタブと「刻印の空き枠がありません」、item-ui.jsx の詳細に出る。武器の `lb` は「パパス杉の丸太」で枠を増やした印。**保存の項目 `lb` の意味は変えず**、前の方の字を別の名前(例: 刻印の枠を増やす)に替える。ヘルプの「重ねる」「★」も直す

## 試して駄目だった事・分かった事
- 刻印は、戦いでは書いてある数の6分の1で効く(14% → 2.3%)
- 技の威力を1段1%に下げると、強化した武器を1本だけ持つ時の技の痛さは下がる(鏡 −13%・手甲 −10%・大槌 −8%)。隊では下がらない
- 鈴の総合力の上乗せを 0.07 まで下げると、強化なしの鈴1本の人の総合力が3下がる。順位は「控えより上がった時」だけ送るので、0.076 に戻した
- 譜面の段の基準をふくらんだままにすると、第10話で強化していない人の譜面が1段むずかしくなる。`BEAT_QUEST_FORCE_SWELL` で割り戻した
- 横のいちばん小さい画面(568×320)の見比べは、装備の中身の欄がほとんど見えない(#11429 から。直していない)
- main でも赤の検査: `beat-quest-tried-drop-check.js`・`beat-quest-lab-press-check.js`

## 触るファイルと関数
- `39-beat-quest-arm.jsx`: `BEAT_QUEST_ARM_STAT`(形ごとの数)・`beatQuestArmStatOf`・`BEAT_QUEST_ARM_GROW`・`beatQuestArmPlusUp`
- `39-beat-quest-turn.jsx`: `BEAT_QUEST_GEAR_GROW`・`BEAT_QUEST_GEAR_GROW_WEEK`・`beatQuestArmorFlatOf`・`beatQuestItemFx`
- `39-beat-quest-force.jsx`: `BEAT_QUEST_FORCE_SWELL`・`beatQuestDanForce`・`beatQuestStoryForce`
- 画面: `39-beat-quest-grow-ui.jsx`(強化の枠)・`39-beat-quest-gear-mirror.jsx`(見比べ)
- 見張り: `tools/mode/beat-quest-gear-grow-check.js`

## 次の1手
「本公開の前に決める物」の1から。今の味方の強さで第11〜30話を測り(`node tools/mode/beat-quest-force-line.js --samples 2 --last 30 --back 10`)、敵の倍率の案を作って窓口へ。
