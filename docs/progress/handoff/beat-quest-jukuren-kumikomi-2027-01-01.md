# HANDOFF: 武器の熟練を本体へ組み込む(ジュクレンくん4 → 組み込みの会話・1/1)

中身・数・見本は決まっている。**作るのは本体だけ。印は切で入れる。** 読む順: `CLAUDE.md` → この1枚 → [TAIKEN.md](../beat-quest-jukuren-2027-01-01/TAIKEN.md)(作る順)。中身を見る時は [30KO.md](../beat-quest-jukuren-2027-01-01/30KO.md)。

資料の枝: `claude/bq-jukuren-0101`(main に入っていない・PR なし)。本体の枝は最新の main から新しく切り、`docs/progress/beat-quest-jukuren-2027-01-01/` を持って行く。下の関数の場所は 1/1 の main(e70f91c81)で確かめた。行は動くので名前で探す(`node tools/ctx.js read <名前>`)。

## 決まっている事

- 24種類の中身は「この中身で進める」(r1226-818・831・834、後の10種類は窓口 1/1)。鎌の刈り取りは「6割以下」のまま
- モンスター1体 × 武器の種類ごと。**武器のランク・レア度・強化は見ない**。上限なし
- 全部の遊びで効く(今週のボス・無限回廊・ビートアタックも。r1226-816)。武器の能力は今週のボスで外してある(`statOn`)が、**熟練は外さない**
- 総合力に入るのは常時の分だけ。おすすめ総合力は変えない
- **取り消し(r1226-853「敵は強くしなくていいよ」): 敵には足さない。表も作らない。** 下は前の案。~~敵に足す分は社長の返事待ち。~~ 数を1か所の表(案 `BEAT_QUEST_JUKUREN_FOE`・章の話ごとの割合)にして、**全部0で入れる**。候補は第2章の終わり +8%・第3章の終わり +15%、または +5% / +9%([TEKI.md](../beat-quest-jukuren-2027-01-01/TEKI.md))。第1章は足さない
- 名前: 画面は「熟練」「熟練値」。「アビリティ」「免許」「札」は使わない。コードは `jukuren`(`mastery` は前の版が使っている)

## 触るファイル(全部 `monster-hero/src/parts/`)

| ファイル | 何をするか |
| --- | --- |
| **新** `39-beat-quest-jukuren.jsx` | 印 `BEAT_QUEST_JUKUREN_ON = false`・24種類の表・熟練値の式・保存の形・敵に足す分の表 |
| **新** `39-beat-quest-jukuren-fight.jsx` | 戦いの中の働き(下の入口から呼ぶ) |
| **新** `39-beat-quest-jukuren-ui.jsx` | 画面①〜⑥ |
| `parts.json` | 新しい3つを足す。表と働きは `39-beat-quest-arm.jsx` の近く |
| `80-screen-rhythm-quest.jsx` | 保存の読み書き・`beatQuestEquipOf` で戦いへ渡す・戦いの後に足す |
| `39-beat-quest-arm.jsx`・`39-beat-quest-turn.jsx` | 働きの入口だけ |
| `39-beat-quest-resume.jsx`・`39-beat-quest-starter.jsx` | 途中の続き・「最初から」で消す一覧 |
| `39-beat-quest-status.jsx`・`39-beat-quest-battle.jsx`(技セット・予測)・結果の画面 | 画面の入口 |
| `39-beat-quest-auto.jsx`・`-mugen.jsx`・`-attack.jsx` | 経験値を足す所に、熟練値も足す |

## 保存 `mh_beat_quest_open_jukuren_v1`

```
{ v: 1, exp: { "<beatQuestMemberKey>": { "katana": 12345, … } }, won: { "<同じ鍵>": { "katana": 30, … } } }
```

- `exp` は**合計の熟練値だけ**(Lv. は毎回出す)。`won` は勝った試練のいちばん上の Lv.(0・30・50・100)。今あるキーは1つも変えない
- 手本は無限回廊の記録(`mugenOk`・`beatQuestMugenState`・`beatQuestMugenForSave`)。同じ形で `jukurenOk` を作る:
  `BEAT_QUEST_SAVE_KEYS` に足す → `readAll` で `beatGearArmorStrictGet` で読む(読めない時は `jukurenOk` を下ろす) → `update` の途中で「読めた時だけ書く」 → `saveVal` に ForSave を足す
- 無い・壊れている・負・大きすぎる数は0。**知らない種類・知らない項目は消さずに書き戻す**
- **経験値と同じ1回の `update` の返り値(patch)に入れる**(別に書くと、二重に入るか消える)
- `BEAT_QUEST_RESET_KEYS`(`39-beat-quest-starter.jsx`)に足す。データ1〜3で別々にするには、`39-beat-quest-slots.jsx` の `BEAT_QUEST_SLOT_PRIVATE` に `jukuren_v1` を足す(足さないと、3つのデータで同じ物になる)
- 印が切の間は、読まない・書かない

## 熟練値の上がり方(式は `mihon/kinds.js` の `GAIN`・`gain`・`need`・`add` をそのまま移す)

- 1戦に入る量 = (20 + 4 × 敵のLv・ボスは2倍)×(**持っているだけで 0.5** + その種類の技1回ごとに 0.25 × 成績)。数えるのは1戦8回まで
- 成績: 95%以上 1.5 / 80%以上 1.2 / 60%以上 1.0 / 下 0.7。オートは 1.0。**負けは全体の 40%**
- 次のLv. に要る量 = 40 + 6 × Lv. の1.9乗。第10話の周回で Lv.30 まで約117周(r1226-833「今のまま」)
- 技を使った数と成績は、戦いの中で隊員に持たせ、戦いの終わりに `run` へ足す。**`beatQuestRunSettle` の `gained` を足す行(無限回廊はその上の行、周回は `beatQuestLapSettle`)で足し、経験値と同じ所で受け取る**
- 受け取る所は5つ: `beatQuestTurnResolveBase`(物語・遠征)/ `beatQuestLapResolve`(周回)/ `beatQuestRushLoot`(まとめて戦う分。戦いを1回ずつ回さないので、技の数はオートの1戦ぶんと決めて足す)/ `39-beat-quest-mugen.jsx` の精算 / `39-beat-quest-attack.jsx` の精算。**負けた時と `twice`(よその窓で済んだ話は0)も、経験値と同じ扱いに**
- 途中で閉じた続き: `beatQuestResumeNormalize` は知らない項目を捨てる。`beatQuestResumeMake`・`beatQuestResumeNormalize`・`beatQuestResumeBattle` の3つに足さないと、続きから遊んだ人の分が消える
- Lv.12・76 の「熟練値 +◯%」は、戦いの中で条件を数える物がある(例: 「一撃」を決めた・休ませた数)

## 戦いの計算へ差し込む所

`mihon/kouka.js` の `L` の並びが下書き。中身は 刀 = 同じファイルの `JKS` と `VAL`、手甲・鈴・弓 = `kouka-hoka.js` の `JXS` と `VAL`、残り20種類 = `kouka-20.js` の `HOOKS`(数は `kinds-20.js` の行)。

| 入口 | 本体の場所 | 何に使う |
| --- | --- | --- |
| 始まり | `beatQuestArmBegin` の、武器の能力を足す所 | 常時の分・Lv.・たまる物の初め。**`statOn` の外に置く** |
| 技の並び | 同じ関数の `m.wt`・`m.techs`・`saved` の所 | 熟練の技を足す(下の「罠」) |
| 与えるダメージ | `beatQuestTurnApply` の `const hit = crit2 && crit2.k > 0 …` | `dmg` / `mul` |
| クリティカル | 同じ計算の `if (k === 2) chance = 100;` の手前 | 刀の「必ず出す」 |
| 技の後 | `if (st.armed && t) { const hit = st.dealt - dealt0;` の手前 | `after` |
| 受けるダメージ | `beatQuestArmTake`(`foeMin` の中に入れる) | `take` |
| 受けた時 | `beatQuestArmHurt` の `return c.moved;` の手前 | `hurt` |
| かばう | `beatQuestArmCover` の `const moved` の手前 | 手甲の「肩代わり」 |
| 敵の狙い | 狙われやすさを掛ける所の `* hm(i) *` | `aim`(扇・鏡・弓) |
| 敵が動いた後 | `beatQuestArmFoeDone(st);` の後 | `foe` |
| ラウンドの終わり | `beatQuestArmRoundEnd(st);` の中と後 | `round` |
| 次のラウンドの順番 | `st.round += 1; … beatQuestTurnOrder(st);` の後 | `order`(槍・大槌) |
| ためる | `techId === BEAT_QUEST_REST_ID` の所 | `rest`(大剣) |
| 次の戦いへ | `beatQuestTurnStart({ … carry … })` を呼ぶ所 | `N20.keep` / `begin` の、次の戦いへ残る物 |

**測る時だけの差し替えは移さない**: 抽選の種を変える2行(`|${i}|${st.log.length}` と `|aim`)・`jkRate`・`flat`・`tri`。

### 罠

- **見本の働きは「隊に1体だけが熟練を持つ」形。** 状態を `st` に直に置いているので、3体がそれぞれ持つと混ざる。持ち主ごと(隊員の番号 + 種類)に分けて持つ。敵に付く物(ひび・縄・傷・足止め・色)は、同じ種類を2体が持った時にどうするかを決める
- 隊員は武器を4枠まで持てる。**測ったのは1種類だけを持つ隊。**「装備中」を全部の枠で効かせると、測った数より強くなる(下の「決めてほしい事」)
- ラウンドの終わり・技の後の追い打ちで敵を倒した時: 復活(`beatQuestPortRevive`)と勝ちの判定を通す。通さないと、ライフ0の敵が残る(`L` の `beatQuestArmRoundEnd` の行が見本)
- 回復は立っている子だけ。倒れた子を起こすと、とても強く出る
- 港のボスの形態が変わる時(`run.nextPhase`)は「同じ戦いの続き」。たまる物を、拳当ての `fist` と同じ所で引き継ぐ
- 予測の数(`beatQuestPredictAlly`・`beatQuestAutoPreview`)は、本体の計算を試しに1回回している。入口の中で、渡された状態の配列や物を直に書き換えない(新しく作って入れ替える)
- 熟練の技の id は短く(案 `jk:katana:3`)。保存の `techs` は24字以下なら今の読み方で残る。ただし `beatQuestArmBegin` の `saved` は `wa:` で始まる id が1つも無いと読まない。`/^wa:/` で武器の技を見分けている所(戦いの絵・オート・武器のわざの効果)も確かめる
- 熟練の技の威力 = もとの威力 × (1 + 0.11 × √Lv.)(Lv.100 で止まる)。武器の強化は掛けない。Lv.30 の試練に勝つまでは、その武器を装備中だけ使える
- 大砲・旗の「続けて使えない」(`beatQuestTechLocked`)は種類(`form`)で見る。旗の熟練の技まで使えなくならないようにする
- Lv.100 の後は10ごとに +0.5%(旗・魔導書・鈴は全員に +0.25%)

## 節目の試練 15(5つの型 × Lv.30・50・100)

種類ごとの名前・決まり・目標は `kinds.js` / `kinds-20.js` の `trial`(表は 30KO.md の「節目の試練」)。作る遊びは型の5つだけで、目標・絵・台詞を種類ごとに変える。

| 型 | 種類 |
| --- | --- |
| 決めた数だけ当てる | 刀・短剣・投げ輪・拳当て・槍・弓 |
| 立ったまま耐える | 手甲・大槌・鏡・旗 |
| 守り切る | 鈴・扇・笛・タクト |
| 時間までに倒す | 大剣・鎌・大砲・斧 |
| 積み上げる | 爪・鞭・ばち・杖・魔導書・剣 |

- **いちばん最後に作る**(窓口の決め)。無い間は Lv.30・50・100 の行を「試練は準備中」とし、その行(節目の特性・技の極め・ランク3〜5)は覚えない
- 試練では、ほかの人の順位・経験値・物は動かさない。負けても失う物は無い
- 絵は4種類ぶん15枚の依頼文がある([E-NO-IRAI.md](../beat-quest-jukuren-2027-01-01/E-NO-IRAI.md))。残り20種類の絵はまだ頼んでいない

## 画面に出す物(見本 `mihon/jukuren.jsx`・写真は資料の場所)

| 画面 | 入口 | 写真 |
| --- | --- | --- |
| ① ステータスの熟練の段 | `BeatQuestStatusScreen` | `1-status-*.jpg` |
| ② 1種類を開いた画面(30個) | ①から | `2-*-30ko.jpg`(24種類) |
| ③ 技セット | `BeatQuestArmTechSheet` | `3-waza-set-*.jpg` |
| ④ 戦いの後・上がった時 | 結果の画面(物語・周回・無限回廊・アタック) | `4-*.jpg` |
| ⑤ 試練の入口 | ②から | `5-shiren-*.jpg` |
| ⑥ モンスター × 武器の一覧 | ①から | `6-ichiran-*.jpg` |

- 数え方は「次のLv. まで あと いくつ」の1つだけ。まだの物は全部「あと ◯Lv.」。印は「常時」「◯◯装備中」「どの武器でも」の3つ
- **見本にまだ無い物: 戦いの間に「たまる物」を見せる印**(剣気・火薬・のり など)。Lv.1 から動いて見える事が、体験版の育っている感じの要(TAIKEN.md)。形から作り、写真を窓口へ
- 大砲・拳当て・鏡・旗の武器の絵は `-t01`〜`-t16` だけ(`-N`・`-U`・`-R`・`-L` が無い)
- 技の名前は見本の1組(エイキの刀)しか無い。体験版だけで 39組 × ランク1〜3 = 117。名前が来るまで、熟練の技は出せない

## ぶつかる枝(1/1 23時すぎに main と比べた)

| 枝 | 重なる所 | どうする |
| --- | --- | --- |
| 第3章 `claude/bq-ch3-0101`(8b5f02403) | **`39-beat-quest-turn.jsx` の `beatQuestTurnApply` の中4か所(与えるダメージの式・技の後・敵が動いた後・ラウンドの終わり)**。`39-beat-quest-arm.jsx` の `beatQuestArmHit`・`beatQuestArmApply`・`beatQuestArmHurt`・`beatQuestArmBegin` の終わり。`-auto.jsx` の周回の精算・`-farm.jsx`・`-battle.jsx` | 差し込みの入口と同じ行。**先に第3章が main に入ってから、戦いの入口を入れる**。待てない時は、保存・熟練値・表・画面①②を先に |
| 着せ替え `claude/bq-kisekae-all-0102`(508166ff7) | `80-screen-rhythm-quest.jsx`(絵の所だけ)・`-status.jsx` 1行・`-auto-ui.jsx`(結果の画面)・`-lvup.jsx`・`-gear-ui.jsx`・`parts.json` | 画面④と①が近い。先に入った方へ合わせる。計算は重ならない |
| 着せ替え `claude/bq-kisekae-0101`(fe8f79aec) | `-wear*.jsx`・`-gear-board.jsx`・`parts.json` | 重なるのは `parts.json` だけ |

生成物(`game-system.jsx` など)は手で直さず、取り込んだ後に `node tools/build.js`。

## 確かめ方

- 保存: `tools/mode/beat-quest-save-check.js`・`-commit-*-check.js`・`-resume-check.js`・`-slots-check.js`・`-arm-save-check.js` と、新しい検査(壊れた値・読めない時に書かない・二重に入らない・途中の続き・負け・データ1〜3)
- 計算: `-arm-check.js`・`-balance-check.js`・`-port-curve-check.js`・`-predict-check.js`・`-force-check.js`・`-mugen-check.js`・`-attack-check.js`。**印が切の時に、戦いの結果が前と1つも変わらない事**を同じ種で比べる
- 入れた後の強さ: `kouka.js --tuyosa` の数([SETSUMEI-20.md](../beat-quest-jukuren-2027-01-01/SETSUMEI-20.md))と、本体の計算で出した数を比べる。**3体とも育てた隊は、まだ本当には戦わせていない**(3回掛けの見積もり)。入れた後に測る
- 保存データと新機能に触れるので、公開の前に `node tools/ctx.js gate`(ミハリの確認が要る)

## 決めてほしい事(窓口へ。組み込みの会話が始まる時に)

1. **武器を4枠に別々の種類で持った時、「装備中」をどこまで効かせるか**: 全部の枠(推奨。ほとんどの働きはその武器の技から始まり、1番に使う技は1つなので。入れた後に測って決め直す)/ 1枠目だけ
2. 同じ種類を2体が持った時、敵に付く物は: いちばん強い1つだけ(推奨)/ 両方足す
3. 敵に足す分(朝に社長へ)
4. 技の名前117をだれが考えるか

どれも計算の遊び手の数で、人が遊んだ数ではない。
